# ============================================================
# BioPrint AI -- Standalone Model Evaluation Script
# Evaluates blood_group_model.keras on validation dataset
# Generates per-class metrics summary and confusion matrix plot
# ============================================================

import os
import sys
import numpy as np
import cv2
import matplotlib.pyplot as plt
import seaborn as sns

os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

import tensorflow as tf
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score

DATASET_PATH = "dataset"
MODEL_PATH = "models/blood_group_model.keras"
OUTPUT_DIR = "evaluation"
OUTPUT_CM = os.path.join(OUTPUT_DIR, "confusion_matrix.png")
IMG_SIZE = (224, 224)
BATCH_SIZE = 16
CLASS_NAMES = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]

def clahe_preprocess(img_array):
    """
    CLAHE-enhanced preprocessing matching train_model.py.
    """
    img = img_array.astype(np.uint8)
    gray     = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    clahe    = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)
    denoised = cv2.GaussianBlur(enhanced, (3, 3), 0)
    rgb      = cv2.cvtColor(denoised, cv2.COLOR_GRAY2RGB)
    return (rgb / 255.0).astype(np.float32)

def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    print("=" * 65)
    print("  BioPrint AI — Blood Group Model Evaluation")
    print("=" * 65)

    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(f"Model checkpoint not found at '{MODEL_PATH}'")

    print(f"Loading dataset from '{DATASET_PATH}'...")
    val_datagen = ImageDataGenerator(
        validation_split=0.2,
        preprocessing_function=clahe_preprocess
    )
    val_generator = val_datagen.flow_from_directory(
        DATASET_PATH,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode="categorical",
        subset="validation",
        shuffle=False
    )

    print(f"Loading model from '{MODEL_PATH}'...")
    model = load_model(MODEL_PATH)

    print("\nEvaluating predictions on validation split...")
    val_generator.reset()
    predictions = model.predict(val_generator, verbose=1)
    y_pred = np.argmax(predictions, axis=1)
    y_true = val_generator.classes

    overall_acc = accuracy_score(y_true, y_pred) * 100
    print("\n" + "=" * 65)
    print(f"  Overall Validation Accuracy: {overall_acc:.2f}%")
    print("=" * 65 + "\n")

    report_dict = classification_report(
        y_true, y_pred,
        target_names=CLASS_NAMES,
        output_dict=True,
        zero_division=0
    )

    print("Per-Class Accuracy Summary:")
    print("-" * 65)
    print(f"{'Class':<8} {'Precision (%)':<15} {'Recall (%)':<15} {'F1-Score (%)':<15} {'Support':<10}")
    print("-" * 65)
    for cls in CLASS_NAMES:
        if cls in report_dict:
            p = report_dict[cls]["precision"] * 100
            r = report_dict[cls]["recall"] * 100
            f = report_dict[cls]["f1-score"] * 100
            s = report_dict[cls]["support"]
            print(f"{cls:<8} {p:<15.2f} {r:<15.2f} {f:<15.2f} {s:<10}")
    print("-" * 65)

    # Save Confusion Matrix plot
    cm = confusion_matrix(y_true, y_pred)
    cm_norm = cm.astype('float') / (cm.sum(axis=1, keepdims=True) + 1e-8) * 100

    plt.figure(figsize=(9, 7))
    sns.heatmap(
        cm_norm, annot=True, fmt=".1f", cmap="Blues",
        xticklabels=CLASS_NAMES, yticklabels=CLASS_NAMES
    )
    plt.title(f"BioPrint AI — Blood Group Confusion Matrix (Val Accuracy: {overall_acc:.2f}%)", fontsize=12, fontweight="bold", pad=12)
    plt.xlabel("Predicted Class", fontsize=10)
    plt.ylabel("True Class", fontsize=10)
    plt.tight_layout()
    plt.savefig(OUTPUT_CM, dpi=200, bbox_inches="tight")
    plt.close()

    print(f"\n[CONFIRMED] Confusion matrix plot saved to: '{OUTPUT_CM}'")

if __name__ == "__main__":
    main()
