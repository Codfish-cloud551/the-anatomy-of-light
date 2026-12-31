def addLash(meshes):
 v,n,uv,f=meshes[0]
 tree=BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True)
 V=[];N=[];U=[];F=[]
 rng=np.random.default_rng(757)
 knots=0
 for el in np.radians([-46.5,-19,7.7,39.5]):
  for az in np.radians([0,25.5,58,90,122,154.5,180,205,238,270,302,334.5]):
   Z=np.array([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)])
   X=np.array([np.cos(az),0,-np.sin(az)]);Y=np.cross(Z,X)
   # Fit the centre to the local vertex-density maximum, allowing for handmade asymmetry.
   local=v[np.linalg.norm(v-1.55*Z,axis=1)<.142]
   if len(local)<20:continue
   c=local.mean(0)
   for _ in range(3):
    r=local-c
    c+=np.average(r,axis=0,weights=np.exp(-np.sum(r*r,1)/.004))
   if tree.ray_cast(c+Z*.18,-Z,.26)[0] is None:continue
   knots+=1
   for k in range(5):
    a=(.73 if k<3 else -.76)+rng.uniform(-.062,.062)
    T=X*np.cos(a)+Y*np.sin(a);B=np.cross(Z,T)
    mid=c+B*((k-1 if k<3 else k-3.5)*.0095)
    path=[]
    for u in np.linspace(-1,1,17):
     point=mid+T*(.075*u)+B*.0018*np.sin(u*4+k)
     hit=tree.ray_cast(point+Z*.2,-Z,.27)[0]
     path.append((np.array(hit) if hit else point)+Z*(.002+(.007 if k>=3 else 0)*np.exp(-10*u*u)))
    path=np.array(path)
    for j in range(4):
     new=(path[2:]+path[:-2])*.5
     path[1:-1]+=np.maximum((new-path[1:-1])@Z,0)[:,None]*Z*.86
    path[[0,-1]]-=Z*.017
    path[[1,-2]]-=Z*.004
    for j,p in enumerate(path):
     D=unit(path[min(j+1,16)]-path[max(j-1,0)])
     R=unit(np.cross(D,B));b=np.cross(R,D)
     for i in range(5):
      a=i*np.pi*.4+.14*j
      normal=np.cos(a)*R+np.sin(a)*b
      l=len(V);nxt=l+1 if i<4 else l-4
      V.append(p+normal*.00425);N.append(normal);U.append((j/16,i/5))
      if j:F.extend([[l-5,l,nxt],[l-5,nxt,nxt-5]])
 print('bindings',knots,len(F),flush=True)
 meshes.append(list(map(np.array,(V,N,U,F))))
 doc['nodes'].append(dict(mesh=len(doc['meshes']),name='LASH'))
 doc['scenes'][0]['nodes'].append(len(doc['nodes'])-1)
 doc['meshes'].append(dict(name='LASH',primitives=[dict(attributes={})]))
