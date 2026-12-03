"""Builds the installable web app into _site/ from the same assets the APK uses.
usage: python3 tools/build_web.py"""
import hashlib, json, pathlib, shutil
root = pathlib.Path(__file__).resolve().parent.parent
site = root / '_site'
shutil.rmtree(site, ignore_errors=True)
shutil.copytree(root / 'app/src/main/assets', site)
shutil.copy(root / 'app/src/main/assets/icons/zentimer.svg', site / 'icon.svg')
(site / 'manifest.webmanifest').write_text(json.dumps({
    'name': 'ZenTimer', 'short_name': 'ZenTimer', 'start_url': './', 'display': 'standalone',
    'orientation': 'portrait', 'background_color': '#070A11', 'theme_color': '#070A11',
    'icons': [{'src': 'icon.svg', 'sizes': 'any', 'type': 'image/svg+xml'}]}))
HEAD = '''<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/svg+xml" href="icon.svg">
<link rel="apple-touch-icon" href="icon.svg">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="ZenTimer">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')</script>
</head>'''
index = site / 'index.html'
html = index.read_text()
assert html.count('</head>') == 1
index.write_text(html.replace('</head>', HEAD))
files = sorted(p.relative_to(site).as_posix() for p in site.rglob('*') if p.is_file())
digest = hashlib.sha1(b''.join((site / f).read_bytes() for f in files)).hexdigest()[:12]
(site / 'sw.js').write_text('''// offline cache; the name changes whenever any file changes
const C='zentimer-%s',FILES=%s;
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>(n.startsWith('saturn-')||n.startsWith('zentimer-'))&&n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
''' % (digest, json.dumps(['./'] + files)))
print(len(files), 'files, cache', digest)
