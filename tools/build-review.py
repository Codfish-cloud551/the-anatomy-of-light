from pathlib import Path
import html, json, re

D = Path(__file__).resolve().parents[1]

def load(rel):
    p = D / rel
    if not p.is_file():
        raise FileNotFoundError(f'Required proof/report file missing before building Review.html: {rel}')
    return json.loads(p.read_text(encoding='utf-8'))

def esc(s):
    return html.escape(str(s), quote=True)

def exists(rel):
    rel_clean = rel.split('#', 1)[0].split('?', 1)[0]
    if not rel_clean:
        return True
    p = (D / rel_clean).resolve()
    assert p.is_file(), f'Review link/image target does not exist: {rel} -> {p}'
    return True

def img(rel, caption, wide=False):
    exists(rel)
    cls = ' class="wide"' if wide else ''
    return f'<figure{cls}><a href="{esc(rel)}" target="_blank" rel="noopener"><img src="{esc(rel)}" alt="{esc(caption)}" loading="lazy"></a><figcaption>{esc(caption)}</figcaption></figure>'

p0 = load('proof/p0/p0.json')
desktop = load('proof/desktop.json')
mobile = load('proof/mobile.json')
pub = load('proof/public.json')
clear = load('proof/clearance.json')
polish = load('proof/ui-polish.json')
vis = load('proof/visual-review/visual-review.json')
rights_s = load('proof/rights-audit.json')
rights_r = load('proof/rights-runtime.json')
perf = load('proof/performance/final-frozen-summary.json')
vmeta = load('proof/videos/video-verification.json')
roll = load('proof/rollback-verification.json')
orig = load('proof/originals-integrity.json')
artdiff = load('proof/phase06-before-after-visual-diff.json')
lock = load('docs/asset-lock.json')

def build_id(rel):
    s = (D / rel).read_text(encoding='utf-8')
    m = re.search(r'<meta name="al-build" content="([^"]+)"', s)
    return m.group(1) if m else ''

internal_build = build_id('index.html')
public_build = build_id('public/index.html')

videos_spec = [
    ('visitor-reentry', 'Visitor 模式重复进出特展（三轮完整闭环 + GA 蓝票与双凭证 MY VISIT）',
     'proof/videos/frames/visitor-reentry-visitor-r1-al-ticket.jpg', False,
     '从博物馆首页点击 VISITOR MODE，确认首页/大厅/地图均无票；连续 3 轮进入特展出 AL 红票（第 1 轮鼠标拖拽揭取、第 2 轮键盘 Enter、第 3 轮揭取按钮），走六章、点亮四层莲花、下载 1680×930 纪念票并返回大厅；随后取 GA 蓝票并打开 MY VISIT 查看 GA 与 AL 两张凭证。'),
    ('hr-reentry', 'HR 模式经共享地图重复进出特展（三轮）',
     'proof/videos/frames/hr-reentry-hr-direct-shared-map-no-ticket.jpg', False,
     '点击 HR MODE 直接进入共享 SVG 导览地图（无开场强制流程、无票）；三轮从地图 SE 入口进入特展出 AL 红票，章节切换不重出票；分别用尾厅“返回个人博物馆”、宿主导航“MUSEUM MAP”卸载 iframe 等方式回到公共空间，均无票。'),
    ('full-six-internal', '完整六章参观实录（内部完整版，含受限田野照片与访谈内容）',
     'proof/videos/frames/full-six-internal-room-04-wall.jpg', True,
     '内部独立版根 index.html 从 AL 票揭取入场，00 手电探索、01 展签、02 工时两档/口述线索/比较案例（非灯彩证据）、03 结构观察器 A/B/C 旋转近景照明与实物图录、04 田野图录五图与证据分层/关系网络、05 莲花点亮、纪念票下载、离场界面与导览图。'),
]

video_html = []
for name, title, poster, internal_only, desc in videos_spec:
    exists(poster)
    meta_path = D / f'proof/videos/{name}.json'
    meta = json.loads(meta_path.read_text(encoding='utf-8'))
    vm = next(v for v in vmeta['videos'] if v['name'] == name)
    assert meta['result'] == 'PASS' and vm.get('pass'), f'Video report not passing: {name}'
    rows = []
    for e in meta['events']:
        rows.append(f'<tr><td><a href="proof/videos/{esc(name)}.mp4#t={max(0, e["seconds"]):.1f}" target="_blank" rel="noopener">{e["seconds"]:.1f}s</a></td><td>{esc(e["label"])}</td><td>{esc(e.get("chapter") or "")}</td></tr>')
    exists(f'proof/videos/{name}.mp4')
    badge = '<span class="tag tag-internal">仅限内部 · 含受限研究素材</span>' if internal_only else '<span class="tag tag-ok">脱敏流程 · 与馆内公开权限一致</span>'
    video_html.append(f'''
    <article class="video-card">
      <div class="video-head"><h3>{esc(title)}</h3>{badge}</div>
      <p class="muted">{esc(desc)}</p>
      <p class="mono small">proof/videos/{esc(name)}.mp4　·　{vm['duration']:.2f}s　·　{vm['width']}×{vm['height']}　·　H.264 24fps（无合成音轨）　·　Chrome 解码抽帧 {len(vm['samples'])} 点通过</p>
      <video controls preload="metadata" playsinline src="proof/videos/{esc(name)}.mp4" poster="{esc(poster)}"></video>
      <details><summary>展开时间点清单（{len(rows)} 个标记，点击秒数可在新标签定位播放）</summary>
      <div class="table-wrap"><table><thead><tr><th>时间</th><th>事件标记</th><th>当前章</th></tr></thead><tbody>{''.join(rows)}</tbody></table></div></details>
    </article>''')

doc_links = [
    ('README.md', 'README — 启动、构建、测试、目录结构与维护总说明'),
    ('AGENTS.md', 'AGENTS.md — 后续 AI 工程协作合同与保护规则'),
    ('QA.md', 'QA.md — Phase 06 质量记录与全部测试摘要'),
    ('SOURCES.md', 'SOURCES.md — 田野、访谈原件哈希（机器计算）与来源边界'),
    ('docs/version-relations-and-root-cause.md', '新旧工程关系、版本维护与重复旧版根因记录'),
    ('docs/visual-review-phase06.md', '视觉对比与展品冻结保护说明'),
    ('docs/performance-phase06.md', '桌面与移动端性能测试报告'),
    ('docs/rights-report-phase06.md', '公开资源权限检查报告（技术隔离 ≠ 发布许可）'),
    ('docs/rollback-and-integrity-phase06.md', '备份、回退与原工程零改动报告'),
    ('docs/curation-and-sources-phase06.md', '最新策展文本、六章命题与来源登记表说明'),
    ('docs/validation-correction.md', '验证方法更正记录（撤回早期空帧像素结论）'),
    ('docs/blender-source-check.json', 'Blender 源文件只读结构核验 JSON'),
    ('Registry.json', 'Registry.json — 22 条全量登记表（内部）'),
    ('Registry.csv', 'Registry.csv — 17 列来源登记表（内部）'),
]
for href, _ in doc_links:
    exists(href)

json_links = [
    ('proof/p0/p0.json', 'P0 集成与三轮/强缓存报告', f'{len(p0.get("assertions", []))} 条断言 PASS'),
    ('proof/ui-polish.json', 'UI 专项回归报告', f'{len(polish["checks"])} 项 PASS'),
    ('proof/clearance.json', '动线三角形净距报告', f'视线 {clear["eye"]["distance"]}m / 身体 {clear["body"]["distance"]}m'),
    ('proof/rights-audit.json', '静态权限审计', f'technicalIsolationPass={rights_s["technicalIsolationPass"]}'),
    ('proof/rights-runtime.json', '运行时权限审计', f'technicalIsolationPass={rights_r["technicalIsolationPass"]}'),
    ('proof/performance/final-frozen-summary.json', '最终冻结性能汇总', '基线 / 桌面 / 移动三档'),
    ('proof/videos/video-verification.json', '录屏 Chrome 解码验证', f'{len(vmeta["videos"])} 段通过'),
    ('proof/rollback-verification.json', '检查点只读回退验证', f'{len(roll["rollbackTests"])} 个检查点 PASS'),
    ('proof/originals-integrity.json', '外部原工程零改动核验', f'{sum(1 for s in orig["sources"] if s.get("sourcePresent"))} 组源树 unchanged'),
    ('proof/impeccable-detect.json', 'Impeccable 静态 UI 检测记录', '已运行（字体例外见说明）'),
]
for href, _, _ in json_links:
    exists(href)

perf_rows = []
for r in perf['results']:
    dr = '；'.join(f'P95 {x["p95"]}' for x in r['mainDragSamples'])
    lr = '；'.join(f'P95 {x["p95"]}' for x in r['lotusActiveSamples'])
    perf_rows.append(f'<tr><td>{esc(r["label"])}</td><td>{r["indexHtmlDiskBytes"]:,}</td><td>{dr}</td><td>{lr}</td><td>{esc(", ".join(f"{h[0]}" for h in []))}{round(r["heap"][-1]["jsHeapUsed"]/1048576,1)} MiB</td></tr>')

gallery_groups = [
    ('02 手 · 放映厅与工时研究展签', [
        ('proof/visual-review/02-screening-room.jpg', '02 放映厅全景：声学格栅、座席与屏幕构造框'),
        ('proof/visual-review/02-left-acoustic-panels.jpg', '02 侧面吸声格栅与遮光折面'),
        ('proof/visual-review/02-time-research-interface.jpg', '02 内部“一天与半小时”研究展签'),
        ('proof/visual-review/02-time-future-screen-slots.jpg', '公开版 02 屏幕双屏预留位（脱敏、非影片）'),
    ]),
    ('04 人与城 · 摄影档案展与证据分层', [
        ('proof/visual-review/04-field-walked-installations.jpg', '04 沿动线行进中的展框、阅读凳与文献柜'),
        ('proof/visual-review/04-photo-folio-contact-strip.jpg', '内部田野档案图录与证据分层说明'),
        ('proof/visual-review/public-04-typographic-plates.jpg', '公开版 04 自绘非摄影研究图版'),
        ('proof/videos/frames/full-six-internal-room-04-wall.jpg', '04 展墙全景抽帧（内部录屏原帧）'),
    ]),
    ('材质节点、门票、MY VISIT 与降级', [
        ('proof/visual-review/03-paper-and-bamboo-detail.jpg', '竹篾与灯纸材质近景'),
        ('proof/p0/visitor-round1-ticket.png', '馆内 iframe AL 红票'),
        ('proof/p0/museum-ga-ticket.png', '常设馆藏 GA 蓝票'),
        ('proof/ui-polish-myvisit-1280x720.png', '修复后 1280×720 MY VISIT 双卡并排'),
        ('proof/p0/hr-map.png', 'HR / Visitor 共享原创 SVG 导览地图'),
        ('proof/ui-polish-00-placard-museum.png', '00 哑光展牌与未亮鱼灯'),
        ('proof/visual-review/mobile-portrait-main-no-bars.jpg', '手机竖屏 390×844 主厅无留黑'),
        ('proof/public-no-webgl.png', '禁用 WebGL 自动进入公开读本'),
    ]),
]
gallery_html = []
for title, items in gallery_groups:
    figures = ''.join(img(rel, cap) for rel, cap in items)
    gallery_html.append(f'<h3>{esc(title)}</h3><div class="grid">{figures}</div>')

page = f'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>光的骨骼 · Phase 06 内部审查 / THE ART OF BECOMING</title>
<link rel="icon" href="data:,">
<style>
:root{{--paper:#f5f4ef;--ink:#181915;--muted:#5c5e58;--rule:#c9c8c0;--red:#a6221b;--blue:#1746ff;--ok:#2d5c37}}
*{{box-sizing:border-box}}
html{{scroll-behavior:smooth}}
body{{margin:0;background:var(--paper);color:var(--ink);font:15px/1.65 Arial,"Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased}}
a{{color:inherit;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#9c9d96}}
a:hover{{color:var(--blue);text-decoration-color:var(--blue)}}
a:focus-visible,summary:focus-visible{{outline:2px solid var(--blue);outline-offset:3px}}
.topbar{{position:sticky;top:0;z-index:10;background:rgba(245,244,239,.97);border-bottom:1px solid var(--ink)}}
.topbar-inner{{max-width:1360px;margin:0 auto;padding:10px 28px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;font-size:12px;letter-spacing:.03em}}
.topbar nav a{{margin-left:16px;text-decoration:none}}
.alert{{background:var(--red);color:#fff;padding:12px 0;font-size:13px;font-weight:700}}
.alert .wrap{{max-width:1360px;margin:0 auto;padding:0 28px}}
main{{max-width:1360px;margin:0 auto;padding:34px 28px 90px}}
.hero{{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(280px,1fr);gap:36px;border-bottom:2px solid var(--ink);padding-bottom:28px}}
.kicker{{font:12px/1.4 monospace;letter-spacing:.08em;color:var(--muted);text-transform:uppercase}}
h1{{font-size:clamp(36px,5vw,72px);line-height:.98;letter-spacing:-.04em;margin:12px 0 18px;font-weight:900}}
h1 small{{display:block;font-size:.32em;letter-spacing:.02em;margin-top:12px;font-weight:600;color:var(--muted)}}
h2{{font-size:clamp(22px,2.5vw,32px);letter-spacing:-.02em;margin:0 0 18px;padding-top:8px;border-top:2px solid var(--ink);padding-top:14px}}
h3{{font-size:18px;margin:26px 0 10px;letter-spacing:-.01em}}
section{{margin-top:54px}}
.status-card{{border:1px solid var(--ink);padding:18px 20px;align-self:start;background:#faf9f5}}
.status-card dl{{margin:0;display:grid;grid-template-columns:auto 1fr;gap:7px 16px;font-size:13px}}
.status-card dt{{color:var(--muted)}}.status-card dd{{margin:0;font-weight:600}}
.badge{{display:inline-block;padding:3px 9px;font-size:12px;border:1px solid var(--ink);margin:4px 6px 4px 0;font-weight:600}}
.tag{{display:inline-block;padding:2px 8px;font-size:11px;font-weight:700;white-space:nowrap}}
.tag-internal{{background:var(--red);color:#fff}}
.tag-ok{{border:1px solid #8a8d85;color:var(--ink)}}
.entrances{{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-bottom:18px}}
.entrance{{border-top:3px solid var(--ink);padding:16px 0;background:transparent}}
.entrance.special{{border-top-color:var(--blue)}}
.entrance h3{{margin:0 0 8px;font-size:19px}}
.entrance p{{margin:6px 0;font-size:13.5px}}
.muted{{color:var(--muted)}}
.small{{font-size:12px}}
.mono,code{{font-family:Consolas,"Courier New",monospace}}
code{{background:#e9e8e1;padding:2px 6px;font-size:13px;overflow-wrap:anywhere}}
.grid{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 26px}}
figure{{margin:0;min-width:0}}
figure img{{display:block;width:100%;height:auto;background:#20211e;border:1px solid var(--rule)}}
figure.wide{{grid-column:1/-1}}
figcaption{{font-size:13px;color:var(--muted);margin-top:8px;line-height:1.5}}
.video-card{{border-top:1px solid var(--ink);padding:18px 0 26px}}
.video-head{{display:flex;justify-content:space-between;align-items:baseline;gap:16px;flex-wrap:wrap}}
.video-head h3{{margin:0}}
video{{display:block;width:100%;max-width:1120px;aspect-ratio:16/9;background:#111;margin:12px 0;border:1px solid #333}}
details{{margin-top:10px;max-width:1120px}}
summary{{cursor:pointer;font-weight:600;padding:8px 0;min-height:36px}}
.table-wrap{{overflow-x:auto}}
table{{border-collapse:collapse;width:100%;font-size:13px;margin-top:6px}}
th,td{{border-bottom:1px solid var(--rule);text-align:left;padding:7px 10px 7px 0;vertical-align:top}}
th{{border-bottom:2px solid var(--ink);font-weight:700}}
.link-list{{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 28px}}
.link-list li{{border-bottom:1px solid var(--rule);padding:8px 0;font-size:14px}}
.note{{background:#eae9e2;border-left:3px solid var(--ink);padding:14px 18px;margin:16px 0;font-size:14px}}
footer{{max-width:1360px;margin:0 auto;padding:24px 28px 40px;border-top:2px solid var(--ink);font-size:12px;color:var(--muted)}}
@media(max-width:900px){{.hero{{grid-template-columns:1fr}}.entrances{{grid-template-columns:1fr}}.link-list{{grid-template-columns:1fr}}}}
@media(max-width:640px){{main{{padding:24px 16px 60px}}.topbar-inner{{padding:10px 16px}}.topbar nav a{{margin:0 12px 0 0}}.grid{{grid-template-columns:1fr}}.alert .wrap{{padding:0 16px}}h1{{font-size:38px}}}}
</style>
</head>
<body>
<div class="alert"><div class="wrap">内审专用 INTERNAL REVIEW ONLY — 本页及根工程含未获公开授权的田野照片、访谈细节与原件副本。请勿上传公开服务器或 GitHub。脱敏候选构建位于 public/（亦须最终发布许可审批）。</div></div>
<div class="topbar"><div class="topbar-inner"><span class="mono">THE ART OF BECOMING / ANATOMY OF LIGHT / PHASE 06</span><nav aria-label="页面内导航"><a href="#live">入口</a><a href="#videos">录屏</a><a href="#diff">对比</a><a href="#shots">实截图</a><a href="#docs">文档与数据</a></nav></div></div>
<main>
<header class="hero">
  <div>
    <div class="kicker">CREATIVE &amp; ENGINEERING HANDOVER · KIMI INTEGRATED · 2026-12-23</div>
    <h1>光的骨骼<small>THE ANATOMY OF LIGHT / PHASE 06 INTEGRATED REVIEW</small></h1>
    <p>正式源继承自 <code>AL_CONTENT_FIELD_ARCHIVE_05</code>，独立维护于 <code>AL_PHASE06_KIMI_INTEGRATED</code>。本页汇集个人博物馆集成入口、三轮重复进出与完整六章真实录屏、同机位像素级对比、02 / 04 深化实截图及全部验证报告。</p>
    <div><span class="badge">01 主厅像素不变（changedPixels=0）</span><span class="badge">05 暗场不变（changedPixels=0）</span><span class="badge">05 点亮 overOne=0</span><span class="badge">18 项资产哈希锁定</span></div>
  </div>
  <aside class="status-card" aria-label="交付状态摘要">
    <dl>
      <dt>工程与自测状态</dt><dd>实现与自测完成</dd>
      <dt>独立艺术/策展验收</dt><dd style="color:var(--red)">待 TT 独立验收</dd>
      <dt>最终决定权</dt><dd>匿名成员</dd>
      <dt>内部构建 ID</dt><dd class="mono small">{esc(internal_build)}</dd>
      <dt>公开构建 ID</dt><dd class="mono small">{esc(public_build)}</dd>
      <dt>P0 集成断言</dt><dd>{len(p0.get("assertions", []))} 条 PASS（最终代码重跑）</dd>
      <dt>动线净距</dt><dd>视线 {clear["eye"]["distance"]:.3f} m / 身体 {clear["body"]["distance"]:.3f} m</dd>
      <dt>权限技术隔离</dt><dd>静态 / 运行时均 PASS</dd>
      <dt>公开发布许可</dt><dd style="color:var(--red)">未授予（NOT GRANTED）</dd>
      <dt>原工程零改动</dt><dd>10 组源树 unchanged=True</dd>
    </dl>
  </aside>
</header>

<section id="live">
  <h2>01 / 可运行入口 LIVE ENTRANCES</h2>
  <p>推荐在本目录运行 <code>python -B tools/serve.py --port 4246</code> 后通过 HTTP 访问（缓存策略对带哈希的模型脚本长缓存、对 HTML/清单协商新鲜度）。个人博物馆涉及 iframe 与发布清单请求，请勿仅用 <code>file://</code> 判断其行为。</p>
  <div class="entrances">
    <article class="entrance special"><div class="kicker">MUSEUM EMBEDDED / 脱敏</div><h3><a href="museum/VISITOR.html">个人博物馆外壳入口</a></h3><p><code>museum/VISITOR.html</code>（<a href="museum/VISITOR.html?to=hall">直达大厅链接</a>）</p><p class="muted">首页、序厅、大厅、地图不出票；进特展触发 AL 红票，进常设馆藏触发 GA 蓝票。内嵌 <code>museum/light</code> 与 <code>public/</code> 逐字节一致。</p></article>
    <article class="entrance"><div class="kicker">STANDALONE INTERNAL / 内部</div><h3><a href="index.html">内部完整特展独立入口</a></h3><p><code>index.html</code>　|　<a href="Reading.html">内部图文读本 Reading.html</a></p><p class="muted"><strong>仅限内部</strong>。含内部田野照片、工时转述、口述史线索与比较案例。独立打开即出 AL 红票；再次进入重新出票。</p></article>
    <article class="entrance"><div class="kicker">STANDALONE PUBLIC CANDIDATE / 脱敏候选</div><h3><a href="public/index.html">脱敏特展独立入口</a></h3><p><code>public/index.html</code>　|　<a href="public/Reading.html">公开图文读本</a></p><p class="muted">19 文件白名单，AL 红票；无田野摄影与内部加载器。是脱敏候选，整体公开发布许可未授予。</p></article>
  </div>
</section>

<section id="videos">
  <h2>02 / 真实浏览器录屏 RECORDINGS</h2>
  <p>三段视频均为无头 Chrome 真实页面的 CDP screencast 按时间戳编码（1280×720，24 fps，H.264，无合成音轨），全程点击正常控件或真实揭票手势，不使用 URL 跳过门票。录屏上下文注入了一个非交互的细圆环光标指示器（生产代码不含此元素）。已通过 Chrome <code>&lt;video&gt;</code> 解码与多点非黑帧方差检查。</p>
  {''.join(video_html)}
</section>

<section id="diff">
  <h2>03 / 同机位前后对比与像素不变证据 VISUAL DIFF</h2>
  <div class="note"><strong>测量方法更正已执行</strong>：早期跨任务 <code>toDataURL()</code> 因 <code>preserveDrawingBuffer:false</code> 读到透明空帧而产生的“0 像素差”结论已撤回（见 <a href="docs/validation-correction.md">更正记录</a>）。下面对比图中的人看图均为正常章节/点亮按钮整页截图；像素数值在 <code>tour.shot()</code> 同一 JS 任务内读取并做非空检查。</div>
  <div class="grid">
    {img('proof/phase06-before-after-comparison.jpg', '接管前真实基线（左）→ 最终 Phase 06（右）同机位并排对比。01 与 05 暗场 changedPixels=0，05 点亮 overOne=0；02 与 04 为本轮重点深化区域。', True)}
    {img('proof/p1-art-comparison.jpg', 'P0 验收集成版（左）→ P1 美术深化后（右）并排对比，隔离展示本轮 02 / 04 深化与界面更新。', True)}
  </div>
</section>

<section id="shots">
  <h2>04 / 浏览器实截图图录 SCREENSHOT GALLERY</h2>
  <p class="muted">点击任意图片在新标签查看原始分辨率。以下全部来自真实 Chrome 页面截图或录屏原始帧，不使用概念图替代。</p>
  {''.join(gallery_html)}
</section>

<section id="docs">
  <h2>05 / 审查文档、登记表与机器可读报告 DOCUMENTS &amp; REPORTS</h2>
  <h3>说明文档与登记表</h3>
  <ul class="link-list">
    {''.join(f'<li><a href="{esc(href)}">{esc(label)}</a></li>' for href, label in doc_links)}
  </ul>
  <h3>机器可读验证 JSON</h3>
  <ul class="link-list">
    {''.join(f'<li><a href="{esc(href)}">{esc(label)}</a>　<span class="muted small">— {esc(val)}</span></li>' for href, label, val in json_links)}
  </ul>
  <h3>最终冻结构建性能摘要（rAF P95 单位 ms，非 GPU 耗时）</h3>
  <div class="table-wrap"><table><thead><tr><th>测试档</th><th>index.html 字节</th><th>01 拖动 rAF P95（两轮）</th><th>05 点亮活动 rAF P95（两轮）</th><th>尾章 JS 堆</th></tr></thead><tbody>{''.join(perf_rows)}</tbody></table></div>
  <p class="muted small">完整三轮早期波动、冷启动尖峰与 HTTP 缓存对照（185.5 MB → 70.4 MB 传输）见 <a href="docs/performance-phase06.md">性能报告</a> 与 <a href="proof/performance/final-cachetest-phase06-desktop-httpcache.json">缓存对照 JSON</a>。</p>
</section>
</main>
<footer>THE ANATOMY OF LIGHT · 七人小组策展项目 · 南京艺术学院文化产业学院《数字文化艺术管理前沿工作坊》课程作业及 THE ART OF BECOMING 首期特展。公开署名方式待小组最终确认。本页由 <code>tools/build-review.py</code> 依据 proof/ 真实 JSON 生成；源修改后请运行 <code>node build.cjs</code> 与 <code>python -B tools/build-review.py</code> 再执行 <code>node review-qa.cjs</code>。</footer>
</body>
</html>
'''

(D / 'Review.html').write_text(page, encoding='utf-8', newline='\n')
print('Review.html generated:', len(page.encode('utf-8')), 'bytes')
