import {createElement,ArrowUpRight,Download,Play} from 'lucide'

const red='#ab3122', ink='#20211e', paper='#f7f6f2'
const labels=[[-8,-22],[1,6],[18,-17.4],[32,-13],[37.5,8],[25,13]]

function door({at:[x,y],axis,width}){
 const dx=axis==='x'?width/2:0, dy=axis==='y'?width/2:0
 return `M${x-dx} ${-y-dy}L${x+dx} ${-y+dy}`
}
function floorPlan({rooms,doors,visited,current,route,trace,position:[x,y]}){
 const line=(trace||route).map(([x,y])=>x.toFixed(2)+','+(-y).toFixed(2)).join(' ')
 return `<svg xmlns="http://www.w3.org/2000/svg" id="routeMap" viewBox="-14 -30 63 68" role="img" aria-label="展厅平面与推荐参观路线，当前在 ${current} 章">
 <rect x="-14" y="-30" width="63" height="68" fill="${paper}"/>
 <g stroke="${ink}" stroke-width=".29">
 ${rooms.map(({id,name,box:[a,b,c,d]})=>`<rect data-room="${id}" x="${a}" y="${-d}" width="${c-a}" height="${d-b}" fill="${id===current?'#f3dfd9':visited.includes(id)?'#d8d9d3':'#fff'}"><title>${id} ${name}</title></rect>`).join('')}
 <path d="${doors.map(door).join('')}" stroke="${paper}" stroke-width=".45"/>
 </g>
 <g fill="${ink}" font-size="1.75" text-anchor="middle" font-family="Arial,Microsoft YaHei,sans-serif" pointer-events="none">
 <path fill="none" stroke="${ink}" stroke-width=".17" d="M-11 -23.5v1h10v-1M-6 -22.5v-.65M-6 22H-2"/>
 <text x="-11" y="-24.6">0</text><text x="-1" y="-24.6">10 m</text>
 <text x="0" y="36">入口</text><text x="19" y="-.3">出口</text>
 ${rooms.map(({id},i)=>`<text x="${labels[i][0]}" y="${-labels[i][1]+1}" font-size="3.35" font-weight="700" fill="${id===current?red:ink}">${id}</text>`).join('')}
 <polyline fill="none" stroke="${red}" stroke-width=".33" stroke-linejoin="round" points="${line}"/>
 ${[4,9,17,26,31,41].map(i=>{
  const [u,v]=route[i], [a,b]=route[i-1], [c,d]=route[i+1]
  return `<path transform="translate(${u} ${-v}) rotate(${Math.atan2(b-d,c-a)*180/Math.PI})" fill="${red}" d="M1 0L-1 -.82L-.65 0L-1 .82Z"/>`
 }).join('')}
 <circle cx="${x}" cy="${-y}" r="1.05" stroke="white" stroke-width=".4" fill="${red}"/>
 </g></svg>`
}

export function showMap(el,state,go,play){
 const {rooms,current,visited}=state
 el.innerHTML=`<div class="alGuide">
 <div class="agFigure">${floorPlan(state)}
 <div class="agLegend"><span>当前位置</span><span>已参观</span><span>推荐路线</span></div></div>
 <div class="agSide"><div>自由探索 <small>FREE EXPLORATION</small></div>
 ${rooms.map(({id,name,en})=>`<button data-go="${id}" aria-current="${id===current?'location':'false'}"><b>${id}</b><span>${name}<small>${en}</small></span>
 <em>${current===id?'当前':visited.includes(id)?'已参观':''}</em></button>`).join('')}
 <button id="startRoute">从序厅开始推荐路线</button></div></div>`
 el.querySelectorAll('[data-go]').forEach(b=>{
  b.append(createElement(ArrowUpRight))
  b.onclick=()=>go(b.dataset.go)
 })
 el.querySelectorAll('[data-room]').forEach(r=>r.onclick=()=>go(r.dataset.room))
 const start=el.querySelector('#startRoute')
 start.prepend(createElement(Play))
 start.onclick=()=>play()
}

export function showTicket(el,{rooms,visited,doors,trace,route}){
 const now=new Date(), date=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('.')
 const names=rooms.filter(r=>visited.includes(r.id)).map(r=>r.id+' '+r.name).join('、')
 el.innerHTML=`<div class="alTicket"><canvas id="visitTicket" role="img" aria-label="光的骨骼 参观纪念票 ${date} 已参观 ${names}" width="1680" height="930"></canvas><button id="saveTicket">保存纪念票 · PNG</button></div>`
 const canvas=el.querySelector('#visitTicket'), g=canvas.getContext('2d')
 function text(s,x,y,size,weight=400,color=ink){
  g.fillStyle=color
  g.font=weight+' '+size+'px Arial, Microsoft YaHei, sans-serif'
  g.fillText(s,x,y)
 }
 g.fillStyle=paper
 g.fillRect(0,0,1680,930)
 g.fillStyle=red
 g.fillRect(990,0,690,930)
 text('参观纪念票    /    VISIT RECORD',70,93,30,600,red)
 text(date,737,93,34,600)
 g.fillStyle=ink
 g.fillRect(70,132,850,3)
 text('光的骨骼',63,306,134,700)
 text('THE ANATOMY OF LIGHT',70,388,58,700)
 text('参观章节    /    CHAPTERS VISITED',70,527,28)
 rooms.forEach(({id,name},i)=>{
  const seen=visited.includes(id), x=70+(i%2)*445, y=605+Math.floor(i/2)*103
  g.fillStyle='#b2b3af'
  g.fillRect(x,y-44,405,2)
  text(id,x,y+24,42,700,seen?red:'#82837e')
  text(name,x+100,y+24,40,500,seen?ink:'#82837e')
  g.fillStyle=g.strokeStyle=seen?red:'#82837e'
  g.lineWidth=2
  if(seen)g.fillRect(x+371,y-2,23,23)
  else g.strokeRect(x+371,y-2,23,23)
 })
 text('全馆平面    /    FLOOR PLAN',1048,93,28,600,paper)
 g.save()
 g.translate(1160,436)
 g.scale(10,10)
 g.lineWidth=.28
 g.strokeStyle=paper
 for(const {id,box:[a,b,c,d]} of rooms){
  if(visited.includes(id)){
   g.fillStyle='#ffffff30'
   g.fillRect(a,-d,c-a,d-b)
  }
  g.strokeRect(a,-d,c-a,d-b)
 }
 g.strokeStyle=red
 g.lineWidth=.48
 g.stroke(new Path2D(doors.map(door).join('')))
 g.strokeStyle=paper
 g.lineWidth=.32
 g.beginPath()
 for(const [x,y] of trace||route)g.lineTo(x,-y)
 g.stroke()
 g.restore()
 text('推荐动线    /    00    →    05',1048,856,28,500,paper)
 const save=el.querySelector('#saveTicket')
 save.prepend(createElement(Download))
 save.onclick=()=>{
  const a=document.createElement('a')
  a.download='光的骨骼_'+date+'.png'
  a.href=canvas.toDataURL('image/png')
  a.click()
 }
}
