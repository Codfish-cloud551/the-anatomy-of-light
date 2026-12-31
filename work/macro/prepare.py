from pathlib import Path
s=Path('work/lens/walk.cjs').read_text('utf-8-sig')
s=s[:s.index(' await p.evaluate(()=>{')] + s[s.index(' for(const k of'):]
s=s.replace("'clean'","'after'").replace("console.error(m.text().slice(0,500))","console.error(m.text().slice(0,1300))").replace('  fs.writeFileSync','  console.log(k,await p.evaluate(()=>{const {r,scene}=__sceneHandle;let count=0;scene.traverseVisible(o=>{if(o.geometry?.attributes._irr)count++});return [r.getContext().getError(),r.info.render.triangles,count]}))\n  fs.writeFileSync')
Path('work/macro/shoot.cjs').write_text(s,'utf8')
s=Path('check-route.cjs').read_text()
s=s[:s.index(' const geo=new T.BufferGeometry(),pos=')]+""" const stream=fs.openSync('work/macro/shell.bin','w')
 for(const a of triangles)fs.writeSync(stream,Buffer.from(a.buffer))
 fs.closeSync(stream)
 console.log(meshes.length)
}
geometry()
"""
s=s.replace('process.chdir(__dirname)','process.chdir(path.resolve(__dirname,"../.."))').replace("resolveDir:__dirname","resolveDir:process.cwd()").replace("require('./work/check-scene.cjs')","require('../check-scene.cjs')").replace('if(maxY<=.01)return','if(maxY<-.01)return').replace('if(!o.isMesh)return','if(!o.isMesh||o.material.transparent||o.geometry.attributes._irr||o.userData.isLabel)return')
Path('work/macro/shell.cjs').write_text(s,'utf8')
