import * as T from 'three'
import {read} from './exhibits.js'
import {dress} from './paper.js'
import {lotusMask,lotusSurface} from './lightroom.js'
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
r.setSize(1100,880)
document.body.append(r.domElement)
const cam=new T.PerspectiveCamera(30,1.25,.05,60),s=new T.Scene()
s.background=new T.Color(0xbdbdbd)
const key=new T.DirectionalLight(0xfff9f1,2.04),rim=new T.DirectionalLight(0xffffff,1.2)
key.position.set(-4,6,5);rim.position.set(3,2,-4)
s.add(key,rim,new T.HemisphereLight(0xffffff,0xaba7a3,1.27))
let last
window.show=async id=>{
 if(last)s.remove(last)
 const lotus=id.includes('lotus'),old=id.includes('old'),close=id.includes('detail')
 const name=lotus?old?'lotus':'restored':old?'sphere':'rebuilt'
 const o=last=(await read(name)).clone()
 s.add(o)
 const power={value:id.includes('lit')||close||id==='partial'?1:0}
 if(!old)dress(o,id.includes('bare')?0:id.includes('partial')?1:2,power)
 else{
  const box=new T.Box3().setFromObject(o,true)
  const size=box.getSize(new T.Vector3())
  o.scale.setScalar(lotus?7.16/size.x:3.23/size.y)
  o.position.copy(box.getCenter(new T.Vector3()).multiplyScalar(-o.scale.x))
  o.traverse(n=>{if(n.isMesh){n.material=n.material.clone();n.material.roughness=.78;n.material.metalness=0;n.material.normalScale.setScalar(.24)}})
 }
 // Unlit comparisons isolate geometry and maps with a common diffuse response.
 if(old||id.endsWith('off'))o.traverse(n=>{
  if(!n.isMesh)return
  if(!n.geometry.attributes.normal)n.geometry.computeVertexNormals()
  n.material=new T.MeshStandardMaterial({map:n.material.map,side:T.DoubleSide,roughness:.86,metalness:0,normalMap:n.material.normalMap,normalScale:new T.Vector2(.22,.22)})
 })
 if(id.includes('gray'))o.traverse(n=>{if(n.isMesh)n.material=new T.MeshStandardMaterial({color:0xbababa,roughness:.91,side:T.DoubleSide})})
 const dist=lotus?13.65:7.5
 cam.position.set(0,dist*.074,dist)
 cam.lookAt(0,0,0);cam.zoom=close?2.45:1;cam.updateProjectionMatrix()
 r.render(s,cam)
 return r.domElement.toDataURL().split(',')[1]
}
window.mask=async()=>{
 const o=await read('lotus')
 o.traverse(n=>{if(n.isMesh)lotusSurface(n.material,{lotus:{value:0}},n.geometry)})
 const b=lotusMask.value.image.data
 return btoa(Array.from(b,x=>String.fromCharCode(x)).join(''))
}
