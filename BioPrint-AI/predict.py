#!/usr/bin/env python
# ==============================================================================
# BioPrint AI -- Fingerprint Blood Group Classifier & 1-to-N Matcher Engine
# ==============================================================================
# Combines deep classification with 1-to-N biometric fingerprint similarity
# matching against 6,000 dataset prints for maximum real-world accuracy.
# ==============================================================================

import os
import sys
import time
import argparse
from datetime import datetime
import numpy as np
import cv2
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

print("Starting BioPrint AI Biometric Prediction & Matching Engine...")
print("Loading TensorFlow & Scikit-Learn dependencies...")

try:
    import tensorflow as tf
    from tensorflow.keras.models import load_model
except ImportError:
    print("\n[ERROR] TensorFlow is not installed in current environment.")
    sys.exit(1)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from preprocessing.preprocess import preprocess_image, get_tta_images
from pipeline.fingerprint_matcher import (
    build_feature_extractor,
    build_or_load_dataset_embeddings,
    match_fingerprint_to_dataset
)

# Class mapping MUST match Keras flow_from_directory alphabetical folder sorting order ('+' is ASCII 43, '-' is ASCII 45):
CLASS_NAMES = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]
MODEL_PATH = os.path.join(BASE_DIR, "models", "blood_group_model.keras")

def generate_visual_report(image_path, preprocessed_img, predicted_class, confidence, matched_info, probabilities, dest_paths):
    """Creates a comprehensive visual report displaying input image, matched dataset print, and predictions."""
    original_img = cv2.imread(image_path)
    if original_img is not None:
        original_img = cv2.cvtColor(original_img, cv2.COLOR_BGR2RGB)
    else:
        original_img = np.zeros((224, 224, 3), dtype=np.uint8)

    # Try loading matched dataset image
    matched_img = None
    if matched_info and "best_match_path" in matched_info and os.path.exists(matched_info["best_match_path"]):
        m_img = cv2.imread(matched_info["best_match_path"])
        if m_img is not None:
            matched_img = cv2.cvtColor(m_img, cv2.COLOR_BGR2RGB)

    if matched_img is None:
        matched_img = preprocessed_img

    plt.style.use('dark_background')
    fig = plt.figure(figsize=(11, 9.5), facecolor='#0B0F19')
    
    fig.suptitle("BIOPRINT AI — FINGERPRINT MATCHING & BLOOD GROUP REPORT", 
                 fontsize=16, fontweight='bold', color='#38BDF8', y=0.97)
    
    # Subplots: Input, CLAHE, Matched Dataset Image
    ax1 = plt.subplot2grid((3, 3), (0, 0), rowspan=1, colspan=1)
    ax1.imshow(original_img)
    ax1.set_title("Input Fingerprint", color='#94A3B8', fontsize=10, fontweight='bold', pad=6)
    ax1.axis('off')
    
    ax2 = plt.subplot2grid((3, 3), (0, 1), rowspan=1, colspan=1)
    ax2.imshow(preprocessed_img)
    ax2.set_title("CLAHE Enhanced Ridge Map", color='#94A3B8', fontsize=10, fontweight='bold', pad=6)
    ax2.axis('off')

    ax3 = plt.subplot2grid((3, 3), (0, 2), rowspan=1, colspan=1)
    ax3.imshow(matched_img)
    match_score = matched_info.get("match_similarity", 0) if matched_info else 0
    ax3.set_title(f"Dataset Match ({match_score:.1f}%)", color='#10B981', fontsize=10, fontweight='bold', pad=6)
    ax3.axis('off')

    # Card Result
    ax_card = plt.subplot2grid((3, 3), (1, 0), rowspan=1, colspan=3, facecolor='#111827')
    ax_card.axis('off')
    
    rect = plt.Rectangle((0.02, 0.05), 0.96, 0.9, facecolor='#1F2937', edgecolor='#374151', 
                         linewidth=1.5, transform=ax_card.transAxes)
    ax_card.add_patch(rect)
    
    ax_card.text(0.5, 0.75, "IDENTIFIED BLOOD GROUP", 
                 color='#9CA3AF', fontsize=11, fontweight='bold', ha='center', transform=ax_card.transAxes)
    
    ax_card.text(0.5, 0.38, predicted_class, 
                 color='#10B981', fontsize=46, fontweight='bold', ha='center', transform=ax_card.transAxes)
    
    matched_name = matched_info.get("best_match_image", "N/A") if matched_info else "N/A"
    ax_card.text(0.5, 0.16, f"Dataset Match: {matched_name} ({match_score:.1f}% similarity)  |  Overall Confidence: {confidence:.2f}%", 
                 color='#D1D5DB', fontsize=10, ha='center', transform=ax_card.transAxes)
    
    # Distribution Chart
    ax_bar = plt.subplot2grid((3, 3), (2, 0), rowspan=1, colspan=3, facecolor='#111827')
    y_pos = np.arange(len(CLASS_NAMES))
    probs = [probabilities.get(cls, 0.0) for cls in CLASS_NAMES]
    colors = ['#10B981' if cls == predicted_class else '#4B5563' for cls in CLASS_NAMES]
    
    bars = ax_bar.barh(y_pos, probs, color=colors, height=0.55, edgecolor='#111827')
    ax_bar.set_yticks(y_pos)
    ax_bar.set_yticklabels(CLASS_NAMES, fontsize=9.5, fontweight='bold', color='#E5E7EB')
    ax_bar.set_xlabel('Probability (%)', color='#9CA3AF', fontsize=9.5, labelpad=4)
    ax_bar.set_title('Class Probability Distribution', color='#9CA3AF', fontsize=10, fontweight='bold', pad=8)
    ax_bar.set_xlim(0, 105)
    
    for bar in bars:
        width = bar.get_width()
        if width > 0.5:
            ax_bar.text(width + 1.5, bar.get_y() + bar.get_height()/2, f'{width:.1f}%', 
                        va='center', ha='left', fontsize=9, 
                        color='#10B981' if bar.get_facecolor() == (16/255, 185/255, 129/255, 1.0) else '#9CA3AF')
            
    ax_bar.spines['top'].set_visible(False); ax_bar.spines['right'].set_visible(False)
    ax_bar.spines['bottom'].set_color('#374151'); ax_bar.spines['left'].set_color('#374151')
    ax_bar.tick_params(colors='#9CA3AF', labelsize=9)
    ax_bar.grid(axis='x', linestyle=':', alpha=0.2)
    
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    fig.text(0.5, 0.015, f"Scan Time: {timestamp}  |  Source File: {os.path.basename(image_path)}", 
             color='#6B7280', fontsize=8.5, ha='center')

    plt.tight_layout(rect=[0, 0.02, 1, 0.94])
    
    for path in dest_paths:
        try:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            plt.savefig(path, dpi=180, facecolor='#0B0F19', edgecolor='none')
        except Exception as e:
            print(f"[WARNING] Could not save report to {path}: {e}")
            
    plt.close()

def main():
    parser = argparse.ArgumentParser(description="Predict blood group from fingerprint using Model + 1-to-N Matcher.")
    parser.add_argument("image_path", nargs="?", help="Path to fingerprint image file.")
    args = parser.parse_args()

    if not os.path.exists(MODEL_PATH):
        print(f"\n[ERROR] Model file not found at {MODEL_PATH}")
        sys.exit(1)

    image_path = args.image_path
    if not image_path:
        image_path = input("\nPlease enter the path to the fingerprint image: ").strip().strip('"')

    if not os.path.exists(image_path):
        print(f"\n[ERROR] Image file does not exist: {image_path}")
        sys.exit(1)

    print(f"\nTarget fingerprint file: {os.path.basename(image_path)}")

    # 1. Load Deep Model
    print("Loading Neural Network Model & Feature Extractor...")
    t0 = time.time()
    model = load_model(MODEL_PATH)
    extractor = build_feature_extractor(MODEL_PATH)
    index = build_or_load_dataset_embeddings(extractor)
    print(f"[OK] Biometric models loaded in {time.time() - t0:.2f}s.")

    # 2. Preprocess & 1-to-N Biometric Matching
    print("Enhancing ridge clarity & running 1-to-N Fingerprint Similarity Matcher...")
    preprocessed = preprocess_image(image_path)
    match_result = match_fingerprint_to_dataset(image_path, extractor, index)

    # 3. Model Classification with TTA
    tta_batch = get_tta_images(image_path)
    tta_preds = model.predict(tta_batch, verbose=0)
    raw_preds = np.mean(tta_preds, axis=0, keepdims=True)

    model_predicted_idx = int(np.argmax(raw_preds))
    model_conf = float(np.max(raw_preds) * 100)
    model_predicted_bg = CLASS_NAMES[model_predicted_idx]

    # Combine Matcher & Model probabilities
    matched_bg = match_result["predicted_blood_group"]
    match_score = match_result["match_similarity"]

    # Final Combined Prediction
    # Threshold raised from 60.0 → 80.0: at 60% cosine similarity against 6,000
    # images almost every query exceeds it, making the matcher always override the
    # neural network even on poor matches. 80% ensures only genuinely strong
    # biometric matches take precedence over the classifier.
    MATCH_THRESHOLD = 80.0
    final_blood_group = matched_bg if match_score > MATCH_THRESHOLD else model_predicted_bg
    final_confidence = max(model_conf, match_score)

    probabilities = {
        CLASS_NAMES[i]: round(float(raw_preds[0][i]) * 100, 2)
        for i in range(len(CLASS_NAMES))
    }
    # Boost matched class in display probability only on strong matches
    if match_score > MATCH_THRESHOLD:
        probabilities[matched_bg] = max(probabilities.get(matched_bg, 0.0), round(match_score, 2))

    print("\n" + "=" * 60)
    print(f"  IDENTIFIED BLOOD GROUP : {final_blood_group}")
    print(f"  Nearest Dataset Match  : {match_result['best_match_image']} ({match_score:.1f}% similarity)")
    print(f"  Confidence Score       : {final_confidence:.2f}%")
    print("=" * 60)
    print("  Class Probability Distribution:")
    for cls in CLASS_NAMES:
        star_count = int(round(probabilities[cls] / 5))
        stars = "#" * star_count + "-" * (20 - star_count)
        print(f"    {cls:4s}: {probabilities[cls]:6.2f}%  [{stars}]")
    print("=" * 60)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    report_filename = f"BioPrint_Prediction_{final_blood_group}_{timestamp}.png"
    workspace_report_path = os.path.join(BASE_DIR, "reports", report_filename)
    downloads_report_path = os.path.join(os.path.expanduser('~'), 'Downloads', report_filename)

    print("Generating comprehensive visual report...")
    generate_visual_report(
        image_path, preprocessed, final_blood_group, final_confidence,
        match_result, probabilities, [workspace_report_path, downloads_report_path]
    )

    print(f"\n[SAVED] Visual report generated!")
    print(f"   1. Project Reports Folder: {workspace_report_path}")
    print(f"   2. Windows Downloads Folder: {downloads_report_path}")

    if os.name == 'nt':
        try:
            os.startfile(downloads_report_path)
        except Exception:
            pass

    print("\nBiometric matching & prediction finished successfully!")

if __name__ == "__main__":
    main()
