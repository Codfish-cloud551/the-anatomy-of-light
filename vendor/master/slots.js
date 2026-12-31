import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import slots from './slots.json'
import secondary from './secondary.json'
const vec=([x,y,z])=>new T.Vector3(x,z,-y)
const box=pair=>new T.Box3().setFromPoints(pair.map(vec))
function lightPaper(mesh,key,maps){
 const m=mesh.material
 if(!m.map||!mesh.name.startsWith('V2Fun_'))return
 m.roughness=.72;m.metalness=0
 const core=key==='core'
 if(core && maps){
  m.map.dispose();m.map=maps[0];m.normalMap=maps[1];m.normalScale.set(.135,.135)
 }
 m.customProgramCacheKey=()=>core?'lantern':'petals'
 m.onBeforeCompile=h=>{
  h.vertexShader='varying vec3 worldP;\n'+h.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldP=(modelMatrix*vec4(position,1.)).xyz;')
  h.fragmentShader='varying vec3 worldP;\n'+h.fragmentShader.replace('#include <emissivemap_fragment>',`
   vec3 dye=diffuseColor.rgb;
   float paper=${core?'smoothstep(.123,.39,dye.b)*smoothstep(.31,.64,dye.b/max(.015,dye.r))':'smoothstep(.025,.235,dye.b)'};
   vec3 delta=${core?'(worldP-vec3(.70,3.46,1.87))*vec3(.80,.81,.57)':'(worldP.y>2.?(worldP-vec3(4.65,5.15,-3.1)):(worldP-vec3(3.82,1.17,3.32))*3.6)'};
   float strength=exp(-dot(delta,delta)*1.18);
   float facing=abs(dot(normal,normalize(vViewPosition)));
   float scatter=clamp((.205+.81*strength)*(.78+.22*facing)*(.79+.285*smoothstep(.15,.84,dye.g)),0.,1.);
   float density=clamp(.452+.765*dye.g,.44,1.12);
   vec3 tint=${core?'mix(vec3(.888,.033,.014),vec3(.985,.642,.394),scatter*scatter)':'mix(vec3(.777,.109,.042),vec3(1.,.716,.445),scatter)'};
   diffuseColor.rgb*=mix(vec3(.83,.75,.665),vec3(.181,.126,.108),paper);
   vec3 lit=tint*paper*${core?'(.596+.622*scatter)':'(.66+.525*scatter)'}*density;
   vec3 excess=max(lit-.70,vec3(0.));
   totalEmissiveRadiance+=min(lit,vec3(.70))+excess/(1.+4.45*excess);
  `)
 }
}
function secondaryMaterial(source,key){
 const m=source.clone()
 m.roughness=.81
 if(key==='cane'){m.color.setRGB(.57,.59,.64);return m}
 m.color.setRGB(.48,.38,.32)
 m.emissive.setHex(key==='ivory'?0x85613c:0x702718)
 m.emissiveMap=m.map
 return m
}
// Analytic inner lining in the frame's local space. Only the paper writes depth.
function lining(key){
 const palette=key==='ivory'?[0x967450,0xc5a77a,0xf0cf96]:[0x73211b,0xb33324,0xe87b49]
 const paper=new T.ShaderMaterial({
  uniforms:{dye:{value:palette.map(c=>new T.Color(c))}},
  vertexShader:`varying vec3 p,eye;
   varying float depth;
   void main(){
    p=position;
    eye=inverse(modelViewMatrix)[3].xyz;
    vec4 mv=modelViewMatrix*vec4(position,1.);
    depth=mv.z;
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`uniform vec3 dye[3];
   uniform mat4 projectionMatrix;
   varying vec3 p,eye;
   varying float depth;
   void main(){
    vec3 ray=p-eye;
    float norm2=dot(ray,ray);
    float t=-dot(eye,ray)/norm2;
    vec3 mid=eye+t*ray;
    float path=1.-dot(mid,mid);
    if(path<=0.)discard;
    float hit=t-sqrt(path/norm2);
    vec4 clip=projectionMatrix*vec4(0.,0.,depth*hit,1.);
    gl_FragDepth=.5+.5*clip.z/clip.w;
    vec3 shell=eye+ray*hit;
    vec3 offset=cross(shell+vec3(0.,.115,0.),normalize(ray));
    float spot=exp(-9.*dot(offset,offset));
    vec3 color=mix(dye[0],dye[1],smoothstep(.05,.94,path));
    color=mix(color,dye[2],spot)*(.97-.12*shell.y);
    color+=vec3(.085,.105,.09)*pow(spot,6.);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 })
 const volume=new T.Mesh(new T.BoxGeometry(2,2,2),paper)
 volume.position.y=-2.33
 volume.scale.set(2.17,2.04,2.17)
 return volume
}
async function hang(root,items,embedded,wire){
 for(const [key,slot] of Object.entries(secondary)){
  if(!slot.enabled)continue
  const z=slot.anchor[2]
  const fixture=new T.Group()
  fixture.name='Secondary_'+key
  fixture.position.copy(vec(slot.anchor))
  fixture.rotation.y=T.MathUtils.degToRad(slot.yaw)
  let lamp
  if(embedded[key]){
   const bytes=Uint8Array.from(atob(embedded[key]),c=>c.charCodeAt(0))
   lamp=(await new GLTFLoader().parseAsync(bytes.buffer,'')).scene
   if(wire)lamp.traverse(n=>{if(n.isMesh)n.material=wire})
  }else{
   lamp=items[slot.source].asset.clone()
   lamp.visible=true
   lamp.position.set(0,0,0)
   lamp.scale.set(slot.scale[0],slot.scale[1],slot.scale[0])
   lamp.traverse(n=>{
    if(!n.isMesh)return
    n.material=wire||secondaryMaterial(n.material,key)
    n.castShadow=false
   })
   if(!wire&&key!=='cane')lamp.add(lining(key))
  }
  const length=slot.ceiling-z+.032
  const cord=new T.Mesh(new T.CylinderGeometry(.008,.008,length,6),wire||new T.MeshStandardMaterial({color:0x332f29,roughness:.85}))
  cord.position.y=length/2-.032
  fixture.add(lamp,cord)
  root.add(fixture)
 }
}
export async function install(root,cam,canvas,refresh,embedded,wire,maps){
 const items={},ray=new T.Raycaster(),notice=document.querySelector('output')
 for(const [key,slot] of Object.entries(slots)){
  const nodes=slot.objects.map(n=>root.getObjectByName(n))
  if(nodes.some(n=>!n))throw Error(key+' 缺少占位物')
  items[key]={slot,nodes,hit:box(slot.hit)}
 }
 async function replace(key,bytes,alternate=false){
  const item=items[key]
  if(!item)throw Error('展位文件名不匹配')
  const data=new DataView(bytes)
  if(data.getUint32(0,true)!==0x46546c67||data.getUint32(4,true)!==2)throw Error('需要 GLB 2.0')
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,data.getUint32(12,true))))
  if([...(gltf.images||[]),...gltf.buffers].some(x=>x.uri)||gltf.cameras?.length||gltf.animations?.length||gltf.extensions?.KHR_lights_punctual)throw Error('仅支持内嵌静态 GLB，移除相机、灯光和外部依赖')
  const {scene}=await new GLTFLoader().parseAsync(bytes,'')
  scene.position.copy(vec(item.slot.anchor))
  scene.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(scene,true)
  const limit=box(item.slot.bounds).expandByScalar(.012)
  if(bounds.isEmpty()||!limit.containsBox(bounds)||bounds.getSize(new T.Vector3()).length()<.4*vec(item.slot.size).length())throw Error(key+' 尺寸或原点不匹配，保留当前展品')
  scene.traverse(n=>{if(n.isMesh){if(wire)n.material=wire;else if(!['rib','frame'].includes(key))lightPaper(n,key,ready?null:maps);else{n.material.roughness=.61;n.material.metalness=0;if(n.material.map)n.material.map.anisotropy=4;if(key==='rib')n.material.color.multiplyScalar(1.09)}n.castShadow=true;n.receiveShadow=true}})
  if(alternate){item.alt=scene;scene.visible=false;root.add(scene);return bounds}
  for(const o of item.nodes){o.visible=false;if(o.userData.line)o.userData.line.visible=false}
  if(item.asset){
   root.remove(item.asset)
   item.asset.traverse(n=>{if(n.isMesh){n.geometry.dispose();for(const t of Object.values(n.material))if(t?.isTexture)t.dispose();n.material.dispose()}})
  }
  item.asset=scene;scene.name='V2Fun_'+key;root.add(scene);scene.visible=key==='frame'?items.core.asset?.visible===false:key!=='core'||!items.frame.asset?.visible
  if(ready)refresh()
  return bounds
 }
 function pick(x,y){
  const rect=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(x-rect.left)/rect.width-1,y:1-2*(y-rect.top)/rect.height},cam)
  let closest=Infinity,result=null
  for(const [key,i] of Object.entries(items)){
   if(!i.asset?.visible||!ray.ray.intersectsBox(i.hit))continue
   const hit=ray.intersectObjects(i.alt?.visible?[i.alt]:i.asset?[i.asset]:i.nodes,true)[0]
   if(hit&&hit.distance<closest){closest=hit.distance;result=key}
  }
  return result
 }
 window.gallery={replace,pick,status:()=>Object.fromEntries(Object.entries(items).map(([k,i])=>[k,i.asset?'GLB':'placeholder']))}
 let ready=false
 const variants={}
 for(const [key,data] of Object.entries(embedded)){
  if(secondary[key])continue
  try{await replace(variants[key]||key,Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer,!!variants[key])}
  catch(err){notice.textContent+=key+" "+err.message}
 }
 await hang(root,items,embedded,wire)
 ready=true
 const btn=document.querySelector('#form')
 btn.hidden=!items.frame.asset||!items.core.asset
 items.frame.asset.visible=false
 btn.onclick=()=>{
  const show=!items.frame.asset.visible
  items.frame.asset.visible=show;items.core.asset.visible=!show
  btn.setAttribute('aria-pressed',show)
  btn.textContent=show?'查看灯彩':'查看骨架'
  refresh()
 }
 window.ondragover=e=>e.preventDefault()
 window.ondrop=async e=>{
  e.preventDefault()
  const log=[]
  for(const file of e.dataTransfer.files){
   try{if(!file.name.endsWith('.glb'))throw Error('需要 .glb')
    await replace(file.name.slice(0,-4),await file.arrayBuffer());log.push(file.name+' 已替换')
   }catch(err){log.push(err.message)}
  }
  notice.textContent=log.join(' · ');clearTimeout(notice.timer);notice.timer=setTimeout(()=>notice.textContent='',6000)
 }
}
