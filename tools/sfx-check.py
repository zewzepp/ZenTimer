"""Render every Saturn Timer sound offline in headless Chromium (OfflineAudioContext), measure peaks, write wavs.
usage: python3 sfx-check.py measure   -> prints median/min/max peak per sound (dBFS, before the master limiter)
       python3 sfx-check.py wav OUTDIR -> one rendered example per sound as 48 kHz 32-bit float wav"""
import sys, json, os, struct, statistics, math
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'src', 'main', 'assets')
SRC = open(os.path.join(ROOT, 'sfx.js')).read()
PAGE = """
window.run = async (src, name, len, keep) => {
  const OAC = window.OfflineAudioContext;
  window.AudioContext = class extends OAC { constructor(){ super(2, 48000*len, 48000);
      const cd = this.createDynamicsCompressor.bind(this);
      this.createDynamicsCompressor = () => { const g = this.createGain(); g.threshold={value:0}; g.knee={value:0}; g.ratio={value:1}; g.attack={value:0}; g.release={value:0}; return g; } } };
  (0, eval)(src);
  SFX.run(name, 0.05);
  const ac = SFX.ac(); const buf = await ac.startRendering();
  const a = buf.getChannelData(0), b = buf.getChannelData(1); let pk = 0;
  for (let i = 0; i < a.length; i++) { pk = Math.max(pk, Math.abs(a[i]), Math.abs(b[i])); }
  return { pk, data: keep ? [Array.from(a), Array.from(b)] : null };
};
"""
def main():
    mode = sys.argv[1]
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
        def fresh():
            pg = br.new_page(); pg.set_content('<html><body></body></html>'); pg.add_script_tag(content=PAGE); return pg
        pg = fresh()
        names = pg.evaluate("(src)=>{(0,eval)(src);return SFX.names}", SRC); pg.close()
        out = {}
        for n in names:
            pg = fresh()
            L = 6 if n == 'intro' else 4
            if mode == 'measure':
                pk = [pg.evaluate("([s,n,l])=>run(s,n,l,false).then(r=>r.pk)", [SRC, n, L]) for _ in range(16)]
                db = sorted(20 * math.log10(max(x, 1e-9)) for x in pk)
                out[n] = dict(med=statistics.median(db), lo=db[0], hi=db[-1])
            else:
                r = pg.evaluate("([s,n,l])=>run(s,n,l,true)", [SRC, n, L])
                os.makedirs(sys.argv[2], exist_ok=True)
                a, b = r['data']; pcm = bytearray()
                for x, y in zip(a, b): pcm += struct.pack('<ff', x, y)
                hdr = b'RIFF' + struct.pack('<I', 36 + len(pcm)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 3, 2, 48000, 48000 * 8, 8, 32) + b'data' + struct.pack('<I', len(pcm))
                open(os.path.join(sys.argv[2], f'{n}.wav'), 'wb').write(hdr + pcm)
            pg.close()
        br.close()
    if mode == 'measure': print(json.dumps(out))
main()
