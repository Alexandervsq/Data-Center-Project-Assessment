/* Project Technology Simulation — 3D renderer (site v3.5, 2026-12). WebGL 2, no library.
   Forward rendering: sky, a sun with a shadow map (hardware PCF), hemisphere ambient light, contact darkening at the foot of
   every wall, crisp outlines and procedural surface detail (precast joints, cladding ribs, louvres, glazing, rack doors, fins,
   switchgear cubicles, raised-floor tiles, grass, asphalt…) worked out per pixel from each face's own metre coordinates.
   Moving parts: fans turn in the vertex shader, flows run as pulses along tubes (power, water, air, data), particles drift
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
  var VS_MAIN = HEAD +
    'layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aU;layout(location=4) in uvec4 aI;' +
    'uniform mat4 uVP;uniform mat4 uLVP;uniform float uX;uniform vec4 uS[' + NK + '];' +
    'out vec3 vP;out vec3 vN;out vec4 vC;out vec4 vU;out vec4 vL;out vec3 vS;flat out uint vM;flat out uint vF;' +
    'void main(){vec3 p=aP;p.y+=float(aI.y)*uX;vec4 s=uS[aI.x];vP=p;vN=aN.xyz;vC=aC;vU=aU;vS=s.xyz;vM=aI.z;vF=aI.w;' +
    'vL=uLVP*vec4(p+aN.xyz*.06,1.);gl_Position=uVP*vec4(p,1.);if(s.w>.5)gl_Position=vec4(2.,2.,2.,1.);}';
  /* materials (aI.z): 0 plain 1 precast wall 2 metal cladding 3 louvre 4 curtain glass 5 rack front 6 grille 7 fins 8 grass 9 asphalt 10 gravel roof
     11 floor tiles 12 perforated tiles 13 cable tray 14 paving 15 roof membrane 16 insulated pipe 17 screen 18 containment 19 cubicles 20 battery
     21 generator enclosure 22 container 23 foliage 24 tank 25 concrete 26 steel 27 glow 28 fence mesh 29 window band 30 road mark 31 tower casing 32 water
     33 brick-like block 34 coil (V-coil face) */
  var FS_MAIN = HEAD + 'precision highp sampler2DShadow;' +
    'in vec3 vP;in vec3 vN;in vec4 vC;in vec4 vU;in vec4 vL;in vec3 vS;flat in uint vM;flat in uint vF;' +
    'uniform sampler2DShadow uSh;uniform float uShOn;uniform float uShTx;uniform float uShB;uniform vec3 uSun;uniform vec3 uE;uniform vec3 uFogC;uniform vec2 uFog;uniform float uA;uniform float uT;uniform float uLit;uniform vec3 uSky;uniform vec3 uGnd;' +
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
    'uint m=vM;' +
    'if(m==1u){c*=1.-.13*max(ln(u,3.,.035),ln(v,1.5,.035));c*=.95+.08*vn(vec2(u,v)*1.7);}' +
    'else if(m==2u){c*=.9+.14*smoothstep(.2,.8,abs(fract(u/.32)-.5)*2.);spec=.12;gl=40.;}' +
    'else if(m==3u){float s=fract(v/.14);c*=mix(.58,1.04,smoothstep(.05,.55,s));c*=1.-.25*ln(u,1.2,.05);}' +
    'else if(m==4u){vec3 Vd=normalize(uE-vP);float fr=pow(1.-max(dot(n,Vd),0.),3.);vec3 sky=mix(vec3(.30,.42,.55),vec3(.80,.88,.95),clamp(.5+.5*reflect(-Vd,n).y,0.,1.));' +
    'c=mix(c,sky*sky,.45+.4*fr);c*=1.-.65*max(ln(u,1.5,.07),ln(v,1.4,.08));spec=.5;gl=90.;}' +
    'else if(m==5u){float sx=ln(u,.6,.05);float dt=dots(vec2(u,v),.045,.012);c*=1.-.55*sx;c=mix(c,c*.55,dt*.6);' +
    'float led=(1.-smoothstep(.0,.03,abs(v-1.62)))*step(.08,fract(u/.6))*step(fract(u/.6),.3);em=led;c=mix(c,vec3(.05,.65,.85),led);' +
    'c*=1.-.35*(1.-smoothstep(.0,.06,v))-.35*(1.-smoothstep(.0,.06,V-v));spec=.18;gl=50.;}' +
    'else if(m==6u){c*=1.-.32*max(ln(u,.12,.025),ln(v,.12,.025));spec=.1;}' +
    'else if(m==7u){c*=.62+.42*smoothstep(.15,.85,abs(fract(u/.07)-.5)*2.);spec=.15;}' +
    'else if(m==8u){float k=vn(vP.xz*.35)*.6+vn(vP.xz*2.1)*.4;c*=.88+.2*k;}' +
    'else if(m==9u){float k=vn(vP.xz*3.1);c*=.9+.14*k+.06*h21(floor(vP.xz*14.));}' +
    'else if(m==10u){c*=.88+.2*h21(floor(vP.xz*9.));c*=1.-.08*max(ln(u,6.,.05),ln(v,6.,.05));}' +
    'else if(m==11u){c*=1.-.16*max(ln(u,.6,.018),ln(v,.6,.018));spec=.08;}' +
    'else if(m==12u){c*=1.-.18*max(ln(u,.6,.02),ln(v,.6,.02));c=mix(c,c*.62,dots(vec2(u,v),.06,.016));}' +
    'else if(m==13u){float r=ln(u,.3,.04);float sd=1.-smoothstep(.0,.04,min(v,V-v));c*=.75+.25*max(r,sd);c=mix(c,c*.45,1.-max(r,sd));a=max(r,sd)*a+(1.-max(r,sd))*a*.0;}' +
    'else if(m==14u){c*=1.-.12*max(ln(u,1.2,.04),ln(v,1.2,.04));c*=.95+.06*h21(floor(vec2(u,v)/1.2));}' +
    'else if(m==15u){c*=1.-.07*ln(u,1.,.04);c*=.96+.05*vn(vec2(u,v)*.8);}' +
    'else if(m==16u){c*=1.-.15*ln(v,1.,.05);spec=.25;gl=30.;}' +
    'else if(m==17u){float sl=.86+.14*sin(v*90.);float bl=vn(vec2(u*1.5,v*3.)+uT*.15);c=mix(c,c*sl*(.75+.5*bl),1.);em=.9;}' +
    'else if(m==18u){float fr=max(ln(u,1.2,.05),ln(v,1.2,.05));fr=max(fr,1.-smoothstep(.0,.06,min(min(u,v),min(U-u,V-v))));c=mix(c,vec3(.72,.75,.8),fr);a=mix(a,1.,fr);spec=.3;}' +
    'else if(m==19u){float sx=ln(u,.8,.03);float hd=(1.-smoothstep(.0,.02,abs(v-1.75)));c*=1.-.45*sx;c*=1.-.25*hd;' +
    'float ind=dots(vec2(u+.2,v-1.92),.8,.025)*step(1.85,v)*step(v,2.);c=mix(c,vec3(.15,.75,.35),ind);em=ind;spec=.14;}' +
    'else if(m==20u){float sx=ln(u,.6,.03);c*=1.-.4*sx;float led=dots(vec2(u+.08,v),.6,.018)*step(1.65,v)*step(v,1.75);c=mix(c,vec3(.25,.9,.6),led);em=led;}' +
    'else if(m==21u){c*=1.-.25*max(ln(u,1.2,.03),ln(v,1.,.03));float lv=step(V-.9,v)*step(v,V-.2);c*=1.-lv*.3*smoothstep(.2,.8,fract(v/.1));spec=.2;}' +
    'else if(m==22u){c*=.84+.2*smoothstep(.1,.9,abs(fract(u/.28)-.5)*2.);spec=.15;}' +
    'else if(m==23u){float k=vn(vP.xz*.9+vP.y*.7)*.55+vn(vP.xz*3.3+vP.y*2.)*.45;c*=.72+.42*k;c*=.85+.25*clamp(n.y*.5+.5,0.,1.);}' +
    'else if(m==24u){c*=1.-.1*ln(v,1.5,.04);spec=.22;gl=36.;}' +
    'else if(m==25u){c*=.93+.09*vn(vec2(u,v)*2.3);c*=1.-.08*max(ln(u,6.,.03),ln(v,3.,.03));}' +
    'else if(m==26u){spec=.35;gl=60.;}' +
    'else if(m==27u){em=1.;}' +
    'else if(m==28u){float d1=abs(fract((u+v)/.06)-.5),d2=abs(fract((u-v)/.06)-.5);float w=1.-smoothstep(.06,.16,min(d1,d2));a*=mix(.05,1.,w)*(1.-smoothstep(.02,.05,max(fwidth(u),fwidth(v))))+.12;}' +
    'else if(m==29u){float w=step(.25,fract(v/3.4))*step(fract(v/3.4),.6);c=mix(c,vec3(.22,.32,.42),w*.85);c*=1.-.4*ln(u,1.5,.06)*w;spec=.3*w+.05;gl=80.;}' +
    'else if(m==30u){em=.25;}' +
    'else if(m==31u){float lo=step(v,2.6);c*=mix(1.,.72+.3*smoothstep(.1,.7,fract(v/.22)),lo);c*=1.-.12*(1.-lo)*ln(u,1.,.06);}' +
    'else if(m==32u){vec3 Vd=normalize(uE-vP);float fr=pow(1.-max(dot(n,Vd),0.),4.);c=mix(c,vec3(.55,.68,.78),.3+.5*fr);c*=.94+.1*vn(vP.xz*.6+uT*.2);spec=.7;gl=120.;}' +
    'else if(m==33u){c*=1.-.1*max(ln(u,.6,.02),ln(v,.3,.02));}' +
    'else if(m==34u){c*=.7+.34*smoothstep(.2,.8,abs(fract(u/.05)-.5)*2.);spec=.12;}' +
    'float ed=min(min(vU.x,vU.y),min(vU.z,vU.w));float fe=fwidth(ed);float edge=(vF&1u)==0u?(1.-smoothstep(.55*fe,1.7*fe,ed)):0.;' +
    'vec3 col=c;if(uLit>.5){float sh=uShOn>.5?shd():1.;float d=max(dot(n,uSun),0.);float hm=.5+.5*n.y;vec3 amb=mix(uGnd,uSky,hm);' +
    'float ao=(abs(n.y)<.6&&(vF&2u)==0u)?mix(.55,1.,smoothstep(0.,1.2,v)):1.;vec3 Vd=normalize(uE-vP),H=normalize(uSun+Vd);float sp=pow(max(dot(n,H),0.),gl)*spec*sh;' +
    'col=c*(amb*ao+vec3(1.,.95,.86)*d*sh*.95)+vec3(sp);}' +
    'col=mix(col,c*1.35+.08,em);col=mix(col,col*.48,edge*.6);' +
    'col=mix(col,vec3(.79,.81,.85)*vec3(.79,.81,.85),vS.x*.8);col=mix(col,vec3(1.,.66,.2),vS.y*.42);col=mix(col,vec3(1.,.55,.1),vS.z*.3);' +
    'float fd=clamp((length(uE-vP)-uFog.x)/(uFog.y-uFog.x),0.,1.);col=mix(col,uFogC,fd*.85);' +
    'o=vec4(sqrt(max(col,0.)),a*(1.-.6*vS.x)*uA);if(o.a<.004)discard;}';

  var VS_DEPTH = HEAD + 'layout(location=0) in vec3 aP;layout(location=4) in uvec4 aI;uniform mat4 uLVP;uniform float uX;uniform vec4 uS[' + NK + '];' +
    'void main(){vec3 p=aP;p.y+=float(aI.y)*uX;gl_Position=uLVP*vec4(p,1.);if(uS[aI.x].w>.5)gl_Position=vec4(2.,2.,2.,1.);}';
  var FS_DEPTH = HEAD + 'out vec4 o;void main(){o=vec4(1.);}';

  /* fans: blade offsets turn about the axis (0 up, 1 +z, 2 −z, 3 +x, 4 −x) */
  var VS_FAN = HEAD + 'layout(location=0) in vec3 aP;layout(location=1) in vec2 aO;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aI;' +
    'uniform mat4 uVP;uniform float uX;uniform float uT;uniform vec4 uS[' + NK + '];out vec4 vC;out vec3 vS;out vec3 vP;' +
    'void main(){float sp=(float(aI.w)-128.)/20.;float an=uT*sp;float c=cos(an),s=sin(an);vec2 q=vec2(aO.x*c-aO.y*s,aO.x*s+aO.y*c);vec3 d;' +
    'uint ax=aI.z;if(ax==0u)d=vec3(q.x,0.,q.y);else if(ax==1u||ax==2u)d=vec3(q.x,q.y,0.);else d=vec3(0.,q.y,q.x);' +
    'vec3 p=aP+d;p.y+=float(aI.y)*uX;vec4 st=uS[aI.x];vC=aC;vS=st.xyz;vP=p;gl_Position=uVP*vec4(p,1.);if(st.w>.5)gl_Position=vec4(2.,2.,2.,1.);}';
  var FS_FAN = HEAD + 'in vec4 vC;in vec3 vS;in vec3 vP;uniform vec3 uE;uniform vec3 uFogC;uniform vec2 uFog;out vec4 o;' +
    'void main(){vec3 c=vC.rgb;c=mix(c,vec3(.79,.81,.85),vS.x*.8);c=mix(c,vec3(1.,.66,.2),vS.y*.35);float fd=clamp((length(uE-vP)-uFog.x)/(uFog.y-uFog.x),0.,1.);c=mix(c,sqrt(uFogC),fd*.85);o=vec4(c,1.);}';

  /* flows: tubes along a path; pulses move along the path length, a group uniform sets on/off, speed, period and pulse length */
  var VS_TUBE = HEAD + 'layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in float aD;layout(location=4) in uvec4 aI;' +
    'uniform mat4 uVP;uniform float uX;uniform float uGrow;uniform vec4 uG[' + NG + '];out vec4 vC;out vec3 vN;out vec3 vP;out float vD;flat out vec4 vG;' +
    'void main(){vec3 p=aP+aN.xyz*uGrow;p.y+=float(aI.y)*uX;vC=aC;vN=aN.xyz;vP=p;vD=aD;vG=uG[aI.z];gl_Position=uVP*vec4(p,1.);if(vG.x<.003)gl_Position=vec4(2.,2.,2.,1.);}';
  var FS_TUBE = HEAD + 'in vec4 vC;in vec3 vN;in vec3 vP;in float vD;flat in vec4 vG;uniform vec3 uSun;uniform vec3 uE;uniform float uT;uniform float uGlow;out vec4 o;' +
    'void main(){float per=max(vG.z,.5);float ph=fract(vD/per-uT*vG.y/per);float pu=smoothstep(0.,.12,ph)*(1.-smoothstep(vG.w*.6,vG.w,ph));' +
    'vec3 n=normalize(vN);float l=.62+.38*max(dot(n,uSun),0.);vec3 Vd=normalize(uE-vP);float rim=pow(1.-abs(dot(n,Vd)),2.);' +
    'if(uGlow>.5){o=vec4(vC.rgb,vG.x*(.10+.32*pu)*(1.-rim*.6));return;}' +
    'vec3 c=vC.rgb*l;c=mix(c,vec3(1.),pu*.7);c+=rim*.12;o=vec4(c,vG.x*vC.a);}';

  var VS_PT = HEAD + 'layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;layout(location=2) in float aS;uniform mat4 uVP;uniform float uPx;out vec4 vC;' +
    'void main(){gl_Position=uVP*vec4(aP,1.);gl_PointSize=clamp(aS*uPx/max(gl_Position.w,.1),1.5,96.);vC=aC;}';
  var FS_PT = HEAD + 'in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(vC.rgb,vC.a*(1.-r)*(1.-r*.4));}';

  var VS_SKY = HEAD + 'out vec2 vQ;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;vQ=p;gl_Position=vec4(p,.9999,1.);}';
  var FS_SKY = HEAD + 'in vec2 vQ;uniform vec3 uTop;uniform vec3 uHor;uniform float uHz;out vec4 o;void main(){float t=clamp((vQ.y-uHz)*.85+.2,0.,1.);vec3 c=mix(uHor,uTop,pow(t,.8));o=vec4(c,1.);}';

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
      R.P.main = prog(VS_MAIN, FS_MAIN, ['uVP', 'uLVP', 'uX', 'uS', 'uSh', 'uShOn', 'uShTx', 'uShB', 'uSun', 'uE', 'uFogC', 'uFog', 'uA', 'uT', 'uLit', 'uSky', 'uGnd']);
      R.P.depth = prog(VS_DEPTH, FS_DEPTH, ['uLVP', 'uX', 'uS']);
      R.P.fan = prog(VS_FAN, FS_FAN, ['uVP', 'uX', 'uT', 'uS', 'uE', 'uFogC', 'uFog']);
      R.P.tube = prog(VS_TUBE, FS_TUBE, ['uVP', 'uX', 'uGrow', 'uG', 'uSun', 'uE', 'uT', 'uGlow']);
      R.P.pt = prog(VS_PT, FS_PT, ['uVP', 'uPx']);
      R.P.sky = prog(VS_SKY, FS_SKY, ['uTop', 'uHor', 'uHz']);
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
    var A_TUBE = [[0, 3, 0x1406, 0], [1, 4, 0x1400, 12, false, true], [2, 4, 0x1401, 16, false, true], [3, 1, 0x1406, 20], [4, 4, 0x1401, 24, true]];
    function free() {
      if (!R.buf) return;
      R.buf.list.forEach(function (b) { gl.deleteBuffer(b.vb); if (b.ib) gl.deleteBuffer(b.ib); gl.deleteVertexArray(b.va); });
      R.buf = null;
    }
    R.upload = function (S) {
      free(); R.scene = S;
      var list = [];
      Object.keys(S.ch).forEach(function (key) {
        var B = S.ch[key]; if (!B.n || !B.ni) return;
        var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(B.ab, 0, B.n * B.s), gl.STATIC_DRAW);
        var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, B.ix.subarray(0, B.ni), gl.STATIC_DRAW);
        list.push({ t: B.type, L: B.L, tr: B.tr, n: B.ni, vb: vb, ib: ib, va: vao(B.s, B.type === 'fan' ? A_FAN : (B.type === 'tube' ? A_TUBE : A_MAIN), vb, ib) });
      });
      gl.bindVertexArray(null);
      R.buf = { list: list };
    };

    /* ---------------------------------------------------------- frame */
    var I4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    function common(P, F) {
      if (P.u.uVP) gl.uniformMatrix4fv(P.u.uVP, false, F.VP);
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
      gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uLVP, false, F.LVP); gl.uniform1f(P.u.uX, F.X); gl.uniform4fv(P.u.uS, F.S);
      R.buf.list.forEach(function (b) { if (b.t !== 'main' || b.tr || !(F.mask(b.L)) || b.L === 'ghost') return; gl.bindVertexArray(b.va); gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0); });
      gl.bindVertexArray(null); gl.colorMask(true, true, true, true); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    R.draw = function (F) {
      gl.viewport(0, 0, F.w, F.h);
      gl.clearColor(F.fogC[0], F.fogC[1], F.fogC[2], 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      /* sky */
      var P = R.P.sky; gl.useProgram(P.p); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      gl.uniform3fv(P.u.uTop, F.skyTop); gl.uniform3fv(P.u.uHor, F.skyHor); gl.uniform1f(P.u.uHz, F.horizon); gl.bindVertexArray(R.sky); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!R.buf) return;
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
      /* opaque */
      P = R.P.main; gl.useProgram(P.p); common(P, F);
      gl.uniformMatrix4fv(P.u.uLVP, false, F.LVP || I4); gl.uniform1f(P.u.uShOn, F.shOn ? 1 : 0); gl.uniform1f(P.u.uShTx, 1 / R.shSize); gl.uniform1f(P.u.uShB, F.shB || .0006);
      gl.uniform1f(P.u.uA, 1); gl.uniform1f(P.u.uLit, 1); gl.uniform3fv(P.u.uSky, F.amb[0]); gl.uniform3fv(P.u.uGnd, F.amb[1]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.shTex); gl.uniform1i(P.u.uSh, 0);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
      R.buf.list.forEach(function (b) { if (b.t !== 'main' || b.tr || !F.mask(b.L)) return; gl.bindVertexArray(b.va); gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0); });
      gl.disable(gl.POLYGON_OFFSET_FILL);
      /* fans */
      P = R.P.fan; gl.useProgram(P.p); common(P, F);
      R.buf.list.forEach(function (b) { if (b.t !== 'fan' || !F.mask(b.L)) return; gl.bindVertexArray(b.va); gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0); });
      /* transparent: interior glazing and containment, site mesh, building shell */
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      /* flows: solid pass, then a soft halo */
      if (F.flows) {
        P = R.P.tube; gl.useProgram(P.p); common(P, F); gl.uniform4fv(P.u.uG, F.G);
        gl.depthMask(true); gl.uniform1f(P.u.uGrow, 0); gl.uniform1f(P.u.uGlow, 0);
        R.buf.list.forEach(function (b) { if (b.t !== 'tube' || !F.mask(b.L)) return; gl.bindVertexArray(b.va); gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0); });
        gl.depthMask(false); gl.uniform1f(P.u.uGlow, 1); gl.uniform1f(P.u.uGrow, F.glow || .18); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        R.buf.list.forEach(function (b) { if (b.t !== 'tube' || !F.mask(b.L)) return; gl.bindVertexArray(b.va); gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0); });
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
      P = R.P.main; gl.useProgram(P.p); common(P, F); gl.uniform1f(P.u.uA, 1);
      ['int', 'site', 'roof', 'ext', 'ghost'].forEach(function (Ly) {
        R.buf.list.forEach(function (b) { if (b.t !== 'main' || !b.tr || b.L !== Ly || !F.mask(b.L)) return; gl.bindVertexArray(b.va); gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0); });
      });
      /* particles */
      if (R.ptN) {
        P = R.P.pt; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, F.VP); gl.uniform1f(P.u.uPx, F.px);
        gl.bindVertexArray(R.ptVA); gl.drawArrays(gl.POINTS, 0, R.ptN);
      }
      gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
    };
    R.particles = function (ab, n) {
      gl.bindBuffer(gl.ARRAY_BUFFER, R.ptVB);
      if (n * 20 > R.ptCap) { R.ptCap = Math.max(n * 20, R.ptCap * 2, 2048); gl.bufferData(gl.ARRAY_BUFFER, R.ptCap, gl.DYNAMIC_DRAW); }
      if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(ab, 0, n * 20));
      R.ptN = n;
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
