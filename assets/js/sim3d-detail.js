/* Physical connections, equipment details and camera targets for the live design. Metres, Y up. */
(function(g){
  'use strict';
  var GE=g.DC3DGeo, C=GE.C, M=GE.M, rgb=GE.rgb, EQ=GE.EQ;
  var ink=rgb('#203042'), steel=rgb('#83959E'), zinc=rgb('#C3CFD4'), amber=rgb('#F3AB29'), green=rgb('#1CDCA8'), red=rgb('#CE3331');
  function build(X) {
    var S=X.S, st=X.site, G=X.G, FC=X.FC, sub=X.sub, GR=X.GR, H=X.H, floor=0, stops=S.stops=[];
    var configured=(g.DCDB.platforms||[]).find(function(p){return p.id===X.p.hdPlat;});
    var rearDoor=configured&&configured.cool==='RDHX';
    function stop(id,p,d,yaw,pit,cut,angle) {
      stops.push({id:id,mod:S.mod,f:cut==null?-1:cut,t:p,d:d,yaw:yaw,pit:pit,fov:angle?angle*Math.PI/180:undefined});
    }
    function material(c,k,m,L) {return {c:c,k:k,m:m||0,L:L||'int',f:floor,seg:8,fg:GE.NOEDGE};}
    function box(x,y,z,w,h,d,c,k,m,L){S.box(x,y,z,x+w,y+h,z+d,material(c,k,m,L));}
    function run(points,k,color,group,r,layer) {
      var opt=material(color,k,M.steel,layer);
      opt.seg=5;
      S.pipe(points,r*.74,opt);
      if(group) S.flow(GR(group),points,r,color,opt);
    }
    function tag(group,p,en,zh,layer){S.tag(GR(group),p,[en,zh],{L:layer||'int',f:floor});}
    function gauge(x,y,z,k) {
      S.cyl(x,y-.24,z,.026,.23,material(steel,k));
      S.cylH('z',z-.04,z+.04,x,y,.115,material(ink,k));
      S.disc(x,y,z+.045,.095,'z',material(zinc,k));
      run([[x,y,z+.052],[x+.04,y+.05,z+.052]],k,red,null,.014);
    }
    S.mod=-1;
    // Substation instrument transformers, flanged compartments, drives and local protection controls.
    if(sub.detailed) (sub.stops||[]).forEach(function(s){stop(s[0],s[1],s[2],s[3],s[4],null,s[5]);});
    else if(sub.gis) {
      var n=sub.circ+sub.txs.length+1, gx=sub.gxa;
      for(var i=0;i<n;i++) {
        var z=sub.sz0+8+i*(sub.gisL-4)/n;
        [0,1,2,3,4].forEach(function(j){
          S.cylH('x',gx+6.9+j*.69,gx+7.02+j*.69,z,2.6,j===2 ? .46:.34,material(j===2?amber:steel,'sub',M.steel));
        });
        [1.1,2.1,3.4].forEach(function(y){ S.cyl(gx+6.2,y,z,.62,.1,material(steel,'sub',M.steel)); });
        box(gx+6,.1,z-.23,.4,4.8,.46,zinc,'sub',M.steel);
        box(gx+9.6,1.4,z-.21,.42,1.2,.42,zinc,'sub',M.steel);
        box(gx+9.47,1.1,z-.34,.7,.6,.68,ink,'sub',M.cubicle);
        box(gx+8.08,1.39,z-.19,.6,.44,.035,C.screen,'sub',M.screen);
        for(var j=0;j<3;j++)box(gx+8.1+j*.18,1.1,z-.19,.09,.09,.04,j?green:amber,'sub',M.glow);
        run([[gx+8.3,.35,z-.7],[gx+8.3,.23,z],[gx+6.2,.23,z]],'sub',ink,null,.065);
        if(!i) {
          stop('gis',[gx+7,2.5,z],15,2.69,.48);
          tag('pln',[gx+6.2,3.7,z],'Breaker • protected bay','断路器 • 保护间隔');
          tag('pln',[gx+8.4,2.96,z],'CT • metering & protection','电流互感器 • 计量与保护');
          tag('pln',[gx+4,5.25,z],'HV busbars','高压母线');
        }
      }
      if(sub.txs[0]) {
        var t=sub.txs[0];
        stop('grid',[t[0]-5,3,t[2]],31,.67,.53);
      }
    } else stop('grid',[sub.kx0+3,1.8,sub.kz0+4],20,.56,.65);
    stop('mv',[sub.mvx0+sub.mvW*.47,1.45,sub.mvz0+6],5.06,3.018,.067,null,66);
    // Pump suction, discharge, gauges, isolation handwheels and the duty flow.
    var x=X.fp.fpx,z=X.fp.fpz;
    stop('pump',[x+5,1.45,z+4],19,.26,.64);
    [1.6,4.6,7.6].forEach(function(dx,i){
      var px=x+dx;
      run([[px,.9,z+1.2],[px,.9,z+3.6]],'fire',red,null,.16);
      gauge(px,1.18,z+2,'fire');
      S.cyl(px,1.7,z+3.6,.21,.33,material(red,'fire',M.steel));
      S.cylH('z',z+3.6,z+4,px,1.86,.04,material(steel,'fire'));
      S.disc(px,1.86,z+4,.18,'z',material(amber,'fire'));
    });
    run([[x+11.3,.9,z+4.5],[x+10,.9,z+4.5],[x+10,.9,z+1.2],[x+1.6,.9,z+1.2],[x+1.6,.9,z+3.6],[x+1.6,2.6,z+3.6],[x+1.6,2.6,z+5.6],X.fp.out],'fire',FC.fire,'fireW',.235);
    tag('fireW',[x+1.6,3.2,z+3.6],'Electric duty pump','电动主泵');
    tag('fireW',[x+4.6,2,z+3.6],'Diesel standby','柴油备用泵');
    tag('fireW',[x+7.6,1.6,z+3.6],'Jockey pump','稳压泵');
    // Recessed service frontage, clerestory fins, column joints, striped dock aprons.
    X.MODS.forEach(function(info,bi){
      var m=info.m,x=m.x,z=m.z+X.BW, right=x+X.BL, y=X.BH;
      S.mod=bi; floor=0;
      stop('front',[x+X.BL*.55,y*.4,z-X.BW*.27],Math.max(72,X.BL*1.26,X.BW*1.68),.63,.38);
      for(var a=x+1;a<right-1;a+=3.75) {
        box(a,0,z+.14,.16,y,.47,steel,'bldg',M.steel,'ext');
        box(a,0,m.z-.46,.15,y,.28,zinc,'bldg',M.steel,'ext');
      }
      for(var h=m.z+1;h<z-8;h+=4) {
        box(right+.02,.9,h,.14,y-1.6,3.82,(Math.round((h-m.z-1)/4)%4===0?ink:steel),'bldg',M.clad,'ext');
        box(right+.19,1.1,h+.16,.08,y-2.1,.14,zinc,'bldg',M.steel,'ext');
      }
      [x+.4,right-X.CORE+.15].forEach(function(u){
        box(u,.85,z+.3,X.CORE-.6,y-.85,.42,ink,'bldg',M.clad,'ext');
        for(var i=0;i<5;i++)box(u+.45+i*.72,1,z+.73,.21,y-1.2,.32,i===0?amber:steel,'bldg',M.steel,'ext');
      });
      if(!bi){
        var walkway=X.ofc[3]+1;
        box(X.ofc[2],.009,z+.3,right-X.ofc[2]+2,.036,walkway-z,C.pave,'road',M.pave,'site');
        box(right-4,.01,walkway,6,.036,Math.max(.1,st.rz1-walkway),C.pave,'road',M.pave,'site');
        for(var b=0;b<5;b++){
          var tx=X.ofc[2]+1.3+b*2.6;
          if(tx>=right-X.CORE-11)break;
          box(tx,.05,z+6,2.2,.33,2.25,steel,'site',M.conc,'site');
          S.blob(tx+1.1,1,z+7,1.1,.8,material(C.leaf[b%C.leaf.length],'tree',M.leaf,'site'));
        }
      }
      var dock=right-X.CORE-9;
      if(!bi && dock>X.ofc[2]+3){
        box(dock-1,.01,z+.04,11,.045,Math.min(16,st.rz1-z),C.pave,'road',M.pave,'site');
        for(var i=0;i<3;i++){
          var dx=dock-.34+i*4.6;
          S.cyl(dx,0,z+.8,.14,1.15,material(amber,'bldg',M.steel,'site'));
          S.cyl(dx,.64,z+.8,.15,.23,material(ink,'bldg',M.steel,'site'));
          box(dx,.059,z+1,.13,.014,11,amber,'road',M.mark,'site');
        }
      }
      if(info.yard.tx.length)stop('tx',[info.yard.tx[0][0]+1,1.8,info.yard.tx[0][1]],18,-2.35,.67);
      if(info.yard.gen.length)stop('gen',[info.yard.gen[0].x,2,info.yard.gen[0].z],26,.7,.55);
      var plant=info.roof.items.concat(info.east.items);
      var outdoor=plant.find(function(p){return p.k==='tower'||p.k==='dry'||p.k==='achill'||p.k==='cond'||p.k==='iec';});
      if(outdoor)stop('reject',[outdoor.x+outdoor.w/2,outdoor.y+2,outdoor.z+outdoor.d/2],28,.49,.62);
      if(info.waterPlant){
        var inlet=info.waterPlant.units[0][0],wp=info.waterPlant.pump;
        stop('drybank',[inlet[0]+2.44,inlet[1]+.78,inlet[2]+.27],7.12,-.84,.727,null,51);
        stop('waterPump',[wp[0],wp[1]+.26,wp[2]],2.58,-.09,.143,null,58);
      }
      var pumps=info.an.pm.filter(function(p){return p[2]==='pump';});
      if(pumps.length)stop('pumps',[pumps[0][0]+.9,1,pumps[0][1]+1],13,.65,.54);
      info.an.ch.forEach(function(q,i){
        var cx=q[0]+X.pl.chL/2, cz=q[1]+X.pl.chW*.28, ax=info.an.hx, ay=info.an.yS;
        if(!i)stop('chiller',[cx,1.65,cz+.6],16,.74,.58);
        if(ax==null)return;
        var a=[[cx-1,.9,cz],[cx-1,ay,cz],[ax,ay,cz],[ax,ay,m.z+X.BW/2]];
        if(pumps.length){
          var pump=pumps[i%pumps.length], px=pump[0]+1.25, pz=pump[1]+.45;
          a=[[cx-1,.9,cz],[cx-1,ay,cz],[px-.62,ay,cz],[px-.62,ay,pz],[px-.62,.81,pz],[px,.81,pz],
            [px,ay+.26,pz],[ax,ay+.26,pz],[ax,ay,pz],[ax,ay,m.z+X.BW/2]];
          gauge(px,1.68,pz+.16,'pump');
        }
        var b=[[ax+.9,ay+.6,m.z+X.BW/2],[ax+.9,ay+.6,cz],[cx+1,ay+.6,cz],[cx+1,.9,cz]];
        run(a,'chiller',FC.chws,'chw',.125);run(b,'chiller',FC.chwr,'chw',.125);
        gauge(cx-1,1.76,cz+.2,'chiller');
        gauge(cx+1,1.76,cz+.2,'chiller');
      });
      info.fl.forEach(function(fl,f){
        floor=f;
        var y=fl.yF, zS=fl.zS, e=fl.eA, core=x+X.CORE+.6;
        stop('floor',[x+X.BL*.5,y+1.55,m.z+X.BW*.5],Math.max(X.BL*.98,X.BW*1.96)+8,.095,1.27,f);
        var soffit=(f+1)*H-.3;
        // Close the air volume above the partition in eye-level section views.
        box(x+X.CORE,y+3.12,fl.zS-.105,X.BL-2*X.CORE,soffit-y-3.12,.21,zinc,'slab',M.wall,'hallLid');
        box(x+X.CORE,y+3.12,fl.zN-.1,X.BL-2*X.CORE,soffit-y-3.12,.19,zinc,'slab',M.wall,'hallLid');
        [x+X.CORE,right-X.CORE].forEach(function(end){
          box(end-.09,y,fl.zN,.18,soffit-y,fl.zS-fl.zN,zinc,'slab',M.wall,'hallLid');
        });
        // Fan discharge low, return openings high. Do not draw an unbroken partition through either stream.
        if(G.unit!=='fanwall')box(x+X.CORE,y+3.12,fl.zG-.1,X.BL-2*X.CORE,soffit-y-3.12,.17,zinc,'slab',M.wall,'hallLid');
        S.rect('y',soffit,x,m.z,right,z,material(rgb('#BEC7D0'),'slab',M.tiles,'hallLid'));
        // A narrow service corridor separates the racks from the exterior wall and risers.
        [x+X.CORE-.1,right-X.CORE].forEach(function(xw){
          box(xw,y,fl.zG,.1,3.18,fl.zH-fl.zG,C.partW,'slab',M.block);
          for(var z0=fl.zG+.25;z0<fl.zH;z0+=4.2)box(xw-.05,y,z0,.2,3.25,.16,steel,'slab',M.steel);
          box(xw-.04,y+.05,fl.zG,.18,.15,fl.zH-fl.zG,ink,'slab');
        });
        if(e.ups)stop('ups',[(e.ups[0]+e.ups[1])*.5,y+1.25,e.ups[2]],13,2.85,.55,f);
        for(var a=x+X.CORE+.6;a<right-X.CORE-2;a+=3.75)box(a,y+3.1,z+.14,3.6,.14,.75,ink,'bldg',M.steel,'ext');
        // Supervised riser and pre-action trim, separate from the smoke sample line.
        var rz=zS+.9;
        run([[core,y+1.28,rz],[core+.9,y+1.28,rz],[core+.9,(f+1)*H-.55,rz]],'sprk',red,null,.105);
        S.cyl(core+.9,y+1.76,rz,.185,.36,material(red,'sprk'));
        gauge(core+.9,y+2.32,rz+.08,'sprk');
        box(core+1.5,y+1,rz,.55,.68,.23,ink,'fap',M.cubicle);
        box(core+1.58,y+1.28,rz+.24,.37,.21,.02,green,'fap',M.screen);
        stop('valve',[core+1,y+1.8,rz],10,.67,.51,f);
        if(!f) {
          var er=fl.net.er[0];
          stop('mmr',[er[0],1.7,er[2]],11,.45,1.04,0);
          fl.net.er.forEach(function(p){
            for(var i=0;i<8;i++) {
              var y1=1+i*.13, x1=p[0]-.3+i*.055;
              run([[x1,y1,p[2]+.51],[x1,y1,p[2]+.72],[p[0]+.36,y1-.09,p[2]+.91],[p[0]+.36,y1-.09,z-.93]],'fibre',i%2?amber:FC.data,null,.021);
            }
          });
        }
        fl.halls.forEach(function(hi,ix){
          var pd=hi.pods[0], pz=pd.za, px=pd.px, cy=hi.yC-.25;
          if(!ix){
            stop('hall',[px+2,y+1.6,pz+2],17,-2.5,.46,f);
            stop('aisle',[px-G.COLD*.48,y+1.25,pz+3.1],4.42,-3.08,.104,f,59);
            var fan=G.unit==='fanwall',near=hi.units[0],mid=(pd.xh0+pd.xh1)*.5;
            stop('hotAisle',[mid-.174,y+1.16,pz+3.08],2.81,3.01,.084,f,68);
            stop('airReturn',[mid,hi.yC-.66,pz+.64],4.65,.294,.141,f,56);
            if(fan&&near)stop('supply',[near[0]+1.15,y+1.42,hi.hz0+.55],5.32,1.43,.145,f,64);
            else stop('supply',[px-G.COLD*.53,y+1,pz+2.27],3.43,3.12,.32,f,61);
            var check=hi.pods[1]||pd;
            var cx=check.px-G.COLD*.54, cz=check.za+Math.min(Math.max(1.45,check.zA-check.za-.8),4.6);
            stop('inspection',[cx,y+.94,cz],4.19,-3.07,.085,f);
            (S.staff||(S.staff=[])).push({type:'inspector',pts:[[cx,y+.016,cz],[cx,y+.016,cz]],mode:'still',spd:0,
              col:rgb('#DD711F'),L:'int',f:f,yaw:2.48});
            stop('ports',[px+.5,y+X.rh+.58,pz+.7],8,-2.46,.44,f);
            stop('heads',[px,cy-.65,pz+1],10,.75,.38,f);
            stop('switch',[hi.hx0+1,y+1.6,hi.hz1-1-G.PER],10,-2.6,.55,f);
          }
          hi.pods.forEach(function(pd,idx){
            var xh=pd.px-G.COLD/2+.45, end=Math.max(pd.zA,pd.zB), zz=hi.hz1-1;
            run([[xh,cy,zz],[xh,cy,pd.za]],'sprk',FC.fire,'fireW',.058);
            run([[xh-.9,cy+.05,hi.hz1-.62],[xh-.9,cy+.05,pd.za],[xh-.9,cy+.05,pd.za-.8]],'vesda',C.vesda,null,.034);
            for(var k=pd.za;k<end;k+=3) {
              S.cyl(xh,cy-.105,k,.033,.11,material(amber,'sprk'));
              S.cyl(xh,cy-.14,k,.087,.036,material(steel,'sprk'));
              S.cyl(xh-.9,cy-.01,k,.058,.08,material(red,'vesda'));
            }
            if(!idx){
              tag('air',[pd.px-.9,y+.8,pd.za+2],'Cold aisle • server intake','冷通道 • 服务器进风');
              tag('returnAir',[pd.px+X.rd+.6,y+2.6,pd.za+2],'Hot air return ↑','热风回流 ↑');
              tag('fireW',[xh,cy+.32,pd.za],'Heat-operated sprinkler','感温喷头');
              tag('vesda',[xh-.9,cy+.57,pd.za+2],'Smoke sampling • air only','感烟采样 • 仅空气');
            }
          });
          if(G.air==='IEC'){
            var units=plant.filter(function(p){return p.k==='iec';}), unit=units[ix%units.length];
            if(unit){
              var ductX=(hi.hx0+hi.hx1)/2, dy=hi.yC-.97, dz=hi.hz1-.85;
              [0,1].forEach(function(side){
                var sx=unit.x+unit.w*(side ? .7:.3), sy=unit.y+1.25, sz=unit.z+unit.d/2;
                var route=[[sx,sy,sz],[sx,sy,dz],[ductX+side,sy,dz],[ductX+side,dy,dz]];
                if(side)route.reverse();
                // Rectangular duct sections and directional waves are separate.
                for(var r=1;r<route.length;r++){
                  var a=route[r-1],b=route[r],skin=material(zinc,'crah',M.clad,'span');skin.a=.29;
                  S.box(Math.min(a[0],b[0])-.33,Math.min(a[1],b[1])-.26,Math.min(a[2],b[2])-.33,
                     Math.max(a[0],b[0])+.33,Math.max(a[1],b[1])+.26,Math.max(a[2],b[2])+.33,skin);
                }
                var tint=side?X.AIRH:X.AIRC;
                S.emitter({type:'wind',gr:GR(side?'returnAir':'air'),L:'span',f:f,paths:[{pts:route}],size:1.1,
                  per:13,spd:1.64,c0:tint,c1:tint,duct:true});
              });
              tag('air',[ductX,dy+.6,dz],'IEC • separated air streams','间接蒸发冷却 • 气流隔离');
            }
          }
          if(G.unit==='fanwall'&&hi.units.length){
            var sill=hi.yC-1.02,beam=y+Math.min(3.6,H-1.6);
            if(sill>beam)box(hi.hx0,beam,hi.hz0-.3,hi.hx1-hi.hx0,sill-beam,.19,zinc,'crah',M.clad);
            // Exposed framing around the high-level return slot into the coil gallery.
            box(hi.hx0,hi.yC+.115,hi.hz0-.3,hi.hx1-hi.hx0,soffit-hi.yC-.115,.19,zinc,'crah',M.clad,'hallLid');
            box(hi.hx0,sill-.069,hi.hz0-.34,hi.hx1-hi.hx0,.069,.35,steel,'crah',M.steel);
            for(var post=hi.hx0+.1;post<hi.hx1-.1;post+=3.3)box(post,sill,hi.hz0-.28,.076,1.14,.13,steel,'crah',M.steel);
            if(!ix){
              tag('returnAir',[hi.units[0][0]+1,hi.yC-.17,hi.hz0+.1],'Return to coil gallery','回风至盘管间');
              tag('air',[hi.units[0][0]+.22,y+2.66,hi.hz0+.17],'Fan discharge','风机送风口');
            }
          }
          hi.units.forEach(function(u,ui) {
            if(!ix && !ui)stop('coil',[u[0],u[1],u[2]],7.6,2.93,.77,f);
            if(G.air==='WCCH'||G.air==='ACCH'){
              var wall=G.unit==='fanwall', zz=wall?u[2]-1.2:u[2]+.4;
              var width=wall?1.84:.84;
              var coil=[[u[0],u[1],zz]], face=wall?u[2]-1.38:u[2]-.065;
              for(var n=0;n<6;n++){
                var yy=u[1]-.53+.21*n, sign=n%2?-1:1;
                coil.push([u[0]-sign*width*.5,yy,face],[u[0]+sign*width*.5,yy,face]);
              }
              coil.push([u[0]+.35,u[1]+.3,zz]);
              run(coil.slice(0,7),'crah',FC.chws,'chw',.036);
              run(coil.slice(6),'crah',FC.chwr,'chw',.036);
              if(!ui){
                var cp=X.me.cp||{}, supply=+cp.chws||14, ret=supply+(+cp.chwDT||8);
                tag('chw',[u[0],u[1]+1.14,face],'Water IN '+supply+' °C → OUT '+ret+' °C','进水 '+supply+' °C → 出水 '+ret+' °C');
              }
            }
            if(G.air==='DX') {
              var cond=plant.filter(function(it){return it.k==='cond';});
              var c=cond[ui%cond.length];
              if(!c)return;
              var A=[c.x+c.w/2,c.y+.7,c.z+c.d/2], B=[u[0],u[1],u[2]];
              run([B,[B[0],B[1],hi.hz1],[B[0],A[1],hi.hz1],[A[0],A[1],hi.hz1],A],'crah',FC.chwr,'refr',.09,'span');
              run([A,[A[0],A[1]+.4,hi.hz1+.35],[B[0]+.35,A[1]+.4,hi.hz1+.35],[B[0]+.35,B[1],hi.hz1+.35],B],'crah',FC.chws,'refr',.075,'span');
            }
          });
          hi.cdus.forEach(function(q,i){
            var cx=q[0],cy=q[1],cz=q[2],z0=hi.hz1-G.PER-.4, top=(f+1)*H-1.2;
            if(!i)stop('exchange',[cx,cy-1.03,cz-.37],5.56,3.13,.11,f);
            g.DC3DCooling.unit(X,q,f,z0,top,i===0,!ix&&!i);
          });
          if(X.liq||rearDoor){
            (info.hydronics||g.DCHydronics.start(X,info)).distribute(hi,rearDoor&&!X.liq);
            if(hi.rackView&&!stops.some(function(q){return q.id==='manifold'&&q.mod===S.mod&&q.f===f;}))
              stop('manifold',hi.rackView,1.82,2.34,.41,f,57);
            if(hi.cdus.length&&!stops.some(function(q){return q.id==='distribution'&&q.mod===S.mod&&q.f===f;}))
              stop('distribution',[hi.cdus[0][0]+2.47,hi.y+3.51,hi.cdus[0][2]-1.48],6.38,-2.68,.355,f,67);
          }
        });
      });
    });
    X.ROOMS.forEach(function(r){
      var b=r.box;S.mod=r.m;floor=r.f;
      stop(r.type,[(b[0]+b[3])/2,b[1]+1,(b[2]+b[5])/2],Math.max(19,Math.min(42,b[5]-b[2]+9)),.56,.74,floor);
    });
    S.mod=-1; floor=0;
    var ox=X.ofc[0],oz=X.ofc[1];
    // The NOC occupies the ground floor of the attached operations wing.
    // Walls remain when the facade is removed. The ceiling cuts away from above.
    stop('noc',[ox+6.22,1.85,oz+1.4],7.88,.055,.085,0);
    var walnut=rgb('#906A52'), panel=rgb('#334459'), graphite=rgb('#222E40');
    function room(x,y,z,w,h,d,c,m,L){box(ox+x,y,oz+z,w,h,d,c,'noc',m,L||'site');}
    room(.22,.32,-.54,12.2,.039,10.26,rgb('#4F5A69'),M.tiles);
    room(.24,.35,.32,12.2,3.83,.32,panel,M.clad);
    room(.24,.35,.58,.17,3.83,9.22,panel,M.wall);
    room(.25,.35,9.61,12.17,3.83,.18,rgb('#BCC5CE'),M.wall);
    room(12.23,.35,.4,.17,3.83,5.86,panel,M.wall);
    room(12.23,.35,7.52,.17,3.83,2.12,panel,M.wall);
    room(12.23,2.66,6.25,.17,1.52,1.29,panel,M.wall);
    room(12.26,.36,6.25,.08,2.29,1.27,steel,M.steel);
    room(12.245,1.38,6.51,.02,1.06,.69,ink,M.glass);
    room(12.18,1.35,6.36,.1,.034,.26,zinc,M.steel);
    room(12.2,1.47,5.92,.04,.24,.15,ink);
    room(12.18,1.65,5.94,.02,.028,.11,green,M.glow);
    room(.4,.36,.62,11.86,.18,.4,ink);
    room(.4,3.43,.61,11.86,.067,.16,C.light,M.glow);
    for(var side=0;side<2;side++){
      for(var j=0;j<8;j++)room(.47+side*10.61+j*.144,.53,.65,.091,2.86,.102,walnut,M.steel);
      for(var j=0;j<5;j++)room(side?12.155:.43,.55,1.16+j, .06,2.79,.95,rgb('#4E6176'),M.clad);
      room(side?12.15:.42,3.51,.6,.066,.048,9.07,C.light,M.glow);
      room(side?12.16:.41,.36,.57,.065,.13,9.03,ink);
    }
    // Suspended acoustic tiles, linear luminaires, return grilles and a smoke detector.
    S.rect('y',3.87,ox+.38,oz+.54,ox+12.26,oz+9.72,material(rgb('#B4BDC7'),'noc',M.tiles,'nocLid'));
    for(var j=0;j<4;j++){
      var zc=oz+1.52+j*2.12;
      for(var i=0;i<3;i++){
        var xc=ox+1.16+i*3.7;
        S.rect('y',3.84,xc,zc,xc+2.96,zc+.18,material(C.light,'lamp',M.glow,'nocLid'));
        S.rect('y',3.846,xc+.3,zc+.45,xc+1.35,zc+.92,material(steel,'noc',M.louvre,'nocLid'));
      }
    }
    S.cyl(ox+6,3.795,oz+4.92,.102,.08,material(zinc,'vesda',M.steel,'nocLid'));
    // Concealed floor tray, with separate data and alarm terminations at the video wall.
    room(1.35,.38,.86,9.88,.16,.24,ink,M.tray);
    for(var i=0;i<3;i++){
      var xd=ox+3.2+3*i;
      run([[ox+6,.21,oz+.89],[xd,.21,oz+.89],[xd,.21,oz+3.62],[xd,1.22,oz+3.62]],'noc',FC.data,'mon',.031,'site');
      room(2.07+i*3,.79,3.56,2.26,.26,.082,graphite,M.clad);
      for(var k=0;k<2;k++)room(2.09+3*i+k*2.11,.36,3.53,.095,.68,.58,steel,M.steel);
      room(2+3*i,1.031,3.4,2.4,.037,.81,walnut,M.steel);
      for(var q=0;q<13;q++)room(2.976+3*i+q*.034,1.138,3.898,.028,.005,.134,zipColour(q),M.grille);
      S.blob(xd+.335,1.13,oz+4.02,.061,.4,material(ink,'noc',M.steel,'site'));
    }
    function zipColour(q){return q%4===0?steel:panel;}
    for(var i=0;i<3;i++) {
      var dx=ox+3.2+i*3;
      for(var j=-1;j<=1;j++){
        var px=dx+j*.67;
        box(px-.32,1.27,oz+3.56,.64,.42,.065,ink,'noc',M.steel);
        box(px-.295,1.296,oz+3.63,.59,.36,.009,j?C.screen:green,'noc',M.screen);
        box(px-.035,1.1,oz+3.57,.07,.18,.09,steel,'noc');
      }
      box(dx-.24,1.11,oz+3.88,.48,.027,.18,ink,'noc',M.grille);
    }
    for(var i=0;i<7;i++)box(ox+1.7+i*1.51,.9,oz+1.05,.048,2.2,.035,ink,'noc');
    box(ox+1.7,2,oz+1.05,9.1,.04,.035,ink,'noc');
    // Arrival court and service access. Keep the landscaped drainage basin east of the plant.
    var oz1=oz+13;
    box(ox-.6,.01,oz1,X.ofc[2]-ox+1.2,.04,Math.max(2,st.rz1-oz1),C.pave,'road',M.pave,'site');
    for(var j=0;j<8;j++)box(ox+6,.08,st.rz1+.6+j*.88,3,.012,.37,zinc,'road',M.mark,'site');
    for(var i=0;i<4;i++){
      var xx=ox+1+i*3;
      S.cyl(xx,0,oz1+2,.09,.94,material(ink,'road',M.steel,'site'));
      S.cyl(xx,.76,oz1+2,.098,.09,material(C.light,'lamp',M.glow,'site'));
    }
    var lx=X.fp.fpx+2, lz=X.fp.fpz+17, w=st.rx1-lx-4, d=st.rz1-lz-5;
    if(w>9 && d>14){
      box(lx,.01,lz,w,.048,d,zinc,'site',M.pave,'site');
      box(lx+.9,.06,lz+.9,w-1.8,.05,d-1.8,rgb('#728668'),'site',M.grass,'site');
      box(lx+2,.12,lz+2,w-4,.03,d-4,rgb('#477C81'),'site',M.water,'site');
      for(var a=0;a<d-3;a+=6) EQ.tree(S,lx-2,lz+a,X.rnd,.89);
      for(var i=0;i<40;i++){
        var side=i%2, tx=lx+(side?w-2:1.2)+X.rnd()*.7, tz=lz+1+X.rnd()*(d-2);
        S.cone(tx,.12,tz,.23,.75+X.rnd()*.45,material(rgb('#55774C'),'tree',M.leaf,'site'));
      }
    }
    stop('gate',[st.gateX,1.8,st.fz1-1],36,.72,.36);
  }
  g.DCDetail={build:build};
})(window);
