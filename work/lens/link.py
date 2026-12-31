from pathlib import Path
p=Path('材质与光影对照.html')
s=p.read_text('utf-8-sig').replace('work/lens/after/','work/lens/final/').replace('<a href="index.html">','<a id="full" target="_blank">查看本机位无界面原图 ↗</a><a href="index.html">').replace("old.src=","document.getElementById('full').href='work/lens/clean/'+k+'.png';old.src=")
p.write_text(s,'utf8')
