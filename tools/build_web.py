"""Builds the installable web app into _site/ from the same assets the APK uses.
usage: python3 tools/build_web.py"""
import hashlib, json, pathlib, shutil
root = pathlib.Path(__file__).resolve().parent.parent
site = root / '_site'
shutil.rmtree(site, ignore_errors=True)
shutil.copytree(root / 'app/src/main/assets', site)
shutil.copy(root / 'app/src/main/assets/icons/zentimer.svg', site / 'icon.svg')
# web sign-in for Community and sync: the Android bridge's stand-in, filled from google-services.json
gs = json.loads((root / 'app/google-services.json').read_text())
cl = gs['client'][0]
web_id = next(o['client_id'] for o in cl['oauth_client'] if o['client_type'] == 3)
(site / 'webcloud.js').write_text((root / 'tools/webcloud.js').read_text()
    .replace('__API_KEY__', cl['api_key'][0]['current_key']).replace('__CLIENT_ID__', web_id).replace('__PROJECT__', gs['project_info']['project_id']))
(site / 'manifest.webmanifest').write_text(json.dumps({
    'name': 'ZenTimer', 'short_name': 'ZenTimer', 'start_url': './', 'display': 'standalone',
    'orientation': 'portrait', 'background_color': '#070A11', 'theme_color': '#070A11',
    'icons': [{'src': 'icon.svg', 'sizes': 'any', 'type': 'image/svg+xml'}]}))
HEAD = '''<script src="webcloud.js"></script>
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/svg+xml" href="icon.svg">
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
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>(n.startsWith('zentimer-'))&&n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});\r\nself.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
''' % (digest, json.dumps(['./'] + files)))
print(len(files), 'files, cache', digest)
