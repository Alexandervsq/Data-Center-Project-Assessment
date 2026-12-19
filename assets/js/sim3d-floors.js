/* Furnished support spaces and switchroom galleries. Room allocations are illustrative.
   Working aisles and access to the equipment are kept free. */
(function(g){
  'use strict';
  var GE=g.DC3DGeo,C=GE.C,M=GE.M,rgb=GE.rgb,EQ=GE.EQ;
  var alloy=rgb('#88969D'),iron=rgb('#26363F'),screen=rgb('#24334C'),tile=rgb('#BCC9CA'),
      taupe=rgb('#C6AC8F'),wood=rgb('#AD8863'),white=rgb('#E7ECEC'),sea=rgb('#247A82'),
      green=rgb('#16A57F'),red=rgb('#B64232'),navy=rgb('#22456A'),paper=rgb('#E5DDCE'),
      brass=rgb('#DDA743'),sand=rgb('#D4C3A1');
  var names={
    control:['Floor control room','楼层监控室'],office:['Operations office','运维办公室'],
    workshop:['Electrical workshop','电气维修间'],staging:['Build & staging','上架准备间'],store:['Spares store','备件库']
  };
  function cubicles(S,f,x,y,z,n,cw,d,h,k,side,det){
    function panel(x0,y0,z0,w,H,D,c,m){
      S.box(x0,y0,z0,x0+w,y0+H,z0+D,{k:k,L:'int',f:f,c:c,m:m||0,fg:GE.NOEDGE});
    }
    var w=n*cw, color=side==='B'?C.busB:C.busA;
    // Insulating mat, front working space, side markers and protective earth strip.
    panel(x,y+.027,z+d+.081,w,.012,.656,iron,M.perf);
    panel(x,y+.027,z+d+.78,w,.014,.061,brass);
    panel(x,y+.041,z+d,w,.142,.04,iron);
    panel(x,y+h-.103,z+d,w,.056,.027,color);
    panel(x+.06,y+.195,z-.03,w-.12,.039,.031,green);
    panel(x-.04,y+h+.16,z+.117,w+.08,.09,.41,alloy,M.tray);
    for(var i=0;i<n;i++){
      var xx=x+i*cw, front=z+d+.008;
      if(det===1&&i%3)continue;
      panel(xx+.024,y+.24,front,cw-.057,.377,.026,alloy,M.louvre);
      panel(xx+cw-.093,y+.72,front,.036,.47,.045,iron);
      panel(xx+.091,y+1.39,front,cw-.209,.31,.05,iron);
      panel(xx+.135,y+1.475,front+.051,(cw-.309)*.69,.154,.012,C.screen,M.screen);
      if(det>1){
        panel(xx+.101,y+1.729,front,.251,.087,.016,paper);
        panel(xx+cw-.201,y+1.465,front+.051,.033,.055,.022,green,M.glow);
        panel(xx+cw-.201,y+1.562,front+.051,.033,.055,.022,brass,M.glow);
        panel(xx+.041,y+.093,z-.061,.23,.084,.064,iron);
      }
    }
    // Identifiable bus duct tap and a short drop from the overhead tray.
    var mid=x+w/2;
    panel(mid-.189,y+h+.11,z+.12,.378,.182,.412,color,M.steel);
    panel(mid-.106,y+h,z+.205,.212,.137,.205,alloy,M.steel);
  }
  function room(S,b,f,x0,x1,z0,z1,y,type,rooms,det){
    var wide=x1-x0,deep=z1-z0,admin=type==='control'||type==='office',work=type==='workshop',stor=type==='store';
    var wall=admin?rgb('#CAD3D9'):rgb('#CBCDC7'),floor=admin?rgb('#A3B3BB'):stor?sand:tile;
    var w=wide-.4,d=deep-.4; x0+=.2;z0+=.2;
    function part(x,h,z,a,b,c,col,mat,alpha){
      S.box(x0+x,y+h,z0+z,x0+x+a,y+h+b,z0+z+c,{k:'room',L:'int',f:f,c:col,m:mat||0,fg:GE.NOEDGE,a:alpha});
    }
    var high=2.89;
    part(0,.022,0,w,.019,d,floor,admin?M.tiles:M.conc);
    part(0,.03,0,w,high,.137,wall,M.wall);
    part(0,.03,0,.136,high,d,wall,M.wall);
    part(w-.136,.03,0,.136,high,d,wall,M.wall);
    // Front partition left in section, with a broad service door and a transom.
    part(1.79,.03,d-.14,w-1.86,admin?.79:1.23,.137,wall,M.block);
    part(.127,.031,d-.188,1.594,2.33,.144,iron,M.steel);
    part(.175,.076,d-.198,1.506,2.23,.185,admin?sea:alloy,admin?M.steel:M.cont);
    part(.395,1.59,d-.218,.957,.41,.226,admin?C.glass:iron,M.glass);
    part(1.405,1.13,d-.246,.048,.446,.25,white,M.steel);
    part(.14,2.42,d-.19,1.66,.294,.155,green,M.glow);
    if(admin){
      part(1.79,.82,d-.124,w-1.91,1.79,.05,C.glass,M.glass,.18);
      for(var j=2;j<w;j+=2.24)part(j,.824,d-.152,.046,1.84,.107,iron,M.steel);
    }
    part(0,high-.17,d-.184,w,.157,.188,admin?sea:iron,M.steel);
    // Instrumentation, cable trunking and smoke detectors run along the walls.
    part(.19,high-.49,.146,w-.37,.123,.159,alloy,M.tray);
    part(w-.58,.26,.177,.341,1.78,.461,red,M.cubicle);
    for(var j=0;j<Math.ceil(w/6);j++){
      var tx=(j+.5)*w/Math.ceil(w/6);
      part(tx-1.16,high-.27,.386,2.32,.111,.24,C.lamp,M.glow);
      S.cyl(x0+tx-1,y+high-.429,z0+.54,.091,.093,{k:'vesda',L:'int',f:f,c:paper,seg:8});
    }
    function consoleAt(x,z,staff){
      part(x,.827,z,2.35,.068,.824,admin?taupe:alloy,M.steel);
      part(x+.11,.049,z+.04,.22,.786,.706,iron,M.steel);
      part(x+2.09,.049,z+.057,.14,.786,.721,iron,M.steel);
      if(work){
        part(x+.141,.89,z+.063,1.42,.28,.575,iron,M.grille);
        part(x+1.767,.89,z+.146,.431,.437,.431,red,M.cubicle);
      }else{
        for(var i=0;i<(type==='control'?2:1);i++){
          var tx=x+.43+i*.733;
          part(tx,1.04,z+.064,.695,.47,.08,iron);
          part(tx+.027,1.069,z+.147,.641,.414,.013,screen,M.screen);
          part(tx+.306,.897,z+.092,.077,.23,.081,alloy,M.steel);
        }
        part(x+.59,.895,z+.453,.621,.026,.233,iron,M.grille);
      }
      if(staff)EQ.person(S,x0+x+.929,z0+z+1.22,admin?navy:sea,{L:'int',f:f,y:y+.052,seated:admin});
      else if(admin) {
        part(x+.806,.08,z+1.18,.08,.41,.08,iron);
        part(x+.63,.477,z+.998,.445,.07,.498,iron);
        part(x+.63,.537,z+1.439,.445,.539,.057,iron);
      }
    }
    var nw=Math.max(1,Math.floor((w-1.45)/3.21));
    if(admin){
      if(type==='control'){
        var screens=Math.max(1,Math.floor((w-1.91)/1.85));
        for(var j=0;j<screens;j++)part(.61+1.85*j,.54,.178,1.815,1.79,.09,screen,M.screen);
      }else{
        part(.43,.08,.243,w-1.349,1.3,.51,wood,M.cubicle);
        part(.827,1.49,.211,Math.min(4,w-2),.793,.082,paper);
      }
      var nr=Math.min(3,Math.max(1,Math.floor((d-1.32)/3.29)));
      for(var j=0;j<nr;j++)for(var i=0;i<nw;i++){
        var x=.76+i*(w-1.23)/nw,z=1.236+j*(d-1.89)/nr;
        consoleAt(x,z,i===0&&j===0&&b<3);
      }
    }else if(stor){
      var nr=Math.max(1,Math.floor((d-1.69)/2.6)),bays=Math.max(1,Math.floor((w-1.24)/3.02));
      for(var j=0;j<nr;j++)for(var i=0;i<bays;i++){
        var x=.98+i*(w-1.61)/bays,z=1.08+j*(d-1.57)/nr,W=Math.min(2.71,w-x-.36);
        part(x,.082,z,W,2.34,.77,alloy,M.grille);
        for(var k=0;k<3;k++){
          part(x,.247+.704*k,z+.77,W,.096,.124,brass);
          part(x+.056,.35+.704*k,z+.714,W-.117,.454,.134,(j+k)%2?taupe:wood,M.cont);
        }
      }
    }else{
      for(var i=0;i<nw;i++){
        var x=.83+i*(w-1.28)/nw;
        consoleAt(x,.649,i===0&&b<2&&d>5.3);
        if(d>5.46){
          for(var j=0;j<Math.floor((d-3.1)/2.43);j++){
            var z=3.02+j*2.43;
            part(x+.133,.074,z,1.821,.115,1.18,wood,M.steel);
            part(x+.207,.194,z+.073,.689,1.752,.994,work?red:iron,work?M.cubicle:M.rack);
            part(x+1.04,.197,z+.131,.789,.824,.874,taupe,M.cont);
            part(x+1.25,.24,z+1.013,.239,.21,.017,paper);
          }
        }
      }
    }
    var box=[x0,y+.024,z0,x0+w,y+high,z0+d];
    S.pick(box,'room',f,'int');S.picks[S.picks.length-1].tip=names[type];
    rooms.push({type:type,m:b,f:f,box:box});
  }
  g.DCFloor={room:room,cubicles:cubicles};
})(window);
