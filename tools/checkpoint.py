from pathlib import Path
import argparse, hashlib, json, re, shutil, zipfile
from datetime import datetime

D = Path(__file__).resolve().parents[1]
RB = D / 'rollback'
GENERATED = {'index.html', 'Reading.html', 'Registry.json', 'Registry.csv', 'guide.json', 'Review.html'}

def owned_files(root):
    files = set()
    for p in root.iterdir():
        if p.is_file() and p.suffix in ('.js', '.cjs', '.css') and p.name not in GENERATED:
            files.add(p.relative_to(root).as_posix())
        if p.is_file() and p.name in ('layout.json', 'media.json', 'package.json', 'questions.json', 'Three-LICENSE.txt', 'Lucide-LICENSE.txt'):
            files.add(p.name)
    if (root / 'shell.html').exists():
        files.add('shell.html')
    for folder in ('tools', 'museum-shell'):
        for p in (root / folder).rglob('*'):
            if p.is_file() and '__pycache__' not in p.parts and p.suffix != '.pyc' and 'browser-profile' not in p.parts:
                files.add(p.relative_to(root).as_posix())
    for rel in ('vendor/master/viewer.js', 'vendor/master/slots.js'):
        if (root / rel).exists():
            files.add(rel)
    return sorted(files)

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def create(name):
    if not re.fullmatch(r'[A-Za-z0-9_-]+', name):
        raise SystemExit('Checkpoint name must be ASCII letters, numbers, _ or -')
    RB.mkdir(exist_ok=True)
    target = RB / (name + '.zip')
    files = owned_files(D)
    records = {rel: {'sha256': digest(D / rel), 'bytes': (D / rel).stat().st_size} for rel in files}
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as z:
        for rel in files:
            z.write(D / rel, rel)
        z.writestr('CHECKPOINT-MANIFEST.json', json.dumps({'name': name, 'files': records}, ensure_ascii=False, indent=2))
    (RB / (name + '.json')).write_text(json.dumps({'name': name, 'createdAt': datetime.now().astimezone().isoformat(), 'files': records}, ensure_ascii=False, indent=2), encoding='utf-8')
    print('Checkpoint saved', target, len(files))
    return target

def restore(name, out, apply=False):
    archive = RB / (name + '.zip')
    assert archive.is_file(), archive
    with zipfile.ZipFile(archive) as z:
        manifest = json.loads(z.read('CHECKPOINT-MANIFEST.json'))
        if apply:
            safety = 'safety-' + datetime.now().strftime('%Y%m%d-%H%M%S')
            create(safety)
            current = owned_files(D)
            for rel in current:
                if rel not in manifest['files']:
                    (D / rel).unlink(missing_ok=True)
            for rel in manifest['files']:
                target = D / rel
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(z.read(rel))
            for rel, rec in manifest['files'].items():
                assert digest(D / rel) == rec['sha256'], rel
            print('Applied rollback after safety checkpoint', safety)
            return
        out = Path(out).resolve()
        assert not out.exists(), f'Target exists: {out}'
        for folder in ('assets', 'textures', 'field', 'research'):
            if (D / folder).exists():
                shutil.copytree(D / folder, out / folder, ignore=shutil.ignore_patterns('__pycache__'))
        for p in (D / 'vendor/master').rglob('*.webp'):
            target = out / p.relative_to(D)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, target)
        for name in ('Three-LICENSE.txt', 'Lucide-LICENSE.txt'):
            if (D / name).exists():
                shutil.copy2(D / name, out / name)
        for rel in manifest['files']:
            target = out / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(z.read(rel))
        for rel, rec in manifest['files'].items():
            expected = rec['sha256'] if isinstance(rec, dict) else rec
            assert digest(out / rel) == expected, rel
        print('Restored isolated rollback tree', out)

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest='cmd', required=True)
    c = sub.add_parser('create'); c.add_argument('name')
    r = sub.add_parser('restore'); r.add_argument('name'); r.add_argument('--out'); r.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    if args.cmd == 'create':
        create(args.name)
    else:
        if not args.apply and not args.out:
            raise SystemExit('--out is required for an isolated restore')
        restore(args.name, args.out, args.apply)
