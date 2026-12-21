/* Instanced staff. Metre coordinates, facing +Z. Profiles describe cross sections
   along limbs and the contours of clothes and faces. Joint IDs are read by VS_ACT. */
(function(g){
  'use strict';
  var GE=g.DC3DGeo, rgb=GE.rgb, mix=GE.mix, mul=GE.mul;
  var hair=rgb('#261E1D'), sole=rgb('#151A20'), boot=rgb('#37312E'), pants=rgb('#295479'),
      tape=rgb('#CAD5D6'), seam=rgb('#162534'), zipper=rgb('#596574'), white=rgb('#F1F3F2'),
      lime=rgb('#CFDC46'), shell=rgb('#F4BC32'), blue=rgb('#2571A9');
  function model(AM,type) {
    var a=new AM(), seated=type==='operator', reading=type==='inspector', ppe=reading||type==='worker';
    var skin=rgb(seated?'#BC8367':reading?'#C68B68':ppe?'#AE7859':'#BD8561');
    var base=seated?-.36:0, body=seated?20:16, head=seated?17:reading?19:15;
    // Construct smooth rings with shared vertices. r = [y, half width, half depth, centre z, centre x].
    function form(r,c,id,n,warp){
      var start=a.v.length;
      n=n||12;
      for(var i=0;i<r.length;i++){
        var p=r[i];
        for(var j=0;j<n;j++){
          var theta=j*Math.PI*2/n, x=Math.sin(theta),z=Math.cos(theta);
          var v=[(p[4]||0)+p[1]*x,p[0],(p[3]||0)+p[2]*z];
          if(warp)warp(v,x,z,i,theta);
          a.v.push({p:v,n:[0,0,0],c:typeof c==='function'?c(i,x,z):c,f:id});
        }
      }
      function point(i,j){return start+i*n+(j+n)%n;}
      function delta(k,l){return a.v[k].p.map(function(t,h){return t-a.v[l].p[h];});}
      for(var i=0;i<r.length;i++)for(var j=0;j<n;j++){
        var k=point(i,j), l=point(i,j+1), tangent=delta(l,point(i,j-1));
        var dy=delta(point(Math.min(r.length-1,i+1),j),point(Math.max(0,i-1),j));
        a.v[k].n=GE.norm(GE.cross(tangent,dy));
        if(i)a.ix.push(k-n,l-n,k,l-n,l,k);
        if((i===0||i===r.length-1)&&j>0&&j<n-1){
          a.ix.push(point(i,0),i?k:l,i?l:k);
        }
      }
    }
    function oval(x,y,z,w,h,d,col,id,n){
      var r=[];
      for(var i=-3;i<=3;i++){
        var t=i*.514, f=Math.cos(t);
        r.push([y+h*Math.sin(t),w*f,d*f,z,x]);
      }
      form(r,col,id,n||10);
    }
    // A tapered sweep for bent sleeves, seams, fingers, boot laces and eyewear.
    function cord(path,col,id,n){
      n=n||7; var start=a.v.length;
      path.forEach(function(p,i){
        var b=path[Math.max(0,i-1)],e=path[Math.min(i+1,path.length-1)];
        var d=GE.norm([e[0]-b[0],e[1]-b[1],e[2]-b[2]]);
        var u=GE.norm(GE.cross(d,Math.abs(d[0])>.95?[0,1,0]:[1,0,0])),v=GE.cross(d,u);
        for(var j=0;j<n;j++){
          var t=j*2*Math.PI/n,k=start+i*n+j,l=start+i*n+(j+1)%n;
          var normal=u.map(function(x,b){return x*Math.cos(t)+v[b]*Math.sin(t);});
          a.v.push({p:normal.map(function(x,b){return p[b]+x*p[3];}),n:normal,c:col,f:id});
          if(i)a.ix.push(k-n,l-n,k,l-n,l,k);
        }
      });
    }
    // Lace-up safety shoes, trouser cuffs, bent knees, shaped thighs and cargo pockets.
    [-1,1].forEach(function(s,i){
      var id=seated?20:11+i,x=s*(seated?.106:.097), z=seated?.385:reading?.056*s:0;
      function leg(r,col){
        form(r.map(function(q){return [q[0],q[1],q[2],z+(q[3]||0),x+(q[4]||0)*s];}),col,id,12);
      }
      leg([[.002,.058,.13,.044],[.012,.061,.14,.044],[.032,.06,.14,.044]],sole);
      leg([[.032,.06,.138,.044],[.064,.058,.129,.041],[.082,.052,.116,.032],[.106,.051,.079,0],[.157,.049,.061,-.008]],ppe?boot:sole);
      for(var j=0;j<4;j++)cord([[x-.03,.079+j*.009,z+.126-j*.016,.003],[x,.086+j*.009,z+.137-j*.016,.003],[x+.03,.079+j*.009,z+.126-j*.016,.003]],zipper,id,5);
      var lower=[[.109,.064,.077,-.011],[.126,.074,.08,-.009],[.151,.065,.071],[.175,.068,.082,-.006],[.222,.06,.067,-.012],[.32,.071,.086,-.014],[.404,.071,.078],[.453,.068,.083,.019],[.48,.075,.088,.02]];
      if(seated){
        leg(lower.concat([[.54,.073,.076,.018],[.597,.053,.058]]),pants);
        cord([[x,.525,z+.026,.066],[x,.536,z-.02,.085],[x,.551,.19,.095],[x,.563,.017,.097]],pants,id,12);
      }else{
        leg(lower.concat([[.5,.075,.085,.035],[.527,.071,.077,.016],[.61,.077,.087,.013],[.725,.088,.105,.006],[.811,.089,.113,.002,-.006],[.924,.088,.113,-.012,-.015]]),pants);
        a.box(x+s*.078-.014,.595,z-.044,x+s*.078+.014,.739,z+.062,mul(pants,1.12),id);
        a.box(x+s*.087-.01,.705,z-.052,x+s*.087+.01,.738,z+.068,seam,id);
      }
      if(ppe)leg([[.213,.063,.072,-.012],[.24,.064,.074,-.013]],tape);
    });
    function torso(r,c,id,n,warp){
      form(r.map(function(q){return [q[0]+base,q[1],q[2],q[3]||0,q[4]||0];}),c,id||body,n||18,warp);
    }
    torso([[.796,.114,.091,-.008],[.846,.17,.125,-.013],[.94,.166,.115],[1.01,.154,.11]],pants);
    torso([[.945,.17,.119],[.985,.165,.118]],sole);
    a.box(-.034,.949+base,.117,.034,.98+base,.126,zipper,body);
    var shirt=[[.988,.164,.114],[1.014,.173,.123],[1.037,.164,.115],[1.061,.165,.118],[1.13,.16,.111],[1.25,.182,.124],[1.31,.192,.124],[1.355,.2,.112],[1.39,.211,.092],[1.418,.181,.082],[1.452,.084,.062]];
    torso(shirt,null,body,22,function(v,x,z,i,t){v[2]+=.004*Math.sin(t*10+i*.3);});
    torso([[1.405,.066,.06],[1.492,.056,.054,.01],[1.55,.059,.064,.008]],mul(skin,.88));
    torso([[1.414,.084,.079],[1.45,.079,.072],[1.468,.076,.066]],ppe?seam:blue);
    var jacket=ppe?lime:blue, sleeve=reading?rgb('#2778B8'):rgb('#136C8B'),helmet=reading?shell:rgb('#FF8A26');
    if(ppe){
      torso([[1.034,.176,.126],[1.073,.174,.126]],tape);
      torso([[1.092,.171,.121],[1.104,.17,.121]],lime);
    }
    cord([[0,.992+base,.118,.005],[0,1.16+base,.119,.005],[0,1.29+base,.13,.005],[0,1.372+base,.116,.005],[0,1.445+base,.068,.004]],seam,body);
    [-1,1].forEach(function(s,i){
      if(ppe){
        var line=[[.089,1.071,.105],[.095,1.196,.103],[.103,1.318,.11],[.108,1.398,.083],[.113,1.439,.014],[.11,1.41,-.079],[.105,1.299,-.11],[.091,1.072,-.105]];
        for(var j=1;j<line.length;j++){
          function pt(q,t){return [s*(q[0]+t),q[1],q[2]-t*.47*Math.sign(q[2])];}
          var b=line[j-1],e=line[j],w=.022;
          a.tri(pt(b,-w),pt(b,w),pt(e,-w),tape,body);
          a.tri(pt(b,w),pt(e,w),pt(e,-w),tape,body);
        }
      }
      // Sleeve and forearm are separate sweeps, joined at the elbow.
      var arm=reading||seated?body:13+i, x=s*.224;
      var sy=1.368+base, ey=(reading?1.088:1.094)+base;
      var ez=reading||seated?.086:-.015;
      cord([[s*.161,sy+.037,0,.041],[s*.194,sy+.015,0,.067],[s*.212,sy-.053,.004,.069],[s*.224,sy-.141,0,.057],[x,ey+.04,ez*.78,.055],[x,ey,ez,.051]],ppe?sleeve:null,arm,12);
      oval(x,ey,ez,.054,.05,.052,ppe?sleeve:null,arm);
      if(ppe)cord([[x,sy-.132,.004,.062],[x,sy-.162,.012,.061]],tape,arm,12);
      var wy=seated?.795:reading?1.159:.845,wz=seated?.384:reading?.342:.093,wx=s*(seated?.15:reading?.149:.233);
      var wrist=[wx,wy,wz,.041],cuff=[wx*.88+x*.12,wy*.88+ey*.12,wz*.88+ez*.12,.044];
      cord([[x,ey,ez,.051],[x,ey*.65+wy*.35,ez*.65+wz*.35,.056],cuff,wrist],ppe?sleeve:null,arm,12);
      cord([cuff,wrist],mul(seam,1.55),arm,12);
      if(reading||seated){
        var hx=s*(reading?.132:.125), hy=seated?.798:1.166, hz=wz+.043;
        oval(hx,hy,hz,.037,.029,.057,skin,arm);
        for(var j=0;j<4;j++){
          var xx=reading?hx: hx+(j-1.5)*.016,yy=reading?hy-.029+j*.014:hy;
          cord([[xx,yy,hz,.011],[xx,yy,hz+.05,.009],[xx-(reading?s*.034:0),yy-.011,hz+.075,.006]],skin,arm);
        }
        oval(hx-s*.027,hy+.018,hz+.012,.012,.014,.036,skin,arm);
      }else{
        oval(wx,.785,.11,.029,.072,.043,skin,arm);
        for(var j=0;j<4;j++)oval(wx,.724+.005*Math.abs(j-2),.087+.016*j,.011,.044,.011,skin,arm,7);
        oval(wx-s*.024,.78,.143,.013,.042,.016,skin,arm);
      }
    });
    // Clip, ID card, radio and inspection tablet.
    a.box(-.125,1.205+base,.122,-.044,1.261+base,.131,white,body);
    a.box(-.125,1.248+base,.13,-.044,1.26+base,.133,blue,body);
    a.box(-.121,1.211+base,.13,-.099,1.241+base,.133,zipper,body);
    a.box(-.093,1.228+base,.13,-.05,1.234+base,.133,seam,body);
    if(ppe){
      a.box(.067,1.193,.109,.126,1.3,.139,seam,body);
      a.box(.074,1.27,.14,.118,1.292,.143,blue,body);
      for(var j=0;j<5;j++)a.box(.073,1.207+j*.009,.139,.12,1.21+j*.009,.141,zipper,body);
      cord([[.112,1.3,.125,.005],[.126,1.389,.123,.003]],sole,body);
    }
    if(reading){
      var first=a.v.length;
      a.box(-.133,1.096,.394,.133,1.269,.412,sole,body);
      a.box(-.124,1.104,.39,.124,1.261,.398,blue,body);
      a.box(-.127,1.102,.411,.127,1.263,.415,zipper,body);
      a.box(-.12,1.232,.415,-.096,1.256,.42,sole,body);
      for(var j=0;j<6;j++)a.box(-.106,1.12+j*.02,.387,.063+j*.005,1.127+j*.02,.391,j===4?lime:tape,body);
      for(var i=first;i<a.v.length;i++){
        var vertex=a.v[i], p=vertex.p,dy=p[1]-1.18,dz=p[2]-.406;
        p[1]=1.18+dy*.66-dz*.751;p[2]=.406+dz*.66+dy*.751;
        var n=vertex.n;vertex.n=[n[0],n[1]*.66-n[2]*.751,n[2]*.66+n[1]*.751];
      }
    }
    // Jaw, cheeks, eye sockets and forehead. Model the bridge and tip of the nose in the skin surface.
    var headR=[[1.497,.022,.036,.061],[1.503,.041,.059,.047],[1.522,.057,.073,.034],[1.541,.063,.082,.027],[1.559,.072,.087,.021],[1.58,.078,.092,.015],[1.599,.08,.093,.012],[1.615,.081,.091,.011],[1.633,.082,.094,.012],[1.66,.083,.094,.01],[1.697,.074,.085,.006],[1.725,.052,.065,.004],[1.74,.009,.015]];
    torso(headR,function(i,x,z){return mul(skin,1-(i<2?.12:0)-(i===7?.1:0)-.08*Math.abs(x));},head,44,function(v,x,z,i){
      if(z<0)return;
      var nose=[0,0,0,.001,.006,.028,.017,.009,.004,0,0,0,0][i];
      v[2]+=nose*Math.exp(-x*x*27)+.004*Math.exp(-Math.pow((Math.abs(x)-.52)*4,2))*(i===5||i===6?1:0);
    });
    function face(x,y,z,w,h,d,c){oval(x,y+base,z,w,h,d,c,head,12);}
    [-1,1].forEach(function(s){
      face(s*.079,1.585,.003,.012,.031,.019,skin);
      face(s*.086,1.585,.012,.006,.018,.01,mul(skin,.76));
      face(s*.013,1.569,.111,.009,.007,.008,skin);
      face(s*.011,1.567,.117,.004,.002,.002,hair);
      face(s*.033,1.611,.095,.016,.005,.006,mix(skin,white,.68));
      face(s*.032,1.611,.1,.005,.005,.002,hair);
      cord([[s*.012,1.625+base,.108,.002],[s*.034,1.632+base,.101,.004],[s*.055,1.627+base,.084,.002]],hair,head,6);
      if(ppe){
        face(s*.035,1.611,.107,.032,.017,.004,rgb('#38454A'));
        cord([[s*.004,1.623,.112,.003],[s*.065,1.624,.108,.004],[s*.084,1.618,0,.003]],sole,head);
      }
    });
    if(ppe)cord([[-.015,1.618,.115,.003],[.015,1.618,.115,.003]],sole,head);
    face(0,1.541,.108,.023,.004,.003,mix(skin,rgb('#713629'),.48));
    face(0,1.542,.111,.021,.001,.001,hair);
    face(0,1.646,-.033,.086,.093,.071,hair);
    face(0,1.694,.007,.086,.054,.098,hair);
    if(seated)face(0,1.637,-.1,.059,.06,.054,hair);
    if(ppe){
      torso([[1.655,.096,.115],[1.667,.1,.117],[1.71,.091,.109],[1.747,.066,.082],[1.76,.032,.048],[1.764,.009,.01]],helmet,head,24);
      torso([[1.65,.106,.137,.022],[1.655,.109,.143,.022],[1.662,.1,.128,.016]],helmet,head,24);
      for(var i=-1;i<=1;i++)cord([[.032*i,1.668,.109,.005],[.03*i,1.72,.091,.007],[.027*i,1.755,.035,.008],[.027*i,1.756,-.033,.008],[.031*i,1.708,-.096,.005]],helmet,head);
    }
    // Ground contact with a feathered edge, drawn after the opaque person.
    var root=a.v.length;
    a.v.push({p:[0,.018,0],n:[0,1,0],c:sole,f:24});
    for(var i=0;i<20;i++){
      var t=i*Math.PI*.1;
      a.v.push({p:[Math.sin(t)*.38,.018,Math.cos(t)*.41],n:[0,1,0],c:sole,f:24});
      a.ix.push(root,root+1+i,root+1+(i+1)%20);
    }
    return a.pack();
  }
  g.DC3DStaff=model;
})(window);
