const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict')
process.chdir(__dirname)
process.env.TMP=process.env.TEMP=process.env.TMPDIR=path.resolve('work')
const deps='D:/Codex/CITY IN A SUITCASE/node_modules'
const src=fs.readFileSync('museum.js','utf8')
const route=src.match(/const path=plan\.route[\s\S]*?(?=const angles=)/)[0]
require(deps+'/esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
 import * as T from 'three'
 import plan from './layout.json'
 import {build,vec} from './architecture.js'
 import {installChapter,sites} from './exhibits.js'
 import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
 import {MeshBVH} from 'D:/Codex/MeowGravity/original/node_modules/three-mesh-bvh/src/index.js'
 ${route}
 export {T,plan,sites,installChapter,spline,build,GLTFLoader,MeshBVH}`},
 bundle:true,platform:'node',define:{HAS_LANTERN:'false',PUBLIC_EDITION:'true',window:'globalThis'},alias:{three:deps+'/three','al-field-view':path.resolve(__dirname,'field-display.public.js'),'al-hands-film':path.resolve(__dirname,'hands-film.public.js')},
 outfile:'work/check-scene.cjs'
})
const {T,plan,sites,installChapter,spline,build,GLTFLoader,MeshBVH}=require('./work/check-scene.cjs')
const canvasContext=new Proxy({measureText:s=>({width:String(s).length*14})},{get:(t,k)=>k in t?t[k]:(()=>{}),set:(t,k,v)=>{t[k]=v;return true}})
global.document={createElement:()=>({width:1200,height:600,getContext:()=>canvasContext})}
globalThis.catalog=require('./catalog.cjs').filter(r=>r.display!==false)
const xyz=v=>[v.x,-v.z,v.y]
async function geometry(){
 const assets={},scene=new T.Scene(),loader=new GLTFLoader()
 for(const key of ['rib','gallery','core','frame','bloom','caseR','rebuilt','lotusHero']){
  const b=fs.readFileSync('assets/macro/'+key+'.glb'),l=b.readUInt32LE(12)
  const g=JSON.parse(b.subarray(20,20+l))
  delete g.images;delete g.textures;delete g.materials
  for(const m of g.meshes)for(const p of m.primitives)delete p.material
  Buffer.from(JSON.stringify(g).padEnd(l)).copy(b,20)
  assets[key]=(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')).scene
  assets[key].traverse(n=>{if(n.isMesh)n.material.map=new T.Texture()})
 }
 for(const k of ['room','floor','study','glass','bareGlass','coreColor','coreNormal'])assets[k]=new T.Texture()
 const pieces=build(scene,assets)
 pieces.veil.visible=false
 for(const i of [0,1,3,5])installChapter(i,assets,scene)
 scene.updateMatrixWorld()
 const meshes=[],triangles=[]
 function addGeometry(o,world,name){
  const g=o.geometry,p=g.attributes.position,idx=g.index
  const data=new Float32Array((idx?idx.count:p.count)*3),v=new T.Vector3()
  let minY=Infinity,maxY=-Infinity
  for(let i=0;i<data.length/3;i++){
   v.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(world)
   minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y)
   v.toArray(data,i*3)
  }
  if(maxY<=.01)return // Floor slabs and threshold strips only
  const b=new T.Box3().setFromBufferAttribute(new T.BufferAttribute(data,3))
  meshes.push({name,center:xyz(b.getCenter(v)),count:data.length/9})
  triangles.push(data)
 }
 scene.traverseVisible(o=>{
  if(!o.isMesh)return
  if(o.isInstancedMesh){
   const local=new T.Matrix4(),world=new T.Matrix4()
   for(let k=0;k<o.count;k++){
    o.getMatrixAt(k,local);world.multiplyMatrices(o.matrixWorld,local)
    addGeometry(o,world.clone(),(o.name||'instanced')+'#'+k)
   }
  }else addGeometry(o,o.matrixWorld,o.name||o.parent.name||o.geometry.type)
 })
 const geo=new T.BufferGeometry(),pos=new Float32Array(triangles.reduce((s,a)=>s+a.length,0))
 let n=0
 for(const a of triangles){pos.set(a,n);n+=a.length}
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 const tree=new MeshBVH(geo,{indirect:true})
 const object=index=>meshes.find(m=>(index-=m.count)<0)
 return {tree,object,meshes:meshes.length,triangles:n/9}
}
async function main(){
 const {tree,object,meshes,triangles}=await geometry()
 const N=(spline.points.length-1)*400,points=spline.getPoints(N)
 const report={unit:'m',coordinates:'x, plan y, height',meshes,triangles,samples:N+1,
  length:0,planLength:0,maxStep:0,eye:{distance:Infinity},body:{distance:Infinity},
  method:'Sampled camera center and vertical segment 0.02 to 1.90 m against triangle surfaces. Excludes floor slabs and threshold strips. Door passage sampled across 0.80 m jamb depth including 15 mm light recess.'}
 const line=new T.Line3(),ray=new T.Ray(),hit=new T.Vector3(),body=report.body
 ray.direction.set(0,1,0)
 for(const [i,p] of points.entries()){
  if(i){
   const q=points[i-1],d=p.distanceTo(q)
   report.length+=d;report.planLength+=Math.hypot(p.x-q.x,p.z-q.z)
   report.maxStep=Math.max(report.maxStep,d)
  }
  const near=tree.closestPointToPoint(p,{},0,report.eye.distance)
  if(near&&near.distance<report.eye.distance)
   report.eye={distance:near.distance,position:xyz(p),obstacle:object(near.faceIndex),point:xyz(near.point)}
  line.start.set(p.x,.02,p.z);line.end.set(p.x,1.90,p.z)
  ray.origin.copy(line.start)
  tree.shapecast({
   intersectsBounds:b=>b.max.x>=p.x-body.distance&&b.min.x<=p.x+body.distance&&
    b.max.z>=p.z-body.distance&&b.min.z<=p.z+body.distance&&
    b.max.y>=.02-body.distance&&b.min.y<=1.90+body.distance,
   intersectsTriangle:(t,id)=>{
    const through=ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&hit.y<=1.9
    const d=through?0:t.closestPointToSegment(line,hit)
    if(d<body.distance)Object.assign(body,{distance:d,position:xyz(p),obstacle:object(id),point:xyz(hit)})
    return body.distance===0
   }
  })
 }
 report.doors=plan.doors.map(({from,to,at,axis,width,height})=>{
  const along=axis==='x'?0:1,normal=1-along
  const around=points.map(xyz).filter(q=>Math.abs(q[along]-at[along])<=width&&Math.abs(q[normal]-at[normal])<1.5)
  const nearest=around.reduce((a,b)=>Math.abs(a[normal]-at[normal])<Math.abs(b[normal]-at[normal])?a:b)
  const aperture=around.filter(q=>Math.abs(q[normal]-at[normal])<=.4)
  const crossed=around.some(q=>q[normal]>at[normal])&&around.some(q=>q[normal]<at[normal])
  return {from,to,width,height,crossed,nearest,
   approachGap:Math.abs(nearest[normal]-at[normal]),
   minSide:aperture.length?width/2-Math.max(...aperture.map(q=>Math.abs(q[along]-at[along]))):null,
   minHead:aperture.length?Math.min(...aperture.map(q=>height-q[2]-(Math.abs(q[normal]-at[normal])<.0275?.015:0))):null}
 })
 report.orbits=sites.map(([x,y,z],j)=>{
  let distance=Infinity,position,obstacle,count=0
  for(const radius of [3.62,4.14])for(let i=0;i<180;i++)for(let h=0;h<=20;h++){
   const a=i*Math.PI/90,el=-.28+h*.74/20
   const p=new T.Vector3(x+radius*Math.sin(a)*Math.cos(el),z+radius*Math.sin(el),-y+radius*Math.cos(a)*Math.cos(el))
   const near=tree.closestPointToPoint(p,{},0,distance)
   if(near&&near.distance<distance){distance=near.distance;position=xyz(p);obstacle=object(near.faceIndex)}
   count++
  }
  return {state:'ABC'[j],count,distance,position,obstacle}
 })
 report.pass=report.orbits.every(o=>o.distance>.13)&&report.eye.distance>report.maxStep&&body.distance>report.maxStep&&
  report.doors.every(d=>d.crossed&&d.minSide>0&&d.minHead>0)
 fs.writeFileSync('work/path-plan.json', JSON.stringify(points.filter((_,i)=>i%20===0).map(p=>[p.x,-p.z])))
 const result=JSON.stringify(report,(k,v)=>typeof v==='number'?+v.toFixed(5):v,2)
 fs.writeFileSync('proof/clearance.json',result)
 console.log(result)
 assert(report.pass)
 assert(report.eye.distance>.4&&report.body.distance>.5,{eye:report.eye.distance,body:report.body.distance})
}
main().catch(e=>{console.error(e);process.exitCode=1})
