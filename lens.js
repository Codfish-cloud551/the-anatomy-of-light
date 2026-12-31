import * as T from 'three'

// Resolve linear radiance and depth once. All taps are from this frame, including during scrubbing.
export function makeLens(renderer,camera,curve){
 const gl=renderer.getContext()
 if(!renderer.extensions.has('EXT_color_buffer_float')||
    !gl.getInternalformatParameter(gl.RENDERBUFFER,gl.R11F_G11F_B10F,gl.SAMPLES)?.includes(4))return null
 const film=new T.WebGLRenderTarget(1,1,{
   type:T.UnsignedInt101111Type,format:T.RGBFormat,samples:4,depthTexture:new T.DepthTexture(1,1),
   generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
 })
 const u={radiance:{value:film.texture},depthMap:{value:film.depthTexture},
   lensExposure:{value:1},pitch:{value:new T.Vector2()},focalPx:{value:1},
   clipRange:{value:new T.Vector2(camera.near,camera.far)}}
 const mat=new T.ShaderMaterial({
  uniforms:u,depthWrite:false,depthTest:false,toneMapped:false,
  vertexShader:`varying vec2 st;
    void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 st;
   uniform sampler2D radiance;
   uniform highp sampler2D depthMap;
   uniform vec2 pitch,clipRange;
   uniform float focalPx,lensExposure;
   float distanceAt(vec2 p){
    float d=texture2D(depthMap,p).r;
    return clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,d);
   }
   // Nearest continuous depth slope rejects the far side of silhouettes.
   float slope(float a,float b){return abs(a)<abs(b)?a:b;}
   float occlusion(float z){
    vec2 grad=vec2(slope(distanceAt(st+vec2(pitch.x,0.))-z,z-distanceAt(st-vec2(pitch.x,0.))),
                   slope(distanceAt(st+vec2(0.,pitch.y))-z,z-distanceAt(st-vec2(0.,pitch.y))));
    float px=z/focalPx;
    float radius=clamp(.44/px,4.,38.);
    vec2 dir=vec2(.866025,.5);
    float sum=0.;
    for(int i=0;i<12;i++){
     float f=(float(i)+.5)/12.;
     vec2 delta=round(dir*(1.4+radius*f*f));
     float dz=z-distanceAt(st+delta*pitch);
     float h=dz+dot(grad,delta);
     float dist2=dz*dz+dot(delta,delta)*px*px;
     float horizon=(h-.002)*inversesqrt(max(.000001,dist2*(1.+dot(grad,grad)/(px*px))));
     sum+=clamp(horizon-.07,0.,1.)*(1.-smoothstep(.012,.32,dist2));
     dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
    }
    return min(.59,sum*.135);
   }
   void main(){
    vec3 rgb=textureLod(radiance,st,0.).rgb;
    float shade=occlusion(distanceAt(st));
    vec3 nearLight=textureLod(radiance,st,2.3).rgb;
    vec3 farLight=textureLod(radiance,st,4.6).rgb;
    rgb*=1.-shade*(1.-.75*smoothstep(.24,1.,max(rgb.r,max(rgb.g,rgb.b))));
    rgb=mix(rgb,nearLight,.036)+.072*max(nearLight-.46,0.)+.118*max(farLight-.29,0.);
    gl_FragColor=vec4(rgb,1.);
    ${curve.replaceAll('toneMappingExposure','lensExposure')}
    #include <colorspace_fragment>
   }`
 })
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const quad=new T.Mesh(geo,mat)
 quad.frustumCulled=false
 return (scene,target)=>{
  const w=target?.width||gl.drawingBufferWidth,h=target?.height||gl.drawingBufferHeight
  film.setSize(w,h)
  u.pitch.value.set(1/w,1/h)
  u.focalPx.value=h*camera.projectionMatrix.elements[5]*.5
  u.lensExposure.value=renderer.toneMappingExposure
  renderer.setRenderTarget(film)
  renderer.render(scene,camera)
  renderer.setRenderTarget(target)
  const reset=renderer.info.autoReset
  renderer.info.autoReset=false
  renderer.render(quad,camera)
  renderer.info.autoReset=reset
 }
}
