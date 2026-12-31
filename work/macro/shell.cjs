const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict')
process.chdir(path.resolve(__dirname,"../.."))
process.env.TMP=process.env.TEMP=process.env.TMPDIR=path.resolve('work')
const deps='D:/Codex/CITY IN A SUITCASE/node_modules'
const src=fs.readFileSync('museum.js','utf8')
const route=src.match(/const path=plan\.route[\s\S]*?(?=const angles=)/)[0]
require(deps+'/esbuild').buildSync({
 stdin:{resolveDir:process.cwd(),contents:`
 import * as T from 'three'
 import plan from './layout.json'
 import {build,vec} from './architecture.js'
 import {installChapter,sites} from './exhibits.js'
 import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
 import {MeshBVH} from 'D:/Codex/MeowGravity/original/node_modules/three-mesh-bvh/src/index.js'
 ${route}
 export {T,plan,sites,installChapter,spline,build,GLTFLoader,MeshBVH}`},
 bundle:true,platform:'node',define:{HAS_LANTERN:'false',PUBLIC_EDITION:'true',window:'globalThis'},alias:{three:deps+'/three','al-field-view':path.resolve(process.cwd(),'field-display.public.js'),'al-hands-film':path.resolve(process.cwd(),'hands-film.public.js')},
 outfile:'work/check-scene.cjs'
})
const {T,plan,sites,installChapter,spline,build,GLTFLoader,MeshBVH}=require('../check-scene.cjs')
const canvasContext=new Proxy({measureText:s=>({width:String(s).length*14})},{get:(t,k)=>k in t?t[k]:(()=>{}),set:(t,k,v)=>{t[k]=v;return true}})
global.document={createElement:()=>({width:1200,height:600,getContext:()=>canvasContext})}
globalThis.catalog=require('../../catalog.cjs').filter(r=>r.display!==false)
const xyz=v=>[v.x,-v.z,v.y]
async function geometry(){
 const assets={},scene=new T.Scene(),loader=new GLTFLoader()
 for(const key of ['rib','gallery','core','frame','bloom','caseR','rebuilt','lotusHero']){
  const b=fs.readFileSync((key==='gallery'?'assets/':'assets/macro/')+key+'.glb'),l=b.readUInt32LE(12)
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
  if(maxY<-.01)return // Floor slabs and threshold strips only
  const b=new T.Box3().setFromBufferAttribute(new T.BufferAttribute(data,3))
  meshes.push({name,center:xyz(b.getCenter(v)),count:data.length/9})
  triangles.push(data)
 }
 scene.traverseVisible(o=>{
  if(!o.isMesh||o.material.transparent||o.geometry.attributes._irr||o.userData.isLabel)return
  if(o.isInstancedMesh){
   const local=new T.Matrix4(),world=new T.Matrix4()
   for(let k=0;k<o.count;k++){
    o.getMatrixAt(k,local);world.multiplyMatrices(o.matrixWorld,local)
    addGeometry(o,world.clone(),(o.name||'instanced')+'#'+k)
   }
  }else addGeometry(o,o.matrixWorld,o.name||o.parent.name||o.geometry.type)
 })
 const stream=fs.openSync('work/macro/shell.bin','w')
 for(const a of triangles)fs.writeSync(stream,Buffer.from(a.buffer))
 fs.closeSync(stream)
 console.log(meshes.length)
}
geometry()


