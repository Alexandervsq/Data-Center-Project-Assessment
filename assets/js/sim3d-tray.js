/* Inspectable equipment inside the selected cabinet. All points are local to that cabinet.
   The same paths feed the flow controls, animated geometry and the labelled inspection views.
   This is a teaching layout, not a vendor mechanical drawing. */
(function(g){
  'use strict';
  var G=g.DC3DGeo,M=G.M,C=G.C,P=g.DCPlant,rgb=G.rgb;
  var dark=rgb('#16212d'),alloy=rgb('#b3c2cc'),steel=rgb('#60748a'),brass=rgb('#eba851'),copper=rgb('#d07948'),chip=rgb('#121b21'),pcb=rgb('#185b50'),trim=rgb('#204958');
  var cool=rgb('#00cfb4'),warm=rgb('#fb575e'),ice=rgb('#73c7ff'),pink=rgb('#ff8adc'),violet=rgb('#ab79ff'),green=rgb('#90ea7a'),amber=rgb('#ffc34c'),blue=rgb('#4f99ef');
  function build(X,I,bays){
    var S=X.S,x=X.rackSlot.x,y=X.rackSlot.y,z=X.rackSlot.z,rw=X.rw,rd=X.rd,rh=X.rh,f=I.f,T=I.tray;
    var platform=I.plat||{},tech=platform.cool||'AIR',gb=/^NV-GB(200|300)$/.test(platform.id),dlc=tech==='DLC',door=tech==='RDHX',bath=tech==='IMM';
    var ports=[],via={},marks={},model={tech:tech,gb:gb,shelf:I.shelf,feeds:I.feeds,stroke:.704,ports:ports,marks:marks,paths:[],wind:[],counts:{cpu:0,gpu:0,cooled:0},circuits:via};
    I.model=model;
    function world(a){return [x+a[0],y+a[1],z+a[2]];}
    function mark(id,p,moving){marks[id]={p:world(p),tray:!!moving};}
    function opt(c,m,moving,a){return {k:moving?'tray':'rackopen',c:c,f:f,L:'int',m:m||0,seg:8,fg:3,a:a};}
    function box(a,b,c,w,h,d,col,m,move,alpha){
      S.box(x+a,y+b,z+c,x+a+w,y+b+h,z+c+d,opt(col,m,move,alpha));
    }
    function tube(pts,r,col,move){S.pipe(pts.map(world),r,opt(col,M.steel,move));}
    function trace(id,pts,r,col,move,alpha){
      if(id==='tcs'&&door)id='rdhx';
      var o=opt(col,0,move,alpha||220);o.rackFlow=move?2:1;o.seg=6;
      var points=pts.map(world);
      if(id==='air'||id==='returnAir'){
        var tint=id==='air'?ice:warm;
        // Share the real tray polyline so rotation into the opposite row also rotates the waves.
        model.wind.push({gr:X.gid[id],rack:true,tray:!!move,paths:[{pts:points}],size:move?.103:.16,
          spd:move?.154:.31,per:2,c0:tint,c1:tint});
      }else S.flow(X.gid[id],points,r,col,o);
      model.paths.push({id:id,pts:points,tray:!!move});
      via[id]=(via[id]||0)+1;
    }
    function disk(aa,bb,cc,r,h,col,move){S.cyl(x+aa,y+bb,z+cc,r,h,opt(col,M.steel,move));}
    var tcs=dlc||door||bath,cy=T?T[1]-y+.022:rh*.58,back=rd-.08;
    function terminal(j){return rw*((X.rackSlot.face==='e')!==(j===1)?.68:.32);}
    var A=terminal(0),B=terminal(1);
    var front=.04, rear=rd-.115, top=rh-.18, bladeZ=rw/2;
    // Rack inlets, return header, couplings and actual tray outlets. From above in the row.
    if(tcs){
      [A,B].forEach(function(zz,j){
        var col=j?warm:cool,hh=door?.115:.154,at=door?rd+.024:back;
        var line=[[back,rh-.16,zz],[at,top-.06,zz],[at,hh,zz]];
        if(door)line[2][2]=j?rw-.065:.065;
        if(door)line.splice(2,0,[at,top-.085,line[2][2]]);
        if(j)line.reverse();
        tube(line,.020,G.mul(col,.46));trace('tcs',line,.0235,col);
        for(var n=0;n<4;n++){
          var dy=top-.024*n;
          disk(back,dy,zz,n%2?.025:.022,.018,n===1?col:alloy);
        }
        mark(j?'return':'inlet',[back,top-.032,zz]);
        P.sign(S,x+back+.028,y+top-.068,z+zz,.071,.037,16,j?151:150,'int','rackopen',f);
      });
    }
    if(dlc){
      bays.filter(function(v){return v.kind==='server'||v.kind==='gpu8'||gb&&v.kind==='switch'&&v.y<rh*.75;}).forEach(function(v,i){
        [A,B].forEach(function(zz,j){
          var col=j?warm:cool,yy=v.y+Math.min(v.h/2,.053),tip=zz+(j?1:-1)*.054;
          var pts=[[back,yy,zz],[back+.037,yy,zz],[back+.046,yy,tip],[rear+.012,yy,tip],[rear-.013,yy,tip]];
          tube(pts,.0065,dark);
          S.cylH('x',x+rear-.014,x+rear+.028,z+tip,y+yy,.0115,opt(i%2?steel:alloy,M.steel));
          S.cylH('x',x+rear+.015,x+rear+.025,z+tip,y+yy,.0124,opt(col,M.steel));
          if(j)pts.reverse();
          trace('tcs',pts,.0074,col);
          if(Math.abs(v.y-(T?T[1]-y:0))<.01){
            mark(j?'outQD':'inQD',[back+.05,yy,tip]);
            // Pulses through the installed server's internal branches, separated at the dry breaks in the extended illustration.
            var port=[rear-.013,yy,tip], zz2=j?rw-.099:.099;
            var run=[port,[rd-.24,yy,tip],[rd-.31,yy,zz2],[model.stroke+.055,v.y+.041,zz2]];
            if(j)run.reverse();
            tube(run,.0046,trim);trace('tcs',run,.0055,col);
          }
        });
      });
      // Leak rope and drain tray terminate in a supervised input.
      box(rear-.02,.107,.12,.12,.014,rw-.24,steel,M.steel);
      tube([[back+.02,.126,.121],[back+.02,.126,rw-.12],[back+.02,.21,rw-.12]],.0047,amber);
      box(back+.004,.2,rw-.15,.035,.048,.052,dark,M.steel);
      box(back+.04,.216,rw-.143,.004,.012,.012,green,M.glow);
      trace('mon',[[back+.04,.225,rw-.12],[rd-.017,.225,rw-.12],[rd-.017,top,rw-.12],[rd-.017,top,rw*.5]],.0058,green);
      mark('leak',[back+.04,.221,rw-.13]);
    }
    if(door&&!X.meterAccess){
      // Rear door: an indirect water-to-air coil. The water never touches the electronics.
      var ax=rd+.024, count=20, rise=(rh-.51)/count;
      box(rd-.012,.18,.032,.045,rh-.37,rw-.064,dark,M.fins);
      for(var i=0;i<56;i++) box(rd+.035,.236,.079+(rw-.162)*i/56,.014,rh-.48,.0024,steel,M.steel);
      for(var branch=0;branch<4;branch++){
        var pts=[[ax,.24+branch*5*rise,.065]];
        for(var i=0;i<5;i++){
          var yy=.24+(i+5*branch)*rise;
          pts.push([ax+.036,yy,i%2?rw-.096:.096],[ax+.036,yy,i%2?.096:rw-.096]);
        }
        pts.push([ax,.24+(branch*5+4)*rise,rw-.065]);
        tube(pts,.013,copper);
        trace('tcs',pts.slice(0,7),.0145,cool);trace('tcs',pts.slice(6),.0145,warm);
      }
      mark('coil',[ax+.04,rh*.51,rw*.54]);
      for(var i=0;i<5;i++){
        var yy=.35+i*(rh-.64)/5;
        trace('returnAir',[[rear,yy,rw*.52],[ax+.055,yy,rw*.52]],.018,warm,false,150);
        trace('air',[[ax+.055,yy,rw*.52],[ax+.31,yy+.06,rw*.52]],.016,ice,false,156);
      }
    }
    // Rear covers, patch field, ventilation and blanking panels. Sparse cabinets
    // retain service space behind the unused U positions.
    bays.forEach(function(v){
      var h=Math.min(.134,v.h-.005),mid=v.y+v.h*.5;
      if(h<.01)return;
      box(rear-.012,mid-h/2,.103,.019,h,rw-.206,trim,M.grille);
      for(var i=0;i<2;i++){
        var a=i?rw-.186:.133;
        box(rear+.008,mid-.017,a,.008,.033,.053,steel,M.steel);
        box(rear+.017,mid-.012,a+.005,.005,.024,.041,dark,M.mesh);
        box(rear+.023,mid+.003,a+.008,.003,.005,.006,i?green:amber,M.glow);
      }
      if(v.kind==='pshelf')P.sign(S,x+rear+.013,y+mid,z+rw*.5+.096,.091,.03,16,187,'int','rackopen',f);
    });
    var last=bays[bays.length-1],blank=last?last.y+last.h:.12;
    for(var yy=blank;yy<rh-.083;yy+=.089){
      var hh=Math.min(.086,rh-.062-yy);
      box(rear-.228,yy,.055,.011,hh,rw-.11,dark,M.grille);
      box(rear-.215,yy+.004,.064,.007,.006,rw-.128,trim,M.steel);
    }
    // The sockets and their mating cords are part of the selected cabinet.
    (I.feeds===1?[0]:[0,1]).forEach(function(j){
      var zz=(X.rackSlot.face==='e')!==(j===1)?rw-.064:.064,col=j?blue:amber,px=rd-.042;
      var sp=I.shelf?bays.filter(function(v){return v.kind==='pshelf';}):bays.filter(function(v){return v.kind!=='patch'&&v.kind!=='blank';});
      box(px-.032,.16,zz-.026,.043,rh-.31,.052,dark,M.steel);
      box(px+.011,.16,zz-.025,.005,rh-.31,.01,col,M.steel);
      var cable=[[rd*.5,rh+.51,zz],[px,rh+.51,zz],[px,rh-.02,zz],[px,rh-.146,zz],[px,.18,zz]];
      tube(cable.slice(2),.009,dark);trace('bus',cable.slice(2),.011,col);
      // Local monitor above the outlet bank, connected to the rack inlet.
      box(px-.012,rh-.215,zz-.046,.069,.163,.092,steel,M.steel);
      box(px+.057,rh-.211,zz-.043,.01,.154,.086,dark);
      box(px+.068,rh-.211,zz-.04,.002,.008,.08,col,M.glow);
      P.sign(S,x+px+.068,y+rh-.082,z+zz,.079,.029,16,I.shelf?185+j:144+j,'int','rackopen',f);
      P.sign(S,x+px+.068,y+rh-.151,z+zz,.078,.079,16,182,'int','rackopen',f);
      box(px+.068,rh-.111,zz-.032,.003,.006,.013,green,M.glow);
      box(px+.068,rh-.111,zz-.014,.003,.006,.013,col,M.glow);
      mark(j?'meterB':'meterA',[px+.07,rh-.151,zz]);
      var sz=zz<rw/2?1:-1, outlets=Math.max(sp.length,24);
      for(var port=0;!I.shelf&&port<outlets;port++){
        var height=.244+(rh-.552)*port/(outlets-1);
        box(px+.012,height-.019,zz-.02,.011,.038,.039,steel,M.steel);
        box(px+.024,height-.016,zz-.018,.003,.032,.035,dark);
        for(var pin=-1;pin<=1;pin++)box(px+.028,height-.006+(pin?-.003:.004),zz+pin*.009-.002,.002,.011,.004,steel);
        box(px+.017,height+.02,zz-.016,.006,.005,.016,col,M.steel);
      }
      sp.forEach(function(v,i){
        var yy=v.y+v.h*.48;
        var py=I.shelf?yy:.244+(rh-.552)*Math.round((i+1)*(outlets-1)/sp.length)/(outlets-1);
        box(px+.025,py-.014,zz-.014,.023,.028,.028,trim,M.steel);
        box(px+.048,py-.011,zz-.012,.014,.022,.023,col);
        var lead=[[px+.061,py,zz],[px+.077,py,zz],[px+.085,py-.012,zz+sz*.032],
          [px+.071,yy-.019,zz+sz*.066],[rear+.026,yy,zz+sz*.08]];
        box(rear-.003,yy-.018,zz+sz*.08-.026,.017,.036,.052,steel,M.grille);
        box(rear+.014,yy-.011,zz+sz*.08-.014,.013,.022,.028,dark);
        box(rear+.028,yy+.008,zz+sz*.08-.012,.002,.006,.012,green,M.glow);
        tube(lead,.0053,dark);trace('bus',lead,.0058,col);
        if(I.shelf) trace('bus',[lead[4],[rear,yy,bladeZ]],.006,amber);
      });
      mark(j?'feedB':'feedA',[px+.019,rh*.71,zz]);
    });
    if(I.shelf){
      box(rear+.005,.17,bladeZ-.019,.038,rh-.36,.038,copper,M.steel);
      trace('bus',[[rear+.045,top,bladeZ],[rear+.045,.181,bladeZ]],.009,amber);
      bays.filter(function(v){return v.kind==='server'||v.kind==='switch'||v.kind==='gpu8'||v.kind==='disk';}).forEach(function(v,i){
        var yy=v.y+v.h/2;
        trace('bus',[[rear+.045,yy,bladeZ],[rear-.009,yy,bladeZ]],.005,amber);
        box(rear+.01,yy-.011,bladeZ+.03,.031,.022,.055,i%2?steel:dark,M.grille);
      });
      P.sign(S,x+rear+.047,y+top+.036,z+bladeZ,.12,.032,16,189,'int','rackopen',f);
      box(rear+.024,top+.036,bladeZ-.062,.043,.043,.124,trim);
      mark('dcbar',[rear+.044,rh*.52,bladeZ]);
    }
    [0,1].forEach(function(j){
      var zz=rw/2-.04-j*.021;var col=j?pink:violet;
      var path=[[rd*.45,rh+.29,zz],[rd-.014,rh+.29,zz],[rd-.014,top-.048,zz],[rd-.07,top-.048,zz],[rd-.036,top-.103,zz],[rd-.036,cy,zz],[rear-.028,cy,zz]];
      tube(path,.0057,G.mul(col,.57));
      trace(j?'fibre2':'fibre',j?path.reverse():path,.0074,col);
      mark(j?'tx':'rx',[rd-.02,cy,zz]);
    });
    if(!T)return;
    // One mounted tray with its lid omitted for inspection. Only this unit gets the full board mesh.
    var yb=T[1]-y, start=.065, depth=rw-.13, boardWidth=.685;
    var gpu=platform.cat==='AI'?(platform.spr>1?Math.min(8,Math.round(platform.gpu/platform.spr)||4):4):0;
    var rows=gpu>=6?4:2, pitch=(depth-.062)/rows;
    function loc(p){return [p[0],yb+p[1],start+p[2]];}
    function label(id,p){mark(id,loc(p),true);}
    function slab(xx,yy,zz,w,h,d,c,m,a){box(xx,yb+yy,start+zz,w,h,d,c,m,true,a);}
    function pin(xx,yy,zz,r,h,col){disk(xx,yb+yy,start+zz,r,h,col,true);}
    function path(id,pts,r,col,pipe,alpha){
      var pp=pts.map(loc);
      if(pipe)tube(pp,r*.88,pipe,true);
      trace(id,pp,r,col,true,alpha);
    }
    slab(-.63,0,0,boardWidth,.005,depth,steel,M.steel);
    slab(-.613,.005,.014,.643,.006,depth-.028,pcb);
    slab(-.635,.003,.003,.018,.038,depth-.006,dark,M.grille);
    [0,depth-.013].forEach(function(zz){
      slab(-.626,0,zz,.671,.042,.013,alloy,M.steel);
      slab(-.625,.03,zz,.669,.005,.011,steel,M.steel);
      for(var k=0;k<9;k++)pin(-.595+k*.076,.042,zz+.006,.0036,.002,dark);
    });
    for(var j=0;j<2;j++){
      for(var i=0;i<11;i++)slab(-.49,.011,.016+i*.0013+j*(depth-.047),.49,.0006,.00048,brass,M.steel);
      var yy=.015,zp=j?depth-.024:.024;
      slab(-.62,.009,zp-.006,.038,.024,.012,alloy,M.steel);
      pin(-.61,.035,zp,.004,.003,dark);
    }
    // Front modules, fans, copper heat spreaders, electrical contacts and connectors.
    for(var i=0;i<6;i++){
      var v=.034+i*(depth-.063)/6,fw=(depth-.071)/6,cc=v+fw*.5;
      slab(-.606,.011,v,.071,.033,fw,dark,M.grille);
      slab(-.602,.044,v+.004,.064,.001,fw-.009,steel,M.steel);
      slab(-.598,.045,v+.008,.032,.001,fw*.45,alloy);
      for(var nl=0;nl<6;nl++)slab(-.596+nl*.004,.046,v+.01,.0016,.0007,fw*.32,dark);
      slab(-.642,.012,v+.006,.008,.012,.016,i%2?green:ice,M.glow);
      var fr=Math.min(.022,fw*.42);
      slab(-.534,.011,cc-fr-.003,.041,.041,2*fr+.006,chip,M.grille);
      pin(-.514,.052,cc,fr*.87,.0018,dark);
      P.hoop(S,x-.514,y+yb+.054,z+start+cc,'y',fr*.91,.0015,opt(steel,M.steel,true),14);
      pin(-.514,.054,cc,.005,.002,alloy);
      for(var m=0;m<6;m++){
        var a=m*Math.PI/3;
        P.rod(S,world(loc([-.514,.055,cc])),world(loc([-.514+fr*.74*Math.cos(a),.055,cc+fr*.74*Math.sin(a)])),.002,opt(steel,M.steel,true));
      }
    }
    label('fan',[-.514,.057,.034+(depth-.063)*.25]);
    // Board power conversion, capacitance, memory and a pair of network ports.
    for(var k=0;k<rows*6;k++){
      var zz=.037+k*(depth-.069)/(rows*6);
      slab(-.121,.012,zz,.084,.007,.008,k%2?blue:dark);
      slab(-.119,.019,zz+.003,.079,.02,.0025,pcb);
      for(var q=0;q<5;q++)slab(-.117+q*.015,.022,zz+.0005,.012,.014,.0022,chip,M.steel);
      slab(-.122,.014,zz,.005,.025,.008,alloy,M.steel);
      pin(-.478,.011,zz,.005,.012,steel);
      pin(-.478,.023,zz,.005,.001,alloy);
      slab(-.468,.012,zz-.004,.009,.009,.009,dark,M.steel);
    }
    label('memory',[-.083,.04,depth*.7]);
    [0,1].forEach(function(j){
      var nz=depth*.5+(j?.022:-.022);
      slab(-.029,.012,nz-.015,.073,.018,.03,alloy,M.steel);
      slab(-.025,.03,nz-.012,.035,.005,.024,dark,M.fins);
      slab(.032,.029,nz-.008,.011,.004,.008,j?ice:green,M.glow);
      var line=[[.052,.029,nz],[-.012,.037,nz],[-.038,.044,nz],[-.083,.044,nz],[-.136,.034,nz],[-.288,.034,nz]];
      path(j?'fibre2':'fibre',j?line.reverse():line,.0036,j?pink:violet,dark);
      var iz=j?depth-.04:.04;
      slab(-.031,.012,iz-.01,.077,.017,.02,copper,M.steel);
      path('bus',[[.049,.032,iz],[-.14,.032,iz],[-.465,.032,iz],[-.465,.029,depth*.5]],.0032,j?blue:amber,brass);
    });
    label('nic',[-.011,.04,depth*.5]);label('power',[-.463,.029,depth*.48]);
    function chipPlate(cx,mid,width,span,isGpu,detail){
      var x0=cx-width*.5,z0=mid-span*.5,fill=dlc?copper:alloy;
      slab(x0-.005,.011,z0-.004,width+.01,.006,span+.008,chip,M.steel);
      slab(x0,.017,z0,width,.004,span,brass,M.steel);
      slab(x0+.005,.021,z0+.005,width-.01,.004,span-.01,fill,M.steel);
      for(var j=0;j<2;j++)for(var k=0;k<2;k++){
        var sx=x0+.003+j*(width-.006),sz=z0+.003+k*(span-.006);
        pin(sx,.021,sz,.0034,.005,steel);pin(sx,.026,sz,.002,.0008,dark);
      }
      for(var j=0;j<7;j++){
        slab(x0+.006+(width-.017)*j/6,.011,z0-.008,.006,.006,.004,chip);
        slab(x0+.006+(width-.017)*j/6,.011,z0+span+.004,.006,.006,.004,steel);
      }
      var id=isGpu?'gpu':'cpu';model.counts[id]++;
      if(!marks[id])label(id,[cx,.042,mid]);
      if(detail){
        model.focus=[cx,mid,width,span];
        label('package',[cx,.022,mid]);label('fin',[cx,.039,mid]);
      }
      if(dlc){
        model.counts.cooled++;
        // A parallel microchannel example. Cold header, inlet plenum, heated channels and return plenum.
        var iz=z0+.013,oz=z0+span-.013,lim=width*.5-.012,sz=mid-pitch*.5+.012,rz=mid+pitch*.5-.012;
        var q1=[[cx,.046,sz],[cx,.046,iz],[cx,.029,iz]],q2=[[cx,.029,oz],[cx,.046,oz],[cx,.046,rz]];
        [iz,oz].forEach(function(e,i){
          pin(cx,.025,e,.0068,.012,alloy);pin(cx,.037,e,.0059,.004,i?warm:cool);
          var cc=i?warm:cool;
          for(var sign=-1;sign<=1;sign+=2){
            var dist=[[cx,.029,e],[cx+sign*lim,.029,e]];
            path('tcs',i?dist.reverse():dist,.003,cc,G.mul(cc,.5));
          }
        });
        path('tcs',q1,.0038,cool,G.mul(cool,.48));path('tcs',q2,.0038,warm,G.mul(warm,.51));
        for(var h=0;h<11;h++){
          var sx=cx+lim*(h/5-1),w=lim*.073;
          slab(sx-w,.025,iz+.003,w*2,.005,oz-iz-.006,brass,M.steel);
          if(h===10)break;
          var dx=sx+lim/10,rt=Math.min(.002,lim*.077);
          path('tcs',[[dx,.029,iz],[dx,.029,mid]],rt,cool);
          path('tcs',[[dx,.029,mid],[dx,.029,oz]],rt,warm);
        }
        if(detail){
          label('plenumIn',[cx,.034,iz]);label('plenumOut',[cx,.034,oz]);
          label('channels',[cx-lim*.6,.033,mid]);
        }
        // Fitted cover on the remaining cold plates. Sight windows keep their flow visible.
        slab(x0+.004,.025,z0+.004,.005,.009,span-.008,alloy,M.steel);
        slab(x0+width-.009,.025,z0+.004,.005,.009,span-.008,alloy,M.steel);
        if(!detail)slab(x0+.008,.033,z0+.008,width-.016,.001,span-.016,steel,M.glass,.21);
      }else{
        for(var n=0;n<15;n++)slab(x0+.007,.025,z0+.007+n*(span-.016)/14,width-.014,.018,.0014,alloy,M.steel);
      }
      path('bus',[[-.465,.028,z0-.005],[cx,.028,z0-.005],[cx,.026,z0+.002]],.0019,amber,brass);
      var sp=[[x0,.023,z0],[x0,.016,z0-.011],[-.135,.016,z0-.011],[-.135,.02,depth*.5],[-.012,.037,depth*.5]];
      path('mon',sp,.0015,green,trim);
      slab(x0-.004,.016,z0-.004,.009,.007,.008,trim);
    }
    var feedX=-.139,retX=-.153;
    for(var k=0;k<rows;k++){
      var mid=.031+pitch*(k+.5),span=Math.min(.134,pitch-.043),zIn=mid-pitch*.5+.012,zOut=mid+pitch*.5-.012;
      if(gpu){
        chipPlate(-.403,mid,.103,span,true,k===0);
        chipPlate(-.222,mid,.103,span,true,false);
      }
      if(k<2)chipPlate(-.313,mid,gpu?.067:.125,span,false,!gpu&&!k);
      if(dlc){
        var end=gpu?-.403:-.313;
        path('tcs',[[feedX,.061,zIn],[feedX-.006,.046,zIn],[end,.046,zIn]],.0044,cool,trim);
        path('tcs',[[end,.046,zOut],[retX,.046,zOut],[retX,.067,zOut]],.0044,warm,dark);
      }
      var az=mid+.018;
      if(!bath)path('air',[[-.669,.055,az],[-.514,.06,az],[-.452,.053,az],[-.313,.05,az]],.006,ice,null,175);
      if(!bath)path('returnAir',[[-.313,.05,az],[-.171,.05,az],[-.058,.055,az],[.067,.058,az]],.006,warm,null,175);
    }
    if(dlc){
      var inT=.034,outT=depth-.034,side0=.043,side1=depth-.043;
      path('tcs',[[.055,.041,inT],[-.027,.041,inT],[feedX,.061,side0],[feedX,.061,side1-pitch+.024]],.0056,cool,trim);
      path('tcs',[[retX,.067,side0+pitch-.024],[retX,.067,side1],[-.027,.041,outT],[.055,.041,outT]],.0056,warm,dark);
      [inT,outT].forEach(function(v,j){
        var p=loc([.031,.041,v]);ports.push(world(p));
        S.cylH('x',x+.011,x+.043,z+p[2],y+p[1],.0098,opt(alloy,M.steel,true));
        S.cylH('x',x+.021,x+.026,z+p[2],y+p[1],.0104,opt(j?warm:cool,M.steel,true));
      });
      label('branchIn',[feedX,.062,side0]);label('branchOut',[retX,.068,side1]);
    }
    // An immersion option represents heat picked up by the dielectric bath, without cold plates.
    if(bath){
      slab(-.624,.006,.007,.66,.057,depth-.014,cool,M.glass,.18);
      for(var i=0;i<4;i++){
        var zz=.065+i*(depth-.13)/4;
        path('tcs',[[.044,.019,zz],[-.446,.018,zz],[-.447,.037,zz]],.005,cool);
        path('tcs',[[-.447,.037,zz],[-.42,.05,zz],[-.15,.051,zz],[.046,.054,zz]],.005,warm);
      }
    }
  }
  g.DCTray={build:build};
})(window);
