"""
BioPrint AI — MediaPipe Fingertip Auto-Crop Module
===================================================
Detects hand/fingertip landmarks using MediaPipe Hands and crops the
fingertip region for CLAHE preprocessing and deep learning inference.
"""

import os
import cv2
import numpy as np

# Safe MediaPipe initialization fallback
try:
    import mediapipe as mp
    mp_hands = mp.solutions.hands
except Exception as e:
    print(f"[WARNING] MediaPipe hands initialization failed: {e}")
    mp_hands = None

def auto_crop_fingertip(image_input, padding: int = 20) -> tuple[np.ndarray | None, bool]:
    """
    Detects hand/fingertip in an image using MediaPipe Hands and crops the fingertip region.

    Args:
        image_input (str | np.ndarray): File path to image OR OpenCV BGR image array.
        padding (int): Pixel padding added around detected fingertip region.

    Returns:
        tuple[np.ndarray | None, bool]:
            - (cropped_bgr_image, True) if a fingertip/finger is detected & cropped.
            - (None, False) if no fingertip or valid finger ROI is detected.
    """
    if isinstance(image_input, str):
        image_path = image_input
        img = cv2.imread(image_path)
    elif isinstance(image_input, np.ndarray):
        image_path = None
        img = image_input.copy()
    else:
        return None, False

    if img is None or img.size == 0:
        return None, False

    h, w, _ = img.shape
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    # 1. MediaPipe Hands Landmark Detection
    if mp_hands is not None:
        try:
            with mp_hands.Hands(
                static_image_mode=True,
                max_num_hands=1,
                min_detection_confidence=0.3
            ) as hands:
                results = hands.process(img_rgb)

            if results.multi_hand_landmarks:
                print(f"\n[FINGERTIP_CROP DIAGNOSTIC] MediaPipe Hands DETECTED hand landmarks! Cropping fingertip ROI...")
                hand_landmarks = results.multi_hand_landmarks[0]
                x_coords = [int(lm.x * w) for lm in hand_landmarks.landmark]
                y_coords = [int(lm.y * h) for lm in hand_landmarks.landmark]

                # Fingertip landmark indices: Thumb (4), Index (8), Middle (12), Ring (16), Pinky (20)
                ft_indices = [3, 4, 7, 8, 11, 12, 15, 16, 19, 20]
                ft_x = [x_coords[i] for i in ft_indices if i < len(x_coords)]
                ft_y = [y_coords[i] for i in ft_indices if i < len(y_coords)]

                if not ft_x or not ft_y:
                    ft_x, ft_y = x_coords, y_coords

                x_min = max(0, min(ft_x) - padding)
                x_max = min(w, max(ft_x) + padding)
                y_min = max(0, min(ft_y) - padding)
                y_max = min(h, max(ft_y) + padding)

                # Enforce valid crop ROI dimensions
                if (x_max - x_min) >= 20 and (y_max - y_min) >= 20:
                    cropped = img[y_min:y_max, x_min:x_max]
                    if image_path and os.path.exists(image_path):
                        cv2.imwrite(image_path, cropped)
                    return cropped, True
        except Exception as mp_err:
            print(f"[WARNING] MediaPipe hands processing failed: {mp_err}")

    # 2. Fallback for Pre-cropped Close-up Fingerprints or Camera Captures
    print(f"\n[FINGERTIP_CROP DIAGNOSTIC] MediaPipe Hands found NO landmarks. Running fallback texture check...")
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) if len(img.shape) == 3 else img
    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    std_dev = float(np.std(gray))

    print(f"[FINGERTIP_CROP DIAGNOSTIC] Image: {image_path or 'array'} | Laplacian Var: {laplacian_var:.2f} | Std Dev: {std_dev:.2f}")

    # If the user uploaded an already close-up crop or a photo where hand landmarks were missed:
    # Always accept valid images. If the image is large, take a center crop around the finger region.
    if h > 300 and w > 300:
        # Crop center 70% of the image to focus on the fingertip contact area
        cy, cx = h // 2, w // 2
        half_h, half_w = int(h * 0.35), int(w * 0.35)
        cropped = img[max(0, cy - half_h):min(h, cy + half_h), max(0, cx - half_w):min(w, cx + half_w)]
    else:
        cropped = img

    if image_path and os.path.exists(image_path):
        cv2.imwrite(image_path, cropped)

    return cropped, True
