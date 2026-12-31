from pathlib import Path
import hashlib, json, os, shutil, subprocess, sys, tempfile, zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT.parent
INTERNAL_ZIP = OUT_DIR / 'AL_PHASE06_KIMI_INTEGRATED_Internal-Review.zip'
PUBLIC_ZIP = OUT_DIR / 'AL_PHASE06_PUBLIC_CANDIDATE.zip'
INTERNAL_TOP = 'AL_PHASE06_KIMI_INTEGRATED'
PUBLIC_TOP = 'AL_PHASE06_PUBLIC_CANDIDATE'
BLENDER = os.environ.get('AL_BLENDER') or ('D:/blender/blender.exe' if Path('D:/blender/blender.exe').exists() else shutil.which('blender'))
NODE = shutil.which('node') or 'node'

report = {'result': 'FAIL', 'archives': {}, 'steps': [], 'errors': []}

def file_sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()

def force_remove(func, path, exc=None):
    try:
        Path(path).chmod(0o666)
    except OSError:
        pass
    func(path)

def run_cmd(args, cwd, timeout, label):
    r = subprocess.run(args, cwd=str(cwd), capture_output=True, encoding='utf-8', errors='replace', timeout=timeout)
    ok = r.returncode == 0
    tail = (r.stdout[-700:] + ('\n[stderr]\n' + r.stderr[-700:] if r.stderr else '')).strip()
    report['steps'].append({'label': label, 'returnCode': r.returncode, 'ok': ok, 'outputTail': tail[-1400:]})
    print(f"STEP {'PASS' if ok else 'FAIL'} {label} (rc={r.returncode})")
    if not ok:
        raise AssertionError(f'{label} failed (rc={r.returncode}):\n{tail}')
    return r.stdout

def check_zip_stream_and_extract(zpath, expected_top, tmp_parent, tag):
    with zipfile.ZipFile(zpath) as z:
        assert z.testzip() is None, f'ZIP CRC failure: {zpath.name}'
        names = z.namelist()
        assert len(names) == len(set(names)), 'Duplicate entry names in zip'
        manifest_name = f'{expected_top}/PACKAGE-MANIFEST.json'
        assert manifest_name in names, 'Manifest missing'
        manifest = json.loads(z.read(manifest_name).decode('utf-8'))
        assert set(names) == set(manifest['files'].keys()) | {manifest_name}, f'Unmanifested or missing entries in {zpath.name}: diff={list(set(names) ^ (set(manifest["files"].keys()) | {manifest_name}))[:5]}'
        for arc, info in manifest['files'].items():
            assert arc.startswith(expected_top + '/'), f'Entry outside top folder: {arc}'
            h = hashlib.sha256()
            n = 0
            with z.open(arc, 'r') as f:
                for chunk in iter(lambda: f.read(1024 * 1024), b''):
                    h.update(chunk); n += len(chunk)
            assert n == info['bytes'] and h.hexdigest() == info['sha256'], f'Stream hash mismatch inside zip: {arc}'
        dest = tmp_parent / f'extract-{tag}'
        z.extractall(dest)
    # On-disk verification of extracted files.
    for arc, info in manifest['files'].items():
        p = dest / arc
        assert p.is_file(), f'Extracted file missing: {arc}'
        assert file_sha(p) == info['sha256'], f'Extracted disk file hash mismatch: {arc}'
    sha_file = Path(str(zpath) + '.sha256')
    assert sha_file.is_file(), 'Missing .sha256 sidecar'
    expected_zip_sha = sha_file.read_text(encoding='ascii').split()[0]
    actual_zip_sha = file_sha(zpath)
    assert actual_zip_sha == expected_zip_sha, 'Zip sidecar SHA-256 mismatch'
    report['archives'][zpath.name] = {'sha256': actual_zip_sha, 'bytes': zpath.stat().st_size, 'manifestFiles': len(manifest['files']), 'crcOk': True, 'streamHashesOk': True, 'diskExtractHashesOk': True, 'sidecarShaOk': True}
    return dest / expected_top, manifest

BLEND_CHECK_SCRIPT = '''
import bpy, json, sys
args = sys.argv[sys.argv.index('--') + 1:]
out_path, kind = args[0], args[1]
objs = list(bpy.data.objects)
paper = [o for o in objs if o.type == 'MESH' and o.name.startswith('PAPER_')]
mesh_count = sum(1 for o in objs if o.type == 'MESH')
light_count = sum(1 for o in objs if o.type == 'LIGHT')
data = {'kind': kind, 'objects': len(objs), 'meshObjects': mesh_count, 'lights': light_count, 'paperMeshes': len(paper), 'packedImages': sum(1 for i in bpy.data.images if i.packed_file), 'sampleObjects': sorted(o.name for o in objs)[:12]}
with open(out_path, 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
'''

def check_blends(proj, tmp_parent, bsource):
    assert BLENDER and Path(BLENDER).is_file(), 'blender executable not found'
    script = tmp_parent / 'blend_readonly_check.py'
    script.write_text(BLEND_CHECK_SCRIPT, encoding='utf-8')
    specs = [('lotus', 'blender/lotus/Lotus.blend', 22), ('sphere', 'blender/sphere/Sphere.blend', None), ('v2fun', 'blender/v2fun/V2Fun.blend', None)]
    out = []
    for kind, rel, paper_n in specs:
        blend = proj / rel
        before = file_sha(blend)
        out_json = tmp_parent / f'blend-{kind}.json'
        run_cmd([BLENDER, '-b', str(blend), '--python', str(script), '--', str(out_json), kind], proj, 90, f'Blender read-only open {rel}')
        after = file_sha(blend)
        assert before == after, f'.blend modified by open: {rel}'
        d = json.loads(out_json.read_text(encoding='utf-8'))
        base = bsource[kind]
        assert d['objects'] == base['objects'] and d['meshObjects'] == base['meshObjects'] and d['lights'] == base['lights'], f'{kind} blend structure differs from source-check baseline: {d} vs {base}'
        if paper_n is not None:
            assert d['paperMeshes'] == paper_n, f'Lotus PAPER_ mesh count not 22: {d["paperMeshes"]}'
        d['blendShaUnchangedAfterOpen'] = True
        out.append(d)
    return out

FORBIDDEN_PUBLIC = ['匿名受访者', '匿名地点', '[date withheld]', 'fieldThumbs', 'field/01.jpg', 'D02_ai_minutes', '__alFieldPayload', '匿名成员', '匿名成员', '匿名成员', '匿名成员', '匿名成员', '匿名成员', '匿名成员']

tmp_root = None
try:
    tmp_root = Path(tempfile.mkdtemp(prefix='pkg-verify-', dir=str(ROOT / 'work')))
    int_proj, int_manifest = check_zip_stream_and_extract(INTERNAL_ZIP, INTERNAL_TOP, tmp_root, 'internal')
    pub_proj, pub_manifest = check_zip_stream_and_extract(PUBLIC_ZIP, PUBLIC_TOP, tmp_root, 'public')
    print('ZIP STREAM + EXTRACT HASHES VERIFIED')

    # Three-way byte identity: public candidate public/ == internal zip public/ == internal zip museum/light/.
    pub_files = sorted(p.relative_to(pub_proj / 'public').as_posix() for p in (pub_proj / 'public').rglob('*') if p.is_file())
    assert len(pub_files) == 19, f'Public candidate public/ file count != 19: {len(pub_files)}'
    for rel in pub_files:
        a = file_sha(pub_proj / 'public' / rel)
        b = file_sha(int_proj / 'public' / rel)
        c = file_sha(int_proj / 'museum/light' / rel)
        assert a == b == c, f'Public file differs across packages/museum: {rel}'
    report['publicThreeWayByteIdentity'] = True

    # Privacy scan on public candidate HTML files.
    combined = (pub_proj / 'public/index.html').read_text(encoding='utf-8') + (pub_proj / 'public/Reading.html').read_text(encoding='utf-8')
    import re
    combined = re.sub(r'\\u([0-9a-fA-F]{4})', lambda m: chr(int(m.group(1), 16)), combined)
    for token in FORBIDDEN_PUBLIC:
        assert token not in combined, 'Private token in public candidate zip: ' + token
    report['publicCandidatePrivacyScanPass'] = True

    # Rebuild from extracted source and compare against pre-package build hashes.
    run_cmd([NODE, 'build.cjs'], int_proj, 180, 'Rebuild in extracted internal package')
    pre_hashes = json.loads((int_proj / 'proof/pre-package-build-hashes.json').read_text(encoding='utf-8'))['hashes']
    mismatches = {rel: (file_sha(int_proj / rel), exp) for rel, exp in pre_hashes.items() if file_sha(int_proj / rel) != exp}
    assert not mismatches, f'Extracted rebuild differs from pre-package hashes: {list(mismatches.keys())}'
    report['extractedRebuildMatchesPrePackageHashes'] = list(pre_hashes.keys())

    # Run real regression suites inside extracted package.
    run_cmd([NODE, 'public-qa.cjs'], int_proj, 180, 'public-qa.cjs inside extracted package')
    run_cmd([NODE, 'review-qa.cjs'], int_proj, 180, 'review-qa.cjs inside extracted package')
    run_cmd([NODE, 'tools/p0-integration.cjs'], int_proj, 320, 'p0-integration.cjs inside extracted package')

    # Open .blend files from extracted package read-only and verify untouched hashes.
    bsource = json.loads((ROOT / 'docs/blender-source-check.json').read_text(encoding='utf-8'))
    report['extractedBlenderChecks'] = check_blends(int_proj, tmp_root, bsource)

    # Verify live workspace originals were still untouched at end of verification.
    report['livePrePackageBuildStillMatchesExtracted'] = all(file_sha(ROOT / rel) == exp for rel, exp in pre_hashes.items())
    assert report['livePrePackageBuildStillMatchesExtracted'], 'Live workspace build files changed during package verification'
    report['result'] = 'PASS'
except Exception as e:
    report['result'] = 'FAIL'
    report['errors'].append(str(e))
    print('PACKAGE VERIFICATION FAILED:', e)
finally:
    if tmp_root and tmp_root.exists():
        shutil.rmtree(tmp_root, onexc=force_remove)
    (ROOT / 'proof/package-verification.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    (OUT_DIR / 'AL_PHASE06_KIMI_INTEGRATED_Package-Verification.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    for zp in (INTERNAL_ZIP, PUBLIC_ZIP):
        if zp.exists():
            sub = {k: report[k] for k in ('result', 'errors') if k in report}
            sub['archive'] = zp.name
            sub['sha256'] = file_sha(zp)
            sub['archiveReport'] = report['archives'].get(zp.name)
            sub['extractedRebuildMatchesPrePackageHashes'] = report.get('extractedRebuildMatchesPrePackageHashes')
            sub['extractedP0Pass'] = any(s['label'] == 'p0-integration.cjs inside extracted package' and s['ok'] for s in report['steps'])
            sub['extractedBlendChecks'] = report.get('extractedBlenderChecks')
            Path(str(zp) + '.verify.json').write_text(json.dumps(sub, ensure_ascii=False, indent=2), encoding='utf-8')

print('PACKAGE VERIFICATION RESULT:', report['result'])
sys.exit(0 if report['result'] == 'PASS' else 1)
