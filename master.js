import * as T from 'three'
import slots from './assets/slots.json'
import secondary from './assets/secondary.json'

const position = ([x,y,z]) => new T.Vector3(x,z,-y)

export function master({scene,assets,mat,roof,high}) {
  // The original ceiling extends beyond the north edge of the gallery.
  const trim = mesh => {
    const g = mesh.geometry = mesh.geometry.clone()
    const p = g.attributes.position
    for(let i=0;i<p.count;i++) {
      p.setX(i,T.MathUtils.clamp(p.getX(i),-11,13))
      p.setZ(i,T.MathUtils.clamp(p.getZ(i),-21,13))
    }
    g.computeBoundingBox()
    g.computeBoundingSphere()
  }
  const gray = {
    Room001:174, Room002:70, Room003:181, Room004:172, Room005:167,
    Room006:245, Room007:163, Room008:87, Room009:225, Room010:166,
    Room011:122, Room_Return:170, Rig:104, Sign003:224, Sign004:224,
    Study_Arc:86, Study_Arc005:86, Study_Arc004:208, Study_Arc009:208,
    Study_cane:109, Study_binding:82, Study_Tray:76, Study004:127
  }
  assets.gallery.traverse(o => {
    if(!o.isMesh || o.name.startsWith('Room_honed')) return
    const n = o.name.replaceAll('.','')
    const obj = o.clone()
    const overhead = /^(Room00[5-9]|Room010|Rig)$/.test(n)
    const group = overhead ? roof : /^(Room|Sign)/.test(n) ? high : scene
    if(n==='Room' || n==='Room005' || n==='Room006') trim(obj)
    obj.material = mat(gray[n] ?? (n.startsWith('Sign') ? 45 : 183))
    obj.receiveShadow = true
    obj.castShadow = !overhead && n!=='Glass'
    if(n==='Glass') {
      obj.material = Object.assign(mat(216).clone(),{
        transparent:true, opacity:.12, depthWrite:false, side:T.FrontSide
      })
      const edge = new T.LineSegments(new T.EdgesGeometry(obj.geometry,40),
        new T.LineBasicMaterial({color:0x888888,transparent:true,opacity:.45}))
      obj.add(edge)
    }
    group.add(obj)
  })

  function exhibit(name,asset,anchor,gray) {
    const obj = assets[asset].clone()
    obj.name = name
    obj.position.copy(position(anchor))
    obj.traverse(o => {
      if(!o.isMesh) return
      o.material = mat(gray)
      o.receiveShadow = o.castShadow = true
    })
    scene.add(obj)
    return obj
  }
  for(const [key,value] of Object.entries({core:151,rib:119,bloom:208,caseR:202})) {
    exhibit(key,key,slots[key].anchor,value)
  }
  for(const [key,slot] of Object.entries(secondary)) {
    if(!slot.enabled) continue
    const frame = exhibit(key,slot.source,slot.anchor,117)
    const [sx,sy] = slot.scale
    frame.scale.set(sx,sy,sx)
    frame.rotation.y = T.MathUtils.degToRad(slot.yaw)
    if(key!=='cane') {
      const paper = new T.Mesh(new T.SphereGeometry(1,36,24),mat(key==='ivory'?216:174))
      paper.position.y = -2.33
      paper.scale.set(2.17,2.04,2.17)
      paper.receiveShadow = paper.castShadow = true
      frame.add(paper)
    }
    const h = slot.ceiling-slot.anchor[2]+.032
    const cord = new T.Mesh(new T.CylinderGeometry(.008,.008,h,6),mat(81))
    cord.position.copy(frame.position)
    cord.position.y += h/2-.032
    roof.add(cord)
  }
}
