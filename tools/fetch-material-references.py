from pathlib import Path
import json, urllib.parse, urllib.request, time

out = Path(__file__).resolve().parents[1] / 'references/research'
out.mkdir(parents=True, exist_ok=True)
UA = 'AnatomyOfLightResearch/1.0 (local non-commercial museum design study)'

queries = [
    ('concrete', 'concrete formwork'),
    ('concrete2', 'fair-faced concrete'),
    ('bamboo', 'bamboo weaving'),
    ('paper', 'washi paper'),
]
meta_path = out / 'commons-material-refs.json'
meta = json.loads(meta_path.read_text(encoding='utf-8')) if meta_path.exists() else []

for tag, q in queries:
    params = {
        'action': 'query', 'format': 'json', 'generator': 'search',
        'gsrsearch': f'filetype:bitmap {q}', 'gsrnamespace': '6', 'gsrlimit': '8',
        'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiurlwidth': '1280',
    }
    url = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(params)
    try:
        req = urllib.request.Request(url, headers={'User-Agent': UA})
        data = json.loads(urllib.request.urlopen(req, timeout=25).read().decode('utf-8'))
    except Exception as e:
        print('API fail', tag, e)
        continue
    pages = list((data.get('query') or {}).get('pages', {}).values())
    count = 0
    for pg in pages:
        ii = (pg.get('imageinfo') or [None])[0]
        if not ii:
            continue
        em = ii.get('extmetadata') or {}
        lic = (em.get('LicenseShortName') or {}).get('value', '')
        if not any(k in lic for k in ['CC', 'Public domain', 'PD']):
            continue
        turl = ii.get('thumburl') or ii.get('url')
        if not turl or not turl.lower().endswith(('.jpg', '.jpeg', '.png')):
            continue
        fname = f'commons-{tag}-{count+1}.jpg'
        fpath = out / fname
        try:
            if not fpath.exists():
                req2 = urllib.request.Request(turl, headers={'User-Agent': UA})
                raw = urllib.request.urlopen(req2, timeout=25).read()
                if len(raw) < 12000:
                    continue
                fpath.write_bytes(raw)
            artist = (em.get('Artist') or {}).get('value', '')
            import re
            artist = re.sub('<[^>]+>', '', artist).strip()[:120]
            rec = {'file': fname, 'title': pg.get('title'), 'license': lic, 'artist': artist, 'descriptionUrl': ii.get('descriptionurl'), 'downloadUrl': turl, 'usage': 'Local reference study only; not shipped in public build'}
            meta = [m for m in meta if m['file'] != fname] + [rec]
            count += 1
            print('OK', fname, lic, artist[:40], pg.get('title')[:70])
            if count >= 2:
                break
            time.sleep(0.3)
        except Exception as e:
            print('DL fail', fname, e)
    time.sleep(0.4)

meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding='utf-8')
print('commons refs total', len(meta))
