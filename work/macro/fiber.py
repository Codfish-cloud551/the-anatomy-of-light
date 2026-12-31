from pathlib import Path
p=Path('tools/macro-bake.py')
s=p.read_text('utf8').replace('def refine(v,n,uv,f,key,mi,scale):','''def curved_edges(v,n,uv,f):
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
def refine(v,n,uv,f,key,mi,scale):''').replace(' return v,n,uv,f\ndef addLash',' if key=="rebuilt" and mi==0:return curved_edges(v,n,uv,f)\n return v,n,uv,f\ndef addLash')
p.write_text(s,'utf8')
p=Path('paper.js')
s=p.read_text('utf8').replace('   return\n  }\n  const lotus',r'''   n.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec4 winding;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec2 angle=6.2831853*uv;
     winding=vec4(cos(angle),sin(angle));`)
    s.fragmentShader='varying vec4 winding;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float twist=atan(winding.z,winding.x)*54.+atan(winding.w,winding.y)*3.;
     float strand=cos(twist);
     float fade=1.-smoothstep(1.1,3.,fwidth(twist));
     diffuseColor.rgb*=.98+fade*(.23*strand-.08*cos(twist*2.));
     `)
   }
   return
  }
  const lotus''').replace('diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.224,.105),.32)*clamp(.98+1.84*(g-.526),.68,1.22);','''float across=mix(meridian.y,hoop.y,1.-smoothstep(.014,.046,ring));
     float fibre=across*1870.+sin(caneP.y*31.+caneP.x*23.)*1.7;
     float fibreContrast=(.075*sin(fibre)+.045*sin(fibre*1.57))*(1.-smoothstep(.45,2.4,fwidth(fibre)));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.218,.101),.36)*clamp(.96+2.32*(g-.526)+fibreContrast,.66,1.25);''')
p.write_text(s,'utf8')
