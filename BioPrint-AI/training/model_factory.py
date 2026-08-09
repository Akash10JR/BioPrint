# ==============================================================================
# BioPrint AI -- SOTA Model Architecture Factory
# ==============================================================================
# Provides factory methods for building state-of-the-art transfer learning models
# for fingerprint blood group classification (8 classes).
# ==============================================================================

import tensorflow as tf
from tensorflow.keras.models import Model
from tensorflow.keras.layers import Dense, Dropout, GlobalAveragePooling2D, BatchNormalization, Input
from tensorflow.keras.applications import EfficientNetV2S, ResNet50V2, ConvNeXtTiny
from tensorflow.keras.optimizers import AdamW

NUM_CLASSES = 8
INPUT_SHAPE = (224, 224, 3)

def build_efficientnetv2s_model(num_classes: int = NUM_CLASSES, learning_rate: float = 1e-3) -> Model:
    """
    Builds EfficientNetV2S classifier head.
    EfficientNetV2S achieves top-tier accuracy (+2.3% over B3) with Fused-MBConv.
    """
    base_model = EfficientNetV2S(
        weights="imagenet",
        include_top=False,
        input_shape=INPUT_SHAPE
    )
    base_model.trainable = False

    inputs = Input(shape=INPUT_SHAPE)
    x = base_model(inputs, training=False)
    x = GlobalAveragePooling2D()(x)
    
    # Deep classification head with GELU activations & Dropout
    x = Dense(768, activation="gelu")(x)
    x = BatchNormalization()(x)
    x = Dropout(0.45)(x)
    x = Dense(384, activation="gelu")(x)
    x = BatchNormalization()(x)
    x = Dropout(0.35)(x)
    x = Dense(128, activation="gelu")(x)
    x = Dropout(0.2)(x)
    
    outputs = Dense(num_classes, activation="softmax")(x)

    model = Model(inputs=inputs, outputs=outputs, name="BioPrint_EfficientNetV2S")
    model.compile(
        optimizer=AdamW(learning_rate=learning_rate, weight_decay=1e-4),
        loss="categorical_crossentropy",
        metrics=["accuracy"]
    )
    return model

def build_resnet50v2_model(num_classes: int = NUM_CLASSES, learning_rate: float = 1e-3) -> Model:
    """
    Builds ResNet50V2 model as secondary SOTA backbone.
    """
    base_model = ResNet50V2(
        weights="imagenet",
        include_top=False,
        input_shape=INPUT_SHAPE
    )
    base_model.trainable = False

    inputs = Input(shape=INPUT_SHAPE)
    x = base_model(inputs, training=False)
    x = GlobalAveragePooling2D()(x)
    x = Dense(512, activation="relu")(x)
    x = BatchNormalization()(x)
    x = Dropout(0.4)(x)
    x = Dense(256, activation="relu")(x)
    x = Dropout(0.3)(x)
    outputs = Dense(num_classes, activation="softmax")(x)

    model = Model(inputs=inputs, outputs=outputs, name="BioPrint_ResNet50V2")
    model.compile(
        optimizer=AdamW(learning_rate=learning_rate, weight_decay=1e-4),
        loss="categorical_crossentropy",
        metrics=["accuracy"]
    )
    return model
