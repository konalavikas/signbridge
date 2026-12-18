"""
Train, evaluate, and export SignBridge AI Sign Classifier to ONNX (pure NumPy + ONNX).

Usage:
  1. Extract real MediaPipe landmarks into ml/datasets/processed/landmarks.npz
     with keys: X (N, 126), y (N,), signer_ids (N,)
  2. Run:
     python ml/training/train_classifier.py --model-name isl_sign_classifier.onnx --meta-name isl_model_metadata.json --public-dir frontend/public/models
  3. To test the pipeline end-to-end without real video data:
     python ml/training/train_classifier.py --demo-synthetic
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
import time
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ml.preprocessing.landmarks import split_by_signer  # noqa: E402

STARTER_CLASSES = [
    "HELLO", "THANK_YOU", "PLEASE", "SORRY", "I", "YOU", "YES", "NO",
    "WANT", "NEED", "WATER", "FOOD", "HELP", "DOCTOR", "PAIN", "NAME",
    "WHAT", "WHERE", "SCHOOL", "BOOK", "STOP", "IDLE", "UNKNOWN",
]


def generate_synthetic_debug_dataset(n_signers: int = 6, samples_per_class: int = 12):
    """Generates synthetic separable vectors ONLY for pipeline smoke testing."""
    rng = np.random.default_rng(42)
    X_list, y_list, signer_list = [], [], []
    class_centers = rng.normal(0, 1.0, size=(len(STARTER_CLASSES), 126)).astype(np.float32)

    for signer_idx in range(n_signers):
        signer_bias = rng.normal(0, 0.08, size=126).astype(np.float32)
        for cls_idx, label in enumerate(STARTER_CLASSES):
            for _ in range(samples_per_class):
                noise = rng.normal(0, 0.25, size=126).astype(np.float32)
                X_list.append(class_centers[cls_idx] + signer_bias + noise)
                y_list.append(label)
                signer_list.append(f"signer_{signer_idx}")

    return np.array(X_list, dtype=np.float32), np.array(y_list), np.array(signer_list)


def softmax(logits: np.ndarray) -> np.ndarray:
    shifted = logits - np.max(logits, axis=1, keepdims=True)
    exps = np.exp(shifted)
    return exps / np.sum(exps, axis=1, keepdims=True)


class NumpyMlpClassifier:
    """Two-hidden-layer ReLU MLP with StandardScaler trained via Adam & L2 regularization."""

    def __init__(
        self,
        in_dim: int,
        num_classes: int,
        hidden1: int = 128,
        hidden2: int = 64,
        seed: int = 42,
    ) -> None:
        self.in_dim = in_dim
        self.num_classes = num_classes
        self.hidden1 = hidden1
        self.hidden2 = hidden2
        self.seed = seed
        self.mean = np.zeros(in_dim, dtype=np.float32)
        self.std = np.ones(in_dim, dtype=np.float32)
        self.params: Dict[str, np.ndarray] = {}
        self._init_weights()

    def _init_weights(self) -> None:
        rng = np.random.default_rng(self.seed)
        self.params = {
            "W1": (rng.normal(0, np.sqrt(2.0 / self.in_dim), (self.in_dim, self.hidden1))).astype(np.float32),
            "b1": np.zeros(self.hidden1, dtype=np.float32),
            "W2": (rng.normal(0, np.sqrt(2.0 / self.hidden1), (self.hidden1, self.hidden2))).astype(np.float32),
            "b2": np.zeros(self.hidden2, dtype=np.float32),
            "W3": (rng.normal(0, np.sqrt(2.0 / self.hidden2), (self.hidden2, self.num_classes))).astype(np.float32),
            "b3": np.zeros(self.num_classes, dtype=np.float32),
        }

    def fit(
        self,
        X: np.ndarray,
        y: np.ndarray,
        epochs: int = 380,
        lr: float = 3e-3,
        weight_decay: float = 1.5e-3,
        label_smoothing: float = 0.04,
    ) -> None:
        self._init_weights()
        self.mean = np.mean(X, axis=0).astype(np.float32)
        raw_std = np.std(X, axis=0).astype(np.float32)
        self.std = np.where(raw_std < 1e-5, 1.0, raw_std).astype(np.float32)
        Xs = ((X - self.mean) / self.std).astype(np.float32)

        N = len(Xs)
        targets = np.full((N, self.num_classes), label_smoothing / max(1, self.num_classes), dtype=np.float32)
        targets[np.arange(N), y] += 1.0 - label_smoothing

        # Adam state
        m = {k: np.zeros_like(v) for k, v in self.params.items()}
        v = {k: np.zeros_like(v) for k, v in self.params.items()}
        b1, b2, eps = 0.9, 0.999, 1e-8

        for step in range(1, epochs + 1):
            # Forward pass
            z1 = Xs @ self.params["W1"] + self.params["b1"]
            h1 = np.maximum(0.0, z1)
            z2 = h1 @ self.params["W2"] + self.params["b2"]
            h2 = np.maximum(0.0, z2)
            logits = h2 @ self.params["W3"] + self.params["b3"]
            probs = softmax(logits)

            # Backward pass (mean cross-entropy + L2 decay)
            dlogits = (probs - targets) / N
            grads = {
                "W3": h2.T @ dlogits + weight_decay * self.params["W3"],
                "b3": np.sum(dlogits, axis=0),
            }
            dh2 = dlogits @ self.params["W3"].T
            dz2 = dh2 * (z2 > 0)
            grads["W2"] = h1.T @ dz2 + weight_decay * self.params["W2"]
            grads["b2"] = np.sum(dz2, axis=0)

            dh1 = dz2 @ self.params["W2"].T
            dz1 = dh1 * (z1 > 0)
            grads["W1"] = Xs.T @ dz1 + weight_decay * self.params["W1"]
            grads["b1"] = np.sum(dz1, axis=0)

            for k, g in grads.items():
                m[k] = b1 * m[k] + (1 - b1) * g
                v[k] = b2 * v[k] + (1 - b2) * (g * g)
                m_hat = m[k] / (1 - b1**step)
                v_hat = v[k] / (1 - b2**step)
                self.params[k] -= lr * m_hat / (np.sqrt(v_hat) + eps)

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        Xs = ((X - self.mean) / self.std).astype(np.float32)
        h1 = np.maximum(0.0, Xs @ self.params["W1"] + self.params["b1"])
        h2 = np.maximum(0.0, h1 @ self.params["W2"] + self.params["b2"])
        logits = h2 @ self.params["W3"] + self.params["b3"]
        return softmax(logits)

    def predict(self, X: np.ndarray) -> np.ndarray:
        return np.argmax(self.predict_proba(X), axis=1)


def export_onnx_model(model: NumpyMlpClassifier, out_path: Path) -> None:
    import onnx
    from onnx import TensorProto, helper, numpy_helper

    initializers = [
        numpy_helper.from_array(model.mean.astype(np.float32), name="scaler_mean"),
        numpy_helper.from_array(model.std.astype(np.float32), name="scaler_std"),
        numpy_helper.from_array(model.params["W1"].astype(np.float32), name="W1"),
        numpy_helper.from_array(model.params["b1"].astype(np.float32), name="b1"),
        numpy_helper.from_array(model.params["W2"].astype(np.float32), name="W2"),
        numpy_helper.from_array(model.params["b2"].astype(np.float32), name="b2"),
        numpy_helper.from_array(model.params["W3"].astype(np.float32), name="W3"),
        numpy_helper.from_array(model.params["b3"].astype(np.float32), name="b3"),
    ]

    nodes = [
        helper.make_node("Sub", ["float_input", "scaler_mean"], ["centered"]),
        helper.make_node("Div", ["centered", "scaler_std"], ["scaled"]),
        helper.make_node("Gemm", ["scaled", "W1", "b1"], ["z1"]),
        helper.make_node("Relu", ["z1"], ["h1"]),
        helper.make_node("Gemm", ["h1", "W2", "b2"], ["z2"]),
        helper.make_node("Relu", ["z2"], ["h2"]),
        helper.make_node("Gemm", ["h2", "W3", "b3"], ["logits"]),
        helper.make_node("Softmax", ["logits"], ["output_probability"], axis=1),
    ]

    graph = helper.make_graph(
        nodes=nodes,
        name="SignBridgeClassifier",
        inputs=[helper.make_tensor_value_info("float_input", TensorProto.FLOAT, [None, model.in_dim])],
        outputs=[helper.make_tensor_value_info("output_probability", TensorProto.FLOAT, [None, model.num_classes])],
        initializer=initializers,
    )
    onnx_model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 13)])
    onnx_model.ir_version = 8
    onnx.checker.check_model(onnx_model)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(onnx_model.SerializeToString())


def compute_metrics(
    y_true: np.ndarray, y_pred: np.ndarray, num_classes: int
) -> Tuple[float, float, float, float, List[List[int]]]:
    cm = np.zeros((num_classes, num_classes), dtype=int)
    for t, p in zip(y_true, y_pred):
        cm[int(t), int(p)] += 1

    acc = float(np.mean(y_true == y_pred)) if len(y_true) > 0 else 0.0
    precs, recs, f1s = [], [], []
    present = set(y_true.tolist()) | set(y_pred.tolist())
    for c in range(num_classes):
        if c not in present:
            continue
        tp = cm[c, c]
        fp = int(np.sum(cm[:, c]) - tp)
        fn = int(np.sum(cm[c, :]) - tp)
        p_c = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        r_c = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f_c = (2 * p_c * r_c / (p_c + r_c)) if (p_c + r_c) > 0 else 0.0
        precs.append(p_c)
        recs.append(r_c)
        f1s.append(f_c)

    return (
        acc,
        float(np.mean(precs)) if precs else 0.0,
        float(np.mean(recs)) if recs else 0.0,
        float(np.mean(f1s)) if f1s else 0.0,
        cm.tolist(),
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Train SignBridge AI Classifier (NumPy + ONNX)")
    parser.add_argument("--dataset", type=Path, default=Path("ml/datasets/processed/landmarks.npz"))
    parser.add_argument("--export-dir", type=Path, default=Path("ml/exports"))
    parser.add_argument("--public-dir", type=Path, default=None, help="Optional frontend public/models dir")
    parser.add_argument("--model-name", type=str, default="asl_sign_classifier.onnx")
    parser.add_argument("--meta-name", type=str, default="model_metadata.json")
    parser.add_argument("--demo-synthetic", action="store_true", help="Run pipeline with synthetic debug data")
    args = parser.parse_args()

    clip_count = None
    if args.demo_synthetic:
        print("[WARNING] Running with --demo-synthetic data. Metrics do NOT reflect real sign performance.")
        X, y_raw, signer_ids = generate_synthetic_debug_dataset()
        data_origin = "synthetic-pipeline-test"
    else:
        if not args.dataset.exists():
            raise FileNotFoundError(
                f"Dataset not found at {args.dataset}. Run collect_landmarks.py or pass --demo-synthetic."
            )
        data = np.load(args.dataset, allow_pickle=False)
        X, y_raw, signer_ids = data["X"], data["y"], data["signer_ids"]
        if "clip_ids" in data:
            clip_count = int(len(set(data["clip_ids"].tolist())))
        data_origin = str(args.dataset)

    labels = sorted(set(y_raw.tolist()))
    label_to_idx = {label: idx for idx, label in enumerate(labels)}
    y = np.array([label_to_idx[val] for val in y_raw], dtype=np.int64)

    X_train, X_test, y_train, y_test = split_by_signer(X, y, signer_ids)

    model = NumpyMlpClassifier(in_dim=X.shape[1], num_classes=len(labels))
    model.fit(X_train, y_train)

    latencies = []
    preds = []
    for row in X_test:
        t0 = time.perf_counter()
        preds.append(int(model.predict(row.reshape(1, -1))[0]))
        latencies.append((time.perf_counter() - t0) * 1000.0)
    y_pred = np.array(preds, dtype=np.int64)

    acc, prec, rec, f1, cm = compute_metrics(y_test, y_pred, len(labels))
    median_ms = float(np.median(latencies)) if latencies else 0.0

    unknown_rejection_rate = None
    if "UNKNOWN" in labels:
        unk_idx = labels.index("UNKNOWN")
        unk_mask = y_test == unk_idx
        if unk_mask.any():
            unknown_rejection_rate = float(np.mean(y_pred[unk_mask] == unk_idx))

    print(
        f"Dataset: {len(X)} samples ({len(labels)} classes"
        + (f", {clip_count} source Drive clips" if clip_count else "")
        + ")"
    )
    print(f"Held-out Grouped Split -> Train: {len(X_train)} | Test: {len(X_test)}")
    print(
        f"Held-out Accuracy: {acc:.4f} | Macro F1: {f1:.4f} | "
        f"Precision: {prec:.4f} | Recall: {rec:.4f} | Median Inference: {median_ms:.3f} ms"
    )

    # Fit final deployment model on full real dataset after logging held-out evaluation metrics
    if not args.demo_synthetic:
        model.fit(X, y)

    args.export_dir.mkdir(parents=True, exist_ok=True)
    metadata = {
        "labels": labels,
        "feature_dim": int(X.shape[1]),
        "sample_count": int(len(X)),
        "source_clip_count": clip_count,
        "data_origin": data_origin,
        "metrics": {
            "accuracy": round(acc, 4),
            "precision_macro": round(prec, 4),
            "recall_macro": round(rec, 4),
            "f1_macro": round(f1, 4),
            "unknown_rejection_rate": unknown_rejection_rate,
            "median_inference_ms": round(median_ms, 4),
        },
        "confusion_matrix": cm,
    }

    meta_path = args.export_dir / args.meta_name
    meta_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    onnx_path = args.export_dir / args.model_name
    export_onnx_model(model, onnx_path)
    print(f"Exported ONNX model to {onnx_path}")

    import onnxruntime as ort

    sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    in_name = sess.get_inputs()[0].name
    out_probs = sess.run(None, {in_name: X[:1].astype(np.float32)})[0]
    np_probs = model.predict_proba(X[:1].astype(np.float32))
    max_diff = float(np.max(np.abs(out_probs - np_probs)))
    print(
        f"Verified ONNX Runtime inference -> shape={out_probs.shape}, "
        f"prob_sum={float(np.sum(out_probs)):.4f}, max_diff_vs_numpy={max_diff:.2e}"
    )

    if args.public_dir is not None:
        args.public_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(onnx_path, args.public_dir / args.model_name)
        shutil.copy2(meta_path, args.public_dir / args.meta_name)
        print(f"Copied ONNX model & metadata to {args.public_dir}")


if __name__ == "__main__":
    main()
