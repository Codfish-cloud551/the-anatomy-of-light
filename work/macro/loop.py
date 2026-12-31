from pathlib import Path
p=Path('tools/macro-bake.py')
s=p.read_text('utf8')
s=s[:s.index('    path=[]')]+'''    # Closed crossed lashings: ray-fit a complete loop, bridging small grooves under tension.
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
    base=len(V)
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
''' +s[s.index(" print('bindings'"):]
s=s.replace("if key=='rebuilt' and mi in (1,2)","if key=='rebuilt' and mi in (1,2)")
p.write_text(s,'utf8')
