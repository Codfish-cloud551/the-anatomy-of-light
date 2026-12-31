from pathlib import Path
import datetime, hashlib, json, os, zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT.parent
INTERNAL_TOP = 'AL_PHASE06_KIMI_INTEGRATED'
PUBLIC_TOP = 'AL_PHASE06_PUBLIC_CANDIDATE'
INTERNAL_ZIP = OUT_DIR / (INTERNAL_TOP + '_Internal-Review.zip')
PUBLIC_ZIP = OUT_DIR / 'AL_PHASE06_PUBLIC_CANDIDATE.zip'

STORE_EXTS = {'.png', '.jpg', '.jpeg', '.webp', '.mp4'}
ROOT_FILE_EXTS = {'.js', '.cjs', '.css', '.html', '.json', '.csv', '.md', '.txt'}

def sha_stream(fp):
    h = hashlib.sha256()
    while True:
        b = fp.read(1024 * 1024)
        if not b:
            break
        h.update(b)
    return h.hexdigest()

def file_sha(p):
    with open(p, 'rb') as f:
        return sha_stream(f)

def rel_posix(p, base):
    return p.relative_to(base).as_posix()

# 1. Freeze pre-package build hashes for post-extraction rebuild comparison.
BUILD_CHECK_FILES = [
    'index.html', 'Reading.html', 'Registry.json', 'Registry.csv',
    'public/index.html', 'public/Reading.html',
    'museum/light/index.html', 'museum/VISITOR.html', 'museum/guide.js', 'museum/light-release.json',
]
pre_hashes = {rel: file_sha(ROOT / rel) for rel in BUILD_CHECK_FILES}
(ROOT / 'proof/pre-package-build-hashes.json').write_text(json.dumps({
    'note': 'SHA-256 of built outputs in AL_PHASE06_KIMI_INTEGRATED immediately before packaging. verify-packages.py rebuilds from extracted source and asserts equality.',
    'buildRelease': json.loads((ROOT / 'docs/build-release.json').read_text(encoding='utf-8'))['release'],
    'hashes': pre_hashes,
}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

def collect_internal():
    entries = {}
    top_dirs = ['assets', 'blender', 'data', 'public', 'museum', 'museum-shell', 'research', 'field', 'textures', 'tools', 'docs', 'rollback', 'vendor', 'archive']
    excluded_reasons = {}
    skip_proof = {'proof/visit.mp4': 'Inherited 37 MB pre-Phase06 recording superseded by proof/videos/full-six-internal.mp4; original retained in AL_PHASE06_BACKUPS',
                  'proof/p1-initial-six': 'Early pre-fix screenshot set superseded by proof/p1-six (correct non-blank method)'}
    for d in top_dirs:
        base = ROOT / d
        assert base.is_dir(), f'Missing required source directory: {d}'
        for p in sorted(base.rglob('*')):
            if not p.is_file():
                continue
            rel = rel_posix(p, ROOT)
            if '__pycache__' in p.parts or p.suffix == '.pyc' or p.name.startswith('.'):
                continue
            entries[rel] = p
    proof_dir = ROOT / 'proof'
    for p in sorted(proof_dir.rglob('*')):
        if not p.is_file() or '__pycache__' in p.parts or p.suffix == '.pyc':
            continue
        rel = rel_posix(p, ROOT)
        skip = False
        for bad_rel, reason in skip_proof.items():
            if rel == bad_rel or rel.startswith(bad_rel.rstrip('/') + '/'):
                skip = True
                break
        if skip:
            continue
        entries[rel] = p
    bpr = ROOT / 'baseline-proof/real-six'
    assert bpr.is_dir(), 'Missing corrected baseline-proof/real-six'
    for p in sorted(bpr.rglob('*')):
        if p.is_file():
            entries[rel_posix(p, ROOT)] = p
    for p in sorted(ROOT.iterdir()):
        if p.is_file() and p.suffix in ROOT_FILE_EXTS and not p.name.startswith('.'):
            entries[p.name] = p
    covered_roots = set(top_dirs) | {'proof', 'baseline-proof'}
    actual_dirs = {p.name for p in ROOT.iterdir() if p.is_dir() and not p.name.startswith('.') and p.name != '__pycache__'}
    missing_dirs = actual_dirs - covered_roots - {'work'}
    assert not missing_dirs, f'Root directories not covered by package rules: {sorted(missing_dirs)}'
    extra = {
        '00-READ-ME-FIRST.txt': (
            '光的骨骼 THE ANATOMY OF LIGHT — Phase 06 Kimi 集成完整审查包\n'
            '==========================================================\n'
            '【重要：仅限内部审查 INTERNAL REVIEW ONLY】\n'
            '本包包含未获公开授权的现场照片、访谈原件副本、内部展签、七人分工与内部录屏。\n'
            '不得上传公开服务器、GitHub 或外部分发。脱敏候选构建位于包内 public/（亦须终审发布许可）。\n\n'
            '快速体验（Windows）：\n'
            f'  1. 进入 {INTERNAL_TOP}/ 目录\n'
            '  2. 运行：python -B tools/serve.py --port 4246\n'
            '  3. 浏览器打开：http://127.0.0.1:4246/Review.html （审查首页：入口、三段录屏、前后对比、报告）\n'
            '     个人博物馆：http://127.0.0.1:4246/museum/VISITOR.html\n\n'
            '重新构建（唯一命令）：node build.cjs\n'
            '全量回归：npm test （或直接 node tools/qa-all.cjs）\n'
            '包内构建哈希基准：proof/pre-package-build-hashes.json\n'
            '完整文件哈希清单：PACKAGE-MANIFEST.json\n'
        )
    }
    excluded_reasons = skip_proof
    return entries, extra, excluded_reasons

PUBLIC_ALLOWED = sorted(['Three-LICENSE.txt', 'Lucide-LICENSE.txt', 'Reading.html', 'index.html'] + [
    'data/' + k + '.js' for k in ['gallery', 'rib', 'bloom', 'caseR', 'core', 'frame', 'rebuilt', 'lotusHero', 'room', 'floor', 'study', 'glass', 'bareGlass', 'coreColor', 'coreNormal']
])

def collect_public():
    pub = ROOT / 'public'
    found = sorted(rel_posix(p, pub) for p in pub.rglob('*') if p.is_file())
    assert found == PUBLIC_ALLOWED, f'Public folder allowlist mismatch: {found}'
    entries = {f'public/{rel}': pub / rel for rel in PUBLIC_ALLOWED}
    extra = {
        'README-PUBLIC-CANDIDATE.txt': (
            'AL_PHASE06_PUBLIC_CANDIDATE — 脱敏特展候选构建\n'
            '==============================================\n'
            '本压缩包的 public/ 目录只含 19 个白名单文件，与馆内 museum/light/ 逐字节一致。\n'
            '不含任何田野照片、田野加载器、访谈原文、七人姓名或未授权音视频。\n'
            '注意：技术隔离检查已通过，但整体公开发布许可尚未授予（素材版权、模型公开再分发权属、\n'
            '小组公开署名与受访者授权仍需最终确认）。请勿未经审批直接公开上线。\n'
            '本地预览：在本解压目录启动任意静态服务器（例如 python -m http.server 8000 --bind 127.0.0.1），\n'
            '然后打开 http://127.0.0.1:8000/public/index.html （点击揭取并入场）。\n'
        )
    }
    return entries, extra

def make_zip(zip_path, top, entries, extra, internal_only, exclusions=None):
    manifest_name = f'{top}/PACKAGE-MANIFEST.json'
    manifest_files = {}
    ordered = []
    for rel, p in sorted(entries.items()):
        arc = f'{top}/{rel}'
        st = p.stat()
        manifest_files[arc] = {'bytes': st.st_size, 'sha256': file_sha(p)}
        ordered.append(('file', arc, p))
    for rel, text in sorted(extra.items()):
        arc = f'{top}/{rel}'
        b = text.encode('utf-8')
        manifest_files[arc] = {'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()}
        ordered.append(('text', arc, b))
    manifest = {
        'package': top,
        'createdAt': datetime.datetime.now().astimezone().isoformat(),
        'internalOnly': internal_only,
        'overallPublicReleaseApproval': 'NOT GRANTED / 未获整体公开发布许可' if internal_only else 'NOT GRANTED / 脱敏候选，未获整体公开发布许可',
        'fileCount': len(manifest_files),
        'totalBytes': sum(v['bytes'] for v in manifest_files.values()),
        'manifestSelfExcluded': manifest_name,
        'excludedFromZip': exclusions or {},
        'files': manifest_files,
    }
    tmp = zip_path.with_name(zip_path.name + '.part')
    if tmp.exists():
        tmp.unlink()
    try:
        with zipfile.ZipFile(tmp, 'w', allowZip64=True) as z:
            for kind, arc, src in ordered:
                ext = Path(arc).suffix.lower()
                ct = zipfile.ZIP_STORED if ext in STORE_EXTS else zipfile.ZIP_DEFLATED
                if kind == 'file':
                    z.write(src, arc, compress_type=ct, compresslevel=(None if ct == zipfile.ZIP_STORED else 6))
                else:
                    zi = zipfile.ZipInfo(arc, date_time=(2026, 12, 23, 12, 0, 0))
                    zi.compress_type = ct
                    zi.external_attr = 0o644 << 16
                    z.writestr(zi, src, compress_type=ct, compresslevel=(None if ct == zipfile.ZIP_STORED else 6))
            zi = zipfile.ZipInfo(manifest_name, date_time=(2026, 12, 23, 12, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(zi, json.dumps(manifest, ensure_ascii=False, indent=2), compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)
        os.replace(tmp, zip_path)
    finally:
        if tmp.exists():
            tmp.unlink()
    zsha = file_sha(zip_path)
    (zip_path.parent / (zip_path.name + '.sha256')).write_text(f'{zsha}  {zip_path.name}\n', encoding='ascii')
    return {'zip': str(zip_path), 'bytes': zip_path.stat().st_size, 'sha256': zsha, 'fileCount': manifest['fileCount'], 'totalUncompressedBytes': manifest['totalBytes']}

if __name__ == '__main__':
    entries, extra, excl = collect_internal()
    r1 = make_zip(INTERNAL_ZIP, INTERNAL_TOP, entries, extra, True, excl)
    print('INTERNAL ZIP DONE', json.dumps(r1, ensure_ascii=False))
    pe, px = collect_public()
    r2 = make_zip(PUBLIC_ZIP, PUBLIC_TOP, pe, px, True, {})
    print('PUBLIC ZIP DONE', json.dumps(r2, ensure_ascii=False))
    summary = {'createdAt': datetime.datetime.now().astimezone().isoformat(), 'internalZip': r1, 'publicCandidateZip': r2}
    (ROOT / 'proof/package-creation.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(summary, ensure_ascii=False, indent=2))
