#!/usr/bin/env python3
# Builds the complete Phase 07 review archive (source + Blender + assets + builds + tests + docs + curated proof).
# Never runs legacy packaging scripts; never includes .git, work/, browser caches or third-party reference photography.
import os, sys, io, json, zipfile, hashlib

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
os.chdir(ROOT)
OUT_ZIP = r'D:/Codex/AL_PHASE07_MUSEOGRAPHY_PRO_Review.zip'
TOP = 'AL_PHASE07_MUSEOGRAPHY_PRO/'

def sha256_bytes(b):
    return hashlib.sha256(b).hexdigest()

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()

entries = {} # arcname -> abs path (or ('bytes', data))

def add_file(abs_p, rel):
    arc = TOP + rel.replace('\\', '/')
    entries[arc] = abs_p

# Root files (all project source scripts, styles, templates, built HTML entry pages, configs & manifests)
root_ext = ('.js', '.cjs', '.css', '.html', '.json', '.md', '.csv', '.txt')
for name in sorted(os.listdir('.')):
    if os.path.isfile(name) and name.lower().endswith(root_ext):
        add_file(os.path.abspath(name), name)

def add_tree(rel_dir, predicate=lambda rel: True):
    base = os.path.join('.', rel_dir)
    if not os.path.isdir(base):
        return
    for root, dirs, files in os.walk(base):
        dirs[:] = sorted(d for d in dirs if d != '__pycache__' and not d.startswith('.git'))
        for f in sorted(files):
            full = os.path.join(root, f)
            rel = os.path.relpath(full, '.').replace('\\', '/')
            if predicate(rel):
                add_file(os.path.abspath(full), rel)

add_tree('assets', lambda r: r.endswith(('.glb', '.json')))
add_tree('data', lambda r: r.endswith('.js'))
add_tree('public') # exactly 19 files verified by public-qa
add_tree('museum')
add_tree('museum-shell')
add_tree('textures')
add_tree('vendor/master')
add_tree('blender')
add_tree('tools', lambda r: r.endswith(('.py', '.cjs', '.js', '.ps1', '.cmd')) or r.startswith('tools/member-assets/'))
add_tree('docs', lambda r: r.endswith(('.md', '.json', '.csv', '.txt')))
add_tree('content', lambda r: r.endswith('.json'))
add_tree('field', lambda r: r.lower().endswith(('.jpg', '.jpeg', '.png', '.json', '.md')))
add_tree('field-web', lambda r: r.lower().endswith('.webp'))
add_tree('research')

# Curated proof (keep relative paths so Review-Phase07.html and Review.html both resolve inside zip)
add_tree('proof/phase07-final')
add_tree('proof/phase07-recheck-fixes')
add_tree('proof/videos')
add_tree('proof/p0')
add_tree('proof/qa-all')
add_tree('proof/performance', lambda r: r.endswith('.json'))
for name in os.listdir('proof'):
    p = os.path.join('proof', name)
    if os.path.isfile(p) and name.endswith('.json'):
        add_file(os.path.abspath(p), 'proof/' + name)
if os.path.exists('proof/p7-motion/motion-review.json'):
    add_file(os.path.abspath('proof/p7-motion/motion-review.json'), 'proof/p7-motion/motion-review.json')
# Ensure every proof asset referenced by legacy Review.html (img/src/href/poster/CSS url) resolves inside the zip
import re
if os.path.exists('Review.html'):
    rv = open('Review.html', encoding='utf-8').read()
    for ref in set(re.findall(r'(?:src|href|poster)="([^"#]+)"', rv) + re.findall(r'url\(["\']?([^"\')]+)["\']?\)', rv)):
        p = ref.split('?')[0].replace('\\', '/').lstrip('./')
        if p.startswith('proof/') and os.path.isfile(p):
            add_file(os.path.abspath(p), p)
# Also include any literal proof/... media/data path referenced by docs/*.md so documentation links never dangle in zip
if os.path.isdir('docs'):
    for df in os.listdir('docs'):
        if not df.endswith('.md'):
            continue
        dtxt = open(os.path.join('docs', df), encoding='utf-8', errors='ignore').read()
        for ref in set(re.findall(r'proof/[A-Za-z0-9_\-./]+\.(?:png|jpg|jpeg|json|mp4|log|svg)', dtxt)):
            rp = ref.rstrip('.')
            if os.path.isfile(rp):
                add_file(os.path.abspath(rp), rp)

# Safety assertions on file selection
for arc_key in entries.keys():
    nr = arc_key.replace('\\', '/')
    assert not nr.startswith(TOP + 'work/') and '/.git/' not in nr and 'node_modules' not in nr, 'forbidden path ' + nr
    assert 'references/research/' not in nr, 'third-party reference photo leaked ' + nr

# Extra internal notice at package root
notice = f'''《光的骨骼》Phase 07 完整审查包（内审专用）
================================================

本压缩包包含：
1. 完整可维护源码（根目录 *.js/*.cjs/*.css/shell.html/build.cjs/catalog.cjs/reading.cjs 等）、构建脚本（tools/）与测试脚本。
2. Blender 源文件（blender/**/*.blend 与 .py）与模型资产（assets/）、锁定哈希（docs/asset-lock.json）与素材清单（content/asset-manifest.json）。
3. 已构建可运行版本：
   - 根目录 index.html / Reading.html（内部研究版，含 field/ 原图与内部展签数据，需要同目录 data/ 与 field/）。
   - public/（19 文件脱敏公开版，可直接静态托管）。
   - museum/（个人数字博物馆完整外壳与嵌入特展 museum/light/，与 public/ 逐字节一致）。
4. 审查首页 Review-Phase07.html（推荐从这里开始看）与原 Phase 06 Review.html。
5. 全部 Phase 07 文档（docs/）、独立审查 46 项报告与逐项处置表、实测性能/净距/回归数据与精选真实浏览器截图、对比大图与 H.264 MP4 录屏（proof/）。

快速开始（推荐 HTTP 方式，支持 Range 视频拖动与 iframe 缓存机制）：
- Windows 双击压缩包内「启动审查服务.cmd」（自动用本机 Node 启动本地只读 HTTP 服务并打开审查首页；需本机安装 Node.js）。
- 或命令行在本目录执行：
  node -e "require('./tools/http-server.cjs').startServer(process.cwd(),{{port:4310,cache:'no-store'}}).then(s=>console.log(s.url))"
  然后浏览器访问 http://127.0.0.1:4310/Review-Phase07.html 。
  （也可用 Python: python -B tools/serve.py --port 4310 启动基础静态服务后访问 /Review-Phase07.html 。）
- 内部单文件入口 index.html 支持 file:// 双击打开看特展（模型从 data/*.js 读取）；个人博物馆含 fetch 与 iframe 通信，请用上述 HTTP 服务访问 /museum/VISITOR.html。

从源码重新构建（本包包含完整源码与母馆源码 museum-shell/，可直接维护重建）：
- 依赖：Node.js 18+、Python 3（若需重新生成田野照片派生图需 pip install pillow）。
- 在本开发机上可直接运行 `node build.cjs`（默认依赖路径已指向本机已安装的 three/esbuild/lucide）。
- 首次在另一台新机器构建：在本目录执行 `npm install`（已提供 package.json：three 0.183.2、esbuild 0.27.7、lucide 0.468.0；若目标机器完全离线，需预先在有网机器取得 node_modules 拷入本目录），然后设置环境变量指向该依赖目录后运行构建：
  Windows PowerShell:
    $env:AL_NODE_MODULES="$PWD/node_modules"; $env:AL_LUCIDE_DIR="$PWD/node_modules/lucide"; node build.cjs
  macOS / Linux:
    AL_NODE_MODULES="$PWD/node_modules" AL_LUCIDE_DIR="$PWD/node_modules/lucide" node build.cjs
- 说明：build.cjs 中默认的 AL_NODE_MODULES / AL_LUCIDE_DIR 是本机绝对路径，跨机器时务必按上面方式用环境变量覆盖；构建会同时产出根目录内部版、public/ 脱敏版与 museum/（含 museum/light/ 嵌入版），并保证后两者逐字节一致。

权限与伦理红线（内审专用）：
- 本审查包含 field/ 原始田野照片、field-web/ 内部读本 WebP 派生图与内部访谈/来源说明（仅内部研究版与内审证据使用）。未经许可不得公开转发本审查包或把内部版 index.html、Reading.html 当作脱敏公开版发布。
- 对外展示请使用 public/（或母馆嵌入的 museum/light/，两者相同），其只含 19 个白名单文件和脱敏文字 catalog。
- 未取得的工艺正片、原声回听与未确认授权资料均以明确文字/字卡/线稿占位，本包没有伪造访谈、传承人口述或工艺影像。
- 未包含第三方参考摄影图库（references/research 中摄影者版权归属原作者）；概念对比已在 proof/phase07-final/compare-*.jpg 中以标注来源方式呈现。

包内文件完整性清单见 PACKAGE-MANIFEST.json（逐文件 SHA-256 与字节数）。
'''
entries[TOP + '00_先读我_内审说明.txt'] = ('bytes', notice.encode('utf-8'))

cmd = '''@echo off
chcp 65001 >nul
cd /d "%~dp0"
start "" "http://127.0.0.1:4310/Review-Phase07.html"
node -e "require('./tools/http-server.cjs').startServer(process.cwd(),{port:4310,cache:'no-store'}).then(s=>console.log('Review server running at '+s.url+' (Ctrl+C to stop)'))"
'''
entries[TOP + '启动审查服务.cmd'] = ('bytes', cmd.encode('utf-8-sig'))

# Build PACKAGE-MANIFEST.json (hashes computed from source files)
manifest_items = []
for arc in sorted(entries.keys()):
    src = entries[arc]
    if isinstance(src, tuple):
        b = src[1]
        size = len(b); h = sha256_bytes(b)
    else:
        size = os.path.getsize(src); h = sha256_file(src)
    manifest_items.append({'path': arc, 'bytes': size, 'sha256': h})

pm_bytes = json.dumps({'package': 'AL_PHASE07_MUSEOGRAPHY_PRO_Review', 'filesCount': len(manifest_items) + 1, 'files': manifest_items}, ensure_ascii=False, indent=2).encode('utf-8')
entries[TOP + 'PACKAGE-MANIFEST.json'] = ('bytes', pm_bytes)

tmp_zip = OUT_ZIP + '.tmp'
if os.path.exists(tmp_zip):
    os.remove(tmp_zip)
total_in = sum(m['bytes'] for m in manifest_items)
print(f'Writing {len(entries)} entries, uncompressed {total_in/1048576:.1f} MB -> {OUT_ZIP}')
STORE_EXTS = ('.png', '.jpg', '.jpeg', '.webp', '.mp4')
with zipfile.ZipFile(tmp_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6, allowZip64=True) as zf:
    for i, (arc, src) in enumerate(sorted(entries.items())):
        ct = zipfile.ZIP_STORED if arc.lower().endswith(STORE_EXTS) else zipfile.ZIP_DEFLATED
        if isinstance(src, tuple):
            zf.writestr(arc, src[1], compress_type=ct)
        else:
            zf.write(src, arc, compress_type=ct)
        if (i + 1) % 100 == 0:
            print(f'  zipped {i+1}/{len(entries)}', flush=True)

os.replace(tmp_zip, OUT_ZIP)
zhash = sha256_file(OUT_ZIP)
io.open(OUT_ZIP + '.sha256', 'w', encoding='utf-8').write(f'{zhash}  {os.path.basename(OUT_ZIP)}\n')
print(f'DONE zip={OUT_ZIP} size={os.path.getsize(OUT_ZIP)} ({os.path.getsize(OUT_ZIP)/1048576:.1f} MB) sha256={zhash}')
