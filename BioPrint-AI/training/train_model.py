# ============================================================
# BioPrint AI -- Local Training Script (FIXED)
# EfficientNetV2S Blood Group Classification (8 Classes)
# CPU-Optimised (No GPU required)
# ============================================================
# Usage:
#   python training/train_model.py               # run full pipeline / resume
#   python training/train_model.py --rebuild     # force rebuild with EfficientNetV2S
#   python training/train_model.py --stage2-only   # run stage 2 only (stop before stage 3)
#   python training/train_model.py --stage3-only   # resume straight into stage 3 (skips stage 1 & 2)
# ============================================================

import os
import sys
import argparse
import numpy as np
import cv2

os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"   # Suppress oneDNN logs
os.environ["TF_CPP_MIN_LOG_LEVEL"]  = "2"   # Suppress TF info/warning logs

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

parser = argparse.ArgumentParser()
parser.add_argument("--rebuild", action="store_true",
                    help="Force rebuild model with EfficientNetV2S (ignores existing checkpoint)")
parser.add_argument("--stage2-only", action="store_true",
                    help="Stop after Stage 2 (partial unfreeze). Skips full-unfreeze Stage 3.")
parser.add_argument("--stage3-only", action="store_true",
                    help="Skip Stage 1 & Stage 2. Proceeds directly into Stage 3 (full unfreeze).")
args = parser.parse_args()

import tensorflow as tf
from tensorflow.keras.models import Model, load_model
from tensorflow.keras.layers import (
    Dense, Dropout, GlobalAveragePooling2D, BatchNormalization
)
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import EfficientNetV2S
from tensorflow.keras.callbacks import (
    EarlyStopping, ReduceLROnPlateau, ModelCheckpoint
)
from tensorflow.keras.optimizers import AdamW
from sklearn.utils.class_weight import compute_class_weight

# ── CPU Threading Optimisation ────────────────────────────────────────────────
tf.config.threading.set_inter_op_parallelism_threads(0)   # 0 = auto-detect
tf.config.threading.set_intra_op_parallelism_threads(0)

print("=" * 55)
print("  BioPrint AI — EfficientNetV2S Local Training")
print("=" * 55)
print(f"  TensorFlow : {tf.__version__}")
print(f"  GPU        : {tf.config.list_physical_devices('GPU') or 'None (CPU mode)'}")
print(f"  CPU cores  : {os.cpu_count()}")
print("=" * 55)

# ── Config ────────────────────────────────────────────────────────────────────
DATASET_PATH = "dataset"
MODEL_PATH   = "models/blood_group_model.keras"
IMG_SIZE     = (224, 224)
BATCH_SIZE   = 16
NUM_CLASSES  = 8
CLASS_NAMES  = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]

# ── CLAHE Fingerprint Preprocessing ──────────────────────────────────────────
def clahe_preprocess(img_array):
    """
    CLAHE-enhanced preprocessing for fingerprint ridge sharpness.
    """
    img = img_array.astype(np.uint8)
    gray     = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    clahe    = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)
    denoised = cv2.GaussianBlur(enhanced, (3, 3), 0)
    rgb      = cv2.cvtColor(denoised, cv2.COLOR_GRAY2RGB)
    return (rgb / 255.0).astype(np.float32)

# ── Data Pipeline ─────────────────────────────────────────────────────────────
print("\nInitialising data generators...")

# NOTE: horizontal_flip / vertical_flip DISABLED.
# Flipping fingerprint images can invert ridge orientation, which is real
# biometric structure - not a safe augmentation for this task.
train_datagen = ImageDataGenerator(
    rotation_range=25,
    zoom_range=0.15,
    width_shift_range=0.1,
    height_shift_range=0.1,
    shear_range=0.1,
    horizontal_flip=False,
    vertical_flip=False,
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
    raise Exception(f"No images found in '{DATASET_PATH}'. Check the folder structure.")

print(f"  Train samples : {train_generator.samples}")
print(f"  Val   samples : {val_generator.samples}")
print(f"  Classes       : {list(train_generator.class_indices.keys())}")

# Balanced class weights for imbalanced dataset
class_indices     = train_generator.classes
class_weights_arr = compute_class_weight(
    class_weight="balanced",
    classes=np.unique(class_indices),
    y=class_indices
)
class_weights = dict(enumerate(class_weights_arr))
print(f"  Class weights : { {CLASS_NAMES[i]: round(w, 2) for i, w in class_weights.items()} }")

os.makedirs("models", exist_ok=True)

# ── Model ─────────────────────────────────────────────────────────────────────
# FIX: track best-ever val_accuracy across the WHOLE run (all stages), not
# reset per stage. Without this, a later stage that performs WORSE than an
# earlier stage can still overwrite your best checkpoint.
best_val_acc = 0.0

if os.path.exists(MODEL_PATH) and not args.rebuild:
    print(f"\nLoading existing model: {MODEL_PATH}")
    model = load_model(MODEL_PATH)
    print(f"  Resuming training from saved checkpoint.")
    stage_1_epochs = 0

    print("  Evaluating existing checkpoint to establish baseline...")
    val_generator.reset()
    _, best_val_acc = model.evaluate(val_generator, verbose=0)
    print(f"  Existing checkpoint val_accuracy: {best_val_acc*100:.2f}%  (new checkpoints must beat this)")
else:
    if args.rebuild:
        print("\n--rebuild flag set: ignoring existing model, building EfficientNetV2S fresh.")
    print("\nBuilding EfficientNetV2S from scratch...")
    base_model = EfficientNetV2S(
        weights="imagenet",
        include_top=False,
        input_shape=(224, 224, 3)
    )
    base_model.trainable = False   # Freeze backbone for warmup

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

print(f"  Total parameters : {model.count_params():,}")

# ── Shared Callbacks ──────────────────────────────────────────────────────────
def make_callbacks(patience_es=6, patience_lr=3):
    return [
        ModelCheckpoint(
            MODEL_PATH,
            save_best_only=True,
            monitor="val_accuracy",
            mode="max",
            initial_value_threshold=best_val_acc,   # FIX: only save genuine global improvements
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
        )
    ]

# ── Stage 1: Warmup (head only) ───────────────────────────────────────────────
if stage_1_epochs > 0:
    print("\n" + "-"*55)
    print("  Stage 1 -- Warmup: training classification head only")
    print("-"*55)
    history = model.fit(
        train_generator,
        epochs=stage_1_epochs,
        validation_data=val_generator,
        class_weight=class_weights,
        callbacks=make_callbacks(patience_es=3, patience_lr=2)
    )
    best_val_acc = max(best_val_acc, max(history.history.get("val_accuracy", [0])))

# ── Stage 2: Partial Unfreeze (top 34% of backbone) ──────────────────────────
if args.stage3_only:
    print("\n--stage3-only flag set: skipping Stage 2 (partial unfreeze).")
else:
    print("\n" + "-"*55)
    print("  Stage 2 -- Fine-tuning top 34% of backbone layers")
    print("-"*55)

    total_layers  = len(model.layers)
    unfreeze_from = int(total_layers * 0.66)
    for i, layer in enumerate(model.layers):
        layer.trainable = i >= unfreeze_from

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
    print(f"\n  Best val_accuracy so far (after Stage 2): {best_val_acc*100:.2f}%")

# ── Stage 3: Full Fine-Tune ───────────────────────────────────────────────────
if args.stage2_only:
    print("\n--stage2-only flag set: skipping Stage 3 (full unfreeze).")
else:
    print("\n" + "-"*55)
    print("  Stage 3 -- Full model fine-tuning at very low LR")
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

    if max(history.history.get("val_accuracy", [0])) < best_val_acc:
        print("\n  NOTE: Stage 3 did not beat the best checkpoint from an earlier stage.")
        print("  The saved model file still contains the BETTER earlier checkpoint (this is correct).")

# ── Final Evaluation ──────────────────────────────────────────────────────────
# FIX: load the actual best saved checkpoint for final evaluation, rather than
# evaluating whatever is currently in memory (which may be a worse, later state
# that EarlyStopping's restore_best_weights only partially protects against
# across stage boundaries).
print("\n" + "-"*55)
print("  Final Evaluation (loading best saved checkpoint)")
print("-"*55)

best_model = load_model(MODEL_PATH)
val_generator.reset()
loss, accuracy = best_model.evaluate(val_generator, verbose=1)

print("\n" + "="*55)
print(f"  Model        : EfficientNetV2S")
print(f"  Val Accuracy : {accuracy * 100:.2f}%")
print(f"  Val Loss     : {loss:.4f}")
print(f"  Saved to     : {MODEL_PATH}")
print("="*55)

# NOTE: removed the old unconditional `model.save(MODEL_PATH)` call.
# ModelCheckpoint is now the ONLY thing that writes to MODEL_PATH, and it
# only does so when val_accuracy genuinely improves on the best-ever score.
print("\nTraining complete! Restart the FastAPI server to use the new model.")