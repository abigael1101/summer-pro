import numpy as np


def poisson_spike_encoding(img_gray, timesteps, seed=42):
    """Encodes a grayscale image into Poisson spike trains."""
    img_norm = img_gray.astype(np.float32) / 255.0
    rng = np.random.default_rng(seed)
    poisson_rand = rng.random((timesteps, *img_gray.shape), dtype=np.float32)
    return (poisson_rand < img_norm).astype(np.float32)
