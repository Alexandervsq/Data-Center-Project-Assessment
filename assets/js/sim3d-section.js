/* Open-front systems section. Representative equipment in process order.
   The assessment and the full-campus scene remain the sources of all counts.
   Coordinates are local to this exhibit. Do not include its geometry in site sizing. */
(function(g) {
  'use strict';
  var GE=g.DC3DGeo,C=GE.C,M=GE.M,EQ=GE.EQ,rgb=GE.rgb;
  var iron=rgb('#203840'), steel=rgb('#607783'), nickel=rgb('#B9C6C7'), silver=rgb('#D9DEDD'),
      zinc=rgb('#829997'),stone=rgb('#ABAFA9'),night=rgb('#162630'),grille=rgb('#45515A'),
      green=rgb('#12605B'),jade=rgb('#178E82'),gold=rgb('#EFB934'),brass=rgb('#AF7936'),
      terracotta=rgb('#A8452D'),copper=rgb('#CC7642'),red=rgb('#BD332E'),aqua=rgb('#137FBE'),
      cold=rgb('#0C99AE'),hot=rgb('#EA6342'),orange=rgb('#E8A329'),violet=rgb('#7636BD'),pink=rgb('#DA5D9C');
  var L='section', TAU=Math.PI*2;
  function build(X){
    var S=X.S, rnd=GE.rng(72938), kind='site', labels=[], seats=S.actors||(S.actors=[]), gId=X.GR;
    var isWater=X.air==='WCCH', isDX=X.air==='DX', isIEC=X.air==='IEC', hydronic=isWater||X.air==='ACCH',
        liquid=X.liq, immersed=X.G.cool.tech==='IMM', hv=X.sub.gis, levels=Math.min(3,Math.max(1,X.nf)),
        deck=levels===1?7.2:levels===2?6.25:5.12, height=levels*deck+.36;
    S.section={labels:labels,levels:levels,deck:deck,height:height};
    // Borrow the equipment library without adding its objects to the inventory or site bounds.
    var kit=Object.create(S);
    kit.buf=function(type,layer,tr){return S.buf(type,L,tr);};
    kit.grow=kit.anchor=kit.count=function(){};
    kit.pick=function(b,k){S.pick(b,k,0,L);};
    function mat(c,m,n){return {c:c,k:kind,L:L,m:m||0,seg:n||16,fg:GE.NOEDGE};}
    function box(x,y,z,w,h,d,c,m){S.box(x,y,z,x+w,y+h,z+d,mat(c,m));}
    function cyl(x,y,z,r,h,c,m,n){S.cyl(x,y,z,r,h,mat(c,m,n));}
    function shaft(ax,x1,x2,z,y,r,c,m,n){S.cylH(ax,x1,x2,z,y,r,mat(c,m||M.steel,n));}
    function line(pts,r,col,n){S.pipe(pts,r,mat(col,M.steel,n||7));}
    function bar(a,b,r,c){line([a,b],r,c,6);}
    function disc(x,y,z,r,c,n){S.disc(x,y,z,r,'z',mat(c,M.steel,n));}
    function hit(x,y,z,w,h,d){S.pick([x,y,z,x+w,y+h,z+d],kind,0,L);}
    function tag(x,y,z,en,zh,zone,primary){labels.push({p:[x,y,z],nm:[en,zh],zone:zone,k:kind,primary:primary});}
    function shadow(x,y,z,w,d){
      S.rect('y',y+.009,x,z,x+w,z+d,{c:night,k:'site',m:42,a:.66,L:L,fg:3});
    }
    function pool(x,y,z,r){
      S.rect('y',y+.017,x-r,z-r,x+r,z+r,{c:rgb('#FFDDA2'),k:'lamp',m:43,a:.68,L:L,fg:3});
    }
    function rail(x,y,z,len){
      var n=Math.ceil(len/1.55);
      for(var j=0;j<=n;j++)cyl(x+len*j/n,y,z,.029,1.05,gold,M.steel,6);
      [.49,1.03].forEach(function(h){shaft('x',x,x+len,z,y+h,.035,gold,M.steel,8);});
      box(x,y,z-.04,len,.095,.08,iron);
    }
    function ladder(x,y,z,h){
      [x,x+.58].forEach(function(a){cyl(a,y,z,.038,h+.8,steel,M.steel,8);});
      for(var a=.21;a<h;a+=.305)shaft('x',x,x+.58,z,y+a,.027,nickel,M.steel,6);
      for(var a=1.91;a<h;a+=.93){
        var pts=[];
        for(var j=0;j<=8;j++)pts.push([x+.29+.417*Math.cos(j*Math.PI/8),y+a,z+.5*Math.sin(j*Math.PI/8)]);
        line(pts,.023,gold);
      }
    }
    function valve(x,y,z,r,c){
      shaft('z',z,z+r*2.35,x,y,r*.27,steel);
      var pts=[],a=z+r*2.37;
      for(var j=0;j<=18;j++)pts.push([x+Math.cos(j*TAU/18)*r*1.38,y+Math.sin(j*TAU/18)*r*1.38,a]);
      line(pts,.028,c);
      for(var j=0;j<4;j++)bar([x,y,a],pts[Math.round(j*4.5)],.018,c);
      cyl(x,y,z,r*.23,r*2.37,nickel);
      shaft('z',z-.05,z+.04,x,y+r*2.5,.126,iron);
      disc(x,y+r*2.5,z+.046,.099,silver);
      bar([x,y+r*2.5,z+.058],[x+.038,y+r*2.5+.055,z+.058],.012,night);
    }
    function route(group,pts,r,col,service){
      var q=GE.elbows(pts,r*2.35,5);
      // Keep a physical pipe/cable visible with animation off. Sleeve rings sit on straight sections.
      S.pipe(q,r,mat(col,M.steel,service?8:14));
      S.flow(gId(group),q,r*1.035,col,{k:kind,L:L,seg:service?7:12});
      if(service)return;
      for(var j=1;j<pts.length;j++){
        var a=pts[j-1],b=pts[j],v=b.map(function(t,i){return t-a[i];}),d=Math.hypot.apply(null,v);
        if(d<r*7)continue;
        function p(t){return v.map(function(x,i){return a[i]+x*t/d;});}
        for(var t=r*3.4;t<d-r*2.8;t+=2.7) {
          line([p(t-.058),p(t+.058)],r*1.17,nickel,14);
          line([p(t-.014),p(t+.014)],r*1.19,grille,14);
        }
      }
    }
    function worker(x,y,z,role,yaw,col){
      seats.push({type:role,pts:[[x,y,z],[x,y,z]],mode:'still',spd:0,col:col||C.person,L:L,f:0,yaw:yaw||0,ph:rnd()*6});
    }
    function walk(x,x1,y,z,col){
      seats.push({type:'worker',pts:[[x,y,z],[x1,y,z]],mode:'ping',spd:.91,hold:5,col:col,L:L,f:0,ph:rnd()*6,t0:rnd()});
    }
    function panel(x,y,z,n,col,role){
      kind=role;
      for(var i=0;i<n;i++){
        var a=x+i*.77;
        box(a,y,z,.745,2.43,1.14,col,M.steel);
        box(a+.038,y+.1,z+1.14,.668,2.19,.038,GE.mul(col,1.08),M.clad);
        box(a+.08,y+.18,z+1.19,.573,.425,.04,grille,M.louvre);
        box(a+.13,y+1.46,z+1.19,.465,.48,.068,night);
        box(a+.165,y+1.57,z+1.263,.397,.255,.009,C.screen,M.screen);
        box(a+.594,y+.75,z+1.194,.042,.41,.058,iron);
        for(var j=0;j<3;j++)box(a+.165+j*.115,y+1.495,z+1.26,.048,.031,.02,j===1?gold:jade,M.glow);
        box(a+.115,y+2.111,z+1.195,.48,.087,.01,i%2?gold:silver);
      }
      box(x-.052,y,z-.017,n*.77+.065,.12,1.255,iron);
      hit(x,y,z,n*.77,2.55,1.25);
      shadow(x-.45,y,z-.56,n*.77+1,2.43);
    }
    function framing(x,y,z,w,h,d,finish){
      kind='bldg';
      box(x,y,z,w,h,d*.018,finish||steel,M.clad);
      box(x,y+h,z-.23,w,.22,d+.48,steel,M.roof);
      box(x-.1,y+h+.18,z-.23,w+.2,.14,d+.48,green,M.steel);
      var bays=w>18?Math.ceil(w/6):2;
      for(var a=0;a<=bays;a++){
        var xx=x+w*a/bays;
        box(xx-.095,y,z,.19,h,d*.013,iron,M.steel);
        if(!a||a===bays||w>18){
          box(xx-.105,y,z+d-.29,.21,h,.185,iron,M.steel);
          box(xx-.15,y,z+d-.31,.3,h,.044,zinc,M.steel);
        }
        box(xx-.112,y+h-.22,z,.224,.22,d,iron,M.steel);
        if(a<bays){
          var mid=xx+w/bays/2;
          box(mid-1.55,y+h-.28,z+d*.64,3.1,.085,.21,C.lamp,M.glow);
          pool(mid,y,z+d*.72,3.1);
        }
      }
      box(x,y+h-.22,z+d-.23,w,.29,.21,iron,M.steel);
      box(x,y+h-.016,z+d+.19,w,.15,.081,jade,M.steel);
    }
    // Ground, verge, service road, drainage and working yard.
    box(-370,-.62,-320,740,.52,640,C.lawn,M.grass);
    box(-43,-.135,-11,85,.26,19.5,C.pave,M.pave);
    box(-190,-.093,8.5,380,.094,6.7,C.road,M.asphalt);
    for(var i=-110;i<110;i+=5.5)box(i,.012,11.78,2.8,.015,.117,C.mark,M.mark);
    for(var i=-43;i<42;i+=1.1)box(i,.006,8.33,1.09,.165,.22,Math.round(i/1.1)%2?iron:silver,M.conc);
    for(var i=-42;i<40;i+=4.5){
      box(i,.128,7.82,1.1,.009,.41,grille,M.grille);
      for(var j=0;j<6;j++)box(i+1.41+j*.36,.129,7.119,.18,.014,.067,C.mark,M.mark);
    }
    for(var i=-84;i<=85;i+=5.5){
      for(var r=0;r<2;r++)EQ.tree(kit,i+rnd()*4,-23-r*18+rnd()*5,rnd,.84+rnd()*.61);
    }
    [-40,-27,-13,1,16,30,40].forEach(function(x){
      EQ.lamp(kit,x,7.76,5.31,{arm:1.43});pool(x+1,.13,6.3,3.8);pool(x+.6,.013,10.5,4.72);
    });
    [0,1,2].forEach(function(i){
      seats.push({type:i===1?'truck':'car',pts:i===1?[[65,.016,13.55],[-65,.016,13.55]]:[[-65,.016,10.06],[65,.016,10.06]],mode:'loop',spd:i===1?4.6:6.4,ph:0,t0:[.28,.39,.81][i],col:[silver,green,blueCar()][i],L:L,f:0});
    });
    for(var j=0;j<6;j++){
      seats.push({type:'bird',circle:[-2,20+j*.87,-21,27+j*.96],spd:.16,t0:j*.052+.29,col:iron,L:L,f:0,sc:.99});
    }
    function blueCar(){return rgb('#255264');}
    walk(-33,-12,.137,6.33,copper);walk(19,38,.137,6.06,blueCar());
    // Electrical yard. Only use an HV lattice gantry where the assessment calls for an HV intake.
    kind='sub';
    var tx=-36.7,top;
    if(hv){
      top=EQ.pylon(kit,-39,-3,19,3.68,{k:'sub'});
      var end=EQ.pylon(kit,-61,-25,19,3.68,{k:'sub'});
      top.forEach(function(pt,i){
        var path=EQ.wire(kit,end[i],pt,1.28,{k:'sub',r:.038});
        S.flow(gId('pln'),path,.055,orange,{L:L,k:'sub'});
      });
      tag(-38.95,17.7,-3,X.sub.kv+' kV intake',X.sub.kv+' kV进线','power',true);
    }else{
      top=[];
      [-39,-62].forEach(function(x,i){
        cyl(x,0,-3,.19,12.62,stone,M.conc);
        box(x-.1,11.9,-5.1,.2,.16,4.2,steel,M.steel);
        for(var j=0;j<3;j++){
          var z=-4.77+j*1.77;
          for(var k=0;k<6;k++)cyl(x,12.02+k*.083,z,.16,.055,iron,M.steel,10);
          if(!i)top.push([x,12.54,z]);
          else {
            var wire=EQ.wire(kit,[x,12.54,z],top[j],1.6,{k:'sub',r:.039});
            S.flow(gId('pln'),wire,.053,orange,{L:L,k:'sub'});
          }
        }
      });
      tag(-39,12.6,-3,'20 kV intake','20 kV进线','power',true);
    }
    var vol=(X.el.lvV||400)+' V',ibt=X.hv.ibt, high=ibt?150:X.sub.kv;
    // In EHV studies the interbus bank precedes the separate 150 kV receiving bay.
    if(ibt){
      box(-40.68,.134,-9.54,6.07,.52,3.97,stone,M.conc);
      box(-40.32,.61,-9.36,5.46,5.58,3.12,steel,M.tank);
      for(var j=0;j<24;j++)box(-40.04+j*.214,1.08,-6.36,.09,4.72,.52,nickel,M.steel);
      for(var j=0;j<3;j++){
        var p=-39.74+j*2.02;
        cyl(p,6.16,-8.11,.138,2.06,iron);
        for(var k=0;k<12;k++)cyl(p,6.28+.147*k,-8.11,.288-.007*k,.064,terracotta);
        var wire=EQ.wire(kit,top[j*2],[p,8.228,-8.11],.53,{k:'sub',r:.043});
        S.flow(gId('pln'),wire,.069,orange,{L:L,k:'sub'});
        top[j*2]=[p,6.19,-6.64];
        cyl(p,6.18,-6.64,.128,.63,brass);
      }
      tag(-37.74,8.233,-8.11,X.sub.kv+' → 150 kV',X.sub.kv+' → 150 kV','power');
      hit(-40.73,.134,-9.54,6.1,8.16,4.1);
    }
    // Closed disconnector, measurement transformers, protective arresters and
    // enclosed breaker tanks in phase order. Selected clearances are compressed.
    box(-40.88,.134,.28,3.78,.347,4.07,stone,M.conc);
    box(-40.54,.47,.41,3.14,.23,3.83,iron,M.steel);
    if(!hv){
      box(-40.24,.68,.58,2.61,2.55,3.24,GE.mix(nickel,steel,.42),M.cubicle);
    }
    function protectedIntake(i,xx){
      var x=-40.07+i*1.064,z=2.61;
      shaft('z',.77,3.61,x,1.485,.435,zinc);
      for(var a=0;a<5;a++)shaft('z',.95+a*.61,1+a*.61,x,1.485,.476,steel);
      cyl(x,1.41,1.21,.371,2.02,steel,M.steel);
      cyl(x,1.44,z,.354,1.99,steel,M.steel);
      for(var j=0;j<2;j++){
        var zp=j?z:1.21;
        cyl(x,3.31,zp,.096,1.992,iron,M.steel);
        for(var k=0;k<9;k++)cyl(x,3.59+k*.174,zp,.208-k*.007,.062,j?terracotta:iron,M.steel);
        cyl(x,5.19,zp,.145,.15,brass,M.steel);
      }
      // Surge arrester is a shunt to earth. Normal current travels through the bay.
      cyl(x,.64,3.48,.093,3.24,steel,M.steel,9);
      for(var j=0;j<13;j++)cyl(x,2.14+j*.123,3.48,.211,.042,terracotta,M.steel,10);
      line([[x,3.84,3.48],[x,4.164,3.48],[x,5.34,z]],.042,brass);
      box(x-.406,.791,3.741,.811,1.06,.278,nickel,M.steel);
      box(x-.31,1.373,4.019,.625,.31,.036,night);
      box(x-.27,1.408,4.063,.418,.21,.008,C.screen,M.screen);
      box(x+.187,1.444,4.063,.049,.086,.017,jade,M.glow);
      var q=EQ.wire(kit,top[hv?i*2:i],[x,5.343,1.21],.42,{k:'sub',r:.041});
      S.flow(gId('pln'),q,.064,orange,{L:L,k:'sub'});
      route('pln',[[x,5.34,1.21],[x,1.49,1.21],[x,1.49,z],[x,5.34,z],
        [x,6.77+i*.48,z],[xx,6.77+i*.48,z],[xx,6.77+i*.48,1],[xx,6.22,1]],.058,orange,true);
    }
    hit(-40.68,.46,.47,3.32,4.89,3.63);
    tag(-38.98,4.47,2.617,hv?'Protected GIS bay':'MV ring main unit',hv?'GIS保护间隔':'中压环网柜','power');
    shadow(tx-1,.125,-1,8.6,6);
    box(tx-.45,.125,-.42,7.56,.325,4.56,stone,M.conc);
    box(tx,.45,0,5,3.34,3,steel,M.steel);
    for(var i=0;i<24;i++)box(tx+.23+i*.19,.83,2.88,.074,2.76,.62,nickel,M.steel);
    for(var i=0;i<3;i++){
      var x=tx+.72+i*1.71;
      cyl(x,3.77,1,.19,2.35,iron,M.steel);
      for(var j=0;j<11;j++)cyl(x,4.15+j*.16,1,.288-j*.008,.071,terracotta,M.steel);
      cyl(x,5.91,1,.151,.31,brass,M.steel);
      protectedIntake(i,x);
    }
    shaft('x',tx,tx+4.9,-.31,4.46,.545,steel);
    // Oil headers, flanged cover, level gauge, temperature panel and fan guards.
    [1.13,3.28].forEach(function(y){
      shaft('x',tx+.041,tx+4.98,3.41,y,.084,iron);
      for(var i=0;i<6;i++)shaft('z',2.93,3.412,tx+.19+i*.916,y,.061,zinc);
    });
    box(tx-.105,3.738,-.093,5.211,.11,3.165,zinc,M.steel);
    for(var i=0;i<19;i++)cyl(tx+.11+.266*i,3.842,2.989,.041,.06,brass,M.steel,6);
    line([[tx+.74,3.71,.286],[tx+.74,4.61,-.39],[tx+3.33,4.61,-.39]],.086,iron);
    box(tx-.17,.767,2.217,.657,1.468,.924,zinc,M.cubicle);
    box(tx-.109,1.608,3.149,.514,.446,.056,night);
    disc(tx+.145,1.841,3.223,.139,silver);
    bar([tx+.145,1.837,3.229],[tx+.106,1.936,3.229],.019,night);
    for(var i=0;i<3;i++){
      var xx=tx+1.024+i*1.431;
      shaft('z',3.47,3.722,xx,2.127,.602,iron,M.steel,24);
      disc(xx,2.127,3.727,.525,night,24);
      S.fan(xx,2.127,3.745,.494,7,{k:kind,L:L,ax:1,s:4,c:nickel});
      disc(xx,2.127,3.772,.107,zinc);
      for(var n=0;n<5;n++){
        var dx=.559*Math.cos(n*Math.PI/5),dy=.559*Math.sin(n*Math.PI/5);
        bar([xx-dx,2.127-dy,3.791],[xx+dx,2.127+dy,3.791],.012,steel);
      }
    }
    for(var i=0;i<2;i++)box(tx-.37+i*5.78,.43,-.29,.109,.27,4.051,grille,M.conc);
    box(tx-.372,.43,3.817,5.896,.269,.119,grille,M.conc);
    hit(tx,.44,0,5.17,5.61,3.83);
    tag(tx+2.83,5.94,1,hv?high+' → 20 kV':'20 kV → '+vol,hv?high+' → 20 kV':'20 kV → '+vol,'power');
    // Protected power gallery and the open engine enclosure behind it.
    var slab=.34;
    box(-28,.125,-6.4,12.27,.215,11.42,stone,M.conc);
    framing(-28,slab,-6,12,4.27,10.2,zinc);
    panel(-27.6,slab,1.7,4,silver,hv?'mvsg':'lv');
    panel(-24.23,slab,1.7,4,zinc,'lv');
    panel(-20.81,slab,1.7,5,silver,'ups');
    tag(-19,3.16,2.91,'UPS · '+vol+' out','UPS · '+vol+'输出','power',true);
    kind='lv';
    route(hv?'mvring':'txlv',[[tx+4,2,2.7],[-31.4,2,2.7],[-31.4,.61,4.2],[-26.8,.61,4.2],[-26.8,1,2.45]],.107,orange,true);
    if(hv){
      box(-30.89,.46,1.6,2.43,2.53,2.02,steel,M.louvre);
      kind='tx';hit(-30.89,.46,1.6,2.43,2.53,2.02);
      box(-30.966,.316,1.47,2.55,.179,2.27,iron);
      box(-30.38,2.36,3.633,1.43,.217,.071,brass,M.steel);
      tag(-29.68,3.06,3.42,'20 kV → '+vol,'20 kV → '+vol,'power');
      route('txlv',[[-26.8,2.64,2.23],[-26.8,3.08,2.23],[-29.7,3.08,2.23],[-29.7,2.14,2.23]],.101,orange,true);
      route('txlv',[[-29.7,2.14,2.23],[-29.7,3.36,2.23],[-23.22,3.36,2.23],[-23.22,2.38,2.23]],.104,orange,true);
    }else route('txlv',[[-26.8,2.54,2.23],[-26.8,3.14,2.23],[-23.22,3.14,2.23],[-23.22,2.48,2.23]],.1,orange,true);
    route('lvups',[[-23.22,2.61,2.4],[-23.22,3.63,2.4],[-19.17,3.63,2.4],[-19.17,2.74,2.4]],.116,orange,true);
    var gy=4.97;
    framing(-28,gy,-6,12,4.89,10.2,grille);
    kind='gen';
    box(-27.66,gy,-.56,10.98,.45,3.55,night,M.steel);
    box(-27.46,gy+.44,-.32,1.94,2.85,3.15,green,M.louvre);
    shaft('x',-25.4,-19.56,1.42,gy+1.61,1.08,jade);
    shaft('x',-19.6,-17.1,1.42,gy+1.61,1.18,steel);
    for(var j=0;j<8;j++){
      var a=-25.34+j*.72;
      box(a,gy+1.79,.25,.61,1.08,2.43,green,M.steel);
      box(a+.035,gy+2.82,.19,.54,.291,2.55,nickel,M.steel);
      shaft('z',2,2.97,a+.281,gy+1.85,.177,iron);
      disc(a+.281,gy+1.85,2.98,.134,brass);
      line([[a+.21,gy+2.54,2.6],[a+.21,gy+2.68,2.98],[a+.3,gy+1.19,2.98]],.051,copper);
    }
    for(var j=0;j<16;j++)shaft('x',-19.48+j*.14,-19.415+j*.14,1.42,gy+1.61,1.23,zinc);
    // Jacket-water manifold, fuel rack, filters, junction cabinet and acoustic mounts.
    shaft('x',-25.276,-19.834,3.06,gy+1.02,.089,zinc);
    shaft('x',-25.276,-19.834,3.051,gy+2.442,.064,copper);
    for(var j=0;j<8;j++){
      var xx=-25.058+j*.72;
      line(GE.elbows([[xx,gy+1.852,2.861],[xx,gy+1.852,3.059],[xx,gy+1.022,3.059]],.088,4),.056,steel,9);
      box(xx-.232,gy+.299,2.851,.453,.277,.274,grille,M.steel);
      for(var k=0;k<4;k++)disc(xx+.131*Math.sin(k*Math.PI/2),gy+1.85+.131*Math.cos(k*Math.PI/2),2.997,.024,nickel,6);
    }
    for(var j=0;j<3;j++){
      cyl(-25.209+j*.352,gy+.554,3.144,.143,.56,silver,M.steel);
      cyl(-25.209+j*.352,gy+1.114,3.145,.149,.077,grille,M.steel);
    }
    box(-18.996,gy+.54,2.606,1.316,1.841,.554,zinc,M.cubicle);
    box(-18.87,gy+1.38,3.161,1.08,.789,.05,iron);
    box(-18.78,gy+1.59,3.216,.714,.411,.018,C.screen,M.screen);
    for(var j=0;j<3;j++)disc(-18.78+.189*j,gy+1.482,3.226,.048,j===0?red:jade);
    for(var j=0;j<5;j++)shaft('x',-17.89+j*.164,-17.813+j*.164,1.427,gy+1.597,1.24,zinc);
    for(var j=0;j<8;j++)box(-27.197+j*1.341,gy+.081,2.986,.499,.203,.073,steel,M.steel);
    line(GE.elbows([[-25.541,gy+2.636,2.78],[-25.541,gy+3.491,2.78],[-24.001,gy+3.491,2.78],[-24.001,gy+3.016,2.78]],.157,5),.129,jade,12);
    line([[-25,gy+3.26,1.51],[-22,gy+3.26,1.51],[-22,gy+4.03,1.5],[-17.43,gy+4.03,1.5],[-17.43,14.38,1.5]],.26,steel,16);
    cyl(-17.43,10.2,1.5,.52,2.67,nickel,M.steel);cyl(-17.43,14.3,1.5,.36,.12,iron);
    S.emitter({type:'plume',n:24,gr:gId('exhaust'),p:[-17.43,14.46,1.5],r:.39,rise:1.92,life:3,a:93,c:[127,131,139],size:1.2,L:L,f:0});
    route('gen',[[-17.17,gy+1.3,1.71],[-16.25,gy+1.3,1.71],[-16.25,3.82,1.71],[-22.68,3.82,1.71],[-22.68,2.61,2.36]],.086,orange,true);
    tag(-22.32,9.81,1.66,'Standby generator','备用发电机','power',true);
    hit(-27.66,gy,-.55,11,3.9,3.55);
    rail(-27.88,gy,4.17,11.73);ladder(-28.07,.32,4.44,gy-.3);
    kind='fuel';
    cyl(-30.45,.25,-2,1.61,6.93,silver,M.tank,28);cyl(-30.45,5.96,-2,1.635,.36,terracotta,M.steel,28);
    hit(-32,.25,-3.61,3.22,6.93,3.22);
    route('fuel',[[-29.39,1,-1.52],[-28.38,1,-1.52],[-28.38,5.34,-1.52],[-23,5.34,-1.52],[-23,5.34,1.5]],.086,copper);

    // Data building in section. The clearances, spans and sample bays are illustrative.
    // A single-level design keeps its electrical service room alongside the racks.
    var base=levels>1?1:0, first=base*deck+slab, last=(levels-1)*deck+slab;
    var serverX=levels>1?-12:-4, networkX=-13.49;
    kind='bldg';
    box(-15,.125,-7.63,29,.211,12.63,stone,M.conc);
    for(var f=0;f<levels;f++){
      var y=slab+deck*f;
      framing(-15,y,-7.47,29,deck-.37,11.7,grille);
      box(-15,y-.115,-7.47,29,.123,11.78,iron,M.steel);
      box(-14.87,y,-7.39,28.71,.018,11.55,silver,M.tiles);
      box(-15,y,-7.45,.21,deck-.35,11.41,silver,M.clad);
      box(13.8,y,-7.45,.23,deck-.35,11.41,silver,M.clad);
      box(-15,y-.14,4.18,29,.176,.15,zinc,M.steel);
      for(var j=0;j<5;j++){
        var xl=-14.95+5.78*j, yz=y+deck-.76;
        box(xl,yz,3.98,5.79,.087,.113,iron,M.steel);
        for(var k=0;k<7;k++){
          var px=xl+.826*k;
          bar([px,yz+(k%2?.34:0),4.04],[px+.826,yz+(k%2?0:.34),4.04],.037,steel);
        }
      }
      if(f>=base){
        var rackKind=liquid?'gpurack':'rack', start=serverX, space=levels===1?3.38:4.95;
        var nGroups=liquid?3:4;
        if(levels===1&&!liquid)nGroups=3;
        var hRack=Math.min(2.64,Math.max(2.14,X.rh)),bank=liquid?5:6;
        // An open blade/switch front at the head of each representative bank.
        for(var b=0;b<nGroups;b++){
          var x=start+b*space, w=Math.min(space-.73,.677*bank),bw=w/bank;
          kind=rackKind;
          if(immersed){
            box(x,y+.096,-.35,w,1.16,2.93,steel,M.clad);
            box(x+.04,y+1.269,-.31,w-.08,.045,2.85,C.water,M.water);
            for(var a=0;a<12;a++)box(x+.11+a*(w-.2)/12,y+1.252,.04,.047,.13,2.21,iron,M.steel);
          }else{
            for(var j=0;j<bank;j++){
              var xx=x+j*bw;
              for(var row=0;row<2;row++){
                var rz=row?-3.2:.73;
                var o=mat(j===1?grille:C.rack,M.plain);
                o.mz=j===1?35:M.rack;o.mn=36;o.mt=M.grille;
                S.box(xx,y+.049,rz,xx+bw-.018,y+.06+hRack,rz+1.414,o);
                box(xx+.012,y+.11,rz+1.415,.025,hRack-.13,.026,zinc,M.steel);
                box(xx+.05,y+hRack-.061,rz+1.417,bw-.11,.083,.025,iron);
                box(xx+.073,y+hRack-.043,rz+1.443,.196,.043,.015,liquid?cold:orange);
                box(xx+bw-.074,y+.92,rz+1.442,.021,.283,.05,nickel,M.steel);
                if(row===0)for(var led=0;led<5;led++){
                  box(xx+.055,y+.41+led*.325,rz+1.425,.041,.019,.012,led%2?jade:aqua,M.glow);
                }
              }
            }
            box(x,y+.024,-1.73,w,.031,2.38,GE.mul(C.hot,.75),M.perf);
            box(x,y+hRack+.077,-1.73,w,.064,2.39,nickel,M.grille);
          }
          shadow(x-.25,y+.021,.13,w+.55,2.53);
          hit(x,y+.034,.67,w,hRack+.084,1.57);
          kind='busway';
          for(var a=0;a<2;a++){
            var ey=y+deck-1.46+a*.28,ez=1.48+a*.38;
            box(x,ey-.07,ez-.093,w,.15,.186,steel,M.steel);
            for(var j=0;j<bank;j++){
              var xx=x+(j+.5)*bw;
              box(xx-.1,ey-.16,ez-.15,.2,.22,.37,a?C.busB:C.busA,M.steel);
              route('bus',[[xx,ey,ez],[xx,y+hRack+.25,ez],[xx,y+hRack+.25,ez-.35],[xx,y+hRack-.12,ez-.35]],.035,a?C.busB:C.busA,true);
            }
          }
          if(liquid){
            kind='manifold';
            [0,1].forEach(function(s){
              var ty=y+hRack+.36+s*.215, mx=x+w-.09+s*.14;
              var branch=[[6.01,y+1.54,1.99],[6.01,ty,1.99],[mx,ty,1.99],[mx,y+.46,1.99]];
              route('tcs',s?branch.reverse():branch,.062,s?hot:cold,true);
              for(var l=0;l<4;l++)line([[mx,y+.64+l*.45,2],[mx,y+.58+l*.45,2.28],[x+w-.21,y+.64+l*.45,2.292]],.027,s?hot:cold,7);
            });
          }
        }
        kind='busway';
        [0,1].forEach(function(a){
          var ey=y+deck-1.46+a*.28,ez=1.48+a*.38;
          route('bus',[[-19.17,2.69,2.287],[-19.17,3.32,2.287],[-14.54+a*.33,3.32,2.287],[-14.54+a*.33,ey,2.287],[-14.54+a*.33,ey,ez],[start+(nGroups-1)*space+w,ey,ez]],.081,a?C.busB:C.busA,true);
        });
        // An optical splice at the carrier entry terminates in the MMR. From the
        // fibre panel, separate strands feed core ports and each row switch.
        kind='fibre';
        for(var a=0;a<2;a++){
          var z=1.201+.176*a, top=y+deck-1.039, xx=start+.32+a*.19;
          var riser=-11.83+a*.126,group=a?'fibre2':'fibre',color=a?pink:violet;
          var p=[[-11.941+a*.121,2.509,1.617],[riser,2.894,1.617],[riser,2.894,z],[riser,top,z],[start+(nGroups-1)*space+.321+a*.19,top,z]];
          route(group,a?p.reverse():p,.046,color,true);
          for(var j=0;j<nGroups;j++){
            var tx0=start+space*j,drop=tx0+.321+a*.19;
            var line0=[[drop,top,z],[drop,y+hRack+.14,z],[drop,y+hRack+.14,2.229],[drop,y+hRack-.109,2.229]];
            route(group,a?line0.reverse():line0,.029,color,true);
            if(!a){
              box(tx0+.033,y+hRack-.158,2.164,.513,.126,.074,night,36);
              for(var q=0;q<7;q++)box(tx0+.071+.06*q,y+hRack-.103,2.239,.042,.027,.016,q%3?jade:gold,M.glow);
            }
            // Bundled patch cords from the rack switch along its vertical cable manager.
            for(var link=0;link<3;link++){
              var endY=y+hRack-.52-link*.528;
              var lead=[[drop,y+hRack-.109,2.229],[drop, y+hRack-.243,2.339],[tx0+.526+a*.047,y+hRack-.243,2.339],
               [tx0+.526+a*.047,endY,2.339],[tx0+.411,endY,2.165]];
              route(group,a?lead.reverse():lead,.011,color,true);
            }
          }
        }
        // Cable basket with crossbars, kept separate from the power tap-offs.
        var trEnd=start+(nGroups-1)*space+w;
        for(var a=0;a<2;a++)shaft('x',-11.93,trEnd,1.076+a*.391,top-.071,.025,steel,M.steel,6);
        for(var dx=-11.91;dx<trEnd;dx+=.606)shaft('z',1.076,1.466,dx,top-.086,.016,nickel,M.steel,5);
        // Supply and return headers at the air handler, with an exposed fan wheel and hydronic coil.

        kind='crah';
        box(8.9,y+.068,-.6,4.28,2.998,2.77,silver,M.clad);
        box(9.12,y+.26,2.173,3.848,2.55,.113,iron,M.grille);
        for(var a=0;a<2;a++)for(var j=0;j<2;j++){
          var xx=9.76+a*1.287, yy=y+.9+j*1.206;
          shaft('z',2.259,2.372,xx,yy,.565,zinc);
          disc(xx,yy,2.383,.514,night,20);
          S.fan(xx,yy,2.417,.496,7,{L:L,k:'crah',ax:1,s:3.67,c:nickel});
          disc(xx,yy,2.436,.111,steel,12);
          for(var v=0;v<4;v++){
            var dx=.53*Math.cos(v*Math.PI/4),dy=.53*Math.sin(v*Math.PI/4);
            bar([xx-dx,yy-dy,2.452],[xx+dx,yy+dy,2.452],.011,steel);
          }
        }
        box(11.7,y+.32,2.292,1.187,2.41,.14,zinc,M.coil);
        if(!isIEC){
          var circuit=[[11.78,y+.54,2.481]];
          for(var j=0;j<7;j++){
            var row=y+.54+j*.312,ax=j%2?11.78:12.82;
            circuit.push([ax,row,2.481]);if(j<6)circuit.push([ax,row+.312,2.481]);
          }
          route(isDX?'refr':'chw',circuit.slice(0,8),.055,aqua,true);
          route(isDX?'refr':'chw',circuit.slice(7),.055,hot,true);
          route(isDX?'refr':'chw',[[15,y+.44,3.41],[11.78,y+.44,3.41],[11.78,y+.54,2.481]],.103,aqua);
          route(isDX?'refr':'chw',[[12.82,y+2.41,2.481],[12.82,y+2.41,3.64],[15.61,y+2.41,3.64]],.103,hot);
        }
        hit(8.9,y+.07,-.6,4.26,3.01,3);
        var paths=[];
        for(var j=0;j<nGroups;j++){
          var xx=start+space*j+1.5;
          paths.push({pts:[[9.45,y+.49,2.61],[xx,y+.43,2.61],[xx,y+1.22,2.4],[xx,y+1.26,.41],[xx,y+2.67,-.41],[8.69,y+2.89,-.41],[9.42,y+1.88,-.31]],hi:3});
        }
        S.emitter({type:'stream',gr:gId('air'),f:0,L:L,paths:paths,per:15,spd:2.46,size:.365,c0:X.AIRC,c1:X.AIRH,a:182});
        if(liquid){
          kind='cdu';
          panel(5.27,y+.025,.078,3,silver,'cdu');
          box(5.62,y+.214,1.43,1.64,2.12,.502,iron);
          for(var q=0;q<14;q++)box(5.71+q*.103,y+.341,1.77,.045,1.88,.37,q%2?zinc:nickel,M.steel);
          for(var s=0;s<2;s++){
            var p=[[14.59-s*.38,y+.24+s*2.84,3.747],[7.03-s*.97,y+.24+s*2.84,3.747],[7.03-s*.97,y+.24+s*2.84,2.21],[7.03-s*.97,y+.67+s*1.19,2.11]];
            route('fw',s?p.reverse():p,.088,s?hot:aqua);
          }
        }
        kind='sprk';
        route('fireW',[[16.34,y+deck-.735,3.02],[-14,y+deck-.735,3.02]],.061,red,true);
        kind='vesda';
        route('vesda',[[-13,y+deck-.95,3.28],[12.77,y+deck-.95,3.28],[12.77,y+1.8,3.28],[13.51,y+1.8,3.28]],.034,silver,true);
        box(13.34,y+1.27,2.88,.45,.62,.454,red,M.cubicle);
        for(var i=0;i<8;i++){
          var xx=-13.3+3.51*i;
          cyl(xx,y+deck-.94,3.02,.033,.191,brass);
          cyl(xx,y+deck-.973,3.02,.092,.025,red);
          cyl(xx+.516,y+deck-1.016,3.28,.066,.07,red);
        }
        if(f===levels-1){
          kind=rackKind;
          tag(start+3.14,y+hRack+.11,1.87,immersed?'Immersion tanks':liquid?'Liquid-cooled racks':'Server cabinets',immersed?'浸没式冷却槽':liquid?'液冷机柜':'服务器机柜','it',true);
          kind='crah';tag(10.39,y+2.92,2.41,isDX?'DX air handler':isIEC?'Supply fans':'Cooling coil & fans',isDX?'直膨空调':isIEC?'送风机':'冷却盘管与风机','cool',true);
          kind='busway';tag(start+6.6,y+deck-1.26,1.67,'A / B busways','A / B 母线','it');
          if(liquid){kind='cdu';tag(6.53,y+2.52,1.81,'CDU exchanger','CDU换热器','cool',true);}
          kind='sprk';tag(2.03,y+deck-.84,3.02,'Sprinkler branch','喷淋支管','fire');
          S.emitter({type:'spray',gr:gId('spray'),heads:[[.74,y+deck-.96,3.02]],n:34,floor:y+.09,c:[151,202,255],size:.18,f:f,L:L});
          S.emitter({type:'plume',n:24,gr:gId('smoke'),p:[start+1.5,y+hRack,.42],r:.33,rise:.82,life:3.4,size:.84,a:128,c:[91,96,108],cap:y+deck-.89,f:0,L:L});
          if(X.fs.gasZones)S.emitter({type:'cloud',gr:gId('agent'),box:[start,y+.18,-1,6,y+deck-.4,3.7],n:151,c:[239,240,249],a:99,size:1.31,f:0,L:L});
        }
        if(f) {
          kind='bldg';
          rail(-14.79,y,4.126,28.51);
        }
        if(f===levels-1)worker(start+2.96,y+.04,3.15,'inspector',-1.01,copper);
        else walk(start+.5,7.4,y+.05,3.1,blueCar());
      }
    }
    kind='bldg';
    for(var j=0;j<5;j++){
      var x=-14.97+j*5.783;
      box(x,height-.019,-7.45,5.8,.29,11.9,steel,M.roof);
      box(x,height+.27,4.18,5.8,.52,.17,silver,M.clad);
      box(x,height+.29,4.35,5.8,.098,.055,green);
      if(j===0||j===4){
        box(x+.29,height+.3,-5.19,4.98,1.42,4.97,silver,M.clad);
        box(x+.57,height+.54,-.192,4.366,.957,.081,grille,M.louvre);
        box(x+.19,height+1.74,-5.29,5.19,.083,5.18,green);
      }
    }
    for(var i=0;i<2;i++){
      var dx=i?-14.42:13.43;
      cyl(dx,height+.22,2.74,.048,2.53,steel,M.steel,8);
      cyl(dx,height+2.716,2.74,.108,.135,red,41,8);
    }
    // Two physical conduits represent the two directions of a fibre link.
    panel(-13.83,slab,.13,3,iron,'mmr');
    for(var i=0;i<2;i++){
      var point=[[-41.21,.407+i*.27,5.19],[-13.71,.407+i*.27,5.19],[-13.71,.407+i*.27,1.39],[networkX+.34,2.43,1.39],[networkX+.34,2.43,1.2]];
      route(i?'fibre2':'fibre',i?point.reverse():point,.065,i?pink:violet,true);
    }
    box(-42.1,.125,4.71,1.34,1.61,.81,zinc,M.cubicle);
    for(var i=0;i<12;i++){
      var yy=slab+.248+.151*i;
      box(-13.53,yy,1.424,1.77,.123,.028,grille,36);
      line([[-13.31,yy,1.45],[-13.31,yy-.08,1.66],[-13.59,yy-.19,1.69],[-13.69,yy-.04,1.483]],.018,i%2?orange:violet);
    }
    // Separate ODF and switch ports with a physical, bidirectional cross-connect.
    kind='mda';
    box(-12.28,1.898,1.455,.72,.789,.174,grille,36);
    for(var j=0;j<8;j++){
      box(-12.207,.681+j*.14,1.415,.555,.113,.113,night,36);
      box(-12.131,.729+j*.14,1.536,.046,.021,.033,j%2?jade:gold,M.glow);
    }
    for(var a=0;a<2;a++){
      var z=1.757+a*.108;
      var jump=[[networkX+.34,2.43,1.2],[networkX+.34,2.43,z],[-12.44+a*.11,2.43,z],[-12.44+a*.11,1.835+a*.145,z],
        [-11.941+a*.121,1.835+a*.145,z],[-11.941+a*.121,2.509,z],[-11.941+a*.121,2.509,1.617]];
      route(a?'fibre2':'fibre',a?jump.reverse():jump,.039,a?pink:violet,true);
    }
    hit(-12.28,1.898,1.455,.72,.789,.174);
    tag(-11.853,2.49,1.68,'Core switch','核心交换机','it');
    kind='mmr';
    tag(-12.52,2.88,1.36,'Fibre patch panels','光纤配线架','it',true);
    panel(levels===1?-10.69:3.98,slab,.39,levels===1?4:5,grille,'batt');
    var batteryX=levels===1?-9.29:5.3;
    route('upsbat',[[-18.18,2.6,2.7],[-18.18,3.268,2.7],[batteryX,3.268,2.7],[batteryX,3.268,1.09],[batteryX,2.66,1.09]],.074,C.busB,true);
    // Enclosed monitoring room shown with its front wall cut away.
    if(levels>1){
      kind='noc';
      box(-10.89,slab,-3.57,13.66,3.76,.25,night);
      [-10.89,2.68].forEach(function(x){box(x,slab,-3.31,.13,3.76,7.51,zinc,M.wall);});
      for(var i=0;i<7;i++)for(var j=0;j<2;j++)box(-10.31+i*1.746,slab+.59+j*1.29,-3.31,1.71,1.241,.115,C.screen,M.screen);
      for(var j=0;j<4;j++){
        var x=-9.07+j*3.154;
        box(x-.99,slab+.78,-.22,2.33,.09,.819,stone);
        for(var k=0;k<2;k++){
          box(x-.74+k*1.74,slab,-.18,.088,.803,.75,iron);
          box(x-.63+k*.81,slab+1.06,-.072,.787,.496,.078,night);
          box(x-.618+k*.81,slab+1.074,.012,.762,.462,.014,C.screen,M.screen);
          box(x-.29+k*.81,slab+.87,.002,.086,.19,.058,iron);
        }
        box(x-.108,slab+.872,.277,.586,.02,.202,night);
        cyl(x+.088,slab,1.02,.051,.457,iron);
        box(x-.132,slab+.416,.82,.45,.063,.473,iron);
        box(x-.132,slab+.48,1.245,.45,.512,.061,iron);
        worker(x+.075,slab+.01,1.029,'operator',Math.PI,j%2?steel:blueCar());
      }
      hit(-10.84,.35,-3.59,13.55,3.65,5.2);
      tag(-4.35,2.91,-3.031,'Control room','监控中心','it');
      route('mon',[[11.09,first+1.33,1.9],[11.09,first+.185,-4.9],[11.09,.66,-4.9],[-4.066,.66,-4.9],[-4.066,2.78,-3.28]],.053,jade,true);
    }else{
      panel(-7.09,slab,.47,3,steel,'noc');
      route('mon',[[11.09,first+1.33,1.9],[11.09,.66,-4.9],[-6,.66,-4.9],[-6,1.98,1.16]],.052,jade,true);
    }
    worker(-11.08,.14,5.913,'inspector',.6,copper);

    // Mechanical hall. The exposed cut through the evaporator separates the chilled
    // water tubes from the refrigerant. A condenser loop is only present for WCCH.
    var platform=6.1, tier=platform+.33;
    kind='bldg';
    box(16.81,.125,-5.96,13.46,.226,10.92,stone,M.conc);
    framing(16.93,slab,-5.74,13.1,platform-slab,10.12,zinc);
    rail(17.04,tier,4.27,12.92);ladder(29.6,.365,4.51,tier-.36);
    for(var i=0;i<3;i++){
      var x=16.97+i*4.33;
      bar([x,.37,-5.47],[x+4.27,6,-5.47],.085,steel);
      bar([x,6,-5.47],[x+4.27,.37,-5.47],.085,steel);
      box(x,.37,-5.6,.18,5.69,.21,iron,M.steel);
    }
    function pump(x,y,z,name,col){
      kind=name;
      EQ.pump(kit,x,y,z,{k:name,col:col});
      shaft('x',x+.85,x+1.27,z+.45,y+.61,.129,brass);
      for(var j=0;j<9;j++)shaft('x',x+.23+.077*j,x+.254+.077*j,z+.45,y+.622,.332,steel,M.steel,12);
      shaft('z',z+.62,z+.89,x+1.25,y+.543,.214,col);
      disc(x+1.25,y+.543,z+.89,.116,nickel);
      box(x+.31,y+.93,z+.264,.437,.197,.394,grille);
      hit(x,y,z,1.7,1.16,.93);shadow(x-.27,y,z-.33,2.24,1.56);
    }
    function exhaustCells(list){
      list.forEach(function(p,i){
        if(i%2===0)S.emitter({type:'plume',gr:gId('warm'),p:p.slice(0,3),r:p[3],rise:.98,life:2.1,
          n:12,size:1.16,a:30,c:[246,181,121],L:L,f:0});
      });
    }
    if(!hydronic)panel(28.31,slab,.29,1,silver,'lv');
    if(hydronic){
      kind='chiller';
      var barrelZ=1.65,by=2.04;
      // Refrigerant jacket, water-box ends, tube sheet and exposed tube bundle.
      box(18.99,slab,-2.26,8.92,.27,5.05,iron,M.steel);
      shadow(18.46,.357,-2.84,10,6.42);
      for(var i=0;i<2;i++){
        var x=19.53+i*7.05;
        box(x-.29,.59,-1.89,.59,.51,4.36,steel,M.steel);
        shaft('x',x-.18,x+.17,barrelZ,by,.999,jade);
        for(var j=0;j<12;j++){
          var an=TAU*j/12,zz=barrelZ+.905*Math.sin(an),yy=by+.905*Math.cos(an);
          shaft('x',x-.244,x+.244,zz,yy,.069,brass,M.steel,6);
        }
      }
      shaft('x',19.24,27.1,barrelZ-.236,by,.885,green,M.steel,32);
      shaft('x',19.08,20.13,barrelZ,by,.94,jade,M.tank,24);
      shaft('x',26.12,27.58,barrelZ,by,.94,jade,M.tank,24);
      for(var j=0;j<6;j++){
        var yy=by+.58-.226*j,zz=2.371-.027*Math.abs(j-2.5);
        route('chw',[[20.05,yy,zz],[23,yy,zz]],.069,j<3?terracotta:copper,true);
        route('chw',[[23,yy,zz],[26.27,yy,zz]],.069,j<3?cold:aqua,true);
      }
      box(20.1,by-.76,2.34,6.05,.079,.21,zinc,M.steel);
      box(20.1,by+.73,2.34,6.05,.079,.21,zinc,M.steel);
      // Compressor motor and suction/discharge lines.
      shaft('x',21.77,25.09,.91,3.747,.681,jade,M.steel,22);
      for(var j=0;j<17;j++)shaft('x',22.23+j*.143,22.273+j*.143,.91,3.747,.744,green);
      shaft('z',.28,1.81,21.6,3.92,.806,steel);
      disc(21.6,3.92,1.823,.732,jade,24);disc(21.6,3.92,1.831,.24,iron);
      for(var j=0;j<12;j++)disc(21.6+.59*Math.cos(TAU*j/12),3.92+.59*Math.sin(TAU*j/12),1.84,.051,nickel,6);
      panel(28.31,slab,.29,1,silver,'chiller');
      kind='chiller';hit(19.08,.57,-1.61,8.51,4.15,4.22);
      tag(23.58,2.69,2.42,'Evaporator tubes','蒸发器管束','cool',true);
      tag(21.63,4.63,1.86,'Compressor','压缩机','cool');
      var condenser=isWater?[24.33,by,-.87]:[24.33,tier+1.67,1.63];
      route('refr',[[21.47,by+.82,1.53],[21.47,3.84,1.53]],.167,cold);
      route('refr',[[21.6,4.39,1.11],[21.6,5.11,1.11],[24.33,5.11,1.11],[24.33,5.11,condenser[2]],condenser],.144,copper);
      route('refr',[condenser,[26.96,condenser[1],condenser[2]],[26.96,4.89,condenser[2]],[26.96,4.89,1.77],[26.96,by+.76,1.77]],.131,brass);
      valve(26.96,3.62,1.77,.139,green);
      pump(17.23,slab,2.24,'pump',aqua);
      // Chilled water enters the evaporator warm, leaves cold, and warms through each coil.
      kind='pipes';
      route('chw',[[15.61,last+2.41,3.64],[15.61,2.39,3.64],[19.47,2.39,3.64],[19.47,2.39,barrelZ]],.146,hot);
      route('chw',[[27,by-.34,barrelZ],[27,by-.34,3.21],[27,.968,3.21],[18.48,.968,3.21],[18.48,.968,2.69]],.146,aqua);
      route('chw',[[18.48,.968,2.69],[18.48,1.47,2.69],[18.48,1.47,3.41],[15,1.47,3.41],[15,last+.44,3.41]],.146,aqua);
      if(first+.44<1.47)route('chw',[[15,1.47,3.41],[15,first+.44,3.41]],.146,aqua);
      [20.2,24.7].forEach(function(x){valve(x,.968,3.21,.151,green);});
      valve(18.37,2.39,3.64,.157,red);
      tag(18.47,1.3,2.78,'Water pump','水泵','cool');
      if(isWater){
        kind='chiller';
        shaft('x',19.11,27.59,-.87,by,1.05,green,M.tank,24);
        [19.64,23.45,26.94].forEach(function(x){shaft('x',x-.11,x+.11,-.87,by,1.13,steel);});
        kind='tower';
        for(var j=0;j<2;j++){
          var x=17.34+j*6.174;
          var fp=EQ.tower(kit,x,tier,-3.64,5.99,6.42,{});
          S.emitter({type:'plume',gr:gId('plume'),p:fp.slice(0,3),r:1.49,n:41,rise:.86,life:3.25,size:2.13,a:59,c:[239,247,251],L:L,f:0});
          box(x+1.68,tier+.89,2.691,4.01,1.89,.051,iron,M.louvre);
          box(x+1.76,tier+3.48,2.73,3.4,.081,.11,jade);
          for(var b=0;b<3;b++)box(x+1.64+b*1.98,tier+.82,2.77,.08,2.06,.05,nickel);
          rail(x+.29,tier+4.61,2.76,5.43);
          route('cw',[[28.32,tier+3.12,3.51],[x+2.19,tier+3.12,3.51],[x+2.19,tier+3.12,2.53]],.132,hot);
          route('cw',[[x+3.22,tier+.38,2.61],[x+3.22,tier+.38,3.42],[17.49,tier+.38,3.42]],.139,cold);
        }
        tag(25.78,tier+5.84,1.07,'Cooling towers','冷却塔','cool',true);
        kind='cwp';pump(17.16,slab,-1.59,'cwp',cold);
        route('cw',[[17.49,tier+.38,3.42],[17.49,3.67,3.42],[17.49,3.67,-1.14],[18.41,3.67,-1.14],[18.41,.96,-1.14],[19.24,.96,-1.14],[19.24,by,-.87]],.154,cold);
        route('cw',[[27.41,by,-.87],[28.32,by,-.87],[28.32,4.31,-.87],[28.32,4.31,3.51],[28.32,tier+3.12,3.51]],.154,hot);
        valve(28.32,5.23,3.51,.169,red);valve(17.49,5.17,3.42,.169,green);
        kind='makeup';
        cyl(31.26,.28,-2.12,1.22,4.361,jade,M.tank,24);
        hit(30,.28,-3.36,2.51,4.45,2.54);
        route('mkp',[[31.26,.87,-2.12],[30.58,.87,-2.12],[30.58,6.77,-2.12],[29,6.77,-2.12]],.09,cold);
      }else{
        kind='chiller';
        exhaustCells(EQ.dryCooler(kit,17.61,tier,-3.88,11.61,5.9,{k:kind,h:3.18}));
        tag(23.19,tier+3.27,.97,'Air-cooled condenser','风冷冷凝器','cool',true);
      }
    }else if(isDX){
      kind='chiller';
      for(var j=0;j<3;j++){
        var x=17.66+3.989*j;
        exhaustCells(EQ.dryCooler(kit,x,tier,-3.33,3.57,5.5,{k:kind,h:2.77}));
        cyl(x+1.35,.46,1,.846,2.629,green,M.tank,24);
        cyl(x+1.35,3.066,1,.701,.281,steel,M.steel,24);
        hit(x,.37,.14,2.47,3.24,1.96);
        route('refr',[[15.61,2.75,3.64],[x+1.35,2.75,3.64],[x+1.35,2.75,1],[x+1.35,7.69,1]],.107,copper);
        route('refr',[[x+1.72,tier+.84,1.79],[x+1.72,4.681,1.79],[x+1.72,4.681,3.08],[15,4.681,3.08],[15,4.681,3.41]],.104,brass);
      }
      if(levels>1)route('refr',[[15.61,last+2.41,3.64],[15.61,2.75,3.64]],.112,copper);
      route('refr',[[15,4.681,3.41],[15,last+.44,3.41]],.109,aqua);
      valve(15,4.67,3.41,.174,green);
      tag(22.97,tier+2.99,.74,'DX condensers','直膨冷凝器','cool',true);
    }else if(isIEC){
      // Separate secondary outdoor air and recirculating data hall air.
      kind='crah';
      box(18.55,.51,-2.14,10.3,4.55,4.4,silver,M.clad);
      box(18.84,.71,2.27,9.66,4.07,.08,iron,M.louvre);
      for(var j=0;j<26;j++){
        bar([19+j*.351,.91,2.54],[19.75+j*.351,4.56,2.54],.046,nickel);
      }
      hit(18.54,.46,-2.14,10.38,4.62,4.72);
      for(var f=base;f<levels;f++){
        var y=slab+deck*f;
        [0,1].forEach(function(a){
          var xx=15.42+a*1.05;
          var pt=[[19,1.39+a*2.41,1],[xx,1.39+a*2.41,1],[xx,y+.81+a*1.76,1],[12.74,y+.81+a*1.76,1]];
          route('air',a?pt.reverse():pt,.388,a?hot:aqua);
        });
      }
      exhaustCells(EQ.dryCooler(kit,18.49,tier,-3.83,9.99,5.55,{k:kind,h:2.53}));
      route('air',[[29.6,1.47,2.92],[29.6,1.47,-.39],[22.01,1.47,-.39],[22.01,tier+2.63,-.39]],.37,steel);
      tag(23.34,4.89,2.49,'Indirect air exchanger','间接换热器','cool',true);
    }
    if(liquid){
      kind='dry';
      exhaustCells(EQ.dryCooler(kit,-3.46,height+.31,-4.81,10.91,5.88,{k:kind,h:2.61}));
      route('fw',[[6.41,height+1.01,.59],[6.41,height+1.01,3.747],[14.59,height+1.01,3.747],[14.59,first+.24,3.747]],.132,aqua);
      route('fw',[[14.21,first+3.08,3.747],[14.21,height+1.58,3.747],[4.18,height+1.58,3.747],[4.18,height+1.58,.59]],.132,hot);
      tag(2.11,height+2.94,.65,'Facility dry cooler','设施干冷器','cool',true);
    }
    worker(19.97,tier,3.63,'inspector',-.83,blueCar());

    // Dedicated fire reserve, pumps, valve trim, dry sprinkler branch and alarm circuit.
    kind='fire';
    shadow(32.64,.136,-5.26,9.3,9.11);
    cyl(37.11,.144,-1.49,4.142,.44,stone,M.conc,40);
    cyl(37.11,.58,-1.49,3.98,8.32,silver,M.tank,48);
    cyl(37.11,6.87,-1.49,4.01,.58,red,M.steel,48);
    cyl(37.11,8.88,-1.49,4.09,.24,zinc,M.steel,48);
    for(var i=0;i<6;i++)cyl(37.11,.73+i*1.46,-1.49,4.005,.061,steel,M.steel,48);
    for(var i=0;i<29;i++){
      var a=i*TAU/28;
      cyl(37.11+Math.sin(a)*3.956,9.09,-1.49+Math.cos(a)*3.956,.036,1.06,steel,M.steel,7);
    }
    [9.61,10.15].forEach(function(y){
      var p=[];
      for(var i=0;i<=56;i++)p.push([37.11+Math.sin(i*TAU/56)*3.956,y,-1.49+Math.cos(i*TAU/56)*3.956]);
      line(p,.038,steel);
    });
    cyl(37.11,9.06,-1.49,.282,1.04,iron,M.steel);
    cyl(37.11,10.08,-1.49,.409,.158,steel,M.steel);
    ladder(37.24,.24,2.64,8.88);
    hit(33.22,.29,-5.4,7.78,8.87,7.73);
    tag(37.21,9.38,1.32,'Fire water reserve','消防水池','fire',true);
    box(30.57,.126,2.59,8.63,.241,2.26,stone,M.conc);
    pump(33.87,.37,3.42,'fire',red);pump(36.64,.37,3.42,'fire',red);
    route('fireW',[[36.14,1.78,1.81],[36.14,1.78,3.29],[35.12,1.78,3.29],[35.12,1.78,3.87],[35.12,.998,3.87]],.146,red);
    route('fireW',[[36.14,1.78,3.29],[37.89,1.78,3.29],[37.89,1.78,3.87],[37.89,.998,3.87]],.139,red);
    [35.12,37.89].forEach(function(x){
      route('fireW',[[x,.998,3.87],[x,.998,4.53],[x,.661,4.53],[31.57,.661,4.53]],.132,red);
    });
    tag(35.03,1.36,4.076,'Fire pumps','消防泵','fire');
    kind='sprk';
    for(var j=0;j<2;j++){
      var x=31.57+j*1.25;
      cyl(x,.359,4.53,.141,3.01,red,M.steel);
      for(var i=0;i<4;i++)cyl(x,.611+i*.715,4.53,.219,.117,steel,M.steel);
      cyl(x,1.491,4.53,.31,.49,red,M.steel);
      line([[x,2.93,4.52],[x+.41,2.93,4.52],[x+.41,1.12,4.52],[x,1.12,4.52]],.042,copper);
      valve(x,1.69,4.53,.19,red);valve(x,2.57,4.53,.128,green);
    }
    hit(31.21,.371,4.14,2.3,3.08,.84);
    route('fireW',[[31.57,.661,4.53],[31.57,3.34,4.53],[32.82,3.34,4.53]],.138,red);
    route('fireW',[[31.57,3.34,4.53],[30.84,3.34,4.53],[30.84,.32,4.53],[30.84,.32,5.27],[16.34,.32,5.27],[16.34,.32,3.02],[16.34,last+deck-.735,3.02]],.119,red);
    tag(31.54,3.34,4.49,'Preaction valve','预作用阀','fire');
    kind='fap';
    box(13.077,.382,3.12,.794,1.811,.41,red,M.steel);
    box(13.141,1.102,3.542,.66,.721,.089,iron,M.cubicle);
    box(13.197,1.448,3.642,.544,.207,.047,C.screen,M.screen);
    hit(13.063,.38,3.12,.819,1.91,.61);
    tag(13.59,2.17,3.48,'Fire panel','火灾报警控制器','fire');
    for(var f=base;f<levels;f++){
      var y=slab+deck*f;
      route('alarm',[[13.51,y+1.8,3.28],[13.94,y+1.8,3.28],[13.94,1.496,3.28],[13.39,1.496,3.28]],.044,red,true);
    }
    route('alarm',[[13.39,1.496,3.28],[13.39,.59,3.28],[13.39,.59,5.09],[31.54,.59,5.09],[31.54,1.41,5.09],[31.54,1.41,4.53]],.044,red,true);
    route('mon',[[13.39,1.496,3.28],[13.39,1.496,-5.05],[-5.79,1.496,-5.05],[-5.79,1.496,levels===1?1.14:-3.31]],.044,jade,true);
    if(X.fs.gasZones&&levels===1){
      kind='agent';
      for(var j=0;j<4;j++){
        var xx=-14.56+j*.377;
        cyl(xx,.389,-1.056,.173,1.857,red,M.tank);
        cyl(xx,2.246,-1.056,.061,.377,brass,M.steel);
      }
      route('agent',[[-14.56,2.623,-1.056],[-13.429,2.623,-1.056],[-13.429,last+deck-1.064,-1.056],[7.541,last+deck-1.064,-1.056]],.064,copper,true);
      hit(-14.78,.379,-1.26,1.55,2.31,.45);
    }
    // Auxiliary motor feeds follow the service gallery.
    kind='cable';
    route('lvups',[[-23.22,2.64,2.172],[-23.22,3.844,2.172],[-23.22,3.844,-6.733],[28.71,3.844,-6.733],[28.71,3.844,.992],[28.71,2.54,.992]],.086,orange,true);
    for(var f=base;f<levels;f++){
      var y=slab+deck*f;
      route('lvups',[[10.82,3.844,-6.733],[10.82,y+3.366,-6.733],[10.82,y+3.366,-.23],[10.82,y+2.861,-.23]],.071,orange,true);
      if(liquid)route('lvups',[[6.65,3.844,-6.733],[6.65,y+3.179,-6.733],[6.65,y+3.179,.71],[6.65,y+2.36,.71]],.058,orange,true);
    }
    if(X.fs.gasZones && levels>1){
      kind='agent';
      for(var j=0;j<5;j++){
        var x=8.59+j*.61;
        cyl(x,.368,1.24,.255,1.69,red,M.tank);
        cyl(x,2.058,1.24,.132,.16,brass,M.steel);
        cyl(x,2.219,1.24,.058,.413,steel,M.steel,8);
      }
      line([[8.59,2.627,1.24],[11.04,2.627,1.24]],.057,copper);
      route('agent',[[11.04,2.627,1.24],[12.89,2.627,1.24],[12.89,last+deck-.978,1.24],[-8.89,last+deck-.978,1.24]],.064,copper,true);
      hit(8.29,.36,.921,3.11,2.162,.631);
      tag(9.271,2.38,1.41,'Clean agent','洁净气体','fire');
    }
    kind='hydrant';
    cyl(40.28,.127,5.47,.211,1.09,red,M.steel);
    cyl(40.28,1.15,5.47,.259,.126,silver,M.steel);
    cyl(40.28,1.26,5.47,.181,.12,red,M.steel);
    shaft('x',39.87,40.69,5.47,.884,.121,red);
    route('fireW',[[37.89,.661,4.53],[40.28,.661,4.53],[40.28,.661,5.47]],.104,red);
    hit(39.87,.127,5.18,.82,1.25,.55);
    // Camera specifications use a horizontal span plus a minimum vertical span for narrow exhibits.
    S.section.views={
      overview:[1.29,7.46,0,94.5,26,.187,.171],
      power:[-27.21,6.98,1,36,22,-.19,.198],
      it:[-.12,height*.478,.38,37.6,height+7.63,.169,.147],
      cool:[19.48,6.91,1.56,29,Math.max(height+3,17),-.21,.219],
      fire:[33.87,4.27,2.24,21,13,.243,.227],
      sub:[-35.29,3.97,1.89,15.7,10.5,-.319,.207],
      gen:[-22.27,7.24,1.39,13.4,6.97,.133,.107],
      ups:[-21.11,1.91,2.4,12.93,5.45,-.141,.114],
      mmr:[-12.62,1.58,1.37,4.29,3.51,.234,.061],
      hall:[serverX+5.27,last+1.784,1.33,12.38,4.97,-.211,.096],
      noc:levels>1?[-4.21,1.95,-.47,13.15,5.12,-.094,.084]:[-6.1,1.74,1.49,4.41,3.65,.159,.043],
      crah:[11.47,last+1.88,2.61,7.91,4.48,.195,.103],
      cdu:[6.53,last+1.658,2.38,5.49,3.91,.19,.146],
      chiller:[23.136,2.95,2.41,12.99,6.57,-.13,.106],
      tower:[23.57,9.277,.89,16.16,10.47,.286,.409],
      dry:[1.84,height+1.52,-.51,15.49,6.33,.343,.449],
      sprk:[33.55,2.09,4.5,10.41,5.1,-.305,.219]
    };
  }
  g.DCSection={build:build};
})(window);
