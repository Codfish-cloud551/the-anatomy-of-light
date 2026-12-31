# Build labeled contact sheets from a directory of frames or explicit file list (UTF-8 safe script file).
import sys, os, glob, math
from PIL import Image, ImageDraw, ImageFont

def make_sheet(files, labels, out_path, cols=5, thumb_w=384, thumb_h=240, title=''):
    rows = math.ceil(len(files) / cols)
    margin, gap, head, lab_h = 18, 10, 46 if title else 10, 24
    W = margin * 2 + cols * thumb_w + (cols - 1) * gap
    H = head + rows * (thumb_h + lab_h + gap) + margin
    canvas = Image.new('RGB', (W, H), (28, 28, 26))
    d = ImageDraw.Draw(canvas)
    try:
        f_head = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 20)
        f_lab = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 15)
    except Exception:
        f_head = f_lab = ImageFont.load_default()
    if title:
        d.text((margin, 12), title, font=f_head, fill=(235, 232, 224))
    for i, (fp, lab) in enumerate(zip(files, labels)):
        r, c = divmod(i, cols)
        x = margin + c * (thumb_w + gap)
        y = head + r * (thumb_h + lab_h + gap)
        im = Image.open(fp).convert('RGB')
        im.thumbnail((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        bg = Image.new('RGB', (thumb_w, thumb_h), (12, 12, 12))
        bg.paste(im, ((thumb_w - im.width) // 2, (thumb_h - im.height) // 2))
        canvas.paste(bg, (x, y))
        d.text((x + 3, y + thumb_h + 3), str(lab), font=f_lab, fill=(230, 200, 160))
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    canvas.save(out_path, quality=90)
    print('sheet saved', out_path)

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'route':
        d = sys.argv[2]
        files = [os.path.join(d, f'k-{k:02d}.jpg') for k in range(43)]
        labels = [f'k={k} ' for k in range(43)]
        for s in range(3):
            sub_f, sub_l = files[s*15:(s+1)*15], labels[s*15:(s+1)*15]
            make_sheet(sub_f, sub_l, os.path.join(d, f'contact-{s+1}.jpg'), cols=5, title=f'ROUTE k = {s*15} .. {min(42,(s+1)*15-1)}')
    elif mode == 'files':
        # args: out_path cols title then pairs of label=filepath (use '|' separator: label|filepath)
        out_path, cols, title = sys.argv[2], int(sys.argv[3]), sys.argv[4]
        pairs = [a.split('|', 1) for a in sys.argv[5:]]
        make_sheet([p[1] for p in pairs], [p[0] for p in pairs], out_path, cols=cols, title=title)
