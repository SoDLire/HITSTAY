"""Pixel helpers: turn an illustration drawn on flat green into a clean transparent layer."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd

GREEN = np.array([0, 177, 64], "float32")


def load(path):
    return np.array(Image.open(path).convert("RGB")).astype("float32")


def unmix(rgb, green=GREEN):
    """Coverage (1 = drawing, 0 = background) and colours freed from the green light on ink edges."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    excess = np.clip(g - np.maximum(r, b), 0, None) / (green[1] - max(green[0], green[2]))
    alpha = np.clip(1 - excess * 1.06, 0, 1)
    alpha[~nd.binary_dilation(alpha > 0.5, iterations=4)] = 0  # uneven green, far from any drawing
    alpha[alpha < 0.06] = 0
    colour = (rgb - (1 - alpha[..., None]) * green) / np.maximum(alpha[..., None], 0.15)
    colour = np.clip(colour, 0, 255)
    colour[..., 1] = np.minimum(colour[..., 1], np.maximum(colour[..., 0], colour[..., 2]) * 1.02)
    return alpha, colour


def saturation(rgb):
    top = rgb.max(-1)
    return (top - rgb.min(-1)) / np.maximum(top, 1)


def luminance(rgb):
    return rgb @ np.array([0.299, 0.587, 0.114])


def is_skin(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return (r > 95) & (r > g + 14) & (g > b + 8) & (saturation(rgb) > 0.2) & (saturation(rgb) < 0.62) & (r - g < 80)


def keep_large(mask, smallest):
    labels, count = nd.label(mask, np.ones((3, 3)))
    if not count:
        return mask
    sizes = nd.sum(mask, labels, range(1, count + 1))
    return np.isin(labels, 1 + np.flatnonzero(sizes >= smallest))


def difference(rgb, reference, threshold=38):
    """Where the edited picture really differs from its reference, ignoring sub-pixel drift."""
    low, high = nd.minimum_filter(reference, (3, 3, 1)), nd.maximum_filter(reference, (3, 3, 1))
    return np.maximum(low - rgb, rgb - high).clip(0).max(-1) > threshold


def soften(mask, sigma=0.7):
    return np.clip(nd.gaussian_filter(mask.astype(float), sigma), 0, 1)


def save(path, colour, alpha, size=1024):
    out = np.dstack([np.clip(colour, 0, 255), np.clip(alpha, 0, 1) * 255]).round().astype("uint8")
    out[out[..., 3] == 0] = 0
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out, "RGBA").resize((size, size), Image.LANCZOS).save(path, "WEBP", quality=88, method=4)
