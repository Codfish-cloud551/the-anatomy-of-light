import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export function lab({box, place, high, roof, label, sites, suspend, lib, inst}) {
  // Suspension cords for the three 03 spheres: order matches sites (0=A, 1=B, 2=C).
  const cords = sites.map(([x, y, z]) => suspend(x, y, z + 1.58, 9.61, roof, .0065))

  // Engaged concrete pilasters & transverse beams flanking (never crossing) the real skylight opening x 29.76..33.24.
  for (const y of [-28, -22.9, -17.8, -12.7, -7.6]) {
    box((22 + 29.6) / 2, y, 9.17, 29.6 - 22, .29, .86, lib.ceilingBeam, roof, {bevel:.012, tile:3.2})
    box((33.4 + 46) / 2, y, 9.17, 46 - 33.4, .29, .86, lib.ceilingBeam, roof, {bevel:.012, tile:3.2})
    for (const x of (y === -22.9 ? [45.59] : [22.42, 45.59])) box(x, y, 4.45, .59, .59, 8.9, lib.fairWall, high, {bevel:.01})
  }

  // Blackened steel lighting tracks with ceiling drop rods, cylindrical spot cans and visible warm lens apertures below caps.
  const cylHalf = new T.CylinderGeometry(.5, .5, 1, 24)
  const cans = [], lenses = [], drops = []
  for (const y of [-19.9, -11.8]) {
    box(34, y, 8.19, 23.76, .083, .115, lib.steelBlack, roof, {bevel:.004, castShadow:false})
    for (const x of [24.9, 29.4, 34.65, 39.2, 43.5]) {
      drops.push([x, y, 8.9, .016, 1.4, .016])
      cans.push([x, y, 7.98, .13, .32, .13])
      lenses.push([x, y, 7.815, .095, .008, .095])
    }
  }
  inst(cylHalf, lib.steelBlack, drops, roof, {castShadow:false})
  inst(cylHalf, lib.steelBlack, cans, roof)
  inst(cylHalf, lib.lens, lenses, roof, {castShadow:false})

  // Freestanding concrete backdrop screen wall inside 03 (proven baseline position; 04 doorway sightline open to its east).
  box(31.58, -8.52, 3.5, 13.6, .46, 7, lib.fairWall, high, {bevel:.01, tile:2.4})
  lib.floor.wallShadow(31.58,-8.52,13.6,.46)
  box(31.58, -8.53, .089, 13.62, .51, .178, lib.steelBlack, high, {bevel:.003, castShadow:false})

  // Right concrete pier with clean typographic 03 marker.
  box(44.63, -13.34, 4.8, 2.28, 1.04, 9.6, lib.fairWallWarm, high, {bevel:.01, tile:2.4})
  lib.floor.wallShadow(44.63,-13.34,2.28,1.04)
  label(44.63, -13.875, 4.2, 1.5, 2.3, 0, [['03', .32, .5, .21, 800, 'center'], ['形', .24, .5, .55, 700, 'center'], ['FORM', .052, .5, .84, 700, 'center']], '#20201d')
  label(27.6, -8.768, 5.55, 2.0, 2.5, 0, [['03', .29, .5, .2, 800, 'center'], ['形', .21, .5, .53, 700, 'center'], ['FORM', .048, .5, .82, 700, 'center']], '#24231f')

  // Curved worktable: honed concrete base on recessed dark steel shadow plinth, layered stone top.
  function waist(z, h, inset, m, tile) {
    const outline = new T.Shape()
    outline.absarc(-3.46, 0, .79 - inset, Math.PI / 2, 1.5 * Math.PI)
    outline.absarc(2.74, 0, 1.37 - inset, 1.5 * Math.PI, 2.5 * Math.PI)
    outline.closePath()
    const geo = new T.ExtrudeGeometry(outline, {depth:h - .018, bevelThickness:.009, bevelSize:.008, bevelSegments:3, curveSegments:32})
    geo.rotateX(-Math.PI * .5)
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile)
    uv.needsUpdate = true
    const slab = place(geo, 30.99, -18.74, z + .009, m)
    slab.rotation.y = .193
    return slab
  }
  waist(0, .115, .19, lib.steelBlack, 1)
  waist(.115, .634, .04, lib.plinth, 2.4)
  waist(.749, .032, .07, lib.steel, 1.2)
  waist(.781, .081, 0, lib.plinthTop, 3.6)

  const hood = new T.Group()
  hood.position.copy(new T.Vector3(30.43, 0, 18.87))
  hood.rotation.y = .193
  high.add(hood)
  // Material study samples on exact tabletop top z=.862: slim spaced bamboo splints on left, ivory paper sheets on right, zero overlap.
  const sampleBamboo = lib.bamboo.clone(); sampleBamboo.color.setHex(0x9c8768); sampleBamboo.roughness = .66
  sampleBamboo.normalScale.set(.25, .25); sampleBamboo.name = 'sampleBambooSatin'
  function stickGeo(len, w, h, seed) {
    const g = new T.BoxGeometry(len, h, w), uv = g.attributes.uv, pos = g.attributes.position, nor = g.attributes.normal
    for (let i = 0; i < uv.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i)
      if (Math.abs(nor.getY(i)) > .5) uv.setXY(i, x / 1.65 + seed, (z + y * .2) * 1.4 + seed * .37)
      else uv.setXY(i, x / 1.65 + seed, z * 1.4 + seed)
    }
    uv.needsUpdate = true
    return g
  }
  for (let i = 0; i < 5; i++) {
    const len = 1.02 + .1 * (i % 3), lz = -.34 + i * .085
    const m = new T.Mesh(stickGeo(len, .02, .016, i * .37), sampleBamboo)
    m.position.set(-.78 + .02 * (i % 2), .864, lz)
    m.rotation.y = .012 * (i - 2)
    m.castShadow = true; m.receiveShadow = true
    hood.add(m)
  }
  for (let j = 0; j < 3; j++) {
    const g = new T.BoxGeometry(.52, .012, .66), uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .9 + j * .21, uv.getY(i) * .9 + j * .17)
    const sheet = new T.Mesh(g, lib.paper)
    sheet.position.set(.48 + j * .22, .8635, .04 - j * .04)
    sheet.rotation.y = -.07 + j * .06
    sheet.castShadow = false; sheet.receiveShadow = true
    hood.add(sheet)
  }
  const ruler = new T.Mesh(new T.BoxGeometry(.88, .012, .016), lib.brass)
  ruler.position.set(-.05, .8635, .47)
  ruler.castShadow = false; ruler.receiveShadow = true
  hood.add(ruler)

  // Frameless low-iron glass vitrine hood: 5 non-overlapping panes with >=6mm parallel-face separations (Fresnel edges only, no metal bars).
  const gw = 3.68, gd = 1.12, gh = .41, gz0 = .854, gc = gz0 + gh / 2, panes = [
    [-gw / 2, gc, 0, .006, gh, gd - .024],
    [gw / 2, gc, 0, .006, gh, gd - .024],
    [0, gc, -gd / 2, gw - .024, gh, .006],
    [0, gc, gd / 2, gw - .024, gh, .006],
    [0, gz0 + gh + .010, 0, gw - .024, .006, gd - .024],
  ]
  const paneGeos = panes.map(([lx, ly, lz, w, h, d]) => { const g = new T.BoxGeometry(w, h, d); g.translate(lx, ly, lz); return g })
  const hoodGlassGeo = mergeGeometries(paneGeos, false)
  paneGeos.forEach(g => g.dispose())
  const hoodGlass = new T.Mesh(hoodGlassGeo, lib.glass)
  hoodGlass.castShadow = false; hoodGlass.receiveShadow = false; hoodGlass.renderOrder = 5
  hoodGlass.userData.ignoreRay = true
  hood.add(hoodGlass)

  return cords
}
