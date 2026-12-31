// Run before build.cjs when the installed lotus, its pose or emitter changes.
const fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const b=fs.readFileSync('assets/lotusHero.glb'),end=20+b.readUInt32LE(12)
const gltf=JSON.parse(b.subarray(20,end))
function read(id){
 const a=gltf.accessors[id],v=gltf.bufferViews[a.bufferView]
 const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
 assert(!v.byteStride&&!a.sparse)
 return new Type(b.buffer,b.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*({VEC3:3,VEC2:2,SCALAR:1}[a.type]))
}
const parts=gltf.nodes.filter(n=>n.mesh!=null).map(n=>{
 assert(!n.matrix&&!n.rotation&&!n.translation&&!n.scale,'Expected baked Y-up vertices')
 const [p]=gltf.meshes[n.mesh].primitives
 return {name:n.name,xyz:read(p.attributes.POSITION),uv:read(p.attributes.TEXCOORD_0),tri:read(p.indices)}
})
assert.equal(parts.length,24)
let min=Infinity,max=-Infinity,bottom=Infinity
for(const {xyz} of parts)for(let k=0;k<xyz.length;k+=3){
 min=Math.min(min,xyz[k]);max=Math.max(max,xyz[k]);bottom=Math.min(bottom,xyz[k+1])
}
const scale=7.16/(max-min),yaw=Math.atan2(5.9,-4.6)
const W=2048,H=W/2,transmit=new Float32Array(W*H).fill(1),cover=new Float32Array(W*H)
let hits=0
for(const {name,xyz,uv,tri} of parts){
 const X=[],Y=[],A=[],paper=name.startsWith('PAPER_')
 for(let i=0;i<xyz.length/3;i++){
  const x=xyz[3*i]*scale,z=xyz[3*i+2]*scale,h=(xyz[3*i+1]-bottom)*scale+.13-1.96
  X[i]=W*(.5+(Math.atan2(z,x)-yaw)/(2*Math.PI))-.5
  Y[i]=H*(.5+Math.atan2(h,Math.hypot(x,z))/Math.PI)-.5
  // A pale sheet transmits more than a dyed tip. Coefficients are art-directed.
  const t=(.992-uv[2*i+1])/.983
  const dye=Math.max(0,Math.min(1,(t-.73)/.22))
  A[i]=paper ? .138+.173*dye*dye*(3-2*dye) : name.startsWith('BIND') ? .31 : .52
 }
 // Unwrap each triangle locally across the horizontal repeat boundary.
 const wrap=d=>d-W*Math.round(d/W)
 for(let i=0;i<tri.length;i+=3){
  const a=tri[i],c=tri[i+1],d=tri[i+2],x=X[a],y=Y[a]
  const u=wrap(X[c]-x),v=Y[c]-y,s=wrap(X[d]-x),t=Y[d]-y
  const det=u*t-s*v
  if(Math.abs(det)<1e-10)continue
  const xmax=x+Math.max(0,u,s),ymax=y+Math.max(0,v,t)
  for(let j=Math.ceil(y+Math.min(0,v,t));j<=ymax;j++)
   for(let k=Math.ceil(x+Math.min(0,u,s));k<=xmax;k++){
    const p=((k-x)*t-(j-y)*s)/det,q=((j-y)*u-(k-x)*v)/det
    if(p<0||q<0||p+q>1)continue
    const index=j*W+(k&(W-1))
    cover[index]=Math.max(cover[index],A[a]*(1-p-q)+A[c]*p+A[d]*q)
   }
 }
 // Count one layer per mesh, including closed solids with two intersections.
 let area=0
 for(let j=0;j<cover.length;j++)if(cover[j]){transmit[j]*=1-cover[j];area++}
 assert(area>0,name)
 hits+=area
 cover.fill(0)
}
// Resolve 2x2 samples, then diffuse the projection across adjacent directions.
const w=W/2,h=H/2,map=new Float32Array(w*h),out=Buffer.alloc(w*h)
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const j=2*y*W+2*x
 map[y*w+x]=.144+.81*(transmit[j]+transmit[j+1]+transmit[j+W]+transmit[j+W+1])*.25
}
for(let pass=0;pass<3;pass++){
 for(let i=0;i<map.length;i++){
  const left=i%w?i-1:i+w-1,right=(i+1)%w?i+1:i-w+1
  cover[i]=.25*(map[left]+map[right]+2*map[i])
 }
 for(let i=0;i<map.length;i++){
  const above=i<w?i:i-w,below=i>=map.length-w?i:i+w
  map[i]=.25*(cover[above]+cover[below]+2*cover[i])
 }
}
for(let i=0;i<map.length;i++)out[i]=Math.round(map[i]*255)
fs.writeFileSync('textures/transmission.js','export default "'+out.toString('base64')+'"\n')
console.log({meshes:parts.length,triangles:parts.reduce((n,m)=>n+m.tri.length/3,0),scale,yaw,bottom,meanLayers:hits/(W*H),bytes:out.length})
