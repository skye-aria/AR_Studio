/* AR Studio QR 美化:由 QR 矩陣產生 SVG(預覽與 PNG 下載共用同一邏輯)。
   保留 4 格安靜區、定位圖案保持完整形狀,中心徽章只佔小範圍,
   配合高糾錯等級(H)使用,確保可掃描。 */
(function(root){
'use strict';
var PRESETS={
  classic:{label:'經典黑白',shape:'square',fg:'#111111',bg:'#ffffff',frame:'none',frameColor:'#111111'},
  dots:{label:'圓點',shape:'dots',fg:'#111111',bg:'#ffffff',frame:'scan',frameColor:'#111111'},
  rounded:{label:'圓角',shape:'rounded',fg:'#111111',bg:'#ffffff',frame:'border',frameColor:'#111111'},
  pink:{label:'粉紅可愛',shape:'dots',fg:'#c2255c',bg:'#fff5f8',frame:'scan',frameColor:'#e64980'},
  eclipse:{label:'月蝕黑紅',shape:'rounded',fg:'#7a0c1d',bg:'#ffffff',frame:'ar',frameColor:'#160a10'},
  neon:{label:'綠色霓虹',shape:'dots',fg:'#007a33',bg:'#f2fff6',frame:'border',frameColor:'#00a344'}
};
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function lum(hex){
  var m=/^#?([0-9a-f]{6})$/i.exec(hex||'');if(!m)return 0;
  var v=parseInt(m[1],16),c=[v>>16&255,v>>8&255,v&255].map(function(x){x/=255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)});
  return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];
}
function contrastRatio(a,b){var x=lum(a),y=lum(b);if(x<y){var t=x;x=y;y=t}return (x+0.05)/(y+0.05)}
function f(n){return Math.round(n*100)/100}
function roundedCellPath(x,y,m,r,tl,tr,br,bl){
  var p='';
  p+='M'+f(x+(tl?r:0))+' '+f(y);
  p+='H'+f(x+m-(tr?r:0)); if(tr)p+='Q'+f(x+m)+' '+f(y)+' '+f(x+m)+' '+f(y+r); else p+='V'+f(y);
  p+='V'+f(y+m-(br?r:0)); if(br)p+='Q'+f(x+m)+' '+f(y+m)+' '+f(x+m-r)+' '+f(y+m); else p+='H'+f(x+m);
  p+='H'+f(x+(bl?r:0)); if(bl)p+='Q'+f(x)+' '+f(y+m)+' '+f(x)+' '+f(y+m-r); else p+='V'+f(y+m);
  p+='V'+f(y+(tl?r:0)); if(tl)p+='Q'+f(x)+' '+f(y)+' '+f(x+r)+' '+f(y); else p+='H'+f(x);
  return p+'Z';
}
/* matrix: {n:number, isDark:function(x,y)}; opts:{shape,fg,bg,frame,frameColor,centerText} */
function renderSVG(matrix,opts){
  opts=opts||{};
  var shape=opts.shape||'square',fg=opts.fg||'#111111',bg=opts.bg||'#ffffff',
      frame=opts.frame||'none',fc=opts.frameColor||fg,center=(opts.centerText||'').trim();
  var n=matrix.n,W=1000,H=1000,qx=0,qy=0,qs=1000,parts=[];
  var bottomText='';
  if(frame==='scan'||frame==='ar'){
    H=1100;bottomText=frame==='scan'?'SCAN ME':'掃我看 AR';
    parts.push('<rect width="1000" height="1100" rx="56" fill="'+fc+'"/>');
    parts.push('<rect x="44" y="44" width="912" height="912" rx="40" fill="'+bg+'"/>');
    qx=68;qy=68;qs=864;
  }else if(frame==='border'){
    parts.push('<rect width="1000" height="1000" rx="56" fill="'+bg+'"/>');
    parts.push('<rect x="14" y="14" width="972" height="972" rx="48" fill="none" stroke="'+fc+'" stroke-width="20"/>');
    qx=52;qy=52;qs=896;
  }else{
    parts.push('<rect width="1000" height="1000" fill="'+bg+'"/>');
  }
  var m=qs/(n+8),ox=qx+4*m,oy=qy+4*m;
  function dark(x,y){return x>=0&&y>=0&&x<n&&y<n&&matrix.isDark(x,y)}
  function inFinder(x,y){return (x<7&&y<7)||(x>=n-7&&y<7)||(x<7&&y>=n-7)}
  var d='';
  for(var y=0;y<n;y++)for(var x=0;x<n;x++){
    if(!dark(x,y))continue;
    var px=ox+x*m,py=oy+y*m;
    if(shape==='dots'){
      if(inFinder(x,y))continue;
      var rr=m*0.49;
      d+='M'+f(px+m/2-rr)+' '+f(py+m/2)+'a'+f(rr)+' '+f(rr)+' 0 1 0 '+f(2*rr)+' 0a'+f(rr)+' '+f(rr)+' 0 1 0 '+f(-2*rr)+' 0Z';
    }else if(shape==='rounded'){
      if(inFinder(x,y))continue;
      var r=m*0.38;
      d+=roundedCellPath(px,py,m,r,
        !dark(x-1,y)&&!dark(x,y-1),!dark(x+1,y)&&!dark(x,y-1),
        !dark(x+1,y)&&!dark(x,y+1),!dark(x-1,y)&&!dark(x,y+1));
    }else{
      d+='M'+f(px)+' '+f(py)+'h'+f(m+0.5)+'v'+f(m+0.5)+'h'+f(-m-0.5)+'Z';
    }
  }
  parts.push('<path d="'+d+'" fill="'+fg+'"/>');
  if(shape!=='square'){
    [[0,0],[n-7,0],[0,n-7]].forEach(function(p){
      var px=ox+p[0]*m,py=oy+p[1]*m;
      parts.push('<rect x="'+f(px)+'" y="'+f(py)+'" width="'+f(7*m)+'" height="'+f(7*m)+'" rx="'+f(1.7*m)+'" fill="'+fg+'"/>');
      parts.push('<rect x="'+f(px+m)+'" y="'+f(py+m)+'" width="'+f(5*m)+'" height="'+f(5*m)+'" rx="'+f(1.2*m)+'" fill="'+bg+'"/>');
      if(shape==='dots')parts.push('<circle cx="'+f(px+3.5*m)+'" cy="'+f(py+3.5*m)+'" r="'+f(1.55*m)+'" fill="'+fg+'"/>');
      else parts.push('<rect x="'+f(px+2*m)+'" y="'+f(py+2*m)+'" width="'+f(3*m)+'" height="'+f(3*m)+'" rx="'+f(0.9*m)+'" fill="'+fg+'"/>');
    });
  }
  if(center){
    var cx=qx+qs/2,cy=qy+qs/2,cr=qs*0.092;
    var chars=Array.from(center).slice(0,4),txt=chars.join('');
    var fs=cr*(chars.length<=1?1.05:chars.length===2?0.82:0.58);
    parts.push('<circle cx="'+f(cx)+'" cy="'+f(cy)+'" r="'+f(cr)+'" fill="'+bg+'" stroke="'+fg+'" stroke-width="'+f(Math.max(6,m*0.32))+'"/>');
    parts.push('<text x="'+f(cx)+'" y="'+f(cy)+'" text-anchor="middle" dominant-baseline="central" font-family="Arial,\'Noto Sans TC\',sans-serif" font-weight="700" font-size="'+f(fs)+'" fill="'+fg+'">'+esc(txt)+'</text>');
  }
  if(bottomText){
    var tc=contrastRatio(fc,'#ffffff')>=contrastRatio(fc,'#111111')?'#ffffff':'#111111';
    parts.push('<text x="500" y="1032" text-anchor="middle" font-family="Arial,\'Noto Sans TC\',sans-serif" font-weight="700" font-size="60" letter-spacing="10" fill="'+tc+'">'+esc(bottomText)+'</text>');
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+parts.join('')+'</svg>';
}
var api={PRESETS:PRESETS,renderSVG:renderSVG,contrastRatio:contrastRatio};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.QRStyle=api;
})(typeof window!=='undefined'?window:globalThis);
