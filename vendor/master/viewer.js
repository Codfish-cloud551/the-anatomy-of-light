import {install} from '../slots.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const canvas=document.querySelector('canvas'),r=new T.WebGLRenderer({canvas,antialias:true}),s=new T.Scene(),cam=new T.PerspectiveCamera(55,16/9,.05,70)
const v=(x,y,z)=>new T.Vector3(x,z,-y)
import views from '../views.json'
const audit=__AUDIT__,base=views.A
const look=audit||'A'
const A=v(...base[0]),B=v(...views.B[0]),C=v(...base[1]),D=v(...views.B[1])
let u=0,goal=0,id
function pose(){
 cam.position.lerpVectors(A,B,u);cam.lookAt(C.clone().lerp(D,u))
 cam.fov=360/Math.PI*Math.atan(18/(base[2]+(views.B[2]-base[2])*u)*9/16)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
pose()
const proj=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
const lightState={value:1}
function baked(tex,layer){
 tex.colorSpace=T.SRGBColorSpace
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{proj:{value:proj},map:{value:tex},lit:lightState},
 vertexShader:`uniform mat4 proj;varying vec4 q;varying vec3 wp;
 void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;q=proj*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`uniform sampler2D map;uniform float lit;varying vec4 q;varying vec3 wp;
 void main(){vec2 uv=.5+.5*q.xy/q.w;gl_FragColor=texture2D(map,uv,${audit?'0.':'-.72+4.32*(1.-smoothstep(5.3,9.2,cameraPosition.z))'});
 #include <colorspace_fragment>
 }`})
}
function draw(){pose();r.render(s,cam)}
function size(moving=false){
 const w=Math.min(innerWidth,innerHeight*16/9)
 const ratio=Math.min(devicePixelRatio,(moving?1280:1920)/w,3)
 r.setDrawingBufferSize(w,w*9/16,ratio)
 Object.assign(canvas.style,{width:w+'px',height:w*9/16+'px'})
 draw()
}
async function init(){
 const [model,images,detail]=await Promise.all([new GLTFLoader().loadAsync('gallery.glb'),
  Promise.all(__LAYERS__.map(src=>new T.TextureLoader().loadAsync(src))),
  Promise.all(__DETAIL__.map(src=>new T.TextureLoader().loadAsync(src)))])
 detail.forEach((t,i)=>{t.flipY=false;if(!i)t.colorSpace=T.SRGBColorSpace})
 const [room,floor,study,unlit,bareRoom,bareStudy]=Array.from({length:6},(_,i)=>baked(images[audit?0:i],i))
 const floorMap=floor.uniforms.map.value,roomMap=room.uniforms.map.value,studyMap=study.uniforms.map.value
 const glassEnv=images.slice(-2)
 glassEnv.forEach(t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping})
 const wire=location.search.includes('wire')
 const lines=new T.MeshBasicMaterial({wireframe:true,color:0xffe0a6})
 model.scene.traverse(o=>{
 if(!o.isMesh)return
 const n=o.name
 if(wire){
 const copy=new T.Mesh(o.geometry,lines);copy.position.copy(o.position);copy.quaternion.copy(o.quaternion);copy.scale.copy(o.scale);copy.renderOrder=2;s.add(copy);o.userData.line=copy
 o.material=new T.MeshBasicMaterial({color:0x15181b,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,side:T.DoubleSide});return}
 if(n.startsWith('Room')||n.startsWith('Sign')||n.startsWith('Rig'))o.material=n.startsWith('Room_honed')?floor:room
 else if(n.startsWith('Glass')){
 o.material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,
 uniforms:{lit:lightState,env:{value:glassEnv[0]},bare:{value:glassEnv[1]}},
 vertexShader:`varying vec3 pos,n;
 void main(){vec4 w=modelMatrix*vec4(position,1.);pos=w.xyz;
 n=normalize(mat3(modelMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 pos,n;
 uniform sampler2D env,bare;
 uniform float lit;
 void main(){
 vec3 view=normalize(cameraPosition-pos),N=normalize(n);
 float f=.041+.959*pow(1.-clamp(dot(N,view),0.,1.),5.);
 vec3 ray=reflect(-view,N);
 vec2 uv=vec2(.5+atan(ray.x,-ray.z)*.159155,.5+asin(clamp(ray.y,-1.,1.))*.31831);
 vec3 reflection=mix(texture2D(bare,uv,1.4).rgb,texture2D(env,uv,1.4).rgb,lit);
 vec3 bevel=abs(abs(pos-vec3(3.82,1.359,3.32))-vec3(.525,.389,.525));
 float dist=min(bevel.x+bevel.y,min(bevel.x+bevel.z,bevel.y+bevel.z));
 float edge=1.-smoothstep(.003,.011,dist);
 vec3 c=mix(reflection*1.33+vec3(.008,.013,.014),vec3(.025,.035,.038),edge);
 float a=.056+f*1.14+.11*abs(N.x)+edge*.51;
 gl_FragColor=vec4(c,clamp(a,0.,.82));
 #include <colorspace_fragment>
 }`})
 const rim=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.05,.778,1.05)),new T.LineBasicMaterial({color:0x364343,transparent:true,opacity:.58}));rim.position.set(3.82,1.359,3.32);s.add(rim)
 }
 else o.material=study
 })
 s.background=new T.Color(wire?0x15181b:0x29282a)
 s.add(model.scene,new T.HemisphereLight(0xfff6ed,0xe0c6a6,{A:.64,B:.78,C:.48}[look]))
 const key=new T.DirectionalLight(0xffe7d0,look==='C'?2.48:2.04);key.position.set(-4,7,4);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-7,right:7,top:6,bottom:-7,near:.2,far:24});key.shadow.camera.updateProjectionMatrix()
 key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.009;key.shadow.bias=-.00024
 const rim=new T.DirectionalLight(0xffe8bf,look==='C'?2.79:2.22);rim.position.set(4,5,-4)
 const bulb=new T.PointLight(0xffc68c,look==='C'?10:7.2,5);bulb.position.set(.26,3.26,.72)
 const soft=new T.PointLight(0xffe6c3,4,6);soft.position.set(-.6,4.7,4.5)
 const display=new T.PointLight(0xffead3,2.35,5);display.position.set(4.48,5.65,-2.75)
 s.add(key,rim,bulb,soft,display)
 const fish=new T.PointLight(0xffe6c9,look==='C'?6:9,5);fish.position.set(-6.5,6.6,-.6);s.add(fish)
 r.shadowMap.enabled=!wire;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true
 await install(model.scene,cam,canvas,()=>{lightState.value=document.querySelector('#form').getAttribute('aria-pressed')==='true'?0:1;floor.uniforms.map.value=lightState.value?floorMap:unlit.uniforms.map.value;room.uniforms.map.value=lightState.value?roomMap:bareRoom.uniforms.map.value;study.uniforms.map.value=lightState.value?studyMap:bareStudy.uniforms.map.value;bulb.intensity=lightState.value*7.2;r.shadowMap.needsUpdate=true;draw()},__ASSETS__,wire?lines:null,detail)
 size();addEventListener('resize',()=>size())
 window.stats={...r.info.render,load:performance.now(),samples:[]}
 window.counts=()=>({...r.info.render})
 if(audit){window.move=()=>draw();return}
 document.querySelector('nav').hidden=false
 window.move=(end,instant=false)=>{
 cancelAnimationFrame(id);goal=end
 document.querySelectorAll('button:not(#form)').forEach((b,i)=>b.setAttribute('aria-pressed',i===goal))
 const start=performance.now(),from=u,frames=window.stats.samples=[]
 let prev=start
 function tick(t){
 const x=instant?1:Math.min(1,Math.max(0,(t-start)/2400))
 u=from+(end-from)*x*x*x*(10-15*x+6*x*x)
 if(x===0||x===1)size(x===0)
 else draw()
 if(t>prev)frames.push(t-prev);prev=t
 if(x<1)id=requestAnimationFrame(tick)
 }
 tick(start)
 }
 canvas.onclick=()=>move(1-goal)
 onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='Escape')move(0);if(e.key==='ArrowRight')move(1)}
}
init().catch(e=>{document.body.innerText=e.message;throw e})
