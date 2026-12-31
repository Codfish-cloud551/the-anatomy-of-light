#!/usr/bin/env python3
# Generates Review-Phase07.html at project root with real measured metrics and real proof media links.
import os, json, html

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
os.chdir(ROOT)
P = 'proof/phase07-final'

def load(p, default=None):
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception:
        return default if default is not None else {}

qa = load('proof/qa-all.json')
clear = load('proof/clearance.json')
motion = load('proof/p7-motion/motion-review.json')
perf = load(os.path.join(P, 'performance-final.json'))
vids = load(os.path.join(P, 'videos/verification.json'))
cap = load(os.path.join(P, 'capture-report.json'))
rights = load('docs/rights-report-phase06.md') if False else load('proof/rights-audit.json')
asset_manifest = load('content/asset-manifest.json')

qa_rows = ''.join(
    f'<tr><td>{html.escape(s["name"])}</td><td class="{"ok" if s["result"]=="PASS" else "bad"}">{s["result"]}</td><td>{s["seconds"]} s</td><td><a href="proof/qa-all/{s["name"]}.log">运行日志</a></td></tr>'
    for s in qa.get('steps', [])
)
qa_total = qa.get('result', '待回填')
qa_pass_n = sum(1 for s in qa.get('steps', []) if s.get('result') == 'PASS')

perf_rows = ''
for c in perf.get('chapters', []):
    perf_rows += f'<tr><td>0{c["chapter"]}</td><td>{c["p50Ms"]} ms</td><td class="{"ok" if c["p95Ms"]<=33.3 else "warn"}">{c["p95Ms"]} ms</td><td>{c["p99Ms"]} ms</td><td>{c["meanFps"]} fps</td><td>{c["stopStats"]["calls"]}</td><td>{c["stopStats"]["tris"]:,}</td></tr>'
scale_info = perf.get('coldPeel', {}).get('afterWarmRenderScale') or perf.get('coldPeel', {}).get('renderScale') or {}
cold = perf.get('coldPeel', {})

peel_motion = motion.get('peel', {})
walk_dense = motion.get('walkDense', {})
ign = motion.get('ignition', {})
fc = vids.get('flowChecks', {})

def figure(src, title, note='', span=1):
    cls = ' class="span2"' if span == 2 else ''
    return f'<figure{cls}><a href="{html.escape(src)}" target="_blank" rel="noopener"><img src="{html.escape(src)}" loading="lazy" alt="{html.escape(title)}"></a><figcaption><b>{html.escape(title)}</b>{("<span>"+html.escape(note)+"</span>") if note else ""}</figcaption></figure>'

plates = [
    ('compare-concept-vs-final.jpg', '概念参考 vs 最终实时渲染', '概念氛围与材质光影方向对比（非像素级复原声明）'),
    ('compare-p6-vs-final-a.jpg', 'P6 已验收 vs P7 最终（00–02）', '同 1920×1080 视口主停点实拍对照'),
    ('compare-p6-vs-final-b.jpg', 'P6 已验收 vs P7 最终（03–05）', '同 1920×1080 视口主停点实拍对照'),
    ('compare-draft-vs-p7-a.jpg', '初稿 vs 审查回流（00–02）', '直接对照独立审查指出的初稿问题画面'),
    ('compare-draft-vs-p7-b.jpg', '初稿 vs 审查回流（03–05）', '直接对照独立审查指出的初稿问题画面'),
    ('compare-05-lit-and-public.jpg', '05 点亮与公开版 04 对照', '墙面投影清晰度与公开线稿图版替换证据'),
    ('compare-closeups-materials.jpg', '材料与构造近景', '朱砂纸、超白玻璃岛台、竹节与材料台近景'),
    ('compare-recheck-lotus-p0.jpg', '复检 R-P0-01 闭环：05 花瓣错序 vs 修复', '独立复检抓出的回流退化与二次修复后同机位对照'),
    ('compare-recheck-p1-details.jpg', '复检 P1 闭环：行走 / 公开线稿 / 03 纸色', '复检问题画面与二次收口后同条件画面逐项对照'),
]
plate_html = ''.join(figure(f'{P}/{f}', t, n) for f, t, n in plates)

ch_html = ''
for i in range(6):
    ch_html += figure(f'{P}/ch0{i}-1920.png', f'0{i} 第 {i} 章主停点 · 1920×1080（含展签 UI）', '真实 Chrome WebGL 运行页面截图', 0)
for i in range(6):
    ch_html += figure(f'{P}/clean-0{i}.png', f'0{i} 纯 3D 视图 · 隐藏 HTML 层', '同一浏览器渲染帧隐藏 HTML 展签层拍摄（非离线渲染）', 0)

detail_imgs = [
    ('00-torch-on.png', '00 手电开启（视线随动光束）', ''),
    ('close-01-cinnabar-paper.png', '朱砂纸与竹骨遮挡近景', ''),
    ('close-01-glass-vitrine.png', '超白玻璃展柜与混凝土岛台近景', ''),
    ('02-acoustic-left.png', '02 西侧胡桃木声学翼墙', ''),
    ('02-acoustic-right.png', '02 东侧声学木条与地面接触', ''),
    ('dialog-02-time.png', '02「一天与半小时」展签弹窗', ''),
    ('03-state-A.png', '03 · A 裸骨', ''),
    ('03-state-B.png', '03 · B 覆纸（不常亮）', ''),
    ('03-state-C-lit.png', '03 · C 成灯点亮后', ''),
    ('close-03-bamboo-node.png', '竹篾交叉节点近景', ''),
    ('close-03-samples-table.png', '材料研究台竹纸分层样本', ''),
    ('dialog-03-observer-lit.png', '结构观察器（复用 WebGL 上下文）', ''),
    ('close-04-frame-mat.png', '04 细黑框与白卡装裱正投影近景', ''),
    ('close-04-vitrine.png', '04 文献展柜无框玻璃近景', ''),
    ('dialog-04-field-folio.png', '04 田野图录（零溢出）', ''),
    ('dialog-04-network.png', '04 关系索引编辑式排版', ''),
    ('05-igniting-mid.png', '05 点亮中段仪式过程', ''),
    ('05-lit-clean.png', '05 全亮纯 3D 视图', ''),
    ('05-memorial-dialog.png', '05 纪念票弹窗', ''),
    ('05-farewell-colophon.png', '05 离场谢幕铭牌层', ''),
    ('axon-3d-cutaway.png', '全馆 3D 剖切轴测', ''),
    ('guide-route-map-dialog.png', '特展导览图弹窗', ''),
]
detail_html = ''.join(figure(f'{P}/{f}', t, n) for f, t, n in detail_imgs if os.path.exists(os.path.join(P, f)))

pub_imgs = [
    ('pub-ch04-1920.png', '公开版 04 主停点（线稿图版）', ''),
    ('pub-closeup-lineart-with-mats.png', '公开线稿图版与卡纸底注近景', ''),
    ('pub-ch02-1920.png', '公开版 02 字卡银幕', ''),
    ('pub-dialog-02-labor.png', '公开版 02 展签弹窗', ''),
    ('pub-Reading-top.png', '公开版脱敏读本', ''),
]
pub_html = ''.join(figure(f'{P}/{f}', t, n) for f, t, n in pub_imgs if os.path.exists(os.path.join(P, f)))

museum_imgs = [
    ('museum-00-arrival.png', '博物馆首页（无强制撕票）', ''),
    ('museum-01-access-mode.png', '访问方式选择（Phase 03 流程）', ''),
    ('museum-02-hall-visitor-no-ticket.png', '博物馆大厅（无票公共空间）', ''),
    ('museum-03-ga-blue-ticket.png', '常设馆藏蓝色 GA 门票', 'GENERAL ADMISSION · 无 SPECIAL/DEMO 字样'),
    ('museum-05-map-visitor.png', '共享导览地图 · Visitor', '单“您在此”标记 · 3 个目的地 · 无工程免责堆砌'),
    ('museum-06-iframe-al-ticket.png', '馆内特展专属红色 AL 门票', '进特展必经专属检票'),
    ('museum-07-inside-special-ch01-merged-bar.png', '馆内特展内底部单条融合栏', 'iframe 底栏与母馆底栏连续一体'),
    ('museum-09-my-visit-two-clean-passes.png', 'MY VISIT 干净双凭证', f'GA + AL 同号保存（撕票序列号一致：{cap.get("checks",{}).get("myVisitSerialMatches", "")}）'),
    ('museum-10-hr-map-with-curation-note.png', 'HR Mode 共享地图与策展导览索引', '同一地图源 · 附策展命题与权限说明'),
    ('museum-11-hr-entry-requires-al-ticket.png', 'HR 地图点入特展仍需 AL 红票', 'HR 不跳过检票'),
]
museum_html = ''.join(figure(f'{P}/{f}', t, n) for f, t, n in museum_imgs if os.path.exists(os.path.join(P, f)))

resp_imgs = []
for w, h in [(768,1024),(390,844),(320,800)]:
    for suf, label in [('ticket','专属门票'), ('ch00','00 序厅说明与手电'), ('ch03-C','03 选 C 后点亮按钮网格')]:
        f = f'vp-{w}x{h}-{suf}.png'
        if os.path.exists(os.path.join(P, f)):
            resp_imgs.append((f, f'{w}×{h} · {label}', '真实移动/触屏仿真运行截图'))
resp_html = ''.join(figure(f'{P}/{f}', t, n) for f, t, n in resp_imgs)
resp_rows = ''.join(f'<tr><td>{r["vp"]}</td><td class="ok">{r["overlap00"]}</td><td>{r["sw00"]}</td><td>{r["ticketFit"]["sw"] - r["ticketFit"]["iw"]}</td><td>{"通过" if r["cButtonsVisible"] else "未通过"}</td></tr>' for r in cap.get('responsive', []))

nogl_imgs = [
    ('nogl-internal-reading-top.png', '无 WebGL 内部读本顶部（标题分行、出口改向母馆）', ''),
    ('nogl-internal-ch04-sources-visible.png', '无 WebGL 内部读本：来源与权限默认可见', ''),
    ('nogl-public-reading-top.png', '无 WebGL 公开读本顶部', ''),
    ('nogl-public-ch04-sources-visible.png', '无 WebGL 公开读本（零受限图片）', ''),
]
nogl_html = ''.join(figure(f'{P}/{f}', t, n) for f, t, n in nogl_imgs if os.path.exists(os.path.join(P, f)))

video_defs = [
    ('visit-six-chapters.mp4', '完整六章参观录屏（独立入口）', '真鼠标撕红 AL 票 → 00 手电 → 连续沿动线行进段 → 六章关键交互（展签、时间对照、三态点亮与观察器、田野图录）→ 05 点亮仪式、纪念票与离场谢幕。'),
    ('museum-visitor-3-cycles.mp4', 'Visitor 连续 3 轮进出特展与重撕 AL 票', '含大厅入口与地图入口交替；每轮均重新出现红 AL 票、真实撕开入场、点亮莲花并返回大厅（无票）。'),
    ('museum-hr-map-3-cycles.mp4', 'HR Mode 地图连续 3 轮进出特展', 'HR 共享地图 → 点 SE → AL 检票撕开 → 进章节 → 母馆底栏回地图（无票、销毁旧 iframe）→ 再次进入重撕票，共 3 轮。'),
    ('mobile-touch-experience.mp4', '移动端触屏完整体验录屏', '390×844 触屏仿真：触屏揭票 → 画布拖动开手电转头 → 03 触屏选 C 并点亮 → 05 点亮仪式。'),
]
video_html = ''
for f, t, d in video_defs:
    p = os.path.join(P, 'videos', f)
    if os.path.exists(p):
        sz = os.path.getsize(p) / 1048576
        video_html += f'<div class="video-block"><h3>{html.escape(t)}</h3><video controls preload="metadata" src="{P}/videos/{f}"></video><p>{html.escape(d)}</p><p class="meta">文件：{P}/videos/{f} · {sz:.1f} MB · <a href="{P}/videos/{f}" download>下载 MP4</a></p></div>'

out_html = f'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">
<title>光的骨骼 · Phase 07 审查回流验收首页（内审专用）</title>
<style>
:root{{--paper:#f4f2ec;--card:#fbfaf6;--ink:#1d1e1b;--muted:#5d5f59;--rule:#cfcdc4;--red:#a63224;--blue:#1746ff}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--paper);color:var(--ink);font:15px/1.75 Arial,"Microsoft YaHei",sans-serif}}
a{{color:var(--red);text-underline-offset:3px}}
.wrap{{max-width:1560px;margin:0 auto;padding:0 36px 80px}}
.topbar{{border-bottom:3px solid var(--ink);padding:28px 0 22px;display:flex;justify-content:space-between;align-items:flex-start;gap:24px;flex-wrap:wrap}}
h1{{font-size:clamp(30px,3.4vw,52px);line-height:1.06;margin:8px 0 10px;letter-spacing:-.03em}}
h2{{font-size:26px;margin:0 0 8px;letter-spacing:-.02em}}
h3{{margin:0 0 8px;font-size:17px}}
.small{{font-size:12px;color:var(--muted)}}
.badge{{display:inline-block;padding:5px 10px;border:1px solid var(--red);color:var(--red);font-weight:700;font-size:12px;letter-spacing:.06em;background:#fff}}
nav.quick{{display:flex;flex-wrap:wrap;gap:8px 18px;padding:14px 0;border-bottom:1px solid var(--rule);position:sticky;top:0;background:var(--paper);z-index:10;font-size:13px}}
section{{margin-top:44px}}
.lead{{font-size:16px;max-width:76ch;color:#2c2d29}}
.metrics{{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:0;border:1px solid var(--rule);margin-top:20px;background:var(--card)}}
.metric{{padding:16px 18px;border-right:1px solid var(--rule);border-bottom:1px solid var(--rule)}}
.metric b{{display:block;font-size:26px;letter-spacing:-.03em;line-height:1.2}}
.metric span{{font-size:12px;color:var(--muted)}}
.ok{{color:#1d6b3c;font-weight:700}}.warn{{color:#a35b00;font-weight:700}}.bad{{color:var(--red);font-weight:700}}
table{{width:100%;border-collapse:collapse;font-size:13px;background:var(--card);margin-top:12px}}
th,td{{text-align:left;padding:9px 12px;border-bottom:1px solid var(--rule);vertical-align:top}}
th{{border-top:2px solid var(--ink);border-bottom:2px solid var(--ink);font-size:12px}}
.grid{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;margin-top:18px}}
figure{{margin:0;background:var(--card);border:1px solid var(--rule);padding:10px}}
figure img{{display:block;width:100%;height:auto;background:#161715}}
figcaption{{padding:10px 4px 2px;font-size:13px;line-height:1.5}}
figcaption b{{display:block;font-size:14px}}
figcaption span{{display:block;color:var(--muted);font-size:12px;margin-top:3px}}
.video-grid{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin-top:18px}}
.video-block{{background:var(--card);border:1px solid var(--rule);padding:14px}}
.video-block video{{display:block;width:100%;aspect-ratio:16/9;background:#111}}
.meta{{font-size:12px;color:var(--muted)}}
.note{{background:var(--card);border-left:3px solid var(--red);padding:14px 18px;margin:14px 0}}
.two-col{{display:grid;grid-template-columns:1fr 1fr;gap:24px}}
ul{{margin:8px 0;padding-left:20px}}li{{margin:4px 0}}
code{{font-family:monospace;background:#e9e7df;padding:1px 5px;font-size:12.5px}}
@media(max-width:900px){{.wrap{{padding:0 16px 50px}}.grid,.video-grid,.two-col{{grid-template-columns:1fr}}nav.quick{{position:static}}}}
</style></head><body><div class="wrap">
<header class="topbar">
 <div><span class="badge">内审专用 · INTERNAL REVIEW ONLY（含未授权公开田野资料链接，请勿外发内部版链接）</span>
 <h1>光的骨骼 <span style="font-weight:400">THE ANATOMY OF LIGHT</span></h1>
 <div class="small">PHASE 07 — MUSEOGRAPHY PRO · 独立专业审查后全面回流版 · 工作目录 AL_PHASE07_MUSEOGRAPHY_PRO</div></div>
 <div class="small" style="text-align:right">全部浏览器截图与录屏来自真实运行 Chrome（WebGL2 硬件渲染）<br>离线概念图仅作参考对照，绝不冒充网页实渲染</div>
</header>
<nav class="quick">
 <a href="index.html">特展独立入口 ↗</a><a href="museum/VISITOR.html">个人博物馆入口 ↗</a><a href="public/index.html">脱敏公开版 ↗</a><a href="Reading.html">内部策展读本 ↗</a><a href="Review.html">Phase 06 旧审查页 ↗</a>
 <span style="color:#999">|</span><a href="#videos">录屏</a><a href="#comparisons">前后对比</a><a href="#chapters">六章实渲染</a><a href="#details">材质与展陈细节</a><a href="#museum">母馆集成与双票</a><a href="#responsive">响应式</a><a href="#nogl">无 WebGL</a><a href="#reports">指标与报告</a>
</nav>

<section>
 <h2>验收概览（实测数据自动读入本页，非手填口号）</h2>
 <p class="lead">本版在 Codex 已验收的 Phase 06 主馆集成成果之上做独立 Phase 07 深化，初稿冻结后交由全新独立子智能体做了 46 项挑剔专业审查（P0 13 / P1 23 / P2 10），随后逐项完成回流修复。核心工程资产锁定项（<code>layout.json</code>、全部 <code>.glb</code>、<code>.blend</code>、<code>paper.js</code>、<code>lotus.js</code>、<code>lightGLSL</code>）与 P6 已验收备份逐字节一致；Codex 原目录与 <code>D:\\THE_ART_OF_BECOMING</code> 全程未覆盖。</p>
 <div class="metrics">
  <div class="metric"><b class="{"ok" if qa_total=="PASS" else "bad"}">{qa_total}（{qa_pass_n}/12）</b><span>qa-all 全量回归（含构建、净距、UI、桌面、手机、公开、P0 集成、权限、视觉、审查页、视频）</span></div>
  <div class="metric"><b>{clear.get('eye',{}).get('distance','—')} m / {round(clear.get('body',{}).get('distance',0),3)} m</b><span>动线眼点最小净距 / 身体最小净距（7 道门全部穿越）</span></div>
  <div class="metric"><b>{cold.get('releaseToHallVisibleMs','—')} ms</b><span>实测冷启动：撕票松手到 00 序厅可见（初稿审查实测为 9,667 ms）</span></div>
  <div class="metric"><b>{peel_motion.get('maxRafGapMs','—')} ms</b><span>动态巡检：真实拖拽撕票期间 rAF 最大间隔（rAF 帧间隔非纯 GPU 耗时）</span></div>
  <div class="metric"><b>{len(walk_dense.get('spikes',[]))} 处</b><span>121 点全路线帧间跳变尖峰（背景色集合 {html.escape(str(walk_dense.get('bgSet',[])))}）</span></div>
  <div class="metric"><b>{scale_info.get('fixedScale','—')}×</b><span>GPU 标定后固定渲染倍率（01 全场景 GPU 计时标定，全程固定不跳动）</span></div>
  <div class="metric"><b>{asset_manifest.get('lockIntegrity',{}).get('allAssetLocksMatch','—')}</b><span>模型 / Blender 源 / 田野照片哈希与 asset-lock 全部一致</span></div>
  <div class="metric"><b>{'通过' if fc.get('allCyclesPass') else '待确认'}</b><span>录屏内 Visitor / HR 各 3 轮真实进出与重撕 AL 票流程核验</span></div>
 </div>
</section>

<section id="videos">
 <h2>真实运行录屏（H.264 yuv420p MP4，均已做 ffmpeg 全片解码与浏览器逐段抽检）</h2>
 <p class="small">旧 Phase 06 录屏仍保留在 <a href="Review.html">Review.html</a> 内供纵向对照；以下为本轮回流后重新录制的真实操作视频。</p>
 <div class="video-grid">{video_html}</div>
 <p class="meta">录屏逐轮断言与解码报告：<a href="{P}/videos/verification.json">{P}/videos/verification.json</a>（Visitor 三轮 {html.escape(str(fc.get('visitorCycles',[])))}）</p>
</section>

<section id="comparisons">
 <h2>前后对比大图（点击任意图查看原尺寸）</h2>
 <div class="grid">{plate_html}</div>
</section>

<section id="chapters">
 <h2>六章实渲染截图（1920×1080）</h2>
 <p class="small">前六张为含完整展陈 UI 的真实页面截图；后六张为隐藏 HTML 层后的同一实时 3D 画面，便于审视建筑、材质与灯光本身。1440×900 版本位于 <code>{P}/ch00-1440.png</code> … <code>{P}/ch05-1440.png</code>。</p>
 <div class="grid">{ch_html}</div>
</section>

<section id="details">
 <h2>材料、构造、展陈设施与交互细节</h2>
 <div class="grid">{detail_html}</div>
</section>

<section>
 <h2>公开脱敏版（母馆主路径嵌入同源构建）</h2>
 <p class="small">公开版严格 19 文件白名单、15 个数据包、零受限田野照片与访谈原件；<code>public/index.html</code> 与 <code>museum/light/index.html</code> 逐字节一致。</p>
 <div class="grid">{pub_html}</div>
</section>

<section id="museum">
 <h2>个人数字博物馆集成、双票与导览地图</h2>
 <p class="small">本轮实测 AL 红票序列号与 MY VISIT 保存凭证一致；下载的 SVG 凭证可直接核对：<a href="{P}/my-visit-AL-credential.svg" target="_blank">my-visit-AL-credential.svg</a>（撕票时票面序列号 <code>{html.escape(str((cap.get("serials") or {{}}).get("alPeeled", "见 capture-report")))}</code>，MY VISIT 内序列号 <code>{html.escape(str((cap.get("serials") or {{}}).get("inMyVisit", [])))}</code>）。</p>
 <div class="grid">{museum_html}</div>
</section>

<section id="responsive">
 <h2>响应式与触屏布局实测</h2>
 <table><thead><tr><th>视口</th><th>00 底栏两两重叠面积(px²)</th><th>00 横向溢出(px)</th><th>票页横向溢出(px)</th><th>03 选 C 全部按钮在 aside 与屏内</th></tr></thead><tbody>{resp_rows}</tbody></table>
 <div class="grid">{resp_html}</div>
</section>

<section id="nogl">
 <h2>无 WebGL 降级读本（--disable-webgl 真实浏览器启动）</h2>
 <p class="small">进入 <code>index.html</code> 在无 WebGL 环境自动精确跳转 <code>Reading.html</code>（无 query）；标题中英分行、来源与权限默认展开（仅 SHA-256 折叠）、内部「返回展厅」改为可用的母馆导览入口根除死循环，公开版替换为诚实静态说明。</p>
 <div class="grid">{nogl_html}</div>
</section>

<section id="reports">
 <h2>性能、帧率与全量回归报告</h2>
 <div class="two-col">
  <div>
   <h3>qa-all 12 项回归</h3>
   <table><thead><tr><th>项目</th><th>结果</th><th>耗时</th><th>日志</th></tr></thead><tbody>{qa_rows}</tbody></table>
  </div>
  <div>
   <h3>分章连续 play 行进 rAF 帧间隔（1920×1080，标定倍率 {scale_info.get('fixedScale','—')}）</h3>
   <table><thead><tr><th>章</th><th>P50</th><th>P95</th><th>P99</th><th>平均 fps</th><th>停点主通道 calls</th><th>三角形数</th></tr></thead><tbody>{perf_rows}</tbody></table>
   <p class="small">说明：rAF 为帧墙钟间隔（含浏览器调度与合成），不等同纯 GPU 执行时间；三角形数含灯彩高精度 V2Fun 网格，draw calls 已按房间单元合批并邻接剔除。回访 01 耗时实测 {html.escape(str(perf.get('revisit',{}).get('chapter01ReentryJumpMs',[])))} ms（初稿审查实测 1411 ms）。</p>
  </div>
 </div>

 <div class="note">
  <h3>诚实声明：剩余不足与尚未验证项（验收前请阅读）</h3>
  <ul>
   <li><b>未在真实手机 / 平板硬件实测</b>：所有移动端测试为桌面 Chrome 的移动视口 + CDP 触屏事件仿真（<code>isMobile:true, hasTouch:true</code>），未在实体 iOS Safari / Android Chrome 真机跑帧率与触屏手感。</li>
   <li><b>核显固定渲染倍率与锐度</b>：本机 Radeon 610M 核显在 1920×1080 下 GPU 标定倍率约为 {scale_info.get('fixedScale','—')}（3D 画布内部缓冲略小于 CSS 像素再经浏览器上采样，HTML 展签仍原生锐利）。未在独立显卡上测 <code>fixedScale=1.0</code> 原生分辨率实机帧率。</li>
   <li><b>V2Fun 锁定高面数网格</b>：按工程保护约定 <code>assets/*.glb</code> 哈希冻结未减面，主厅/鱼模型三角形总量仍高于理想目标；帧率通过合批、邻接剔除、固定标定倍率与光源纪律达成，后续若要原生 1.0 分辨率建议走已登记的 LOD/替换接口。</li>
   <li><b>V2Fun 模型内部贴面</b>：冻结 GLB 内部个别面片自身间距极小（如花瓣微叠层，同源同材质），在射线共面扫描中偶被 <code>&lt;4mm</code> 几何阈值记录，非建筑壳体共面闪烁；建筑门套/墙顶/岛台/封口共面在抽检点已清零。</li>
   <li><b>真实素材缺口仍在</b>：02 真实工艺正片、双机位记录、口述史原声回听、部分田野照片公开授权与小组最终对外署名均未完成——全部以诚实文字/字卡/几何线稿占位并标状态，<b>没有伪造访谈、传承人口述、工艺视频或研究档案</b>。</li>
   <li><b>无 WebGL 降级形态</b>：无 WebGL 时进入完整六章图文读本（含全部策展条目、默认可见来源权限与母馆地图出口），不是 3D 静帧展厅；3D 画面本身在无 WebGL 下不渲染。</li>
   <li><b>有意不采纳的审查建议（附硬合同证据）</b>：① 点 VISITOR MODE 直达大厅（与 Phase 03 指定流程及 <code>ui-polish</code>/<code>p0-integration</code> 的「选择访问方式」断言冲突）；② 以二进制 <code>.glb.gz</code> 替换 15 个 <code>data/*.js</code>（与公开 19 文件白名单及数据包断言冲突）；③ 动态弹性分辨率缩放（避免停步画面锐度呼吸）；④ 未经小组确认编造或删除署名事实。详见 <a href="docs/phase07-independent-review-disposition.md">46 项逐项处置表</a>。</li>
  </ul>
 </div>

 <h3>完整文档与数据索引</h3>
 <ul>
  <li><a href="docs/phase07-reference-and-audit.md">phase07-reference-and-audit.md</a>（审查前 Stage A/B 基线审计、参考研究与根因优先级） · <a href="docs/phase07-design-decisions.md">设计决策记录</a> · <a href="docs/phase07-chapter-matrix.md">六章体验矩阵</a></li>
  <li><a href="docs/phase07-change-log.md">phase07-change-log.md</a>（变更日志） · <a href="docs/phase07-validation.md">最终验收记录</a> · <a href="docs/phase07-performance-report.md">性能报告</a> · <a href="docs/phase07-pending-content.md">待补真实素材与授权缺口</a></li>
  <li><a href="docs/phase07-independent-review-report.md">独立审查原始报告（46 项全文）</a> · <a href="docs/phase07-independent-review-disposition.md">46 项逐项处置与证据表</a> · <a href="docs/phase07-recheck-report.md">修复后独立复检报告</a></li>
  <li><a href="content/asset-manifest.json">content/asset-manifest.json（素材来源/授权/核验/AI 说明/包围盒/替换接口清单）</a> · <a href="Registry.json">Registry.json</a> · <a href="docs/asset-lock.json">docs/asset-lock.json</a></li>
  <li><a href="proof/clearance.json">路线净距 JSON</a> · <a href="proof/p7-motion/motion-review.json">动态巡检 JSON</a> · <a href="{P}/performance-final.json">性能实测 JSON</a> · <a href="{P}/capture-report.json">最终截图与响应式实测 JSON</a> · <a href="proof/phase07-group-share-verification.json">组员免安装内测包验证 JSON</a></li>
 </ul>
</section>
</div></body></html>'''

out_p = os.path.join(ROOT, 'Review-Phase07.html')
open(out_p, 'w', encoding='utf-8', newline='\n').write(out_html)
print('Review-Phase07.html written:', len(out_html), 'bytes')
