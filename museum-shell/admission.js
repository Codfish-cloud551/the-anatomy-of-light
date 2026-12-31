'use strict'
window.mountAdmission=function(host,k){
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const stamp=()=>visit.date||new Date().toLocaleDateString('sv-SE')
 const date=()=>new Date(stamp()+'T12:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}).toUpperCase()
 const txt=(x,y,str,size,weight=700,attr='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" '+attr+'>'+esc(str)+'</text>'
 const rule=y=>'<path stroke="#777" stroke-width="2" d="M38 '+y+'h524"/>'
 const svg=(body,height=1600,width=600)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" width="'+width+'" height="'+height+'" font-family="Arial,Microsoft YaHei,sans-serif" fill="#111">'+body+'</svg>'
 const last='text-anchor="end"'
 function design(p){
  const motif=p.motif==='intervals'?Array.from({length:19},(_,i)=>'<ellipse cx="405" cy="266" rx="'+(74+i*3)+'" ry="260" fill="none" stroke="white" stroke-opacity=".55" stroke-width="2" transform="rotate('+(-80+i*7)+' 405 266)"/>').join(''):''
  return '<defs><clipPath id="clip-'+p.code+'"><rect width="560" height="580" rx="24"/></clipPath></defs><g clip-path="url(#clip-'+p.code+')" fill="white"><rect width="560" height="580" fill="'+esc(p.ink)+'"/>'+motif+
   txt(28,61,'THE ART OF',43,900,'letter-spacing="-2"')+txt(28,102,'BECOMING /',43,900,'letter-spacing="-2"')+txt(530,60,p.number,31,700,last)+
   txt(12,434,p.code,393,900,'letter-spacing="-28" textLength="498" lengthAdjust="spacingAndGlyphs"')+
   txt(26,538,date(),48,700,'letter-spacing="-2"')+txt(533,535,'VISIT',25,700,last)+'</g>'
 }
 function receipt(p,full){
  const general=p.code==='GA'||p.id==='general'||p.id==='collection'
  const body=general
   ? txt(40,844,'GENERAL ADMISSION   /   ALL GALLERIES',25,500)+txt(38,926,p.title,58,900,'letter-spacing="-2"')+areas.map((a,i)=>txt(40,1015+i*55,'0'+(i+1)+'   '+a,29)).join('')
   : txt(40,844,'SPECIAL ADMISSION   /   特展专属入场',25,600)+txt(38,926,p.zh||'光的骨骼',78,900,'letter-spacing="4"')+
     txt(40,1002,'THE ANATOMY OF LIGHT',33,800,'letter-spacing="1"')+
     txt(40,1066,'秦淮灯彩制作技艺 · 六章数字特展',26,500)+
     txt(40,1122,'南京艺术学院 · 文化产业学院',25,400)+
     txt(40,1238,'本展专属入场凭证 · 再次入展需重新检票',23,500)
  return svg('<rect width="600" height="1600" fill="#F4F3EF"/><rect x="20" y="20" width="560" height="580" rx="24" fill="#E5E3DD" stroke="#b9b9b4"/>'+
   (full?'<g transform="translate(20 20)">'+design(p)+'</g>':txt(300,300,p.number,47,700,'text-anchor="middle"')+txt(300,350,'STICKER REMOVED',23,500,'text-anchor="middle"'))+
   txt(38,694,p.label,46,900,'letter-spacing="-1" textLength="524" lengthAdjust="spacingAndGlyphs"')+txt(40,747,date(),35)+rule(783)+
   body+
   rule(1310)+txt(38,1376,'PERMANENTLY',43,900,'letter-spacing="-2"')+txt(38,1422,'IN PROGRESS.',43,900,'letter-spacing="-2"')+'<path d="M480 1430l56 -97" stroke="#111" stroke-width="6"/>'+rule(1475)+txt(40,1543,'NO. '+p.serial,32,400,'font-family="monospace"')+txt(555,1543,p.code,29,700,last))
 }
 if(k==='visit'){
  host.innerHTML='<section class="myvisit">'+head('XL-000',stamp())+title('MY VISIT <i class="slash"></i>')+'<div class="visit-grid"><div><h2>参观凭证　/　'+visit.passes.length+'</h2><div id="passes"></div></div><div><h2>已访问　/　'+visit.rooms.length+'</h2>'+visit.rooms.map(r=>'<p class="line">'+esc(r.name)+'</p>').join('')+'<p>匿名记录仅在本次标签页会话使用。刷新可保留，离开前可下载 SVG。</p>'+button('hall','返回序厅','action')+'</div></div></section>'
  const urls=[]
  if(!visit.passes.length)$('passes').textContent='还没有凭证。选择展厅即可入场。'
  for(const p of visit.passes){
   const doc=receipt(p,true),url=URL.createObjectURL(new Blob([doc],{type:'image/svg+xml'}))
   urls.push(url)
   $('passes').insertAdjacentHTML('beforeend','<figure>'+doc+'<figcaption>'+esc(p.title)+'<br><a class="blue" href="'+url+'" download="XL000-'+esc(p.serial)+'.svg">保存凭证 ↓</a></figcaption></figure>')
  }
  return ()=>urls.forEach(u=>URL.revokeObjectURL(u))
 }
 const p={...identity(),serial:makeNumber()}
 host.dataset.serial=p.serial
 const special=destination==='exhibit'
 const label=special?p.title:destination==='collection'?'COLLECTION':'0'+(area+1)+'　'+areas[area]
 host.innerHTML='<div class="admit"><div class="counter"><div class="stub">'+receipt(p,false)+'<button id="lift" aria-label="向上拖动或按回车揭取整张贴纸"><canvas width="560" height="580"></canvas></button></div></div>'+
 '<aside class="guidance"><small>XL-000　 /　 '+esc(label)+'</small><h1>'+esc(p.label).replace(' ',' <br>')+'<i class="slash"></i></h1><p id="guide">从贴纸下缘向上揭取，或点按入场。</p><div class="meter"><i></i></div><div class="row"><small id="progress">0%</small><small>'+esc(date())+'</small></div><div class="choices"><button id="take" class="action">揭取并入场 ↗</button>'+button('direct','无障碍入场','omit')+'</div>'+button('back','← 取消入场','cancel')+'</aside></div>'
 const wrap=host.firstElementChild,btn=$('lift'),canvas=btn.firstChild,take=$('take')
 wrap.style.setProperty('--tone',p.ink)
 const ctx=canvas.getContext('2d'),face=new Image()
 face.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(design(p),580,560))
 let drag=null,progress=0,id=0,pending=0,done=false,dead=false
 const clamp=x=>Math.min(1,Math.max(0,x))
 const ease=x=>x*x*(3-2*x)
 // Orthographic cross section. The free portion turns around a cylindrical
 // bend, then progressively flattens out as the last edge releases.
 function draw(t){
  progress=t
  $('progress').textContent=Math.round(t*100)+'%'
  host.querySelector('.meter i').style.transform='scaleX('+t+')'
  if(!face.naturalWidth)return
  ctx.clearRect(0,0,560,580)
  if(quiet||!t){canvas.style.transform='none';canvas.style.filter='none';ctx.drawImage(face,0,0);return}
  const flat=580*(1-t),end=ease(clamp((t-.70)/.3))
  const arc=Math.min(580-flat,112),theta=2.15*Math.min(1,t*5)*(1-end)
  if(flat>.01)ctx.drawImage(face,0,0,560,flat,0,0,560,flat)
  let y=flat
  for(let s=flat;s<580;s+=3){
   const len=Math.min(3,580-s)
   const a=theta*Math.min(1,(s-flat+len/2)/arc)
   const dy=Math.cos(a)*len,v=Math.min(y,y+dy)
   if(dy>0){
    ctx.drawImage(face,0,s,560,len,0,v,560,dy+.7)
    ctx.fillStyle='rgba(0,0,0,'+(.21*Math.sin(2*a))+')'
    ctx.fillRect(0,v,560,dy+.7)
   }else{
    const light=Math.round(208+32*Math.min(1,(s-flat)/150))
    ctx.fillStyle='rgb('+light+','+light+','+(light-5)+')'
    ctx.fillRect(0,v,560,-dy+1)
   }
   y+=dy
  }
  if(theta>.05){
   const edge=Math.max(0,y),shade=ctx.createLinearGradient(0,edge,0,edge-24)
   shade.addColorStop(0,'rgba(0,0,0,.19)');shade.addColorStop(1,'rgba(0,0,0,0)')
   ctx.fillStyle=shade;ctx.fillRect(0,edge-24,560,24)
  }
  canvas.style.transform='translate('+(end*15)+'%,'+(-end*16)+'%) rotate('+(end*5)+'deg)'
  canvas.style.filter=t?'drop-shadow(1px '+(2+end*5)+'px '+(2+end*4)+'px #19191538)':'none'
 }
 face.onload=()=>{if(!dead)draw(progress)}
 function confirm(){
  if(dead||done)return
  done=true;drag=null
  issue('peel',p.serial)
  wrap.classList.add('confirmed')
  $('guide').textContent='已确认入场　/　NO. '+p.serial
  $('guide').setAttribute('role','status')
  take.textContent='继续进入 →'
  take.disabled=false
  btn.disabled=true
  host.querySelector('.omit').hidden=true
  host.querySelector('.cancel').hidden=true
  take.focus({preventScroll:true})
  if(!quiet)pending=setTimeout(()=>admit('peel'),550)
 }
 function glide(target){
  cancelAnimationFrame(id)
  const from=progress,origin=performance.now(),ms=target?Math.max(270,760*(1-from)):300
  function tick(now){
   if(dead)return
   const u=quiet?1:clamp((now-origin)/ms)
   draw(from+(target-from)*ease(u))
   if(u<1)id=requestAnimationFrame(tick)
   else if(target)confirm()
   else wrap.dataset.phase='idle'
  }
  wrap.dataset.phase=target?'peeling':'returning'
  tick(origin)
 }
 function action(){if(done)admit('peel');else if(wrap.dataset.phase!=='peeling')glide(1)}
 take.onclick=action
 btn.onclick=e=>{if(e.detail===0)action()}
 btn.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||done)return
  cancelAnimationFrame(id)
  btn.setPointerCapture(e.pointerId)
  drag={y:e.clientY,from:progress,h:btn.offsetHeight,id:e.pointerId,moved:false}
  wrap.dataset.phase='drag'
 }
 btn.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const d=drag.y-e.clientY
  if(Math.abs(d)>4)drag.moved=true
  if(drag.moved){
   const value=clamp(drag.from+d/drag.h)
   cancelAnimationFrame(id);id=requestAnimationFrame(()=>draw(value))
  }
 }
 btn.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  const d=drag.y-e.clientY,tap=!drag.moved&&Math.abs(d)<5
  cancelAnimationFrame(id)
  if(!tap)draw(clamp(drag.from+d/drag.h))
  drag=null;glide(tap||progress>=.62?1:0)
 }
 btn.onpointercancel=btn.onlostpointercapture=e=>{
  if(drag?.id===e.pointerId){drag=null;glide(0)}
 }
 const cleanup=()=>{dead=true;cancelAnimationFrame(id);clearTimeout(pending)}
 cleanup.reduce=()=>{clearTimeout(pending);if(!done){drag=null;glide(0)}}
 return cleanup
}
