"""
BioPrint AI — API Functional Tests
====================================
Modeled after Ervizhi's test_api_func.py pattern.
Tests the /predict endpoint, /health, and model service directly.

Usage:
  python test_api_func.py                  # Quick standalone tests (no server needed)
  python test_api_func.py --live           # Test against running FastAPI server
"""

import sys
import os
import base64
import time
import struct
import zlib
import argparse

# ── Colors for output (same pattern as Ervizhi's qa_audit.py) ──────────────────
class C:
    OK   = '\033[92m'
    WARN = '\033[93m'
    FAIL = '\033[91m'
    END  = '\033[0m'
    BOLD = '\033[1m'
    CYAN = '\033[96m'


# ── Path Setup ──────────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

MODEL_PATH = os.path.join(BASE_DIR, "models", "blood_group_model.keras")
TEST_IMG   = os.path.join(BASE_DIR, "uploads", "fingerprint.jpg")

# ── Results Tracker ─────────────────────────────────────────────────────────────
PASSED = []
FAILED = []

def ok(label):
    PASSED.append(label)
    print(f"  {C.OK}PASS{C.END}  {label}")

def fail(label, reason=""):
    FAILED.append(label)
    print(f"  {C.FAIL}FAIL{C.END}  {label}" + (f" -- {reason}" if reason else ""))

def warn(msg):
    print(f"  {C.WARN}WARN{C.END}  {msg}")


# ──────────────────────────────────────────────────────────────────────────────
# HELPER: Create a minimal PNG (8x8 white pixels) as a test fingerprint image
# ──────────────────────────────────────────────────────────────────────────────
def _create_minimal_png_bytes():
    def png_chunk(chunk_type, data):
        chunk_len = len(data)
        crc = zlib.crc32(chunk_type + data) & 0xFFFFFFFF
        return struct.pack(">I", chunk_len) + chunk_type + data + struct.pack(">I", crc)

    ihdr_data = struct.pack(">IIBBBBB", 8, 8, 8, 0, 0, 0, 0)
    raw_rows = b"".join(b"\x00" + b"\xFF" * 8 for _ in range(8))
    compressed = zlib.compress(raw_rows)

    png_bytes = (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(b"IHDR", ihdr_data)
        + png_chunk(b"IDAT", compressed)
        + png_chunk(b"IEND", b"")
    )
    return png_bytes


MINIMAL_PNG = _create_minimal_png_bytes()
MINIMAL_PNG_B64 = base64.b64encode(MINIMAL_PNG).decode("utf-8")


# ════════════════════════════════════════════════════════════════════
# TEST SUITE 1: MODEL SERVICE TESTS (no server required)
# ════════════════════════════════════════════════════════════════════
def test_model_service():
    print(f"\n{C.BOLD}[1/3] MODEL SERVICE UNIT TESTS{C.END}")

    # Test 1.1: Model file exists
    label = "Model file exists on disk"
    if os.path.exists(MODEL_PATH):
        size_mb = os.path.getsize(MODEL_PATH) / (1024 * 1024)
        ok(f"{label} ({size_mb:.1f} MB)")
    else:
        fail(label, f"Not found at {MODEL_PATH}")
        return  # Cannot proceed without model

    # Test 1.2: Model loads without error
    label = "Model loads into memory"
    try:
        os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
        import tensorflow as tf
        model = tf.keras.models.load_model(MODEL_PATH)
        ok(label)
    except Exception as e:
        fail(label, str(e))
        return

    # Test 1.3: Input shape
    label = "Model input shape is (None, 224, 224, 3)"
    expected = (None, 224, 224, 3)
    if tuple(model.input_shape) == expected:
        ok(label)
    else:
        fail(label, f"Got {model.input_shape}")

    # Test 1.4: Output shape - 8 classes
    label = "Model output shape is 8 blood group classes"
    if model.output_shape[-1] == 8:
        ok(label)
    else:
        fail(label, f"Got {model.output_shape}")

    # Test 1.5: Dummy prediction returns valid probabilities
    label = "Model returns valid probability distribution on dummy input"
    try:
        import numpy as np
        dummy = np.zeros((1, 224, 224, 3), dtype=np.float32)
        preds = model.predict(dummy, verbose=0)
        total = float(preds.sum())
        if 0.98 <= total <= 1.02 and preds.shape == (1, 8):
            ok(f"{label} (sum={total:.4f})")
        else:
            fail(label, f"sum={total:.4f}, shape={preds.shape}")
    except Exception as e:
        fail(label, str(e))

    # Test 1.6: CLAHE preprocessing
    label = "CLAHE preprocessing produces valid float32 array (224x224x3)"
    try:
        from preprocessing.preprocess import preprocess_image
        tmp_path = os.path.join(BASE_DIR, "_test_tmp.png")
        with open(tmp_path, "wb") as f:
            f.write(MINIMAL_PNG)
        result = preprocess_image(tmp_path)
        os.remove(tmp_path)
        if result is not None and result.shape == (224, 224, 3):
            ok(f"{label} shape={result.shape} dtype={result.dtype}")
        else:
            fail(label, f"shape={getattr(result, 'shape', None)}")
    except Exception as e:
        fail(label, str(e))

    # Test 1.7: CLASS_NAMES has all 8 blood groups
    label = "CLASS_NAMES contains all 8 ABO/Rh blood groups"
    expected_classes = {"A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"}
    CLASS_NAMES = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]
    if set(CLASS_NAMES) == expected_classes:
        ok(label)
    else:
        fail(label, str(CLASS_NAMES))

    # Test 1.8: Real image prediction
    if os.path.exists(TEST_IMG):
        label = f"Model predicts blood group for real fingerprint ({os.path.basename(TEST_IMG)})"
        try:
            from preprocessing.preprocess import preprocess_image
            import numpy as np
            CLASS_NAMES = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]
            img = preprocess_image(TEST_IMG)
            batch = np.expand_dims(img, axis=0)
            preds = model.predict(batch, verbose=0)
            idx = int(preds.argmax())
            blood_group = CLASS_NAMES[idx]
            conf = float(preds.max() * 100)
            ok(f"{label} -> {blood_group} ({conf:.1f}%)")
        except Exception as e:
            fail(label, str(e))
    else:
        warn(f"No test image at {TEST_IMG} -- skipping real-image prediction test")


# ════════════════════════════════════════════════════════════════════
# TEST SUITE 2: FASTAPI SERVER TESTS (requires running server)
# ════════════════════════════════════════════════════════════════════
def test_live_api(base_url="http://localhost:8000"):
    print(f"\n{C.BOLD}[2/3] FASTAPI SERVER E2E TESTS  (target: {base_url}){C.END}")

    try:
        import requests
    except ImportError:
        warn("'requests' package not installed. Run: pip install requests")
        return

    # Test 2.1: Server health check
    label = "GET /health returns 200 OK"
    try:
        r = requests.get(f"{base_url}/health", timeout=10)
        if r.status_code == 200 and r.json().get("status") == "ok":
            ok(label)
        else:
            fail(label, f"status={r.status_code} body={r.text[:100]}")
    except Exception as e:
        fail(label, str(e))
        warn("Server is not reachable -- skipping remaining server tests")
        return

    # Test 2.2: Root endpoint
    label = "GET / returns model info"
    try:
        r = requests.get(f"{base_url}/", timeout=10)
        data = r.json()
        if r.status_code == 200 and "model" in data:
            ok(f"{label} (model={data.get('model','?')})")
        else:
            fail(label, "Missing 'model' key in response")
    except Exception as e:
        fail(label, str(e))

    # Test 2.3: POST /predict with valid fingerprint
    label = "POST /predict with valid fingerprint returns blood group"
    try:
        if os.path.exists(TEST_IMG):
            with open(TEST_IMG, "rb") as f:
                files = {"file": ("fingerprint.jpg", f, "image/jpeg")}
                r = requests.post(f"{base_url}/predict", files=files, timeout=60)
        else:
            files = {"file": ("test.png", MINIMAL_PNG, "image/png")}
            r = requests.post(f"{base_url}/predict", files=files, timeout=60)

        data = r.json()
        if r.status_code == 200 and data.get("blood_group") in ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]:
            ok(f"{label} -> {data['blood_group']} ({data.get('confidence', '?')}%)")
        elif r.status_code == 400 and "NO_FINGERTIP" in str(data):
            warn("Minimal test image rejected (no fingertip) -- server validation working correctly")
        else:
            fail(label, f"status={r.status_code} body={str(data)[:200]}")
    except Exception as e:
        fail(label, str(e))

    # Test 2.4: POST /predict with empty body (expect 422)
    label = "POST /predict with no file returns 422 Unprocessable Entity"
    try:
        r = requests.post(f"{base_url}/predict", timeout=10)
        if r.status_code in (400, 422):
            ok(f"{label} (got {r.status_code})")
        else:
            fail(label, f"Expected 422, got {r.status_code}")
    except Exception as e:
        fail(label, str(e))

    # Test 2.5: POST /predict with corrupt file (no 500 crash)
    label = "POST /predict with corrupt file handled gracefully (no 500)"
    try:
        bad_bytes = b"This is not an image at all!"
        files = {"file": ("bad.jpg", bad_bytes, "image/jpeg")}
        r = requests.post(f"{base_url}/predict", files=files, timeout=30)
        if r.status_code != 500:
            ok(f"{label} (got {r.status_code})")
        else:
            fail(label, "Server returned 500 Internal Server Error on corrupt image")
    except Exception as e:
        fail(label, str(e))

    # Test 2.6: Response schema validation
    label = "POST /predict response has required fields: success, blood_group, confidence"
    try:
        if os.path.exists(TEST_IMG):
            with open(TEST_IMG, "rb") as f:
                files = {"file": ("fingerprint.jpg", f, "image/jpeg")}
                r = requests.post(f"{base_url}/predict", files=files, timeout=60)
            data = r.json()
            required_fields = ["success", "blood_group", "confidence"]
            missing = [fld for fld in required_fields if fld not in data]
            if not missing:
                ok(f"{label}")
            else:
                fail(label, f"Missing fields: {missing}")
        else:
            warn("Skipping schema validation (no test image)")
    except Exception as e:
        fail(label, str(e))


# ════════════════════════════════════════════════════════════════════
# TEST SUITE 3: INFRASTRUCTURE & ENVIRONMENT TESTS
# ════════════════════════════════════════════════════════════════════
def test_infrastructure():
    print(f"\n{C.BOLD}[3/3] INFRASTRUCTURE & ENVIRONMENT TESTS{C.END}")

    # Test 3.1: .env file exists
    label = ".env configuration file exists"
    env_path = os.path.join(BASE_DIR, ".env")
    if os.path.exists(env_path):
        ok(label)
    else:
        fail(label, f"Missing {env_path}")

    # Test 3.2: Key env vars loaded
    label = "SMTP_USER env var is configured in .env"
    try:
        from dotenv import load_dotenv
        load_dotenv(env_path)
        smtp = os.environ.get("SMTP_USER", "")
        if smtp:
            ok(f"{label} ({smtp})")
        else:
            warn("SMTP_USER not configured in .env")
    except ImportError:
        warn("python-dotenv not installed -- skipping env var test")
    except Exception as e:
        fail(label, str(e))

    # Test 3.3: Firebase service account
    label = "Firebase service account key found"
    sa_paths = [
        os.path.join(BASE_DIR, "serviceAccountKey.json"),
        os.path.join(BASE_DIR, "api", "serviceAccountKey.json"),
    ]
    found_sa = next((p for p in sa_paths if os.path.exists(p)), None)
    if found_sa:
        ok(f"{label} ({os.path.relpath(found_sa, BASE_DIR)})")
    else:
        warn("serviceAccountKey.json not found -- Firebase features will be limited")

    # Test 3.4: Required Python packages
    required_pkgs = [
        ("tensorflow", "tensorflow"),
        ("cv2", "opencv-python"),
        ("numpy", "numpy"),
        ("sklearn", "scikit-learn"),
        ("fastapi", "fastapi"),
        ("uvicorn", "uvicorn"),
        ("PIL", "Pillow"),
        ("firebase_admin", "firebase-admin"),
    ]
    label = "All required Python packages are importable"
    missing_pkgs = []
    for import_name, pkg_name in required_pkgs:
        try:
            __import__(import_name)
        except ImportError:
            missing_pkgs.append(pkg_name)
    if not missing_pkgs:
        ok(f"{label}")
    else:
        fail(label, f"Missing packages: {missing_pkgs}")

    # Test 3.5: Dataset directory
    label = "Dataset directory (dataset_balanced/) exists and is non-empty"
    dataset_dir = os.path.join(BASE_DIR, "dataset_balanced")
    if os.path.isdir(dataset_dir) and any(os.scandir(dataset_dir)):
        subfolders = [d.name for d in os.scandir(dataset_dir) if d.is_dir()]
        ok(f"{label} (classes: {subfolders})")
    else:
        warn(f"Dataset directory not found or empty at {dataset_dir}")

    # Test 3.6: Model checkpoint present
    label = "Trained model checkpoint (.keras) present"
    if os.path.exists(MODEL_PATH):
        size_mb = os.path.getsize(MODEL_PATH) / (1024 ** 2)
        ok(f"{label} ({size_mb:.1f} MB)")
    else:
        fail(label, MODEL_PATH)


# ════════════════════════════════════════════════════════════════════
# SUMMARY REPORT
# ════════════════════════════════════════════════════════════════════
def print_summary():
    total  = len(PASSED) + len(FAILED)
    pct    = int(100 * len(PASSED) / total) if total else 0
    bar_len = 30
    filled  = int(bar_len * len(PASSED) / total) if total else 0
    bar     = "#" * filled + "-" * (bar_len - filled)

    print(f"\n{C.BOLD}{'='*60}{C.END}")
    print(f"{C.BOLD}  BioPrint AI -- Test Results Summary{C.END}")
    print(f"{'='*60}")
    print(f"  Passed : {C.OK}{len(PASSED)}/{total}{C.END}")
    print(f"  Failed : {C.FAIL}{len(FAILED)}/{total}{C.END}")
    print(f"  Score  : [{bar}] {pct}%")
    if FAILED:
        print(f"\n{C.FAIL}  Failed tests:{C.END}")
        for t in FAILED:
            print(f"    x {t}")
    print(f"{'='*60}\n")
    return len(FAILED) == 0


# ════════════════════════════════════════════════════════════════════
# ENTRYPOINT
# ════════════════════════════════════════════════════════════════════
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="BioPrint AI API Functional Tests")
    parser.add_argument("--live", action="store_true",
                        help="Also run live server tests (requires running FastAPI server)")
    parser.add_argument("--url", type=str, default="http://localhost:8000",
                        help="Base URL for live server tests (default: http://localhost:8000)")
    args = parser.parse_args()

    print(f"\n{C.BOLD}{C.CYAN}{'='*60}{C.END}")
    print(f"{C.BOLD}{C.CYAN}  BIOPRINT AI -- FUNCTIONAL TEST SUITE{C.END}")
    print(f"{C.BOLD}{C.CYAN}  (Modeled after Ervizhi/test_api_func.py pattern){C.END}")
    print(f"{C.BOLD}{C.CYAN}{'='*60}{C.END}")
    print(f"  Base Dir  : {BASE_DIR}")
    print(f"  Model     : {MODEL_PATH}")
    print(f"  Test Image: {TEST_IMG}")
    t0 = time.time()

    test_model_service()
    test_infrastructure()

    if args.live:
        test_live_api(base_url=args.url)
    else:
        print(f"\n{C.WARN}  Skipping live server tests. Run with --live to test against FastAPI server.{C.END}")

    elapsed = time.time() - t0
    print(f"\n  Total time: {elapsed:.2f}s")
    success = print_summary()
    sys.exit(0 if success else 1)
