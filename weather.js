// 天氣／氣氛效果:前後兩層 canvas 粒子。管理頁預覽與客戶頁共用。
// 只在預覽與鏡頭拍照模式顯示;iPhone/Android 系統 AR 地面擺放時不會出現。
(function(){
'use strict';
var TYPES=['none','rain','snow','lightning','petals','stardust','bubbles','fireflies'];
var BASE={rain:170,snow:130,lightning:60,petals:70,stardust:110,bubbles:60,fireflies:55};
var MAXP=260;
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function countFor(type,density){
  if(!BASE[type])return 0;
  return clamp(Math.round(BASE[type]*clamp(+density||100,10,200)/100),0,MAXP);
}
// 閃電間隔:最少 3.5 秒一次單閃,避免頻閃(光敏安全),速度再快也不突破下限
function strikeDelay(rand,speed){
  var sp=clamp((+speed||100)/100,0.2,2);
  return Math.max(3500,(4200+rand*5200)/sp);
}
function makeParticle(type,w,h,rand,anywhere){
  rand=rand||Math.random;
  var depth=rand()<0.4?0:1; // 0=後層(細/暗),1=前層
  var p={x:rand()*w,y:anywhere?rand()*h:-20,depth:depth,
    size:0.6+rand()*1.6,rot:rand()*Math.PI*2,vr:(rand()-0.5)*1.6,
    phase:rand()*Math.PI*2,alpha:0.35+rand()*0.6,vx:0,vy:0};
  if(depth===0){p.size*=0.65;p.alpha*=0.55}
  if(type==='rain'||type==='lightning'){p.vy=620+rand()*420;p.vx=-70-rand()*50;p.size=10+rand()*16}
  else if(type==='snow'){p.vy=34+rand()*58;p.vx=(rand()-0.5)*18;p.size=1.4+rand()*3.2}
  else if(type==='petals'){p.vy=42+rand()*55;p.vx=(rand()-0.5)*30;p.size=5+rand()*7}
  else if(type==='stardust'){p.vy=-(6+rand()*20);p.vx=(rand()-0.5)*14;p.size=1+rand()*2.6}
  else if(type==='bubbles'){p.vy=-(30+rand()*55);p.vx=(rand()-0.5)*12;p.size=3+rand()*10;p.y=anywhere?rand()*h:h+20}
  else if(type==='fireflies'){p.vy=(rand()-0.5)*22;p.vx=(rand()-0.5)*26;p.size=1.6+rand()*2.4}
  return p;
}
function makeParticles(type,n,w,h,rand){
  var out=[];for(var i=0;i<n;i++)out.push(makeParticle(type,w,h,rand,true));return out;
}
// 純邏輯步進(可獨立測試):dt 秒,speed 為倍率
function stepParticle(p,type,dt,w,h,speed,t){
  var sp=clamp(+speed||1,0.2,2);
  p.phase+=dt*sp;
  if(type==='snow'||type==='petals')p.x+=Math.sin(p.phase*1.7)*26*dt*sp;
  if(type==='bubbles')p.x+=Math.sin(p.phase*2.2)*16*dt*sp;
  if(type==='fireflies'){p.x+=Math.sin(p.phase*0.9)*30*dt*sp;p.y+=Math.cos(p.phase*1.15)*24*dt*sp}
  p.x+=p.vx*dt*sp;p.y+=p.vy*dt*sp;p.rot+=p.vr*dt*sp;
  var m=26;
  if(p.y>h+m){p.y=-m;p.x=Math.random()*w}
  if(p.y<-m&&(type==='bubbles'||type==='stardust')){p.y=h+m;p.x=Math.random()*w}
  if(p.x<-m)p.x=w+m;if(p.x>w+m)p.x=-m;
  return p;
}

var S=null;
function reduced(){
  try{return typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}
}
function resize(){
  if(!S)return;
  [S.back,S.front].forEach(function(cv){
    var r=cv.parentNode?cv.parentNode.getBoundingClientRect():null;
    var w=cv.clientWidth||(r&&r.width)||0,h=cv.clientHeight||(r&&r.height)||0;
    var dpr=Math.min(2,(typeof devicePixelRatio!=='undefined'?devicePixelRatio:1)||1);
    if(w&&h&&(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr))){
      cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
    }
    cv._w=w;cv._h=h;cv._dpr=dpr;
  });
  var w=S.front._w||0,h=S.front._h||0;
  if(w&&h&&(Math.abs(w-S.w)>2||Math.abs(h-S.h)>2)){S.w=w;S.h=h;rebuild()}
}
function rebuild(){
  if(!S||!S.w||!S.h)return;
  S.parts=makeParticles(S.type,countFor(S.type,S.density),S.w,S.h);
}
function boltPoints(w,h){
  var x=w*(0.2+Math.random()*0.6),y=0,pts=[[x,y]];
  while(y<h*0.72){y+=h*(0.07+Math.random()*0.09);x+=(Math.random()-0.5)*w*0.09;pts.push([x,y])}
  return pts;
}
function drawParticle(g,p,type,t){
  var a=p.alpha;
  g.save();g.translate(p.x,p.y);
  if(type==='rain'||type==='lightning'){
    g.globalAlpha=a*0.55;g.strokeStyle='#bcd6ff';g.lineWidth=p.depth?1.4:1;g.lineCap='round';
    g.beginPath();g.moveTo(0,0);g.lineTo(p.vx*0.022,p.size);g.stroke();
  }else if(type==='snow'){
    g.globalAlpha=a;g.fillStyle='#ffffff';
    g.beginPath();g.arc(0,0,p.size,0,7);g.fill();
  }else if(type==='petals'){
    // 彼岸花瓣:五片細長深紅花瓣加花蕊
    g.globalAlpha=a;g.rotate(p.rot);
    for(var i=0;i<5;i++){
      g.save();g.rotate(i/5*Math.PI*2);
      g.fillStyle=i%2?'#c2183f':'#e0304f';
      g.beginPath();g.moveTo(0,0);
      g.quadraticCurveTo(p.size*0.32,-p.size*0.55,0,-p.size*1.7);
      g.quadraticCurveTo(-p.size*0.32,-p.size*0.55,0,0);g.fill();g.restore();
    }
    g.strokeStyle='#ffb3c2';g.lineWidth=0.8;
    for(var j=0;j<4;j++){var an=-0.7+j*0.45;g.beginPath();g.moveTo(0,0);g.lineTo(Math.sin(an)*p.size*1.5,-Math.cos(an)*p.size*1.5);g.stroke();
      g.fillStyle='#ffd9e0';g.beginPath();g.arc(Math.sin(an)*p.size*1.5,-Math.cos(an)*p.size*1.5,1.1,0,7);g.fill()}
  }else if(type==='stardust'){
    var tw=0.45+0.55*Math.abs(Math.sin(t*1.6+p.phase*3));
    g.globalAlpha=a*tw;g.fillStyle='#ffe9a8';g.rotate(p.rot+t*0.3);
    var s=p.size*2.2;
    g.beginPath();g.moveTo(0,-s);g.quadraticCurveTo(0,0,s,0);g.quadraticCurveTo(0,0,0,s);
    g.quadraticCurveTo(0,0,-s,0);g.quadraticCurveTo(0,0,0,-s);g.fill();
  }else if(type==='bubbles'){
    g.globalAlpha=a*0.8;g.strokeStyle='#cfeaff';g.lineWidth=1.2;
    g.beginPath();g.arc(0,0,p.size,0,7);g.stroke();
    g.globalAlpha=a;g.fillStyle='#ffffff';
    g.beginPath();g.arc(-p.size*0.35,-p.size*0.35,Math.max(1,p.size*0.18),0,7);g.fill();
  }else if(type==='fireflies'){
    var gl=0.35+0.65*Math.abs(Math.sin(t*1.3+p.phase*2.4));
    var rad=p.size*4.5,gr=g.createRadialGradient(0,0,0,0,0,rad);
    gr.addColorStop(0,'rgba(255,240,170,'+(a*gl)+')');
    gr.addColorStop(0.35,'rgba(255,220,110,'+(a*gl*0.45)+')');
    gr.addColorStop(1,'rgba(255,220,110,0)');
    g.fillStyle=gr;g.beginPath();g.arc(0,0,rad,0,7);g.fill();
    g.globalAlpha=a*gl;g.fillStyle='#fff6c8';
    g.beginPath();g.arc(0,0,p.size*0.7,0,7);g.fill();
  }
  g.restore();
}
function drawLayer(cv,depth,t){
  var g=cv.getContext('2d'),dpr=cv._dpr||1;
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cv._w||0,cv._h||0);
  if(!S||S.type==='none')return;
  if(S.type==='lightning'&&depth===0&&S.flash>0){
    g.fillStyle='rgba(210,225,255,'+(S.flash*0.32)+')';g.fillRect(0,0,cv._w,cv._h);
  }
  S.parts.forEach(function(p){if(p.depth===depth)drawParticle(g,p,S.type,t)});
  if(S.type==='lightning'&&depth===1&&S.flash>0&&S.bolt){
    g.save();g.globalAlpha=Math.min(1,S.flash*1.4);g.strokeStyle='#eef4ff';
    g.lineWidth=2.4;g.lineJoin='round';g.shadowColor='#9db9ff';g.shadowBlur=14;
    g.beginPath();S.bolt.forEach(function(q,i){i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.stroke();g.restore();
  }
}
function frame(now){
  if(!S)return;
  S.raf=requestAnimationFrame(frame);
  if(S.paused||S.type==='none')return;
  if(typeof document!=='undefined'&&document.hidden)return;
  resize();
  var dt=Math.min(0.05,(now-(S.last||now))/1000);S.last=now;
  var t=now/1000,sp=clamp((S.speed||100)/100,0.2,2);
  if(S.reduced){ // 減少動態:只畫靜止一幀,不閃電
    if(!S._staticDrawn){drawLayer(S.back,0,t);drawLayer(S.front,1,t);S._staticDrawn=true}
    return;
  }
  S.parts.forEach(function(p){stepParticle(p,S.type,dt,S.w,S.h,sp,t)});
  if(S.type==='lightning'){
    if(now>=S.nextStrike){S.flash=1;S.bolt=boltPoints(S.w,S.h);S.nextStrike=now+strikeDelay(Math.random(),S.speed)}
    S.flash=Math.max(0,S.flash-dt/0.22);
  }
  drawLayer(S.back,0,t);drawLayer(S.front,1,t);
}
var WX={
  types:TYPES,
  init:function(back,front){
    if(typeof document==='undefined')return;
    S={back:back,front:front,type:'none',density:100,speed:100,parts:[],w:0,h:0,
       paused:false,flash:0,bolt:null,nextStrike:0,last:0,reduced:reduced(),_staticDrawn:false};
    [back,front].forEach(function(cv){
      cv.style.position='absolute';cv.style.inset='0';cv.style.width='100%';cv.style.height='100%';
      cv.style.pointerEvents='none';
    });
    if(typeof ResizeObserver!=='undefined'&&front.parentNode){
      new ResizeObserver(function(){resize()}).observe(front.parentNode);
    }
    if(typeof addEventListener!=='undefined')addEventListener('resize',resize);
    resize();
    S.raf=requestAnimationFrame(frame);
  },
  set:function(o){
    if(!S)return;
    o=o||{};
    var type=TYPES.indexOf(o.wx)>=0?o.wx:'none';
    var changed=type!==S.type||(+o.wxd||100)!==S.density;
    S.type=type;S.density=clamp(+o.wxd||100,10,200);S.speed=clamp(+o.wxs||100,20,200);
    S._staticDrawn=false;
    if(type==='lightning'&&!S.nextStrike)S.nextStrike=performance.now()+1800;
    resize();if(changed||!S.parts.length)rebuild();
    if(type==='none'){[S.back,S.front].forEach(function(cv){var g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height)})}
  },
  pause:function(b){
    if(!S)return;S.paused=!!b;S.last=0;
    if(S.back)S.back.style.display=b?'none':'';
    if(S.front)S.front.style.display=b?'none':'';
  },
  // 拍照合成:layer 0=後層 1=前層,畫到目標 canvas 全幅
  drawTo:function(g,W,H,layer){
    if(!S||S.type==='none'||S.paused)return;
    var cv=layer?S.front:S.back;
    if(cv.width&&cv.height)g.drawImage(cv,0,0,W,H);
  },
  _test:{countFor:countFor,strikeDelay:strikeDelay,makeParticles:makeParticles,stepParticle:stepParticle,MAXP:MAXP}
};
if(typeof window!=='undefined')window.WX=WX;
if(typeof module!=='undefined'&&module.exports)module.exports=WX;
})();
