/* A service-access CDU in the actual row. The paths share endpoints with the facility
   headers and tray manifolds. Temperatures and channel spacing are explanatory. */
(function(g){
  'use strict';
  var G=g.DC3DGeo,P=g.DCPlant,M=G.M,C=G.C,rgb=G.rgb;
  var inox=rgb('#b4c1cb'),frame=rgb('#243648'),panel=rgb('#e1e8ea'),teal=rgb('#137982'),blue=rgb('#087996'),motor=rgb('#356c85'),gold=rgb('#f5aa4a');
  function unit(X,q,f,headZ,header,open,detailed){
    var S=X.S,F=X.FC,cx=q[0],cy=q[1]-2.2,cz=q[2];
    var FW=X.GR('fw'),IT=X.GR('tcs'),mon=X.GR('mon');
    function part(c,m){return {L:'int',k:'cdu',f:f,c:c,m:m==null?M.steel:m,fg:3,seg:10};}
    function pt(a){return [cx+a[0],cy+a[1],cz+a[2]];}
    function block(x,y,z,w,h,d,c,m){S.box(cx+x,cy+y,cz+z,cx+x+w,cy+y+h,cz+z+d,part(c,m));}
    function pipe(gr,a,c,r,base){
      var pts=a.map(pt),o=part(base||G.mul(c,.68));o.seg=6;
      S.pipe(pts,r*.85,o);if(gr!=null)S.flow(gr,pts,r,c,o);
    }
    function valve(x,y,z,c){
      S.cyl(cx+x,cy+y-.045,cz+z,.058,.09,part(inox));
      S.cylH('z',cz+z-.102,cz+z,cx+x,cy+y,.014,part(frame));
      P.hoop(S,cx+x,cy+y,cz+z-.108,'z',.067,.006,part(c),14);
      block(x-.005,y-.065,z-.112,.01,.13,.009,c);
      block(x-.064,y-.005,z-.112,.128,.01,.009,c);
    }
    var h=header-cy,z=headZ-cz;
    var fwIn=[[0,h,z],[0,h,z-.105],[-.462,h,z-.105],[-.462,h,.13],[-.462,2.2,.13]],
        fwOut=[[-.318,2.2,.28],[-.318,h+.45,.28],[-.318,h+.45,z-.45],[0,h+.45,z-.45]];
    pipe(FW,fwIn,F.fws,.051);pipe(FW,fwOut,F.fwr,.051);
    if(!open)return;
    // Service frame, removable front panel, separate controls, drip tray and monitored leak rope.
    S.pick([cx-.6,cy,cz-.6,cx+.6,cy+2.2,cz+.6],'cdu',f,'int');
    block(-.6,0,-.6,1.2,.16,1.2,frame);
    block(-.58,.16,-.58,1.16,.035,1.16,inox);
    block(-.6,.16,.57,1.2,2.03,.03,panel);
    block(-.6,2.125,-.6,1.2,.075,1.2,inox,M.grille);
    for(var j=0;j<2;j++){
      block(j?.567:-.6,.13,-.59,.033,2,1.18,panel);
      block(j?.542:-.594,.14,-.618,.052,2,.068,frame);
    }
    block(-.6,1.92,-.62,1.2,.23,.057,teal);
    P.sign(S,cx-.342,cy+2.036,cz-.652,.34,.132,8,143,'int','cdu',f);
    block(.054,1.936,-.65,.37,.2,.034,frame);
    block(.069,1.95,-.655,.34,.172,.005,panel,M.screen);
    pipe(mon,[[-.48,.21,-.51],[.481,.21,-.51],[.481,.21,.46],[.481,1.94,.46],[.481,2,-.42],[.25,2,-.62]],rgb('#98df98'),.007,frame);
    // Removable plate pack, compression bolts and isolated alternating channels.
    block(-.305,.661,.03,.61,1.126,.048,frame);
    block(-.305,.661,-.432,.61,.043,.5,frame);
    block(-.305,1.736,-.431,.61,.05,.5,frame);
    for(var j=0;j<17;j++){
      var xx=-.274+j*.034;
      block(xx,.704,-.396,.009,1.032,.43,j%2?inox:panel,M.fins);
      if(j===16)break;
      var hot=j%2,mid=xx+.017,left=.754,right=1.682,zp=-.393;
      var feed=hot?F.tcr:F.fws, ret=hot?F.tcs:F.fwr, group=hot?IT:FW;
      var a=[mid,hot?right:left,zp],b=[mid,1.218,zp],c=[mid,hot?left:right,zp];
      pipe(group,[[mid,a[1],hot?-.287:-.48],a,b],feed,.0102);
      pipe(group,[b,c,[mid,c[1],hot?-.287:-.48]],ret,.0102);
    }
    // Blue facility water flows up. Hot technology coolant flows down in the neighbouring gaps.
    var fw1=[[-.462,2.2,.13],[-.462,1.70,.13],[-.462,.754,.13],[-.462,.754,-.48],[-.274,.754,-.48],[.26,.754,-.48]];
    var fw2=[[.26,1.682,-.48],[-.32,1.682,-.48],[-.32,1.682,.28],[-.318,2.2,.28]];
    var it1=[[.3,2.2,.3],[.451,2.08,.3],[.451,1.682,.3],[.451,1.682,-.287],[.28,1.682,-.287],[-.275,1.682,-.287]];
    var it2=[[-.275,.754,-.287],[.35,.754,-.287],[.35,.608,-.287],[.35,.608,.18],[.0,.608,.18]];
    pipe(FW,fw1,F.fws,.031);pipe(FW,fw2,F.fwr,.031);pipe(IT,it1,F.tcr,.031);pipe(IT,it2,F.tcs,.031);
    if(detailed){
      valve(-.462,1.14,.13,blue);valve(.451,1.18,.3,gold);
      for(var j=0;j<2;j++){
        var xx=j?.387:-.395;
        for(var n=0;n<3;n++){
          var yy=.73+n*.49;
          S.cylH('z',cz-.446,cz+.204,cx+xx*.775,cy+yy,.015,part(inox));
          S.cylH('z',cz-.46,cz-.44,cx+xx*.775,cy+yy,.027,part(frame));
        }
        S.cylH('z',cz-.39,cz-.267,cx+xx,cy+1.47,.077,part(frame));
        P.sign(S,cx+xx,cy+1.47,cz-.392,.122,.122,8,101,'int','cdu',f);
        pipe(null,[[xx,1.47,-.268],[xx,1.48,.04],[j?.451:-.462,1.47,.04],[j?.451:-.462,1.47,j?.3:.13]],inox,.009);
      }
    }
    // Filter, two pump branches with isolating valves, common IT supply and a sensor return.
    S.cyl(cx+.347,cy+.505,cz+.18,.092,.23,part(inox));
    S.cyl(cx+.347,cy+.68,cz+.18,.097,.035,part(blue));
    for(var j=0;j<2;j++){
      var xx=j?.241:-.241;
      block(xx-.145,.195,-.465,.29,.045,.836,frame);
      S.cylH('z',cz-.245,cz+.237,cx+xx,cy+.389,.133,part(motor,M.steel));
      S.cylH('z',cz-.416,cz-.221,cx+xx,cy+.389,.158,part(blue));
      S.cylH('z',cz-.437,cz-.416,cx+xx,cy+.389,.093,part(inox));
      if(detailed){
        P.collar(S,cx+xx,cy+.389,cz-.245,'z',.141,'int',6,'cdu',f);
        for(var n=-2;n<=2;n++)block(xx+n*.04,.471,-.134,.013,.058,.33,motor,M.steel);
      }
      pipe(IT,[[0,.608,.18],[xx,.608,.18],[xx,.608,.342],[xx,.389,.342],[xx,.389,.21]],F.tcs,.025);
      pipe(IT,[[xx,.39,-.437],[xx,.39,-.502],[xx,.586,-.502],[0,.586,-.502]],F.tcs,.025);
    }
    pipe(IT,[[0,.586,-.502],[0,.586,.445],[0,2.053,.445],[0,2.053,0],[0,2.2,0]],F.tcs,.039);
    if(detailed){
      P.contact(S,cx,cy+.005,cz,1.95,1.91,'int','cdu',f);
      var mid=cy+1.22;S.tag(FW,[cx-.45,mid+.18,cz-.481],['Facility water ↑   32 → 42 °C*','设施水 ↑   32 → 42 °C*'],{L:'int',f:f});
      S.tag(IT,[cx+.434,mid-.13,cz-.41],['IT coolant ↓   45 → 35 °C*','IT冷却液 ↓   45 → 35 °C*'],{L:'int',f:f});
      S.tag(IT,[cx,cy+.357,cz-.495],['Filtered coolant → pumps → racks','过滤后冷却液 → 水泵 → 机柜'],{L:'int',f:f});
    }
  }
  g.DC3DCooling={unit:unit};
})(window);
