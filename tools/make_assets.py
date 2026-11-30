"""Rebuilds every Saturn picture from the live shader, so the icon is pixel-identical to the in-app backdrop.
needs: numpy, Pillow, playwright with Chromium. Textures come from satlib.py; stills are screenshots of sky.js (SaturnSky.snap)."""
import base64, io, os, subprocess, sys, time
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from playwright.sync_api import sync_playwright
import satlib

HERE = os.path.dirname(os.path.abspath(__file__))
MAIN = os.path.join(HERE, '..', 'app', 'src', 'main'); ASSETS = os.path.join(MAIN, 'assets'); A = os.path.join(ASSETS, 'sat'); RES = os.path.join(MAIN, 'res')
CHROME = os.environ.get('CHROME', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
T = 3.0   # the moment of the animation used for stills

Image.fromarray(satlib.planet_texture()).save(os.path.join(A, 'planet.png'), optimize=True)
Image.fromarray(satlib.ring_texture(), 'RGBA').save(os.path.join(A, 'ring.png'), optimize=True)

srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8766'], cwd=ASSETS, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
def snap_all(jobs):
    out = {}
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = br.new_page(viewport={'width': 390, 'height': 844})
        pg.add_init_script("Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});")
        pg.goto('http://localhost:8766/index.html'); pg.wait_for_function("document.documentElement.classList.contains('sky')", timeout=20000)
        for k, (size, zoom) in jobs.items():
            u = pg.evaluate("([s,z,t])=>SaturnSky.snap(s,z,t)", [size, zoom, T])
            out[k] = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
        br.close()
    return out
try:
    sizes = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
    jobs = {'still': (512, 1.0), 'mark': (192, 1.0), 'fg': (864, 0.64 / 0.92)}
    for d, s in sizes.items(): jobs['leg_' + d] = (s * 4, 0.86 / 0.92)
    R = snap_all(jobs)
finally:
    srv.terminate()

R['still'].save(os.path.join(A, 'still.png'), optimize=True)
R['mark'].save(os.path.join(A, 'mark.png'), optimize=True)
R['fg'].resize((432, 432), Image.LANCZOS).save(os.path.join(RES, 'drawable-nodpi', 'ic_launcher_fg.png'), optimize=True)

# monochrome (themed icon): planet disc + ring band with a thin gap where the front of the ring crosses the planet
N = 432 * 4; c = N / 2; k = 0.64 / 0.92
a = satlib.ROUT * satlib.R0 * k * (N / 2); b = a * np.sin(satlib.ELEV); inner = a * 1.7 / satlib.ROUT; rp = satlib.R0 * k * (N / 2)
def ell(r1, r2):
    m = Image.new('L', (N, N), 0); ImageDraw.Draw(m).ellipse((c - r1, c - r2, c + r1, c + r2), fill=255); return m
band = ImageChops.subtract(ell(a, b), ell(inner, inner * b / a))
disc = Image.new('L', (N, N), 0); ImageDraw.Draw(disc).ellipse((c - rp, c - rp, c + rp, c + rp), fill=255)
low = Image.new('L', (N, N), 0); ImageDraw.Draw(low).rectangle((0, c, N, N), fill=255)
front = ImageChops.multiply(band, low)
gap = front.filter(ImageFilter.MaxFilter(41))
mono = ImageChops.lighter(ImageChops.lighter(ImageChops.subtract(band, disc), front), ImageChops.subtract(disc, gap))
mono = mono.rotate(45, resample=Image.BICUBIC).resize((432, 432), Image.LANCZOS)
m = Image.new('RGBA', (432, 432), (255, 255, 255, 0)); m.putalpha(mono); m.save(os.path.join(RES, 'drawable-nodpi', 'ic_launcher_mono.png'), optimize=True)

# legacy launcher icons (Android 7.x): near-black rounded square
for d, s in sizes.items():
    big = s * 4; base = Image.new('RGBA', (big, big), (3, 4, 8, 255)); base.alpha_composite(R['leg_' + d])
    mask = Image.new('L', (big, big), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, big - 1, big - 1), radius=int(big * .22), fill=255)
    base.putalpha(mask); base.resize((s, s), Image.LANCZOS).save(os.path.join(RES, f'mipmap-{d}', 'ic_launcher.png'), optimize=True)
print('assets rebuilt')
