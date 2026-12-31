# Side-by-side comparison plates: reference vs live Chrome capture (internal review only).
import sys, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
REF = os.path.join(ROOT, 'references', 'research')
FONT_C = 'C:/Windows/Fonts/msyh.ttc'
FONT_E = 'C:/Windows/Fonts/arial.ttf'

def font(sz, en=False):
    try:
        return ImageFont.truetype(FONT_E if en else FONT_C, sz)
    except Exception:
        return ImageFont.load_default()

def fit_crop(im, tw, th):
    im = im.convert('RGB')
    w, h = im.size
    s = max(tw / w, th / h)
    nw, nh = int(round(w * s)), int(round(h * s))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    x0, y0 = (nw - tw) // 2, (nh - th) // 2
    return im.crop((x0, y0, x0 + tw, y0 + th))

def plate(pairs, out_name, title, tw=900, th=560):
    # pairs: list of (left_img_path, left_caption, right_img_path, right_caption)
    margin, gap, head_h, row_gap, cap_h = 32, 24, 76, 46, 44
    H = head_h + len(pairs) * (th + cap_h + row_gap) + margin
    W = margin * 2 + tw * 2 + gap
    canvas = Image.new('RGB', (W, H), (242, 240, 234))
    d = ImageDraw.Draw(canvas)
    d.text((margin, 22), title, font=font(28), fill=(28, 28, 26))
    d.text((margin, head_h - 26), 'REFERENCE / 参考基准', font=font(16), fill=(90, 88, 82))
    d.text((margin + tw + gap, head_h - 26), 'LIVE CHROME / 实际运行渲染', font=font(16), fill=(166, 50, 36))
    y = head_h
    for lp, lc, rp, rc in pairs:
        for x, p, cap in [(margin, lp, lc), (margin + tw + gap, rp, rc)]:
            full = p if os.path.isabs(p) else os.path.join(ROOT, p)
            if not os.path.exists(full):
                full = os.path.join(REF, os.path.basename(p))
            im = fit_crop(Image.open(full), tw, th)
            canvas.paste(im, (x, y))
            d.text((x + 2, y + th + 10), cap, font=font(17), fill=(40, 40, 38))
        y += th + cap_h + row_gap
    out_dir = os.path.join(ROOT, 'proof', 'p7-compare')
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, out_name)
    canvas.save(out, quality=92)
    print('saved', out)

if __name__ == '__main__':
    tag_dir = sys.argv[1] if len(sys.argv) > 1 else 'p7-v1'
    base = os.path.join(ROOT, 'proof', tag_dir)
    plate([
        ('concept-render-user.png', '用户概念效果图：01 骨 空间氛围与材质意向', os.path.join(base, 'stop-1-1440x900.png'), 'Phase 07 01 骨停点实拍'),
        ('psa-lina-12-islands.jpg', 'PSA Lina Bo Bardi 展：洗墙、亚麻展墙与岛式展台（Chen Hao 摄）', os.path.join(base, 'stop-4-1440x900.png'), 'Phase 07 04 人与城 实拍'),
        ('psa-lina-09-linen.jpg', 'PSA 展：亚麻展墙肌理、丝印文字与 Beam Bench', os.path.join(base, 'stop-2-1440x900.png'), 'Phase 07 02 手 实拍'),
    ], 'compare-round1.jpg', 'PHASE 07 · ROUND 1 REFERENCE COMPARISON (INTERNAL REVIEW)')
