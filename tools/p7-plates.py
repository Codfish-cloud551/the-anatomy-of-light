# Generic labeled comparison plate builder for internal review deliverables (UTF-8 script).
# Usage: python -B tools/p7-plates.py config.json
# config: {"out": "path.png", "title": "...", "tw": 1080, "th": 675, "leftHead": "...", "rightHead": "...", "pairs": [{"left":"...", "right":"...", "leftLabel":"...", "rightLabel":"..."}]}
import sys, os, json
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FONT_C = 'C:/Windows/Fonts/msyh.ttc'
FONT_E = 'C:/Windows/Fonts/arial.ttf'

def fnt(sz, en=False):
    try:
        return ImageFont.truetype(FONT_E if en else FONT_C, sz)
    except Exception:
        return ImageFont.load_default()

def fit(im, tw, th, mode='contain'):
    im = im.convert('RGB')
    w, h = im.size
    s = min(tw / w, th / h) if mode == 'contain' else max(tw / w, th / h)
    nw, nh = max(1, int(round(w * s))), max(1, int(round(h * s)))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    if mode == 'contain':
        bg = Image.new('RGB', (tw, th), (20, 20, 19))
        bg.paste(im, ((tw - nw) // 2, (th - nh) // 2))
        return bg
    x0, y0 = (nw - tw) // 2, (nh - th) // 2
    return im.crop((x0, y0, x0 + tw, y0 + th))

def main(cfg_path):
    cfg = json.load(open(cfg_path, encoding='utf-8'))
    tw, th = cfg.get('tw', 1080), cfg.get('th', 675)
    margin, gap, head_h, row_gap, cap_h = 36, 28, 92, 46, 40
    n = len(cfg['pairs'])
    W = margin * 2 + tw * 2 + gap
    H = head_h + n * (th + cap_h + row_gap) + margin
    canvas = Image.new('RGB', (W, H), (240, 238, 232))
    d = ImageDraw.Draw(canvas)
    d.text((margin, 22), cfg.get('title', ''), font=fnt(28), fill=(26, 26, 24))
    d.line([(margin, 66), (W - margin, 66)], fill=(180, 54, 38), width=2)
    d.text((margin, 70), cfg.get('leftHead', 'BEFORE / 基线'), font=fnt(18), fill=(88, 86, 80))
    d.text((margin + tw + gap, 70), cfg.get('rightHead', 'AFTER / 当前版'), font=fnt(18), fill=(166, 46, 32))
    y = head_h
    for row in cfg['pairs']:
        for x, key, lkey in [(margin, 'left', 'leftLabel'), (margin + tw + gap, 'right', 'rightLabel')]:
            p = row[key]
            if not os.path.isabs(p):
                p = os.path.join(ROOT, p)
            im = fit(Image.open(p), tw, th, cfg.get('fit', 'contain'))
            canvas.paste(im, (x, y))
            d.text((x + 2, y + th + 9), row.get(lkey, ''), font=fnt(17), fill=(36, 36, 34))
        y += th + cap_h + row_gap
    out = cfg['out'] if os.path.isabs(cfg['out']) else os.path.join(ROOT, cfg['out'])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    canvas.save(out)
    print('plate saved', out)

if __name__ == '__main__':
    main(sys.argv[1])
