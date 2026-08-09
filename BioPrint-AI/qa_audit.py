"""
BioPrint AI -- Production QA Audit
=====================================
Modeled after Ervizhi's qa_audit.py pattern.
Runs E2E checks against the deployed BioPrint AI server & Firebase backend.

Usage:
  python qa_audit.py                       # Run against localhost:8000
  python qa_audit.py --url https://your-deployed-url.com
"""

import requests
import json
import time
import uuid
import os
import sys
import argparse
import base64
import struct
import zlib

# ── Colors (same pattern as Ervizhi's qa_audit.py) ──────────────────────────────
class C:
    OK   = '\033[92m'
    WARN = '\033[93m'
    FAIL = '\033[91m'
    END  = '\033[0m'
    BOLD = '\033[1m'

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# ── Results Tracker ─────────────────────────────────────────────────────────────
PASSED = []
FAILED = []
WARNED = []

def ok(label, detail=""):
    PASSED.append(label)
    print(f"  {C.OK}[PASS]{C.END} {label}" + (f" -- {detail}" if detail else ""))

def fail(label, reason=""):
    FAILED.append(label)
    print(f"  {C.FAIL}[FAIL]{C.END} {label}" + (f" -- {reason}" if reason else ""))

def warn(label, detail=""):
    WARNED.append(label)
    print(f"  {C.WARN}[WARN]{C.END} {label}" + (f" -- {detail}" if detail else ""))


def _create_minimal_png():
    """Creates a minimal valid 8x8 grayscale PNG without PIL/cv2."""
    def chunk(t, d):
        crc = zlib.crc32(t + d) & 0xFFFFFFFF
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", crc)
    raw = b"".join(b"\x00" + b"\xAA" * 8 for _ in range(8))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 8, 8, 8, 0, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


print(f"{C.BOLD}=== BIOPRINT AI PRODUCTION QA AUDIT ==={C.END}")
print(f"    (Modeled after Ervizhi/qa_audit.py pattern)")


def run_audit(API_BASE: str):

    # ════════════════════════════════════════════════════════
    # [1/5] SERVER CONNECTIVITY & HEALTH
    # ════════════════════════════════════════════════════════
    print(f"\n{C.BOLD}[1/5] SERVER CONNECTIVITY & HEALTH{C.END}")

    try:
        r = requests.get(f"{API_BASE}/health", timeout=15)
        data = r.json()
        if r.status_code == 200 and data.get("status") == "ok":
            ok("Server health check", f"model_loaded={data.get('model_loaded')} firebase={data.get('firebase')}")
        else:
            fail("Server health check", f"status={r.status_code}")
    except Exception as e:
        fail("Server health check", str(e))
        print(f"\n{C.FAIL}  Cannot reach {API_BASE} -- aborting audit.{C.END}")
        print(f"  Make sure the server is running:  uvicorn api.server:app --host 0.0.0.0 --port 8000")
        return False

    try:
        r = requests.get(f"{API_BASE}/", timeout=10)
        data = r.json()
        if r.status_code == 200:
            ok("Root endpoint", f"model={data.get('model','?')} version={data.get('version','?')}")
        else:
            fail("Root endpoint", f"status={r.status_code}")
    except Exception as e:
        fail("Root endpoint", str(e))


    # ════════════════════════════════════════════════════════
    # [2/5] FINGERPRINT PREDICTION ENDPOINT
    # ════════════════════════════════════════════════════════
    print(f"\n{C.BOLD}[2/5] FINGERPRINT PREDICTION ENDPOINT{C.END}")

    VALID_BLOOD_GROUPS = {"A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"}

    # 2a. Real fingerprint image (if available)
    test_img = os.path.join(BASE_DIR, "uploads", "fingerprint.jpg")
    if os.path.exists(test_img):
        try:
            with open(test_img, "rb") as f:
                r = requests.post(f"{API_BASE}/predict",
                                  files={"file": ("fingerprint.jpg", f, "image/jpeg")},
                                  timeout=90)
            data = r.json()
            if r.status_code == 200 and data.get("success") and data.get("blood_group") in VALID_BLOOD_GROUPS:
                ok("POST /predict with real fingerprint",
                   f"blood_group={data['blood_group']} confidence={data.get('confidence')}%")
                # Validate response schema
                required = ["success", "blood_group", "confidence", "all_probabilities"]
                missing = [k for k in required if k not in data]
                if not missing:
                    ok("Response schema has all required fields")
                else:
                    warn("Response schema incomplete", f"missing: {missing}")
            else:
                fail("POST /predict with real fingerprint",
                     f"status={r.status_code} data={str(data)[:200]}")
        except Exception as e:
            fail("POST /predict with real fingerprint", str(e))
    else:
        warn("No real test image found", f"Place a fingerprint at {test_img} for full testing")

    # 2b. Minimal synthetic PNG (no fingertip)
    try:
        minimal_png = _create_minimal_png()
        r = requests.post(f"{API_BASE}/predict",
                          files={"file": ("synthetic.png", minimal_png, "image/png")},
                          timeout=30)
        data = r.json()
        if r.status_code in (200, 400):
            detail = f"status={r.status_code}"
            if r.status_code == 400 and data.get("code") == "NO_FINGERTIP_DETECTED":
                ok("POST /predict with synthetic image - fingertip detection working", detail)
            elif r.status_code == 200 and data.get("blood_group") in VALID_BLOOD_GROUPS:
                ok("POST /predict with synthetic image", f"{data['blood_group']}")
            else:
                warn("POST /predict synthetic image unexpected response", str(data)[:100])
        else:
            fail("POST /predict synthetic image", f"status={r.status_code}")
    except Exception as e:
        fail("POST /predict synthetic image", str(e))

    # 2c. Empty request (expect 422)
    try:
        r = requests.post(f"{API_BASE}/predict", timeout=10)
        if r.status_code in (400, 422):
            ok("POST /predict without file returns 422", f"got {r.status_code}")
        else:
            fail("POST /predict without file", f"Expected 422, got {r.status_code}")
    except Exception as e:
        fail("POST /predict without file", str(e))

    # 2d. Corrupt binary (no server crash)
    try:
        r = requests.post(f"{API_BASE}/predict",
                          files={"file": ("corrupt.jpg", b"\x00\x01\x02bad", "image/jpeg")},
                          timeout=30)
        if r.status_code != 500:
            ok("POST /predict with corrupt binary - no 500 crash", f"got {r.status_code}")
        else:
            fail("POST /predict with corrupt binary", "Server returned 500 -- potential unhandled exception")
    except Exception as e:
        fail("POST /predict with corrupt binary", str(e))


    # ════════════════════════════════════════════════════════
    # [3/5] FIREBASE CONNECTIVITY
    # ════════════════════════════════════════════════════════
    print(f"\n{C.BOLD}[3/5] FIREBASE CONNECTIVITY{C.END}")

    try:
        r = requests.get(f"{API_BASE}/health", timeout=10)
        data = r.json()
        if data.get("firebase") is True:
            ok("Firebase Admin SDK connected (from /health)")
        else:
            warn("Firebase not initialized", "Check serviceAccountKey.json and Firebase config")
    except Exception as e:
        fail("Firebase status check", str(e))


    # ════════════════════════════════════════════════════════
    # [4/5] PERFORMANCE & LATENCY
    # ════════════════════════════════════════════════════════
    print(f"\n{C.BOLD}[4/5] PERFORMANCE & LATENCY{C.END}")

    # Health endpoint latency
    try:
        latencies = []
        for _ in range(3):
            t0 = time.time()
            requests.get(f"{API_BASE}/health", timeout=10)
            latencies.append((time.time() - t0) * 1000)
        avg_ms = sum(latencies) / len(latencies)
        if avg_ms < 500:
            ok(f"Health endpoint latency acceptable", f"avg={avg_ms:.0f}ms")
        else:
            warn(f"Health endpoint latency high", f"avg={avg_ms:.0f}ms")
    except Exception as e:
        fail("Health endpoint latency test", str(e))

    # Prediction latency with real image
    if os.path.exists(test_img):
        try:
            t0 = time.time()
            with open(test_img, "rb") as f:
                r = requests.post(f"{API_BASE}/predict",
                                  files={"file": ("fingerprint.jpg", f, "image/jpeg")},
                                  timeout=120)
            pred_ms = (time.time() - t0) * 1000
            if r.status_code == 200:
                if pred_ms < 30000:
                    ok(f"Prediction latency acceptable", f"{pred_ms:.0f}ms")
                else:
                    warn(f"Prediction latency high", f"{pred_ms:.0f}ms (>30s)")
        except Exception as e:
            fail("Prediction latency test", str(e))


    # ════════════════════════════════════════════════════════
    # [5/5] EMAIL ENDPOINT (if configured)
    # ════════════════════════════════════════════════════════
    print(f"\n{C.BOLD}[5/5] EMAIL ENDPOINT{C.END}")

    try:
        # Just test the endpoint exists (don't send real email in tests)
        r = requests.post(f"{API_BASE}/send-email-report",
                          json={
                              "recipient_email": "test@example.com",
                              "recipient_name": "QA Test",
                              "blood_group": "O+",
                              "confidence": "85.00%",
                          },
                          timeout=15)
        if r.status_code in (200, 400, 422, 500):
            detail = str(r.json())[:80] if r.headers.get("content-type", "").startswith("application/json") else ""
            ok(f"POST /send-email-report endpoint exists", f"status={r.status_code}")
        else:
            warn(f"POST /send-email-report unexpected", f"status={r.status_code}")
    except Exception as e:
        warn("POST /send-email-report check", str(e))

    return True


# ════════════════════════════════════════════════════════════════════
# SUMMARY
# ════════════════════════════════════════════════════════════════════
def print_summary():
    total  = len(PASSED) + len(FAILED)
    pct    = int(100 * len(PASSED) / total) if total else 0
    bar_len = 30
    filled  = int(bar_len * len(PASSED) / total) if total else 0
    bar     = "#" * filled + "-" * (bar_len - filled)

    print(f"\n{C.BOLD}{'='*60}{C.END}")
    print(f"{C.BOLD}  BioPrint AI QA Audit -- Final Report{C.END}")
    print(f"{'='*60}")
    print(f"  Passed   : {C.OK}{len(PASSED)}{C.END}")
    print(f"  Warnings : {C.WARN}{len(WARNED)}{C.END}")
    print(f"  Failed   : {C.FAIL}{len(FAILED)}{C.END}")
    print(f"  Score    : [{bar}] {pct}%")

    if FAILED:
        print(f"\n{C.FAIL}  Failed checks:{C.END}")
        for t in FAILED:
            print(f"    x {t}")
    print(f"{'='*60}\n")
    return len(FAILED) == 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="BioPrint AI QA Audit")
    parser.add_argument("--url", type=str, default="http://localhost:8000",
                        help="API base URL (default: http://localhost:8000)")
    args = parser.parse_args()

    API_BASE = args.url.rstrip("/")
    print(f"\n  Target API: {API_BASE}")
    print(f"  Started   : {time.strftime('%Y-%m-%d %H:%M:%S')}")

    t0 = time.time()
    success = run_audit(API_BASE)
    elapsed = time.time() - t0
    print(f"  Duration  : {elapsed:.2f}s")

    ok_flag = print_summary()
    sys.exit(0 if ok_flag else 1)
