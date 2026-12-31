import * as T from 'three'

import projection from './textures/transmission.js'
import plan from './layout.json'
export function prepareMask(){
 if(lotusMask.value)return
 const tex=new T.DataTexture(Uint8Array.from(atob(projection),x=>x.charCodeAt(0)),1024,512,T.RedFormat)
 tex.wrapS=T.RepeatWrapping;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 lotusMask.value=tex
}
export const lotusWidth=7.16, lotusBase=.13
export const lotusMask={value:null}

export function lightRoom({scene,levels,legacyMat}){
 prepareMask()
 const rad=T.MathUtils.degToRad,vec=(x,y,z)=>new T.Vector3(x,z,-y)
 const lining=legacyMat(144)
 lining.side=T.DoubleSide
 const revealMat=legacyMat(66)
 const drum=new T.Group();drum.name='lotusDrum05';scene.add(drum)
 for(const [start,end,base] of [[31,228,.03],[250,359,.03],[228,250,4.2],[359,391,4.8]]){
  const wall=new T.CylinderGeometry(9.9,9.9,12-base,Math.ceil(end-start),1,true,rad(90+start),rad(end-start))
  const m=new T.Mesh(wall,lining)
  m.position.copy(vec(24.5,15.4,(12+base)/2))
  m.castShadow=false;m.receiveShadow=false
  drum.add(m)
 }
 for(const [angle,x,y,h] of [[31,34.82,20.28,4.8],[359,34.82,15.72,4.8],[228,17.05,4.2,4.2],[250,20.95,4.2,4.2]]){
  const dx=x-24.5-9.9*Math.cos(rad(angle)),dy=y-15.4-9.9*Math.sin(rad(angle))
  const face=new T.Mesh(new T.BoxGeometry(Math.hypot(dx,dy),h,.067),revealMat)
  face.position.copy(vec(x-dx/2,y-dy/2,h/2))
  face.rotation.y=Math.atan2(dy,dx)
  face.castShadow=false;face.receiveShadow=false
  drum.add(face)
 }
 const floorDisc=new T.Mesh(new T.CircleGeometry(9.885,96),lining)
 floorDisc.rotation.x=-Math.PI/2
 floorDisc.position.copy(vec(24.5,15.4,.004))
 floorDisc.castShadow=false;floorDisc.receiveShadow=false
 drum.add(floorDisc)
 for(const [z,r,h,tone] of [[.043,1.075,.086,42],[.108,1.18,.044,66]]){
  const d=new T.Mesh(new T.CylinderGeometry(r,r,h,80),legacyMat(tone))
  d.position.copy(vec(24.5,15.4,z));d.castShadow=false;d.receiveShadow=false
  drum.add(d)
 }
 const r5=plan.rooms[5],w=2.87,h=w*.89
 const c=document.createElement('canvas');c.width=1200;c.height=Math.round(1200*h/w)
 const g=c.getContext('2d'),inkColor='#cdbfab'
 g.fillStyle=inkColor;g.textBaseline='middle'
 for(const [txt,size,left,top,weight=600] of [[r5.id,.4,.03,.26,800],[r5.name,.25,.04,.64],[r5.en,.066,.05,.916,700]]){
  g.font=weight+' '+Math.round(size*1200)+'px Arial, "Microsoft YaHei",sans-serif'
  g.fillText(txt,left*1200,top*c.height,(.994-left)*1200)
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const imat=new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.06,depthWrite:false})
 const ink=new T.Mesh(new T.PlaneGeometry(1,1),imat)
 const a=rad(153)
 ink.position.copy(vec(24.5+9.7*Math.cos(a),15.4+9.7*Math.sin(a),3.92))
 ink.rotation.y=a-Math.PI/2;ink.scale.set(w,h,1)
 ink.castShadow=false;ink.receiveShadow=false
 ink.onBeforeRender=()=>{imat.opacity=.32+.46*levels.lotus.value}
 drum.add(ink)
 const source=new T.PointLight(0xffbb7d,0,12,2)
 source.position.set(24.5,1.96,-15.4);source.castShadow=false;source.visible=true
 scene.add(source)
 return source
}

export const lightGLSL=`
 if(!isOrthographic){
 vec2 q=p-vec2(24.5,-15.4);
 float d=max(length(q),.001), h=y-1.96;
 float th=atan(q.y,q.x);
 float energy=ignition*smoothstep(.04,.96,ignition);
 vec2 dir=vec2(.5+th*.15915494,.5+atan(h,d)*.31830989);
 float farWall=(1.-smoothstep(.04,.12,abs(wn.y)))*smoothstep(7.,9.8,d);
 float tr=textureLod(lotusMask,dir,2.12+1.14*smoothstep(2.4,9.9,d)-.92*farWall).r;
 float incident=mix(.19-.08*farWall,.88+.08*farWall,smoothstep(.26,.96,tr));
 float path=exp(-abs(d-7.69)*1.2);
 vec3 stone=vec3(.88,.86,.81);
 vec3 lamp=vec3(1.,.43,.194);
 vec3 wrap=vec3(1.,.653,.39);
 float grazing=abs(dot(wn,normalize(vec3(q.x,h,q.y))));
 float wall=1.-smoothstep(.04,.12,abs(wn.y));
 if(wall>.5){
  vec2 st=vec2(th*9.9,y);
  grain=n(st*92.)*.15+n(st*26.)*.096+n(st*4.8)*.082+n(st*.8)*.126;
  vec2 gap=abs(fract(st/vec2(3.11018,3.5))-.5);
  joint=smoothstep(.495,.5,max(gap.x,gap.y));
 }
 L=L*.025+stone*(.004+.013*path*floorMask+.016*exp(-abs(y-3.7)*.41)*wall);
 float reach=1.-.74*smoothstep(4.5,11.8,y);
 L+=energy*lamp*(.05+1.64*incident*grazing)*7.1*reach/(8.+d*d+2.1*h*h);
 L+=energy*wrap*.019*exp(-abs(d-4.)*.39-abs(y-1.)*.5);
 if(floorMask>.5){
  vec3 v=normalize(cameraPosition-wp);
  vec2 slope=v.xz/max(.12,v.y);
  vec2 ref=q-slope*(1.25+grain*1.95);
  float glint=.51*pool(ref*.48)+.24*pool((ref-.86*slope)*.56)+.25*pool((ref+.57*slope)*.64);
  L+=wrap*(.012*pool(ref*.36)+energy*.286*glint*(.65+grain));
  L*=smoothstep(.75,2.6,d)*(.44+.56*smoothstep(1.,3.68,d));
  L*=.42+.58*smoothstep(.0,.53,abs(d-9.9));
 }
 if(d<1.19&&y<.2)L*=.027;
 L*=1.-.75*smoothstep(9.91,10.52,d);
 shade=mix(shade,1.,.2);
 }
`

// Project the existing lotus UVs onto a small directional transmission map once.
// Retain the most occluding sample along each ray, including ribs on both shells.
function transmissionMap(geo,image){
 const W=1024,H=W/2,S=1024
 const canvas=Object.assign(document.createElement('canvas'),{width:S,height:S})
 const ctx=canvas.getContext('2d')
 ctx.drawImage(image,0,0,S,S)
 const colors=ctx.getImageData(0,0,S,S).data
 const mask=new Uint8Array(W*H).fill(255)
 const {position:p,uv}=geo.attributes,t=geo.index.array
 if(!geo.boundingBox)geo.computeBoundingBox()
 const bounds=geo.boundingBox,c=bounds.getCenter(new T.Vector3())
 const k=lotusWidth/(bounds.max.x-bounds.min.x)
 const X=new Float32Array(p.count),Y=new Float32Array(p.count)
 for(let i=0;i<p.count;i++){
  // Original GLB node is rotated +90° around X.
  const x=(p.getX(i)-c.x)*k,z=(p.getY(i)-c.y)*k
  const y=(bounds.max.z-p.getZ(i))*k+lotusBase-1.96
  X[i]=W*(.5+Math.atan2(z,x)/(Math.PI*2))
  Y[i]=H*(.5+Math.atan2(y,Math.hypot(x,z))/Math.PI)
 }
 for(let i=0;i<t.length;i+=3){
  const a=t[i],b=t[i+1],c=t[i+2]
  const x=X[a],y=Y[a],u=uv.getX(a),v=uv.getY(a)
  const bx=X[b]-x-W*Math.round((X[b]-x)/W),by=Y[b]-y
  const cx=X[c]-x-W*Math.round((X[c]-x)/W),cy=Y[c]-y
  const inv=1/(bx*cy-cx*by)
  if(!Number.isFinite(inv))continue
  const xmax=x+Math.max(0,bx,cx),ymax=y+Math.max(0,by,cy)
  for(let j=Math.ceil(y+Math.min(0,by,cy));j<=ymax;j++)
   for(let r=Math.ceil(x+Math.min(0,bx,cx));r<=xmax;r++){
    const l=((r-x)*cy-(j-y)*cx)*inv,m=((j-y)*bx-(r-x)*by)*inv
    if(l<0||m<0||l+m>1)continue
    const U=Math.floor((u+(uv.getX(b)-u)*l+(uv.getX(c)-u)*m)*S)&(S-1)
    const V=Math.floor((v+(uv.getY(b)-v)*l+(uv.getY(c)-v)*m)*S)&(S-1)
    const transmission=colors[4*(V*S+U)+1]
    const index=j*W+(r&(W-1))
    mask[index]=Math.min(mask[index],transmission)
   }
 }
 const tex=new T.DataTexture(mask,W,H,T.RedFormat)
 tex.wrapS=T.RepeatWrapping;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}

export function lotusSurface(m,levels,geometry){
 if(!lotusMask.value&&m.map?.image)lotusMask.value=transmissionMap(geometry,m.map.image)
}
