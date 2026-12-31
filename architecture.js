import * as T from 'three'
import {roomBounce} from './materials.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import plan from './layout.json'
import media from './media.json'
import {facilities, drawWeaveDiagram} from './facilities.js'
import {sites, levels} from './exhibits.js'
import {lightRoom} from './lightroom.js'
import {lab} from './lab.js'
import {getMaterials, matForTone, legacyMatForTone, boxGeo} from './materials.js'

export const vec = (x, y, z) => new T.Vector3(x, z, -y)

const WALL_T = 0.24

function mergeIntervals(ivs) {
  const s = ivs.map(v => [v[0], v[1]]).sort((a, b) => a[0] - b[0])
  const out = []
  for (const [a, b] of s) {
    if (out.length && a <= out[out.length - 1][1] + 0.02) out[out.length - 1][1] = Math.max(out[out.length - 1][1], b)
    else out.push([a, b])
  }
  return out
}

export function build(scene, assets) {
  const lib = getMaterials(levels)
  const roof = new T.Group(), high = new T.Group(), signs = new T.Group(), tracks = new T.Group()
  scene.add(roof, high, signs, tracks)

  function mat(tone) {
    if (typeof tone !== 'number') return tone
    return matForTone(tone, levels)
  }
  function legacyMat(tone) { return legacyMatForTone(tone, levels) }
  function flat(g) {
    // Only for genuinely luminous tiny apertures; avoid large flat stickers.
    return new T.MeshStandardMaterial({color:g, roughness:.5, metalness:.2, emissive:new T.Color(g / 255, g / 255, g / 255).multiplyScalar(.05)})
  }

  function place(geo, x, y, z, m, parent = scene, opts = {}) {
    const mesh = new T.Mesh(geo, mat(m))
    mesh.position.copy(vec(x, y, z))
    parent.add(mesh)
    mesh.receiveShadow = opts.receiveShadow ?? true
    mesh.castShadow = opts.castShadow ?? true
    return mesh
  }
  function box(x, y, z, w, d, h, m, parent = scene, opts = {}) {
    if (w <= .001 || d <= .001 || h <= .001) return null
    const p = vec(x, y, z)
    const bevel = opts.bevel ?? Math.min(.012, w * .2, d * .2, h * .2)
    const geo = boxGeo(w, h, d, [p.x, p.y, p.z], {tile:opts.tile ?? 2.4, bevel, seg:opts.seg ?? 1})
    const mesh = new T.Mesh(geo, mat(m))
    mesh.position.copy(p)
    parent.add(mesh)
    mesh.receiveShadow = opts.receiveShadow ?? true
    mesh.castShadow = opts.castShadow ?? true
    return mesh
  }
  function inst(geo, material, items, parent = scene, opts = {}) {
    if (!items.length) return null
    const im = new T.InstancedMesh(geo, material, items.length)
    const m4 = new T.Matrix4(), q = new T.Quaternion(), pos = new T.Vector3(), scl = new T.Vector3()
    const e = new T.Euler()
    items.forEach((it, i) => {
      const [x, y, z, w = 1, h = 1, d = 1, ry = 0] = it
      const p = vec(x, y, z)
      pos.set(p.x, p.y, p.z); scl.set(w, h, d); e.set(0, ry, 0); q.setFromEuler(e)
      m4.compose(pos, q, scl); im.setMatrixAt(i, m4)
    })
    im.instanceMatrix.needsUpdate = true
    im.castShadow = opts.castShadow ?? true
    im.receiveShadow = opts.receiveShadow ?? true
    parent.add(im)
    return im
  }
  function disc(x, y, z, r, h, m, opts = {}) {
    const geo = new T.CylinderGeometry(r, r, h, opts.segments ?? 72)
    const o = place(geo, x, y, z, m, opts.parent ?? scene, opts)
    return o
  }

  const labelGeo = new T.PlaneGeometry(1, 1)
  function label(x, y, z, w, h, angle, rows, ink = '#242423', paper = null, group = signs) {
    const c = document.createElement('canvas'); c.width = 1600; c.height = Math.max(32, Math.min(4096, Math.round(c.width * h / w)))
    const g = c.getContext('2d')
    if (paper) { g.fillStyle = paper; g.fillRect(0, 0, c.width, c.height) }
    g.fillStyle = ink; g.textBaseline = 'middle'
    for (const [txt, size, left, top, weight = 600, align] of rows) {
      g.font = weight + ' ' + Math.round(size * c.width) + 'px Arial, "Microsoft YaHei", sans-serif'
      g.textAlign = align === 'center' ? 'center' : 'left'
      const maxW = align === 'center' ? c.width * .92 : (.99 - left) * c.width
      g.fillText(txt, left * c.width, top * c.height, maxW)
    }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 16
    const lc = new T.Color(ink), lumVal = lc.r * .299 + lc.g * .587 + lc.b * .114
    const m = new T.MeshStandardMaterial({
      map:tex, transparent:!paper, alphaTest:paper ? 0 : .05, roughness:.88, metalness:0, envMapIntensity:.18,
      depthWrite:!!paper, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2, side:T.FrontSide,
    })
    if (!paper && lumVal > .35) { m.emissive = new T.Color(ink); m.emissiveMap = tex; m.emissiveIntensity = .34 }
    const o = new T.Mesh(labelGeo, m)
    o.position.copy(vec(x, y, z)); o.rotation.y = angle; o.scale.set(w, h, 1)
    o.castShadow = false; o.receiveShadow = true; o.renderOrder = paper ? 1 : 2
    o.userData.isLabel = true; o.userData.nx = Math.sin(angle); o.userData.nz = Math.cos(angle)
    group.add(o)
    return o
  }
  function mark(i, x, y, z, width, angle, ink) {
    const r = plan.rooms[i]
    return label(x, y, z, width, width * .89, angle, [[r.id, .32, .03, .2, 800], [r.name, i === 4 ? .16 : .21, .035, .56, 700], [r.en, .052, .04, .85, 700]], ink)
  }
  function bench(x, y, length = 2.2, deep = .46, top = .44, angle = 0) {
    // Solid ash timber beam on two transverse black steel blade legs (PSA Beam Bench typology).
    const g = new T.Group()
    g.position.copy(vec(x, y, 0)); g.rotation.y = angle
    const beamGeo = boxGeo(length, .11, deep, [0, 0, 0], {tile:1.2, bevel:.007})
    const beam = new T.Mesh(beamGeo, lib.woodWarm)
    beam.position.set(0, top - .055, 0); beam.castShadow = true; beam.receiveShadow = true
    g.add(beam)
    const legH = top - .11
    for (const s of [-1, 1]) {
      const lx = s * (length / 2 - .26)
      const leg = new T.Mesh(boxGeo(.045, legH, deep * .78, [0, 0, 0], {tile:1, bevel:.004}), lib.steelBlack)
      leg.position.set(lx, legH / 2, 0); leg.castShadow = true; leg.receiveShadow = true
      g.add(leg)
      // Small floor flange plate under each blade leg
      const foot = new T.Mesh(boxGeo(.09, .01, deep * .84, [0, 0, 0], {tile:1, bevel:.002}), lib.steelBlack)
      foot.position.set(lx, .005, 0); foot.castShadow = false; foot.receiveShadow = true
      g.add(foot)
    }
    high.add(g)
    return g
  }

  function portal(d) {
    // Projecting steel architrave casing: every parallel face pair separated by >=12mm (zero shared cut planes, zero grazing shimmer).
    const [x, y] = d.at, xway = d.axis === 'x', w = d.width, h = d.height
    const jambH = h - .018
    for (const s of [-1, 1]) {
      const a = s * (w / 2 + .004)
      box(x + (xway ? a : 0), y + (xway ? 0 : a), jambH / 2, xway ? .044 : .30, xway ? .30 : .044, jambH, lib.steelBlack, high, {bevel:.003, castShadow:false})
    }
    box(x, y, h - .008, xway ? w + .024 : .34, xway ? .34 : w + .024, .044, lib.steelBlack, high, {bevel:.003, castShadow:false})
  }

  // Canonical deduplicated wall lines across all room boundaries: zero duplicate walls, zero unclosed boundary spans.
  function buildWalls() {
    const groups = new Map()
    const addSeg = (axis, fixed, lo, hi, H) => {
      const key = axis + ':' + fixed.toFixed(3)
      if (!groups.has(key)) groups.set(key, {axis, fixed, ivs:[]})
      groups.get(key).ivs.push({lo:Math.min(lo, hi), hi:Math.max(lo, hi), H})
    }
    for (const r of plan.rooms) {
      const [a, b, c, d] = r.box, H = r.height
      addSeg('x', b, a, c, H); addSeg('x', d, a, c, H)
      addSeg('y', a, b, d, H); addSeg('y', c, b, d, H)
    }
    for (const {axis, fixed, ivs} of groups.values()) {
      const xway = axis === 'x'
      const merged = mergeIntervals(ivs.map(v => [v.lo, v.hi]))
      const doorsOnLine = plan.doors.filter(d => d.axis === axis && Math.abs(d.at[xway ? 1 : 0] - fixed) < .06)
      for (const [m0, m1] of merged) {
        // Split at all contributing source endpoints to assign exact max height of overlapping rooms at each piece.
        const cuts = new Set([m0, m1])
        for (const v of ivs) if (v.lo > m0 + .001 && v.lo < m1 - .001) cuts.add(v.lo), cuts.add(v.hi > m1 ? m1 : v.hi)
        const cs = [...cuts].sort((a, b) => a - b)
        for (let i = 0; i < cs.length - 1; i++) {
          const p0 = cs[i], p1 = cs[i + 1]
          if (p1 - p0 < .012) continue
          const mid = (p0 + p1) * .5
          let H = 0
          for (const v of ivs) if (mid >= v.lo - .001 && mid <= v.hi + .001) H = Math.max(H, v.H)
          if (H <= .01) continue
          // Subtract door spans inside [p0, p1].
          let cursor = p0
          const spans = []
          const ds = doorsOnLine.map(d => ({s:Math.max(p0, d.at[xway ? 0 : 1] - d.width / 2), e:Math.min(p1, d.at[xway ? 0 : 1] + d.width / 2), h:d.height}))
            .filter(o => o.e > o.s).sort((a, b) => a.s - b.s)
          for (const o of ds) {
            if (o.s > cursor + .005) spans.push([cursor, o.s, 0, H])
            if (o.h < H - .005) spans.push([o.s, o.e, o.h, H - o.h])
            cursor = Math.max(cursor, o.e)
          }
          if (cursor < p1 - .005) spans.push([cursor, p1, 0, H])
          for (const [a, b, z0, hh] of spans) {
            if (b - a < .012 || hh < .012) continue
            const m = (a + b) * .5, wAlong = b - a
            const matUse = fixed <= -12.9 && xway ? lib.fairWallWarm : lib.fairWall
            if (xway) box(m, fixed, z0 + hh / 2, wAlong, WALL_T, hh, matUse, high, {bevel:.008})
            else box(fixed, m, z0 + hh / 2, WALL_T, wAlong, hh, matUse, high, {bevel:.008})
            // Recessed shadow-gap skirting plinth (2cm recessed each side -> crisp architectural base reveal).
            if (z0 === 0 && wAlong > .22) {
              lib.floor.wallShadow(xway ? m : fixed,xway ? fixed : m,xway ? wAlong : WALL_T,xway ? WALL_T : wAlong)
              const sh = .085, sw = wAlong - .11, sd = WALL_T - .14
              if (xway) box(m, fixed, sh / 2, sw, sd, sh, lib.steelBlack, high, {bevel:.002, castShadow:false})
              else box(fixed, m, sh / 2, sd, sw, sh, lib.steelBlack, high, {bevel:.002, castShadow:false})
            }
          }
        }
      }
    }
  }

  function ceilingSlab(x, y, w, d, topH, m = lib.ceiling) {
    // Slab bottom 12mm below wall top (bearing overlap), XY inset 15mm so adjacent slabs have 30mm non-coplanar joint over solid wall top.
    return box(x, y, topH + .16 - .012, w - .03, d - .03, .32, m, roof, {bevel:.006, castShadow:true, tile:3.2})
  }

  // Exact non-overlapping ceiling quadrants around 03 skylight opening (avoid overlapping slabs entirely).
  function buildCeilingsExact() {
    for (const [i, r] of plan.rooms.entries()) {
      const [a, b, c, d] = r.box, H = r.height
      if (i !== 3 && i !== 5) ceilingSlab((a + c) / 2, (b + d) / 2, c - a, d - b, H)
      else if (i === 5) ceilingSlab((a + c) / 2, (b + d) / 2, c - a, d - b, H, lib.ceiling)
    }
    // 03 ceiling around skylight rect [sx0..sx1] x [sy0..sy1] inside room [22,-30]x[46,-5]
    const a = 22, b = -30, c = 46, d = -5, H = 9.6
    const sx0 = 29.76, sx1 = 33.24, sy0 = -27.0, sy1 = -5.4
    ceilingSlab((a + sx0) / 2, (b + d) / 2, sx0 - a, d - b, H)               // west strip x 22..29.76
    ceilingSlab((sx1 + c) / 2, (b + d) / 2, c - sx1, d - b, H)               // east strip x 33.24..46
    ceilingSlab((sx0 + sx1) / 2, (b + sy0) / 2, sx1 - sx0, sy0 - b, H)       // south strip y -30..-27
    ceilingSlab((sx0 + sx1) / 2, (sy1 + d) / 2, sx1 - sx0, d - sy1, H)       // north strip y -5.4..-5
    // Skylight well reveals (inner concrete lip from 9.6 up to 10.45) and frosted glazing + aluminum mullions at top
    box(sx0 - .08, (sy0 + sy1) / 2, 10.0, .16, sy1 - sy0, 1.0, lib.fairWall, roof, {tile:2.4})
    box(sx1 + .08, (sy0 + sy1) / 2, 10.0, .16, sy1 - sy0, 1.0, lib.fairWall, roof, {tile:2.4})
    box((sx0 + sx1) / 2, sy0 - .08, 10.0, sx1 - sx0 + .32, .16, 1.0, lib.fairWall, roof)
    box((sx0 + sx1) / 2, sy1 + .08, 10.0, sx1 - sx0 + .32, .16, 1.0, lib.fairWall, roof)
    box((sx0 + sx1) / 2, (sy0 + sy1) / 2, 10.47, sx1 - sx0 - .024, sy1 - sy0 - .024, .04, lib.skylight, roof, {bevel:0, castShadow:false})
    const mItems = []
    for (let y = sy0 + 1.8; y < sy1 - .2; y += 1.8) mItems.push([(sx0 + sx1) / 2, y, 10.40, sx1 - sx0, .05, .16])
    mItems.push([(sx0 + sx1) / 2, (sy0 + sy1) / 2, 10.40, .07, .16, sy1 - sy0])
    inst(new T.BoxGeometry(1, 1, 1), lib.aluminum, mItems, roof, {castShadow:false})
  }

  function buildVestibules() {
    // Entrance vestibule outside door [0,-32]: enclosed dim arrival bay x -2.1..2.1, y -34.4..-32
    box(0, -34.45, 2.2, 4.4, .24, 4.4, lib.darkWall, high, {tile:2.4})          // back wall
    box(-2.12, -33.2, 2.2, .24, 2.5, 4.4, lib.darkWall, high, {tile:2.4})        // side
    box(2.12, -33.2, 2.2, .24, 2.5, 4.4, lib.darkWall, high, {tile:2.4})         // side
    box(0, -33.2, -.14, 4.0, 2.4, .28, lib.floorDark, scene, {bevel:0, castShadow:false})
    box(0, -33.2, 4.56, 4.4, 2.5, .32, lib.ceiling, roof)
    // Exit vestibule outside door [19,4]: enclosed quiet end bay x 17.1..20.9, y 1.8..4.0
    box(19, 1.8, 2.6, 4.2, .24, 5.2, lib.darkWall, high, {tile:2.4})
    box(16.98, 2.9, 2.6, .24, 2.2, 5.2, lib.darkWall, high)
    box(21.02, 2.9, 2.6, .24, 2.2, 5.2, lib.darkWall, high)
    box(19, 2.9, -.14, 3.8, 2.2, .28, lib.floorDark, scene, {bevel:0, castShadow:false})
    box(19, 2.9, 5.36, 4.2, 2.2, .32, lib.ceiling, roof)
    // Closed double exit doors on vestibule end wall (inner wall face y=1.92) with warm door-seam & transom light slots (no false arrows)
    const doorSlab = new T.MeshStandardMaterial({color:0x3c3b37, roughness:.58, metalness:.35, envMapIntensity:.4, map:lib.fairWall.map, normalMap:lib.fairWall.normalMap, normalScale:new T.Vector2(.2,.2)})
    doorSlab.name = 'exitDoorBronzeSteel'
    for (const s of [-1, 1]) {
      box(19 + s * .673, 1.917, 1.28, 1.334, .036, 2.50, doorSlab, high, {bevel:.004, castShadow:false})
      box(19 + s * .56, 1.948, 1.04, .78, .018, .032, lib.steel, high, {bevel:.003, castShadow:false})
    }
    const seamMat = new T.MeshStandardMaterial({color:0xffe9cf, emissive:0xffd39c, emissiveIntensity:1.35, roughness:.45, metalness:0})
    seamMat.name = 'exitDoorSeamGlow'
    box(19, 1.934, 1.28, .012, .012, 2.44, seamMat, high, {bevel:0, castShadow:false})
    box(19, 1.934, 2.546, 2.672, .012, .028, seamMat, high, {bevel:0, castShadow:false})
    box(17.64, 1.936, 1.285, .036, .04, 2.57, lib.steelBlack, high, {bevel:.003, castShadow:false})
    box(20.36, 1.936, 1.285, .036, .04, 2.57, lib.steelBlack, high, {bevel:.003, castShadow:false})
    box(19, 1.936, 2.587, 2.684, .04, .034, lib.steelBlack, high, {bevel:.003, castShadow:false})
    box(19, 1.922, 3.10, 1.42, .025, .38, lib.steelBlack, high, {bevel:.003, castShadow:false})
    const vestSign = label(19, 1.948, 3.10, 1.32, .32, Math.PI, [['安全出口  EXIT', .088, .5, .5, 700, 'center']], '#f0e8da')
    vestSign.material.emissiveIntensity = .68
    // Physical ceiling downlight in vestibule (stem + cylinder + lens aperture)
    const vc = new T.Mesh(new T.CylinderGeometry(.07, .07, .24, 20), lib.steelBlack)
    vc.position.copy(vec(19, 2.9, 5.08)); vc.castShadow = false; high.add(vc)
    const vl = new T.Mesh(new T.CylinderGeometry(.055, .055, .008, 20), lib.lens)
    vl.position.copy(vec(19, 2.9, 4.956)); vl.castShadow = false; high.add(vl)
  }

  // Architectural ceiling structure & track fixtures (all rails physically tied to soffit by drop rods).
  function buildCeilingStructureAndTracks() {
    // 01 coffered concrete ribs below H=10.4 soffit (span full inner width into wall thickness -> no end gaps).
    for (const y of [-10.5, -6.5, -2.5, 1.5, 5.5, 9.5, 13.5, 17.5]) {
      box(1, y, 10.12, 24, .34, .56, lib.ceilingBeam, roof, {bevel:.012, tile:3.2})
    }
    // Linear ceiling diffusers high between deep coffers (emissive face only; no extra Light or shadow passes).
    const stripGlow = new T.MeshStandardMaterial({color:0xf6f2ea, emissive:0xfff3e2, emissiveIntensity:3.2, roughness:.45, metalness:0})
    stripGlow.name = 'linearCeilingDiffuser'
    for (const y of [-8.5, -4.5, -0.5, 3.5, 7.5, 11.5, 15.5]) {
      // Soffit bottom is 10.388; diffuser bottom at 10.36 hangs 28mm below soffit (1mm reveal to side trims, non-coplanar).
      box(1, y, 10.38, 22.4, .26, .04, stripGlow, roof, {bevel:.004, castShadow:false, receiveShadow:false})
      box(1, y - .156, 10.38, 22.5, .05, .04, lib.steelBlack, roof, {bevel:.003, castShadow:false})
      box(1, y + .156, 10.38, 22.5, .05, .04, lib.steelBlack, roof, {bevel:.003, castShadow:false})
    }
    // [x, y, length, alongX, railZ, soffitZ]
    const railRuns = [
      [0, -1, 20, false, 9.74, 10.4],
      [-5.2, -2, 16, false, 9.74, 10.4],
      [6.2, -2, 16, false, 9.74, 10.4],
      [0, -25, 5.6, false, 4.12, 4.4],
      [12.6, -21, 11, true, 5.08, 5.4],
      [13.2, -15.5, 10, true, 5.08, 5.4],
      [37.8, 5, 18, false, 5.88, 6.2],
      [42.3, 5, 18, false, 5.88, 6.2],
    ]
    const rails = [], drops = [], cans = [], lenses = []
    for (const [x, y, len, alongX, z, soffit] of railRuns) {
      rails.push([x, y, z, alongX ? len : .055, .06, alongX ? .055 : len])
      const nd = Math.max(2, Math.round(len / 4.5) + 1)
      for (let k = 0; k < nd; k++) {
        const u = k / (nd - 1) - .5
        const dx = x + (alongX ? u * (len - .3) : 0), dy = y + (alongX ? 0 : u * (len - .3))
        const dh = soffit - (z + .03)
        drops.push([dx, dy, z + .03 + dh / 2, .014, dh, .014])
      }
      const n = Math.max(2, Math.floor(len / 2.8))
      for (let i = 0; i < n; i++) {
        const u = (i + .5) / n - .5
        const cx = x + (alongX ? u * (len - .6) : (i % 2 ? .12 : -.12)), cy = y + (alongX ? (i % 2 ? .12 : -.12) : u * (len - .6))
        const cz = z - .22, ch = .26
        stemsPush(cans, [cx, cy, cz, .135, ch, .135])
        lenses.push([cx, cy, cz - ch / 2 - .003, .095, .008, .095])
      }
    }
    function stemsPush(arr, v) { arr.push(v) }
    // 05 halo track ring suspended from 12m soffit (clean circular ring + drop rods + spot cans).
    const ringZ = 11.62, ringR = 7.6
    const ring = new T.Mesh(new T.TorusGeometry(ringR, .032, 10, 96), lib.steelBlack)
    ring.rotation.x = Math.PI / 2
    ring.position.copy(vec(24.5, 15.4, ringZ))
    ring.castShadow = false; ring.receiveShadow = false
    tracks.add(ring)
    for (let i = 0; i < 6; i++) {
      const a = (i + .5) / 6 * Math.PI * 2, cx = 24.5 + Math.cos(a) * ringR, cy = 15.4 + Math.sin(a) * ringR
      drops.push([cx, cy, (12 + ringZ) / 2, .014, 12 - ringZ, .014])
    }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, cx = 24.5 + Math.cos(a) * ringR, cy = 15.4 + Math.sin(a) * ringR
      cans.push([cx, cy, ringZ - .22, .135, .28, .135])
      lenses.push([cx, cy, ringZ - .22 - .14 - .003, .095, .008, .095])
    }
    const cylHalf = new T.CylinderGeometry(.5, .5, 1, 24)
    inst(new T.BoxGeometry(1, 1, 1), lib.steelBlack, rails, tracks, {castShadow:false})
    inst(cylHalf, lib.steelBlack, drops, tracks, {castShadow:false})
    inst(cylHalf, lib.steel, cans, tracks)
    inst(cylHalf, lib.lens, lenses, tracks, {castShadow:false})
  }

  buildWalls()
  const mainFloor = (() => {
    const fl = box(1, 4, -.14, 24, 34, .28, lib.floor, scene, {bevel:0, tile:3.6, castShadow:false})
    return fl
  })()
  // Floors for all other rooms (01 floor created above; 05 gets lotus-projection floor material).
  for (const [i, r] of plan.rooms.entries()) {
    if (i === 1) continue
    const [a, b, c, d] = r.box
    const fm = i === 0 ? lib.floorDark : lib.floor
    const finish = i === 2 ? fm.clone() : fm
    if (i === 2) {
      finish.roughnessMap = null
      finish.roughness = .83
      finish.color.setHex(0x999b9a)
      finish.envMapIntensity = .24
      // Seat rows and steel feet, in the same world coordinates as facilities().
      finish.onBeforeCompile = s => {
        s.vertexShader='varying vec3 seatP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nseatP=(modelMatrix*vec4(position,1.)).xyz;')
        s.fragmentShader='varying vec3 seatP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
          vec2 q=abs(seatP.xz-vec2(13.2,19.75));
          vec2 row=abs(q-vec2(3.26,.6));
          float shade=length(max(row-vec2(1.68,.18),0.));
          vec2 foot=abs(q-vec2(3.26,.6+.04*sign(19.75-seatP.z)));
          float contact=length(vec2(min(abs(foot.x-.56),abs(foot.x-1.66)),foot.y));
          outgoingLight+=vec3(.053,.044,.035)*exp(-.083*q.x*q.x-.15*pow(abs(seatP.z-26.6),2.));
          outgoingLight*=(1.-.68*exp(-6.*shade*shade))*(1.-.84*exp(-65.*contact*contact));
          #include <opaque_fragment>`)
      }
    }
    if(i===2)roomBounce(finish)
    box((a + c) / 2, (b + d) / 2, -.14, c - a, d - b, .28, finish, scene, {bevel:0, tile:3.6, castShadow:false})
  }
  buildCeilingsExact()
  buildVestibules()
  plan.doors.forEach(portal)
  buildCeilingStructureAndTracks()

  // Wall graphics placed on verified interior wall faces (normal convention: PI/2 -> +planX, -PI/2 -> -planX, PI -> +planY, 0 -> -planY).
  mark(0, -3.47, -22.4, 2.35, 2.4, Math.PI / 2, '#d9d4c8')
  label(-10.845, 3.6, 3.45, 3.4, 3.4, Math.PI / 2, [['THE', .175, .04, .13, 800], ['ANATOMY', .168, .04, .34, 800], ['OF LIGHT', .16, .04, .55, 800], ['光的骨骼', .085, .04, .83, 600]], '#161614')

  // Mounted architectural geometry study prints on 01 side walls (pure vector line art + single caption band, zero fabricated data).
  function studyPlate(x, y, z, w, h, angle, variant, title, en, innerWallX, wallSideSign) {
    const c = document.createElement('canvas'); c.width = 1400; c.height = Math.round(1400 * h / w)
    const g = c.getContext('2d'), W = c.width, H = c.height
    g.fillStyle = '#ece8df'; g.fillRect(0, 0, W, H)
    const artCx = W * .48, artCy = H * .36, R = Math.min(W * .25, H * .285)
    g.lineCap = 'round'; g.lineJoin = 'round'
    g.strokeStyle = '#262724'; g.lineWidth = 6.5
    if (variant === 0) {
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI
        g.beginPath(); g.ellipse(artCx, artCy, Math.max(1, Math.abs(Math.cos(a)) * R), R, 0, 0, Math.PI * 2); g.stroke()
      }
      for (let k = -3; k <= 3; k++) {
        const phi = k * Math.PI / 12, rx = R * Math.cos(phi)
        g.beginPath(); g.ellipse(artCx, artCy - R * Math.sin(phi), rx, rx * .2, 0, 0, Math.PI * 2); g.stroke()
      }
      g.strokeStyle = '#a63224'; g.lineWidth = 10
      g.beginPath(); g.arc(artCx, artCy, R, Math.PI * 1.12, Math.PI * 1.58); g.stroke()
      g.lineWidth = 3.5; g.strokeStyle = '#5d5e58'
      g.beginPath(); g.moveTo(artCx, artCy - R * 1.16); g.lineTo(artCx, artCy + R * 1.16); g.stroke()
  } else if (variant === 1) {
    drawWeaveDiagram(g, artCx, artCy, R * 1.14, '#ece8df')
    } else {
      // Section profile of skin & skeleton with transmission rays
      for (let k = 0; k < 7; k++) {
        const rr = R * (.45 + k * .085)
        g.beginPath(); g.arc(artCx, artCy + R * .25, rr, Math.PI * 1.08, Math.PI * 1.92); g.stroke()
      }
      g.strokeStyle = '#a63224'; g.lineWidth = 6.5
      for (let k = -5; k <= 5; k++) {
        const a = -Math.PI / 2 + k * .14
        g.beginPath(); g.moveTo(artCx + Math.cos(a) * R * .4, artCy + R * .25 + Math.sin(a) * R * .4)
        g.lineTo(artCx + Math.cos(a) * R * 1.25, artCy + R * .25 + Math.sin(a) * R * 1.25); g.stroke()
      }
      g.strokeStyle = '#262724'; g.lineWidth = 4
      for (let k = -10; k <= 10; k++) {
        const xx = artCx + k * (R * .07)
        g.beginPath(); g.moveTo(xx, artCy + R * 1.15); g.lineTo(xx, artCy + R * (k % 5 === 0 ? 1.22 : 1.19)); g.stroke()
      }
    }
    const bandY = H * .76
    g.strokeStyle = '#b9b5aa'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * .06, bandY); g.lineTo(W * .94, bandY); g.stroke()
    g.fillStyle = '#a63224'; g.fillRect(W * .06, bandY + H * .055, W * .024, 7)
    g.fillStyle = '#20211e'; g.font = '700 38px "Microsoft YaHei", Arial, sans-serif'; g.textBaseline = 'middle'
    g.fillText(title, W * .095, bandY + H * .06, W * .85)
    g.fillStyle = '#4f514b'; g.font = '600 24px Arial, "Microsoft YaHei", sans-serif'
    g.fillText(en + '  ·  结构示意线稿（非实物测绘）', W * .06, bandY + H * .145, W * .88)
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 16
    const pm = new T.MeshStandardMaterial({map:tex, roughness:.88, metalness:0, envMapIntensity:.25, emissive:new T.Color(0xffffff), emissiveMap:tex, emissiveIntensity:.08})
    // Physical backing board flush on inner wall face (embedded 2mm into wall) and print plane 13mm in front of backing front face
    box(innerWallX, y, z, .03, w + .004, h + .004, lib.steelBlack, high, {bevel:.003, castShadow:false})
    const o = new T.Mesh(labelGeo, pm)
    o.position.copy(vec(x, y, z)); o.rotation.y = angle; o.scale.set(w, h, 1)
    o.castShadow = false; o.receiveShadow = true
    o.userData.isLabel = true; o.userData.nx = Math.sin(angle); o.userData.nz = Math.cos(angle)
    signs.add(o)
    return o
  }
  // West inner wall face x=-10.88, east inner wall face x=12.88. Backing boxes placed 2mm embedded into wall, fronts non-coplanar.
  studyPlate(-10.838, -3.4, 2.85, 3.0, 2.25, Math.PI / 2, 0, '球面骨架与经纬秩序', 'SPHERICAL FRAME', -10.864, 1)
  studyPlate(-10.838, 11.8, 3.0, 3.0, 2.25, Math.PI / 2, 2, '覆面、骨节与透光', 'SKIN & TRANSMISSION', -10.864, 1)
  studyPlate(12.838, -8.3, 2.95, 3.3, 2.3, -Math.PI / 2, 1, '竹篾交叉与连接示意', 'LASHING JOINT', 12.864, -1)
  studyPlate(12.838, -2.2, 2.95, 3.3, 2.3, -Math.PI / 2, 0, '曲面覆纸的几何分区', 'SURFACE GEOMETRY', 12.864, -1)
  bench(-9.4, -1.0, 2.6, .46, .44, Math.PI / 2)
  bench(-9.4, 9.0, 2.6, .46, .44, Math.PI / 2)
  bench(11.2, -5.4, 2.4, .46, .44, Math.PI / 2)

  function suspend(x, y, z, top, parent = roof, radius = .007) {
    const h = Math.max(.05, top - z)
    const geo = new T.CylinderGeometry(radius, radius, h, 8)
    return place(geo, x, y, (top + z) / 2, lib.wire, parent, {castShadow:false, receiveShadow:false})
  }

  const flash = new T.SpotLight(0xffe6c2, 0, 18, .30, .72, 1.45)
  flash.castShadow = false
  scene.add(flash, flash.target)

  facilities({box, label, mark, bench, flat, high, low:high, lib, mat, inst, glassPanel:lib.glass, roof, suspend})
  const cords = lab({box, place, mat, high, roof, label, mark, scene, flat, sites, suspend, lib, inst})
  const light = lightRoom({box, disc, place, mat, high, roof, label, mark, scene, flat, levels, legacyMat, lib})

  for (const [i, x, y, z, a, ink] of [
    [2, 6.14, -22.2, 2.5, Math.PI / 2, '#d8d3c6'],
    [4, 44.87, 2.0, 2.6, -Math.PI / 2, '#242320'],
  ]) {
    const r = plan.rooms[i]
    label(x, y, z, 2.2, 1.1, a, [[r.id, .13, .5, .24, 800, 'center'], [r.name, .11, .5, .54, 700, 'center'], [r.en, .028, .5, .83, 700, 'center']], ink)
  }
  const doorSign = label(19, 4.134, 4.56, 1.7, .42, Math.PI, [['出口  EXIT', .13, .5, .5, 700, 'center']], '#e6dfd2')
  doorSign.material.emissiveIntensity = .45
  // 04 north end-wall curatorial statement centered on wall center x=40 (wall inner face y=22.88)
  const endLabel = label(40, 22.87, 2.9, 7.2, 3.0, 0, [
    ['04   PEOPLE & CITY', .022, .5, .14, 700, 'center'],
    ['当灯会结束，', .068, .5, .40, 700, 'center'],
    ['谁还在制作花灯？', .068, .5, .64, 700, 'center'],
    ['城市记忆与田野档案 · 来源见研究档案', .018, .5, .88, 600, 'center'],
  ], '#1e1e1c')
  endLabel.material.emissive = new T.Color(0x262521); endLabel.material.emissiveMap = endLabel.material.map; endLabel.material.emissiveIntensity = .06

  // Hidden compatibility veil (never shown; P0 cutaway compatibility only).
  const veil = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({transparent:true, opacity:0}))
  veil.visible = false
  veil.userData.ignoreRay = true

  // Compact fixed-count museum light rig. .visible and .castShadow NEVER change -> zero shader recompiles.
  // Both shadow-casting lights (key01 spot & skyDir) have permanently fixed position/target, so shadow maps render ONLY on
  // discrete mesh-visibility changes and never during camera movement.
  function makeSpot(name, color, angle, penumbra, decay, dist, shadow, mapSize) {
    const s = new T.SpotLight(color, 0, dist, angle, penumbra, decay)
    s.name = name; s.visible = true; s.castShadow = !!shadow
    if (shadow) {
      s.shadow.mapSize.set(mapSize, mapSize)
      s.shadow.bias = -.00025; s.shadow.normalBias = .018; s.shadow.radius = 2
      s.shadow.camera.near = .5; s.shadow.camera.far = dist
      s.shadow.camera.updateProjectionMatrix()
    }
    scene.add(s, s.target)
    return s
  }
  const key01 = makeSpot('01-core-key', 0xffead4, .54, .62, 1.5, 28, true, 1024)
  key01.position.copy(vec(-2.6, -6.2, 9.6)); key01.target.position.copy(vec(0, 0, 3.3))
  key01.userData.base = 305
  key01.shadow.intensity = .78
  key01.shadow.radius = 3.4

  // Three non-shadow pool spots interpolate position/target/color/angle/penumbra/intensity across zones.
  // Tuple: [posX, planY, heightZ, tgtX, planY2, heightZ2, colorHex, angle, penumbra, baseIntensity]
  const poolDefs = [
    { name:'pool-wash-1', presets:[
      [2.0,-25.5,4.05, -3.2,-22.4,2.1, 0xe3edff, .78, .94, 15],
      [0,-1.5,9.5, 1.8,8.8,1.9, 0xfff1da, .62, .91, 165],
      [10.2,-18.5,5.05, 13.2,-25.8,2.0, 0xffe9d2, .78, .92, 62],
      [36.5,-20.5,8.1, 35.5,-14.5,4.0, 0xfff0dc, .56, .8, 82],
      [38.4,.6,5.55, 36.6,3.2,1.7, 0xfff2dd, .57, .94, 27],
      [20.4,11.2,11.2, 24.5,15.4,2.4, 0xe6f0ff, .68, .9, 46],
    ]},
    { name:'pool-wash-2', presets:[
      [0,-22,4.0, -1.3,-22.6,2.4, 0xffedcf, .55, .85, 19],
      [-4.2,-3.8,9.6, -5.2,2.6,4.6, 0xe2edff, .62, .8, 104],
      [13.2,-26.4,3.8, 13.2,-19.5,.8, 0xe0e7ff, .94, .94, 22],
      [30.0,-22.5,8.0, 29.8,-17.5,2.4, 0xfff1de, .62, .85, 65],
      [41.9,4.3,5.55, 43.02,7.15,1.55, 0xfff4e5, .6, .93, 37],
      [19.0,2.95,4.95, 19.0,3.2,.2, 0xffd8ad, .85, .9, 24],
    ]},
  ]
  const pool = poolDefs.map((d, pi) => {
    const s = makeSpot(d.name, 0xffffff, d.presets[0][7], d.presets[0][8], 1.5, 28, false, 512)
    const compiled = d.presets.map((p, i) => ({pos:new T.Vector3(p[0],p[2],-p[1]), tgt:new T.Vector3(p[3],p[5],-p[4]), col:new T.Color(p[6]), angle:p[7], pen:p[8], base:p[9], cool:pi === 0 && i === 5}))
    s.position.copy(compiled[0].pos); s.target.position.copy(compiled[0].tgt); s.color.copy(compiled[0].col)
    return {name:d.name, light:s, presets:compiled}
  })

  // 03 skylight daylight directional light: ortho shadow frustum covers ENTIRE museum footprint so every roof slab shadows
  // its room; sun only enters through the real 03 skylight aperture. Static shadow map -> zero per-frame shadow re-render.
  const skyDir = new T.DirectionalLight(0xfff3e2, 0)
  const dirVec = new T.Vector3(-2.5, -18, 3.4).normalize()
  skyDir.target.position.copy(vec(17.5, -2.5, 0))
  skyDir.position.copy(skyDir.target.position).addScaledVector(dirVec, -40)
  skyDir.castShadow = true
  skyDir.shadow.mapSize.set(2048, 2048)
  Object.assign(skyDir.shadow.camera, {left:-36, right:36, top:36, bottom:-36, near:5, far:85})
  skyDir.shadow.bias = -.00012; skyDir.shadow.normalBias = .03; skyDir.shadow.radius = 2; skyDir.shadow.intensity = .88
  skyDir.shadow.camera.updateProjectionMatrix()
  skyDir.visible = true
  scene.add(skyDir, skyDir.target)

  function cellOf(o) {
    const b = new T.Box3().setFromObject(o), c = b.getCenter(new T.Vector3())
    const px = c.x, py = -c.z
    for (let i = 0; i < plan.rooms.length; i++) {
      const [a, b0, cc, d0] = plan.rooms[i].box
      if (px >= a - .35 && px <= cc + .35 && py >= b0 - .35 && py <= d0 + .35) return i
    }
    return px < 0 || py < -30 ? 'v0' : 'vx'
  }
  function mergeStatic(group) {
    group.updateMatrixWorld(true)
    const invRoot = group.matrixWorld.clone().invert()
    const buckets = new Map()
    group.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return
      const m = o.material
      if (!m || m.transparent || o.userData.keepSeparate) return
      const key = cellOf(o) + '|' + m.uuid + '|' + (o.castShadow ? 1 : 0) + '|' + (o.receiveShadow ? 1 : 0) + '|' + (o.renderOrder || 0)
      if (!buckets.has(key)) buckets.set(key, [])
      buckets.get(key).push(o)
    })
    const removals = [], additions = []
    for (const list of buckets.values()) {
      if (list.length < 2) continue
      const geos = list.map(o => {
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k)
        if (!g.attributes.normal) g.computeVertexNormals()
        if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
        const rel = new T.Matrix4().multiplyMatrices(invRoot, o.matrixWorld)
        g.applyMatrix4(rel)
        g.morphAttributes = {}
        return g
      })
      const merged = mergeGeometries(geos, false)
      geos.forEach(g => g.dispose())
      if (!merged) continue
      merged.computeBoundingSphere(); merged.computeBoundingBox()
      const m0 = list[0]
      const mesh = new T.Mesh(merged, m0.material)
      mesh.name = 'Merged_' + (m0.material.name || 'mat')
      mesh.userData.cellId = cellOf(m0)
      mesh.castShadow = m0.castShadow; mesh.receiveShadow = m0.receiveShadow; mesh.renderOrder = m0.renderOrder
      additions.push(mesh)
      for (const o of list) removals.push(o)
    }
    for (const o of removals) if (o.parent) o.parent.remove(o)
    for (const m of additions) group.add(m)
  }
  mergeStatic(high)
  mergeStatic(roof)
  high.updateMatrixWorld(true)
  high.traverse(o => { if (o.isMesh && o.userData.cellId === undefined) o.userData.cellId = cellOf(o) })

  return {roof, high, cords, signs, flash, mainFloor, light, label, mat, veil, lib, key01, pool, skyDir, tracks}
}
