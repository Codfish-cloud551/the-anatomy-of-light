(()=>{
 const c=window.curator,el=id=>document.getElementById(id)
 const shell=el('arrival'),idle=el('idle'),invite=el('invite'),still=el('still'),enter=el('enter')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const key='xl-000.arrived'
 let returning=false,closed=false,ready=false
 try{returning=sessionStorage.getItem(key)==='1'}catch{}
 function start(){
  const script=document.createElement('script')
  script.src='motion.js?v='+window.AL_MUSEUM_RELEASE
  script.onload=()=>{
   if(!returning)try{localStorage.setItem('xl-entered','1')}catch{}
   if(returning||reduced.matches){shell.remove();return}
   el('wipe').animate([{transform:'translateX(0) skewX(-30deg)'},{transform:'translateX(110%) skewX(-30deg)'}],{duration:340,easing:'ease-out',fill:'both'}).finished.then(()=>shell.remove())
  }
  script.onerror=()=>{enter.disabled=false;enter.onclick=()=>location.reload();el('phase').textContent='RETRY';el('wipe').remove()}
  document.body.append(script)
 }
 if(returning||new URLSearchParams(location.search).has('to')||new URLSearchParams(location.search).has('work')){
  returning=true;shell.remove();start();return
 }
 try{localStorage.removeItem('xl-entered')}catch{}
 shell.style.background=c.background
 el('who').textContent=c.id+'  '+c.name
 el('edition').textContent=c.edition
 still.alt=c.name
 still.src=c.poster
 for(const v of [idle,invite]){
  v.muted=true
  v.onerror=()=>v.classList.remove('on')
  v.style.setProperty('--light',v===idle?c.standbyLight:c.welcomeLight)
 }
 still.style.setProperty('--light',c.standbyLight)
 const bounded=p=>Promise.race([p.catch(()=>false),new Promise(resolve=>setTimeout(()=>resolve(false),4500))])
 function media(v,url){
  return bounded(new Promise(resolve=>{
   v.addEventListener('loadeddata',()=>resolve(true),{once:true})
   v.addEventListener('error',()=>resolve(false),{once:true})
   v.preload='auto';v.src=url
  }))
 }
 function play(v){
  v.play().then(()=>{if(!closed&&!reduced.matches&&!v.paused)v.classList.add('on')}).catch(()=>v.classList.remove('on'))
 }
 let blobURL
 async function welcome(){
  if(location.protocol==='file:')return media(invite,c.welcome)
  const response=await fetch(c.welcome)
  if(!response.ok)return false
  const data=await response.blob()
  if(closed||reduced.matches||ready)return false
  blobURL=URL.createObjectURL(data)
  return media(invite,blobURL)
 }
 invite.onended=()=>{
  if(closed||reduced.matches||!Number.isFinite(c.holdStart)||c.holdStart<=0||c.holdStart>=invite.duration)return
  invite.addEventListener('seeked',()=>{
   if(!closed&&!reduced.matches&&invite.currentTime>=c.holdStart-.02)invite.play().catch(()=>{})
  },{once:true})
  invite.currentTime=c.holdStart
 }
 function stop(){
  if(blobURL){URL.revokeObjectURL(blobURL);blobURL=null}
  for(const v of [idle,invite]){
   v.pause();v.classList.remove('on');v.removeAttribute('src');v.load()
  }
 }
 reduced.onchange=()=>{if(reduced.matches)stop()}
 el('hr').onclick=()=>{try{sessionStorage.setItem(key,'1');sessionStorage.setItem('xl-mode','hr')}catch{};stop();const target=new URL(location.href);target.search='?to=map';location.href=target.href}
 enter.onclick=()=>{
  if(!ready||closed)return
  closed=true;enter.disabled=true;stop()
  try{sessionStorage.setItem(key,'1');sessionStorage.setItem('xl-mode','visitor')}catch{}
  if(reduced.matches){start();return}
  el('wipe').animate([{transform:'translateX(-110%) skewX(-30deg)'},{transform:'translateX(0) skewX(-30deg)'}],{duration:275,easing:'cubic-bezier(.45,0,.7,1)',fill:'forwards'}).finished.then(start)
 }
 async function init(){
  const animate=!reduced.matches
  const image=new Image()
  image.src='media/A0.webp'
  const tasks=[still.decode(),image.decode(),document.fonts.load('900 44px Inter'),document.fonts.load('600 16px Inter')]
  if(animate){
   const standby=media(idle,c.standby).then(ok=>{if(ok&&!reduced.matches)play(idle)})
   tasks.push(standby,standby.then(()=>!reduced.matches&&welcome()))
  }
  let done=0
  const results=await Promise.all(tasks.map(async task=>{
   const result=await bounded(task)
   const fraction=++done/tasks.length
   shell.querySelector('progress').value=fraction
   el('percent').textContent=Math.round(fraction*100)+'%'
   return result
  }))
  ready=true;idle.pause();enter.disabled=false;el('phase').textContent='READY'
  if(animate&&results.at(-1)&&!reduced.matches){
   invite.addEventListener('playing',()=>setTimeout(()=>idle.classList.remove('on'),170),{once:true})
   play(invite)
  }else idle.classList.remove('on')
 }
 init()
})()

