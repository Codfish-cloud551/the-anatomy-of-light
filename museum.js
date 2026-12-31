import * as T from 'three'
import {makeLens} from './lens.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {collectDetail,sites,levels,chapter,release,loaded,read,groups} from './exhibits.js'
import {handsFilmState,setHandsFilmAction,setHandsFilmFrameCallback} from 'al-hands-film'
import {createElement,Play,Pause,Box,Flashlight,Sun,Moon,ZoomIn,ZoomOut,ArrowRight,BookOpen,Images,Network,Tags,Volume2,VolumeX} from 'lucide'
import {readers,rec} from './reader.js'
import plan from './layout.json'
import {build,vec} from './architecture.js'
import {getMaterials, prewarmMaterialsAsync} from './materials.js'
import './admission-ticket.js'
import {loadFieldArt,setFieldVisibility} from 'al-field-view'
const $=s=>document.querySelector(s),screen=$('canvas'),label=$('#current'),action=$('aside')
if(parent!==window)document.body.classList.add('in-iframe')
const scene=new T.Scene(),r=new T.WebGLRenderer({canvas:screen,antialias:true,alpha:false,powerPreference:'high-performance'})
r.outputColorSpace=T.SRGBColorSpace
r.toneMapping=T.NeutralToneMapping
// Continuous exposure between galleries and the dimmer lotus chamber.
const response=`
 {
  float gallery=smoothstep(1.0,1.04,toneMappingExposure);
  vec3 light=max(vec3(0.),gl_FragColor.rgb);
  float lum=dot(light,vec3(.2126,.7152,.0722));
  // Slightly cool the indirect light, retain the amber emission spectrum.
  light*=mix(vec3(.92,1.,1.13),vec3(1.),smoothstep(.015,.31,lum));
  float toe=.16+.84*lum/(.048+lum);
  light*=mix(1.08,1.46*toe,gallery);
  light*=mix(1.,.77,smoothstep(.39,1.28,lum)*gallery);
  vec3 high=max(light-.59,vec3(0.));
  gl_FragColor.rgb=min(light,vec3(.59))+high/(1.+high*2.44)+vec3(.0007,.0008,.001);
 }`
T.ShaderChunk.tonemapping_fragment=`#ifdef TONE_MAPPING
${response}
#endif`
// Keep light counts constant during room fades. Skip disabled lights before sampling shadows.
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace(
 /get(?:Point|Spot|Directional)LightInfo\( (\w+),[\s\S]*?RE_Direct\([^;]+;/g,
 (block,light)=>`if (any(notEqual(${light}.color, vec3(0.)))) {
   ${block.replace('RE_Direct(', 'if (directLight.visible) RE_Direct(')}
 }`)
r.toneMappingExposure=1.04
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true
const eye=new T.PerspectiveCamera(55,16/9,.063,106)
const renderLens=makeLens(r,eye,response)
const orth=new T.OrthographicCamera(-50,50,38,-38,.1,260)
const ambient=new T.HemisphereLight(0xfff5ea,0x8a8378,0.3)
ambient.position.set(0,40,0);ambient.visible=true
scene.add(ambient)
const lotusSun=new T.DirectionalLight(0xfffaf2,0),A_AMB_COLOR=new T.Color(0xfffcf7),A_AMB_GROUND=new T.Color(0xcac5be)
lotusSun.position.set(24.5-24,1.96+65,-15.4+24);lotusSun.target.position.set(24.5,1.96,-15.4)
lotusSun.castShadow=false;lotusSun.visible=true
scene.add(lotusSun,lotusSun.target)
window.__sceneHandle={scene,r,eye,getThree:()=>T}
const pmrem=new T.PMREMGenerator(r)
scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture
scene.environmentIntensity=.2
pmrem.dispose()
scene.background=new T.Color(0x171512)
const norm=T.MathUtils.clamp,rad=T.MathUtils.degToRad,smooth=T.MathUtils.smoothstep
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const path=plan.route,stops=[1,6,14,21,28,35]
const stopH={1:1.68,6:1.70,14:2.04,21:1.74,28:1.72,35:1.72},heights=path.map((_,i)=>stopH[i]??1.70)
const spline=new T.CatmullRomCurve3(path.map(([x,y],i)=>vec(x,y,heights[i])))
const angles=[-3, -8.5767, -16, -12, -4, 0, 0, 20, 48, 80, 112, 138, 155, 167, 177.3974, 168, 145, 118, 88.0, 56.0, 24.0, -4.9981, -14, -18, -14, -7, 0, 0, -0.8882, -1, -2, -8, -28, -62, -96, -127.9422, -141, -154, -166, -174, -180, -180, -180]
const pitch=[4, 5.92294737834835, 7, 6, 6, 6.9, 7.742736667637976, 4, 4, 3, 2, 1.5, 0, -1, -1.2486026257071252, 2, 4, 6, 8, 9, 8, 5.9522404998975915, 8, 8, 6, 4, 3, 3, 2.5740466204453862, 3, 4, 5, 6, 6, 5, 4.433075636442289, 5, 5, 5, 6, 8, 10, 11.9]
const focal=[23, 21, 21, 20, 21, 20, 18, 18, 17.5, 16.5, 15.5, 15, 14.6, 14.2, 17.5, 18, 19, 19, 18, 17, 16, 14, 17, 18, 18, 20, 20, 20, 19, 19, 19, 19, 19, 19, 18, 18, 19, 19, 19, 18, 17, 16, 15]
const SHOT_VIEW={0:{target:[-.72,-22.3,2.32],mm:21},1:{target:[0,.4,3.25],mm:18},2:{target:[13.4,-27.4,1.5],mm:14},3:{target:[32.78,-10.41,3.2],mm:14},4:{target:[37.5,11.0,2.2],mm:14},5:{target:[24.5,15.4,2.3],mm:18}}
stops.forEach((si,j)=>{
 const e=spline.points[si],t=vec(...SHOT_VIEW[j].target),F=t.clone().sub(e).normalize()
 let a=-180/Math.PI*Math.atan2(-F.x,-F.z)
 while(a-angles[si]>180)a-=360;while(a-angles[si]<-180)a+=360
 angles[si]=a;pitch[si]=180/Math.PI*Math.asin(F.y);focal[si]=SHOT_VIEW[j].mm
})
const curve=a=>new T.CatmullRomCurve3(a.map((v,i)=>new T.Vector3(i,v,0)),false,'catmullrom',.35)
const turn=curve(angles),tilt=curve(pitch),lens=curve(focal)
// 05 final selected lotus soft-light fixed camera FOV helper (continuous walk uses P7 spline everywhere so no boundary camera pop).
// A baseline 05 stop ritual pose (matches A lightUp non-fixed pose at stop 35); used ONLY inside the lotus lighting ritual.
const A05_HEIGHTS=[1.68,1.73,1.75,1.79,2.27,3.34,3.68,3.12,2.52,2.14],A05_ANGLES=[-5,-9,-22,-21,-3,0,0,1,25,111,157,177,179,162,174,171,128,94,85,61,22,0,-25,-28,-18,-9,0,0,-2,3,7,-9,-63,-85,-104,-128,-156,-196,-228,-263,-247,-185,-180],A05_PITCH=[3,5,9,8,4,0,-2.6,0,0,3,4,2,2,3,2,1,2,3,4,5,4,3,5,5,5,4,2,2,3,5,3,3,2,3,4,3.13,4,5,4,4,4,3,2],A05_FOCAL=[23,24,21,20,21,20,19.2,19,18,17,19,22,22,21,23,22,19,21,21,19,18,13.95,17,19,20,21,22,23,22,22,22,22,20,21,19,18,18,18,18,18,19,21,22]
const splineA05Ritual=new T.CatmullRomCurve3(path.map(([x,y],i)=>vec(x,y,A05_HEIGHTS[i]??(i>18&&i<25?2.16:1.84))))
const turnA05Ritual=curve(A05_ANGLES),tiltA05Ritual=curve(A05_PITCH),lensA05Ritual=curve(A05_FOCAL)
function ritual05Pose(){
 const u=35/(path.length-1),aspect=screen.width/Math.max(1,screen.height)
 const pos=splineA05Ritual.getPoint(u),pitch=tiltA05Ritual.getPoint(u).y,ang=turnA05Ritual.getPoint(u).y,mm=lensA05Ritual.getPoint(u).y
 const quat=new T.Quaternion().setFromEuler(new T.Euler(rad(pitch),-rad(ang),0,'YXZ'))
 const fov=aspect<1?(function(mm){field(mm);return eye.fov})(mm):360/Math.PI*Math.atan(18/mm/aspect)
 return {pos,quat,fov}
}
function fieldA05(mm){
 eye.aspect=screen.width/screen.height
 if(eye.aspect<1){field(mm);return}
 eye.fov=360/Math.PI*Math.atan(18/mm/eye.aspect)
 eye.updateProjectionMatrix()
}
const t=[0]
for(let i=1;i<path.length;i++)t.push(t[i-1]+spline.points[i].distanceTo(spline.points[i-1])+Math.abs(angles[i]-angles[i-1])*.046+(stops.includes(i)?1.8:0))
const times=t.map(x=>x/t.at(-1))
const span=f=>{const i=norm(times.findIndex(v=>v>=f)-1,0,path.length-2);return i+(f-times[i])/(times[i+1]-times[i])}
// Compile for linear offscreen output when the optical pass is active.
const warmTarget=renderLens?new T.WebGLRenderTarget(1,1):null
// Compile real geometry, including the screen's video material, against the lens target.
async function compileMaterialsAsync(root){
 const previous=r.getRenderTarget()
 let ready
 try{
  if(warmTarget&&!iso)r.setRenderTarget(warmTarget)
  ready=r.compileAsync(root,eye,scene)
 }finally{r.setRenderTarget(previous)}
 await ready
}
const roots=new Map(),pending=new Map(),visited=new Set()
// Static exhibit bounds. Hysteresis prevents toggling at the screen-error threshold.
const details=[]
let distantShadows=false
function updateDetail(moving){
 const focal=.5*r.domElement.height*eye.projectionMatrix.elements[5]
 let distant=false
 for(const {node,full,low,bounds,error} of details){
  const distance=eye.position.distanceTo(bounds.center)-bounds.radius
  const alreadyLow=node.geometry===low
  const limit=Math.max(4.5,3*bounds.radius,error*focal/.42)
  const useLow=moving && distance>limit*(alreadyLow ? 1 : 1.18)
  node.geometry=useLow?low:full
  distant ||= useLow
 }
 if(!moving && distantShadows)r.shadowMap.needsUpdate=true
 if(r.shadowMap.needsUpdate)distantShadows=distant
}
let innerCoreLights=[]
function prepare(k){
 if(pending.has(k))return pending.get(k)
 const group=new T.Group();roots.set(k,group);group.visible=false
 const p=chapter(k,group).then(()=>{
  // Lights must live on scene root (always visible) so hiding a chapter group never changes shader light counts.
  const ls=[];group.traverse(o=>{if(o.isLight)ls.push(o)})
  for(const l of ls)scene.attach(l)
  if(k===1&&group.userData.innerLights)innerCoreLights=group.userData.innerLights
  scene.add(group)
  collectDetail(group,details)
  labelsDirty=true
  resolvedSet.add(k)
  r.shadowMap.needsUpdate=true;lastVisKey=''
  return group
 })
 pending.set(k,p)
 return p
}
let pieces,progress=0,playing=false,raf=0,walkScale=1,fixedScale=1,active=-2,iso=false,stage=-1,torch=false,aim=null,lookX=0,lookY=0
let angle=0,elev=.04,close=false,cLit=false,ignition=0,animation,finish,stamp=0,playToken=0,lastVisKey='',lastCellKey='',labelsDirty=true,labelList=[],highCellItems=[]
let torchDismiss=false,flashCur=0,flashRaf=0,formRaf=0,reportStage=null
const orb={ready:false,dist:4.95,c:new T.Vector3(),tween:0}
const roomCellMap=[[0,1,'v0'],[0,1,2],[1,2,3],[2,3,4],[3,4,5],[4,5,'vx']]
function cellAtPos(x,z){const px=x,py=-z;for(let i=0;i<plan.rooms.length;i++){const [a,b,c,d]=plan.rooms[i].box;if(px>=a-.35&&px<=c+.35&&py>=b-.35&&py<=d+.35)return i}return (px<0||py<-30)?'v0':'vx'}
const buttons=$('#chapter'),endBox=$('#end')
const icon=(el,s)=>el.replaceChildren(createElement(s))
function playback(running){
 const changed=playing!==running
 playing=running
 if(changed){
  size()
  if(!running&&!iso)paint(lastFixed)
 }
 document.body.toggleAttribute('data-moving',playing)
 const el=$('#play'),name=playing?'暂停行进':reducedMotion.matches?'下一章':'沿动线行进'
 el.title=name;el.setAttribute('aria-label',name)
 el.replaceChildren(createElement(playing?Pause:Play),Object.assign(document.createElement('span'),{textContent:name}))
}
const pause=()=>{cancelAnimationFrame(raf);playToken++;playback(false)}
function play(){
 if(playing)return pause()
 if(reducedMotion.matches){jump(Math.max(0,active)+1<6?Math.max(0,active)+1:0);return}
 if(progress>=1||iso)progress=0
 stopEffects();stage=-1;lookX=lookY=0;playback(true)
 const tok=++playToken
 let last=0,carry=0
 // Synchronous rAF body: r.render runs inside the rAF turn before compositor commit (never deferred by await microtasks).
 const step=now=>{
  if(!playing||tok!==playToken)return
  // Spread brief timing spikes across frames. Never jump forward after a hidden tab.
  const elapsed=last?Math.max(0,now-last):0
  last=now
  if(elapsed>180)carry=0
  const budget=Math.min(50,elapsed)+carry
  const stepMs=Math.min(34,budget*.55)
  carry=Math.min(42,budget-stepMs)
  const dt=stepMs*.001
  progress=norm(progress+dt/94,0,1)
  const k=span(progress),ci=[5,12,18,27,33].filter(n=>k>=n).length
  if(!chapterKeys(ci).every(key=>resolvedSet.has(key)))ensure(ci)
  if(active!==ci){if(ci!==5){stopEffects();ignition=0}status(ci)}
  paint(-1)
  if(!playing||tok!==playToken)return
  if(progress>=1||active===5&&span(progress)>=35&&!ignition){pause();if(progress<1)seek(times[35],5);return}
  raf=requestAnimationFrame(step)
 }
 raf=requestAnimationFrame(step)
}
const mapState=()=>({current:plan.rooms[[5,12,18,27,33].filter(k=>span(progress)>=k).length].id,visited:[...visited],progress,stops:stops.map(i=>times[i]),position:[eye.position.x,-eye.position.z,eye.position.y],rooms:plan.rooms,doors:plan.doors,route:plan.route})
window.exhibitionMap={getState:mapState,go:id=>jump(plan.rooms.findIndex(r=>r.id===id))}
const trace=spline.getPoints(420).map(p=>[p.x,-p.z])
const {open,close:hidePlan}=readers({pause,play,jump,state:()=>({...mapState(),trace}),group:()=>roots.get(3)})
const pins=$('#pins'),pinPoints=[['core',.7,-2.3,3.85],['rib',-6.1,1.62,5.3],['bloom',4.65,1.82,5.05],['caseR',3.82,-3.72,1.48]]
function locate(){
 if(active!==1||playing)return
 const {width,height,top}=screen.getBoundingClientRect()
 const portrait=document.body.classList.contains('portrait-render')
 const minX=34,maxX=width-34,minY=top+(portrait?112:108),maxY=innerHeight-(portrait?172:122),hb=document.querySelector('header')?.getBoundingClientRect().bottom||(portrait?56:60),railY=Math.max(hb+16,Math.min(Math.round(hb+24),minY-28))
 const placed=[],railLeft=[],railRight=[]
 pinPoints.forEach(([,x,y,z],i)=>{
  const el=pins.children[i];if(!el)return
  const wp=vec(x,y,z),camP=wp.clone().applyMatrix4(eye.matrixWorldInverse)
  if(camP.z>-.8||camP.z<-42){el.hidden=true;return}
  const p=wp.clone().project(eye)
  el.hidden=false
  const onScreen=p.z>0&&p.z<1&&Math.abs(p.x)<=.88&&Math.abs(p.y)<=.76
  el.dataset.edge=onScreen?'0':'1'
  if(!onScreen){el.dataset.dir=p.x<0?'-1':'1';(p.x<0?railLeft:railRight).push(el);return}
  el.dataset.dir='0'
  placed.push({el,u:norm((p.x+1)*width/2,minX,maxX),v:norm((1-p.y)*height/2+top,minY,maxY)})
 })
 for(let it=0;it<14;it++){
  for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++){
   const a=placed[i],b=placed[j],dx=b.u-a.u,dy=b.v-a.v,ox=34-Math.abs(dx),oy=34-Math.abs(dy)
   if(ox>0&&oy>0){
    if(ox<oy){const s=ox/2+.5;a.u-=s;b.u+=s}else{const s=oy/2+.5;a.v-=s;b.v+=s}
    a.u=norm(a.u,minX,maxX);b.u=norm(b.u,minX,maxX);a.v=norm(a.v,minY,maxY);b.v=norm(b.v,minY,maxY)
   }
  }
 }
 placed.forEach(({el,u,v})=>{el.style.left=u+'px';el.style.top=v+'px'})
 const rail=railLeft.concat(railRight),n=rail.length
 if(n){
  const spanW=Math.min(width-80,n*58),slotW=spanW/n,startX=width/2-spanW/2+slotW/2
  rail.forEach((el,k)=>{el.style.left=norm(startX+k*slotW,26,width-26)+'px';el.style.top=railY+'px'})
 }
}
function status(i){
 active=i
 setFieldVisibility(i>=0)
 screen.classList.toggle('master',i===1)
 action.classList.toggle('form',i===3)
 if(i>=0)visited.add(plan.rooms[i].id)
 label.replaceChildren()
 if(i<0)label.textContent='全馆导览'
 else{label.append(document.createTextNode(plan.rooms[i].id+'　'+plan.rooms[i].name));const en=document.createElement('span');en.className='en';en.textContent='  /  '+plan.rooms[i].en;label.append(en)}
 Array.from(buttons.children).forEach((n,j)=>{n.setAttribute('aria-pressed',i===j);n.dataset.visited=visited.has(plan.rooms[j].id)})
 pins.replaceChildren()
 if(i===1)pinPoints.forEach(([id],j)=>{
  const b=document.createElement('button');b.textContent='0'+(j+1);b.title=rec(id).zh;b.dataset.pin=id
  b.setAttribute('aria-label',b.title);b.onclick=()=>open(id);pins.append(b)
 })
 tools()
 window.dispatchEvent(new CustomEvent('al:visit',{detail:mapState()}))
}
function tools(){
 const prevFocusText=document.activeElement&&document.activeElement.parentElement===action?document.activeElement.textContent.trim():''
 action.replaceChildren()
 function button(name,cb,ico,selected){
  const b=document.createElement('button');if(ico)b.append(createElement(ico))
  if(selected!==undefined)b.setAttribute('aria-pressed',selected)
  b.append(name);b.onclick=()=>{pause();cb()};action.append(b);return b
 }
 $('#intro')?.remove()
 if(active===0){
  if(!torch){
   const intro=document.createElement('div');intro.id='intro'
   intro.innerHTML='<b>00　 /　 BEFORE LIGHT</b><span class="intro-body"></span>'
   intro.querySelector('.intro-body').textContent=rec('intro').body
   intro.title=rec('intro').body
   $('#ui').append(intro)
  }
  button(torch?'关闭手电':'打开手电',()=>{torch=!torch;torchDismiss=!torch;aim=null;tools();paint()},Flashlight,torch)
  button('进入主厅',()=>jump(1),ArrowRight)
 }
 if(active===1)button(pins.hidden?'显示展签':'隐藏展签',()=>{pins.hidden=!pins.hidden;tools()},Tags)
 function entry(id,label,ico){if(rec(id))button(label||rec(id).zh,()=>open(id),ico)}
 if(active===2){
  entry(rec('time')?'time':'labor',null,BookOpen)
  entry('voice','口述史摘要')
  if(rec('film'))entry('film','影院看片',Play)
  const fs=handsFilmState()
  if(fs.available){
   button(fs.playing?'暂停放映':'继续放映',()=>{setHandsFilmAction('toggle');tools()},fs.playing?Pause:Play,fs.playing)
   button(fs.sound?'关闭访谈原声':'开启访谈原声',()=>{setHandsFilmAction('sound');tools()},fs.sound?Volume2:VolumeX,fs.sound)
  }
  if(rec('C02'))button('比较案例',()=>open('C02'),BookOpen)
 }
 if(active===3){
  button('结构观察',()=>open('observe'),Box)
  if(rec('field'))button('实物图录',()=>open('album'),Images)
  else entry('form','观察笔记',BookOpen)
  ;['全景','A 裸骨','B 覆纸',HAS_LANTERN?'C 成灯':'C 成灯 · 占位'].forEach((v,j)=>button(v,()=>{
   stage=j-1;lookX=lookY=0;progress=times[21]
   if(stage<0){close=false;angle=0;elev=.06;orb.ready=false;tools();paint(3)}
   else{close=false;angle=0;elev=.06;tools();animateOrbit()}
  },null,stage===j-1))
  if(stage>=0)button(close?'全貌':'细节',()=>{close=!close;elev=.06;tools();animateOrbit()},close?ZoomOut:ZoomIn)
  if(stage===2)button(cLit?'熄灭':'点亮',()=>{cLit=!cLit;tools();animateForm()},cLit?Moon:Sun)
 }
 if(active===4){entry('field','田野档案 001',Images);entry('network',null,Network)}
 if(active===5)button(ignition?'熄灭':'点亮一盏灯',lightUp,ignition?Moon:Sun)
 action.scrollLeft=0
 if(prevFocusText){const nb=[...action.children].find(b=>b.textContent.trim()===prevFocusText);if(nb)nb.focus({preventScroll:true})}
}
function animateOrbit(){
 cancelAnimationFrame(orb.tween)
 if(stage<0){orb.ready=false;paint(3);return}
 const [sx,sy,sz]=sites[stage],toC=vec(sx,sy,sz-.28),toAngle=angle,toElev=elev,toDist=close?3.85:4.95
 if(!orb.ready||reducedMotion.matches){
  orb.c.copy(toC);orb.dist=toDist;orb.ready=true;paint();return
 }
 const from={angle,elev,dist:orb.dist,c:orb.c.clone()}
 let dA=toAngle-from.angle
 while(dA>Math.PI)dA-=Math.PI*2;while(dA<-Math.PI)dA+=Math.PI*2
 const start=performance.now(),dur=460
 const step=now=>{
  const u=norm((now-start)/dur,0,1),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2
  angle=from.angle+dA*e;elev=from.elev+(toElev-from.elev)*e;orb.dist=from.dist+(toDist-from.dist)*e
  orb.c.lerpVectors(from.c,toC,e)
  paint()
  if(u<1)orb.tween=requestAnimationFrame(step)
 }
 orb.tween=requestAnimationFrame(step)
}
function animateForm(){
 cancelAnimationFrame(formRaf)
 const from=levels.form.value,to=cLit?1:0
 if(reducedMotion.matches||from===to){levels.form.value=to;paint();return}
 const start=performance.now(),dur=680
 const step=now=>{
  const u=norm((now-start)/dur,0,1),e=u*u*(3-2*u)
  levels.form.value=from+(to-from)*e
  paint()
  if(u<1)formRaf=requestAnimationFrame(step)
 }
 formRaf=requestAnimationFrame(step)
}
function stopEffects(){
 cancelAnimationFrame(animation);cancelAnimationFrame(orb.tween);cancelAnimationFrame(formRaf);clearTimeout(finish);endBox.hidden=true
 const fw=$('#farewell');if(fw)fw.hidden=true
}
function lightUp(){
 stopEffects()
 const rp=ritual05Pose()
 if(ignition){ignition=0;tools();paint(5,null,rp);return}
 // 05 lighting ritual: 0.7s smooth settle to A 05 stop ritual pose if needed, then exact E10 real05 pose held for 5.4s illumination.
 const fromPos=eye.position.clone(),fromQuat=eye.quaternion.clone(),fromFov=eye.fov
 const settleMs=fromPos.distanceTo(rp.pos)<.015?0:700
 const start=performance.now();let litStart=0
 ignition=.001;tools()
 const tick=t=>{
  if(settleMs>0&&t-start<settleMs){
   const u=smooth((t-start)/settleMs,0,1),q=new T.Quaternion().slerpQuaternions(fromQuat,rp.quat,u)
   paint(5,null,{pos:fromPos.clone().lerp(rp.pos,u),quat:q,fov:fromFov+(rp.fov-fromFov)*u})
   animation=requestAnimationFrame(tick);return
  }
  if(!litStart){litStart=t;ignition=0}
  ignition=smooth((t-litStart)/5400,0,1)
  paint(5,null,rp)
  if(ignition<1)animation=requestAnimationFrame(tick)
  else finish=setTimeout(()=>{endBox.hidden=false},2600)
 }
 animation=requestAnimationFrame(tick)
}
const chapterKeys=i=>i<0?[0,1,3,5]:i===0?[0,...(span(progress)>1.6?[1]:[])]:i===1?[0,1]:i===2?[1,3]:i===3?[3]:i===4?[3,5]:[5]
const resolvedSet=new Set()
let fieldReady=false
async function ensure(i){
 const keys=chapterKeys(i)
 if(keys.every(k=>resolvedSet.has(k))&&(i!==4||fieldReady||PUBLIC_EDITION))return true
 keys.forEach(prepare)
 const id=++stamp
 await Promise.all([...keys.map(k=>pending.get(k)),...(i===4?[loadFieldArt().then(()=>{fieldReady=true})]:[])])
 return id===stamp
}
function field(mm){
 const w=screen.clientWidth||innerWidth,h=screen.clientHeight||innerHeight
 eye.aspect=w/Math.max(1,h)
 const portrait=eye.aspect<.85
 if(portrait){
  // Portrait: single smooth L8 soft asymptote on vertical tangent derived from horizontal target -> hFOV ~50deg instead of squeezed 42deg
  const rawT=(18/Math.max(1,mm))/eye.aspect*.82,capT=Math.tan(rad(45.5))
  const tanT=rawT/Math.pow(1+Math.pow(rawT/capT,8),1/8)
  eye.fov=2*180/Math.PI*Math.atan(tanT)
  eye.updateProjectionMatrix();return
 }
 // C-infinity soft-min caps (L8 smooth norm): near-identity below knee, smooth asymptote at hFOV 90deg (desktop) / 64deg (portrait), vFOV 66deg / 80deg. No hard plateau or slope break.
 const capH=portrait?Math.tan(rad(32)):1
 const tanH=(raw=>raw/Math.pow(1+Math.pow(raw/capH,8),1/8))(18/Math.max(1,mm))
 const capV=Math.tan(rad(portrait?40:33))
 const rawV=tanH/eye.aspect
 const tanV=rawV/Math.pow(1+Math.pow(rawV/capV,8),1/8)
 eye.fov=2*180/Math.PI*Math.atan(tanV)
 eye.updateProjectionMatrix()
}
const guide=new T.Group()
function registerGuide(){
 guide.visible=false;scene.add(guide)
 const road=new T.CatmullRomCurve3(path.map(([x,y])=>vec(x,y,.09)))
 const red=new T.MeshBasicMaterial({color:0xa22f1b})
 guide.add(new T.Mesh(new T.TubeGeometry(road,490,.082,6,false),red))
 const tags=[[-1.3,-27.3],[2.5,8.6],[15.3,-24.9],[34,-10.5],[41.9,10.3],[25.1,9.5]]
 for(const [i,room] of plan.rooms.entries()){
  const c=document.createElement('canvas');c.width=520;c.height=142
  const g=c.getContext('2d')
  g.font='600 78px Arial, Microsoft YaHei'
  const title=room.id+'  '+room.name
  const width=g.measureText(title).width
  g.fillStyle='#f9f7f1';g.fillRect((520-width)/2-25,9,width+50,123)
  g.fillStyle='#802817';g.textAlign='center';g.textBaseline='middle';g.fillText(title,260,77)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const s=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}))
  s.scale.set(7,1.91,1);s.position.copy(vec(...tags[i],2.65));s.renderOrder=10;guide.add(s)
  const marker=new T.Mesh(new T.CylinderGeometry(.31,.31,.06,20),red)
  marker.position.copy(vec(...path[stops[i]],.13));guide.add(marker)
 }
}
function cut(enable){
 if(iso===enable)return
 iso=enable
 guide.visible=enable
 pieces.roof.visible=pieces.signs.visible=pieces.tracks.visible=!enable
 // Cutaway architecture walls above 2.55m without touching shared PBR materials permanently.
 pieces.high.traverse(n=>{
  if(!n.isMesh)return
  if(enable){
   if(!n.userData.fullMat){n.userData.fullMat=n.material;const cm=n.material.clone();cm.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),2.55)];cm.clipShadows=true;cm.side=T.DoubleSide;n.material=cm}
  }else if(n.userData.fullMat){
   if(n.material!==n.userData.fullMat)n.material.dispose()
   n.material=n.userData.fullMat;delete n.userData.fullMat
  }
 })
 const g=roots.get(1)
 if(g)g.traverse(o=>{
  if(!o.isMesh)return
  if(enable){
   if(/^(Room_Return|Room003)$/.test(o.name))o.userData.hideForAxon=true,o.visible=false
  }else if(o.userData.hideForAxon){o.visible=true;delete o.userData.hideForAxon}
 })
 r.localClippingEnabled=enable;r.shadowMap.needsUpdate=true;lastVisKey='';lastCellKey=''
 if(enable)for(const it of highCellItems)it.o.visible=true
}
function axon(){
 scene.background.set(0xeeeae2)
 pause();cut(true);status(-1);levels.focus.value=-1
 roots.get(3)?.children.forEach(o=>o.visible=true)
 for(const [k,g] of roots)g.visible=true
 ambient.intensity=1.6;ambient.color.setHex(0xfff8ee);scene.environmentIntensity=.5
 pieces.flash.intensity=0;flashCur=0;pieces.light.intensity=0;levels.lotus.value=0;levels.floorRefl.value=0;pieces.skyDir.intensity=1.6
 pieces.key01.intensity=0
 pieces.pool.forEach(p=>p.light.intensity=0)
 innerCoreLights.forEach(p=>p.intensity=0)
 const center=vec(17.5,-2.5,1.4)
 orth.position.copy(center).add(new T.Vector3(61,105,88))
 orth.lookAt(center);orth.updateMatrixWorld()
 const aspect=screen.width/screen.height
 let u=0,v=0
 for(const room of plan.rooms)for(const x of [room.box[0],room.box[2]])for(const y of [room.box[1],room.box[3]])for(const z of [0,5]){
  const p=vec(x,y,z).applyMatrix4(orth.matrixWorldInverse);u=Math.max(u,Math.abs(p.x));v=Math.max(v,Math.abs(p.y))
 }
 const h=Math.max(u/aspect,v)*1.065
 Object.assign(orth,{left:-h*aspect,right:h*aspect,top:h,bottom:-h})
 orth.updateProjectionMatrix()
 r.shadowMap.needsUpdate=true
 r.render(scene,orth)
}
const WARM_AMB=new T.Color(0xf5f3ef),COOL_AMB=new T.Color(0xdce6f2),GROUND_DARK=new T.Color(0xa8a399),GROUND_LIGHT=new T.Color(0xd6d2ca)
function allowedCells(){
 const k=span(progress),ri=norm([5,12,18,27,33].filter(b=>k>=b).length,0,5)
 if(iso)return {key:'iso',set:null,ri}
 return {key:String(ri),set:new Set(roomCellMap[ri]),ri}
}
function updateLabels(ac){
 const ex=eye.position
 for(const it of labelList){
  const o=it.o,p=o.position,dx=ex.x-p.x,dy=ex.y-p.y,dz=ex.z-p.z
  const cellOk=!ac.set||ac.set.has(it.cid)
  const facing=dx*(o.userData.nx||0)+dz*(o.userData.nz||0)>0
  const near=dx*dx+dy*dy+dz*dz<34*34
  const v=cellOk&&facing&&near
  if(o.visible!==v)o.visible=v
 }
}
const WARM_AMB2=new T.Color(0xffd9b0)
let lastFixed=-1
function paint(fixed=-1,target=null,overrideCam=null){
 if(iso)return axon()
 if(!target&&!overrideCam)lastFixed=fixed
 scene.background.setHex(0x171512)
 const k=span(progress),u=k/(path.length-1)
 if(fixed===5){
  const [at,tg,mm]=plan.shots[5]
  eye.position.copy(vec(...at));eye.lookAt(vec(...tg));fieldA05(mm)
 }else if(fixed>=0){
  const si=stops[fixed]
  eye.position.copy(spline.getPoint(si/(path.length-1)))
  eye.rotation.set(rad(pitch[si]+lookY),-rad(angles[si]+lookX),0,'YXZ')
  field(focal[si])
 }else{
  eye.position.copy(spline.getPoint(u))
  eye.rotation.set(rad(tilt.getPoint(u).y+lookY),-rad(turn.getPoint(u).y+lookX),0,'YXZ')
  field(lens.getPoint(u).y)
 }
 if(active===3&&stage>=0){
  if(!orb.ready){const [x,y,z]=sites[stage];orb.c.copy(vec(x,y,z-.28));orb.dist=close?3.85:4.95;orb.ready=true}
  const d=orb.dist,ca=angle,ce=elev
  eye.position.set(orb.c.x+Math.sin(ca)*d*Math.cos(ce),orb.c.y+d*Math.sin(ce),orb.c.z+Math.cos(ca)*d*Math.cos(ce))
  eye.lookAt(orb.c);field(close?22:17.5)
 }
 if(overrideCam){eye.position.copy(overrideCam.pos);eye.quaternion.copy(overrideCam.quat);eye.updateMatrixWorld();if(overrideCam.fov){eye.fov=overrideCam.fov;eye.updateProjectionMatrix()}}
 eye.updateMatrixWorld()
 flashUpdate(k)
 const bounds=[5,12,18,27,33],half=1.4
 const s=bounds.map(b=>smooth(k,b-half,b+half))
 const w=[1-s[0],s[0]*(1-s[1]),s[1]*(1-s[2]),s[2]*(1-s[3]),s[3]*(1-s[4]),s[4]]
 const end=smooth(k,32.6,35.0),lotus=ignition*end
 levels.lotus.value=lotus
 const focus=levels.focus.value=active===3?stage:-1
 pieces.cords.forEach(o=>{o.visible=true})
 const g3=roots.get(3)
 if(g3){g3.userData.focusStage=active===3?stage:-1;g3.children.forEach(o=>{o.visible=true})}

 const hemiW=[.21,.48,.245,.45*(1-.63*levels.form.value),.56,.62]
 ambient.intensity=hemiW.reduce((a,v,i)=>a+w[i]*v,0)*(1-.42*lotus*w[5])+lotus*.08*w[5]
 const cool=norm(w[5]*(1-lotus)+w[0]*.8+w[1]*.68+w[2]*.52+w[3]*.85+w[4]*.58,0,1)
 ambient.color.copy(WARM_AMB).lerp(COOL_AMB,cool).lerp(WARM_AMB2,lotus*.25)
 ambient.groundColor.copy(GROUND_DARK).lerp(GROUND_LIGHT,w[5]*(1-lotus))
 const envW=[.05,.32,.12,.38,.35,.3]
 scene.environmentIntensity=envW.reduce((a,v,i)=>a+w[i]*v,0)+lotus*.1
 const key01W=smooth(k,1.2,5.6)*(1-s[1])
 pieces.key01.intensity=pieces.key01.userData.base*key01W
 levels.floorRefl.value=key01W
 const coolFade=Math.pow(Math.max(0,1-lotus*1.35),2)
 for(const P of pieces.pool){
  const L=P.light
  L.position.set(0,0,0);L.target.position.set(0,0,0);L.color.setRGB(0,0,0)
  let ang=0,pen=0,inten=0
  for(let j=0;j<6;j++){
   const wj=w[j],pr=P.presets[j]
   if(wj<=0)continue
   L.position.addScaledVector(pr.pos,wj);L.target.position.addScaledVector(pr.tgt,wj)
   L.color.r+=pr.col.r*wj;L.color.g+=pr.col.g*wj;L.color.b+=pr.col.b*wj
   ang+=pr.angle*wj;pen+=pr.pen*wj;inten+=pr.base*wj*(pr.cool?coolFade:1)
  }
  L.angle=ang;L.penumbra=pen;L.intensity=inten
 }
 pieces.skyDir.intensity=3.65*w[3]*(1-.43*levels.form.value)
 innerCoreLights.forEach(p=>p.intensity=(p.userData.baseIntensity||10)*key01W)
 const w5=w[5],endA=smooth(k,32.2,34.7),openA=smooth(k,2.1,5.55),hallA=1-smooth(k,11.2,13)+smooth(k,16,18.65)
 if(w5>.001){
  levels.lotus.value=lotus*(1-w5)+ignition*endA*w5
  const ambA=(.087+openA*(.36+.65*hallA))*(1-.806*endA)+ignition*endA*.23
  ambient.intensity=ambient.intensity*(1-w5)+ambA*w5
  ambient.color.lerp(A_AMB_COLOR,w5);ambient.groundColor.lerp(A_AMB_GROUND,w5)
  scene.environmentIntensity*=1-w5
 }
 lotusSun.intensity=w5*(.045+openA*(.49+1.5*hallA))*(1-.845*endA)
 for(const P of pieces.pool)P.light.intensity*=1-w5
 pieces.light.intensity=w5*ignition*endA*5.5
 pieces.veil.visible=false

 const ac=allowedCells()
 if(ac.key!==lastCellKey){
  const cidRoom={0:0,1:1,3:3,5:5}
  for(const [k,g] of roots){
   const cid=cidRoom[k]
   if(cid!==undefined)g.visible=!ac.set||ac.set.has(cid)
  }
  for(const it of highCellItems)it.o.visible=!ac.set||ac.set.has(it.cid)
  lastCellKey=ac.key
 }
 const vKey=ac.key
 if(vKey!==lastVisKey){lastVisKey=vKey;r.shadowMap.needsUpdate=true}
 if(labelsDirty){
  labelList=[]
  scene.traverse(o=>{if(o.isMesh&&o.userData.isLabel)labelList.push({o,cid:cellAtPos(o.position.x,o.position.z)})})
  labelsDirty=false
 }
 updateLabels(ac)
 updateDetail(playing && !iso && !target && fixed<0)
 $('#scrub').value=Math.round(progress*10000)
 if(target)r.setRenderTarget(target)
 const prevExp=r.toneMappingExposure
 r.toneMappingExposure=fixed===5?1:1.04-.04*w5
 if(renderLens)renderLens(scene,target)
 else r.render(scene,eye)
 r.toneMappingExposure=prevExp
 if(target)r.setRenderTarget(null)
 locate()
}
function flashUpdate(k){
 const {flash}=pieces
 flash.angle=.31;flash.penumbra=.85
 const F=eye.getWorldDirection(new T.Vector3())
 flash.position.copy(eye.position).add(new T.Vector3(0,-.1,0))
 flash.target.position.copy(flash.position).addScaledVector(F,8)
 const targetI=torch?Math.max(0,1-smooth(k,1.85,3.33))*124:0
 flashCur+=(targetI-flashCur)*.55
 if(Math.abs(targetI-flashCur)<.4)flashCur=targetI
 flash.intensity=flashCur
 if(Math.abs(targetI-flashCur)>=.4&&!flashRaf){
  flashRaf=requestAnimationFrame(()=>{flashRaf=0;if(!iso&&pieces)paint()})
 }
}
async function seek(f,fixed=-1){
 if(iso)cut(false)
 progress=norm(f,0,1)
 const k=span(progress),i=[5,12,18,27,33].filter(n=>k>=n).length
 if(!await ensure(i))return
 if(active!==i){if(i!==5){stopEffects();ignition=0};status(i)}
 paint(fixed)
}
function reset(){
 hidePlan()
 pause();stopEffects();stage=-1;angle=lookX=lookY=ignition=levels.form.value=0
 close=cLit=torch=torchDismiss=false;elev=.06;aim=null;active=-2;orb.ready=false
}
async function jump(i){
 if(i<0)return
 reset()
 await seek(times[stops[i]],i)
}
async function shot(key){
 reset()
 if(key==='axon'){await ensure(-1);cut(true);await compileMaterialsAsync(scene);return axon()}
 const i={entry:0,torch:0,threshold:0,master:1,hands:2,form:3,a:3,b:3,c:3,glow:3,detail:3,archive:4,dark:5,ignition:5,lit:5}[key]
 torch=key==='torch'
 ignition=key==='lit'?1:key==='ignition'?.47:0
 if(key==='glow'){levels.form.value=1;cLit=true;key='c'}
 if(['a','b','c','detail'].includes(key)){
  stage=key==='detail'?1:['a','b','c'].indexOf(key)
  close=key==='detail';angle=close?-.13:0
 }
 if(key==='threshold')return seek(times[4])
 await seek(times[stops[i]],i)
}
async function frame(mode,t){
 if(!t)reset()
 if(mode==='walk')stage=-1
 if(mode==='walk'){
  torch=t>.016&&t<.1
  ignition=smooth(t,.815,.877)
  await seek(t)
  return
 }
 if(mode==='light'){
  ignition=smooth(t,3/16,8.4/16)
  await seek(times[35],5)
  return ignition===0?'01    暗场':ignition<1?'02    点亮':'03    光'
 }
 stage=t<.115?-1:t<.305?0:t<.59?1:2
 close=t>=.415&&t<.535
 angle=.58*Math.sin((t-.115)*7)
 elev=.16*Math.sin(t*10)
 levels.form.value=smooth(t,.7,.785)*(1-smooth(t,.91,.99));cLit=levels.form.value>.5
 await seek(times[21],3)
 return stage<0?'03    形    /    形态对照':stage===0?'A    裸竹骨架':stage===1?(close?'B    竹篾与纸面':'B    局部覆纸'):'C    完整覆纸   /   点亮与熄灭'
}
function size(){
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),portrait=h/w>1.07
 document.body.classList.toggle('portrait-render',portrait)
 const dpr=Math.min(window.devicePixelRatio||1,1.5)*(playing?walkScale:fixedScale)
 let bw=Math.round(w*dpr),bh=Math.round(h*dpr)
 const cap=playing?Math.max(480000,Math.min(1440*900,720000*16/Math.max(10,window.__renderScaleInfo?.gpuMsAtFull||16))):2560*1440
 if(bw*bh>cap){const s=Math.sqrt(cap/(bw*bh));bw=Math.round(bw*s);bh=Math.round(bh*s)}
 if(screen.width!==bw||screen.height!==bh)r.setSize(bw,bh,false)
 screen.style.width=w+'px';screen.style.height=h+'px';screen.style.top='0px';screen.style.transform='none';screen.style.clipPath='none'
}
async function calibrateRenderScale(){
 await prepare(1) // measure REAL full 01 hall incl. V2Fun lanterns, glowing cinnabar paper and bamboo shadows
 const savedProgress=progress
 progress=times[6]
 const rt=new T.WebGLRenderTarget(1440,900,{depthBuffer:true}),pxBuf=new Uint8Array(4)
 const samples=[]
 r.shadowMap.needsUpdate=true
 for(let i=0;i<4;i++){
  const t0=performance.now()
  paint(1,rt)
  r.readRenderTargetPixels(rt,0,0,1,1,pxBuf)
  if(i>0)samples.push(performance.now()-t0)
 }
 r.setRenderTarget(null)
 rt.dispose()
 progress=savedProgress
 r.shadowMap.needsUpdate=true
 lastCellKey='' 
 const avg=samples.reduce((a,b)=>a+b,0)/Math.max(1,samples.length)
 let sc=1.0
 const cw=screen.clientWidth||innerWidth, ch=screen.clientHeight||innerHeight
 const pxRatio=(cw*ch)/(1440*900) // screen CSS pixel area relative to fixed 1440x900 calibration render target
 const estMs=avg*pxRatio
 if(estMs>24.0)sc=Math.max(.65,Math.min(1,Math.sqrt(24.0/estMs)))
 walkScale=Math.max(.65,Math.min(1,Math.floor(sc*20)/20))
 fixedScale=Math.min(1,Math.max(walkScale,Math.sqrt(52/Math.max(1,estMs))))
 window.__renderScaleInfo={gpuMsAtFull:+avg.toFixed(2),estimatedScreenMsAtFull:+estMs.toFixed(2),pxRatio:+pxRatio.toFixed(3),walkScale,fixedScale:fixedScale,dprCap:1.5}
 size();paint()
}
async function start(){
 const t0=performance.now(),marks={t0}
 reportStage?.('正在布置展陈空间…',.2)
 await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))
 size();pieces=build(scene,{});pieces.veil.visible=false
 highCellItems=[];pieces.high.traverse(o=>{if(o.isMesh&&o.userData.fieldFrame===undefined&&o.userData.cellId!==undefined)highCellItems.push({o,cid:o.userData.cellId})})
 marks.build=+(performance.now()-t0).toFixed(1)
 reportStage?.('正在装裱灯光与序厅展件…',.5)
 // Decode the remaining exhibits while the entrance and its materials are prepared.
 const photos=PUBLIC_EDITION?Promise.resolve():loadFieldArt().then(()=>{fieldReady=true}).catch(()=>{})
 await Promise.all([prepare(0),prepare(1),prepare(3),prepare(5),photos])
 await compileMaterialsAsync(scene)
 marks.archCompile=+(performance.now()-t0).toFixed(1)
 registerGuide()
 for(const [i,b] of plan.rooms.entries()){
  const el=document.createElement('button')
  el.innerHTML='<b>'+b.id+'</b>'+b.name
  el.onclick=()=>{el.classList.add('pending');Promise.resolve(jump(i)).finally(()=>el.classList.remove('pending'))}
  buttons.append(el)
 }
 playback(false);$('#play').onclick=play
 reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches&&playing)pause();playback(false)})
 const scrub=f=>{hidePlan();pause();stopEffects();stage=-1;orb.ready=false;lookX=lookY=0;active=-2;seek(f)}
 $('#scrub').oninput=e=>scrub(e.target.value/10000)
 let down
 screen.addEventListener('touchmove',e=>e.preventDefault(),{passive:false})
 screen.onpointerdown=e=>{
  if(iso)return
  pause()
  down=[e.clientX,e.clientY,lookX,lookY,angle,elev]
  try{screen.setPointerCapture(e.pointerId)}catch{}
  if(active===0&&!torch&&!torchDismiss){torch=true;tools()}
  if(stage>=0)cancelAnimationFrame(orb.tween)
  paint()
 }
 let dragFrame=0
 screen.onpointermove=e=>{
  if(iso||!down)return
  const dx=down[0]-e.clientX,dy=e.clientY-down[1]
  if(stage>=0){angle=down[4]+dx*.008;elev=norm(down[5]+dy*.006,-.28,.46)}
  else{lookX=down[2]+dx*.13;lookY=norm(down[3]+dy*.12,-46,50)}
  if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;if(down&&!iso)paint()})
 }
 screen.onpointerup=screen.onpointercancel=()=>{
  if(dragFrame){cancelAnimationFrame(dragFrame);dragFrame=0;if(!iso)paint()}
  down=null
 }
 screen.onwheel=e=>scrub(progress+Math.sign(e.deltaY)*.006)
 onkeydown=e=>{if(!farewell.hidden&&e.key==='Escape'){e.preventDefault();closeFarewell();return}if($('dialog').open||e.target.matches('button,input,a'))return
  if(e.key===' '){e.preventDefault();play()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')scrub(progress+(e.key==='ArrowRight'?.005:-.005))}
 onresize=()=>{size();if(!iso)paint();else axon()}

 const farewell=document.createElement('section')
 farewell.id='farewell';farewell.hidden=true;farewell.setAttribute('aria-label','展览结束')
 farewell.innerHTML=`<div class="fw-card"><small>光的骨骼　·　THE ANATOMY OF LIGHT</small><h2>是什么支撑了一盏灯，<br>又是什么支撑了一项非遗？</h2><p class="fw-sub">秦淮灯彩制作技艺的影像化转化　/　物质骨骼 · 技艺骨骼 · 社会骨骼</p><button class="fw-close" data-fw="close" aria-label="关闭谢幕铭牌" title="关闭">×</button><div class="fw-actions"><button data-fw="ticket">参观纪念票</button><button data-fw="again">重新参观</button><button data-fw="sources">来源与展签</button><button data-fw="hall" class="fw-hall">${parent!==window?'返回博物馆大厅':'返回个人博物馆'}</button></div></div>`
 if(!PUBLIC_EDITION && !EMBED_EDITION){
  const team=document.createElement('div')
  team.className='fw-team'
  team.innerHTML='<strong>创作团队</strong><span>匿名成员</span><span>匿名成员</span><span>匿名成员</span><span>匿名成员</span><span>匿名成员</span><span>匿名成员</span><span>匿名成员</span>'
  farewell.querySelector('.fw-actions').before(team)
 }
 document.body.append(farewell)
 const goHall=()=>{
  stopEffects()
  if(parent!==window)parent.postMessage('exhibition:hall','*')
  else location.href=museumHomeUrl()
 }
 const closeFarewell=()=>{farewell.hidden=true;if(progress>=.999)endBox.hidden=false}
 farewell.querySelectorAll('[data-fw]').forEach(b=>{
  b.onclick=()=>{
   const k=b.dataset.fw
   if(k==='close')closeFarewell()
   else if(k==='ticket')open('ticket')
   else if(k==='again'){farewell.hidden=true;jump(0)}
   else if(k==='sources'){closeFarewell();open('sources')}
   else if(k==='hall')goHall()
  }
 })
 $('#leave').onclick=()=>{stopEffects();endBox.hidden=true;seek(1).then(()=>{if(progress>=.999)farewell.hidden=false})}
 $('#continue').onclick=()=>open('guide')
 $('#repeat').onclick=lightUp
 $('#hall').textContent=parent!==window?'返回博物馆大厅':'返回个人博物馆'
 $('#hall').onclick=goHall
 if(parent!==window)$('#leave').hidden=true

 reportStage?.('正在准备动线和灯光…',.82)
 // Upload static maps before they first enter the camera frustum.
 const maps=new Set()
 scene.traverse(o=>{
  if(!o.isMesh)return
  for(const mat of [o.material].flat()){
   for(const t of Object.values(mat)){
    if(t?.isTexture && !t.isVideoTexture && !t.isRenderTargetTexture && t.image?.width)maps.add(t)
   }
  }
 })
 let start=performance.now()
 for(const t of maps){
  r.initTexture(t)
  if(performance.now()-start>2){
   await new Promise(resolve=>setTimeout(resolve,16))
   start=performance.now()
  }
 }
 reportStage?.('正在点亮序厅…',.94)
 await calibrateRenderScale()
 await jump(0)
 marks.jump0=+(performance.now()-t0).toFixed(1);marks.end=marks.jump0;window.__startMs=marks
 window.__warmDone=true
 $('#loading')?.remove()
}
function museumHomeUrl(){
 const u=new URL(location.href),parts=u.pathname.split('/'),mi=parts.lastIndexOf('museum')
 if(mi>=0){parts.splice(mi+1);parts.push('VISITOR.html')}
 else{if(parts.at(-1)?.endsWith('.html'))parts.pop();if(parts.at(-1)==='public')parts.pop();parts.push('museum','VISITOR.html')}
 u.pathname=parts.join('/');u.search='?to=hall';u.hash=''
 return u.href
}
let worldPromise
const enterWorld=()=>worldPromise??(worldPromise=start())
function makeSerial(){
 return Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase()
}
let prewarmedRib=false, prewarmedMain=false, prewarmedTex=false, ticketDragging=false
function prewarmRib(){
 if(prewarmedRib)return
 prewarmedRib=true
 read('rib').catch(()=>{})
}
function prewarmMain(){
 if(prewarmedMain)return
 prewarmedMain=true
 for(const k of [...new Set(groups[1])])read(k).catch(()=>{})
}
function prewarmTextures(){
 if(prewarmedTex)return
 prewarmedTex=true
 prewarmMaterialsAsync(levels,()=>ticketDragging).catch(()=>{})
}
async function admission(){
 const gate=$('#admission'),ui=$('#ui')
 gate.hidden=false;ui.inert=true
 gate.addEventListener('pointerdown',()=>{ticketDragging=true},{capture:true,passive:true})
  window.addEventListener('pointerup',()=>{ticketDragging=false;setTimeout(()=>{if(!ticketDragging){prewarmRib();prewarmMain()}},1100)},{capture:true,passive:true})
  window.addEventListener('pointercancel',()=>{ticketDragging=false},{capture:true,passive:true})
  const warmTick=()=>{
   if(closed||prewarmedTex)return
   if(ticketDragging){setTimeout(warmTick,120);return}
   prewarmTextures()
  }
  setTimeout(warmTick,90)
 const serial=makeSerial()
 await new Promise((resolve,reject)=>{
  let closed=false,cleanup
  const finish=()=>{
   if(closed)return
   closed=true
   prewarmRib();prewarmMain()
   prewarmTextures()
   reportStage=(txt,f)=>cleanup?.stage?.(txt,f)
   reportStage('正在确认入场…',.12)
   const tk=gate.querySelector('#take');if(tk){tk.disabled=true;tk.textContent='正在布置展厅…'}
   const om=gate.querySelector('.omit');if(om)om.disabled=true
   enterWorld().then(()=>{
    reportStage?.('入场',1);reportStage=null
    cleanup?.();gate.hidden=true;gate.replaceChildren();ui.inert=false;document.body.classList.remove('admission-pending')
    if(parent!==window)parent.postMessage({type:'exhibition:admitted',serial,id:'anatomy-of-light-02'},'*')
    resolve()
   },reject)
  }
  cleanup=window.courseTicket(gate,{id:'anatomy-of-light-02',title:'光的骨骼',english:'THE ANATOMY OF LIGHT',code:'AL',ink:'#A6221B',team:'七人策展小组',serial},matchMedia('(prefers-reduced-motion: reduce)').matches,finish)
  gate.querySelector('.omit').onclick=finish
  const cancel=gate.querySelector('.cancel')
  if(parent!==window){cancel.textContent='← 返回博物馆';cancel.onclick=()=>parent.postMessage('exhibition:hall','*')}
  else{cancel.textContent='阅读来源与展签';cancel.onclick=()=>window.open('Reading.html','_blank','noopener')}
  gate.querySelector('#take')?.focus({preventScroll:true})
 })
}
window.addEventListener('message',ev=>{if(parent!==window&&ev.source===parent&&ev.data==='al:dispose'){pause();stopEffects()}})
window.addEventListener('pagehide',()=>{pause();stopEffects()},{once:true})
const inspect={
 summary(){
  const tagOf=o=>{let p=o;while(p){if(p===pieces?.roof)return 'arch-roof';if(p===pieces?.high)return 'arch-high';if(p===pieces?.signs)return 'arch-signs';for(const [k,g] of roots)if(p===g)return 'group-'+k;if(p===guide)return 'guide';p=p.parent}return 'scene'}
  const mats={},lights=[],rootCounts={}
  let meshCount=0
  scene.traverse(o=>{
   if(o.isLight){const p=new T.Vector3();o.getWorldPosition(p);lights.push({type:o.type,name:o.name||'',color:'#'+o.color.getHexString(),intensity:+o.intensity.toFixed(3),visible:o.visible,parentTag:tagOf(o),pos:[p.x,p.y,p.z].map(v=>+v.toFixed(2))})}
   if(!o.isMesh)return
   meshCount++
   const m=Array.isArray(o.material)?o.material[0]:o.material
   const key=m?m.type:'none';mats[key]=(mats[key]||0)+1
   const t=tagOf(o);rootCounts[t]=(rootCounts[t]||0)+1
  })
  const box=(obj)=>{const b=new T.Box3().setFromObject(obj);return {min:[b.min.x,b.min.y,b.min.z].map(v=>+v.toFixed(2)),max:[b.max.x,b.max.y,b.max.z].map(v=>+v.toFixed(2))}}
  const roomMeshes=[]
  scene.traverse(o=>{if(o.isMesh&&/^(Room|Sign|Rig|Study)/.test(o.name)){let vis=o.visible,p=o.parent;while(p&&vis){vis=vis&&p.visible;p=p.parent}roomMeshes.push({name:o.name,vis,pos:o.position.toArray().map(v=>+v.toFixed(2)),scale:o.scale.toArray().map(v=>+v.toFixed(3)),bbox:box(o)})}})
  const cs=getComputedStyle(screen),rect=screen.getBoundingClientRect()
  return {active,progress:+progress.toFixed(4),iso,playing,stage,close,torch,ignition:+ignition.toFixed(3),levelForm:+levels.form.value.toFixed(3),levelLotus:+levels.lotus.value.toFixed(3),
   bg:'#'+scene.background.getHexString(),toneMapping:r.toneMapping,toneMappingExposure:r.toneMappingExposure,outputColorSpace:r.outputColorSpace,shadowType:r.shadowMap.type,envIntensity:scene.environmentIntensity,
   eye:{fov:+eye.fov.toFixed(2),aspect:+eye.aspect.toFixed(4),near:eye.near,far:eye.far,hFov:+(2*180/Math.PI*Math.atan(Math.tan(rad(eye.fov/2))*eye.aspect)).toFixed(2),pos:eye.position.toArray().map(v=>+v.toFixed(3)),dir:eye.getWorldDirection(new T.Vector3()).toArray().map(v=>+v.toFixed(3))},
   canvas:{buffer:[screen.width,screen.height],css:[+rect.width.toFixed(1),+rect.height.toFixed(1)],top:+rect.top.toFixed(1),clipPath:cs.clipPath,portrait:document.body.classList.contains('portrait-render')},
   meshCount,mats,lights,rootCounts,roomMeshes,loaded:loaded(),stats:tour.stats(),programs:r.info.programs?.length}
 },
 ray(points,opts={}){
  const rc=new T.Raycaster(),v=new T.Vector2()
  const visible=o=>{let p=o;while(p){if(!p.visible)return false;p=p.parent}return o.isMesh&&!o.userData.ignoreRay}
  const meshes=[];scene.traverse(o=>{if(visible(o))meshes.push(o)})
  return points.map(([u,vv])=>{
   v.set(u*2-1,1-vv*2)
   rc.setFromCamera(v,iso?orth:eye)
   const hits=rc.intersectObjects(meshes,false).filter(h=>{let p=h.object;while(p){if(!p.visible)return false;p=p.parent}return true})
   const info=h=>{const m=Array.isArray(h.object.material)?h.object.material[0]:h.object.material;let p=h.object,tag='scene';while(p){if(p===pieces?.roof){tag='arch-roof';break}if(p===pieces?.high){tag='arch-high';break}if(p===pieces?.signs){tag='arch-signs';break}let f=false;for(const [k,g] of roots)if(p===g){tag='group-'+k;f=true;break}if(f)break;p=p.parent}
    return {name:h.object.name||'(unnamed)',geo:h.object.geometry?.type||'',tag,dist:+h.distance.toFixed(4),pos:[h.point.x,h.point.y,h.point.z].map(x=>+x.toFixed(3)),normal:h.face?h.face.normal.toArray().map(x=>+x.toFixed(2)):null,matType:m?.type||'',color:m?.color?'#'+m.color.getHexString():'',hasMap:!!m?.map,roughness:m?.roughness,opacity:m?.opacity,transparent:!!m?.transparent}}
   const first=hits[0]?info(hits[0]):null
   let coplanar=null
   for(let i=1;i<Math.min(hits.length,6);i++){
    const a=hits[i-1],b=hits[i]
    if(b.distance-a.distance<.004&&a.face&&b.face){const na=a.face.normal.clone().transformDirection(hits[i-1].object.matrixWorld),nb=b.face.normal.clone().transformDirection(b.object.matrixWorld);if(Math.abs(na.dot(nb))>.97){coplanar={d1:info(a).name,d2:info(b).name,gap:+(b.distance-a.distance).toFixed(5),tag1:info(a).tag,tag2:info(b).tag};break}}
   }
   return {u,v:vv,first,hitCount:hits.length,coplanar,topHits:opts.full?hits.slice(0,5).map(info):undefined}
  })
 },
 overlaps(minOverlap=.25){
  const list=[];const tagOf=o=>{let p=o;while(p){if(p===pieces?.roof)return 'arch-roof';if(p===pieces?.high)return 'arch-high';if(p===pieces?.signs)return 'arch-signs';for(const [k,g] of roots)if(p===g)return 'group-'+k;p=p.parent}return 'scene'}
  scene.traverse(o=>{if(!o.isMesh||!o.visible)return;let p=o.parent,vis=true;while(p){if(!p.visible){vis=false;break}p=p.parent}if(!vis||o.userData.ignoreRay)return;const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3());if(Math.min(s.x,s.y,s.z)>.005&&s.length()>.7&&o.geometry.type!=='PlaneGeometry')list.push({name:o.name,tag:tagOf(o),b,vol:s.x*s.y*s.z})})
  const out=[]
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const a=list[i],b=list[j],bi=a.b.clone().intersect(b.b)
   if(bi.isEmpty())continue
   const s=bi.getSize(new T.Vector3()),iv=s.x*s.y*s.z
   if(iv>0.05&&(iv/a.vol>minOverlap||iv/b.vol>minOverlap))out.push({a:a.name,aTag:a.tag,b:b.name,bTag:b.tag,ratioA:+(iv/a.vol).toFixed(2),ratioB:+(iv/b.vol).toFixed(2),boxMin:[bi.min.x,bi.min.y,bi.min.z].map(v=>+v.toFixed(2)),boxSize:s.toArray().map(v=>+v.toFixed(2))})
  }
  return out
 },
 projectSphere(center,radius){
  const c=center.clone(),dir=new T.Vector3()
  let minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9
  for(let i=0;i<=24;i++){const th=Math.PI*i/24;for(let j=0;j<48;j++){const ph=2*Math.PI*j/48;dir.set(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph)).multiplyScalar(radius).add(c).project(eye);minX=Math.min(minX,dir.x);maxX=Math.max(maxX,dir.x);minY=Math.min(minY,dir.y);maxY=Math.max(maxY,dir.y)}}
  const w=(maxX-minX)/2*screen.clientWidth,h=(maxY-minY)/2*screen.clientHeight
  const c2=c.clone().project(eye)
  return {cx:+(+c2.x.toFixed(3)),cy:+c2.y.toFixed(3),w:+w.toFixed(2),h:+h.toFixed(2),aspectRatio:+(w/Math.max(h,.01)).toFixed(4)}
 },
 spherePlan(x,y,z,r){return this.projectSphere(vec(x,y,z),r)},
 state:()=>({pieces:{hasVeil:!!pieces?.veil,veilVisible:pieces?.veil?.visible,veilOpacity:pieces?.veil?.material?.opacity,mainFloorColor:pieces?.mainFloor?.material?.color?.getHexString(),lights:{ambient:ambient.intensity,sun:pieces?.skyDir?.intensity,flash:pieces?.flash?.intensity,lotus:pieces?.light?.intensity}}})
}
async function routeSeek(k){
 reset();stage=-1
 const kc=norm(k,0,path.length-1.001),i=Math.floor(kc),f=times[i]+(kc-i)*(times[i+1]-times[i])
 lookX=lookY=0
 return seek(f,-1)
}
window.tour={ready:admission(),frame,shot,loaded,jump,routeSeek,stats:()=>({...r.info.render,...r.info.memory}),setScale:s=>{fixedScale=s;size();if(pieces)paint(lastFixed)},admissionStatus:()=>({gateVisible:!$('#admission').hidden,admitted:document.body.classList.contains('admission-pending')===false}),inspect}
setHandsFilmFrameCallback(()=>{if(!playing&&active===2&&!iso&&!document.querySelector('dialog[open]'))paint(lastFixed)})
window.__handsFilm={state:handsFilmState,action:setHandsFilmAction}
window.addEventListener('al-hands-film-state',()=>{if(active===2&&!document.querySelector('dialog[open]'))tools()})
window.tour.ready.catch(e=>{const l=$('#loading');if(l)l.textContent=e.message;console.error(e)})
