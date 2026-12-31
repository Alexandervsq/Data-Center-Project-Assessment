/* Campus utility instruments and short, unobstructed service views. Equipment and
   routes illustrate the assessment. A quantity in the schedule covers the site.
   https://www.energy.gov/cmei/femp/best-management-practice-10-cooling-tower-management
   https://www.energy.gov/sites/default/files/2025-09/femp_mv_5_0_data-center-addendum_092025.pdf#page=44 */
(function(g){
  'use strict';
  var GE=g.DC3DGeo,P=g.DCPlant,C=GE.C,M=GE.M,rgb=GE.rgb;
  var steel=rgb('#95a5af'),black=rgb('#192f3e'),grey=rgb('#4a606e'),white=rgb('#e4e9eb'),
      blue=rgb('#147fb4'),green=rgb('#4ad4aa'),amber=rgb('#ffc151'),purge=rgb('#be6740');
  function build(X){
    var S=X.S,site=X.site,me=X.me,pl=X.pl,old=S.mod,units=S.instruments=[],k='makeup',L='site',f=0;
    function layer(kind,layer,level){k=kind;L=layer||'site';f=level||0;}
    function style(c,m){return {L:L,k:k,f:f,c:c,m:m==null?M.steel:m,fg:GE.NOEDGE,seg:12};}
    function box(x,y,z,w,h,d,c,m){S.box(x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2,style(c,m));}
    function plate(x,y,z,w,h,material,sign){P.sign(S,x,y,z,w,h,sign<0?8:4,material,L,k,f);}
    function line(pts,r,c,group,layer){
      var o=style(c);if(layer)o.L=layer;
      S.pipe(pts,r,o);
      if(group)S.flow(X.GR(group),pts,r*1.09,c,o);
    }
    function station(id,face,distance,sign,points,details){
      details=details||{};
      var p=[face[0],face[1]+Math.min(.23,distance*.17),face[2]];
      var cam={t:face,d:distance,yaw:(sign<0?Math.PI:0)-.045,pit:.13,f:L==='int'?f:-1,fov:.98,local:true};
      if(L==='int'&&['cool','refr','heat'].indexOf(id)>=0)details.plant=true;
      var station={id:id,b:S.mod,f:f,L:L,p:p,cam:cam,targets:points||[face],kind:k,details:details};
      units.push(station);
      return station;
    }
    // Local counter, two flanged joints, isolation handles and straight pipe on either side.
    function totaliser(x,y,z,c,unit,flow,reverse){
      var r=.074, path=[[x-.98,y,z],[x+.98,y,z]];
      if(reverse)path.reverse();
      line(path,r,c,flow);
      P.turn(S,x,y,z,'x',[[-.243,r],[-.17,.12],[-.112,.12],[-.087,.135],[.087,.135],[.112,.12],[.17,.12],[.243,r]],style(steel),16);
      [-1,1].forEach(function(side){
        P.collar(S,x+side*.245,y,z,'x',.107,L,true,k,f);
        var at=x+side*.675;
        P.collar(S,at,y,z,'x',.097,L,true,k,f);
        S.cyl(at,y+.05,z,.027,.203,style(steel));
        P.hoop(S,at,y+.247,z,'y',.112,.013,style(blue));
        for(var i=0;i<3;i++){
          var a=i*Math.PI*2/3;
          P.rod(S,[at,y+.247,z],[at+.11*Math.cos(a),y+.247,z+.11*Math.sin(a)],.009,style(steel));
        }
      });
      S.cyl(x,y+.08,z,.041,.175,style(black));
      box(x,y+.294,z,.302,.205,.179,grey);
      box(x,y+.294,z+.095,.274,.176,.03,c);
      plate(x,y+.296,z+.112,.232,.151,unit);
      box(x-.127,y+.347,z+.115,.011,.016,.008,green,M.glow);
      plate(x+.41,y,z+.078,.182,.073,reverse?150:151);
      S.pick([x-.28,y-.16,z-.15,x+.28,y+.408,z+.128],k,f,L);
      return {inlet:path[0],outlet:path[1],screen:[x,y+.296,z+.114]};
    }
    function instrumentFace(x,y,z,dir,unit,caption,tint){
      box(x,y,z,.565,.466,.095,steel);
      box(x,y,z+.052*dir,.544,.45,.014,black);
      box(x,y+.168,z+.061*dir,.508,.069,.014,tint);
      plate(x,y+.169,z+.071*dir,.235,.054,caption,dir);
      plate(x-.065*dir,y-.029,z+.061*dir,.231,.223,unit,dir);
      for(var j=0;j<3;j++){
        var yj=y+.063-j*.081;
        box(x+.156*dir,yj,z+.071*dir,.088,.052,.021,grey);
        box(x+.156*dir,yj,z+.085*dir,.061,.026,.013,j===2?amber:green,M.glow);
      }
      box(x,y-.184,z+.067*dir,.402,.012,.009,tint);
      S.pick([x-.29,y-.24,z-.09,x+.29,y+.24,z+.09],k,f,L);
      return [x-.065*dir,y-.029,z+.064*dir];
    }
    function thermal(info){
      // Temperature sensors are on separate headers. A single flow reading is
      // paired with that temperature difference, never added to another loop.
      var a=info.an,x=a.hx,y=a.yS,z=info.m.z+2.44;
      layer('pipes','int');
      var cx=x+.45,cy=y+.303,cz=z-1.075;
      [0,1].forEach(function(j){
        var xx=x+.9*j,yy=y+.6*j,c=j?C.pipeR:C.pipeS,side=j?1:-1;
        // Cap both ends. A circulating header is blind at its unused ends.
        [info.m.z+1.762,info.m.z+X.BW-.789].forEach(function(end){
          P.collar(S,xx,yy,end,'z',.3,L,false,k,0);
          S.cylH('z',end-.024,end+.024,xx,yy,.321,style(c));
          if(end<z)plate(xx+side*.091,yy+side*.119,end-.035,.257,.097,152+j,-1);
        });
        P.collar(S,xx,yy,z,'z',.303,L,true,k,0);
        S.cyl(xx,yy+.274,z,.039,.221,style(steel));
        box(xx,yy+.524,z,.154,.123,.15,black);
        plate(xx,yy+.524,z-.076,.137,.083,152+j,-1);
        line([[xx,yy+.524,z],[xx-side*.38,yy+.524,z],[xx-side*.38,cy,z],[cx,cy,z],[cx,cy,cz]],.012,black);
        // Supported bracket clear of the header insulation.
        line([[xx,yy,z],[xx-side*.45,yy,z],[cx,cy,z],[cx,cy,cz]],.024,steel);
      });
      P.collar(S,x,y,z+.545,'z',.324,L,true,k,0);
      box(x-.31,y,z+.545,.14,.188,.201,black);
      line([[x-.36,y,z+.545],[x-.36,y+.47,z+.545],[x,y+.47,z+.545],[x,y+.515,z]],.013,grey);
      var target=instrumentFace(cx,cy,cz,-1,191,199,C.cdu);
      var reading=station('heat',[cx,cy,cz-.088],1.12,-1,[target],{display:191,water:true});
      reading.p=[cx,cy+.257,cz-.084];reading.cam.fov=1.224;reading.cam.pit=.074;
    }
    function evaporators(info){
      var a=info.an;
      if(a.hx==null||a.ch.length)return;
      var pumps=a.pm.filter(function(p){return p[2]==='pump';});
      if(!pumps.length)return;
      // Air-cooled chillers still have a water side. Connect every evaporator to
      // the pump skid and return header without a fictitious condenser tower.
      var machines=info.roof.items.concat(info.east.items).filter(function(u){return u.k==='achill';});
      layer('pipes','span');
      machines.forEach(function(q,i){
        var pump=pumps[i%pumps.length],px=pump[0]+1.25,pz=pump[1]+.45,az=q.z+q.d+.215,hy=q.y+.581;
        var ax=a.hx+2.01,ay=a.yS-.44,zz=info.m.z+X.BW*.5;
        var cold=[[q.x+.46,hy,q.z+q.d-.08],[q.x+.46,hy,az],[ax,hy,az],[ax,ay,az],[ax,ay,pz],
          [px-.62,ay,pz],[px-.62,.81,pz],[px,.81,pz],[px,a.yS,pz],[a.hx,a.yS,pz],[a.hx,a.yS,zz]];
        var warm=[[a.hx+.9,a.yR,zz],[a.hx+.9,a.yR,az+.26],[ax+.52,a.yR,az+.26],[ax+.52,hy+.4,az+.26],
          [q.x+1.03,hy+.4,az+.26],[q.x+1.03,hy+.4,q.z+q.d-.08]];
        line(cold,.097,C.pipeS,'chw');line(warm,.097,C.pipeR,'chw');
        S.services.evaporators.push({b:S.mod,inlet:warm,outlet:cold});
      });
    }
    function equipment(info){
      var a=info.an,havePlant=a.x0!=null,hub=havePlant?a.x0:info.m.x+X.BL+1,front=info.m.z+1.47;
      var layerName=havePlant?'int':'site',base=havePlant?.15:.03;
      // Re-enclose the central plant for inspections inside this room. Cladding opens
      // again on exit, keeping the rest of the building visible in overview.
      if(havePlant){
        layer('bldg','plantRoom');
        var mid=(a.x0+a.x1)/2,zt=info.m.z,H=pl.CUPH,W=a.x1-a.x0;
        box(mid,.067,zt+X.BW*.5,W,.134,X.BW,C.slab,M.conc);
        for(var brace=zt+2.79;brace<zt+X.BW;brace+=4.5){
          box(a.x0+1.26,a.yS-.362,brace,1.925,.065,.091,steel);
          box(a.x0+1.7,a.yS-.073,brace,.072,.574,.079,steel);
          [a.x0+.366,a.x0+2.167].forEach(function(post){
            box(post,H-.989,brace,.033,1.96,.033,steel);
          });
        }
        box(mid,H/2,zt-.096,W,H,.113,C.wall,M.wall);
        box(mid,H/2,zt+X.BW-.11,W,H,.17,C.wall,M.wall);
        [a.x0,a.x1].forEach(function(edge){
          box(edge,H/2,zt+X.BW*.5,.124,H,X.BW,C.wall,M.block);
          box(edge,.213,zt+X.BW*.5,.229,.14,X.BW,grey);
          for(var z=zt+3.6;z<zt+X.BW;z+=6)box(edge,H*.5,z,.331,H,.352,steel);
        });
        S.rect('y',H-.08,a.x0,zt,a.x1,zt+X.BW,style(C.slab,M.tiles));
        for(var iz=zt+2.27;iz<zt+X.BW;iz+=4.5){
          S.rect('y',H-.115,mid-1.3,iz,mid+1.3,iz+.21,style(white,M.glow));
        }
      }
      // Cooling services take power at their own outgoing circuits. F reads
      // electrical energy, G the heat removed. A separate service record tracks mass.
      layer('lv',layerName);
      var x=hub+1.42, y=base+1.38;
      if(!havePlant)box(x+1,.03,front,3.95,.06,2.6,C.slab,M.conc);
      box(x,base+.083,front,.986,.166,.714,grey);
      box(x,base+1.149,front,.965,1.97,.684,white);
      box(x,base+1.14,front-.353,.898,1.89,.032,steel);
      box(x,base+.57,front-.383,.776,.507,.041,grey,M.grille);
      box(x+.365,y,front-.434,.043,.375,.088,black);
      plate(x,base+1.906,front-.372,.226,.172,100,-1);
      var d=instrumentFace(x,y,front-.411,-1,182,194,blue);
      var mcc=station('cool',[x,y-.055,front-.51],.905,-1,[d],{display:182});
      mcc.p=[x,y+.249,front-.496];mcc.cam.fov=1.302;
      var board=info.fl.map(function(fl){return fl.eA.LV[0];}).find(Boolean);
      if(board){
        var lead=[board,[board[0],3.04,board[2]],[x,3.04,board[2]],[x,3.04,front],[x,base+2.13,front]];
        line(lead,.037,C.busA,'txlv','span');
      }
      if(havePlant){
        var loads=a.pm.map(function(q){return [q[0]+.39,.81,q[1]+.45];});
        a.ch.forEach(function(q){loads.push([q[0]+pl.chL-.6,1.96,q[1]-.23]);});
        loads.forEach(function(end,i){
          var path=[[x+.24,base+2.13,front],[x+.24,3.28,front],[end[0],3.28,front],[end[0],3.28,end[2]],end];
          line(path,.017,C.busB,'txlv','int');
        });
      }
      if(me.chN||me.cracN){
        layer(me.chN?'chiller':'crah',layerName);
        // Service cart with scale, recovered cylinder, valve guard and log.
        var bx=hub+2.981,by=base+.186,bz=front-.27;
        box(bx,by,bz,1.052,.128,.562,grey);
        for(var side=-1;side<=1;side+=2){
          S.cylH('z',bz-.203,bz-.111,bx+side*.412,base+.079,.078,style(black));
          box(bx+side*.471,by+.515,bz+.226,.045,1.064,.041,steel);
        }
        box(bx,by+1.014,bz+.226,.96,.042,.042,steel);
        box(bx+.19,by+.106,bz,.52,.096,.453,black);
        var v=bx+.19,h=by+.15;
        P.turn(S,v,h,bz,'y',[[0,.149],[.03,.171],[.607,.171],[.682,.154],[.714,.092],[.725,.045]],style(C.pipeC),20);
        S.cyl(v,h+.186,bz,.174,.142,style(white));
        S.cyl(v,h+.718,bz,.031,.105,style(amber));
        P.hoop(S,v,h+.808,bz,'y',.083,.012,style(amber));
        plate(v,h+.256,bz-.176,.126,.082,193,-1);
        box(bx-.241,by+.466,bz,.041,.863,.04,steel);
        box(bx-.235,by+.74,bz-.075,.365,.252,.091,grey);
        plate(bx-.235,by+.74,bz-.124,.315,.223,193,-1);
        line([[bx-.235,by+.74,bz],[bx-.235,by+.089,bz],[bx+.11,by+.089,bz]],.012,black);
        box(bx-.226,by+.34,bz-.027,.34,.281,.045,white);
        plate(bx-.226,by+.34,bz-.052,.301,.243,171,-1);
        var scale=station('refr',[bx,by+.574,bz-.157],.928,-1,[[bx-.235,by+.74,bz-.127]],{display:193});
        scale.p=[bx-.23,by+.881,bz-.124];scale.cam.fov=1.28;
      }
      if(a.hx!=null){
        thermal(info);evaporators(info);
      }else{
        // Air-side calorimetry needs mass flow and enthalpy on both air paths.
        layer('crah',layerName);
        var xx=hub+4.12;
        box(xx,base+.98,front,.741,1.954,.451,steel,M.louvre);
        var sensor=instrumentFace(xx,y,front-.273,-1,191,199,blue);
        station('heat',[xx,y,front-.412],1.084,-1,[sensor],{display:191,water:false});
        var unit=info.fl[0].halls.flatMap(function(h){return h.units;})[0];
        if(unit){
          for(var i=0;i<2;i++){
            var pt=[unit[0],unit[1]+(i?.536:-.317),unit[2]+.176];
            box(pt[0],pt[1],pt[2],.125,.088,.09,i?purge:blue);
            line([pt,[pt[0],3.34+i*.07,pt[2]],[xx,3.34+i*.07,pt[2]],[xx,3.34+i*.07,front],[xx,y,front]],.011,grey,'mon','span');
          }
        }
      }
    }
    // Boundary intake and optional qualified reuse are distinct meters. Underground routes
    // are drawn just above grade only when inspecting water infrastructure.
    var sx=site.fx1-8.2,sz=Math.min(X.M0.m.z+X.BW*.65,(site.fz0+site.fz1)*.5-11),tier=X.R.p.tier,service=[],under=.132;
    function boundary(z,outbound){
      S.mod=-1;layer(outbound?'wtreat':'makeup');
      var n=outbound||tier<3?1:2, screens=[], branch, c=outbound?C.cdu:blue;
      box(sx,.076,z,3.6,.152,1.54,C.pave,M.conc);
      [-1,1].forEach(function(side){
        box(sx+side*1.39,.55,z-.47,.105,.96,.105,grey);
        box(sx+side*1.39,.206,z-.47,.3,.073,.29,steel);
      });
      box(sx,.98,z-.446,2.94,1.58,.087,white,M.clad);
      for(var row=0;row<n;row++){
        var y=.53+.74*row;
        branch=totaliser(sx,y,z,c,190,'mkp',!outbound);screens.push(branch.screen);
        var dir=outbound?1:-1;
        line([[sx-dir*1.23,under,z],[sx-dir*1.23,y,z],branch.inlet],.074,c,'mkp');
        line([branch.outlet,[sx+dir*1.23,y,z],[sx+dir*1.23,under,z]],.074,c,'mkp');
        plate(sx-.463,y+.32,z-.395,.106,.106,160+row);
        if(!outbound)service.push(branch);
      }
      // Utility connection runs through a boundary sleeve. The other end serves the buildings.
      var edge=[[sx+1.23,under,z],[site.fx1,under,z]];
      if(!outbound)edge.reverse();line(edge,.071,c,'mkp','utilityMain');
      plate(sx+.86,1.6,z-.396,.48,.15,outbound?151:150);
      station(outbound?'reuse':'water',[sx,n===2?1.056:.756,z+.118],2.02,1,screens);
      return [sx-1.23,under,z];
    }
    var inlet=boundary(sz,false), reuse=+X.p.waterReuse>0?boundary(sz+5.2,true):null;
    if(reuse){
      // Treated effluent is qualified upstream of the export point. The acceptance
      // criteria and actual source remain project inputs.
      box(sx-2.44,1.12,reuse[2],1.56,2.24,1.05,white,M.cubicle);
      line([[sx-1.69,.65,reuse[2]],[sx-1.23,.65,reuse[2]],reuse],.071,C.cdu,'mkp');
      plate(sx-2.44,1.46,reuse[2]+.531,.74,.22,151);
    }
    S.services={evaporators:[],intake:service,branches:[],reuse:reuse};
    X.MODS.forEach(function(info,b){
      S.mod=b;layer('makeup');
      var mx=info.m.x+X.BL+pl.cupW, mz=info.m.z, tap=[mx+.61,under,mz+X.BW*.71];
      var feed=[inlet,[inlet[0],under,tap[2]],tap];
      line(feed,.062,blue,'mkp','utilityMain');
      var take=[tap,[tap[0],.95,tap[2]],[mx-.14,.95,tap[2]]];
      line(take,.048,blue,'mkp');
      box(mx+.07,.938,tap[2],.213,.44,.46,steel);
      box(mx+.17,.95,tap[2],.038,.316,.298,black);
      var svc={b:b,source:inlet,feed:feed,service:take,branches:[]};
      S.services.branches.push(svc);
      var wet=info.roof.items.concat(info.east.items).filter(function(item){return item.k==='tower'||item.k==='iec';});
      var mk=info.east.mkp;
      // Only an evaporative plant has a normal make-up and purge pair.
      if(wet.length){
        var x=mk?mk[0]:mx+2.21,z=mk?mk[1]+8.16:mz+X.BW*.34;
        layer('wtreat');box(x,.07,z,3.18,.14,1.09,C.slab,M.conc);
        if(!mk)box(x,1.02,z-.68,3.03,2.04,.67,C.fanwall,M.cubicle);
        var fill=totaliser(x,1.263,z,blue,190,'mkp',true);
        var bleed=totaliser(x,.55,z,purge,190,'mkp',false);
        plate(x+.475,1.65,z-.21,.52,.129,197);
        plate(x+.475,.902,z-.21,.52,.129,198);
        line([tap,[x+1.27,under,tap[2]],[x+1.27,under,z]],.061,blue,'mkp','utilityMain');
        line([[x+1.27,under,z],[x+1.27,1.263,z],fill.inlet],.068,blue,'mkp');
        var dest=mk?[x,2.83,mk[1]+3.4]:[x,1.74,z-.64];
        var stage=[fill.outlet,[x-1.23,1.263,z],[x-1.23,1.263,z-.61],[x-1.23,2.83,z-.61],[x-1.23,2.83,dest[2]],dest];
        line(stage,.068,blue,'mkp');
        var delivery=mk?[x,3.8,mk[1]]:dest;
        if(mk)line([dest,[x,2.83,mk[1]],delivery],.064,blue,'mkp');
        var drop=[x-1.38,.55,z];
        line([drop,bleed.inlet],.069,purge,'mkp');
        var out=[x+1.45,under,z+.33];
        line([bleed.outlet,[x+1.45,.55,z],[x+1.45,.55,z+.33],out],.065,purge,'mkp');
        box(out[0],.14,out[2],.39,.12,.39,grey,M.grille);
        wet.forEach(function(u){
          var high=u.y+.82, side=u.x+u.w-.13, basin=u.z+u.d*.53;
          var supply=[delivery,[x,delivery[1],delivery[2]-.62],[x,high,delivery[2]-.62],[side,high,delivery[2]-.62],[side,high,basin]];
          var drain=[[side-.37,u.y+.39,basin],[side-.37,u.y+.39,z-.52],[drop[0],u.y+.39,z-.52],[drop[0],.55,z-.52],drop];
          // All individual wet cells have a connection to the common header and to the drain.
          line(supply,.049,blue,'mkp','span');line(drain,.042,purge,'mkp','span');
          svc.branches.push({inlet:fill,discharge:bleed,supply:supply,drain:drain});
        });
        station('makeup',[x,1.09,z+.115],2.015,1,[fill.screen,bleed.screen],{wet:true}).p=[x,1.724,z+.117];
      }else if(me.dcN){
        // Isolated fill connection for dry cooling. Only a servicing or leakage event consumes water here.
        layer('makeup');
        var x=mx+1.59,z=mz+X.BW*.49;
        box(x,.078,z,2.92,.156,1.1,C.slab,M.conc);
        box(x,.87,z-.31,2.77,1.61,.22,white,M.clad);
        var fill=totaliser(x,.762,z,blue,190,null,true);
        line([tap,[x+1.13,under,tap[2]],[x+1.13,under,z]],.057,blue,null,'utilityMain');
        line([[x+1.13,under,z],[x+1.13,.762,z],fill.inlet],.059,blue);
        line([fill.outlet,[x-1.16,.762,z],[x-1.16,.762,z-.28]],.059,steel);
        plate(x+.49,1.33,z-.19,.59,.16,197);
        station('makeup',[x,.93,z+.116],1.83,1,[fill.screen],{wet:false});
      }
      equipment(info);
    });
    S.mod=old;
  }
  g.DC3DUtilities={build:build};
})(window);
