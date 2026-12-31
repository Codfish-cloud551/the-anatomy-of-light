from pathlib import Path
s=Path('work/macro/repeat.cjs').read_text('utf-8-sig')
s=s.replace("server.url+'/index.html'","server.url+(process.argv[2]==='before'?'/work/macro/baseline':'')+'/index.html'").replace("'walk-repeat.json'","'walk-'+process.argv[2]+'.json'")
s=s.replace('window.track=[]','window.track=[];window.drawTimes=[];window.err=[];window.sizeWH=[]').replace("if(document.body.hasAttribute('data-moving'))track.push([t,exhibitionMap.getState().current])","""if(document.body.hasAttribute('data-moving')){
    const cv=__sceneHandle.r.domElement
    if(!track.length)sizeWH.push(cv.width,cv.height)
    track.push([t,exhibitionMap.getState().current,performance.now()])
   }""")
s=s.replace('return {frames:track.length',"""const sections={}
  for(const id of new Set(track.map(r=>r[1]))){
   const ds=track.slice(1).map((r,i)=>r[1]===id?r[2]-track[i][2]:0).filter(v=>v>0).sort((a,b)=>a-b)
   sections[id]=[ds.length,ds[Math.floor(ds.length*.95)],ds.at(-1)]
  }
  const real=track.slice(1).map((r,i)=>r[2]-track[i][2]).sort((a,b)=>a-b)
  return {build:document.querySelector('meta[name="al-build"]').content,sizeWH,sections,actualP95:real[Math.floor(real.length*.95)],actualMax:real.at(-1),frames:track.length""")
Path('work/macro/full-run.cjs').write_text(s,'utf8')
s=Path('work/macro/review.cjs').read_text('utf-8-sig').replace("el.value=50","el.value=37").replace("await p.locator('main').screenshot({path:'work/macro/inspect.png'})","""await p.locator('main').screenshot({path:'work/macro/inspect.png'})
  for(let k=0;k<4;k++){
   await p.locator('nav button').nth(k).click()
   await p.evaluate(async()=>{await Promise.all([...document.images].map(x=>x.decode()))})
   await p.locator('main').screenshot({path:'work/macro/split'+k+'.png'})
  }""")
Path('work/macro/review.cjs').write_text(s,'utf8')
