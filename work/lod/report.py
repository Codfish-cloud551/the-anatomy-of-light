import json, numpy as np
from pathlib import Path
from PIL import Image
d=Path('work/lod')
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
runs=[read(Path('work/pace/walk-'+k+'.json')) for k in ['local-final','repeat','lod-final','lod-repeat']]
s=read(d/'samples.json')
q=read(Path('proof/qa-all.json'))
lines=['# 展厅行进与近景检查','',f"版本 {runs[-1]['build']}。Chrome 无头模式，本地文件入口，窗口 1440 × 900。表内间隔由浏览器回调的实际时间计算，不能代表显示器实际呈现帧率。",'','|轮次|行进缓冲区|帧数|P95 毫秒|最长毫秒|超过 33.4 毫秒|超过 50 毫秒|','|---|---|---:|---:|---:|---:|---:|']
for label,x in zip(['上版 1','上版 2','动态分级 1','动态分级 2'],runs):
 lines.append(f"|{label}|{' × '.join(map(str,x['sizeWH']))}|{x['frames']}|{x['actualP95']:.1f}|{x['actualMax']:.1f}|{x['over33']}|{x['over50']}|")
lines+=['','## 同机位几何对照','', '独立测试按 34 毫秒推进镜头，遇到档位变化和每隔 60 帧采样一次。对同一帧复用相机、材质、光照和阴影缓存，恢复原模型重绘，对比 RGB。采样偏向切换位置，不能视为全程平均。','', '|展区|样本|采样三角面总量减少|单帧最大平均绝对差（0–255）|','|---|---:|---:|---:|']
for k in runs[-1]['rooms']:
 a=[v for v in s['samples'] if v['room']==k]
 lines.append(f"|{k}|{len(a)}|{1-sum(v['tris'] for v in a)/sum(v['orig'] for v in a):.1%}|{max(v['mad'] for v in a):.3f}|")
lines+=['','## 停下后与上一版对照','', '对照图均为 2160 × 1350。close 为同镜头三倍放大。','', '|截图|平均绝对差|最大通道差|','|---|---:|---:|']
for p in sorted((d/'after').glob('*.png')):
 def pixels(f):return np.asarray(Image.open(f),dtype='i2')[:,:,:3]
 a=abs(pixels(p)-pixels(Path('work/return/after')/p.name))
 lines.append(f'|[{p.stem}](after/{p.name})|{a.mean():.6f}|{a.max()}|')
lines+=['','[全量回归](../../proof/qa-all.json) 未通过项 '+', '.join(q['failed']),'','[行进记录 1](../pace/walk-lod-final.json) · [行进记录 2](../pace/walk-lod-repeat.json) · [切换采样](samples.json)']
(d/'验收.md').write_text('\n'.join(lines),encoding='utf8')
print('\n'.join(lines))

