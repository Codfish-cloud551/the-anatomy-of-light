from pathlib import Path
p=Path('tools/exhibit-lod.cjs')
s=p.read_text(encoding='utf-8-sig').replace('const attrs = new Float32Array(pos.length/3*8)','const sheet = a._SHEET == null ? null : array(a._SHEET,1)\n    const attrs = new Float32Array(pos.length/3*10)').replace('k<3;k++) attrs[j++] = light[i*4+k]/255','k<4;k++) attrs[j++] = light[i*4+k]/255\n      attrs[j++] = sheet ? sheet[i]/255 : 0').replace('attrs,8','attrs,10').replace('.03,.03,.03]', '.03,.03,.03,.04,.15]')
p.write_text(s,encoding='utf8')
p=Path('museum.js')
s=p.read_text(encoding='utf8').replace('  const useLow=moving && distance>Math.max(node.geometry===low?2.5:3,error*focal/(node.geometry===low ? .48:.38))','''  const alreadyLow=node.geometry===low
  const limit=Math.max(4.5,3*bounds.radius,error*focal/.42)
  const useLow=moving && distance>limit*(alreadyLow ? 1 : 1.18)''')
p.write_text(s,encoding='utf8')
p=Path('work/lod/probe.cjs')
s=p.read_text(encoding='utf8').replace('probe=last!==key||frame++%60===0','frame++;probe=last!==key||frame%60===0')
p.write_text(s,encoding='utf8')

