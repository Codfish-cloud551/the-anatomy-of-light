from pathlib import Path
import shutil
r=Path('work/macro/baseline');r.mkdir(exist_ok=True)
for pat in ('*.cjs','*.js','*.css','*.html','*.json'):
 for p in Path('.').glob(pat):
  if p.name not in ['index.html','Reading.html','Registry.json','ACCEPTED-LOCK-MANIFEST.json','CHECKPOINT-MANIFEST.json'] and p.name.isascii():shutil.copyfile(p,r/p)
for folder in ['vendor','data','exhibition-media','media']:shutil.copytree(folder,r/folder,dirs_exist_ok=True)
for p in Path('work/macro/before').glob('*.js'):shutil.copyfile(p,r/p.name)
(r/'assets').mkdir(exist_ok=True)
for p in Path('assets').glob('*.*'):shutil.copyfile(p,r/p)
s=Path('work/macro/before/build.cjs').read_text('utf8').split('const internal = buildEdition')[0]
(r/'build.cjs').write_text(s+"const internal=buildEdition(false);put('index.html',internal.html);console.log(internal.buildId)",'utf8')
s=Path('work/macro/shoot.cjs').read_text()
s=s.replace("path.join(__dirname,'after')","path.join(__dirname,process.argv[2])").replace("server.url+'/index.html'","server.url+(process.argv[2]==='before'?'/work/macro/baseline':'')+'/index.html'").replace('entry master hands form detail glow archive dark lit','detail lit master glow')
s=s.replace('   tour.setScale(1.5)',"""   const {eye}=__sceneHandle
   const [x,y]=({detail:[.55,.32],master:[.5,.43],lit:[.5,.51],glow:[.5,.4]})[k]
   eye.setViewOffset(6480,4050,x*6480-1080,y*4050-675,2160,1350)
   tour.setScale(1.5)""").replace("k+'.png'","k+'-close.png'")
Path('work/macro/close.cjs').write_text(s,'utf8')
