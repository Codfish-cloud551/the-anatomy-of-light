from pathlib import Path
import math
exec(Path('tools/macro-bake.py').read_text().split('if __name__')[0])
read('macro/core')
p,n,uv,f=fields(doc['meshes'][0]);node=doc['nodes'][0]
p=p[:,[0,2,1]]*[1,-1,1]*node['scale']+node['translation']+[0,5.86,0]
tree=BVHTree.FromPolygons(p.tolist(),f.tolist(),all_triangles=True)
read('gallery')
m=doc['meshes'][next(o['mesh'] for o in doc['nodes'] if o['name']=='Rig')]['primitives'][0]
a=m['attributes']['POSITION'];v=arr(a);idx=arr(m['indices']).reshape(-1,3)
for i in range(10):
 angle=i*math.pi*.2
 end=np.array([np.cos(angle)*.69,5.86,np.sin(angle)*.69])
 ids=np.linalg.norm(v-end,axis=1)<.06
 old=v[ids].mean(0)
 # Seek a seat on the upper hoop. Prefer the highest near-horizontal bamboo face.
 candidates=[]
 for radius in np.arange(.56,.69,.004):
  for delta in np.arange(-.23,.231,.01):
   x,z=np.cos(angle+delta)*radius,np.sin(angle+delta)*radius
   h,n,face,d=tree.ray_cast((x,6.3,z),(0,-1,0),.7)
   if h is not None:
    candidates.append((h.y+.012*abs(n.y)-abs(delta)*.13,np.array(h)))
 pt=max(candidates,key=lambda h:h[0])[1]
 target=pt+[0,-.012,0]
 v[ids]+=target-old
 cluster=idx[ids[idx].any(1)]
 test=BVHTree.FromPolygons(v.tolist(),cluster.tolist(),all_triangles=True)
 overlap=len(test.overlap(tree))
 print(i,old.round(3),target.round(3),'intersections',overlap)
 assert overlap>0
doc['accessors'][a].update(min=v.min(0).tolist(),max=v.max(0).tolist())
save('gallery')

