# Phase 06 / 五轮连续进入退出验证

**PASS · 2026-12-26**

在正式 `tools/p0-integration.cjs` 的临时副本中，将 Visitor 与 HR 的三轮循环各扩展为五轮。正式脚本未修改，临时脚本在运行后删除。

- Visitor：5 轮进入《光的骨骼》、切换六章、返回主馆
- HR：5 轮从共享地图进入、切换六章、返回主馆
- 每轮 AL 门票、当前 release、章节不重复检票、返回后 iframe 卸载均通过
- 断言：147
- 页面、控制台及 HTTP 错误：0
- iframe 每次挂载使用新的 `entry` 查询值

原始断言输出保存在 `proof/p0/p0.json`。摘要保存在 `docs/phase06-five-cycle.json`。
