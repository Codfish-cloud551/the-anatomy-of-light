from pathlib import Path
exec(Path('tools/macro-bake.py').read_text().split('from mathutils')[0])
read('gallery')
v=arr(doc['meshes'][1]['primitives'][0]['attributes']['POSITION'])
print(np.unique(v[:,1].round(3),return_counts=True)[0][:40])
print(np.unique(v[v[:,1]<5.87].round(2),axis=0)[:30])
print(np.unique(v[v[:,1]>7.245].round(2),axis=0)[:20])
read('macro/core')
p=fields(doc['meshes'][0])[0];node=doc['nodes'][0]
p=p[:,[0,2,1]]*[1,-1,1]*node['scale']+node['translation']+[0,5.86,0]
print('top',p[p[:,1].argmax()])
for i in range(10):
 a=i*np.pi*.2
 end=np.array([np.cos(a)*.69,5.85,np.sin(a)*.69])
 d=np.linalg.norm(p-end,axis=1)
 print(end.round(3),d.min().round(3),p[d.argmin()].round(3))

