const fs=require('fs'),path=require('path')
const dir=path.resolve('work','sheets')
fs.mkdirSync(dir,{recursive:true})
for(const k of ['TEMP','TMP','TMPDIR','LOCALAPPDATA','APPDATA','XDG_CACHE_HOME'])process.env[k]=dir
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {pathToFileURL}=require('url')
;(async()=>{
 const ctx=await chromium.launchPersistentContext(dir+'/chrome',{channel:'chrome',headless:true,args:['--disk-cache-dir='+dir+'/cache']})
 try{
 const p=ctx.pages()[0]
 await p.goto(pathToFileURL(path.resolve('Reading.html')).href)
 const jobs={overview:['entry','master','hands','form','archive','lit'],compare:['dark','lit'],ui:['welcome','pins','label-core','screen','day','oral','obs-a','obs-b','obs-c'],more:['map','field-01','field-03','underside','field-05','network','reader','ticket','final']}
 for(const [name,ids] of Object.entries(jobs)){
  const cols=ids.length<=6?2:3,w=cols===2?840:510,h=cols===2?473:319
  await p.setViewportSize({width:w*cols,height:(h+38)*Math.ceil(ids.length/cols)})
  await p.setContent(`<!doctype html><style>body{margin:0;background:#171815;color:white;display:grid;grid-template-columns:repeat(${cols},1fr);font:14px/38px Arial,Microsoft YaHei}img{width:100%;height:${h}px;object-fit:contain;display:block}div{padding:0 18px}span{color:#ff926c;margin-right:10px}</style>${ids.map((id,i)=>'<section><img src="'+id+'.png"><div><span>'+String(i).padStart(2,0)+'</span>'+({overview:['未亮　BEFORE LIGHT','骨　STRUCTURE','手　HANDS','形　FORM','人与城　PEOPLE & CITY','光　LIGHT'],compare:['未亮　DARKNESS','点亮　ILLUMINATION']}[name]?.[i]||id)+'</div></section>').join('')}`)
  await p.evaluate(()=>Promise.all([...document.images].map(i=>{i.src='proof/'+i.getAttribute('src');return i.decode()})))
  await p.screenshot({path:(cols===2?'proof/':'work/')+name+'.jpg',quality:94})
 }
 }finally{await ctx.close()}
})()
