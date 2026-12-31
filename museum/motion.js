'use strict'
const $=id=>document.getElementById(id)
const scene=$('scene'), params=new URLSearchParams(location.search)
const pref=matchMedia('(prefers-reduced-motion: reduce)')
let navToken=0
const areas=['DIGITAL ART','DESIGN & INTERACTION','CURATORIAL PRACTICE','MOVING IMAGE','RESEARCH & WRITING']
const cn=['数字艺术','设计与交互','策展实践','动态影像','研究与写作']
const labels={hall:'ENTRANCE',open:'ENTRANCE',rooms:'COLLECTION',area:'COLLECTION',entry:'CURRENT EXHIBITION',exhibit:'CURRENT EXHIBITION',label:'MUSEUM LABEL',visit:'MY VISIT',approach:'COLLECTION',ticket:'ADMISSION',observe:'INSTALLATION',map:'MUSEUM MAP',lab:'LABORATORY',archive:'EXHIBITION ARCHIVE',provenance:'PROVENANCE',about:'ABOUT',exit:'ADMISSION'}
let seen=false,quiet=pref.matches||!!navigator.connection?.saveData||navigator.deviceMemory<=2,stack=[],state='hall',active=null
try{seen=localStorage.getItem('xl-entered')==='1'}catch{}
let area=0,angle=10,filter=''
window.__museumLastPlace='hall'
const button=(key,text,cls='')=>'<button data-go="'+key+'" class="'+cls+'">'+text+'</button>'
const close=button('back','关闭 ×','close')
const head=(n,t)=>'<div class="row"><small>'+n+'　 /　 '+t+'</small>'+close+'</div>'
const title=(a,b='')=>'<h1 class="title"><span>'+a+'</span><span>'+b+'</span></h1>'
function hall(){
 const spot=(id,key,num,name)=>'<button id="'+id+'" class="hot" data-go="'+key+'" aria-label="'+name+'"><i>'+num+'</i><span>'+name+'</span></button>'
 return '<div class="space"><img class="hall" alt="天窗下的品牌墙、钴蓝通道、三幅悬挂织物和楼梯">'+
 spot('door','entry','↗','当期特展')+spot('watch','observe','+','观察织物')+spot('rooms','rooms','↗','常设展厅')+spot('label','label','i','作品展签')+'</div>'
}
function format(){
 const w=scene.clientWidth,h=scene.clientHeight,r=w/h
 const [asset,ratio]=r>2.07?['wide',21/9]:r>1.52?['hall',16/9]:r>1.02?['tablet',4/3]:r>.65?['upright',3/4]:r>.51?['portrait',9/16]:['phone',960/2080]
 const img=scene.querySelector('.hall')
 if(img){
  if(img.dataset.frame!==asset){img.dataset.frame=asset;img.src='media/'+asset+'.webp'}
  const points=ratio>1?[[.375,.768],[.646,.42],[.82,.68],[.565,.573]]:[[.375,.613],[.65,.37],[.81,.59],[.55,.47]]
  const srcRatio=ratio>1?16/9:9/16,scale=asset==='wide'?.86:1
  for(const [i,node] of [...scene.querySelectorAll('.hot')].entries()){
   const [x,y]=points[i]
   node.style.left=Math.max(9,Math.min(91,50+(x-.5)*100*scale*Math.max(1,ratio/r)))+'%'
   node.style.top=Math.max(12,Math.min(80,50+(y-.5)*100*scale*ratio/srcRatio*Math.max(1,r/ratio)))+'%'
  }
 }
 return asset
}
new ResizeObserver(format).observe(scene)
function content(k){
 switch(k){
 case 'hall':return hall()
 case 'open':return '<img class="cover" src="media/hall.webp" alt="博物馆建筑序厅"><section class="reading"><small>XL-000 / VISIT MODE</small><h1 class="title"><span>选择访问方式</span></h1><div class="list">'+button('hall','<b>01</b>博物馆大厅<span>Visitor Mode</span>')+button('map','<b>02</b>作品导览地图<span>HR Mode</span>')+'</div></section>'
 case 'entry':return '<video class="film entry" muted playsinline preload="auto" aria-label="钴蓝通道"></video>'
 case 'approach':return '<img class="cover approach" src="media/side.webp" alt="靠近常设展厅">'
 case 'ticket':return '<img class="approach '+(destination==='area'?'cover arrived':'film entry')+'" src="media/'+(destination==='collection'?'side':'C41')+'.webp" alt="">'
 case 'visit':return '<img class="cover" src="media/side.webp" alt=""><div id="admission">'+button('back','返回')+'</div>'
 case 'observe':return '<img class="cover observe" alt="织物与建筑的局部视差" src="media/F'+angle+'.webp"><div class="rail">'+button('left','←')+'<input type="range" aria-label="横向观察位置" id="angle" min="0" max="20" value="'+angle+'">'+button('right','→')+button('center','复位')+button('back','返回')+'</div>'
 default:return window.gallery(k)
 }
}
let guideReady
function guide(k,reverse,restore){
 if(!guideReady)guideReady=new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src='guide.js?v='+window.AL_MUSEUM_RELEASE;s.onload=resolve;s.onerror=reject;document.head.append(s)
 })
 const token=++navToken
 guideReady.then(()=>{if(navToken===token)show(k,reverse,restore)}).catch(()=>{if(navToken===token)back()})
}
function stop(){
 const job=active;active=null
 if(job)job.cancel()
}
function end(){if(active)active.end()}
function movie(k){
 const v=scene.querySelector('video'),id=k==='open'?'A':'C'
 const preload=new Image()
 preload.src='media/'+(k==='open'?format():'C41')+'.webp'
 const finish=()=>{if(active===job){stop();if(k==='open')show('hall');else gate('exhibit')}}
 if(k==='entry'){
  destination='exhibit'
  v.ontimeupdate=()=>{if(v.currentTime>=1.08&&!credential()&&active===job)finish()}
 }else if(innerWidth/innerHeight<1.42&&!quiet){
  v.onplay=()=>v.animate([{objectPosition:'17% 50%'},{objectPosition:'28% 50%',offset:.5},{objectPosition:'35% 50%'}],{duration:4000,fill:'both',easing:'ease-in-out'})
 }
 let timer
 const job=active={end:finish,cancel(){clearTimeout(timer);v.ontimeupdate=v.onended=v.onerror=v.onplaying=null;v.pause()}}
 v.poster='media/'+id+'0.webp';v.src='media/'+id+'.mp4'
 v.onended=v.onerror=finish
 timer=setTimeout(finish,2200)
 v.onplaying=()=>{clearTimeout(timer);timer=setTimeout(finish,id==='A'?5200:3000)}
 v.play().catch(finish)
}
function enter(k,reverse){
 if(quiet||['open','entry','approach','ticket'].includes(k))return
 const panel=scene.querySelector('.sheet,.reading')||scene.firstChild
 const anim=[],timing={duration:reverse?280:460,easing:'cubic-bezier(.22,.68,.25,1)'}
 const add=(obj,frames,delay=0)=>anim.push(obj.animate(frames,{...timing,delay,fill:'backwards'}))
 if(!['hall','exhibit'].includes(k))add(scene.firstChild,[{opacity:.65},{opacity:1}])
 if(panel!==scene.firstChild)add(panel,[{transform:'translateX(-4%)'},{transform:'none'}])
 scene.querySelectorAll('.title span,.list button,.hot').forEach((n,i)=>{
  n.style.overflow='hidden'
  const child=document.createElement('span')
  if(n.matches('.title span')){
   child.innerHTML=n.innerHTML;child.style.display='block';n.replaceChildren(child)
   add(child,[{transform:'translateY(102%)'},{transform:'none'}],i*54)
  }else{
   n.style.overflow=''
   add(n,[{opacity:0},{opacity:1}],i*35)
  }
 })
 if(k==='exhibit')anim.push(scene.firstChild.animate([{opacity:0},{opacity:1}],{duration:280,easing:'ease-out',fill:'backwards'}))

 const job=active={cancel:()=>anim.forEach(a=>a.cancel()),end:()=>anim.forEach(a=>a.finish())}
 Promise.all(anim.map(a=>a.finished)).then(()=>{if(active===job){active=null;sync()}},()=>{})
}
function sync(){
 $('skip').hidden=!active||!['entry','approach','exit'].includes(state)
 $('back').hidden=state==='hall'
 $('back').textContent=state==='exhibit'?'← 返回博物馆':'← 返回'
 $('loc').textContent=state==='area'?('0'+(area+1)+'  '+areas[area]+' / '+cn[area]):labels[state]
 for(const key of ['map','visit','collection'])$(key).hidden=['ticket','exit'].includes(state)||key===state||(state==='rooms'&&key==='collection')
 document.body.dataset.quiet=quiet
 document.body.dataset.state=state
 if($('quiet'))$('quiet').setAttribute('aria-pressed',quiet)
}
function show(k,reverse=false,restore=''){
 if(k==='collection')k='rooms'
 navToken++
 if(!window.gallery&&['rooms','area','exhibit','map','lab','about','archive','provenance','label'].includes(k)){guide(k,reverse,restore);return}
 stop()
 if(quiet&&k==='entry'){gate('exhibit');return}
 if(quiet&&k==='approach'){gate(destination);return}
 if(disposeTicket){disposeTicket();disposeTicket=null}
 if(k==='area')visitRoom(k)
 state=k
 if(k==='hall')window.__museumLastPlace='hall'
 else if(k==='area'||k==='rooms')window.__museumLastPlace='collection'
 scene.style.background='#161715'
 const staleFrame=document.getElementById('showroom')
 if(staleFrame){try{staleFrame.contentWindow?.postMessage('al:dispose','*')}catch{};staleFrame.remove()}
 scene.innerHTML='<div class="screen '+({hall:'room',ticket:'threshold',exhibit:'poster'}[k]||'')+'">'+content(k)+'</div>'
 if(k==='exhibit'&&window.loadExhibitionFrame)window.loadExhibitionFrame()
 if(k==='hall')try{localStorage.setItem('xl-entered','1')}catch{}
 if(k==='entry')movie(k)
 if(k==='approach')approach()
 if(k==='visit')ticketModule(k)
 if(k==='hall')format()
 if(k==='observe')observe()
 if(k==='rooms'){
  const input=$('search')
  input.value=filter
  input.oninput=()=>{
   filter=input.value
   const items=scene.querySelectorAll('.list button')
   for(const n of items)n.hidden=!n.textContent.toLowerCase().includes(filter.trim().toLowerCase())
   $('none').hidden=Array.from(items).some(n=>!n.hidden)
  };input.oninput()
 }
 enter(k,reverse);sync()
 if(k==='map'&&scene.clientWidth<900){const vp=scene.querySelector('.map-viewport');if(vp)vp.scrollLeft=150}
 const target=restore?scene.querySelector('[data-go="'+restore+'"]')||$(restore):null
 ;(target||scene).focus({preventScroll:true})
}
function back(){
 navToken++
 if(state==='exit'){end();return}
 if(state==='ticket'){leaveTicket(false);return}
 if(state==='open'){stack=[];show('hall',true);return}
 if(state==='exhibit'){stack=[];show('hall',true);return}
 const prev=stack.pop()
 if(prev){area=prev.area;show(prev.state,true,prev.key)}
 else if(state==='hall')return
 else show('hall',true)
}
function go(k){
 if(k==='quiet'){reduce(!quiet);return}
 if(k==='back'){back();return}
 if(k==='direct'){admit('continue');return}
 if(k==='hall'||k==='open'){stack=[];show(k,true);return}
 if(k==='prev'||k==='next'){area=(area+(k==='next'?1:4))%5;show('area',false,k);return}
 if(state==='open')stack.push({state:'hall',area,key:k})
  if(!['entry','open','approach','ticket'].includes(state))stack.push({state,area,key:k})
 if(k==='entry')destination='exhibit'
 if(k==='rooms'||k==='collection'){destination='collection';show('approach');return}
 if(k.startsWith('area')){area=Number(k.slice(-1));destination='area';k='area'}
 show(k)
}
// One anonymous visit per tab. No API, identity or device data.
const eventData=window.admissionData
const visitKey='xl-000.visit.v4-map02'
let visit={passes:[],rooms:[],date:''},destination='area',loadTicket,disposeTicket
try{visit=JSON.parse(sessionStorage.getItem(visitKey))||visit}catch{}
function persist(){
 if(!visit.date)visit.date=new Date().toLocaleDateString('sv-SE')
 try{sessionStorage.setItem(visitKey,JSON.stringify(visit))}catch{}
}
function identity(){
 if(destination==='exhibit')return eventData.current
 return {...eventData.general,id:'collection',label:'COLLECTION',title:'常设馆藏'}
}
function credential(){return visit.passes.find(p=>p.id===identity().id)}
function makeNumber(){
 return Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase()
}
function issue(method,serial=$('admission')?.dataset.serial||makeNumber()){
 if(!credential()){
  visit.passes.push({...identity(),serial,method})
  persist()
 }
 return credential()
}
function admit(method){
 if(state!=='ticket')return
 issue(method)
 leaveTicket(true)
}
function leaveTicket(entering){
 const panel=$('admission')
 if(!panel||state!=='ticket')return
 disposeTicket?.();disposeTicket=null
 state='exit'
 const after=()=>{
  panel.remove()
  if(!entering){state='approach';back();return}
  const clip=scene.querySelector('video')
  if(quiet){show(destination);return}
  if(clip&&!clip.ended&&clip.readyState>=2){
   state='entry'
   let timer
   const done=()=>{if(active===job)show('exhibit')}
   const job=active={end:done,cancel(){clearTimeout(timer);clip.onended=clip.onerror=null;clip.pause()}}
   timer=setTimeout(done,1700);clip.onended=clip.onerror=done;clip.play().catch(done);sync()
  }else if(destination==='area'){
   const move=scene.querySelector('.approach').animate([{transform:'scale(1.055)'},{transform:'scale(1.105)'}],{duration:370,fill:'both',easing:'ease-in-out'})
   const job=active={cancel:()=>move.cancel(),end:()=>move.finish()}
   move.onfinish=()=>{if(active===job)show('area')};sync()
  }else show(destination)
 }
 if(quiet){after();return}
 const anim=panel.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(5%)'}],{duration:280,easing:'ease-in',fill:'both'})
 const job=active={end:()=>anim.finish(),cancel:()=>anim.cancel()}
 anim.onfinish=()=>{if(active===job){active=null;after()}}
 sync()
}
function gate(k){
 destination=k
 if(k==='exhibit'){show(k);return}
 if(quiet||!['approach','entry'].includes(state))show('ticket')
 else{
  stop()
  state='ticket'
  scene.firstChild.classList.add('threshold')
  scene.querySelector('.approach')?.classList.add('arrived')
 }
 scene.firstChild.insertAdjacentHTML('beforeend','<div id="admission">'+button('direct','无障碍入场','action')+'</div>')
 sync();scene.focus({preventScroll:true});ticketModule('ticket')
}
function approach(){
 const el=scene.querySelector('.approach')
 const motion=el.animate([{transform:'scale(1)'},{transform:'scale(1.055)'}],{duration:720,easing:'ease-in-out',fill:'both'})
 const job=active={cancel:()=>motion.cancel(),end:()=>motion.finish()}
 motion.onfinish=()=>{if(active===job)gate(destination)}
}
function ticketModule(k){
 const host=$('admission')
 if(!loadTicket)loadTicket=new Promise((resolve,reject)=>{
  const style=document.createElement('link')
  style.rel='stylesheet';style.href='admission.css?v='+window.AL_MUSEUM_RELEASE;style.onerror=reject;document.head.append(style)
  const script=document.createElement('script')
  script.src='admission.js?v='+window.AL_MUSEUM_RELEASE;script.onload=()=>{if(style.sheet)resolve();else{style.onload=resolve;style.onerror=reject}};script.onerror=reject;document.head.append(script)
 })
 loadTicket.then(()=>{
  if(host.isConnected&&state===k)disposeTicket=window.mountAdmission(host,k)
 }).catch(()=>{if(host.isConnected)host.prepend('凭证预览暂不可用。')})
}
function visitRoom(k){
 const id=k==='area'?'collection-'+area:eventData.current.id
 const name=k==='area'?('0'+(area+1)+'  '+areas[area]):((eventData.current.zh||'光的骨骼')+' · '+eventData.current.title)
 if(!visit.rooms.some(r=>r.id===id)){visit.rooms.push({id,name});persist()}
}
function observe(){
 const r=$('angle'),img=scene.querySelector('.observe')
 let wanted=angle
 img.onerror=()=>{img.onerror=null;img.src='media/veil.webp'}
 function set(x){
  wanted=Number(x);r.value=wanted
  const next=new Image(),url='media/F'+wanted+'.webp'
  next.onerror=()=>{if(state==='observe')img.src='media/veil.webp'};next.onload=()=>{if(+r.value===Number(x)){img.src=url;angle=Number(x);r.setAttribute('aria-valuetext',angle+' / 20')}}
  next.src=url
 }
 r.oninput=()=>set(r.value)
 window.observeControl=k=>set(k==='center'?10:Math.min(20,Math.max(0,wanted+(k==='left'?-1:1))))
}
scene.onclick=e=>{
 const k=e.target.closest('[data-go]')?.dataset.go||e.target.closest('[data-map-go]')?.dataset.mapGo
 if(!k)return
 if(['left','right','center'].includes(k))observeControl(k)
 else go(k)
}
$('map').onclick=()=>go('map')
$('collection').onclick=()=>go('rooms')
$('visit').onclick=()=>go('visit')
$('back').onclick=back
$('skip').onclick=end
function reduce(x){quiet=x;if(x){end();disposeTicket?.reduce?.()}sync()}

pref.onchange=e=>reduce(e.matches)
document.onkeydown=e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.closest('.map-destination')){e.preventDefault();go(e.target.closest('.map-destination').dataset.go);return}
 if(e.key==='Escape'){e.preventDefault();back()}
}
persist()
const direct=params.get('work')==='self-portrait-ongoing'?'label':params.get('to')
show(['hall','rooms','visit','map','label','about','archive'].includes(direct)?direct:seen?'hall':'open')
