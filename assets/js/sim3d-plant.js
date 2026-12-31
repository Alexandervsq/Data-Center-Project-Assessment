/* Small industrial fittings and markings shared by the campus, switchgear and server models.
   Lengths in metres. Profiles are revolved in local coordinates, with consistent normals at the seam. */
(function(g){
  'use strict';
  var G=g.DC3DGeo, M=G.M, C=G.C, rgb=G.rgb, tau=2*Math.PI, white=rgb('#ffffff'), steel=rgb('#8c9ba4'), dark=rgb('#415362');
  function style(c,L,k,m){return {c:c,L:L||'site',k:k||'sub',m:m==null?M.steel:m,fg:G.NOEDGE|G.NOAO,seg:8};}
  function offset(axis,a,b,d){return axis==='x'?[d,a,b]:axis==='z'?[a,b,d]:[a,d,b];}
  var rings={};
  function circle(n){
    if(!rings[n]){var h=[];for(var i=0;i<n;i++)h.push([Math.cos(i*tau/n),Math.sin(i*tau/n)]);rings[n]=h;}
    return rings[n];
  }
  /* Each row = axial station, radius, optional surface colour, optional slope angle. */
  function turn(S,x,y,z,axis,rows,o,seg){
    var n=seg||12, R=circle(n), B=S.buf('main',o.L||'site',o.a<1), id=G.KI[o.k||'sub']||0, alpha=Math.round((o.a==null?1:o.a)*255);
    var p,pt,N,dx,dr,a,b,i,j,k,cs,sn,T=rows.length,fg=(o.fg||0)|3;
    B.need(T*n,(T-1)*n*6);
    for(i=0;i<T;i++){
      p=rows[i];a=rows[Math.max(i-1,0)];b=rows[Math.min(i+1,T-1)];
      dx=b[0]-a[0];dr=b[1]-a[1];
      var v=p[3]==null?Math.atan2(-dr,dx):p[3];cs=Math.cos(v);sn=Math.sin(v);
      k=B.n;
      for(j=0;j<n;j++){
        pt=offset(axis,R[j][0]*p[1],R[j][1]*p[1],p[0]);
        N=offset(axis,R[j][0]*cs,R[j][1]*cs,sn);
        B.v(x+pt[0],y+pt[1],z+pt[2],N,p[2]||o.c,alpha,0,p[0],1,rows[T-1][0]-p[0],id,o.f||0,o.m||0,fg);
        if(i){var u=k+j,w=k+(j+1)%n;B.tri(u-n,w-n,w);B.tri(u-n,w,u);}
      }
    }
  }
  function hoop(S,x,y,z,axis,r,t,o,n){
    var rows=[];
    for(var j=0;j<=6;j++){var a=(j/6-.5)*tau;rows.push([Math.sin(a)*t,r+Math.cos(a)*t,null,a]);}
    turn(S,x,y,z,axis,rows,o,n||18);
  }
  /* Galvanised bolted joints, including a separate dark gasket. */
  function collar(S,x,y,z,axis,r,L,studs,k,f){
    var h=Math.min(.075,r*.27), R=r+h, o=style(steel,L,k);o.f=f||0;
    turn(S,x,y,z,axis,[[-h,r*.96,dark,-1.5],[-h,R,C.steelL,-.68],[-h*.26,R,steel,0],[0,R*.996,dark,0],[h*.26,R,steel,0],[h,R,C.steelL,.68],[h,r*.96,dark,1.5]],o,12);
    if(!studs)return;
    circle(studs).forEach(function(q){
      var v=offset(axis,q[0]*(R-h*.35),q[1]*(R-h*.35),0);
      turn(S,x+v[0],y+v[1],z+v[2],axis,[[-h*1.54,0,dark],[-h*1.5,h*.29,steel,0],[h*1.43,h*.29,steel,0],[h*1.48,0,C.steelL]],o,5);
    });
  }
  function porcelain(S,x,y,z,r,h,c,axis,L){
    var n=Math.max(5,Math.ceil(h/Math.max(.105,r*.52))), step=h/n, base=G.mul(c,.60), rim=G.mix(c,white,.21);
    var a=[[0,.62*r,base]],o=style(c,L);
    for(var j=0;j<n;j++){
      var v=j*step, R=r*(j%2?1:1.16)*(1-.16*j/n);
      a.push([v+.14*step,.53*R,base,-.42],[v+.21*step,R,rim,-.45],[v+.32*step,R,rim,.28],[v+.79*step,.55*R,c,1.13]);
    }
    a.push([h,.49*r,base]);turn(S,x,y,z,axis||'y',a,o,10);
    turn(S,x,y,z,axis||'y',[[0,.93*r,dark],[.03,1.05*r,C.steelL],[Math.min(h*.12,.104),.94*r,steel]],o,10);
    turn(S,x,y,z,axis||'y',[[h-.065,r*.72,steel],[h+.01,r*.76,C.steelL],[h+.035,r*.46,steel],[h+.105,r*.44,C.steelL],[h+.105,0,steel]],o,10);
  }
  function contact(S,x,y,z,w,d,L,k,f,a){
    S.box(x-w*.5,y-.001,z-d*.5,x+w*.5,y,z+d*.5,{c:dark,L:L||'site',k:k||'sub',a:a||.58,f:f||0,s:1,mt:42,fg:3});
  }
  /* Centred, outward-facing enamel plate or floor marking. */
  function sign(S,x,y,z,w,h,face,m,L,k,f,flags){
    var o={c:white,L:L||'site',k:k||'sub',f:f||0,fg:3|(flags||0),m:m,s:face};
    var dx=face>=16?0:w*.5,dy=face===1?0:h*.5,dz=face>=16?w*.5:face===1?h*.5:0;
    S.box(x-dx,y-dy,z-dz,x+dx,y+dy,z+dz,o);
  }
  function rod(S,p,q,r,o){
    /* A square section in an arbitrary direction, with a shared tip per corner. */
    var N=G.norm([q[0]-p[0],q[1]-p[1],q[2]-p[2]]),A=G.norm(G.cross(N,Math.abs(N[1])>.9?[1,0,0]:[0,1,0])),B=G.cross(N,A);
    var buf=S.buf('main',o.L||'site',false),i=buf.n,id=G.KI[o.k||'sub']||0;
    buf.need(8,24);
    for(var j=0;j<4;j++){
      var a=j<2?-1:1,b=j===0||j===3?-1:1,n=[(a*A[0]+b*B[0])*.707,(a*A[1]+b*B[1])*.707,(a*A[2]+b*B[2])*.707];
      for(var s=0;s<2;s++){
        var t=s?q:p;
        buf.v(t[0]+n[0]*r,t[1]+n[1]*r,t[2]+n[2]*r,n,o.c,255,0,0,1,1,id,o.f||0,o.m||0,(o.fg||0)|3);
      }
      var u=i+j*2,v=i+(j*2+2)%8;buf.tri(u,u+1,v+1);buf.tri(u,v+1,v);
    }
  }
  /* One local mipmapped atlas. Instrument readings are illustrations, never project inputs. */
  function atlas(gl){
    var a=document.createElement('canvas'),s=192;
    a.width=10*s;a.height=10*s; // below the 2048 minimum 2D limit, including the live room panels
    var d=a.getContext('2d'), ink='#172831',paper='#ebeeed',grey='#667780',haz='#ffc72a',red='#ca3128',mint='#3ed39d',teal='#006c75';
    function fill(c,x,y,w,h){d.fillStyle=c;d.fillRect(x,y,w,h);}
    function disk(c,x,y,r){d.fillStyle=c;d.beginPath();d.arc(x,y,r,0,tau);d.fill();}
    function line(c,w,p){d.strokeStyle=c;d.lineWidth=w;d.beginPath();p.forEach(function(v){d.lineTo(v[0],v[1]);});d.stroke();}
    function shape(c,p){d.fillStyle=c;d.beginPath();p.forEach(function(v){d.lineTo(v[0],v[1]);});d.fill();}
    function txt(c,t,x,y,h,w){d.fillStyle=c;d.textAlign='center';d.textBaseline='middle';d.font='bold '+h+'px Arial, sans-serif';d.fillText(t,x,y,w||172);}
    function plate(id,c){var i=id-100;d.setTransform(1,0,0,1,(i<80?i%8:8+i%2)*s,(i<80?Math.floor(i/8):Math.floor((i-80)/2))*s);d.clearRect(0,0,s,s);if(c)fill(c,0,0,s,s);}
    plate(100,paper);shape(ink,[[96,5],[187,161],[5,161]]);shape(haz,[[96,25],[170,151],[22,151]]);
    shape(ink,[[99,49],[75,101],[95,96],[85,134],[77,125],[82,145],[101,134],[91,136],[120,80],[97,88],[117,49]]);
    txt(ink,'HIGH VOLTAGE',96,177,19);
    plate(101,grey);disk(ink,96,96,94);disk('#dbe2df',96,96,84);
    for(var j=0;j<=30;j++){var t=(.75+j*.05)*Math.PI,dx=Math.cos(t),dy=Math.sin(t),u=j%5?68:57;line(j>=24?red:ink,j%5?2:4,[[96+dx*77,96+dy*77],[96+dx*u,96+dy*u]]);}
    line(red,5,[[92,109],[122,41]]);disk(ink,96,96,9);txt(ink,'MPa',96,130,15);
    plate(102,'#34414a');fill(ink,5,5,182,182);
    line(paper,4,[[16,17],[176,17]]);line(paper,4,[[94,17],[94,42],[94,132],[172,132]]);
    line(paper,4,[[94,58],[42,58],[42,98]]);fill('#ade9d3',82,72,24,24);
    for(j=0;j<4;j++)disk(j===1?haz:mint,33+j*40,164,9);
    txt('#c6dede','Q0',138,81,20);txt('#c6dede','DS',42,37,17);
    plate(103,'#e7e5d6');fill('#303d42',13,14,166,138);fill('#adc6a3',22,45,148,69);txt('#123339','kWh',96,93,19);
    txt('#123339','0 0 1 7 8 6',96,69,26);txt(paper,'ENERGY',96,29,18);disk(mint,39,133,7);disk(red,152,133,7);txt(ink,'CT / VT',96,172,17);
    plate(104,'#22353c');fill('#071c27',10,14,172,87);txt(mint,'50 / 51',74,43,24);txt(mint,'50N / 51N',86,72,23);
    for(j=0;j<5;j++){disk(j?grey:mint,21+j*37,116,7);fill(paper,12+j*36,136,23,15);fill(grey,12+j*36,160,23,15);}
    plate(105,'#c7d2d8');fill(ink,4,4,184,184);txt(paper,'TRANSFORMER',96,24,20);
    for(j=0;j<7;j++){fill('#9daeb3',15,44+j*19,162,2);for(var e=0;e<5;e++)fill('#a9b7c1',17+e*33,51+j*19,(j*13+e*8)%19+4,6);}
    for(j=0;j<3;j++){plate(106+j,[red,haz,'#1b5dbe'][j]);txt(j===1?ink:paper,'RST'[j],96,100,145);}
    var labels=['IN','VT','kWh','OUT','CB-A','CB-M','CB-B','GIS','20 kV','150 kV','500 kV','70 kV','230 kV','275 kV','AC','DC','TR','BUS A','BUS B','EARTH'];
    labels.forEach(function(v,j){plate(109+j,j===3?teal:ink);fill('#9ca9a8',2,2,188,188);fill(j===3?teal:ink,6,6,180,180);txt(paper,v,96,101,107,161);});
    plate(129);txt('#fdfbf3','STOP',96,103,151,188);
    plate(130);disk(paper,96,96,94);disk(red,96,96,91);disk(paper,96,96,75);txt(ink,'10',96,102,101,130);
    plate(131);shape(paper,[[92,4],[167,75],[118,75],[118,188],[69,188],[69,75],[21,75]]);
    plate(132,ink);txt('#e6edea','DC  1582',96,94,104,165);
    plate(133,'#f6f6ef');txt('#182731','DC  2769',96,94,104,165);
    plate(134,'#27568c');txt(paper,'P',96,97,153);
    plate(135,teal);txt(paper,'SECURITY',96,100,106,165);
    plate(136,'#2c4349');txt(paper,'ACCESS',96,66,69);txt(haz,'CONTROL',96,133,69);
    plate(137,'#256653');txt(paper,'EXIT',96,96,126);
    plate(138);for(j=0;j<8;j++){var an=(j+.5)*Math.PI/4;var q=[Math.sin(an)*96+96,Math.cos(an)*96+96];if(!j)d.beginPath();d.lineTo(q[0],q[1]);}d.fillStyle=red;d.fill();d.strokeStyle='white';d.lineWidth=5;d.closePath();d.stroke();txt(paper,'STOP',96,100,52);
    plate(139);txt('#faeecb','10',96,99,159);
    ['NOC','MMR A','MMR B','CDU','PDU A','PDU B','UPS','GPU','CPU','NIC','IN','OUT','CHWS','CHWR','FIRE','MV','BMS','TCS','IT','RACK','01','02','03','04'].forEach(function(t,j){
      plate(140+j,j===14?red:j===11||j===13?'#a44327':j===10||j===12?'#0079ac':ink);txt(paper,t,96,99,122,163);
    });
    // Tiles 164..170 are filled from the selected floor. A second plan is posted on the wall.
    plate(171,'#edf0ef');fill(ink,6,5,180,34);txt(paper,'LOG',96,21,25);
    for(j=0;j<8;j++){
      fill('#b0c6cd',9,45+j*18,174,1.5);fill(j%3?teal:red,14,52+j*18,8,7);
      fill(grey,33,51+j*18,77+j%3*12,2);fill(ink,33,55+j*18,50+j%5*7,2);fill(teal,151,52+j*18,24,4);
    }
    plate(172,red);shape(paper,[[16,97],[16,70],[68,83],[68,66],[92,94],[68,121],[68,105]]);
    shape(paper,[[176,97],[176,70],[124,83],[124,66],[100,94],[124,121],[124,105]]);
    fill(paper,20,135,152,41);txt(red,'MCP',96,157,36);txt(paper,'FIRE',96,35,44);
    ['FACP','PUMP','SMOKE','FDC','RISER','GAS','TEL'].forEach(function(label,i){
      plate(173+i,i===0||i===3||i===4||i===6?red:i===5?haz:ink);
      txt(i===5?ink:paper,label,96,96,126,167);
    });
    // Extra two columns keep the original atlas coordinates, including double-width dynamic signs.
    ['FEED   A','FEED   B','kWh','TAP   A','TAP   B','AC   A','AC   B','AC   /   DC','IT   IN','DC   BUS','m³','kWh th','L','kg','MCC','GEN','UPS','FILL','BLEED','ΔT'].forEach(function(v,j){
      var tint=j===0||j===3||j===5?'#f5b54b':j===1||j===4||j===6?'#61bafb':mint;
      plate(180+j,'#14232f');
      if(j===2||j>=10&&j<=13||j===19){
        fill('#475c65',5,4,182,184);fill('#0b1a21',10,10,172,172);
        txt(paper,j===2||j===11?'ENERGY':j===19?'T1 / T2':'TOTAL',84,31,20,128);disk(mint,161,29,5);
        fill('#102e38',18,51,156,69);txt(mint,v,96,86,52);
        for(var i=0;i<4;i++){disk('#879a9f',40+i*37,149,12);disk('#273b45',40+i*37,149,9);}
      }else{
        fill(tint,0,0,8,192);fill(tint,184,0,8,192);txt(paper,v,96,97,105,153);
      }
    });
    var tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);return tex;
  }
  function update(renderer,id,canvas){
    var gl=renderer.gl,i=id-100;
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,renderer.atlas);
    gl.texSubImage2D(gl.TEXTURE_2D,0,(i<80?i%8:8+i%2)*192,(i<80?Math.floor(i/8):Math.floor((i-80)/2))*192,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
  }
  g.DCPlant={turn:turn,rod:rod,hoop:hoop,collar:collar,porcelain:porcelain,contact:contact,sign:sign,style:style,atlas:atlas,update:update};
})(window);
