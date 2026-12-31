# Phase 06 / 主馆 Visitor 与 HR 五轮实测记录

**Result: PASS**  
**Recorded:** 2026-12-26  
**Branch:** `integration/phase06-kimi`

## Scope

在当前集成分支的本地主馆服务中，使用 Chrome 实际运行以下流程：

- Visitor 入口，连续 5 轮进入《光的骨骼》、浏览 00–05 六个章节、退出特展并再次进入。
- HR 入口，连续 5 轮从共享导览地图进入《光的骨骼》、浏览 00–05 六个章节、退出特展并再次进入。

每次重新进入均记录 iframe `src`、特展构建号和退出后的 iframe 卸载状态。

## Measured results

| Check | Result |
| --- | --- |
| Visitor rounds | PASS · 5/5 |
| HR rounds | PASS · 5/5 |
| Six chapters per round | PASS · 10/10 |
| Current museum release | `b1936a97cdf6bb256bbc` in all 10 mounts |
| Current light build | `6032113166561448373a` in all 10 mounts |
| Unique iframe entry values | PASS · 10/10 unique |
| Iframe removed after exit | PASS · 10/10 |
| Page, console and HTTP errors | 0 |

## Recording

- `proof/live-five-rounds/visitor-hr-five-rounds.mp4`
- `proof/live-five-rounds/visitor-hr-five-rounds.webm`
- `proof/live-five-rounds/visitor-hr-five-rounds.json`

The capture is 1440 × 900 at 25 fps and 02:33.40 long. The MP4 is a playback copy of the original WebM. The JSON file contains the per-round iframe URLs, build identifiers, chapter labels and checksums.

## Reproduction

```powershell
node tools/record-five-rounds.cjs
```

The script starts a temporary local server, records the flow with Chrome, closes the iframe after each exit, writes the evidence under `proof/live-five-rounds/`, and stops the temporary server.

For the first Visitor round the sticker is peeled by pointer drag. Later rounds use the approved accessible `继续进入` action after the ticket is shown. This keeps the recording focused on repeated entry and exit behavior while avoiding a flaky repeated canvas drag in headless Chrome.

## Boundary

This is a local browser validation against the current repository build. It does not represent production CDN, China mainland network, or low-end device performance.
