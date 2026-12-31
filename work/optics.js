import * as T from 'three'
import views from '../assets/views.json'
const v=(x,y,z)=>new T.Vector3(x,z,-y)
const audit='',look='A',base=views.A
const cam=new T.PerspectiveCamera(55,16/9,.05,70)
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

export function lightPaper(mesh,key,maps){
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
export function secondaryMaterial(source,key){
 const m=source.clone()
 m.roughness=.81
 if(key==='cane'){m.color.setRGB(.57,.59,.64);return m}
 m.color.setRGB(.48,.38,.32)
 m.emissive.setHex(key==='ivory'?0x85613c:0x702718)
 m.emissiveMap=m.map
 return m
}
// Analytic inner lining in the frame's local space. Only the paper writes depth.
export function lining(key){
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

export function mount(s,model,images,r){
 const wire=false,room=baked(images[0]),floor=baked(images[1]),study=baked(images[2]),glassEnv=images.slice(3)
 glassEnv.forEach(t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping})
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

 return key
}