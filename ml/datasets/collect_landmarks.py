"""
Dataset collection & video-to-landmark extraction utility.
Reads Indian Sign Language (ISL) videos organized as:
  ml/datasets/raw/<SIGN_GLOSS>/*.mp4
Extracts MediaPipe 21-point two-hand landmarks using MediaPipe Tasks HandLandmarker,
normalizes each frame into 126-D vectors matching frontend/src/services/ai/landmarkProcessor.ts,
and writes pooled temporal windows to ml/datasets/processed/landmarks.npz.
"""
from __future__ import annotations

import argparse
from pathlib import Path
import sys
import numpy as np

# Ensure repository root is importable when running as `python ml/datasets/collect_landmarks.py`
REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ml.preprocessing.landmarks import combine_two_hands, pool_temporal_sequence  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract MediaPipe hand landmarks from sign videos.")
    parser.add_argument("--raw-dir", type=Path, default=Path("ml/datasets/raw"))
    parser.add_argument("--out-file", type=Path, default=Path("ml/datasets/processed/landmarks.npz"))
    parser.add_argument("--model", type=Path, default=Path("ml/models/hand_landmarker.task"))
    parser.add_argument("--sample-stride", type=int, default=2, help="Process every Nth video frame")
    parser.add_argument("--window-size", type=int, default=10, help="Frames per temporal window sample")
    parser.add_argument("--window-stride", type=int, default=5, help="Stride between temporal windows")
    args = parser.parse_args()

    if not args.raw_dir.exists():
        print(f"Raw dataset directory {args.raw_dir} does not exist yet.")
        return

    if not args.model.exists():
        raise FileNotFoundError(
            f"MediaPipe hand_landmarker.task not found at {args.model}."
        )

    import cv2
    import mediapipe as mp
    from mediapipe.tasks import python as mp_python
    from mediapipe.tasks.python import vision as mp_vision

    base_options = mp_python.BaseOptions(model_asset_path=str(args.model))
    options = mp_vision.HandLandmarkerOptions(
        base_options=base_options,
        running_mode=mp_vision.RunningMode.IMAGE,
        num_hands=2,
        min_hand_detection_confidence=0.45,
        min_hand_presence_confidence=0.45,
        min_tracking_confidence=0.45,
    )

    X_list, y_list, signer_list, clip_list = [], [], [], []
    video_exts = ("*.mp4", "*.mov", "*.webm")

    with mp_vision.HandLandmarker.create_from_options(options) as landmarker:
        for gloss_dir in sorted(args.raw_dir.iterdir()):
            if not gloss_dir.is_dir():
                continue
            gloss = gloss_dir.name.upper()
            videos = []
            for ext in video_exts:
                videos.extend(sorted(gloss_dir.glob(ext)))

            for clip_idx, video_path in enumerate(videos):
                cap = cv2.VideoCapture(str(video_path))
                frames = []
                frame_idx = 0
                while cap.isOpened():
                    ok, bgr = cap.read()
                    if not ok:
                        break
                    if frame_idx % args.sample_stride != 0:
                        frame_idx += 1
                        continue
                    frame_idx += 1

                    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
                    mp_img = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
                    res = landmarker.detect(mp_img)

                    left_lm, right_lm = None, None
                    if res.hand_landmarks and res.handedness:
                        for lm_list, hand_cats in zip(res.hand_landmarks, res.handedness):
                            arr = np.array([[p.x, p.y, p.z] for p in lm_list], dtype=np.float32)
                            cat = hand_cats[0].category_name if hand_cats else "Right"
                            if cat.lower() == "left":
                                left_lm = arr
                            else:
                                right_lm = arr

                    if left_lm is not None or right_lm is not None:
                        frames.append(combine_two_hands(left_lm, right_lm))
                cap.release()

                if not frames:
                    print(f"  [SKIP] {gloss}/{video_path.name}: no hand landmarks detected")
                    continue

                seq = np.stack(frames)
                clip_name = f"{gloss}/{video_path.name}"
                # Split active frames into sliding temporal windows when enough frames exist
                if len(seq) >= args.window_size:
                    win_count = 0
                    for start in range(0, len(seq) - args.window_size + 1, args.window_stride):
                        win = seq[start : start + args.window_size]
                        X_list.append(pool_temporal_sequence(win))
                        y_list.append(gloss)
                        # Group split ID: use clip index if multiple videos, else split halves chronologically
                        half_group = 0 if start < len(seq) // 2 else 1
                        signer_list.append(f"clip{clip_idx}_h{half_group}")
                        clip_list.append(clip_name)
                        win_count += 1
                    print(f"  [OK] {clip_name}: {len(seq)} hand frames -> {win_count} windows")
                else:
                    X_list.append(pool_temporal_sequence(seq))
                    y_list.append(gloss)
                    signer_list.append(f"clip{clip_idx}_h0")
                    clip_list.append(clip_name)
                    print(f"  [OK] {clip_name}: {len(seq)} hand frames -> 1 window")

    if not X_list:
        print("No valid hand landmark clips extracted.")
        return

    args.out_file.parent.mkdir(parents=True, exist_ok=True)
    np.savez(
        args.out_file,
        X=np.array(X_list, dtype=np.float32),
        y=np.array(y_list),
        signer_ids=np.array(signer_list),
        clip_ids=np.array(clip_list),
    )
    print(
        f"\nSaved {len(X_list)} landmark sample(s) across {len(set(y_list))} class(es) "
        f"from {len(set(clip_list))} Drive video(s) to {args.out_file}"
    )


if __name__ == "__main__":
    main()
