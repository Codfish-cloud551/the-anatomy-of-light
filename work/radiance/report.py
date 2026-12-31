from pathlib import Path
import json,statistics
import numpy as np
from PIL import Image
d=Path('work/radiance')
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
before,after=[read(d/('gpu-'+k+'.json')) for k in ('before','final')]
lines=['# 光照与主灯材质验收','', '## GPU 单帧耗时','', 'Chrome 无头模式，1440 × 900 固定渲染分辨率。各机位预热 4 帧，用 WebGL2 GPU 查询记录后续 18 帧完整绘制耗时，取中位数。包含场景与后处理。','', '|机位|上版（毫秒）|本版（毫秒）|降幅|','|---|---:|---:|---:|']
for k,name in zip(before,['序厅','主灯','竹骨细节','档案','莲灯']):
 a,b=[statistics.median(x[k]['gpu']) for x in (before,after)]
 lines.append(f'|{name}|{a:.2f}|{b:.2f}|{1-b/a:.1%}|')
lines+=['','[上版计时](gpu-before.json) · [本版计时](gpu-final.json)','', '## 完整行进','', '1440 × 900 窗口，使用展厅自带的自适应分辨率。各轮均从本地文件进入，覆盖六个展区。帧间隔来自浏览器回调的实际时间，与 GPU 查询的口径不同。','', '|记录|行进缓冲区|帧数|P95 毫秒|最长毫秒|超过 33.4 毫秒|超过 50 毫秒|','|---|---|---:|---:|---:|---:|---:|']
for f,label in zip(['lod-final','lod-repeat','radiance-final','radiance-repeat'],['上版 1','上版 2','本版 1','本版 2']):
 file='walk-'+f+'.json'
 if not Path('work/pace',file).exists():continue
 x=read(Path('work/pace',file))
 assert len(x['rooms'])==6 and not x['gl']
 lines.append(f"|[{label}](../pace/{file})|{' × '.join(map(str,x['sizeWH']))}|{x['frames']}|{x['actualP95']:.1f}|{x['actualMax']:.1f}|{x['over33']}|{x['over50']}|")
lines+=['','## 同机位截图对照','', '实际画布截图为 2160 × 1350，close 为三倍放大。主灯材质的变化也能从序厅看到。','', '|机位|上版|本版|RGB 平均绝对差（0–255）|','|---|---|---|---:|']
for p in sorted((d/'after').glob('*.png')):
 def pixels(f):return np.asarray(Image.open(f),dtype='i2')[:,:,:3]
 a=abs(pixels(p)-pixels(Path('work/lod/after')/p.name))
 lines.append(f'|{p.stem}|[上版](../lod/after/{p.name})|[本版](after/{p.name})|{a.mean():.6f}|')
lines+=['','[全量回归记录](../../proof/qa-all.json)']
(d/'验收.md').write_text('\n'.join(lines),encoding='utf8')
print('\n'.join(lines))
