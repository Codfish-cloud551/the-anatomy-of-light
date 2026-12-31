from pathlib import Path
def patch(name,*pairs):
 p=Path(name+'.js')
 s=p.read_text('utf8')
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b,1)
 p.write_text(s,'utf8')
patch('museum',('light*=mix(1.06,1.44,gallery)*(.88+.12*smoothstep(.01,.18,lum));','''float toe=.16+.84*lum/(.048+lum);
  light*=mix(1.08,1.46*toe,gallery);
  light*=mix(1.,.77,smoothstep(.39,1.28,lum)*gallery);'''),('vec3(.0011,.0013,.00165)','vec3(.0007,.0008,.001)'),
('base*key01W','base*key01W'))
patch('materials',('float d = abs(mod(soffit.z+1.5,4.)-2.);','''float d = abs(mod(soffit.z+1.5,4.)-2.);
          float rim=min(11.85-abs(soffit.x-1.),2.-d);
          outgoingLight*=.48+.52*smoothstep(.14,.76,rim);'''),
('(.046+.43*exp(-2.5*d))','(.024+.42*exp(-2.5*d))*(.45+.55*smoothstep(.04,.94,rim))'),
('outgoingLight*=.76+.24*smoothstep(0.,.85,y);','''float ceilingH=aoWp.x<4. && aoWp.z>13.1 ? 4.4 : aoWp.x>35. && aoWp.z<5. ? 6.2 : aoWp.x>22. ? 9.6 : 10.4;
        outgoingLight*=(.69+.31*smoothstep(0.,.85,y))*(.54+.46*smoothstep(0.,.92,ceilingH-y));'''),
('diffuseColor.rgb = diffuse * bronze * (.72 + .28*col);','''bronze*=.53+.47*smoothstep(.06,.55,triP.y);
          bronze*=1.-.39*exp(-64.*abs(lip-.052));
          diffuseColor.rgb = diffuse * bronze * (.52 + .48*col);'''),
('1.-.68*texture2D(islandContact,flWp.xz/28.+.5).a','1.-.94*texture2D(islandContact,flWp.xz/28.+.5).a'),
('vec3(.51,.49,.425)*aperture','vec3(.33,.32,.305)*aperture'),
('vec3(.12,.144,.17)','vec3(.19,.225,.29)'),
('vec3(.039,.037,.034)','vec3(.022,.02,.017)*(.52+.48*cos(soffit.x*1.42))'))
patch('exhibits',('[[8,.62],[2,.95]]','[[15,.57],[5,.79],[1.4,.97]]'))
patch('architecture',('base = 365','base = 305'),('vec3(.057,.051,.045)','vec3(.024,.022,.019)'))
