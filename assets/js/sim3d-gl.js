/* Project Technology Simulation — 3D renderer (site v3.5, 2026-12). WebGL 2, no library.
   Forward rendering: sky, a sun with a shadow map (hardware PCF), hemisphere ambient light, contact darkening at the foot of
   every wall, crisp outlines and procedural surface detail (precast joints, cladding ribs, louvres, glazing, rack doors, fins,
   switchgear cubicles, raised-floor tiles, grass, asphalt…) worked out per pixel from each face's own metre coordinates.
   Moving parts: fans turn in the vertex shader, flows run as pulses along tubes (power, water, data), projected waves follow air routes, particles drift
   (air, plumes, exhaust, smoke, water, gas). Per-kind and per-flow states (greyed, highlighted, changed, on/off) are uniforms,
   so a slide or a process step never rebuilds the model.
   Vertex layouts — static: pos f32×3 | normal i8×4 | colour u8×4 | uv f32×4 (u, v, U−u, V−v metres) | ids u8×4 (kind, floor, material, flags)
                    fan: centre f32×3 | blade offset f32×2 | colour u8×4 | ids u8×4 (kind, floor, axis, speed) | pad
                    tube: pos f32×3 | normal i8×4 | colour u8×4 | distance f32 | ids u8×4 (kind, floor, group, flags) | pad
                    particle: pos f32×3 | colour u8×4 | size f32
   Public: window.DC3DGL.create(canvas) → renderer | null. */
(function (g) {
  'use strict';
  var NK = 64, NG = 120;   /* kinds, flow groups */

  var HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
  var VS_MAIN = HEAD + 'uniform vec3 uSpan;' +
    'layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aU;layout(location=4) in uvec4 aI;' +
    'uniform mat4 uVP;uniform mat4 uLVP;uniform float uX;uniform float uCut;uniform vec4 uS[' + NK + '];' +
    'uniform vec4 uHinge;uniform float uPull;out vec3 vP;out vec3 vN;out vec4 vC;out vec4 vU;out vec4 vL;out vec3 vS;flat out uint vM;flat out uint vF;' +
    'void main(){vec3 p=aP;p.y+=(uSpan.x>0.?clamp(floor((aP.y+.08)/uSpan.x),0.,uSpan.y):float(aI.y))*uX;vec4 s=uS[aI.x];vN=aN.xyz;' +
    'if((aI.w&8u)!=0u){float angle=uHinge.z;mat2 rot=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));p.xz=uHinge.xy+rot*(p.xz-uHinge.xy);vN.xz=rot*vN.xz;}' +
    'if((aI.w&16u)!=0u)p.x+=uPull;vP=p;vC=aC;vU=aU;vS=s.xyz;vM=aI.z;vF=aI.w;' +
    'vL=uLVP*vec4(p+aN.xyz*.06,1.);gl_Position=uVP*vec4(p,1.);if(float(aI.y)>uCut||s.w>.5||((aI.w&32u)!=0u&&uHinge.w>.001))gl_Position=vec4(2.,2.,2.,1.);}';
  /* materials (aI.z): 0 plain 1 precast wall 2 metal cladding 3 louvre 4 curtain glass 5 rack front 6 grille 7 fins 8 grass 9 asphalt 10 gravel roof
     11 floor tiles 12 perforated tiles 13 cable tray 14 paving 15 roof membrane 16 insulated pipe 17 screen 18 containment 19 cubicles 20 battery
     21 generator enclosure 22 container 23 foliage 24 tank 25 concrete 26 steel 27 glow 28 fence mesh 29 window band 30 road mark 31 tower casing 32 water
     33 brick-like block 34 coil (V-coil face) */
  var FS_MAIN = HEAD + 'precision highp sampler2DShadow;uniform vec3 uSpan;' +
    'in vec3 vP;in vec3 vN;in vec4 vC;in vec4 vU;in vec4 vL;in vec3 vS;flat in uint vM;flat in uint vF;' +
    'uniform sampler2D uAtlas;uniform sampler2DShadow uSh;uniform float uShOn;uniform float uShTx;uniform float uShB;uniform vec3 uSun;uniform vec3 uE;uniform vec3 uFogC;uniform vec2 uFog;uniform float uA;uniform float uT;uniform float uLit;uniform vec3 uSky;uniform vec3 uGnd;uniform float uNight;uniform vec3 uRackMin,uRackMax;' +
    'out vec4 o;' +
    'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}' +
    /* line every per metres, width w; fades out where lines would be denser than the pixels */
    'float ln(float x,float per,float w){float fw=max(fwidth(x),1e-5);float d=abs(fract(x/per+.5)-.5)*per;return(1.-smoothstep(w*.5,w*.5+fw,d))*(1.-smoothstep(per*.25,per*.5,fw));}' +
    'float band(float x,float per,float on){float fw=max(fwidth(x),1e-5);float f=fract(x/per);float a=smoothstep(0.,fw/per,f)-smoothstep(on,on+fw/per,f);return a*(1.-smoothstep(per*.3,per*.6,fw));}' +
    'float dots(vec2 q,float per,float r){vec2 fw=max(fwidth(q),vec2(1e-5));vec2 c=(fract(q/per)-.5)*per;float d=length(c);float a=1.-smoothstep(r,r+max(fw.x,fw.y),d);return a*(1.-smoothstep(per*.25,per*.5,max(fw.x,fw.y)));}' +
    'float shd(){vec3 q=vL.xyz/vL.w*.5+.5;if(q.x<=.001||q.x>=.999||q.y<=.001||q.y>=.999||q.z>=1.)return 1.;float b=uShB,t=uShTx;' +
    'float s=texture(uSh,vec3(q.xy+vec2(-.6,-.6)*t,q.z-b))+texture(uSh,vec3(q.xy+vec2(.6,-.6)*t,q.z-b))+texture(uSh,vec3(q.xy+vec2(-.6,.6)*t,q.z-b))+texture(uSh,vec3(q.xy+vec2(.6,.6)*t,q.z-b));return s*.25;}' +
    'void main(){' +
    'vec3 c=vC.rgb*vC.rgb;float a=vC.a,u=vU.x,v=vU.y,U=vU.x+vU.z,V=vU.y+vU.w,spec=.05,gl=24.,em=0.;vec3 n=normalize(vN);if(dot(n,uE-vP)<0.)n=-n;' +
    'if(uSpan.x>0.&&vP.y>uSpan.z)discard;if((vF&4u)!=0u&&all(greaterThan(vP,uRackMin))&&all(lessThan(vP,uRackMax)))discard;uint m=vM;' +
    'if(m>=100u){float ix=float(m-100u);vec2 uv=vec2(u/max(U,.0001),1.-v/max(V,.0001));if(m==164u||m==169u)uv.x*=2.;vec2 cell=ix>=80.?vec2(8.+mod(ix,2.),floor((ix-80.)/2.)):vec2(mod(ix,8.),floor(ix/8.));vec4 ink=textureLod(uAtlas,(cell+uv*.976+.012)/vec2(10.,10.),clamp(log2(max(.1,192.*max(fwidth(uv.x),fwidth(uv.y)))),0.,5.));if(ink.a<.48)discard;c=ink.rgb*ink.rgb;spec=.065;em=(m>=164u&&m<=168u)?.86:(m==102u||m==104u||m>=180u)?.38:.1;}' +
    'else if(m==1u){c*=1.-.13*max(ln(u,3.,.035),ln(v,1.5,.035));c*=.95+.08*vn(vec2(u,v)*1.7);}' +
    'else if(m==2u){float rib=smoothstep(.13,.31,abs(fract(u/.19)-.5));c*=mix(.913,.71+.31*rib,1.-smoothstep(.012,.12,fwidth(u)));c*=1.-.13*max(ln(u,1.52,.029),ln(v,2.2,.024));spec=.157;gl=52.;}' +
    'else if(m==3u){float s=fract(v/.14);c*=mix(.58,1.04,smoothstep(.05,.55,s));c*=1.-.25*ln(u,1.2,.05);}' +
    'else if(m==4u){vec3 Vd=normalize(uE-vP);float fr=pow(1.-max(dot(n,Vd),0.),3.);vec3 sky=mix(vec3(.30,.42,.55),vec3(.80,.88,.95),clamp(.5+.5*reflect(-Vd,n).y,0.,1.));' +
    'c=mix(c,sky*sky,.45+.4*fr);c*=1.-.65*max(ln(u,1.5,.07),ln(v,1.4,.08));spec=.5;gl=90.;}' +
    /* rack front: perforated door, rack seams, and the status LEDs of the servers behind it blinking at their own rates */
    'else if(m==5u){float rw=U/max(1.,floor(U/.6+.5));float sx=ln(u,rw,.035);float dt=dots(vec2(u,v),.045,.012);c=mix(c,vec3(.094,.112,.138),.26);c*=1.-.78*sx;c=mix(c,c*.55,dt*.6);' +
    'vec2 cl=floor(vec2(u/.6,v/.0889));float hs=h21(cl+floor(vP.xz*.31)*7.13);vec2 q=vec2(fract(u/.6)*.6,fract(v/.0889)*.0889);' +
    'float fwl=max(fwidth(u),fwidth(v));float ld=(1.-smoothstep(.008,.008+fwl,length(q-vec2(.075,.044))))*step(.32,hs)*step(.15,v)*step(v,V-.28)*(1.-smoothstep(.006,.02,fwl));' +
    'float bl=step(.42,fract(uT*(.4+hs*2.3)+hs*9.1));vec3 lc=hs>.93?vec3(1.,.62,.1):(hs>.62?vec3(.25,.6,1.):vec3(.2,1.,.45));' +
    'float ld2=(1.-smoothstep(.006,.006+fwl,length(q-vec2(.102,.044))))*step(.15,v)*step(v,V-.24)*(1.-smoothstep(.008,.03,fwl));c*=1.-.32*ln(v,.0889,.005);c=mix(c,lc*(.45+.95*bl),ld);c=mix(c,vec3(.09,.83,.4),ld2);em=max(em,max(ld*bl,ld2));' +
    'c*=1.-.35*(1.-smoothstep(.0,.06,v))-.35*(1.-smoothstep(.0,.06,V-v));spec=.18;gl=50.;}' +
    /* server bezel (1U modules): drive bays on the left, vents on the right, blinking status LEDs */
    'else if(m==35u){float uh=.0445;vec2 q=vec2(u,fract(v/uh)*uh);float seam=ln(v,uh,.003);c*=1.-.5*seam;' +
    'float bay=step(.02,q.x)*step(q.x,.28)*(1.-ln(q.x,.035,.004)*.7);c=mix(c,c*1.6,bay*.35);c=mix(c,c*.6,dots(vec2(u,v),.012,.003)*step(.3,q.x));' +
    'float hs=h21(vec2(floor(v/uh),floor(vP.x*3.+vP.z*5.)));float d1=length(q-vec2(.012,uh*.5));float ld=1.-smoothstep(.0035,.0035+fwidth(u),d1);' +
    'float bl=step(.4,fract(uT*(.6+hs*3.)+hs*5.));c=mix(c,(hs>.9?vec3(1.,.55,.1):vec3(.2,.95,.45))*(.3+bl),ld);em=ld*bl;spec=.25;gl=40.;}' +
    /* switch: rows of ports with link LEDs */
    'else if(m==36u){vec2 q=vec2(fract(u/.0135)*.0135,fract(v/.0222)*.0222);float pt=step(.002,q.x)*step(q.x,.0115)*step(.003,q.y)*step(q.y,.0155);c=mix(c,vec3(.02,.02,.03),pt*.85);' +
    'float hs=h21(floor(vec2(u/.0135,v/.0222))+floor(vP.xz*3.));float ld=(1.-step(.0035,abs(q.y-.019)))*step(.004,q.x)*step(q.x,.0095);float bl=step(.5,fract(uT*(2.+hs*6.)+hs*3.));' +
    'c=mix(c,vec3(.2,1.,.4)*(.3+bl),ld*step(.35,hs)*(1.-smoothstep(.003,.008,fwidth(u))));em=ld*bl*step(.35,hs);spec=.2;}' +
    /* power shelf: PSU modules with fan grilles and green LEDs */
    'else if(m==37u){float mod1=ln(u,.1,.004);c*=1.-.5*mod1;c=mix(c,c*.55,dots(vec2(u,v),.008,.0025)*step(.04,fract(u/.1)*.1));float ld=1.-smoothstep(.003,.003+fwidth(u),length(vec2(fract(u/.1)*.1-.015,v-.022)));c=mix(c,vec3(.2,1.,.4),ld);em=ld;}' +
    /* blanking panel and 8U GPU server bezel (honeycomb), storage shelf (drive caddies) */
    'else if(m==38u){c*=1.-.35*ln(v,.0445,.002);}' +
    'else if(m==39u){c=mix(c,c*.45,dots(vec2(u,v),.009,.0028));c*=1.-.5*ln(v,.356,.004);float hs=h21(vec2(floor(v/.356),floor(vP.x*2.+vP.z*3.)));float ld=(1.-smoothstep(.004,.004+fwidth(u),length(vec2(u-.02,fract(v/.356)*.356-.3))));float bl=step(.3,fract(uT*(.3+hs)+hs*4.));c=mix(c,vec3(.3,.6,1.)*(.4+bl),ld);em=ld*bl;}' +
    'else if(m==40u){vec2 q=vec2(fract(u/.035)*.035,fract(v/.0889)*.0889);c*=1.-.45*max(ln(u,.035,.002),ln(v,.0889,.003));float hs=h21(floor(vec2(u/.035,v/.0889))+floor(vP.xz*2.));float ld=1.-smoothstep(.002,.002+fwidth(u),length(q-vec2(.0175,.075)));float bl=step(.55,fract(uT*(1.5+hs*5.)+hs*7.));c=mix(c,vec3(.25,.8,1.)*(.3+bl),ld*step(.2,hs));em=ld*bl*step(.2,hs);}' +
    /* flashing beacon (alarm strobes, aircraft-warning lights) */
    'else if(m==41u){float bl=step(.7,fract(uT*1.3+vP.x*.13));c=mix(c*.6,vec3(1.,.15,.1),bl);em=bl;}' +
    'else if(m==6u){c*=1.-.32*max(ln(u,.12,.025),ln(v,.12,.025));spec=.1;}' +
    'else if(m==7u){c*=.62+.42*smoothstep(.15,.85,abs(fract(u/.07)-.5)*2.);spec=.15;}' +
    'else if(m==8u){float k=vn(vP.xz*.35)*.6+vn(vP.xz*2.1)*.4;c*=vec3(.429,.569,.467)*(.49+.53*k+.31*vn(vP.xz*.064)+.081*band(vP.x,6.,.5)+.244*h21(floor(vP.xz*41.)));}' +
    'else if(m==9u){float k=vn(vP.xz*3.1);c*=.71+.25*k+.114*h21(floor(vP.xz*23.));c*=1.-.107*band(vP.y+vP.z,3.3,.36);}' +
    'else if(m==10u){c*=.88+.2*h21(floor(vP.xz*9.));c*=1.-.08*max(ln(u,6.,.05),ln(v,6.,.05));}' +
    'else if(m==11u){c*=1.-.16*max(ln(u,.6,.018),ln(v,.6,.018));spec=.08;}' +
    'else if(m==12u){c*=1.-.18*max(ln(u,.6,.02),ln(v,.6,.02));c=mix(c,c*.62,dots(vec2(u,v),.06,.016));}' +
    'else if(m==13u){float r=ln(u,.3,.04);float sd=1.-smoothstep(.0,.04,min(v,V-v));c*=.75+.25*max(r,sd);c=mix(c,c*.45,1.-max(r,sd));a=max(r,sd)*a+(1.-max(r,sd))*a*.0;}' +
    'else if(m==14u){c*=1.-.18*max(ln(u,1.5,.02),ln(v,1.5,.02));c*=.817+.07*h21(floor(vec2(u,v)/1.5))+.062*vn(vec2(u,v)*2.35)+.074*h21(floor(vec2(u,v)*36.));}' +
    'else if(m==15u){c*=1.-.07*ln(u,1.,.04);c*=.96+.05*vn(vec2(u,v)*.8);}' +
    'else if(m==16u){c*=1.-.15*ln(v,1.,.05);spec=.25;gl=30.;}' +
    /* Video wall and desk displays, with different status, thermal and load panels.
       Each tile has one stable phase so traces remain continuous across pixels. */
    `else if(m==17u){
      vec2 xy=vec2(u/max(.001,U),v/max(.001,V))*vec2(U>4.?6.:1.,V>1.?2.:1.);
      vec2 q=fract(xy), tile=floor(xy);
      float seed=U>4.?tile.x+3.*tile.y:floor((vP.x-u)*1.5+.1);
      float grid=max(ln(q.x,.125,.002),ln(q.y,.166,.002));
      vec3 mint=vec3(.04,.65,.49), cyan=vec3(.05,.33,.74);
      vec3 col=vec3(.003,.013,.037)+grid*vec3(.005,.012,.021);
      float zone=mod(seed,4.);
      if(zone<.5){
        vec2 g=q*vec2(14.,8.);
        float heat=.46+.29*sin(seed+floor(g.x)*.58+floor(g.y)*.42+uT*.25)+.16*h21(floor(g));
        vec3 therm=mix(cyan,mint,heat);
        therm=mix(therm,vec3(.89,.43,.06),smoothstep(.71,.94,heat));
        col+=.69*therm*step(.13,fract(g.x))*step(.18,fract(g.y))*step(.11,q.y)*step(q.y,.75);
      }else if(zone<1.5){
        float bar=.22+.42*vn(vec2(floor(q.x*18.),seed+uT*.17));
        col+=mix(cyan,mint,q.y)*step(q.y,bar)*step(.09,q.y)*step(.23,fract(q.x*18.));
      }else if(zone<2.5){
        vec2 r=vec2((fract(q.x*2.)-.5)*.74,q.y-.43);
        float ring=1.-smoothstep(.026,.041,abs(length(r)-.231));
        float theta=atan(r.y,r.x);
        col+=ring*mix(vec3(.02,.067,.12),q.x>.5?cyan:mint,step(-1.4+.6*sin(uT*.3+seed),theta));
        col+=vec3(.4,.58,.77)*step(abs(r.y),.026)*step(abs(r.x),.07);
      }else{
        for(int j=0;j<2;j++){
          float k=float(j);
          float tr=.31+.24*k+.076*sin(q.x*7.+seed+uT*.45)+.034*sin(q.x*23.+uT+k);
          col+=(j==0?cyan:mint)*(1.-smoothstep(.005,.017,abs(q.y-tr)));
        }
      }
      col+=step(.82,q.y)*vec3(.012,.038,.067)+step(.86,q.y)*step(q.y,.901)*step(.25,fract(q.x*5.))*vec3(.078,.175,.25);
      col*=1.-.68*max(ln(q.x,1.,.02),ln(q.y,1.,.03));c=col;em=.74;}` +
    'else if(m==18u){float fr=max(ln(u,1.2,.05),ln(v,1.2,.05));fr=max(fr,1.-smoothstep(.0,.06,min(min(u,v),min(U-u,V-v))));c=mix(c,vec3(.72,.75,.8),fr);a=mix(a,1.,fr);spec=.3;}' +
    'else if(m==19u){float sx=ln(u,.8,.03);float hd=(1.-smoothstep(.0,.02,abs(v-1.75)));c*=1.-.45*sx;c*=1.-.25*hd;' +
    'float ind=dots(vec2(u+.2,v-1.92),.8,.025)*step(1.85,v)*step(v,2.);c=mix(c,vec3(.15,.75,.35),ind);em=ind;spec=.14;}' +
    'else if(m==20u){float sx=ln(u,.6,.03);c*=1.-.4*sx;float led=dots(vec2(u+.08,v),.6,.018)*step(1.65,v)*step(v,1.75);c=mix(c,vec3(.25,.9,.6),led);em=led;}' +
    'else if(m==21u){c*=1.-.25*max(ln(u,1.2,.03),ln(v,1.,.03));float lv=step(V-.9,v)*step(v,V-.2);c*=1.-lv*.3*smoothstep(.2,.8,fract(v/.1));spec=.2;}' +
    'else if(m==22u){c*=.84+.2*smoothstep(.1,.9,abs(fract(u/.28)-.5)*2.);spec=.15;}' +
    'else if(m==23u){vec2 pos=vP.xz+vP.y*vec2(.71,1.12);float k=vn(pos*2.8)*.48+vn(pos*9.2)*.52;float detail=h21(floor(pos*19.));float edge=abs(dot(normalize(uE-vP),n));if(edge<.12+.34*k&&k+.4*detail<.77)discard;c*=vec3(.577,.751,.669)*(.24+1.08*k+.51*detail)*(.72+.36*n.y);c+=vec3(.114,.167,.037)*smoothstep(.69,.94,k)*smoothstep(.03,.5,n.y);spec=.01;}' +
    'else if(m==24u){c*=1.-.175*max(ln(v,.75,.023),ln(u,1.4,.017));c*=.951+.069*vn(vP.xy*4.);spec=.256;gl=47.;}' +
    'else if(m==25u){c*=.82+.16*vn(vec2(u,v)*2.3)+.08*h21(floor(vec2(u,v)*14.));c*=1.-.154*max(ln(u,3.,.029),ln(v,1.5,.021));}' +
    'else if(m==26u){vec3 d=reflect(normalize(vP-uE),n);c*=.82+.18*smoothstep(-.25,.24,d.y);c+=vec3(.05,.067,.08)*exp(-abs(d.y)*6.);spec=.35;gl=60.;}' +
    'else if(m==27u){em=1.;}' +
    'else if(m==28u){float d1=abs(fract((u+v)/.06)-.5),d2=abs(fract((u-v)/.06)-.5);float w=1.-smoothstep(.06,.16,min(d1,d2));a*=mix(.05,1.,w)*(1.-smoothstep(.02,.05,max(fwidth(u),fwidth(v))))+.12;}' +
    'else if(m==29u){float w=step(.25,fract(v/3.4))*step(fract(v/3.4),.6);c=mix(c,vec3(.22,.32,.42),w*.85);c*=1.-.4*ln(u,1.5,.06)*w;spec=.3*w+.05;gl=80.;}' +
    'else if(m==30u){em=.25;}' +
    'else if(m==31u){float lo=step(v,2.6);c*=mix(1.,.72+.3*smoothstep(.1,.7,fract(v/.22)),lo);c*=1.-.12*(1.-lo)*ln(u,1.,.06);}' +
    'else if(m==32u){vec3 Vd=normalize(uE-vP);float fr=pow(1.-max(dot(n,Vd),0.),4.);c=mix(c,vec3(.55,.68,.78),.3+.5*fr);c*=.94+.1*vn(vP.xz*.6+uT*.2);spec=.7;gl=120.;}' +
    'else if(m==33u){c*=1.-.1*max(ln(u,.6,.02),ln(v,.3,.02));}' +
    'else if(m==34u){c*=.7+.34*smoothstep(.2,.8,abs(fract(u/.05)-.5)*2.);spec=.12;}' +
    `
    else if(m==45u){
      vec2 q=vec2(u,v)*2./vec2(U,V)-1.;
      float radius=length(q);
      float rail=min(min(abs(q.x),abs(q.y)),abs(abs(q.x)-abs(q.y))*.707);
      float ds=max(.002,fwidth(radius));
      float ring=abs(fract(radius*11.+.5)-.5)/11.;
      float wire=mix(.011,.027,smoothstep(.021,.097,ds));
      if(radius>1.|| (radius<.964 && radius>.196 && rail>.017 && (ds>.072 || ring>wire)))discard;
      c=mix(vec3(.045,.056,.07),c,.75*step(.013,rail))*mix(.33,1.,step(.21,radius));
      spec=.38;gl=54.;
    }
    else if(m==44u){
      // Perforated split rear doors, server fan grilles, cable managers and redundant PSU indicators.
      float sx=fract(u/.60)*.60,bay=fract(v/.0889)*.0889;
      float rail=1.-step(.035,min(sx,.6-sx));
      float seam=1.-step(.007,abs(sx-.30));
      float door=max(rail,seam),closeUp=1.-smoothstep(.003,.022,max(fwidth(u),fwidth(v)));
      vec2 pq=vec2(fract(u/.086)*.086-.043,bay-.04445);
      float ring=length(pq);
      float fan=(1.-smoothstep(.028,.032,ring))*step(.11,sx)*step(sx,.51);
      float hub=1.-smoothstep(.006,.008,ring);
      float blades=smoothstep(.02,.28,cos(7.*atan(pq.y,pq.x)+110.*ring));
      c=mix(vec3(.033,.045,.062),vec3(.065,.085,.115),fan);
      c*=1.-.59*closeUp*fan*blades*(1.-hub);
      c*=1.-.66*closeUp*dots(vec2(u,v),.009,.0027);
      c*=1.-.61*ln(v,.0889,.004);
      c=mix(c,vec3(.012,.018,.027),door);
      c+=vec3(.07)*ln(u,.60,.004);
      float ld=(1.-smoothstep(.0025,.0055,length(vec2(abs(sx-.30)-.223,bay-.045))))*closeUp;
      float status=step(.36,fract(uT*.84+h21(floor(vec2(u/.60,v/.0889)))));
      c=mix(c,vec3(.04,.92,.57),ld*(.43+.53*status));em=ld*.53;spec=.125;
    }
    else if(m==42u || m==43u){
      vec2 q=abs(vec2(u,v)/max(vec2(U,V),vec2(.001))*2.-1.);
      float d=m==43u?length(q):length(max(vec2(0.),q-.35))/.65;
      float f=1.-smoothstep(.04,1.,d);
      if(f<.009)discard;
      o=m==43u?vec4(vec3(1.,.812,.53),a*f*f*uNight*.48):vec4(.035,.048,.065,a*f*.83);
      return;
    }
    float ed=min(min(vU.x,vU.y),min(vU.z,vU.w));
    float fe=max(.00001,fwidth(ed));
    float edge=(vF&1u)==0u?(1.-smoothstep(.33*fe,1.24*fe,ed)):0.;
    vec3 col=c;
    if(uLit>.5){
      float sh=uShOn>.5?shd():1.;
      float d=max(dot(n,uSun),0.);
      float hm=.5+.5*n.y;
      vec3 amb=mix(uGnd,uSky,hm);
      float ao=(abs(n.y)<.6&&(vF&2u)==0u)?mix(.51,1.,smoothstep(0.,min(V*.64,.92),v)):1.;
      vec3 Vd=normalize(uE-vP),H=normalize(uSun+Vd);
      float sp=pow(max(dot(n,H),0.),gl)*spec*sh;
      float fres=pow(max(0.,1.-max(dot(n,Vd),0.)),3.);
      float al=clamp(n.y*.51+.63,0.,1.);
      col=c*(amb*ao+vec3(1.045,.969,.822)*d*sh*.985)+vec3(sp)+vec3(.72,.89,1.)*spec*fres*.254*al;
      if(m==26u||m==24u||m==2u||m==31u){
        float refl=reflect(-Vd,n).y;
        float strip=exp(-abs(refl-.29)*14.)+.32*exp(-abs(refl+.215)*29.);
        col+=vec3(.79,.874,.915)*strip*spec*.39;
      }
      if(uNight>.001){
        vec3 outLight=c*vec3(.043,.072,.14)*(.44+.6*hm+.19*d*sh);
        float dusk=mix(.04,.293,sh);
        float work=m==8u||m==9u||m==23u||m==30u?.014:(m==14u?.17:.48);
        if(m==8u||m==23u)work=0.;
        float face=max(dot(n,normalize(vec3(.16,.77,.54))),0.);
        vec3 illum=c*vec3(1.,.841,.614)*work*ao*(.51+.86*face);
        outLight+=illum+sp*dusk+spec*fres*vec3(.06,.09,.13);
        if(m==4u||m==29u){
          float b=step(.34,h21(floor(vec2(u/1.5,v/3.5))+floor(vP.xz*.2)));
          float panes=(1.-ln(u,1.5,.076))*(1.-ln(v,1.4,.083));
          if(m==29u)panes*=step(.25,fract(v/3.4))*step(fract(v/3.4),.6);
          outLight+=vec3(.83,.64,.38)*b*panes*.67;
        }
        col=mix(col,outLight,uNight);
      }
    }
    col=mix(col,c*(1.18+uNight*.35)+(m==17u?.003:.041),em);
    col=mix(col,col*.51,edge*.63);
    col=mix(col,vec3(.63,.66,.74)*(1.-uNight*.77),vS.x*.75);
    col=mix(col,vec3(1.,.623,.196),vS.y*.286);
    col=mix(col,vec3(.97,.514,.095),vS.z*.29);
    float fd=clamp((length(uE-vP)-uFog.x)/(uFog.y-uFog.x),0.,1.);
    col=mix(col,uFogC,fd);
    col=min(col,vec3(.67))+.33*(1.-exp(-max(vec3(0.),col-.67)*2.98));
    o=vec4(sqrt(max(col,0.)),a*(1.-.5*vS.x)*uA);if(o.a<.004)discard;}`;

  var VS_DEPTH = HEAD + 'out float vY;uniform vec3 uSpan;layout(location=0) in vec3 aP;layout(location=4) in uvec4 aI;uniform mat4 uLVP;uniform float uX;uniform float uCut;uniform vec4 uS[' + NK + '];' +
    'void main(){vec3 p=aP;p.y+=(uSpan.x>0.?clamp(floor((aP.y+.08)/uSpan.x),0.,uSpan.y):float(aI.y))*uX;vY=p.y;gl_Position=uLVP*vec4(p,1.);if(float(aI.y)>uCut||uS[aI.x].w>.5)gl_Position=vec4(2.,2.,2.,1.);}';
  var FS_DEPTH = HEAD + 'in float vY;uniform vec3 uSpan;out vec4 o;void main(){if(uSpan.x>0.&&vY>uSpan.z)discard;o=vec4(1.);}';

  /* fans: blade offsets turn about the axis (0 up, 1 +z, 2 −z, 3 +x, 4 −x) */
  var VS_FAN = HEAD + 'layout(location=0) in vec3 aP;layout(location=1) in vec2 aO;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aI;' +
    'uniform mat4 uVP;uniform float uX;uniform float uCut;uniform float uT;uniform vec4 uS[' + NK + '];out vec4 vC;out vec3 vS;out vec3 vP;' +
    'void main(){float sp=(float(aI.w)-128.)/20.;float an=uT*sp;float c=cos(an),s=sin(an);vec2 q=vec2(aO.x*c-aO.y*s,aO.x*s+aO.y*c);vec3 d;' +
    'uint ax=aI.z;if(ax==0u)d=vec3(q.x,0.,q.y);else if(ax==1u||ax==2u)d=vec3(q.x,q.y,0.);else d=vec3(0.,q.y,q.x);' +
    'vec3 p=aP+d;p.y+=float(aI.y)*uX;vec4 st=uS[aI.x];vC=aC;vS=st.xyz;vP=p;gl_Position=uVP*vec4(p,1.);if(float(aI.y)>uCut||st.w>.5)gl_Position=vec4(2.,2.,2.,1.);}';
  var FS_FAN = HEAD + 'uniform float uNight;in vec4 vC;in vec3 vS;in vec3 vP;uniform vec3 uE;uniform vec3 uFogC;uniform vec2 uFog;out vec4 o;' +
    'void main(){vec3 c=vC.rgb;c=mix(c,vec3(.79,.81,.85),vS.x*.8);c=mix(c,vec3(1.,.66,.2),vS.y*.35);float fd=clamp((length(uE-vP)-uFog.x)/(uFog.y-uFog.x),0.,1.);c=mix(c*(1.-uNight*.35),sqrt(uFogC),fd*.85);o=vec4(c,1.);}';

  /* flows: tubes along a path; pulses move along the path length, a group uniform sets on/off, speed, period and pulse length */
  /* the pulses are chevrons (the stripe is skewed by the angle around the tube), so every flow shows its direction of travel */
  var VS_TUBE = HEAD + 'uniform vec2 uRackFlow;uniform vec3 uSpan;layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in float aD;layout(location=4) in uvec4 aI;layout(location=5) in float aA;' +
    'uniform mat4 uVP;uniform float uX;uniform float uCut;uniform float uGrow;uniform vec4 uG[' + NG + '];out vec4 vC;out vec3 vN;out vec3 vP;out float vD;out float vA;flat out vec4 vG;' +
    'void main(){bool local=aI.w>0u;vec3 p=aP+aN.xyz*(local?min(.0025,uGrow):uGrow);if(aI.w==2u)p.x+=uRackFlow.x;p.y+=(uSpan.x>0.?clamp(floor((aP.y+.08)/uSpan.x),0.,uSpan.y):float(aI.y))*uX;vC=aC;vN=aN.xyz;vP=p;vD=aD;vA=aA;vG=uG[aI.z];if(local){vG.x*=aI.w==2u?uRackFlow.y:1.;vG.y=aI.w==2u?.063:.46;vG.z=aI.w==2u?.087:.25;vG.w=.45;}gl_Position=uVP*vec4(p,1.);if(float(aI.y)>uCut||vG.x<.003)gl_Position=vec4(2.,2.,2.,1.);}';
  var FS_TUBE = HEAD + 'uniform vec3 uSpan;in vec4 vC;in vec3 vN;in vec3 vP;in float vD;in float vA;flat in vec4 vG;uniform vec3 uSun;uniform vec3 uE;uniform float uT;uniform float uGlow;uniform float uNight;out vec4 o;' +
    'void main(){if(uSpan.x>0.&&vP.y>uSpan.z)discard;float per=max(vG.z,.02);float sk=1.-abs(dot(normalize(vN),normalize(uE-vP)));float s=vD+sk*min(.327,per*.091)*sign(vG.y);float ph=fract(s/per-uT*vG.y/per);float pu=smoothstep(0.,vG.w*.57,ph)*(1.-smoothstep(vG.w*.58,vG.w*.75,ph));pu+=.42*smoothstep(.835,.872,ph)*(1.-smoothstep(.878,.907,ph));' +
    'vec3 n=normalize(vN);float l=.62+.38*max(dot(n,uSun),0.);vec3 Vd=normalize(uE-vP);float rim=pow(1.-abs(dot(n,Vd)),2.);' +
    'if(uGlow>.5){o=vec4(vC.rgb,vG.x*(.025+.218*pu)*(1.-rim*.75));return;}' +
    'vec3 c=vC.rgb*l*(1.-uNight*.16);c=mix(c,vec3(1.),pu*.79);c+=rim*.081;o=vec4(c,clamp(vG.x+.27*pu,0.,1.)*vC.a);}';
  /* Articulated gait and independent head motion, instanced once per role.
     The leg profile transitions smoothly between ankle, knee and hip. */
  var VS_ACT = HEAD + `
    layout(location=0) in vec3 aP;
    layout(location=1) in vec4 aN;
    layout(location=2) in vec4 aC;
    layout(location=3) in float aF;
    layout(location=4) in vec3 iP;
    layout(location=5) in float iY;
    layout(location=6) in vec4 iC;
    layout(location=7) in float iS;
    layout(location=8) in float iPh;
    layout(location=9) in float iMotion;
    uniform mat4 uVP;
    uniform vec3 uSun,uE;
    uniform float uT;
    out vec3 vC,vP;
    out float vA;
    mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    void main(){
      vec3 p=aP,n=aN.xyz;
      vA=aF==8.?.87:aF==9.?.014:1.;
      if(aF==3.||aF==4.){
        float fl=sin(iPh)*.8;
        p.xy=turn(sign(p.x)*fl)*p.xy;
      }else if(aF==24.){
        vA=.44*max(0.,1.-length(p.xz)/.377);
      }else if(aF>=11.){
        float t=uT+iC.r*5.+iS*17.;
        float stepPhase=sin(iPh)*iMotion;
        float lift=.022*iMotion*cos(2.*iPh);
        if(aF==11.||aF==12.){
          float side=aF==11.?1.:-1.;
          float swing=side*stepPhase;
          float bend=max(0.,side*cos(iPh))*iMotion;
          float angle=-.353*swing-.31*bend;
          float knee=.72*bend*(1.-smoothstep(.41,.55,p.y));
          p.yz=vec2(.47,.02)+turn(knee)*(p.yz-vec2(.47,.02));
          p.yz=vec2(.887,0.)+turn(angle)*(p.yz-vec2(.887,0.));
          p.yz=vec2(.078,p.z)+turn(-.7*(angle+knee)*(1.-smoothstep(.06,.19,aP.y)))*vec2(p.y-.078,0.);
          n.yz=turn(angle+knee)*n.yz;
          p.y-=.045*abs(swing)*(1.-smoothstep(.16,.8,aP.y));
        }
        if(aF==13.||aF==14.){
          float angle=(aF==13.?1.:-1.)*stepPhase*.315;
          float elbow=min(angle,0.)*.49*(1.-smoothstep(1.03,1.15,p.y));
          p.yz=vec2(1.094,-.015)+turn(elbow)*(p.yz-vec2(1.094,-.015));
          p.yz=vec2(1.368,0.)+turn(angle)*(p.yz-vec2(1.368,0.));
          n.yz=turn(angle+elbow)*n.yz;
        }
        if(aF==15.||aF==17.||aF==19.){
          float pivot=aF==17.?1.121:1.483;
          float scan=sin(.87*t)*.16;
          float glance=smoothstep(-.47,.52,sin(t*.92));
          float nod=aF==19.?.42*glance:.041*sin(t*1.71);
          if(aF==19.)scan+=.43*(1.-glance);
          p.yz=vec2(pivot,0.)+turn(nod)*(p.yz-vec2(pivot,0.));
          p.xz=turn(-scan)*p.xz;
          n.yz=turn(nod)*n.yz;n.xz=turn(-scan)*n.xz;
        }
        if(aF==20.&&p.z>.36)p.y+=.003*sin(t*8.+p.x*21.);
        p.x+=.018*cos(iPh)*iMotion*smoothstep(.14,.88,p.y);
        p.y+=lift*smoothstep(.08,.72,p.y)+.0038*sin(t*2.2)*smoothstep(.9,1.47,p.y);
      }
      p*=iS;p.xz=turn(-iY)*p.xz;n.xz=turn(-iY)*n.xz;p+=iP;
      vec3 col=aC.a<.5?iC.rgb:aC.rgb;
      n=normalize(n);
      vec3 eye=normalize(uE-p);
      float light=.59+.185*n.y+.37*max(dot(n,uSun),0.)+.127*max(dot(n,eye),0.);
      float rim=.084*pow(1.-abs(dot(n,eye)),3.)*max(0.,.7+n.y);
      vC=col*light+vec3(.84,.92,1.)*rim;
      if(aF==6.)vC=mix(col*.83,vec3(.62,.77,.876),.22*max(.1,reflect(-eye,n).y+.29));
      if(aF==7.)vC=col*1.59;
      vP=p;gl_Position=uVP*vec4(p,1.);
    }`;
  var FS_ACT = HEAD + 'uniform float uNight;in vec3 vC;in vec3 vP;in float vA;uniform vec3 uE;uniform vec3 uFogC;uniform vec2 uFog;out vec4 o;' +
    'void main(){if(vA<.012)discard;float fd=clamp((length(uE-vP)-uFog.x)/(uFog.y-uFog.x),0.,1.);o=vec4(mix(vC*(1.-uNight*.39),sqrt(uFogC),fd*.85),vA);}';

  /* A short streamline projected between two points of the actual air route.
     Keep its width readable at oblique angles. Depth and occlusion still follow the 3D path. */
  var VS_WIND = HEAD + `
    layout(location=0) in vec3 aTail;
    layout(location=1) in vec3 aTip;
    layout(location=2) in vec4 aStyle;
    uniform mat4 uVP; uniform vec2 uScreen; uniform float uPx;
    out vec2 vQ;flat out vec4 vInk;
    void main(){
      vec4 s=uVP*vec4(aTail,1.), e=uVP*vec4(aTip,1.);
      if(min(s.w,e.w)<.02){ gl_Position=vec4(2.,2.,2.,1.); vInk=vec4(0.); vQ=vec2(0.);return; }
      vec2 travel=(e.xy/e.w-s.xy/s.w)*uScreen*.5;
      float d=length(travel);
      vec2 dir=travel/max(d,.001);
      float size=length(aTip-aTail)*uPx/max(.05,(s.w+e.w)*.5);
      float visible=smoothstep(2.1,6.4,size)*smoothstep(.015,.2,d/max(size,.01));
      float len=clamp(max(d,.64*size),14.,66.);
      float u=float(gl_VertexID&1), v=float(gl_VertexID>>1)-.5;
      vec4 mid=(s+e)*.5;
      vec2 ndc=.5*(s.xy/s.w+e.xy/e.w);
      vec2 offset=(dir*(u-.5)+vec2(-dir.y,dir.x)*v*.68)*len;
      float z=mix(s.z/s.w,e.z/e.w,.5+(u-.5)*min(1.,len/max(1.,d)));
      gl_Position=vec4(ndc+2.*offset/uScreen,z,1.)*mid.w;
      vQ=vec2(u,v*.68);
      vInk=vec4(aStyle.x,aStyle.y*visible,len,aStyle.z);
    }`;
  var FS_WIND = HEAD + `
    in vec2 vQ;flat in vec4 vInk;out vec4 o;
    void main(){
      float x=vQ.x, y=vQ.y, len=vInk.z;
      float show=smoothstep(23.,44.,len);
      float thickness=.011+min(.67/len,.036);
      float amp=mix(.085,.066,show);
      float t=clamp((x-.045)/.81,0.,1.);
      float wave=amp*sin(6.283185*(1.28*t-.115)+vInk.w)*smoothstep(.015,.17,x)*(1.-smoothstep(.655,.84,x));
      float aa=.83/len;
      float taper=smoothstep(.035,.24,x);
      float mainLine=max(abs(y-wave)-thickness*(.25+.75*taper),max(.045-x,x-.909));
      float side=max(abs(abs(y-wave)-.102)-thickness*.68*show,max(.118-x,x-.693));
      float arrow=max(abs(abs(y)-(.932-x)*.87)*.754-1.12*thickness,max(.794-x,x-.947));
      float sd=min(min(mainLine,arrow),side+(1.-show)*.09);
      float ink=1.-smoothstep(-aa,aa,sd);
      float rim=1.-smoothstep(-aa,.95*aa,sd-.014-.45/len);
      if(rim<.005)discard;
      vec3 hue=mix(vec3(.006,.54,.996),vec3(1.,.246,.055),vInk.x);
      vec3 accent=mix(vec3(.015,.26,.55),vec3(.64,.121,.04),vInk.x);
      vec3 body=mix(accent,hue,.60+.4*smoothstep(.13,.7,x));
      o=vec4(mix(vec3(.95,.995,1.),body,ink),vInk.y*rim*mix(.44,1.,ink));
    }`;
  var VS_PT = HEAD + 'layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;layout(location=2) in float aS;uniform mat4 uVP;uniform float uPx;out vec4 vC;' +
    'void main(){gl_Position=uVP*vec4(aP,1.);gl_PointSize=clamp(aS*uPx/max(gl_Position.w,.1),1.5,96.);vC=aC;}';
  var FS_PT = HEAD + 'in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(vC.rgb,vC.a*(1.-r)*(1.-r*.4));}';

  var VS_SKY = HEAD + 'out vec2 vQ;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;vQ=p;gl_Position=vec4(p,.9999,1.);}';
  var FS_SKY = HEAD + `
    in vec2 vQ;
    uniform vec3 uTop,uHor;
    uniform float uHz,uNight,uYaw,uT,uAspect;
    out vec4 o;
    float hash2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float ns(vec2 p){
      vec2 z=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash2(z),hash2(z+vec2(1,0)),f.x),mix(hash2(z+vec2(0,1)),hash2(z+vec2(1,1)),f.x),f.y);
    }
    float ridges(vec2 q){
      return .61*ns(q)+.23*ns(2.3*q+1.07)+.09*ns(6.1*q)+.045*ns(14.3*q)+.025*ns(42.*q);
    }
    void main(){
      if(uHz>1.28){o=vec4(mix(uHor,vec3(.094,.13,.21),uNight),1.);return;}
      float lon=atan(vQ.x*uAspect*.268)-uYaw;
      float up=(vQ.y-uHz)*.268;
      vec2 dir=vec2(sin(lon),cos(lon));
      float h=max(0.,up);
      float air=pow(1.-exp(-h*5.5),.76);
      vec3 col=mix(uHor,uTop,air);
      vec3 dark=mix(vec3(.196,.252,.358),vec3(.014,.027,.084),smoothstep(0.,.225,h));
      float md=length(vec2(lon-.159,h-.084));
      dark+=vec3(.8,.84,.91)*((1.-smoothstep(.0104,.0117,md))+.19*exp(-md*59.));
      vec2 star=vec2(lon,h)*179.;
      dark+=smoothstep(.987,.9998,hash2(floor(star)))*(1.-smoothstep(.064,.233,length(fract(star)-.5)))*.78;
      col=mix(col,dark,uNight);
      if(up>0.){
        vec2 at=dir*3.09+vec2(.59-uT*.0021,h*10.);
        float cl=clamp(smoothstep(.48,.785,ridges(at*2.4)+.04*ns(at*71.)),0.,1.);
        col=mix(col,mix(vec3(.98,.99,1.),vec3(.34,.406,.49),uNight),cl*smoothstep(0.,.058,h)*(.81-.56*uNight));
      }
      float back=.008+.061*ridges(dir*11.2+vec2(31.,5.));
      float mid=-.007+.059*ridges(dir*7.3+vec2(-3.,8.));
      vec3 haze=mix(vec3(.53,.703,.794),vec3(.036,.068,.119),uNight);
      vec3 farHill=mix(vec3(.64,.788,.856),vec3(.067,.105,.168),uNight);
      col=mix(col,mix(haze,farHill,smoothstep(.022,.09,back-h)),1.-smoothstep(back-.00067,back+.00067,up));
      vec3 front=mix(vec3(.359,.55,.567),vec3(.022,.043,.074),uNight);
      col=mix(col,mix(front,haze,.48*max(0.,1.-h*21.)+.2*ns(dir*41.)),1.-smoothstep(mid-.00085,mid+.00085,up));
      col=mix(col,mix(vec3(.514,.669,.716),vec3(.045,.063,.1),uNight),1.-smoothstep(-.033,.014,up));
      o=vec4(col,1.);
    }`;

  function create(cv) {
    var gl = null;
    try { gl = cv.getContext('webgl2', { antialias: true, alpha: false, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); } catch (x) { gl = null; }
    if (!gl) return null;
    var R = { gl: gl, lost: false, P: {}, buf: null, shTex: null, shFb: null, shSize: 2048, ptVB: null, ptN: 0, ptCap: 0, sky: null };
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.slice(0, 200)); return s; }
    function prog(vs, fs, names) {
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n === 'uS' || n === 'uG' ? n + '[0]' : n); });
      return { p: p, u: u };
    }
    function setup() {
      R.atlas=g.DCPlant.atlas(gl);
      R.P.main = prog(VS_MAIN, FS_MAIN, ['uAtlas','uSpan','uVP', 'uLVP', 'uCut', 'uX', 'uS', 'uSh', 'uShOn', 'uShTx', 'uShB', 'uSun', 'uE', 'uFogC', 'uFog', 'uA', 'uT', 'uLit', 'uSky', 'uGnd','uNight','uRackMin','uRackMax','uHinge','uPull']);
      R.P.depth = prog(VS_DEPTH, FS_DEPTH, ['uSpan','uLVP', 'uCut', 'uX', 'uS']);
      R.P.fan = prog(VS_FAN, FS_FAN, ['uVP', 'uCut', 'uX', 'uT', 'uS', 'uE', 'uFogC', 'uFog','uNight']);
      R.P.tube = prog(VS_TUBE, FS_TUBE, ['uRackFlow','uSpan','uVP', 'uCut', 'uX', 'uGrow', 'uG', 'uSun', 'uE', 'uT', 'uGlow','uNight']);
      R.P.wind = prog(VS_WIND, FS_WIND, ['uVP','uPx','uScreen']);
      R.P.pt = prog(VS_PT, FS_PT, ['uVP', 'uPx']);
      R.P.act = prog(VS_ACT, FS_ACT, ['uT','uVP', 'uSun', 'uE', 'uFogC', 'uFog','uNight']);
      R.act = {};
      R.P.sky = prog(VS_SKY, FS_SKY, ['uTop', 'uHor', 'uHz','uNight','uYaw','uAspect','uT']);
      R.sky = gl.createVertexArray();
      /* shadow map: 24-bit depth, compared in the sampler (hardware PCF with linear filtering) */
      R.shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, R.shTex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, R.shSize, R.shSize);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      R.shFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, R.shFb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, R.shTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      R.windVB=gl.createBuffer();R.windVA=gl.createVertexArray();R.windCap=R.windN=0;
      gl.bindVertexArray(R.windVA);gl.bindBuffer(gl.ARRAY_BUFFER,R.windVB);
      [3,3,4].forEach(function(n,i){
        gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,i*12);
        gl.vertexAttribDivisor(i,1);
      });
      R.ptVB = gl.createBuffer(); R.ptVA = gl.createVertexArray(); R.ptCap = 0;
      gl.bindVertexArray(R.ptVA); gl.bindBuffer(gl.ARRAY_BUFFER, R.ptVB);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 20, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
      gl.bindVertexArray(null);
    }
    cv.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); R.lost = true; }, false);
    cv.addEventListener('webglcontextrestored', function () { R.lost = false; try { setup(); R.buf = null; if (R.scene) R.upload(R.scene); if (R.onRestore) R.onRestore(); } catch (er) { console.error(er); } }, false);
    try { setup(); } catch (er) { console.error(er); return null; }

    /* ---------------------------------------------------------- upload a built scene */
    function vao(stride, attrs, vb, ib) {
      var va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      attrs.forEach(function (a) { gl.enableVertexAttribArray(a[0]); if (a[4]) gl.vertexAttribIPointer(a[0], a[1], a[2], stride, a[3]); else gl.vertexAttribPointer(a[0], a[1], a[2], !!a[5], stride, a[3]); });
      if (ib) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bindVertexArray(null); return va;
    }
    var A_MAIN = [[0, 3, 0x1406, 0], [1, 4, 0x1400, 12, false, true], [2, 4, 0x1401, 16, false, true], [3, 4, 0x1406, 20], [4, 4, 0x1401, 36, true]];
    var A_FAN = [[0, 3, 0x1406, 0], [1, 2, 0x1406, 12], [2, 4, 0x1401, 20, false, true], [3, 4, 0x1401, 24, true]];
    var A_TUBE = [[0, 3, 0x1406, 0], [1, 4, 0x1400, 12, false, true], [2, 4, 0x1401, 16, false, true], [3, 1, 0x1406, 20], [4, 4, 0x1401, 24, true], [5, 1, 0x1406, 28]];
    function free() {
      if (!R.buf) return;
      R.buf.list.forEach(function (b) { gl.deleteBuffer(b.vb); if (b.ib) gl.deleteBuffer(b.ib); gl.deleteVertexArray(b.va); });
      R.buf = null;
    }
    // A building consumes one batch per layer and material pass. Reject an entire batch
    // only when all eight corners are outside the same clip plane.
    function bounds(B){
      if(B.L==='casework')return null;
      var lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
      for(var i=0,o=0;i<B.n;i++,o+=B.s/4){
        for(var k=0;k<3;k++){
          var u=B.f[o+k];if(u<lo[k])lo[k]=u;if(u>hi[k])hi[k]=u;
        }
      }
      return [lo[0]-3,lo[1]-3,lo[2]-3,hi[0]+3,hi[1]+3,hi[2]+3];
    }
    function outside(batch,mat,exp){
      var b=batch.bounds,flags=63;
      if(!b)return false;
      for(var i=0;i<8;i++){
        var x=b[i&1?3:0],y=i&2?b[4]+exp:b[1],z=b[i&4?5:2];
        var d=x*mat[3]+y*mat[7]+z*mat[11]+mat[15];
        var u=x*mat[0]+y*mat[4]+z*mat[8]+mat[12],v=x*mat[1]+y*mat[5]+z*mat[9]+mat[13],w=x*mat[2]+y*mat[6]+z*mat[10]+mat[14];
        flags&=(u< -d?1:0)|(u>d?2:0)|(v< -d?4:0)|(v>d?8:0)|(w< -d?16:0)|(w>d?32:0);
        if(!flags)return false;
      }
      return true;
    }
    function batch(P,F,b){
      if(P.u.uSpan){
        var m=R.scene.meta;
        gl.uniform3f(P.u.uSpan,b.L==='span'?m.H:0,m.nf-1,F.cut<255?(F.cut+1)*m.H:(!F.mask('roof')&&m.BH?m.BH:1e6));
      }
      gl.bindVertexArray(b.va);
      gl.drawElements(gl.TRIANGLES,b.n,gl.UNSIGNED_INT,0);
    }
    function addBuffers(S,list,keys){
      keys.forEach(function(key){
        var B = S.ch[key]; if (!B.n || !B.ni) return;
        var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(B.ab, 0, B.n * B.s), gl.STATIC_DRAW);
        var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, B.ix.subarray(0, B.ni), gl.STATIC_DRAW);
        list.push({ bounds: S.split?bounds(B):null,t: B.type, L: B.L, tr: B.tr, n: B.ni, vb: vb, ib: ib, va: vao(B.s, B.type === 'fan' ? A_FAN : (B.type === 'tube' ? A_TUBE : A_MAIN), vb, ib) });
      });
      gl.bindVertexArray(null);
    }
    R.upload=function(S){
      free();R.scene=S;
      var list=[];
      addBuffers(S,list,Object.keys(S.ch));R.buf={list:list};
    };
    // Only the small cabinet buffer changes when stepping between racks.
    R.updateCabinet=function(keys){
      if(!R.buf||!R.scene||R.lost)return;
      R.buf.list=R.buf.list.filter(function(b){
        if(b.L!=='casework')return true;
        gl.deleteBuffer(b.vb);gl.deleteBuffer(b.ib);gl.deleteVertexArray(b.va);return false;
      });
      addBuffers(R.scene,R.buf.list,keys);
    };

    /* ---------------------------------------------------------- frame */
    var I4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    function common(P, F) {
      if(P.u.uNight) gl.uniform1f(P.u.uNight,F.night||0);
      if(P.u.uRackMin){
        var q=F.cabinet;
        gl.uniform3fv(P.u.uRackMin,q?q.min:[1,1,1]);gl.uniform3fv(P.u.uRackMax,q?q.max:[0,0,0]);
        gl.uniform4fv(P.u.uHinge,q?q.hinge:[0,0,0,0]);gl.uniform1f(P.u.uPull,q?q.pull:0);
      }
      if (P.u.uVP) gl.uniformMatrix4fv(P.u.uVP, false, F.VP);
      if (P.u.uCut) gl.uniform1f(P.u.uCut,F.cut);
      if (P.u.uX) gl.uniform1f(P.u.uX, F.X);
      if (P.u.uS) gl.uniform4fv(P.u.uS, F.S);
      if (P.u.uE) gl.uniform3fv(P.u.uE, F.E);
      if (P.u.uFogC) { gl.uniform3fv(P.u.uFogC, F.fogC); gl.uniform2fv(P.u.uFog, F.fog); }
      if (P.u.uT) gl.uniform1f(P.u.uT, F.T);
      if (P.u.uSun) gl.uniform3fv(P.u.uSun, F.sun);
    }
    /* sun shadow map; drawn only when the view, the explode offset or the model changed */
    R.shadow = function (F) {
      if (!R.buf) return;
      var P = R.P.depth;
      gl.bindFramebuffer(gl.FRAMEBUFFER, R.shFb); gl.viewport(0, 0, R.shSize, R.shSize);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4); gl.colorMask(false, false, false, false);
      gl.useProgram(P.p); gl.uniform1f(P.u.uCut,F.cut); gl.uniformMatrix4fv(P.u.uLVP, false, F.LVP); gl.uniform1f(P.u.uX, F.X); gl.uniform4fv(P.u.uS, F.S);
      R.buf.list.forEach(function (b) { if (b.t !== 'main' || b.tr || !(F.mask(b.L)) || b.L === 'ghost'||outside(b,F.LVP,F.X*R.scene.meta.nf)) return; batch(P,F,b); });
      gl.bindVertexArray(null); gl.colorMask(true, true, true, true); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    R.draw = function (F) {
      gl.viewport(0, 0, F.w, F.h);
      gl.clearColor(F.fogC[0], F.fogC[1], F.fogC[2], 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      /* sky */
      var P = R.P.sky; gl.useProgram(P.p); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      common(P,F);gl.uniform1f(P.u.uAspect,F.w/F.h);gl.uniform1f(P.u.uYaw,F.yaw||0);
      gl.uniform3fv(P.u.uTop, F.skyTop); gl.uniform3fv(P.u.uHor, F.skyHor); gl.uniform1f(P.u.uHz, F.horizon); gl.bindVertexArray(R.sky); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!R.buf) return;
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
      R.buf.list.forEach(function(b){b.skip=!F.mask(b.L)||outside(b,F.VP,F.X*R.scene.meta.nf);});
      /* opaque */
      P = R.P.main; gl.useProgram(P.p); common(P, F);
      gl.uniformMatrix4fv(P.u.uLVP, false, F.LVP || I4); gl.uniform1f(P.u.uShOn, F.shOn ? 1 : 0); gl.uniform1f(P.u.uShTx, 1 / R.shSize); gl.uniform1f(P.u.uShB, F.shB || .0006);
      gl.uniform1f(P.u.uA, 1); gl.uniform1f(P.u.uLit, 1); gl.uniform3fv(P.u.uSky, F.amb[0]); gl.uniform3fv(P.u.uGnd, F.amb[1]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,R.atlas); gl.uniform1i(P.u.uAtlas,1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.shTex); gl.uniform1i(P.u.uSh, 0);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
      R.buf.list.forEach(function (b) { if (b.t !== 'main' || b.tr || b.skip) return; batch(P,F,b); });
      gl.disable(gl.POLYGON_OFFSET_FILL);
      /* fans */
      P = R.P.fan; gl.useProgram(P.p); common(P, F);
      R.buf.list.forEach(function (b) { if (b.t !== 'fan' || b.skip) return; batch(P,F,b); });
      /* transparent: interior glazing and containment, site mesh, building shell */
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      /* flows: solid pass, then a soft halo */
      if (F.flows) {
        P = R.P.tube; gl.useProgram(P.p); common(P, F); gl.uniform4fv(P.u.uG, F.G);
        gl.uniform2f(P.u.uRackFlow,F.cabinet?F.cabinet.pull:0,F.cabinet?F.cabinet.show:0);
        gl.depthMask(true); gl.uniform1f(P.u.uGrow, 0); gl.uniform1f(P.u.uGlow, 0);
        R.buf.list.forEach(function (b) { if (b.t !== 'tube' || b.skip) return; batch(P,F,b); });
        gl.depthMask(false); gl.uniform1f(P.u.uGlow, 1); gl.uniform1f(P.u.uGrow, F.glow || .18); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        R.buf.list.forEach(function (b) { if (b.t !== 'tube' || b.skip) return; batch(P,F,b); });
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
      P = R.P.main; gl.useProgram(P.p); common(P, F); gl.uniform1f(P.u.uA, 1);
      ['int', 'site', 'roof', 'span', 'ext', 'ghost'].forEach(function (Ly) {
        R.buf.list.forEach(function (b) { if (b.t !== 'main' || !b.tr || b.L !== Ly || b.skip) return; batch(P,F,b); });
      });
      /* people, vehicles, birds */
      var keys = Object.keys(R.act);
      if (keys.length) {
        gl.enable(gl.BLEND); gl.depthMask(true);
        P = R.P.act; gl.useProgram(P.p);common(P,F); gl.uniform1f(P.u.uT,F.T); gl.uniformMatrix4fv(P.u.uVP, false, F.VP); gl.uniform3fv(P.u.uSun, F.sun); gl.uniform3fv(P.u.uE, F.E); gl.uniform3fv(P.u.uFogC, F.fogC); gl.uniform2fv(P.u.uFog, F.fog);
        keys.forEach(function (k) { var a = R.act[k]; if (!a.n) return; gl.bindVertexArray(a.va); gl.drawElementsInstanced(gl.TRIANGLES, a.ni, gl.UNSIGNED_SHORT, 0, a.n); });
        gl.enable(gl.BLEND); gl.depthMask(false);
      }
      if(R.windN){
        P=R.P.wind;gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP,false,F.VP);
        gl.uniform2f(P.u.uScreen,F.w,F.h);gl.uniform1f(P.u.uPx,F.px);
        gl.bindVertexArray(R.windVA);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,R.windN);
      }
      /* particles */
      if (R.ptN) {
        P = R.P.pt; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, F.VP); gl.uniform1f(P.u.uPx, F.px);
        gl.bindVertexArray(R.ptVA); gl.drawArrays(gl.POINTS, 0, R.ptN);
      }
      gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
    };
    R.wind=function(data,n){
      R.windN=n;if(!n)return;
      gl.bindBuffer(gl.ARRAY_BUFFER,R.windVB);
      if(n*40>R.windCap) {
        R.windCap=Math.max(n*40,2*R.windCap,4096);
        gl.bufferData(gl.ARRAY_BUFFER,R.windCap,gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n*10);
    };
    R.particles = function (ab, n) {
      gl.bindBuffer(gl.ARRAY_BUFFER, R.ptVB);
      if (n * 20 > R.ptCap) { R.ptCap = Math.max(n * 20, R.ptCap * 2, 2048); gl.bufferData(gl.ARRAY_BUFFER, R.ptCap, gl.DYNAMIC_DRAW); }
      if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(ab, 0, n * 20));
      R.ptN = n;
    };
    /* an actor mesh: m = { v: Float32Array-backed ArrayBuffer (pos f32×3, normal i8×4, colour u8×4, flag f32 → 24 bytes), n, ix: Uint16Array } */
    R.actMesh = function (key, m) {
      var a = R.act[key]; if (a) { gl.deleteBuffer(a.vb); gl.deleteBuffer(a.ib); gl.deleteBuffer(a.inb); gl.deleteVertexArray(a.va); }
      a = R.act[key] = { n: 0, ni: m.ix.length, cap: 0 };
      a.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, a.vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(m.v, 0, m.n * 24), gl.STATIC_DRAW);
      a.ib = gl.createBuffer(); a.inb = gl.createBuffer(); a.va = gl.createVertexArray(); gl.bindVertexArray(a.va);
      gl.bindBuffer(gl.ARRAY_BUFFER, a.vb);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 24, 20);
      gl.bindBuffer(gl.ARRAY_BUFFER, a.inb); gl.bufferData(gl.ARRAY_BUFFER, 32 * 64, gl.DYNAMIC_DRAW); a.cap = 64;
      [[4, 3, gl.FLOAT, 0], [5, 1, gl.FLOAT, 12], [6, 4, gl.UNSIGNED_BYTE, 16, true], [7, 1, gl.FLOAT, 20], [8, 1, gl.FLOAT, 24], [9, 1, gl.FLOAT, 28]].forEach(function (q) {
        gl.enableVertexAttribArray(q[0]); gl.vertexAttribPointer(q[0], q[1], q[2], !!q[4], 32, q[3]); gl.vertexAttribDivisor(q[0], 1); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, a.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.ix, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
    };
    /* per-frame instances of one actor mesh: ab holds n × 32 bytes (pos f32×3, yaw f32, colour u8×4, scale f32, phase f32, walking amplitude f32) */
    R.actors = function (key, ab, n) {
      var a = R.act[key]; if (!a) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, a.inb);
      if (n > a.cap) { a.cap = Math.max(n, a.cap * 2); gl.bufferData(gl.ARRAY_BUFFER, a.cap * 32, gl.DYNAMIC_DRAW); }
      if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(ab, 0, n * 32));
      a.n = n;
    };
    R.limits = { maxPoint: (gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) || [1, 64])[1] };
    return R;
  }

  /* ------------------------------------------------------------------ matrices */
  function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function mul4(A, B) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += A[k * 4 + j] * B[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function lookAt(e, t, up) { var z = norm(sub3(e, t)), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); }
  function persp(fov, ar, n, f) { var f1 = 1 / Math.tan(fov / 2), nf = 1 / (n - f); return new Float32Array([f1 / ar, 0, 0, 0, 0, f1, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]); }
  function ortho(l, r, b, t, n, f) { return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]); }
  function xf(M, p) { return [M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14], M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]]; }

  g.DC3DGL = { create: create, NK: NK, NG: NG, m: { sub3: sub3, cross: cross, norm: norm, dot: dot, mul4: mul4, lookAt: lookAt, persp: persp, ortho: ortho, xf: xf } };
})(window);
