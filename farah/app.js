/* ============ محرك دعوات الفرح v2 — مشاهد مجسّمة ============ */
(function(){
'use strict';
var W=1080, H=1920, TAU=Math.PI*2;

/* ---------- أدوات عامة ---------- */
function c01(x){ return x<0?0:x>1?1:x; }
function eo(t){ t=c01(t); return 1-Math.pow(1-t,3); }
function ei(t){ t=c01(t); return t*t*t; }
function eio(t){ t=c01(t); return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }
function lerp(a,b,t){ return a+(b-a)*t; }
function rnd(seed){ var s=seed*9301+49297; return function(){ s=(s*9301+49297)%233280; return s/233280; }; }
function g(ctx,x0,y0,x1,y1,stops){
  var G=ctx.createLinearGradient(x0,y0,x1,y1);
  for(var i=0;i<stops.length;i++) G.addColorStop(stops[i][0],stops[i][1]);
  return G;
}
function rg(ctx){
  var a=Array.prototype.slice.call(arguments,1);
  var stops=a[a.length-1]; a=a.slice(0,a.length-1);
  var G=a.length>=6 ? ctx.createRadialGradient(a[0],a[1],a[2],a[3],a[4],a[5])
                    : ctx.createRadialGradient(a[0],a[1],a[2],a[0],a[1],a[3]);
  for(var i=0;i<stops.length;i++) G.addColorStop(stops[i][0],stops[i][1]);
  return G;
}
function gold(ctx,x0,y0,x1,y1){
  return g(ctx,x0,y0,x1,y1,[[0,'#7A5A24'],[.18,'#E7CE96'],[.38,'#A8823C'],[.55,'#FBEFC9'],
    [.72,'#C9A45C'],[.88,'#8C6A2F'],[1,'#E7CE96']]);
}
function goldText(ctx,x0,y0,x1,y1){
  return g(ctx,x0,y0,x1,y1,[[0,'#FBF0D0'],[.35,'#E9CF95'],[.62,'#C09448'],[.85,'#F6E7BF'],[1,'#DDBE86']]);
}
function goldDark(ctx,x0,y0,x1,y1){
  return g(ctx,x0,y0,x1,y1,[[0,'#8E2F45'],[.4,'#5E1B2A'],[.7,'#7A2437'],[1,'#4A1522']]);
}
function vignette(ctx,a,inner){
  var G=rg(ctx,W/2,H/2,H*(inner||.26),W/2,H/2,H*.82,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,'+(a||.55)+')']]);
  ctx.fillStyle=G; ctx.fillRect(0,0,W,H);
}
function grain(ctx,amt){
  ctx.save(); ctx.globalAlpha=amt||.05;
  for(var i=0;i<240;i++){
    ctx.fillStyle=Math.random()>.5?'#fff':'#000';
    ctx.fillRect(Math.random()*W,Math.random()*H,2,2);
  }
  ctx.restore();
}
function sparkle(ctx,x,y,r,a){
  if(r<=0||a<=0) return;
  ctx.save(); ctx.globalAlpha=a; ctx.fillStyle='#FDF6E4';
  ctx.beginPath();
  for(var i=0;i<4;i++){ var ang=i*Math.PI/2;
    ctx.lineTo(x+Math.cos(ang)*r, y+Math.sin(ang)*r);
    ctx.lineTo(x+Math.cos(ang+Math.PI/4)*r*.3, y+Math.sin(ang+Math.PI/4)*r*.3);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function dust(ctx,t,n,a,col){
  for(var i=0;i<n;i++){
    var px=(i*137+t*13)%W, py=(i*211+t*21)%H;
    sparkle(ctx,px,py,2+(i%3),a*(.4+.6*Math.abs(Math.sin(t*1.8+i))),col);
  }
}
/* بقعة ضوء ناعمة (bokeh) */
function bokeh(ctx,x,y,r,col,a){
  if(a<=0||r<=0) return;
  ctx.save(); ctx.globalAlpha=a;
  ctx.fillStyle=rg(ctx,x,y,0,r,[[0,col+''] ,[.55,col.replace(/[\d.]+\)$/,'0.55)')],[1,col.replace(/[\d.]+\)$/,'0)')]]);
  ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.fill(); ctx.restore();
}
/* ظل ناعم تحت جسم */
function softShadow(ctx,cx,cy,rx,ry,a,blur){
  ctx.save();
  ctx.translate(cx,cy); ctx.scale(1,ry/rx);
  var G=rg(ctx,0,0,rx*.1,rx*1.05,[[0,'rgba(0,0,0,'+a+')'],[.55,'rgba(0,0,0,'+(a*.55)+')'],[1,'rgba(0,0,0,0)']]);
  ctx.fillStyle=G; ctx.beginPath(); ctx.arc(0,0,rx*1.05,0,TAU); ctx.fill();
  ctx.restore();
}
/* مخمل: طيّات + لمعة */
function velvet(ctx,c1,c2,seed,t){
  ctx.fillStyle=rg(ctx,W/2,H*.42,60,W/2,H*.42,W*.95,[[0,c1],[.55,c2],[1,'#120409']]);
  ctx.fillRect(0,0,W,H);
  var R=rnd(seed||7);
  for(var i=0;i<16;i++){
    var x=R()*W, w=40+R()*140, a=.05+R()*.09;
    var G=g(ctx,x,0,x+w,0,[[0,'rgba(255,255,255,0)'],[.5,'rgba(255,240,235,'+a+')'],[1,'rgba(255,255,255,0)']]);
    ctx.fillStyle=G;
    ctx.beginPath();
    ctx.moveTo(x,0);
    for(var y=0;y<=H;y+=120) ctx.lineTo(x+Math.sin(y*.006+i)*14,y);
    for(var y2=H;y2>=0;y2-=120) ctx.lineTo(x+w+Math.sin(y2*.006+i)*14,y2);
    ctx.closePath(); ctx.fill();
  }
  // انعكاس ضوء علوي
  ctx.fillStyle=rg(ctx,W*.5,H*.12,10,W*.5,H*.12,W*.7,[[0,'rgba(255,225,215,.16)'],[1,'rgba(255,225,215,0)']]);
  ctx.fillRect(0,0,W,H);
}
/* ماء: أفق + موج + انعكاس */
function water(ctx,horizon,t,sunX,sunY){
  // سما
  ctx.fillStyle=g(ctx,0,0,0,horizon,[[0,'#2B2B4A'],[.35,'#6E4A63'],[.7,'#C87A5E'],[1,'#F2C48A']]);
  ctx.fillRect(0,0,W,horizon);
  // شمس
  ctx.fillStyle=rg(ctx,sunX,sunY,4,W*.55,[[0,'rgba(255,245,215,.95)'],[.12,'rgba(255,222,160,.55)'],[1,'rgba(255,200,120,0)']]);
  ctx.fillRect(0,0,W,horizon);
  // بحر
  ctx.fillStyle=g(ctx,0,horizon,0,H,[[0,'#7A5560'],[.25,'#4B2F3E'],[1,'#1B0F18']]);
  ctx.fillRect(0,horizon,W,H-horizon);
  // انعكاس الشمس على الماء
  for(var i=0;i<70;i++){
    var p=i/70, y=horizon+p*(H-horizon);
    var w=lerp(18,220,p)*(0.6+0.4*Math.sin(i*2.3+t*1.6));
    var a=(1-p)*0.5*(0.6+0.4*Math.sin(i*1.7+t*2.2));
    ctx.fillStyle='rgba(255,214,150,'+a.toFixed(3)+')';
    ctx.fillRect(sunX-w/2+Math.sin(i+t*.8)*10, y, w, 3+p*7);
  }
  // موج خفيف
  for(var k=0;k<26;k++){
    var yy=horizon+Math.pow(k/26,1.7)*(H-horizon);
    ctx.strokeStyle='rgba(255,235,215,'+(0.03+0.05*(k/26))+')';
    ctx.lineWidth=1+k*.5;
    ctx.beginPath();
    for(var x=0;x<=W;x+=40){
      var off=Math.sin(x*.012+k*.9+t*1.2)*(2+k*.35);
      if(x===0) ctx.moveTo(x,yy+off); else ctx.lineTo(x,yy+off);
    }
    ctx.stroke();
  }
}
/* كارت ورقي بعمق: ظل + حافة + لمعة */
function card3d(ctx,cx,cy,w,h,o){
  o=o||{};
  var rot=o.rot||0, lift=o.lift||1;
  ctx.save();
  ctx.translate(cx,cy); ctx.rotate(rot);
  // ظل
  softShadow(ctx,0,h*.56,w*.56,h*.16*(o.shadow||1),.55);
  // حافة سميكة
  ctx.fillStyle=o.edge||'rgba(60,30,20,.55)';
  ctx.beginPath(); ctx.roundRect(-w/2-3,-h/2+4*lift,w+6,h+3,o.r||18); ctx.fill();
  // الورق
  var G=o.fill||g(ctx,-w/2,-h/2,w/2,h/2,[[0,'#FFFDF7'],[.5,'#F7EFDD'],[1,'#E9DCC0']]);
  ctx.fillStyle=G;
  ctx.beginPath(); ctx.roundRect(-w/2,-h/2,w,h,o.r||18); ctx.fill();
  // لمعة قطرية
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-w/2,-h/2,w,h,o.r||18); ctx.clip();
  ctx.fillStyle=g(ctx,-w/2,-h/2,w*.2,h*.6,[[0,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']]);
  ctx.fillRect(-w/2,-h/2,w,h);
  ctx.fillStyle=g(ctx,-w/2,h*.2,w/2,h/2,[[0,'rgba(120,90,50,0)'],[1,'rgba(120,90,50,.16)']]);
  ctx.fillRect(-w/2,-h/2,w,h);
  ctx.restore();
  // إطار داخلي ذهبي
  if(o.frame!==false){
    ctx.strokeStyle=gold(ctx,-w/2,-h/2,w/2,h/2); ctx.lineWidth=o.fw||4;
    ctx.beginPath(); ctx.roundRect(-w/2+14,-h/2+14,w-28,h-28,(o.r||18)-6); ctx.stroke();
  }
  ctx.restore();
}

/* ---------- النص ---------- */
function scrim(ctx,cx,cy,rw,rh,a){
  if(a<=0) return;
  ctx.save();
  ctx.translate(cx,cy); ctx.scale(1,rh/rw);
  ctx.fillStyle=rg(ctx,0,0,10,0,0,rw,[[0,'rgba(18,5,10,'+a+')'],[.55,'rgba(18,5,10,'+(a*.6)+')'],[1,'rgba(18,5,10,0)']]);
  ctx.beginPath(); ctx.arc(0,0,rw,0,TAU); ctx.fill();
  ctx.restore();
}
function names(ctx,D,y,size,alpha,dy,ink){
  if(alpha<=0) return;
  var fam='"Aref Ruqaa","Amiri",serif';
  var f='700 '+size+'px '+fam;
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.font=f; ctx.textBaseline='middle'; ctx.textAlign='left';
  var g1=ctx.measureText(D.groom).width, g2=ctx.measureText(D.bride).width;
  var amp=size*.72, total=g1+amp+g2+size*.4, maxW=W*.86;
  if(total>maxW){
    size=Math.max(40,Math.floor(size*maxW/total)); f='700 '+size+'px '+fam; ctx.font=f;
    g1=ctx.measureText(D.groom).width; g2=ctx.measureText(D.bride).width;
    amp=size*.72; total=g1+amp+g2+size*.4;
  }
  var x=W/2-total/2, yy=y+(dy||0);
  var gr=ink? goldDark(ctx,W/2-total/2,yy-size*.8,W/2+total/2,yy+size*.8)
            : goldText(ctx,W/2-total/2,yy-size*.8,W/2+total/2,yy+size*.8);
  ctx.shadowColor=ink?'rgba(255,252,240,.85)':'rgba(18,4,8,.9)';
  ctx.shadowBlur=ink?5:size*.14; ctx.shadowOffsetY=ink?2:size*.03;
  ctx.lineJoin='round';
  ctx.strokeStyle=ink?'rgba(255,253,246,.92)':'rgba(46,10,20,.85)';
  ctx.lineWidth=size*.055;
  ctx.strokeText(D.groom,x,yy);
  ctx.fillStyle=gr; ctx.fillText(D.groom,x,yy);
  ctx.font='400 '+Math.round(size*.62)+'px '+fam; ctx.fillStyle=ink?'#7A2437':'#F4E3B6';
  ctx.fillText('&', x+g1+size*.15, yy+size*.05);
  ctx.font=f; ctx.strokeText(D.bride, x+g1+amp, yy); ctx.fillStyle=gr; ctx.fillText(D.bride, x+g1+amp, yy);
  ctx.restore();
}
function divider(ctx,y,alpha,half,ink){
  if(alpha<=0) return;
  var w=lerp(0,half||300,alpha);
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.strokeStyle=ink?'rgba(122,36,55,.8)':'rgba(233,206,147,.85)'; ctx.lineWidth=2.5;
  ctx.beginPath(); ctx.moveTo(W/2-w,y); ctx.lineTo(W/2-16,y); ctx.moveTo(W/2+16,y); ctx.lineTo(W/2+w,y); ctx.stroke();
  ctx.fillStyle=ink?'#7A2437':'#F3E3BC';
  ctx.beginPath(); ctx.moveTo(W/2,y-11); ctx.lineTo(W/2+11,y); ctx.lineTo(W/2,y+11); ctx.lineTo(W/2-11,y); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function dateLine(ctx,D,y,alpha,size,ink){
  if(alpha<=0) return;
  var s=D.dateAr+(D.timeAr?(' · '+D.timeAr):'');
  textCenter(ctx,s,y,'400 '+(size||44)+'px "Amiri",serif',ink?'#5E1B2A':'#F3E8D2',alpha);
}
function hallLine(ctx,D,y,alpha,size,ink){
  if(alpha<=0) return;
  textCenter(ctx,D.hall,y,'400 '+(size||36)+'px "Amiri",serif',ink?'rgba(74,21,34,.85)':'rgba(238,224,198,.92)',alpha);
}
function textCenter(ctx,txt,y,font,fill,alpha,spacing){
  ctx.save(); ctx.globalAlpha=alpha==null?1:alpha; ctx.font=font; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle=fill;
  ctx.shadowColor='rgba(20,4,10,.75)'; ctx.shadowBlur=10; ctx.shadowOffsetY=3;
  if(spacing){
    var chars=txt.split(''), total=0, i;
    for(i=0;i<chars.length;i++) total+=ctx.measureText(chars[i]).width+spacing;
    var x=W/2-total/2;
    for(i=0;i<chars.length;i++){ var w=ctx.measureText(chars[i]).width;
      ctx.textAlign='left'; ctx.fillText(chars[i],x,y); x+=w+spacing; }
  } else ctx.fillText(txt,W/2,y);
  ctx.restore();
}
function block(ctx,D,y,p,o){
  if(p<=0) return;
  o=o||{};
  var size=o.size||118;
  if(o.scrim!==false) scrim(ctx,W/2,y+size*.6,W*.72,size*3.4,.66*eo(p*2.2));
  var ink=!!o.ink;
  names(ctx,D,y,size,eo(p*1.7),lerp(26,0,eo(p*1.7)),ink);
  divider(ctx,y+size*.92,eo((p-.12)*1.6),o.dhalf||300,ink);
  dateLine(ctx,D,y+size*1.52,eo((p-.26)*1.7),o.dsize||46,ink);
  hallLine(ctx,D,y+size*2.02,eo((p-.44)*1.7),o.hsize||36,ink);
}
function photoInset(ctx,A,cx,cy,w,h,alpha,round){
  if(!A||!A.media||alpha<=0) return;
  var r=round==null?24:round;
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.beginPath(); ctx.roundRect(cx-w/2,cy-h/2,w,h,r); ctx.clip();
  try{
    var m=A.media;
    if(m.videoWidth){ var s=Math.max(w/m.videoWidth,h/m.videoHeight);
      ctx.drawImage(m,cx-w/2-(m.videoWidth*s-w)/2,cy-h/2-(m.videoHeight*s-h)/2,m.videoWidth*s,m.videoHeight*s);
    } else ctx.drawImage(m,cx-w/2,cy-h/2,w,h);
  }catch(e){}
  ctx.restore();
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.strokeStyle=gold(ctx,cx-w/2,cy-h/2,cx+w/2,cy+h/2); ctx.lineWidth=5;
  ctx.beginPath(); ctx.roundRect(cx-w/2,cy-h/2,w,h,r); ctx.stroke(); ctx.restore();
}

/* ---------- خلفيات فوتوغرافية ---------- */
var _pcache = {};
function photoImage(src){
  if(_pcache[src]) return _pcache[src];
  var im=new Image(); im.crossOrigin='anonymous';
  im.onload=function(){ if(window.FARAH_ONIMAGE) try{ window.FARAH_ONIMAGE(); }catch(e){} };
  im.src=src; _pcache[src]=im; return im;
}
function softCopy(img){
  // نسخة صغيرة (بلور رخيص)
  if(img.__soft) return img.__soft;
  var c=document.createElement('canvas'); c.width=120; c.height=214;
  var x=c.getContext('2d'); x.imageSmoothingEnabled=true;
  var s=Math.max(c.width/img.width,c.height/img.height);
  x.drawImage(img,(c.width-img.width*s)/2,(c.height-img.height*s)/2,img.width*s,img.height*s);
  img.__soft=c; return c;
}
function sharpSlice(img,top,feather){
  var key='sl'+top+'_'+feather;
  if(img.__slices && img.__slices[key]) return img.__slices[key];
  var c=document.createElement('canvas'); c.width=W/2; c.height=H/2;
  var x=c.getContext('2d');
  var s=Math.max(c.width/img.width,c.height/img.height);
  x.drawImage(img,(c.width-img.width*s)/2,(c.height-img.height*s)/2,img.width*s,img.height*s);
  x.globalCompositeOperation='destination-in';
  var t=top*c.height, f=Math.max(20,feather*c.height);
  var G=x.createLinearGradient(0,t-f,0,t+f);
  G.addColorStop(0,'rgba(0,0,0,0)'); G.addColorStop(.5,'rgba(0,0,0,.55)'); G.addColorStop(1,'rgba(0,0,0,1)');
  x.fillStyle=G; x.fillRect(0,0,c.width,c.height);
  var G2=x.createLinearGradient(0,0,c.width,0);
  G2.addColorStop(0,'rgba(0,0,0,0)'); G2.addColorStop(.14,'rgba(0,0,0,1)');
  G2.addColorStop(.86,'rgba(0,0,0,1)'); G2.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=G2; x.fillRect(0,0,c.width,c.height);
  img.__slices=img.__slices||{}; img.__slices[key]=c;
  return c;
}
function coverDraw(ctx,src,cw,ch,ox,oy){
  var s=Math.max(W/src.width,H/src.height)*(cw||1);
  ctx.drawImage(src,(W-src.width*s)/2+(ox||0),(H-src.height*s)/2+(oy||0),src.width*s,src.height*s);
}
function photoBg(ctx,src,opt){
  opt=opt||{};
  var img=photoImage(src);
  ctx.save();
  if(!img.complete||!img.naturalWidth){ ctx.fillStyle='#1B080E'; ctx.fillRect(0,0,W,H); }
  else {
    if(opt.blur===false) coverDraw(ctx,img,1);
    else coverDraw(ctx,softCopy(img),1);
    if(opt.sharpBottom){
      // جزء حاد في المقدمة بتلاشي متدرج (مفيش خط قطع)
      var sl=sharpSlice(img, opt.sharpBottom, opt.feather==null?.17:opt.feather);
      ctx.drawImage(sl,0,0,W,H);
    }
  }
  // تصحيح لون
  if(opt.tint){ ctx.fillStyle=opt.tint; ctx.fillRect(0,0,W,H); }
  ctx.fillStyle=g(ctx,0,0,0,H,[[0,(opt.top||'rgba(10,3,8,.55)')],[.45,'rgba(10,3,8,0)'],[1,(opt.bottom||'rgba(10,3,8,.75)')]]);
  ctx.fillRect(0,0,W,H);
  ctx.restore();
}

/* ---------- ورود مجسّمة ---------- */
function petal(ctx,x,y,r,ang,col,alpha){
  ctx.save(); ctx.translate(x,y); ctx.rotate(ang); ctx.globalAlpha=alpha;
  var G=rg(ctx,0,-r*.45,r*.1,0,0,r*1.25,[[0,col[0]],[.6,col[1]],[1,col[2]]]);
  ctx.fillStyle=G;
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.bezierCurveTo(r*.62,-r*.30, r*.70,-r*1.05, r*.16,-r*1.22);
  ctx.bezierCurveTo(-r*.30,-r*1.10, -r*.55,-r*.55, 0,0);
  ctx.fill();
  // حافة مضيئة
  ctx.strokeStyle='rgba(255,255,255,.22)'; ctx.lineWidth=1.6; ctx.stroke();
  ctx.restore();
}
function rose3d(ctx,cx,cy,R,prog,kind){
  // kind: 'white' | 'blush'
  var pal = kind==='blush'
    ? [['#FFF3F1','#F6D8D6','#D9A9A8'],['#FFF7F5','#EFC7C6','#C99797']]
    : [['#FFFFFF','#F3EDE6','#CFC4B8'],['#FFFDFA','#EDE6DC','#C9BDB0']];
  ctx.save();
  // ظل الوردة
  softShadow(ctx,cx+R*.12,cy+R*.55,R*.95,R*.42,.35);
  var rings=[[7,R*1.0,.0],[6,R*.74,.5],[5,R*.50,1.0],[4,R*.30,1.5]];
  for(var ri=0;ri<rings.length;ri++){
    var n=rings[ri][0], rr=rings[ri][1], off=rings[ri][2];
    for(var i=0;i<n;i++){
      var a=eo((prog-ri*.16-i*.02)/.55);
      if(a<=0) continue;
      var ang=i*TAU/n+off+ri*.35;
      petal(ctx,cx+Math.cos(ang)*rr*.18, cy+Math.sin(ang)*rr*.18, rr*(.60+.40*a), ang, pal[ri%2], a*.98);
    }
  }
  // قلب الوردة
  ctx.globalAlpha=eo((prog-.55)/.45);
  ctx.fillStyle=rg(ctx,cx,cy,1,cx,cy,R*.30,[[0,'#E9DCCB'],[1,kind==='blush'?'#C68F92':'#B9A895']]);
  ctx.beginPath(); ctx.arc(cx,cy,R*.22,0,TAU); ctx.fill();
  // لمعة
  ctx.globalAlpha=.5*eo((prog-.5)/.5);
  ctx.fillStyle=rg(ctx,cx-R*.30,cy-R*.35,2,cx-R*.30,cy-R*.35,R*.75,[[0,'rgba(255,255,255,.85)'],[1,'rgba(255,255,255,0)']]);
  ctx.beginPath(); ctx.arc(cx,cy,R*.95,0,TAU); ctx.fill();
  ctx.restore();
}
function leaf(ctx,x,y,len,ang,alpha){
  ctx.save(); ctx.translate(x,y); ctx.rotate(ang); ctx.globalAlpha=alpha;
  ctx.fillStyle=g(ctx,0,-len*.3,len,0,[[0,'#4E6B43'],[.5,'#33502F'],[1,'#20361F']]);
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.quadraticCurveTo(len*.55,-len*.35, len,0);
  ctx.quadraticCurveTo(len*.55,len*.35, 0,0);
  ctx.fill();
  ctx.strokeStyle='rgba(190,220,170,.35)'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(len*.95,0); ctx.stroke();
  ctx.restore();
}

/* ---------- القوالب ---------- */
var T = [];

/* 1) ورود بيضاء على مخمل — صورة حقيقية */
T.push({id:'rose', name:'ورود بيضاء على مخمل', premium:true, loop:14, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/rose.jpg',{sharpBottom:.60,tint:'rgba(84,16,36,.24)',top:'rgba(8,2,6,.42)',bottom:'rgba(8,2,6,.40)'});
  var cx=W/2, cy=H*.41, cw=W*.76, chh=H*.31, p=eo((t-0.3)/1.5);
  ctx.save(); ctx.globalAlpha=p;
  card3d(ctx,cx,cy+lerp(44,0,p),cw,chh,{rot:-0.016,lift:p});
  ctx.restore();
  photoInset(ctx,A,cx,cy-chh*.30,cw*.34,cw*.30,eo((t-2.0)/1.0)*p,16);
  block(ctx,D,cy-chh*.05,eo((t-0.9)/1.7),{size:96,dhalf:240,dsize:40,hsize:32,scrim:false,ink:true});
  bokeh(ctx,W*.16,H*.24,180,'rgba(255,226,196,0.5)',.35);
  bokeh(ctx,W*.86,H*.16,140,'rgba(255,214,180,0.45)',.3);
  dust(ctx,t,16,.18);
  vignette(ctx,.5); grain(ctx,.028);
}});

/* 1ب) ورود مرسومة (كلاسيك) */
T.push({id:'rose_drawn', name:'ورود (كلاسيك)', loop:14, draw:function(ctx,t,D,A){
  velvet(ctx,'#6E1F30','#3A0F1B',11,t);
  var cx=W/2, cy=H*.45, cw=W*.78, chh=H*.34;
  // بريق خلفي
  bokeh(ctx,W*.2,H*.2,260,'rgba(255,220,190,0.30)',.5);
  bokeh(ctx,W*.85,H*.14,200,'rgba(255,205,170,0.25)',.45);
  // ورد خلفي (ضبابي)
  ctx.save(); ctx.filter='blur(6px)'; ctx.globalAlpha=.55;
  rose3d(ctx,W*.18,H*.22,150,1,'white'); rose3d(ctx,W*.84,H*.30,130,1,'white');
  ctx.restore();
  // كارت
  var p=eo((t-0.4)/1.6);
  ctx.save(); ctx.globalAlpha=p;
  card3d(ctx,cx,cy+lerp(40,0,p),cw,chh,{rot:-0.018,lift:p});
  ctx.restore();
  photoInset(ctx,A,cx,cy-chh*.30,cw*.34,cw*.30,eo((t-2.2)/1.0)*p,16);
  block(ctx,D,cy-chh*.06,eo((t-1.0)/1.8),{size:96,dhalf:240,dsize:40,hsize:32,scrim:false,ink:true});
  // ورد أمامي
  var rp=eo((t-0.6)/1.8);
  rose3d(ctx,W*.10,H*.72,190*rp,eo((t-.6)/1.6),'white');
  rose3d(ctx,W*.90,H*.76,170*rp,eo((t-.8)/1.6),'white');
  rose3d(ctx,W*.26,H*.88,140*rp,eo((t-1.0)/1.6),'blush');
  leaf(ctx,W*.20,H*.80,150,-.5,eo((t-1.2)/1.2));
  leaf(ctx,W*.82,H*.83,160,Math.PI+.6,eo((t-1.3)/1.2));
  leaf(ctx,W*.34,H*.93,120,-.2,eo((t-1.4)/1.2));
  dust(ctx,t,20,.22);
  vignette(ctx,.55); grain(ctx,.03);
}});

/* 2) دعوة على سطح بحر */
T.push({id:'sea', name:'دعوة على سطح البحر', loop:14, draw:function(ctx,t,D,A){
  var hz=H*.40;
  water(ctx,hz,t,W*.60,H*.30);
  var cx=W/2, cy=H*.46, cw=W*.72, chh=H*.30;
  var p=eo((t-0.4)/1.7);
  // انعكاس الكارت على الماء
  ctx.save();
  ctx.beginPath(); ctx.rect(cx-cw*.52,cy+chh/2,cw*1.04,chh*.62); ctx.clip();
  ctx.globalAlpha=.20*p;
  ctx.translate(0,2*(cy+chh/2));
  ctx.scale(1,-1);
  card3d(ctx,cx,cy,cw,chh,{rot:0,frame:false,lift:0,fill:g(ctx,-cw/2,0,cw/2,0,[[0,'rgba(255,246,228,.85)'],[1,'rgba(255,246,228,.55)']])});
  ctx.restore();
  ctx.save();
  ctx.globalAlpha=.55;
  for(var rf=0;rf<10;rf++){
    var ry=cy+chh/2+rf*10;
    ctx.fillStyle='rgba(40,18,28,'+(0.22-rf*0.02)+')';
    ctx.fillRect(cx-cw*.52,ry,cw*1.04,4+rf);
  }
  ctx.restore();
  // موج فوق الانعكاس
  ctx.save();
  for(var i=0;i<16;i++){
    var y=cy+chh/2+8+i*13;
    ctx.strokeStyle='rgba(255,225,190,'+(.10-i*.005)+')'; ctx.lineWidth=2+i*.2;
    ctx.beginPath();
    for(var x=cx-cw*.5;x<=cx+cw*.5;x+=30){
      var off=Math.sin(x*.02+i*.8+t*1.6)*(2+i*.4);
      if(x===cx-cw*.5) ctx.moveTo(x,y+off); else ctx.lineTo(x,y+off);
    }
    ctx.stroke();
  }
  ctx.restore();
  // الكارت نفسه
  ctx.save(); ctx.globalAlpha=p;
  card3d(ctx,cx,cy+lerp(30,0,p),cw,chh,{rot:0,lift:p});
  ctx.restore();
  photoInset(ctx,A,cx,cy-chh*.27,cw*.32,cw*.28,eo((t-2.2)/1.0)*p,14);
  block(ctx,D,cy-chh*.02,eo((t-1.1)/1.8),{size:92,dhalf:230,dsize:38,hsize:31,scrim:false,ink:true});
  // طيور/نجوم بعيدة
  for(var b=0;b<6;b++) sparkle(ctx,W*(.1+b*.16),hz*(.25+.06*Math.sin(b)),4,.25);
  dust(ctx,t,14,.14);
  vignette(ctx,.5); grain(ctx,.028);
}});

/* 3) خضرة وزيتون */
T.push({id:'green', name:'خضرة وزيتون', loop:14, draw:function(ctx,t,D,A){
  ctx.fillStyle=g(ctx,0,0,0,H,[[0,'#1C2A1B'],[.45,'#25401F'],[1,'#0D1409']]);
  ctx.fillRect(0,0,W,H);
  // أشعة شمس
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var i=0;i<7;i++){
    var a=-.6+i*.19+Math.sin(t*.25+i)*.02;
    ctx.save(); ctx.translate(W*.72,-100); ctx.rotate(a);
    ctx.fillStyle=g(ctx,0,0,0,H*1.4,[[0,'rgba(255,240,190,.16)'],[.5,'rgba(255,225,150,.055)'],[1,'rgba(255,225,150,0)']]);
    ctx.beginPath(); ctx.moveTo(-40,0); ctx.lineTo(40,0); ctx.lineTo(200,H*1.5); ctx.lineTo(-200,H*1.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // ورق ضبابي في الخلف
  ctx.save(); ctx.filter='blur(7px)'; ctx.globalAlpha=.55;
  for(var k=0;k<26;k++){
    var R=rnd(k+3);
    leaf(ctx,R()*W,R()*H*.9,120+R()*160,R()*TAU,.9);
  }
  ctx.restore();
  // بوكيه ضوء بين الورق
  for(var b=0;b<22;b++){
    var R2=rnd(b+40);
    bokeh(ctx,R2()*W,R2()*H*.85,20+R2()*46,'rgba(255,240,190,0.55)',.30+.25*Math.sin(t*1.4+b));
  }
  // كارت كريمي
  var cx=W/2, cy=H*.46, cw=W*.76, chh=H*.34, p=eo((t-0.4)/1.7);
  ctx.save(); ctx.globalAlpha=p;
  card3d(ctx,cx,cy+lerp(36,0,p),cw,chh,{rot:0.014,lift:p,fill:g(ctx,-cw/2,-chh/2,cw/2,chh/2,[[0,'#FFFEF8'],[1,'#F2EAD6']])});
  ctx.restore();
  photoInset(ctx,A,cx,cy-chh*.30,cw*.34,cw*.30,eo((t-2.2)/1.0)*p,16);
  block(ctx,D,cy-chh*.06,eo((t-1.0)/1.8),{size:96,dhalf:240,dsize:40,hsize:32,scrim:false,ink:true});
  // أفرع زيتون أمامية
  var op=eo((t-1.0)/1.6);
  function branch(bx,by,dir,len,alpha){
    ctx.save(); ctx.globalAlpha=alpha;
    ctx.strokeStyle='rgba(58,74,44,.95)'; ctx.lineWidth=9; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(bx,by);
    ctx.quadraticCurveTo(bx+dir*len*.5,by-len*.18,bx+dir*len,by-len*.42); ctx.stroke();
    for(var i=1;i<=6;i++){
      var p=i/6, lx=bx+dir*len*p, ly=by-len*.42*p*p-len*.05*p;
      leaf(ctx,lx,ly,90+40*(1-p),dir>0?(-.5+p*.5):(Math.PI+.5-p*.5),alpha*.95);
      if(i%2===0){
        ctx.fillStyle=rg(ctx,lx-5,ly-6,1,lx,ly,15,[[0,'#9AA65F'],[1,'#39421F']]);
        ctx.beginPath(); ctx.ellipse(lx,ly+16,12,16,0,0,TAU); ctx.fill();
      }
    }
    ctx.restore();
  }
  branch(-20,H*.99,1,W*.46,op);
  branch(W+20,H*.99,-1,W*.46,op);

  dust(ctx,t,18,.2);
  vignette(ctx,.5); grain(ctx,.03);
}});

/* 4) نجفة القاعة */
T.push({id:'chandelier', name:'نجفة القاعة', loop:14, draw:function(ctx,t,D,A){
  ctx.fillStyle=g(ctx,0,0,0,H,[[0,'#2A1730'],[.40,'#3E2030'],[.68,'#231220'],[1,'#0A0508']]);
  ctx.fillRect(0,0,W,H);
  var glow=eo((t-0.2)/2.2);
  var fy=H*.74;
  // بريق عام
  bokeh(ctx,W/2,H*.22,620,'rgba(255,222,170,0.60)',.55*glow);
  // النجفة
  ctx.save(); ctx.globalAlpha=glow;
  var cx=W/2, top=H*.02;
  // سلسلة
  ctx.strokeStyle=gold(ctx,cx-8,0,cx+8,H*.14); ctx.lineWidth=7;
  ctx.beginPath(); ctx.moveTo(cx,top); ctx.lineTo(cx,H*.115); ctx.stroke();
  // ٣ أدوار
  var tiers=[[H*.115,W*.40,9],[H*.185,W*.31,8],[H*.255,W*.20,6]];
  for(var ti=0;ti<tiers.length;ti++){
    var ty=tiers[ti][0], rw=tiers[ti][1], n=tiers[ti][2];
    // حلقة مذهّبة
    ctx.strokeStyle=gold(ctx,cx-rw,ty,cx+rw,ty); ctx.lineWidth=9-ti*2;
    ctx.beginPath(); ctx.ellipse(cx,ty,rw,rw*.17,0,0,TAU); ctx.stroke();
    // كريستالات معلّقة
    for(var c=0;c<n*3;c++){
      var a=Math.PI*(c/(n*3-1)), x=cx-Math.cos(a)*rw*.96, yy=ty+Math.sin(a)*rw*.17;
      var len=(ti===0?90:ti===1?70:54)*(0.6+0.4*Math.sin(c*1.7+t*1.2));
      ctx.strokeStyle='rgba(255,246,225,.55)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(x,yy); ctx.lineTo(x,yy+len); ctx.stroke();
      ctx.fillStyle='rgba(255,252,240,.95)';
      ctx.beginPath(); ctx.moveTo(x,yy+len-8); ctx.lineTo(x+5,yy+len); ctx.lineTo(x,yy+len+9); ctx.lineTo(x-5,yy+len); ctx.closePath(); ctx.fill();
      sparkle(ctx,x,yy+len,7,.5);
    }
    // شموع
    for(var k=0;k<n;k++){
      var x2=cx-rw+ (2*rw)*(k/(n-1)), y2=ty-Math.sin(Math.PI*(k/(n-1)))*0+0;
      var fl=.65+.35*Math.sin(t*3.1+k*1.9+ti);
      ctx.fillStyle='rgba(255,252,235,.95)';
      ctx.beginPath(); ctx.roundRect(x2-5,y2-34,10,30,3); ctx.fill();
      ctx.fillStyle=rg(ctx,x2,y2-44,1,x2,y2-44,44,[[0,'rgba(255,255,235,'+fl+')'],[.35,'rgba(255,205,120,'+(.55*fl)+')'],[1,'rgba(255,180,90,0)']]);
      ctx.beginPath(); ctx.arc(x2,y2-44,44,0,TAU); ctx.fill();
      sparkle(ctx,x2,y2-44,20*fl,fl);
    }
  }
  // قلب النجفة
  ctx.fillStyle=rg(ctx,cx,H*.30,4,cx,H*.30,W*.13,[[0,'rgba(255,250,230,.95)'],[1,'rgba(255,220,160,0)']]);
  ctx.beginPath(); ctx.arc(cx,H*.30,W*.13,0,TAU); ctx.fill();
  ctx.restore();
  // أرضية لامعة + انعكاس طولي
  ctx.fillStyle=g(ctx,0,fy,0,H,[[0,'rgba(255,225,180,.16)'],[.35,'rgba(120,70,60,.14)'],[1,'rgba(8,3,6,.92)']]);
  ctx.fillRect(0,fy,W,H-fy);
  ctx.save(); ctx.globalAlpha=.30*glow;
  for(var rf=0;rf<10;rf++){
    var rx=W*(.18+rf*.072);
    ctx.fillStyle=rg(ctx,rx,fy+40,4,rx,fy+40,H*.22,[[0,'rgba(255,235,200,.55)'],[1,'rgba(255,235,200,0)']]);
    ctx.beginPath(); ctx.ellipse(rx,fy+70,26,H*.16,0,0,TAU); ctx.fill();
  }
  ctx.restore();
  // كارت
  var cy=H*.52, cw=W*.74, chh=H*.32, p=eo((t-0.6)/1.7);
  ctx.save(); ctx.globalAlpha=p;
  card3d(ctx,cx,cy+lerp(40,0,p),cw,chh,{rot:-0.012,lift:p,fill:g(ctx,-cw/2,-chh/2,cw/2,chh/2,[[0,'#FFFCF3'],[.6,'#F6EBD6'],[1,'#E6D6B6']])});
  ctx.restore();
  photoInset(ctx,A,cx,cy-chh*.28,cw*.32,cw*.28,eo((t-2.3)/1.0)*p,16);
  block(ctx,D,cy-chh*.04,eo((t-1.1)/1.8),{size:92,dhalf:230,dsize:38,hsize:31,scrim:false,ink:true});
  dust(ctx,t,26,.22);
  vignette(ctx,.5); grain(ctx,.03);
}});

/* 5) ظرف — الختم بيتكسر والكارت بيطلع */
T.push({id:'env', premium:true, name:'ظرف بختم شمع', loop:14, draw:function(ctx,t,D,A){
  velvet(ctx,'#5E2434','#2E1018',5,t);
  var cx=W/2, cy=H*.70, cw=W*.80, chh=H*.28;
  var crack=eo((t-0.25)/0.55), flap=eo((t-0.7)/1.1), up=eo((t-1.5)/1.5);
  softShadow(ctx,cx,cy+chh*.66,cw*.56,chh*.22,.6);
  // الكارت الطالع (حواف مش متساوية — deckle)
  function deckle(cx2,cy2,w,h,r){
    ctx.beginPath();
    var steps=26;
    for(var i=0;i<=steps;i++){
      var a=i/steps, x=cx2-w/2+ w*a;
      var wob=Math.sin(a*22)*3+Math.sin(a*7+1)*4;
      if(i===0) ctx.moveTo(x,cy2-h/2+wob); else ctx.lineTo(x,cy2-h/2+wob);
    }
    for(var j=0;j<=steps;j++){
      var a2=j/steps, y=cy2-h/2+h*a2;
      ctx.lineTo(cx2+w/2+Math.sin(a2*18+2)*3, y);
    }
    for(var k=steps;k>=0;k--){
      var a3=k/steps, x3=cx2+w/2-w*a3;
      ctx.lineTo(x3,cy2+h/2+Math.sin(a3*20+3)*3);
    }
    for(var l=0;l<=steps;l++){
      var a4=l/steps, y4=cy2+h/2-h*a4;
      ctx.lineTo(cx2-w/2+Math.sin(a4*16+4)*3, y4);
    }
    ctx.closePath();
  }
  var kw=cw*.82, kh=H*.32;
  if(up>0){
    var kyy=cy-kh*.55+(1-up)*kh*.55;
    ctx.save();
    ctx.save();
    ctx.shadowColor='rgba(0,0,0,.55)'; ctx.shadowBlur=40; ctx.shadowOffsetY=18;
    ctx.fillStyle=g(ctx,cx-kw/2,kyy-kh/2,cx+kw/2,kyy+kh/2,[[0,'#FFFDF7'],[.55,'#F8F1E2'],[1,'#EBDFC7']]);
    deckle(cx,kyy,kw,kh); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.strokeStyle='rgba(160,130,80,.55)'; ctx.lineWidth=2; deckle(cx,kyy,kw,kh); ctx.stroke(); ctx.restore();
    photoInset(ctx,A,cx,kyy-kh*.30,kw*.34,kw*.26,eo((t-2.4)/1.0)*up,12);
    block(ctx,D,kyy-kh*.06,eo((t-2.0)/1.6),{size:92,dhalf:220,dsize:36,hsize:30,scrim:false,ink:true});
    ctx.restore();
  }
  // جسم الظرف
  ctx.save();
  ctx.fillStyle=g(ctx,cx-cw/2,cy,cx+cw/2,cy+chh,[[0,'#F8EFD9'],[.5,'#EBDCBC'],[1,'#CBB086']]);
  ctx.beginPath(); ctx.roundRect(cx-cw/2,cy,cw,chh,12); ctx.fill();
  ctx.strokeStyle='rgba(150,118,64,.5)'; ctx.lineWidth=2.5;
  ctx.beginPath(); ctx.moveTo(cx-cw/2,cy); ctx.lineTo(cx,cy+chh*.46); ctx.lineTo(cx+cw/2,cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx-cw/2,cy+chh); ctx.lineTo(cx-cw*.14,cy+chh*.44); ctx.moveTo(cx+cw/2,cy+chh); ctx.lineTo(cx+cw*.14,cy+chh*.44); ctx.stroke();
  ctx.restore();
  // السديلة بمنظور
  var fh=chh*.66;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx-cw/2,cy); ctx.lineTo(cx+cw/2,cy);
  ctx.lineTo(cx+(cw/2)*(1-flap*.92), cy-fh*(1-flap*.58));
  ctx.lineTo(cx-(cw/2)*(1-flap*.92), cy-fh*(1-flap*.58));
  ctx.closePath();
  ctx.fillStyle=g(ctx,cx,cy-fh,cx,cy,[[0,'#F6E8C9'],[1,'#D3BA90']]);
  ctx.fill();
  ctx.strokeStyle='rgba(140,106,47,.5)'; ctx.lineWidth=2; ctx.stroke();
  ctx.restore();
  // ختم الشمع بيتكسر
  var sx=cx, sy=cy+chh*.04, sr=60;
  if(crack<1){
    ctx.save(); ctx.globalAlpha=1-crack;
    softShadow(ctx,sx+6,sy+14,sr*1.1,sr*.5,.45);
    ctx.fillStyle=rg(ctx,sx-sr*.35,sy-sr*.4,4,sx,sy,sr,[[0,'#B4505E'],[.55,'#7E2434'],[1,'#4A0F1B']]);
    ctx.beginPath();
    for(var i=0;i<11;i++){ var ang=i*TAU/11, rr=sr*(.92+.1*Math.sin(i*2.7));
      if(i===0) ctx.moveTo(sx+Math.cos(ang)*rr,sy+Math.sin(ang)*rr); else ctx.lineTo(sx+Math.cos(ang)*rr,sy+Math.sin(ang)*rr); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(255,190,190,.35)'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(sx,sy,sr*.58,0,TAU); ctx.stroke();
    ctx.restore();
  } else {
    // نصفين بيتنزلوا
    ctx.save(); ctx.globalAlpha=Math.max(0,1-(crack-.6)/.4);
    [[-1,-1],[1,1]].forEach(function(d){
      var off=crack*70;
      ctx.save(); ctx.translate(sx+d[0]*off*.8, sy+d[1]*off*.7); ctx.rotate(d[0]*crack*.7);
      ctx.fillStyle=rg(ctx,-sr*.3,-sr*.3,4,0,0,sr,[[0,'#B4505E'],[.6,'#7E2434'],[1,'#4A0F1B']]);
      ctx.beginPath();
      ctx.moveTo(-sr*.9,-sr*.2); ctx.lineTo(0,-sr*.9); ctx.lineTo(sr*.2,0);
      ctx.lineTo(0,sr*.9); ctx.lineTo(-sr*.9,sr*.3); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }
  dust(ctx,t,14,.16);
  vignette(ctx,.5); grain(ctx,.03);
}});

/* 6) باب قصر — البابين بيتفتحوا والدعوة بتنزل من بينهم */
T.push({id:'gate', premium:true, name:'باب قصر ذهبي', loop:14, draw:function(ctx,t,D,A){
  ctx.fillStyle=g(ctx,0,0,0,H,[[0,'#2A1018'],[.5,'#3E1620'],[1,'#160609']]);
  ctx.fillRect(0,0,W,H);
  var open=eo((t-0.3)/2.0), glow=eo((t-0.7)/1.7);
  var dw=W*.70, dh=H*.62, dx=W/2-dw/2, dy=H*.12;
  // نور القاعة من جوه
  ctx.fillStyle=rg(ctx,W/2,dy+dh*.45,20,W/2,dy+dh*.45,dw*.95,[[0,'rgba(255,242,208,'+(.95*glow)+')'],[.45,'rgba(244,200,124,'+(.5*glow)+')'],[1,'rgba(244,200,124,0)']]);
  ctx.fillRect(0,0,W,H);
  // فروع ضوء
  ctx.save(); ctx.globalAlpha=.5*glow;
  for(var i=0;i<5;i++){
    ctx.fillStyle=g(ctx,0,dy,0,H*.9,[[0,'rgba(255,240,200,.20)'],[1,'rgba(255,240,200,0)']]);
    ctx.beginPath(); ctx.moveTo(W*(.3+i*.1),dy); ctx.lineTo(W*(.36+i*.1),dy); ctx.lineTo(W*(.5+i*.12),H*.9); ctx.lineTo(W*(.42+i*.12),H*.9); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  function arch(inset){
    ctx.beginPath();
    ctx.moveTo(dx+inset,dy+dh);
    ctx.lineTo(dx+inset,dy+dh*.24);
    ctx.quadraticCurveTo(W/2,dy-dh*.16+inset*.3,dx+dw-inset,dy+dh*.24);
    ctx.lineTo(dx+dw-inset,dy+dh);
  }
  // الدرفتين — بتتفتح بمنظور
  [0,1].forEach(function(side){
    var w0=dw/2*lerp(1,.10,open);
    var edge=side? dx+dw : dx, x0=side? edge-w0 : edge;
    ctx.save();
    ctx.beginPath(); arch(0); ctx.clip();
    ctx.fillStyle=g(ctx,x0,0,x0+w0,0,[[0,side?'#3A1420':'#6B2A38'],[.5,side?'#6B2A38':'#3A1420'],[1,'#2A0E16']]);
    ctx.fillRect(x0,dy-dh*.2,w0,dh*1.3);
    ctx.strokeStyle='rgba(233,206,147,.6)'; ctx.lineWidth=3;
    for(var r=1;r<5;r++){ var yy=dy+dh*.16*r; ctx.beginPath(); ctx.moveTo(x0+12,yy); ctx.lineTo(x0+w0-12,yy); ctx.stroke(); }
    ctx.fillStyle=gold(ctx,x0,0,x0+w0,0);
    for(var sr=0;sr<7;sr++) for(var sc=0;sc<3;sc++){
      var px=x0+w0*(.24+sc*.26), py=dy+dh*(.10+sr*.13);
      if(px>x0+6&&px<x0+w0-6){ ctx.beginPath(); ctx.arc(px,py,5,0,TAU); ctx.fill(); }
    }
    ctx.fillStyle=g(ctx,x0,0,x0+w0,0,[[0,'rgba(255,255,255,.12)'],[.5,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.3)']]);
    ctx.fillRect(x0,dy-dh*.2,w0,dh*1.3);
    ctx.restore();
  });
  // إطار مذهّب
  ctx.save();
  ctx.lineWidth=24; ctx.strokeStyle=gold(ctx,dx,dy,dx+dw,dy+dh); arch(0); ctx.stroke();
  ctx.lineWidth=3; ctx.strokeStyle='rgba(255,248,225,.5)'; arch(-18); ctx.stroke();
  ctx.restore();
  // الدعوة: بانر بقوس من فوق وحواف مذهّبة بتنزل من بين البابين
  var iw=W*.56, ih=H*.34, ix=W/2;
  var fall=eo((t-1.7)/1.9);
  var iy=lerp(dy-ih*.75, H*.46, fall) + Math.sin(t*2.2)*2*(1-fall);
  if(fall>0){
    ctx.save();
    ctx.shadowColor='rgba(0,0,0,.6)'; ctx.shadowBlur=45; ctx.shadowOffsetY=20;
    function banner(){
      ctx.beginPath();
      ctx.moveTo(ix-iw/2,iy+ih/2);
      ctx.lineTo(ix-iw/2,iy-ih*.28);
      ctx.quadraticCurveTo(ix,iy-ih*.78,ix+iw/2,iy-ih*.28);
      ctx.lineTo(ix+iw/2,iy+ih/2);
      // ذيل مسنّن
      for(var k=6;k>=0;k--){ var xx=ix-iw/2+iw*k/6; ctx.lineTo(xx, iy+ih/2+(k%2? -ih*.05: ih*.02)); }
      ctx.closePath();
    }
    ctx.fillStyle=g(ctx,ix-iw/2,iy-ih/2,ix+iw/2,iy+ih/2,[[0,'#FFFCF2'],[.5,'#F8EED8'],[1,'#E7D7B4']]);
    banner(); ctx.fill();
    ctx.shadowColor='transparent';
    ctx.strokeStyle=gold(ctx,ix-iw/2,iy,ix+iw/2,iy); ctx.lineWidth=6; banner(); ctx.stroke();
    ctx.strokeStyle='rgba(160,120,60,.5)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(ix-iw/2+16,iy+ih*.30); ctx.lineTo(ix+iw/2-16,iy+ih*.30); ctx.stroke();
    ctx.restore();
    photoInset(ctx,A,ix,iy-ih*.30,iw*.34,iw*.26,eo((t-2.7)/1.0)*fall,12);
    block(ctx,D,iy+ih*.02,eo((t-2.4)/1.6),{size:86,dhalf:200,dsize:34,hsize:28,scrim:false,ink:true});
  }
  dust(ctx,t,22,.2);
  vignette(ctx,.5); grain(ctx,.03);
}});

/* 7) لفافة — بتتفك من فوق لتحت */
T.push({id:'scroll', premium:true, name:'لفافة', loop:14, draw:function(ctx,t,D,A){
  velvet(ctx,'#4E1B2B','#25101A',9,t);
  var cx=W/2, top=H*.16, w=W*.66;
  var unroll=eio((t-0.6)/3.0);
  var ph=H*.50*unroll;                    // طول الورق المفرود
  var bottom=top+ph;
  // ظل اللفافة
  softShadow(ctx,cx,bottom+40,w*.52,40,.5);
  // الورق
  if(ph>4){
    ctx.save();
    ctx.beginPath(); ctx.rect(cx-w/2,top,w,ph); ctx.clip();
    ctx.fillStyle=g(ctx,cx-w/2,0,cx+w/2,0,[[0,'#E9D8B4'],[.15,'#F7EDD6'],[.5,'#FFFBF0'],[.85,'#F3E7CC'],[1,'#E3CFA6']]);
    ctx.fillRect(cx-w/2,top,w,H);
    // عروق الورق
    ctx.strokeStyle='rgba(170,140,90,.14)'; ctx.lineWidth=1.5;
    for(var i=0;i<16;i++){
      var yy=top+i*46;
      ctx.beginPath(); ctx.moveTo(cx-w/2,yy);
      ctx.bezierCurveTo(cx-w*.2,yy+6,cx+w*.2,yy-6,cx+w/2,yy); ctx.stroke();
    }
    ctx.restore();
    // حواف مشقوقة
    ctx.strokeStyle='rgba(150,118,64,.55)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(cx-w/2,top); ctx.lineTo(cx-w/2,bottom);
    ctx.moveTo(cx+w/2,top); ctx.lineTo(cx+w/2,bottom); ctx.stroke();
  }
  // النص بيتكشف مع الفرد
  var tp=eo((t-1.0)/2.2);
  ctx.save();
  ctx.beginPath(); ctx.rect(cx-w/2,top,w,Math.max(0,ph-30)); ctx.clip();
  block(ctx,D,top+H*.10,tp,{size:92,dhalf:210,dsize:36,hsize:30,scrim:false,ink:true});
  ctx.restore();
  photoInset(ctx,A,cx,top+H*.335,w*.30,w*.22,eo((t-2.6)/1.0),10);
  // الفافتين (ماسورتين)
  function rod(y,alpha){
    ctx.save(); ctx.globalAlpha=alpha;
    ctx.fillStyle=g(ctx,cx-w*.6,y-16,cx+w*.6,y+16,[[0,'#6B4A1E'],[.3,'#E7CE96'],[.55,'#A8823C'],[.8,'#F3E3BC'],[1,'#7A5A24']]);
    ctx.beginPath(); ctx.roundRect(cx-w*.60,y-17,w*1.20,34,17); ctx.fill();
    ctx.fillStyle=gold(ctx,cx-w*.66,y-8,cx+w*.66,y+8);
    ctx.beginPath(); ctx.arc(cx-w*.62,y,20,0,TAU); ctx.arc(cx+w*.62,y,20,0,TAU); ctx.fill();
    ctx.restore();
  }
  rod(top,eo((t-0.2)/0.5));
  rod(bottom,eo((t-0.4)/0.6));
  dust(ctx,t,18,.18);
  vignette(ctx,.5); grain(ctx,.03);
}});

window.FARAH_TEMPLATES = T.filter(function(x){ return x.premium; });
})();
