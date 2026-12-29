/* Illustrative fire protection for the campus. See the fire card for design references.
   A demo is a selected cause/effect example, never a live signal or a releasing controller.
   Keep alarm, detection, discharge and pump demand electrically/hydraulically distinct. */
(function(g){
  'use strict';
  var GE=g.DC3DGeo,M=GE.M,C=GE.C,rgb=GE.rgb;
  var red=rgb('#C72924'),burg=rgb('#882E2B'),white=rgb('#EDF2ED'),paper=rgb('#D7DFDE'),
    dark=rgb('#203448'),steel=rgb('#788691'),steel2=rgb('#B5C4CF'),brass=rgb('#CD953A'),
    amber=rgb('#FBB528'),green=rgb('#52DE89'),cyan=rgb('#5DCCFF'),violet=rgb('#AF8DFE'),
    water=rgb('#37AEFF'),agent=rgb('#A790FF'),signal=rgb('#FBB340'),sample=rgb('#FF7592');
  // Separate examples. The approved project matrix, listings and local requirements govern.
  var modes={
    normal:[['Normal monitoring','正常监视'],'vesda','heads sample callPoint fireRoom pump yardHydrant valve',
      ['Pink marks sampled air. No fire water or agent discharge.','粉色表示抽取的空气，灭火系统待机。']],
    alert:[['Early warning','早期预警'],'vesda smoke sense alarm','sample heads fireRoom',
      ['Sampling detects smoke. A warning reaches the panel. No discharge.','空气采样发现烟雾，预警上传控制器，灭火系统不动作。']],
    manual:[['Manual call point','手动报警按钮'],'mcp alarm notice','callPoint fireRoom',
      ['Call point → panel → occupant warning. No suppression release.','手报 → 报警控制器 → 人员警报。手报不启动灭火。']],
    low:[['Low air pressure','管网失压'],'supervise alarm','valve fireRoom',
      ['Low pressure alone gives a supervisory signal. The valve stays shut.','仅管网低压，发出监管信号，阀组保持关闭。']],
    trip:[['Sprinkler demand','喷头动作'],'vesda smoke sense alarm notice valveTrip fireW spray','heads valve pump ringMain',
      ['Detection + lost pipe pressure admit water. Only the heated open head sprays.','探测确认和管网失压共同使阀组进水，仅受热开启的喷头喷水。']],
    hydrant:[['Hydrant demand','室外消火栓用水'],'yardWater','yardHydrant ringMain pump',
      ['Stored water → duty pump → buried main → open hydrant outlet.','消防储水 → 主泵 → 埋地环网 → 开启的消火栓出水口。']],
    hose:[['Standpipe demand','室内消火栓用水'],'hoseWater','hose valve ringMain pump',
      ['Fire main → wet standpipe → landing valve. Sprinkler branches stay dry.','消防环网 → 湿式立管 → 楼层消火栓。预作用支管仍然干燥。']],
    warn:[['Agent warning','气体喷放前警报'],'vesda sense alarm notice agentEvent release','gasPanel fireRoom bottles',
      ['Confirmed inputs → warning and evacuation interval → zone interlocks. Cylinders closed.','信号确认 → 警报与疏散延时 → 防护区联动。瓶阀尚未开启。']],
    gas:[['Agent discharge','气体喷放'],'alarm notice agentEvent gasTrip agent','bottles nozzle fireRoom',
      ['After warning, egress delay and permissives, the selected enclosure receives agent. Check retention and venting.','完成预警、疏散延时与许可联锁后，向选定防护区喷放。核查保持时间与泄压。']]
  };
  function options(zone){
    return Object.keys(modes).filter(function(id){
      if(id==='warn'||id==='gas')return !!(zone&&zone.agent);
      if(id==='alert'||id==='trip'||id==='low')return !!(zone&&zone.head);
      return true;
    });
  }
  function describe(id,zone){
    var mode=modes[options(zone).indexOf(id)<0?'normal':id];
    return {label:mode[0],groups:mode[1].split(' '),route:mode[2].split(' '),note:mode[3]};
  }
  // Drive the indications from the selected example, never from a running timer.
  // A water demand outside is not a fire alarm in the selected hall.
  function status(id,zone){
    var mode=id==='panel'||options(zone).indexOf(id)>=0?id:'normal';
    var groups=mode==='panel'?['alarm','sense']:describe(mode,zone).groups;
    function on(k){return groups.indexOf(k)>=0;}
    return {mode:mode,zone:'B'+(zone.b+1)+' F'+(zone.f+1),outside:on('yardWater'),
      event:mode==='panel'?['Alarm input','报警输入']:modes[mode][0],warning:on('notice'),
      pump:on('fireW')||on('yardWater')||on('hoseWater'),valve:on('valveTrip'),
      agent:on('gasTrip'),delay:on('release'),gasFitted:!!zone.agent};
  }
  // The display, three panel screens and plan occupy tiles 164–170 in the local
  // texture atlas. Repaint only when the operator changes the exercise or floor.
  function indicate(renderer,design,b,f,mode,language){
    var old=renderer.fireDisplay;
    if(old&&old.design===design&&old.atlas===renderer.atlas&&old.b===b&&old.f===f&&old.mode===mode&&old.language===language)return;
    var zone=design.levels[b+'-'+f];if(!zone)return;
    var canvas=old?old.canvas:document.createElement('canvas'),s=192;
    if(!old){canvas.width=7*s;canvas.height=s;}
    var ctx=canvas.getContext('2d'),st=status(mode,zone),zh=language==='zh';
    var dark='#091c29',card='#123446',line='#2c6171',pale='#daedf0',off='#9fbccc',ok='#50e3b4',red='#ff7268',warm='#ffbf45',blue='#5bcfff';
    function t(a,c){return zh?c:a;}
    function txt(x,y,n,color,str,w,align){
      ctx.font='bold '+n+'px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillStyle=color;ctx.textAlign=align||'left';ctx.textBaseline='middle';ctx.fillText(str,x,y,w);
    }
    function fill(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
    function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();}
    ctx.setTransform(1,0,0,1,0,0);fill(0,0,canvas.width,s,dark);
    var state=st.mode,normal=state==='normal',signal=normal?ok:st.outside||state==='hose'?blue:state==='alert'||state==='low'?warm:red;
    var where=st.outside?t('YARD','室外'):st.zone,scene=st.event[zh?1:0];
    fill(0,0,384,37,card);fill(6,7,5,23,signal);
    txt(19,18,18,pale,t('FIRE CONTROL','消防控制室'),172);
    txt(373,18,15,off,t('EXERCISE','模拟演示'),150,'right');
    txt(11,57,22,signal,scene,246);txt(371,57,21,pale,where,108,'right');
    // One column per building, upper floors at the top. A white outline means
    // selected for inspection. It is not a second alarm.
    var nb=design.buildings,nf=design.storeys,dx=159/nb,dy=77/nf;
    for(var i=0;i<nb;i++){
      txt(9+dx*(i+.5),83,Math.min(14,dx*.86),off,'B'+(i+1),dx-2,'center');
      for(var j=0;j<nf;j++){
        var x=9+dx*i,y=92+dy*(nf-1-j),sel=!st.outside&&i===b&&j===f;
        fill(x,y,dx-2,dy-2,sel?pale:line);fill(x+1.5,y+1.5,dx-5,dy-5,sel?signal:card);
        if(dy>12)txt(x+dx*.5-1,y+dy*.5-1,Math.min(dy*.72,15),sel?dark:off,'F'+(j+1),dx-6,'center');
      }
    }
    var standby=t('Standby','待机'),na=t('N/A','未设置');
    var rows=[
      [t('Occupant alarm','人员警报'),st.warning?t('Active','动作'):standby,st.warning?red:ok],
      [t('Duty pump','消防主泵'),st.pump?t('Running','运行'):standby,st.pump?blue:ok],
      [t('Preaction','预作用阀'),!zone.valve?na:st.valve?t('Open','开'):t('Closed','关'),!zone.valve?off:st.valve?blue:ok],
      [t('Hall agent','机房气体'),!st.gasFitted?na:st.agent?t('Released','喷放'):st.delay?t('Warning','预警'):standby,!st.gasFitted?off:st.agent?red:st.delay?warm:ok]
    ];
    rows.forEach(function(row,i){
      var y=85+i*25;fill(179,y-11,196,23,card);txt(185,y,15,pale,row[0],107);txt(369,y,15,row[2],row[1],75,'right');
    });
    function panel(index,header,a,c,hue){
      ctx.setTransform(1,0,0,1,(index+2)*s,0);
      fill(3,3,186,45,card);txt(96,26,29,pale,header,168,'center');
      dot(18,91,8,hue);txt(105,91,38,hue,a,151,'center');
      fill(14,129,164,2,line);txt(96,159,24,off,c,164,'center');
    }
    panel(0,t('FIRE ALARM','火灾报警'),where,scene,signal);
    panel(1,t('PUMP','消防泵'),rows[1][1],t('DUTY 01','主泵 01'),rows[1][2]);
    panel(2,t('SMOKE CTRL','防排烟'),t('STATUS','监视'),t('Interface','联动接口'),blue);
    // The reference plan uses the same hall footprints, call points and hose
    // valve as the 3D floor. It is a location diagram, not an evacuation plan.
    ctx.setTransform(1,0,0,1,5*s,0);
    fill(0,0,384,192,'#f3f3ee');fill(9,8,366,26,card);
    txt(17,21,16,pale,t('ZONE PLAN','分区示意图'),193);txt(366,21,16,pale,st.zone,107,'right');
    var ext=zone.footprint,scale=Math.min(346/(ext[2]-ext[0]),117/(ext[3]-ext[1]));
    function px(x){return 192+(x-(ext[0]+ext[2])/2)*scale;}
    function pz(z){return 99+(z-(ext[1]+ext[3])/2)*scale;}
    function area(x,z,X,Z,c){
      var w=(X-x)*scale,h=(Z-z)*scale;fill(px(x),pz(z),w,h,line);
      fill(px(x)+1,pz(z)+1,Math.max(0,w-2),Math.max(0,h-2),c);
    }
    area(ext[0],ext[1],ext[2],ext[3],'#d1d9db');
    zone.halls.forEach(function(h,i){
      var a=h.bounds;
      area(a[0],a[2],a[3],a[5],i===0&&(st.valve||st.agent||st.delay)?'#f2c7ab':'#e7f1f1');
      txt(px((a[0]+a[3])/2),pz((a[2]+a[5])/2),11,dark,'H'+(i+1),(a[3]-a[0])*scale*.68,'center');
    });
    function mark(p,c){dot(px(p[0]),pz(p[2]),4.8,'#ffffff');dot(px(p[0]),pz(p[2]),3.7,c);}
    var alarm='#bd3d33',supply='#0374a5';
    zone.calls.forEach(function(p){mark(p,alarm);});mark(zone.hose[zone.hose.length-1],supply);
    dot(25,174,5,alarm);txt(36,174,13,dark,t('Call point','手动报警按钮'),110);
    dot(178,174,5,supply);txt(189,174,13,dark,t('Hose valve','消火栓阀'),155);
    g.DCPlant.update(renderer,164,canvas);
    renderer.fireDisplay={design:design,canvas:canvas,atlas:renderer.atlas,b:b,f:f,mode:mode,language:language,state:st};
  }
  function build(X){
    var S=X.S,GR=X.GR,st=X.site,fp=X.fp,H=X.H,f=0,k='fap',L='site',key;
    var design=S.fire={buildings:X.MODS.length,storeys:X.MODS[0].fl.length,levels:{},hydrants:[],agent:!!X.fs.gasZones};
    function mat(c,m,layer){return {k:k,c:c,m:m||0,seg:10,L:layer||L,f:f,fg:GE.NOEDGE};}
    function box(x,y,z,w,h,d,c,m,layer){S.box(x,y,z,x+w,y+h,z+d,mat(c,m,layer));}
    function cyl(x,y,z,r,h,c,n){var o=mat(c,M.steel);o.seg=n||10;S.cyl(x,y,z,r,h,o);}
    function shaft(axis,a,b,u,y,r,c,n){var o=mat(c,M.steel);o.seg=n||12;S.cylH(axis,a,b,u,y,r,o);}
    function pipe(pts,r,c,layer){
      var o=mat(c,M.steel,layer);o.seg=6;S.pipe(pts,r,o);
    }
    function flow(id,pts,r,c,layer){
      S.flow(GR(id),pts,r,c,{L:layer||key||L,k:k,f:f,seg:6});
    }
    function demand(id,pts,pivot,r){
      // Preserve the visible pulse across the thicker ring and the riser.
      flow(id,pts.slice(0,pivot+1),.167,water);
      flow(id,pts.slice(pivot),r,water);
    }
    function wire(id,pts,c,active){
      pipe(pts,.014,steel);
      if(active!==false)flow(id,pts,.031,c||signal);
    }
    function stop(id,t,d,yaw,pit,angle){
      S.stops.push({id:id,mod:S.mod,f:S.mod<0?-1:f,t:t,d:d,yaw:yaw,pit:pit,fov:(angle||56)*Math.PI/180});
    }
    function tag(group,p,en,zh,layer){S.tag(GR(group),p,[en,zh],{L:layer||L,f:f});}
    function pick(x,y,z,w,h,d){S.pick([x,y,z,x+w,y+h,z+d],k,f,L);}
    function dial(x,y,z,r){
      shaft('z',z-.045,z,x,y,r,dark);
      S.disc(x,y,z+.002,r*.84,'z',mat(white));
      pipe([[x,y,z+.007],[x+r*.48,y+r*.42,z+.007]],r*.05,red);
      for(var i=-2;i<=2;i++)box(x+Math.sin(i)*r*.69,y+Math.cos(i)*r*.69,z+.006,.007,.009,.004,dark);
    }
    function wheel(x,y,z,r,c){
      var loop=[];
      for(var j=0;j<=16;j++)loop.push([x+r*Math.cos(j*Math.PI/8),y+r*Math.sin(j*Math.PI/8),z]);
      pipe(loop,r*.084,c);shaft('z',z-.18,z+.02,x,y,r*.16,steel);
      for(j=0;j<3;j++)pipe([[x,y,z],loop[1+5*j]],r*.066,c);
    }
    function trim(x,y,z,r){
      cyl(x,y-.17,z,r*1.47,.34,red);
      [-.215,.17].forEach(function(h){cyl(x,y+h,z,r*1.77,.045,burg);});
      shaft('z',z,z+.29,x,y,r*.47,steel);
      wheel(x,y,z+.33,r*1.39,red);
    }
    function panel(x,y,z,w,h,c){
      box(x,y,z,w,h,.13,c,M.steel);pick(x,y,z,w,h,.18);
      box(x+w*.065,y+h*.18,z+.132,w*.87,h*.74,.023,dark);
      box(x+w*.14,y+h*.59,z+.16,w*.72,h*.21,.01,rgb('#257489'),M.screen);
      for(var i=0;i<5;i++)for(var j=0;j<2;j++){
        box(x+w*(.148+i*.15),y+h*(.262+j*.164),z+.159,w*.077,h*.045,.012,j?(i===0?green:steel):white,j&&i===0?M.glow:0);
      }
      box(x+.055*w,y+h*.09,z+.133,.39*w,.04*h,.009,white);
    }
    function horn(x,y,z){
      box(x-.113,y-.14,z,.226,.28,.087,red,M.steel);
      box(x-.088,y+.027,z+.087,.176,.074,.041,white);
      for(var i=0;i<4;i++)box(x-.058,y-.094+i*.024,z+.088,.116,.009,.005,burg);
    }
    S.mod=-1;
    // Dedicated room in the operations wing. The NOC receives indication only.
    // PP 16/2021 art. 31 and PU 26/2008 §6.9 inform the access and equipment study.
    var ox=X.ofc[0]+13.78,oz=X.ofc[1]+6.17;
    var facp=X.OFC.fap=[ox+.679,1.69,oz+.251],noc=X.OFC.noc;
    design.room=[ox,.35,oz,ox+6.72,4.12,oz+6.51];
    design.facp=facp;
    (function controlRoom(){
      var wood=rgb('#A77654'),tile=rgb('#71818E'),trim=rgb('#304656'),sea=rgb('#296980');
      function b(x,y,z,w,h,d,c,m,ly){box(ox+x,y,oz+z,w,h,d,c,m,ly);}
      b(0,.35,0,6.72,.025,6.55,tile,M.tiles);
      b(0,.375,0,6.72,3.79,.18,paper,M.wall);b(0,.375,.18,.18,3.79,6.36,paper,M.wall);
      b(6.54,.375,.18,.18,3.79,3.37,paper,M.wall);b(6.54,.375,4.88,.18,3.79,1.66,paper,M.wall);
      b(6.54,2.74,3.55,.18,1.425,1.33,paper,M.wall);
      b(.18,.375,6.36,4.42,3.79,.18,paper,M.wall);b(5.96,.375,6.36,.58,3.79,.18,paper,M.wall);
      b(4.6,2.74,6.36,1.36,1.425,.18,paper,M.wall);
      // Entry from the lobby on the east and a door opening to the front approach.
      b(6.57,.375,3.55,.091,2.365,1.33,trim,M.steel);b(6.52,1.42,3.69,.133,.045,.28,steel2,M.steel);
      b(4.6,.375,6.415,1.36,2.365,.12,red,M.steel);b(4.77,1.4,6.35,.28,.05,.25,steel2,M.steel);
      b(4.46,2.75,6.316,1.65,.26,.49,red);b(4.91,1.89,6.54,.76,.12,.014,white);
      b(4.37,0,6.535,1.8,.37,1.62,steel2,M.conc);
      for(var j=0;j<3;j++)b(4.37,0,8.15+j*.39,1.8,.29-j*.092,.39,steel2,M.conc);
      b(0,3.94,.18,6.66,.1,6.36,white,M.tiles,'nocLid');
      for(var i=0;i<3;i++)for(j=0;j<2;j++){
        b(1.02+2*i,3.89,.83+j*2.73,.28,.05,1.86,white,M.glow,'nocLid');
      }
      b(.18,.377,.18,6.36,.137,.065,trim);
      // Surface conduit drops from the lidded trunking to each control panel.
      b(.185,3.136,.182,6.35,.146,.074,trim,M.steel);
      b(.188,3.146,.259,6.343,.127,.017,steel2,M.steel);
      b(.18,.38,.19,.07,.14,6.27,trim);
      b(.18,3.136,.18,.075,.146,6.16,trim,M.steel);
      b(.255,3.146,.18,.018,.127,6.16,steel2,M.steel);
      for(j=0;j<6;j++){
        b(.32+1.16*j,3.128,.221,.046,.162,.068,steel);
        b(.217,3.128,.331+1.146*j,.072,.162,.046,steel);
      }
      b(.2,2.73,1.53,.06,.29,1.77,steel,M.louvre);
      function sign(x,y,z,w,h,face,id){g.DCPlant.sign(S,ox+x,y,oz+z,w,h,face,id,L,k,f);}
      // Separate panel faces, gland plates, keyed battery compartments and latches.
      [.69,1.72,2.75].forEach(function(x,i){
        b(x,.41,.183,.91,2.19,.126,i?trim:burg,M.steel);
        panel(ox+x+.023,1.24,oz+.292,.859,1.29,i?steel:red);
        sign(x+.4525,2.138,.466,.617,.272,4,166+i);
        sign(x+.45,2.505,.438,.492,.102,4,173+i);
        b(x+.025,.472,.311,.856,.708,.027,i?steel:red,M.steel);
        b(x+.12,.613,.342,.662,.215,.024,dark,M.louvre);
        b(x+.124,.897,.343,.059,.183,.015,dark);
        b(x+.139,.937,.355,.029,.117,.022,steel2,M.steel);
        shaft('z',oz+.427,oz+.454,ox+x+.763,1.379,.03,dark);
        shaft('z',oz+.454,oz+.462,ox+x+.763,1.379,.021,steel2);
        b(x+.754,1.377,.462,.018,.005,.004,dark);
        b(x+.11,2.661,.19,.664,.047,.067,trim);
        for(var row=0;row<3;row++){
          var tx=ox+x+.146+row*.29;
          cyl(tx,2.6,oz+.234,.019,.537,steel2);
          cyl(tx,2.6,oz+.234,.027,.048,steel);
          b(x+.043,1.494+.383*row,.416,.034,.084,.029,trim,M.steel);
          b(x+.11+row*.23,1.718,.456,.185,.024,.012,steel);
        }
      });
      b(3.884,1.165,.188,2.32,1.52,.093,dark,M.steel);
      b(3.916,1.191,.28,2.255,1.464,.025,trim);
      sign(5.045,1.926,.309,2.19,1.379,4,164);
      pick(ox+3.884,1.165,oz+.188,2.32,1.52,.13);
      b(6.021,1.195,.308,.042,.014,.008,green,M.glow);
      b(4.265,2.684,.184,.084,.452,.062,steel2,M.steel);
      for(i=0;i<2;i++){
        b(.188,1.24,1.12+i*1.76,.05,1.19,1.55,trim);
        b(.243,1.28,1.16+i*1.76,.019,1.1,1.47,i?white:wood);
      }
      sign(.267,1.83,3.655,1.42,1.044,16,169);
      for(j=0;j<3;j++){
        b(.263,1.594,1.245+.451*j,.013,.621,.398,white);
        sign(.281,1.902,1.444+.451*j,.393,.615,16,171);
        shaft('x',ox+.272,ox+.293,oz+1.442+.451*j,2.199,.026,j?red:cyan);
      }
      b(1.8,1.11,2.3,3.03,.089,1.48,wood,M.steel);
      b(1.832,.776,2.37,2.94,.336,.07,trim,M.steel);
      for(i=0;i<2;i++)for(j=0;j<2;j++)b(1.91+i*2.68,.38,2.41+j*1.16,.094,.739,.1,trim,M.steel);
      b(2.46,1.201,2.6,1.51,.008,.95,white);
      sign(3.215,1.213,3.075,1.507,.95,1,169);
      // Handset, keypad and cord. A separate terminal records operator actions.
      b(2,1.2,2.86,.265,.064,.36,red,M.steel);
      b(1.998,1.27,2.86,.068,.039,.334,dark);
      [2.869,3.106].forEach(function(z){b(1.97,1.27,z,.11,.073,.092,dark);});
      for(i=0;i<3;i++)for(j=0;j<4;j++)b(2.116+i*.039,1.266,3+j*.043,.026,.009,.024,white);
      sign(2.171,1.268,2.938,.127,.068,1,179);
      var cord=[];
      for(j=0;j<=24;j++)cord.push([ox+2.018-.086*Math.sin(Math.PI*j/24),1.22+.065*j/24,oz+2.86-.193*Math.sin(Math.PI*j/24)+.006*(j%2)]);
      pipe(cord,.008,dark);
      b(4.061,1.202,2.654,.443,.021,.249,dark);
      b(4.245,1.22,2.691,.078,.292,.069,steel);
      b(3.963,1.324,2.716,.629,.378,.042,dark);
      sign(4.28,1.517,2.762,.587,.335,4,164);
      b(4.032,1.201,3.074,.456,.014,.16,dark);
      for(i=0;i<14;i++)for(j=0;j<5;j++)b(4.043+i*.031,1.217,3.083+j*.029,.027,.011,.025,trim);
      b(4.562,1.202,3.11,.053,.027,.097,trim);
      GE.EQ.person(S,ox+4.212,oz+4.03,rgb('#1F7085'),{y:.375,seated:true,L:'int'});
      sign(5.285,2.883,6.81,.795,.204,4,154);
      sign(5.285,2.883,6.31,.631,.192,8,137);
      sign(6.532,2.91,4.216,.577,.193,32,137);
      horn(ox+3.36,2.87,oz+.18);
      wire('notice',[facp,[facp[0],2.89,oz+.229],[ox+3.36,2.89,oz+.229],[ox+3.36,2.89,oz+.27]]);
      wire('alarm',[facp,[facp[0],.24,facp[2]],[noc[0]-1.33,.24,facp[2]],[noc[0]-1.33,.24,noc[2]],[noc[0]-1.33,2,noc[2]]],cyan);
      S.anchor('fap',[facp[0],2.62,facp[2]],0,'site',3);
      tag('alarm',[facp[0],2.54,facp[2]],'Addressable fire alarm panel','可寻址火灾报警控制器');
      tag('alarm',[ox+5.03,2.6,oz+.38],'Zone map • NOC receives status','分区图 • NOC接收状态');
      tag('alarm',[ox+2.142,1.35,oz+3.16],'Emergency telephone','消防电话');
      stop('fireRoom',[ox+3.08,1.72,oz+.53],5.68,.012,.124,64);
      stop('annunciator',[ox+2.134,1.84,oz+.394],2.116,.093,.053,58);
      stop('zoneMap',[ox+4.683,1.89,oz+.293],2.16,-.056,.018,54);
    })();

    // Connections below grade use a ground-plane overlay in the fire view.
    // One illustrated flow path through the two-sided ring does not predict flow split.
    var x=fp.fpx,z=fp.fpz,rx0=st.rx0+1.62,rx1=st.rx1-1.62,rz0=st.rz0+1.62,rz1=st.rz1-1.62,yg=.197;
    var a=[rx0,yg,rz0],b=[rx1,yg,rz0],c=[rx1,yg,rz1],d=[rx0,yg,rz1];
    var ring=[a,b,c,d,a],entry=[rx1,yg,z-1.02];
    var lead=[fp.out,[x+10.4,yg,z+5.6],[x+10.4,yg,entry[2]],entry];
    var pump=[[x+11.3,.9,z+4.5],[x+10,.9,z+4.5],[x+10,.9,z+1.2],[x+1.6,.9,z+1.2],[x+1.6,.9,z+3.6],
      [x+1.6,2.6,z+3.6],[x+1.6,2.6,z+5.6],fp.out];
    design.ring=ring;design.pump=pump;
    k='fire';L='int';
    // Parallel electric, diesel and pressure-maintenance sets. Only the example duty pump runs on demand.
    pipe(pump.slice(0,3),.199,red,'site');
    var tank2=[[x+25,.9,z+.3],[x+25,.9,z-.81],[x+10,.9,z-.81],[x+10,.9,z+1.2]];
    pipe(GE.elbows(tank2,.31,3),.196,red,'site');
    [15.5,25].forEach(function(dx,i){
      L='site';var tx=x+dx;
      cyl(tx,8.38,z+4.5,4.24,.084,steel2,32);
      cyl(tx,8.46,z+4.5,.51,.195,steel,16);
      for(var j=0;j<2;j++)cyl(tx,1.8+j*4.3,z+4.5,4.24,.074,burg,32);
      [tx-.28,tx+.28].forEach(function(xx){cyl(xx,.32,z+8.84,.032,8.92,steel);});
      for(j=0;j<28;j++)shaft('x',tx-.28,tx+.28,z+8.84,.56+j*.307,.022,steel);
      box(tx-.5,.2,z+8.34,1,.12,.83,steel,M.grille);
      if(i)shaft('z',z-.35,z-.03,tx,.9,.266,burg);
      else shaft('x',x+10.53,x+10.88,z+4.5,.9,.266,burg);
    });
    L='int';
    [1.6,4.6,7.6].forEach(function(dx,i){
      var px=x+dx,sz=i===2?.074:.14;
      pipe([[px,.9,z+1.2],[px,.9,z+3.6]],sz,red);
      for(var j=0;j<3;j++)shaft('z',z+1.71+j*.57,z+1.78+j*.57,px,.9,sz*1.52,burg);
      cyl(px,.98,z+2,.03,.35,steel);
      dial(px,1.36,z+2.08,.115);
      trim(px,1.927,z+3.6,.134);
      pipe([[px,1.41,z+3.6],[px+.32,1.41,z+3.6],[px+.32,2.34,z+3.6]],.027,steel);
      dial(px+.32,2.37,z+3.64,.096);
      var small=i===2;
      box(px-.126,.351,z+3.34,small?.29:.625,small?.414:.306,.52,burg,M.steel);
      if(i!==1){
        var foot=px+(small?.31:.83),wide=small?.448:.86;
        [3.43,3.76].forEach(function(v){
          box(foot,.351,z+v-.077,wide,small?.468:.381,.151,dark,M.steel);
          box(foot-.065,.351,z+v-.09,wide+.13,.072,.184,steel,M.steel);
        });
        for(j=0;j<7;j++){
          var u=foot+j*wide/7;
          shaft('x',u,u+.022,z+3.6,.9,small?.171:.315,steel);
        }
        box(foot+.117,.878,z+3.63,small?.213:.374,small?.213:.304,small?.193:.327,steel,M.steel);
      }else{
        box(px+.856,.42,z+4.155,1.038,.968,.043,dark,M.louvre);
        for(j=0;j<6;j++)box(px+.904+j*.16,1.49,z+3.241,.098,.073,.647,steel,M.steel);
        pipe(GE.elbows([[px+1,1.51,z+3.62],[px+1,2.68,z+3.62],[px+1,2.68,z+.25]],.175,3),.071,steel);
      }
      box(px-.36,.32,z+7.32,.83,1.61,.107,burg,M.cubicle);
      pipe([[px+.031,.91,z+7.32],[px+.031,.156,z+7.32],[px+.031,.156,z+4.56],[px+1,.156,z+4.56],[px+1,.85,z+4.56],[px+1,.85,z+3.62]],.045,steel);
      tag('fireW',[px,2.8,z+3.6],['Electric duty pump','Diesel standby','Pressure maintenance'][i],['电动主泵','柴油备用','稳压泵'][i]);
    });
    // Test connection and monitoring originate at real terminals.
    pipe([[x+9.43,2.6,z+5.6],[x+9.43,2.6,z+7.3],[x+9.43,1.949,z+7.3],[x+10.25,1.949,z+7.3]],.083,red);
    for(var i=0;i<3;i++)shaft('x',x+10.4,x+10.55,z+6.88+i*.4,1.95,.105,brass);
    var ctrl=[x+1.65,1.75,z+7.33];
    wire('mon',[ctrl,[ctrl[0],.072,ctrl[2]],[facp[0]+1,.072,ctrl[2]],[facp[0]+1,.072,facp[2]],[facp[0]+1,1.56,facp[2]]],cyan);
    // Internal faces of the pump building remain in the low camera view.
    box(x+.25,.12,z+.24,9.5,4.37,.088,paper,M.block);
    box(x+.25,.12,z+.31,.105,4.37,8.4,paper,M.block);
    box(x+9.65,.12,z+.31,.105,4.37,8.4,paper,M.block);
    for(i=0;i<3;i++){
      box(x+1.1+i*3,2.24,z+.33,1.6,1.27,.06,steel,M.louvre);
      box(x+.97+i*3,.15,z+7.31,1.54,.025,1.16,dark,M.grille);
      box(x+1.48+i*3,4.22,z+1.51,.21,.087,4.4,white,M.glow,'pumpLid');
    }
    box(x+.26,4.31,z+.27,9.46,.15,8.46,paper,M.clad,'pumpLid');
    stop('pump',[x+4.87,1.24,z+3.52],3.294,-.051,.134,73);
    stop('ringMain',[(rx0+rx1)/2,0,(rz0+rz1)/2],Math.max(rx1-rx0,rz1-rz0)*1.14,.04,1.402,64);
    pipe(ring,.128,red,'fireMain');pipe(lead,.137,red,'fireMain');
    pipe([fp.out,lead[1]],.132,red,'site');
    ['fireW','yardWater','hoseWater'].forEach(function(id){
      flow(id,GE.elbows(pump,.177,3),.236,water,'site');
      flow(id,GE.elbows(lead,.39,3),.178,water,'site');
    });
    L='site';k='hydrant';
    var terminal=[rx1,yg,entry[2]+9.92];
    function hydrant(p,demo){
      var u=p[0],v=p[2];design.hydrants.push(p);
      box(u-.447,.04,v-.45,.894,.081,.9,steel2,M.conc);
      cyl(u,.122,v,.243,.103,burg);
      cyl(u,.19,v,.143,.81,red,16);cyl(u,.956,v,.18,.064,white);
      cyl(u,1.02,v,.164,.092,red);cyl(u,1.11,v,.071,.068,brass,6);
      shaft('x',u-.303,u+.302,v,.749,.095,red);
      [-1,1].forEach(function(side){shaft('x',u+.313*side-.027,u+.313*side+.027,v,.749,.104,brass,8);});
      shaft('z',v+.09,v+.346,u,.684,.109,red);
      shaft('z',v+.274,v+.365,u,.684,.124,steel);
      // The training outlet has a connected hose. No free jet from a closed cap.
      if(demo){
        var hose=GE.elbows([[u,.684,v+.352],[u,.684,v+.763],[u,.142,v+1.31],[u,.141,v+2.9],[u-.6,.141,v+4.11],[u-.68,.141,v+5.5]],.321,5);
        pipe(hose,.074,rgb('#B89462'));shaft('z',v+5.43,v+5.766,u-.68,.141,.091,steel);
        var path=[entry,p,[u,.684,v]].concat(hose,[[u-.68,.141,v+5.766]]);
        demand('yardWater',path,2,.103);
        design.yard=path;
        tag('yardWater',[u,1.23,v],'Hydrant • hose demand','消火栓 • 水带用水');
        stop('yardHydrant',[u,.614,v+.16],2.934,.791,.204,51);
        S.anchor('hydrant',[u,1.25,v],0,'site',2);
      }
      pick(u-.326,.08,v-.23,.656,1.14,.58);
    }
    hydrant(terminal,true);
    for(i=0;i<4;i++){
      var start=ring[i],end=ring[i+1],len=Math.hypot(end[0]-start[0],end[2]-start[2]);
      for(var s=17;s<len;s+=39){
        var pos=[start[0]+(end[0]-start[0])*s/len,yg,start[2]+(end[2]-start[2])*s/len];
        if(Math.hypot(terminal[0]-pos[0],terminal[2]-pos[2])>12)hydrant(pos,false);
      }
    }
    S.count('hydrant',design.hydrants.length);

    X.MODS.forEach(function(info,bi){
      S.mod=bi;f=0;L='int';k='sprk';
      var x0=info.m.x,z1=info.m.z+X.BW,x1=x0+X.BL;
      var west=x0+X.CORE,east=x1-X.CORE,sx=west-3.86,sz=z1-6.48;
      // Wet riser at the stair core, upstream of each supervised preaction station.
      var branch=[[rx0,yg,z1+.31],[sx,yg,z1+.31],[sx,yg,sz]];
      var toRiser=[entry,b,a].concat(branch);
      pipe(branch,.114,red,'fireMain');
      pipe([[sx,.14,sz],[sx,X.BH-.74,sz]],.112,red,'int');
      // Check-valved fire department inlet outside. No permanent outflow here.
      k='hydrant';L='site';
      var inlet=x0+1.43,wall=z1+.23;
      box(inlet-.395,.69,z1-.045,.79,.52,.234,red,M.steel);
      box(inlet-.39,1.277,z1-.01,.78,.153,.07,white);
      g.DCPlant.sign(S,inlet,1.35,wall+.085,.552,.136,4,176,L,k,f);
      pipe([[sx,.243,sz],[inlet,.243,sz],[inlet,.243,z1-.43],[inlet,.953,z1-.43],[inlet,.953,wall]],.081,red);
      [-.17,.17].forEach(function(side){
        shaft('z',wall-.07,wall+.14,inlet+side,.94,.099,brass);shaft('z',wall+.13,wall+.18,inlet+side,.94,.104,red);
      });
      pick(inlet-.4,.68,z1,.8,.56,.42);
      info.fl.forEach(function(fl,level){
        f=level;key='fireZone'+bi+'-'+level;L='int';k='sprk';
        var zones=design.levels[bi+'-'+f]={b:bi,f:f,footprint:[x0,info.m.z,x1,z1],calls:[],halls:[]};
        var y=fl.yF,cy=(f+1)*H-.69,xv=sx+1.04;
        var node=[west-.648,y+1.7,sz-.79];
        // Core bays (recessed from the cross-passage). Isolation valve,
        // check assembly, supervisory pressure, supervised trim and low-point drain.
        box(x0+.3,y,z1-7.41,X.CORE-.31,H-.49,.16,paper,M.block);
        box(x0+.3,y,z1-7.28,.17,H-.74,6.91,steel2,M.wall);
        box(x0+.48,y,z1-7.21,X.CORE-.48,.041,6.81,steel,M.tiles);
        box(x0+.463,y+3.12,z1-7.244,X.CORE-.523,.126,.08,red);
        box(x0+.46,y+.01,z1-7.228,X.CORE-.5,.163,.086,dark);
        box(west-.146,y,sz-.73,.146,3.12,1.46,steel2,M.block);
        box(west-.146,y,sz+2.21,.146,3.12,z1-sz-2.58,steel2,M.block);
        box(west-.135,y,sz+.73,.11,2.37,1.48,steel,M.steel);
        box(west-.14,y+2.37,sz+.73,.12,.75,1.48,steel2,M.block);
        box(west-.244,y+1.14,sz+1.04,.14,.061,.28,steel2,M.steel);
        var valve=[[sx,y+.709,sz],[xv,y+.709,sz],[xv,cy,sz]];
        if(fl.halls.length){
          pipe(valve,.103,red);
          trim(xv,y+1.068,sz,.107);
          cyl(xv,y+1.425,sz,.203,.394,red,14);
          for(var j=0;j<2;j++)cyl(xv,y+1.368+j*.451,sz,.222,.072,burg);
          shaft('z',sz+.13,sz+.286,xv,y+1.633,.147,steel);
          shaft('z',sz+.284,sz+.31,xv,y+1.633,.131,red,8);
          for(j=0;j<2;j++){
            var dx=j?.403:-.403;
            pipe([[xv,y+1.61+dx,sz],[xv+dx,y+1.61+dx,sz],[xv+dx,y+2.27,sz],[xv+dx,y+2.27,sz+.19]],.028,brass);
            dial(xv+dx,y+2.27,sz+.234,.134);
          }
          var pres=[xv-.14,y+2.54,sz+.08];
          box(pres[0],pres[1],pres[2],.289,.205,.18,amber,M.steel);
          box(xv+.498,y+1.6,sz-.045,.142,.286,.15,dark);
          pipe([[xv,y+1.611,sz],[xv+.562,y+1.611,sz],[xv+.562,y+.235,sz],[xv+.562,y+.235,sz+.422]],.043,red);
          box(xv+.31,y+.05,sz+.28,.56,.049,.4,dark,M.grille);
          k='fap';
          panel(xv+.73,y+1.38,sz-.73,.773,.89,red);
          var ctl=[xv+1.106,y+1.81,sz-.55];
          wire('supervise',[pres,[pres[0],y+2.784,sz+.08],[ctl[0],y+2.784,sz+.08],[ctl[0],y+2.784,ctl[2]],ctl,node]);
          wire('valveTrip',[ctl,[ctl[0],y+1.656,sz],[xv+.564,y+1.656,sz]]);
          zones.valve=valve;
          pick(xv-.52,y+.64,sz-.31,1.143,2.3,.681);
          S.anchor('sprk',[xv,y+2.64,sz],f,'int',bi||f!==X.fTop?0:2);
          stop('valve',[xv+.26,y+1.63,sz-.02],2.72,.23,.082,57);
          tag('valveTrip',[xv,y+1.96,sz+.182],'Double interlock • valve','双联锁预作用阀',key);
          tag('supervise',[xv,y+2.81,sz],'Low-air monitor','气压监视',key);
        }
        // Landing valve supplied directly from the wet riser bypasses the dry sprinkler network.
        k='hydrant';
        var hoseEnd=[sx+.12,y+1.141,sz+.833];
        var hose=[[sx,y+1.141,sz],[sx,y+1.141,sz+.44],[sx+.12,y+1.141,sz+.44],hoseEnd];
        pipe(hose,.079,red);
        box(sx-.301,y+.33,sz+.223,.736,1.38,.12,red,M.steel);
        g.DCPlant.sign(S,sx+.07,y+1.598,sz+.348,.51,.136,4,177,L,k,f);
        shaft('z',sz+.36,sz+.585,sx+.12,y+1.141,.139,brass);
        wheel(sx+.12,y+1.42,sz+.602,.131,red);
        cyl(sx+.12,y+1.201,sz+.45,.041,.251,brass);
        shaft('z',sz+.738,sz+.838,sx+.12,y+1.141,.104,steel);
        for(j=0;j<10;j++)box(sx-.22+j*.057,y+.424,sz+.35,.045,.446,.23,white);
        var hoseLine=toRiser.concat(hose);
        demand('hoseWater',hoseLine,toRiser.length,.1);
        zones.hose=hoseLine;pick(sx-.312,y+.32,sz+.24,.751,1.39,.589);
        tag('hoseWater',[sx+.118,y+1.61,sz+.56],'Landing valve • wet riser','消火栓阀 • 湿式立管',key);
        stop('hose',[sx+.081,y+1.058,sz+.46],1.69,.35,.146,56);
        k='fap';
        panel(west-.977,y+1.202,sz-.774,.665,.734,dark);
        wire('alarm',[node,[node[0],.116,node[2]],[node[0],.116,z1+1.031],[facp[0],.116,z1+1.031],[facp[0],.116,facp[2]],facp],signal);
        // Emergency route entries with a distinct MCP, notification appliance and exit indicator.
        // Terminal geometry illustrates one circuit. Detector placement requires a separate study.
        function station(xx,zz,primary){
          var t=xx+1.119,left=primary?x0+.23:east,right=primary?west:x1-.249;
          // Full door return, head and skirting. Affix both devices to the hinge-side wall.
          box(left,y,zz-.06,xx-.784-left,H-.41,.151,paper,M.wall);
          box(xx+.764,y,zz-.06,right-xx-.764,H-.41,.151,paper,M.wall);
          box(xx-.784,y+2.545,zz-.06,1.548,H-2.955,.151,paper,M.wall);
          box(left,y,zz-.08,xx-.784-left,.144,.025,steel,M.steel);
          box(xx+.764,y,zz-.08,right-xx-.764,.144,.025,steel,M.steel);
          box(xx-.784,y,zz-.072,1.548,2.545,.137,dark,M.steel);
          box(xx-.702,y+.036,zz-.096,1.396,2.435,.021,steel2,M.steel);
          box(xx-.313,y+1.393,zz-.127,.383,.71,.06,dark,M.steel);
          box(xx-.287,y+1.42,zz-.136,.33,.654,.021,rgb('#416478'),M.glass);
          for(var h=0;h<3;h++)box(xx+.679,y+.289+h*.938,zz-.118,.05,.154,.039,steel,M.steel);
          box(xx+.149,y+2.277,zz-.135,.436,.116,.06,steel,M.steel);
          box(xx-.683,y+1.039,zz-.143,1.248,.066,.077,steel,M.steel);
          box(xx-.302,y+2.683,zz-.117,.6,.226,.141,rgb('#17825A'));
          g.DCPlant.sign(S,xx,y+2.791,zz-.121,.567,.201,8,137,L,k,f);
          box(t-.262,y+1.118,zz-.082,.543,1.621,.104,paper,M.steel);
          box(t-.095,y+1.223,zz-.17,.19,.213,.093,red,M.steel);
          box(t-.062,y+1.272,zz-.181,.124,.09,.015,white);
          box(t-.036,y+1.309,zz-.187,.069,.017,.009,red);
          box(t-.067,y+1.391,zz-.177,.118,.01,.01,white);
          g.DCPlant.sign(S,t,y+1.68,zz-.086,.262,.262,8,172,L,k,f);
          var mcp=[t,y+1.341,zz-.173],hornPt=[t,y+2.314,zz-.157];
          box(t-.107,y+2.177,zz-.174,.214,.263,.107,red);
          box(t-.073,y+2.327,zz-.201,.146,.077,.034,white);
          for(var i=0;i<5;i++)box(t-.07,y+2.208+i*.021,zz-.179,.14,.01,.01,burg);
          pick(t-.102,y+1.207,zz-.201,.212,.257,.164);
          var hub=[node[0],y+2.899,zz-.112];
          var path=[mcp,[t,mcp[1],zz-.112],[t+.207,mcp[1],zz-.112],[t+.207,y+2.899,zz-.112],hub,[hub[0],hub[1],node[2]],node];
          wire('mcp',path,signal,primary);
          wire('notice',[node,[node[0],y+3.03,node[2]],[node[0],y+3.03,zz-.105],[t,y+3.03,zz-.105],[t,hornPt[1],zz-.105],hornPt],cyan);
          zones.calls.push(mcp);
          if(primary){
            box(x0+.16,y,z1-18.42,.18,H-.42,7.52,paper,M.block,'hallLid');
            box(x0+.33,y,z1-18.4,.08,.19,7.46,dark,M.steel,'hallLid');
            box(x0+.34,y+3.123,z1-18.4,.061,.106,7.42,red,M.steel,'hallLid');
            box(west-2.487,y+3.475,z1-15.211,.23,.05,3.653,white,M.glow,'hallLid');
            box(west-3.647,y+1.47,zz-.121,.611,.73,.071,white,M.steel);
            box(west-3.591,y+1.539,zz-.198,.514,.586,.091,steel2);
            for(var q=0;q<4;q++)box(west-3.558+.119*q,y+1.581,zz-.209,.081,.468,.015,dark);
            zones.callWire=path;
            stop('callPoint',[t-.385,y+1.849,zz-.136],2.604,2.92,.084,58);
            tag('mcp',[t+.414,y+1.671,zz-.175],'Manual alarm only','手动火警',key);
            tag('notice',[t+.4,y+2.654,zz-.168],'Sounder & beacon','声光警报器',key);
          }
        }
        station(west-2.06,z1-11.062,true);station(east+1.143,z1-11.062,false);

        fl.halls.forEach(function(hi,ix){
          var hd=hi.yC-.25,ah=hd+.094,zh=hi.hz1-1.044,za=hi.hz1-.602,vx=hi.hx0+1.196,vz=hi.hz1-.15;
          var cx=(hi.hx0+hi.hx1)*.5,entryZ=sz+.193;
          var detector=[vx,y+1.732,vz-.146],active=ix===0;
          var branches=[],first=hi.pods[0];
          if(!first)return;
          // A branch at the east end of the floor main feeds back towards the west.
          // The dry main never touches the air sampling header.
          k='sprk';
          var main=[[xv,cy,sz],[cx,cy,sz],[cx,cy,zh],[cx,hd,zh]];
          pipe(main,.077,red);
          pipe([[hi.hx0+.34,hd,zh],[hi.hx1-.34,hd,zh]],.071,red);
          [hi.hx0+.34,hi.hx1-.34].forEach(function(u){shaft('x',u-.042,u+.042,zh,hd,.091,burg);});
          k='vesda';
          // All sampling holes return to a single illustrative aspirator via a closed header.
          var asp=[[vx,ah,za],[vx,y+2.131,za],[vx,y+2.131,detector[2]],detector];
          pipe(asp,.042,white);
          panel(vx-.379,y+1.234,vz-.248,.758,.731,paper);
          box(vx-.39,y+1.23,vz-.028,.791,.82,.161,steel,M.steel);
          box(vx-.328,y+1.28,vz-.253,.642,.584,.021,red);
          box(vx-.27,y+1.512,vz-.28,.535,.29,.034,dark);
          for(var led=0;led<8;led++)box(vx-.205+led*.051,y+1.613,vz-.289,.024,.094,.012,led<2?green:steel,led<2?M.glow:0);
          box(vx-.19,y+1.356,vz-.274,.385,.066,.032,white);
          var signalPath=[[vx-.225,y+1.566,vz-.043],[vx-.225,ah+.24,vz-.043],[node[0],ah+.24,vz-.043],[node[0],ah+.24,node[2]],node];
          wire('sense',signalPath,signal,active);
          if(active){
            S.anchor('vesda',[vx,y+2.08,vz-.4],f,'int',bi||f!==X.fTop?0:2);
            stop('sample',[vx,y+1.879,vz-.24],2.15,2.943,.146,58);
            tag('vesda',[vx,y+2.06,vz-.462],'Aspirator • sampled air in','吸气探测器 • 进气口');
          }
          var lastX=hi.pods[hi.pods.length-1].px-X.G.COLD*.5-.45;
          pipe([[vx,ah,za],[lastX,ah,za]],.036,white);
          hi.pods.forEach(function(pd,idx){
            var xh=pd.px-X.G.COLD*.5+.45,xa=xh-.9,tail=pd.za-.38,end=Math.min(zh-.32,Math.max(pd.zA,pd.zB||pd.zA));
            var heads=[],samplers=[];
            k='sprk';pipe([[xh,hd,zh],[xh,hd,tail]],.043,red);
            shaft('z',tail-.043,tail+.065,xh,hd,.061,burg);
            k='vesda';pipe([[xa,ah,tail],[xa,ah,za]],.029,white);
            shaft('z',tail-.026,tail+.068,xa,ah,.037,red);
            var points=[[xa,ah,tail],[xa,ah,za],[vx,ah,za]].concat(asp.slice(1));
            flow('vesda',points,.044,sample,'int');
            for(var hz=pd.za;hz<end||!heads.length;hz+=3.04){
              k='sprk';
              var detailed=idx===0&&active&&heads.length<3;
              cyl(xh,hd-.078,hz,.034,.081,brass,6);
              cyl(xh,hd-.144,hz,.01,.076,red,6);
              cyl(xh,hd-.158,hz,.066,.017,brass,8);
              if(detailed){
                [-1,1].forEach(function(side){
                  pipe([[xh+side*.026,hd-.052,hz],[xh+side*.039,hd-.081,hz],[xh+side*.031,hd-.132,hz],[xh,hd-.147,hz]],.006,brass);
                });
                for(var tooth=0;tooth<10;tooth++){
                  var angle=tooth*Math.PI/5;
                  box(xh+.063*Math.sin(angle)-.005,hd-.164,hz+.063*Math.cos(angle)-.005,.012,.02,.012,brass);
                }
              }
              heads.push([xh,hd-.16,hz]);
              k='vesda';cyl(xa,ah-.033,hz,.044,.062,red,6);
              cyl(xa,ah-.041,hz,.016,.011,dark,6);samplers.push([xa,ah-.043,hz]);
            }
            branches.push({sprinklers:heads,samplers:samplers,air:points});
            if(idx||!active)return;
            // One example sprinkler per selected floor. No spray at closed heads.
            var hit=heads[Math.min(1,heads.length-1)],headZ=hit[2];
            var route=toRiser.concat(valve,main.slice(1),[[xh,hd,zh],[xh,hd,headZ],hit]);
            k='sprk';demand('fireW',route.slice(0,-2),toRiser.length,.119);
            flow('fireW',route.slice(-3),.054,water);
            S.emitter({type:'spray',gr:GR('spray'),f:f,L:key,heads:[hit],n:472,size:.061,c:[119,200,255],a:229,floor:y});
            S.emitter({type:'plume',gr:GR('smoke'),p:[pd.px+X.rd*.56,y+X.rh+.12,headZ],r:.14,n:22,rise:.82,life:4,size:.45,
              c:[109,119,126],a:94,L:key,f:f,cap:hi.yC-.25});
            zones.head=hit;zones.water=route;
            stop('heads',[xh-.33,hd-.585,headZ],2.36,.41,.108,54);
            tag('vesda',[xa,ah-.165,headZ],'Smoke sampling port • air','感烟采样孔 • 空气');
            tag('fireW',[xh+.12,hd-.236,headZ],'One open head • water','单只喷头开启 • 水',key);
          });
          zones.halls.push({bounds:[hi.hx0,hi.y,hi.hz0,hi.hx1,hi.yC,hi.hz1],detector:detector,branches:branches});
          if(!(design.agent&&active))return;
          // Supplemental total flooding of one illustrative enclosure. The separate control
          // and discharge lines never connect to sampling tubes or to sprinkler piping.
          k='agent';
          var gx=east+.756,gz=z1-6.603,gy=y+1.996,pipeY=hd-.329;
          var bank=[gx+.68,gy,gz],gPanel=[gx+2.313,y+1.805,gz-.357];
          box(east,y,z1-7.41,X.CORE-.32,H-.51,.199,paper,M.wall);
          box(x1-.483,y,z1-7.23,.17,H-.77,6.818,paper,M.wall);
          box(east,y,z1-7.216,X.CORE-.41,.044,6.79,steel2,M.tiles);
          box(east,y,z1-7.21,.155,3.275,2.328,paper,M.block);
          box(east,y,z1-4.882,.116,2.448,1.345,steel,M.clad);
          box(east,y,z1-3.537,.155,3.275,3.229,paper,M.block);
          box(gx-.27,y+.044,gz-.264,1.99,.081,.542,dark,M.steel);
          for(var q=0;q<4;q++){
            var tx=gx+q*.449;
            cyl(tx,y+.138,gz,.178,1.405,burg,18);
            cyl(tx,y+1.493,gz,.152,.104,red,14);
            cyl(tx,y+1.597,gz,.092,.075,brass);
            cyl(tx,y+1.667,gz,.053,.106,dark,8);
            cyl(tx,y+.411,gz,.19,.064,steel);
            cyl(tx,y+1.234,gz,.188,.064,steel);
            box(tx-.083,y+.91,gz+.165,.166,.217,.016,white);
            dial(tx,y+1.692,gz+.133,.057);
            pipe(GE.elbows([[tx,y+1.739,gz],[tx,y+1.855,gz+.131],[tx,gy,gz+.127],[tx,gy,gz]],.038,3),.022,dark);
          }
          pipe([[gx-.116,gy,gz],[gx+1.5,gy,gz]],.058,steel);
          panel(gx+1.891,y+1.366,gz-.584,.852,.951,red);
          var outletZ=hi.hz1-1.927,firstNozzle=[cx,pipeY-.137,outletZ];
          var line=[bank,[bank[0],cy-.26,gz],[bank[0],cy-.26,outletZ],[cx,cy-.26,outletZ],[cx,pipeY,outletZ],firstNozzle];
          pipe(line,.045,steel2);flow('agent',line,.068,agent);
          cyl(cx,pipeY-.182,outletZ,.088,.135,brass,16);
          cyl(cx,pipeY-.179,outletZ,.093,.019,steel,16);
          cyl(cx,pipeY-.048,outletZ,.084,.036,brass,8);
          for(var port=0;port<10;port++){
            var ang=port*Math.PI/5;
            pipe([[cx,pipeY-.11,outletZ],[cx+.093*Math.sin(ang),pipeY-.11,outletZ+.093*Math.cos(ang)]],.013,dark);
          }
          S.emitter({type:'agentTrace',gr:GR('agent'),f:f,L:key,p:firstNozzle,c:[184,166,255],n:116});
          var along=hi.hz0+Math.min(3.21,(hi.hz1-hi.hz0)*.249);
          pipe([[cx,pipeY,outletZ],[cx,pipeY,along]],.044,steel2);
          for(var m=along;m<outletZ-3;m+=6.4){
            var endPt=[cx,pipeY-.132,m];
            cyl(cx,pipeY-.179,m,.091,.118,brass);
            pipe([[cx,pipeY,m],endPt],.039,steel2);
            flow('agent',[[cx,pipeY,outletZ],[cx,pipeY,m],endPt],.058,agent);
          }
          var pilot=[gPanel,[gPanel[0],gy+.314,gPanel[2]],[gx,gy+.314,gPanel[2]],[gx,gy+.314,gz],[gx,y+1.725,gz]];
          wire('gasTrip',pilot,violet);
          // Independent confirmation inputs and the warning circuit are distinct from the manual alarm.
          for(q=0;q<2;q++){
            var src=[cx-1+q*2,hi.yC-.26,outletZ-.436];
            cyl(src[0],src[1]-.08,src[2],.113,.081,white);
            cyl(src[0],src[1]-.107,src[2],.084,.04,steel);
            wire('release',[src,[src[0],hi.yC-.061,src[2]],[gPanel[0],hi.yC-.061,src[2]],[gPanel[0],hi.yC-.061,gPanel[2]],gPanel],amber);
          }
          var beacon=[gPanel[0]+.619,y+2.693,gz-.541];
          horn(beacon[0],beacon[1],gz-.593);
          wire('release',[gPanel,[gPanel[0],beacon[1],gPanel[2]],beacon],amber);
          wire('agentEvent',[gPanel,[gPanel[0],cy-.08,gPanel[2]],[node[0],cy-.08,gPanel[2]],node],signal);
          box(gx+2.88,y+1.298,gz-.592,.209,.249,.135,amber);
          box(gx+2.91,y+1.36,gz-.455,.143,.088,.014,dark);
          box(gx+2.829,y+1.26,gz-.424,.319,.326,.019,steel2,M.glass);
          box(gx+2.875,y+1.323,gz-.394,.227,.167,.009,amber);
          pipe([[gx+2.982,y+1.516,gz-.516],[gx+2.982,y+1.863,gz-.516],gPanel],.014,steel);
          box(gx+1.86,y+2.61,gz-.591,.854,.176,.082,amber);
          g.DCPlant.sign(S,gx+2.297,y+2.694,gz-.506,.615,.153,4,178,L,k,f);
          stop('gasPanel',[gPanel[0]+.105,y+1.953,gz-.32],2.164,.24,.095,62);
          stop('bottles',[gx+1.248,y+1.159,gz],3.42,.164,.134,54);
          stop('nozzle',[cx,pipeY-.245,outletZ],2.225,2.897,.064,57);
          zones.agent={line:line,cylinders:bank,outlet:firstNozzle,pilot:pilot,panel:gPanel};
          S.anchor('agent',bank,f,'int',bi||f!==X.fTop?0:2);
          pick(gx-.18,y+.13,gz-.17,1.71,1.96,.362);
          tag('agent',[cx,pipeY-.242,outletZ],'Discharge nozzle • agent','喷嘴 • 洁净气体',key);
          tag('release',[gPanel[0],y+2.517,gPanel[2]],'Releasing panel • warning','灭火控制器 • 预警',key);
          tag('agent',[gx+.554,gy+.163,gz],'Manifold • dedicated cylinders','汇流管 • 独立钢瓶组',key);
        });
      });
    });
    S.mod=-1;
  }
  g.DC3DFire={build:build,indicate:indicate,status:status,describe:describe,options:options};
})(window);
