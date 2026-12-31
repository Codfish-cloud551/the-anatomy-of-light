import * as T from 'three'

// Pure typed-array PBR texture generation (no DOM canvas needed: safe in Node test mocks and fast at admission).

function hash2(ix, iy, period, seed) {
  const x = ((ix % period) + period) % period, y = ((iy % period) + period) % period
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967295
}
const latticeCache = new Map()
function getLattice(period, seed) {
  const key = period + ':' + seed
  let L = latticeCache.get(key)
  if (!L) {
    L = new Float32Array(period * period)
    for (let y = 0; y < period; y++) for (let x = 0; x < period; x++) L[y * period + x] = hash2(x, y, period, seed)
    latticeCache.set(key, L)
  }
  return L
}
function vnoise(x, y, period, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
  const x0 = ((ix % period) + period) % period, y0 = ((iy % period) + period) % period
  const x1 = (x0 + 1) % period, y1 = (y0 + 1) % period
  const L = getLattice(period, seed)
  const a = L[y0 * period + x0], b = L[y0 * period + x1], c = L[y1 * period + x0], d = L[y1 * period + x1]
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}
function fbm(u, v, baseFreq, octaves, seed) {
  let s = 0, amp = .5, tot = 0, freq = baseFreq
  for (let o = 0; o < octaves; o++) {
    s += amp * vnoise(u * freq, v * freq, freq, seed + o * 17)
    tot += amp; amp *= .5; freq *= 2
  }
  return s / tot
}

function makeTex(data, size, srgb, repeat = true) {
  const t = new T.DataTexture(data, size, size, T.RGBAFormat, T.UnsignedByteType)
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace
  t.wrapS = t.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

function buildSet(size, fn, normalStrength = 1.5) {
  const hgt = new Float32Array(size * size)
  const alb = new Uint8Array(size * size * 4)
  const rgh = new Uint8Array(size * size * 4)
  const nrm = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x, r = fn((x + .5) / size, (y + .5) / size, x, y, size)
      hgt[i] = r.h
      alb[i * 4] = Math.max(0, Math.min(255, Math.round(r.c[0])))
      alb[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(r.c[1])))
      alb[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(r.c[2])))
      alb[i * 4 + 3] = 255
      const rv = Math.max(0, Math.min(255, Math.round(r.rough * 255)))
      rgh[i * 4] = rv; rgh[i * 4 + 1] = rv; rgh[i * 4 + 2] = rv; rgh[i * 4 + 3] = 255
    }
  }
  const H = (x, y) => hgt[(((y % size) + size) % size) * size + (((x % size) + size) % size)]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (H(x - 1, y) - H(x + 1, y)) * normalStrength
      const dy = (H(x, y - 1) - H(x, y + 1)) * normalStrength
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1)
      const i = (y * size + x) * 4
      nrm[i] = Math.round((dx * inv * .5 + .5) * 255)
      nrm[i + 1] = Math.round((dy * inv * .5 + .5) * 255)
      nrm[i + 2] = Math.round((inv * .5 + .5) * 255)
      nrm[i + 3] = 255
    }
  }
  return {map:makeTex(alb, size, true), normalMap:makeTex(nrm, size, false), roughnessMap:makeTex(rgh, size, false)}
}

let cache = null
function pbrBuilders() {
  const steps = []
  const N = 1024
  // Tie-rod hole positions in a 2.4m x 2.4m tile: 1.2m grid -> 4 holes per tile.
  const ties = [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]
  steps.push({key:'fairConcrete', size:N, ns:1.5, fn:(u, v) => {
    const cloud = fbm(u, v, 4, 3, 101)
    const fine = fbm(u, v, 128, 2, 307)
    const streak = fbm(u * .4, v * 3.2, 12, 2, 511)
    // Per-panel subtle tone variation (1.2m x 1.2m formwork boards) + fine sharp grain, minimal cloudy mottling.
    const px = Math.floor(u * 2), py = Math.floor(v * 2)
    const panelTone = (hash2(px, py, 2, 777) - .5) * 4
    let c = 155 + panelTone + (cloud - .5) * 10 + (fine - .5) * 8 + (streak - .5) * 4
    let h = .5 + (cloud - .5) * .03 + (fine - .5) * .025
    let rough = .8 + (cloud - .5) * .1 + (fine - .5) * .06
    // Formwork panel joints: independent per-axis smooth falloff (f in [0,1], never negative -> never bright line artifacts).
    const du = Math.min(u, 1 - u), dv = Math.min(v, 1 - v)
    const seamW = .00125
    const fu = Math.max(0, 1 - du / seamW), fv = Math.max(0, 1 - dv / seamW)
    const f = Math.max(fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv))
    c -= 44 * f; h -= .09 * f; rough = Math.min(.95, rough + .06 * f)
    // Subtle 1.2m horizontal lift line
    const dh = Math.abs(v - .5) / .0015
    if (dh < 1) { const m = (1 - dh) * (1 - dh); c -= 14 * m; h -= .032 * m }
    // Tie-rod plugged holes: double-ring saucer recess + plug interior + lower lip catchlight (real 1.2m formwork grid)
    for (const [tx, ty] of ties) {
      const dx = u - tx, dy = v - ty
      const d = Math.sqrt(dx * dx + dy * dy)
      const R = .012
      if (d < R * 1.4) {
        const ring = Math.exp(-Math.pow((d - R) / (R * .26), 2))
        c -= 36 * ring; h -= .055 * ring
        const rIn = R * .66
        if (d < rIn) { const k = 1 - d / rIn; h -= .12 * k; c -= 38 * k; rough = Math.min(.96, rough + .07 * k) }
        else if (d < R) { const hk = (d - rIn) / (R - rIn); h += .035 * hk; if (dy > 0) c += 10 * hk }
      }
    }
    // Sparse tiny bug holes (soft, low contrast — never dirty industrial grunge).
    const cell = 48
    const gx = Math.floor(u * cell), gy = Math.floor(v * cell)
    const hsh = hash2(gx, gy, cell, 991)
    if (hsh > .72) {
      const cx = (gx + .25 + .5 * hash2(gx, gy, cell, 33)) / cell
      const cy = (gy + .25 + .5 * hash2(gx, gy, cell, 55)) / cell
      const pr = (.0012 + .0008 * hash2(gx, gy, cell, 77))
      const pd = Math.hypot(u - cx, v - cy)
      if (pd < pr) { const k = 1 - pd / pr; c -= 16 * k; h -= .05 * k }
    }
    return {h, rough, c:[c * 1.015, c * .996, c * .97]}
  }})

  // Honed concrete floor: tile = 3.6m x 3.6m, fine saw-cut control joints on u=0 / v=0.
  steps.push({key:'honedFloor', size:N, ns:1.2, fn:(u, v) => {
    const cloud = fbm(u, v, 3, 4, 1201)
    const med = fbm(u, v, 18, 3, 1307)
    const spec = hash2(Math.floor(u * 512), Math.floor(v * 512), 512, 44)
    let c = 126 + (cloud - .5) * 16 + (med - .5) * 8 + (spec > .95 ? -7 : spec > .9 ? 4 : 0)
    let h = .5 + (cloud - .5) * .035 + (med - .5) * .02
    // Burnish variation drives realistic satin sheen (not mirror lobby, not dead matte).
    const burnish = fbm(u + .17, v - .09, 2, 3, 1709)
    let rough = .31 + burnish * .19 + (med - .5) * .07
    const du = Math.min(u, 1 - u), dv = Math.min(v, 1 - v)
    const jointW = .0014
    const fu = Math.max(0, 1 - du / jointW), fv = Math.max(0, 1 - dv / jointW)
    const f = Math.max(fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv))
    c -= 13 * f; h -= .04 * f; rough = Math.min(.82, rough + .14 * f)
    return {h, rough, c:[c * 1.015, c * .998, c * .968]}
  }})

  // Fine plain-weave museum linen (tile ~0.45m)
  const S = 512
  steps.push({key:'linen', size:S, ns:2.4, fn:(u, v) => {
    const tx = u * 72, ty = v * 72
    const warp = Math.sin(tx * Math.PI * 2), weft = Math.sin(ty * Math.PI * 2)
    const over = Math.sin(tx * Math.PI) * Math.sin(ty * Math.PI)
    const weave = .5 + .25 * warp * (over > 0 ? 1 : -1) + .25 * weft * (over > 0 ? -1 : 1)
    const cloud = fbm(u, v, 6, 3, 2203), slub = fbm(u * 1.5, v * 9, 10, 2, 2299)
    const tone = 210 + (weave - .5) * 25 + (cloud - .5) * 14 + (slub - .5) * 14
    return {h:.5 + (weave - .5) * .42, rough:.88 + (weave - .5) * .06, c:[tone, tone - 4, tone - 12]}
  }})

  // Pale ash timber (tile 1.2m along U grain x 0.6m across V)
  steps.push({key:'timber', size:S, ns:1.4, fn:(u, v) => {
    const warp = fbm(u, v, 4, 3, 3301)
    const rings = Math.sin((v * 46 + warp * 5.5) * Math.PI * 2)
    const grainLine = Math.pow(.5 + .5 * Math.sin((v * 170 + warp * 22) * Math.PI * 2), 8)
    const streak = fbm(u * .4, v * 4, 8, 3, 3407)
    const base = 192 + rings * 7 - grainLine * 15 + (streak - .5) * 16
    return {h:.5 + rings * .04 - grainLine * .1, rough:.5 + grainLine * .08 + (streak - .5) * .08, c:[base + 6, base - 12, base - 46]}
  }})

  // Bamboo culm texture (longitudinal fibers along U, subtle node ring)
  steps.push({key:'bamboo', size:S, ns:1.8, fn:(u, v) => {
    // Tile continuous fibres. A bamboo node crosses the grain.
    const warp = v + .003*(fbm(u,v,4,2,3411)-.5)
    const fibre = (x,y,seed) => vnoise(x*u,warp*y,y,seed)*(1-u)+vnoise(x*(u-1),warp*y,y,seed)*u
    const fib = fibre(6,128,4409)*.58 + fibre(14,384,4513)*.42
    const nodeDist = Math.abs(u-.29-.012*(fbm(u,v,6,2,413)-.5))
    const node = Math.exp(-Math.pow(nodeDist / .003, 2))
    const nodeRidge = Math.exp(-Math.pow((nodeDist - .005) / .004, 2))
    const tone = 182 + (fib - .5)*67 + (fibre(3,32,357)-.5)*19 - node*22 + nodeRidge*10
    return {h:.5 + (fib - .5) * .22 - node * .06 + nodeRidge * .12, rough:.46 + (fib - .5) * .12 + node * .1, c:[tone + 10, tone - 12, tone - 74]}
  }})

  // Mulberry / lantern paper with organic fibers
  steps.push({key:'paper', size:S, ns:1.3, fn:(u, v) => {
    const cloud = fbm(u, v, 8, 4, 5501)
    const fine = fbm(u, v, 96, 2, 5603)
    let h = .5 + (cloud - .5) * .1
    let tone = 234 + (cloud - .5) * 14 + (fine - .5) * 6
    // Cellular fiber strands from hashed short line segments on a coarse grid
    const C = 36
    const gx = Math.floor(u * C), gy = Math.floor(v * C)
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const cx0 = gx + ox, cy0 = gy + oy
      const fx = (cx0 + hash2(cx0, cy0, C, 6101)) / C
      const fy = (cy0 + hash2(cx0, cy0, C, 6203)) / C
      const ang = hash2(cx0, cy0, C, 6301) * Math.PI * 2, len = .012 + hash2(cx0, cy0, C, 6407) * .02
      const x0 = fx - Math.cos(ang) * len * .5, y0 = fy - Math.sin(ang) * len * .5
      const x1 = fx + Math.cos(ang) * len * .5, y1 = fy + Math.sin(ang) * len * .5
      const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy
      const t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / l2))
      const d = Math.hypot(u - (x0 + t * dx), v - (y0 + t * dy))
      if (d < .0016) { const k = 1 - d / .0016; h += .05 * k; tone -= 9 * k }
    }
    return {h, rough:.88 + (fine - .5) * .08, c:[tone, tone - 9, tone - 30]}
  }})

  steps.push({key:'steel', size:256, ns:.8, fn:(u, v) => {
    const br = vnoise(u * 6, v * 180, 180, 7703)
    const g = 54 + (br - .5) * 10
    return {h:.5 + (br - .5) * .1, rough:.42 + (br - .5) * .12, c:[g, g + 1, g + 1]}
  }})

  return steps
}

const partialTex = {}, partialDone = new Set()

export function pbrTextures() {
  if (cache) return cache
  const out = {}
  for (const s of pbrBuilders()) {
    if (!partialDone.has(s.key)) { partialTex[s.key] = buildSet(s.size, s.fn, s.ns); partialDone.add(s.key) }
    out[s.key] = partialTex[s.key]
  }
  latticeCache.clear()
  cache = out
  return cache
}

const nextTick = () => new Promise(r => setTimeout(r, 0))

async function buildSetAsync(size, fn, normalStrength, shouldPause) {
  const hgt = new Float32Array(size * size)
  const alb = new Uint8Array(size * size * 4)
  const rgh = new Uint8Array(size * size * 4)
  const nrm = new Uint8Array(size * size * 4)
  const chunk = 32
  for (let y0 = 0; y0 < size; y0 += chunk) {
    while (shouldPause && shouldPause()) await new Promise(r => setTimeout(r, 50))
    const yEnd = Math.min(size, y0 + chunk)
    for (let y = y0; y < yEnd; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x, r = fn((x + .5) / size, (y + .5) / size, x, y, size)
        hgt[i] = r.h
        alb[i * 4] = Math.max(0, Math.min(255, Math.round(r.c[0])))
        alb[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(r.c[1])))
        alb[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(r.c[2])))
        alb[i * 4 + 3] = 255
        const rv = Math.max(0, Math.min(255, Math.round(r.rough * 255)))
        rgh[i * 4] = rv; rgh[i * 4 + 1] = rv; rgh[i * 4 + 2] = rv; rgh[i * 4 + 3] = 255
      }
    }
    await nextTick()
  }
  const H = (x, y) => hgt[(((y % size) + size) % size) * size + (((x % size) + size) % size)]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (H(x - 1, y) - H(x + 1, y)) * normalStrength
      const dy = (H(x, y - 1) - H(x, y + 1)) * normalStrength
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1)
      const i = (y * size + x) * 4
      nrm[i] = Math.round((dx * inv * .5 + .5) * 255)
      nrm[i + 1] = Math.round((dy * inv * .5 + .5) * 255)
      nrm[i + 2] = Math.round((inv * .5 + .5) * 255)
      nrm[i + 3] = 255
    }
  }
  await nextTick()
  return {map:makeTex(alb, size, true), normalMap:makeTex(nrm, size, false), roughnessMap:makeTex(rgh, size, false)}
}

let prewarmPromise = null

export function prewarmPbrTexturesAsync(shouldPause) {
  if (cache) return Promise.resolve(cache)
  if (prewarmPromise) return prewarmPromise
  prewarmPromise = (async () => {
    try {
      for (const s of pbrBuilders()) {
        if (partialDone.has(s.key)) continue
        while (shouldPause && shouldPause()) await new Promise(r => setTimeout(r, 50))
        partialTex[s.key] = await buildSetAsync(s.size, s.fn, s.ns, shouldPause)
        partialDone.add(s.key)
      }
      latticeCache.clear()
      if (!cache) cache = {...partialTex}
      return cache
    } catch (e) { prewarmPromise = null; throw e }
  })()
  return prewarmPromise
}
