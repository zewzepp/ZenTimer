import numpy as np, os
from PIL import Image, ImageFilter, ImageDraw
from satlib import *
root = os.path.join(os.path.dirname(__file__), '..', 'app', 'src', 'main')
A = os.path.join(root, 'assets', 'sat'); RES = os.path.join(root, 'res'); os.makedirs(A, exist_ok=True)
p = planet_texture(); r = ring_texture()
Image.fromarray(p).save(os.path.join(A, 'planet.png'), optimize=True)
Image.fromarray(r, 'RGBA').save(os.path.join(A, 'ring.png'), optimize=True)
still, _, _ = render(512, 45, 2, 0.12, p, r); save_rgba(still, os.path.join(A, 'still.png'))

def fg(size, ring_diam):
    img, sph, fa = render(size, 45, 2, 0.12, p, r, ring_scale=ring_diam / 0.92)
    return img, sph, fa
# adaptive foreground (432 px) + monochrome silhouette
img, sph, fa = fg(432, 0.64)
save_rgba(img, os.path.join(RES, 'drawable-nodpi', 'ic_launcher_fg.png'))
alpha = img[..., 3]
ringmask = (alpha > 0.25).astype(np.uint8) * 255
planet_m = (sph > .5).astype(np.uint8) * 255
front = Image.fromarray(((fa > .25) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
gap = np.array(front) > 0
planet_cut = np.where(gap, 0, planet_m)
ring_only = np.where(planet_m > 0, 0, ringmask)           # ring outside the disc
ring_front_on_planet = np.where((fa > .25) & (planet_m > 0), 255, 0)
mono = np.clip(planet_cut.astype(int) + ring_only + ring_front_on_planet, 0, 255).astype(np.uint8)
m = np.zeros((432, 432, 4), np.uint8); m[..., :3] = 255; m[..., 3] = mono
Image.fromarray(m, 'RGBA').save(os.path.join(RES, 'drawable-nodpi', 'ic_launcher_mono.png'), optimize=True)
# legacy launcher icons: near-black rounded square with a bigger Saturn
for d, s in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    big = 4 * s
    img, _, _ = render(big, 45, 1, 0.12, p, r, ring_scale=0.86 / 0.92)
    a = img[..., 3:]; rgb = img[..., :3] * a + np.array([0.012, 0.016, 0.03]) * (1 - a)
    base = Image.fromarray((rgb * 255 + .5).astype(np.uint8), 'RGB').convert('RGBA')
    mask = Image.new('L', (big, big), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, big - 1, big - 1), radius=int(big * .22), fill=255)
    base.putalpha(mask); base.resize((s, s), Image.LANCZOS).save(os.path.join(RES, f'mipmap-{d}', 'ic_launcher.png'), optimize=True)
print('ok')
