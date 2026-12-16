"""Train the food-condition image classifier.

Dataset layout expected under datasets/food-condition/:

    datasets/food-condition/
        fresh_looking/          # *.jpg *.png ...
        visibly_deteriorated/
        uncertain/

Images are resized to 224x224 and normalized — identical to inference in
preprocessing.py. Training only proceeds when every class has at least
MIN_PER_CLASS images; otherwise the script exits with instructions.

Usage (from ai-service/ with the venv active):
    python scripts/train_food_condition.py --epochs 15
"""

import argparse
import json
import os
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from preprocessing import CLASS_NAMES, IMG_SIZE, preprocess  # noqa: E402

DATASET_DIR = Path(os.getenv('FOOD_DATASET_DIR', '../datasets/food-condition'))
MODEL_OUT = Path(os.getenv('FOOD_CONDITION_MODEL_PATH', 'models/food_condition_model.keras'))
MIN_PER_CLASS = 20
IMG_EXTS = {'.jpg', '.jpeg', '.png', '.webp', '.bmp'}


def load_dataset():
    xs, ys = [], []
    missing = []
    for label_idx, cls in enumerate(CLASS_NAMES):
        cls_dir = DATASET_DIR / cls
        files = sorted(p for p in cls_dir.iterdir() if p.suffix.lower() in IMG_EXTS) if cls_dir.is_dir() else []
        if len(files) < MIN_PER_CLASS:
            missing.append(f'{cls}: {len(files)}/{MIN_PER_CLASS}')
            continue
        for f in files:
            img = cv2.imread(str(f))
            if img is None:
                continue
            xs.append(preprocess(img))
            ys.append(label_idx)
    return np.array(xs, dtype=np.float32), np.array(ys, dtype=np.int64), missing


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--epochs', type=int, default=15)
    parser.add_argument('--batch-size', type=int, default=32)
    parser.add_argument('--val-split', type=float, default=0.2)
    args = parser.parse_args()

    if not DATASET_DIR.is_dir():
        print(f'Dataset directory not found: {DATASET_DIR}')
        print('Create it and add folders: ' + ', '.join(CLASS_NAMES))
        sys.exit(1)

    X, y, missing = load_dataset()
    if missing or len(X) == 0:
        print('Insufficient training data:')
        for m in missing:
            print(f'  - {m}')
        print(f'Need >= {MIN_PER_CLASS} images per class.')
        sys.exit(1)

    print(f'Loaded {len(X)} images across {len(CLASS_NAMES)} classes.')

    # Deterministic-ish split without sklearn dependency assumptions.
    rng = np.random.default_rng(42)
    idx = rng.permutation(len(X))
    n_val = max(1, int(len(X) * args.val_split))
    val_idx, train_idx = idx[:n_val], idx[n_val:]
    X_train, y_train = X[train_idx], y[train_idx]
    X_val, y_val = X[val_idx], y[val_idx]

    import tensorflow as tf  # noqa: PLC0415

    model = tf.keras.Sequential([
        tf.keras.layers.Conv2D(32, (3, 3), activation='relu', input_shape=(*IMG_SIZE[::-1], 3)),
        tf.keras.layers.MaxPooling2D(),
        tf.keras.layers.Conv2D(64, (3, 3), activation='relu'),
        tf.keras.layers.MaxPooling2D(),
        tf.keras.layers.Conv2D(128, (3, 3), activation='relu'),
        tf.keras.layers.GlobalAveragePooling2D(),
        tf.keras.layers.Dropout(0.3),
        tf.keras.layers.Dense(len(CLASS_NAMES), activation='softmax'),
    ])
    model.compile(
        optimizer='adam',
        loss='sparse_categorical_crossentropy',
        metrics=['accuracy'],
    )

    callbacks = [tf.keras.callbacks.EarlyStopping(monitor='val_loss', patience=3, restore_best_weights=True)]
    model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=args.epochs,
        batch_size=args.batch_size,
        callbacks=callbacks,
        verbose=1,
    )

    loss, acc = model.evaluate(X_val, y_val, verbose=0)
    metrics = {
        'validation_loss': round(float(loss), 4),
        'validation_accuracy': round(float(acc), 4),
        'train_samples': int(len(X_train)),
        'val_samples': int(len(X_val)),
        'class_names': CLASS_NAMES,
        'epochs': args.epochs,
    }
    print('Validation metrics:', json.dumps(metrics, indent=2))

    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    model.save(str(MODEL_OUT))
    (MODEL_OUT.parent / 'labels.json').write_text(json.dumps(CLASS_NAMES, indent=2))
    (MODEL_OUT.parent / 'metrics.json').write_text(json.dumps(metrics, indent=2))
    print(f'Model saved to {MODEL_OUT}')


if __name__ == '__main__':
    main()
