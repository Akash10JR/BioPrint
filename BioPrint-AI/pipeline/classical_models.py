"""
BioPrint AI — Step 4: Classical Machine Learning Models (SVM & Random Forest)
=============================================================================
Extracts hand-crafted biometric fingerprint features and trains classical classifiers:
1. Feature Extraction Pipeline:
   - Minutiae Approximation: Ridge endings and bifurcations detected via morphological skeletonization & 3x3 local neighborhood pixel count.
   - Ridge Density & Frequency: Average spatial gradient magnitude via Sobel operators & Gabor filter energy responses.
   - Pattern & Texture Descriptors: Gray Level Co-occurrence Matrix (GLCM) features (contrast, dissimilarity, homogeneity, energy, correlation) & Local Binary Patterns (LBP).
2. Classifiers:
   - Support Vector Machine (SVM) with RBF kernel tuned via GridSearchCV over C and gamma.
   - Random Forest Classifier tuned via GridSearchCV over n_estimators and max_depth.
3. Evaluation:
   - Uses identical 70/15/15 train/val/test splits as Step 2 for fair benchmarking.
   - Saves feature vectors, scalers, and trained models to results/.
"""

import os
import sys
import time
import numpy as np
import pandas as pd
import joblib
import cv2
from typing import Tuple, Dict, Any

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

from skimage.feature import graycomatrix, graycoprops, local_binary_pattern
from skimage.morphology import skeletonize
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GridSearchCV

from pipeline.preprocessing import clahe_ridge_preprocess

def extract_fingerprint_minutiae(gray_img: np.ndarray) -> Tuple[int, int]:
    """
    Approximates fingerprint minutiae (ridge endings and bifurcations) from binarized skeleton.
    - Ridge ending: Skeleton pixel with exactly 1 neighbor in 3x3 window (sum = 2).
    - Bifurcation : Skeleton pixel with 3 or more neighbors in 3x3 window (sum >= 4).
    """
    # Otsu thresholding -> binary mask
    _, binary = cv2.threshold(gray_img, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    binary_bool = binary > 0

    # Skeletonize fingerprint ridges
    skeleton = skeletonize(binary_bool)

    # 3x3 kernel convolution to count active neighbors
    kernel = np.array([[1, 1, 1],
                       [1, 0, 1],
                       [1, 1, 1]], dtype=np.uint8)
    
    neighbor_count = cv2.filter2D(skeleton.astype(np.uint8), -1, kernel)

    # Filter minutiae only on skeleton points
    endings = np.sum((neighbor_count == 1) & skeleton)
    bifurcations = np.sum((neighbor_count >= 3) & skeleton)

    return int(endings), int(bifurcations)

def extract_gabor_ridge_features(gray_img: np.ndarray) -> np.ndarray:
    """
    Extracts multi-orientation Gabor filter energy responses to measure ridge orientation & frequency.
    """
    gabor_energies = []
    ksize = 21
    sigma = 4.0
    lambd = 10.0
    gamma = 0.5
    psi = 0

    for theta in [0, np.pi/4, np.pi/2, 3*np.pi/4]:
        kernel = cv2.getGaborKernel((ksize, ksize), sigma, theta, lambd, gamma, psi, ktype=cv2.CV_32F)
        filtered = cv2.filter2D(gray_img, cv2.CV_32F, kernel)
        energy = float(np.mean(np.square(filtered)))
        gabor_energies.append(energy)

    return np.array(gabor_energies, dtype=np.float32)

def extract_handcrafted_features(img_path: str) -> np.ndarray:
    """
    Extracts a 22-dimensional feature vector per fingerprint image:
    - Minutiae counts: Endings, Bifurcations, Total Minutiae, Ratio (4)
    - Gradient / Ridge Density: Sobel X, Y, Magnitude mean & std (4)
    - Gabor Energies: 4 orientation angles (4)
    - GLCM Texture: Contrast, Dissimilarity, Homogeneity, Energy, Correlation, ASM (6)
    - LBP Histogram: Local Binary Pattern texture distribution (4 bins) (4)
    """
    # Load and preprocess image
    preprocessed_rgb = clahe_ridge_preprocess(img_path)
    gray_255 = (preprocessed_rgb[:, :, 0] * 255).astype(np.uint8)

    features = []

    # 1. Minutiae features
    endings, bifurcations = extract_fingerprint_minutiae(gray_255)
    total_minutiae = endings + bifurcations
    ratio = endings / (bifurcations + 1e-5)
    features.extend([endings, bifurcations, total_minutiae, ratio])

    # 2. Gradient / Ridge Density features (Sobel)
    sobelx = cv2.Sobel(gray_255, cv2.CV_64F, 1, 0, ksize=3)
    sobely = cv2.Sobel(gray_255, cv2.CV_64F, 0, 1, ksize=3)
    grad_mag = np.sqrt(sobelx**2 + sobely**2)
    features.extend([np.mean(sobelx), np.mean(sobely), np.mean(grad_mag), np.std(grad_mag)])

    # 3. Gabor filter orientation responses
    gabor_feats = extract_gabor_ridge_features(gray_255)
    features.extend(gabor_feats)

    # 4. GLCM Texture features
    glcm = graycomatrix(gray_255, distances=[1, 3], angles=[0, np.pi/4], levels=256, symmetric=True, normed=True)
    contrast = float(np.mean(graycoprops(glcm, 'contrast')))
    dissimilarity = float(np.mean(graycoprops(glcm, 'dissimilarity')))
    homogeneity = float(np.mean(graycoprops(glcm, 'homogeneity')))
    energy = float(np.mean(graycoprops(glcm, 'energy')))
    correlation = float(np.mean(graycoprops(glcm, 'correlation')))
    asm = float(np.mean(graycoprops(glcm, 'ASM')))
    features.extend([contrast, dissimilarity, homogeneity, energy, correlation, asm])

    # 5. Local Binary Patterns (LBP)
    lbp = local_binary_pattern(gray_255, P=8, R=1, method='uniform')
    lbp_hist, _ = np.histogram(lbp.ravel(), bins=4, range=(0, 4), density=True)
    features.extend(lbp_hist.tolist())

    return np.array(features, dtype=np.float32)

def extract_dataset_features(df: pd.DataFrame, desc: str = "Dataset") -> Tuple[np.ndarray, np.ndarray]:
    """
    Extracts features for all images in DataFrame. Returns X (N, D) and y (N,).
    """
    print(f"  • Extracting hand-crafted features for {len(df)} images in {desc}...")
    X_list = []
    for idx, row in df.iterrows():
        feat = extract_handcrafted_features(row["image_path"])
        X_list.append(feat)
        if (idx + 1) % 1000 == 0 or (idx + 1) == len(df):
            print(f"    Processed {idx + 1}/{len(df)} images...")
            
    X = np.array(X_list, dtype=np.float32)
    y = df["blood_group"].values
    return X, y

def train_classical_models(results_dir: str = None) -> Dict[str, Any]:
    """
    Extracts hand-crafted features, scales them, tunes SVM and Random Forest, and returns models.
    """
    if results_dir is None:
        results_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "results"))
    else:
        results_dir = os.path.abspath(results_dir)
    os.makedirs(results_dir, exist_ok=True)

    print("=" * 70)
    print("  STEP 4: CLASSICAL ML MODELS (SVM & RANDOM FOREST) REPORT")
    print("=" * 70)

    # Load splits created in Step 2
    train_df = pd.read_csv(os.path.join(results_dir, "train_split.csv"))
    val_df   = pd.read_csv(os.path.join(results_dir, "val_split.csv"))
    test_df  = pd.read_csv(os.path.join(results_dir, "test_split.csv"))

    # Feature Cache check
    feat_cache_path = os.path.join(results_dir, "classical_features.joblib")
    if os.path.exists(feat_cache_path):
        print("💾 Loading pre-extracted feature vectors from cache...")
        cached_data = joblib.load(feat_cache_path)
        X_train, y_train = cached_data["X_train"], cached_data["y_train"]
        X_val, y_val     = cached_data["X_val"], cached_data["y_val"]
        X_test, y_test   = cached_data["X_test"], cached_data["y_test"]
    else:
        print("🔍 Extracting 22-dimensional biometric feature vectors...")
        start_t = time.time()
        X_train, y_train = extract_dataset_features(train_df, "Train Set")
        X_val, y_val     = extract_dataset_features(val_df, "Val Set")
        X_test, y_test   = extract_dataset_features(test_df, "Test Set")
        print(f"✅ Feature extraction finished in {(time.time() - start_t)/60:.2f} mins.")

        joblib.dump({
            "X_train": X_train, "y_train": y_train,
            "X_val": X_val, "y_val": y_val,
            "X_test": X_test, "y_test": y_test
        }, feat_cache_path)
        print(f"💾 Feature vectors cached to: {feat_cache_path}")

    # Standardize Features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_val_scaled   = scaler.transform(X_val)
    X_test_scaled  = scaler.transform(X_test)
    joblib.dump(scaler, os.path.join(results_dir, "scaler.joblib"))

    # Combined Train + Val for final model fitting after hyperparameter selection
    X_tr_val = np.vstack([X_train_scaled, X_val_scaled])
    y_tr_val = np.concatenate([y_train, y_val])

    # --------------------------------------------------------------------------
    # 1. Support Vector Machine (SVM RBF)
    # --------------------------------------------------------------------------
    print("\n🌲 1. Tuning Support Vector Machine (SVM with RBF Kernel)...")
    svm_param_grid = {
        'C': [0.1, 1, 10, 50],
        'gamma': ['scale', 'auto', 0.01, 0.1],
        'class_weight': ['balanced']
    }
    
    grid_svm = GridSearchCV(
        SVC(kernel='rbf', probability=True, random_state=42),
        svm_param_grid,
        cv=3,
        scoring='accuracy',
        n_jobs=-1
    )
    grid_svm.fit(X_tr_val, y_tr_val)
    
    best_svm = grid_svm.best_estimator_
    svm_val_acc = best_svm.score(X_val_scaled, y_val) * 100
    print(f"   • Best SVM Parameters : {grid_svm.best_params_}")
    print(f"   • SVM Validation Acc  : {svm_val_acc:.2f}%")
    joblib.dump(best_svm, os.path.join(results_dir, "svm_model.joblib"))

    # --------------------------------------------------------------------------
    # 2. Random Forest Classifier
    # --------------------------------------------------------------------------
    print("\n🌴 2. Tuning Random Forest Classifier...")
    rf_param_grid = {
        'n_estimators': [100, 200],
        'max_depth': [10, 20, None],
        'min_samples_split': [2, 5],
        'class_weight': ['balanced']
    }
    
    grid_rf = GridSearchCV(
        RandomForestClassifier(random_state=42),
        rf_param_grid,
        cv=3,
        scoring='accuracy',
        n_jobs=-1
    )
    grid_rf.fit(X_tr_val, y_tr_val)

    best_rf = grid_rf.best_estimator_
    rf_val_acc = best_rf.score(X_val_scaled, y_val) * 100
    print(f"   • Best RF Parameters  : {grid_rf.best_params_}")
    print(f"   • RF Validation Acc   : {rf_val_acc:.2f}%")
    joblib.dump(best_rf, os.path.join(results_dir, "rf_model.joblib"))

    print("\n" + "=" * 70)
    print("  CLASSICAL MODELS TRAINING SUMMARY")
    print("=" * 70)
    print(f"  • SVM RBF Val Accuracy    : {svm_val_acc:.2f}%")
    print(f"  • Random Forest Val Acc  : {rf_val_acc:.2f}%")
    print(f"  • Feature Vector Size    : 22 dimensions per image")
    print(f"  • Saved Models           : svm_model.joblib, rf_model.joblib, scaler.joblib")
    print("=" * 70)

    return {
        "svm": best_svm,
        "rf": best_rf,
        "scaler": scaler,
        "X_test": X_test_scaled,
        "y_test": y_test
    }

if __name__ == "__main__":
    train_classical_models()
