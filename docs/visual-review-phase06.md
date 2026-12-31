# Phase 06 视觉对比、展品保护与美术自评说明

状态：**实现与工程自测完成，待 TT 独立验收**。本文所有浏览器截图与像素比较均来自真实运行页面，不以 Blender 离线渲染或概念图冒充网页效果；本轮未新增 Blender 离线基准渲染（模型与安装冻结，重点为展陈设施深化与集成）。

## 1. 测量方法更正（诚实记录）

早期 `capture-six` 在 `tour.shot()` 后额外等待 250 ms，跨任务调用 `toDataURL()`，而渲染器 `preserveDrawingBuffer` 为 `false`，读回的是已被清空的透明帧，导致一度得出“前后 0 像素差”的错误结论。该结论与对应旧 JSON 已撤回删除，更正记录见 `docs/validation-correction.md`。

现行 `tools/capture-six.cjs` 双轨采集：

1. **人工看图对比图 `ui-*.jpg`**：只点击正常章节按钮 `#chapter button` 与“点亮一盏灯”按钮，整页 Playwright 合成器截图，不做隐藏跳转。
2. **纯场景像素 `canvas-*.png`**：沿用项目自带 `tour.shot(k)` 固定机位 API，在**同一个 JS 任务内**紧接 `canvas.toDataURL()`，并用 `PNG.sync.read` 解码强制断言尺寸 1600×900、无透明像素（alpha > 250）、RGB 极差 > 30。任何一张空帧直接抛错终止。

对比脚本 `tools/compare_visual.py` 在断言非空后再计算逐像素差，并交叉检查：

- `docs/asset-lock.json` 中 18 个模型/原图/Blender/布局文件 SHA-256 全部不变（`assetLockMismatches: []`）。
- `exhibits.js` 中 01、03、05 的安装代码段（`if(i===1){` 至 `if(i===5){`、`if(i===3){` 至 `export const groups` 等边界切分）与接管前基线 `AL_CONTENT_FIELD_ARCHIVE_05` 逐字一致（`protectedCodeSegments` 全为 `true`）。

## 2. 有效同机位像素对比结果

两组对比均在最终冻结代码上重新生成（`proof/p1-art-visual-diff.json` 与 `proof/phase06-before-after-visual-diff.json` 数值一致，`invariantsPass: true, strictCanvasPass: true`）：

- **P0→P1 深化对照**：`p0-six`（`checkpoint-p0-verified` 恢复重建后采集）→ `p1-six`（最终 Phase 06 采集），回答“P0 集成完成后做 P1 美术深化改了多少”。
- **接管前基线→最终 Phase 06**：`baseline-proof/real-six`（接管前未改源码副本 `AL_PHASE06_AUDIT_CANDIDATE` 以同一正确方法采集）→ `p1-six`，回答“从接管前到交付变了多少”。

| 场景（1600×900 纯 WebGL 帧） | 变化像素数（P0→P1 与基线→最终一致） | 超 1 色阶像素 | 判读 |
|---|---:|---:|---|
| 00 未亮（固定机位） | 37,744 | —（见 JSON 明细） | 00 轮廓光与展牌区域存在预期微调；主灯骨架安装未改。 |
| 01 骨（主厅核心母版） | **0** | **0** | **完全一致**：1,440,000 像素无一变化。 |
| 02 手 | 487,397 | 见 JSON | 本轮重点深化区：吸声格栅/遮光折面、座席、屏幕构造框与新屏幕内容。 |
| 03 形 | 13,646 | 见 JSON | 变化框 `overOneBounds` 位于远处门洞后的 04 相邻展厅背景区域；03 主灯模型与三态安装未变。 |
| 04 人与城 | 1,371,262 | 见 JSON | 本轮重点深化区：三块倾角展墙、五组独立展框、阅读凳、玻璃展柜、洗墙与顶棚关系。 |
| 05 光（暗场） | **0** | **0** | **完全一致**。 |
| 05 光（点亮终态） | 3 | **0**（`overOnePixel=0`） | 仅 3 个像素发生 1 色阶抗锯齿微差，肉眼无差，通过严格 `overOnePixel===0` 断言。 |

并排对比图（左列修改前、右列 Phase 06）：
- [基线→Phase 06 总对比图](../proof/phase06-before-after-comparison.jpg)（数据源 `phase06-before-after-visual-diff.json`）
- [P0→P1 深化对比图](../proof/p1-art-comparison.jpg)（数据源 `p1-art-visual-diff.json`）

独立旁证 `frozen-qa.cjs`（`proof/frozen.json`，与更早的 `AL_LIGHT_05_HERO` 在 1600×900 新鲜重绘对比）：01 `master` 新鲜前后仅 12 像素微差（meanAbsoluteRGBA 0.000076），05 `dark` 20 像素、`lit` 30 像素（抗锯齿级），且 `Errors: []`。

## 3. 六章同机位与细节实截图索引（均为浏览器实际画面）

全部在 `proof/` 下，可在 `Review.html` 直接查看：

### 章节与整体对比
- `p1-six/ui-00.jpg` 至 `ui-05.jpg`：正常章节按钮下的六章当前画面（与 `baseline-proof/real-six/ui-00.jpg` 等对应查看）。
- `p1-six/ui-05-lit.jpg`：点亮完成后的 05 光。

### 02 手（放映厅深化）
- `proof/visual-review/02-screening-room.jpg`：放映厅全景（座席、扶手、屏幕构造框与屏幕研究示意）。
- `proof/visual-review/02-left-acoustic-panels.jpg`：侧面吸声格栅与遮光折面关系。
- `proof/visual-review/02-time-research-interface.jpg`：内部“一天与半小时”研究展签（研究命题、约一天/约半小时范围对照、来源与拍摄规范）。
- `proof/visual-review/02-time-future-screen-slots.jpg`：公开版屏幕待摄制位置（双屏同步预留位，不伪造影片）。

### 04 人与城（摄影档案展深化）
- `proof/visual-review/04-field-walked-installations.jpg`：沿动线真实行进中的 04 展厅（倾角展框、白卡纸边照片、阅读凳、玻璃文献展柜、局部照明层次）。
- `proof/visual-review/04-photo-folio-contact-strip.jpg`：内部田野档案图录（大图 + 证据分层说明 + 胶片缩略条 + 按需查看原始登记文件按钮）。
- `proof/visual-review/public-04-typographic-plates.jpg`：公开版 04 自绘非摄影研究图版（与内部摄影展墙同一空间设施、不同素材权限）。

### 材质与工艺节点近景
- `proof/visual-review/03-paper-and-bamboo-detail.jpg`：竹篾与灯纸纤维/交叉节点近景。

### 门票、地图、MY VISIT 与机构外壳
- `proof/p0/visitor-round1-ticket.png`：馆内 iframe 中的 AL 红票（曲面贴纸+票根）。
- `proof/ticket-layout-fixed.png`：票根右侧排版修复后截图（`aside.guidance` 不再被通用规则覆盖，票根与说明区重叠面积为 0）。
- `proof/p0/hr-map.png`：HR 模式共享原创 SVG 地图（三目的地、26 级楼梯、+4.55m 局部平台、缺失信息明示）。
- `proof/p0/museum-ga-ticket.png`、`proof/p0/museum-my-visit-two-passes.png`：GA 蓝票与双凭证 MY VISIT。
- `proof/ui-polish-myvisit-1280x720.png`：本轮修复后在 1280×720 下 AL 与 GA 两张凭证并排不重叠、均在抽屉内的实证截图。
- `proof/ui-polish-00-placard-museum.png`：00 展牌底衬修复实证截图。

### 移动端与无 WebGL 降级
- `proof/visual-review/mobile-portrait-main-no-bars.jpg`：390×844 手机竖屏主厅全幅透视（无上下黑条）、四个热点不重叠。
- `proof/public-no-webgl.png`、`proof/public-mobile-credits.png`：禁用 WebGL 后自动进入公开图文读本及其移动端来源页。

## 4. 美术方向自评（供 TT 参考，非替代 TT 判断）

- **保留不动的部分**：01 主厅构图、核心灯彩装置与悬挂关系、05 四层莲花模型与点亮材质（`lotus.js` / `lightroom.js` / `paper.js` 未改）、建筑边界与动线（`layout.json` 未改）均严格冻结，像素级证据支持。
- **02 的提升逻辑**：从“普通房间+一块白屏”转为有观看距离与暗适应的放映厅——吸声格栅形成细密竖向节奏但不做装饰堆砌；屏幕本身在 3D 空间内承载“工作范围”图示，说明文字放到观众主动打开的展签里，避免界面压住空间。
- **04 的提升逻辑**：从“走廊贴宣传牌”转为有尺度变化的照片档案展——不同尺寸展框、带倾角的独立展墙打破一字排开的展板感；阅读凳与摊开的册页提供停留节点；玻璃展柜与洗墙灯槽建立“作品/文献/空间”三层主次。公开版不伪造田野摄影，改用明确标注“公开研究图版 · 非摄影”的自绘研究图版。
- **仍需 TT 判断的点**：04 展框内的照片布置密度与展墙倾角是否符合策展人想要的停留节奏；00 展牌底衬在暗场中的存在感是否合适；02 内部屏幕上的范围图示（非比例条）是否应在后续真实双屏拍摄后整体让位给影像。若 TT 认为某处退化，可按 `AGENTS.md` 与 `docs/rollback-and-integrity-phase06.md` 回退到 `checkpoint-p0-verified` 后再做局部调整。

## 5. Impeccable 静态 UI 检测记录

已对 `Review.html` 及本轮改动的 UI 源文件（`museography.css`、`admission-phase06.css`、`admission-ticket.js`、`reader.js`、`museum.js`、`museum-shell/admission.css`、`admission.js`、`motion.js`、`map.css`）手动运行 Impeccable 引擎 `detect --json`（使用本机已校验离线二进制，未运行 `update` 或 `doctor`），结果存于 `proof/impeccable-detect.json`：**仅 1 条 warning**（`overused-font`，位置 `museum-shell/map.css` 第 1 行 `font-family:Inter`），其余文件零提示。`Review.html` 本身零提示。

保留 `Inter` 的理由：`Inter` 是个人博物馆外壳统一、自托管的已验收识别字体（`museum-shell/motion.css` 第 1 行 `@font-face{font-family:Inter;src:url(media/Inter.woff2)}`，本地加载、无外部字体请求），地图其它标注与博物馆标题也使用该字体。只为规避通用“常见字体”启发式规则而把 `.here` 一处换成别的字体会破坏地图内字体一致性，故按品牌一致性保留并在此登记为知情豁免。
