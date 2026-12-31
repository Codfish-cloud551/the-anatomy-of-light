from pathlib import Path
import hashlib, json, shutil, zipfile

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'tools/member-assets'
STAGING = Path('D:/Codex/AL_PHASE07_GROUP_SHARE')
ZIP_PATH = Path('D:/Codex/AL_PHASE07_Group-Experience.zip')
TOP = 'AL_PHASE07_Group-Experience'
SUMMARY_DIR = ROOT / 'proof/phase07-packages'


def force_remove(func, path, exc=None):
    Path(path).chmod(0o666)
    func(path)


if STAGING.exists():
    assert STAGING == Path('D:/Codex/AL_PHASE07_GROUP_SHARE')
    shutil.rmtree(STAGING, onexc=force_remove)
STAGING.mkdir(parents=True)


def copy_file(rel):
    src = ROOT / rel
    assert src.is_file(), f'Missing source file: {rel}'
    dst = STAGING / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)


def copy_tree(rel):
    src = ROOT / rel
    assert src.is_dir(), f'Missing source directory: {rel}'
    shutil.copytree(src, STAGING / rel, ignore=shutil.ignore_patterns('__pycache__', '*.pyc'))


for f in ['index.html', 'Reading.html', 'Three-LICENSE.txt', 'Lucide-LICENSE.txt']:
    copy_file(f)
for d in ['data', 'field', 'field-web', 'museum']:
    copy_tree(d)

qr_js = (ASSETS / 'qrcode-browser.min.js').read_text(encoding='utf-8')
assert 'qrcode v1.5.4' in qr_js and '</script' not in qr_js.lower(), 'QR bundle missing license or contains closing script tag'
template = (ASSETS / 'START-HERE.template.html').read_text(encoding='utf-8')
assert '/*QR_BUNDLE*/' in template
guide = template.replace('/*QR_BUNDLE*/', lambda_s := qr_js.replace('</script', '<\\/script'))
guide = guide.replace('内测体验构建基于 Phase 06 集成工程，仅用于组内讨论与后续修改，不构成最终定稿或公开授权版本。',
                      '内测体验为 Phase 07 展陈深化独立版（在 Codex 已验收主馆集成版基础上深化材质、建筑细节与六章灯光节奏），仅用于组内讨论，不构成公开授权版本。')
assert 'Phase 07 展陈深化独立版' in guide
(STAGING / 'START-HERE.html').write_text(guide, encoding='utf-8', newline='\n')

ps_src = (ASSETS / 'serve.ps1').read_text(encoding='utf-8')
(STAGING / 'serve.ps1').write_text(ps_src, encoding='utf-8-sig', newline='\r\n')

cmd = '@echo off\r\nchcp 65001 >nul\r\ncd /d "%~dp0"\r\npowershell.exe -NoProfile -ExecutionPolicy Bypass -STA -File "%~dp0serve.ps1"\r\npause\r\n'
assert all(ord(c) < 128 for c in cmd)
(STAGING / '启动体验.cmd').write_bytes(cmd.encode('ascii'))
(STAGING / 'Start-Experience.cmd').write_bytes(cmd.encode('ascii'))

readme_txt = (
    '光的骨骼 · 项目组内测体验包（Phase 07 展陈深化独立版）\n'
    '========================================\n\n'
    '给组员的 3 步玩法（电脑无需安装 Python、Node 或任何软件）：\n\n'
    '  第 1 步：把整个压缩包完整解压到一个文件夹里（不要只在压缩包里双击）。\n'
    '  第 2 步：双击「启动体验.cmd」（或 Start-Experience.cmd，两个作用一样）。\n'
    '           如果弹出 Windows 蓝色 SmartScreen 提示，点「更多信息」→「仍要运行」（脚本只在本机/局域网起网页服务）。\n'
    '  第 3 步：浏览器会自动打开「光的骨骼 · 项目组内测体验」引导页，从页面上的入口开始看就行。\n\n'
    '关于首次入场的几拍加载（请知悉）：\n'
    '  撕开 AL 门票贴纸后，票根页若停留约数秒再进入展厅，是工程正在布置 PBR 灯光、混凝土与纸面材质并预热着色器，\n'
    '  属正常过程，请勿连续狂点或刷新。进入后各章切换与回访已经做常驻预热，速度会很快。撕票过程本身应保持顺滑。\n\n'
    '想用手机一起看（可选）：\n'
    '  手机连和这台电脑同一个 Wi-Fi，打开引导页里的二维码扫一下即可。\n'
    '  如果手机打不开，通常是电脑弹过 Windows 防火墙提示没点允许：勾选「专用网络」并点「允许访问」。\n'
    '  不弄局域网也没关系，每个人在自己电脑上解压双击「启动体验.cmd」就能玩。\n\n'
    '停止服务：直接关掉那个黑色命令行窗口即可。\n\n'
    '重要提醒（权限边界）：\n'
    '  - 入口 B（内部完整版）里有小组 11 月 11 日走访的真实田野照片和访谈内容，尚未获得公开传播授权。\n'
    '    仅限咱们七人小组内部看，请不要转发到朋友圈、小红书、公开群或上传网络。\n'
    '  - 本包主打展厅视觉、材质与动线质感体验，访谈音频回听、正片实拍与公开授权状态以审查说明文档为准，请勿当成已证实成果对外引用。\n'
    '  - 看完后直接在群里按「第几章 + 哪个画面/位置 + 你的感觉」发几句话或截图即可。\n'
)
(STAGING / 'README-体验说明.txt').write_text(readme_txt, encoding='utf-8-sig', newline='\r\n')

assert not (STAGING / 'research').exists()
assert not (STAGING / 'work').exists()
assert (STAGING / 'museum/light/index.html').is_file()
assert (STAGING / 'data/fieldThumbs.js').is_file()
assert (STAGING / 'field-web/01.webp').is_file() and len(list((STAGING / 'field-web').glob('*.webp'))) == 5
for i in range(1, 6):
    assert (STAGING / f'field/{i:02d}.jpg').read_bytes() == (ROOT / f'field/{i:02d}.jpg').read_bytes()

files = sorted(p for p in STAGING.rglob('*') if p.is_file())
manifest = {p.relative_to(STAGING).as_posix(): {'bytes': p.stat().st_size, 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p in files}

if ZIP_PATH.exists():
    ZIP_PATH.unlink()
STORE_EXTS = {'.png', '.jpg', '.jpeg', '.webp', '.mp4', '.mp3'}
with zipfile.ZipFile(ZIP_PATH, 'w', allowZip64=True) as z:
    for p in files:
        rel = p.relative_to(STAGING).as_posix()
        ct = zipfile.ZIP_STORED if p.suffix.lower() in STORE_EXTS else zipfile.ZIP_DEFLATED
        z.write(p, f'{TOP}/{rel}', compress_type=ct, compresslevel=(None if ct == zipfile.ZIP_STORED else 6))
    manifest_payload = json.dumps({'package': TOP, 'phase': 'Phase 07 Museography Pro', 'internalGroupOnly': True, 'files': manifest}, ensure_ascii=False, indent=2)
    z.writestr(f'{TOP}/GROUP-PACK-MANIFEST.json', manifest_payload, compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)

zsha = hashlib.sha256(ZIP_PATH.read_bytes()).hexdigest()
(ZIP_PATH.parent / (ZIP_PATH.name + '.sha256')).write_text(f'{zsha}  {ZIP_PATH.name}\n', encoding='ascii')
SUMMARY_DIR.mkdir(parents=True, exist_ok=True)
summary = {'staging': str(STAGING), 'zip': str(ZIP_PATH), 'bytes': ZIP_PATH.stat().st_size, 'sha256': zsha, 'fileCount': len(files)}
(SUMMARY_DIR / 'member-share-build.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(summary, ensure_ascii=False, indent=2))
