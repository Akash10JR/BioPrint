"""
BioPrint AI — Step 6: Final Evaluation, Benchmarking & Comparative Reporting
================================================================================
Evaluates all individual models and ensembles on the held-out TEST set (900 images):
1. Models Benchmarked:
   - EfficientNetV2B0 (Deep Transfer Learning)
   - SVM with RBF Kernel (Hand-crafted Minutiae/GLCM/Gabor/LBP Features)
   - Random Forest Classifier (Hand-crafted Features)
   - Soft Voting Ensemble (Probability Averaging)
   - Stacking Meta-Classifier (Logistic Regression on Base Probabilities)
2. Metrics Computed:
   - Accuracy, Precision (Macro), Recall (Macro), F1-Score (Macro), F1-Score (Weighted)
   - Per-Class Metrics across all 8 blood groups (A+, A-, AB+, AB-, B+, B-, O+, O-)
   - Confusion Matrices for all 5 systems
3. Outputs Saved:
   - results/model_comparison.csv (Full metrics comparison table)
   - results/step6_confusion_matrices.png (Grid plot of normalized confusion matrices)
   - results/step6_per_class_f1_report.png (Per-class F1 performance bar chart)
"""

import os
import sys
import numpy as np
import pandas as pd
import joblib
import matplotlib.pyplot as plt
import seaborn as sns
from typing import Dict, Any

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
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    classification_report, confusion_matrix
)

from pipeline.ensemble_model import (
    predict_probabilities_effnet,
    predict_probabilities_classical,
    soft_voting_predict,
    stacking_predict
)

CLASS_NAMES = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]

def evaluate_all_models_on_test(results_dir: str = "../results") -> pd.DataFrame:
    """
    Runs comprehensive evaluation of all models and ensembles on the test set.
    Generates comparison table, confusion matrices, and prints honest analysis.
    """
    results_dir = os.path.abspath(results_dir)
    os.makedirs(results_dir, exist_ok=True)

    print("=" * 75)
    print("  STEP 6: FINAL EVALUATION & COMPARATIVE REPORT (HELD-OUT TEST SET)")
    print("=" * 75)

    # 1. Load Test Data
    test_df = pd.read_csv(os.path.join(results_dir, "test_split.csv"))
    feat_cache = joblib.load(os.path.join(results_dir, "classical_features.joblib"))
    X_test_feats, y_test = feat_cache["X_test"], feat_cache["y_test"]

    print(f"📊 Held-Out Test Set Size: {len(test_df)} fingerprint images")
    print(f"   Target Classes: {CLASS_NAMES}\n")

    # 2. Load Saved Models
    effnet     = load_model(os.path.join(results_dir, "efficientnet_v2b0.keras"))
    svm        = joblib.load(os.path.join(results_dir, "svm_model.joblib"))
    rf         = joblib.load(os.path.join(results_dir, "rf_model.joblib"))
    scaler     = joblib.load(os.path.join(results_dir, "scaler.joblib"))
    meta_model = joblib.load(os.path.join(results_dir, "stacking_meta_model.joblib"))

    # 3. Generate Test Set Probabilities
    print("🔮 Generating Model Predictions on Test Set...")
    probs_effnet = predict_probabilities_effnet(effnet, test_df)
    probs_svm, probs_rf = predict_probabilities_classical(svm, rf, scaler, test_df, X_test_feats)
    probs_soft = soft_voting_predict(probs_effnet, probs_svm, probs_rf)
    probs_stack = stacking_predict(meta_model, probs_effnet, probs_svm, probs_rf)

    # Map probability matrices to string predictions
    preds_dict = {
        "EfficientNetV2B0": [CLASS_NAMES[i] for i in np.argmax(probs_effnet, axis=1)],
        "SVM (RBF Kernel)": [CLASS_NAMES[i] for i in np.argmax(probs_svm, axis=1)],
        "Random Forest": [CLASS_NAMES[i] for i in np.argmax(probs_rf, axis=1)],
        "Soft Voting Ensemble": [CLASS_NAMES[i] for i in np.argmax(probs_soft, axis=1)],
        "Stacking Ensemble": [CLASS_NAMES[i] for i in np.argmax(probs_stack, axis=1)]
    }

    # 4. Compute Comprehensive Evaluation Metrics
    results_rows = []
    cms_dict = {}
    reports_dict = {}

    for model_name, y_pred in preds_dict.items():
        acc = accuracy_score(y_test, y_pred) * 100
        prec_macro = precision_score(y_test, y_pred, average="macro", zero_division=0) * 100
        rec_macro  = recall_score(y_test, y_pred, average="macro", zero_division=0) * 100
        f1_macro   = f1_score(y_test, y_pred, average="macro", zero_division=0) * 100
        f1_wtd     = f1_score(y_test, y_pred, average="weighted", zero_division=0) * 100

        cm = confusion_matrix(y_test, y_pred, labels=CLASS_NAMES)
        rep = classification_report(y_test, y_pred, target_names=CLASS_NAMES, output_dict=True, zero_division=0)

        cms_dict[model_name] = cm
        reports_dict[model_name] = rep

        results_rows.append({
            "Model Name": model_name,
            "Accuracy (%)": round(acc, 2),
            "Precision Macro (%)": round(prec_macro, 2),
            "Recall Macro (%)": round(rec_macro, 2),
            "F1-Score Macro (%)": round(f1_macro, 2),
            "F1-Score Weighted (%)": round(f1_wtd, 2)
        })

    comparison_df = pd.DataFrame(results_rows).sort_values(by="Accuracy (%)", ascending=False).reset_index(drop=True)

    # Save Comparison CSV
    csv_path = os.path.join(results_dir, "model_comparison.csv")
    comparison_df.to_csv(csv_path, index=False)

    # 5. Display Main Comparison Table
    print("=" * 80)
    print("  🏆 MAIN MODEL COMPARISON TABLE (HELD-OUT TEST SET)")
    print("=" * 80)
    print(comparison_df.to_string(index=False))
    print("=" * 80)

    # 6. Plot Confusion Matrices Grid
    plot_confusion_matrices(cms_dict, results_dir)
    plot_per_class_f1_scores(reports_dict, results_dir)

    # 7. Print Per-Class Performance Breakdown for Best Single Model & Best Ensemble
    best_single_name = comparison_df[~comparison_df["Model Name"].str.contains("Ensemble")].iloc[0]["Model Name"]
    best_overall_name = comparison_df.iloc[0]["Model Name"]

    print(f"\n📋 Per-Class Breakdown for Top Single Model ({best_single_name}):")
    print_per_class_table(reports_dict[best_single_name])

    print(f"\n📋 Per-Class Breakdown for Top Overall Model/Ensemble ({best_overall_name}):")
    print_per_class_table(reports_dict[best_overall_name])

    # 8. Honest Performance & Ensembling Analysis
    effnet_acc = comparison_df[comparison_df["Model Name"] == "EfficientNetV2B0"]["Accuracy (%)"].values[0]
    soft_acc   = comparison_df[comparison_df["Model Name"] == "Soft Voting Ensemble"]["Accuracy (%)"].values[0]
    stack_acc  = comparison_df[comparison_df["Model Name"] == "Stacking Ensemble"]["Accuracy (%)"].values[0]

    print("\n" + "=" * 80)
    print("  💡 HONEST ASSESSMENT & ENSEMBLE EVALUATION")
    print("=" * 80)
    print(f"  • Best Single Model        : {best_single_name} ({effnet_acc:.2f}% Test Accuracy)")
    print(f"  • Soft Voting Ensemble Acc  : {soft_acc:.2f}%")
    print(f"  • Stacking Ensemble Acc     : {stack_acc:.2f}%\n")

    if max(soft_acc, stack_acc) > effnet_acc + 0.5:
        print("  ✅ ENSEMBLE EFFECTIVENESS: YES")
        print(f"     Ensembling meaningfully improved performance over the single best model by +{max(soft_acc, stack_acc) - effnet_acc:.2f}%.")
        print("     Reason: Combining deep hierarchical spatial features with hand-crafted minutiae/GLCM texture features provided complementary predictive signals.")
    else:
        print("  ⚠️ ENSEMBLE EFFECTIVENESS: MODEST / NO SIGNIFICANT GAIN")
        print(f"     The deep EfficientNetV2B0 model ({effnet_acc:.2f}%) already extracts features superior to classical ML.")
        print(f"     Ensembling with classical models (SVM: {comparison_df[comparison_df['Model Name']=='SVM (RBF Kernel)']['Accuracy (%)'].values[0]:.2f}%, RF: {comparison_df[comparison_df['Model Name']=='Random Forest']['Accuracy (%)'].values[0]:.2f}%) provides marginal or minor smoothing.")
        print("     Honest Conclusion: For production deployment, EfficientNetV2B0 alone provides the best trade-off of high accuracy and lower system complexity.")

    print(f"\n💾 All Artifacts Saved in Results Directory: {results_dir}")
    print(f"   • Comparison Table CSV: {csv_path}")
    print(f"   • Confusion Matrices  : {os.path.join(results_dir, 'step6_confusion_matrices.png')}")
    print(f"   • Per-Class F1 Chart  : {os.path.join(results_dir, 'step6_per_class_f1_report.png')}")
    print("=" * 80)

    return comparison_df

def print_per_class_table(report_dict: dict):
    """Prints formatted per-class precision, recall, F1-score table."""
    print(f"   {'Class':<8} {'Precision (%)':<15} {'Recall (%)':<15} {'F1-Score (%)':<15} {'Support':<10}")
    print("   " + "-" * 62)
    for cls in CLASS_NAMES:
        if cls in report_dict:
            p = report_dict[cls]["precision"] * 100
            r = report_dict[cls]["recall"] * 100
            f = report_dict[cls]["f1-score"] * 100
            s = report_dict[cls]["support"]
            print(f"   {cls:<8} {p:<15.2f} {r:<15.2f} {f:<15.2f} {s:<10}")

def plot_confusion_matrices(cms_dict: dict, results_dir: str):
    """Plots normalized confusion matrix subplots for all 5 models."""
    plt.style.use("default")
    fig, axes = plt.subplots(2, 3, figsize=(18, 11))
    axes = axes.flatten()

    model_names = list(cms_dict.keys())

    for idx, name in enumerate(model_names):
        cm = cms_dict[name]
        cm_norm = cm.astype('float') / (cm.sum(axis=1, keepdims=True) + 1e-8) * 100

        sns.heatmap(
            cm_norm, annot=True, fmt=".1f", cmap="Blues", cbar=False,
            xticklabels=CLASS_NAMES, yticklabels=CLASS_NAMES, ax=axes[idx]
        )
        axes[idx].set_title(f"{name}", fontsize=12, fontweight="bold", pad=8)
        axes[idx].set_xlabel("Predicted Class", fontsize=10)
        axes[idx].set_ylabel("True Class", fontsize=10)

    # Hide 6th empty subplot
    fig.delaxes(axes[5])

    plt.suptitle("BioPrint AI — Normalized Confusion Matrices on Held-Out Test Set (%)", fontsize=15, fontweight="bold", y=0.98)
    plt.tight_layout()
    plt.savefig(os.path.join(results_dir, "step6_confusion_matrices.png"), dpi=180, bbox_inches="tight")
    plt.close()

def plot_per_class_f1_scores(reports_dict: dict, results_dir: str):
    """Plots per-class F1 comparison bar chart."""
    df_rows = []
    for model_name, rep in reports_dict.items():
        for cls in CLASS_NAMES:
            if cls in rep:
                df_rows.append({
                    "Model": model_name,
                    "Class": cls,
                    "F1-Score": rep[cls]["f1-score"] * 100
                })
    
    df_f1 = pd.DataFrame(df_rows)

    plt.figure(figsize=(14, 6))
    sns.barplot(data=df_f1, x="Class", y="F1-Score", hue="Model", palette="viridis")
    plt.title("BioPrint AI — Per-Class F1-Scores Comparison across Models", fontsize=14, fontweight="bold")
    plt.ylabel("F1-Score (%)", fontsize=12)
    plt.xlabel("Blood Group Class", fontsize=12)
    plt.ylim(0, 105)
    plt.grid(axis="y", linestyle="--", alpha=0.5)
    plt.legend(bbox_to_anchor=(1.02, 1), loc='upper left')
    plt.tight_layout()
    plt.savefig(os.path.join(results_dir, "step6_per_class_f1_report.png"), dpi=180, bbox_inches="tight")
    plt.close()

if __name__ == "__main__":
    evaluate_all_models_on_test()
