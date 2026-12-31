from pathlib import Path
p=Path('tools/macro-bake.py')
s=p.read_text('utf-8-sig').replace('def bake(key):',Path('work/macro/lash.py').read_text('utf-8-sig')+'\ndef bake(key):')
s=s.replace("if key=='rebuilt' and mi==0", "if key=='rebuilt' and mi in (0,3)")
p.write_text(s,'utf8')
