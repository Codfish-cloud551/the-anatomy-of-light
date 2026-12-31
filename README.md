# 光的骨骼 · The Anatomy of Light

**秦淮灯彩制作技艺｜2026 年 12 月 31 日封板**  
**Qinhuai lantern making · Frozen edition · 31 December 2026**

一盏灯亮起之前，有哪些劳动已经完成？这座三维展览从竹骨和纸面出发，沿着手艺、造型与城市生活的联系，走向最后一室的光。

What work has already taken place by the time a lantern lights up? This six-room exhibition follows Qinhuai lantern making from bamboo ribs and paper to the hands, communities and streets that give the lantern its form.

| 章节 | 展厅 | Gallery |
| --- | --- | --- |
| 00 | 未亮 | Before Light |
| 01 | 骨 | Structure |
| 02 | 手 | Hands |
| 03 | 形 | Form |
| 04 | 人与城 | People & City |
| 05 | 光 | Light |

## 本地参观 · Local viewing

在仓库根目录执行以下命令。仅需 Python 3 和支持 WebGL 2、硬件加速及 DecompressionStream 的现代桌面浏览器。  
Run from the repository root with Python 3. Use a modern desktop browser with WebGL 2, hardware acceleration and DecompressionStream.

```sh
python3 -B -m http.server 4255 --bind 127.0.0.1 --directory public
```

[进入展厅 · Enter](http://127.0.0.1:4255/index.html) · [策展读本 · Reader](http://127.0.0.1:4255/Reading.html)

按 Ctrl+C 停止。请保留整个 `public/` 目录。无需安装 Node.js 或重建项目。  
Stop with Ctrl+C. Keep the entire `public/` directory together. No Node.js installation or rebuild is required.

## 归档范围 · Archive guide

| 路径 / Path | 内容 / Contents |
| --- | --- |
| `public/` | 封板公开版，含 11 条展签、读本及 15 个模型和贴图数据包。Frozen visitor edition with 11 records, a reader and 15 model and texture bundles. |
| `assets/`, `textures/`, `data/`, `vendor/master/` | 模型、贴图与展示数据。Models, textures and scene data. |
| `*.js`, `*.css`, `*.cjs`, `work/optics.js` | 展厅、光学、交互及构建源码。Gallery, optics, interaction and build sources. |
| `museum-shell/`, `museum/` | 母馆外壳与现存资源，未附内部嵌入展。Host museum sources and surviving assets. The internal embedded show is excluded. |
| `tools/`, `work/`, `docs/` | 制作工具、技术记录与历史检查脚本。Production tools, engineering notes and historical checks. |
| `SHA256SUMS` | 在根目录运行 `shasum -a 256 -c SHA256SUMS` 校验文件。Verify the archive from the repository root. |

公开版标识为 `5f2858c4195c4645a0e1`。现成公开版逐字节保留。内部成品、访谈原件与原声影片、田野影像、内部审查材料及个人资料已排除。源码中部分署名及调查标识已匿名化，`catalog.cjs` 仅保存公开展签。原工程中的母馆嵌入目录为空。请以 `public/index.html` 为参观入口。

The public build (`5f2858c4195c4645a0e1`) is preserved byte for byte. Internal editions, interview originals and soundtracks, field photographs, private reviews and personal records are excluded. Selected source credits and research identifiers are anonymized. The catalog contains only public entries. The supplied museum embed directories were empty. Use `public/index.html` for viewing.

历史构建依赖 Three.js 0.183.2、esbuild 0.27.7、Lucide 0.468.0、meshoptimizer 及外部 Windows 工具路径。完整构建与部分检查还需要已排除的内部材料。请勿在封板副本上执行构建或历史测试脚本。

The historical pipeline references Three.js 0.183.2, esbuild 0.27.7, Lucide 0.468.0, meshoptimizer and external Windows paths. The full build and some checks require omitted internal materials. Preserve the snapshot by avoiding build and historical test scripts in this checkout.

## 来源与许可 · Credits and rights

部分灯彩模型由 V2Fun 生成，经 Blender 整合或重建。光学贴图来自 AL_MASTER_GALLERY_V1。数字展品用于策展表达。  
Selected lantern models were generated with V2Fun and integrated or reconstructed in Blender. Optical textures originate from AL_MASTER_GALLERY_V1. These digital objects are interpretive exhibits.

[Three.js](Three-LICENSE.txt) · [Lucide](Lucide-LICENSE.txt) · [Space Grotesk](museum-shell/Space-OFL.txt) · [Inter](museum-shell/media/Inter-OFL.txt) · [Mono](museum-shell/media/Mono-OFL.txt)

第三方组件按各自许可使用。此归档未为其他作品授予额外的开放许可。  
Third-party components retain their respective licenses. No additional open license is granted for the remaining works.
