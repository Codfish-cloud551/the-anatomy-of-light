'use strict'
window.gallery=function(k){
 const e=eventData.current,work=window.permanentEntry
 const entry=work.en+' / '+work.cn
 const data={
 rooms:['COLLECTION','常设馆藏'],map:['MUSEUM MAP','参观导览'],area:[areas[area],cn[area]],exhibit:[e.title,'当期特展'],label:['SELF PORTRAIT,','ONGOING'],about:['XINYAN LYU','关于艺术家'],lab:['LABORATORY','实验室'],archive:['EXHIBITION','ARCHIVE'],provenance:['PROVENANCE','个人档案']
 }
 const row=(key,id,en,zh)=>button(key,'<b>'+id+'</b>'+en+'<span>'+zh+'</span>')
 const list='<div class="list">'
 const galleries=areas.map((a,i)=>row('area'+i,'0'+(i+1),a,cn[i])).join('')
 const note=(name,body)=>'<article><small>'+name+'</small><div>'+body+'</div></article>'
 const home=button('hall','← 返回序厅','action')
 let body='',media='side'
 switch(k){
 case 'rooms':
  body='<input id="search" type="search" aria-label="搜索展厅或作品" placeholder="查找展厅或作品　 /　 SEARCH">'+list+galleries+row('area'+work.area,'↗',work.en,work.cn)+row('label','↗','SELF PORTRAIT, ONGOING','装置 · 序厅')+'</div><p id="none" hidden>没有匹配的展厅或作品。</p>'
  break
 case 'map':return window.museumMap(window.__museumLastPlace||'hall')
 case 'area':
  body=note('0'+(area+1)+' / GA','<h2>'+cn[area]+'</h2>'+(area===work.area?'<p>'+entry+'</p><small>常设馆藏 · 展陈资料待整理</small>':'<p>常设研究档案正在编目整理，暂未开放。</p>'))+button('prev','← 前一展厅')+'　　 '+button('next','下一展厅 →')+'<p>'+home+'</p>'
  break
 case 'label':
  media='veil'
  body=note('INSTALLATION<br>序厅 · 装置','<h2>进行中的自画像</h2><p>三幅半透明织物，独立悬挂。沿楼梯方向移动视线，观察透过前幅的天光怎样被后两幅重新分割。</p><p>PLACEHOLDER　匿名织物研究。肖像尚未展出。</p>'+button('observe','观察织物 ↗','action')+'<p><a href="?work=self-portrait-ongoing">作品独立链接 ↗</a></p>')
  break
 case 'exhibit':
  return '<iframe title="'+e.title+'" id="showroom" src="about:blank" data-release="'+window.AL_MUSEUM_RELEASE+'"></iframe>'
 case 'archive':
  body=note('PAST SHOWS','<p>暂无已公开的往期展览。</p>'+button('visit','本次入场凭证与保存 ↗','blue'))
  break
 case 'about':
  body=note('ART / CULTURE / TECHNOLOGY','<h2>在生成中的个人数字博物馆。</h2><p>THE ART OF BECOMING 关注艺术、文化与技术的交叉实践。首期特展《光的骨骼》以影像化转化、数字空间与交互展陈呈现秦淮灯彩的材料、结构、技艺与社会文化语境。</p><p>策展与研究方式：田野调查、口述史核对、结构观察与来源分级登记。</p><p>策展与数字展陈　XINYAN LYU</p>')+home
  break
 case 'lab':
  body=note('PROCESS','<h2>光与织物</h2><p>让三幅织物在视线中交叠，边缘会随观察位置逐一分离。拖动横向标尺，也可以用方向键逐步观察。</p>'+button('observe','进入序厅研究 ↗','action'))
  break
 case 'provenance':
  body=note('PRIVATE','<p>个人档案暂未公开。</p>')+home
 }
 return '<img class="cover" src="media/'+media+'.webp" alt=""><section class="reading">'+head(k==='area'?'0'+(area+1):'XL-000',labels[k])+title(...data[k])+body+'</section>'
}

window.addEventListener('message',ev=>{
 if(ev.source!==document.getElementById('showroom')?.contentWindow)return
 const d=ev.data
 if(d==='exhibition:hall'){window.__museumLastPlace='hall';go('hall')}
 if(d==='exhibition:admitted'||(d&&typeof d==='object'&&d.type==='exhibition:admitted')){
  destination='exhibit';window.__museumLastPlace='exhibit'
  const serial=d&&typeof d==='object'&&typeof d.serial==='string'?d.serial:undefined
  issue('admitted',serial);visitRoom('exhibit')
 }
})

window.loadExhibitionFrame = async function(){
 const frame = document.getElementById('showroom')
 if (!frame) return
 let release = window.AL_MUSEUM_RELEASE || 'unknown'
 if (location.protocol !== 'file:') {
  try {
   const response = await fetch('./light-release.json?request=' + Date.now(), {cache:'no-store'})
   if (response.ok) release = (await response.json()).release || release
  } catch {}
 }
 if (!frame.isConnected || document.getElementById('showroom') !== frame) return
 window.AL_MUSEUM_RELEASE = release
 frame.dataset.release = release
 frame.src = './light/index.html?release=' + encodeURIComponent(release) + '&entry=' + Date.now() + (quiet ? '&still=1' : '')
}
