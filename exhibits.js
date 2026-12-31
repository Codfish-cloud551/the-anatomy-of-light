import * as T from 'three'
import {lotusBase, lotusWidth, prepareMask} from './lightroom.js'
import {dressLotus} from './lotus.js'
import {dress} from './paper.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {lightPaper, secondaryMaterial, lining} from './work/optics.js'
import {getMaterials, applyWorldBoxUV, worldConcrete, boxGeo} from './materials.js'
import {pbrTextures} from './p7-textures.js'
import slots from './assets/slots.json'
import secondary from './assets/secondary.json'

export const sites = [[27.24, -14.87, 2.62], [33.75, -18.15, 3.16], [39.11, -13.08, 3.56]]
const vec = (x, y, z) => new T.Vector3(x, z, -y)
const distantMeshes = new WeakMap()
export function collectDetail(root, list) {
  root.updateMatrixWorld(true)
  root.traverse(node => {
    const full = node.geometry, low = distantMeshes.get(full)
    if (!low) return
    const bounds = full.boundingSphere.clone().applyMatrix4(node.matrixWorld)
    const error = full.userData.distant.error * node.matrixWorld.getMaxScaleOnAxis()
    list.push({node,full,low,bounds,error})
  })
}
const loader = new GLTFLoader()
const waiting = {}, cache = new Map()
window.alData = (name, value) => waiting[name] && waiting[name](value)

const readMs = (typeof window !== 'undefined' ? (window.__readMs = window.__readMs || {}) : {})
export function read(key) {
  if (!cache.has(key)) cache.set(key, new Promise((resolve, reject) => {
    const tS = (typeof performance !== 'undefined' ? performance.now() : 0)
    const script = document.createElement('script')
    waiting[key] = value => { delete waiting[key]; resolve(value) }
    const releaseId = document.querySelector('meta[name="al-build"]')?.content || ''
    script.src = './data/' + key + '.js' + (releaseId ? '?v=' + encodeURIComponent(releaseId) : '')
    script.onload = () => script.remove()
    script.onerror = () => reject(Error(key + ' 资源缺失'))
    document.head.append(script)
  }).then(async value => {
    const t0 = performance.now()
    if (value.startsWith('data:')) {
      const t = await new T.TextureLoader().loadAsync(value)
      if (key.startsWith('core')) t.flipY = false
      if (key === 'coreColor') t.colorSpace = T.SRGBColorSpace
      return t
    }
    let zip
    if (Uint8Array.fromBase64) zip = Uint8Array.fromBase64(value)
    else {
      const bin = atob(value)
      zip = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) zip[i] = bin.charCodeAt(i)
    }
    const t1 = performance.now()
    const buf = await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    const t2 = performance.now()
    const gltf = await loader.parseAsync(buf, '')
    const indices = []
    gltf.scene.traverse(({geometry:g}) => {
      const lod = g?.userData.distant
      if (!lod || distantMeshes.has(g)) return
      const low = new T.BufferGeometry()
      for (const [name,attr] of Object.entries(g.attributes)) low.setAttribute(name,attr)
      low.boundingSphere = g.boundingSphere
      low.boundingBox = g.boundingBox
      distantMeshes.set(g,low)
      indices.push(gltf.parser.getDependency('accessor',lod.accessor).then(index=>low.setIndex(index)))
    })
    await Promise.all(indices)
    const t3 = performance.now()
    readMs[key] = {bytesB64: value.length, b64AndScript:+(t1 - t0).toFixed(1), gunzip:+(t2 - t1).toFixed(1), gltfParse:+(t3 - t2).toFixed(1), total:+(t3 - t0).toFixed(1)}
    return gltf.scene
  }))
  return cache.get(key)
}
export const loaded = () => Array.from(cache.keys())
const meshes = (o, fn) => o.traverse(n => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; fn(n) } })
export const levels = {form:{value:0}, focus:{value:-1}, lotus:{value:0}, floorRefl:{value:1}}

let curvedWallMat, curvedPlinthMat
function curvedMaterials() {
  if (!curvedWallMat) {
    curvedWallMat = worldConcrete(levels, {color:0xc4bdb1, tile:2.4, bumpScale:.08, roughness:.94, name:'curvedBackdropConcrete'})
    curvedPlinthMat = worldConcrete(levels, {color:0xd2cec5, tile:2.4, bumpScale:.07, roughness:.92, envMapIntensity:.38, name:'curvedPlinthConcrete'})
  }
  return {curvedWallMat, curvedPlinthMat}
}

// Core globe paper finish: uses lightPaper's in-scope paper mask & scatter field to separate external spotlight diffuse
// (which otherwise bleaches dyed red paper into salmon-cream) from internal cinnabar transmission through bamboo ribs.
// Bamboo pixels (paper ~ 0) keep their full PBR shading unchanged.
function ribShadowOverlay(m, centerVec) {
  const prev = m.onBeforeCompile
  m.roughness = .9
  m.onBeforeCompile = (s, r) => {
    prev(s, r)
    s.uniforms.stalk={value:pbrTextures().bamboo.map}
    s.vertexShader='attribute float _sheet;varying float sheetWeight;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsheetWeight=_sheet;')
    s.fragmentShader='uniform sampler2D stalk;varying float sheetWeight;\n'+s.fragmentShader
    s.uniforms.stock={value:pbrTextures().paper.map}
    s.fragmentShader='uniform sampler2D stock;\n'+s.fragmentShader
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      {
        float pw = smoothstep(.21,.72,max(smoothstep(.28,.83,sheetWeight),paper*.95));
        float sc = clamp(scatter, 0., 1.);
        // True cinnabar dyed mulberry paper: deep oxblood-cinnabar edges, saturated vermilion body, warm amber-red heart (never salmon/pink)
        vec3 cDeep = vec3(.21, .012, .008);
        vec3 cMid  = vec3(.46,.025,.011);
        vec3 cHot  = vec3(1.10,.112,.026);
        vec3 body  = mix(cDeep, cMid, smoothstep(.12, .52, sc));
        body       = mix(body, cHot, smoothstep(.52, .95, sc));
        vec2 sheet=vec2(worldP.x+.51*worldP.z,worldP.y-.29*worldP.z);
        float pulp=texture2D(stock,sheet*.64).r-.82;
        float fleck=texture2D(stock,sheet*2.4).r-.82;
        float fiber = clamp(.68 + .61*dye.g + 2.65*pulp + 1.55*fleck,.57,1.27);
        // Real 3D bamboo ribs occlude key light in totalDiffuse -> authentic rib shadows modulate paper without fake grid lines
        vec3 pDiff = totalDiffuse * vec3(1.5, .12, .06) * fiber;
        vec3 paperLit = body * fiber * (.49 + .62 * sc) + pDiff * .34 + totalSpecular * .012;
        paperLit = min(paperLit, vec3(1.38, .40, .15));
        vec3 cane = outgoingLight * vec3(.55,.48,.41)*(.84+.22*smoothstep(.25,.77,dye.r));
        cane /= 1. + .73*max(cane.r-.32,0.);
        // Tangents of latitude hoops and split vertical strips on the master globe.
        vec3 pos=worldP-vec3(0.,3.45,0.);
        float az=atan(pos.x,pos.z), alt=atan(pos.y,length(pos.xz));
        float h=worldP.y;
        vec4 band=abs(vec4(h)-vec4(1.83,2.66,3.44,4.23));
        float nearBand=min(min(band.x,band.y),min(band.z,band.w));
        // Peak heights of the unpapered hoop vertices in core.glb, in world metres.
        band=abs(vec4(h)-vec4(1.14,1.31,5.12,5.35));
        nearBand=min(nearBand,min(min(band.x,band.y),min(band.z,band.w)));
        nearBand=min(nearBand,abs(h-5.73));
        float hoop=1.-smoothstep(.041,.087,nearBand);
        float rad=length(pos);
        // Vary longitudinal grain per split, reducing the repeated transverse node marks.
        float phase=sin(az*5.+1.2)+.37*sin(az*9.);
        vec2 along=vec2(alt*.63+phase*.06,az*3.2+rad*.68);
        vec2 around=vec2(az*.955+.065*h,alt*3.4+rad*.62);
        float wood=mix(texture2D(stalk,along).r,texture2D(stalk,around).r,hoop);
        float seam=4.*hoop*(1.-hoop);
        float grain=clamp(1.+2.15*(wood-.525),.64,1.26);
        cane*=vec3(.81,.87,.96)*grain*(1.-.12*seam);
        cane+=totalSpecular*vec3(.12,.09,.053)*grain;
        // Retain torn, translucent stock at the boundary, with broken fibres in world space.
        float edge=4.*pw*(1.-pw);
        float lip=smoothstep(.53,.94,sheetWeight)*(1.-smoothstep(.14,.68,paper));
        paperLit=mix(paperLit,vec3(.79,.145,.046)*fiber,lip*.37);
        // Resolve the ragged pulp at close range and soften it with the texture mip chain.
        float strand=texture2D(stock,vec2(sheet.x*5.1+sheet.y*1.8,sheet.y*2.8)).r-.82;
        float fuzz=clamp((fleck+.55*pulp+strand*.92)*8.,-.46,.46);
        pw=clamp(pw+edge*fuzz,0.,1.);
        float fringe=4.*pw*(1.-pw);
        float torn=clamp(.36+12.*strand+5.*fleck,0.,1.);
        vec3 rim=vec3(.83,.45,.20)*(.64+.6*sc)*fiber;
        vec3 base=mix(cane,paperLit,pw);
        outgoingLight=mix(base*(1.-.22*edge*(1.-pw)),rim,fringe*torn*.56);
      }
      #include <opaque_fragment>`)
  }
  const baseKey = m.customProgramCacheKey ? m.customProgramCacheKey() : 'p'
  m.customProgramCacheKey = () => baseKey + '-cinnabar-v7'
  m.needsUpdate = true
}

const hangRay = new T.Raycaster(), hangDir = new T.Vector3(0, -1, 0)
// Exact downward raycast on mesh triangles to find real spine/back surface height; 5-ray cluster avoids missing between thin ribs.
function surfaceTopAt(obj, xThree, zThree, topCeiling) {
  obj.updateMatrixWorld(true)
  const b = new T.Box3().setFromObject(obj)
  let best = -Infinity
  const offs = [[0, 0], [.09, 0], [-.09, 0], [0, .09], [0, -.09]]
  for (const [ox, oz] of offs) {
    hangRay.set(new T.Vector3(xThree + ox, topCeiling + .5, zThree + oz), hangDir)
    hangRay.near = 0; hangRay.far = topCeiling + 2 - b.min.y
    const hits = hangRay.intersectObject(obj, true).filter(h => h.object.isMesh)
    if (hits.length && hits[0].point.y > best) best = hits[0].point.y
  }
  if (!Number.isFinite(best)) best = b.max.y
  return Math.min(topCeiling - .05, best)
}
function cableToCeiling(parent, xThree, zThree, bottomY, topCeiling, matWire, matCap, radius = .006) {
  const h = Math.max(.05, topCeiling - bottomY)
  const c = new T.Mesh(new T.CylinderGeometry(radius, radius, h, 8), matWire)
  c.position.set(xThree, bottomY + h / 2, zThree)
  c.castShadow = false; c.receiveShadow = false
  parent.add(c)
  const rose = new T.Mesh(new T.CylinderGeometry(.055, .068, .035, 16), matCap)
  rose.position.set(xThree, topCeiling + .014, zThree) // rose top embeds into ceiling soffit at topCeiling
  rose.castShadow = false; rose.receiveShadow = true
  parent.add(rose)
}

function masterLabelPlane() {
  const c = document.createElement('canvas'); c.width = 900; c.height = 1500
  const g = c.getContext('2d')
  g.fillStyle = '#232320'; g.textBaseline = 'middle'; g.textAlign = 'left'
  g.font = '800 400px Arial, sans-serif'; g.fillText('01', 56, 250)
  g.fillStyle = '#a63224'; g.fillRect(62, 505, 128, 16)
  g.fillStyle = '#232320'; g.font = '700 330px "Microsoft YaHei", sans-serif'; g.fillText('骨', 52, 760)
  g.font = '700 76px Arial, sans-serif'; g.fillText('STRUCTURE', 60, 1005)
  g.fillStyle = '#4a4944'; g.font = '500 40px Arial, sans-serif'; g.fillText('THE FRAMEWORK', 60, 1150)
  g.fillText('OF QINHUAI LANTERNS', 60, 1210)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  const m = new T.MeshStandardMaterial({map:t, transparent:true, alphaTest:.04, roughness:.88, metalness:0, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2})
  const mesh = new T.Mesh(new T.PlaneGeometry(1.48, 2.47), m)
  mesh.position.set(6.7, 4.3, 1.096)
  mesh.castShadow = false; mesh.receiveShadow = true
  mesh.userData.isLabel = true; mesh.userData.nx = 0; mesh.userData.nz = 1
  return mesh
}

const bakedMaterials=new WeakSet()
export function installChapter(i, assets, root) {
  const lib = getMaterials(levels)
  if (i === 0) {
    const fish = assets.rib.clone()
    fish.position.copy(vec(-1.31, -22.6, 2.99)); fish.scale.setScalar(.665); fish.rotation.y = .22
    meshes(fish, n => {
      n.material = n.material.clone(); n.material.metalness = 0; n.material.roughness = .56; n.material.side = T.DoubleSide
      n.material.envMapIntensity = .5
      const prev = n.material.onBeforeCompile
      n.material.onBeforeCompile = s => {
        if (prev) prev(s)
        s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
          vec3 vdir = normalize(vViewPosition);
          float grazing = pow(1. - abs(dot(normalize(normal), vdir)), 2.2);
          outgoingLight += (diffuseColor.rgb * .123 + vec3(.009, .007, .005)) * (.45 + .85 * grazing);
          #include <opaque_fragment>`)
      }
    })
    root.add(fish)
    root.updateMatrixWorld(true)
    // Two cables along the 00 fish spine, raycast-verified onto bamboo ribs and seated into 4.4m soffit. (Old duplicate architecture cables removed.)
    const fb = new T.Box3().setFromObject(fish)
    const fcx = (fb.min.x + fb.max.x) * .5, fcz = (fb.min.z + fb.max.z) * .5, ry = fish.rotation.y
    for (const s of [-1, 1]) {
      const px = fcx + s * .86 * Math.cos(ry), pz = fcz - s * .86 * Math.sin(ry)
      const topHit = surfaceTopAt(fish, px, pz, 4.4)
      cableToCeiling(root, px, pz, topHit - .025, 4.4, lib.wire, lib.steelBlack, .0048)
    }
  }

  if (i === 1) {
    const {curvedWallMat, curvedPlinthMat} = curvedMaterials()
    const keepCurated = new Set(['Room_Return', 'Room003', 'Rig', 'Glass', 'Study_Tray', 'Study_binding', 'Study_cane',
      'Study003', 'Study004', 'Study005'])
    const sub = new T.Group(); sub.name = 'MasterCurated'
    assets.gallery.updateMatrixWorld(true)
    const caneMat = lib.bamboo.clone(); caneMat.color.setHex(0xc7ad82); caneMat.roughness = .62; caneMat.normalScale.set(.3, .3); caneMat.name = 'studyCaneSatin'
    assets.gallery.traverse(o => {
      if (!o.isMesh || !keepCurated.has(o.name)) return
      const m = new T.Mesh(o.geometry, lib.fairWallWarm)
      m.name = o.name
      m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale)
      const n = m.name
      if (n === 'Room_Return') { m.material = curvedWallMat; m.position.y -= .04 }
      else if (n === 'Room003') { m.material = lib.fairWallWarm; applyWorldBoxUV(m, 2.4) }
      else if (n === 'Rig') { m.material = lib.steel; applyWorldBoxUV(m, 1.2) }
      else if (n === 'Glass') { m.material = lib.glass; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 4 }
      else if (n === 'Study_Tray') { m.material = lib.plinthTop; applyWorldBoxUV(m, 3.6) }
      else if (n === 'Study_cane' || n === 'Study_binding') { m.material = caneMat; applyWorldBoxUV(m, 1.6) }
      else if (n === 'Study004') { m.material = lib.paper; applyWorldBoxUV(m, .9) }
      else { m.material = lib.paperKraft; applyWorldBoxUV(m, .9) }
      if (n !== 'Glass') { m.receiveShadow = true; m.castShadow = true }
      sub.add(m)
    })
    // Single-shell monolithic concrete islands (eliminates 5 stacked GLB shells & coplanar seam z-fighting) on recessed black steel shadow bases.
    // Left items sit at z>=.76 and right tray at z>=.95: monolith tops .758 and .948 leave clean 2mm shadow reveal with zero touching faces.
    for (const [srcName, targetTop] of [['Study_Arc001', .758], ['Study_Arc006', .948]]) {
      const src = assets.gallery.getObjectByName(srcName)
      if (!src) continue
      let g = src.geometry.index ? src.geometry.toNonIndexed() : src.geometry.clone()
      g.applyMatrix4(src.matrixWorld)
      g.computeBoundingBox()
      const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, bMin = .042
      const pos = g.attributes.position
      for (let i = 0; i < pos.count; i++) pos.setY(i, bMin + (pos.getY(i) - y0) / Math.max(.001, y1 - y0) * (targetTop - bMin))
      pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere()
      const mono = new T.Mesh(g, curvedPlinthMat)
      mono.name = 'IslandMonolith_' + srcName
      mono.castShadow = true; mono.receiveShadow = true
      sub.add(mono)
      // Recessed shadow base: 3.5% inward XY inset around footprint center, height 0..0.046 overlapping monolith bottom .042 by 4mm
      const gb = g.clone(), p2 = gb.attributes.position
      const bc = g.boundingBox.getCenter(new T.Vector3())
      for (let i = 0; i < p2.count; i++) {
        const t = (p2.getY(i) - bMin) / Math.max(.001, targetTop - bMin)
        p2.setX(i, bc.x + (p2.getX(i) - bc.x) * .965)
        p2.setZ(i, bc.z + (p2.getZ(i) - bc.z) * .965)
        p2.setY(i, .046 * t)
      }
      p2.needsUpdate = true; gb.computeVertexNormals(); gb.computeBoundingBox(); gb.computeBoundingSphere()
      const base = new T.Mesh(gb, lib.steelBlack)
      base.name = 'IslandShadowBase_' + srcName
      base.castShadow = false; base.receiveShadow = true
      sub.add(base)
      // Project the recessed footprint once, with tight and broad occlusion bands.
      if(typeof Path2D === 'undefined') continue
      const mask = lib.floor.islandContact
      const ctx = mask.image.getContext('2d')
      const footprint = new Path2D()
      for(let j=0;j<p2.count;j+=3){
        if(p2.getY(j)>.01||p2.getY(j+1)>.01||p2.getY(j+2)>.01)continue
        for(let n=j;n<j+3;n++){
          const x=256+p2.getX(n)*512/28,y=256-p2.getZ(n)*512/28
          if(n===j)footprint.moveTo(x,y)
          else footprint.lineTo(x,y)
        }
        footprint.closePath()
      }
      for(const [blur,alpha] of [[15,.57],[5,.79],[1.4,.97]]){
        ctx.filter='blur('+blur+'px)'
        ctx.globalAlpha=alpha
        ctx.fill(footprint)
      }
      mask.needsUpdate=true
    }
    root.add(sub)
    root.add(masterLabelPlane())
    // Column capital closing 10.0m shaft to 10.4m soffit (eliminates gap seam above pier).
    const cap = new T.Mesh(boxGeo(2.04, .4, 1.48, [6.7, 10.2, .35], {tile:2.4, bevel:.006}), lib.fairWallWarm)
    cap.position.set(6.7, 10.2, .35); cap.castShadow = true; cap.receiveShadow = true
    root.add(cap)

    // Physical ceiling suspension from Rig crown top (7.26m) to soffit (10.4m) with mounting canopy.
    const rod = new T.Mesh(new T.CylinderGeometry(.016, .016, 3.16, 12), lib.steelBlack)
    rod.position.set(0, 8.82, 0); rod.castShadow = false; root.add(rod)
    const canopy = new T.Mesh(new T.CylinderGeometry(.16, .18, .05, 24), lib.steelBlack)
    canopy.position.set(0, 10.375, 0); canopy.castShadow = false; root.add(canopy)

    const centers = {}
    for (const name of ['core', 'rib', 'bloom', 'caseR']) {
      const o = assets[name].clone()
      o.position.copy(vec(...slots[name].anchor))
      o.name = 'Lantern_' + name
      meshes(o, n => {
        n.material = n.material.clone()
        if (name === 'rib') {
          n.material.roughness = .54; n.material.metalness = 0; n.material.color.multiplyScalar(.63)
          n.material.envMapIntensity = .5
          if (n.material.map) n.material.map.anisotropy = 8
        } else {
          lightPaper(n, name, [assets.coreColor, assets.coreNormal])
        }
      })
      o.updateMatrixWorld(true)
      const b = new T.Box3().setFromObject(o)
      centers[name] = b.getCenter(new T.Vector3())
      root.add(o)
      if (name === 'core') {
        o.traverse(n => { if (n.isMesh && n.material.map && n.name.startsWith('V2Fun_')) ribShadowOverlay(n.material, centers.core) })
      }
    }
    root.updateMatrixWorld(true)
    // Credible suspension cables for fish and hanging lotus bloom in 01.
    const ribObj = root.getObjectByName('Lantern_rib'), bloomObj = root.getObjectByName('Lantern_bloom')
    if (ribObj) {
      const b = new T.Box3().setFromObject(ribObj)
      const cz = (b.min.z + b.max.z) * .5, cx = (b.min.x + b.max.x) * .5
      for (const dx of [-1.15, 1.15]) {
        const topHit = surfaceTopAt(ribObj, cx + dx, cz, 10.4)
        cableToCeiling(root, cx + dx, cz, topHit - .025, 10.4, lib.wire, lib.steelBlack, .006)
      }
    }
    if (bloomObj) {
      const topHit = surfaceTopAt(bloomObj, centers.bloom.x, centers.bloom.z, 10.4)
      cableToCeiling(root, centers.bloom.x, centers.bloom.z, topHit - .03, 10.4, lib.wire, lib.steelBlack, .0065)
    }

    for (const [name, slot] of Object.entries(secondary)) {
      if (slot.enabled === false) continue
      const o = assets.frame.clone()
      o.position.copy(vec(...slot.anchor)); o.rotation.y = slot.yaw * Math.PI / 180
      o.scale.set(slot.scale[0], slot.scale[1], slot.scale[0])
      meshes(o, n => { n.castShadow = false; n.material = secondaryMaterial(n.material, name) })
      if (name !== 'cane') o.add(lining(name))
      const top = 10.4
      const h = Math.max(.05, top - slot.anchor[2])
      const cord = new T.Mesh(new T.CylinderGeometry(.006, .006, h, 6), lib.steelBlack)
      cord.position.set(o.position.x, slot.anchor[2] + h / 2, o.position.z)
      cord.castShadow = false
      root.add(o, cord)
    }

    root.userData.innerLights = []
  }

  if (i === 5) {
    prepareMask()
    const o = assets.lotusHero.clone(), mats = new Map()
    const b = new T.Box3().setFromObject(o, true)
    const scale = lotusWidth / (b.max.x - b.min.x)
    o.scale.setScalar(scale)
    o.rotation.y = Math.atan2(5.9, -4.6)
    o.position.copy(vec(24.5, 15.4, lotusBase - b.min.y * scale))
    o.name = 'lotus'
    o.traverse(n => {
      if (!n.isMesh) return
      if (!mats.has(n.material)) mats.set(n.material, n.material.clone())
      n.material = mats.get(n.material)
    })
    dressLotus(o, levels.lotus)
    root.add(o)
  }

  if (i === 3) {
    sites.forEach((xyz, j) => {
      const o = assets.rebuilt.clone()
      o.position.copy(vec(...xyz)); o.name = 'ABC'[j]
      dress(o, j, j === 2 ? levels.form : {value:0})
      o.traverse(n=>{
        if(n.isMesh && n.name==='BAMBOO_FRAME') n.material.color.setRGB(.84,.72,.59)
      })
      if (j === 2) {
        // Non-destructive wrapper over paper.js output: adds warm candle transmission without cutting external light away (paper.js file untouched).
        o.traverse(n => {
          if (!n.isMesh || n.name === 'BAMBOO_FRAME'||n.name==='LASH') return
          const m = n.material, prev = m.onBeforeCompile
          m.onBeforeCompile = (s, r) => {
            prev(s, r)
            s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
              float transmission = (.15 + .85 * view*view) * (.16 + 1.19 * base.g);
              outgoingLight *= mix(1.,.64+.25*view,power);
              outgoingLight = outgoingLight * mix(vec3(.62, .615, .60), vec3(1.0), power) + vec3(1.52, .79, .28) * (.13 + .84 * spot) * power * transmission;
              #include <opaque_fragment>`)
          }
          const ck = m.customProgramCacheKey ? m.customProgramCacheKey() : 'spherePaper'
          m.customProgramCacheKey = () => ck + '-cGlow-v4'
          m.needsUpdate = true
        })
      }
      root.add(o)
    })
  }
  root.traverse(node=>{
    if(!node.isMesh||!node.geometry.attributes._irr||bakedMaterials.has(node.material))return
    const mat=node.material,previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
    bakedMaterials.add(mat)
    const isSheet=node.name.startsWith('PAPER_'),isLit=i===5||i===3&&(node.parent?.name==='C'||node.parent?.parent?.name==='C')
    mat.customProgramCacheKey=()=>key+'-irr-'+i+'-'+isSheet+'-'+isLit
    mat.onBeforeCompile=(s,r)=>{
      previous.call(mat,s,r)
      s.uniforms.lampLevel=i===5?levels.lotus:i===3&&isLit?levels.form:{value:0}
      s.vertexShader='attribute vec4 _irr; varying vec4 transfer;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransfer=_irr;')
      s.fragmentShader='varying vec4 transfer; uniform float lampLevel;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float hidden=1.-transfer.r;
        vec3 bounce=transfer.b*vec3(.16,.148,.126)+transfer.g*vec3(.21,.119,.053);
        outgoingLight*=1.-hidden*${isSheet?'.52':'.67'};
        outgoingLight+=diffuseColor.rgb*bounce;
        outgoingLight*=1.-lampLevel*(1.-transfer.a)*${isSheet?'.26':'.14'};
        outgoingLight+=vec3(1.,.47,.18)*transfer.g*lampLevel*${isSheet?'.135':'.29'};
        #include <opaque_fragment>`)
    }
  })
}

export const groups = {
  0:['rib'],
  1:['gallery', 'rib', 'core', 'bloom', 'frame', 'caseR', 'coreColor', 'coreNormal'],
  3:['rebuilt'],
  5:['lotusHero'],
}
export async function chapter(i, root) {
  const names = groups[i] || []
  const data = await Promise.all(names.map(read))
  installChapter(i, Object.fromEntries(names.map((k, j) => [k, data[j]])), root)
}

// Non-destructive release: scene removal only, never dispose shared cached templates or shared PBR materials.
export function release(root, keep = []) {
  if (!root) return
  root.clear()
}
