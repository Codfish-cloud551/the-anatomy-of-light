from pathlib import Path
import hashlib, json, shutil, subprocess, sys, tempfile, zipfile
sys.path.insert(0, str(Path(__file__).resolve().parent))
import checkpoint

# Read-only on rollback/*.zip: never calls checkpoint.create(), never overwrites an existing checkpoint archive.
D = Path(__file__).resolve().parents[1]
RB = D / 'rollback'
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
BUILD_OUTPUTS = ['index.html', 'Reading.html', 'public/index.html', 'public/Reading.html', 'museum/light/index.html', 'museum/guide.js', 'museum/VISITOR.html', 'museum/light-release.json']

def force_remove(func, path, exc=None):
    Path(path).chmod(0o666)
    func(path)

def build_in(root):
    node = shutil.which('node') or 'node'
    r = subprocess.run([node, 'build.cjs'], cwd=root, capture_output=True, encoding='utf-8', errors='replace', timeout=180)
    assert r.returncode == 0, f'build.cjs failed in {root}: ' + (r.stderr or r.stdout)[-1500:]

def run_restore(name, record=False):
    parent = Path(tempfile.mkdtemp(prefix='rollback-verify-', dir=str(D / 'work')))
    tmp = parent / 'restored'
    try:
        checkpoint.restore(name, tmp)
        if name == 'pre-phase06-code':
            master_src = Path('D:/Codex/AL_PHASE06_BACKUPS/AL_MASTER_GALLERY_V1')
            master_dst = tmp.parent / 'AL_MASTER_GALLERY_V1'
            (master_dst / 'work').mkdir(parents=True, exist_ok=True)
            for rel in ['viewer.js', 'slots.js']:
                shutil.copy2(master_src / rel, master_dst / rel)
            for p in (master_src / 'work').glob('*.webp'):
                shutil.copy2(p, master_dst / 'work' / p.name)
        with zipfile.ZipFile(RB / (name + '.zip')) as z:
            manifest = json.loads(z.read('CHECKPOINT-MANIFEST.json'))
        for rel, info in manifest['files'].items():
            expected_sha = info['sha256'] if isinstance(info, dict) else info
            assert sha(tmp / rel) == expected_sha, f'Manifest mismatch after restore: {rel}'
        build_in(tmp)
        matched = {rel: sha(tmp / rel) for rel in BUILD_OUTPUTS if (tmp / rel).exists()}
        build_in(tmp)
        for rel, h in matched.items():
            assert sha(tmp / rel) == h, f'Non-deterministic rebuild: {rel}'
        exp_file = RB / (name + '.build.json')
        recorded = False
        if record:
            exp_file.write_text(json.dumps({'checkpoint': name, 'source': 'built inside isolated restored tree', 'outputs': matched}, ensure_ascii=False, indent=2), encoding='utf-8')
            recorded = True
        expected = None
        if exp_file.exists():
            expected = json.loads(exp_file.read_text(encoding='utf-8'))['outputs']
            for rel, h in expected.items():
                assert matched.get(rel) == h, f'Rebuilt output differs from recorded checkpoint hash for {rel}: {matched.get(rel)} != {h}'
        return {'checkpoint': name, 'manifestFilesVerified': len(manifest['files']), 'deterministicRebuild': True, 'recordedExpectedFromRestoredTree': recorded, 'matchedRecordedExpectedBuildHashes': expected is not None, 'builtOutputsSha256': matched, 'result': 'PASS'}
    finally:
        if parent.exists():
            shutil.rmtree(parent, onexc=force_remove)

if __name__ == '__main__':
    record = '--record' in sys.argv
    names = [a for a in sys.argv[1:] if a != '--record']
    if not names:
        names = sorted(p.name[:-4] for p in RB.glob('*.zip'))
    tests = []
    for name in names:
        assert (RB / (name + '.zip')).is_file(), f'Checkpoint archive missing: {name}'
        r = run_restore(name, record=record)
        if name == 'checkpoint-p0-verified':
            hist = {'museum/light/index.html': '5d44c1e71a180995a99b39f1486c72e526701fcd4f65ae13dd67ef990d3c4d20', 'museum/guide.js': '93325e3d211c331245a412fd01191c7d184c1dbcedaa883b8d6eb359d81c6c17'}
            hm = {k: r['builtOutputsSha256'].get(k) == v for k, v in hist.items()}
            assert all(hm.values()), f'P0 rebuilt outputs differ from P0-era historical hashes: {hm}'
            r['historicalP0CrossSessionHashes'] = hist
            r['historicalP0CrossSessionMatch'] = hm
        if name == 'pre-phase06-code':
            backup_index = Path('D:/Codex/AL_PHASE06_BACKUPS/AL_CONTENT_FIELD_ARCHIVE_05/index.html')
            if backup_index.exists():
                assert r['builtOutputsSha256']['index.html'] == sha(backup_index), 'pre-phase06-code rebuilt index.html differs from untouched original backup'
                r['matchesOriginalBackupIndex'] = True
        tests.append(r)
        print('ROLLBACK VERIFIED', name, 'files=', r['manifestFilesVerified'], 'expectedMatch=', r['matchedRecordedExpectedBuildHashes'])
    # Negative control: pre-Phase06 / P0 index builds must not equal current Phase06 final build.
    by_name = {t['checkpoint']: t for t in tests}
    cur_index = sha(D / 'index.html')
    for ref in ('pre-phase06-code', 'checkpoint-p0-verified'):
        if ref in by_name:
            assert by_name[ref]['builtOutputsSha256']['index.html'] != cur_index, 'Negative control failed: old checkpoint produced identical index to current build'
    report = {'result': 'PASS', 'readOnlyOnCheckpointZips': True, 'negativeControlDifferentFromCurrentIndex': True, 'rollbackTests': tests, 'method': 'Isolated temp restore -> verify every manifest file SHA-256 -> run node build.cjs and verify byte-identical second build -> record or compare .build.json hashes built from restored tree -> delete temp tree in all cases'}
    (D / 'proof' / 'rollback-verification.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'result': 'PASS', 'checkpointsVerified': names}, ensure_ascii=False))
