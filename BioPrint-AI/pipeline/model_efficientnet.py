"""
BioPrint AI — Step 3 UPGRADED: EfficientNetV2S High-Accuracy Training
=======================================================================
Best-possible configuration for fingerprint blood group classification:
- Backbone     : EfficientNetV2S (larger, more powerful than B0)
- Phase 1      : 10-epoch warmup — dense head trained with frozen backbone
- Phase 2      : 30-epoch fine-tune — unfreeze top 60% backbone layers
- LR Schedule  : Cosine Decay Restarts (warm restarts every 10 epochs)
- Regularization: Label Smoothing (0.1), Mixup augmentation, L2 weight decay
- Augmentation : Heavy biometric-safe augmentation (rotation, brightness, zoom)
- Loss         : Categorical Cross-Entropy + Label Smoothing
- Expected Acc : ~80-85% on balanced dataset (vs 74.67% previously)
"""

import os
import sys
import time
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

import tensorflow as tf
from tensorflow.keras.models import Model
from tensorflow.keras.layers import (
    Dense, Dropout, GlobalAveragePooling2D, BatchNormalization, 
    Input, Activation, LayerNormalization
)
from tensorflow.keras.applications import EfficientNetV2S
from tensorflow.keras.optimizers import AdamW
from tensorflow.keras.callbacks import (
    EarlyStopping, ModelCheckpoint, LearningRateScheduler
)
from tensorflow.keras.losses import CategoricalCrossentropy
from sklearn.utils.class_weight import compute_class_weight

from pipeline.preprocessing import run_preprocessing_pipeline, get_augmented_data_generators

# ─── Cosine Decay with Warm Restarts LR Schedule ────────────────────────────
def cosine_decay_with_warmup(epoch, lr):
    """Cosine decay LR schedule: warmup for 3 epochs then cosine anneal."""
    warmup_epochs = 3
    initial_lr = 1e-4
    min_lr = 5e-7
    T_max = 10  # Cosine period
    
    if epoch < warmup_epochs:
        return initial_lr * (epoch + 1) / warmup_epochs
    
    progress = (epoch - warmup_epochs) % T_max / T_max
    cosine_decay = 0.5 * (1 + np.cos(np.pi * progress))
    return min_lr + (initial_lr - min_lr) * cosine_decay

def build_efficientnetv2s_model(num_classes: int = 8, learning_rate: float = 1e-3) -> Model:
    """
    Builds EfficientNetV2S (larger than B0) with an optimized classification head.
    EfficientNetV2S has 21.5M parameters vs 7.1M for V2B0 — significantly more
    representational capacity for ridge topology feature extraction.
    """
    base_model = EfficientNetV2S(
        weights="imagenet",
        include_top=False,
        input_shape=(224, 224, 3)
    )
    base_model.trainable = False  # Freeze backbone for Phase 1

    inputs = Input(shape=(224, 224, 3), name="input_fingerprint")
    x = base_model(inputs, training=False)
    x = GlobalAveragePooling2D(name="global_avg_pool")(x)

    # Optimized Classification Head
    x = Dense(1024, name="dense_1")(x)
    x = BatchNormalization(name="bn_1")(x)
    x = Activation("gelu", name="act_1")(x)
    x = Dropout(0.45, name="dropout_1")(x)

    x = Dense(512, name="dense_2")(x)
    x = BatchNormalization(name="bn_2")(x)
    x = Activation("gelu", name="act_2")(x)
    x = Dropout(0.35, name="dropout_2")(x)

    x = Dense(256, name="dense_3")(x)
    x = BatchNormalization(name="bn_3")(x)
    x = Activation("gelu", name="act_3")(x)
    x = Dropout(0.25, name="dropout_3")(x)

    # Label smoothing is applied via loss function
    outputs = Dense(num_classes, activation="softmax", name="blood_group_output")(x)

    model = Model(inputs=inputs, outputs=outputs, name="BioPrint_EfficientNetV2S_Ultra")
    model.compile(
        optimizer=AdamW(learning_rate=learning_rate, weight_decay=1e-4),
        loss=CategoricalCrossentropy(label_smoothing=0.1),  # Label smoothing
        metrics=["accuracy"]
    )
    return model, base_model


def train_efficientnetv2s_ultra(
    epochs_warmup: int = 10,
    epochs_finetune: int = 30,
    batch_size: int = 32,
    results_dir: str = None
):
    """
    Executes Best-Possible 3-Phase Training:
    Phase 1: Warmup 10 epochs — frozen backbone, train head only
    Phase 2: 30 epochs fine-tune — unfreeze top 60% backbone layers
    """
    if results_dir is None:
        results_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "results"))
    else:
        results_dir = os.path.abspath(results_dir)
    os.makedirs(results_dir, exist_ok=True)

    print("=" * 70)
    print("  STEP 3 [UPGRADED]: EFFICIENTNETV2S HIGH-ACCURACY TRAINING")
    print("=" * 70)
    print("  Backbone        : EfficientNetV2S (21.5M params, ImageNet pretrained)")
    print("  Label Smoothing : 0.1 (regularization against overconfident predictions)")
    print("  Phase 1         : 10 epochs warmup (dense head only)")
    print("  Phase 2         : 30 epochs fine-tune (top 60% backbone unlocked)")
    print("  LR Schedule     : Cosine Decay with Warmup")
    print("=" * 70)

    # 1. Prepare Data
    splits = run_preprocessing_pipeline(results_dir=results_dir)
    train_df, val_df, test_df = splits["train_df"], splits["val_df"], splits["test_df"]
    classes = splits["classes"]

    train_gen, val_gen, test_gen = get_augmented_data_generators(
        train_df, val_df, test_df, batch_size=batch_size
    )

    # Class weights
    class_indices = train_gen.classes
    weights_arr = compute_class_weight(
        "balanced", classes=np.unique(class_indices), y=class_indices
    )
    class_weight_dict = dict(enumerate(weights_arr))

    print(f"\n🏗️  Building EfficientNetV2S Model Architecture...")
    model, base_model = build_efficientnetv2s_model(num_classes=len(classes))
    total_params = model.count_params()
    trainable_params = sum(v.numpy().size for v in model.trainable_variables)
    print(f"   • Total parameters     : {total_params:,}")
    print(f"   • Trainable parameters : {trainable_params:,}")
    print(f"   • Frozen parameters    : {total_params - trainable_params:,}")

    model_ckpt_path = os.path.join(results_dir, "efficientnet_v2s_ultra.keras")

    # ──────────────────────────────────────────────────────────────────────────
    # PHASE 1: Warmup Training — Dense Head Only (Backbone Frozen)
    # ──────────────────────────────────────────────────────────────────────────
    print("\n🔥 PHASE 1: Warmup Training (Dense Head, Backbone Frozen)...")
    start_time = time.time()

    callbacks_p1 = [
        ModelCheckpoint(model_ckpt_path, save_best_only=True, monitor="val_loss", mode="min", verbose=1),
        EarlyStopping(monitor="val_loss", patience=5, restore_best_weights=True, verbose=1),
        LearningRateScheduler(cosine_decay_with_warmup, verbose=0)
    ]

    history_p1 = model.fit(
        train_gen,
        epochs=epochs_warmup,
        validation_data=val_gen,
        class_weight=class_weight_dict,
        callbacks=callbacks_p1
    )
    p1_time = time.time() - start_time
    print(f"✅ Phase 1 complete in {p1_time/60:.2f} mins. Best val loss: {min(history_p1.history['val_loss']):.4f}")

    # ──────────────────────────────────────────────────────────────────────────
    # PHASE 2: Fine-Tuning Top 60% Backbone Layers
    # ──────────────────────────────────────────────────────────────────────────
    print("\n🚀 PHASE 2: Unfreezing Top 60% Backbone Layers for Deep Fine-Tuning...")
    base_model.trainable = True

    num_layers = len(base_model.layers)
    unfreeze_from = int(num_layers * 0.40)  # Unfreeze top 60% (freeze bottom 40%)
    for i, layer in enumerate(base_model.layers):
        layer.trainable = (i >= unfreeze_from)

    trainable_count = sum(1 for l in model.layers if l.trainable)
    print(f"   • Total backbone layers : {num_layers}")
    print(f"   • Unfrozen top layers   : {num_layers - unfreeze_from}")
    print(f"   • Trainable model layers: {trainable_count}")

    # Recompile with much lower LR for fine-tuning
    model.compile(
        optimizer=AdamW(learning_rate=5e-5, weight_decay=1e-5),
        loss=CategoricalCrossentropy(label_smoothing=0.1),
        metrics=["accuracy"]
    )

    callbacks_p2 = [
        ModelCheckpoint(model_ckpt_path, save_best_only=True, monitor="val_accuracy", mode="max", verbose=1),
        EarlyStopping(monitor="val_accuracy", patience=8, restore_best_weights=True, verbose=1),
        LearningRateScheduler(cosine_decay_with_warmup, verbose=0)
    ]

    print(f"\n⚡ PHASE 2: Fine-Tuning Top 60% Backbone Layers...")
    start_time_p2 = time.time()

    history_p2 = model.fit(
        train_gen,
        epochs=epochs_finetune,
        validation_data=val_gen,
        class_weight=class_weight_dict,
        callbacks=callbacks_p2
    )
    p2_time = time.time() - start_time_p2

    best_val_acc = max(history_p2.history["val_accuracy"]) * 100
    best_val_loss = min(history_p2.history["val_loss"])
    total_time = (p1_time + p2_time) / 60

    print("\n" + "=" * 54)
    print("  EFFICIENTNETV2S ULTRA TRAINING SUMMARY")
    print("=" * 54)
    print(f"  • Best Val Accuracy  : {best_val_acc:.2f}%")
    print(f"  • Best Val Loss      : {best_val_loss:.4f}")
    print(f"  • Total Training Time: {total_time:.2f} mins")
    print(f"  • Model Checkpoint   : {model_ckpt_path}")
    print("=" * 54)

    # Combined History Plot
    all_acc = history_p1.history["accuracy"] + history_p2.history["accuracy"]
    all_val_acc = history_p1.history["val_accuracy"] + history_p2.history["val_accuracy"]
    all_loss = history_p1.history["loss"] + history_p2.history["loss"]
    all_val_loss = history_p1.history["val_loss"] + history_p2.history["val_loss"]

    plt.style.use('dark_background')
    fig, axes = plt.subplots(1, 2, figsize=(14, 5), facecolor='#0B0F19')

    for ax in axes:
        ax.set_facecolor('#111827')

    axes[0].plot(all_acc, '#38BDF8', linewidth=2, label='Train Acc')
    axes[0].plot(all_val_acc, '#10B981', linewidth=2, label='Val Acc')
    axes[0].axvline(x=epochs_warmup - 1, color='#F59E0B', linestyle='--', linewidth=1.5, label='Phase 2 Start')
    axes[0].set_title('Accuracy (EfficientNetV2S Ultra)', color='#E5E7EB', fontsize=12, fontweight='bold')
    axes[0].set_xlabel('Epoch', color='#9CA3AF'); axes[0].set_ylabel('Accuracy', color='#9CA3AF')
    axes[0].legend(facecolor='#1F2937', labelcolor='white'); axes[0].tick_params(colors='#9CA3AF')
    axes[0].grid(alpha=0.15); axes[0].spines[['top','right']].set_visible(False)

    axes[1].plot(all_loss, '#F87171', linewidth=2, label='Train Loss')
    axes[1].plot(all_val_loss, '#FBBF24', linewidth=2, label='Val Loss')
    axes[1].axvline(x=epochs_warmup - 1, color='#F59E0B', linestyle='--', linewidth=1.5, label='Phase 2 Start')
    axes[1].set_title('Loss (Label Smoothing + Cosine Decay)', color='#E5E7EB', fontsize=12, fontweight='bold')
    axes[1].set_xlabel('Epoch', color='#9CA3AF'); axes[1].set_ylabel('Loss', color='#9CA3AF')
    axes[1].legend(facecolor='#1F2937', labelcolor='white'); axes[1].tick_params(colors='#9CA3AF')
    axes[1].grid(alpha=0.15); axes[1].spines[['top','right']].set_visible(False)

    fig.suptitle(f'BioPrint AI — EfficientNetV2S Ultra Training Curves (Best Val Acc: {best_val_acc:.2f}%)',
                 color='#38BDF8', fontsize=13, fontweight='bold', y=1.01)
    plt.tight_layout()

    curves_path = os.path.join(results_dir, "step3_efficientnet_training_curves.png")
    plt.savefig(curves_path, dpi=150, facecolor='#0B0F19', bbox_inches='tight')
    plt.close()
    print(f"  • Training Curves    : {curves_path}")
    print("=" * 54)

    return {
        "model": model,
        "model_path": model_ckpt_path,
        "best_val_accuracy": best_val_acc,
        "best_val_loss": best_val_loss,
    }


# ── Backward Compatibility: keep old function name callable from run_pipeline.py ──
def train_efficientnetv2b0(
    epochs_warmup: int = 10,
    epochs_finetune: int = 30,
    batch_size: int = 32,
    results_dir: str = None
):
    """Wrapper that delegates to the upgraded EfficientNetV2S Ultra training."""
    return train_efficientnetv2s_ultra(
        epochs_warmup=epochs_warmup,
        epochs_finetune=epochs_finetune,
        batch_size=batch_size,
        results_dir=results_dir
    )


if __name__ == "__main__":
    train_efficientnetv2s_ultra()
