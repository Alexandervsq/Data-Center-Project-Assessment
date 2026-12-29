/* Distribution and rack measurement positions. Geometry uses the same row, feed
   count and cabinet as the electrical calculation. The close-ups are examples
   of installation arrangements, not instrument readings or construction details.
   https://starlinepower.com/products/critical-power-monitor/end-feed-metering
   https://starlinepower.com/products/busway/track-busway
   https://docs.nvidia.com/dgx/dgxgb200-user-guide/hardware.html */
(function(g){
  'use strict';
  var G=g.DC3DGeo, P=g.DCPlant, M=G.M, C=G.C, rgb=G.rgb;
  var black=rgb('#142432'), steel=rgb('#768897'), white=rgb('#dce4e7'), trim=rgb('#344554'), green=rgb('#47eb9b');

  function distribute(X,info,b){
    var S=X.S, el=X.el, bus=el.useBusway, kind=bus?'busway':'pdu', count=el.feedsPerRack,
        rd=X.rd, rw=X.rw, rh=X.rh, gid=S.gid.bus, views=S.meterViews||(S.meterViews={});
    // The slot index also identifies the rotating casework used by the cabinet inspector.
    var index={};
    S.cabinets.forEach(function(s){if(s.mod===b&&s.number===1)index[s.f+'|'+s.x+'|'+s.z]=s;});
    info.fl.forEach(function(fl){
      var f=fl.f, key=b+'-'+f;
      function style(c,m){return {c:c,m:m==null?M.steel:m,k:kind,L:'int',f:f,fg:1,seg:6};}
      function box(x,y,z,w,h,d,c,m){S.box(x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2,style(c,m));}
      function sign(x,y,z,w,h,n){P.sign(S,x,y,z,w,h,8,n,'int',kind,f);}
      function lead(path,r,tint){
        S.pipe(path,r,style(trim));S.flow(gid,path,r*1.14,tint,{L:'int',f:f,k:kind,seg:5});
      }
      function monitor(x,y,z,j,accent){
        // Recessed bezel, instrument, feed ID, lugs, key, breaker and status lamps.
        box(x,y,z-.009,.403,.37,.018,steel);
        box(x,y,z-.022,.387,.354,.012,white);
        box(x,y+.12,z-.03,.386,.065,.005,accent);
        sign(x,y+.12,z-.034,.223,.052,(bus?180:144)+j);
        box(x+.047,y-.019,z-.041,.17,.16,.035,black);
        sign(x+.047,y-.019,z-.060,.16,.149,182);
        box(x-.098,y-.022,z-.042,.077,.149,.024,trim);
        box(x-.098,y,z-.066,.05,.043,.038,black);
        box(x-.098,y+.042,z-.055,.05,.01,.005,green,M.glow);
        sign(x-.098,y-.081,z-.056,.063,.027,151);
        for(var k=0;k<4;k++){
          box(x+(k&1?.17:-.17),y+(k&2?.155:-.155),z-.032,.013,.013,.009,trim);
          box(x+.095-.033*k,y-.13,z-.031,.017,.012,.005,k===3?accent:green,M.glow);
        }
        S.pick([x-.22,y-.2,z-.08,x+.22,y+.2,z+.27],kind,f,'int');
        S.picks[S.picks.length-1].tip=bus?['End feed monitor · row input energy','始端箱监测仪 · 列输入电量']:['Metered PDU outgoing circuit','配电柜出线电量计量'];
      }
      fl.halls.forEach(function(hi,hall){
        hi.pods.forEach(function(pd,pi){
          [pd.px,pd.xh1].forEach(function(x,row){
            var n=row?pd.nB:pd.nA;if(!n)return;
            var slot=index[f+'|'+x+'|'+pd.za], z0=pd.za, y0=hi.y, yb=y0+rh+1.12,
                loc=views[key]&&slot&&slot.hd!==views[key].slot.hd?key+'-alt':key,
                sample=!views[loc], end=row?pd.zB:pd.zA, close=sample||(!pi&&!row),
                cx=x+(count===2?rd/2:row?rd-.25:.25), cy=bus?yb+(count-1)*.125:y0+1.5,
                front=z0-(bus?.33:.82), faces=[];
            for(var j=0;j<count;j++){
              var source=j&&fl.eB&&fl.eB.ups?fl.eB:fl.eA;
              if(!source.ups)source=info.fl.map(function(floor){return floor.eA;}).find(function(e){return e.ups;});
              if(!source)continue;
              var ups=source.UPS[(hall+pi+j)%source.UPS.length], accent=j?C.busB:C.busA, tint=j?X.FC.busB:X.FC.busA;
              var xb=x+(row===j?.25:rd-.25), y=yb+j*.25, fy=bus?y:cy, feedZ=front+.163;
              var hz=j&&X.Ds?fl.zH+.4:fl.zN+.4, top=y+.44;
              // Both sources enter through the top glands. Supply B can come from the opposite gallery.
              var incoming=[ups,[ups[0],top,ups[2]],[ups[0],top,hz],[xb,top,hz],[xb,top,feedZ],[xb,fy,feedZ]];
              var span=source.y!==fl.yF;
              S.flow(gid,incoming,.045,tint,{L:span?'span':'int',f:span?0:f,k:kind});
              S.pipe(incoming.slice(3),.037,style(steel));
              if(bus){
                box(xb,y,feedZ,.434,.404,.34,white);
                box(xb,y+.21,feedZ,.159,.044,.14,trim);
                box(xb,y+.25,feedZ,.095,.047,.094,steel);
                box(xb,y,(z0+end)/2,.151,.144,end-z0,accent);
                box(xb,y-.012,end,.17,.159,.023,black);
                if(close)for(var z=z0+.36;z<end;z+=2.7){
                  box(xb,y-.087,z,.228,.028,.039,steel);
                  for(var k=-1;k<=1;k+=2)box(xb+k*.1,(hi.yC+y-.08)/2,z,.011,hi.yC-y+.08,.011,steel);
                }
              }else{
                box(xb,y0+1.018,front+.319,.458,2.036,.638,white);
                box(xb,y0+.088,front+.308,.47,.176,.654,trim);
                box(xb,y0+.77,front-.008,.405,.84,.014,steel,M.grille);
                sign(xb,y0+1.895,front-.005,.17,.132,100);
                box(xb,y,(z0+end)/2,.21,.093,end-z0,steel,M.tray);
              }
              if(close)monitor(xb,fy,front,j,accent);
              else sign(xb,fy,front-.011,.236,.071,(bus?180:144)+j);
              faces.push([xb+.047,fy-.019,front-.061]);
              var line=[[xb,fy,feedZ]];
              if(!bus)line.push([xb,fy,z0-.118],[xb,y,z0-.118]);
              line.push([xb,y,z0],[xb,y,end-.04]);
              S.flow(gid,line,.083,tint,{L:'int',f:f,k:kind});
              // Tap or branch, protective device, then a cord to the installed cabinet.
              for(var i=0;i<n;i++){
                var zz=z0+i*rw+(row!==j?rw-.064:.064), tap=z0+i*rw+rw*(row===j?.24:.76);
                var sy=y-.221, mid=x+rd*.5, entry=[mid,y0+rh+.51,zz], rear=x+(row?.042:rd-.042);
                if(bus){
                  box(xb,y-.146,tap,.198,.151,.186,steel);
                  if(!i&&close){
                    box(xb,y-.147,tap-.095,.129,.099,.026,black);
                    sign(xb,y-.128,tap-.11,.089,.038,183+j);
                    box(xb,y-.181,tap-.114,.059,.027,.021,accent);
                  }
                }else sy=y-.051;
                // Detailed drops at the head of each row. Low-cost conductors continue to all other cabinets.
                var lineDrop=[[xb,y,tap],[xb,sy,tap],[xb,sy-.104,tap],entry,[rear,entry[1],zz],[rear,y0+rh,zz]];
                if(!i)lead(lineDrop,.017,tint);
                else S.flow(gid,[lineDrop[1],entry,lineDrop[5]],.015,tint,{L:'int',f:f,k:kind,seg:3});
              }
            }
            if(!sample||!slot||!faces.length)return;
            // Sightlines stay within the near cross aisle and the 1.2 m hot aisle respectively.
            var face=[cx,cy,front-.06], side=row?-1:1, rear=x+(row?0:rd),
                rack=[rear,y0+rh-.43,z0+rw/2], type=slot.hd?el.rHd:el.rStd;
            views[loc]={key:loc,b:b,f:f,slot:slot,bus:bus,feeds:count,type:type,shelf:!!(type&&!type[2]),
              gb:/^NV-GB(200|300)$/.test(slot.hd?X.p.hdPlat:X.p.stdPlat),amps:slot.hd?el.bwHdA:el.bwA,
              dist:{p:[faces[0][0],faces[0][1]+.184,front-.07],targets:faces,
                cam:{t:face,d:1.12,yaw:Math.PI-.065,pit:.092,f:f,fov:.85,local:true}},
              rpdu:{p:[rear+side*.026,y0+rh-.063,z0+rw/2],
                cam:{t:rack,d:.902,yaw:side*Math.PI/2-.043,pit:.07,f:f,fov:1.17,local:true}}};
            S.anchor(kind,face,f,'int',b?0:2);
            S.tag(gid,[cx,cy+.375,z0],bus?['Row feed → tap → rack','列母线 → 插接箱 → 机柜']:['PDU → branch → rack','配电柜 → 分支回路 → 机柜'],{L:'int',f:f});
          });
        });
      });
    });
  }
  g.DC3DMeters={distribute:distribute};
})(window);
