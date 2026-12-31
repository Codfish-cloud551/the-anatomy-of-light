from pathlib import Path
import hashlib, json, sys

BACKUP_ROOT = Path('D:/Codex/AL_PHASE06_BACKUPS')
manifest_path = BACKUP_ROOT / 'BACKUP-MANIFEST.json'
report = {'manifest': str(manifest_path), 'sources': [], 'researchOriginals': [], 'errors': []}

def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()

if not manifest_path.exists():
    report['errors'].append('Backup manifest missing on this machine: ' + str(manifest_path))
else:
    m = json.loads(manifest_path.read_text(encoding='utf-8'))
    for item in m.get('items', []):
        src, bak = Path(item['source']), Path(item['backup'])
        rec = {'source': str(src), 'backup': str(bak), 'trackedFiles': len(item['sha256']), 'sourceUnchanged': True, 'backupIntact': True, 'changed': [], 'missing': []}
        if not src.exists():
            rec['sourcePresent'] = False
            report['sources'].append(rec)
            continue
        rec['sourcePresent'] = True
        for rel, info in item['sha256'].items():
            sp = src / rel
            if not sp.is_file():
                rec['missing'].append(rel)
                continue
            if sp.stat().st_size != info['bytes'] or sha(sp) != info['sha256']:
                rec['changed'].append(rel)
        if bak.exists():
            for rel, info in item['sha256'].items():
                bp = bak / rel
                if not bp.is_file() or sha(bp) != info['sha256']:
                    rec['backupIntact'] = False
                    break
        rec['sourceUnchanged'] = not rec['missing'] and not rec['changed']
        report['sources'].append(rec)
        print(f"ORIGINAL CHECK {src}: tracked={rec['trackedFiles']} unchanged={rec['sourceUnchanged']} backupIntact={rec['backupIntact']} changed={len(rec['changed'])} missing={len(rec['missing'])}")
        if not rec['sourceUnchanged']:
            report['errors'].append(f'Source tree changed since pre-Phase06 backup: {src} (changed={len(rec["changed"])}, missing={len(rec["missing"])})')
    pass
D = Path(__file__).resolve().parents[1]
internal_manifest = json.loads((D / 'research/internal-originals.json').read_text(encoding='utf-8'))
by_file = {Path(e['file']).name: e for e in internal_manifest}
for fname, e in by_file.items():
    cp = D / e['file']
    ok = cp.is_file() and cp.stat().st_size == e['bytes'] and sha(cp) == e['sha256']
    report['researchOriginals'].append({'kind': 'project-readonly-copy', 'file': e['file'], 'sha256': e['sha256'], 'verified': ok})
    if not ok:
        report['errors'].append('Project internal original copy mismatch: ' + e['file'])

loc_path = D / 'research/original-source-locations.json'
if loc_path.exists():
    loc = json.loads(loc_path.read_text(encoding='utf-8'))
    for item in loc.get('originals', []):
        op = Path(item['originalPath'])
        key = item['projectCopyKey']
        expected = by_file[key]['sha256']
        present = op.is_file()
        ok = present and sha(op) == expected
        report['researchOriginals'].append({'kind': 'external-original', 'projectCopyKey': key, 'presentOnThisMachine': present, 'sha256': sha(op) if present else None, 'matchesExpectedSha256': ok if present else None})
        if present and not ok:
            report['errors'].append('External research original changed bytes: ' + str(op))

report['result'] = 'PASS' if not report['errors'] else 'FAIL'
out = Path(__file__).resolve().parents[1] / 'proof' / 'originals-integrity.json'
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'result': report['result'], 'sourcesChecked': sum(1 for s in report['sources'] if s.get('sourcePresent')), 'errors': report['errors'][:5]}, ensure_ascii=False, indent=2))
sys.exit(0 if report['result'] == 'PASS' else 1)
