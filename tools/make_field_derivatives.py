from pathlib import Path
from PIL import Image, ImageOps
import base64, hashlib, io, json

D = Path(__file__).resolve().parents[1]
source = D / 'field'
out_dir = D / 'work'
out_dir.mkdir(exist_ok=True)
web_dir = D / 'field-web'
web_dir.mkdir(exist_ok=True)
web_names = set()
items = []
for i in range(1, 6):
    fid = f'F0{i}'
    p = source / f'{i:02d}.jpg'
    if not p.exists():
        continue
    raw = p.read_bytes()
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
    im.thumbnail((960, 1280), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format='WEBP', quality=88, method=6)
    web_name = p.stem + '.webp'
    web_names.add(web_name)
    im.save(web_dir / web_name, format='WEBP', quality=82, method=6)
    encoded = buf.getvalue()
    items.append({
        'id': fid,
        'data': 'data:image/webp;base64,' + base64.b64encode(encoded).decode('ascii'),
        'width': im.width,
        'height': im.height,
        'bytes': len(encoded),
        'originalFile': 'field/' + p.name,
        'originalSha256': hashlib.sha256(raw).hexdigest(),
        'derivativeSha256': hashlib.sha256(encoded).hexdigest(),
        'note': '仅应用 EXIF 方向并缩放的显示副本；field/ 原始 JPEG 字节未改动',
    })

for stale in web_dir.glob('*.webp'):
    if stale.name not in web_names:
        stale.unlink()

payload = {'generatedFromOriginals': True, 'items': items}
json_text = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
(out_dir / 'field-derivatives.json').write_text(json_text, encoding='utf-8')
script = 'window.__alFieldPayload=' + json_text + ';\n'
js_path = D / 'data/fieldThumbs.js'
js_path.parent.mkdir(exist_ok=True)
next_bytes = script.encode('utf-8')
if not js_path.exists() or js_path.read_bytes() != next_bytes:
    js_path.write_bytes(next_bytes)
print('Field display derivatives ready:', len(items), 'items; source JPEG files unchanged')
