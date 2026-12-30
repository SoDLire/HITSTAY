"""Finds the scale and shift that lay the head of one drawing over the head of another."""
import numpy as np
from scipy import ndimage as nd
from scipy import fft
from PIL import Image

def ink(rgb):
    return np.clip((130 - rgb @ np.array([.299, .587, .114], 'float32')) / 130, 0, 1).astype('float32')

def warp(rgb, s, dx, dy, fill=(0, 177, 64)):
    """output(x) = input((x - d) / s)"""
    im = Image.fromarray(rgb.clip(0, 255).astype('uint8'))
    return np.array(im.transform((1024, 1024), Image.AFFINE, (1/s, 0, -dx/s, 0, 1/s, -dy/s), Image.BICUBIC, fillcolor=fill)).astype('float32')

def fit(moving, fixed, box, scales, near=None, reach=70):
    """box: strokes to match in the fixed drawing; near: expected (dx, dy). Returns s, dx, dy and the score (1 = same strokes)."""
    l, t, r, b = box
    small = lambda a, k: nd.zoom(nd.gaussian_filter(a, k / 2), 1 / k, order=1)
    best = None
    for k, step in ((4, None), (2, .008), (1, .003)):
        ss = scales if step is None else best[1] + np.arange(-2, 3) * step
        w = np.zeros((1024, 1024), 'float32'); w[t:b, l:r] = 1
        f = small(ink(fixed) * w, k); size = (2 * f.shape[0],) * 2; n = size[0]
        rf = lambda a: fft.rfft2(a, size, workers=4); ff, fw = rf(f), rf(small(w, k)); power = (f * f).sum()
        shift = np.fft.fftfreq(n, 1 / n) * k
        best = None
        for s in ss:
            m = small(ink(warp(moving, s, 0, 0, (255, 255, 255))), k)
            c = fft.irfft2(ff * np.conj(rf(m)), size, workers=4); e = fft.irfft2(fw * np.conj(rf(m * m)), size, workers=4)
            c = c / np.sqrt(np.maximum(e, e.max() * .05) * power)
            if near is not None:
                c = np.where((abs(shift[None] - near[0]) < reach) & (abs(shift[:, None] - near[1]) < reach), c, 0)
            i = np.unravel_index(c.argmax(), c.shape)
            if best is None or c.max() > best[0]: best = (float(c.max()), float(s), float(shift[i[1]]), float(shift[i[0]]))
    return best[1], best[2], best[3], best[0]
