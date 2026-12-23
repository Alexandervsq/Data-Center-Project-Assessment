/* Connected cooling circuits on the configured campus. Coordinates are in metres.
   The connection order follows the CDU / manifold references on the liquid-cooling card.
   Routing, temperature examples, equipment spacing and graphical bore sizes are illustrative. */
(function(g){
  'use strict';
  var GE=g.DC3DGeo,P=g.DCPlant,C=GE.C,M=GE.M,rgb=GE.rgb;
  var steel=rgb('#96a9b5'),dark=rgb('#293c4a'),chrome=rgb('#d4e1e6'),motor=rgb('#196480');
  function point(p,i,v){var q=p.slice();q[i]+=v;return q;}
  function start(X,info){
    var S=X.S,F=X.FC,bi=info.m.b,m=info.m,edge=m.x+X.BL;
    var stats={mod:bi,cdus:[],racks:[],banks:[],risers:[],warnings:[]};
    (S.cooling||(S.cooling=[])).push(stats);
    var a=info.fl.find(function(fl){return fl.halls.length;});
    var endZ=a?a.halls[0].hz1-X.G.PER-.4:m.z+X.BW-3;
    var shaftX=edge-2.4;
    function mat(k,L,f,c){return {k:k,L:L,f:f,c:c,m:M.steel,fg:3,seg:8};}
    function tag(p,code,en,zh,L,f){
      S.tag(X.GR(code),p,[en,zh],{L:L,f:f});
    }
    // The same centreline drives the physical tube and moving highlight.
    // Pass points in the supply direction. A return traverses them in reverse.
    function line(id,j,path,r,k,L,f,bend,light){
      var key=id==='fw'?(j?'fwr':'fws'):id==='chw'?(j?'chwr':'chws'):(j?'tcr':'tcs');
      var c=F[key],o=mat(k,L,f,GE.mul(c,.69));
      o.seg=light?5:r<.07?7:10;
      var pts=bend?GE.elbows(path,bend,light?2:4):path.slice();
      if(j)pts.reverse();
      if(pts.length<2)return;
      S.pipe(pts,r*.84,o);
      if(S.flow(X.GR(id),pts,r,c,o)){
        var record=S.paths[S.paths.length-1];
        record.fluid=key;record.equipment=k;
      }
    }
    function union(p,axis,r,k,L,f,c,small){
      var len=r*.86,o=mat(k,L,f,steel);
      P.turn(S,p[0],p[1],p[2],axis,small?[[-len,r*1.29],[len,r*1.29,c]]:
        [[-len*1.2,r*.9],[-len,r*1.24,chrome],[-len*.32,r*1.24],[-len*.3,r*1.09,dark],
         [len*.3,r*1.09,c],[len*.32,r*1.24,chrome],[len,r*1.24],[len*1.2,r*.9]],o,small?6:12);
    }
    // A physical end plate beyond the last tee. No flow is generated in the dead leg.
    function endPlate(p,axis,r,k,L,f,col,light){
      var o=mat(k,L,f,steel),rows=light?[[-r*1.33,.001],[-r*1.29,r*1.16,chrome],[.15*r,r*1.16]]:
        [[-r*1.92,.001],[-r*1.91,r*.76,chrome],[-r*1.81,r*1.23],[-r*1.49,r*1.23],
          [-r*1.48,r*.98,dark],[-r*1.21,r*.98],[-r*1.2,r*1.23,chrome],[-r*.95,r*1.23],[-r*.94,r*1.04,col],[.13*r,r*1.04]];
      P.turn(S,p[0],p[1],p[2],axis,rows,o,light?8:14);
      if(!light){
        for(var n=0;n<6;n++){
          var a=Math.PI*n/3;
          var x=point(point(p,1,Math.sin(a)*r*.967),axis==='x'?2:0,Math.cos(a)*r*.967);
          P.turn(S,x[0],x[1],x[2],axis,[[-2.04*r,.001],[-2.03*r,.115*r,dark],[-1.3*r,.115*r]],o,6);
        }
      }
    }
    function valve(p,axis,r,k,L,f,col,small){
      var x=p[0],y=p[1],z=p[2],v=axis==='y',o=mat(k,L,f,steel);
      union(p,axis,r*1.18,k,L,f,col,small);
      var v1=v?[x,y,z-r*2.15]:[x,y+r*2.15,z],v2=point(v1,0,r*2.46);
      P.rod(S,p,v1,r*.26,o);
      P.rod(S,v1,v2,r*.37,mat(k,L,f,col));
      if(small)return;
      P.turn(S,x,y,z,axis,[[-1.72*r,r],[-1.7*r,r*1.39],[-1.39*r,r*1.39],[-1.36*r,r]],o,12);
      P.turn(S,x,y,z,axis,[[1.36*r,r],[1.39*r,r*1.39],[1.7*r,r*1.39],[1.72*r,r]],o,12);
    }
    function stand(p,base,r,L,f,k){
      var x=p[0],y=p[1],z=p[2],o=mat(k,L,f,steel);
      S.box(x-.19,base,z-.19,x+.19,base+.09,z+.19,mat(k,L,f,C.pave));
      P.rod(S,[x,base+.075,z],[x,y-r,z],.052,o);
      S.box(x-.09,y-r-.08,z-r*1.34,x+.09,y-r+.01,z+r*1.34,o);
      P.hoop(S,x,y,z,'x',r+.012,.013,o,12);
    }
    function pump(p,base,L,f){
      // Representative inline primary pump on each cooler bank. The CDU's pumps serve the IT side only.
      var x=p[0],y=p[1],z=p[2],o=mat('dry',L,f,steel);
      S.box(x-.4,base,z-.4,x+.4,base+.17,z+.4,mat('dry',L,f,C.pave));
      P.turn(S,x,y,z,'y',[[base-y+.17,.27],[base-y+.26,.19],[-.22,.19],[-.19,.31,motor],
        [.16,.31,motor],[.22,.225,motor],[.23,.24],[.31,.24],[.365,.207,motor],[.81,.207,motor],
        [.84,.23,dark],[.94,.23,dark],[.97,.001,dark]],o,14);
      for(var i=0;i<10;i++){
        var a=i*Math.PI/5,b=x+.207*Math.sin(a),d=z+.207*Math.cos(a);
        P.rod(S,[b,y+.38,d],[b,y+.80,d],.019,o);
      }
      for(var j=-1;j<=1;j+=2){
        var v=x+j*.93;
        valve([v,y,z],'x',.137,'dry',L,f,F.fws,false);
        P.rod(S,[v,y,z],[v,y+.463,z],.023,o);
        S.cylH('z',z-.061,z+.046,v,y+.543,.112,mat('dry',L,f,dark));
        P.sign(S,v,y+.543,z+.049,.198,.198,4,101,L,'dry',f);
      }
      S.box(x-.171,y+.388,z+.157,x+.171,y+.696,z+.318,mat('dry',L,f,dark));
      S.box(x-.125,y+.521,z+.317,x+.125,y+.658,z+.323,Object.assign(mat('dry',L,f,C.screen),{m:M.screen}));
    }
    // Parallel dry coolers. Return water enters the high port. The fan draws
    // outdoor air over a closed finned coil and supply water leaves the low port.
    function cooler(it,L,f,light){
      var z=it.z+it.d,x=it.x+.65,y=it.y,ex=it.x+it.w-.55;
      var lo=[x,y+.84,z],hi=[x+.55,y+1.88,z],mid=[ex,y+1.36,z-.31];
      line('fw',1,[mid,[ex,y+1.88,z-.31],[hi[0],hi[1],z-.31],hi],.073,'dry',L,f,.13,light);
      line('fw',0,[mid,[ex,y+.84,z-.31],[x,y+.84,z-.31],lo],.073,'dry',L,f,.13,light);
      var o=mat('dry',L,f,steel),frame=mat('dry',L,f,dark);
      for(var side=0;side<2;side++){
        var pz=side?z+.02:it.z-.02;
        for(var i=0;i<=5;i++){
          var xx=it.x+.042+i*(it.w-.084)/5;
          P.rod(S,[xx,y+.2,pz],[xx,y+2.38,pz],.043,o);
          if(i<5)P.rod(S,[xx,y+.35,pz],[xx+it.w/5-.02,y+2.32,pz],.021,o);
        }
        P.rod(S,[it.x,y+2.34,pz],[it.x+it.w,y+2.34,pz],.052,frame);
      }
      S.box(it.x+.18,y+.48,z,it.x+1.59,y+2.29,z+.105,o);
      S.box(it.x+1.81,y+.58,z,it.x+2.57,y+1.72,z+.17,frame);
      P.sign(S,it.x+2.19,y+1.31,z+.174,.57,.38,4,104,L,'dry',f);
      P.sign(S,it.x+2.18,y+.955,z+.175,.195,.195,4,100,L,'dry',f);
      [lo,hi].forEach(function(p,j){
        var col=j?F.fwr:F.fws;
        union(point(p,2,.137),'z',.089,'dry',L,f,col,light);
        valve(point(p,2,.39),'z',.08,'dry',L,f,col,light);
      });
      if(!light)(it.fans||[]).forEach(function(fan){
        var fx=fan[0],h=y+2.77,fz=fan[2],r=fan[3];
        S.cyl(fx,h-.08,fz,r*.19,.13,o);
        for(var i=0;i<4;i++){
          var dx=Math.sin(i*Math.PI/4)*r,dz=Math.cos(i*Math.PI/4)*r;
          P.rod(S,[fx+dx,h,fz+dz],[fx-dx,h,fz-dz],.012,frame);
        }
        P.hoop(S,fx,h,fz,'y',r*.69,.009,frame,16);
        P.hoop(S,fx,h,fz,'y',r,.017,frame,20);
      });
      return [lo,hi];
    }
    function riser(j,y){return [shaftX-j*.66,y,endZ-j*.45];}
    function bank(items,roof){
      if(!items.length)return;
      var L=roof?'roof':'site',f=roof?X.nf:0,base=items[0].y;
      var rows=[],y0=base+.84;
      items.forEach(function(it){
        var z=it.z+it.d,row=rows.find(function(row){return Math.abs(row.z-z)<.01;});
        if(!row){row={z:z,units:[]};rows.push(row);}
        row.units.push(it);
      });
      // Every bank has its own pair of headers. Branch outlets feed the
      // collection header and pump before the supply descends to the floors.
      rows.sort(function(a,b){return a.z-b.z;});
      var spines=[[],[]],yardSpine=Math.max.apply(null,items.map(function(it){return it.x+it.w;}))+3.57;
      rows.forEach(function(row,index){
        row.units.sort(function(a,b){return a.x-b.x;});
        var ends=row.units.map(function(it,i){return cooler(it,L,f,X.big?i!==0:i>2);});
        var last=row.units[row.units.length-1],px=last.x+last.w+1.6;
        var z=row.z+.64;
        pump([px,y0,z],base,L,f);
        stats.banks.push({floor:f,roof:roof,units:ends,pump:[px,y0,z]});
        [0,1].forEach(function(j){
          var y=y0+1.04*j,zz=z+.48*j,bx=roof?shaftX-j*.66:yardSpine-j*.6;
          var path=ends.map(function(pair,i){
            var seat=pair[j],p=[seat[0],y,zz];
            line('fw',j,[seat,p],.085,'dry',L,f,0,true);
            if(!i)endPlate(p,'x',.134,'dry',L,f,j?F.fwr:F.fws,X.big);
            stand(point(p,0,.91),base,.135,L,f,'dry');
            return p;
          });
          if(!j)path.push([px,y,z]);
          var tie=[bx,y,zz];path.push(tie);spines[j].push(tie);
          line('fw',j,path,.134,'dry',L,f,0,false);
          for(var v=path[0][0]+4;v<px-1.5;v+=4.36)stand([v,y,zz],base,.134,L,f,'dry');
        });
        if(!index){
          var it=row.units[0];
          tag([it.x+.55,y0-.31,z+.17],'fw','OUT • cooled supply to CDUs','出口 • 冷水送往CDU',L,f);
          tag([it.x+2.4,y0+1.64,z+.55],'fw','IN • warm return from CDUs','入口 • 来自CDU的温水',L,f);
          tag([px,y0+1.21,z],'fw','Facility pump','设施水循环泵',L,f);
        }
      });
      spines.forEach(function(nodes,j){
        // Feed from either side of the riser without drawing two flows in opposite directions on one pipe.
        var at=riser(j,roof?X.BH:.42),mid=[nodes[0][0],nodes[0][1],at[2]];
        var near=nodes.filter(function(v){return v[2]<mid[2];});
        var far=nodes.filter(function(v){return v[2]>mid[2];}).reverse();
        if(near.length)line('fw',j,near.concat([mid]),.162,'dry',L,f);
        if(far.length)line('fw',j,far.concat([mid]),.162,'dry',L,f);
        var link=roof?[mid,at]:[mid,[mid[0],at[1],mid[2]],at];
        line('fw',j,link,.174,'dry',L,f,.21);
        union(point(at,1,roof?.55:.16),'y',.17,'dry',L,f,j?F.fwr:F.fws,false);
      });
    }
    function facility(){
      var roof=info.roof.items.filter(function(p){return p.k==='dry';});
      var yard=info.east.items.filter(function(p){return p.k==='dry';});
      var served=[];
      info.fl.forEach(function(fl,f){
        var cdus=[];
        fl.halls.forEach(function(hi){cdus=cdus.concat(hi.cdus);});
        if(!cdus.length)return;
        served.push(f);
        var top=(f+1)*X.H-1.2;
        [0,1].forEach(function(j){
          var y=top+j*.45,root=riser(j,y),name=j?'fwr':'fws';
          var xs=cdus.map(function(c){return c[0];}).sort(function(a,b){return b-a;});
          var pts=[root];
          xs.forEach(function(x){if(Math.abs(x-pts[pts.length-1][0])>.02)pts.push([x,y,root[2]]);});
          line('fw',j,pts,.144,'pipes','int',f);
          endPlate(pts[pts.length-1],'x',.144,'pipes','int',f,F[name],false);
          valve(point(root,0,-1.2),'x',.142,'pipes','int',f,F[name],false);
          union(root,'y',.18,'pipes','int',f,F[name],false);
          // A visible sleeve is the inter-floor continuation at a slab, never an open nozzle.
          var sleeve=riser(j,(f+1)*X.H-.14);
          union(sleeve,'y',.185,'pipes','int',f,F[name],false);
          for(var x=xs[xs.length-1]+1.04;x<root[0]-1.8;x+=5.7){
            var o=mat('pipes','int',f,steel);
            P.rod(S,[x,y+.126,root[2]],[x,(f+1)*X.H-.08,root[2]],.018,o);
            P.hoop(S,x,y,root[2],'x',.153,.013,o,10);
          }
          stats.risers.push({f:f,port:root,returning:!!j});
          tag(point(root,0,-2.1),'fw',j?'Return ↑ to dry coolers':'Supply ↓ to CDUs',
            j?'回水 ↑ 至干冷器':'供水 ↓ 至CDU','int',f);
        });
      });
      if(!served.length){if(roof.length||yard.length)stats.warnings.push('noCDU');return;}
      if(!roof.length&&!yard.length){stats.warnings.push('noCooler');return;}
      // A single riser pair, with actual tee elevations. Share rather than duplicate the pump run.
      [0,1].forEach(function(j){
        var taps=served.map(function(f){return riser(j,(f+1)*X.H-1.2+j*.45);});
        var split=roof.length&&yard.length?Math.ceil(taps.length/2):yard.length?taps.length:0;
        if(roof.length){
          var fromTop=taps.slice(Math.min(split,taps.length-1)).reverse();
          line('fw',j,[riser(j,X.BH)].concat(fromTop),.176,'pipes','span',0);
        }
        if(yard.length)line('fw',j,[riser(j,.42)].concat(taps.slice(0,split)),.176,'pipes','span',0);
      });
      bank(roof,true);bank(yard,false);
      if(stats.banks.length)info.waterPlant=stats.banks[0];
    }
    function rowsFor(hi){
      var rows=[];
      hi.pods.forEach(function(p){
        [0,1].forEach(function(side){
          if(!(side?p.hdB:p.hdA))return;
          var left=side?p.xh1:p.px;
          rows.push({mid:left+X.rd/2,back:left+(side?.08:X.rd-.08),face:side?'e':'w',n:side?p.nB:p.nA,start:p.za});
        });
      });
      return rows;
    }
    function distribute(hi,doors){
      var rows=rowsFor(hi);
      if(!rows.length)return;
      if(doors?!hi.units.length:!hi.cdus.length){stats.warnings.push('unserved');return;}
      var id=doors?'rdhx':'tcs',f=hi.f,ym=hi.y+X.rh+.45,Y=ym+.39;
      var lo=hi.hx0+.43,Z=hi.hz1-X.G.PER-X.G.CDUZ-.99;
      var first=rows[0];
      hi.rackView=[first.back,ym-.235,first.start+.62];
      if(!doors){
        // All installed CDUs share a pair of common secondary headers, even
        // where a hall has more units (including reserve capacity) than rows.
        hi.cdus.forEach(function(c){
          stats.cdus.push({f:f,fw:[[c[0],(f+1)*X.H-1.2,endZ],[c[0],(f+1)*X.H-.75,endZ-.45]],
            tcs:[c,[c[0]+.3,c[1],c[2]+.3]]});
        });
      }
      [0,1].forEach(function(j){
        var col=j?F.tcr:F.tcs,y=Y+j*.33,z=Z+j*.34,root=[lo,y,z];
        if(doors){
          var wall=X.unit==='fanwall',fl=info.fl[f],u=hi.units[0];
          var gy=wall?f*X.H+Math.min(X.H-.8,4.4):f*X.H+X.H-1.2;
          var source=[u[0]+j*.35,gy+j*.45,(wall?fl.zG-.6:fl.zH-1.7)-j*.5];
          // Water-side branch tapped from the CHW headers, never from another air handler.
          var x=lo+j*.24;
          line('rdhx',j,[source,[x,source[1],source[2]],[x,y,source[2]],[x,y,z],root],.069,'manifold','int',f,.135);
          valve([x,y,hi.hz0+.57],'z',.07,'manifold','int',f,col,false);
        }else{
          var cz=Z+1.38+j*.35,ports=[];
          hi.cdus.forEach(function(q,i){
            var outlet=[q[0]+j*.3,q[1],q[2]+j*.3],tee=[outlet[0],y,cz];
            line('tcs',j,[outlet,[outlet[0],y,outlet[2]],tee],.056,'cdu','int',f,.13);
            valve(point(outlet,1,.322),'y',.055,'cdu','int',f,col,!!i);
            ports.push(tee);
            union(tee,'x',.086,'manifold','int',f,col,true);
          });
          ports.sort(function(a,b){return b[0]-a[0];});
          line('tcs',j,ports.concat([[lo,y,cz],root]),.088,'manifold','int',f,.219);
        }
        var tees=rows.map(function(row){return [row.mid+(j?.12:-.12),y,z];});
        line(id,j,[root].concat(tees),.085,'manifold','int',f);
        // Suspend the two headers from the same structural bay, separately from power and trays.
        var length=tees[tees.length-1][0]-lo;
        var d=mat('manifold','int',f,steel);
        for(var hang=lo+.55;hang<lo+length;hang+=4.5){
          P.hoop(S,hang,y,z,'x',.093,.012,d,12);
          P.rod(S,[hang,y+.082,z],[hang,(f+1)*X.H-.205,z],.012,d);
          S.box(hang-.09,(f+1)*X.H-.28,z-.09,hang+.09,(f+1)*X.H-.16,z+.09,d);
        }
        rows.forEach(function(row,rn){
          var tee=tees[rn],lev=ym+j*.02,near=row.start+(j?.68:.32)*X.rw;
          var last=near+(row.n-1)*X.rw,br=[tee,[tee[0],lev,z],[tee[0],lev,last+.38]];
          var light=X.big&&rn>0;
          valve([tee[0],lev,last+.72],'z',.052,'manifold','int',f,col,light);
          // End the main at the final connected drop. No flow runs into a blind extension.
          for(var i=row.n-1;i>=0;i--)br.push([tee[0],lev,near+i*X.rw]);
          endPlate(br[br.length-1],'z',.053,'manifold','int',f,col,light);
          line(id,j,br,.053,'manifold','int',f,.106,light);
          for(var i=0;i<row.n;i++){
            var zz=near+i*X.rw,off=[tee[0],lev,zz],port=[row.back,hi.y+X.rh-.16,zz];
            var leg=[off,[row.back,lev,zz],port],tiny=X.big&&(rn>0||i>3);
            line(id,j,leg,.028,'manifold','int',f,tiny?0:.078,true);
            if(!tiny){
              var joint=point(port,1,.223);
              valve(joint,'y',.027,'manifold','int',f,col,i>2||rn>1);
              union(point(port,1,.165),'y',.03,'manifold','int',f,chrome,true);
              if(i&&i%4===0)union(off,'z',.053,'manifold','int',f,col,true);
            }
            if(!j)stats.racks.push({f:f,id:id,face:row.face,feed:port,back:point(port,2,.36*X.rw)});
          }
        });
      });
      var front=first.start+.32*X.rw;
      tag([first.mid-.12,ym+.19,front],id,doors?'Supply to rear coil':'Supply to rack',doors?'后门盘管供水':'机柜供液','int',f);
      tag([first.mid+.12,ym+.24,front+1.14],id,doors?'Return to chilled water':'Return to CDU',doors?'回到冷冻水回路':'回液至CDU','int',f);
    }
    info.hydronics={facility:facility,distribute:distribute};
    return info.hydronics;
  }
  g.DCHydronics={start:start};
})(window);
