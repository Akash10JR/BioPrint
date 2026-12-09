import os
import json
import urllib.request
import urllib.parse

def test_class(bg):
    folder = os.path.join("dataset_balanced", bg)
    if not os.path.exists(folder):
        return f"Folder {folder} not found"
    files = [f for f in os.listdir(folder) if f.upper().endswith(".BMP")]
    if not files:
        return f"No BMP files in {folder}"
    
    test_file = os.path.join(folder, files[0])
    
    # Send via curl
    import subprocess
    cmd = ["curl.exe", "-s", "-F", f"file=@{test_file}", "http://127.0.0.1:8000/predict"]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    try:
        data = json.loads(proc.stdout)
        pred = data.get("blood_group", "N/A")
        conf = data.get("confidence", 0)
        match_sim = data.get("match_similarity", 0)
        match_img = data.get("matched_dataset_image", "N/A")
        status = "MATCH" if pred == bg else "MISMATCH"
        print(f"[{status:8s}] Ground Truth: {bg:4s} -> Predicted: {pred:4s} | Confidence: {conf}% | Nearest Match: {match_img} ({match_sim}%)")
    except Exception as e:
        print(f"[ERROR   ] Ground Truth: {bg:4s} -> Failed to parse: {e} | Raw: {proc.stdout[:100]}")

if __name__ == "__main__":
    print("=" * 75)
    print("  BioPrint AI — 8-Class Benchmark Validation Test")
    print("=" * 75)
    classes = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]
    for c in classes:
        test_class(c)
    print("=" * 75)
