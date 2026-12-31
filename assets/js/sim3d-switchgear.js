/* Switchyard fabric and fittings for the voltage-selected campus model.
   Dimensions are indicative. Traces on the exterior of a housing represent its internal power path. */
(function(g){
  'use strict';
  var G=g.DC3DGeo,C=G.C,M=G.M,P=g.DCPlant,rgb=G.rgb;
  var steel=rgb('#87959e'),bright=rgb('#c4cfd4'),enamel=rgb('#c0ced1'),shadow=rgb('#344956'),dark=rgb('#273842'),mat=rgb('#566a7a'),
      ins=rgb('#633e2c'),red=rgb('#dd3a32'),yellow=rgb('#e8aa28'),green=rgb('#64d695'),ac=rgb('#147073'),porc=rgb('#64788a'),
      concrete=rgb('#c4c1b9'),braid=rgb('#b28247'),lead=rgb('#485253'),neutral=rgb('#e9e9dc'),paint=rgb('#68958d'),brass=rgb('#d99848');
  function o(c,L,m,k){return P.style(c,L||'int',k||'sub',m);}
  function box(S,x,y,z,w,h,d,c,L,m,k){S.box(x,y,z,x+w,y+h,z+d,o(c,L,m,k));}
  function rod(S,p,q,r,c,L,k){P.rod(S,p,q,r,o(c,L,M.steel,k));}
  function pipe(S,a,r,c,L,k){S.pipe(a,r,o(c,L,M.steel,k));}
  function tap(S,p,w,h,face,label,L,k){P.sign(S,p[0],p[1],p[2],w,h,face,label,L||'int',k||'sub');}
  function tip(S,b,en,zh,L,k){S.pick(b,k||'sub',0,L||'int');S.picks[S.picks.length-1].tip=[en,zh];}
  function trace(S,pts,r,L,layer,c,k){
    S.flow(S.gid[layer||'pln'],pts,r,c||rgb('#ffbb3c'),{L:L||'int',k:k||'sub',seg:8});
  }
  function shade(S,x,z,w,d,L,h,k){P.contact(S,x,h||.127,z,w,d,L||'int',k||'sub',0,.63);}
  function pedestal(S,x,z,sup,w){
    box(S,x-w*.92,.3,z-w*.92,w*1.84,.052,w*1.84,mat,'site');
    for(var i=0;i<4;i++){
      var u=x+(i&1?1:-1)*w*.72,v=z+(i&2?1:-1)*w*.72;
      S.cyl(u,.33,v,.031,.1,o(bright,'site'));
    }
    box(S,x-w*.08,.33,z-w*.42,w*.16,sup-.33,w*.84,mat,'site');
    for(var j=-1;j<=1;j+=2)box(S,x-w*.5,.33,z+j*w*.47-.02,w,sup-.33,.04,steel,'site');
    box(S,x-w*.86,sup-.07,z-w*.86,w*1.72,.07,w*1.72,steel,'site');
    pipe(S,[[x+w*.55,sup-.06,z+.12],[x+w*.55,.48,z+.12],[x+w*.75,.34,z+w*.7],[x+w*.75,.028,z+w*.7]],.016,braid,'site');
    shade(S,x,z,1.86,1.62,'site',.062);
  }
  function grading(S,x,y,z,r){
    var st=o(bright,'site');
    P.hoop(S,x,y,z,'y',r,.028+r*.025,st,20);
    for(var j=0;j<3;j++){
      var a=j*2.0944;
      rod(S,[x,y+.24,z],[x+Math.cos(a)*r,y,z+Math.sin(a)*r],.023,bright,'site');
    }
  }
  function gantry(S,x,zs,H){
    function bar(a,b,t,c){rod(S,a,b,t||.044,c||steel,'site');}
    var n=Math.ceil((H-.4)/1.73);
    zs.forEach(function(z,idx){
      var old;
      box(S,x-1.1,.045,z-1.1,2.2,.36,2.2,concrete,'site',M.conc);
      shade(S,x,z,3.38,3.12,'site',.063);
      for(var i=0;i<=n;i++){
        var h=.4+(H-.4)*i/n, span=.77-.39*(i/n),ring=[];
        for(var j=0;j<4;j++){
          var sx=j===0||j===3?-1:1,sz=j<=1?-1:1;
          var pt=[x+sx*span,h,z+sz*span];ring.push(pt);
          if(!i){
            box(S,pt[0]-.19,.4,pt[2]-.19,.38,.125,.38,steel,'site');
            [1,-1].forEach(function(v){S.cyl(pt[0]+v*.12,.5,pt[2]+.11,.029,.085,o(shadow,'site'));});
          }
        }
        for(j=0;j<4;j++){
          var next=(j+1)%4;
          bar(ring[j],ring[next],.042,steel);
          if(i){
            bar(old[j],ring[j],.086,bright);
            bar(old[j],ring[next],.04);
            bar(old[next],ring[j],.04);
          }
        }
        old=ring;
      }
      for(var j=0;j<4;j++)bar(old[j],[x,H+2.83,z],.047);
      S.cyl(x,H+2.8,z,.053,1.72,o(steel,'site'));
      if(idx===0||idx===zs.length-1){
        box(S,x-.15,H+3.14,z-.15,.3,.15,.3,steel,'site');
        S.cyl(x,H+3.28,z,.128,.18,o(red,'site',M.glow));
      }
      for(var i=0;i<2;i++)bar([x+.795,.62,z-.2+i*.4],[x+.41,H,z-.2+i*.4],.022);
      for(var j=1.1;j<H-.25;j+=.39){
        var xx=x+.795-.385*(j-.62)/(H-.62);
        bar([xx,j,z-.2],[xx,j,z+.2],.018,bright);
      }
      tap(S,[x+.807,1.84,z],.37,.45,16,100,'site');
      if(idx===0)return;
      var dz=z-zs[idx-1],cnt=Math.max(4,Math.ceil(dz/1.65));
      for(var i=0;i<cnt;i++){
        var a=zs[idx-1]+dz*i/cnt,b=a+dz/cnt;
        [-.52,.52].forEach(function(dx){
          var xx=x+dx;
          bar([xx,H,a],[xx,H,b],.078,bright);
          bar([xx,H-1.19,a],[xx,H-1.19,b],.076,bright);
          bar([xx,H,a],[xx,H-1.19,a],.046);
          bar([xx,i%2?H:H-1.19,a],[xx,i%2?H-1.19:H,b],.051);
          bar([xx,H,a],[xx,H-1.19,b],.031);
        });
        bar([x-.52,H,a],[x+.52,H,b],.046);
        bar([x-.52,H-1.19,a],[x+.52,H-1.19,b],.046);
        bar([x-.52,H,a],[x+.52,H,a],.05);
      }
      G.EQ.wire(S,[x,H+3.2,zs[idx-1]],[x,H+3.2,z],.55,{k:'sub',r:.023});
    });
  }
  function termination(S,x,y,z,r,phase,kv){
    var len=kv>=500?4.62:kv>=230?3.28:kv>=150?2.16:1.43,end=x-.54-len;
    var col=rgb('#407d78'),dy=kv>=230?.205:0;
    [dy,-dy].slice(0,dy?2:1).forEach(function(delta){
      P.porcelain(S,end,y+delta,z,r,len,col,'x');
      bar([x-.54,y+delta,z],[x+.3,y+.6,z],.06);
      bar([end-.23,y,z],[end+.03,y+delta,z],.055);
      if(kv>=230)P.hoop(S,end+.1,y+delta,z,'x',r*1.66,.026,o(bright,'site'),16);
    });
    function bar(a,b,t){rod(S,a,b,t,bright,'site');}
    if(kv>=150){
      [-1,1].forEach(function(j){
        var dz=kv>=500?.45:.4;
        bar([end-.23,y,z],[end-.23,y,z+dz*j],.042);
        if(kv>=500)bar([end-.23,y-.45,z+dz*j],[end-.23,y+.45,z+dz*j],.041);
      });
    }
    box(S,x-.61,y+.1,z-.26,.22,.56,.52,steel,'site');
    tap(S,[x-.628,y+.395,z],.45,.46,32,106+phase,'site');
    tap(S,[x-.385,y+.395,z],.45,.46,16,106+phase,'site');
    return [end-.23,y,z];
  }
  function hall(S,x,z,w,d,h,mv,k,room){
    var gx=mv?3.6:5.8,a=k||'sub',n=Math.ceil((d-.9)/gx);
    // Indoor switchgear hall with sill, structural columns and access aisles.
    box(S,x+.26,.125,z+.24,.16,.37,d-.48,concrete,'int',M.conc,a);
    box(S,x+w-.42,.125,z+.24,.16,.37,d-.48,concrete,'int',M.conc,a);
    box(S,x+.24,.126,z+d-.39,w-.48,h-.15,.11,panelColor(),room.sides.S,M.wall,a);
    function panelColor(){return mv?rgb('#e3e6e3'):rgb('#d7dedd');}
    box(S,x+.26,.17,z+d-.42,w-.52,.96,.028,mat,'int',M.steel,a);
    for(var j=0;j<=n;j++){
      var v=z+.48+(d-.96)*j/n;
      [x+.5,x+w-.5].forEach(function(u,side){
        var s=side?-1:1;
        box(S,u-.125,.13,v-.125,.25,h-.2,.25,steel,'int',M.steel,a);
        box(S,u-.18,.135,v-.18,.36,.37,.36,concrete,'int',M.conc,a);
        if(mv||!j)return;
        box(S,u-.21,h-2.2,v-.28,.58,.51,.56,shadow,'int',M.steel,a);
        box(S,u-.16,h-1.23,v-.22,.32,.052,.44,bright,'int',M.steel,a);
        box(S,u+(side?-.42:0),h-2.31,v-.71,.42,.075,1.42,frameLight(),'int',M.glow,a);
        if(j%3===1){
          box(S,u-.077,1.28,v-.232,.154,.29,.116,red,'int',M.steel,a);
          tap(S,[u,1.42,v-.24],.133,.092,8,154,'int',a);
        }
      });
    }
    function frameLight(){return rgb('#e6ffff');}
    if(!mv){
      for(var i=0;i<w-3;i+=3.1)box(S,x+1.25+i,h*.65,z+d-.465,2.6,1.66,.056,C.glass,'int',M.glass,a);
      for(var j=0;j<2;j++){
        var zz=z+.84+j*(d-1.68);
        box(S,x+.42,h-.53,zz,w-.84,.32,.18,steel,'int',M.steel,a);
        for(var i=0;i<w-3;i+=3.1)rod(S,[x+.64+i,h-.45,zz],[x+2.15+i,h-.94,zz],.045,bright,'int',a);
      }
      box(S,x+w*.5-1.3,.123,z+d-.51,2.6,4.3,.118,C.door,'int',M.louvre,a);
      tap(S,[x+w*.5,4.9,z+d-.498],1.09,.38,8,137,'int',a);
    }
    // The structural envelope remains around the switchgear. Bay lights and
    // roof trusses share the roof layer so the cladding and its fittings move together.
    var skin=room.sides;
    box(S,x+.21,h-.045,z+.23,w-.42,.044,d-.46,panelColor(),skin.T,M.wall,a);
    box(S,x+.21,0,z+.23,.075,h,d-.46,panelColor(),skin.W,M.wall,a);
    box(S,x+w-.29,0,z+.23,.075,h,d-.46,panelColor(),skin.E,M.wall,a);
    box(S,x+.26,0,z+.26,w-.52,h,.04,panelColor(),skin.N,M.wall,a);
    box(S,x+.28,.122,z+.304,w-.56,.87,.047,mat,skin.N,M.steel,a);
    box(S,x+.3,.989,z+.303,w-.6,.071,.05,ac,skin.N,M.steel,a);
    box(S,x+w*.5-1.05,.121,z+.36,2.1,mv?2.3:4.3,.128,C.door,skin.N,M.louvre,a);
    box(S,x+.8,.158,z+.36,.98,2.1,.075,mat,skin.N,M.steel,a);
    box(S,x+.855,.177,z+.435,.874,2.02,.018,steel,skin.N,M.steel,a);
    box(S,x+1.026,1.25,z+.46,.427,.64,.019,C.glass,skin.N,M.glass,a);
    box(S,x+.893,1.059,z+.492,.034,.233,.039,bright,skin.N,M.steel,a);
    box(S,x+.966,2.32,z+.375,.632,.19,.076,green,skin.N,M.glow,a);
    for(var j=0;j<n;j++){
      var zz=z+.76+(d-1.52)*(j+.5)/n,by=h-(mv?.16:.73);
      box(S,x+.36,by,zz-.08,w-.72,.095,.16,steel,skin.T,M.steel,a);
      if(!mv) {
        box(S,x+.38,h-.184,zz-.082,w-.76,.098,.164,steel,skin.T,M.steel,a);
        var count=Math.ceil((w-.84)/1.8),stride=(w-.84)/count;
        for(var b=0;b<count;b++){
          var start=x+.42+b*stride;
          rod(S,[start,b%2?by+.06:h-.164,zz],[start+stride,b%2?h-.164:by+.06,zz],.046,bright,skin.T,a);
        }
      }
      for(var col=1;col<=2;col++){
        var xx=x+w*col/3;
        box(S,xx-.74,by-.092,zz-.17,1.48,.111,.34,mat,skin.T,M.steel,a);
        box(S,xx-.677,by-.109,zz-.129,1.354,.018,.258,frameLight(),skin.T,M.glow,a);
      }
      if(!mv){
        for(var end=0;end<2;end++){
          var side=end?skin.E:skin.W,sy=h*.655,xx=end?x+w-.33:x+.295;
          box(S,xx,sy,zz-1.26,.042,1.62,2.52,C.glass,side,M.glass,a);
          for(var pin=-1;pin<=1;pin++)box(S,xx-.025,sy,zz+pin*1.25,.082,1.62,.069,steel,side,M.steel,a);
          box(S,xx-.04,sy-.054,zz-1.28,.147,.084,2.59,steel,side,M.steel,a);
        }
      }
    }
    if(mv){
      for(var b=0;b<2;b++){
        var xx=x+(b?w-1.48:1.48);
        box(S,xx-.606,2.368,z+.32,1.212,.74,.103,steel,skin.N,M.steel,a);
        box(S,xx-.549,2.426,z+.423,1.097,.61,.025,C.door,skin.N,M.louvre,a);
      }
    }
    for(var j=0;j<2;j++){
      var u=x+(j?w-1.18:1.18),edge=j?-1:1;
      box(S,u,.122,z+.58,.063,.01,d-1.16,yellow,'int',M.mark,a);
      if(!mv){
        box(S,u+.09*edge,.123,z+.58,.46*edge,.013,d-1.16,mat,'int',M.tray,a);
        for(var h1=0;h1<3;h1++)box(S,u+(.17+h1*.13)*edge,.14,z+.58,.046,.029,d-1.16,h1===0?braid:dark,'int',M.steel,a);
        for(var dz=1;dz<d-.45;dz+=1.16)box(S,u+.1*edge,.169,z+dz,.45*edge,.019,.031,steel,'int',M.steel,a);
      }
    }
    // Edge flashings, downpipes, sill and entrance.
    [-1,1].forEach(function(s){
      var u=x+(s<0?-.035:w+.035);
      box(S,u-.04,.1,z,.08,.68,d,mat,(s<0?skin.W:skin.E),M.conc,a);
      box(S,u-.055,h-.4,z,.11,.4,d,ac,(s<0?skin.W:skin.E),M.steel,a);
      for(var dz=.5;dz<d;dz+=8.6){
        var xx=u+s*.161;
        S.cyl(xx,.22,z+dz,.073,h-.35,o(steel,(s<0?skin.W:skin.E),M.steel,a));
        pipe(S,[[xx,.35,z+dz],[xx,.2,z+dz],[xx+s*.21,.124,z+dz]],.076,steel,(s<0?skin.W:skin.E),a);
      }
    });
    box(S,x+w*.27,0,z-.065,w*.46,h*.67,.09,C.door,skin.N,M.louvre,a);
    box(S,x+w*.245,h*.67,z-.84,w*.51,.11,.88,mat,skin.N,M.steel,a);
    tap(S,[x+w*.5,h*.78,z-.072],Math.min(w*.32,3),Math.min(.86,h*.131),8,mv?117:116,skin.N,a);
  }
  function bridge(S,x,z,w,h){
    var yy=h-1.25;
    for(var k=0;k<2;k++){
      var zz=z+.87*k;
      box(S,x+.57,yy-.67,zz-.1,w-1.14,.068,.2,mat);
      box(S,x+.6,yy-.045,zz-.075,w-1.2,.066,.15,yellow);
      box(S,x+.7,yy,zz-.033,w-1.4,.037,.066,steel);
      for(var i=0;i<w-1.7;i+=1.18)box(S,x+.81+i,yy-.62,zz-.051,.037,.57,.093,brass);
      box(S,x+.85,yy+.51,zz-.018,w-1.7,.04,.036,yellow);
      for(var i=1;i<w-1;i+=1.32)box(S,x+i,yy,zz-.019,.037,.52,.038,yellow);
    }
    var a=x+w*.5;
    box(S,a-.73,yy+.03,z-.146,1.46,.28,1.18,mat);
    S.cylH('x',a-.49,a+.49,z+.44,yy+.43,.19,o(steel));
    for(var i=-1;i<=1;i+=2){
      rod(S,[a+i*.14,yy-.23,z+.44],[a+i*.077,h-4.63,z+.44],.016,shadow);
      S.cylH('z',z+.37,z+.51,a+i*.082,h-4.55,.133,o(yellow));
    }
    pipe(S,[[a,h-4.59,z+.45],[a,h-4.78,z+.45],[a+.128,h-4.94,z+.45],[a,h-5.06,z+.45],[a-.13,h-4.96,z+.45]],.042,dark);
  }
  // Junctions repeated on the sealed breaker compartments. Detail density is highest on the lead bay.
  // Visible strap lands on a bolted floor stud. A concealed bond runs
  // to the longitudinal strip in the cable trench on the nearer wall.
  function earthStud(S,x,z){
    var room=(S.stationRooms||[]).find(function(q){return q.kv>20&&x>q.b[0]&&x<q.b[3]&&z>q.b[2]&&z<q.b[5];});
    box(S,x-.109,.12,z-.082,.218,.026,.164,mat,'int',M.steel);
    for(var j=-1;j<=1;j+=2)S.cyl(x+j*.073,.142,z,.02,.021,o(brass));
    S.cyl(x,.071,z,.042,.097,o(braid));
    if(room){
      var u=x<(room.b[0]+room.b[3])*.5?room.b[0]+1.37:room.b[3]-1.37;
      pipe(S,[[x,.081,z],[u,.081,z],[u,.155,z]],.016,braid,'int');
    }
  }
  function breaker(S,x,y,z,r,h,index,detail){
    var cap=.12+h,rz=z+r+.64;
    P.turn(S,x,cap,z,'y',[[0,r,steel],[.036,r,enamel],[.093,r*.91,bright],[.139,r*.6,enamel],[.16,0,steel]],o(enamel),16);
    P.collar(S,x,cap-.068,z,'y',r,'int',detail?12:0);
    P.collar(S,x,.329,z,'y',r,'int',0);
    P.collar(S,x,y+.63,z,'y',r,'int',detail?10:0);
    box(S,x-r-.105,.123,z-r-.105,2*r+.21,.095,2*r+.21,mat);
    shade(S,x,z+.27,r*4.85,r*5.49);
    // Ground strap, spring drive, mechanical indication and lever pins.
    box(S,x-.397,.2,z+r+.08,.794,1.64,.579,paint);
    box(S,x-.355,.276,rz+.015,.71,1.484,.036,bright);
    box(S,x-.37,1.749,rz-.292,.74,.072,.39,steel);
    tap(S,[x,1.56,rz+.062],.577,.185,4,113+index);
    tap(S,[x,1.137,rz+.062],.376,.433,4,102);
    tap(S,[x,.566,rz+.061],.197,.22,4,100);
    blockInd(S,x+.26,.94,rz+.068,green);
    S.cylH('z',z+r*.48,z+r+.114,x,1.49,.19,o(steel));
    pipe(S,[[x-r*.71,.63,z+r*.7],[x-r-.12,.56,z+r*.75],[x-r-.12,.174,z+.48],[x-r-.4,.155,z+.48]],.027,braid);
    earthStud(S,x-r-.4,z+.48);
    var y1=cap-.414;
    S.cylH('z',z+r*.72,z+r+.18,x,y1,.155,o(mat));
    tap(S,[x,y1,z+r+.186],.262,.262,4,101);
    pipe(S,[[x,y1-.14,z+r+.082],[x+.265,y1-.19,z+r+.082],[x+r*.75,y1-.3,z+r*.81],[x+r*.82,1.95,z+r*.78],[x+.35,1.72,z+r+.293]],.018,shadow);
    if(detail){
      for(var j=-1;j<=1;j+=2){
        for(var n=0;n<2;n++){
          S.cyl(x+j*(r+.032),.17,z+(n?1:-1)*(r+.032),.035,.126,o(bright));
          box(S,x+j*.287,1.14+n*.214,rz+.057,.038,.042,.034,steel);
        }
        P.hoop(S,x+j*r*.61,cap+.121,z,'z',.073,.017,o(steel),12);
      }
      tip(S,[x-.43,.23,rz-.32,x+.43,1.86,rz+.092],'Spring drive • the trip coil releases stored energy to separate the breaker contacts','弹簧机构 • 跳闸线圈释放储能，断路器触头分离');
      tip(S,[x-.21,y1-.2,z+r,x+.21,y1+.19,z+r+.23],'Gas density monitor • supervision of the sealed compartment','气体密度监视器 • 监测密封气室');
    }
  }
  function blockInd(S,x,y,z,c){box(S,x-.043,y-.039,z,.086,.078,.022,c,'int',M.glow);}
  function busSupport(S,x,y,z,r,i){
    var w=r+.15;
    box(S,x-w,.13,z-.205,w*2,.11,.41,mat);
    box(S,x-w,y-r-.11,z-.145,w*2,.12,.29,steel);
    for(var a=-1;a<=1;a+=2){
      box(S,x+a*(w-.12)-.042,.21,z-.088,.084,y-r-.24,.176,bright);
      rod(S,[x+a*(w-.12),.34,z],[x-a*(w-.12),y-r-.18,z],.037,steel);
    }
    P.collar(S,x,y,z,'z',r,'int',i?0:8);
    shade(S,x,z,2*w+.56,.99);
  }
  function straight(S,p0,p1,r,L,fine){
    var dx=p1[0]-p0[0],dy=p1[1]-p0[1],dz=p1[2]-p0[2],len=Math.sqrt(dx*dx+dy*dy+dz*dz);
    if(len<.012)return;
    var along=Math.abs(dx)>.99*len?'x':Math.abs(dz)>.99*len?'z':Math.abs(dy)>.99*len?'y':null;
    pipe(S,[p0,p1],r,enamel,L);
    if(!along||len<r*1.3)return;
    // A horizontal gas-insulated connection passes through a bonded metal sleeve.
    // Use its real crossing point. These collars are visual details, not fire ratings.
    if(along==='x'&&L==='site')(S.stationRooms||[]).forEach(function(room){
      if(!(room.kv>20))return;
      var b=room.b,y=p0[1],z=p0[2];
      if(z<b[2]+.25||z>b[5]-.25||y<.45||y>b[4]-.35)return;
      [b[0],b[3]].forEach(function(x,j){
        if((p0[0]-x)*(p1[0]-x)>0)return;
        var side=j?-1:1,matLayer=j?room.sides.E:room.sides.W;
        if(room.ports.some(function(q){return Math.abs(q[0]-x)+Math.abs(q[1]-y)+Math.abs(q[2]-z)<.012;}))return;
        room.ports.push([x,y,z]);
        var size=r*1.76;
        box(S,x+(side>0?-.046:-.296),y-size,z-size,.342,size*2,size*2,steel,matLayer,M.steel);
        rod(S,[x-side*.126,y,z],[x+side*.408,y,z],r*1.32,shadow,matLayer);
        [-.114,.398].forEach(function(off){
          var u=x+side*off;
          P.collar(S,u,y,z,'x',r*1.25,matLayer,fine?12:0);
          rod(S,[u,y-r*1.32,z],[u,y-size,z+size*.71],.022,braid,matLayer);
        });
      });
    });

    var n=Math.max(1,Math.round(len/3.5)),u=.11;
    for(var j=0;j<n;j++){
      var t=(j+.5)/n;
      var x=p0[0]+dx*t,y=p0[1]+dy*t,z=p0[2]+dz*t;
      if(L==='site'&&along!=='y'&&len>3.5&&y>1.3){
        // Narrow support stool with bonded crossbar and foundation.
        box(S,x-.387,.06,z-.387,.774,.245,.774,concrete,L,M.conc);
        for(var q=-1;q<=1;q+=2)box(S,x+(along==='z'?q*.257:0)-u*.5,.305,z+(along==='x'?q*.257:0)-u*.5,u,Math.max(.12,y-r-.393),u,steel,L);
        box(S,x-.353,y-r-.095,z-.353,.706,.1,.706,mat,L);
      }
      P.collar(S,x,y,z,along,r,L,fine&&j===0?8:0);
    }
  }
  function gib(S,ps,r,L,detail){
    for(var j=1;j<ps.length;j++)straight(S,ps[j-1],ps[j],r,L,detail);
    for(var j=1;j<ps.length-1;j++){
      var p=ps[j];
      P.turn(S,p[0],p[1],p[2],'y',[[-r,0],[-.853*r,.61*r],[-.51*r,.938*r],[0,1.057*r],[.51*r,.938*r],[.853*r,.61*r],[r,0]],o(enamel,L),10);
    }
  }
  function lcc(S,x,z,face){
    var u=x+face*.37,v=face>0?16:32;
    box(S,x-.385,.125,z-.475,.77,.13,.95,shadow);
    box(S,x-.35,.253,z-.45,.7,1.9,.9,enamel);
    box(S,x-.36,2.15,z-.46,.72,.035,.92,steel);
    box(S,u, .291,z-.433,-.032*face,1.81,.866,bright);
    tap(S,[u+.004*face,1.61,z],.515,.64,v,102);
    tap(S,[u+.004*face,.718,z],.195,.23,v,100);
    for(var j=0;j<3;j++){
      var zz=z-.23+j*.23;
      S.cylH('x',u-.039,u+.039,zz,1.11,.041,o(j===1?yellow:green,'int',M.glow));
      tap(S,[u+.003*face,.936,zz],.127,.127,v,101);
    }
    for(var j=0;j<7;j++)box(S,u,.404+.028*j,z-.36,face*.018,.009,.72,mat);
    box(S,u,1.05,z+.35,face*.046,.27,.031,shadow);
    shade(S,x,z,1.89,1.68);
    tip(S,[x-.4,.12,z-.45,x+.4,2.23,z+.45],'Local control • single-line mimic, positions, interlocking and pressure supervision','就地控制柜 • 一次模拟图、位置、联锁和压力监视');
  }
  function phaseBay(S,x0,w,z,kv,top,phase,detail){
    var r=kv===500?.587:.505,rp=kv===500?.318:.265,y=2,h=kv===500?4.18:3.66;
    var a=x0+1.96+phase*1.12,b=x0+w-1.96+phase*1.12,first=x0+4.62,last=x0+w-4.62,mid=x0+w/2;
    var left=(first+mid)*.5,right=(last+mid)*.5;
    S.cylH('x',a,b,z,y,rp,o(enamel));
    [a,b].forEach(function(x){
      S.cyl(x,y,z,rp,1.305,o(enamel));
      P.collar(S,x,2.62,z,'y',rp,'int',0);
    });
    [first,mid,last].forEach(function(x,i){
      S.cyl(x,.133,z,r,h,o(enamel));
      breaker(S,x,y,z,r,h,i,detail);
      for(var j=-1;j<=1;j+=2){
        var tx=x+j*1.037;
        S.cylH('x',tx-.271,tx+.271,z,y,rp*1.55,o(steel));
        P.collar(S,tx-.262,y,z,'x',rp*1.55,'int',0);
        P.collar(S,tx+.262,y,z,'x',rp*1.55,'int',detail?10:0);
        box(S,tx-.123,y-.151,z-rp*1.55-.172,.246,.302,.204,mat);
        pipe(S,[[tx,1.93,z-rp*1.55-.136],[tx,1.84,z-rp*1.55-.25],[tx,.193,z-.71],[x,.193,z-.71]],.019,shadow);
      }
      if(!phase){
        tap(S,[x,h-.98,z+r+.013],.53,.233,4,113+i);
        tip(S,[x-r-.13,.12,z-r-.09,x+r+.13,h+.35,z+r+.657],
          ['Bus A breaker and current transformers','Shared centre breaker between two circuits','Bus B breaker and current transformers'][i],
          ['A母线侧断路器和电流互感器','两条回路共用中间断路器','B母线侧断路器和电流互感器'][i]);
      }
      tap(S,[x+.248,.628,z+r+.704],.132,.151,4,107+phase);
    });
    [left,right].forEach(function(x){
      S.cyl(x,y,z,rp,top-y,o(enamel));
      P.collar(S,x,y+.493,z,'y',rp,'int',detail?8:0);
      P.collar(S,x,top-.548,z,'y',rp,'int',0);
      S.cylH('z',z-.748,z,x,y+.98,rp*.804,o(enamel));
      S.cyl(x,y+.613,z-.745,rp*.976,.969,o(enamel));
      P.collar(S,x,y+1.377,z-.745,'y',rp*.976,'int',0);
      box(S,x-.155,y+1.54,z-.88,.31,.194,.28,shadow);
      S.cylH('z',z,z+.564,x,y+1.94,.144,o(steel));
      box(S,x-.22,y+1.71,z+.497,.44,.451,.31,mat);
      blockInd(S,x,y+1.94,z+.808,green);
      pipe(S,[[x,y+.62,z-.8],[x,.38,z-.8],[x,.15,z-.956]],.033,braid);
      earthStud(S,x,z-.956);
    });
    return {n1:left,n2:right,y:top,a:a,b:b};
  }
  function diameter(S,x0,w,z,kv,k1,k2,top,fine){
    var gap=kv===500?3.34:2.87,r=kv===500?.318:.265,mid;
    for(var i=-1;i<=1;i++){
      var zz=z+i*gap,p=phaseBay(S,x0,w,zz,kv,top,i,fine&&i>=0);
      if(!i)mid=p;
      if(i===1){
        [x0+4.62,x0+w/2,x0+w-4.62].forEach(function(x){
          lcc(S,x,zz+1.986,1);
          pipe(S,[[x,.325,zz+1.06],[x,.151,zz+1.37],[x,.151,zz+1.99]],.036,dark);
        });
      }
    }
    var W=mid.n1,V=mid.n2;
    // A representative path on phase S. Neither an open isolator nor a spare bay carries energy.
    var line1=k1==='line',line2=k2==='line',tx1=k1==='tx',tx2=k2==='tx';
    if(line1)trace(S,[[W,top,z+r+.036],[W,2.02,z+r+.036],[W,2.018,z+.712],[mid.a,2.018,z+.712],[mid.a,3.36,z+.712],[mid.a,3.36,z+.48]],.061);
    if(tx1)trace(S,[[mid.a,3.36,z+.48],[mid.a,3.36,z+.71],[mid.a,2.018,z+.71],[W,2.018,z+.71],[W,2.018,z+r+.036],[W,top,z+r+.036]],.061);
    if(line2)trace(S,[[V,top,z+r+.036],[V,2.02,z+r+.036],[V,2.018,z+.712],[mid.b,2.018,z+.712],[mid.b,3.36,z+.712],[mid.b,3.36,z+.48]],.061);
    if(tx2)trace(S,[[mid.b,3.36,z+.48],[mid.b,3.36,z+.712],[mid.b,2.018,z+.712],[V,2.018,z+.712],[V,2.018,z+r+.036],[V,top,z+r+.036]],.061);
    if(line1&&tx2)trace(S,[[W,2.018,z+.712],[V,2.018,z+.712]],.061);
    if(line2&&tx1)trace(S,[[V,2.018,z+.712],[W,2.018,z+.712]],.061);
    if(fine){
      S.tag(S.gid.pln,[W,top+.515,z],['Station intake • R / S / T','进线 • R / S / T'],{L:'int'});
      S.tag(S.gid.pln,[x0+w/2,4.919,z],['Centre breaker','中间断路器'],{L:'int'});
      S.tag(S.gid.pln,[V,top+.517,z],[tx2?'Transformer take-off':'Second circuit',tx2?'变压器引出':'第二回路'],{L:'int'});
    }
    mid.gap=gap;return mid;
  }
  function rails(S,xb,z0,z1,y,r,colour,kind){
    S.cylH('z',z0,z1,xb,y,r,o(enamel));
    var n=Math.max(2,Math.ceil((z1-z0)/5.6));
    for(var j=0;j<=n;j++){
      var z=z0+.21+(z1-z0-.42)*j/n;
      if(kind==='upper')P.collar(S,xb,y,z,'z',r,'int',0);
      else busSupport(S,xb,y,z,r,j);
      if(!(j%3))tap(S,[xb,y,z+.12],.32,.19,4,colour);
    }
    [z0,z1].forEach(function(v){
      P.collar(S,xb,y,v,'z',r,'int',8);
      if(v===z1)tap(S,[xb,y,v+.086],r*1.35,r*.68,4,colour);
    });
  }
  function smaller(S,xb,z,s,kv,nBus,role,first){
    var r=kv>=230?.3:kv>=150?.24:.2,rc=kv>=230?.595:kv>=150?.49:.406,h=kv>=230?3.66:kv>=150?3.17:2.66,y=1.5,cx=xb+s*2.42;
    for(var b=0;b<nBus;b++){
      var u=xb+s*(.863+b*.702),v=2.6+b;
      S.cylH('x',Math.min(u,xb),Math.max(u,xb),z,v,r,o(enamel));
      S.cyl(u,y,z,r,v-y,o(enamel));
      P.collar(S,u,v-.354,z,'y',r,'int',0);
      P.collar(S,u,y+.304,z,'y',r,'int',0);
      S.cylH('z',z-.398,z,u,v-.15,r*.567,o(steel));
      box(S,u-.138,v-.352,z-.57,.276,.366,.231,shadow);
      if(!b)S.cylH('x',Math.min(u,cx),Math.max(u,cx),z,y,r,o(enamel));
    }
    S.cyl(cx,.133,z,rc,h,o(enamel));
    breaker(S,cx,y,z,rc,h,role==='line'?0:role==='tx'?2:1,first);
    if(role==='coupler'){
      // Isolated bus-transfer cubicle, idle during normal operation.
      S.cylH('x',Math.min(cx,xb+s*3.38),Math.max(cx,xb+s*3.38),z,y,r,o(enamel));
      P.collar(S,xb+s*3.295,y,z,'x',r,'int',8);
      lcc(S,xb+s*4.48,z,s);
      tip(S,[cx-.8,.12,z-.72,cx+.8,h+.25,z+.73],'Bus transfer • coupler held in reserve in this operating example','母联断路器 • 本工况下为备用');
      return;
    }
    var to=xb+s*5.6,ct=xb+s*3.53,es=xb+s*4.39;
    S.cylH('x',Math.min(cx,to),Math.max(cx,to),z,y,r,o(enamel));
    S.cylH('x',ct-.24,ct+.24,z,y,r*1.61,o(steel));
    for(var j=-1;j<=1;j+=2)P.collar(S,ct+j*.246,y,z,'x',r*1.61,'int',first?8:0);
    box(S,ct-.161,y-r*.5,z-r*1.99-.135,.322,.39,.29,mat);
    S.cyl(es,y,z,r*1.11,.875,o(enamel));
    P.collar(S,es,y+.62,z,'y',r*1.11,'int',first?8:0);
    S.cylH('z',z-.42,z,es,y+.4,.163,o(enamel));
    box(S,es-.212,y+.2,z-.67,.424,.405,.29,shadow);
    box(S,es-.11,y+.875,z-.106,.22,.15,.212,mat);
    pipe(S,[[es,y+.25,z-.481],[es,.218,z-.481],[es+.36,.148,z-.481]],.025,braid);
    earthStud(S,es+.36,z-.481);
    if(role==='line'){
      S.cyl(xb+s*5,.197,z,r*1.36,y-.197,o(enamel));
      P.collar(S,xb+s*5,.27,z,'y',r*1.36,'int',0);
      box(S,xb+s*5-.25,.135,z-.25,.5,.09,.5,mat);
    }
    P.collar(S,to-s*.155,y,z,'x',r,'int',first?8:0);
    lcc(S,xb+s*3.67,z-1.047,s);
    pipe(S,[[ct,1.52,z-.517],[ct,.231,z-.612],[ct,.201,z-.983]],.025,shadow);
    var line=role==='line';
    var path=[[to,1.5,z+r+.039],[es,1.5,z+r+.039],[ct,1.5,z+.512],[cx+s*.68,1.5,z+.557],[cx+s*.68,1.934,z+.557],[cx-s*.77,1.934,z+.557],[xb+s*.863,y+.21,z+.37],[xb+s*.863,2.6,z+.342],[xb,2.6,z+.342]];
    trace(S,line?path:path.reverse(),.057,'int');
    if(first){
      S.tag(S.gid.pln,[cx,h+.57,z],line?['Incoming breaker','进线断路器']:['Transformer feeder','变压器出线'],{L:'int'});
      S.tag(S.gid.pln,[es,2.82,z],['Disconnect / earth','隔离与接地'],{L:'int'});
    }
    tip(S,[Math.min(to,xb),.12,z-.89,Math.max(to,xb),h+.45,z+.89],
        line?'Incoming circuit • disconnector, CT, circuit breaker and bus selector':'Outgoing circuit • selected bus, breaker, CT and transformer connection',
        line?'进线回路 • 隔离开关、电流互感器、断路器、母线选择开关':'出线回路 • 选定母线、断路器、电流互感器、变压器连接');
  }
  function trunk(S,xb,z1,z2,y,r){
    if(Math.abs(z2-z1)<.04)return;
    trace(S,[[xb,y,z1],[xb,y+r+.049,z1],[xb,y+r+.049,z2],[xb,y,z2]],.068);
  }
  function kiosk(S,x,z,role,i,n,mc){
    var col=i===n-1?rgb('#7e9c9c'):i===n-2?rgb('#c2b99e'):enamel;
    var open=role==='out'||i===0; // service windows into the feeder and the breaker
    var a=role==='out'?112:role==='met'?111:role==='vt'?110:109;
    var zz=z+.389;
    function part(u,y,v,w,h,d,c,m){box(S,x+u,y,z+v,w,h,d,c,'int',m);}
    part(-.039,.122,0,1.165,.136,.78,dark);
    part(.003,2.148,0,1.11,.082,.78,mat);
    part(.014,.194,.006,1.086,1.962,.038,steel);
    part(.014,.194,.741,1.086,1.962,.038,steel);
    part(1.051,.204,.035,.054,1.94,.709,shadow);
    part(0,1.612,.014,.585,.568,.76,col);
    part(.002,1.565,.02,1.052,.042,.744,mat);
    if(!open){
      part(.003,.245,.014,.034,1.314,.755,col);
      part(-.008,.567,.073,.015,.63,.624,steel);
      tap(S,[x-.026,.885,zz],.428,.502,32,role==='met'?182:102);
      if(role==='met')S.revenue={point:[x-.029,.885,zz],room:'intakeMV'};
      tap(S,[x-.023,.396,zz],.165,.169,32,100);
      for(var row=0;row<5;row++)part(-.007,1.258+.043*row,.082,.036,.013,.619,mat);
      part(-.034,.813,.687,.034,.256,.021,dark);
    }else{
      // Insulated three-phase terminations, three poles, and a copper earth bar.
      part(.02,.294,.037,.063,.044,.715,braid);
      for(var phase=0;phase<3;phase++){
        var v=z+.175+.212*phase,ux=x+.326,c=[red,yellow,blueGrey()][phase];
        var L=role==='out';
        var cable=[[x+.592,.139,v],[x+.592,.276,v],[ux,.425,v],[ux,.636,v]];
        pipe(S,cable,.031,lead);
        P.porcelain(S,ux,.545,v,.049,.192,ins,'y','int');
        S.cyl(ux,.736,v,.053,.092,o(c));
        var rx=x+.707+.098*phase,terminal=[[ux,.806,v],[ux,.936,v],[ux,1.284,v],[ux,1.461,v],[rx,1.461,v],[rx,1.862,v]];
        pipe(S,terminal,.026,braid);
        if(L){
          P.turn(S,ux,1.065,v,'y',[[-.194,.072,steel],[-.17,.085,bright],[-.141,.085,steel],[-.119,.077,neutral],[.117,.077,neutral],[.137,.087,steel],[.176,.087,steel],[.186,.05,bright]],o(enamel),12);
          P.collar(S,ux,.939,v,'y',.071,'int',0);
          P.collar(S,ux,1.216,v,'y',.071,'int',0);
          P.hoop(S,ux,.83,v,'y',.078,.02,o(shadow),10);
        }else{
          P.porcelain(S,ux,.936,v,.065,.326,porc,'y','int');
          box(S,ux-.067,1.231,v-.057,.134,.052,.114,steel);
        }
        box(S,ux-.097,.498,v-.048,.024,.079,.096,mat);
        tap(S,[ux-.099,.537,v],.067,.067,32,106+phase);
        // Offset the educational trace to the visible face of each pole.
        if(phase===1){
          var t=cable.concat(terminal).map(function(p){return [p[0]-(p[1]>.81&&p[1]<1.45?.097:.038),p[1],p[2]];});
          trace(S,L?t.reverse():t,.022);
        }
      }
      part(.068,1.369,.036,.035,.143,.703,shadow);
      part(.033,1.397,.207,.041,.081,.374,mat);
      part(.002,1.442,.342,.05,.031,.109,green,M.glow);
      tip(S,[x,.27,z+.04,x+.7,1.56,z+.74],role==='out'?'Three vacuum interrupters • one pole per phase. Current transformers feed the protection relay.':'Incoming feeder • stress-control terminations, switch poles and earth bar',role==='out'?'三相真空灭弧室 • 每相一极，电流互感器接至保护继电器':'进线馈线 • 电缆应力锥、开关三极和接地排');
    }
    function blueGrey(){return rgb('#3759a3');}
    tap(S,[x-.013,2.06,zz],.437,.119,32,a);
    tap(S,[x-.013,1.821,zz-.123],.246,.259,32,role==='out'?104:role==='met'?103:102);
    for(var j=0;j<3;j++)S.cylH('x',x-.029,x+.005,zz+.096+j*.07,1.858,.022,o(j?green:red,'int',M.glow));
    part(-.023,1.718,.501,.02,.04,.142,shadow);
    part(-.022,.188,.057,.05,.031,.664,steel);
    if(role==='met')pipe(S,[[x+.722,1.8,zz],[x+.722,1.291,zz],[x+.197,1.088,zz],[x+.06,.902,zz]],.014,braid);
    if(i===0){
      for(var j=0;j<3;j++){
        var rx=x+.681+.098*j;
        box(S,rx,1.84,z+.069,.052,.042,(n-1)*.8+.65,braid);
      }
      box(S,x-.795,.128,z-.106,.062,.005,n*.8+.21,yellow,'int',M.mark);
      shade(S,x+.4,z+n*.4,2.36,n*.8+.96);
    }
  }
  function customer(S,x,z,count){
    [1,-1].forEach(function(face){
      var u=x+(face===1?2.61:8.39);
      for(var j=0;j<count;j++){
        var v=z+1.4+.8*j,fc=face===1?16:32;
        box(S,u,.13,v-.383,.045*face,2.29,.76,bright,'int',M.steel,'mvsg');
        tap(S,[u+.053*face,1.665,v],.376,.399,fc,104,'int','mvsg');
        tap(S,[u+.053*face,2.136,v],.456,.136,fc,j===0?109:112,'int','mvsg');
        tap(S,[u+.053*face,.732,v],.216,.244,fc,100,'int','mvsg');
        for(var i=0;i<3;i++)box(S,u+.051*face,1.31,v-.144+.121*i,.028*face,.039,.039,i===1?red:green,'int',M.glow,'mvsg');
        box(S,u+.06*face,.832,v+.29,.061*face,.308,.029,shadow,'int',M.steel,'mvsg');
        for(var i=0;i<4;i++)box(S,u+.05*face,.246+i*.047,v-.31,.009*face,.017,.62,mat,'int',M.steel,'mvsg');
      }
      var xx=u-.35*face;
      trace(S,[[xx,.142,z+1.39],[xx,2.495,z+1.39],[xx,2.495,z+.62+.8*count]],.046,'int','mvring',yellow,'mvsg');
      box(S,u+.78*face,.134,z+.75,.051*face,.013,.8*count+.39,yellow,'int',M.mark,'mvsg');
      shade(S,u-.62*face,z+1+count*.4,2.9,.8*count+.6,'int',.123,'mvsg');
    });
    var link=[[x+2.26,.142,z+1.39],[x+8.74,.142,z+1.39]];
    pipe(S,link,.047,shadow,'int','mvsg');trace(S,link,.052,'int','mvring',yellow,'mvsg');
  }
  function trench(S,p0,p1,width,group){
    var dx=p1[0]-p0[0],dz=p1[2]-p0[2],len=Math.hypot(dx,dz);
    if(len<.3)return;
    var u=dz/len,v=-dx/len;
    var c=group==='mon'?shadow:mat;
    var h=.081,w=width||.82;
    function line(a,y){return [[p0[0]+u*a,y,p0[2]+v*a],[p1[0]+u*a,y,p1[2]+v*a]];}
    if(Math.abs(dx)<.01||Math.abs(dz)<.01){
      box(S,p0[0]-Math.abs(u)*w*.5,h-.032,p0[2]-Math.abs(v)*w*.5,dx+Math.abs(u)*w,.044,dz+Math.abs(v)*w,concrete,'site',M.pave,'cable');
      for(var j=-1;j<=1;j+=2){
        var side=line(w*.44*j,.103);
        rod(S,side[0],side[1],.015,c,'site','cable');
      }
      for(var i=.5;i<len;i+=1.65){
        var x=p0[0]+dx*i/len,z=p0[2]+dz*i/len;
        rod(S,[x-u*w*.456,.097,z-v*w*.456],[x+u*w*.456,.097,z+v*w*.456],.012,mat,'site','cable');
      }
    }
  }
  function overhead20(X){
    var S=X.S,st=X.site,sub=X.sub,route=[],gP=X.GR('pln'),a=st.fx0-98,b=st.fx1+70,zr=st.fz1+35.4;
    // Make an actual tee pole for each overhead-to-cable transition.
    var taps=sub.feeds.map(function(z,j){return st.fx0-26-j*5.2;});
    for(var k=a;k<b;k+=44)if(taps.every(function(x){return Math.abs(x-k)>5;}))route.push(k);
    route=route.concat(taps).sort(function(p,q){return p-q;});
    route.forEach(function(x,j){
      P.turn(S,x,0,zr,'y',[[.02,.221],[.145,.19],[11.91,.1],[11.92,0]],o(concrete,'site',M.conc),10);
      box(S,x-.09,11.072,zr-1.45,.18,.132,2.9,steel,'site');
      for(var s=-1;s<=1;s++){
        var v=zr+s*1.203;
        P.porcelain(S,x,11.203,v,.086,.31,ins,'y');
        if(j>0){
          var w=G.EQ.wire(S,[route[j-1],11.572,v],[x,11.572,v],.756,{k:'sub',r:.022});
          if(s===0)trace(S,w,.063,'site');
        }
      }
      [-1,1].forEach(function(h){rod(S,[x,10.281,zr],[x,11.13,zr+h*.956],.036,steel,'site');});
    });
    sub.feeds.forEach(function(fz,ix){
      var x=taps[ix],v=zr-3,kx=sub.kx0+4.155;
      S.cyl(x,0,v,.178,10.88,o(concrete,'site',M.conc));
      box(S,x-1.201,10.112,v-.09,2.402,.129,.18,steel,'site');
      box(S,x-.79,8.91,v-.071,1.58,.121,.142,steel,'site');
      for(var h=-1;h<=1;h++){
        var u=x+h*.82,uu=x+.343+h*.099;
        P.porcelain(S,u,10.241,v,.103,.465,porc,'y');
        P.porcelain(S,u,9.029,v,.12,.596,ins,'y');
        var wire=[[x,11.572,zr+h*1.203],[x+.42*h,10.785,v+1.122],[u,10.755,v],[u+.189,10.42,v-.251],[u+.186,9.904,v-.252],[u,9.675,v]];
        var drop=[[u,9.675,v],[u+.218,9.17,v-.25],[uu,8.61,v-.262],[uu,.729,v-.262],[uu,.131,v-.435],[uu,.131,fz+.119*h],[kx,.131,fz+.119*h]];
        pipe(S,wire,.023,lead,'site');pipe(S,drop.slice(0,5),.037,dark,'site');
        if(!h){
          trace(S,wire.concat(drop.slice(1)),.062,'site');
          if(ix)trace(S,[[kx,.134,fz],[kx,.37,fz],[kx+.244,.4,fz],[kx+.244,1.86,fz]],.029,'int');
        }
        S.cyl(uu,.1,v-.262,.051,3.35,o(steel,'site'));
      }
      tap(S,[x,3.8,v+.186],.24,.253,4,100,'site');
      trench(S,[x+.343,.1,v-.435],[x+.343,.1,fz],.674);
      trench(S,[x+.343,.1,fz],[sub.kx0,.1,fz],.674);
      box(S,sub.kx0,.123,fz-.32,4.162,.032,.64,steel,'int',M.tray);
      tip(S,[x-1.3,.1,v-.5,x+1.3,11,v+.44],'Riser pole • three insulated cables enter a buried duct bank. The trace is projected on the covers.','电缆终端杆 • 三根绝缘电缆进入地下排管，动态路线投影在盖板上。','site');
    });
    S.tag(gP,[taps[0],12.87,zr-2],['20 kV • overhead to cable','20 kV • 架空转电缆']);
  }
  // A 230 kV cable-fed GIS example, with single-core cables in a common trench.
  function cableBay(S,start,x,z,tk,first){
    var u=x-5.414,b=x-1.814,y=2.718,from=start-11;
    trench(S,[from,0,z],[u-.215,0,z],2.151);
    box(S,u-1.34,.052,z-1.55,4.2,.118,3.1,concrete,'site',M.conc);
    for(var j=-1;j<=1;j+=2){
      box(S,u-1.5,.106,z+j*1.38-.072,3.19,.184,.144,steel,'site');
      rod(S,[u+.163,.178,z+j*1.35],[u+.163,2.5,z+j*1.35],.076,mat,'site');
    }
    box(S,u-.348,1.689,z-1.46,.686,.109,2.92,steel,'site');
    for(var i=0;i<3;i++){
      var v=z+(i-1)*.872,sx=u-.8;
      var input=[[from,.184,v],[sx-1.017,.184,v],[sx-.53,.215,v],[sx,.332,v],[u-.249,.587,v],[u-.042,.936,v],[u,1.202,v]];
      pipe(S,input,.092,lead,'site');
      P.turn(S,u,1.17,v,'y',[[0,.098],[.099,.102],[.206,.181],[.425,.225],[.536,.231],[.571,.288],[.634,.314],[.688,.279],[1.448,.31],[1.62,.365],[1.898,.272],[1.91,0]],o(enamel,'site'),14);
      P.collar(S,u,1.848,v,'y',.286,'site',8);
      P.collar(S,u,2.414,v,'y',.313,'site',8);
      tap(S,[u-.376,1.886,v],.158,.169,32,106+i,'site');
      var joint=[[u,y,v],[b,y,v]];
      gib(S,joint,.221,'site',first);
      // The three phases continue inside one earthed enclosure.
      if(i!==1)straight(S,[b,y,Math.min(z,v)],[b,y,Math.max(z,v)],.267,'site',true);
      var sheath=[[u,1.247,v],[u+.411,1.247,v],[u+.411,.36,v],[u+1.327,.36,v],[u+1.327,.36,z+1.39]];
      pipe(S,sheath,.027,braid,'site');
      if(i===1){
        var path=input.concat([[u-.283,1.897,z+.223],[u-.26,y+.15,z+.243],[b,y+.2,z+.234],[b,tk.y,z+.317],[tk.x,tk.y,z+.337]]);
        trace(S,path,.105,'site');
      }
    }
    box(S,u+1.14,.172,z+1.114,.535,.995,.445,paint,'site');
    tap(S,[u+1.407,.917,z+1.571],.27,.213,4,100,'site');
    pipe(S,[[u+1.682,.619,z+1.327],[u+2,.61,z+1.327],[u+2,.048,z+1.327]],.027,braid,'site');
    gib(S,[[b,y,z],[b,tk.y,z],[tk.x,tk.y,z]],.288,'site',true);
    if(first){
      S.tag(S.gid.pln,[u,y+.825,z],['230 kV cable → GIS','230 kV电缆 → GIS']);
      S.tag(S.gid.pln,[u+1.413,1.304,z+1.41],['Sheath link box','护层接地箱']);
      S.tag(S.gid.pln,[sx-3,.813,z],['Cable trench • R / S / T','电缆沟 • R / S / T']);
    }
    tip(S,[u-.514,.21,z-1.262,b+.3,3.5,z+1.26],'Cable sealing ends • insulation interfaces between the incoming cables and gas-insulated conductors','电缆终端 • 进线电缆与气体绝缘导体之间的绝缘接口','site');
  }
  function relayRoom(S,x,y,z,w,d,rows,n){
    var e=x+w,back=z+d,wall=rgb('#dce1e0'),tile=rgb('#9daeb4'),wood=rgb('#b99672'),low=y+.141,high=y+3.823;
    // Service aisle, partitions and acoustic ceiling. The near wall is hidden for the room visit.
    box(S,x+.251,y+.111,z+.25,w-.443,.03,d-.5,tile,'int',M.tiles);
    box(S,x+.255,y+.129,z+.25,w-.25,3.684,.165,wall,'int',M.wall);
    box(S,x+.259,y+.128,z+.38,.125,3.686,d-.74,wall,'int',M.wall);
    box(S,e-.174,y+.134,z+.424,.163,3.68,d-.791,wall,'int',M.wall);
    box(S,x+.262,high,z+.252,w-.262,.133,d-.492,wall,'relayLid',M.tiles);
    for(var i=1;i<d-1;i+=2.5){
      box(S,x+.375,y+.19,z+i,.036,2.84,.142,mat);
      box(S,x+.423,y+1.329,z+i+.142,.068,1.168,1.891,C.glass,'int',M.glass);
      box(S,x+.371,y+1.278,z+i+.113,.146,.078,2,bright);
      box(S,e-.218,y+.144,z+i,.125,.21,1.95,mat);
    }
    for(var i=1.8;i<w-1.4;i+=3.25){
      box(S,x+i,y+3.714,z+.851,.291,.071,d-1.722,steel,'relayLid');
      box(S,x+i+.029,y+3.691,z+.911,.233,.026,d-1.842,rgb('#fffdf6'),'relayLid',M.glow);
    }
    var last;
    for(var r=0;r<rows;r++){
      var zz=z+2+r*((d-4)/rows),v=zz+.604;
      last=v;
      box(S,x+1.21,y+.142,zz-.124,w-2.02,.123,.815,shadow);
      box(S,x+1.15,y+.147,v+.85,w-2.137,.009,.044,yellow);
      box(S,x+1.17,y+2.939,zz+.077,w-2,.072,.348,mat,'relayLid',M.tray);
      for(var j=0;j<n;j++){
        var u=x+1.407+j*.8,f=u+.394;
        box(S,u,y+.261,zz,.793,2.005,.577,steel);
        box(S,u+.012,y+.29,v-.057,.762,1.954,.062,j%3?enamel:wall);
        box(S,u+.059,y+1.162,v+.015,.656,.76,.034,shadow);
        // The first panel receives the metering secondaries. It is distinct from a protection relay.
        var revenue=r===0&&j===0;
        tap(S,[f,y+1.525,v+.059],.586,.66,4,revenue?182:j%3===2?102:104);
        if(revenue)S.revenue={point:[f,y+1.525,v+.062],room:'relay'};
        tap(S,[f,y+2.065,v+.015],.36,.137,4,revenue?111:[113,115,125,126,127,123,124][j%7]);
        box(S,u+.105,y+.461,v+.014,.574,.231,.028,mat,'int',M.louvre);
        box(S,u+.675,y+.811,v+.021,.041,.226,.045,shadow);
        for(var p=0;p<3;p++)box(S,u+.107+p*.166,y+.976,v+.017,.067,.043,.041,p===2?yellow:green,'int',M.glow);
        if(j%3===0)pipe(S,[[f,y+2.265,zz+.279],[f,y+2.855,zz+.279],[f+.14,y+2.94,zz+.239]],.031,lead,'relayLid');
      }
    }
    var desk=back-2.834;
    box(S,x+1.49,y+.802,desk,4.803,.087,.872,wood);
    for(var i=0;i<4;i++)box(S,x+1.583+i*1.491,y+.149,desk+.063,.104,.66,.741,mat);
    for(var j=0;j<3;j++){
      var u=x+2.47+1.384*j;
      box(S,u-.211,y+.89,desk+.102,.425,.037,.198,shadow);
      box(S,u-.043,y+.906,desk+.166,.086,.354,.075,mat);
      box(S,u-.489,y+1.023,desk+.13,.978,.56,.083,dark);
      box(S,u-.462,y+1.047,desk+.216,.924,.508,.017,C.screen,'int',M.screen);
      box(S,u-.214,y+.892,desk+.503,.429,.036,.18,shadow,'int',M.grille);
      box(S,u+.273,y+.888,desk+.532,.068,.042,.116,lead);
      if(j!==2)G.EQ.person(S,u,desk+1.169,j?rgb('#077a86'):rgb('#2265ae'),{L:'int',seated:true,y:low});
    }
    box(S,e-1.783,y+.315,back-1.54,.254,1.47,.635,red);
    tap(S,[e-1.653,y+1.581,back-.886],.213,.136,4,154);
    tap(S,[e-1.581,y+2.68,z+.424],.879,.298,4,137);
    // Dedicated signal paths for the relay panels and the operator displays.
    var signal=[[x+4,y+1.624,last+.093],[x+4,y+2.977,last+.093],[x+4,y+2.977,desk+.229],[x+4,y+1.408,desk+.229]];
    trace(S,signal,.028,'int','mon',rgb('#95ec91'));
    S.tag(S.gid.mon,[x+3.898,y+1.752,desk+.22],['Station HMI','站控人机界面'],{L:'int'});
    S.tag(S.gid.mon,[x+6.56,y+2.27,last],['Protection relays','保护继电器'],{L:'int'});
    return [[x+4.26,y+1.395,desk-.839],5.02,.942,.164,66];
  }
  // A station auxiliary pair with separated feeder trenches and automatic transfer panel.
  function auxiliaries(S,x,z,feedX,returnX,yr){
    var end=x-2.45;
    for(var j=0;j<2;j++){
      var v=z+4.5*j,a=v+.897;
      for(var i=0;i<3;i++){
        var u=x+.4+.4*i;
        P.porcelain(S,u,2,a,.081,.46,ins,'y','site');
        var terminal=[u,2.52,a];
        pipe(S,[terminal,[u,2.79,a],[u,2.79,v+.182],[u,2.434,v-.172],[u,.194,v-.172]],.031,shadow,'site');
        P.collar(S,u,2.055,a,'y',.098,'site',0);
      }
      for(var q=0;q<6;q++)box(S,x+1.678+q*.107,.477,v+.194,.054,1.211,1.4,steel,'site',M.fins);
      box(S,x+.218,.562,v+1.805,.994,.965,.25,paint,'site');
      tap(S,[x+.718,1.172,v+2.066],.359,.183,4,125,'site');
      tap(S,[x+.718,.86,v+2.068],.214,.196,4,100,'site');
      tap(S,[x+.718,1.772,v+1.817],.266,.144,4,160+j,'site');
      for(var b=0;b<3;b++)pipe(S,[[x+.416+b*.238,.593,v+1.943],[x+.416+b*.238,.219,v+1.943]],.044,dark,'site');
      trench(S,[feedX,.1,v-.172],[x+.8,.1,v-.172],.585);
      trench(S,[end,.08,v+1.948],[x+.8,.08,v+1.948],.636);
      var intake=[[feedX,1.564,v+1.021],[feedX,.202,v+1.021],[feedX,.202,v-.172],[x+.8,.202,v-.172],[x+.8,.243,v-.172],[x+.8,2.434,v-.172],[x+.8,2.79,v+.182],[x+.8,2.79,a],[x+.8,2.52,a]];
      trace(S,intake,.064,'site','mvring');
      if(j===0)trace(S,[[x+.66,1.19,v+2.094],[x+.66,.218,v+2.094],[end,.218,v+2.094],[end,.218,z+3.13],[end,1.592,z+3.13]],.065,'site','txlv',rgb('#ffc968'));
    }
    var transfer=z+3.132;
    box(S,end-.553,.095,transfer-.509,1.091,2.143,1.035,enamel,'site');
    tap(S,[end,1.555,transfer+.533],.633,.697,4,102,'site');
    tap(S,[end,.794,transfer+.532],.345,.227,4,123,'site');
    box(S,end-.478,.351,transfer+.53,.95,.24,.037,mat,'site',M.louvre);
    // Diesel available at the transfer switch, not producing power in normal operation.
    pipe(S,[[x+8.96,.391,z+3.3],[x+8.96,.132,transfer],[end+.768,.132,transfer],[end+.398,1.316,transfer]],.063,dark,'site');
    trace(S,[[end,1.885,transfer],[end,2.307,transfer],[end,2.307,z+6.441],[end,.179,z+6.441],
      [returnX,.179,z+6.441],[returnX,yr+.163,z+6.441],[returnX,yr+1.86,z+6.441],[returnX,yr+1.86,z+4.899]],.058,'site','txlv',rgb('#fec978'));
    S.tag(S.gid.mvring,[x+.816,3.133,z+.898],['20 / 0.4 kV • A','20 / 0.4 kV • A']);
    S.tag(S.gid.mvring,[x+.816,3.133,z+5.398],['20 / 0.4 kV • B','20 / 0.4 kV • B']);
    S.tag(S.gid.txlv,[end,2.39,transfer+.454],['Transfer panel','切换柜']);
    S.tag(S.gid.txlv,[x+8.96,2.951,z+3.22],['Diesel • standby','柴油机 • 备用']);
    // Cable entry and weather proof enclosure, exhaust flex and rain cap on the same silencer.
    box(S,x+5.6,.126,z+.19,6.8,3.23,.127,concrete,'int',M.wall);
    box(S,x+5.65,.122,z+.351,.108,3.26,5.37,steel,'int',M.wall);
    box(S,x+7.625,.236,z+.325,2.75,2.213,.093,shadow,'int',M.louvre);
    box(S,x+10.297,.488,z+2.168,.393,1.684,1.629,steel,'site');
    tap(S,[x+10.702,1.572,z+2.962],.601,.517,16,104,'site');
    tap(S,[x+10.702,.945,z+2.962],.384,.337,16,100,'site');
    P.turn(S,x+8.95,4.983,z+4.498,'y',[[0,.23],[.154,.239],[.209,.21],[.247,0,dark]],o(lead,'site'),12);
    P.collar(S,x+8.95,3.661,z+4.498,'y',.21,'site',6);
  }
  function earthGrid(S,x,z,u,v){
    // Surface overlay only in the earthing inspection. Bonding is not a load-current circuit.
    var L='earthView',cu=rgb('#bf693b'),d=8,rz=v-3,rx=u-3;
    var n=Math.max(2,Math.ceil((rx-x-3)/d)),m=Math.max(2,Math.ceil((rz-z-3)/d));
    for(var i=0;i<=n;i++){
      var xx=x+3+(rx-x-3)*i/n;
      rod(S,[xx,.181,z+3],[xx,.181,rz],.04,cu,L);
      for(var j=0;j<=m;j++){
        var zz=z+3+(rz-z-3)*j/m;
        if(!i)rod(S,[x+3,.178,zz],[rx,.178,zz],.04,cu,L);
        if((i%3===0||i===n)&&(j===0||j===m)){
          box(S,xx-.344,.082,zz-.344,.688,.165,.688,concrete,'site');
          box(S,xx-.302,.238,zz-.303,.604,.028,.606,shadow,'site',M.grille);
          S.cyl(xx,.209,zz,.088,.103,o(brass,L));
          box(S,xx-.134,.283,zz-.031,.268,.035,.062,brass,L);
        }else box(S,xx-.074,.136,zz-.077,.151,.101,.152,braid,L);
      }
    }
  }
  // One full-size, two-winding teaching example, within the first HV / MV tank.
  // Axial bands are grouped discs. Neither their count nor their spacing is a turns ratio.
  function activePart(S,x,z,l,w,h,bu,kv){
    var v=z+w*.5,dx=l*.301,mid=x+l*.5,y=.45+h,h0=.768,top=y-.61,r=dx*.389,L='txCore';
    var cu=rgb('#bb5b29'),pale=rgb('#f1b967'),paper=rgb('#e5d3a1'),grain=rgb('#36414b'),tie=rgb('#766047');
    var w0=h0+.38,w1=top-.14;
    function tag(gr,a,en,zh){S.tag(S.gid[gr],a,[en,zh],{L:L});}
    function wrap(u,b,t,rad,n,col,band){
      var profile=[],s=(t-b)/n;
      for(var i=0;i<n;i++){
        var a=s*i;
        profile.push([a,rad-.021,tie,-1.37],[a+s*.092,rad,col,-.45],[a+s*.189,rad,band,0],
          [a+s*.784,rad,col,0],[a+s*.926,rad,col,.47],[a+s*.99,rad-.017,tie,1.1]);
      }
      P.turn(S,u,b,v,'y',profile,o(col,L),24);
      [b,t].forEach(function(yy){
        P.turn(S,u,yy,v,'y',[[-.024,rad-.115,paper,-1.57],[-.021,rad+.03,paper,-1.24],[.025,rad+.03,paper,.8],[.025,rad-.115,paper,1.57]],o(paper,L),24);
      });
    }
    // Compressed laminated yokes clamped by channels, spacers and through rods.
    for(var i=-4;i<=4;i++){
      var k=1-.016*i*i;
      [h0,top+.104].forEach(function(a){
        box(S,mid-dx-.314*k,a-.232*k,v+i*.067-.031,2*dx+.628*k,.464*k,.064,i%2?grain:mat,L);
      });
    }
    for(var j=-1;j<=1;j+=2){
      [h0,top+.149].forEach(function(a){
        var u=mid-dx-.49;
        box(S,u,a-.134,v+j*.369-.039,2*dx+.98,.268,.078,steel,L);
        box(S,u-.014,a+.094,v+j*.369-.077,2*dx+1.008,.061,.154,bright,L);
        for(var i=0;i<8;i++){
          var xx=u+.157+i*(dx*2+.67)/7;
          S.cylH('z',v+j*.404-.036,v+j*.404+.036,xx,a,.045,o(shadow,L));
        }
      });
      [mid-dx*.5,mid+dx*.5].forEach(function(u){rod(S,[u,h0-.125,v+j*.367],[u,top+.202,v+j*.367],.03,mat,L);});
    }
    for(var i=0;i<3;i++){
      var u=mid+(i-1)*dx,hi=bu[i],lo=bu[3+i];
      P.turn(S,u,h0,v,'y',[[0,r*.398,grain],[top-h0+.091,r*.398,grain]],o(grain,L),16);
      var outerTop=i===1?w0+(w1-w0)*.493:w1-.024;
      // Top half of the middle outer winding is omitted in this service view to expose the inner winding.
      wrap(u,w0,w1,r*.678,17,pale,brass);
      wrap(u,w0+.008,outerTop,r,i===1?15:30,cu,rgb('#eb8c45'));
      for(var j=0;j<8;j++){
        var a=(j+.5)*Math.PI/4;
        var xx=u+Math.cos(a)*(r-.012),zz=v+Math.sin(a)*(r-.012);
        box(S,xx-.028,w0-.04,zz-.024,.056,outerTop-w0+.08,.048,paper,L);
        box(S,xx-.06,h0+.225,zz-.046,.12,w0-h0-.241,.092,tie,L);
      }
      // Independent HV and LV leads approach the bushings on opposite sides of the core.
      var a=v-r-.265-.155*(2-i),b=v+r+.28+.152*i,hy=y-.27-.124*i,ly=y-.359-.095*i;
      var ph=[hi,[hi[0],y+.113,hi[2]],[hi[0],hy,hi[2]],[hi[0],hy,a],[u,hy,a],[u,outerTop-.091,a],[u,outerTop-.091,v-r]];
      var pl=[[u,w1-.093,v+r*.678],[u,ly,b],[lo[0],ly,b],[lo[0],ly,lo[2]],[lo[0],y+.11,lo[2]],lo];
      pipe(S,ph,.049,cu,L);pipe(S,pl,.061,brass,L);
      if(i===1){
        trace(S,ph,.062,L);
        trace(S,pl,.079,L,'mvring',rgb('#ffcb45'));
        // Energy direction in each winding is illustrated independently. There is no conductor bridging them.
        var coil=[];
        for(var n=0;n<=84;n++){
          var angle=Math.PI*2*n/28;
          coil.push([u+Math.sin(angle)*(r+.016),outerTop-.09-(outerTop-w0-.18)*n/84,v-Math.cos(angle)*(r+.016)]);
        }
        trace(S,coil,.027,L);
        var inner=[];
        for(var n=0;n<=56;n++){
          var angle=Math.PI*2*n/28;
          inner.push([u+Math.sin(angle)*(r*.678+.017),outerTop+.089+(w1-outerTop-.18)*n/56,v+Math.cos(angle)*(r*.678+.017)]);
        }
        trace(S,inner,.027,L,'mvring',rgb('#ffcb45'));
      }
    }
    tag('pln',[mid-dx,w1-.61,v+r],kv+' kV • outer winding',kv+' kV • 外绕组');
    tag('mvring',[mid,w1-.313,v+r*.72],'20 kV • inner winding','20 kV • 内绕组');
    tag('pln',[mid+dx*.56,top+.277,v+.388],'Laminated steel core','叠片铁芯');
    tag('pln',[mid+dx,w0+.46,v+r],'Insulating spacers','绝缘垫块');
    // Retain the opposite tank wall and base around the active assembly.
    box(S,x,.45,z,l,h,.071,mat,L);
    box(S,x,.452,z,l,.063,w,steel,L);
    box(S,x-.012,.501,z,.053,h-.059,w,steel,L);
    // Thermal trace follows one representative oil circuit. No water passes through the windings.
    var ax=x+l,vf=z+w-.221,rt=ax+2.383,yy=h+.044;
    trace(S,[[mid+dx+.81,.808,v],[mid+dx+.81,1.016,v],[mid+dx+.82,h-.57,v],[ax-.58,yy,v],[ax-.135,yy,vf],[rt,yy,vf],[rt,yy-.25,vf],[rt,h*.57,vf]],.096,L,'warm',rgb('#f38847'));
    trace(S,[[rt,h*.57,vf],[rt,.808,vf],[ax-.135,.808,vf],[mid+dx+.81,.808,v]],.096,L,'warm',rgb('#58b5ec'));
    tag('warm',[rt,yy-.239,vf],'Hot oil → radiator','热油 → 散热器');
    tag('warm',[rt,1.104,vf],'Cooled oil → tank','冷油 → 油箱');
  }
  function transformer(S,x,z,l,w,h,cr,cy,cz,first){
    var y=.45+h,ax=x+l,cz0=z+w*.5,mid=x+l*.45,skin=first?'txSkin':'site';
    function add(u,v,t,a,b,c,col,m){box(S,u,v,t,a,b,c,col,skin,m);}
    // Tank cover lips, tie rods and oil-filled bushings.
    add(x-.1,y-.11,z-.13,l+.2,.101,w+.26,steel);
    add(x-.14,y+.014,z-.126,l+.28,.063,w+.252,bright);
    for(var side=-1;side<=1;side+=2){
      var zz=cz0+side*(w*.5+.084);
      for(var i=0;i<16;i++)S.cyl(x+.19+i*(l-.38)/15,y+.053,zz,.027,.092,o(shadow,'site'));
      for(i=1;i<6;i++){
        var xx=x+i*l/6;
        add(xx-.069,.548,zz-.062,.138,h-.71,.128,steel);
        add(xx-.119,.603,zz-.084,.238,.176,.168,mat);
        add(xx-.125,y-.317,zz-.075,.25,.203,.15,steel);
      }
    }
    // Individual radiator panels, hot oil supply and cooled oil return.
    for(var i=0;i<18;i++){
      var xx=ax+.286+i*.134;
      box(S,xx,.935,z+.22,.061,h-.91,w-.44,i%2?steel:bright,'site',M.fins);
    }
    [.808,h+.044].forEach(function(yy,n){
      pipe(S,[[ax-.084,yy,cz0],[ax+2.72,yy,cz0]],.107,steel,'site');
      P.collar(S,ax+.184,yy,cz0,'x',.112,'site',6);
      S.cylH('z',z+.228,z+w-.228,ax+2.636,yy,.116,o(steel,'site'));
      for(var j=-1;j<=1;j+=2){
        var v=cz0+j*(w*.5-.275);
        S.cylH('x',ax+.184,ax+2.653,v,yy,.089,o(steel,'site'));
        S.cylH('x',ax-.015,ax+.424,v,yy,.108,o(steel,'site'));
      }
    });
    var n=Math.max(2,Math.floor(w/1.15)),pitch=(w-.58)/n;
    for(var j=0;j<n;j++){
      var zz=z+.29+(j+.5)*pitch,rr=Math.min(.47,pitch*.414);
      for(var level=0;level<2;level++){
        var yy=1.63+level*(h-2.32);
        S.cylH('x',ax+2.56,ax+2.664,zz,yy,rr,o(shadow,'site'));
        S.fan(ax+2.693,yy,zz,rr*.877,7,{ax:3,s:5.83,c:bright,L:'site',k:'sub'});
        P.hoop(S,ax+2.715,yy,zz,'x',rr,.036,o(steel,'site'),16);
        S.cylH('x',ax+2.673,ax+2.784,zz,yy,rr*.201,o(mat,'site'));
        for(var a=0;a<4;a++){
          var t=a*Math.PI*.25,dy=Math.sin(t)*rr,dz=Math.cos(t)*rr;
          rod(S,[ax+2.763,yy-dy,zz-dz],[ax+2.763,yy+dy,zz+dz],.011,steel,'site');
        }
      }
    }
    tip(S,[ax+.2,.7,z+.138,ax+2.837,h+.201,z+w-.138],'Radiator bank • oil gives up heat to the air. Fans assist heat rejection under load.','散热器组 • 油向空气放热，风扇辅助冷却。','site');
    // Conservator end cap and gauge, oil level, breather, valves, ladder, control and earthing.
    [x+l*.18,x+l*.72].forEach(function(u,j){
      P.collar(S,u,cy,cz,'x',cr,'site',10);
      var d=j?1:-1;
      S.cylH('x',Math.min(u,u+d*.122),Math.max(u,u+d*.122),cz,cy,cr*.896,o(enamel,'site'));
      tap(S,[u+d*.131,cy,cz],cr*1.04,cr*1.04,j?16:32,101,'site');
      rod(S,[u,y-.21,z+w-.15],[u,cy-.32,cz],.062,steel,'site');
      rod(S,[u,y-.21,z+w-.433],[u,cy-.29,cz],.06,steel,'site');
    });
    pipe(S,[[x+l*.725,cy,cz],[x+l*.83,cy,cz],[x+l*.83,cy-.124,cz],[x+l*.892,cy-.124,cz],[x+l*.892,2.376,cz]],.033,bright,'site');
    P.turn(S,x+l*.892,2.041,cz,'y',[[0,.101,steel],[.05,.118,bright],[.068,.098,goldColor()],[.305,.098,goldColor()],[.315,.106,bright],[.363,.083,mat]],o(bright,'site'));
    function goldColor(){return rgb('#cf7d49');}
    for(var j=-1;j<=1;j+=2)add(x+l*.108+j*.234,.61,z+w+.188,.048,h+.604,.048,bright);
    for(var i=.82;i<y+.22;i+=.28)rod(S,[x+l*.108-.232,i,z+w+.211],[x+l*.108+.232,i,z+w+.211],.031,bright,skin);
    for(var j=0;j<2;j++)pipe(S,[[x+l*.108,.795+j*(h-.541),z+w],[x+l*.108,.795+j*(h-.541),z+w+.21]],.042,steel,skin);
    tap(S,[x+l*.444,2.3,z+w+.125],.79,.54,4,105,skin);
    tap(S,[x+l*.755,1.79,z+w+.57],.47,.35,4,104,skin);
    tap(S,[x+l*.755,1.03,z+w+.57],.363,.397,4,100,skin);
    for(var j=0;j<4;j++){
      var u=x+l*.707+j*.137;
      pipe(S,[[u,.645,z+w+.413],[u,.349,z+w+.413],[u,.332,z+w+.89],[u,.141,z+w+1.22]],.038,lead,'site');
    }
    pipe(S,[[x+.236,.815,z+w+.05],[x+.236,.62,z+w+.217],[x-.621,.319,z+w+.75],[x-.692,.077,z+w+1.37]],.046,braid,'site');
    var darkR=rgb('#992f2e');
    add(x-.33,.266,z-.371,l+.7,.025,.43,mat,M.tray);
    // Linear heat detection cable on brackets. Fire water stays on standby.
    pipe(S,[[x-.16,y+.166,z-.13],[ax+.19,y+.166,z-.13],[ax+.19,y+.166,z+w+.13],[x-.16,y+.166,z+w+.13],[x-.16,y+.166,z-.13],[x-.16,.658,z-.13]],.021,darkR,'site');
    tip(S,[x-.274,y+.099,z-.219,ax+.244,y+.251,z+.054],'Linear heat detection • supervision cable returns to the fire panel','线型感温探测 • 监测线缆接至火灾报警控制器','site');
    shade(S,x+l*.55,cz0,l+2.47,w+2.89,'site',.257);
  }
  g.DCSwitchgear={cableBay:cableBay,relayRoom:relayRoom,auxiliaries:auxiliaries,earthGrid:earthGrid,pedestal:pedestal,grading:grading,gantry:gantry,termination:termination,hall:hall,bridge:bridge,breaker:breaker,
    straight:straight,gib:gib,lcc:lcc,diameter:diameter,rails:rails,smaller:smaller,trunk:trunk,kiosk:kiosk,customer:customer,overhead20:overhead20,
    activePart:activePart,transformer:transformer,trace:trace,trench:trench};
})(window);
