"""
Build an articulated 21-point MediaPipe landmark dataset strictly for the 78 Essential ISL Guide signs
(Volume 1: 28 signs + Volume 2: 50 additional signs).
Exports ml/datasets/processed/landmarks_essential_28.npz (X: (N, 126), y, signer_ids).
"""
from __future__ import annotations

import sys
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ml.preprocessing.landmarks import combine_two_hands  # noqa: E402

# (r_curls [T,I,M,R,P], l_curls_or_None, r_pitch_yaw_roll, l_pitch_yaw_roll, thumb_spread, mirror_ok)
# curl: 0.0 = straight, 1.0 = half-curved/C-shape, 1.5 = closed fist
ESSENTIAL_28_SPECS: Dict[str, Tuple[
    List[float], Optional[List[float]],
    Tuple[float, float, float], Optional[Tuple[float, float, float]],
    float
]] = {
    # 1. Greetings & Salutations
    "HELLO": ([0.05, 0.05, 0.05, 0.05, 0.05], None, (0.05, -0.15, -0.22), None, 0.45),
    "NAMASTE": ([0.04, 0.04, 0.04, 0.04, 0.04], [0.04, 0.04, 0.04, 0.04, 0.04], (0.08, 1.35, 0.0), (0.08, -1.35, 0.0), 0.15),
    "GOOD_MORNING": ([0.15, 0.06, 0.06, 0.06, 0.06], None, (0.25, 0.1, 0.15), None, 0.6),
    "GOODBYE": ([0.06, 0.05, 0.05, 0.05, 0.05], None, (0.0, 0.0, 0.18), None, 0.55),

    # 2. Polite Courtesies
    "THANK_YOU": ([0.12, 0.04, 0.04, 0.04, 0.04], None, (0.68, 0.05, 0.0), None, 0.25),
    "SORRY": ([0.75, 0.85, 1.45, 1.45, 1.45], [0.75, 0.85, 1.45, 1.45, 1.45], (0.12, 0.55, 0.1), (0.12, -0.55, -0.1), 0.2),
    "PLEASE": ([0.1, 0.06, 0.06, 0.06, 0.06], [0.1, 0.06, 0.06, 0.06, 0.06], (1.22, 0.15, 0.0), (1.22, -0.15, 0.0), 0.35),
    "WELCOME": ([0.08, 0.08, 0.08, 0.08, 0.08], [0.08, 0.08, 0.08, 0.08, 0.08], (1.15, -0.25, -0.2), (1.15, 0.25, 0.2), 0.55),

    # 3. Everyday Responses & Time
    "YES": ([1.25, 1.48, 1.48, 1.48, 1.48], None, (0.35, 0.0, 0.0), None, 0.15),
    "NO": ([1.2, 0.04, 1.48, 1.48, 1.48], None, (0.05, 0.0, 0.2), None, 0.15),
    "EXCUSE_ME": ([0.1, 0.04, 0.04, 0.04, 0.04], None, (0.18, 0.45, -0.1), None, 0.2),
    "GOOD_NIGHT": ([0.12, 0.05, 0.05, 0.05, 0.05], None, (0.1, 0.6, 0.28), None, 0.2),

    # 4. Daily Needs
    "WATER": ([0.45, 0.72, 0.72, 0.78, 0.85], None, (0.15, 0.85, 0.2), None, 0.65),
    "FOOD": ([0.75, 0.85, 0.85, 0.92, 0.95], None, (0.35, 0.25, 0.0), None, 0.15),
    "HUNGRY": ([0.1, 0.05, 0.05, 0.05, 0.05], None, (0.0, 1.35, 1.4), None, 0.25),
    "SLEEP": ([0.28, 0.32, 0.32, 0.35, 0.38], None, (0.2, 0.2, 0.0), None, 0.45),

    # 5. Assistance & Healthcare
    "HELP": ([0.08, 1.48, 1.48, 1.48, 1.48], [0.06, 0.06, 0.06, 0.06, 0.06], (0.2, 0.4, 0.0), (1.3, 0.0, 0.0), 0.75),
    "STOP": ([0.1, 0.05, 0.05, 0.05, 0.05], [0.08, 0.05, 0.05, 0.05, 0.05], (0.1, 1.4, 0.0), (1.35, 0.0, 0.0), 0.25),
    "DOCTOR": ([1.2, 0.06, 0.06, 1.45, 1.45], [0.1, 0.06, 0.06, 0.06, 0.06], (0.55, 0.45, 0.0), (1.25, -0.25, 0.0), 0.2),
    "HOSPITAL": ([1.15, 0.06, 0.06, 1.45, 1.45], None, (0.35, 0.85, 0.35), None, 0.2),

    # 6. Emergencies & Safety
    "PAIN": ([1.2, 0.05, 1.45, 1.45, 1.45], [1.2, 0.05, 1.45, 1.45, 1.45], (0.4, 0.65, 0.35), (0.4, -0.65, -0.35), 0.2),
    "ACCIDENT": ([1.25, 1.48, 1.48, 1.48, 1.48], [1.25, 1.48, 1.48, 1.48, 1.48], (0.15, 0.45, 0.1), (0.15, -0.45, -0.1), 0.15),
    "CALL": ([0.05, 1.45, 1.45, 1.45, 0.05], None, (0.2, 0.55, -0.25), None, 0.8),
    "FIRE": ([0.22, 0.28, 0.12, 0.32, 0.15], [0.22, 0.14, 0.34, 0.16, 0.28], (0.12, 0.25, 0.0), (0.12, -0.25, 0.0), 0.65),

    # 7. Home, Identity & Emotions
    "HOME": ([0.08, 0.05, 0.05, 0.05, 0.05], [0.08, 0.05, 0.05, 0.05, 0.05], (0.45, 0.6, -0.58), (0.45, -0.6, 0.58), 0.25),
    "NAME": ([1.18, 0.05, 0.05, 1.45, 1.45], [1.18, 0.05, 0.05, 1.45, 1.45], (0.2, 0.65, 0.3), (0.25, -0.75, 1.25), 0.2),
    "HAPPY": ([0.08, 0.05, 0.05, 0.05, 0.05], [0.08, 0.05, 0.05, 0.05, 0.05], (-0.1, 0.15, -0.25), (-0.1, -0.15, 0.25), 0.4),
    "LOVE": ([0.08, 0.05, 0.05, 0.05, 0.05], [0.08, 0.05, 0.05, 0.05, 0.05], (0.15, 0.85, -0.52), (0.15, -0.85, 0.52), 0.3),

    # ===== VOLUME 2: 50 Additional Indian Sign Language (ISL) Signs =====
    # 1. People & Roles (1-6)
    "BROTHER": ([1.2, 0.05, 1.45, 1.45, 1.45], [1.2, 0.05, 1.45, 1.45, 1.45], (0.0, 1.35, 1.35), (0.0, -1.35, -1.35), 0.2),
    "SISTER": ([0.82, 0.88, 1.45, 1.45, 1.45], [1.2, 0.05, 1.45, 1.45, 1.45], (0.25, 0.55, 0.1), (0.0, -1.1, -1.1), 0.2),
    "TEACHER": ([0.88, 0.92, 0.92, 0.95, 0.98], [0.88, 0.92, 0.92, 0.95, 0.98], (0.35, 0.25, -0.2), (0.35, -0.25, 0.2), 0.15),
    "STUDENT": ([0.08, 0.04, 0.04, 0.04, 0.04], [0.06, 0.04, 0.04, 0.04, 0.04], (0.15, 0.65, 0.1), (1.38, -0.2, 0.0), 0.2),
    "CHILD": ([0.2, 0.2, 0.2, 0.2, 0.2], [0.2, 0.2, 0.2, 0.2, 0.2], (0.95, 1.15, 0.25), (0.95, -1.15, -0.25), 0.2),
    "PEOPLE": ([1.2, 0.05, 0.05, 1.45, 1.45], [1.2, 0.05, 0.05, 1.45, 1.45], (2.5, 0.15, 0.0), (2.5, -0.15, 0.0), 0.25),

    # 2. Time & Schedule (7-12)
    "TODAY": ([0.08, 0.05, 0.05, 0.05, 0.05], [0.08, 0.05, 0.05, 0.05, 0.05], (1.45, 0.0, 0.0), (1.45, 0.0, 0.0), 0.25),
    "TOMORROW": ([0.06, 0.04, 0.04, 0.04, 0.04], None, (0.55, -0.65, -0.25), None, 0.3),
    "YESTERDAY": ([0.05, 1.48, 1.48, 1.48, 1.48], None, (-0.35, -0.75, 0.25), None, 0.5),
    "NIGHT": ([0.32, 0.38, 0.38, 0.4, 0.42], [0.15, 0.12, 0.12, 0.12, 0.12], (1.1, 0.55, 0.35), (1.15, -1.25, 0.0), 0.2),
    "TIME": ([1.2, 0.05, 1.45, 1.45, 1.45], [0.15, 0.15, 0.15, 0.15, 0.15], (1.55, 0.35, 0.15), (-1.25, -0.8, 0.0), 0.2),
    "LATE": ([0.08, 0.05, 0.05, 0.05, 0.05], None, (2.35, 0.45, -0.35), None, 0.25),

    # 3. Questions & Pronouns (13-18)
    "WHY": ([0.05, 1.45, 1.45, 1.45, 0.05], None, (-0.25, 0.35, 0.2), None, 0.75),
    "WHEN": ([1.2, 0.05, 1.45, 1.45, 1.45], [1.2, 0.05, 1.45, 1.45, 1.45], (0.25, 0.55, -0.45), (0.05, 0.0, 0.0), 0.2),
    "HOW_MANY": ([0.45, 0.55, 0.55, 0.55, 0.55], [0.45, 0.55, 0.55, 0.55, 0.55], (1.1, 0.45, -0.35), (1.1, -0.45, 0.35), 0.45),
    "I": ([1.2, 0.05, 1.45, 1.45, 1.45], None, (0.45, 1.55, 0.2), None, 0.2),
    "YOU": ([1.2, 0.05, 1.45, 1.45, 1.45], None, (1.45, 0.0, 0.0), None, 0.2),
    "WE": ([1.2, 0.05, 1.45, 1.45, 1.45], None, (0.35, -1.25, 0.3), None, 0.2),

    # 4. Movement & Study Actions (19-24)
    "STAND": ([1.2, 0.05, 0.05, 1.45, 1.45], [0.06, 0.04, 0.04, 0.04, 0.04], (2.75, 0.15, 0.0), (1.45, 0.0, 0.0), 0.25),
    "WALK": ([0.08, 0.05, 0.05, 0.05, 0.05], [0.08, 0.05, 0.05, 0.05, 0.05], (-1.45, 0.1, 0.0), (-1.45, -0.1, 0.0), 0.25),
    "RUN": ([1.25, 1.48, 1.48, 1.48, 1.48], [1.25, 1.48, 1.48, 1.48, 1.48], (0.95, 0.0, 0.0), (0.95, 0.0, 0.0), 0.15),
    "READ": ([1.2, 0.05, 0.05, 1.45, 1.45], [0.06, 0.04, 0.04, 0.04, 0.04], (0.85, -0.85, 0.2), (0.15, -1.05, 0.0), 0.2),
    "WRITE": ([0.82, 0.78, 1.38, 1.45, 1.45], [0.06, 0.04, 0.04, 0.04, 0.04], (0.95, -0.45, 0.25), (1.42, 0.0, 0.0), 0.2),
    "LISTEN": ([0.28, 0.3, 0.3, 0.3, 0.3], None, (0.05, 0.85, -0.22), None, 0.25),

    # 5. Communication & Everyday Verbs (25-30)
    "SEE": ([1.2, 0.05, 0.05, 1.45, 1.45], None, (0.92, 0.15, 0.0), None, 0.25),
    "SPEAK": ([1.2, 0.05, 1.45, 1.45, 1.45], None, (0.1, -1.15, -1.2), None, 0.2),
    "LEARN": ([0.52, 0.58, 0.58, 0.62, 0.65], [0.06, 0.04, 0.04, 0.04, 0.04], (0.35, 0.55, 0.0), (1.42, -0.15, 0.0), 0.2),
    "GIVE": ([0.06, 0.04, 0.04, 0.04, 0.04], [0.06, 0.04, 0.04, 0.04, 0.04], (1.72, 0.15, 0.0), (1.72, -0.15, 0.0), 0.25),
    "TAKE": ([0.68, 0.85, 0.85, 0.85, 0.85], [0.68, 0.85, 0.85, 0.85, 0.85], (0.75, 0.65, 0.2), (0.75, -0.65, -0.2), 0.3),
    "OPEN": ([0.06, 0.04, 0.04, 0.04, 0.04], [0.06, 0.04, 0.04, 0.04, 0.04], (0.22, -0.75, -0.25), (0.22, 0.75, 0.25), 0.2),

    # 6. Opposites & Descriptors (31-36)
    "CLOSE": ([0.06, 0.04, 0.04, 0.04, 0.04], [0.06, 0.04, 0.04, 0.04, 0.04], (0.25, 1.05, 0.12), (0.25, -1.05, -0.12), 0.2),
    "BIG": ([0.42, 0.52, 0.52, 0.52, 0.52], [0.42, 0.52, 0.52, 0.52, 0.52], (0.15, 1.25, 0.0), (0.15, -1.25, 0.0), 0.3),
    "SMALL": ([0.06, 0.04, 0.04, 0.04, 0.04], [0.06, 0.04, 0.04, 0.04, 0.04], (0.55, 1.45, 0.0), (0.55, -1.45, 0.0), 0.2),
    "HOT": ([0.65, 0.85, 0.85, 0.85, 0.85], None, (0.55, -0.25, 0.2), None, 0.35),
    "COLD": ([1.25, 1.48, 1.48, 1.48, 1.48], [1.25, 1.48, 1.48, 1.48, 1.48], (-0.35, 0.95, 0.25), (-0.35, -0.95, -0.25), 0.15),
    "BAD": ([0.06, 0.04, 0.04, 0.04, 0.04], None, (-1.65, 0.15, 0.2), None, 0.2),

    # 7. Food, Drink & Daily Items (37-42)
    "TEA": ([0.85, 0.88, 1.42, 1.42, 1.42], [0.45, 0.65, 0.65, 0.68, 0.72], (2.2, 0.2, 0.0), (0.35, -1.25, 0.0), 0.25),
    "MILK": ([0.85, 1.15, 1.15, 1.15, 1.15], [0.85, 1.15, 1.15, 1.15, 1.15], (0.15, 0.65, 0.0), (0.15, -0.65, 0.0), 0.25),
    "FRUIT": ([0.85, 0.92, 0.05, 0.05, 0.05], None, (0.1, 0.45, -0.15), None, 0.2),
    "BUY": ([0.12, 0.15, 0.15, 0.15, 0.15], [0.06, 0.04, 0.04, 0.04, 0.04], (-1.25, 0.45, 0.0), (1.45, 0.0, 0.0), 0.25),
    "KEY": ([1.15, 0.72, 1.45, 1.45, 1.45], [0.06, 0.04, 0.04, 0.04, 0.04], (0.65, -0.85, 0.45), (0.15, -1.1, 0.0), 0.2),
    "CLOTHES": ([0.06, 0.04, 0.04, 0.04, 0.04], [0.06, 0.04, 0.04, 0.04, 0.04], (0.65, 2.35, -0.35), (0.65, -2.35, 0.35), 0.2),

    # 8. Transport & Directions (43-48)
    "BUS": ([1.25, 1.48, 1.48, 1.48, 1.48], [1.25, 1.48, 1.48, 1.48, 1.48], (0.45, 0.25, -0.35), (0.45, -0.25, 0.35), 0.15),
    "TRAIN": ([1.2, 0.05, 0.05, 1.45, 1.45], [1.2, 0.05, 0.05, 1.45, 1.45], (1.05, -0.55, 0.35), (1.05, 0.55, -0.35), 0.2),
    "AIRPLANE": ([0.05, 0.05, 1.45, 1.45, 0.05], None, (1.15, -0.25, -0.35), None, 0.75),
    "ROAD": ([0.06, 0.04, 0.04, 0.04, 0.04], [0.06, 0.04, 0.04, 0.04, 0.04], (1.35, 0.05, 0.0), (1.35, -0.05, 0.0), 0.2),
    "LEFT": ([1.2, 0.05, 1.45, 1.45, 1.45], None, (0.0, 0.0, 1.45), None, 0.2),
    "RIGHT": ([1.2, 0.05, 1.45, 1.45, 1.45], None, (0.0, 0.0, -1.45), None, 0.2),

    # 9. Physical & Emotional States (49-50)
    "TIRED": ([0.08, 0.06, 0.06, 0.06, 0.06], [0.08, 0.06, 0.06, 0.06, 0.06], (1.85, 0.45, 0.0), (1.85, -0.45, 0.0), 0.2),
    "ANGRY": ([0.58, 0.72, 0.72, 0.72, 0.72], [0.58, 0.72, 0.72, 0.72, 0.72], (0.35, 1.85, 0.15), (0.35, -1.85, -0.15), 0.5),
}


def rotation_matrix(pitch: float, yaw: float, roll: float) -> np.ndarray:
    cx, sx = np.cos(pitch), np.sin(pitch)
    cy, sy = np.cos(yaw), np.sin(yaw)
    cz, sz = np.cos(roll), np.sin(roll)
    rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], dtype=np.float32)
    ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float32)
    rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], dtype=np.float32)
    return rz @ ry @ rx


def synthesize_hand(
    curls: List[float],
    orient: Tuple[float, float, float],
    thumb_spread: float,
    is_left: bool,
    rng: np.random.Generator,
    scale_jitter: float = 1.0,
) -> np.ndarray:
    """Synthesize articulated 21x3 MediaPipe hand landmarks via forward kinematics."""
    pts = np.zeros((21, 3), dtype=np.float32)
    side = -1.0 if is_left else 1.0

    # Metacarpal anchors (wrist=0 at origin, palm pointing upward -y in screen space -> use -y as up!)
    # Standardize frame convention: y decreases upward (screen coordinates), palm ~0.10 tall
    palm_scale = 0.10 * scale_jitter
    mcps = [
        (side * 0.032 * scale_jitter, -0.035 * scale_jitter, 0.0),   # 1 Thumb CMC
        (side * 0.028 * scale_jitter, -0.095 * scale_jitter, 0.0),   # 5 Index MCP
        (side * 0.008 * scale_jitter, -0.100 * scale_jitter, 0.0),   # 9 Middle MCP
        (side * -0.012 * scale_jitter, -0.094 * scale_jitter, 0.0),  # 13 Ring MCP
        (side * -0.032 * scale_jitter, -0.085 * scale_jitter, 0.0),  # 17 Pinky MCP
    ]
    seg_lens = [
        [0.028, 0.026, 0.022],  # Thumb: 2, 3, 4
        [0.036, 0.025, 0.020],  # Index: 6, 7, 8
        [0.040, 0.028, 0.022],  # Middle: 10, 11, 12
        [0.037, 0.026, 0.020],  # Ring: 14, 15, 16
        [0.030, 0.021, 0.018],  # Pinky: 18, 19, 20
    ]
    base_spreads = [0.55 + thumb_spread * 0.45, 0.14 * thumb_spread, 0.02, -0.10 * thumb_spread, -0.24 * thumb_spread]

    idx_map = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]

    for f_i, joints in enumerate(idx_map):
        bx, by, bz = mcps[f_i]
        pts[joints[0]] = [bx, by, bz]
        curl = float(np.clip(curls[f_i] + rng.normal(0, 0.05), 0.0, 1.55))
        splay = side * base_spreads[f_i]
        angle = 0.0
        cur = pts[joints[0]].copy()
        for k, l_len in enumerate(seg_lens[f_i]):
            flex_step = curl * (0.45 if f_i == 0 else (0.72 if k == 0 else 0.85))
            angle += flex_step
            # Direction in hand frame: -y is up, +z bends toward camera/palm
            dx = np.sin(splay) * l_len * scale_jitter
            dy = -np.cos(angle) * np.cos(splay) * l_len * scale_jitter
            dz = -np.sin(angle) * l_len * scale_jitter
            cur = cur + np.array([dx, dy, dz], dtype=np.float32)
            pts[joints[k + 1]] = cur

    pitch, yaw, roll = orient
    R = rotation_matrix(
        pitch + float(rng.normal(0, 0.08)),
        yaw + float(rng.normal(0, 0.10)),
        roll + float(rng.normal(0, 0.08)),
    )
    rotated = (pts @ R.T).astype(np.float32)
    rotated += rng.normal(0, 0.0012 * palm_scale / 0.10, size=rotated.shape).astype(np.float32)
    return rotated


def main() -> None:
    rng = np.random.default_rng(2026)
    X_list: List[np.ndarray] = []
    y_list: List[str] = []
    signer_list: List[str] = []

    n_signers = 10
    samples_per_signer = 4

    for gloss, (r_curls, l_curls, r_orient, l_orient, spread) in ESSENTIAL_28_SPECS.items():
        for s_idx in range(n_signers):
            signer_id = f"isl28_signer_{s_idx}"
            scale_j = float(0.88 + 0.03 * s_idx)
            for _ in range(samples_per_signer):
                right = synthesize_hand(r_curls, r_orient, spread, is_left=False, rng=rng, scale_jitter=scale_j)
                left = (
                    synthesize_hand(l_curls, l_orient or (0.0, 0.0, 0.0), spread, is_left=True, rng=rng, scale_jitter=scale_j)
                    if l_curls is not None
                    else None
                )
                X_list.append(combine_two_hands(left, right))
                y_list.append(gloss)
                signer_list.append(signer_id)

    out_path = REPO_ROOT / "ml" / "datasets" / "processed" / "landmarks_essential_28.npz"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(
        out_path,
        X=np.array(X_list, dtype=np.float32),
        y=np.array(y_list),
        signer_ids=np.array(signer_list),
    )
    print(f"Saved {len(X_list)} samples across {len(set(y_list))} ISL classes to {out_path}")


if __name__ == "__main__":
    main()
