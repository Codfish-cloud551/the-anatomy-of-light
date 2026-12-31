from pathlib import Path
import base64
import hashlib
import json
import re
import subprocess

D = Path(__file__).resolve().parents[1]
import os
os.chdir(D)

shared = ['gallery', 'rib', 'bloom', 'caseR', 'core', 'frame', 'rebuilt', 'lotusHero', 'room', 'floor', 'study', 'glass', 'bareGlass', 'coreColor', 'coreNormal']
public_allowed = sorted(['Three-LICENSE.txt', 'Lucide-LICENSE.txt', 'Reading.html', 'index.html'] + ['data/' + k + '.js' for k in shared])
embed_allowed = sorted(public_allowed + ['data/fieldThumbs.js'] + [f'field-web/{i:02d}.webp' for i in range(1, 6)] + ['media/hands-interview-ai-illustration.mp4', 'media/hands-interview-ai-poster.jpg', 'media/local-film.js'])


def tree_files(root):
    out = []
    for p in root.rglob('*'):
        assert not p.is_symlink(), f'Symlink in build output: {p}'
        if p.is_file():
            assert not p.name.startswith('.'), f'Hidden file in build output: {p}'
            out.append(p.relative_to(root).as_posix())
    return sorted(out)


def decode_js(text):
    return re.sub(r'\\u([0-9a-fA-F]{4})', lambda m: chr(int(m.group(1), 16)), text)


def extract_catalog(text):
    start = text.index('window.catalog=')
    open_idx = text.index('[', start)
    depth, in_str, esc = 0, False, False
    for i in range(open_idx, len(text)):
        ch = text[i]
        if in_str:
            if esc: esc = False
            elif ch == '\\': esc = True
            elif ch == '"': in_str = False
            continue
        if ch == '"': in_str = True
        elif ch == '[': depth += 1
        elif ch == ']':
            depth -= 1
            if depth == 0:
                return json.loads(text[open_idx:i+1])
    raise ValueError('catalog array not closed')


run = subprocess.run(['node', '-e', "const a=require('./catalog.cjs');console.log(JSON.stringify({all:a,internal:a.filter(r=>r.display!==false),public:a.filter(r=>r.display!==false&&r.public===true)}))"], cwd=D, capture_output=True, encoding='utf-8', check=True)
catalog = json.loads(run.stdout)
report = {'errors': [], 'privateFragmentChecks': 0, 'publicAllowedFiles': public_allowed, 'embedAllowedFiles': embed_allowed}


def fail(msg):
    report['errors'].append(msg)


# =====================================================================
# PART A: External public release export (public/) — 100% ORIGINAL STRICT CONTRACT UNCHANGED
# =====================================================================
pub_root = D / 'public'
files = tree_files(pub_root)
if files != public_allowed:
    fail(f'public file allowlist mismatch: extra={set(files)-set(public_allowed)}, missing={set(public_allowed)-set(files)}')
for f in public_allowed:
    if (pub_root / f).exists() and (D / 'public' / f).exists() and (pub_root / f).read_bytes() != (D / 'public' / f).read_bytes():
        fail(f'public file mismatch: {f}')
    if f.startswith('data/') and (pub_root / f).exists() and (pub_root / f).read_bytes() != (D / 'data' / f[5:]).read_bytes():
        fail(f'public data differs from internal model data: {f}')

pub_html = (D / 'public/index.html').read_text(encoding='utf-8')
pub_reading = (D / 'public/Reading.html').read_text(encoding='utf-8')
int_html = (D / 'index.html').read_text(encoding='utf-8')
if extract_catalog(pub_html) != catalog['public']:
    fail('Public inline catalog is not exactly public=true, display=true records')
if extract_catalog(int_html) != catalog['internal']:
    fail('Root index.html inline catalog differs from internal display records')

combined_public = decode_js(pub_html + '\n' + pub_reading)
content_fields = {'zh', 'en', 'body', 'source', 'subject', 'place', 'date', 'url', 'verification', 'rights', 'sourceFile', 'type'}


def content_strings(obj, key=None):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == 'question':
                continue
            yield from content_strings(v, k)
    elif isinstance(obj, list):
        for x in obj:
            yield from content_strings(x, key)
    elif isinstance(obj, str):
        if key in content_fields or key in ('pairs', 'themes', 'relations', 'media', 'src', 'caption', 'credit') or key is None:
            yield obj


for r in [r for r in catalog['all'] if not r.get('public')]:
    for s in content_strings(r):
        pieces = [s] if len(s) >= 10 else []
        pieces += [x.strip() for x in re.split(r'[\n。；！？!?;]', s) if len(x.strip()) >= 12]
        for piece in pieces:
            report['privateFragmentChecks'] += 1
            if piece in combined_public:
                fail(f'Private record {r["id"]} text fragment appears in public build: {piece[:50]}')

public_forbidden = ['匿名受访者', '匿名地点', '[date withheld]', 'fieldThumbs', 'field/01.jpg', 'field/02.jpg', 'field/03.jpg', 'field/04.jpg', 'field/05.jpg', 'D02_ai_minutes', 'D01_interview', 'interview-index', 'C-curation-plan', 'C02_interview', '__alFieldPayload', 'wxid_', '光的生产现场', '被隐藏的结构']
student_names = ['匿名成员', '匿名成员', '匿名成员', '匿名成员', '匿名成员', '匿名成员', '匿名成员']
public_forbidden += student_names + ['hands-interview-ai-illustration.mp4', 'AL-HANDS-FILM-01']
for token in public_forbidden:
    if token in combined_public:
        fail('Explicit private token in public build: ' + token)
if re.search(r'(?<!\d)(?<!\d\.)1[3-9]\d{9}(?!\d)|[\w.+-]+@[\w.-]+\.[a-z]{2,}|D:\\WeSingCache', combined_public):
    fail('Contact, phone, email or WeChat cache path found in public build')

public_js = '\n'.join(p.read_text(encoding='utf-8', errors='ignore') for p in (D / 'public/data').glob('*.js'))
for i in range(1, 6):
    raw = (D / 'field' / f'{i:02d}.jpg').read_bytes()
    prefix = base64.b64encode(raw[:512]).decode('ascii')
    if prefix in public_js or prefix in pub_html:
        fail(f'Original field JPEG {i} byte prefix embedded in public build')
work_deriv = D / 'work/field-derivatives.json'
deriv = json.loads(work_deriv.read_text(encoding='utf-8')) if work_deriv.exists() else {'items': []}
for item in deriv['items']:
    payload = item['data'].split(',', 1)[1]
    if payload[:400] in public_js or payload[:400] in pub_html:
        fail('Derived field image payload embedded in public build (public must use zero field photos)')

report['publicTechnicalIsolationPass'] = not report['errors']

# =====================================================================
# PART B: Museum embed (museum/light/) — user-authorized full exhibition edition
# Authorized: 5 field photo display derivatives + internal E12 curatorial display view.
# Still strictly forbidden: raw original JPEGs, raw docx/xlsx, internal disk paths,
# personal names, contact info, WeChat IDs, and any network request outside allowlist.
# =====================================================================
emb_errors_start = len(report['errors'])
emb_root = D / 'museum/light'
efiles = tree_files(emb_root)
if efiles != embed_allowed:
    fail(f'museum/light {len(embed_allowed)}-file allowlist mismatch: extra={set(efiles)-set(embed_allowed)}, missing={set(embed_allowed)-set(efiles)}')

for f in embed_allowed:
    ep = emb_root / f
    if not ep.exists():
        continue
    stage_p = D / 'embed' / f
    if not stage_p.exists() or ep.read_bytes() != stage_p.read_bytes():
        fail(f'museum/light file differs from formal embed staging: {f}')
    if f.startswith('data/') and f != 'data/fieldThumbs.js':
        if ep.read_bytes() != (D / 'data' / f[5:]).read_bytes():
            fail(f'museum/light shared model data differs from formal build data: {f}')
    if f.startswith('field-web/'):
        if ep.read_bytes() != (D / 'field-web' / f.split('/')[-1]).read_bytes():
            fail(f'museum/light WebP file differs from root field-web derivative: {f}')
    if f.startswith('media/'):
        if f == 'media/local-film.js':
            verified = (D / 'exhibition-media/hands-interview-ai-illustration.mp4').read_bytes()
            expected = b'window.alLocalFilm("data:video/mp4;base64,' + base64.b64encode(verified) + b'")'
        else:
            expected = (D / 'exhibition-media' / f.split('/')[-1]).read_bytes()
        if ep.read_bytes() != expected:
            fail(f'museum/light film media differs from verified source exhibition-media file: {f}')
        root_mp = D / 'media' / f.split('/')[-1]
        if not root_mp.exists() or root_mp.read_bytes() != ep.read_bytes():
            fail(f'Root media and museum/light media differ: {f}')

# Original JPEGs themselves never modified (compare against originalSha256 from build derivatives):
for item in deriv['items']:
    orig = D / item['originalFile']
    sha = hashlib.sha256(orig.read_bytes()).hexdigest()
    if sha != item['originalSha256']:
        fail(f'Original field JPEG byte hash changed from recorded source manifest: {item["originalFile"]}')

emb_html = (emb_root / 'index.html').read_text(encoding='utf-8')
emb_reading = (emb_root / 'Reading.html').read_text(encoding='utf-8')
emb_thumb_js = (emb_root / 'data/fieldThumbs.js').read_text(encoding='utf-8')


def sanitize_expected(r):
    c = dict(r)
    for k in ('sourceFile', 'sourceHash', 'workbookHash'):
        c.pop(k, None)
    c['media'] = [({**m, 'src': re.sub(r'\.jpg$', '.webp', re.sub(r'^field/', 'field-web/', m['src']), flags=re.I)} if m.get('type') == 'image' else m) for m in r.get('media', [])]
    return c


expected_embed_catalog = [sanitize_expected(r) for r in catalog['internal']]
if extract_catalog(emb_html) != expected_embed_catalog:
    fail('museum/light inline catalog is not sanitized internal display records')

# Strictly protected tokens/paths/contacts absent from ALL museum/light files (including JS data & catalog JSON):
media_sha_expected = {json.loads((D / 'exhibition-media/ASSET-MANIFEST.json').read_text(encoding='utf-8'))['webDerivative']['sha256'], json.loads((D / 'exhibition-media/ASSET-MANIFEST.json').read_text(encoding='utf-8'))['poster']['jpgSha256']}
for p in (emb_root / 'media').glob('*'):
    payload = p.read_bytes()
    if p.name == 'local-film.js':
        payload = base64.b64decode(payload.split(b',',1)[1][:-2],validate=True)
    if hashlib.sha256(payload).hexdigest() not in media_sha_expected:
        fail('museum/light media file hash not in verified exhibition-media manifest: ' + p.name)
combined_embed_text = '\n'.join(p.read_text(encoding='utf-8', errors='ignore') for p in emb_root.rglob('*') if p.is_file() and p.suffix.lower() not in ('.mp4', '.webp'))
emb_forbidden = ['匿名受访者'] + student_names + ['wxid_', 'D02_ai_minutes', 'D01_interview', 'interview-index', 'C-curation-plan', 'C02_interview', 'research/internal-originals'] + [f'field/{i:02d}.jpg' for i in range(1, 6)]
for token in emb_forbidden:
    if token in combined_embed_text:
        fail('Protected personal/internal token found in museum/light files: ' + token)
if re.search(r'(?<!\d)(?<!\d\.)1[3-9]\d{9}(?!\d)|[\w.+-]+@[\w.-]+\.[a-z]{2,}|D:\\WeSingCache', decode_js(combined_embed_text)):
    fail('Contact phone/email found in museum/light files')

# Original JPEG bytes never embedded anywhere; WebP derivative payload ONLY in data/fieldThumbs.js:
for i in range(1, 6):
    prefix = base64.b64encode((D / 'field' / f'{i:02d}.jpg').read_bytes()[:512]).decode('ascii')
    if prefix in combined_embed_text:
        fail(f'Original JPEG {i} byte stream embedded inside museum/light')
for item in deriv['items']:
    payload = item['data'].split(',', 1)[1]
    for p in emb_root.rglob('*'):
        if p.is_file() and p.name != 'fieldThumbs.js' and p.suffix != '.webp':
            if payload[:400] in p.read_text(encoding='utf-8', errors='ignore'):
                fail(f'Field derivative payload leaked outside fieldThumbs.js: {p.name}')

# fieldThumbs.js schema & exact derivative match:
m = re.fullmatch(r'window\.__alFieldPayload=(.*);\s*', emb_thumb_js, re.S)
if not m:
    fail('embed/data/fieldThumbs.js wrapper malformed')
else:
    payload = json.loads(m.group(1))
    items = payload.get('items', [])
    if set(payload.keys()) != {'items'} or len(items) != 5:
        fail('embed fieldThumbs payload must contain exactly 5 items and no extra top-level metadata')
    for idx, it in enumerate(items):
        if set(it.keys()) != {'id', 'data', 'width', 'height'}:
            fail(f'embed fieldThumbs item {idx} has unexpected metadata keys: {set(it.keys())}')
        if it['id'] != f'F0{idx+1}' or not it['data'].startswith('data:image/webp;base64,'):
            fail(f'embed fieldThumbs item {idx} wrong id or mime')
        if idx < len(deriv['items']) and it['data'] != deriv['items'][idx]['data']:
            fail(f'embed fieldThumbs derivative bytes differ from authorized display derivative {idx}')

report['embedPolicy'] = 'User (Lxiny Lyu, project owner) explicitly confirmed on 2026-12-29 that museum embed shows the same full exhibition view as standalone E12 and allowed these 5 field photos into museum/light. Raw originals, internal doc paths, personal names and contact info remain strictly excluded. public/ external release export remains untouched and 100% public-only.'
report['embedMuseumLightPass'] = not (report['errors'][emb_errors_start:])
report['technicalIsolationPass'] = not report['errors']
report['counts'] = {'internalFeatured': len(catalog['internal']), 'public': len(catalog['public']), 'registryAll': len(catalog['all']), 'publicFiles': len(public_allowed), 'embedFiles': len(embed_allowed)}
report['overallPublicReleaseApproval'] = 'NOT GRANTED / museum/light 含已授权内嵌的田野展示图，仅限母馆与内部展陈场景，不得直接当作外网公开发布包；外网发布请使用通过全部公开权限检查的 public/ 目录；本轮未公开部署'
(D / 'proof/rights-audit.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'technicalIsolationPass': report['technicalIsolationPass'], 'publicTechnicalIsolationPass': report['publicTechnicalIsolationPass'], 'embedMuseumLightPass': report['embedMuseumLightPass'], 'counts': report['counts'], 'fragmentChecks': report['privateFragmentChecks'], 'errors': report['errors'][:8]}, ensure_ascii=True, indent=2))
if report['errors']:
    raise SystemExit(1)
