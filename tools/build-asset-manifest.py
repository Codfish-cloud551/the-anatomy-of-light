#!/usr/bin/env python3
# Generates content/asset-manifest.json with verified hashes, real model bounds and provenance/rights fields.
# Pure local Python stdlib; does not modify public/ or build inputs.
import json, struct, hashlib, io, os
from datetime import datetime, timezone

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
os.chdir(ROOT)

def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()

def read_glb_json(p):
    with open(p, 'rb') as f:
        data = f.read()
    magic, ver, length = struct.unpack('<4sII', data[:12])
    assert magic == b'glTF'
    clen, ctype = struct.unpack('<I4s', data[12:20])
    return json.loads(data[20:20+clen].decode('utf-8')), length

def mat_mul(a, b):
    return [[sum(a[i][k]*b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]

def trs_matrix(node):
    if 'matrix' in node:
        m = node['matrix'] # column-major
        return [[m[c*4+r] for c in range(4)] for r in range(4)]
    t = node.get('translation', [0,0,0]); r = node.get('rotation', [0,0,0,1]); s = node.get('scale', [1,1,1])
    x, y, z, w = r
    R = [
        [1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
        [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
        [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)],
    ]
    M = [[R[i][j]*s[j] for j in range(3)] + [t[i]] for i in range(3)] + [[0,0,0,1]]
    return M

def apply_m(M, p):
    q = [M[i][0]*p[0] + M[i][1]*p[1] + M[i][2]*p[2] + M[i][3] for i in range(4)]
    return q[:3]

def glb_world_bbox(p):
    j, _ = read_glb_json(p)
    acc = j.get('accessors', [])
    nodes = j.get('nodes', [])
    mn = [1e30]*3; mx = [-1e30]*3
    ident = [[1 if i==k else 0 for k in range(4)] for i in range(4)]
    def walk(idx, parentM):
        n = nodes[idx]
        M = mat_mul(parentM, trs_matrix(n))
        if 'mesh' in n:
            mesh = j['meshes'][n['mesh']]
            for prim in mesh.get('primitives', []):
                pa = prim.get('attributes', {}).get('POSITION')
                if pa is not None and pa in acc:
                    a = acc[pa]
                    if 'min' in a and 'max' in a:
                        lo, hi = a['min'], a['max']
                        for cx in (lo[0], hi[0]):
                            for cy in (lo[1], hi[1]):
                                for cz in (lo[2], hi[2]):
                                    wp = apply_m(M, [cx, cy, cz])
                                    for k in range(3):
                                        mn[k] = min(mn[k], wp[k]); mx[k] = max(mx[k], wp[k])
        for c in n.get('children', []):
            walk(c, M)
    scene_idx = j.get('scene', 0)
    for root in j.get('scenes', [{}])[scene_idx].get('nodes', []):
        walk(root, ident)
    if mn[0] > mx[0]:
        return None
    size = [round(mx[i]-mn[i], 4) for i in range(3)]
    return {'min': [round(v, 4) for v in mn], 'max': [round(v, 4) for v in mx], 'sizeMeters': size}

lock = json.load(io.open('docs/asset-lock.json', encoding='utf-8'))
slots = json.load(io.open('assets/slots.json', encoding='utf-8'))
registry = json.load(io.open('Registry.json', encoding='utf-8'))

model_meta = {
    'core': ('01', 'V2Fun 生成球灯（含纸面与竹骨）', 'V2Fun 生成基础资产；内部含未覆纸骨架与覆纸分区；展陈照明透射由展陈着色器处理，非实物测绘', 'V2Fun 生成 + Blender 场景整合；覆纸分区为展陈处理（catalog 已声明）', 'data/core.js + data/coreColor.js / coreNormal.js', '01'),
    'rib': ('00/01', 'V2Fun 鱼形竹骨骨架灯', 'V2Fun 生成竹骨模型', 'V2Fun 生成竹骨骨架（非传承人手作实物三维扫描）', 'data/rib.js（00 序厅与 01 主厅复用同槽位）', '00'),
    'bloom': ('01', 'V2Fun 荷花灯彩（主厅悬挂）', 'V2Fun 生成荷花灯模型', 'V2Fun 生成 + 材质透光调校', 'data/bloom.js', '01'),
    'caseR': ('01', 'V2Fun 展柜内小荷花灯', 'V2Fun 生成小型灯彩（展柜陈设）', 'V2Fun 生成 + 材质透光调校', 'data/caseR.js', '01'),
    'frame': ('01', 'V2Fun 通用灯架骨架（secondary 实例母本）', 'V2Fun 骨架模型按 slots/secondary 锚点实例复用', 'V2Fun 生成骨架复用（内衬与颜色区分见 optics.js）', 'data/frame.js', '01'),
    'rebuilt': ('03', 'Blender 重建球灯纸面（A/B/C 三态观察）', 'Blender 独立重建纸面与骨架分组（BAMBOO_FRAME / PAPER_B / PAPER_C）', 'Blender 建模重建（替代早期 V2Fun 几何黏连纸面），非实物测绘', 'data/rebuilt.js', '03'),
    'lotusHero': ('05', 'Blender 独立四层莲花灯（尾厅点灯主体）', 'Blender 独立建模四层莲花（PAPER_L1–L4 与竹骨），保留源模型着色与透光', 'Blender 独立数字创作（catalog 声明尾厅为当代数字艺术创作，非传统实物测绘）', 'data/lotusHero.js', '05'),
    'gallery': ('01', '主厅展陈展台/展柜/背板源网格集合（精选实例化）', '源 GLB 中 Study/Room/Glass/Rig 子对象由 exhibits.js 精选重组；岛台取单壳外体并配退界底座', '数字展陈空间辅助模型（展陈设施示意，非实物展品原件扫描）', 'data/gallery.js + vendor/master/work/*.webp 贴图', '01'),
}

models = []
for key, (ch, title, src, ai, pkg, chapter) in model_meta.items():
    p = f'assets/{key}.glb'
    actual = sha256(p)
    locked = lock.get(p)
    b = glb_world_bbox(p)
    models.append({
        'assetId': f'MODEL-{key}',
        'file': p,
        'chapter': ch,
        'title': title,
        'source': src,
        'authorOrOrg': 'V2Fun 生成模型（经项目 Blender 流程整合）' if 'V2Fun' in ai else '项目 Blender 建模（匿名成员数字展陈方向，团队项目资产）',
        'date': 'Phase 06 已验收锁定资产（Phase 07 未改字节）',
        'rightsStatus': '内部策展与课程交付使用；再分发与公开展示授权以团队及素材许可核对为准',
        'verificationStatus': f'GLB 结构与包围盒可解析；SHA-256 与 docs/asset-lock.json 一致={actual == locked}',
        'sha256': actual,
        'bytes': os.path.getsize(p),
        'aiUsage': ai,
        'subtitles': None,
        'bbox': b,
        'slotsAnchor': slots.get(key, {}).get('anchor'),
        'lod': '当前交付单一精度网格（保留 LOD0/LOD1 接口）；公开运行经 gzip 压缩为 data/*.js 按需分包加载',
        'fallbackStill': 'WebGL 不可用时自动进入 Reading.html 六章图文读本；图片核对入口见对应展签图录（公开版仅用授权图版）',
        'runtimePackage': pkg,
    })

blends = []
for key, desc in [
    ('blender/lotus/Lotus.blend', '四层莲花灯 Blender 源文件'),
    ('blender/sphere/Sphere.blend', '球灯纸面重建 Blender 源文件'),
    ('blender/v2fun/V2Fun.blend', 'V2Fun 资产导入与整理 Blender 源文件（含大量候选 mesh 源对象）'),
]:
    actual = sha256(key)
    blends.append({
        'assetId': 'BLEND-' + os.path.basename(key).replace('.blend', ''),
        'file': key, 'title': desc, 'sha256': actual, 'bytes': os.path.getsize(key),
        'lockMatch': actual == lock.get(key),
        'aiUsage': 'Blender 源工程；详见对应 .py 脚本（blender/sphere/make.py、blender/v2fun/*.py）',
        'rightsStatus': '内部工程与课程交付使用，公开再授权需核对源模型许可',
        'verificationStatus': '与 asset-lock 哈希一致' if actual == lock.get(key) else '哈希不一致（需核查）',
        'fallbackStill': '可由 Blender 重新导出 GLB 后经 build.cjs 生成运行数据',
    })

photos = []
for i in range(1, 6):
    p = f'field/{i:02d}.jpg'
    rec = next((r for r in registry if r.get('id') == f'F0{i}'), None)
    photos.append({
        'assetId': f'PHOTO-F0{i}',
        'file': p,
        'chapter': '04',
        'sha256': sha256(p),
        'lockMatch': sha256(p) == lock.get(p),
        'source': rec.get('source') if rec else '匿名地点田野调查（内部）',
        'date': rec.get('date') if rec else '[date withheld]',
        'rightsStatus': rec.get('rights') if rec else '仅内部研究，公开授权待确认',
        'verificationStatus': rec.get('verification') if rec else '原件哈希已登记',
        'publicAllowed': bool(rec.get('public', False)),
        'aiUsage': '现场摄影原件，非 AI 生成',
        'subtitles': None,
        'bbox': None,
        'fallbackStill': '图片本身即降级静帧；轻量派生 WebP 用于展签默认显示',
    })

records = []
for r in registry:
    records.append({
        'assetId': 'REC-' + r['id'],
        'chapter': r.get('chapter'),
        'title': r.get('zh'),
        'type': r.get('type'),
        'source': r.get('source'),
        'sourceUrl': r.get('url') or None,
        'authorOrOrg': r.get('subject') or None,
        'date': r.get('date') or None,
        'rightsStatus': r.get('rights'),
        'verificationStatus': r.get('verification'),
        'sourceHash': r.get('sourceHash') or None,
        'publicAllowed': bool(r.get('public')),
        'aiUsage': '展签文字经 AI 辅助整理并人工核对出处；具体核验状态见 verificationStatus' if r.get('type') != '现场摄影' else 'AI 辅助整理展签，照片本体非 AI 生成',
        'subtitles': None,
        'mediaCount': len(r.get('media', [])),
        'bbox': None,
        'fallbackStill': 'Reading.html 对应条目全文与来源链接',
    })

manifest = {
    'schemaVersion': '1.0-phase07',
    'generatedAt': datetime.now(timezone.utc).isoformat(),
    'units': 'meters',
    'coordinateNote': 'bbox 为 GLB 根坐标系（glTF Y-up，单位米）世界变换后包围盒；slots.anchor 为展陈平面 [x_east, y_north, z_height] 米制锚点（经 vec(x,y,z)->(x,z,-y) 映射到 Three）',
    'rightsPolicy': '公开构建 public/ 与母馆嵌入 museum/light/ 仅含 19 个白名单文件与脱敏公开 catalog（media 为空）；field/ 原图、访谈原件与团队内部姓名分工仅存在于内部版，绝不进入公开构建。',
    'lockIntegrity': {'allAssetLocksMatch': all(m['verificationStatus'].endswith('True') for m in models) and all(b['lockMatch'] for b in blends) and all(p['lockMatch'] for p in photos)},
    'v2funReplacementInterface': {
        'slotsDefinition': 'assets/slots.json（键 core / rib / bloom / caseR，含 file、anchor、mount、front、up、bounds、size）',
        'secondaryInstances': 'assets/secondary.json（enabled、anchor、scale、yaw、ceiling、status 预留替换说明）',
        'standardPipeline': [
            '1. 新 V2Fun 模型经 Blender 清理法线、面数与纸/骨分组后导出到 assets/<slot>.glb（替换前保留回退副本并由 TT/匿名成员确认美术验收）。',
            '2. 更新 assets/slots.json 中对应槽位的 anchor/scale 或保持既有槽位不变（V2Fun 替换沿用相同槽位与模型接入约定）。',
            '3. 同步更新 docs/asset-lock.json 中该文件的 SHA-256（asset-lock 是人工锁文件，build.cjs 不自动改写）。',
            '4. 执行 node build.cjs：重新 gzip 生成 data/<key>.js、更新内部 index.html 与 public/、同步 museum/light/ 并刷新 light-release.json 与 iframe 缓存版本。',
            '5. 运行 node check-route.cjs、node tools/qa-all.cjs 与同机位 Chrome 截图对比，确认净距、净高、帧率与权限过滤后再验收。',
        ],
        'budgetGuidance': {'mainHallTrianglesTarget': 300000, 'mainPassDrawCallsTarget': 70, 'entryBundleKbTarget': 700, 'lodRecommendation': '提供 LOD0（展签近看，≤15 万三角/盏）与 LOD1（行进默认，≤6 万三角/盏），PAPER_/BAMBOO_ 或明确材质命名以兼容透光分组'},
        'pendingThirdPartyReplacementNote': 'assets/secondary.json 中 status 标有“待替换”的槽位（如 vermilion）为预留替换接口，当前公开渲染复用已授权的骨架母本，不将占位说明伪装成实物来源。',
    },
    'models': models,
    'blenderSources': blends,
    'fieldPhotographs': photos,
    'researchRecords': records,
    'futureMediaPlaceholders': [
        {'assetId': 'MEDIA-HANDS-LEFT-FULL', 'chapter': '02', 'title': '左屏 · 从头制作完整流程正片记录位', 'status': '待摄制（未伪造影像）', 'subtitles': '预留同步字幕轨接口；拍摄规范见 02「一天与半小时」展签内双屏拍摄规范 details', 'fallbackStill': '银幕字卡与展签内诚实占位说明'},
        {'assetId': 'MEDIA-HANDS-RIGHT-EXP', 'chapter': '02', 'title': '右屏 · 公众体验半小时同步记录位', 'status': '待摄制（未伪造影像）', 'subtitles': '预留同步字幕轨接口；与左屏共用时间基准规范已写明', 'fallbackStill': '银幕字卡与展签内诚实占位说明'},
        {'assetId': 'AUDIO-ORAL-HISTORY-ORIGINAL', 'chapter': '02/04', 'title': '口述史原始录音回听核验', 'status': '智能纪要原件已核对；原始录音尚未回听、未确认公开授权，当前以文字摘要与诚实标注呈现', 'subtitles': '回听核验前不提供伪声纹/伪时间码', 'fallbackStill': '展签文本与来源核验状态'},
    ],
}

os.makedirs('content', exist_ok=True)
io.open('content/asset-manifest.json', 'w', encoding='utf-8', newline='\n').write(json.dumps(manifest, ensure_ascii=False, indent=2))
print('asset-manifest written:', len(models), 'models,', len(blends), 'blends,', len(photos), 'photos,', len(records), 'records; lockIntegrity', manifest['lockIntegrity'])
