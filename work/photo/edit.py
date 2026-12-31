from pathlib import Path
def edit(file,*pairs):
 p=Path(file+'.js')
 s=(Path('work/photo/before')/p).read_text('utf8')
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b,1)
 p.write_text(s,'utf8')
edit('museum',('// Preserve the gallery\'s Neutral response at 1.04 and the drum\'s linear output at 1.','// Continuous exposure between galleries and the dimmer lotus chamber.'),
(''' if(toneMappingExposure>1.0){
  float gallery=smoothstep(1.0,1.04,toneMappingExposure);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,toneMapping(gl_FragColor.rgb),gallery);
 }''',''' {
  float gallery=smoothstep(1.0,1.04,toneMappingExposure);
  vec3 light=max(vec3(0.),gl_FragColor.rgb);
  float lum=dot(light,vec3(.2126,.7152,.0722));
  // Slightly cool the indirect light, retain the amber emission spectrum.
  light*=mix(vec3(.92,1.,1.13),vec3(1.),smoothstep(.015,.31,lum));
  light*=mix(1.06,1.44,gallery)*(.88+.12*smoothstep(.01,.18,lum));
  vec3 high=max(light-.59,vec3(0.));
  gl_FragColor.rgb=min(light,vec3(.59))+high/(1.+high*2.44)+vec3(.0011,.0013,.00165);
 }'''),
('[.185,.76,.32,.76*(1-.63*levels.form.value),.86,.62]','[.23,.58,.29,.57*(1-.63*levels.form.value),.61,.62]'),
('2.24*w[3]','3.65*w[3]'))
edit('architecture',('emissiveIntensity:.78','emissiveIntensity:3.2'),('key01.userData.base = 288','key01.userData.base = 365'),('key01.shadow.intensity = .62','key01.shadow.intensity = .78'),('0xffe6cb, .68, .92, 112','0xfff1da, .62, .91, 165'),('0xdce6f2, .82, .96, 21','0xdce6ff, .94, .94, 32'),
('finish.envMapIntensity = .24','''finish.envMapIntensity = .24
      // Seat rows and steel feet, in the same world coordinates as facilities().
      finish.onBeforeCompile = s => {
        s.vertexShader='varying vec3 seatP;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nseatP=(modelMatrix*vec4(position,1.)).xyz;')
        s.fragmentShader='varying vec3 seatP;\\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
          vec2 q=abs(seatP.xz-vec2(13.2,19.75));
          vec2 row=abs(q-vec2(3.26,.6));
          float shade=length(max(row-vec2(1.68,.18),0.));
          vec2 foot=abs(q-vec2(3.26,.6+.04*sign(19.75-seatP.z)));
          float contact=length(vec2(min(abs(foot.x-.56),abs(foot.x-1.66)),foot.y));
          outgoingLight+=vec3(.057,.051,.045)*exp(-.13*q.x*q.x-.058*pow(abs(seatP.z-25.),2.));
          outgoingLight*=(1.-.68*exp(-6.*shade*shade))*(1.-.84*exp(-65.*contact*contact));
          #include <opaque_fragment>`)
      }'''))
edit('materials',('emissiveIntensity:.42','emissiveIntensity:1.68'),('emissiveIntensity:.3,','emissiveIntensity:1.28,'),('normalScale:.14, envMapIntensity:.62','normalScale:.23, envMapIntensity:.56'),('color:0xd4d0c8, roughness:1','color:0xd4d0c8, roughness:.79'),
('(.038+.135*exp(-2.35*d))','(.046+.43*exp(-2.5*d))'),('(.036+.16*exp(-.43','(.034+.39*exp(-.58'),
('outgoingLight += diffuseColor.rgb * vec3(.22,.165,.105) * wash;', '''outgoingLight += diffuseColor.rgb * vec3(.26,.204,.15) * wash;
        // Strip-light spill, vaulted falloff and bounce from the cinema screen.
        if(aoWp.x<13.1 && aoWp.z<13.1){
          float strip=abs(mod(aoWp.z+1.5,4.)-2.);
          outgoingLight+=diffuseColor.rgb*vec3(.54,.53,.51)*exp(-.29*abs(9.7-y))*(.46+.54*exp(-1.2*strip*strip));
        }
        if(aoWp.x>35. && aoWp.z<5.){
          float dy=mod(aoWp.z+1.4,2.9)-1.45;
          outgoingLight+=diffuseColor.rgb*vec3(.31,.26,.195)*exp(-dy*dy*.84-.53*(y-3.55)*(y-3.55));
        }
        outgoingLight*=.76+.24*smoothstep(0.,.85,y);'''),
('outgoingLight+=vec3(.084,.106,.14)*reflection;', '''float mullion=abs(mod(glass.y-5.4,2.4)-1.2);
            outgoingLight+=vec3(.145,.19,.25)*reflection*(.81+.19*exp(-mullion*mullion*1.6));
            vec2 sunPatch=abs(flWp.xz-vec2(30.05,18.16));
            float aperture=(1.-smoothstep(1.17,2.26,sunPatch.x))*(1.-smoothstep(9.7,11.3,sunPatch.y));
            outgoingLight+=diffuseColor.rgb*vec3(.51,.49,.425)*aperture;'''),
('vec3 reflCol = vec3(0.);','''// Intersect the reflected ray with the seven real ceiling diffusers.
          vec2 ceilingHit=flWp.xz+R.xz*(10.36/max(.04,R.y));
          float distanceToStrip=abs(mod(ceilingHit.y+1.5,4.)-2.);
          float span=(1.-smoothstep(10.,13.,abs(ceilingHit.x-1.)))*(1.-smoothstep(12.,15.,abs(ceilingHit.y+3.5)));
          float smear=.48+.77*(1.-gloss);
          outgoingLight+=vec3(.21,.195,.17)*span*exp(-distanceToStrip*distanceToStrip/(smear*smear))*(.22+fres)*hallMask*reflectionLevel;
          vec3 reflCol = vec3(0.);'''),('(.065 + fres) * (.34 + .54*gloss)','(.12 + fres) * (.51 + .62*gloss)'))
