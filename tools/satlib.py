"""Saturn Timer: procedural Saturn textures + a numpy renderer that mirrors the WebGL shader in sky.js."""
import numpy as np
from PIL import Image

R0 = 0.40            # planet radius in a [-1,1] square
RIN, ROUT = 1.10, 2.30   # ring texture span in planet radii
ELEV = np.radians(24.0)
LIGHT = np.array([-0.35, 0.55, 0.76]); LIGHT = LIGHT / np.linalg.norm(LIGHT)

def _smooth(t): return t * t * (3 - 2 * t)

def vnoise(shape, cells, seed, wrap_x=True):
    """tileable-in-x value noise, cells=(cy,cx)"""
    rng = np.random.default_rng(seed)
    cy, cx = cells
    g = rng.random((cy + 2, cx + 1)); g[:, cx] = g[:, 0] if wrap_x else g[:, cx]
    h, w = shape
    ys = np.linspace(0, cy, h, endpoint=False)[:, None]; xs = np.linspace(0, cx, w, endpoint=False)[None, :]
    y0 = ys.astype(int); x0 = xs.astype(int); fy = _smooth(ys - y0); fx = _smooth(xs - x0)
    a = g[y0, x0]; b = g[y0, x0 + 1]; c = g[y0 + 1, x0]; d = g[y0 + 1, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

def planet_texture(w=512, h=256):
    y = np.linspace(1, -1, h)[:, None] * np.ones((1, w))
    rng = np.random.default_rng(7)
    bands = (0.5 + 0.20 * np.sin(y * 9 + 1.1) + 0.13 * np.sin(y * 17 + .4) + 0.08 * np.sin(y * 31 + 2.2)
             + 0.10 * (vnoise((h, 1), (70, 1), 3)[:, :1] - .5) * 2)
    n = 0
    for i, (cy, cx, amp) in enumerate([(12, 6, .5), (30, 12, .3), (64, 24, .2)]):
        n = n + amp * (vnoise((h, w), (cy, cx), 11 + i) - .5)
    v = np.clip(bands + 0.22 * n, 0, 1)
    stops = [(0.0, (.40, .31, .20)), (.25, (.62, .50, .33)), (.5, (.80, .68, .46)), (.75, (.90, .81, .60)), (1.0, (.96, .91, .75))]
    xs = [s[0] for s in stops]
    rgb = np.stack([np.interp(v, xs, [s[1][k] for s in stops]) for k in range(3)], -1)
    pole = _smooth(np.clip((np.abs(y) - .72) / .28, 0, 1))[..., None]
    rgb = rgb * (1 - pole * .5) + np.array([.42, .42, .42]) * pole * .5
    return (np.clip(rgb, 0, 1) * 255).astype(np.uint8)

def ring_texture(w=2048):
    r = np.linspace(RIN, ROUT, w)
    def box(a, b, e=.006): return _smooth(np.clip((r - a) / e, 0, 1)) * _smooth(np.clip((b - r) / e, 0, 1))
    a = 0.04 * box(1.11, 1.236) + (0.18 + 0.14 * np.clip((r - 1.236) / .29, 0, 1)) * box(1.236, 1.526) \
        + (0.80 + 0.12 * np.sin((r - 1.526) * 6)) * box(1.526, 1.95) + 0.06 * box(1.95, 2.025) \
        + 0.62 * box(2.025, 2.27) * (1 - .93 * box(2.214, 2.226, .003))
    rng = np.random.default_rng(5); fine = 0
    for f, amp in [(14, .22), (40, .2), (110, .17), (260, .15), (600, .14), (1300, .1)]:
        pts = rng.random(f + 2); fine = fine + amp * np.interp(np.linspace(0, f, w), np.arange(f + 2), pts)
    fine = fine / 0.7
    a = np.clip(a * (0.55 + 0.95 * fine), 0, 1)
    col = np.where((r < 1.526)[:, None], np.array([.58, .52, .43]), np.where((r < 1.95)[:, None], np.array([.88, .78, .60]), np.array([.80, .72, .56])))
    col = col * (0.70 + 0.60 * fine[:, None])
    img = np.concatenate([np.clip(col, 0, 1), a[:, None]], -1)
    return (img * 255).astype(np.uint8)[None, :, :]

def save_rgba(img, path):
    Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(path, optimize=True)
