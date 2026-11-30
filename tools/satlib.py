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

def ring_texture(w=1024):
    r = np.linspace(RIN, ROUT, w)
    def box(a, b, e=.006): return _smooth(np.clip((r - a) / e, 0, 1)) * _smooth(np.clip((b - r) / e, 0, 1))
    a = 0.04 * box(1.11, 1.236) + (0.18 + 0.14 * np.clip((r - 1.236) / .29, 0, 1)) * box(1.236, 1.526) \
        + (0.80 + 0.12 * np.sin((r - 1.526) * 6)) * box(1.526, 1.95) + 0.06 * box(1.95, 2.025) \
        + 0.62 * box(2.025, 2.27) * (1 - .93 * box(2.214, 2.226, .003))
    rng = np.random.default_rng(5); fine = 0
    for f, amp in [(14, .25), (40, .2), (110, .15), (260, .1)]:
        pts = rng.random(f + 2); fine = fine + amp * np.interp(np.linspace(0, f, w), np.arange(f + 2), pts)
    fine = fine / 0.7
    a = np.clip(a * (0.80 + 0.45 * fine), 0, 1)
    col = np.where((r < 1.526)[:, None], np.array([.58, .52, .43]), np.where((r < 1.95)[:, None], np.array([.88, .78, .60]), np.array([.80, .72, .56])))
    col = col * (0.88 + 0.22 * fine[:, None])
    img = np.concatenate([np.clip(col, 0, 1), a[:, None]], -1)
    return (img * 255).astype(np.uint8)[None, :, :]

def render(size=512, roll=45.0, ss=2, rot=0.12, planet=None, ring=None, ring_scale=1.0):
    """returns float RGBA (premultiplied=False), y-down. Same math as the shader."""
    planet = planet_texture() if planet is None else planet
    ring = ring_texture() if ring is None else ring
    N = size * ss
    px = (np.arange(N) + .5) / N * 2 - 1
    X, Y = np.meshgrid(px, -px)
    X = X / ring_scale; Y = Y / ring_scale
    th = np.radians(roll); c, s = np.cos(th), np.sin(th)
    qx = X * c + Y * s; qy = -X * s + Y * c
    se, ce = np.sin(ELEV), np.cos(ELEV)
    v = np.array([0, -se, -ce]); right = np.array([1, 0, 0]); upv = np.array([0, ce, -se])
    d2 = qx ** 2 + qy ** 2
    onp = d2 < R0 ** 2
    h = np.sqrt(np.clip(R0 ** 2 - d2, 0, None))
    P = (qx[..., None] * right + qy[..., None] * upv) - h[..., None] * v      # sphere hit point
    Nn = P / R0
    # ring plane hit
    tr = qy * ce / se
    rho = np.sqrt(qx ** 2 + (qy / se) ** 2) / R0
    inring = (rho > RIN) & (rho < ROUT)
    def ringtex(rr):
        u = np.clip((rr - RIN) / (ROUT - RIN), 0, 1) * (ring.shape[1] - 1)
        i0 = np.floor(u).astype(int); i1 = np.minimum(i0 + 1, ring.shape[1] - 1); f = (u - i0)[..., None]
        t = ring[0].astype(float) / 255
        return t[i0] * (1 - f) + t[i1] * f
    rt = ringtex(rho); ra = rt[..., 3] * inring
    # ring lit / planet shadow on ring
    Rp = np.stack([qx, np.zeros_like(qx), -qy / se], -1)                       # ring point (world)
    b = Rp @ LIGHT; closest2 = (Rp ** 2).sum(-1) - b ** 2
    sh = _smooth(np.clip((np.sqrt(np.clip(closest2, 0, None)) - R0 * .97) / (R0 * .12), 0, 1))
    shadowed = np.where(b < 0, sh, 1.0)
    ringlit = (0.26 + 0.74 * shadowed)
    ringrgb = rt[..., :3] * (ringlit * 1.05)[..., None]
    # planet
    lon = np.arctan2(Nn[..., 0], Nn[..., 2]) / (2 * np.pi) + 0.5 + rot
    lat = np.arcsin(np.clip(Nn[..., 1], -1, 1)) / np.pi + .5
    pw, ph = planet.shape[1], planet.shape[0]
    xi = (lon % 1) * pw; yi = (1 - lat) * (ph - 1)
    x0 = np.floor(xi).astype(int) % pw; x1 = (x0 + 1) % pw; fx = (xi - np.floor(xi))[..., None]
    y0 = np.floor(yi).astype(int); y1 = np.minimum(y0 + 1, ph - 1); fy = (yi - y0)[..., None]
    pt = planet.astype(float) / 255
    tex = (pt[y0, x0] * (1 - fx) + pt[y0, x1] * fx) * (1 - fy) + (pt[y1, x0] * (1 - fx) + pt[y1, x1] * fx) * fy
    ndl = Nn @ LIGHT
    diff = _smooth(np.clip((ndl + .10) / .70, 0, 1))
    mu = np.clip(-(Nn @ v), 0, 1)
    limb = 0.50 + 0.50 * mu ** 0.6
    # ring shadow on planet
    sS = np.where(LIGHT[1] * P[..., 1] < 0, -P[..., 1] / LIGHT[1], -1.0)
    H = P + sS[..., None] * LIGHT
    rhoH = np.sqrt(H[..., 0] ** 2 + H[..., 2] ** 2) / R0
    aH = ringtex(rhoH)[..., 3] * ((rhoH > RIN) & (rhoH < ROUT)) * (sS > 0)
    ringsh = 1 - 0.85 * aH
    prgb = tex * (0.035 + 1.02 * diff * ringsh * limb)[..., None]
    prgb += (np.array([.95, .80, .52]) * (np.clip(1 - mu, 0, 1) ** 3 * diff * 0.22))[..., None] if False else 0
    rim = (np.clip(1 - mu, 0, 1) ** 3 * diff * 0.22 * ringsh)[..., None] * np.array([.95, .80, .52])
    prgb = prgb + rim
    aa = 2.0 / N * 1.0
    sphA = 1 - _smooth(np.clip((np.sqrt(d2) - (R0 - aa)) / (2 * aa), 0, 1))
    front = tr < -h
    out_rgb = np.zeros(X.shape + (3,)); out_a = np.zeros(X.shape)
    back = ~front
    out_rgb = np.where(back[..., None], ringrgb * ra[..., None], out_rgb); out_a = np.where(back, ra, out_a)
    out_rgb = prgb * sphA[..., None] + out_rgb * (1 - sphA[..., None]); out_a = sphA + out_a * (1 - sphA)
    fa = ra * front
    out_rgb = ringrgb * fa[..., None] + out_rgb * (1 - fa[..., None]); out_a = fa + out_a * (1 - fa)
    rgb = np.where(out_a[..., None] > 1e-5, out_rgb / np.maximum(out_a[..., None], 1e-5), 0)
    img = np.concatenate([np.clip(rgb, 0, 1) ** (1 / 1.0), out_a[..., None]], -1)
    if ss > 1:
        # premultiplied downsample
        pm = np.concatenate([img[..., :3] * img[..., 3:], img[..., 3:]], -1)
        pm = pm.reshape(size, ss, size, ss, 4).mean((1, 3))
        a = pm[..., 3:]
        img = np.concatenate([np.where(a > 1e-5, pm[..., :3] / np.maximum(a, 1e-5), 0), a], -1)
    return img, (sphA.reshape(size, ss, size, ss).mean((1, 3)) if ss > 1 else sphA), (fa.reshape(size, ss, size, ss).mean((1, 3)) if ss > 1 else fa)

def save_rgba(img, path):
    Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(path, optimize=True)
