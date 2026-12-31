import numpy as np,json,struct,sys,time
from pathlib import Path
def read(key):
 global doc,data
 b=Path('assets/'+key+'.glb').read_bytes()
 l=struct.unpack_from('<I',b,12)[0]
 doc=json.loads(b[20:20+l]);data=bytearray(b[28+l:])
def arr(i):
 a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']]
 n={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]
 return np.frombuffer(data,{5126:'f',5125:'I',5123:'H'}[a['componentType']],n*a['count'],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
def fields(m):
 p=m['primitives'][0];a=p['attributes']
 return [arr(a[k]).astype(float) for k in ['POSITION','NORMAL','TEXCOORD_0']]+[arr(p['indices']).reshape(-1,3).astype(int)]
def unit(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-10)
def attribute(x):
 x=np.ascontiguousarray(x)
 i=len(doc['bufferViews']);j=len(doc['accessors'])
 n=1 if x.ndim==1 else x.shape[1]
 doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=x.nbytes,target=34963 if n==1 else 34962))
 data.extend(x.tobytes());data.extend(bytes(-len(data)%4))
 a=dict(bufferView=i,componentType={'f':5126,'I':5125,'H':5123,'B':5121}[x.dtype.char],count=len(x),type='SCALAR' if n==1 else 'VEC'+str(n))
 if x.dtype.char=='B':a['normalized']=True
 if n==3:a.update(min=x.min(0).tolist(),max=x.max(0).tolist())
 doc['accessors'].append(a)
 return j
def save(key):
 doc['buffers'][0]['byteLength']=len(data)
 b=json.dumps(doc,separators=(',',':')).encode();b+=b' '*(-len(b)%4)
 Path('assets/macro/'+key+'.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(b)+len(data),len(b),b'JSON')+b+struct.pack('<I4s',len(data),b'BIN\0')+data)
from mathutils.bvhtree import BVHTree
from mathutils import Vector
def adjacency(f,count):
 i=f.ravel();j=np.roll(f,1,1).ravel()
 deg=np.maximum(1,np.bincount(i,minlength=count))
 def avg(x):
  return np.stack([np.bincount(i,weights=u[j],minlength=count)/deg for u in x.T],1)
 return avg
def curved_edges(v,n,uv,f):
 # Hermite midpoint on curved edges. Weld for the geometric decision, split for UVs.
 pos,inv=np.unique(v,axis=0,return_inverse=True);inv=inv.ravel()
 normals=np.zeros_like(pos);np.add.at(normals,inv,n)
 normals=unit(normals)
 pairs=np.stack((f,np.roll(f,-1,1)),2).reshape(-1,2)
 edge,idx=np.unique(np.sort(pairs,axis=1),axis=0,return_inverse=True)
 a,b=inv[edge].T
 d=pos[b]-pos[a];length=np.linalg.norm(d,axis=1)
 dot=(normals[a]*normals[b]).sum(1)
 select=(length>.036)&(dot<.89)&(dot>.14)
 a=a[select];b=b[select];d=d[select]
 bend=((d*normals[b]).sum(1)[:,None]*normals[b]-(d*normals[a]).sum(1)[:,None]*normals[a])*.125
 bend*=np.minimum(1,.002/np.maximum(np.linalg.norm(bend,axis=1,keepdims=True),1e-9))
 mid=np.where(select,np.cumsum(select)+len(v)-1,-1)[idx.ravel()].reshape(-1,3)
 v=np.vstack((v,(pos[a]+pos[b])*.5+bend))
 n=np.vstack((n,unit(n[edge[select]].sum(1))))
 uv=np.vstack((uv,uv[edge[select]].mean(1)))
 F=[]
 for face,cuts in zip(f,mid):
  count=(cuts>=0).sum()
  if count==0:F.append(face);continue
  k=int(np.argmax(cuts)) if count==1 else (int(np.argmin(cuts))+1)%3 if count==2 else 0
  a,b,c=np.roll(face,-k);x,y,z=np.roll(cuts,-k)
  if count==1:F.extend([[a,x,c],[x,b,c]])
  elif count==2:F.extend([[a,x,c],[x,b,y],[x,y,c]])
  else:F.extend([[a,x,z],[x,b,y],[z,y,c],[x,y,z]])
 return v,n,uv,np.array(F)
def refine(v,n,uv,f,key,mi,scale):
 # Work on welded positions so UV cuts do not open. Preserve the original split normals at creases.
 w,inv=np.unique(v,axis=0,return_inverse=True);inv=inv.ravel()
 avg=adjacency(inv[f],len(w))
 q=w.copy()
 if key!='lotusHero' and (key!='rebuilt' or not mi):
  for a in [.31,-.275,.28,-.24]:
   q+=a*(avg(q)-q)
  diff=q-w
  lim=(.002 if key=='rebuilt' else .0034)/scale
  q=w+diff*np.minimum(1,lim/np.maximum(np.linalg.norm(diff,axis=1,keepdims=True),1e-9))
 elif key=='rebuilt':
  # Subtle deformation on the inset paper, shared across both sides and all gores.
  x,y,z=w.T
  q-=unit(w)*(.0017+.00095*np.sin(x*22+y*6)*np.sin(z*13-y*7)+.00053*np.sin(11*x+29*y+3*z))[:,None]
 v=q[inv]
 if key=='lotusHero' and mi>=2:
  width=len(v)//43
  assert width in (19,25)
  edge=np.r_[np.arange(0,len(v),width),np.arange(width-1,len(v),width)]
  # Turn both long edges inward, giving the sheet a visible return without doubling the whole petal.
  start=len(v);root=v[edge]-.005*n[edge]
  root+=.0018*unit(v[edge+np.repeat([1,-1],43)]-v[edge])
  v=np.vstack((v,root));uv=np.vstack((uv,uv[edge]))
  side=unit(v[edge]-v[edge+np.repeat([1,-1],43)])
  n=np.vstack((n,side))
  extra=[]
  for a in range(86):
   if a in (42,85):continue
   i,j=edge[a:a+2];k=start+a
   extra.extend([[i,k,k+1],[i,k+1,j]] if a<43 else [[j,k+1,k],[j,k,i]])
  f=np.vstack((f,extra))
 elif key!='lotusHero':
  a,b,c=v[f].transpose(1,0,2)
  fn=unit(np.cross(b-a,c-a))
  sums=np.zeros_like(w)
  for k in range(3):np.add.at(sums,inv[f[:,k]],fn)
  smooth=unit(sums)[inv]
  weight=np.clip(((n*smooth).sum(1,keepdims=True)-.46)*1.32,0,.64)
  n=unit(n*(1-weight)+smooth*weight)
 if key=="rebuilt" and mi==0:return curved_edges(v,n,uv,f)
 return v,n,uv,f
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
    # Closed crossed lashings: ray-fit a complete loop, bridging small grooves under tension.
    M=24
    phase=np.arange(M)*2*np.pi/M
    rays=np.cos(phase[:,None])*Z+np.sin(phase[:,None])*T
    r=[]
    for d in rays:
     hit=tree.ray_cast(mid+d*.105,-d,.122)[0]
     r.append(max(.031,min(.079,np.dot(np.array(hit)-mid,d))) if hit else .042)
    r=np.array(r)
    for _ in range(4):
     r=np.maximum(r,(np.roll(r,1)+np.roll(r,-1))*.48)
    r=.5*r+.25*(np.roll(r,1)+np.roll(r,-1))
    r+=.0025+(.007 if k>=3 else 0)*np.exp(-9*np.sin(phase)**2)
    path=mid+rays*r[:,None]+B*(.0014*np.sin(phase*3+k))[:,None]
    for j,p in enumerate(path):
     D=unit(path[(j+1)%M]-path[j-1])
     R=unit(np.cross(D,B));b=np.cross(R,D)
     for i in range(5):
      a=i*np.pi*.4+.14*np.sin(phase[j]*3)
      normal=np.cos(a)*R+np.sin(a)*b
      l=len(V);nxt=l+1 if i<4 else l-4
      V.append(p+normal*.0041);N.append(normal);U.append((j/M,i/5))
      off=5 if j<M-1 else -5*(M-1)
      F.extend([[l,l+off,nxt+off],[l,nxt+off,nxt]])
 print('bindings',knots,len(F),flush=True)
 meshes.append(list(map(np.array,(V,N,U,F))))
 doc['nodes'].append(dict(mesh=len(doc['meshes']),name='LASH'))
 doc['scenes'][0]['nodes'].append(len(doc['nodes'])-1)
 doc['meshes'].append(dict(name='LASH',primitives=[dict(attributes={})]))

def bake(key):
 read(key);t=time.time()
 scale=doc['nodes'][0].get('scale',[1])[0]
 meshes=[refine(*fields(m),key,i,scale) for i,m in enumerate(doc['meshes'])]
 if key=='rebuilt':addLash(meshes)
 coords=[];faces=[];kind=[];base=0
 for i,(v,n,uv,f) in enumerate(meshes):
  coords.extend((v*scale).tolist());faces.extend((f+base).tolist());base+=len(v)
  kind.extend([i]*len(f))
 tree=BVHTree.FromPolygons(coords,faces,all_triangles=True)
 # Cosine-weighted integration over fixed world directions. Store diffuse visibility,
 # warm and cool first-bounce energy, and visibility toward the internal lamp.
 count=40
 a=np.arange(count)*2.39996323;y=(np.arange(count)+.5)*2/count-1
 dirs=np.stack([np.cos(a)*np.sqrt(1-y*y),y,np.sin(a)*np.sqrt(1-y*y)],1)
 if key in ('core','bloom','caseR'):dirs=dirs[:,[0,2,1]]*[1,1,-1]
 D=list(map(Vector,dirs));up=Vector((0,0,-1) if key in ('core','bloom','caseR') else (0,1,0))
 light=Vector((0,1.92,0)) if key=='lotusHero' else Vector((0,0,0))
 cast=tree.ray_cast
 for mi,(v,n,uv,f) in enumerate(meshes):
  p=doc['meshes'][mi]['primitives'][0];att=p['attributes']
  for k,x in zip(['POSITION','NORMAL','TEXCOORD_0'],[v,n,uv]):
   if k in att and len(arr(att[k]))==len(x):
    arr(att[k])[:]=x
    if k=='POSITION':doc['accessors'][att[k]].update(min=x.min(0).tolist(),max=x.max(0).tolist())
   else:att[k]=attribute(x.astype('f'))
  if 'indices' not in p or len(arr(p['indices']))!=f.size:p['indices']=attribute(f.ravel().astype('H' if len(v)<65536 else 'I'))
  out=np.zeros((len(v),4))
  for ix,(xyz,norm) in enumerate(zip(v*scale,n)):
   N=Vector(norm);origin=Vector(xyz)+N*.0011
   w=occ=warm=cold=0.
   for d in D:
    c=N.dot(d)
    if c<=0:continue
    w+=c
    hit,hn,idx,dist=cast(origin,d,.68)
    if idx is None or (key=='rebuilt' and mi==0 and kind[idx] in (1,2)):continue
    form=c/(1+(dist/.245)**2)
    occ+=form
    # Approximate diffuse radiance returned by the hit surface, under a hemispherical sky.
    energy=form*(.32+.68*max(0,hn.dot(up)))
    cold+=energy
    warm+=form*(.28+.72*abs(hn.dot((light-hit).normalized()))) if kind[idx]>=int(key=='lotusHero')+1 else energy*.42
   source=1.
   if key=='lotusHero' or (key=='rebuilt' and mi in (1,2)):
    point=Vector(xyz)
    source=0
    for delta in D[::4]:
     L=light+delta*.19-point;d=L.normalized()
     _,_,idx,dist=cast(point+d*.006,d,L.length)
     source+=(1. if idx is None else .18 if kind[idx]<int(key=='lotusHero')+1 else .54)/10
   out[ix]=(1-occ/max(.01,w),warm/max(.01,w),cold/max(.01,w),source)
  avg=adjacency(f,len(v))
  if key=='lotusHero' and mi>=2:
   for _ in range(3):out=.54*out+.46*avg(out)
  out=.56*out+.44*avg(out)
  att['_IRR']=attribute(np.clip(np.round(out*255),0,255).astype('B'))
  if mi<3:print(key,mi,len(v),len(f),np.round(out.mean(0),3),round(time.time()-t,2),flush=True)
 save(key)
if __name__=='__main__' and '--' in sys.argv:
 for key in sys.argv[sys.argv.index('--')+1:]:bake(key)
