import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {createElement,ZoomIn,ZoomOut,RotateCcw,Sun,Moon} from 'lucide'
import {dress} from './paper.js'

let sharedRenderer=null,sharedCanvas=null
export function observe(el,group){
 const root=document.createElement('div')
 root.className='al-observe'
 root.innerHTML=`<div class="obs-view">
   <canvas id="obsCanvas" tabindex="0" aria-label="球形灯彩，方向键旋转，加减键缩放，Home 键复位"></canvas>
   <div class="obs-tools">
    <button id="obsIn" title="放大"></button><button id="obsOut" title="缩小"></button><button id="obsReset" title="恢复视角"></button>
   </div>
  </div>
  <div class="obs-bar">
   <div class="obs-stages" role="group" aria-label="灯彩形态">
    <button data-obs="A"><b>A</b>裸骨架</button>
    <button data-obs="B"><b>B</b>局部覆面</button>
    <button data-obs="C"><b>C</b>完整覆面</button>
   </div>
   <button id="obsLight"></button>
  </div>`
 let canvas=root.querySelector('canvas')
 const light=root.querySelector('#obsLight'),buttons=[...root.querySelectorAll('[data-obs]')]
 if(!sharedRenderer){sharedCanvas=canvas;sharedRenderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})}
 else{canvas.replaceWith(sharedCanvas);canvas=sharedCanvas}
 const renderer=sharedRenderer
 el.replaceChildren(root)
 const camera=new T.PerspectiveCamera(30,1,.05,35)
 camera.position.set(7.05,1.1,2.3)
 const orbit=new OrbitControls(camera,canvas)
 orbit.enablePan=false
 orbit.minDistance=2.65
 orbit.maxDistance=10
 orbit.rotateSpeed=.64
 orbit.saveState()

 // The hall uses three copies of the same GLB. Keep just one local set of
 // materials and take each panel's visibility from the installed stages.
 const scene=new T.Scene(),model=group.children[2].clone(),power={value:0}
 model.position.set(0,0,0)
 model.visible=true
 dress(model,2,power)
 const key=new T.DirectionalLight(0xfff8ec,2.1),rim=new T.DirectionalLight(0xfff9ee,1.25)
 key.position.set(4,6,5)
 rim.position.set(-4,2,-2)
 scene.add(model,key,rim,new T.HemisphereLight(0xffffff,0xada69d,1.24))
 const draw=()=>renderer.render(scene,camera)
 const resize=()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI/12)/Math.min(1,w/h)))
  camera.updateProjectionMatrix()
  draw()
 }
 const sizes=new ResizeObserver(resize)
 sizes.observe(canvas)
 orbit.addEventListener('change',draw)
 function changeLight(on){
  power.value=on?1:0
  light.replaceChildren(createElement(on?Moon:Sun),on?'熄灭':'点亮')
  light.setAttribute('aria-pressed',on)
  root.classList.toggle('obs-lit',on)
  draw()
 }
 buttons.forEach((b,i)=>b.onclick=()=>{
  buttons.forEach(other=>other.setAttribute('aria-pressed',other===b))
  model.traverse(o=>{if(o.isMesh)o.visible=group.children[i].getObjectByName(o.name).visible})
  light.disabled=i===0
  light.title=i===0?'覆面后可点亮':'切换灯光'
  changeLight(i!==0&&!!power.value)
 })
 light.onclick=()=>changeLight(!power.value)
 const zoomIn=()=>orbit.dollyIn(.8),zoomOut=()=>orbit.dollyOut(.8),reset=()=>orbit.reset()
 root.querySelectorAll('.obs-tools button').forEach((b,i)=>{
  b.setAttribute('aria-label',b.title)
  b.append(createElement([ZoomIn,ZoomOut,RotateCcw][i]))
  b.onclick=[zoomIn,zoomOut,reset][i]
 })
 canvas.onkeydown=e=>{
  const fn={ArrowLeft:()=>orbit.rotateLeft(.14),ArrowRight:()=>orbit.rotateLeft(-.14),
   ArrowUp:()=>orbit.rotateUp(.14),ArrowDown:()=>orbit.rotateUp(-.14),
   '+':zoomIn,'=':zoomIn,'-':zoomOut,Home:reset}[e.key]
  if(fn){e.preventDefault();e.stopPropagation();fn()}
 }
 resize()
 const fs=group.userData&&typeof group.userData.focusStage==='number'?group.userData.focusStage:-1
 buttons[fs>=0&&fs<3?fs:0].click()
 return ()=>{
  sizes.disconnect()
  orbit.removeEventListener('change',draw)
  orbit.dispose()
  canvas.onkeydown=null
  model.traverse(o=>{if(o.isMesh){o.material.dispose();o.customDepthMaterial?.dispose()}})
  // Keep shared WebGL context & GPU resources alive for instant re-open (no forceContextLoss).
  root.remove()
 }
}
