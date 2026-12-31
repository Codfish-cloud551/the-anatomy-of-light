from pathlib import Path
import hashlib, json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import os
D = Path(__file__).resolve().parents[1]
BACKUP_EXHIBITS = Path(os.environ.get('AL_ORIGINAL_EXHIBITS', str(D.parent / 'AL_PHASE06_BACKUPS/AL_CONTENT_FIELD_ARCHIVE_05/exhibits.js')))
before = D / 'proof' / (sys.argv[1] if len(sys.argv) > 1 else 'p0-six')
after = D / 'proof' / (sys.argv[2] if len(sys.argv) > 2 else 'p1-six')
tag = sys.argv[3] if len(sys.argv) > 3 else 'p0-p1'
out = D / 'proof'
names = ['canvas-00.png', 'canvas-01.png', 'canvas-02.png', 'canvas-03.png', 'canvas-04.png', 'canvas-05.png', 'canvas-05-lit.png']
metrics = {}
for name in names:
    a = np.asarray(Image.open(before / name).convert('RGBA'), dtype=np.int16)
    b = np.asarray(Image.open(after / name).convert('RGBA'), dtype=np.int16)
    assert np.all(a[:, :, 3] > 250) and np.all(b[:, :, 3] > 250) and a[:, :, :3].std() > 5 and b[:, :, :3].std() > 5, 'Blank canvas capture ' + name
    assert a.shape == b.shape, (name, a.shape, b.shape)
    delta = np.abs(a - b)
    rgbmax = delta[:, :, :3].max(axis=2)
    metrics[name] = {
        'pixels': int(a.shape[0] * a.shape[1]),
        'changedPixels': int((rgbmax > 0).sum()),
        'overOnePixel': int((rgbmax > 1).sum()),
        'overFivePixels': int((rgbmax > 5).sum()),
        'meanAbsoluteDelta': round(float(delta[:, :, :3].mean()), 4),
        'maxDelta': int(rgbmax.max()),
    }

asset_lock = json.loads((D / 'docs/asset-lock.json').read_text(encoding='utf-8'))
asset_mismatches = [rel for rel, h in asset_lock.items() if hashlib.sha256((D / rel).read_bytes()).hexdigest() != h]
base_text = (BACKUP_EXHIBITS).read_text(encoding='utf-8')
current_text = (D / 'exhibits.js').read_text(encoding='utf-8')
def segment(text, a, b):
    return text[text.index(a):text.index(b)]
protected_segments = {
    '01-install': segment(base_text, 'if(i===1){', 'if(i===5){') == segment(current_text, 'if(i===1){', 'if(i===5){'),
    '05-install': segment(base_text, 'if(i===5){', 'if(i===3){') == segment(current_text, 'if(i===5){', 'if(i===3){'),
    '03-install': segment(base_text, 'if(i===3){', 'export const groups') == segment(current_text, 'if(i===3){', 'export const groups'),
}
strict_scenes = ['canvas-01.png', 'canvas-05.png', 'canvas-05-lit.png']
report = {
    'before': str(before), 'after': str(after), 'frames': metrics,
    'protectedCodeSegments': protected_segments, 'assetLockMismatches': asset_mismatches,
    'strictCanvasUnchangedScenes': strict_scenes,
    'strictCanvasPass': all(metrics[n]['overOnePixel'] == 0 for n in strict_scenes),
}
report['invariantsPass'] = not asset_mismatches and all(protected_segments.values()) and report['strictCanvasPass']
(out / f'{tag}-visual-diff.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')

font_path = Path('C:/Windows/Fonts/msyh.ttc')
font = lambda size: ImageFont.truetype(str(font_path), size)
w, h = 760, 428
canvas = Image.new('RGB', (w * 2 + 90, len(names) * (h + 56) + 90), '#f4f2ec')
draw = ImageDraw.Draw(canvas)
draw.text((30, 22), f'{tag.upper()} / 同一浏览器机位实测对照', font=font(28), fill='#20211e')
draw.text((30, 67), '修改前 / 同版 P0 或基线', font=font(16), fill='#a63224')
draw.text((w + 60, 67), '修改后 / Phase 06 实机浏览器', font=font(16), fill='#20211e')
labels = ['00 未亮 / BEFORE LIGHT', '01 骨 / STRUCTURE（保护母版）', '02 手 / HANDS', '03 形 / FORM', '04 人与城 / PEOPLE & CITY', '05 光 / 暗场', '05 光 / 点亮终态']
for i, (name, label) in enumerate(zip(names, labels)):
    y = 100 + i * (h + 56)
    draw.text((30, y), f'{label}　变化像素 {metrics[name]["changedPixels"]:,}', font=font(16), fill='#20211e')
    for col, root in enumerate((before, after)):
        ui_name = 'ui-05-lit.jpg' if name == 'canvas-05-lit.png' else name.replace('canvas-', 'ui-').replace('.png', '.jpg')
        im = Image.open(root / ui_name).convert('RGB').resize((w, h), Image.Resampling.LANCZOS)
        canvas.paste(im, (30 + col * (w + 30), y + 30))
canvas.save(out / f'{tag}-comparison.jpg', quality=94)
print(json.dumps({'invariantsPass': report['invariantsPass'], 'strictCanvasPass': report['strictCanvasPass'], 'diffs': {k: v['changedPixels'] for k, v in metrics.items()}}, indent=2))
if not report['invariantsPass']:
    sys.exit(2)
