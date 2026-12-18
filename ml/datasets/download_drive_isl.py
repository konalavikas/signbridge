"""
Download Indian Sign Language (ISL) reference videos from the public Google Drive
folders defined in frontend/src/data/islDriveLibrary.ts for MediaPipe training.

Downloads target vocabulary clips (and logs unreachable 404 folders transparently)
into ml/datasets/raw/<GLOSS>/<video_file>.mp4 alongside a drive_manifest.json.
"""
from __future__ import annotations

import argparse
import json
import re
import time
from pathlib import Path
from typing import Dict, List

import httpx

DEFAULT_TARGETS = {
    # Everyday & Conversational
    "come", "drink", "eat", "go", "good", "me", "milk", "morning",
    "mother", "please", "sorry", "tea", "thank_you", "thanks", "time",
    "wait", "walk", "water", "what", "where", "work", "yes", "you",
    # Public Service & Emergency
    "doctor", "emergency", "pain", "police", "school", "stop",
    # Common actions / objects across live folders (A, C, D, E, G, I, M, P, Q, S, T, U, V, W, Y, Z)
    "ask", "car", "child", "city", "close", "cold", "india", "open",
    "question", "sign", "student", "teacher", "write",
}

CANONICAL_GLOSS = {
    "thanks": "THANK_YOU",
    "thank_you": "THANK_YOU",
    "eat": "FOOD",
    "drink": "WATER",
}


def load_drive_folders(ts_path: Path) -> List[Dict[str, str]]:
    text = ts_path.read_text(encoding="utf-8")
    pairs = re.findall(r"folderName:\s*'([A-Z])'.*?folders/([a-zA-Z0-9_-]+)", text)
    return [{"letter": letter, "folder_id": fid} for letter, fid in pairs]


def normalize_stem(filename: str) -> str:
    stem = re.sub(r"\.[^.]+$", "", filename).strip().lower()
    stem = re.sub(r"_\(sign_\d+\)$", "", stem)
    stem = re.sub(r"_\d+$", "", stem)
    return stem


def download_file(client: httpx.Client, file_id: str, dest: Path) -> bool:
    if dest.exists() and dest.stat().st_size > 10_000:
        return True
    dest.parent.mkdir(parents=True, exist_ok=True)
    url = f"https://drive.google.com/uc?export=download&id={file_id}"
    for attempt in range(3):
        try:
            resp = client.get(url, timeout=45.0)
            ctype = resp.headers.get("content-type", "")
            if resp.status_code == 200 and ("video" in ctype or "octet-stream" in ctype) and len(resp.content) > 10_000:
                dest.write_bytes(resp.content)
                return True
            # Handle Google Drive confirm token HTML if large file warning occurs
            confirm = re.search(r'name="confirm"\s+value="([^"]+)"', resp.text or "")
            if confirm:
                resp2 = client.get(f"{url}&confirm={confirm.group(1)}", timeout=60.0)
                if resp2.status_code == 200 and len(resp2.content) > 10_000:
                    dest.write_bytes(resp2.content)
                    return True
        except Exception as exc:
            print(f"  Retry {attempt + 1} downloading {dest.name}: {exc}")
            time.sleep(1.0 * (attempt + 1))
    return False


def main() -> None:
    parser = argparse.ArgumentParser(description="Download ISL Drive videos matching core vocabulary.")
    parser.add_argument(
        "--isl-lib",
        type=Path,
        default=Path("frontend/src/data/islDriveLibrary.ts"),
    )
    parser.add_argument("--out-dir", type=Path, default=Path("ml/datasets/raw"))
    parser.add_argument("--max-per-class", type=int, default=4)
    args = parser.parse_args()

    folders = load_drive_folders(args.isl_lib)
    manifest = {"downloaded": [], "unavailable_folders": [], "scanned_folders": {}}

    with httpx.Client(
        timeout=20.0,
        follow_redirects=True,
        headers={"User-Agent": "Mozilla/5.0"},
        limits=httpx.Limits(max_keepalive_connections=0, max_connections=10),
    ) as client:
        class_counts: Dict[str, int] = {}
        for item in folders:
            letter, fid = item["letter"], item["folder_id"]
            text = None
            status_code = None
            for attempt in range(3):
                try:
                    resp = client.get(f"https://drive.google.com/embeddedfolderview?id={fid}")
                    status_code = resp.status_code
                    if resp.status_code == 200:
                        text = resp.text
                        break
                    if resp.status_code == 404:
                        break
                except Exception:
                    time.sleep(0.8 * (attempt + 1))

            if not text:
                manifest["unavailable_folders"].append({"letter": letter, "folder_id": fid, "status": status_code})
                print(f"Folder {letter}: unavailable (HTTP {status_code})")
                continue

            entries = re.findall(
                r'href="https://drive\.google\.com/file/d/([^"/]+)/[^"]*"[^>]*>.*?flip-entry-title[^>]*>([^<]+)<',
                text,
                re.S,
            )
            manifest["scanned_folders"][letter] = len(entries)
            print(f"Folder {letter}: indexed {len(entries)} videos")

            for file_id, title in entries:
                if not title.lower().endswith((".mp4", ".mov", ".webm")):
                    continue
                base = normalize_stem(title)
                if base not in DEFAULT_TARGETS and base != letter.lower():
                    continue
                gloss = CANONICAL_GLOSS.get(base, base.upper())
                if class_counts.get(gloss, 0) >= args.max_per_class:
                    continue

                safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "_", title)
                dest = args.out_dir / gloss / safe_name
                print(f"  Downloading [{gloss}] {title} ...")
                if download_file(client, file_id, dest):
                    class_counts[gloss] = class_counts.get(gloss, 0) + 1
                    manifest["downloaded"].append(
                        {"gloss": gloss, "folder": letter, "title": title, "file_id": file_id, "path": str(dest)}
                    )

    args.out_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = args.out_dir / "drive_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"\nDone. Downloaded {len(manifest['downloaded'])} clip(s) across {len(class_counts)} class(es).")
    print(f"Manifest saved to {manifest_path}")


if __name__ == "__main__":
    main()
