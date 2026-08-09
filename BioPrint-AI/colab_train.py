# ============================================================
# BioPrint AI — Google Colab GPU Training Script (BUG-FIXED)
# EfficientNetV2S Blood Group Classification (8 Classes)
# Validated baseline checkpoint support with --stage3-only
# Checkpoints saved directly to Google Drive
# ============================================================
# Usage in Google Colab terminal or notebook cell:
#   python colab_train.py                     # Run full training pipeline
#   python colab_train.py --stage3-only       # Resume baseline model straight into Stage 3
#   python colab_train.py --rebuild           # Force rebuild model from scratch
# ============================================================

import os
import sys
import zipfile
import argparse
import glob
import time
import numpy as np
import cv2

os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"
os.environ["TF_CPP_MIN_LOG_LEVEL"]  = "2"

# ── Parse Arguments ───────────────────────────────────────────────────────────
parser = argparse.ArgumentParser(description="BioPrint AI Google Colab Training")
parser.add_argument("--rebuild", action="store_true",
                    help="Force rebuild model from scratch with EfficientNetV2S (ignores existing checkpoint)")
parser.add_argument("--stage2-only", action="store_true",
                    help="Stop after Stage 2 (partial unfreeze). Skips full-unfreeze Stage 3.")
parser.add_argument("--stage3-only", action="store_true",
                    help="Skip Stage 1 & Stage 2. Proceeds directly into Stage 3 (full unfreeze).")
parser.add_argument("--drive-dir", type=str, default="/content/drive/MyDrive/BioPrint-AI",
                    help="Google Drive working directory for saving checkpoints and logs.")
args, unknown = parser.parse_known_args()

# ── Auto-Mount Google Drive in Colab ──────────────────────────────────────────
try:
    from google.colab import drive
    if not os.path.exists("/content/drive"):
        print("📁 Mounting Google Drive...")
        drive.mount("/content/drive")
        print("✅ Google Drive mounted successfully!")
except Exception:
    pass

import tensorflow as tf
from tensorflow.keras.models import Model, load_model
from tensorflow.keras.layers import (
    Dense, Dropout, GlobalAveragePooling2D, BatchNormalization
)
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import EfficientNetV2S
from tensorflow.keras.callbacks import (
    EarlyStopping, ReduceLROnPlateau, ModelCheckpoint, Callback
)
from tensorflow.keras.optimizers import AdamW
from sklearn.utils.class_weight import compute_class_weight
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import classification_report, confusion_matrix

print("=" * 65)
print("  BioPrint AI — EfficientNetV2S Google Colab GPU Training")
print("=" * 65)
print(f"  TensorFlow : {tf.__version__}")

gpus = tf.config.list_physical_devices('GPU')
print(f"  GPUs       : {gpus}")

if not gpus:
    print("\n" + "!" * 65)
    print("  ❌ WARNING: No GPU detected!")
    print("  Please switch your Google Colab runtime to GPU for fast training:")
    print("    1. Click 'Runtime' in top menu bar")
    print("    2. Click 'Change runtime type'")
    print("    3. Select 'T4 GPU' under Hardware accelerator")
    print("    4. Click 'Save' and run again.")
    print("!" * 65 + "\n")
else:
    for gpu in gpus:
        try:
            tf.config.experimental.set_memory_growth(gpu, True)
        except Exception:
            pass
    print("  ✅ GPU Active & Ready for acceleration!")

print("=" * 65)

# ── Paths & Google Drive Checkpoint Storage ───────────────────────────────────
DRIVE_DIR    = args.drive_dir
DATASET_PATH = "/content/dataset"

MODEL_DIR    = os.path.join(DRIVE_DIR, "models")
EVAL_DIR     = os.path.join(DRIVE_DIR, "evaluation")
os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(EVAL_DIR, exist_ok=True)

# Google Drive path for model checkpoint (survives Colab disconnects)
MODEL_PATH = os.path.join(MODEL_DIR, "blood_group_model.keras")

# Check if a model checkpoint exists in alternative Drive paths if primary isn't found
if not os.path.exists(MODEL_PATH):
    candidate_models = [
        "/content/drive/MyDrive/BioPrint-AI/models/blood_group_model.keras",
        "/content/drive/MyDrive/colab_upload/models/blood_group_model.keras",
        "/content/drive/MyDrive/blood_group_model.keras",
    ] + glob.glob("/content/drive/MyDrive/**/blood_group_model.keras", recursive=True)

    for mpath in candidate_models:
        if os.path.exists(mpath):
            MODEL_PATH = mpath
            break

print(f"  Drive Directory  : {DRIVE_DIR}")
print(f"  Checkpoint Path  : {MODEL_PATH}")

IMG_SIZE    = (224, 224)
BATCH_SIZE  = 32    # T4 GPU optimized batch size
NUM_CLASSES = 8
CLASS_NAMES = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]

# ── Step 1: Extract Dataset ───────────────────────────────────────────────────
if not os.path.exists(DATASET_PATH):
    candidate_zips = [
        os.path.join(DRIVE_DIR, "dataset.zip"),
        os.path.join(DRIVE_DIR, "dataset_balanced.zip"),
        "/content/drive/MyDrive/BioPrint-AI/dataset.zip",
        "/content/drive/MyDrive/colab_upload/dataset.zip",
        "/content/drive/MyDrive/dataset.zip",
        "/content/dataset.zip"
    ] + glob.glob("/content/drive/MyDrive/**/*.zip", recursive=True)

    zip_src = None
    for zpath in candidate_zips:
        if os.path.exists(zpath):
            zip_src = zpath
            break

    if zip_src:
        print(f"\n📦 Found dataset archive at: '{zip_src}'")
        print("📦 Extracting dataset to /content/...")
        with zipfile.ZipFile(zip_src, 'r') as z:
            z.extractall("/content/")
        print("✅ Dataset successfully extracted!")
    else:
        raise FileNotFoundError("Could not find dataset.zip anywhere on Google Drive. Please upload dataset.zip to your Google Drive!")
else:
    print("\n✅ Dataset already extracted at /content/dataset.")

# ── CLAHE Fingerprint Preprocessing ──────────────────────────────────────────
def clahe_preprocess(img_array):
    """
    CLAHE-enhanced preprocessing for fingerprint ridge sharpness.
    Matches training/train_model.py logic exactly.
    """
    img = img_array.astype(np.uint8)
    gray     = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    clahe    = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)
    denoised = cv2.GaussianBlur(enhanced, (3, 3), 0)
    rgb      = cv2.cvtColor(denoised, cv2.COLOR_GRAY2RGB)
    return (rgb / 255.0).astype(np.float32)

# ── Data Generators ───────────────────────────────────────────────────────────
print("\nInitialising data generators (Flips DISABLED for orientation integrity)...")

# NOTE: horizontal_flip / vertical_flip DISABLED per train_model.py
train_datagen = ImageDataGenerator(
    rotation_range=25,
    zoom_range=0.15,
    width_shift_range=0.1,
    height_shift_range=0.1,
    shear_range=0.1,
    horizontal_flip=False,    # DISABLED
    vertical_flip=False,      # DISABLED
    brightness_range=[0.85, 1.15],
    validation_split=0.2,
    preprocessing_function=clahe_preprocess
)

val_datagen = ImageDataGenerator(
    validation_split=0.2,
    preprocessing_function=clahe_preprocess
)

train_generator = train_datagen.flow_from_directory(
    DATASET_PATH,
    target_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    class_mode="categorical",
    subset="training",
    shuffle=True
)

val_generator = val_datagen.flow_from_directory(
    DATASET_PATH,
    target_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    class_mode="categorical",
    subset="validation",
    shuffle=False
)

if train_generator.samples == 0:
    raise Exception(f"No images found in '{DATASET_PATH}'. Check dataset folder structure.")

print(f"  Train samples : {train_generator.samples}")
print(f"  Val   samples : {val_generator.samples}")

class_indices     = train_generator.classes
class_weights_arr = compute_class_weight(
    class_weight="balanced",
    classes=np.unique(class_indices),
    y=class_indices
)
class_weights = dict(enumerate(class_weights_arr))
print(f"  Class weights : { {CLASS_NAMES[i]: round(w, 2) for i, w in class_weights.items()} }")

# ── Model & Baseline Checkpoint Protection ───────────────────────────────────
best_val_acc = 0.0

if os.path.exists(MODEL_PATH) and not args.rebuild:
    print(f"\n📂 Found existing checkpoint on Google Drive: {MODEL_PATH}")
    model = load_model(MODEL_PATH)
    print("  Loaded baseline model successfully!")
    stage_1_epochs = 0

    print("  Evaluating baseline checkpoint to establish initial_value_threshold...")
    val_generator.reset()
    loss, best_val_acc = model.evaluate(val_generator, verbose=1)
    print(f"  📊 Baseline Checkpoint val_accuracy: {best_val_acc*100:.2f}%  (new checkpoints must beat this)")
else:
    if args.rebuild:
        print("\n--rebuild flag set: building fresh EfficientNetV2S architecture.")
    else:
        print("\nNo existing checkpoint found. Building EfficientNetV2S from scratch...")

    base_model = EfficientNetV2S(
        weights="imagenet",
        include_top=False,
        input_shape=(224, 224, 3)
    )
    base_model.trainable = False

    x = base_model.output
    x = GlobalAveragePooling2D()(x)
    x = Dense(768, activation="gelu")(x)
    x = BatchNormalization()(x)
    x = Dropout(0.45)(x)
    x = Dense(384, activation="gelu")(x)
    x = BatchNormalization()(x)
    x = Dropout(0.35)(x)
    x = Dense(128, activation="gelu")(x)
    x = Dropout(0.2)(x)
    output = Dense(NUM_CLASSES, activation="softmax")(x)

    model = Model(inputs=base_model.input, outputs=output)
    model.compile(
        optimizer=AdamW(learning_rate=1e-3, weight_decay=1e-4),
        loss="categorical_crossentropy",
        metrics=["accuracy"]
    )
    stage_1_epochs = 5

print(f"  Total Parameters : {model.count_params():,}")

# Custom Epoch Timer Callback
class EpochTimerCallback(Callback):
    def on_epoch_begin(self, epoch, logs=None):
        self.epoch_start_time = time.time()
    def on_epoch_end(self, epoch, logs=None):
        elapsed = time.time() - self.epoch_start_time
        print(f"  ⏱️  Epoch {epoch+1} completed in {elapsed:.2f}s ({elapsed/60:.2f} mins)")

# ── Callbacks Factory ─────────────────────────────────────────────────────────
def make_callbacks(patience_es=6, patience_lr=3):
    return [
        ModelCheckpoint(
            MODEL_PATH,
            save_best_only=True,
            monitor="val_accuracy",
            mode="max",
            initial_value_threshold=best_val_acc,   # Checkpoint protection fix
            verbose=1
        ),
        EarlyStopping(
            monitor="val_accuracy",
            patience=patience_es,
            restore_best_weights=True,
            verbose=1
        ),
        ReduceLROnPlateau(
            monitor="val_loss",
            factor=0.5,
            patience=patience_lr,
            min_lr=1e-7,
            verbose=1
        ),
        EpochTimerCallback()
    ]

# ── Stage 1: Warmup (Classification Head Only) ─────────────────────────────
if stage_1_epochs > 0 and not args.stage3_only:
    print("\n" + "-"*55)
    print("  Stage 1 -- Warmup: Training classification head only")
    print("-"*55)
    history = model.fit(
        train_generator,
        epochs=stage_1_epochs,
        validation_data=val_generator,
        class_weight=class_weights,
        callbacks=make_callbacks(patience_es=3, patience_lr=2)
    )
    best_val_acc = max(best_val_acc, max(history.history.get("val_accuracy", [0])))

# ── Stage 2: Partial Unfreeze (Top 34% Backbone) ──────────────────────────────
if args.stage3_only:
    print("\n⏩ --stage3-only enabled: Skipping Stage 1 and Stage 2.")
else:
    print("\n" + "-"*55)
    print("  Stage 2 -- Fine-tuning top 34% of backbone layers")
    print("-"*55)

    total_layers  = len(model.layers)
    unfreeze_from = int(total_layers * 0.66)
    for i, layer in enumerate(model.layers):
        layer.trainable = (i >= unfreeze_from)

    model.compile(
        optimizer=AdamW(learning_rate=5e-5, weight_decay=1e-4),
        loss="categorical_crossentropy",
        metrics=["accuracy"]
    )
    print(f"  Trainable layers: {sum(1 for l in model.layers if l.trainable)}/{total_layers}")

    history = model.fit(
        train_generator,
        epochs=10,
        validation_data=val_generator,
        class_weight=class_weights,
        callbacks=make_callbacks(patience_es=5, patience_lr=3)
    )
    best_val_acc = max(best_val_acc, max(history.history.get("val_accuracy", [0])))

# ── Stage 3: Full Fine-Tune (Full Unfreeze) ───────────────────────────────────
if args.stage2_only:
    print("\n--stage2-only enabled: Skipping Stage 3.")
else:
    print("\n" + "-"*55)
    print("  Stage 3 -- Full model fine-tuning at LR=1e-5 (Full Unfreeze)")
    print("-"*55)

    for layer in model.layers:
        layer.trainable = True

    model.compile(
        optimizer=AdamW(learning_rate=1e-5, weight_decay=1e-5),
        loss="categorical_crossentropy",
        metrics=["accuracy"]
    )

    history = model.fit(
        train_generator,
        epochs=15,
        validation_data=val_generator,
        class_weight=class_weights,
        callbacks=make_callbacks(patience_es=6, patience_lr=4)
    )
    best_val_acc = max(best_val_acc, max(history.history.get("val_accuracy", [0])))

# ── Final Evaluation ──────────────────────────────────────────────────────────
print("\n" + "="*65)
print("  Final Evaluation (Loading best saved checkpoint from Google Drive)")
print("="*65)

best_model = load_model(MODEL_PATH)
val_generator.reset()
loss, accuracy = best_model.evaluate(val_generator, verbose=1)

print("\n" + "="*65)
print(f"  Model Architecture : EfficientNetV2S")
print(f"  Final Val Accuracy : {accuracy * 100:.2f}%")
print(f"  Final Val Loss     : {loss:.4f}")
print(f"  Saved Checkpoint   : {MODEL_PATH}")
print("="*65)

# Classification Report & Confusion Matrix
val_generator.reset()
preds  = best_model.predict(val_generator, verbose=1)
y_pred = np.argmax(preds, axis=1)
y_true = val_generator.classes

print("\nPer-Class Metrics Report:")
print(classification_report(y_true, y_pred, target_names=CLASS_NAMES))

cm = confusion_matrix(y_true, y_pred)
plt.figure(figsize=(9, 7))
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
            xticklabels=CLASS_NAMES, yticklabels=CLASS_NAMES)
plt.title(f'BioPrint AI — EfficientNetV2S Confusion Matrix\nVal Accuracy: {accuracy*100:.2f}%', fontsize=13, fontweight='bold')
plt.ylabel('True Class')
plt.xlabel('Predicted Class')
plt.tight_layout()

cm_save_path = os.path.join(EVAL_DIR, "confusion_matrix.png")
plt.savefig(cm_save_path, dpi=150)
plt.show()

print(f"\n✅ Confusion matrix saved to: {cm_save_path}")
print("🎉 Google Colab GPU training run complete!")
