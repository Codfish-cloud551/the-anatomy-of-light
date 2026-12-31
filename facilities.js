import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {registerFieldFrame} from 'al-field-view'
import questions from './questions.json'
import {setupHandsFilmScreen} from 'al-hands-film'

const vec = (x, y, z) => new T.Vector3(x, z, -y)

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d')
  draw(g, w, h)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  return t
}

function screenTexture() {
  return canvasTexture(1600, 680, (g, w, h) => {
    const bg = g.createRadialGradient && g.createRadialGradient(w / 2, h * .46, 30, w / 2, h * .5, w * .6)
    g.fillStyle = (bg && bg.addColorStop) ? bg : '#111210'
    if (bg && bg.addColorStop) { bg.addColorStop(0, '#181917'); bg.addColorStop(1, '#0b0c0b') }
    g.fillRect(0, 0, w, h)
    // Cinema frame registration corner ticks (hairline, matte)
    g.strokeStyle = '#5d5f58'; g.lineWidth = 2
    const m = 46, L = 22
    for (const [cx, cy, sx, sy] of [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]]) {
      g.beginPath(); g.moveTo(cx + sx * L, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * L); g.stroke()
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillStyle = '#b5b1a6'; g.font = '500 25px "Microsoft YaHei", Arial, sans-serif'
    g.fillText('秦淮灯彩　·　田野与劳动时间', w / 2, 128)
    const q = questions['02'] || '半小时的体验背后隐藏了多少劳动？'
    if (!PUBLIC_EDITION) {
      g.font = '900 108px "Microsoft YaHei", Arial, sans-serif'
      g.fillStyle = '#ede8dc'; g.fillText('一天', w / 2 - 245, 298)
      g.fillStyle = '#b44332'; g.fillText('/', w / 2, 298)
      g.fillStyle = '#ede8dc'; g.fillText('半小时', w / 2 + 235, 298)
    } else {
      g.font = '900 100px "Microsoft YaHei", Arial, sans-serif'
      g.fillStyle = '#ede8dc'; g.fillText('体验开始以前', w / 2, 292)
    }
    g.fillStyle = '#b44332'; g.fillRect(w / 2 - 64, 384, 128, 3)
    g.fillStyle = '#d8d3c7'; g.font = '500 31px "Microsoft YaHei", Arial, sans-serif'
    g.fillText(q, w / 2, 442, w - 220)
    g.fillStyle = '#8d9088'; g.font = '400 22px "Microsoft YaHei", Arial, sans-serif'
    g.fillText(PUBLIC_EDITION ? '工艺正片待摄制 · 未使用模拟影像 · 放映位置与同步记录接口已预留' : '正片待摄制 · 双机位同步记录位见展签 · 时间比较为访谈经验转述，不作工时比例换算', w / 2, 594, w - 180)
  })
}

export function drawWeaveDiagram(g, cx, cy, radius, bg) {
  // Plain-weave bamboo splints at exact orthogonal crossings: fills without short-end caps + long-edge strokes only -> zero dashed fragments.
  const u = Math.SQRT1_2, h = radius * .24, pitch = h * Math.SQRT2, bw = pitch * .56
  const half = radius * 1.35, lw = Math.max(3.4, radius * .021), lwHair = Math.max(2.2, radius * .0095)
  const bamboo = '#d8c39b', ink = '#1f201e', red = '#a63224', hair = '#6a6c65'
  const strip = (px, py, dx, dy, halfLen) => {
    const nx = -dy * bw / 2, ny = dx * bw / 2
    const ax = px - dx * halfLen, ay = py - dy * halfLen, bx = px + dx * halfLen, by = py + dy * halfLen
    g.fillStyle = bamboo
    g.beginPath()
    g.moveTo(ax + nx, ay + ny); g.lineTo(bx + nx, by + ny); g.lineTo(bx - nx, by - ny); g.lineTo(ax - nx, ay - ny)
    g.closePath(); g.fill()
    g.strokeStyle = ink; g.lineWidth = lw
    g.beginPath(); g.moveTo(ax + nx, ay + ny); g.lineTo(bx + nx, by + ny); g.stroke()
    g.beginPath(); g.moveTo(ax - nx, ay - ny); g.lineTo(bx - nx, by - ny); g.stroke()
  }
  g.save()
  g.beginPath(); g.arc(cx, cy, radius, 0, Math.PI * 2); g.clip()
  // Underlying full strips (B then A), then exact alternating over-pass segments at true crossings
  for (let s = -8; s <= 8; s += 2) strip(cx, cy + s * h, u, -u, half)
  for (let d = -8; d <= 8; d += 2) strip(cx + d * h, cy, u, u, half)
  const segHalf = bw * .72
  for (let m = -7; m <= 7; m++) for (let n = -7; n <= 7; n++) {
    if ((m + n) % 2 !== 0) continue
    const px = cx + m * h, py = cy + n * h
    if (Math.hypot(px - cx, py - cy) > radius - bw * .35) continue
    if (m % 2 === 0) strip(px, py, u, u, segHalf)
    else strip(px, py, u, -u, segHalf)
  }
  // Center cord lashing accent (vermilion wraps perpendicular to the center over-strip)
  g.strokeStyle = red; g.lineWidth = lwHair * 1.15
  for (const t of [-.32, -.11, .11, .32]) {
    const ox = u * t * bw, oy = u * t * bw, nx = -u * bw * .58, ny = u * bw * .58
    g.beginPath(); g.moveTo(cx + ox + nx, cy + oy + ny); g.lineTo(cx + ox - nx, cy + oy - ny); g.stroke()
  }
  g.restore()
  g.strokeStyle = hair; g.lineWidth = lwHair
  g.beginPath(); g.arc(cx, cy, radius, 0, Math.PI * 2); g.stroke()
}

function publicPlateTexture(index, ratio) {
  return canvasTexture(960, Math.round(960 / ratio), (g, w, h) => {
    const paper = '#f3f0e8', ink = '#1c1d1b', hair = '#565851', red = '#a63224'
    g.fillStyle = paper; g.fillRect(0, 0, w, h)
    g.lineCap = 'round'; g.lineJoin = 'round'
    const cx = w * .5, cy = h * .49, R = Math.min(w, h) * .42
    if (index === 0) {
      // Spherical armature with solid cinnabar paper gore sector (echoes partial paper covering) + bold meridian grid
      g.fillStyle = '#b83a2a'
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * .99, -Math.PI * .36, Math.PI * .22); g.closePath(); g.fill()
      g.strokeStyle = ink; g.lineWidth = 5
      for (let k = 1; k < 8; k++) {
        const rx = Math.abs(Math.cos(k / 8 * Math.PI)) * R
        g.beginPath(); g.ellipse(cx, cy, Math.max(1, rx), R, 0, 0, Math.PI * 2); g.stroke()
      }
      for (let k = -2; k <= 2; k++) {
        const phi = k * Math.PI / 8, rx = R * Math.cos(phi)
        g.beginPath(); g.ellipse(cx, cy - R * Math.sin(phi), rx, rx * .2, 0, 0, Math.PI * 2); g.stroke()
      }
      g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke()
      g.strokeStyle = hair; g.lineWidth = 3
      g.beginPath(); g.moveTo(cx, cy - R * 1.18); g.lineTo(cx, cy + R * 1.18); g.stroke()
      g.strokeStyle = ink; g.lineWidth = 4
      g.beginPath(); g.moveTo(cx - R * 1.18, cy); g.lineTo(cx + R * 1.18, cy); g.stroke()
    } else if (index === 1) {
      // Bare skeleton (left) vs paper-covered hemisphere (right solid warm paper mass) -> bold figure-ground contrast
      g.fillStyle = '#e2d6bc'
      g.beginPath(); g.arc(cx, cy, R * .98, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill()
      g.save()
      g.beginPath(); g.arc(cx, cy, R * .97, -Math.PI / 2, Math.PI / 2); g.closePath(); g.clip()
      g.strokeStyle = '#5d5a50'; g.lineWidth = 3.4
      for (let x = cx - R; x < cx + R * 1.5; x += 16) {
        g.beginPath(); g.moveTo(x, cy - R * 1.2); g.lineTo(x + R * 2.4, cy + R * 1.2); g.stroke()
      }
      g.restore()
      g.strokeStyle = ink; g.lineWidth = 4.8
      for (let k = 1; k < 7; k++) {
        const rx = Math.abs(Math.cos(k / 7 * Math.PI)) * R
        g.beginPath(); g.ellipse(cx, cy, Math.max(1, rx), R, 0, 0, Math.PI * 2); g.stroke()
      }
      for (let k = -2; k <= 2; k++) {
        const phi = k * Math.PI / 8, rx = R * Math.cos(phi)
        g.beginPath(); g.ellipse(cx, cy - R * Math.sin(phi), rx, rx * .2, 0, 0, Math.PI * 2); g.stroke()
      }
      g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke()
      g.strokeStyle = red; g.lineWidth = 8
      g.beginPath(); g.moveTo(cx, cy - R * 1.14); g.lineTo(cx, cy + R * 1.14); g.stroke()
    } else if (index === 2) {
      drawWeaveDiagram(g, cx, cy, R * 1.04, paper)
    } else if (index === 3) {
      // Bamboo culm wall cross-section: SOLID dark bamboo wall ring (survives mip filtering) + solid-toned axon culm block + metric bar
      const ccx = cx - R * .5, ccy = cy - R * .02, r1 = R * .54, r2 = R * .40
      g.fillStyle = ink
      g.beginPath(); g.arc(ccx, ccy, r1, 0, Math.PI * 2); g.fill()
      g.fillStyle = paper
      g.beginPath(); g.arc(ccx, ccy, r2, 0, Math.PI * 2); g.fill()
      g.strokeStyle = ink; g.lineWidth = 4
      g.beginPath(); g.arc(ccx, ccy, r2, 0, Math.PI * 2); g.stroke()
      // Vascular pore flecks on solid ring
      g.fillStyle = '#4a4b46'
      for (let k = 0; k < 36; k++) {
        const a = k * 2.39996, rr = r2 + (r1 - r2) * (.25 + .5 * ((k * 37 % 11) / 11))
        g.beginPath(); g.arc(ccx + Math.cos(a) * rr, ccy + Math.sin(a) * rr, 3.2, 0, Math.PI * 2); g.fill()
      }
      // Solid-shaded axon culm segment (top light bamboo, side mid-tone bamboo, front warm wall)
      const bx = cx + R * .18, by = cy - R * .38, bw2 = R * .80, bh = R * .26, dd = R * .16
      g.strokeStyle = ink; g.lineWidth = 5.5
      g.fillStyle = '#e5d6b6'
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + bw2, by); g.lineTo(bx + bw2 + dd, by - dd); g.lineTo(bx + dd, by - dd); g.closePath(); g.fill(); g.stroke()
      g.fillStyle = '#c8ae80'; g.fillRect(bx, by, bw2, bh); g.strokeRect(bx, by, bw2, bh)
      g.fillStyle = '#a88e62'
      g.beginPath(); g.moveTo(bx + bw2, by); g.lineTo(bx + bw2, by + bh); g.lineTo(bx + bw2 + dd, by + bh - dd); g.lineTo(bx + bw2 + dd, by - dd); g.closePath(); g.fill(); g.stroke()
      g.lineWidth = 2.8; g.strokeStyle = '#6b5a3d'
      for (let k = 1; k < 8; k++) { const yy = by + k * bh / 8; g.beginPath(); g.moveTo(bx + 8, yy); g.lineTo(bx + bw2 - 8, yy); g.stroke() }
      // Metric ruler bar with bold ticks
      const sx0 = w * .11, sx1 = w * .89, sy = h * .85, n = 40
      g.strokeStyle = ink; g.lineWidth = 6
      g.beginPath(); g.moveTo(sx0, sy); g.lineTo(sx1, sy); g.stroke()
      for (let k = 0; k <= n; k++) {
        const x = sx0 + (sx1 - sx0) * k / n, len = k % 5 === 0 ? h * .08 : h * .042
        g.lineWidth = k % 5 === 0 ? 5 : 3.4
        g.beginPath(); g.moveTo(x, sy); g.lineTo(x, sy - len); g.stroke()
      }
      g.strokeStyle = red; g.lineWidth = 9
      g.beginPath(); g.moveTo(sx0, sy + h * .042); g.lineTo(sx0 + (sx1 - sx0) * .65, sy + h * .042); g.stroke()
    } else {
      // Lotus petal profile family: filled silhouettes (warm blush & cinnabar accent) drawn back -> front with solid occlusion
      const baseY = cy + R * .74
      for (let k = 6; k >= 0; k--) {
        const spread = (k - 3) * .16, sc = .56 + (6 - k) * .075, hh = R * 1.52 * sc
        g.save(); g.translate(cx, baseY); g.rotate(spread)
        g.fillStyle = k === 0 ? '#c44832' : (k % 2 === 0 ? '#e5bfa8' : '#f3f0e8')
        g.beginPath(); g.moveTo(0, 0)
        g.bezierCurveTo(-hh * .38, -hh * .28, -hh * .25, -hh * .88, 0, -hh)
        g.bezierCurveTo(hh * .25, -hh * .88, hh * .38, -hh * .28, 0, 0)
        g.closePath(); g.fill()
        g.strokeStyle = k === 0 ? red : ink; g.lineWidth = k === 0 ? 6.5 : 5.5
        g.stroke(); g.restore()
      }
      g.strokeStyle = red; g.lineWidth = 4
      for (let k = -2; k <= 2; k++) {
        const a = -Math.PI / 2 + k * .24
        g.beginPath(); g.moveTo(cx + Math.cos(a) * R * .66, baseY - R * .5 + Math.sin(a) * R * .36)
        g.lineTo(cx + Math.cos(a) * R * 1.16, baseY - R * .5 + Math.sin(a) * R * .82); g.stroke()
      }
    }
  })
}


function matLabelTexture(code, title, note, ratio, bottomFrac) {
  return canvasTexture(960, Math.round(960 / ratio), (g, w, h) => {
    g.fillStyle = '#f3f0e8'; g.fillRect(0, 0, w, h)
    const bandTop = (1 - bottomFrac) * h, bandH = bottomFrac * h
    g.fillStyle = '#a63224'; g.fillRect(38, bandTop + bandH * .33 - 2.5, 30, 6)
    g.fillStyle = '#191a18'; g.font = '700 32px Arial, "Microsoft YaHei", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'
    g.fillText(code, 80, bandTop + bandH * .34)
    g.font = '600 32px "Microsoft YaHei", Arial, sans-serif'
    g.fillText(String(title || '').slice(0, 13), 146, bandTop + bandH * .34, w - 200)
    g.fillStyle = '#2e302b'; g.font = '500 26px "Microsoft YaHei", Arial, sans-serif'
    g.fillText(note, 38, bandTop + bandH * .80, w - 76)
  })
}


function curtainGeometry(width, height, folds = 14) {
  const g = new T.PlaneGeometry(width, height, 240, 28)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), u = (x + width / 2) / width
    const bottomW = 1 - (y + height / 2) / height // 0 at top -> 1 at hem
    const drape = .84 + .22 * bottomW
    const z = (Math.sin(u * folds * Math.PI * 2) * .068 + Math.sin(u * (folds * 2 + 1) * Math.PI + .7) * .017) * drape
    p.setZ(i, z)
    // Subtle hem outward gather (cloth weight)
    p.setX(i, x * (1 + .012 * bottomW))
  }
  g.computeVertexNormals()
  return g
}


export function facilities({box, label, mark, bench, high, lib, inst, glassPanel}) {
  const PI = Math.PI
  const isPublic = PUBLIC_EDITION

  // Local instancing helper taking plan positions [x, y_plan, z_height, sx, sy_height, sz, rx, ry]
  function pinst(items, material, parent = high, opts = {}) {
    if (!items.length) return null
    const im = new T.InstancedMesh(opts.geo || unitRounded(), material, items.length)
    const o = new T.Object3D()
    items.forEach((it, i) => {
      o.position.copy(vec(it[0], it[1], it[2]))
      o.scale.set(it[3], it[4], it[5])
      o.rotation.set(it[6] || 0, it[7] || 0, 0, 'YXZ')
      o.updateMatrix()
      im.setMatrixAt(i, o.matrix)
    })
    im.instanceMatrix.needsUpdate = true
    im.castShadow = opts.castShadow ?? true
    im.receiveShadow = opts.receiveShadow ?? true
    parent.add(im)
    return im
  }
  let unitCache
  function unitRounded() {
    if (!unitCache) unitCache = new RoundedBoxGeometry(1, 1, 1, 2, .12)
    return unitCache
  }
  function pbox(arr, p, u, vOff, zc, w, h, d) {
    const x = p.cx + Math.cos(p.angle) * u + Math.sin(p.angle) * vOff
    const y = p.cy + Math.sin(p.angle) * u - Math.cos(p.angle) * vOff
    arr.push({x, y, z:zc, w, h, d, a:p.angle})
  }

  // ==================== 02 HANDS · SCREENING & RESEARCH CINEMA ====================
  // Room [6..22] x [-28..-13], H=5.4. Doors: [9.6,-13] north, [22,-22] east. Route stays clear of proven baffle/seat zones.

  // True millimeter-scale walnut acoustic fins on dark charcoal felt backing boards (floor-to-ceiling, uniform top/bottom, no air gaps).
  const slatMat = lib.wood.clone(); slatMat.color.setHex(0x7b5c42); slatMat.roughness = .9; slatMat.name = 'smokedWalnutAcousticFin'
  const feltBackMat = new T.MeshStandardMaterial({color:0x1e1f1d, roughness:.98, metalness:0, normalMap:lib.charcoalWall.normalMap, normalScale:new T.Vector2(.3,.3), name:'acousticCharcoalFelt'})
  feltBackMat.roughnessMap = null
  const slatItemsY = [], slatItemsX = [], backBoards = []
  const feltRun = (fixed, a, b, axis, side, zBottom = -.02, zTop = 5.24) => {
    const span = b - a
    if (span < .12) return
    const pitch = .165, count = Math.max(2, Math.round(span / pitch))
    const zc = (zBottom + zTop) / 2, hh = zTop - zBottom
    const bc = fixed + side * .008
    if (axis === 'y') backBoards.push([bc, (a + b) / 2, zc, .028, hh, span])
    else backBoards.push([(a + b) / 2, fixed + side * .008, zc, span, hh, .028])
    for (let i = 0; i < count; i++) {
      const u = a + (i + .5) * span / count, sc = fixed + side * .04
      if (axis === 'y') slatItemsY.push([sc, u, zc])
      else slatItemsX.push([u, fixed + side * .04, zc])
    }
  }
  feltRun(6.12, -27.6, -24.3, 'y', 1)
  feltRun(6.12, -19.9, -14.3, 'y', 1)
  feltRun(21.88, -27.6, -24.6, 'y', -1)
  feltRun(21.88, -19.4, -14.3, 'y', -1)
  feltRun(-13.12, 6.4, 7.3, 'x', -1)
  feltRun(-13.12, 12.2, 21.4, 'x', -1)
  feltRun(-27.88, 6.32, 7.05, 'x', 1)
  feltRun(-27.88, 19.35, 21.65, 'x', 1)
  feltRun(-27.88, 8.5, 17.9, 'x', 1, 4.72, 5.28)

  pinst(backBoards, feltBackMat, high, {geo:new T.BoxGeometry(1,1,1), castShadow:false})
  function exactFins(list, geo) {
    if (!list.length) return
    const im = new T.InstancedMesh(geo, slatMat, list.length), o = new T.Object3D()
    list.forEach((it, i) => {
      o.position.set(it[0], it[2], -it[1]); o.scale.set(1, 1, 1); o.rotation.set(0, 0, 0); o.updateMatrix()
      im.setMatrixAt(i, o.matrix)
    })
    im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true
    high.add(im)
  }
  exactFins(slatItemsY, new RoundedBoxGeometry(.032, 5.26, .078, 1, .003))
  exactFins(slatItemsX.filter(it => it[2] <= 4.6), new RoundedBoxGeometry(.078, 5.26, .032, 1, .003))
  exactFins(slatItemsX.filter(it => it[2] > 4.6), new RoundedBoxGeometry(.078, .56, .032, 1, .003))

  // Pleated velvet blackout masking legs suspended from soffit by ceiling drop rods.
  const curtGeoL = curtainGeometry(1.62, 4.95, 14)
  for (const cx of [7.95, 18.45]) {
    const cy = -27.36
    const cm = new T.Mesh(curtGeoL, lib.curtain)
    cm.position.copy(vec(cx, cy, 2.485))
    cm.rotation.y = PI
    cm.castShadow = true; cm.receiveShadow = true
    high.add(cm)
    box(cx, cy, 4.96, 1.78, .04, .035, lib.steelBlack, high, {bevel:.004, castShadow:false})
    for (const dx of [-.72, .72]) box(cx + dx, cy, 5.2, .014, .014, .45, lib.steelBlack, high, {castShadow:false, bevel:0})
  }

  // Screen wall housing flush to south wall (inner face y=-27.88) + anodized bezel + recessed matte screen.
  box(13.2, -27.72, .25, 9.32, .30, .54, lib.steelBlack, high, {bevel:.004, castShadow:true})
  box(13.2, -27.70, 2.58, 9.5, .36, 4.15, lib.charcoalWall, high, {bevel:.01})
  const screenW = 8.86, screenH = 3.78, scx = 13.2, scy = -27.49, scz = 2.58
  box(scx, scy, scz + screenH / 2 + .035, screenW + .14, .07, .07, lib.steelBlack, high, {bevel:.004, castShadow:false})
  box(scx, scy, scz - screenH / 2 - .035, screenW + .14, .07, .07, lib.steelBlack, high, {bevel:.004, castShadow:false})
  box(scx - screenW / 2 - .035, scy, scz, .07, .07, screenH, lib.steelBlack, high, {bevel:.004, castShadow:false})
  box(scx + screenW / 2 + .035, scy, scz, .07, .07, screenH, lib.steelBlack, high, {bevel:.004, castShadow:false})
  box(scx, -27.456, scz - screenH / 2 - .002, screenW, .01, .01, lib.aluminum, high, {castShadow:false})

  const stex = screenTexture()
  if (isPublic) {
    const smat = new T.MeshStandardMaterial({map:stex, roughness:.92, metalness:0, color:0xb8b5ae, emissive:0xffffff, emissiveMap:stex, emissiveIntensity:.5})
    const screenMesh = new T.Mesh(new T.PlaneGeometry(screenW, screenH), smat)
    screenMesh.position.copy(vec(scx, -27.478, scz)); screenMesh.rotation.y = PI
    screenMesh.castShadow = false; screenMesh.receiveShadow = true
    high.add(screenMesh)
  } else {
    setupHandsFilmScreen({scx, scz, screenW, screenH, high, vec})
  }

  // Ceiling-mounted projector hardware (body, drop bracket, lens barrel facing screen).
  box(13.2, -15.4, 4.96, .46, .38, .17, lib.steelBlack, high, {bevel:.01})
  box(13.2, -15.4, 5.18, .05, .05, .28, lib.steel, high, {bevel:.004, castShadow:false})
  const lens = new T.Mesh(new T.CylinderGeometry(.055, .06, .12, 24), lib.steelBlack)
  lens.position.copy(vec(13.2, -15.64, 4.95)); lens.rotation.x = Math.PI / 2
  high.add(lens)
  const lensGlass = new T.Mesh(new T.CircleGeometry(.045, 24), lib.aluminum)
  lensGlass.position.copy(vec(13.2, -15.71, 4.95)); lensGlass.rotation.y = PI
  high.add(lensGlass)

  // Cinema seats: oxblood velvet cushions on grounded steel standards (computed contact chain, zero floating parts, true-mm bevels).
  const seatMat = new T.MeshPhysicalMaterial({map:lib.feltB.map, normalMap:lib.feltB.normalMap, normalScale:new T.Vector2(.3,.3), color:0x7a2f27, roughness:.92, metalness:0, sheen:.5, sheenRoughness:.86, sheenColor:new T.Color(0xb56558), name:'cinemaOxbloodVelvet'})
  function fixedInst(geo, material, entries) {
    if (!entries.length) return null
    const im = new T.InstancedMesh(geo, material, entries.length), o = new T.Object3D()
    entries.forEach((e, i) => {
      o.position.copy(vec(e[0], e[1], e[2])); o.rotation.set(e[3] || 0, e[4] || 0, 0, 'YXZ'); o.scale.set(1, 1, 1); o.updateMatrix()
      im.setMatrixAt(i, o.matrix)
    })
    im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true
    high.add(im); return im
  }
  // Velvet pile has a brighter grazing lobe and a darker seam around the padded back.
  seatMat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 cushion;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cushion=position;')
    s.fragmentShader='varying vec3 cushion;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float seam=min(.29-abs(cushion.x),.32-abs(cushion.y));
      float glint=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
      outgoingLight+=diffuseColor.rgb*(.062+.54*glint)*smoothstep(-.36,.32,cushion.y);
      outgoingLight*=1.-.47*exp(-210.*abs(seam-.034));
      #include <opaque_fragment>`)
  }
  const cushions = [], backs = [], armrests = [], legs = [], armPosts = [], rowBeams = [], footPlates = []
  for (const x of [9.94, 16.46]) {
    for (const y of [-19.15, -20.35]) {
      rowBeams.push([x, y + .04, .345])
      for (const lx of [x - 1.66, x - .56, x + .56, x + 1.66]) {
        legs.push([lx, y + .04, .198])
        footPlates.push([lx, y + .04, .004])
      }
      for (let s = 0; s < 5; s++) {
        const u = x - 1.52 + s * .76
        cushions.push([u, y - .03, .45])
        backs.push([u, y + .25, .79, -.14, 0])
        for (const sArm of [-1, 1]) {
          if (sArm === 1 && s < 4) continue
          const ax = u + (sArm === -1 ? -.33 : .33)
          armrests.push([ax, y + .02, .64])
          armPosts.push([ax, y + .05, .495])
        }
      }
    }
  }
  fixedInst(new T.BoxGeometry(3.48, .05, .05), lib.steelBlack, rowBeams)
  fixedInst(new T.BoxGeometry(.048, .40, .048), lib.steelBlack, legs)
  fixedInst(new T.BoxGeometry(.10, .012, .10), lib.steelBlack, footPlates)
  fixedInst(new T.BoxGeometry(.024, .26, .024), lib.steelBlack, armPosts)
  fixedInst(new RoundedBoxGeometry(.58, .11, .48, 3, .028), seatMat, cushions)
  fixedInst(new RoundedBoxGeometry(.58, .64, .09, 3, .028), seatMat, backs)
  fixedInst(new RoundedBoxGeometry(.055, .045, .42, 1, .004), lib.woodWarm, armrests)

  // ==================== 04 PEOPLE & CITY · PHOTOGRAPHY & FIELD ARCHIVE ====================
  // Three angled linen display partitions oriented so curated fronts (+N) face the arriving visitor & route.
  const panels = [
    {cx:36.6, cy:3.2, angle:.635, w:2.8, h:3.65, z0:.05},
    {cx:43.02, cy:7.15, angle:-.53, w:2.9, h:3.75, z0:.05},
    {cx:36.45, cy:12.2, angle:.75, w:1.65, h:3.5, z0:.05},
  ]
  // Soft shadow below each projecting metal profile. Calculate in panel coordinates.
  const frameShade=[]
  lib.linen.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 linenP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlinenP=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 linenP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=.63+.37*smoothstep(.02,1.65,linenP.y);
      ${frameShade.join('\n')}
      #include <opaque_fragment>`)
  }
  const capItems = [], stileItems = [], toeItems = []
  // Plane normal for rotation.y=a is N=(sin a, -cos a) in plan; local X is (cos a, sin a) (unmirrored along u).
  const panelFrontPoint = (p, u, vOff, zc) => [p.cx + Math.cos(p.angle) * u + Math.sin(p.angle) * vOff, p.cy + Math.sin(p.angle) * u - Math.cos(p.angle) * vOff, zc]
  let panelGeoCache = new Map()
  panels.forEach(p => {
    lib.floor.ground(p.cx,p.cy,p.angle,p.w,.42,.54,7)
    lib.floor.ground(p.cx,p.cy,p.angle,p.w,.19,.8,1.8)
    // Linen-wrapped tall museum partition with visible weave & sheen, slim 12mm cap/stiles, recessed dark kick base.
    const pz = p.z0 + p.h / 2
    const geo = boxGeoPanel(p.w, p.h, .14)
    const m = new T.Mesh(geo, lib.linen)
    m.position.copy(vec(p.cx, p.cy, pz)); m.rotation.y = p.angle
    m.castShadow = true; m.receiveShadow = true
    high.add(m)
    pbox(capItems, p, 0, 0, p.z0 + p.h, p.w + .004, .012, .152)
    for (const u of [-p.w / 2 + .006, p.w / 2 - .006]) pbox(stileItems, p, u, 0, pz, .012, p.h, .152)
    pbox(toeItems, p, 0, -.012, .03, p.w - .16, .06, .10)
  })
  function boxGeoPanel(w, h, d) {
    const key = w + '|' + h + '|' + d
    if (!panelGeoCache.has(key)) {
      const g = new RoundedBoxGeometry(w, h, d, 1, .004)
      const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv
      for (let i = 0; i < pos.count; i++) {
        const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i))
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
        if (nx >= ny && nx >= nz) uv.setXY(i, z / .32, y / .32)
        else if (ny >= nx && ny >= nz) uv.setXY(i, x / .32, z / .32)
        else uv.setXY(i, x / .32, y / .32)
      }
      uv.needsUpdate = true
      panelGeoCache.set(key, g)
    }
    return panelGeoCache.get(key)
  }
  pinst(capItems.map(v => [v.x, v.y, v.z, v.w, v.h, v.d, 0, v.a]), lib.steelBlack, high, {geo:new T.BoxGeometry(1, 1, 1), castShadow:false})
  pinst(stileItems.map(v => [v.x, v.y, v.z, v.w, v.h, v.d, 0, v.a]), lib.steelBlack, high, {geo:new T.BoxGeometry(1, 1, 1), castShadow:false})
  pinst(toeItems.map(v => [v.x, v.y, v.z, v.w, v.h, v.d, 0, v.a]), lib.steelBlack, high, {geo:new T.BoxGeometry(1, 1, 1), castShadow:false})

  // True photo aspect ratios from source JPEG headers (F01–F03 4:3 landscape, F04–F05 3:4 portrait): zero image stretching.
  const photoRatios = [4 / 3, 4 / 3, 4 / 3, 3 / 4, 3 / 4]
  const publicTitles = ['结构几何：经纬与球架', '骨架与覆面对照', '曲面与交叉节点', '材料截面与尺度', '花瓣剖面与透光']
  const frameBars = [], frameGlassGeos = []
  const addFrame = (panelIndex, u, zc, pw, index) => {
    const p = panels[panelIndex], b = .012, depth = .05 // 12mm slim black aluminum museum frame profile
    const ratio = photoRatios[index], ph = pw / ratio
    const sideMat = .085, topMat = .085, botMat = .15
    const mw = pw + sideMat * 2, mh = ph + topMat + botMat
    const W = mw + b * 2, H = mh + b * 2
    const artLift = (botMat - topMat) * .5
    const [fx,fy]=panelFrontPoint(p,u,.07,zc)
    frameShade.push(`{
      vec3 d=linenP-vec3(${fx},${zc},${-fy});
      vec2 q=vec2(dot(d.xz,vec2(${Math.cos(p.angle)},${-Math.sin(p.angle)})),d.y+.036);
      float edge=length(max(abs(q)-vec2(${W/2},${H/2}),0.));
      if(dot(d,d)<2.)outgoingLight*=1.-.49*exp(-edge*28.);
    }`)

    // Frame bars span vOff .065.. .115 (embedded 5mm into panel face .07, front face .115); mat at .092, art at .098, glass at .108 -> >=6mm separations everywhere.
    frameBars.push([...panelFrontPoint(p, u - W / 2 + b / 2, .09, zc), b, H, depth, p.angle])
    frameBars.push([...panelFrontPoint(p, u + W / 2 - b / 2, .09, zc), b, H, depth, p.angle])
    frameBars.push([...panelFrontPoint(p, u, .09, zc + H / 2 - b / 2), W - b * 2, b, depth, p.angle])
    frameBars.push([...panelFrontPoint(p, u, .09, zc - H / 2 + b / 2), W - b * 2, b, depth, p.angle])

    const ratioMat = mw / mh
    const title = isPublic ? publicTitles[index] : (window.catalog.find(r => r.id === 'F0' + (index + 1))?.zh || '')
    const note = isPublic ? '公开研究图版（几何示意）· 非摄影' : 'FIELD ARCHIVE · 内部核对'
    const matTex = matLabelTexture('0' + (index + 1), title, note, ratioMat, botMat / mh)
    const matMesh = new T.Mesh(new T.PlaneGeometry(mw, mh), new T.MeshStandardMaterial({map:matTex, roughness:.9, metalness:0, envMapIntensity:.25}))
    const [mx, my] = panelFrontPoint(p, u, .092, zc)
    matMesh.position.copy(vec(mx, my, zc)); matMesh.rotation.y = p.angle
    matMesh.castShadow = false; matMesh.receiveShadow = true
    high.add(matMesh)

    const [ax, ay] = panelFrontPoint(p, u, .098, zc)
    const initialMaterial = isPublic
      ? new T.MeshStandardMaterial({map:publicPlateTexture(index, ratio), roughness:.76, metalness:0, envMapIntensity:.22, color:0xffffff})
      : new T.MeshStandardMaterial({color:0xe4e0d6, roughness:.85, envMapIntensity:.25})
    const art = new T.Mesh(new T.PlaneGeometry(pw, ph), initialMaterial)
    art.position.copy(vec(ax, ay, zc + artLift)); art.rotation.y = p.angle
    art.receiveShadow = true; art.castShadow = false
    high.add(art)
    registerFieldFrame(art, index, isPublic)

    const gp = panelFrontPoint(p, u, .108, zc)
    const gq = new T.Quaternion().setFromEuler(new T.Euler(0, p.angle, 0))
    const gm = new T.Matrix4().compose(vec(gp[0], gp[1], gp[2]), gq, new T.Vector3(1, 1, 1))
    const gg = new T.PlaneGeometry(mw, mh); gg.applyMatrix4(gm)
    frameGlassGeos.push(gg)
  }
  addFrame(0, -.56, 1.48, 1.08, 0)     // landscape 4:3, W=1.274 H=1.059
  addFrame(0, .78, 1.48, .60, 3)       // portrait 3:4, W=.794 H=1.049
  addFrame(1, -.68, 1.50, 1.08, 1)     // landscape 4:3
  addFrame(1, .72, 1.50, .88, 2)       // smaller landscape 4:3 aligned optical center
  addFrame(2, 0, 1.50, .78, 4)         // portrait 3:4 W=.974 H=1.289
  pinst(frameBars.map(v => [v[0], v[1], v[2], v[3], v[4], v[5], 0, v[6]]), lib.steelBlack, high, {geo:new T.BoxGeometry(1, 1, 1), castShadow:false})
  if (frameGlassGeos.length) {
    const fgGeo = mergeGeometries(frameGlassGeos, false)
    frameGlassGeos.forEach(g => g.dispose())
    const fg = new T.Mesh(fgGeo, glassPanel)
    fg.renderOrder = 6; fg.castShadow = false; fg.receiveShadow = false; fg.userData.ignoreRay = true
    high.add(fg)
  }

  // Panel section headers with baseline-correct typography (7cm class titles) and small archive status line on tall linen band.
  for (const [panel, title, sub] of [
    [panels[0], '现场与隐藏的支撑', isPublic ? '公开结构线稿图版 · 非田野摄影' : '田野档案编号 F01–F05 · 来源见展签'],
    [panels[1], '作坊、谱系与陈列', isPublic ? '几何结构示意 · 材料研究图版' : '现场摄影内部核对 · 公开授权待确认'],
    [panels[2], '讲述的二次现场', isPublic ? '非实物展品测绘记录' : '口述史文本转述 · 原声回听核验中'],
  ]) {
    const wL = Math.min(panel.w - .26, 2.4)
    const [lx, ly] = panelFrontPoint(panel, 0, .078, 2.60)
    label(lx, ly, 2.60, wL, .3, panel.angle, [[title, .05, .04, .5, 700]], '#20211e')
    const [sx, sy] = panelFrontPoint(panel, 0, .078, 2.26)
    label(sx, sy, 2.26, wL, .14, panel.angle, [[sub, .017, .04, .5, 500]], '#343632')
  }

  // PSA-style solid ash Beam Benches aligned parallel to panels in the viewing zone (angle matches panel tangent u).
  for (const [panel, uOff, dN, len] of [[panels[0], -.15, 1.95, 1.9], [panels[1], -.05, 1.95, 1.85]]) {
    const [bx, by] = panelFrontPoint(panel, uOff, dN, 0)
    bench(bx, by, len, .44, .44, panel.angle)
    lib.floor.ground(bx,by,panel.angle,len,.55,.48,6)
    for(const side of [-1,1]){
      const [fx,fy]=panelFrontPoint(panel,uOff+side*(len/2-.26),dN,0)
      lib.floor.ground(fx,fy,panel.angle,.13,.39,.86,1.8)
    }
    const folio = new T.Group()
    folio.position.copy(vec(bx, by, .44)); folio.rotation.y = panel.angle
    for (const [lx, ry] of [[-.078, .055], [.078, -.055]]) {
      const page = new T.Mesh(new T.BoxGeometry(.152, .006, .225), lib.paper)
      page.position.set(lx, .006, 0); page.rotation.y = ry
      page.castShadow = false; page.receiveShadow = true
      folio.add(page)
    }
    high.add(folio)
  }

  // Archival vitrine at proven location (43.12, 12.25): stone base, wood rim, 5 clear glass panes, steel frame, real research props.
  const vx = 43.12, vy = 12.25
  box(vx, vy, .4, .84, 1.92, .8, lib.plinth, high, {bevel:.008})
  box(vx, vy, .82, .96, 2.04, .05, lib.woodWarm, high, {bevel:.004})
  // Glass enclosure: 4 thin side panes + 1 top pane (clear view inside, no milky solid box)
  const gh = .48, gz0 = .837, gz = gz0 + gh / 2
  const gw = .86, gd = 1.94
  const paneSpecs = [
    [vx - gw / 2, vy, gz, .008, gd - .024, gh],
    [vx + gw / 2, vy, gz, .008, gd - .024, gh],
    [vx, vy - gd / 2, gz, gw - .024, .008, gh],
    [vx, vy + gd / 2, gz, gw - .024, .008, gh],
    [vx, vy, gz0 + gh + .012, gw - .024, .008, gd - .024],
  ]
  const vGeos = paneSpecs.map(([x, y, z, w, d, h]) => { const g = new T.BoxGeometry(w, h, d); const v = vec(x, y, z); g.translate(v.x, v.y, v.z); return g })
  const vgGeo = mergeGeometries(vGeos, false)
  vGeos.forEach(g => g.dispose())
  const vg = new T.Mesh(vgGeo, glassPanel)
  vg.castShadow = false; vg.receiveShadow = false; vg.renderOrder = 5; vg.userData.ignoreRay = true
  high.add(vg)

  // Inside vitrine: archival folders, bamboo splint bundle with cord ties, brass scale ring on stand.
  for (let i = 0; i < 4; i++) {
    const f = box(vx + .16, vy - .58 + i * .24, .87 + i * .018, .3, .2, .016, i % 2 ? lib.paper : lib.paperKraft, high, {bevel:.002, castShadow:false})
    if (f) f.rotation.y = .05 * (i - 1.5)
  }
  const bundle = []
  for (let k = 0; k < 7; k++) bundle.push([vx - .18 + (k % 4) * .018, vy - .45 + Math.floor(k / 4) * .02, .885 + (k % 3) * .004, .012, .012, .42, 0, 0])
  pinst(bundle.map(b => [b[0], b[1], b[2], b[3], b[4], b[5]]), lib.bamboo, high, {castShadow:false, geo:bambooStickGeo()})
  const ring = new T.Mesh(new T.TorusGeometry(.15, .008, 10, 48), lib.brass)
  ring.position.copy(vec(vx - .12, vy + .36, .97)); ring.rotation.x = Math.PI / 2.6
  high.add(ring)
  label(vx - .434, vy, .54, 1.6, .16, -PI / 2, [['材料与文献柜 · 研究尺度示意', .024, .5, .5, 500, 'center']], '#2c2d29')

  function bambooStickGeo() {
    if (bambooStickGeo.g) return bambooStickGeo.g
    const g = new T.BoxGeometry(1, 1, 1), uv = g.attributes.uv, n = g.attributes.normal
    for (let i = 0; i < uv.count; i++) {
      if (Math.abs(n.getY(i)) < .5) {
        const u = uv.getX(i), v = uv.getY(i)
        uv.setXY(i, v * 1.4, u) // U along stick length (height Y) so bamboo fibers run lengthwise
      }
    }
    bambooStickGeo.g = g
    return g
  }

}
