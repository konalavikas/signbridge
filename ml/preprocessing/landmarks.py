"""Landmark normalization, sequence pooling, and signer-grouped dataset splitting."""
from __future__ import annotations

from typing import Tuple
import numpy as np


def normalize_hand_landmarks(landmarks: np.ndarray) -> np.ndarray:
    """
    Normalize a (21, 3) hand landmark array relative to wrist (0) and palm scale (0 -> 9).
    Returns a flattened 63-D float32 vector.
    """
    if landmarks.shape != (21, 3):
        raise ValueError(f"Expected shape (21, 3), got {landmarks.shape}")

    wrist = landmarks[0]
    middle_mcp = landmarks[9]
    palm_scale = float(np.linalg.norm(middle_mcp - wrist))
    if palm_scale < 1e-6:
        palm_scale = 1.0

    normalized = (landmarks - wrist) / palm_scale
    return normalized.reshape(-1).astype(np.float32)


def combine_two_hands(left_hand: np.ndarray | None, right_hand: np.ndarray | None) -> np.ndarray:
    """Combine left and right normalized hand vectors into a 126-D feature vector."""
    left_vec = (
        normalize_hand_landmarks(left_hand)
        if left_hand is not None
        else np.zeros(63, dtype=np.float32)
    )
    right_vec = (
        normalize_hand_landmarks(right_hand)
        if right_hand is not None
        else np.zeros(63, dtype=np.float32)
    )
    return np.concatenate([left_vec, right_vec], axis=0)


def pool_temporal_sequence(sequence: np.ndarray) -> np.ndarray:
    """Pool (T, 126) sequence into a fixed 126-D mean representation for MLP/ONNX inference."""
    if sequence.ndim != 2 or sequence.shape[1] != 126:
        raise ValueError(f"Expected (T, 126), got {sequence.shape}")
    return np.mean(sequence, axis=0).astype(np.float32)


def validate_dataset(X: np.ndarray, y: np.ndarray, signer_ids: np.ndarray) -> None:
    if len(X) == 0 or len(X) != len(y) or len(X) != len(signer_ids):
        raise ValueError("Dataset arrays X, y, and signer_ids must be non-empty and equal length.")
    if np.isnan(X).any() or np.isinf(X).any():
        raise ValueError("Dataset contains NaN or Inf values.")
    if len(np.unique(signer_ids)) < 2:
        raise ValueError("At least 2 distinct signer_ids are required to prevent data leakage.")


def split_by_signer(
    X: np.ndarray,
    y: np.ndarray,
    signer_ids: np.ndarray,
    test_size: float = 0.25,
    random_state: int = 42,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Pure-NumPy grouped train/test split ensuring no signer_id/clip-half overlaps
    between train and test splits, while keeping classes represented in both splits
    when multiple distinct groups exist.
    """
    validate_dataset(X, y, signer_ids)
    rng = np.random.default_rng(random_state)

    unique_groups = np.unique(signer_ids)
    # Build group -> indices mapping
    group_to_indices = {g: np.where(signer_ids == g)[0] for g in unique_groups}

    # Check if groups are shared across all classes (multi-class signer groups like synthetic tests)
    # vs per-clip groups (clip0_h0, clip0_h1).
    mean_classes_per_group = np.mean([len(np.unique(y[idxs])) for idxs in group_to_indices.values()])

    if mean_classes_per_group > 1.5:
        shuffled = unique_groups.copy()
        rng.shuffle(shuffled)
        n_test_groups = max(1, int(round(len(shuffled) * test_size)))
        test_groups = set(shuffled[:n_test_groups].tolist())
    else:
        # Per-class grouped split: for each class with >= 2 groups, hold out ~test_size of its groups
        test_groups = set()
        for cls in np.unique(y):
            cls_mask = y == cls
            cls_groups = np.unique(signer_ids[cls_mask])
            if len(cls_groups) < 2:
                continue
            shuffled_cls = cls_groups.copy()
            rng.shuffle(shuffled_cls)
            n_holdout = max(1, min(len(shuffled_cls) - 1, int(round(len(shuffled_cls) * test_size))))
            test_groups.update(shuffled_cls[:n_holdout].tolist())

    is_test = np.array([g in test_groups for g in signer_ids], dtype=bool)
    train_idx = np.where(~is_test)[0]
    test_idx = np.where(is_test)[0]
    return X[train_idx], X[test_idx], y[train_idx], y[test_idx]
