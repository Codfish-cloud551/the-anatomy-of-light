# 《光的骨骼》Phase 07 独立复检报告与二次收口闭环档案

> **阅读导引（主开发归档说明）**：本文件为完整可溯源的审查闭环档案，按时间顺序原样收录三部分，不删改独立审查人的原始判断：
> - **第一部分（第 1～6 章，原文）**：原独立审查子智能体（`explore` / `agent-0`）对主开发第一轮回流版本做的独立复检报告原件。该复检确认初稿原 13 项 P0 为 13/13 PASS，同时新发现 1 项第一轮回流引入的阻断 P0（`R-P0-01` 05 花瓣 `depthWrite=false` 错序）及 7 项复检 P1、15 条 P2 精修建议。**报告中的 FAIL/PARTIAL 描述对应的是复检当时的代码状态，随后已被二次收口修复。**
> - **第二部分（附录 A）**：主开发针对该复检完成的二次收口修复摘要与专项实测（`work/verify-recheck-fixes-v2.cjs` 20/20 PASS、0 页面错误，原始 JSON `proof/phase07-recheck-fixes/report.json`），以及随后在该最终源码上重跑的 `qa-all`（PASS）与 `p7-motion-review`（PASS）。
> - **第三部分（附录 B，原文）**：**同一位原独立复检人**在二次收口最终源码上亲自用真实 Chrome 重新实测出具的聚焦关闭复核（sign-off）报告，明确判定上述复检问题是否关闭、二次改动有无新退化、是否还有阻断内审交付的问题。
>
> 本文件引用的复检与复核实拍截图已全部归档在同工程 `proof/phase07-final/recheck/` 目录下，并包含在内审审查压缩包内（仅供内审，绝不进入公开运行版 `public/`）。

---

# 《光的骨骼 THE ANATOMY OF LIGHT》Phase 07 第 7 步全面回流 · 针对性独立复检与新退化排查报告

- **复检人角色**：独立第三方展陈设计总监 / 建筑可视化艺术指导 / Three.js 与 WebGL 交互评审（与初稿审查同一独立视角）。
- **复检对象**：唯一工程目录 `D:/Codex/AL_PHASE07_MUSEOGRAPHY_PRO` 当前工作区。基线 tag 为 `phase07-first-draft`（提交 `b44dc17a870f8c3fbe411dc641d087b70a43c51a`），主开发第 7 步修改仍在未提交工作区。
- **原报告对照**：`D:/Codex/AL_PHASE07_REVIEW_TMP/review-report.md`（P0 13 项 / P1 23 项 / P2 10 项，共 46 项）。
- **复检时间**：2026-12-28（本地时区 GMT+8），基线快照时间 03:41。全程严格只读工程目录，未执行 `node build.cjs`，未修改源码、HTML、CSS、JSON、docs、tools、assets 或 Blender 文件。所有脚本、数据、截图与本草稿均在外部目录 `D:/Codex/AL_PHASE07_RECHECK_TMP/`。
- **截图路径约定**：报告内所有截图路径均写为归档目标相对路径 `proof/phase07-final/recheck/<文件名>.png`，与本次实拍目录 `D:/Codex/AL_PHASE07_RECHECK_TMP/shots/<文件名>.png` 逐字对应，交付归档时请保证文件名不变。

## 目录

1. 复检结论摘要（统计、阻断判定、只读合规核对）
2. P0 逐项复检表（原 13 项）与两种撕票手势专项计时
3. 关键 P1 复检摘要与 P2 抽查（23 项 P1 + 10 项 P2 全覆盖）
4. 新退化排查逐项结论（任务书 C 部分 6 点）
5. 仍然存在的真实问题清单（按 P0 阻断 / P1 专业品质 / P2 后续优化分级，含复现步骤与修改建议）
6. 无法验证的项目与数据索引

---

## 1. 复检结论摘要

### 1.1 一句话结论

**初稿 13 项 P0 已全部修复（13/13 PASS，0 PARTIAL，0 FAIL），46 项原问题整体大幅回流改善；但第 7 步在 `exhibits.js` 为修 P2-04 花瓣硬切边而改入的 `depthWrite=false` 叠加「外→内固定 renderOrder」，引入了 1 项明确的新增阻断级 P0——05 莲花内层花瓣错误盖在外层花瓣上、里外透视颠倒。因此当前仍存在阻断交付的 P0（1 项，新增项而非原 13 项残留）。只需先修这 1 项，再同步构建并做针对性回归，即可解除 P0 阻断交付。**

### 1.2 复检项统计（口径分明，不混淆原编号与新增项）

| 统计口径 | PASS | PARTIAL | FAIL | 合计 | 备注 |
|---|---:|---:|---:|---:|---|
| 初稿原 P0（第 2 节表，P0-01～P0-13） | 13 | 0 | 0 | 13 | 13 项原 P0 全部实测通过 |
| 初稿原 P1（第 3.1 节表，P1-01～P1-23） | 18 | 5 | 0 | 23 | 其中 P1-19 按 Phase 03 指定流程合同记 PASS（见下注） |
| 初稿原 P2（第 3.3 节表，P2-01～P2-10） | 6 | 2 | 2 | 10 | P2-01（缩放降至 0.75）、P2-04（花瓣改法）FAIL |
| **46 项原问题总计** | **37** | **7** | **2** | **46** | PARTIAL 为 P1-03/06/16/18/21 与 P2-06/08 |
| 新增阻断 P0（不计入原 13 编号） | — | — | 1 项新增 | 1 | 05 花瓣叠透里外颠倒（编号 `R-P0-01`） |
| 任务书 C 新退化排查 6 点（第 4 节） | 3 | 2 | 1 | 6 | C-1/C-4/C-5 PASS；C-2/C-6 PARTIAL；C-3 FAIL |

- 注 1（P1-19 口径）：任务书与主开发已明确「`/museum/VISITOR.html` 点 `#enter` 落到选择访问方式页」是 Phase 03 指定流程及硬合同，要求不重复列为缺陷。实测确实落在 `state='open'`，再点 `[data-go="hall"]` 进入 `hall` 且大厅无票，故 P1-19 在 46 项统计中按合同边界记 PASS。
- 注 2（FAIL 的 2 项 P2）：P2-04 FAIL 与新增阻断 P0 `R-P0-01` 是同一处改动的两面——P2-04 原诉是 `depthWrite:true` 单通道硬切边，主开发改用 `depthWrite:false` 后消除了原硬切边方向，却造成更严重的内外层遮挡颠倒，故 P2-04 判 FAIL 并指向 `R-P0-01`。

### 1.3 工程只读、锁定文件与零写入核对（已独立复核）

| 核对项 | 复检结果与数值 | 判定 |
|---|---|---|
| Git HEAD 与分支状态 | HEAD 仍为 `b44dc17a870f8c3fbe411dc641d087b70a43c51a`（tag `phase07-first-draft`），回流改动留在工作区未提交 | 未产生提交或回滚 |
| 跟踪文件 diff 零改动 | 复检前后 `git --no-optional-locks diff` 的 SHA-256 均为 `506fb857cfcb02bc8562ad32daca18f836692edeadec5c38ccbf30b117566b1e` | 逐字节一致 |
| `git status --short` | 复检前后 30 行（26 个 `M` + 4 个 `??`）逐行 `diff` 比较 `STATUS_IDENTICAL` | 无新增/删除状态项 |
| 未跟踪文件内容未被我们改动 | 4 个未跟踪路径 `content/`、`tools/build-asset-manifest.py`、`tools/build-phase07-review-page.py`、`tools/package-phase07.py` 内部文件最新 mtime 分别为 `03:18:10 / 03:18:04 / 03:40:21 / 03:32:59`，均早于基线快照 `03:41` | 内容未变 |
| 锁定文件 SHA-256 | `layout.json`、`paper.js`、`lotus.js`、`assets/slots.json`、`assets/secondary.json` 及 8 个 `assets/*.glb`（共 13 个）与 P6 外部备份全部 `SAME` | 通过 |
| Blender 源文件 | `blender/lotus/Lotus.blend`、`blender/sphere/Sphere.blend`、`blender/v2fun/V2Fun.blend` 三个 `.blend` SHA-256 与 P6 外部备份全部 `SAME`（合计 16 项锁定文件全对得上） | 通过 |
| `lightroom.js` 与 `lightGLSL` | `lightroom.js` 整文件哈希与 P6 不同属预期：`AGENTS.md` 明确允许改非 `lightGLSL` 的圆筒装配层。已用正则提取比对，`lightGLSL` 模板字符串 1,616 字符与 P6 **逐字节一致** | 合同内合规 |
| 公开产物一致性 | `public/index.html` 与 `museum/light/index.html` 逐字节相同（`True`）；母馆 iframe 嵌的是公开脱敏版，内部照片未进 iframe | 通过 |
| 测试进程清理 | 每次脚本结束均 `browser.close()` 与 `server.close()` 并 `process.exit(0)`；结束核查 `CommandLine` 含 `AL_PHASE07_RECHECK_TMP` 的 chrome 进程数为 `0`（未触碰任何无关进程） | 通过 |

### 1.4 主开发验证 JSON 只读核对与独立交叉验证

- `proof/qa-all.json`：`result:"PASS"`、`failed:[]`、12 个步骤（build、route-clearance、ui-polish、desktop、mobile、public-qa、p0-integration、rights-static、rights-runtime、visual-review、review-portal、videos-decode）全为 `PASS`；完成时间 `2026-12-27T19:37:36.740Z`（本地 03:37:36），早于本次复检基线 03:41，对应本工作区代码。
- `proof/p7-motion/motion-review.json`：`result:"PASS"`、`hardFails:[]`、`peel.maxRafGapMs:110`、`peel.admitAfterDragMs:3253`、`walkDense.spikes:[]`（121 点）、`ignition.lumSeries` 单调爬升（0.055→0.208→0.41→0.627→0.821…）。
- `proof/phase07-final/performance-final.json`：`result:"PASS"`、`coldPeel.releaseToHallVisibleMs:2483`、`fixedScale:0.75`、画布缓冲 `[1440,810]`；各章 play `meanFps` 依次为 48.0 / 33.3 / 49.8 / 47.3 / 63.7 / 32.2。
- 我的独立交叉实测与上述一致：冷启动完整撕票松手→入场 `2.61s`，iframe 内真鼠标撕票松手→入场 `2.07s`；独立实测 ch1 `play` `meanFps 31.8`（主开发 `33.3`）、05 爬升 `40.5fps`。核显倍率 `<1` 是主开发已声明的环境事实，本报告不据此报 P0，只把分辨率缩放与帧率事实列入 P2 记录。
- 页面报错统计：除 r4b 中我用合成 `new KeyboardEvent('keydown')` 直接派发到 `window` 导致 `museum.js` 里 `e.target.matches` 访问非 Element 报了一次 `o.target.matches is not a function`（测试脚本合成事件伪影，非真实键盘操作问题）外，其余全部批次的 `pageerror`、`console.error`、HTTP ≥400 错误均为 **0**。

### 1.5 测试方法与截图解读提示

- 浏览器：`playwright-core` 启动 `channel:'chrome'`（本机 ANGLE Radeon 610M 硬件 WebGL2，DPR 1）；无 WebGL 专项另开 `--disable-webgl --disable-background-networking` 独立 Chrome 实例。移动端用独立 `isMobile:true, hasTouch:true` context 并执行真实 `locator.tap()` / `mouse` 手势。
- 碰撞与压字判定：元素矩形一律取 `getBoundingClientRect()`，跨 iframe 比较时把 iframe 内元素矩形加上 `#showroom` 在外层页面的偏移后再计算交叠面积，并把换算后的坐标换算回外层视口核对。
- **重要读图提示**：少数纯 3D 近景图（如 `ch01_islands_macro_clean.png`、`ch01_floor_reflection_clean.png`、`ch01_core_paper_macro_clean.png`）是用 `customView` 直接设 `S.eye` 后 `S.r.render()` 拍摄的。该方式不触发 `paint()`/`locate()`，因此画面里残留的 DOM 数字圆点位置仍是上一个机位的旧投影，不能用来判断该机位下热点是否飘；热点位置结论一律以正常相机帧（`desktop1440_ch01_ui.png`、`tablet768_ch01_pins_ui.png`、`mobile390_ch01_pins_ui.png` 等）为准。

---

## 2. P0 逐项复检表（初稿原 13 项）

**本节 13 项全部 PASS：PASS 13 / PARTIAL 0 / FAIL 0。** 每项均在真实 Chrome 浏览器复测并核对画面，附实测数值与归档截图路径。

| 编号 | 结论 | 实测证据与关键数值 | 截图路径（`proof/phase07-final/recheck/` 下） |
|---|---|---|---|
| P0-01 | **PASS** | 00 打开手电后 `flash.intensity=124`，拖拽画布 450px 后视线方向转角变化 `58.04°`，光斑跟随视线移动（`ch00_torch_on_dragged_ui` 可见清晰圆形暖光束）；点「关闭手电」后 `intensity=0`、`torch:false`，再拖拽 `64.37°` 且不会强开手电；首次触摸画布自动开手电且可转头（`torch:true, flashI:124`）。源码 `paint()` 已调用 `flashUpdate(k)` 使光束指向视线前方 8m。 | `ch00_torch_on_dragged_ui.png`、`ch00_torch_off_after_drag_ui.png` |
| P0-02 | **PASS** | 独立版 05 点 `#leave`（「离场」）不再死循环：`#end` 关闭，弹出 `#farewell` 谢幕卡（主问题 + 三骨骼副题 + 4 个统一细线按钮），点「重新参观」回到 `00` 且谢幕卡隐藏；路线终点 `EXIT` 处为双扇深铜灰门、竖向暖光门缝与楣部暖光条、`安全出口 EXIT` 发光牌，无指向实墙的假箭头。注：谢幕卡「来源与展签」按钮误开全馆导览属另一功能指向问题，单列 P1（见 `R-P1-05`），不影响本项离场/出口修复判定。 | `farewell_card_ui.png`、`exit_double_door_closeup_clean.png`、`exit_route_end_ui.png` |
| P0-03 | **PASS** | MY VISIT 桌面两张真实 SVG 票并排（`x=432` 与 `x=618`，各宽 `168px`，交叠面积 `0`）：GA 含 `GENERAL ADMISSION / ALL GALLERIES` 且无 `SPECIAL ADMISSION`；AL 含 `光的骨骼`、`SPECIAL EXHIBITION`，两张票 SVG 与说明文字均**不含 `DEMO` 或 `PLACEHOLDER`**。AL 票上 `NO. 2DFF103F8C` 与 iframe 内撕取/入场那张红票的序列号 `2DFF103F8C` **完全一致**，也与 `sessionStorage` 中 `id='anatomy-of-light-02'` 凭证的 `serial` 一致；两条凭证 ID（`collection` / `anatomy-of-light-02`）唯一不重复。手机 390 双票同样无 DEMO。 | `museum_myvisit_desktop_recheck.png`、`museum_myvisit_mobile390.png` |
| P0-04 | **PASS** | 大厅点「馆藏」出钴蓝 GA 票：票面文字含 `GENERAL ADMISSION` 与 `ALL GALLERIES` 及常设馆藏 5 项列表，`SPECIAL ADMISSION` 为 `false`，`DEMO/PLACEHOLDER` 为 `false`；票根序列号 `NO. 6B3B14FAF7` 与存入 `sessionStorage` 的 GA 凭证 `serial` 一致。票页期间母馆 `.way` 为 `display:none`，仅有一个 `← 取消入场`。 | `ga_ticket_recheck.png` |
| P0-05 | **PASS** | 390×844 与 320×800 票页均改为上下排（390：上 `.counter` 高 `542.2px`、下 `.guidance` 高 `301.8px` 到底部；320 同构）。390 标题 `h1` `scrollWidth=clientWidth=351`，右栏所有子元素最大 `right=370.5 < 390`，`documentElement.scrollWidth=390`；320 `h1SW=h1CW=288`，最大子元素右缘 `304 < 320`，`sw=320`。大标题 `THE ANATOMY OF LIGHT` 按自然三行排布，`ANATOMY` 完整不裁断，无 60/40 挤压窄栏；纸票主体居中完整可见。 | `mobile390_admission.png`、`mobile320_admission.png` |
| P0-06 | **PASS** | 03 在 390×844 与 320×800 真触屏点选「C 成灯」后，`aside.form` 为 4 列网格 2 行（390 时 `x=10..380, y=706..784, h=78`；320 时 `x=10..310, y=662..740, h=78`），连同「细节」「点亮」共 8 个按钮全部落在 `aside` 可视矩形与屏幕视口内（`badAsideBtns` 为空），按钮文字 `scrollWidth ≤ clientWidth` 无裁字；`aside` 底 `784` 距 `footer` 顶 `794` 留 10px 间隙（0 重叠）。真触屏 `tap`「点亮」后按钮文字变「熄灭」且 `levelForm` 升至 `1`。 | `mobile390_ch03_C_ui.png`、`mobile390_ch03_C_lit_ui.png`、`mobile320_ch03_C_ui.png` |
| P0-07 | **PASS** | 桌面 04 图录 `folio` 弹窗：`img.bottom=912` 与页脚条 `foot.top=912` 恰好相接、重叠 `0px`；`plate.scrollHeight=plate.clientHeight=820` 零溢出，左右分栏水平分离（左图右缘 `996.9` < 右栏标题左缘 `1050.9`）。手机 390 改为上下排：`plate.bottom=375.3 == article.top=375.3`（图版与正文盒重叠 `0`），图片底 `320.3 == plate-foot` 顶（`imFootOv=0`），`plateSH=plateCH=287`，水平 `pageSW=pageCW=376`；滚到底缩略图与按钮完整进入 `#page` 可视区（最后按钮底 `732.6 < page` 底 `805.7`）。 | `ch04_field_folio_ui.png`、`mobile390_folio_top_ui.png`、`mobile390_folio_scrolled_ui.png` |
| P0-08 | **PASS** | 门套共面专项：在 `k=4.5, 10.5, 16.8, 24.5, 29.5, 31, 32.5` 七个路线位置各打 1,008 条射线，合计 **7,056 条射线 `coplanar` 计数全部为 0**。各停点与门洞实拍门套为干净细黑边与平整门楣底面，初稿的黑锯齿、白点列与拉丝闪烁未再出现。 | `door_k4_5_ui.png`、`door45_front_lintel_clean.png` |
| P0-09 | **PASS** | 01 岛台多层 `Study_Arc` 壳已剔除，剩余为单层混凝土体与内退底座（网格名仅 `Study003` 与 `IslandMonolith_*`、`IslandShadowBase_*`）。岛台下沿区域 1,160 条射线中 `<2mm` 接近前两名命中（`closePairs`）为 **0**（4 个 `coplanar` 提示均为玻璃层自身 2.6–3.7mm 厚度的两壁，间距远大于深度精度，非共面）。01 全屏 2,115 条射线同样**无真实共面**：仅见的 2 个 `coplanar` 标记是玻璃 `11mm` 厚度与花瓣 `16mm` 厚度的正反面，3 个 `<2mm` 命中是天花 `Rig` 屋脊两侧法线 `[-0.38,0,0.92]`/`[0.38,0,0.92]` 的共棱折角。实拍岛台前沿「虚线」z-fighting 完全消失，表面为混凝土颗粒、对拉螺栓孔与内退黑踢脚。 | `ch01_islands_macro_clean.png`、`ch01_floor_reflection_clean.png` |
| P0-10 | **PASS** | 正对门洞补测（解决初稿视角偏向问题）：在 `routeSeek` 同侧正对 `x=35, planY=18`（宽 4.2m、高 4.6m）门洞，从路线 k=31 眼位向远端 `planY=26.88` 扇形打 187 射线、近门眼位向门楣/侧帮打 144 射线、左右斜视各 94 射线（共 **519 条**），穿过 `planY>23.1` 进入夹腔/远端墙的**泄漏数为 0**，最大首命中 `planY` 均 ≤`22.88`（命中 `Merged_fairWall`、门套或圆筒内衬）。净宽净高测试 36 条穿过门内区域的射线 `passed=36, blockedBeforeDoor=0`（封口板未侵占净宽净高）。04 侧 k=31 对准、正面近看与 05 内回望三图均无亮白三角洞、无内衬断边错位。 | `door45_from_k31_aimed_clean.png`、`door45_front_lintel_clean.png`、`door45_back_lintel_clean.png` |
| P0-11 | **PASS** | 画外热点不再硬夹到左右屏边：源码 `locate()` 把超出屏幕视野阈值（`ndc.x` 绝对值超 `.88` 或 `ndc.y` 绝对值超 `.76`）的热点收入顶部居中的虚线方向签轨道（带 `←`/`→` 方向提示），场内热点为 24px 圆点并做 14 轮碰撞分离。桌面 1920 默认 4 个全在画内（0 重叠）；转头后 2 个在场内、2 个进入方向签轨道。手机 390 默认 1 个在画面（贴在主球上）+ 3 个在顶部轨道，转头后 4 个全在轨道，`pinPairs=0`、`pinsOverHeader=0`；768 仅 1 处方向签盒顶 `y=56` 与 60px header 透明渐变尾部有 4px 盒接触（无文字图标遮挡，列 P2 微调）。热点 3D 锚点贴合展品：正常机位下 `01` 在主球、`02` 在鱼、`03` 在莲花、`04` 在右侧展柜莲花标本上方（pin 04 距展柜玻璃前表面内约 `0.14m`）。 | `desktop1440_ch01_ui.png`、`ch01_pins_turned_edge_rail_ui.png`、`mobile390_ch01_pins_ui.png`、`mobile390_ch01_pins_turned_ui.png`、`tablet768_ch01_pins_ui.png` |
| P0-12 | **PASS** | 00 鱼灯可见细吊索数由 4 根降为 **2 根**：圆柱吊索底高 `minY=2.731 / 2.698m`、顶至 `4.4m`，自吊索底向下打射线打到鱼身高度分别为 `2.732 / 2.696m`，`gapM` 为 `-0.001m / +0.002m`（贴合鱼脊微嵌，初稿悬空 `0.44m` 的一对已消除）。主视野画面干净。 | `ch00_main_clean.png` |
| P0-13 | **PASS** | 从母馆地图连续重进特展 **3 次**（第 1、3 次点 SVG 目的地 `.map-destination[data-go="entry"]`，第 2 次点新增 `.map-jump.jump-se` 按钮）：每次从点击起以约 65ms 间隔连续读取 `#scene .screen` 的计算样式 `clipPath`，共取得 16 / 19 / 19 个样本，覆盖 `entry` 短片态到 `exhibit` 淡入全过程，`clipPath` **全部为 `'none'`，含 `polygon` 的帧数为 0**。早期帧实拍为完整钴蓝通道画面，无黑色斜切多边形切票与泛白破帧。每次均销毁旧 iframe 新建 `#showroom` 并重新出 AL 红票：三次 inner `admitted` 均为 `false`、`#lift` 可见，新票序列号分别为 `2AA9789015` / `AE0EFE82BD` / `2CAB6B5116`（互不相同），点地图到票可用耗时 `2.19s / 3.28s / 3.24s`。进入 `exhibit` 态后外层 `#skip` 均为 `hidden:true` 且 `display:none`。 | `reenter_1_transition_early.png`、`reenter_1_al_ticket_ready.png`、`reenter_2_al_ticket_ready.png`、`reenter_3_al_ticket_ready.png` |

> **关于 P0 阻断交付的明确结论**：上表 13 项初稿 P0 已全部解决。但在本轮「新退化排查」中发现 **1 项新增阻断级 P0**（05 莲花花瓣 `depthWrite:false` 配合固定外→内 `renderOrder` 导致内层花瓣盖在外层之上、前后透视颠倒），它不属于上表 13 个编号，单列于第 4.3 节（C-3）与第 5 节 P0 清单（`R-P0-01`）。

### 2.1 冷启动撕票专项（`pointerdown` 前预加载、两种手势 rAF 间隔与阶段反馈）

全部在 1920×1080 独立全新浏览器 context（无缓存预热的冷启动会话）测试，计时采样纯用 `requestAnimationFrame` 与 `PerformanceObserver('longtask')` 记录，不在拖拽或回弹窗口内穿插截图干扰。

- **`pointerdown` 前预加载检查**：短拖组与完整撕票组的 `window.tour.loaded()` 在 `pointerdown` 前均返回 **`[]`**（票页未提前加载 GLB 模型，PASS）。

| 手势阶段 | rAF 样本数 | 平均间隔 | 最大 rAF 间隔 | >33ms 帧数 | Long Tasks / 状态结果 |
|---|---:|---:|---:|---:|---|
| **(a) 短拖 30%**：拖拽段（554.7ms） | 74 | 7.41ms | **116.6ms** | 1 | `longTasks: []`（无 GLB 解析长任务；一次帧间隔尖峰） |
| **(a) 短拖 30%**：松手后回弹窗口 `[pointerup, +350ms]` | 59 | 5.84ms | **12.0ms** | **0** | 回弹动画本身极丝滑；进度回到 `0%`，`admitted:false` |
| **(a) 短拖 30%**：回弹后 350–1200ms 窗口（含 680ms 延迟预热触发点） | 88 | 7.97ms | **71.5ms** | 2 | 主开发把 `prewarmRib/prewarmMain` 延后 680ms 成功避开了回弹窗口，但预热启动瞬间仍带来一次 71.5ms 帧间隔（列 P2） |
| **(b) 拖过阈值 88%**：拖拽段（494.6ms） | 82 | 5.97ms | **12.7ms** | **0** | 拖拽跟手，无掉帧尖峰 |
| **(b) 拖过阈值 88%**：松手到入场窗口 | 167 | 11.19ms | **360.3ms** | 5 | 3 个长任务（相对页面 `t0`）：`1105.2ms` 起 `263ms`、`1755.4ms` 起 `348ms`、`2373.6ms` 起 `738ms` |

- **入场耗时（手势 b）**：松手→出现确认态 `273.4ms`，确认态→正式 `admitted` `2,337.5ms`，**松手→完全入场合计 `2,610.9ms`**（初稿为 `9.67s`，大幅解决原地死等）。`__startMs` 分解：`build=254.6ms`、`archCompile=1273.5ms`（含 build）、`jump0=2011.6ms`。热身完成后 `fixedScale=0.75`（`gpuMsAtFull=26.07`、`estimatedScreenMsAtFull=41.71`），画布缓冲 `1440×810`。
- **入场耗时（主开发与交叉对照）**：主开发 `motion-review.json` 记录 `peel.maxRafGapMs=110`、`admitAfterDragMs=3253`；`performance-final.json` 记录 `releaseToHallVisibleMs=2483`、`fixedScale=0.75`、缓冲 `[1440,810]`。我的结果与之互相印证（松手到入场 2.5–3.3s 量级）。
- **阶段反馈可见性（另测点按「揭取并入场」按钮 `#take`）**：点击后 `868.3ms` 捕获到明确准备态：`#guide`（带 `role="status"`）文字变为 **`已确认入场　/　光的骨骼　·　正在布置展厅`**，按钮变为 `disabled=true` 且文案 **`正在布置展厅…`**，左票贴纸揭起露出空底托；从点击到 `admitted` 总耗时 **`1,966.8ms`**。票下百分比与进度线在确认时到 `100%` 对应揭票动作完成，展厅布置进度由文字明确提示（不再是无反馈死等，也不存在旧版「继续进入」按钮点击无效的问题）。截图 `take_preparation_stage_ui.png`（注：r1 另拍的 `peel_B_preparation_stage_feedback.png` 是点击后 450ms 仍在揭票 glide 中的过渡帧，属正常动画过程）。
- 馆内 iframe 内真鼠标撕票：松手→`admitted` **`2,074ms`**（初稿 iframe 为 `11.15s`）。

手势证据截图：`proof/phase07-final/recheck/peel_A_short_rebound_settled.png`（回弹后完整票）、`proof/phase07-final/recheck/peel_B_first_frame_after_admission.png`（入场首帧 00 墙面螺栓孔与模板缝清晰）、`proof/phase07-final/recheck/take_preparation_stage_ui.png`、`proof/phase07-final/recheck/p0_ticket_desktop_1920.png`（票根 `NO. 186AB4DFF0` 与「数字文化遗产策展实践 · 非商业票据」、「七人策展小组」）。

---

## 3. 关键 P1 复检摘要与 P2 抽查

### 3.1 初稿 23 项 P1 全部复检表

**P1 合计：PASS 18 / PARTIAL 5 / FAIL 0**（P1-19 按合同边界记 PASS）。PARTIAL 的 5 项为 P1-03、P1-06、P1-16、P1-18、P1-21，剩余问题详情与复现步骤集中在第 5 节。

| 编号 | 结论 | 关键实测证据 | 截图（位于 `proof/phase07-final/recheck/`） |
|---|---|---|---|
| P1-01 | **PASS** | 01 主球红纸去掉了假格线、白描边与油膜高光，呈哑光深朱红（`roughness:.9`、高光约 3.5%）；竹骨为天然浅竹色带竹节纤维；纸块在竹骨格内自然遮挡。局部纸边略毛糙留 P2。 | `ch01_core_paper_macro_clean.png` |
| P1-02 | **PASS** | 清水混凝土对拉螺栓孔与模板缝在 00 入场首帧与 01 柱面微距均清晰；柱面副标题 `THE FRAMEWORK OF QINHUAI LANTERNS` 可读；04 亚麻展墙斜向织纹在近景可见，未被 mipmap 抹平。 | `peel_B_first_frame_after_admission.png`、`ch01_column_concrete_closeup_clean.png`、`pub_ch04_panel_right_closeup_clean.png` |
| P1-03 | **PARTIAL** | 地面不再是纯灰哑光无色彩反馈：有了暖粉橙反弹色光晕；但主球下地面呈均匀鲑鱼粉色光池（RGB `[193,155,129]`，lum `163.5`）叠硬边放射竹骨黑影，缺少朱红纸块与竹骨层次的镜像反射，像染色光斑（原因：`materials.js` `applyFloorLightEffects` 解析球反射近似，见 `R-P1-06`）。 | `ch01_floor_reflection_clean.png`、`tablet768_ch01_pins_ui.png` |
| P1-04 | **PASS** | 01 岛台展柜粗黑框已去除，正面玻璃通透、仅顶沿一道细灰边（`ch01_vitrine_glass_closeup` 中莲花与后方墙面清晰可透）；岛台为单层混凝土带螺栓孔与细缝、底部内退黑钢踢脚，不再像圆泡沫墩；台面上竹样呈浅竹色与纸样分层，不再是糊黄梳齿。（03/04 玻璃局部白反光见 P2。） | `ch01_vitrine_glass_closeup_clean.png`、`ch01_islands_macro_clean.png` |
| P1-05 | **PASS** | 固定停点眼高：00 `1.68m`、01 `1.70m`、02 `2.04m`、03 `1.74m`、04 `1.72m`、05 `1.72m`，均在正常人的站立眼高水平；01 全行走段 `k=5..13` 采样 `eyeY` 稳定在 `1.70m`（仅 k=12.5 微触 `1.685`），穿 00→01 不再坐 3.34m 升降机。 | `ch01_main_clean.png`、`desktop1440_ch01_ui.png` |
| P1-06 | **PARTIAL** | 停点姿态与眼高已修，但 01 行走段仍甩头离灯看墙：`k=8.5` 至 `k=12.5` 连续 9 个 0.5k 采样主球 `coreOnScreen` 全为 `false`；中心射线在 k=10.5 打到 `Merged_fairWall` 仅距 `3.83m`、k=11 打到 `Merged_fairWallWarm` 仅 `3.45m`、k=10 打墙图版 `4.09m`；0.5k 单步转向峰值 `21.14°`（k=10.5），角度表 `angles` 8–12 仍是 `0→22→52→92→134→167.5°` 的 U 形折返。墙上新增线稿图版比初稿纯空墙好，但数米行程不看灯的问题未根除（见 `R-P1-01`）。 | `walk_k8_5_ui.png`、`walk_k9_5_ui.png`、`walk_k10_5_ui.png`、`walk_k7_5_ui.png` |
| P1-07 | **PASS** | 01 停点点「沿动线行进」第一帧方向跳变 `stopToPlaySnapDeg = 0°`；画布 1px 轻点偏移 `0.11°`（零跳变）。 | `ch01_main_ui.png` |
| P1-08 | **PASS** | FOV 公式改为 L8 平滑范数软限幅（`museum.js:295–299`），无硬平台与斜率断点。桌面各章 `hFov` 实测 `78.91° / 83.99° / 87.34° / 87.34° / 87.34° / 83.99°`（vFOV `49.68–56.47°`），主球中心投影 `projectSphere` 宽高比 **`0.999`**（`w=467.14, h=467.60`），球保持正圆不拉成鸡蛋。 | `desktop1440_ch01_ui.png` |
| P1-09 | **PASS** | 05 未点亮花瓣变为浅灰象牙纸色：三处纸面补丁亮度 `lum=105.59 / 113.50 / 84.04`（RGB 如 `[111,105,97]`），纸纤维与莲纹可见，`std 9.84–13.82` 无砂纸噪点，`overFrac` 全为 0（无过曝）；`05 光 LIGHT` 深黑底白字牌清晰可读（首命中即标牌自身，`dist=14.83m`），旧墙字幽灵暗影消除；暗场弧形墙与灯轨仍有可辨环境层次。（暗场内层竹骨线透叠属花瓣 `depthWrite` 问题，归 `R-P0-01`。） | `ch05_dark_clean.png`、`ch05_dark_look_west_clean.png` |
| P1-10 | **PASS** | 05 点亮墙面投影由模糊棕污渍变为清晰锐利的几何网架与放射花瓣/竹影图案；地面统一用 `lib.floor` 加性光池，无硬拼缝色差线（地面行最大相邻亮度跳变 `floorRowStepMax=16.98`）。点亮后花瓣纸面亮度升至 lum `147.5–221.6` 且 `overFrac=0` 未截断；墙面满橙底稍满属调色建议（列 P2，不报缺陷）。 | `ch05_lit_end_clean.png` |
| P1-11 | **PASS** | 02 内部版银幕为 `一天 / 半小时` 字卡（无条形图、无虚线框），公开版银幕为 `体验开始以前` 排印字卡（无虚线占位框，保留「工艺正片待摄制 · 未使用模拟影像」诚实说明）；胡桃木声学条用 `RoundedBoxGeometry` 直角 3mm 倒角非拉伸，上下齐平落地并布置在银幕两侧与上方，主视野清晰可见；遮光帘为 14 折多频几何与 sheen 材质有垂感（下摆波浪小注列 P2）。 | `ch02_main_clean.png`、`ch02_acoustic_flank_curtain_clean.png`、`pub_ch02_card_ui.png` |
| P1-12 | **PASS** | 座椅接地实测 `legBottomComputed=-0.002`（微嵌地 2mm），腿下地板射线命中均为 `0`，近景可见黑色方脚垫贴地、腿顶接坐垫；主停点能看到前后两排座椅纵深与中央过道，不再是四块被切的椅背（靠背略方厚、坐垫下沿小排灯外露列 P2）。 | `ch02_seat_legs_closeup_clean.png`、`ch02_main_clean.png` |
| P1-13 | **PASS** | 三态逻辑已正：B 取消常亮（`dress` 对非 C 传 `{value:0}`，B 呈米白纸色）；三球常显 `visible=[true,true,true]`，切 A/B/C 不再让球凭空消失，切换有 `460ms` 平滑过渡；C 未点亮→点亮纸面明显变亮（纯纸格亮度比 `1.88–3.59×`，见 3.2 节），无过曝截断；从 B 细节切到 C 后 `close` 重置为 `false`（`closeAfterSwitchC={close:false, fov:54.24}`），不再残留特写裁切。C 未点亮纸色偏烟灰褐是本 wrapper 的新色偏副作用，单列 P1（`R-P1-02`），不改变三态逻辑通过结论。 | `ch03_C_unlit_clean.png`、`ch03_C_lit_clean.png`、`ch03_panorama_C_lit_clean.png` |
| P1-14 | **PASS** | 03 天窗改为蓝灰天光色而非暖白办公平板灯；材料台特写上左侧 5 根竹条、右侧 3 张象牙纸样与下方黄铜尺分层摆放、相互不重叠、无摩尔纹黄梳齿；玻璃罩顶沿宽白反光带列 P2 玻璃精修。 | `ch03_main_clean.png`、`ch03_table_samples_closeup_clean.png` |
| P1-15 | **PASS** | 04 告别「暗棕地下室办公屏风」：`architecture.js:90` 字号公式已改回 `size*c.width` 并支持居中 `textAlign`；展墙高度实测 `Merged_linenWall` 高约 `3.75m`（初稿 2.55m），亚麻带可见织纹；四周改为细黑框（近看约 12mm 细边）与内退黑踢脚，白卡纸宽边匀称；标题 `现场与隐藏的支撑`、`作坊、谱系与陈列` 字号正常清晰；背墙 `当灯会结束，谁还在制作花灯？` 居中且大字号可读；地面亮度 `lum=153.74`（RGB `[165,152,133]`）温暖舒适，不再是暗棕地下室。 | `ch04_main_ui.png`、`ch04_linen_frame_closeup_clean.png`、`ch04_linen_panel1_closeup_clean.png` |
| P1-16 | **PARTIAL** | **UI 叠盖子项全部 PASS**：320/390/768 实测 `introAside=0`、`introFooter=0`、`asideFooter=0`、`currentTop=0`；768 手电按钮完全露出不再被说明框压住；`header strong` 单行 `光的骨骼` 不拆字；章节 tab 单行不折行（320 `chapterSW=chapterCW=236`）。**竖屏相机视野子项仍不达标**：390×844 实测 `hFov=42.28°`、`vFov=79.84°`（初稿 hFOV 38.4°，仅增 3.9°，远低于建议 52–58°；vFOV 高于建议 64–68°），01 手机主停点仍只见主球与左右两侧鱼/莲花边缘，320 下鱼尾灯笼尾鳍贴左屏边（见 `R-P1-03`）。 | `tablet768_ch00_ui.png`、`mobile390_ch01_pins_ui.png`、`mobile320_ch00_ui.png` |
| P1-17 | **PASS** | 常驻 UI 明显去 HUD/课件感：`footer` 压为 48px 平底细线栏，进度线 `#scrub` 改为 1px 细线 + 2px 刻度竖滑柄（去掉红方糖），章节按钮激活态只留底部朱砂 2px 细线、无灰底块；`aside` 为 40px 薄条、激活仅底部细线；`#pins` 改为 24px 细环圆点；`#end` 按钮全部统一细线透明底，`#ticket` 去掉永久红底特例、只用朱砂细边框与文字。弹窗去网课卡片：02 口述史 `.theme-list` 改为 `01/02/03` 编号细横线目录行（单列 `659px`、选中朱砂左边线）；04 `.spine` 虚线中心辐射 SVG 设为 `display:none`，改为 4 列平面细线网格索引（实测 `display:grid`、`cols 174px×4`）。 | `desktop1440_ch01_ui.png`、`dialog_02_voice_ui.png`、`dialog_04_network_ui.png`、`mobile390_end_ui.png` |
| P1-18 | **PARTIAL** | **已消除的核心硬伤**：弯月/饼图/假灰条 SmartArt 图案已废，替换为 Canvas 数学绘制的几何线稿（球面经纬线稿、圆截面+标尺、竹篾/编织几何等）；画心内不再写标题页脚，题名与「公开研究图版（几何示意）· 非田野摄影」只在外层卡纸底部出现一次，双层说明已消除；细黑框单框白卡贴合展墙；公开版 DOM 与公开 Reading 均无 `field/` 图片（`fieldImgs=0`），研究伦理红线守住。**仍未达标处**：右墙两块及部分图版线条色浅线细，在主停点 5–8m 距离下几乎隐没在米白卡纸上；部分交叉线稿用透明外框叠画导致线条互穿；卡纸副注小字仍偏小偏淡（见 `R-P1-04`）。母馆 iframe 嵌的正是这套公开版（与 `public/index.html` 字节一致）。 | `pub_ch04_main_clean.png`、`pub_ch04_plates_closeup_clean.png`、`pub_ch04_panel_right_closeup_clean.png` |
| P1-19 | **PASS** | 按 Phase 03 合同保留（任务书与主开发声明要求不重复报为缺陷）：实测点 `#enter` 落 `state='open'`（「选择访问方式」），再点 `[data-go="hall"]` 进入 `hall`，大厅 `#door` 可见、无 `#lift` 与 `#admission` 票据，4 个钴蓝热点正常。 | `museum_hall_1440_recheck.png` |
| P1-20 | **PASS** | **三项原主诉均解决**：① 桌面/三尺寸 iframe 底栏融合：`in-iframe` 内 `footer` 底与母馆 `.way` 顶贴合（`gap=0, overlap=0`），合成一条连续深色基座，`aside` 位于 `footer` 上方留 8–10px 间隙，不再三条黑盒叠罗汉，也不再遮挡 `#end` 与纪念票按钮；② 两个返回按钮：AL 票页内层 `.cancel` 与外层 `.way` `#back` 文案均为 `← 返回博物馆`，实测两者点击都回母馆 `hall` 且无票无循环，满足原报告「两处文字与行为完全一致」的备选验收标准（视觉重复精简建议列 P2）；③ 手机 390 MY VISIT 真触屏双票强制并排：两 figure `top` 差 `0`、`overlap=0`，票根 SVG 底 `618.1`、整 figure 底 `679.2`、`保存凭证 ↓` 链接底 `679.2` 均在首屏且远高于 `.way` 顶 `761`，`已访问 / 1` 标题也在 `.way` 上方可见，`.way` 在 visit 态为不透明纸色无重影。残留次级布局小项（390 特展态外层 `.way` 文字两行折行、桌面 MY VISIT 链接初始在 fold 下需微滚 66px）列 P2。 | `museum_iframe_1440_inside.png`、`museum_iframe_merge_1920.png`、`museum_iframe_merge_390.png`、`museum_myvisit_mobile390.png`、`museum_myvisit_desktop_screen_scrolled.png` |
| P1-21 | **PARTIAL** | **已解决**：地图只剩 1 个 `.you-here` 红点（`您在此 · 常设入口 C` 或按真实来源 `您在此 · 特展 SE` / `序厅 00`），SVG 内 `当前位置 / 缺失信息 / 未建模 / PLACEHOLDER / 非全馆平面 / 概念尺度` 出现次数全为 0；工程免责声明收敛为底部一行图注；`#skip` 在地图页 `hidden=true, display:none`；SVG 文本出框数为 0；新增 3 个 `.map-jump` 快速跳转按钮（桌面与手机都在屏内且互不重叠，手机无需横滑就能直达 SE/C/00）。HR 模式新增 `.map-hr-note` 三栏真实策展内容，桌面三栏等宽 0 重叠，手机单列可在 `.map-shell` 内滚到底并完整露在 `.way` 上方。**残留**：从常设区域回地图（`loc='collection'`）时，`您在此 · 常设入口 C` 与静态文字 `平台 / LANDING` 叠压（文本框交叠 `325.8px²`），桌面与手机均清晰可见（见第 5 节 P2 优先项）。 | `map_desktop_recheck.png`、`map_from_exhibit_recheck.png`、`museum_map_mobile390_recheck.png`、`hr_map_recheck.png`、`hr_map_mobile390_scrolled_bottom.png` |
| P1-22 | **PASS** | 另开 `--disable-webgl` Chrome 实测内部 `/index.html` 与公开 `/public/index.html` 在 1920 与 390 共 4 组：均自动落到 `/Reading.html` 与 `/public/Reading.html`；`h1 span` 计算样式 `display:block`，标题为干净两行 `光的骨骼` / `THE ANATOMY OF LIGHT` 不再粘连；来源与核验授权改为常显 `.cite-box`（内部 `22/22` 可见、公开 `11/11` 可见），含来源的闭合 `<details>` 数为 `0`（仅 SHA-256 指纹折叠，合理）；4 组 `scrollWidth === innerWidth` 零横向溢出。内部版 `scrollY=1500` 点页眉链接落 `museum/VISITOR.html?to=map` 且 1.8s 后仍为 `state='map'`，**不再弹回 Reading 页顶**；公开版所有 `a[href="index.html"]` 被替换为「当前为纯图文读本模式（未启用 WebGL）」说明文字，可见返回死链为 `0`。 | `nogl_reading_int_1920.png`、`nogl_reading_int_1920_after_header_click.png`、`nogl_reading_pub_390.png`、`nogl_reading_pub_1920.png` |
| P1-23 | **PASS** | 撕票入场死等大幅解决：桌面完整撕票松手→入场 `2.61s`（初稿 9.67s），iframe 内真撕票松手→入场 `2.07s`（初稿 11.15s）；票页 `pointerdown` 前 `loaded()` 为空 `[]`；准备阶段有 `role="status"` 状态文案 `正在布置展厅`、按钮禁用并改为 `正在布置展厅…`、贴纸揭起反馈，点按钮入场总耗时 `1.97s`，「继续进入」失效问题不再存在。准备阶段一次 `360ms` rAF 间隔与短拖后预热 `71.5ms` 尖峰作为性能精修列 P2（见 2.1 节）。 | `take_preparation_stage_ui.png`、`peel_A_short_rebound_settled.png` |

**P1 统计复核**：上表 23 行中 PASS 为 P1-01/02/04/05/07/08/09/10/11/12/13/14/15/17/19/20/22/23 共 **18 项**；PARTIAL 为 P1-03/06/16/18/21 共 **5 项**；FAIL **0 项**。

### 3.2 任务书 B 组关键展陈项补充实测（纸面亮度比、装裱与建筑细部）

**03 C 球纸面「未点亮 vs 点亮」精确亮度比**（同一相机 `jump(3)` 选 C 机位、相同像素盒截图对比，用 PIL 在纯纸格区域取样以排除竹骨干扰）：

| 取样纸格区域 | 未点亮亮度 lum | 点亮后亮度 lum | 亮度比值（点亮/未点亮） | 过曝像素比（lum>245） |
|---|---:|---:|---:|---:|
| `cell_left_mid` | 88.08 | 216.43 | **2.457×** | 0 |
| `cell_right_mid` | 83.92 | 203.47 | **2.425×** | 0 |
| `cell_upper_left` | 107.65 | 202.35 | **1.88×** | 0 |
| `cell_low_left` | 60.64 | 217.97 | **3.594×** | 0 |

- 四个纯纸格全部明显变亮（1.88–3.59 倍）且没有任何过曝白截断，说明 C「点亮」在物理亮度方向上是明确正向的。初采样含竹骨的混合像素盒 `Csel_unlit→Csel_lit` 亮度 `106.89→156.85`（1.47×）也为正向提升；全景 C 点亮代表点亮斑处 `lum=175.6` 高于未点亮 B 代表处 `116.24`。
- **03 其他 B 组项**：三球阶梯高度底/顶分别为 A `1.005 / 4.235m`、B `1.545 / 4.775m`、C `1.945 / 5.175m`，缓步抬升且不再出现 C 悬到 4.2m 高空的三级跳；新增背景横墙 `03 形` 标牌在全景画面内（NDC `[-0.32,0.24]`），射线首命中距离 `17.2797m` 等于标牌自身距离 `17.28m`（无遮挡），右侧老柱子标牌虽 `ndc.x=1.24` 在画外但已被新标牌补足；A/B/C 切换时三球常显、相机 `460ms` 平滑过渡，`close` 切换后正确复位。
- **03 材料台与结构观察器**：材料台样品近景（5 根浅竹条、3 张象牙纸、下方黄铜尺）层次清楚不互相穿插、无摩尔纹黄梳齿（静态合并后 bbox 计数会把独立小件合并，故此项以近景图与 `lab.js` 局部分层放置核对为准）；结构观察器连开两次（每次切 C 点亮后再 Esc 关闭）`contextlost` 计数为 `0`，第二次打开渲染正常温暖纸纹。源码 `observer.js:26–28` 已改为模块级 `sharedRenderer`/`sharedCanvas` 复用，关闭函数不再调用 `forceContextLoss()`（源码注释明确保留上下文），仅重建轻量 scene/model 与 OrbitControls 并在 cleanup 中 `dispose` 其材质，P2-09 根因确已解决。

**02 影院细项补充**：银幕黑位干净，字卡边缘锐利；胡桃声学条深木色配黑底吸音板，左右两侧从地面延伸到银幕顶以上的纵向线条在 1920 主停点构成完整的两侧声学界面的框架；窗帘褶皱垂感自然、色彩深稳。小瑕疵（均列 P2）：座椅靠背仍偏方厚板，坐垫下沿两端有 `.345m` 梁高处外露的 `stepDots` 排灯小亮块像浅米色塑料扣；窗帘 14 折底部的波浪摆边贴近地面几厘米处略显锯齿生硬。截图 `proof/phase07-final/recheck/ch02_acoustic_flank_curtain_clean.png`、`proof/phase07-final/recheck/ch02_seat_legs_closeup_clean.png`。

**04 展陈与展柜玻璃**：04 三块亚麻展墙在 `ch04_main_ui.png` 中形成清晰的左、中远、右三岛节奏，白卡纸+细黑框装裱比例专业，画框在 `ch04_linen_frame_closeup_clean.png` 中不压照片；图录弹窗桌面左右 55%/45% 分栏与 `.plate-stage` 绝对定位图片解决了初稿内高反馈循环（`imgFootOverlapPx=0`）。**玻璃**：01 岛台展柜通透干净（见 P1-04）；但 04 展柜玻璃罩（`ch04_vitrine_glass_clean.png`）侧壁呈较明显的灰白半透明膜感，叠在木台面上的下半截玻璃把木头冲成灰白雾色，且上下两段灰度不同；03 材料台玻璃罩顶沿（`ch03_main_clean.png`）有一条宽白亮带像白塑料盖边。归因为 `lib.glass`（`materials.js:117–128`）白色基色 `0xffffff` + `envMapIntensity:1.75` + `DoubleSide` + `forceSinglePass:true` 配 Fresnel alpha `mix(.05,.46,fresG)` 在双面多层叠面与白环境漫射反射混合下泛乳白（修改建议见 P2 玻璃项）。

**建筑近景核查**：
- **踢脚与墙地交界**：岛台底部内退黑钢底座平直干净、与灰色地坪之间无破面（`arch_skirting_base_closeup_clean.png` 与 `ch01_islands_macro_clean.png`）；01 展墙与地坪交界平整无黑锯齿。
- **吊顶与天窗**：01 顶面混凝土梁板与黑钢灯轨结构清楚（`ch01_ceiling_diffusers_clean.png`）；03 天窗玻璃格透出蓝灰天光（`ch03_main_clean.png`）。
- **EXIT 双门立面与门缝光槽**：双扇门比例端正，中缝竖向暖光条与门楣横向暖光槽构成清晰出口提示，`安全出口 EXIT` 白字在黑牌上高对比可读，无假箭头（`exit_double_door_closeup_clean.png`、`exit_route_end_ui.png`）。小注：楣部灯条微凸像贴上去的灯管，门两侧可补细门框线（P2）。
- **01 的 4 块线稿图版与背板贴合**：4 块图版（`architecture.js:441–444`：`球面骨架与经纬秩序`、`覆面、骨节与透光`、`竹篾交叉与连接示意`、`曲面覆纸的几何分区`）背板嵌入墙面 2mm、正面非共面安装，01 全屏 2,115 条射线共面扫描无任何图版共面命中；近看 `walk_k9_5_ui.png` 图版背板与墙面贴合平整、黑细边利落、底部红短线+中文题名+英文/非实测标注一行清晰。需指出：**右侧 variant 1「竹篾交叉与连接示意」**画心中的竹篾被后画条带的浅色填充擦成一段段断续斜黑短线与小黑块（不像连续竹篾编织），而同墙 **variant 0「曲面覆纸的几何分区」**球面经纬线稿干净清晰——列入 P2 线稿精修项（见第 5 节）。

### 3.3 P2 抽查与全 10 项复核

按任务书要求对 P2 做重点抽查，并顺带把 10 项全部核对完毕，便于第 1 节给出完整 46 项统计。

**P2 合计：PASS 6 / PARTIAL 2 / FAIL 2。**

| 编号 | 结论 | 实测证据与说明 | 截图或核对依据（截图位于 `proof/phase07-final/recheck/`） |
|---|---|---|---|
| P2-01 | **FAIL** | 自动分辨率校准仍只测一次永久锁定且数值更低：实测热身完成后 `fixedScale=0.75`（初稿 `0.8`），画布缓冲由初稿 `[1536,864]` 降到 **`[1440,810]`**（1920×1080 视口下），静止后不回弹原生分辨率。实时帧率：01 `play` 实测 `meanMs=31.44`、`fps=31.8`（主开发 `performance-final` 同项 `33.3`），05 点亮爬升实测均值帧长 `24.69ms`（`40.5fps`）。核显倍率与 30–40fps 本身按约定不报 P0，但「永久固定低清不回弹」这一 P2-01 原问题不仅未改反而降到 0.75。 | `proof/phase07-final/performance-final.json`；`ch01_main_ui.png` |
| P2-02 | **PASS** | 02 遮光帘由初稿 8 折 4.5cm 硬纸板改为 14 折多频褶皱几何并加 sheen 材质，近看有织物柔感与纵向垂坠阴影；下摆波浪略生硬小注列 P2 清单。 | `ch02_acoustic_flank_curtain_clean.png` |
| P2-03 | **PASS** | 03 三球底高由悬殊跳跃改为缓阶梯：A `1.005m`、B `1.545m`、C `1.945m`；主停点三球完整入画构图协调；新增背景横墙 `03 形` 标牌无遮挡可读（老柱面画外标牌已被补足）。 | `ch03_main_clean.png` |
| P2-04 | **FAIL** | 原问题是 `depthWrite:true` 单通道硬切边。本轮在 `exhibits.js:339–354` 改为 `depthWrite=false` + 固定外→内 `renderOrder`，虽然去掉了旧硬切边，却造成**内层花瓣盖外层花瓣、里外颠倒**的新退化（见 4.3 节 C-3 与 `R-P0-01`），副作用远大于原问题。 | `05_petal_order_current_front_macro.png` 对比 `05_petal_order_depthwrite_true_front_diag.png` |
| P2-05 | **PASS** | 正式票根去掉「七人小组 · 署名待确认」与 `COURSE PROJECT`：右栏改为 `七人策展小组`，票底小字改为 `数字文化遗产策展实践 · 非商业票据`（`admission-ticket.js:21` 源码确认无 `COURSE PROJECT`）。引导区顶部 `课程展览` 是真实课程属性说明，不伪造最终署名。 | `p0_ticket_desktop_1920.png`、`take_preparation_stage_ui.png` |
| P2-06 | **PARTIAL** | 票据 SVG 已统一 `font-family="Arial,Microsoft YaHei,sans-serif"`，编号单独用 `font-family="monospace"`（`admission-ticket.js:7,22`），票面中英文层级整齐。**残留**：MY VISIT 卡片图注 `#passes figcaption` 被 `museum-shell/admission.css:30` 的 `font:14px/1.9 Mono` 简写设成不存在的字体名 `Mono`（后续规则只覆盖了字号行高，没覆盖字体族），实测 `getComputedStyle(cap).fontFamily === "Mono"`，英文图注 `THE ANATOMY OF LIGHT` 回退成衬线字体，与左侧中文图注无衬线不一致（截图下方可直接看到）。 | `museum_myvisit_desktop_recheck.png` |
| P2-07 | **PASS** | 纪念票弹窗外框大留白已收：桌面票图 `#visitTicket` 宽 `980px`（左白右红票图占满），卡边仅 `padding:20px 24px`，下方紧接「保存纪念票 · PNG」按钮（`bottom=867.3`），`page.scrollHeight=page.clientHeight=641` 零溢出。手机 390 免滚动完整显示票图与保存按钮（`saveInViewNow=true`，按钮高 42px），iframe 内同样 `saveInDlg=true, saveInInnerIH=true`。 | `desktop_memorial_ticket_dialog_recheck.png`、`mobile390_ticket_dialog_top.png`、`museum_iframe_1440_ticket_dialog.png` |
| P2-08 | **PARTIAL** | 「逐条重复本章问题」已修：`reading.cjs:31` 把 `<p class="question">` 移到每个 `<section>` 顶部只输出一次（实拍页面每章只在章首出现一次红色加粗问题）。**图片体积未修**：内部 `Reading.html` 的 5 张 `<img>` 仍直接引用 `field/01.jpg`（`4.09MB`）、`field/02.jpg`（`4.66MB`）、`field/03.jpg`（`4.17MB`）、`field/04.jpg`（`0.04MB`）、`field/05.jpg`（`0.03MB`）原件，前 3 张合计约 `12.92MB`，仅靠 `loading="lazy"` 延迟加载。 | `nogl_reading_int_1920.png`；文件大小实测 |
| P2-09 | **PASS** | `observer.js` 改为模块级 `sharedRenderer`/`sharedCanvas` 复用同一个 WebGL 上下文与画布，cleanup 中只做 `orbit.dispose()` 与材质 `dispose()`，不再 `forceContextLoss()`；实测连开两次结构观察器（含切 C 点亮）`observerContextLostCount=0`，第二次画面正常。 | `ch03_observer_round1_lit.png`；`observer.js:26–28,93–101` |
| P2-10 | **PASS** | ① `area` 面包屑不再恒显 `COLLECTION`：`motion.js:111` 在 `state==='area'` 时把 `#loc` 写为具体展厅名，实测显示 `01  DIGITAL ART / 数字艺术`；② 地图页 `#skip`「跳过 →」不残留：`hidden=true` 且计算样式 `display='none'`（`#skip` 只在 `entry`/`approach`/`exit` 可跳过短片/过渡态显示，属正常功能）；③ `map.js` 已整体重写，无旧版死代码块。 | `map_desktop_recheck.png` |

以上 P2 结论对应计数：PASS 为 P2-02/03/05/07/09/10（6 项），PARTIAL 为 P2-06/08（2 项），FAIL 为 P2-01/04（2 项）。至此初稿 46 项原问题（P0 13 + P1 23 + P2 10）统计闭合：**PASS 13+18+6=37，PARTIAL 0+5+2=7，FAIL 0+0+2=2**。

---

## 4. 新退化排查逐项结论（对应任务书 C 部分 6 点）

**C 部分 6 点统计：PASS 3（C-1、C-4、C-5）/ PARTIAL 2（C-2、C-6）/ FAIL 1（C-3）。** C-3 的失败项即当前唯一阻断交付的新增 P0。

### 4.1（C-1）01 顶面条形自发光漫光灯槽 `linearCeilingDiffuser` —— 结论：PASS

- **场景与网格**：合并后为单一网格 `Merged_linearCeilingDiffuser`（单个合并 BufferGeometry，不存在多块灯片互相自相交共面的问题）。材质 `emissiveIntensity=0.78`。
- **空间位置不串房间**：世界包围盒 `min=[-10.2, 10.36, -15.63]`、`max=[12.2, 10.40, 8.63]`（Three 坐标，y 为高度），换算为平面坐标即 `plan x ∈ [-10.2, 12.2]`、`plan y ∈ [-8.63, 15.63]`，**完全落在 01 房间边界 `[-11, 13] × [-13, 21]` 内部**，不会伸出墙外到 00/02/03 房间露馅。底面高 `10.36m` 位于顶板底面 `10.388m` 下方约 `2.8cm`，属于贴顶下挂灯槽层，与顶板不共面；01 全屏 2,115 条射线共面扫描未发现顶面灯槽共面闪烁点。
- **亮度与美术观感**：灯槽亮条核心亮度采样盒（如 `(900,200)` 30×10 区域）`lum=228.05`、RGB `[237,227,211]`、`p10≈231.2 / p90≈231.2`（亮度均匀柔和）、`overFrac=0`（**无像素过曝到 >245 截断**；`emissiveIntensity .78` 控制得当）。实拍 `ch01_ceiling_diffusers_clean.png` 中白亮条形槽与深灰混凝土顶板、黑色钢轨形成清晰的「深顶板 + 细黑轨 + 暖白线性灯带」工业建筑层次，位置在 01 梁板与轨道之间排列有序，不显廉价塑料灯条。

截图：`proof/phase07-final/recheck/ch01_ceiling_diffusers_clean.png`。

### 4.2（C-2）地坪颜色改为 `0xd4d0c8` 后的亮度、脏感与反射 —— 结论：PARTIAL

- **材质分配核实**：`materials.js:89` `lib.floor` 颜色改为 `0xd4d0c8`（`honedFloor`，`roughness:1`，`envMapIntensity:.62`）；`architecture.js:348` 中 01 主厅与 02/03/04/05 均使用 `lib.floor`（仅 00 序厅用更深的 `lib.floorDark` `0x8f8c86`）。`lib.floor` 通过 `applyFloorLightEffects` 在片元着色器中叠加解析光效（01 解析球灯反射 + 05 莲花透射光池，无额外 render pass 与灯光）。
- **各房间地面亮度实测（均舒适，不发黑、无过曝）**：

| 房间与位置 | 亮度 lum | RGB / 分布特征 | 评价 |
|---|---:|---|---|
| 02 影院中央过道地面多处取样 | `147.5 / 162.5 / 168.3`（高光反射带处 `195.4`） | RGB 约 `[151,147,142]`–`[198,195,191]`，`p10/p90` 间距仅 6–20 | 地面有柔和光泽反射层次、亮度舒适，不发脏，无死黑块（截图 `ch02_main_clean.png`） |
| 04 主厅地面（正式采样盒） | `153.74` | RGB `[165,152,133]`，`p10=143.5, p90=165.8, std=8.21`，`overFrac=0` | 温暖明亮的摄影展灰米色地面，洗墙光与展墙亮度匹配 |
| 05 暗场地面（正式采样盒 `darkFloor`） | `138.37` | RGB `[139,138,136]`，`p10=132.1, p90=144.1, std=4.4`，`overFrac=0` | 暗场地面依然保持干净中灰可读，不会与黑底融为一体，也无脏污斑块 |
| 05 点亮后地面光池 | 光池左侧 `166.1` | 加性透射光池 + 几何网架投影，行相邻亮度最大跳变 `floorRowStepMax=16.98` | 无初稿硬直色差拼缝线，过渡柔和自然 |

- **未达标子项（PARTIAL 原因）**：01 主球正下方的红灯笼地面反射**不够自然**——地面出现一大片均匀鲑鱼粉/暖橘色光池（取样 RGB `[193,155,129]`、lum `163.5`），上面叠加对比偏硬的深色放射状竹骨阴影纹，近看像在地坪上刷了一块粉色颜料再画上黑色蛛网线条，而不是能看到红纸色块与竹架结构的半光泽地面反射。根因是 `materials.js:295–298` 的 `applyFloorLightEffects` 用「解析 ray-sphere 球体近似」计算反射颜色（反射的是平滑球体色而非真实纸块/竹骨图案），而基材本身 `roughness:1` 不产生真实的粗糙镜面反射。
- 处理：地坪亮度舒适与 05 地面无硬缝均通过；01 反射自然度单列为剩余 P1 子项 `R-P1-06`（对应 P1-03 PARTIAL）。

截图：`proof/phase07-final/recheck/ch02_main_clean.png`、`proof/phase07-final/recheck/ch04_main_clean.png`、`proof/phase07-final/recheck/ch05_dark_clean.png`、`proof/phase07-final/recheck/ch05_lit_end_clean.png`、`proof/phase07-final/recheck/ch01_floor_reflection_clean.png`。

### 4.3（C-3）05 花瓣 `transparent:true, depthWrite:false` 外→内叠透 —— 结论：FAIL（确认新退化，列为当前唯一阻断交付 P0）

**四个子问题逐一回答：**
1. **前后花瓣叠合关系是否正确、有没有内层花瓣错误盖住外层（透视颠倒）？——有，且非常严重。** 物理上位于前面的外层花瓣被后画的内层花瓣以约 `.908` 的高不透明度覆盖。
2. **竹骨与花瓣遮挡是否正常？——不正常。** 内层交叉竹骨弧线与横向档线透过/叠画在前景外层花瓣表面，外圈竹骨线也被上层半透明纸冲淡发灰，呈现 X 光透视式的线框叠影。
3. **相邻章节切换是否有透明排序跳变？——排序参数本身不随切章跳变。** 实测在 05 点亮状态下 `jump(4)` 再 `jump(5)`，莲花纸层 `PAPER_PAPER_L1…` 的 `renderOrder`（`10, 11, 12, 13…`）与 `depthWrite=false` 在切章前后**逐项完全相同**，主渲染器 MSAA `antialias=true`。即排序错误是一个**常驻、固定的里外颠倒**，不会因切章突然互换顺序，也不会因切章额外触发一次排序跳变。（另记录事实：`jump` 重进 05 后 `ignition` 被重置为 `0`，莲花回到未点亮初态，需重新点亮，这是章节动线重置行为而非透明排序跳变。）

#### 根因定位（精确到文件与行，`lotus.js` 文件字节未改）

- `lotus.js` 文件本身 SHA-256 与 P6 完全一致（未违约改文件），其内部原本写的是 `transparent:true, opacity:.908, depthWrite:true, forceSinglePass:true`。
- 问题出在 **`exhibits.js:339–355`** 的非破坏 wrapper 在运行时改了材质实例属性：
  - 第 339 行：`paperLayers.sort((a, b) => b.userData.meanR - a.userData.meanR)`，注释写明 `// outer shells drawn first, inner shells blended over them`；
  - 第 341 行：`m.renderOrder = 10 + idx`（外半径大的 `renderOrder=10` 先画，内半径小的 `renderOrder` 更大后画）；
  - 第 354 行：`mat.depthWrite = false`（关掉了 `lotus.js` 原本开启的深度写入，而 `depthTest` 仍只针对不透明物体深度）。
- **为什么这必然画成「里外翻转」**：透明混合（`transparent:true`）遵循画家算法（Painter's Algorithm），必须**先画远的、后画近的**，后画的半透明颜色才能正确叠在先画的颜色之上。对于从外部观看的莲花灯，**内层花瓣离相机更远、外层花瓣离相机更近**。这里代码却故意把外层排前（`10`）先画、内层排后（更大数字）后画——画家顺序画反了！再叠加 `depthWrite=false` 使先画的外层花瓣不写入深度缓冲，后画的内层花瓣不会被外层挡住，直接以 `.908` 不透明度盖在外层表面。结果就是内层芯部的亮白暖光与交叉竹骨线「贴」到了观众眼前这层花瓣的正面，外层自己的朱红花尖晕染和莲花印花反而被洗淡。

#### 对照实验与像素级证据（同一相机、同一 3D 场景纯内存 A/B 对照）

为排除机位差异，我在同一相机位用纯内存切换 `mat.depthWrite`（渲染截图后已通过 `__pmRestore()` 恢复原属性，工程文件未改）渲染两张图对比：

| 对比区域 | 当前状态 `depthWrite:false` vs 参考 `depthWrite:true` 像素亮度差 >12/255 的像素比例 | 平均绝对亮度差（0–255） |
|---|---:|---:|
| 正面近景花瓣区域 | **49.6%** | **35.66** |

- 正面近景对比：`05_petal_order_current_front_macro.png` 中前景大片外瓣被洗成浅白、内部亮芯和交叉斜线直接浮在表面；而参考 `05_petal_order_depthwrite_true_front_diag.png` 中前景外瓣朱红花尖晕染饱满、莲花印花清晰、前瓣正确遮挡后瓣。
- 侧面近景对比：`05_petal_order_current_side_macro.png` 同样显示当前把前侧外瓣冲淡盖没，而 `05_petal_order_depthwrite_true_side_diag.png` 的前后层次明确。
- 主停点常规视角（`ch05_lit_end_clean.png`）远看仍有暖白到朱红尖端过渡，但纸面印花与朱红层次对比比初稿同机位被削弱，中央交叉亮芯线突出；暗场未点亮西望（`ch05_dark_look_west_clean.png`）在浅灰象牙纸面上直接看到内部多圈深竹骨弧线和横档线交叉叠加，像线框骨架贴在纸外。

全部对照与实拍截图路径（均在 `proof/phase07-final/recheck/` 下）：
`05_petal_order_current_front_macro.png`、`05_petal_order_depthwrite_true_front_diag.png`、`05_petal_order_current_side_macro.png`、`05_petal_order_depthwrite_true_side_diag.png`、`ch05_dark_look_west_clean.png`、`ch05_lit_end_clean.png`。

#### 修复建议（严格遵守 `lotus.js` 冻结，只改 `exhibits.js` wrapper）

1. **首选稳妥方案（改动最小、立即可验证）**：在 `exhibits.js:351–355` 中**删除 `mat.depthWrite = false`**，恢复使用 `lotus.js` 自带的 `depthWrite:true`。对于同心外大内小的花瓣层壳，从外部看外层几何总是在内层之前，开启深度写入后外层会正确通过深度测试挡住内层——上面 `depthWrite:true` 参考图已经实证前瓣遮挡恢复正常。
2. **若同时要缓解原 P2-04 的硬切边**：方案 1 基础上保持内层先画、外层后画的 `renderOrder`（把 `sort` 改为 `a.userData.meanR - b.userData.meanR` 内→外），并开启 `mat.alphaToCoverage = true`（已实测主渲染器 `antialias=true` 开启 MSAA，支持 alpha-to-coverage），用 MSAA 覆盖采样柔化半透明花瓣交界，替代粗暴的全局 `depthWrite:false`。
3. **不建议继续用固定 `renderOrder` 配 `depthWrite:false` 按层平均半径排序**：花瓣层片不是完整同心球壳，环绕到侧面或背面时层间距离关系会局部交错，固定按 `meanR` 排序无法保证任意视角正确。若团队坚持纯 alpha 混合不要深度写入，则需拆分到单瓣 mesh 按视空间深度每帧动态排序（开销与复杂度高，收益不如方案 1/2 稳定）。
- **验收标准**：同机位重拍正面/侧面 macro 对比图，前瓣朱红晕染与印花恢复清晰、内层交叉线不再压在前景花瓣上；从 360° 环绕观察无前后跳变；暗场象牙纸花瓣干净不透内部骨架线。

### 4.4（C-4）03 三球常显后选 A 阶段其他两球是否抢戏 —— 结论：PASS（专业判断：不抢戏，秩序清晰）

- **实测与画面**：在 03 点击「A 裸骨」选中 A 后实拍 `ch03_A_selected_three_visible_ui.png`：A 球完整居中占据画面中央（画面横向约 `x=600..1320`），前景聚焦干净，**B、C 两球完全位于右侧画幅之外，没有任何一颗进入初始 A 特写画面与 A 争夺视觉主体**。三球在场景中并未隐藏（`ASelectedVisibility=[true,true,true]`），不存在「凭空消失再突然出现」的廉价切换。
- **环绕过程中的表现**：选中 A 后用 Orbit/拖动环绕观察，B 或 C 会随视角自然进入背景深处，相机有 `460ms` 平滑过渡，层次符合真实展厅里「三件同系列作品并置在同一空间」的观看逻辑。
- **我的专业判断**：当代艺术馆的形态对照展（同族灯笼 A/B/C 三阶段并置）不应为了突出单件而把其余两件用硬切隐藏——隐藏会破坏空间真实感，也容易让观众误以为模型丢失。现在的处理（切到 A 时镜头推近对准 A 使 B/C 自然落在画幅外，环绕时允许它们进入背景）是正确的展陈镜头语言，不抢戏也不混乱。
- 次要角度小注（不算缺陷）：在 A 特写这一偏低仰视角度下，背景墙上的 `03 形` 标牌上半部被 A 球顶局部遮挡（`03` 与部分笔画可见），属正常前景遮挡；在 `03` 全景主停点 `03 形` 标牌完整无遮挡可读，已满足导览识别。

截图：`proof/phase07-final/recheck/ch03_A_selected_three_visible_ui.png`、`proof/phase07-final/recheck/ch03_main_clean.png`。

### 4.5（C-5）底栏融合（`in-iframe` 与母馆 `.way`）在三种尺寸下是否贴合、是否遮挡按钮 —— 结论：PASS

在母馆 `/museum/VISITOR.html` 内嵌 AL iframe 的真实 `exhibit` 状态下实测（矩形已换算为外层页面视口坐标）：

| 视口尺寸 | iframe 尺寸（高/宽） | iframe 内 `footer` 底（外层坐标） | 母馆 `.way` 顶 | footer 与 `.way` 缝隙 / 重叠 | 内 `aside` 与 `footer` 间隙 / 重叠 | `#intro` 与 `aside` 重叠 |
|---|---:|---:|---:|---|---|---:|
| 1440×900 | `856 / 1440` | `856` | `856` | **`0 / 0`**（无缝贴合） | `10px / 0` | `0` |
| 1920×1080 | `1036 / 1920` | `1036` | `1036` | **`0 / 0`** | `10px / 0` | `0` |
| 390×844 | `800 / 390` | `800` | `800` | **`0 / 0`** | `8px / 0` | `0` |

- **不遮挡 `#end`、展签按钮、纪念票按钮的实测**：
  - 1440×900 iframe 内 05 点亮后 `#end` 底为外层坐标 `786`，`footer` 顶 `808`、`.way` 顶 `856`：`#end` 与 `.way` 重叠 `0`、与内 `footer` 重叠 `0`。iframe 内 `#leave` 按设计隐藏，`#end` 显示 4 个统一细线按钮（纪念票、熄灭、继续参观、返回博物馆大厅）。
  - 390×844（真触屏 `isMobile:true`）iframe 内 03 选 C 后 `aside` 8 个按钮**全部在 `aside` 盒与视口内（`badButtons=0`）**，`aside` 底 `742` 距内 `footer` 顶 `750` 留 **8px 间隙**（截图 `museum_iframe_390_ch03_aside_ui.png`）。
  - 同 390 iframe 内 05 点亮后 `#end` 范围 `y=614..742`，距内 `footer` 顶 `750` 有 **8px 间隙**、重叠 `0`；`#end` 内可见的 4 个按钮**全部在 `#end` 盒内**（`badBtnCount=0`），`纪念票` 按钮底 `731` 完全可见（截图 `museum_iframe_390_end_ui.png`）。点 `#ticket` 打开纪念票弹窗时 `#saveTicket` 按钮在桌面 iframe 内 `saveInDlg=true, saveInInnerIH=true`（不遮挡）。
  - 三尺寸下 iframe 内 `document.documentElement.scrollWidth <= innerWidth` 全为 `true`（内部无横向溢出）。
- **P2 小注（不影响本项通过，因不遮挡内层任何按钮）**：母馆外层 `.way` 自身的排版在 390 特展态（固定高 `44px`）下，5 个按钮文字全部折成两行（`Range` 实测 `lineBoxes=2`：`← 返回博物/馆`、`馆/藏`、`MUSEUM/MAP`、`MY/VISIT`，`#loc` 省略成 `CURRENT EXH…`）。字形底 `838.5px` 未超出视口底 `844px`（余 5.5px 未裁字），但断词难看（「博物馆」「馆藏」被拆行），已列入第 5 节 P2 优化清单。

截图：`proof/phase07-final/recheck/museum_iframe_1440_inside.png`、`proof/phase07-final/recheck/museum_iframe_merge_1920.png`、`proof/phase07-final/recheck/museum_iframe_merge_390.png`、`proof/phase07-final/recheck/museum_iframe_mobile390_inside.png`、`proof/phase07-final/recheck/museum_iframe_390_ch03_aside_ui.png`、`proof/phase07-final/recheck/museum_iframe_390_end_ui.png`。

### 4.6（C-6）母馆新地图与 HR `.map-hr-note`、以及无 WebGL 模式 —— 结论：PARTIAL（仅地图一处标签压字，其余全通过）

- **新地图整体框架（通过部分）**：
  - 目的地数 `.map-destination = 3`（SE 特展 AL 红 / C 常设 GA 蓝 / 00 序厅免门票），全图仅 **1 个 `.you-here` 位置标记**（红圈 + `您在此 · ...` 文字，与图例中「您在此（唯一位置标记）」语义统一）。
  - AL 红 / GA 蓝颜色编码清晰（顶部图例、蓝色通道与红色指引虚线一致）。
  - 从大厅回地图与从已入场特展回地图时，`overlaps` 均为 **`0`**（`mapFromExhibit` 实测 `hereLabel='您在此 · 特展 SE'`、`overlaps=[]`）；所有 `<text>` 均不超出 SVG 边界（`outSide=[]`）。
  - 免责声明收敛为一行底部图注；无 `当前位置 / 缺失信息 / 未建模 / PLACEHOLDER`；`#skip` 隐藏；新增 3 个 `.map-jump` 按钮桌面与手机都在视口内且互不重叠（手机 390 `jumpOverlapSum=0`、`jumpsAllInView=true`、`docSW=390`）。
- **地图扣分点（PARTIAL 原因）**：从常设馆藏区域进入地图（`loc='collection'`）时，`herePos` 取在 `[638,286]`，`here-label` 放在其右上方，恰好与 `map.js` 里静态写的 `<text x="684" y="260">平台 / LANDING</text>` 叠在一起——实测两段 `<text>` 的屏幕矩形交叠面积 **`325.8px²`**，桌面 1440 与手机 390 截图上都清楚看到红色 `您在此 · 常设入口 C` 压着黑色 `平台 / LANDING`（`map_desktop_recheck.png` 局部约 `(615,326)`、`museum_map_mobile390_recheck.png`）。建议移动 `hereLabel` 偏移到点的下方空白处，或把 `平台 / LANDING` 右移至 `x≈715`，修后用 `<text>` 矩形两两不相交做硬断言。
- **HR `.map-hr-note`（通过）**：点击真 `#hr` 按钮跳转 `?to=map` 且 `sessionStorage['xl-mode']='hr'`，副标题显示 `HR 作品导览 · 依据数字建筑模型空间关系`。
  - 桌面 1440×900：三栏等宽（`grid-template-columns` 约 `435.2px` 三列），3 个子块之间交叠 `0`，`noteInShellHoriz=true` 不撑破 `.map-shell` 左右边界，`docSW=1440`、`docSH=900`（整页一屏放下无需滚动）；三栏文字底部在 `822.5px`，位于 `.way` 文字区上方（`.map-hr-note` 盒底部内边距与 `.way` 顶部透明渐变起点有 12.5px 接触，但无文字重叠，见 `hr_map_recheck.png`）。
  - 手机 390：`.map-hr-note` 变单列（`grid-template-columns: 362px`），3 个子块纵向排列交叠 `0`、`docSW=390`；`.map-shell` 自身为 `overflow:auto` 滚动容器，向下滚动到底后最后一栏文字范围 `y=613.5..720.3`，**完整落在 `.way` 顶 `762` 上方**（`fullyVisibleAboveWay=true`，截图 `hr_map_mobile390_scrolled_bottom.png`）。初始视口底部露出 `策展命题` 小标题边缘，自然提示下方还有内容可滑。
- **无 WebGL 模式（通过）**：另开 `--disable-webgl` Chrome 实例实测内部 `/index.html` 与 `/public/index.html` 在 1920 与 390 下均自动跳转落 `Reading.html` / `public/Reading.html`（`r6b` 4 组 `path` 全部匹配），`h1 span` `display:block`，来源与授权 `.cite-box` 默认全部可见（内部 `22/22`、公开 `11/11`），无死循环（内部页眉链接改为 `前往母馆导览 ↗` → `museum/VISITOR.html?to=map`，点击后不返回 Reading；公开版 `index.html` 链接全部替换为说明 `<span>`，可见 `index.html` 死链为 `0`），横向溢出 `0`（`sw == iw`）。各项数据与截图见第 3.1 节 P1-22 行。

截图：`proof/phase07-final/recheck/map_desktop_recheck.png`、`proof/phase07-final/recheck/museum_map_mobile390_recheck.png`、`proof/phase07-final/recheck/hr_map_recheck.png`、`proof/phase07-final/recheck/hr_map_mobile390_recheck.png`、`proof/phase07-final/recheck/hr_map_mobile390_scrolled_bottom.png`、`proof/phase07-final/recheck/nogl_reading_int_390.png`、`proof/phase07-final/recheck/nogl_reading_pub_1920.png`。

---

## 5. 仍然存在的真实问题清单

### 5.0 清单口径与明确不重报的内容

- 本节只列**本次复检测试中真实复现且仍存在**的问题。每条给出截图路径（均为 `proof/phase07-final/recheck/` 下文件）、视口、复现步骤、根因位置与修改建议。
- **明确不作为问题重复上报的已声明合理边界（遵守任务书第 5 条纪律）**：
  1. 未获授权的真实工艺影片尚未摄制、银幕使用明确标注「未使用模拟影像」的字卡——这是研究伦理红线，不是内容缺失造假（本次公开版无 `field/` 照片、`museum/light` 不含内部图，均判合规通过）。
  2. V2Fun 等锁定 GLB 模型自身的内部花瓣微叠面或几何细节——01 共面扫描中发现的 `V2Fun_bloom_MESH` 自身两壁相距 16mm、GLB `Glass` 11mm 厚度等是模型厚度/内部结构，未报为建筑共面 Bug。
  3. 核显硬件倍率 `<1` 以及集成显卡上约 32–40fps 本身——不报为 P0 性能造假或阻断 Bug，只在 P2-01 如实记录「永久锁低分辨率 `0.75` 不回弹」这一代码策略问题。
  4. 团队最终署名形式未经最终授权确认、不伪造署名——票面现写「七人策展小组 / 数字文化遗产策展实践 · 非商业票据」诚实合规，不报 P2-05 以外的署名问题（P2-05 本身已 PASS）。
  5. 母馆 `/museum/VISITOR.html` 点 `#enter` 落到「选择访问方式」页——Phase 03 指定流程与硬合同，不报问题。
  6. 母馆已持 GA 票再点「馆藏」会再次显示 GA 检票页——原报告 4.1 矩阵已记录为既有合同行为（点「取消入场」实测干净返回地图/大厅、无死循环），不报为缺陷。
- **源码同步提醒**：母馆 `museum/` 目录下的 `VISITOR.html`、`motion.js`、`motion.css`、`admission.css`、`map.js` 等是由 `museum-shell/` 经构建同步生成的产物。凡下文涉及母馆壳层的修改建议，请改 **`museum-shell/` 源文件**后按工程 `AGENTS.md` 流程同步构建发布；AL 展厅本体则改根目录源文件后执行 `node build.cjs`（本复检全程未执行构建或修改任何文件）。

### 5.1 P0（阻断交付）——共 1 项（新增，非初稿 13 项残留）

#### `R-P0-01` 05 莲花花瓣 `depthWrite=false` 配合外→内 `renderOrder` 画反画家顺序：内层花瓣盖住外层花瓣、里外透视颠倒

- **严重度与现象**：05 尾厅莲花是全展的压轴视觉高潮。当前开灯后前层外瓣被内层亮芯与交叉线洗淡、朱红晕染与莲花印花对比被削弱；在特写与侧面近景下呈现明显的「X 光透视 / 花瓣里外翻转」，暗场未点亮时内层竹骨弧线与横档线直接叠在前景象牙纸花瓣上。经对照实验证实这是 `depthWrite:false` 改法造成的明确渲染 Bug，而非艺术风格选择。
- **截图证据**（同一相机内存 A/B 对照 + 实拍）：
  - `proof/phase07-final/recheck/05_petal_order_current_front_macro.png`（当前：前景外瓣发白、内层亮芯与交叉线浮在正面）
  - `proof/phase07-final/recheck/05_petal_order_depthwrite_true_front_diag.png`（参考 `depthWrite:true`：外瓣朱红晕染与印花饱满、前瓣正确挡后瓣）
  - `proof/phase07-final/recheck/05_petal_order_current_side_macro.png` 与 `proof/phase07-final/recheck/05_petal_order_depthwrite_true_side_diag.png`（侧面同样对比）
  - `proof/phase07-final/recheck/ch05_dark_look_west_clean.png`（暗场西望：内层多圈竹骨弧线叠在前景纸瓣上）
  - `proof/phase07-final/recheck/ch05_lit_end_clean.png`（主停点亮后视角）
- **视口**：1920×1080（桌面 Chrome，硬件 WebGL2）；在母馆 iframe 内同样存在（共享同一份 `exhibits.js` 逻辑）。
- **复现步骤**：
  1. 通过本地 HTTP 服务打开 `/index.html`（内部版或 `/public/index.html` 均可），用「无障碍入场」或撕票进入展厅。
  2. 点击底部 `05 光` 进入尾厅，点击左侧 `aside` 的「点亮一盏灯」，等待约 8s 点亮完成（`ignition≈1`）。
  3. 在尾厅将视线靠近莲花正面（滚轮微调前进，或用 `#scrub`/路线进入近观位置），观察前景外层花瓣：可见后层亮芯与交叉斜线叠在最外层花瓣表面、前瓣边缘与局部区域偏白洗淡；对比工程人员在自己临时会话里把 `PAPER_PAPER_L*` 花瓣材质 `depthWrite` 临时设为 `true` 后重渲染的画面（花瓣区域有 `49.6%` 像素亮度差 >12、平均绝对差 `35.66`），即可确认当前叠合顺序相反。
  4. 点「熄灭」回到暗场，向左转动视线观察花瓣侧面（`ch05_dark_look_west_clean` 对应视角），可见内部多圈竹骨弧线和横档线直接画在前景浅色花瓣上。
- **根因位置**：`exhibits.js:339`（`meanR` 从大到小排，外层先画）+ `exhibits.js:341`（`m.renderOrder=10+idx`）+ `exhibits.js:354`（运行时覆写 `mat.depthWrite=false`，覆盖 `lotus.js` 的 `true`）。`lotus.js` 文件本身未改（SHA 与 P6 一致）。
- **修复建议与验收**：只改 `exhibits.js` wrapper（不动锁定 `lotus.js`）——删除 `mat.depthWrite=false` 恢复深度写入，并将纸层顺序设为内→外（`a.userData.meanR - b.userData.meanR`）或交由深度缓冲；如需缓解原 P2-04 硬切边，在 `depthWrite:true` 下开启 `mat.alphaToCoverage=true`（MSAA `antialias:true` 已实测开启）。具体原理与方案取舍详见第 4.3 节。修后必须用同机位正面/侧面/暗场 macro 截图验收前瓣朱红晕染与印花恢复、前景不透内层交叉线，再运行 `node build.cjs` 并同步生成 `public/`、`museum/light/`。

### 5.2 P1（明显影响专业品质）——共 7 项

本节 7 项与第 3.1 节 P1 PARTIAL 项的对应关系：`R-P1-01` ↔ P1-06 PARTIAL，`R-P1-02`（本轮 wrapper 新色偏，P1-13 逻辑本身 PASS），`R-P1-03` ↔ P1-16 PARTIAL，`R-P1-04` ↔ P1-18 PARTIAL，`R-P1-05`（本轮谢幕卡新功能指向错误，P0-02 离场主流程 PASS），`R-P1-06` ↔ P1-03 PARTIAL，`R-P1-07` ↔ P1-21 PARTIAL（也是 C-6 PARTIAL 的原因）。

#### `R-P1-01` 01 行走段 k=8.5–12.5 仍甩头离开主灯、近距离看墙（对应 P1-06 PARTIAL）

- **截图证据**：`proof/phase07-final/recheck/walk_k8_5_ui.png`、`proof/phase07-final/recheck/walk_k9_5_ui.png`、`proof/phase07-final/recheck/walk_k10_5_ui.png`（近看墙与两张近切图版）；良好构图对照 `proof/phase07-final/recheck/walk_k7_5_ui.png`（主球充满画面中心）。
- **视口**：1920×1080。
- **复现步骤**：进入展厅到 01 后，用脚本 `window.tour.routeSeek(k)` 依次以 `k=8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5` 步进观察（或在 01 停点点「沿动线行进」正常播放经过这一段）：k=8.5 起主球离开画面，`walk_k10_5_ui.png` 里左半是一张被切边的近景图版、右半是大片空墙。
- **实测数值**：上述 9 个半格采样 `coreOnScreen` 全为 `false`；中心射线在 k=10.5 命中 `Merged_fairWall` 距离仅 `3.825m`、k=11 命中 `Merged_fairWallWarm` 仅 `3.445m`、k=10 打墙图版 `4.09m`；0.5k 单步转向峰值 `21.14°`（k=10.5，k=10 为 `20.22°`、k=11 为 `20.63°`）。`angles` 在 8–12 区间仍为 `0→22→52→92→134→167.5°` 的大幅 U 形折返。
- **根因**：行走相机目标点/角度样条在该段仍指向东侧墙区域再折回（`museum.js` 中路线角度表与 `paint` 的目标插值段，非 `layout.json` 冻结项）。
- **修改建议**：在不改 `layout.json` 路线点的前提下，调整 `museum.js` 非冻结的行走注视目标与角度插值：让 k=8–12 段视线沿一条平滑弧从主球过渡到「岛台展品群 + 柱面字标 + 一侧墙线稿」的中景（而非贴近 3.4m 正对墙面），每 0.5k 视角变化控制在 ≤6–8°，使主球或明确展陈主体在中心 ±30° 锥角内停留时间占比 ≥80%。改后跑 `node build.cjs`、`node check-route.cjs`（保持身体/眼点净距硬断言）并用 `routeSeek` 采样确认 `coreOnScreen` 或主体展项持续在场。

#### `R-P1-02` 03 C 球未点亮纸色呈烟灰褐像烟熏玻璃，点亮常数加光冲淡局部纸纹（本轮 wrapper 新色偏）

- **截图证据**：`proof/phase07-final/recheck/ch03_C_unlit_clean.png`（C 未点亮特写：纸格呈深烟灰褐色，明显比左侧 B 球的米白纸暗灰）、`proof/phase07-final/recheck/ch03_main_clean.png`（全景右侧 C 球发褐）、`proof/phase07-final/recheck/mobile390_ch03_C_ui.png`（手机 390 上同样明显呈灰褐色罩面）；点亮后 `proof/phase07-final/recheck/ch03_C_lit_clean.png`、`proof/phase07-final/recheck/mobile390_ch03_C_lit_ui.png`（暖亮，但局部纸格 `p10/p90` 很窄如 `217.1/218.0`，纤维细节被拉平）。
- **视口**：1920×1080 与 390×844 均复现。
- **复现步骤**：进入展厅跳到 `03 形`，在 `aside` 点「C 成灯」（先不点「点亮」）：观察 C 球纸面颜色——未点亮 C 呈烟灰褐半透明感，像烟熏玻璃而非未点亮的米白宣纸；再点「点亮」，C 确实变亮（纸格亮度比 1.88–3.59× 已达标），但部分亮区变成较均匀的奶油色发光面。
- **实测数值与根因**：`exhibits.js:385` 给 C 包了一层片元后处理：`outgoingLight = outgoingLight * mix(vec3(.23,.25,.32), vec3(1.0), power) + vec3(2.8,1.75,.52)*(0.62+0.85*spot)*power;`。`power=0`（未点亮）时纸面光被乘到原来的 `0.23–0.32` 倍，蓝系数 `.32` 大于红 `.23` 使色偏冷灰褐（实测未点亮纸格 RGB 如 `(72,59,42)`、`(101,86,66)`，亮度 `83–107` 低于未点亮 B 的 `lum≈116` 且色温更沉）。`power=1` 时存在 `0.62` 的恒定加光地板项（`vec3(1.74,1.09,0.32)` 起跳），叠加在所有区域上抬高了暗部底色、压缩了纸纤维明暗差（所以未过曝但局部 `std` 仅约 9）。
- **修改建议**：只改 `exhibits.js` 的 C wrapper，不改锁定的 `paper.js`：
  1. 未点亮倍率不要降到 `.23,.25,.32`——让未点亮 C 与 B 一样使用 `paper.js` 自然纸色（例如 `mix(vec3(.90,.89,.87), vec3(1.0), power)`，仅保留极轻微的环境暗部区分），使观众能一眼看出「未点亮就是白纸、点亮后才发光」，而不是「灰玻璃变成灯」。
  2. 点亮项减少均匀常数地板、更多由 `spot`/透射分布驱动（例如把 `0.62+0.85*spot` 调整为 `0.30+1.15*spot` 并相应微调总增益），让纸格纤维与竹骨背光暗影保留层次；保持「B 不常亮、C 点亮亮于未点亮且过曝率 0」现状不破坏。

#### `R-P1-03` 移动端竖屏水平视野仍只有 42.28°，竖直 FOV 被顶到 79.84°（对应 P1-16 PARTIAL）

- **截图证据**：`proof/phase07-final/recheck/mobile390_ch01_pins_ui.png`（390 的 01 主停点：主球在正中，左侧鱼只露一部分、右侧莲花在边缘，柱面字与展柜在画外；UI 本身已无叠盖）、`proof/phase07-final/recheck/mobile320_ch00_ui.png`（320 的 00：鱼灯尾鳍贴近并被左屏边裁掉一角）。
- **视口**：390×844、320×800（`isMobile:true, hasTouch:true`）。
- **复现步骤**：用手机竖屏 context 打开展厅无障碍入场，在 00 观察鱼灯完整性，再点 `01 骨` 看主停点构图；控制台读取 `window.tour.inspect.summary().eye` 的 `fov` 与 `hFov`。
- **实测数值与根因**：390 下四章（00/01/03/04）实测均为 `fov≈79.84°`（垂直视场角）、`hFov≈42.28°`（水平视场角）、`aspect=0.4621`。`museum.js:295–299` 的 `field()` 虽然把竖屏 `capH` 渐近线设为 `tan(32°)`（理论 hFOV 上限 64°），但随后用 `capV=Math.tan(rad(portrait?40:33))`（即竖屏 `tan(40°)`）去软压 `rawV=tanH/aspect`——竖向先被顶到 `tan(40°)` 对应的 `vFOV≈80°` 上限，水平 `tanH_eff = tanV*aspect` 随之只剩约 `0.388`（`hFov≈42.3°`）。这和初稿「锁死竖向 FOV 上限、挤压水平角」是同一个机制，只是把竖向帽从 74° 抬到了 80°。
- **修改建议**：竖屏分支不要先用 `capV` 压垂直角再反推水平角；应当先确定竖屏目标 `hFOV`（建议 `52–58°`）反推 `tanH`，再令 `tanV = tanH / aspect`（或显著放宽 `capV` 并配合非冻结的竖屏机位补偿表：相机沿视线后退约 `1.0–1.5m` 并用光轴 `setViewOffset` 微调构图，避免鱼/球/柱三者关系全丢）。修改后必须跑 `node check-route.cjs` 确认后退机位不穿墙、眼点与身体净距硬断言全过，并复测 320/390 的 `hFov` 达 ≥52°。

#### `R-P1-04` 公开版（即母馆 iframe 嵌入版）04 部分线稿图版线色过淡远观隐没、交叉图叠框互穿（对应 P1-18 PARTIAL）

- **截图证据**：`proof/phase07-final/recheck/pub_ch04_main_clean.png`（公开版 04 主停点：左墙球面线稿清晰，右墙两块图版远看几乎只剩极浅的灰影，像空白卡纸）、`proof/phase07-final/recheck/pub_ch04_plates_closeup_clean.png`（左墙 01 球架线稿较好，02 截面+标尺图线条浅灰、留白偏大）、`proof/phase07-final/recheck/pub_ch04_panel_right_closeup_clean.png`（右墙局部图版：多组倾斜矩形外框透明叠画、线条互相穿插，椭圆与斜线交叠杂乱）。
- **视口**：1920×1080。
- **复现步骤**：打开 `/public/index.html` 无障碍入场后点 `04 人与城`（或从母馆进特展到 `04`，因为 `museum/light/index.html` 与公开版逐字节一致）：先站主停点看三块展墙图版整体可读性，再走近右墙图版看交叉线稿细节。
- **实测确认与根因**：图版 Canvas 纹理为 `960×803 / 960×720` 等规格，画心只占外框卡纸的一部分（实测画心平面宽约 `0.62–1.01m`，外套卡纸宽约 `0.87–1.08m`，由两层相距 `0.03m` 的平行面组成、无共面闪烁）；线条墨色在部分图版中用了偏浅灰细线，经过展厅照明与 sRGB/色调映射后在 5–8m 外对比度掉到接近卡纸底色；交叉图把多组条带的轮廓线无遮挡地叠画，缺乏「上条压下条」的前后遮挡。外层卡纸底部说明第二行小字（「公开研究图版（几何示意）· 非田野摄影」）字号与墨色偏淡。**再次强调：公开版不放内部照片、不写假数据、明确标「非田野摄影」完全正确，此处只批评线稿的美术完成度与可读性。**
- **修改建议**：只改 `facilities.js` 的 `publicPlateTexture` 与卡纸注记参数（纯 Canvas 2D 数学绘制，不新增任何外部图片文件，严守公开 19 文件白名单与无媒体约束）：
  1. 主轮廓线统一用深墨 `#1f201e` 并按层级设线宽（960px 画布上主线 `2.5–4px`、次线 `1.8–2.5px`），辅助构造线最浅也不要低于 `#6f706b`；让图样主体占画心面积 `70%–85%`（放大右墙两幅和截面标尺图的图形占比）。
  2. 竹篾编织/交叉类图版改用「整条画下层的实色纸底带+墨线 → 再画上层条带的实色纸底带+墨线压住交叉点」的分段实色叠画法，表现真实的「一挑一压」而不是透明线框互穿。
  3. 外层卡纸底部题名行与说明行字号放大 25%–30%、副注墨色加深到 `#3a3b37`（修改 `matLabelTexture` 相关参数，继续保持只在外层卡纸印一次说明、不在画心内重复印标题）。改后跑 `node build.cjs` 并用 `public-qa.cjs` 断言确认白名单未变。

#### `R-P1-05` 谢幕卡「来源与展签」按钮误打开「全馆导览」地图弹窗（本轮新发现功能指向错误）

- **截图证据**：`proof/phase07-final/recheck/farewell_card_ui.png`（谢幕卡 4 个按钮含「来源与展签」）、`proof/phase07-final/recheck/farewell_sources_opens_map_ui.png`（点「来源与展签」后弹出的是标题为「全馆导览」的平面动线地图弹窗，右侧是自由探索章节跳转列表，无任何来源/核验信息）。
- **视口**：1920×1080（独立版与 iframe 内同代码路径，iframe 内菜单字同样如此）。
- **复现步骤**：进入展厅到 `05`（无需真点亮到底，工程上 `#leave` 在尾厅 `#end` 条里；复测时触发 `#leave` 或参观到 05 点亮后点「离场」）→ 谢幕卡 `#farewell` 出现后点击「来源与展签」按钮 → 弹出「全馆导览」地图。
- **实测数值与根因**：点击后实测 `dialog.open=true`、`dialog.dataset.kind='guide'`、`#caption` 文本为 **`全馆导览`**，`#page` 文本中 `资料来源 / 核验状态` 匹配为 **`false`**。源码 `museum.js:643`：`else if(k==='sources'){farewell.hidden=true;open('guide')}`——把 `sources` 分支直接接到了导览地图 `open('guide')` 上（与顶部 `#axon` 地图按钮打开的是同一个弹窗）。
- **为什么列 P1 而不列阻断 P0**：这是按钮名称与打开内容明显不符的功能 Bug（「来源与展签」是研究伦理透明卖点的重要入口），但只影响谢幕卡 4 个辅助按钮之一，观众仍可通过底部常驻 `#read`（图文读本与来源声明）或弹窗内链接查到来源，不会卡死参观流程，故定 P1 高优先修复。
- **修改建议**：改 `museum.js` 的 `sources` 分支：最直接稳妥是 `window.open('Reading.html#credits','_blank','noopener')`（与 `reader.js:169` 已有的「查看官方档案与来源登记」入口一致，或跳 `Reading.html#top` 带来源说明），或新建一个 `data-kind="sources"` 的简洁来源/展签索引弹窗；不要再用 `open('guide')`。同时建议把 `help` 弹窗里已有的「研究来源与制作声明 ↗」链接逻辑复用过来。

#### `R-P1-06` 01 地坪红灯笼反射仍是粉红解析光池叠硬边竹骨影（对应 P1-03 PARTIAL）

- **截图证据**：`proof/phase07-final/recheck/ch01_floor_reflection_clean.png`（主球正下方一块明显的均匀鲑鱼粉光斑，上面叠深色放射竹骨影纹，周围地面没有这种色相，边界与影纹都显得像画上去的）；正常机位参考 `proof/phase07-final/recheck/tablet768_ch01_pins_ui.png`。
- **视口**：1920×1080 与 768×1024（竖屏地面光斑同样明显）。
- **复现步骤**：进入 `01 骨` 主停点，站在主球前方把视线略下移看两座弧形岛台之间的地面：可见主球下方地面染成暖粉橙色，光斑内布满清晰的暗红褐色放射线条，而看不到红纸块/竹篾格架有层次的反射形状。
- **实测数值与根因**：光池取样 RGB `[193,155,129]`、`lum=163.5`，池外近处阴影区 lum 约 `66`，色块突兀；地坪材质本身 `roughness:1`，其上的「反射」由 `materials.js:295–298` `applyFloorLightEffects` 用解析 ray-sphere 球近似叠加（反射的是球体近似色而非球面红纸/竹架图案），竹骨影来自普通阴影贴图直接投在光池上，未随反射逻辑柔化。
- **修改建议**：优先降低解析光池的饱和度与色差对比（把暖红叠加色往暖白琥珀色靠，并做平滑径向衰减让边界融入地面环境色），同时在 ray-sphere 反射着色里用经纬/红纸分块函数对反射亮度做条纹调制（让反射看起来有「灯笼骨架格」的节奏而不是纯圆饼光），并减小投射到光池区域的竹骨阴影硬度/对比（或给地面阴影项乘柔和衰减系数），让它读起来像打磨混凝土地面承接了暖色灯光与倒影，而不是一块粉色油漆上画黑网。

#### `R-P1-07` 导览地图在常设来源下「您在此」标签与「平台 / LANDING」文字重叠（对应 P1-21 PARTIAL、C-6 PARTIAL）

- **截图证据**：`proof/phase07-final/recheck/map_desktop_recheck.png`（地图中上部偏左红点旁红字直接压在 `平台 / LANDING` 黑字上）、`proof/phase07-final/recheck/museum_map_mobile390_recheck.png`（手机 390 上同样压字）。
- **视口**：1440×900 桌面与 390×844 手机均复现（SVG 内部坐标固定，任何尺寸都会复现）。
- **复现步骤**：母馆大厅点「馆藏」→ GA 蓝票无障碍入场进入常设（落在 `rooms`/`area`）→ 点底部 `MUSEUM MAP` 打开地图 → 看中部偏左 `+4.55` 平台虚线框左上角的红色 `您在此` 标记与文字。
- **实测数值与根因**：`here-label` 文本为 `您在此 · 常设入口 C`，与 `map.js:18` 静态写的 `<text x="684" y="260" font-size="11">平台 / LANDING</text>` 屏幕矩形交叠面积 **`325.8px²`**。原因 `map.js:5–6,19` 把 `loc==='collection'` 的 `herePos` 定在 `[638,286]`，`here-label` 固定偏移 `x+18, y-20`（落在 `x≈656, y≈266` 起点），正好延伸到 `x=684` 的 `平台 / LANDING` 上方。对比实测：从大厅来（`您在此 · 序厅 00`）和从特展回来（`您在此 · 特展 SE`）两种状态 `overlaps` 都是 `0`，只有常设这一处坐标撞到文字。
- **修改建议**：改 `museum-shell/map.js` 中 `collection` 分支的标签偏移或文字对齐（例如把常设 `here-label` 放到红点正下方 `x=638, y=314` 并用 `text-anchor="middle"`，那里平台虚线框内是空白区；或把 `平台 / LANDING` 文字移到平台图形右侧 `x=710` 处），改后同步构建母馆产物，并加一条三个来源位置（hall/collection/exhibit）下所有 `<text>` 的 `getBoundingClientRect()` 两两交叠面积均为 `0` 的断言。

### 5.3 P2（可后续优化）——共 15 条精修项

以下均为真实观察到的小瑕疵或精修空间，严重度为 P2，不阻断交付。每条附证据截图、视口、复现/位置与修改建议。

#### `R-P2-01` 渲染分辨率永久锁定在 `0.75`，静态后也不回弹（原 P2-01 FAIL）

- **截图与证据**：`proof/phase07-final/recheck/ch01_main_ui.png`；实测 JSON `r1_peel.json` / `r9` 与主开发 `performance-final.json` 一致：`fixedScale=0.75`、画布缓冲 `[1440,810]`（1920×1080 视口），低于初稿的 `0.8 / [1536,864]`。3D 画面里的字牌小字比 DOM 文字糊一档。
- **视口与复现**：1920×1080，进入展厅等后台校准完成，读取 `window.__sceneHandle.r.domElement.width/height` 或画布缓冲尺寸（恒为 `1440×810`），静止 10s 也不回弹到原生。
- **建议**：把一次性锁死的 `fixedScale` 改成弹性策略（静止 300ms 后回升到 `1.0` 原生，仅在持续 `play`/点亮等高负载时允许临时降到 `0.85` 左右并设硬下限 `0.85`），同时优先削减 01/05 高三角形与过绘负载而不是砍分辨率。

#### `R-P2-02` 撕票准备阶段与 680ms 延迟预热处仍有帧尖峰 / Long Task

- **证据与截图**：计时数据见 2.1 节表；界面参考 `proof/phase07-final/recheck/peel_A_short_rebound_settled.png`（回弹后完整票）与 `proof/phase07-final/recheck/take_preparation_stage_ui.png`（准备中界面）。
- **视口与复现**：1920×1080 冷启动：(a) 短拖 30% 松手后，回弹本身窗口 max rAF 为 `12.0ms` 很顺，但松手后 `350–1200ms`（约 680ms 预热触发处）出现 `71.5ms` 最大帧间隔；(b) 完整拖 88% 松手后到入场窗口出现 `360.3ms` 最大 rAF 间隔与 `263 / 348 / 738ms` 三个 Long Task。
- **建议**：预热虽然避开了 300ms 回弹窗口，但模型解析、`archCompile` 与纹理上传仍在主线程大块执行。建议在 `requestIdleCallback` 或 `scheduler.yield()` 下把预热拆成每次 ≤8ms 的小片，GLB 解码放 Web Worker，材质 `compileAsync` 与纹理 `initTexture` 分批交错进行，避免一次 300ms+ 长任务。

#### `R-P2-03` MY VISIT 卡片图注继承不存在的字体名 `Mono` 回退成衬线（原 P2-06 PARTIAL 子项）

- **截图证据**：`proof/phase07-final/recheck/museum_myvisit_desktop_recheck.png`（第二张票下方图注 `THE ANATOMY OF LIGHT` 呈衬线体，与整体无衬线风格不一致）。
- **视口与复现**：1440×900，MY VISIT 存两张票打开，读取 `getComputedStyle(document.querySelector('#passes figcaption')).fontFamily` 返回 `"Mono"`。
- **建议**：改 `museum-shell/admission.css:30` 的 `font:14px/1.9 Mono` 为显式字体栈（如 `font:14px/1.9 Arial,"Microsoft YaHei",sans-serif` 或工程统一等宽栈 `"SFMono-Regular",Consolas,"Microsoft YaHei",monospace`），再同步生成 `museum/admission.css`。

#### `R-P2-04` 内部 `Reading.html` 大图仍直接加载 4MB+ 原件（原 P2-08 PARTIAL 子项）

- **截图证据**：`proof/phase07-final/recheck/nogl_reading_int_1920.png`（正文与本章问题排版已修好）；文件实测 `field/01.jpg=4.09MB`、`02.jpg=4.66MB`、`03.jpg=4.17MB`（另两张 `0.04/0.03MB`），合计约 `13MB`。
- **视口与复现**：无 WebGL 降级模式或普通浏览器打开 `/Reading.html` 滚动到 04 章，看 Network 中三张 4MB+ JPG 请求（带 `loading="lazy"` 但滚到即下载）。
- **建议**：内部构建流程派生一套最长边 `1600px`、质量 `82` 的 WebP/JPEG 网页展示图放在内部专用目录（不进 `public/`），`<img>` 用派生图、原件链接放「查看原件」`<a href>` 供核对；保持公开版 0 内部图片断言。

#### `R-P2-05` 母馆 390 特展态外层 `.way` 44px 底栏 5 个按钮全折成两行断词

- **截图证据**：`proof/phase07-final/recheck/museum_iframe_mobile390_inside.png`（底部黑条出现 `← 返回博物/馆`、`馆/藏` 上下叠、`MUSEUM/MAP`、`MY/VISIT` 两行排布，`#loc` 显示 `CURRENT EXH…`）；同样见 `proof/phase07-final/recheck/museum_iframe_390_end_ui.png`。
- **视口与复现**：390×844（真触屏 `isMobile:true` 与桌面 `setViewportSize` 均复现）从母馆进入特展 iframe 后看最底 44px 母馆导航条。文本 `Range` 实测 `#back/#collection/#map/#visit` 均为 `lineBoxes=2`，文字底 `838.5px`（未超出 `844px` 视口底，字形没缺，但极贴底且「博物馆」「馆藏」断词难看）。
- **建议**：改 `museum-shell/motion.css` 与必要时 `motion.js`：在 `@media(max-width:480px)` 的 `[data-state=exhibit] .way` 下隐藏 `#loc`（或缩成 `特展` 两字），给 `.way button` 加 `white-space:nowrap` 并缩短手机态按钮文案（如 `#back` 在 exhibit 态用 `← 返回`、`#collection` 用 `馆藏` 且加 nowrap、`#map` 显示 `地图`、`#visit` 显示 `凭证`），保证 44px 高度内单行排开。改后同步构建 `museum/` 产物。

#### `R-P2-06` 桌面 MY VISIT 初始首屏下「保存凭证 ↓」按钮下半部被 `.way` 盖住（需滚一下才露出）

- **截图证据**：`proof/phase07-final/recheck/museum_myvisit_desktop_recheck.png`（两张票图和一行图注能看到，下方「保存凭证 ↓」被底部纸色 `.way` 条盖住）、`proof/phase07-final/recheck/museum_myvisit_desktop_screen_scrolled.png`（滚外层 `.screen` 66px 后两个蓝色「保存凭证 ↓」完整露出在 `.way` 上方）。
- **视口与复现**：1440×900，在 MY VISIT 有两张凭证时打开。实测两个链接按钮矩形为 `y=815.5..859.5`（高 44px），`.way` 顶在 `817`——初始有 `42.5px`（约 97% 高度）被不透明 `.way` 盖住，只露出 1.5px 顶边。`.myvisit` 自身因父容器 `height:auto` 使 `max-height:100%` 失效而不可滚（`scrollHeight=clientHeight=966`），但外层 `#scene .screen` 可滚（`scrollHeight=966 > clientHeight=900`）。用户用滚轮在卡片上滚约 66px 后链接完全露出（滚后 `y=749.5..793.5`），我实测点击第一个链接成功触发 SVG 下载（文件名 `XL000-CDB9FBAE8A.svg`），功能本身正常，只是初始首屏露不全。
- **建议**：改 `museum-shell` 对应 CSS（如 `[data-state=visit] .screen` 底部 `padding-bottom` 或限制可见区域在 `.way` 之上并开内部滚动；或桌面票宽从 `168px` 微调到 `156px`、收紧 `MY VISIT` 标题下间距，使 900px 高首屏免滚就能完整看到两个「保存凭证 ↓」）。手机 390 此项已完全通过，无需改手机布局。

#### `R-P2-07` 画外方向签轨道顶部与 header 间距过近（768 平板有 4px 盒重叠）

- **截图证据**：`proof/phase07-final/recheck/tablet768_ch01_pins_ui.png`（顶部中间 `04 →` 虚线签紧贴顶栏下缘）、`proof/phase07-final/recheck/mobile390_ch01_pins_ui.png`（手机 390 上三个方向签也紧贴顶栏底部边缘，虽视觉整齐但缝隙为 0）。
- **视口与复现**：768×1024 或 390×844 进 `01 骨` 看顶部方向签。方向签按钮中心 `railY=68`、高 24px，经 `translate(-50%,-50%)` 后按钮顶边在 `y=56px`：在 ≤740px（header 高 56px）与 header 底正好贴合（0 间隙）；在 741–950px（如 768，header 高 60px）按钮盒顶 `56` 与 header 底 `60` 重叠 `4px`（该区域只有 header 的透明渐变尾部，没有文字图标遮挡）。
- **建议**：改 `museum.js:142` `locate()` 里的 `railY` 计算为根据实时 header 底边计算，例如 `const hb=document.querySelector('header').getBoundingClientRect().bottom; const railY = hb + 12 + 8;`（让按钮中心在 `header.bottom + 20`，即顶边距 header 底固定 8px）。

#### `R-P2-08` 04 展柜玻璃罩偏灰白膜感与 03 材料台玻璃顶沿宽白反光带

- **截图证据**：`proof/phase07-final/recheck/ch04_vitrine_glass_clean.png`（04 玻璃罩下半截叠在木桌面上呈灰白雾面，上下段灰度不一致，透过它看竹样和纸样像隔了一层磨砂亚克力）、`proof/phase07-final/recheck/ch03_main_clean.png`（左下材料台玻璃罩顶面/顶沿一条宽亮白带，像白塑料盖边）。01 岛台展柜玻璃则已很通透，本项只针对 03/04 这两处观感。
- **视口与复现**：1920×1080，04 走近展柜斜看玻璃罩、03 主停点看左前方材料台玻璃罩。
- **建议**：检查 `materials.js:117–128` `lib.glass`（或 04 专用玻璃材质）：其 `color:0xffffff` 白基色在 PBR 中提供漫射环境亮度，`forceSinglePass:true` 配合 `side:DoubleSide` 使前后两面在同一通道无序叠加，再叠加 `diffuseColor.a = mix(.05,.46,fresG)` 的白环境反射。建议把玻璃基色 `color` 改为深色（如 `0x0d0e0e`，漫射项趋零，仅靠高光与环境反射发光）、开放罩类用 `FrontSide`（避免盒体背面内壁再叠一层）、并核查 04 玻璃罩是否与展柜模型自带玻璃面叠了两层透明壳；必要时略降 `envMapIntensity`（如 `1.0–1.2`）消除顶沿死白亮带。

#### `R-P2-09` 01 墙图版 `竹篾交叉与连接示意`（`studyPlate` variant 1）画成断续斜黑短线与小黑块

- **截图证据**：`proof/phase07-final/recheck/walk_k9_5_ui.png`（画面右侧那张「竹篾交叉与连接示意 / LASHING JOINT」图版，画心里是许多互不相连的斜黑线头与小黑斜块；可对照左侧「曲面覆纸的几何分区」的干净经纬线稿）。
- **视口与复现**：1920×1080，在 01 沿东侧墙（`x≈12.84, planY≈-8.3`）走近看 `竹篾交叉与连接示意` 图版（行走经过 k≈9–9.5 也会近距离看到它）。
- **根因与建议**：`architecture.js:385–403` `drawStrip` 画条带时先铺浅色填充再描黑边，外层循环连续画完两向条带后，后画条带的浅色填充把先画条带的连续黑边遮成断续小段；交叉点又用旋转 `-45°` 的小方块与小椭圆叠画，远看就成了碎片。建议把「一上一下」改成显式分段绘制：先画完所有下层整条，再在交点处只画上层那一小段条带实色覆盖，并在条带局部坐标系里画绑扎圈（椭圆长轴方向随该段条带方向一致、短轴环绕竹篾），让交叉处读作绑扎节点而非斜黑碎片。注意这不是锁定模型问题，是自建 Canvas 线稿绘制顺序问题。

#### `R-P2-10` 谢幕卡不支持 Escape 键关闭；iframe 票页上下两个同名「← 返回博物馆」视觉重复

- **截图证据**：`proof/phase07-final/recheck/farewell_card_ui.png`（谢幕卡只有 4 个动作按钮，无关闭叉）、`proof/phase07-final/recheck/al_ticket_serial_recheck.png`（iframe 票页引导区 `y≈655` 有 `← 返回博物馆`，底部母馆 `.way` `y≈878` 也有 `← 返回博物馆`）。
- **视口与复现**：1920×1080 桌面（1440×900 复现后者）。① 打开 `#farewell` 后按 `Escape` 实测 `farewell.hidden` 仍为 `true` 的反值（即保持打开 `farewellEscapeKeepsOpen=true`），鼠标用户也必须二选一按钮才能继续（注：代码里 `onkeydown` 在 `dialog` 未开且焦点在按钮上时不处理，且没有针对 `#farewell` 的 Escape 分支）。② iframe AL 票页同屏出现两处文字完全一样的 `← 返回博物馆`。
- **实测正面事实（避免误报）**：这两个返回按钮**文字与行为已经一致**——内层 `.cancel`（`museum.js:734` 发 `exhibition:hall`）和外层 `#back` 实测点击后都回到母馆 `hall`（`#door` 可见、`#showroom=0`），符合 P1-20「或两处文字与行为完全一致」的备选验收标准，所以 P1-20 判 PASS。此处仅作 P2 界面减法建议：iframe 内隐藏内层 `.cancel` 只留母馆 `.way` 的统一返回即可。
- **建议**：给 `#farewell` 加 Escape 监听（或在 `#farewell` 右上角加一个细线「关闭 ×」）：关闭时必须同时恢复尾厅 `#end` 操作条（`#leave` 打开时把 `endBox.hidden` 设为了 `true`，若只隐藏 `farewell` 而不恢复 `#end` 会让观众留在无操作条的尾厅画面里，需一并处理状态回退）。

#### `R-P2-11` 手机顶栏 `#current` 把英文截成半截词；`#intro` 的 `line-clamp` 因 `display:block` 未生效

- **截图证据**：`proof/phase07-final/recheck/mobile390_ch00_ui.png`（顶栏章节名显示成 `00 未亮 / BEF…`）、`proof/phase07-final/recheck/mobile320_ch00_ui.png`（320 上显示 `00 未亮 / …`，底部章节 tab 只显示 `未亮 骨 手 形…` 没有编号）。
- **视口与复现**：390×844 与 320×800 进入展厅 00 看左上角章节副标；`#intro` 内 `.intro-body` 实测计算 `display:'block'`、`line-height:19.2px`、高度 `76.8px`（约 4 行）——`museography.css:315` 给它设了 `-webkit-line-clamp:2`，但因 `museography.css:216` 把 `#intro .intro-body` 写成了 `display:block`（CSS 的 `line-clamp` 需 `display:-webkit-box` + `-webkit-box-orient:vertical` 才生效），两行截断没有生效。实测 `#intro` 向上生长、未与下方按钮或底栏重叠（交叠全 0），所以只作 P2 整洁优化。
- **建议**：≤740px 时 `#current` 直接只渲染中文短名（如 `00 未亮`，或在 DOM 给英文部分套 `<span class="en">` 后在窄屏隐藏），比半截英文省略号干净；`#intro` 若只想显示两行摘要，给 `.intro-body` 配齐 `-webkit-box` 两行样式（或保持当前 4 行卡，反正不重叠）；320 底栏宽度足够（实测 `chapterSW=236`），可保留 `00–05` 数字编号增强识别度（当前 ≤360px CSS `#chapter b{display:none}` 把数字藏了）。

#### `R-P2-12` 05「05 光」黑底字牌离弯曲内衬墙约 6.8cm 悬空

- **截图证据**：`proof/phase07-final/recheck/ch05_dark_look_west_clean.png`（右侧黑底白字 `05 光 LIGHT` 牌正面看很清晰，但因内衬墙是弧形曲面，薄平面牌像一块平板挂在离墙几厘米处）。
- **视口与复现**：1920×1080，05 暗场向左转动视线看右侧墙牌；用射线测得标牌平面首命中距离 `14.8292m`（坐标 `Three [15.732, 3.9, -19.867]`），同一视线后方弧形内衬墙 `Merged_drumLiningConcrete` 命中距离 `14.8973m`，两者相差约 **`0.068m`（6.8cm）**。
- **建议**：给标牌加一块与墙面贴合的薄背托框（做出 6cm 的实体安装支架/灯箱厚度感），或将标牌平面弯曲贴合内衬曲率并贴墙 1–2cm，消除斜看时的悬空薄片感。字牌本身的深黑底白字可读性已达标，不要改暗。

#### `R-P2-13` 05 点亮墙面投影偏「满墙亮橙底」，可压暗暗部让花瓣光斑更立体（调色建议）

- **截图证据**：`proof/phase07-final/recheck/ch05_lit_end_clean.png`（墙面投影图案已非常清晰锐利，几何网架与花瓣放射线条视觉冲击力强，但整体满墙呈明亮橙黄底色，暗部占比少）。
- **视口与复现**：1920×1080，05 点亮完成后从主停点或接近 `#end` 机位看背景墙：实测墙面补丁亮度从暗态约 `26.17` 升至 `w1` 补丁 `129.05`、另一处 `w3` 达 `164.17`，`p10≈80 / p90≈190`，整面墙被大面积照亮。花瓣本体虽然暖亮（纸格 lum 147–222、`overFrac=0`），但墙面背景也很亮时，光斑从暗墙上「浮出来」的层次感会减弱。
- **建议**：这是审美调色优化而非缺陷——投影纹理本身（非模糊污迹）已达标。建议保持 `lightGLSL` 冻结不动，在非冻结的外围灯光/内衬材质或 `lightRoom` 非 `lightGLSL` 着色层中适度压低墙面基底漫射亮度约 20–30%，拉开花瓣透射亮斑与暗墙的明度差，更接近真实暗厅里一盏强光灯笼把花瓣影投在深灰墙上的剧场感。

#### `R-P2-14` 02 座椅小饰件与窗帘下摆细节

- **截图证据**：`proof/phase07-final/recheck/ch02_seat_legs_closeup_clean.png`（座椅腿垫接地已好，但靠背仍偏方厚板，坐垫下沿两端露出几颗浅米色小发光块像塑料扣）、`proof/phase07-final/recheck/ch02_acoustic_flank_curtain_clean.png`（胡桃木声学条质感好，窗帘有垂感但底边波浪起伏处贴近灰地面几厘米，近看边缘略显锯齿波浪）。
- **视口与复现**：1920×1080，02 影院走近座椅侧面低角度看坐垫底部与两侧窗帘下摆（`stepDots` 参数位于梁高 `.345m` 处外露）。
- **建议**：把座椅排灯小圆点藏进座面下沿向内凹的暗槽或移至台阶前立面凹槽内，避免从低角度看像粘在椅底的小亮片；靠背顶角可给 2–3mm 小倒角弱化厚板感；窗帘高度微加 2–3cm 让波浪底摆更接近地面（离缝 0.5–1cm），底边顶点做平滑连续采样消除锯齿感。

#### `R-P2-15` 三处微收口小项（EXIT 楣灯/命题小注、红纸贴边、04 命题下小字）

- **截图证据与位置（各项均已在实测截图中核看）**：
  1. `proof/phase07-final/recheck/exit_double_door_closeup_clean.png` 与 `proof/phase07-final/recheck/exit_route_end_ui.png`（视口 1920×1080，05 尽头 EXIT）：出口门楣上方的横向暖光灯条略微凸出墙面，近看像一根圆灯管贴在门上方而非嵌入门楣光槽；双扇门外侧与墙体之间可补一圈细门框收边线（深色 10–15mm）使立面更精致。
  2. `proof/phase07-final/recheck/ch04_end_proposition_clean.png`（视口 1920×1080，04 背墙）：主命题「当灯会结束，谁还在制作花灯？」已居中清晰有力，但其上方小标签与下方英文/小注行（`size .012` 级）在 5m 外观看距离偏淡偏虚，可将小注行墨色稍加深或字号略升，让三层文字层级都立得住。
  3. `proof/phase07-final/recheck/ch01_core_paper_macro_clean.png`（视口 1920×1080，01 主球红纸）：红纸整体朱红哑光已达标，但个别红纸块沿竹骨边界处纸边略呈毛糙锯齿并露出窄窄浅底边（如竖向竹条旁一条浅色细线），属纸块 UV/几何边界与竹骨遮挡对齐精度的小瑕疵。建议微调红纸覆面片边界内缩或重叠量使其均匀搭接在竹骨下，消除局部露出浅底边的细缝。

---

## 6. 无法验证的项目与复检产物索引

### 6.1 本次确认无法完全验证的项目（如实列出，不拿未验证项凑结论）

1. **物理显示器人眼色彩/投影亮度校色**：本次所有 3D 渲染均在 headless Chrome 中跑本机硬件 ANGLE（Radeon 610M）WebGL2 并读取真实 GPU 帧缓冲截图，色彩空间与色调映射管线真实，但我作为程序无法代替策展人站在校色物理显示器前做最终人眼色温与亮度主观校准。05 投影与纸色的最终微调建议仍以现场肉眼复看为准。
2. **全量 `qa-all` 与 `check-route.cjs` 未由我独立重跑**：按任务书明确许可（「可直接读取 JSON/日志核对，不必重跑 7 分钟的全量 qa-all」），我只读核对了 `proof/qa-all.json`（`result:"PASS"`，12 步全 PASS，完成时间本地 03:37:36 对应本工作区代码）和 `p7-motion/motion-review.json`（`result:"PASS"`）。`check-route.cjs` 净距断言引用了主开发声明的 `pass:true`（眼点最小 `1.126m`、身体最小 `0.809m`、七道门 crossed）而未独立重跑该脚本；作为独立补偿，我自行实测了 7 道门位置 7,056 条门套共面射线为 0、04→05 门洞净宽 36/36 射线畅通且 519 条门楣/斜视封口射线 0 泄漏、01 行走段眼高稳定在 1.70m。建议本轮修完 `R-P0-01` 后由主开发照常重跑 `node build.cjs`、`node check-route.cjs` 和全量 `qa-all`。
3. **未跟踪的新工具脚本与打包产物未执行验证**：`tools/build-asset-manifest.py`、`tools/build-phase07-review-page.py`、`tools/package-phase07.py` 是工作区新增的未跟踪脚本。执行它们会写入工程产物或 zip 包，违反本次复检严格只读纪律，故未运行验证其生成 zip 的内容完整性（公开版 19 文件白名单以 `qa-all.json` 中 `public-qa` 步骤 `PASS` 为准，另独立实测了公开 HTML 与 Reading 无 `field/` 图片、`public/index.html === museum/light/index.html`）。
4. **长时段（>30 分钟）连续运行稳定性**：本次验证了结构观察器连开两次 `0` 上下文丢失、母馆 3 次重进 iframe 与多次切章均正常关闭无异常，但未做半小时以上的持续亮灯挂机显存泄漏测试。
5. **线下研究事实与团队最终授权决议**：访谈原始录音未回听内容的最终核验、团队对外署名形式与版权授权的最终确认属于线下研究与团队决策事项，浏览器复检验证不了，本报告也不代替团队作任何事实断言（展厅与票面对此的诚实文字声明均已保留）。

### 6.2 复检产物与数据文件索引（供复核溯源，全部在外部目录）

本次复检全部脚本、数据 JSON 与实拍截图均保存在 `D:/Codex/AL_PHASE07_RECHECK_TMP/`，未向工程目录写入任何文件。报告内引用的每个 `proof/phase07-final/recheck/<文件名>.png` 都能在同目录 `shots/<文件名>.png` 找到完全同名的实拍原图。

| 数据文件（位于 `D:/Codex/AL_PHASE07_RECHECK_TMP/data/`） | 内容概要 |
|---|---|
| `r1_peel.json` | 冷启动 `loaded()`、短拖回弹与完整撕票 rAF/LongTask/计时分解与 `fixedScale` |
| `r2_ch0123.json` | 00 手电/吊索、01 眼高/跳变/热点/岛台/灯槽/行走采样、02 接地、03 三球/字标/亮度/观察器 |
| `r3_ch0405.json` | 04 地面与桌面图录矩形、05 暗场亮度/字牌/点亮爬升/投影地面、7 处门套共面射线、01 实时播放帧率 |
| `r4_door_ch01.json`、`r4b_verify.json` | 04→05 正对门洞扇形封口 519 射线与净宽 36 射线、01 全屏 2,115 射线共面来源、纪念票桌面弹窗、谢幕卡 sources 实测 |
| `r5a_mobile390.json`、`r5b_mobile390_more.json`、`r5c_viewports.json` | 390/320/768/1440 多视口 UI 矩形交叠、热点轨道、03 触屏选 C 点亮、图录与纪念票手机表现 |
| `r6a_public.json`、`r6b_nogl.json` | 公开版 02/04 图版与无内部照片检查、`--disable-webgl` 内部/公开 × 桌面/手机四组降级页与点击跳转实测 |
| `r7a_ga_map.json`、`r7b1_iframe_flow.json`、`r7b2_myvisit_desktop.json` | 母馆到达/大厅/GA 蓝票文案与 serial/area 面包屑/地图标签相交与跳转按钮、iframe 撕票 2.07s/底栏融合/`#end`/票弹窗/回大厅、桌面 MY VISIT serial 一致与无 DEMO |
| `r7c_reenter_merge.json`、`r7d1_mobile_museum.json`、`r7d2_hr_map.json`、`r7e`–`r7g` 系列 JSON | 3 次重进连续 `clipPath` 采样与新票 serial、三尺寸底栏融合、手机真触屏双票并排与 390 `.way`、HR 地图桌面/手机与内部滚动到底验证、从特展回地图标签检查、MY VISIT 下载链接滚动与真实 SVG 下载验证 |
| `r8_details.json`、`r8b_pin_bbox.json`、`r8c_pin_glass.json` | 桌面/手机 FOV 与主球投影宽高比、pin 锚点包围盒与玻璃可见性核对、02/04 弹窗样式、点按钮入场准备态文案与计时 |
| `r9a_lotus_switch.json`、`r9b_iframe390_end_way.json` | 跨章花瓣 `renderOrder`/`depthWrite` 稳定性与 MSAA 确认；390 iframe 内 03 按钮与 05 `#end` 间隙、`#ticket` 可见、`.way` 文本 `Range` 行数实测 |

复检脚本位于 `D:/Codex/AL_PHASE07_RECHECK_TMP/scripts/`（`h.cjs` 辅助库、`ui_audit.cjs` UI 审计库、`r1`–`r9` 各批次脚本）。所有脚本结束时均关闭了自己启动的 Chrome 与 HTTP 服务；最终检查确认与复检环境相关的残留浏览器进程数为 0，工程 `git diff` SHA-256 与 `git status --short` 与初检前完全一致。

---

**最终验收立场**：第 7 步回流解决了初稿全部 13 项 P0，并让 02/03/04/05 的大量材质、装裱、票务与降级体验达到或接近专业水准，这些成果应当明确肯定并保留（尤其双票视觉、桌面/手机 MY VISIT 双票、无 WebGL 读本、02 声学影院、04 摄影展装裱、05 投影清晰度与玻璃低铁化方向）。**当前距解除阻断交付只差一处渲染修复：把 `exhibits.js` 中 05 花瓣的 `depthWrite=false` 外先内后错误顺序纠正回来（`R-P0-01`）。** 修完这一项并做一次同机位图证确认后，即可交卷进入最终归档；其余第 5 节 P1/P2 项可按排期继续打磨「专业人士惊艳」的完成度。
---

# 附录 A：主开发二次收口修复与专项实测记录（紧接复检之后执行）

## A.1 二次收口要点（对应复检问题）

- **`R-P0-01` 花瓣错序**：撤销 `depthWrite=false` 外先内后，恢复 `lotus.js` 原生 `depthWrite:true`（文件字节未动，仅在 `exhibits.js` wrapper 设材质属性）并将 `renderOrder` 改为按平均半径由内向外递增（内层先画、外层后画在近处覆盖）。同机位前瓣朱红 `R-B` 从错序 `109.2` 恢复至 `132.7`（复检参考 `137.1`）。
- **`R-P1-01` 行走视线**：C7 平滑单调 `angles[7..13]` 与低俯仰/平滑焦段，真实 `routeSeek` 每 0.5k 偏航步长全部为正、最大 `16.24°`（低于初稿 21.14° 且无 0° 平台后甩头），`k=11.5` 门框落左三分线（实拍拼图 `proof/phase07-recheck-fixes/walk-routeseek-sheet.jpg`）。
- **`R-P1-02` 03 C 纸色**：未点亮倍数改暖中性 `.62,.615,.60`、降低常数加光地板，未点亮纸面中位亮度 `132.8`（暖纸色），点亮中位 `213.1`，中位点亮比 `1.60`、纸面 `p10–p90` 明暗差约 40。
- **`R-P1-03` 手机视野**：竖屏独立 L8 分支，390×844 `hFOV` 达 `50.3°`，四针互不重叠且与顶栏 0 重叠，`#current` 手机只显中文名。
- **`R-P1-04` 公开线稿**：共享 `drawWeaveDiagram` 修正交叉坐标公式与短端断线问题，公开 5 图改粗主形 + 实色面块层级，同机位深墨像素占比右墙 5.69%→7.60%、左墙 44.71%→46.62%。
- **`R-P1-05` 谢幕来源入口**：`reader.js` 新增 `sources` 专属来源与展签索引弹窗；`#farewell` 支持 `×` 与 `Escape` 关闭并恢复 `#end`。
- **`R-P1-06` / `R-P1-07` 地坪与地图**：01 地坪去粉色大光池改柔反射与竹节调制；地图 `collection` 来源 `您在此` 标签移至左上空白区（与全部 SVG 文字 0 重叠）。
- **P2 细项**：MY VISIT `Mono` 字体栈与桌面首屏露出保存链接、390 `.way` 单行与票页内层重复返回隐藏、768 方向签顶距、玻璃高光 alpha 去灰雾、内部 Reading 静态 WebP 派生图、01 编织图版清洁重绘、05 字牌窄深背托与墙面剧场明暗、EXIT 嵌缝光与门框收口、02 座椅倒角/去外露灯点与窗帘 240 段垂坠均落地。
- 有意保留的非阻断取舍（附工程理由并经原复检人裁决）：整场固定标定倍率（不做事中弹性 resize）、GLB Worker 化列为后续可选优化、≤360px 隐藏底栏编号保零横向溢出。

## A.2 二次收口专项实测 20 项硬断言结果（`proof/phase07-recheck-fixes/report.json`）

| # | 断言项 | 结果 |
|---|---|---|
| 1 | 票页 pointerdown 前 loaded() 为空 | PASS |
| 2 | 01 行走段 routeSeek 视线平滑（无 U 形折返、半格最大转角低于初稿 21.14°）且无 <3.2m 空白混凝土墙凝视 | PASS |
| 3 | 03 C 未点亮恢复纸色（中位亮度>=100、R>=B 非烟灰） | PASS |
| 4 | 03 C 点亮/未点亮中位亮度比 >=1.6 且纸面明暗差保留 | PASS |
| 5 | 05 前瓣朱红晕染恢复至 depthWrite:true 参考水平（与参考差<15、比错序旧图高15以上） | PASS |
| 6 | 05 纸层全部 transparent+depthWrite=true 且 renderOrder 与 meanR 同向（内先外后） | PASS |
| 7 | 05 点亮墙面为深底高对比竹影投影（p90>75、p90/p10>4、亮斑/暗底>2.5、中位墙底保持暗） | PASS |
| 8 | 谢幕卡「来源与展签」打开专属来源索引弹窗 | PASS |
| 9 | 谢幕卡 Escape 关闭并恢复 #end 操作条 | PASS |
| 10 | 内部 Reading 5 张 WebP 派生图 decode 成功且单张 <900KB | PASS |
| 11 | 公开 04 同机位图版深墨像素占比显著提升（右墙近景与左墙近景均高于审查旧图） | PASS |
| 12 | 公开 Reading 0 图且无 field-web 引用 | PASS |
| 13 | 地图 hall 来源单 您在此 且文字 0 重叠 | PASS |
| 14 | 地图 collection 来源 您在此·常设入口 C 与全部 SVG 文字 0 重叠 | PASS |
| 15 | 桌面 MY VISIT 图注非 Mono 且保存链接首屏免滚完整露出于 .way 上方 | PASS |
| 16 | 768px 01 可见针 4 个互不重叠且不碰顶栏 | PASS |
| 17 | 390px 01 可见针 4 个互不重叠且不碰顶栏 | PASS |
| 18 | 手机 390 hFOV >=48° 且 #current 无半截英文 | PASS |
| 19 | 320px 01 可见针 4 个互不重叠且不碰顶栏 | PASS |
| 20 | 390 票页内层重复返回已隐藏且入场后 .way 全部按钮文字单行（Range 行盒=1）互不重叠 | PASS |

二次收口完成后在该最终源码上重跑官方回归：`qa-all` 结果为 **PASS**（详见 `proof/qa-all.json` 与 `docs/phase07-validation.md`），动态巡检 `p7-motion-review` 结果为 **PASS**（`proof/p7-motion/motion-review.json`）。

---

# 附录 B：原独立复检人对二次收口的聚焦关闭复核报告（原文收录）

# 《光的骨骼 THE ANATOMY OF LIGHT》Phase 07 第 7 步收口修复 · 聚焦关闭复核（Sign-off）报告

- **复核对象**：`D:/Codex/AL_PHASE07_MUSEOGRAPHY_PRO` 当前工作区（基线 HEAD 仍为 `b44dc17a870f8c3fbe411dc641d087b70a43c51a`，收口改动在工作区）。
- **复核性质**：针对上轮 `recheck-report.md` 中 1 项新增阻断 P0（`R-P0-01`）、7 项复检 P1（`R-P1-01`～`R-P1-07`）与指定 P2 收口项做独立真机关闭核验，并排查二次改动新退化。不重审上轮已 PASS 且未触碰项。
- **独立测量声明**：本报告所有运行数值、rAF 间隔、射线结果与像素统计均由本人用 Playwright 驱动真实 Chrome（ANGLE 硬件 WebGL2）独立实测；主开发 `report.json` 仅用于核对测试思路线索，未照抄其数值。截图像素 A/B 对比为本人脚本直接读取 PNG 计算。
- **截图路径约定**：新拍截图统一写归档路径 `proof/phase07-final/recheck/so_*.png`（文件名与 `D:/Codex/AL_PHASE07_RECHECK_TMP/signoff-shots/` 下 49 张 `so_*.png` 完全一致）；历史对照图写上轮归档路径 `proof/phase07-final/recheck/<上轮文件名>.png`。
- **纪律核对**：全程未修改工程任何文件、未执行 `node build.cjs`、未改测试断言；临时脚本、数据与浏览器临时目录全部在外部 `D:/Codex/AL_PHASE07_RECHECK_TMP/signoff/`；未使用 `--user-data-dir`；结束后自起的 Chrome 与 HTTP 服务全部关闭。

## 1. 复核结论一句话

**聚焦复核结论：可进入内审交付（课程内审交付级）——上轮唯一阻断 P0 `R-P0-01` 已彻底关闭（PASS），7 项复检 P1 中 6 项 PASS、1 项 PARTIAL（`R-P1-01` 仅剩冻结路线下过渡瞬间的构图微瑕，非阻断），未发现二次改动引入的新阻断退化，也没有残留任何阻断内审交付的 P0/P1。**

- **课程内审交付级 vs 作品集商业发布级的区分**：课程内审交付关注功能正确、渲染物理关系正确、票务与版权伦理合规、核心空间与展项品质达标且无阻断 Bug；按这一标准本轮已可放行。作品集商业发布级要求每一帧过渡镜头都经得住逐帧推敲，则建议后续再打磨第 5 节列出的少量非阻断项（如 01 行走 `k=10.5` 瞬间构图、来源索引标题断词、320 超窄屏视野余量），不影响本次内审签收。

| 统计项 | PASS | PARTIAL | FAIL | 结论说明 |
|---|---:|---:|---:|---|
| 阻断项 `R-P0-01`（05 花瓣叠透） | **1** | 0 | 0 | 彻底关闭，材质与多机位像素证据双重闭环 |
| 7 项复检 P1（`R-P1-01`～`R-P1-07`） | **6** | **1** | 0 | 仅 `R-P1-01` PARTIAL（平滑度已达标，过渡构图残留非阻断） |
| 抽验 P2 收口项（本报告第 2.3 节 10 项） | **10** | 0 | 0 | MY VISIT、手机底栏、768 轨道、玻璃、图版、Reading、白名单、背托、EXIT、iframe 切章与贴合 |
| 3 条有意保留项专业裁决 | **3 条同意为非阻断取舍** | — | — | 均有本人实测数据支撑其合理性 |

### 1.1 主开发回归文件的时效与结果只读核对（任务书纪律第 1 条）

- **时间先后核验通过**：根目录及 `museum-shell/`、`tools/`、`content/` 下源码最新修改时间为 **05:16:09**（`p7-textures.js` 为 05:15:53、`materials.js` 与 `museum.js` 为 05:13:34）；`museum/` 与 `public/` 构建产物最新修改时间为 **05:22:11**。
- 回归产物修改时间均晚于上述源码与产物：`proof/qa-all.json` **05:23:47**（`result:"PASS"`、`failed:[]`、12/12 步 `PASS`）、`proof/p7-motion/motion-review.json` **05:25:20**（`result:"PASS"`，`ignition.rampInversions` 为数组且长度 **`0`**）、`proof/phase07-final/performance-final.json` **05:25:58**（`result:"PASS"`、`fixedScale:0.75`、缓冲 `[1440,810]`，各章 `meanFps` 为 `48.9 / 34.2 / 46.3 / 49.5 / 65.9 / 34.3`，较上轮稳中有升）、`proof/phase07-recheck-fixes/report.json` **05:27:58**。确认回归跑在最终源码之后。
- **本人全程页面报错统计**：共汇总 13 个独立浏览器实测批次的数据 JSON，`pageerror` **0 条**、`console.error` **0 条**、HTTP `4xx/5xx` **0 条**（未故意触发任何错误请求）。
- **工程零写入核对**：本次 sign-off 前后 `git diff` 的 SHA-256 完全一致（`a9f226d4ef5a16e2b051a29c62b6663a151206eb8e2cf3b6c854631d1b945b1d`），`git status --short`（34 行）逐行 `diff` 相同；进程核查残留与本复核相关的 Chrome 进程数为 **0**（未触碰 4246/61181 端口服务、用户 Chrome 或桌面进程）。

## 2. 关闭复核表

**第 2 节阻断项速览（7 项 P1 见 2.2 表，P2 见 2.3）**：

| 编号 | 结论 | 核心实测证据 | 代表截图 |
|---|---|---|---|
| `R-P0-01`（阻断项） | **PASS** | 9 纸层全 `transparent+depthWrite=true` 且 `renderOrder` 内先外后；前瓣 3 盒与参考均值差仅 3.86–4.53，朱红晕染 R−B 132.7 对齐参考 137.1 | `proof/phase07-final/recheck/so_petal_front_fixed.png` |

### 2.1 阻断项 `R-P0-01`（05 花瓣叠透里外颠倒）—— **PASS（彻底关闭）**

**1）场景材质与排序实读（点亮前与点亮完成后各读一次，结果完全一致）**

- 莲花纸层（`PAPER_PAPER_*` 合并层）共 **9 层**，实测**全部 `transparent:true`、`depthWrite:true`**、`alphaToCoverage:false`（未开随机覆盖采样，杜绝砂纸抖动噪点源）。
- `renderOrder` 为 **`10` 到 `18` 连续唯一整数（递增，`roUnique=true`）**；各层平均半径 `meanR` 从 **`0.6369` 单调递增到 `2.2843`**，逆序次数 `nonMono=0`——严格「内层小 `renderOrder` 先画、外层大 `renderOrder` 后画」，画家顺序已纠正为内先外后。`lotus.js` 文件 SHA-256 仍与 P6 备份一致（未改锁定文件）。

**2）点亮完成后同机位渲染与上轮图对照（视口 1920×1080，`customView` 纯 3D 干净帧）**

| 对比项（同一相机、同一像素盒） | 本轮修复后（`so_*`） | 上轮错序坏图 | 上轮 `depthWrite:true` 参考 | 判定 |
|---|---:|---:|---:|---|
| 正面 macro 前瓣内区 1（盒 `780,500–1060,780`）与参考平均亮度差 / 差>12 像素比 | **均值差 `4.53` / 差>12 占 `4.49%`** | 均值差 `77.14` / 差>12 占 `77.72%` | 基准（0） | 与参考近乎重合，与坏图差 72.69 |
| 正面 macro 前瓣内区 2（盒 `660,640–1240,880`）与参考差 / 差>12 比 | **均值差 `3.86` / `2.32%`** | 均值差 `54.77` / `77.17%` | 基准（0） | 与参考近乎重合，与坏图差 51.03 |
| 正面外左瓣盒（`500,560–720,860`）与参考差 / 差>12 比 | **均值差 `3.95` / `1.70%`** | 均值差 `43.24` / `67.53%` | 基准（0） | 前瓣不再被内层洗淡 |
| 前瓣朱红晕染 R−B 色差（上轮同盒 `780,360` 起 380×200） | **`132.7`** | `109.2` | `137.1` | 比错序坏图高 **`+23.5`**，与参考仅差 **`4.4`** |

- **正面 macro 实证**：`proof/phase07-final/recheck/so_petal_front_fixed.png` 与上轮参考 `proof/phase07-final/recheck/05_petal_order_depthwrite_true_front_diag.png` 在莲花本体的几何位置、朱红花尖晕染、底部莲花印花与外圈金竹骨完全同构；外瓣清晰在前遮挡后瓣。对照上轮坏图 `proof/phase07-final/recheck/05_petal_order_current_front_macro.png` 里外翻转已彻底消失。（全图含背景的框差主要来自本轮有意压暗墙面投影底色，花瓣本体三盒平均亮度差仅 3.86–4.53/255，见上表。）
- **侧面 macro 实证**：`proof/phase07-final/recheck/so_petal_side_fixed.png`（同机位 `eye [18.5,11.5,2.2], target [24.5,15.4,2.4], fov 40`）外瓣层次分明、莲花纹章清晰在前。侧视右后花瓣间隙的灰蓝矩形经像素簇精确比对：在参考图 `proof/phase07-final/recheck/05_petal_order_depthwrite_true_side_diag.png` 中筛出的 **1,103 个灰蓝像素（包围盒 `1227,371–1417,652`）**，其在新图同坐标上的平均 RGB 为 **`[75.2,70.2,61.5]`，与参考 `[75.2,70.2,61.5]` 完全相等**——证明它是同一块圆筒门洞通道远景建筑面而非新背托退化。补充高俯视机位 `proof/phase07-final/recheck/so_petal_orbit_high_clean.png` 直接透过该门洞看到 04 侧展墙与文字，进一步独立证实其为门洞通道景深而非贴片。
- **暗场未点亮西望（上轮 `ch05_dark_look_west_clean` 同机位 `[30.4,20,1.72]→[16,12,2.2], fov 58`）**：`proof/phase07-final/recheck/so_05_dark_west_clean.png` 中前景纸瓣呈干净象牙灰纸色、花尖微暖褐、前圈竹骨弧清晰在前，上轮那些直接叠画在前景花瓣上的内部多圈交叉竹骨线与横档线**已消失**；纸面平区亮度 `std` 约 `3.76`（纸纤维纹理级，非砂纸噪点），`overFrac=0`。暗场主停点 `proof/phase07-final/recheck/so_05_dark_main_clean.png` 同样干净。
- **环绕三视角（左 45°、右 45°、略高俯视）**：`proof/phase07-final/recheck/so_petal_orbit_left45_clean.png`、`proof/phase07-final/recheck/so_petal_orbit_right45_clean.png`、`proof/phase07-final/recheck/so_petal_orbit_high_clean.png` 三图均显示外瓣在前包裹内层、朱红渐变与外圈竹骨连贯，**无局部内层跳前、无里外跳变、无噪点**；俯视图里地面放射竹影与花体层次反而比上轮更利落。

### 2.2 七项复检 P1 关闭复核（6 PASS / 1 PARTIAL）

| 编号 | 结论 | 本人独立实测数据与证据 | 截图（新图均为 `proof/phase07-final/recheck/` 下文件） |
|---|---|---|---|
| `R-P1-01` 01 行走视线 | **PARTIAL**（非阻断） | 真 `routeSeek(k)` 按 0.5k 步长采样 13 点（`k=6.5..12.5`）：最大相邻半格偏航步 **`16.24°`**（3D 夹角 **`16.36°`**，低于初稿 `21.14°`）；偏航步长序列 `11.21, 13.47, 14.50, 15.88, 16.17, 16.24, 15.71, 13.71, 12.32, 9.12, 7.85, 6.36°` 全为正、平滑钟形缓入缓出，**负向回折总量 `0°`（无 U 形折返）**；中心 `<3.2m` 混凝土墙命中数 `0`（`fairWall` 最近 `3.20m`）。画面：k=8.5 看柱面 `骨/STRUCTURE` 与图版、k=9.5 居中看新竹篾图版、k=11.5 沿行进方向看 01→02 门洞与 02 影院银幕；**但 `k=10.5` 仍是「左上切半张白图版 + 中部空灰墙 + 右侧黑门柱把画面劈开」的三拼构图**（对比上轮同点 `walk_k10_5_ui.png` 角度改善但构图未根除，详见下方判断）。 | `so_walk_k10_5_ui.png`、`so_walk_k11_5_ui.png`、`so_walk_k8_5_ui.png`、`so_walk_k9_5_ui.png`（历史对照：`proof/phase07-final/recheck/walk_k10_5_ui.png`） |
| `R-P1-02` 03 C 纸色与点亮层次 | **PASS** | 射线锁定 C 球纯纸像素（首命中为 `PAPER*` 且位于 C 包围球内，近景取样 `n=1203` 个 5×5 纸块）：未点亮中位亮度 **`136.62`**、中位 RGB **`[134.8,115.2,82.0]`**（均值 RGB `[156,132.2,94.7]` 暖宣纸色，`R>B` 不偏冷褐）；全景未点亮 C 中位亮度 `129.5` 与未点亮 B（`142.87`、RGB `[170.2,147.7,112.4]`）同属暖纸色阶。点亮后中位亮度升至 **`218.62`**，**中位亮度比 `1.60×`**（`p10` 亮度比 `1.93×`）；`p10/p90` 从 `104.93/161.71` 上移至 `202.87/227.44`（纸面明暗分布保留），平均局部标准差 `2.8→3.4`；**点亮前后过曝像素比（lum>245）均为 `0.0000`**。按钮变为「熄灭」。 | `so_03_C_unlit_clean.png`、`so_03_C_lit_clean.png`、`so_03_C_lit_ui.png`、`so_03_panorama_initial_clean.png`（历史对照：`proof/phase07-final/recheck/ch03_C_unlit_clean.png`） |
| `R-P1-03` 手机竖屏视野与叠盖 | **PASS** | 390×844 实测 **`hFov=50.30°`**（上轮 `42.28°`，`vFov=90.92°`），但主球中心投影 **`w=151.5, h=151.63`，宽高比 `0.9991` 保持正圆不拉伸**；画面里主球、左鱼与右莲花同框。4 针（2 场内圆点 + 2 方向签）`pinPairsOv=0`、`pinHeaderOv=0`（方向签 `y=68..92` 距 header 底 `56` 有 **12px** 净隙）；`#current` 文本为 **`01 骨`**（`00` 章为 `00 未亮`，`currentHasSlash=false` 无半截英文）；底部 `aside/footer` 交叠 `0`、`sw=390`。手机 03 选 C 真触屏 tap「点亮」后 `levelForm=1`、8 按钮无越界。320×800 实测 `hFov=44.28°`（`vFov=90.97°`）见下方评估。 | `so_vp390_ch01_pins_ui.png`、`so_vp390_ch00_ui.png`、`so_vp390_ch03_C_lit_ui.png`、`so_vp320_ch01_pins_ui.png`、`so_vp768_ch01_pins_ui.png` |
| `R-P1-04` 公开版 04 图版 | **PASS** | 上轮两个精确 `customSnap` 机位同区域像素统计：左墙近景深墨像素比（lum<95）由 `0.0489` 升至 **`0.0944`**（+93%），右墙近景由 `0.0535` 升至 **`0.0711`**。主停点画心精确框内**非纸白图样像素占比**：右墙左块由 `1.26%→20.65%`、右墙右块由 `0.27%→32.23%`——远观彻底不再隐没。编织图为暖竹实色条带一挑一压连续描边（交叉矩形叠框互穿消失），01 红扇区图、04 圆环+实体截面+刻度尺有清晰实色面块层级，单层题名与说明，无双层标题。公开红线：`public/` 与 `museum/light/` 各恰好 **19 个文件且清单逐字一致**（4 根文件 + 15 个 `data/*.js`）、`0` JPG/音频/`field`/`field-web`；`public/index.html` 内 `img=0`；公开 `Reading.html` `img=0` 且无 `field-web` 字符串；`public/index.html` 与 `museum/light/index.html` **逐字节相等**。 | `so_pub04_main_clean.png`、`so_pub04_right_closeup_clean.png`、`so_pub04_left_closeup_clean.png`、`so_pub04_main_ui.png`（历史对照：`proof/phase07-final/recheck/pub_ch04_main_clean.png`、`proof/phase07-final/recheck/pub_ch04_panel_right_closeup_clean.png`） |
| `R-P1-05` 谢幕卡「来源与展签」 | **PASS** | 实测点击 `[data-fw="sources"]` 后 **`dialog.dataset.kind === 'sources'`**（非 `guide`），caption `研究来源 · 核验状态与展签索引`；含 **6 个 `.src-ch` 章节组、20 个展签按钮**（页内列明 20 条记录、8 条带原件 SHA-256、4 条带授权/核验边界，附 `Reading.html#credits` 链接），有来源核验规则说明。点击第 3 条「鱼灯裸骨架」打开展签卡 `kind='label'`，`.record-meta` 的 `dt` 精确为 **`['资料来源','核验状态','使用边界']`** 三栏齐全；点 `#back` 返回后回到 `kind='sources'`、6 章索引。随后连按 Escape 逐层退出：弹窗 `open=false`、`farewell.hidden=true`、`#end.hidden=false`（5 按钮恢复可见）。单独重开谢幕卡按 Escape、再重开点 `×`（`[data-fw="close"]`）均实测得到 `farewell.hidden=true, endHidden=false`。 | `so_sources_index_dialog.png`、`so_sources_record_detail.png`（历史对照：`proof/phase07-final/recheck/farewell_card_ui.png`） |
| `R-P1-06` 01 地坪反射观感 | **PASS** | 上轮同机位 `[1.5,-10.5,1.7]→[0.8,-2.2,0.2], fov 48` 对比：上轮主球下均匀鲑鱼粉油漆块已消失，改为**暖灰米色磨光混凝土承接柔和暖光与柔和竹影环纹**。同一像素区 RGB 由 `[191.2,154.2,128.3]` 变为 **`[171.0,149.1,126.7]`**（更灰暖、饱和度降低）；主带区平均红蓝色差 `R−B` 由 **`42.8` 降到 `28.0`**（红染色强度降约 35%），与池外地面过渡柔和，不再是颜料色块上画黑蛛网。源码 `hallMask` 把 01 反射严格限制在 `plan x -10.7..12.2 / plan y -12.6..20.8` 内，不外溢其他房间。 | `so_01_floor_reflection_clean.png`、`so_01_floor_main_ui.png`（历史对照：`proof/phase07-final/recheck/ch01_floor_reflection_clean.png`） |
| `R-P1-07` 地图常设来源标签压字 | **PASS** | 实测大厅来源 `您在此 · 序厅 00` 与真实 GA 蓝票（`GENERAL ADMISSION / ALL GALLERIES`、无 `SPECIAL`、无 `DEMO`）入场后开地图（`您在此 · 常设入口 C`）：两种来源下 `here-label` 与全 SVG 其余 `<text>` 的 `getBoundingClientRect()` 交叠均**全为 0**，且**全 SVG `<text>` 两两交叠总数 `allTextOverlapCount` 均为 `0`**。`.map-destination` 严格 **`3`**、`.you-here` 严格 **`1`**，`docSW=iw`。 | `so_map_hall_signoff.png`、`so_map_collection_signoff.png`（历史对照：`proof/phase07-final/recheck/map_desktop_recheck.png`） |

**对 `R-P1-01`（PARTIAL）的专业判断（在 `layout.json` 路线冻结前提下，不提改 `layout.json` 的建议）**：本轮曲线平滑度修复是真实达标的——负向 U 形甩尾已完全消除，半格转角从 `21.14°` 降到 `16.24°` 且呈平滑钟形曲线。从行走空间逻辑看，k=8–12.5 正是路线绕球东侧转向南往 01→02 门洞行进的过场段，视线从主灯过渡到墙面展签（k=8.5/9.5）再转向下一道门洞（k=11.5 看 02 影院）符合人的行走路径朝向规律；唯独 `k=10.5` 这一个过渡瞬间机位切线同时切进左上图版边缘、中部空墙和右侧黑门柱，构图偏杂。**课程内审交付级可接受为非阻断过渡微瑕**；若后续冲商业发布级，只需在 `museum.js` 非冻结的行走朝向权重里把 k=10–10.5 视线目标向西南侧展项微偏几度（或提前对准门洞中轴），避开图版边缘切割即可。320×800 的 `hFov=44.28°`（上轮同窄屏约 42° 水平）在 `vFOV≈91°` 软上限下收敛，实拍 `so_vp320_ch01_pins_ui.png` 主球完整、鱼莲主要形体可见且针不叠不碰栏，**我判断在超窄小屏可接受、非阻断**。

### 2.3 抽验 P2 收口项（10 项全部 PASS）

1. **MY VISIT 图注字体与首屏保存链接 — PASS**
   - 实测：双票（`collection` + `anatomy-of-light-02`）并排不交叠；`figcaption` 计算 `fontFamily` 均为 `Arial, "Microsoft YaHei", sans-serif`（不再为 `Mono`）。1440×900 显式 `scrollTop=0` 时两个「保存凭证 ↓」矩形均为 `top=627.4, bottom=665.4`，位于 `.way` 顶 `817` 上方（高出 `151.6px`），首屏免滚完整露出。
   - 截图：`proof/phase07-final/recheck/so_myvisit_desktop_signoff.png`（附注：上轮我把母馆自带 `@font-face` 的 `Mono` 称为未定义字体不够准确，本轮字体栈已统一为无衬线，视觉一致）。
2. **手机 390 母馆 iframe 重复返回与 `.way` 单行 — PASS**
   - 实测：票页未入场时内层 `.guidance > .cancel` 计算样式 `display:none`（`w/h=0`）；入场后外层 `.way` 4 个可见按钮文字 `Range.getClientRects().length` 全为 `1`，`btnPairOverlapSum=0`，全部在 `.way` 与视口内（文字底 `829.5 < 844`）。
   - 截图：`proof/phase07-final/recheck/so_museum390_iframe_ticket_ui.png`、`proof/phase07-final/recheck/so_museum390_iframe_inside_bar.png`
3. **768 顶面方向签与 header 重叠 — PASS**
   - 实测：768×1024 真鼠标拖拽转头产生 **3 个方向签位于 `y=72..96`**（header 底 `60`），与 `header` 矩形交叠总和 `pinHeaderOvSum=0`（净隙 12px），针间交叠 `0`；默认不转头时 4 针全在场内（`edgeCount=0`）。
   - 截图：`proof/phase07-final/recheck/so_768_edge_rail_signoff.png`、`proof/phase07-final/recheck/so_vp768_ch01_pins_ui.png`
4. **03/04/01 玻璃（新 `lib.glass` 深基色高光 `FrontSide`） — PASS**
   - 实测：03 顶沿死白带消失（主停点同横向亮带峰值均值由 `179.7` 降至非白带水平），近景玻璃通透仅见细棱高光；04 同机位木台面不再被灰白膜盖、斜看侧壁保留适度光学反光；01 展柜玻璃复查同样通透且边缘可见，未因去雾而消失穿帮。
   - 截图：`proof/phase07-final/recheck/so_03_glass_table_closeup_clean.png`、`proof/phase07-final/recheck/so_04_vitrine_glass_clean.png`、`proof/phase07-final/recheck/so_04_glass_oblique_clean.png`、`proof/phase07-final/recheck/so_01_glass_case_clean.png`（历史对照：`proof/phase07-final/recheck/ch04_vitrine_glass_clean.png`）
5. **01 竹篾图版 `variant 1` — PASS**
   - 实测：近景为暖竹色实色竹篾条带一挑一压连续描边，中心红色绑扎线清晰，上轮断续黑线头与小黑斜块完全消失；题名与「非实物测绘」说明干净。
   - 截图：`proof/phase07-final/recheck/so_study_plate_variant1_closeup_clean.png`
6. **内部 Reading WebP 与公开白名单/零污染 — PASS**
   - 实测：内部 `/Reading.html` 5 张 `<img>` `src` 全为 `field-web/01..05.webp` 且全部 `decode()` 成功（HTTP `200`），单张下载字节 **`95.0 / 177.2 / 137.4 / 33.7 / 22.5 KB`**（最大仅 177.2KB，合计约 466KB 替代原约 12.9MB 大图）；外层 `<a href>` 全为 `field/01..05.jpg` 原件。公开 `/public/Reading.html` `img=0` 且无 `field-web`；`public/` 与 `museum/light/` 各严格 19 文件且清单一致，无 `.jpg`/音频/`field`/`field-web`；`public/index.html` 与 `museum/light/index.html` 逐字节相等。
   - 截图（界面参考）：`proof/phase07-final/recheck/so_pub04_main_ui.png`（公开版运行页界面；Reading 数据来自真实浏览器 `fetch` 字节与 `decode()` 测量）
7. **05 点亮仪式与本体亮度上升 — PASS**
   - 实测：最新 `motion-review.json` `result:"PASS"`、`ignition.rampInversions` 数组长度 `0`。现场真点击爬升采样 705 个 rAF（`8475.7ms`），`ignition` 从 `0` 到 `1`、`levelLotus=1`；3 位小数 summary 采样仅顶部舍入出现 1 次 `-0.001` 步差（非真实回退）；爬升 `maxRafGapMs=35.6ms`、`p95=32.9ms`。同主停点同像素花体纸面三盒暗→亮亮度比为 **`1.60× / 1.74× / 1.75×`**，字牌清晰。
   - 截图：`proof/phase07-final/recheck/so_05_dark_main_clean.png`、`proof/phase07-final/recheck/so_05_lit_main_clean.png`、`proof/phase07-final/recheck/so_05_lit_main_ui.png`
8. **`R-P2-12` 字牌背托与悬浮薄片感 — PASS**
   - 实测：沿 `-z` 射线从标牌向后探测，标牌 `PlaneGeometry` 后仅 `0.0044m` 即命中**新增实心背托 `BoxGeometry`**，背托连续延伸至 `Merged_drumLiningConcrete` 弯曲墙（标牌面距墙 `0.1295m` 全部由背托填满，无空气间隙）；斜视近景贴实无悬浮薄片感。
   - 截图：`proof/phase07-final/recheck/so_05_dark_west_clean.png`、`proof/phase07-final/recheck/so_05_sign_oblique_clean.png`
9. **EXIT 双门立面与灯缝近景 — PASS**
   - 实测：上轮同机位对比，门两侧已加细黑门框线、门楣灯改为内嵌灯槽（上轮微凸灯管感已修），竖向门缝暖光笔直、把手细线整齐、`安全出口 EXIT` 清晰，较上轮更精致。
   - 截图：`proof/phase07-final/recheck/so_exit_door_closeup_clean.png`、`proof/phase07-final/recheck/so_exit_route_ui.png`
10. **iframe 切章不出票与底栏贴合回归 — PASS**
    - 实测：母馆 iframe 内真实点击 `#chapter button` 共 7 次（`0,1,2,3,4,5,1`），每次 `liftVisible=false`、`admissionVisible=false`、`admitted=true`（不重复出票）；1440×900 iframe 内 `footer` 底外层坐标 `856` 与 `.way` 顶 `856` 仍 `gap=0` 贴合。
    - 截图：`proof/phase07-final/recheck/so_museum_iframe_after_chapter_switch.png`

补充锁定核对：16 项锁定文件（`layout.json`、`paper.js`、`lotus.js`、`slots.json`、`secondary.json`、8 个 `assets/*.glb`、3 个 `.blend`）SHA-256 经本人 Python 逐一计算，与 P6 外部备份 **16/16 全部一致**；`lightGLSL` 字符串（1,616 字符）与 P6 逐字节一致。

## 3. 二次改动是否引入新退化（逐项给结论）

1. **05 花瓣排序与 `depthWrite` 恢复 — 未引入新退化（正向修复）**
   - 正/侧/三个环绕视角与暗场均无里外翻转、无内层跳前；`alphaToCoverage` 未开启，纸面为自然纤维纹理无砂纸抖动噪点；点亮前后 9 个纸层材质属性稳定。
2. **05 墙面投影底色压暗（非 `lightGLSL` 层） — 未引入退化（上轮 P2-13 调色建议的正向落地）**
   - 墙面由上一轮偏满的亮橙底转为深底高对比竹影（与 `motion-review` 亮度对比 PASS 方向一致），花体在暗底上更突出；投影图案保持锐利清晰。上文正面 macro 全框亮度差主要来自背景有意变暗，花瓣本体平均亮度差仅约 4/255。
3. **05 字牌实心背托盒 — 未引入穿帮或侵界**
   - 背托实体填满标牌至弧形内衬墙之间的空间，斜视无薄片浮边；位于约 `3.9m` 高墙面标牌背后，不侵门洞、不挡参观动线。
4. **01 地坪解析反射调制（`materials.js` `applyFloorLightEffects`） — 未引入跨房间串色**
   - 源码 `hallMask` 将 01 反射限制在 `plan x -10.7..12.2 / plan y -12.6..20.8` 内，05 光池由 `ignition` 独立驱动；01 地面视觉从粉红油漆块变为暖灰混凝土柔光，无新硬缝。
5. **`lib.glass` 深基色高光 `FrontSide` — 未引入玻璃消失穿帮**
   - 03/04 白雾去除后，玻璃顶沿细棱与侧壁高光仍能提示盒体轮廓；01 展柜玻璃复查同样通透且边线清楚，未见「完全看不见玻璃」的穿帮。
6. **`p7-textures.js` 32 行分片异步贴图生成与预取推迟 — 未引入材质外观退化**
   - 实拍近景中清水混凝土螺栓孔与模板缝、04 亚麻织纹、灯彩纸纤维均完整清晰，无黑块、错版或未完成贴图；全程 HTTP `4xx/5xx` 为 `0`。预热期帧率表现改善而非恶化（详见第 4 节保留项 2 数据）。
7. **竖屏 FOV 新分支（`museum.js` `field()`） — 未引入球体拉伸畸变**
   - 390 下 `vFOV` 升至 `90.92°` 但 `hFov` 达 `50.30°`，主球中心投影宽高比实测 **`0.9991`**（保持正圆）；00 竖屏画面上下透视自然（截图 `proof/phase07-final/recheck/so_vp390_ch00_ui.png`），顶栏/底栏 UI 零叠盖。
8. **01 行走朝向曲线 — 未引入新甩尾（部分改善，非新伤）**
   - U 形负向回折已完全消除（负向步总和 `0°`），无切章或停点跳变新回归；`k=10.5` 的过渡构图杂糅属初稿遗留段落的残余表现，已在 `R-P1-01` PARTIAL 中如实记录。
9. **母馆 `.way` / MY VISIT / 地图标签样式 — 未引入底栏脱离或遮挡**
   - 1440 桌面 iframe `footer` 与 `.way` 仍 `0` 缝隙；桌面 MY VISIT 双票并排、链接首屏免滚全露；手机 390 `.way` 按钮单行互不重叠、均在视口内。
10. **新增 `sources` 弹窗与谢幕卡关闭逻辑 — 未引入栈卡死或幽灵遮罩**
    - `dialog.oncancel` 调用 `pop()` 与「Esc 逐层返回」设计一致；测试覆盖索引→详情→`#back`→多次 Esc 关闭→重开→Escape→重开→点 `×` 全链路，每次结束后 `dialog.open=false` 且 `#end` 恢复可见，无遮罩残留或按钮失效。

## 4. 3 条有意保留项的专业裁决

### 保留项 1：`R-P2-01` 渲染倍率整场固定（固定 `0.75`，不做静止 1.0/运动 0.85 动态切换）
- **裁决：同意为非阻断取舍。**
- **独立验证到的关键事实**：我用 `window.tour.stats().frame` 在展厅静置状态下间隔 `1000ms` 采样两次，读数均为 **`39 → 39`**，即**静止 1 秒内渲染器实际绘制帧数为 `0`**——主开发「本渲染器按需重绘、静止不跑帧循环」的说明属实。
- **专业理由**：在按需重绘架构下，若为「静止回弹 1.0」去动态 resize 画布，只会在下次交互重绘瞬间触发 ANGLE D3D11 后台缓冲重分配与锐度跳变，确实容易产生缓冲尖峰和画面呼吸感。
- **交付判断**：固定 `fixedScale:0.75`（缓冲 `[1440,810]`）下最新 perf `PASS`，各章 `meanFps` 较上轮稳中有升，课程内审行进演示流畅；主开发为独显保留 1.0 分支的策略合理。

### 保留项 2：`R-P2-02` GLB 解析 Web Worker 化本轮不做，采用分片贴图预热与推迟预取
- **裁决：同意为非阻断取舍。**
- **冷启动边界未回退**：票页在 `pointerdown` 前 `window.tour.loaded()` 实测仍为 **`[]`**，未提前拉取模型。
- **回弹动画窗口实测**：短拖 30% 松手后的 350ms 回弹窗口内，51 帧的平均 rAF 间隔为 **`6.82ms`**（其中 50 帧约 5–7ms 丝滑，仅 1 帧间隔 `63.5ms`）；用 `PerformanceObserver` 监听 `longtask` 在回弹前后窗口内记录到的 Long Task（`>50ms` 主线程长任务）为 **`0`**。
- **预热推迟与分片效果（改善明确）**：回弹后 `350–1200ms` 窗口实测 `max rAF` 仅 **`12.1ms`**、`>25ms` 帧数为 **`0`**（上轮此处为 `71.5ms` 尖峰，分片预热确实消除了回弹后预热尖峰）；票页纯空闲预热 1.65s 共 215 帧，`p95` 帧间隔仅 `12.0ms`，仅 1 帧 `97.5ms` 且无 Long Task。
- **补充诚实附注**：手指拖拽段本身仍有 1 帧约 `115ms` 的间隔（首次模型解析与输入启动重叠，与主开发 `motion-review` 的 `peel.maxRafGapMs:113` 同量级），发生在非回弹动画窗口，不影响内审演示流畅观感。

### 保留项 3：≤360px 底栏隐藏章节编号、保留中文短名
- **裁决：同意为非阻断取舍。**
- **实测布局数据**：320×800 底栏显示 `未亮 骨 手 形 人与城 光`，单行不换行，`document.documentElement.scrollWidth = 320 = innerWidth` 零横向溢出。
- **专业理由**：320px 扣除播放与读本按钮后每格仅约 `40px` 宽，三字的「人与城」已接近满格；若强塞 `00–05` 编号会导致按钮挤压或横向溢出，损害核心导航可用性。
- **信息完整性**：顶部 `#current` 仍完整显示 **`01 骨`**（编号+章名清晰且去掉了半截英文），章节编号信息并未丢失，只是从底栏移到顶栏显示。

## 5. 仍然存在的非阻断问题与未验证项

### 5.1 仍然存在的非阻断问题（均不影响本次内审交付签收）

1. **01 行走 `k=10.5` 过渡瞬间构图偏杂（即 `R-P1-01` PARTIAL 残留）**
   - 证据：视口 1920×1080，`k=10.5` 画面左侧约 1/3 是切去大半的白图版、中部约 40% 为空混凝土墙、右侧被黑门柱把画面劈开（截图 `proof/phase07-final/recheck/so_walk_k10_5_ui.png`）。
   - 复现：浏览器控制台执行 `window.tour.routeSeek(10.5)` 并截图观察。
   - 处置建议：课程内审级可保留；商业发布级只调 `museum.js` 非冻结朝向权重，让该半格视线略偏西南展项或提前对准门洞中轴（不改 `layout.json`）。
2. **320 超窄屏水平视野 `hFov=44.28°` 余量有限**
   - 证据：视口 320×800，鱼灯尾鳍贴近左屏边缘（截图 `proof/phase07-final/recheck/so_vp320_ch01_pins_ui.png`）。
   - 评估：因竖向 FOV 已达约 `91°` 软上限，继续拉宽横向会加大纵向广角度；当前主球完整、4 针零重叠零碰顶栏，判断为可接受的物理折中。
3. **来源索引弹窗标题断词**
   - 证据：视口 1920×1080，`sources` 弹窗 `h2`「研究来源、核验状态与展签索引」在 `.essay` 限宽下折成「…展 / 签索引」，将「展签」拆开（截图 `proof/phase07-final/recheck/so_sources_index_dialog.png`）。
   - 处置建议：纯排版小瑕疵，后续给标题加 `text-wrap:pretty` 或微调字号/内宽即可。
4. **拖拽启动与偶发单帧间隔波动（性能事实记录，非阻断）**
   - 证据：短拖拖拽段有 1 帧 `115ms` rAF 间隔，回弹窗内 50/51 帧顺滑、1 帧 `63.5ms`，票页空闲 1 帧 `97.5ms`；三处均无对应 Long Task（截图 `proof/phase07-final/recheck/so_peel_rebound_settled.png`）。
   - 评估：无长任务阻塞证据，回弹回弹后进度准确归 `0%`、未误入场，内审级不构成卡顿故障。

按纪律**不重报**的已声明合理边界：未摄制真实工艺正片而使用标明边界的字卡、V2Fun 锁定 GLB 内部几何/贴面细节、核显硬件倍率 `<1` 与集成显卡 34–65fps 本身、团队最终署名不伪造、母馆 `#enter` 落选择访问方式合同、已持 GA 再点「馆藏」重出检票页合同。

### 5.2 未验证项（如实说明）

- **全量 `qa-all` 与 `check-route.cjs` 未由我重跑**
  - 按只读与聚焦纪律，本人只读核验了最新 `qa-all.json`（12/12 `PASS`，mtime 晚于源码及 `museum/`、`public/` 产物）、`motion-review.json` 与 `performance-final.json`；`check-route.cjs` 的 `pass:true` 引用主开发声明未独立重跑。
- **打包 zip 与评审页生成脚本未执行**
  - `tools/package-phase07.py` 等会写工程产物，未在只读复核中运行；公开运行目录已独立核验为严格 19 文件且无内部图。
- **物理校色显示器人眼校色与 >30 分钟连续挂机显存稳定性**
  - 未做；本轮全部结论基于 headless Chrome 硬件 ANGLE WebGL2 的实拍帧缓冲与像素数值分析。
- **数十次高频交叉开关弹窗的长周期堆内存曲线**
  - 本次已验证 `sources` 与 `dialog` 全开关链路的 DOM/栈/遮罩状态正确及 `console/page` 零报错，未做数十次堆快照压测。

---

**Sign-off 签字结论**：`R-P0-01` **彻底关闭（PASS）**，7 项 `R-P1` 为 **6 PASS / 1 PARTIAL（非阻断）**，未发现二次改动新阻断退化，3 条保留项全部**同意为非阻断取舍**。结论：**可进入课程内审交付，无阻断项。**
建议主开发归档时将 `D:/Codex/AL_PHASE07_RECHECK_TMP/signoff-shots/` 下 49 张 `so_*.png` 原文件名复制进 `proof/phase07-final/recheck/`，并将上轮 `shots/` 一并归档，使本报告所有新旧截图引用均可直接打开。

---

# 附录 C：原独立复检人对终检冷启动黑屏补丁的追加核验（原文收录）

# 冷启动黑屏补丁 · 最后一项聚焦核验报告（Delta Sign-off）

- **核验对象**：`D:/Codex/AL_PHASE07_MUSEOGRAPHY_PRO` 当前工作区（最后一项补丁仅改非冻结 `museum.js`，基线 HEAD 仍为 `b44dc17a870f8c3fbe411dc641d087b70a43c51a`）。
- **源码补丁确认**：只读核对 `museum.js:590` 已改为 `size();paint()`（`calibrateRenderScale` 内 `size()` 后紧跟同步 `paint()`），`museum.js:679` 在 `window.__warmDone=true`（第 680 行）前加入 `if(!playing){r.shadowMap.needsUpdate=true;lastVisKey='';paint()}` 兜底补画。
- **截图约定**：截图实体保存在外部 `D:/Codex/AL_PHASE07_RECHECK_TMP/delta-shots/`，报告内引用统一写归档路径 `proof/phase07-final/recheck/dl_<文件名>.png`（文件名与 `delta-shots/` 中文件完全一致）。

## 1. 结论一句话

**冷启动「后台标定清空画布后变黑」隐患已彻底根治（0 清屏黑帧，并有同步任务级渲染序列铁证），且未影响正常交互动线，维持此前「可进入内审交付、无阻断项」的结论。** 仅如实附记一条非阻断性能提示：`.omit` 无障碍冷启动（未经拖拽预热）在入场后约 0.73s 仍有一次约 3.73s 的原有后台模型同步长任务，期间画面定格在入场首帧而**不变黑**（见第 5 节）。

## 2. 两次不动鼠标冷启动采样实测（外加交叉重复，累计 117 帧 0 黑帧）

测试方法：每次均为全新独立浏览器 context（1920×1080）冷启动 `/index.html`，票页 `pointerdown` 前 `loaded()` 实测均为 `[]`。分别在 (a) 点击 `.omit` 无障碍入场与 (b) 真实鼠标拖撕 AL 票至阈值松手后，**严格不移动鼠标、不点任何按钮、不调用 `jump`/`paint`**，从 `admitted` 起连续截图采样，直到观测 `__warmDone===true` 之后还持续 ≥3s 才结束。为免 UI 文字遮假，亮度统计一律只在 3D 画布矩形区域内计算（清屏色 `#171512` 对应 RGB `(23,21,18)`）。

### 2.1 主报告采样组（含单事件序列钩子，CDP 截图，采样循环外统一解码像素）

| 入场方式 | 采样帧数 | 清屏黑帧数 | 画布 `meanLum` 区间 | 画布 `maxLum` 最小值 | 亮度标准差 `std` 区间 | 清屏底色像素占比 | 相邻帧平均亮度最大下降 | 覆盖到 `warmDone+3s` |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| (a) `.omit` 冷启动不动鼠标 | 19 帧 | **0** | **`30.33 – 30.81`** | **`255`** | `32.86 – 33.10` | ≤ `1.29%` | **`0`（无下降）** | 是（末帧在 `warmDone` 后 `+3414.8ms`） |
| (b) 真鼠标拖撕松手不动鼠标 | 19 帧 | **0** | **`30.33 – 30.80`** | **`255`** | `32.86 – 33.10` | ≤ `1.29%` | **`0`（无下降）** | 是（末帧在 `warmDone` 后 `+4266.9ms`） |

- **判别对照**：若发生清屏，`meanLum` 会掉到约 `22`、`maxLum ≤ 24`、`std ≈ 0`、底色占比趋近 `100%`；实测全部帧远离该状态（`maxLum` 恒 `255`、`std` 恒约 `33`、相邻帧平均亮度无一次下降），`active` 全程恒为 `0`（始终停在 00 章）。两组 `__warmDone` 相对入场分别于 admitted 后 **`6546.6ms`（omit）** 和 **`1874.9ms`（peel）** 翻转，采样跨越了翻转前、翻转时刻与翻转后 3 秒以上。
- **交叉重复核验**：此前用 Playwright 标准 `page.screenshot()` 测的一轮（omit 20 帧 + peel 20 帧）与另一轮 CDP 截图序列（omit 20 帧 + peel 19 帧）也全部 `clearFrameCount=0`，亮度区间同样稳定在 `meanLum 30.33–30.81 / maxLum 255 / std≈33`；三轮独立采样合计 **117 张截图，清屏帧总数 0**。
- **代表性截图（均已逐张目视为正常 00 鱼灯厅画面）**：
  - omit 组：首帧 `proof/phase07-final/recheck/dl_omit_admit_first.png`；标定/预热中段帧 `proof/phase07-final/recheck/dl_omit_calib_mid.png`；`warmDone` 完成帧 `proof/phase07-final/recheck/dl_omit_warm_done_first.png`；静止末帧 `proof/phase07-final/recheck/dl_omit_still3s_end.png`。
  - peel 组：预热完成帧 `proof/phase07-final/recheck/dl_peel_warm_done_first.png`；静止 3s+ 末帧 `proof/phase07-final/recheck/dl_peel_still3s_end.png`。
- **关于采样间隔的诚实说明**：任务书期望间隔约 250–350ms。实测 peel 组间隔均值 `341.2ms`（min `231.6ms`），omit 组多数间隔在 `223–490ms`；但后台预热进行重负载编译时单次 CDP 截图本身往返达 `~500–738ms`（omit 首两帧间因页面内一次 `3.73s` 主线程 Long Task 截图同步等待了 `4.34s`），使截图时间轴出现空洞。因此额外用下述不依赖截图节奏的页面内事件序列钩子补齐了机理级无盲区证明。

### 2.2 无采样盲区的「同步任务级」序列证据（证明不会向屏幕呈现黑缓冲）

在 `admitted` 后立即同步包装 `r.setSize`、`r.render` 与 `requestAnimationFrame`，把所有事件**按真实代码执行先后顺序**推入同一个数组（不受 MutationObserver 微任务时间偏差影响），结果两组完全一致：

- omit 组与 peel 组各记录到 `setSize` 调用 **2 次**（先恢复原尺寸 `1920×1080` 随即设为缩放尺寸 omit `1440×810` / peel `1344×756`），两次调用在序列中紧挨着同一时刻（omit admitted 后 `4448.1ms`，peel admitted 后 `1037.0ms`）。
- 从 `setSize` 调用到紧随其后的屏幕 `render`（`getRenderTarget()===null`）开始，**两者之间插入的 rAF 回调数（即浏览器帧/合成周期数）均为 `0`**，时间差仅 **`2.1ms`（omit）/ `1.7ms`（peel）**——`size()` 清缓冲与 `paint()` 重绘在同一个 JS 同步任务内完成。浏览器合成器只在任务与微任务结束后提交帧，故**物理上不可能把清空后的画布合成上屏**。两组在窗口内各触发 **2 次屏幕渲染**，分别对应标定后 `size();paint()` 与 `warmDone` 前兜底补画两处补丁。
- （前一轮曾用 MutationObserver 微任务时间戳找渲染导致误判 `resizeToRenderMs` 虚高到 1.4s，本轮已用同步调用顺序序列核实纠正。）

## 3. 时效与完整性只读核对（全部本人实测）

- **`qa-all` 时效**：`museum.js` mtime 为 **`06:11:21`**（本轮确认精确值 `06:11:21.996`）；全部源码与 `museum/`、`public/` 构建产物中最新的 mtime 为 **`06:18:02`**。`proof/qa-all.json` mtime 为 **`06:19:41`**，晚于所有源码与产物，且 `result:"PASS"`、`failed:[]`、12 个步骤全为 `PASS`。
- **motion 与性能回归**：`proof/p7-motion/motion-review.json` mtime **`06:21:10`**（晚于源码），`result:"PASS"`，拖拽 `peel.maxRafGapMs:122`、行走 `spikes` 数组长度 `0`、`ignition.rampInversions` 数组长度 **`0`**。`proof/phase07-final/performance-final.json` mtime **`06:21:49`**（晚于源码），`result:"PASS"`，`fixedScale:0.75`。本人未重跑全量 `qa-all` 与 `check-route`，按只读纪律只读核验 JSON 与 mtime（主开发声明 `check-route` `pass:true`）。
- **锁定与公开红线**：16 项锁定文件（`layout.json`、`paper.js`、`lotus.js`、`slots.json`、`secondary.json`、8 个 `assets/*.glb`、3 个 `.blend`）SHA-256 本人逐一计算与 P6 备份 **16/16 完全一致**；`lightGLSL`（1,616 字符）与 P6 **逐字节一致**；`public/index.html` 与 `museum/light/index.html` **字节完全相同**；`public/` 目录严格 **`19` 个文件**（`15` 个 `data/` 数据包 + 4 个根文件），无任何 `.jpg`、音频或 `field`/`field-web` 文件。

## 4. 无副作用交互抽查（独立 context，真鼠标/按钮操作）

- **静止基线**：`.omit` 入场后完全不动鼠标直到 `__warmDone===true` 再静置 `2s`，00 画面正常（`meanLum 30.81 / maxLum 255 / std 33.1`，截图 `proof/phase07-final/recheck/dl_interact_00_still_clean_ui.png`）。
- **画布拖拽转头**：拖动画布后视角方向夹角变化 **`51.69°`**，首次触摸按既定设计自动开启手电（按钮变为「关闭手电」），墙面出现清晰暖色手电光斑（截图 `proof/phase07-final/recheck/dl_interact_00_turned.png`）——补画未锁死转头或干扰手电。
- **进入主厅到 01**：点 `aside`「进入主厅」后到达 `01 骨 / STRUCTURE`，`admitted` 仍为 `true`、无新 `#lift` 票（`liftVis:false`），01 画布 `meanLum=74.86` 正常非黑（截图 `proof/phase07-final/recheck/dl_interact_01_after_enter.png`）。
- **跳 05 与点亮**：点底部 `#chapter` 第 5 个按钮（`05 光`）直达 `05 光 / LIGHT`，不出新 AL 票（`admitted:true, liftVis:false`），暗场花瓣干净无交叉叠线、字牌清晰（截图 `proof/phase07-final/recheck/dl_interact_ch05_dark_ui.png`）；点「点亮一盏灯」后 `ignition=1`，画布平均亮度由暗态 `57.31` 升至 **`80.10`**（变亮），前瓣朱红晕染与叠透层次保持上轮修复成果（截图 `proof/phase07-final/recheck/dl_interact_ch05_lit_ui.png`）。`noNewTicketOverall=true`。
- **报错统计**：本次 delta 全部浏览器测试批次合计 `pageerror` **0**、`console.error` **0**、HTTP `4xx/5xx` **0**。

## 5. 仍有说明（非阻断性能提示与未验证项）

- **`.omit` 无障碍冷启动的一次约 3.73s 主线程长任务（非本补丁引入，画面不黑）**：实测 `.omit`（无撕票拖拽预热）冷启动在 admitted 后 **`0.73s` 起出现一段持续 `3,729ms`（约 `3.73s`）的 Long Task / rAF 间隔 `3,731.5ms`**，发生在标定 `size()`（admitted 后 `4.45s`）之前。期间画面**定格在已呈现的入场首帧 00 鱼灯画面**（前后帧截图均完整非黑，`meanLum 30.33→30.81`），并非黑屏。长任务来源为原 `bgWarm` 冷启动直接同步加载/构建 01 全场景模型与材质准备（异步 shader 编译 trace `compileAsync-group` 本身仅 `13.9–589.5ms`）；本次补丁只增加 2 次屏幕 `paint()`，其 `setSize`→`render` 仅 `1.7–2.1ms`，不可能是 3.7s 阻塞源头。对比真撕票 `peel` 路径（拖拽已预热模型）入场后**最大 rAF 间隔仅 `633.7ms`**（无秒级定格，主开发 `motion-review` 拖拽 max `122ms` 亦印证撕票路径）。内审级不影响「无阻断项」判定；若后续冲商业级体验，建议把 omit 路径的 01 模型同步准备也挪到票页空闲分片或 Worker 预热。
- **未验证项**：全量 `qa-all`、`check-route.cjs` 未由本人重跑（只读核对 JSON 与 mtime 已通过）；未在物理校色显示器上做肉眼长时间观察（结论基于硬件 ANGLE WebGL2 实拍缓冲与浏览器合成序列分析）。
- **纪律收尾核对**：本 delta 核验前后工程 `git diff` SHA-256 完全一致、`git status --short` 逐行一致，未修改任何工程文件、未执行 `node build.cjs`、未改测试断言；自起的 Chrome 与 HTTP 服务均已关闭，进程核查残留 Chrome 数为 `0`，未触碰任何无关进程。
