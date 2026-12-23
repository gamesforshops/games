/* ============ محرك دعوات الفرح — ١٠ مشاهد سينمائية على Canvas ============ */
(function(){
'use strict';
var W=1080, H=1920, TAU=Math.PI*2;

/* ---------- أدوات ---------- */
function c01(x){ return x<0?0:x>1?1:x; }
function eo(t){ t=c01(t); return 1-Math.pow(1-t,3); }
function ei(t){ t=c01(t); return t*t*t; }
function eio(t){ t=c01(t); return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }
function lerp(a,b,t){ return a+(b-a)*t; }
function gold(ctx,x0,y0,x1,y1){
  var g=ctx.createLinearGradient(x0,y0,x1,y1);
  g.addColorStop(0,'#8C6A2F'); g.addColorStop(.28,'#E7CE96'); g.addColorStop(.5,'#C9A45C');
  g.addColorStop(.72,'#F3E3BC'); g.addColorStop(1,'#9C7A3C'); return g;
}
function goldDark(ctx,x0,y0,x1,y1){
  var g=ctx.createLinearGradient(x0,y0,x1,y1);
  g.addColorStop(0,'#8E2F45'); g.addColorStop(.4,'#5E1B2A'); g.addColorStop(.7,'#7A2437');
  g.addColorStop(1,'#4A1522'); return g;
}
function goldText(ctx,x0,y0,x1,y1){
  var g=ctx.createLinearGradient(x0,y0,x1,y1);
  g.addColorStop(0,'#F8ECC8'); g.addColorStop(.35,'#EBD39A'); g.addColorStop(.62,'#C9A45C');
  g.addColorStop(.85,'#F6E7BF'); g.addColorStop(1,'#DFC08A'); return g;
}
function bg(ctx,c1,c2,dark){
  var g=ctx.createRadialGradient(W/2,H*.18,60,W/2,H*.55,H*.85);
  g.addColorStop(0,c1); g.addColorStop(.55,c2); g.addColorStop(1,dark||'#1B080E');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
}
function vignette(ctx,a){
  var g=ctx.createRadialGradient(W/2,H/2,H*.26,W/2,H/2,H*.78);
  g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,'+(a||.55)+')');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
}
function grain(ctx,amt){
  ctx.save(); ctx.globalAlpha=amt||.05;
  for(var i=0;i<220;i++){
    ctx.fillStyle=Math.random()>.5?'#fff':'#000';
    ctx.fillRect(Math.random()*W,Math.random()*H,2,2);
  }
  ctx.restore();
}
function sparkle(ctx,x,y,r,a){
  if(r<=0||a<=0) return;
  ctx.save(); ctx.globalAlpha=a; ctx.fillStyle='#F9EED2';
  ctx.beginPath();
  for(var i=0;i<4;i++){ var ang=i*Math.PI/2;
    ctx.lineTo(x+Math.cos(ang)*r, y+Math.sin(ang)*r);
    ctx.lineTo(x+Math.cos(ang+Math.PI/4)*r*.3, y+Math.sin(ang+Math.PI/4)*r*.3);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function dust(ctx,t,n,a){
  for(var i=0;i<n;i++){
    var px=(i*137+t*17)%W, py=(i*211+t*26)%H;
    sparkle(ctx,px,py,2+(i%3),a*(.5+.5*Math.sin(t*2.2+i)));
  }
}
function textCenter(ctx,txt,y,font,fill,alpha,spacing){
  ctx.save(); ctx.globalAlpha=alpha==null?1:alpha; ctx.font=font; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle=fill;
  ctx.shadowColor='rgba(28,6,12,.7)'; ctx.shadowBlur=10; ctx.shadowOffsetY=3;
  if(spacing){
    var chars=txt.split(''), total=0, i;
    for(i=0;i<chars.length;i++) total+=ctx.measureText(chars[i]).width+spacing;
    var x=W/2-total/2;
    for(i=0;i<chars.length;i++){ var w=ctx.measureText(chars[i]).width;
      ctx.textAlign='left'; ctx.fillText(chars[i],x,y); x+=w+spacing; }
  } else ctx.fillText(txt,W/2,y);
  ctx.restore();
}

/* ---------- سكريم ورا النص + كتلة الأسماء ---------- */
function scrim(ctx,cx,cy,rw,rh,a){
  if(a<=0) return;
  ctx.save();
  ctx.translate(cx,cy); ctx.scale(1,rh/rw);
  var g=ctx.createRadialGradient(0,0,10,0,0,rw);
  g.addColorStop(0,'rgba(22,6,12,'+a+')');
  g.addColorStop(.55,'rgba(22,6,12,'+(a*.6)+')');
  g.addColorStop(1,'rgba(22,6,12,0)');
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,rw,0,TAU); ctx.fill();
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
  ctx.shadowColor=ink?'rgba(255,250,235,.8)':'rgba(20,4,8,.9)';
  ctx.shadowBlur=ink?5:size*.14; ctx.shadowOffsetY=ink?2:size*.03;
  ctx.lineJoin='round';
  ctx.strokeStyle=ink?'rgba(255,252,242,.9)':'rgba(58,12,24,.85)';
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
/* كتلة النص الموحّدة: أسماء + فاصل + تاريخ + قاعة */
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
function photoInset(ctx,A,cx,cy,w,h,alpha){
  if(!A||!A.media||alpha<=0) return;
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.beginPath(); ctx.roundRect(cx-w/2,cy-h/2,w,h,24); ctx.clip();
  try{
    var m=A.media;
    if(m.videoWidth){ var s=Math.max(w/m.videoWidth,h/m.videoHeight);
      ctx.drawImage(m,cx-w/2-(m.videoWidth*s-w)/2,cy-h/2-(m.videoHeight*s-h)/2,m.videoWidth*s,m.videoHeight*s);
    } else ctx.drawImage(m,cx-w/2,cy-h/2,w,h);
  }catch(e){}
  ctx.restore();
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.strokeStyle=gold(ctx,cx-w/2,cy-h/2,cx+w/2,cy+h/2); ctx.lineWidth=6;
  ctx.beginPath(); ctx.roundRect(cx-w/2,cy-h/2,w,h,24); ctx.stroke(); ctx.restore();
}

/* ---------- القوالب ---------- */
var T = [];

/* 1) باب القصر */
T.push({id:'door', name:'باب القصر', loop:14, draw:function(ctx,t,D,A){
  bg(ctx,'#7A3346','#3E1620');
  var open=eo((t-0.3)/2.0), glow=eo((t-0.9)/1.8);
  var g=ctx.createRadialGradient(W/2,H*.44,20,W/2,H*.44,120+H*.42*glow);
  g.addColorStop(0,'rgba(255,236,190,'+(.9*glow)+')');
  g.addColorStop(.45,'rgba(233,190,110,'+(.32*glow)+')');
  g.addColorStop(1,'rgba(233,190,110,0)');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);

  var dw=W*.66, dh=H*.60, dx=W/2-dw/2, dy=H*.15;
  // إطار مقوّس
  function arch(inset){
    ctx.beginPath();
    ctx.moveTo(dx+inset,dy+dh);
    ctx.lineTo(dx+inset,dy+dh*.22);
    ctx.quadraticCurveTo(W/2,dy-dh*.14+inset*.4,dx+dw-inset,dy+dh*.22);
    ctx.lineTo(dx+dw-inset,dy+dh);
  }
  ctx.save(); ctx.strokeStyle=gold(ctx,dx,dy,dx+dw,dy+dh); ctx.lineWidth=12; arch(0); ctx.stroke();
  ctx.strokeStyle='rgba(243,227,188,.5)'; ctx.lineWidth=3; arch(22); ctx.stroke(); ctx.restore();

  // الدرفتين — بتتفتح لجوه مع الحفاظ على عرض مرئي
  var lw=dw/2*lerp(1,.50,open);
  [0,1].forEach(function(side){
    var edge = side ? dx+dw : dx;               // الحرف الثابت
    var x0 = side ? edge-lw : edge;
    ctx.save();
    ctx.beginPath(); arch(0); ctx.clip();
    var lg=ctx.createLinearGradient(x0,dy,x0+lw,dy+dh);
    lg.addColorStop(0, side?'#5C2130':'#3E1420');
    lg.addColorStop(.45,'#732C3C');
    lg.addColorStop(1, side?'#3E1420':'#5C2130');
    ctx.fillStyle=lg; ctx.fillRect(x0,dy-dh*.2,lw,dh*1.3);
    // ألواح
    ctx.strokeStyle='rgba(201,164,92,.45)'; ctx.lineWidth=3;
    for(var r=1;r<5;r++){
      var yy=dy+dh*.16*r;
      ctx.beginPath(); ctx.moveTo(x0+10,yy); ctx.lineTo(x0+lw-10,yy); ctx.stroke();
    }
    ctx.strokeStyle='rgba(201,164,92,.3)';
    ctx.beginPath(); ctx.moveTo(x0+lw*.5,dy-dh*.1); ctx.lineTo(x0+lw*.5,dy+dh); ctx.stroke();
    // ظل الحرف الداخلي
    var sg=ctx.createLinearGradient(x0+(side?lw:0),0,x0+(side?lw-lw*.35:lw*.35),0);
    sg.addColorStop(0,'rgba(0,0,0,.55)'); sg.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=sg; ctx.fillRect(x0,dy-dh*.2,lw,dh*1.3);
    ctx.restore();
  });
  // أرضية العتبة
  ctx.save(); ctx.globalAlpha=glow;
  var tg=ctx.createRadialGradient(W/2,dy+dh,10,W/2,dy+dh,dw*.7);
  tg.addColorStop(0,'rgba(255,236,190,.38)'); tg.addColorStop(1,'rgba(255,236,190,0)');
  ctx.fillStyle=tg; ctx.beginPath(); ctx.ellipse(W/2,dy+dh,dw*.42,dh*.055,0,0,TAU); ctx.fill();
  ctx.restore();
  // مقبضين
  ctx.save();
  ctx.fillStyle=gold(ctx,W/2-60,0,W/2+60,0);
  ctx.beginPath(); ctx.arc(dx+dw/2-lw+22,H*.58,15,0,TAU); ctx.arc(dx+dw/2+lw-22,H*.58,15,0,TAU); ctx.fill();
  ctx.restore();

  block(ctx,D,H*.865,eo((t-2.0)/1.8),{size:112});
  dust(ctx,t,24,.22); vignette(ctx,.5); grain(ctx,.035);
}});

/* 2) الظرف */
T.push({id:'env', name:'الظرف', loop:14, draw:function(ctx,t,D,A){
  bg(ctx,'#6E2C3C','#35111C');
  var cw=W*.76, chh=H*.30, cx=W/2, cy=H*.70;
  var flap=eo((t-0.5)/1.1), cardUp=eo((t-1.2)/1.5), sealA=1-eo((t-0.15)/0.5);

  // الكارت الطالع
  var kw=cw*.88, kh=H*.44*cardUp, ky=cy-kh*.94;
  if(cardUp>0){
    ctx.save();
    ctx.shadowColor='rgba(0,0,0,.5)'; ctx.shadowBlur=34; ctx.shadowOffsetY=14;
    var cg=ctx.createLinearGradient(cx-kw/2,ky,cx+kw/2,ky+kh);
    cg.addColorStop(0,'#FFFCF4'); cg.addColorStop(1,'#F0E4C9');
    ctx.fillStyle=cg; ctx.beginPath(); ctx.roundRect(cx-kw/2,ky,kw,kh,16); ctx.fill();
    ctx.shadowColor='transparent';
    ctx.strokeStyle=gold(ctx,cx-kw/2,ky,cx+kw/2,ky+kh); ctx.lineWidth=4;
    ctx.beginPath(); ctx.roundRect(cx-kw/2+12,ky+12,kw-24,kh-24,12); ctx.stroke();
    ctx.restore();
    photoInset(ctx,A,cx,ky+kh*.24,kw*.56,kw*.42,eo((t-2.0)/1.0)*cardUp);
    block(ctx,D,ky+kh*.56,eo((t-1.9)/1.6),{size:96,dhalf:230,dsize:38,hsize:32,scrim:false,ink:true});
  }
  // جسم الظرف
  ctx.save();
  var g=ctx.createLinearGradient(cx-cw/2,cy,cx+cw/2,cy+chh);
  g.addColorStop(0,'#F5EAD2'); g.addColorStop(1,'#D9C39A');
  ctx.fillStyle=g; ctx.beginPath(); ctx.roundRect(cx-cw/2,cy,cw,chh,12); ctx.fill();
  ctx.strokeStyle='rgba(140,106,47,.55)'; ctx.lineWidth=3; ctx.stroke();
  ctx.strokeStyle='rgba(140,106,47,.32)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(cx-cw/2,cy); ctx.lineTo(cx,cy+chh*.46); ctx.lineTo(cx+cw/2,cy); ctx.stroke();
  ctx.restore();
  // السديلة
  ctx.save();
  ctx.beginPath(); ctx.moveTo(cx-cw/2,cy); ctx.lineTo(cx+cw/2,cy); ctx.lineTo(cx,cy-chh*.62);
  ctx.closePath();
  var fg=ctx.createLinearGradient(cx,cy-chh*.6,cx,cy);
  fg.addColorStop(0,'#EFDFBC'); fg.addColorStop(1,'#C9AE83');
  ctx.fillStyle=fg; ctx.globalAlpha=1-flap*.9; ctx.fill();
  ctx.globalAlpha=(1-flap)*.6; ctx.strokeStyle='#8C6A2F'; ctx.lineWidth=2; ctx.stroke();
  ctx.restore();
  // الختم الشمعي
  if(sealA>0){
    ctx.save(); ctx.globalAlpha=sealA;
    var sx=cx, sy=cy+chh*.06, sr=52;
    var sg=ctx.createRadialGradient(sx-16,sy-16,4,sx,sy,sr);
    sg.addColorStop(0,'#F6E7BF'); sg.addColorStop(.55,'#C9A45C'); sg.addColorStop(1,'#7E5E28');
    ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(sx,sy,sr,0,TAU); ctx.fill();
    ctx.strokeStyle='rgba(90,60,20,.5)'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.arc(sx,sy,sr*.78,0,TAU); ctx.stroke();
    ctx.fillStyle='#3E1620'; ctx.font='700 40px "Aref Ruqaa",serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText('❦',sx,sy+3); ctx.restore();
  }
  dust(ctx,t,16,.2); vignette(ctx,.5); grain(ctx,.03);
}});

/* 3) الخواتم */
T.push({id:'rings', name:'الخواتم', loop:14, draw:function(ctx,t,D,A){
  bg(ctx,'#6B2A3A','#2E1018');
  var m=eio((t-0.2)/1.8), cx=W/2, cy=H*.42, R=232;
  var gap=lerp(600,140,m);
  var halo=eo((t-1.0)/1.5);
  var hg=ctx.createRadialGradient(cx,cy,20,cx,cy,600);
  hg.addColorStop(0,'rgba(255,228,168,'+(.4*halo)+')');
  hg.addColorStop(1,'rgba(255,228,168,0)');
  ctx.fillStyle=hg; ctx.fillRect(0,0,W,H);
  function ring(x,y,rot){
    ctx.save(); ctx.translate(x,y); ctx.rotate(rot);
    ctx.shadowColor='rgba(0,0,0,.5)'; ctx.shadowBlur=26; ctx.shadowOffsetY=10;
    ctx.lineWidth=30; ctx.strokeStyle=gold(ctx,-R,-R,R,R);
    ctx.beginPath(); ctx.ellipse(0,0,R,R*1.02,0,0,TAU); ctx.stroke();
    ctx.shadowColor='transparent';
    ctx.lineWidth=7; ctx.strokeStyle='rgba(255,246,220,.8)';
    ctx.beginPath(); ctx.ellipse(-8,-10,R-12,R*.98,0,0,TAU); ctx.stroke();
    ctx.fillStyle='#FBF0CE'; ctx.beginPath();
    ctx.moveTo(0,-R-26); ctx.lineTo(26,-R+10); ctx.lineTo(0,-R+42); ctx.lineTo(-26,-R+10); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ring(cx-gap/2,cy,lerp(-.4,0,m));
  ring(cx+gap/2,cy+lerp(0,16,m),lerp(.4,0,m));
  var burst=eo((t-1.6)/0.9);
  if(burst>0&&burst<1.1){
    for(var i=0;i<30;i++){
      var ang=i*TAU/30, d=lerp(20,470,burst);
      sparkle(ctx,cx+Math.cos(ang)*d,cy+Math.sin(ang)*d*.75,7*(1-burst),Math.max(0,1-burst));
    }
  }
  block(ctx,D,H*.635,eo((t-1.9)/1.6),{size:120});
  dust(ctx,t,18,.16); vignette(ctx,.55); grain(ctx,.03);
}});

/* 4) الستارة */
T.push({id:'curtain', name:'الستارة', loop:14, draw:function(ctx,t,D,A){
  bg(ctx,'#4A1522','#260A11','#150409');
  var open=eo((t-0.4)/2.2);
  // ضوء المسرح
  var lg=ctx.createLinearGradient(0,H*.05,0,H*.95);
  lg.addColorStop(0,'rgba(255,226,170,'+(.45*open)+')');
  lg.addColorStop(.55,'rgba(233,180,110,'+(.18*open)+')');
  lg.addColorStop(1,'rgba(120,40,50,.1)');
  ctx.fillStyle=lg; ctx.fillRect(0,0,W,H);
  // الشعار/النص ورا الستارة
  block(ctx,D,H*.36,eo((t-1.5)/1.8),{size:126});

  function drape(side){
    var cw=W*.54*lerp(1,.34,open);
    var x0=side? W-cw : 0;
    ctx.save();
    var cg=ctx.createLinearGradient(x0,0,x0+cw,0);
    cg.addColorStop(0,side?'#3C0F1B':'#6E2436');
    cg.addColorStop(.35,side?'#5E1D2C':'#8B3446');
    cg.addColorStop(.6,side?'#7A2A3B':'#5E1D2C');
    cg.addColorStop(1,side?'#2C0A14':'#3C0F1B');
    ctx.fillStyle=cg; ctx.beginPath();
    ctx.moveTo(x0,0); ctx.lineTo(x0+cw,0);
    for(var i=0;i<=10;i++){
      var yy=H*i/10;
      var wob=Math.sin(i*1.5+t*.6)*16*open;
      ctx.lineTo(x0+cw+wob,yy);
    }
    ctx.lineTo(x0+cw+40,H); ctx.lineTo(x0-40,H); ctx.closePath(); ctx.fill();
    // ثنيات
    ctx.strokeStyle='rgba(0,0,0,.28)'; ctx.lineWidth=10;
    for(var k=1;k<5;k++){
      var xx=x0+cw*k/5;
      ctx.beginPath(); ctx.moveTo(xx,0);
      for(var j=1;j<=8;j++) ctx.lineTo(xx+Math.sin(j*1.2+t*.6)*14*open, H*j/8);
      ctx.stroke();
    }
    ctx.strokeStyle='rgba(255,210,160,.12)'; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(x0+cw,0); ctx.lineTo(x0+cw,H); ctx.stroke();
    ctx.restore();
  }
  drape(false); drape(true);
  // شريط علوي
  ctx.save();
  var vg=ctx.createLinearGradient(0,0,0,H*.09);
  vg.addColorStop(0,'#8C2A3E'); vg.addColorStop(1,'#4A1522');
  ctx.fillStyle=vg; ctx.fillRect(0,0,W,H*.085);
  ctx.strokeStyle=gold(ctx,0,0,W,H*.085); ctx.lineWidth=6;
  ctx.beginPath(); ctx.moveTo(0,H*.085); ctx.lineTo(W,H*.085); ctx.stroke();
  // شرابات
  for(var s=0;s<9;s++){
    var bx=W*(s+.5)/9, bl=H*.085+lerp(0,70,eo((t-.6)/1.2));
    ctx.strokeStyle='rgba(233,206,147,.8)'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(bx,H*.085); ctx.lineTo(bx,bl); ctx.stroke();
    ctx.fillStyle='#C9A45C'; ctx.beginPath(); ctx.arc(bx,bl+12,10,0,TAU); ctx.fill();
  }
  ctx.restore();
  dust(ctx,t,20,.2); vignette(ctx,.45); grain(ctx,.03);
}});

/* 5) الكتاب */
T.push({id:'book', name:'الكتاب', loop:14, draw:function(ctx,t,D,A){
  bg(ctx,'#5E2433','#2A0D15');
  var open=eo((t-0.4)/1.6);
  var bx=W/2, by=H*.58, bw=W*.74*lerp(.86,1,open), bh=H*.36;
  // ظل
  ctx.save(); ctx.fillStyle='rgba(0,0,0,.35)'; ctx.beginPath();
  ctx.ellipse(bx,by+bh*.58,bw*.5,bh*.10,0,0,TAU); ctx.fill(); ctx.restore();
  // الغلاف
  ctx.save();
  var cvr=ctx.createLinearGradient(bx-bw/2,by-bh/2,bx+bw/2,by+bh/2);
  cvr.addColorStop(0,'#5E1D2C'); cvr.addColorStop(1,'#37101B');
  ctx.fillStyle=cvr; ctx.beginPath(); ctx.roundRect(bx-bw/2-18,by-bh/2-18,bw+36,bh+36,18); ctx.fill();
  ctx.strokeStyle=gold(ctx,bx-bw/2,by-bh/2,bx+bw/2,by+bh/2); ctx.lineWidth=5;
  ctx.beginPath(); ctx.roundRect(bx-bw/2-18,by-bh/2-18,bw+36,bh+36,18); ctx.stroke();
  // حزوز الصفحات
  ctx.fillStyle='rgba(232,216,182,.9)';
  for(var ps=0;ps<4;ps++){ ctx.fillRect(bx-bw/2-8+ps*3, by-bh/2+6, 3, bh-12); }
  ctx.restore();
  // الصفحات
  ctx.save();
  var pg=ctx.createLinearGradient(bx-bw/2,by,bx+bw/2,by+bh);
  pg.addColorStop(0,'#FFFDF6'); pg.addColorStop(.5,'#F5EBD4'); pg.addColorStop(1,'#E7D8B6');
  ctx.fillStyle=pg; ctx.beginPath(); ctx.roundRect(bx-bw/2,by-bh/2,bw,bh,14); ctx.fill();
  ctx.strokeStyle=gold(ctx,bx-bw/2,by-bw/2,bx+bw/2,by+bh); ctx.lineWidth=5; ctx.stroke();
  // كعب الكتاب
  var sg=ctx.createLinearGradient(bx-40,0,bx+40,0);
  sg.addColorStop(0,'rgba(120,90,40,.0)'); sg.addColorStop(.5,'rgba(120,90,40,.28)'); sg.addColorStop(1,'rgba(120,90,40,0)');
  ctx.fillStyle=sg; ctx.fillRect(bx-40,by-bh/2,80,bh);
  ctx.strokeStyle='rgba(150,120,60,.35)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(bx,by-bh/2+10); ctx.lineTo(bx,by+bh/2-10); ctx.stroke();
  ctx.restore();
  // صفحة بتتقلب
  var flip=eio((t-1.9)/1.4);
  if(flip>0&&flip<1){
    ctx.save(); ctx.translate(bx,by);
    ctx.scale(Math.cos(flip*Math.PI),1);
    ctx.fillStyle='rgba(255,252,240,.95)';
    ctx.beginPath(); ctx.roundRect(0,-bh/2,bw/2-6,bh,10); ctx.fill();
    ctx.strokeStyle='rgba(160,130,70,.5)'; ctx.lineWidth=2; ctx.stroke();
    ctx.restore();
  }
  // زخرفة أعلى الصفحة
  ctx.save(); ctx.globalAlpha=eo((t-1.3)/1.0);
  ctx.strokeStyle='rgba(140,106,47,.75)'; ctx.lineWidth=3;
  for(var oi=-2;oi<=2;oi++){
    ctx.beginPath(); ctx.arc(bx+oi*34,by-bh*.40,16,Math.PI*.15,Math.PI*.85); ctx.stroke();
  }
  ctx.fillStyle='#8C6A2F';
  ctx.beginPath(); ctx.moveTo(bx,by-bh*.44); ctx.lineTo(bx+9,by-bh*.40); ctx.lineTo(bx,by-bh*.36); ctx.lineTo(bx-9,by-bh*.40); ctx.closePath(); ctx.fill();
  ctx.restore();
  photoInset(ctx,A,bx,by-bh*.16,bw*.44,bh*.26,eo((t-2.6)/1.0));
  block(ctx,D,by+bh*.20,eo((t-1.6)/1.7),{size:80,dhalf:200,dsize:33,hsize:28,scrim:false,ink:true});
  dust(ctx,t,18,.18); vignette(ctx,.5); grain(ctx,.03);
}});

/* 6) الورد */
T.push({id:'rose', name:'الورد', loop:14, draw:function(ctx,t,D,A){
  bg(ctx,'#4F1B2A','#25090F');
  function petal(cx,cy,r,rot,col,a){
    ctx.save(); ctx.globalAlpha=a; ctx.translate(cx,cy); ctx.rotate(rot);
    var g=ctx.createRadialGradient(0,-r*.3,r*.1,0,0,r);
    g.addColorStop(0,col[0]); g.addColorStop(1,col[1]);
    ctx.fillStyle=g; ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.bezierCurveTo(r*.9,-r*.5, r*.75,-r*1.3, 0,-r*1.35);
    ctx.bezierCurveTo(-r*.75,-r*1.3, -r*.9,-r*.5, 0,0);
    ctx.fill(); ctx.restore();
  }
  function rose(cx,cy,R,prog,hue){
    var cols = hue? ['#F2B9C4','#8E2A44'] : ['#E9A0AE','#6E1B31'];
    for(var ring=0;ring<3;ring++){
      var rr=R*(1-ring*.26), n=ring===0?6:(ring===1?5:4);
      for(var i=0;i<n;i++){
        var a=eo((prog-ring*.18-i*.04)/.6);
        if(a<=0) continue;
        petal(cx,cy,rr*(.55+.45*a),i*TAU/n+ring*.7+t*.05,cols,a);
      }
    }
    ctx.save(); ctx.globalAlpha=eo((prog-.5)/.5);
    ctx.fillStyle='#5E1428'; ctx.beginPath(); ctx.arc(cx,cy,R*.20,0,TAU); ctx.fill(); ctx.restore();
  }
  // إكليل ورد حوالين النص
  var spots=[[.13,.17],[.27,.10],[.73,.10],[.87,.17],[.07,.41],[.93,.41],[.07,.66],[.93,.66],[.15,.86],[.85,.86]];
  for(var i=0;i<spots.length;i++){
    var p=eo((t-0.2-i*.11)/1.0);
    if(p<=0) continue;
    var big=(i<4)?118:86;
    rose(W*spots[i][0],H*spots[i][1],big*(.7+.3*p),p,i%2);
  }
  // ورق
  ctx.save(); ctx.globalAlpha=eo((t-.5)/1.2)*.9;
  for(var k=0;k<8;k++){
    var ang=k*TAU/8+.3, lx=W/2+Math.cos(ang)*W*.44, ly=H*.44+Math.sin(ang)*H*.30;
    ctx.save(); ctx.translate(lx,ly); ctx.rotate(ang);
    ctx.fillStyle='#2E4A2C'; ctx.beginPath();
    ctx.ellipse(0,0,58,24,0,0,TAU); ctx.fill(); ctx.restore();
  }
  ctx.restore();
  block(ctx,D,H*.40,eo((t-1.1)/1.8),{size:122});
  // بتلات بتقع
  for(var j=0;j<14;j++){
    var ft=(t*.32+j*.7)%1, fx=W*(.1+.8*((j*37)%100)/100)+Math.sin(ft*6+j)*30;
    ctx.save(); ctx.globalAlpha=.55*(1-ft); ctx.translate(fx,H*(.05+ft*.95)); ctx.rotate(ft*3+j);
    ctx.fillStyle=j%2?'#E9A0AE':'#C9737F';
    ctx.beginPath(); ctx.ellipse(0,0,13,7,0,0,TAU); ctx.fill(); ctx.restore();
  }
  vignette(ctx,.5); grain(ctx,.03);
}});

/* 7) قوس الضوء والنجوم */
T.push({id:'arch', name:'قوس الضوء والنجوم', loop:14, draw:function(ctx,t,D,A){
  bg(ctx,'#3A1230','#1A0714','#0C0308');
  // نجوم
  for(var s=0;s<70;s++){
    var sx=(s*173)%W, sy=(s*307)%H;
    sparkle(ctx,sx,sy,2+(s%3),.15+.35*Math.abs(Math.sin(t*1.4+s)));
  }
  var draw=eo((t-0.3)/2.4);
  var cx=W/2, cy=H*.52, rw=W*.42, rh=H*.32;
  // قوس مضيء
  ctx.save();
  ctx.lineCap='round';
  ctx.shadowColor='rgba(255,220,150,.9)'; ctx.shadowBlur=40;
  ctx.strokeStyle='rgba(255,236,190,'+(.95*draw)+')'; ctx.lineWidth=14;
  ctx.beginPath();
  var steps=90, end=Math.PI*draw;
  for(var i=0;i<=steps*draw;i++){
    var a=Math.PI+ (i/steps)*Math.PI;
    var x=cx+Math.cos(a)*rw, y=cy+Math.sin(a)*rh;
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.stroke();
  ctx.shadowBlur=0; ctx.strokeStyle='rgba(255,255,240,.55)'; ctx.lineWidth=4; ctx.stroke();
  ctx.restore();
  // أعمدة الضوء
  ctx.save(); ctx.globalAlpha=draw*.85;
  var pg=ctx.createLinearGradient(0,cy,0,H*.98);
  pg.addColorStop(0,'rgba(255,226,168,.30)'); pg.addColorStop(1,'rgba(255,226,168,0)');
  ctx.fillStyle=pg; ctx.fillRect(cx-rw*1.02,cy,10,H*.98-cy); ctx.fillRect(cx+rw*1.02-10,cy,10,H*.98-cy);
  ctx.restore();
  // نجوم على القوس
  for(var k=0;k<11;k++){
    var ang=Math.PI+ (k/10)*Math.PI;
    var ap=eo((t-0.6-k*.13)/.6);
    if(ap<=0) continue;
    sparkle(ctx,cx+Math.cos(ang)*rw,cy+Math.sin(ang)*rh,16*ap,.9*ap);
  }
  block(ctx,D,cy-rh*.34,eo((t-1.0)/1.8),{size:98,dhalf:240,dsize:40,hsize:33});
  photoInset(ctx,A,cx,cy+rh*.72,W*.26,W*.26,eo((t-1.8)/1.0));
  vignette(ctx,.45); grain(ctx,.025);
}});

/* 8) آرت ديكو */
T.push({id:'deco', name:'آرت ديكو', loop:14, draw:function(ctx,t,D,A){
  bg(ctx,'#2B2A3A','#14131F','#08070D');
  var cx=W/2, cy=H*.46, p=eo((t-0.2)/2.4);
  // أشعة خلفية
  ctx.save(); ctx.globalAlpha=.5*p;
  for(var i=0;i<28;i++){
    var a=i*TAU/28;
    var rg=ctx.createLinearGradient(cx,cy,cx+Math.cos(a)*900,cy+Math.sin(a)*900);
    rg.addColorStop(0,'rgba(201,164,92,.30)'); rg.addColorStop(1,'rgba(201,164,92,0)');
    ctx.fillStyle=rg; ctx.beginPath(); ctx.moveTo(cx,cy);
    ctx.lineTo(cx+Math.cos(a-.03)*1100,cy+Math.sin(a-.03)*1100);
    ctx.lineTo(cx+Math.cos(a+.03)*1100,cy+Math.sin(a+.03)*1100); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // إطار ديكو متدرّج
  function frame(inset,alpha,lw){
    if(alpha<=0) return;
    var w=W*.82-inset*2, h=H*.62-inset*2;
    ctx.save(); ctx.globalAlpha=alpha;
    ctx.strokeStyle=gold(ctx,cx-w/2,cy-h/2,cx+w/2,cy+h/2); ctx.lineWidth=lw;
    ctx.beginPath(); ctx.rect(cx-w/2,cy-h/2,w,h); ctx.stroke();
    // زوايا
    var s=48;
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){
      var x=cx+c[0]*(w/2), y=cy+c[1]*(h/2);
      ctx.beginPath(); ctx.moveTo(x-c[0]*s,y); ctx.lineTo(x,y); ctx.lineTo(x,y-c[1]*s); ctx.stroke();
    });
    ctx.restore();
  }
  frame(0,eo(p*1.6),8); frame(26,eo((p-.15)*1.6),3); frame(52,eo((p-.3)*1.6),1.5);
  // مروحة ديكو فوق
  ctx.save(); ctx.globalAlpha=eo((p-.2)*1.6);
  var fy=cy-H*.31, fr=110;
  for(var f=0;f<9;f++){
    var ang=Math.PI+f*Math.PI/8;
    ctx.strokeStyle='rgba(233,206,147,.8)'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(cx,fy);
    ctx.lineTo(cx+Math.cos(ang)*fr,fy+Math.sin(ang)*fr); ctx.stroke();
  }
  ctx.fillStyle=gold(ctx,cx-fr,fy,cx+fr,fy);
  ctx.beginPath(); ctx.arc(cx,fy,16,0,TAU); ctx.fill();
  ctx.restore();
  photoInset(ctx,A,cx,cy-H*.13,W*.30,W*.30,eo((t-1.6)/1.0));
  block(ctx,D,cy+H*.06,eo((t-1.2)/1.7),{size:104,dhalf:250,dsize:40,hsize:32});
  dust(ctx,t,16,.14); vignette(ctx,.55); grain(ctx,.025);
}});

/* 9) المشربية */
T.push({id:'mashrabiya', name:'المشربية', loop:14, draw:function(ctx,t,D,A){
  bg(ctx,'#3C2A16','#1E1409','#0C0803');
  var cx=W/2, cy=H*.46, open=eo((t-0.5)/2.2);
  var ww=W*.86, wh=H*.68, x0=cx-ww/2, y0=cy-wh/2, halfW=ww/2;
  // نور ورا المشربية
  var lg=ctx.createRadialGradient(cx,cy,20,cx,cy,W*.66);
  lg.addColorStop(0,'rgba(255,244,214,'+(.95*open)+')');
  lg.addColorStop(.5,'rgba(246,202,132,'+(.62*open)+')');
  lg.addColorStop(1,'rgba(230,170,90,0)');
  ctx.fillStyle=lg; ctx.fillRect(0,0,W,H);

  function lattice(side){
    var shift=lerp(0,halfW*.74,open);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0,y0,ww,wh); ctx.clip();      // نافذة
    ctx.translate(side?shift:-shift,0);
    var lx = side? cx : x0;
    ctx.beginPath(); ctx.rect(lx,y0,halfW,wh); ctx.clip();
    var wg=ctx.createLinearGradient(lx,y0,lx+halfW,y0+wh);
    wg.addColorStop(0,'#4A3220'); wg.addColorStop(.5,'#6B4A28'); wg.addColorStop(1,'#3A2614');
    ctx.fillStyle=wg; ctx.fillRect(lx,y0,halfW,wh);
    var step=62;
    ctx.strokeStyle='rgba(214,168,96,.9)'; ctx.lineWidth=6;
    for(var gx=0;gx<=ww;gx+=step){
      var X=x0+gx;
      if(X<lx-4||X>lx+halfW+4) continue;
      ctx.beginPath(); ctx.moveTo(X,y0); ctx.lineTo(X,y0+wh); ctx.stroke();
    }
    for(var gy=0;gy<=wh;gy+=step){
      ctx.beginPath(); ctx.moveTo(lx,y0+gy); ctx.lineTo(lx+halfW,y0+gy); ctx.stroke();
    }
    ctx.fillStyle='rgba(255,238,196,.55)';
    for(var gx2=step/2;gx2<ww;gx2+=step){
      var X2=x0+gx2; if(X2<lx||X2>lx+halfW) continue;
      for(var gy2=step/2;gy2<wh;gy2+=step){
        ctx.beginPath();
        ctx.moveTo(X2,y0+gy2-9); ctx.lineTo(X2+9,y0+gy2); ctx.lineTo(X2,y0+gy2+9); ctx.lineTo(X2-9,y0+gy2);
        ctx.closePath(); ctx.fill();
      }
    }
    var sg=ctx.createLinearGradient(side?lx+halfW-70:lx,0,side?lx+halfW:lx+70,0);
    sg.addColorStop(0,'rgba(0,0,0,0)'); sg.addColorStop(1,'rgba(0,0,0,.45)');
    ctx.fillStyle=sg; ctx.fillRect(lx,y0,halfW,wh);
    ctx.restore();
  }
  lattice(false); lattice(true);
  // إطار خشبي
  ctx.save();
  ctx.strokeStyle=gold(ctx,x0,y0,x0+ww,y0+wh); ctx.lineWidth=16;
  ctx.beginPath(); ctx.rect(x0-8,y0-8,ww+16,wh+16); ctx.stroke();
  ctx.strokeStyle='rgba(196,150,84,.9)'; ctx.lineWidth=4;
  ctx.beginPath(); ctx.rect(x0+20,y0+20,ww-40,wh-40); ctx.stroke();
  ctx.restore();
  block(ctx,D,cy-H*.05,eo((t-1.4)/1.8),{size:104});
  dust(ctx,t,22,.22); vignette(ctx,.5); grain(ctx,.03);
}});

/* 10) الشجرة الذهبية */
T.push({id:'tree', name:'الشجرة الذهبية', loop:14, draw:function(ctx,t,D,A){
  bg(ctx,'#20122E','#120A1C','#07030B');
  var cx=W/2, base=H*.97, grow=eo((t-0.3)/2.6);
  // ضوء خلفي
  var lg=ctx.createRadialGradient(cx,H*.42,30,cx,H*.42,W*.6);
  lg.addColorStop(0,'rgba(255,224,160,'+(.28*grow)+')');
  lg.addColorStop(1,'rgba(255,224,160,0)');
  ctx.fillStyle=lg; ctx.fillRect(0,0,W,H);
  // الجذع والفروع
  function branch(x,y,len,ang,w,depth,alpha){
    if(depth<=0||len<12) return;
    var nx=x+Math.cos(ang)*len, ny=y+Math.sin(ang)*len;
    ctx.strokeStyle='rgba(201,164,92,'+alpha+')'; ctx.lineWidth=w; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+Math.cos(ang-.2)*len*.6,y+Math.sin(ang-.2)*len*.6,nx,ny); ctx.stroke();
    branch(nx,ny,len*.72,ang-.42,w*.68,depth-1,alpha);
    branch(nx,ny,len*.70,ang+.40,w*.68,depth-1,alpha);
    if(depth<=3){
      sparkle(ctx,nx,ny,10*alpha,alpha*.9);
      ctx.fillStyle='rgba(246,231,191,'+alpha+')';
      ctx.beginPath(); ctx.arc(nx,ny,5,0,TAU); ctx.fill();
    }
  }
  branch(cx,base,H*.145,-Math.PI/2,30,7,1);
  // بتلات/ورق طاير
  for(var i=0;i<18;i++){
    var ft=(t*.25+i*.55)%1;
    var fx=cx+Math.sin(i*2.1+ft*5)*W*.32, fy=H*.66-ft*H*.52;
    ctx.save(); ctx.globalAlpha=.7*(1-ft)*grow; ctx.fillStyle=i%3?'#F6E7BF':'#C9A45C';
    ctx.translate(fx,fy); ctx.rotate(ft*4+i);
    ctx.beginPath(); ctx.ellipse(0,0,10,5,0,0,TAU); ctx.fill(); ctx.restore();
  }
  block(ctx,D,H*.31,eo((t-1.2)/1.8),{size:112});
  dust(ctx,t,26,.2); vignette(ctx,.55); grain(ctx,.03);
}});

window.FARAH_TEMPLATES = T;
})();
