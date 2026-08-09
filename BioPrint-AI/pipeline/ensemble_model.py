"""
BioPrint AI — Step 5: Ensemble Framework (Soft Voting & Stacking)
===================================================================
Combines deep learning (EfficientNetV2B0) and classical ML (SVM RBF & Random Forest):
1. Soft Voting Ensemble:
   - Averages class probabilities across EfficientNetV2B0, SVM, and Random Forest.
   - P_soft(c) = (P_effnet(c) + P_svm(c) + P_rf(c)) / 3
2. Stacking Meta-Classifier:
   - Trains a Logistic Regression meta-model on the 24-dimensional probability matrix
     concatenated from the 3 base models [P_effnet (8), P_svm (8), P_rf (8)].
   - Learns optimal model weights dynamically based on validation performance.
"""

import os
import sys
import numpy as np
import pandas as pd
import joblib
from typing import Dict, Tuple, Any

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

import tensorflow as tf
from tensorflow.keras.models import load_model
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score

from pipeline.preprocessing import clahe_ridge_preprocess

CLASS_NAMES = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]

def predict_probabilities_effnet(model, df: pd.DataFrame) -> np.ndarray:
    """Generates probability predictions (N, 8) using EfficientNetV2B0."""
    images = []
    for path in df["image_path"]:
        img = clahe_ridge_preprocess(path)
        images.append(img)
    X_batch = np.array(images, dtype=np.float32)
    probs = model.predict(X_batch, batch_size=32, verbose=0)
    return probs

def predict_probabilities_classical(svm_model, rf_model, scaler, df: pd.DataFrame, X_feats: np.ndarray = None) -> Tuple[np.ndarray, np.ndarray]:
    """Generates probability predictions (N, 8) using SVM and Random Forest."""
    if X_feats is None:
        from pipeline.classical_models import extract_dataset_features
        X_feats, _ = extract_dataset_features(df, "Dataset")
    
    X_scaled = scaler.transform(X_feats)
    
    probs_svm = svm_model.predict_proba(X_scaled)
    probs_rf  = rf_model.predict_proba(X_scaled)

    # Ensure class alignment with CLASS_NAMES order
    svm_classes = list(svm_model.classes_)
    rf_classes  = list(rf_model.classes_)

    probs_svm_aligned = np.zeros_like(probs_svm)
    probs_rf_aligned  = np.zeros_like(probs_rf)

    for idx, cls_name in enumerate(CLASS_NAMES):
        if cls_name in svm_classes:
            s_idx = svm_classes.index(cls_name)
            probs_svm_aligned[:, idx] = probs_svm[:, s_idx]
        if cls_name in rf_classes:
            r_idx = rf_classes.index(cls_name)
            probs_rf_aligned[:, idx] = probs_rf[:, r_idx]

    return probs_svm_aligned, probs_rf_aligned

def soft_voting_predict(probs_effnet: np.ndarray, probs_svm: np.ndarray, probs_rf: np.ndarray) -> np.ndarray:
    """Soft voting average of predicted probabilities."""
    return (probs_effnet + probs_svm + probs_rf) / 3.0

def train_stacking_meta_model(
    val_probs_effnet: np.ndarray, 
    val_probs_svm: np.ndarray, 
    val_probs_rf: np.ndarray, 
    y_val: np.ndarray
) -> LogisticRegression:
    """
    Trains a Logistic Regression meta-model on concatenated probabilities [N, 24].
    """
    X_meta_val = np.hstack([val_probs_effnet, val_probs_svm, val_probs_rf])
    meta_model = LogisticRegression(max_iter=1000, C=1.0, random_state=42)
    meta_model.fit(X_meta_val, y_val)
    return meta_model

def stacking_predict(
    meta_model: LogisticRegression,
    probs_effnet: np.ndarray, 
    probs_svm: np.ndarray, 
    probs_rf: np.ndarray
) -> np.ndarray:
    """Generates stacking ensemble probability predictions."""
    X_meta = np.hstack([probs_effnet, probs_svm, probs_rf])
    return meta_model.predict_proba(X_meta)

def build_and_evaluate_ensemble(results_dir: str = "../results") -> Dict[str, Any]:
    """
    Builds soft voting and stacking ensembles, compares validation accuracies, and saves meta-model.
    """
    results_dir = os.path.abspath(results_dir)
    print("=" * 70)
    print("  STEP 5: ENSEMBLE BUILDING (SOFT VOTING & STACKING) REPORT")
    print("=" * 70)

    # 1. Load Models
    effnet_path = os.path.join(results_dir, "efficientnet_v2b0.keras")
    svm_path    = os.path.join(results_dir, "svm_model.joblib")
    rf_path     = os.path.join(results_dir, "rf_model.joblib")
    scaler_path = os.path.join(results_dir, "scaler.joblib")

    if not os.path.exists(effnet_path) or not os.path.exists(svm_path):
        raise FileNotFoundError("Base models missing! Run Step 3 and Step 4 first.")

    effnet = load_model(effnet_path)
    svm    = joblib.load(svm_path)
    rf     = joblib.load(rf_path)
    scaler = joblib.load(scaler_path)

    # 2. Load Validation & Test Datasets
    val_df  = pd.read_csv(os.path.join(results_dir, "val_split.csv"))
    test_df = pd.read_csv(os.path.join(results_dir, "test_split.csv"))

    # Load cached feature vectors if available
    feat_cache = joblib.load(os.path.join(results_dir, "classical_features.joblib"))
    X_val_feats, y_val   = feat_cache["X_val"], feat_cache["y_val"]
    X_test_feats, y_test = feat_cache["X_test"], feat_cache["y_test"]

    # 3. Validation Probabilities
    print("\n🔍 Extracting Validation Set Probabilities for Ensemble Tuning...")
    val_probs_eff = predict_probabilities_effnet(effnet, val_df)
    val_probs_svm, val_probs_rf = predict_probabilities_classical(svm, rf, scaler, val_df, X_val_feats)

    # 4. Soft Voting on Validation
    val_probs_soft = soft_voting_predict(val_probs_eff, val_probs_svm, val_probs_rf)
    val_preds_soft = np.array([CLASS_NAMES[i] for i in np.argmax(val_probs_soft, axis=1)])
    acc_soft_val = accuracy_score(y_val, val_preds_soft) * 100

    # 5. Train Stacking Meta-Model on Validation
    print("\n🤖 Training Stacking Logistic Regression Meta-Classifier...")
    meta_model = train_stacking_meta_model(val_probs_eff, val_probs_svm, val_probs_rf, y_val)
    val_probs_stack = stacking_predict(meta_model, val_probs_eff, val_probs_svm, val_probs_rf)
    val_preds_stack = meta_model.predict(np.hstack([val_probs_eff, val_probs_svm, val_probs_rf]))
    acc_stack_val = accuracy_score(y_val, val_preds_stack) * 100

    meta_model_path = os.path.join(results_dir, "stacking_meta_model.joblib")
    joblib.dump(meta_model, meta_model_path)

    print("\n" + "=" * 70)
    print("  ENSEMBLE VALIDATION PERFORMANCE COMPARISON")
    print("=" * 70)
    print(f"  • EfficientNetV2B0 Val Acc : {accuracy_score(y_val, [CLASS_NAMES[i] for i in np.argmax(val_probs_eff, axis=1)])*100:.2f}%")
    print(f"  • SVM (RBF Kernel) Val Acc : {accuracy_score(y_val, [CLASS_NAMES[i] for i in np.argmax(val_probs_svm, axis=1)])*100:.2f}%")
    print(f"  • Random Forest Val Acc    : {accuracy_score(y_val, [CLASS_NAMES[i] for i in np.argmax(val_probs_rf, axis=1)])*100:.2f}%")
    print(f"  --------------------------------------------------")
    print(f"  • Soft Voting Ensemble Acc : {acc_soft_val:.2f}%")
    print(f"  • Stacking Ensemble Acc    : {acc_stack_val:.2f}%")
    print(f"  • Meta-Model Saved to      : {meta_model_path}")
    print("=" * 70)

    return {
        "effnet": effnet,
        "svm": svm,
        "rf": rf,
        "scaler": scaler,
        "meta_model": meta_model
    }

if __name__ == "__main__":
    build_and_evaluate_ensemble()
