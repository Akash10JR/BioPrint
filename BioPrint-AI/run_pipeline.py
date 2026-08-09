"""
BioPrint AI — Master End-to-End Pipeline Orchestrator
======================================================
Executes all 6 steps sequentially:
  • Step 1: Data Audit & Label Verification
  • Step 2: CLAHE Preprocessing & Stratified 70/15/15 Data Splitting
  • Step 3: Primary Deep Learning Model (EfficientNetV2B0 Two-Phase Training)
  • Step 4: Classical ML Models (Minutiae/GLCM/Gabor/LBP Feature Extraction + Tuned SVM & Random Forest)
  • Step 5: Ensemble Framework (Soft Voting & Logistic Regression Stacking)
  • Step 6: Test Set Evaluation, Confusion Matrices & Comparative CSV Reporting

Usage:
  python run_pipeline.py              # Full end-to-end training and evaluation
  python run_pipeline.py --step 3     # Run specific step only
"""

import os
import sys
import time
import argparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

from pipeline.data_loader import run_data_audit
from pipeline.preprocessing import run_preprocessing_pipeline
from pipeline.model_efficientnet import train_efficientnetv2b0
from pipeline.classical_models import train_classical_models
from pipeline.ensemble_model import build_and_evaluate_ensemble
from pipeline.evaluation import evaluate_all_models_on_test

def main():
    parser = argparse.ArgumentParser(description="BioPrint AI End-to-End Pipeline")
    parser.add_argument("--step", type=int, choices=[1, 2, 3, 4, 5, 6], help="Run a specific step only")
    args = parser.parse_args()

    results_dir = os.path.join(BASE_DIR, "results")
    os.makedirs(results_dir, exist_ok=True)

    print("=" * 80)
    print("      BIOPRINT AI — FINGERPRINT BLOOD GROUP CLASSIFICATION PIPELINE")
    print("=" * 80)
    print(f"Project Directory : {BASE_DIR}")
    print(f"Results Directory : {results_dir}\n")

    t_start = time.time()

    if args.step:
        steps_to_run = [args.step]
    else:
        steps_to_run = [1, 2, 3, 4, 5, 6]

    if 1 in steps_to_run:
        print("\n" + "#" * 80)
        print("  STEP 1 / 6: DATA AUDIT & LABEL VERIFICATION")
        print("#" * 80)
        run_data_audit(results_dir=results_dir)

    if 2 in steps_to_run:
        print("\n" + "#" * 80)
        print("  STEP 2 / 6: CLAHE PREPROCESSING & STRATIFIED DATA SPLITTING")
        print("#" * 80)
        run_preprocessing_pipeline(results_dir=results_dir)

    if 3 in steps_to_run:
        print("\n" + "#" * 80)
        print("  STEP 3 / 6: EFFICIENTNETV2B0 DEEP TRANSFER LEARNING")
        print("#" * 80)
        # Using 5 warmup epochs + 8 fine-tune epochs for solid training
        train_efficientnetv2b0(epochs_warmup=5, epochs_finetune=8, results_dir=results_dir)

    if 4 in steps_to_run:
        print("\n" + "#" * 80)
        print("  STEP 4 / 6: CLASSICAL ML (MINUTIAE/GLCM FEATURES + SVM & RANDOM FOREST)")
        print("#" * 80)
        train_classical_models(results_dir=results_dir)

    if 5 in steps_to_run:
        print("\n" + "#" * 80)
        print("  STEP 5 / 6: ENSEMBLE BUILDING (SOFT VOTING & STACKING)")
        print("#" * 80)
        build_and_evaluate_ensemble(results_dir=results_dir)

    if 6 in steps_to_run:
        print("\n" + "#" * 80)
        print("  STEP 6 / 6: TEST SET EVALUATION & COMPARATIVE REPORTING")
        print("#" * 80)
        evaluate_all_models_on_test(results_dir=results_dir)

    t_total = time.time() - t_start
    print("\n" + "=" * 80)
    print(f"🎉 PIPELINE EXECUTION FINISHED SUCCESSFULLY IN {t_total/60:.2f} MINUTES!")
    print("=" * 80)

if __name__ == "__main__":
    main()
