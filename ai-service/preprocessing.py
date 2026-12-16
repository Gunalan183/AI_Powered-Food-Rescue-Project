import cv2
import numpy as np

IMG_SIZE = (224, 224)
MAX_BYTES = 10 * 1024 * 1024  # 10MB

CLASS_NAMES = ['fresh_looking', 'visibly_deteriorated', 'uncertain']


def decode_image(data: bytes) -> np.ndarray:
    """Decode raw bytes into a BGR image. Raises ValueError on invalid input."""
    if not data:
        raise ValueError('Empty image data')
    if len(data) > MAX_BYTES:
        raise ValueError('Image exceeds 10MB limit')
    arr = np.frombuffer(data, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError('Could not decode image — unsupported or corrupted file')
    if img.shape[0] < 32 or img.shape[1] < 32:
        raise ValueError('Image is too small (min 32x32)')
    return img


def preprocess(img: np.ndarray) -> np.ndarray:
    """Resize + normalize for the Keras model. Returns float32 HWC array."""
    resized = cv2.resize(img, IMG_SIZE)
    rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
    return (rgb.astype(np.float32) / 255.0)


def image_stats(img: np.ndarray) -> dict:
    """Simple, honest image statistics (not a safety determination)."""
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    return {
        'width': int(img.shape[1]),
        'height': int(img.shape[0]),
        'mean_brightness': round(float(gray.mean()), 2),
        'std_brightness': round(float(gray.std()), 2),
    }
