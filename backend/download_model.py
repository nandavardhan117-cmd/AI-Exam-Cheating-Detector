# -*- coding: utf-8 -*-
"""
Script to download the YOLOv8n model on first run.
Run: python download_model.py

NOTE: If PyTorch/torch DLL errors occur (needs Visual C++ Redistributable),
this script downloads the model directly from GitHub instead.
"""
import os
import sys
import urllib.request

MODEL_URL = "https://github.com/ultralytics/assets/releases/download/v0.0.0/yolov8n.pt"


def download_yolo_model():
    """Download yolov8n.pt to models/ directory."""
    models_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models')
    os.makedirs(models_dir, exist_ok=True)
    model_path = os.path.join(models_dir, 'yolov8n.pt')

    if os.path.exists(model_path):
        size_mb = os.path.getsize(model_path) / (1024 * 1024)
        print(f"[OK] Model already exists: {model_path} ({size_mb:.1f} MB)")
        return model_path

    print(f"[*] Downloading YOLOv8n model from GitHub...")
    print(f"    URL: {MODEL_URL}")
    print(f"    Destination: {model_path}")

    try:
        def _progress(block_num, block_size, total_size):
            downloaded = block_num * block_size
            pct = min(downloaded / total_size * 100, 100) if total_size > 0 else 0
            print(f"\r    Progress: {pct:.1f}% ({downloaded // 1024} KB)", end='', flush=True)

        urllib.request.urlretrieve(MODEL_URL, model_path, _progress)
        print()

        size_mb = os.path.getsize(model_path) / (1024 * 1024)
        print(f"[OK] Downloaded successfully: {model_path} ({size_mb:.1f} MB)")
        return model_path

    except Exception as e:
        print(f"\n[ERROR] Download failed: {e}")
        print("Please manually download yolov8n.pt from:")
        print(f"  {MODEL_URL}")
        print(f"  and place it in: {model_path}")
        # Don't exit — the phone detector will skip if model missing
        return None


if __name__ == '__main__':
    download_yolo_model()
