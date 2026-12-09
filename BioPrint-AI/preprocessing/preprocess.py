"""
BioPrint AI — Clean Fingerprint Preprocessing Pipeline
======================================================
Applies CLAHE (Adaptive Histogram Equalization) and Gaussian denoising
to produce crisp, sharp ridge contrast for deep learning inference.
"""

import cv2
import numpy as np

IMG_SIZE = 224

def check_image_quality(image_path: str) -> dict:
    """
    Computes image blur and noise quality metrics using Laplacian Variance & Contrast.
    """
    img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        return {"is_blurry": True, "blur_score": 0.0, "quality": "Unreadable"}

    # Laplacian Variance for Blur Detection
    laplacian_var = float(cv2.Laplacian(img, cv2.CV_64F).var())
    is_blurry = laplacian_var < 45.0  # Threshold for blurry camera photos

    # Contrast metric
    min_val, max_val, _, _ = cv2.minMaxLoc(img)
    contrast_range = max_val - min_val

    if laplacian_var > 120 and contrast_range > 150:
        quality = "Excellent (Sharp)"
    elif laplacian_var > 45:
        quality = "Good (Acceptable)"
    else:
        quality = "Blurry / Noisy"

    return {
        "is_blurry": is_blurry,
        "blur_score": round(laplacian_var, 1),
        "contrast_score": int(contrast_range),
        "quality": quality
    }

def preprocess_image(image_path: str) -> np.ndarray:
    """
    Fingerprint Preprocessing Pipeline — matched exactly to training pipeline in train_model.py:
    1. Grayscale conversion
    2. CLAHE (clipLimit=2.0, tileGridSize=8x8) — same as training
    3. GaussianBlur (3, 3) — same denoiser as training
    4. Expand to 3-channel RGB
    5. Resize to (224, 224) & Normalize to [0, 1]

    NOTE: clipLimit=2.0 and GaussianBlur must stay in sync with the CLAHE
    preprocessing function in training/train_model.py (clahe_preprocess).
    Using different parameters at inference vs training degrades accuracy.
    """
    img = cv2.imread(image_path)
    if img is None:
        raise FileNotFoundError(f"Image could not be loaded from path: {image_path}")

    # 1. Grayscale conversion
    if len(img.shape) == 3 and img.shape[2] == 3:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    else:
        gray = img

    # 2. CLAHE — clipLimit=2.0 matches training (train_model.py clahe_preprocess)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)

    # 3. Gaussian denoising — matches training pipeline (GaussianBlur 3x3)
    denoised = cv2.GaussianBlur(enhanced, (3, 3), 0)

    # 4. Expand to 3-channel RGB for EfficientNet backbones
    rgb = cv2.cvtColor(denoised, cv2.COLOR_GRAY2RGB)

    # 5. Resize to input dimensions (224, 224)
    resized = cv2.resize(rgb, (IMG_SIZE, IMG_SIZE), interpolation=cv2.INTER_AREA)

    # 6. Normalize pixel values to [0, 1]
    normalized = (resized / 255.0).astype(np.float32)

    return normalized

def get_tta_images(image_path: str) -> np.ndarray:
    """
    Generates a topology-preserving Test-Time Augmentation (TTA) batch:
    - Original preprocessed image
    - Rotation +4°
    - Rotation -4°
    - Contrast variation (1.05x)
    Note: Horizontal flipping (fliplr) is EXCLUDED because flipping a fingerprint
    changes its core/delta topology (e.g. Left Loop -> Right Loop), which dilutes accuracy.
    Returns array of shape (4, 224, 224, 3).
    """
    base_img = preprocess_image(image_path)
    h, w = base_img.shape[:2]
    center = (w // 2, h // 2)

    variations = [base_img]

    # 1. Rotation +4°
    M_plus = cv2.getRotationMatrix2D(center, 4, 1.0)
    rot_plus = cv2.warpAffine(base_img, M_plus, (w, h), borderMode=cv2.BORDER_REPLICATE)
    variations.append(rot_plus.astype(np.float32))

    # 2. Rotation -4°
    M_minus = cv2.getRotationMatrix2D(center, -4, 1.0)
    rot_minus = cv2.warpAffine(base_img, M_minus, (w, h), borderMode=cv2.BORDER_REPLICATE)
    variations.append(rot_minus.astype(np.float32))

    # 3. Subtle Contrast Variation (1.05x)
    bright = np.clip(base_img * 1.05, 0.0, 1.0).astype(np.float32)
    variations.append(bright)

    return np.array(variations, dtype=np.float32)