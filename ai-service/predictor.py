import os

import numpy as np

from preprocessing import CLASS_NAMES, preprocess

_model = None
_model_loaded = False


def _model_path() -> str:
    return os.getenv(
        'FOOD_CONDITION_MODEL_PATH',
        'models/food_condition_model',
    )


def is_model_available() -> bool:
    path = _model_path()
    return os.path.exists(path) or os.path.exists(path + '.keras')


def load_model():
    """Lazy-load the Keras model once. Returns None when no model exists."""
    global _model, _model_loaded
    if _model_loaded:
        return _model
    _model_loaded = True
    if not is_model_available():
        return None
    try:
        import tensorflow as tf  # noqa: PLC0415 - heavy import, load lazily

        path = _model_path()
        _model = tf.keras.models.load_model(path if os.path.exists(path) else path + '.keras')
    except Exception as exc:  # model present but unloadable — treat as unavailable
        print(f'[predictor] model load failed: {exc}')
        _model = None
    return _model


def predict_condition(img: np.ndarray) -> dict | None:
    """Run the trained model. Returns None when no model is available."""
    model = load_model()
    if model is None:
        return None

    x = np.expand_dims(preprocess(img), axis=0)
    probs = model.predict(x, verbose=0)[0]
    idx = int(np.argmax(probs))
    confidence = float(probs[idx])

    return {
        'prediction': CLASS_NAMES[idx] if idx < len(CLASS_NAMES) else 'uncertain',
        'confidence': round(confidence, 4),
        'all_scores': {
            CLASS_NAMES[i]: round(float(probs[i]), 4)
            for i in range(min(len(CLASS_NAMES), len(probs)))
        },
        'model_version': os.path.basename(_model_path()),
    }
