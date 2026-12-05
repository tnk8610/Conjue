import json
from pathlib import Path
from urllib.request import urlopen, Request
from concurrent.futures import ThreadPoolExecutor
import hashlib

URL = 'https://conjugaison.app/data/conjugaisons.json'

OUT = Path(__file__).resolve().parent.parent / 'data' / 'conjugaison-app'
OUT.mkdir(parents=True, exist_ok=True)

def fetch(url):
    req = Request(url, headers={
        'User-Agent': 'Mozilla/5.0'
    })
    with urlopen(req, timeout=120) as response:
        return response.read()

def save(name, data):
    path = OUT / name
    tmp = path.with_suffix(path.suffix + '.tmp')
    tmp.write_bytes(data)
    tmp.replace(path)
    return hashlib.sha256(data).hexdigest()

raw = fetch(URL)
manifest = json.loads(raw)
files = manifest['fichiers']

assert len(files) == 26
assert sum(f['nombre_verbes'] for f in files) == manifest['nombre_verbes']

checksums = {
    'conjugaisons.json': save('conjugaisons.json', raw)
}

def download(item):
    name = 'conjugaisons-' + item['lettre'] + '.json'
    raw = fetch(item['url'])
    json.loads(raw)
    digest = save(name, raw)
    return name, digest

with ThreadPoolExecutor(max_workers=4) as pool:
    for name, digest in pool.map(download, files):
        checksums[name] = digest
        print('Saved:', name, flush=True)

(OUT / 'SHA256SUMS').write_text(
    ''.join(f'{v}  {k}\n' for k, v in sorted(checksums.items())),
    encoding='utf-8'
)

print(f'Downloaded {len(files)} data files.')
print(f'Verbs: {manifest["nombre_verbes"]}')
print(f'Saved to: {OUT}')