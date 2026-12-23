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
  return g(ctx,x0,y0,x1,y1,[[0,'#3A2606'],[.12,'#C4902E'],[.24,'#FFFBEF'],[.36,'#7E5514'],
    [.48,'#F7E4B0'],[.60,'#4A310C'],[.72,'#E2C481'],[.86,'#5C3E10'],[1,'#FFF6D6']]);
}
function goldVivid(ctx,x0,y0,x1,y1){
  return g(ctx,x0,y0,x1,y1,[[0,'#2E1D05'],[.11,'#C08A2E'],[.21,'#FFFBEF'],[.33,'#7E5514'],
    [.45,'#F7E4B0'],[.57,'#3F2A08'],[.68,'#E2C481'],[.80,'#5C3E10'],[.90,'#FFF6D6'],[1,'#6E4A12']]);
}
var _noise=null;
function noisePattern(ctx){
  if(!_noise){
    var c=document.createElement('canvas'); c.width=c.height=96;
    var x=c.getContext('2d'), d=x.createImageData(96,96);
    for(var i=0;i<d.data.length;i+=4){
      var v=200+Math.random()*55;
      d.data[i]=d.data[i+1]=d.data[i+2]=v; d.data[i+3]=26;
    }
    x.putImageData(d,0,0); _noise=c;
  }
  return ctx.createPattern(_noise,'repeat');
}
function paperTex(ctx,x,y,w,h,a){
  ctx.save(); ctx.globalAlpha=a==null?.5:a;
  ctx.fillStyle=noisePattern(ctx); ctx.fillRect(x,y,w,h);
  ctx.restore();
}
function dualShadow(ctx,cx,cy,rx,ry,a){
  softShadow(ctx,cx,cy+ry*.9,rx*1.25,ry*1.1,(a||.35)*.75);
  softShadow(ctx,cx,cy+ry*.25,rx*.98,ry*.5,(a||.35));
}
function goldText(ctx,x0,y0,x1,y1){
  return g(ctx,x0,y0,x1,y1,[[0,'#FFF7DC'],[.28,'#F0D69B'],[.52,'#A87A2C'],[.72,'#FFEFC4'],[1,'#C9A05A']]);
}
function goldDark(ctx,x0,y0,x1,y1){
  return g(ctx,x0,y0,x1,y1,[[0,'#5E3A1C'],[.4,'#3A2410'],[.7,'#4C3016'],[1,'#2A1A08']]);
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
  // ظل مزدوج
  dualShadow(ctx,0,0,w*.52,h*.30,.42);
  // حافة سميكة
  ctx.fillStyle=o.edge||'rgba(60,30,20,.55)';
  ctx.beginPath(); ctx.roundRect(-w/2-3,-h/2+4*lift,w+6,h+3,o.r||18); ctx.fill();
  // الورق
  var G=o.fill||g(ctx,-w/2,-h/2,w/2,h/2,[[0,'#FFFDF7'],[.5,'#F7EFDD'],[1,'#E9DCC0']]);
  ctx.fillStyle=G;
  ctx.beginPath(); ctx.roundRect(-w/2,-h/2,w,h,o.r||18); ctx.fill();
  // خامة الورق + ظل داخلي عند الحواف
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-w/2,-h/2,w,h,o.r||18); ctx.clip();
  paperTex(ctx,-w/2,-h/2,w,h,.55);
  var ig=ctx.createRadialGradient(0,0,Math.min(w,h)*.25,0,0,Math.max(w,h)*.72);
  ig.addColorStop(0,'rgba(120,90,50,0)'); ig.addColorStop(1,'rgba(110,80,40,.20)');
  ctx.fillStyle=ig; ctx.fillRect(-w/2,-h/2,w,h);
  ctx.restore();
  // لمعة قطرية
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-w/2,-h/2,w,h,o.r||18); ctx.clip();
  ctx.fillStyle=g(ctx,-w/2,-h/2,w*.2,h*.6,[[0,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']]);
  ctx.fillRect(-w/2,-h/2,w,h);
  ctx.fillStyle=g(ctx,-w/2,h*.2,w/2,h/2,[[0,'rgba(120,90,50,0)'],[1,'rgba(120,90,50,.16)']]);
  ctx.fillRect(-w/2,-h/2,w,h);
  ctx.restore();
  // إطار داخلي مذهّب بارز
  if(o.frame!==false){
    ctx.strokeStyle='rgba(120,88,40,.55)'; ctx.lineWidth=(o.fw||4)+2;
    ctx.beginPath(); ctx.roundRect(-w/2+14,-h/2+14,w-28,h-28,(o.r||18)-6); ctx.stroke();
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
function names(ctx,D,y,size,alpha,dy,ink,mw){
  if(alpha<=0) return;
  var fam='"Amiri","Noto Naskh Arabic",serif';
  size=Math.round(size*1.12);
  var f='700 '+size+'px '+fam;
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.font=f; ctx.textBaseline='middle'; ctx.textAlign='left';
  var g1=ctx.measureText(D.groom).width, g2=ctx.measureText(D.bride).width;
  var amp=size*.86, total=g1+amp+g2+size*.4, maxW=(mw||W*.90);
  if(total>maxW){
    size=Math.max(40,Math.floor(size*maxW/total)); f='700 '+size+'px '+fam; ctx.font=f;
    g1=ctx.measureText(D.groom).width; g2=ctx.measureText(D.bride).width;
    amp=size*.86; total=g1+amp+g2+size*.4;
  }
  var x=W/2-total/2, yy=y+(dy||0);
  var gr=goldText(ctx,W/2-total/2,yy-size*.8,W/2+total/2,yy+size*.8);
  ctx.shadowColor=ink?'rgba(46,22,4,.55)':'rgba(14,3,6,.95)';
  ctx.shadowBlur=ink?size*.10:size*.19; ctx.shadowOffsetY=ink?size*.035:size*.04;
  ctx.lineJoin='round';
  ctx.strokeStyle=ink?'rgba(70,38,8,.50)':'rgba(46,10,20,.85)';
  ctx.lineWidth=ink?size*.030:size*.055;
  ctx.strokeText(D.bride,x,yy);
  ctx.fillStyle=gr; ctx.fillText(D.bride,x,yy);
  ctx.font='400 '+Math.round(size*.58)+'px '+fam; ctx.fillStyle=gr; ctx.shadowBlur=ink?size*.06:size*.14;
  var aw=ctx.measureText('&').width, gap=size*.20;
  ctx.fillText('&', x+g1+gap, yy+size*.04);
  ctx.font=f; var gx=x+g1+gap+aw+gap;
  ctx.strokeText(D.groom, gx, yy); ctx.fillStyle=gr; ctx.fillText(D.groom, gx, yy);
  ctx.restore();
}
function divider(ctx,y,alpha,half,ink){
  if(alpha<=0) return;
  var w=lerp(0,half||300,alpha);
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.strokeStyle=ink?'rgba(158,116,42,.88)':'rgba(233,206,147,.85)'; ctx.lineWidth=2.5;
  ctx.beginPath(); ctx.moveTo(W/2-w,y); ctx.lineTo(W/2-16,y); ctx.moveTo(W/2+16,y); ctx.lineTo(W/2+w,y); ctx.stroke();
  ctx.fillStyle=ink?goldDark(ctx,W/2-12,y-12,W/2+12,y+12):'#F3E3BC';
  ctx.beginPath(); ctx.moveTo(W/2,y-11); ctx.lineTo(W/2+11,y); ctx.lineTo(W/2,y+11); ctx.lineTo(W/2-11,y); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function dateLine(ctx,D,y,alpha,size,ink){
  if(alpha<=0) return;
  var s=D.dateAr+(D.timeAr?(' · '+D.timeAr):'');
  textCenter(ctx,s,y,'400 '+(size||44)+'px "Amiri",serif',ink?'#4A2C0E':'#F3E8D2',alpha);
}
function hallLine(ctx,D,y,alpha,size,ink){
  if(alpha<=0) return;
  textCenter(ctx,D.hall,y,'400 '+(size||36)+'px "Amiri",serif',ink?'rgba(74,44,14,.88)':'rgba(238,224,198,.92)',alpha);
}
function textCenter(ctx,txt,y,font,fill,alpha,spacing){
  ctx.save(); ctx.globalAlpha=alpha==null?1:alpha; ctx.font=font; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle=fill;
  ctx.shadowColor='rgba(16,3,8,.90)'; ctx.shadowBlur=16; ctx.shadowOffsetY=3;
  if(spacing){
    var chars=txt.split(''), total=0, i;
    for(i=0;i<chars.length;i++) total+=ctx.measureText(chars[i]).width+spacing;
    var x=W/2-total/2;
    for(i=0;i<chars.length;i++){ var w=ctx.measureText(chars[i]).width;
      ctx.textAlign='left'; ctx.fillText(chars[i],x,y); x+=w+spacing; }
  } else ctx.fillText(txt,W/2,y);
  ctx.restore();
}
function blockPlan(ctx,D,o){
  var size=o.size||104;
  var fam='"Aref Ruqaa","Amiri",serif';
  var maxW=(o.maxW||W*0.80);
  var rows=[];
  function wrap(txt,font,mw){
    if(!txt) return [];
    var lim=mw||maxW;
    ctx.save(); ctx.font=font;
    var words=String(txt).split(' '), line='', out=[];
    for(var i=0;i<words.length;i++){
      var t=line?line+' '+words[i]:words[i];
      if(ctx.measureText(t).width>lim && line){ out.push(line); line=words[i]; } else line=t;
    }
    if(line) out.push(line);
    ctx.restore();
    return out;
  }
  function add(kind,txt,px,weight,mw){
    if(kind==='div'){ rows.push({kind:'div',h:px*1.7}); return; }
    if(kind==='names'){
      if(!D.groom && !D.bride) return;
      rows.push({kind:'names',px:px,h:px*1.6});
      return;
    }
    if(!txt) return;
    var font=(weight||'400')+' '+Math.round(px)+'px '+fam;
    var lines=wrap(txt,font,mw);
    if(!lines.length) return;
    rows.push({kind:kind,lines:lines,font:font,px:px,h:lines.length*px*1.62});
  }
  add('invite', D.invite, Math.max(40, size*0.46), '400', maxW*0.90);
  add('names', null, size);
  add('div', null, size*0.34);
  add('day', D.dayAr, size*0.33, '400');
  add('date', D.dateAr, size*0.38, '400');
  add('time', D.timeAr, size*0.33, '400');
  add('hall', D.hall, size*0.29, '400');
  return rows;
}
function blockColor(kind,ink){
  if(ink){
    if(kind==='verse') return '#33200A';
    if(kind==='invite') return '#3A2008';
    if(kind==='hall') return 'rgba(74,44,14,.78)';
    return 'rgba(74,44,14,.88)';
  }
  if(kind==='verse') return '#FBF0CE';
  if(kind==='invite') return 'rgba(253,247,231,.97)';
  if(kind==='hall') return 'rgba(240,226,198,.82)';
  return 'rgba(245,233,208,.94)';
}
function blockText(ctx,txt,y,font,fill,alpha,ink){
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.font=font; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle=fill;
  ctx.shadowColor=ink?'rgba(255,253,244,.95)':'rgba(14,3,6,.95)';
  ctx.shadowBlur=3.5; ctx.shadowOffsetY=1;
  ctx.fillText(txt,W/2,y);
  ctx.restore();
}
function block(ctx,D,y,p,o){
  if(p<=0) return;
  o=o||{};
  var ink=!!o.ink;
  if(!o.noVerse && D.verse) verseTop(ctx,D,o.verseY||H*.085,o.verseSize||36,eo(p*1.6),ink);
  var maxH=o.maxH||H*0.31;
  var rows=blockPlan(ctx,D,o);
  if(!rows.length) return;
  var total=0, i, guard=0;
  function sumRows(rs){ var t=0; for(var k=0;k<rs.length;k++) t+=rs[k].h; return t; }
  total=sumRows(rows);
  while(total>maxH && guard++<8){
    o=Object.assign({},o,{size:o.size*0.92});
    rows=blockPlan(ctx,D,o); total=sumRows(rows);
    if(!rows.length) return;
  }
  var cy=y-total/2;
  if(o.scrim!==false) scrim(ctx,W/2,y,W*.74,total*1.35,.62*eo(p*2.2));
  for(i=0;i<rows.length;i++){
    var r=rows[i];
    var a=eo((p-i*0.035)*1.9);
    if(a>0){
      if(r.kind==='div'){ divider(ctx,cy+r.h/2,a,o.dhalf||Math.min(230,W*.22),ink); }
      else if(r.kind==='names'){ names(ctx,D,cy+r.h/2,r.px,a,0,ink,o.namesW||0); }
      else {
        var invInk=!!(o.inviteInk&&r.kind==='invite');
        for(var li=0;li<r.lines.length;li++){
          var ly=cy+r.px*0.82+li*r.px*1.62;
          blockText(ctx,r.lines[li],ly,r.font,invInk?'#3A2008':blockColor(r.kind,ink),a,ink||invInk);
        }
      }
    }
    cy+=r.h;
  }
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
  if(!img||!img.complete||!img.naturalWidth) return null;
  if(img.__soft) return img.__soft;
  var c=document.createElement('canvas'); c.width=210; c.height=373;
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
function halfImg(img,side){
  if(!img||!img.complete||!img.naturalWidth) return null;
  if(img.__halves && img.__halves[side]) return img.__halves[side];
  var c=document.createElement('canvas'); c.width=W; c.height=H;
  var x=c.getContext('2d');
  x.save(); x.beginPath(); x.rect(side?W/2:0,0,W/2,H); x.clip();
  var s=Math.max(W/img.width,H/img.height);
  x.drawImage(img,(W-img.width*s)/2,(H-img.height*s)/2,img.width*s,img.height*s);
  x.restore();
  img.__halves=img.__halves||{}; img.__halves[side]=c; return c;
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
    else { var sc=softCopy(img); if(sc) coverDraw(ctx,sc,1); else coverDraw(ctx,img,1); }
    if(opt.sharpBottom){
      // جزء حاد في المقدمة بتلاشي متدرج (مفيش خط قطع)
      var sl=sharpSlice(img, opt.sharpBottom, opt.feather==null?.17:opt.feather);
      ctx.drawImage(sl,0,0,W,H);
    }
  }
  // تصحيح لون
  if(opt.warm){
    ctx.fillStyle=rg(ctx,W*.5,H*.30,20,W*.5,H*.30,W*.95,[[0,'rgba(255,222,170,'+opt.warm+')'],[.55,'rgba(240,180,110,'+(opt.warm*.45)+')'],[1,'rgba(240,180,110,0)']]);
    ctx.fillRect(0,0,W,H);
  }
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
function glassPanel(ctx,img,cx,cy,w,h,r,dark){
  // ظل خارجي ناعم
  softShadow(ctx,cx,cy+h*.06,w*.52,h*.60,.45);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx-w/2,cy-h/2,w,h,r); ctx.clip();
  if(img&&img.complete&&img.naturalWidth){ ctx.filter='blur(26px)'; coverDraw(ctx,img,1.10); ctx.filter='none'; }
  else { ctx.fillStyle='#241610'; ctx.fillRect(0,0,W,H); }
  ctx.fillStyle='rgba(14,8,4,'+(dark||.45)+')'; ctx.fillRect(0,0,W,H);
  ctx.fillStyle=g(ctx,0,cy-h/2,0,cy+h/2,[[0,'rgba(255,214,150,.16)'],[.5,'rgba(255,214,150,0)'],[1,'rgba(60,30,8,.30)']]);
  ctx.fillRect(0,0,W,H);
  // لمعة زجاج قطرية
  ctx.fillStyle=g(ctx,cx-w/2,cy-h/2,cx+w/2,cy+h/2,[[0,'rgba(255,255,255,.10)'],[.45,'rgba(255,255,255,0)'],[1,'rgba(255,255,255,.06)']]);
  ctx.fillRect(cx-w/2,cy-h/2,w,h);
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx-w/2,cy-h/2,w,h,r);
  ctx.strokeStyle='rgba(255,244,214,.30)'; ctx.lineWidth=2; ctx.stroke();
  ctx.strokeStyle=gold(ctx,cx-w/2,cy-h/2,cx+w/2,cy+h/2); ctx.lineWidth=5; ctx.stroke();
  ctx.strokeStyle='rgba(255,250,226,.5)'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.roundRect(cx-w/2+7,cy-h/2+7,w-14,h-14,Math.max(6,r-4)); ctx.stroke();
  ctx.strokeStyle='rgba(0,0,0,.35)'; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.roundRect(cx-w/2+10,cy-h/2+10,w-20,h-20,r-6); ctx.stroke();
  ctx.restore();
}
T.push({id:'rose', premium:true, name:'ورود بيضاء', loop:14, draw:function(ctx,t,D,A){
  var z=1.0+0.045*eo(t/14);
  ctx.save(); ctx.translate(W/2,H/2); ctx.scale(z,z); ctx.translate(-W/2,-H/2);
  photoBg(ctx,'bg/roses-table.jpg',{blur:false,tint:'rgba(28,16,8,.34)',top:'rgba(14,8,4,.55)',bottom:'rgba(14,8,4,.60)'});
  ctx.restore();
  // لوح زجاج مصنفر خلف النص
  glassPanel(ctx,photoImage('bg/roses-table.jpg'),W/2,H*.505,W*.82,H*.60,44,.50);
  // إطار ذهبي رفيع (خط مزدوج)
  var p=eo((t-0.3)/1.4);
  ctx.save(); ctx.globalAlpha=p;
  var m=78, fw=3;
  ctx.strokeStyle=gold(ctx,m,m,W-m,H-m); ctx.lineWidth=fw;
  ctx.strokeRect(m,m,W-m*2,H-m*2);
  ctx.strokeStyle='rgba(255,238,196,.35)'; ctx.lineWidth=1.2;
  ctx.strokeRect(m+16,m+16,W-(m+16)*2,H-(m+16)*2);
  ctx.restore();
  // النص مذهّب على الصورة مباشرة
  var tp=eo((t-0.6)/1.8);
  ctx.save(); ctx.globalAlpha=tp;
  ctx.translate(0,lerp(26,0,tp));
  block(ctx,D,H*.645,tp,{size:104,dhalf:240,dsize:42,hsize:34,scrim:false,ink:false,maxH:H*.30});
  ctx.restore();
  photoInset(ctx,A,W/2,H*.275,W*.40,W*.27,eo((t-2.2)/1.1),14);
  // لمعة بتعدي على النص
  var sw=eo((t-3.4)/2.2);
  if(sw>0&&sw<1){
    ctx.save(); ctx.globalCompositeOperation='screen'; ctx.globalAlpha=.30*Math.sin(sw*Math.PI);
    ctx.translate(lerp(-W*.7,W*.7,sw),0); ctx.rotate(-0.28);
    ctx.fillStyle=g(ctx,0,0,W*.34,0,[[0,'rgba(255,240,200,0)'],[.5,'rgba(255,248,220,.9)'],[1,'rgba(255,240,200,0)']]);
    ctx.fillRect(0,0,W*.34,H*1.6); ctx.restore();
  }
  dust(ctx,t,16,.16);
  vignette(ctx,.55); grain(ctx,.026);
}});

/* رخام وذهب — نص محفور على رخام حقيقي */
T.push({id:'marble', premium:true, name:'رخام وذهب', loop:14, draw:function(ctx,t,D,A){
  var z=1.0+0.04*eo(t/14);
  ctx.save(); ctx.translate(W/2,H/2); ctx.scale(z,z); ctx.translate(-W/2,-H/2);
  photoBg(ctx,'bg/marble-gold.jpg',{blur:false,tint:'rgba(50,34,14,.06)',top:'rgba(30,20,10,.18)',bottom:'rgba(30,20,10,.34)'});
  ctx.restore();
  glassPanel(ctx,photoImage('bg/marble-gold.jpg'),W/2,H*.505,W*.82,H*.60,44,.56);
  var p=eo((t-0.25)/1.2);
  // إطار محفور: خط غامق + خط فاتح تحته
  ctx.save(); ctx.globalAlpha=p;
  var m=92;
  ctx.strokeStyle='rgba(90,64,28,.45)'; ctx.lineWidth=4; ctx.strokeRect(m,m,W-m*2,H-m*2);
  ctx.strokeStyle='rgba(255,248,224,.55)'; ctx.lineWidth=1.6; ctx.strokeRect(m+5,m+5,W-(m+5)*2,H-(m+5)*2);
  ctx.strokeStyle=gold(ctx,m,m,W-m,H-m); ctx.lineWidth=2; ctx.strokeRect(m+22,m+22,W-(m+22)*2,H-(m+22)*2);
  ctx.restore();
  // النص محفور (ظل داخلي) ثم مذهّب
  var tp=eo((t-0.6)/1.9);
  ctx.save(); ctx.globalAlpha=tp*.55;
  ctx.translate(0,4);
  block(ctx,D,H*.645,tp,{size:104,dhalf:240,dsize:42,hsize:34,scrim:false,ink:true,maxH:H*.30});
  ctx.restore();
  ctx.save(); ctx.globalAlpha=tp;
  block(ctx,D,H*.645,tp,{size:104,dhalf:240,dsize:42,hsize:34,scrim:false,ink:false,maxH:H*.30});
  ctx.restore();
  photoInset(ctx,A,W/2,H*.275,W*.40,W*.27,eo((t-2.3)/1.1),14);
  var sw=eo((t-3.2)/2.4);
  if(sw>0&&sw<1){
    ctx.save(); ctx.globalCompositeOperation='screen'; ctx.globalAlpha=.34*Math.sin(sw*Math.PI);
    ctx.translate(lerp(-W*.8,W*.8,sw),0); ctx.rotate(-0.35);
    ctx.fillStyle=g(ctx,0,0,W*.3,0,[[0,'rgba(255,246,214,0)'],[.5,'rgba(255,250,228,.95)'],[1,'rgba(255,246,214,0)']]);
    ctx.fillRect(0,0,W*.3,H*1.7); ctx.restore();
  }
  dust(ctx,t,12,.12);
  vignette(ctx,.45); grain(ctx,.022);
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
  block(ctx,D,cy-chh*.06,eo((t-1.0)/1.8),{size:96,dhalf:Math.min(240,cw*.30),dsize:40,hsize:32,scrim:false,ink:true,namesW:cw*0.88});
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

/* 2) غروب البحر — خلفية فوتوغرافية */
T.push({id:'sea', premium:true, name:'غروب البحر', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/sea-sunset.jpg',{sharpBottom:.50,feather:.24,top:'rgba(26,10,16,.40)',bottom:'rgba(16,6,10,.66)'});
  var gp=eo((t-.3)/1.7);
  ctx.fillStyle=rg(ctx,W*.62,H*.40,20,W*.62,H*.40,W*.90,[[0,'rgba(255,214,150,'+(.28*gp)+')'],[1,'rgba(255,214,150,0)']]);
  ctx.fillRect(0,0,W,H);
  // خطان أبيض رفيعان
  var p1=eo((t-.5)/1.5), mm=W*.075;
  ctx.save(); ctx.globalAlpha=.50*p1; ctx.strokeStyle='rgba(255,252,245,.80)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(mm,H*.28); ctx.lineTo(mm,H*.72); ctx.moveTo(W-mm,H*.28); ctx.lineTo(W-mm,H*.72); ctx.stroke();
  ctx.restore();
  photoInset(ctx,A,W/2,H*.245,W*.32,W*.32,eo((t-1.5)/1.2),W*.16);
  block(ctx,D,H*.625,eo((t-.9)/1.8),{size:112,dhalf:260,dsize:44,hsize:34,scrim:true,ink:false,maxH:H*.38});
  dust(ctx,t,10,.10); vignette(ctx,.46); grain(ctx,.024);
}});

/* 4) قاعة النجفة — خلفية فوتوغرافية */
T.push({id:'chandelier', premium:true, name:'قاعة النجفة', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/hall-empty.jpg',{warm:.16,top:'rgba(12,6,4,.46)',bottom:'rgba(10,4,2,.78)'});
  var gp=eo((t-.3)/1.8), e=lerp(0,1,gp), m=lerp(W*.015,W*.072,e);
  ctx.save(); ctx.globalAlpha=gp;
  ctx.strokeStyle='rgba(28,16,4,.55)'; ctx.lineWidth=9; ctx.strokeRect(m,m,W-2*m,H-2*m);
  ctx.strokeStyle=goldVivid(ctx,m,m,W-m,H-m); ctx.lineWidth=4; ctx.strokeRect(m,m,W-2*m,H-2*m);
  ctx.strokeStyle='rgba(255,253,240,.60)'; ctx.lineWidth=1.3; ctx.strokeRect(m+8,m+8,W-2*m-16,H-2*m-16);
  ctx.restore();
  photoInset(ctx,A,W/2,H*.345,W*.44,W*.48,eo((t-1.2)/1.2),10);
  block(ctx,D,H*.665,eo((t-.8)/1.8),{size:118,dhalf:280,dsize:46,hsize:34,scrim:true,ink:false,maxH:H*.38});
  dust(ctx,t,18,.16); vignette(ctx,.50); grain(ctx,.026);
}});

T.push({id:'env', premium:true, name:'ظرف بختم شمع', loop:15, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/velvet-red.jpg',{warm:.22,tint:'rgba(46,8,16,.26)',top:'rgba(10,2,6,.50)',bottom:'rgba(10,2,6,.42)'});
  var cx=W/2, cy=H*.66, cw=W*.78, chh=H*.25;
  var crack=eo((t-1.90)/0.60), flap=eo((t-2.70)/1.15), up=eo((t-3.95)/1.70);
  function deckle(cx2,cy2,w,h){
    ctx.beginPath(); var steps=26,i,a2;
    for(i=0;i<=steps;i++){ a2=i/steps; var x=cx2-w/2+w*a2, wob=Math.sin(a2*22)*3+Math.sin(a2*7+1)*4;
      if(i===0) ctx.moveTo(x,cy2-h/2+wob); else ctx.lineTo(x,cy2-h/2+wob); }
    for(i=0;i<=steps;i++){ a2=i/steps; ctx.lineTo(cx2+w/2+Math.sin(a2*18+2)*3, cy2-h/2+h*a2); }
    for(i=steps;i>=0;i--){ a2=i/steps; ctx.lineTo(cx2+w/2-w*a2, cy2+h/2+Math.sin(a2*20+3)*3); }
    for(i=0;i<=steps;i++){ a2=i/steps; ctx.lineTo(cx2-w/2+Math.sin(a2*16+4)*3, cy2+h/2-h*a2); }
    ctx.closePath();
  }
  var kw=cw*.84, kh=H*.40;
  // الكارت جوه الظرف
  if(up>0){
    var kyy=cy-kh*.70+(1-up)*kh*.74;
    ctx.save();
    dualShadow(ctx,cx,kyy+kh*.5,kw*.46,kh*.16,.45);
    ctx.fillStyle=g(ctx,cx-kw/2,kyy-kh/2,cx+kw/2,kyy+kh/2,[[0,'#FFFDF7'],[.55,'#F8F1E2'],[1,'#E6D8BC']]);
    deckle(cx,kyy,kw,kh); ctx.fill();
    ctx.save(); deckle(cx,kyy,kw,kh); ctx.clip();
    paperTex(ctx,cx-kw/2,kyy-kh/2,kw,kh,.8);
    var ig=ctx.createRadialGradient(cx,kyy,kh*.18,cx,kyy,kw*.62);
    ig.addColorStop(0,'rgba(120,90,50,0)'); ig.addColorStop(1,'rgba(110,80,40,.26)');
    ctx.fillStyle=ig; ctx.fillRect(cx-kw/2,kyy-kh/2,kw,kh);
    ctx.restore();
    ctx.strokeStyle='rgba(150,120,70,.55)'; ctx.lineWidth=1.8; deckle(cx,kyy,kw,kh); ctx.stroke();
    photoInset(ctx,A,cx,kyy-kh*.31,kw*.42,kw*.27,eo((t-5.2)/1.0)*up,12)
    block(ctx,D,kyy+kh*.085,eo((t-4.5)/1.6),{size:78,dhalf:170,dsize:32,hsize:26,scrim:false,ink:true,maxH:kh*.40,maxW:kw*0.72})
    ctx.restore();
  }
  // ظل الظرف على المخمل
  dualShadow(ctx,cx,cy+chh*.55,cw*.54,chh*.24,.55);
  // جسم الظرف
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx-cw/2,cy,cw,chh,10);
  ctx.fillStyle=g(ctx,cx-cw/2,cy,cx+cw/2,cy+chh,[[0,'#FFF8E8'],[.30,'#F1E3C4'],[.72,'#DFCAA0'],[1,'#BFA276']]);
  ctx.fill();
  ctx.save(); ctx.clip();
  paperTex(ctx,cx-cw/2,cy,cw,chh,.85);
  // جلد الجناب (العمق)
  ctx.fillStyle=g(ctx,cx-cw/2,0,cx,0,[[0,'rgba(90,60,20,.34)'],[.16,'rgba(90,60,20,0)'],[1,'rgba(90,60,20,0)']]);
  ctx.fillRect(cx-cw/2,cy,cw*.16,chh);
  ctx.fillStyle=g(ctx,cx,0,cx+cw/2,0,[[0,'rgba(90,60,20,0)'],[.84,'rgba(90,60,20,0)'],[1,'rgba(90,60,20,.34)']]);
  ctx.fillRect(cx+cw*.34,cy,cw*.16,chh);
  ctx.fillStyle=g(ctx,0,cy,0,cy+chh,[[0,'rgba(255,255,255,.30)'],[.4,'rgba(255,255,255,0)'],[1,'rgba(80,52,16,.30)']]);
  ctx.fillRect(cx-cw/2,cy,cw,chh);
  ctx.restore();
  ctx.strokeStyle='rgba(140,106,47,.55)'; ctx.lineWidth=2.4; ctx.stroke();
  // خطوط الطي
  ctx.save(); ctx.globalAlpha=.55; ctx.strokeStyle='rgba(150,118,64,.7)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(cx-cw/2,cy+chh*.06); ctx.lineTo(cx,cy+chh*.52); ctx.lineTo(cx+cw/2,cy+chh*.06); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx-cw/2,cy+chh); ctx.lineTo(cx-cw*.16,cy+chh*.46); ctx.moveTo(cx+cw/2,cy+chh); ctx.lineTo(cx+cw*.16,cy+chh*.46); ctx.stroke();
  ctx.restore();
  ctx.restore();
  // السديلة (بتتقلب لفوق)
  var fh=chh*.62;
  var apexY=lerp(cy+chh*.46, cy-fh, flap);
  var halfW=lerp(cw/2, cw*.46, flap);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx-cw/2,cy); ctx.lineTo(cx+cw/2,cy);
  ctx.lineTo(cx+halfW, cy+(apexY-cy)*.98); ctx.lineTo(cx,apexY); ctx.lineTo(cx-halfW, cy+(apexY-cy)*.98);
  ctx.closePath();
  ctx.fillStyle=g(ctx,cx-cw/2,cy-fh,cx+cw/2,cy+chh*.4,[[0,'#FFFCF0'],[.42,'#F3E5C6'],[1,'#D3B98D']]);
  ctx.fill();
  ctx.save(); ctx.clip(); paperTex(ctx,cx-cw/2,cy-fh,cw,fh+chh*.5,.9);
  var sg2=g(ctx,0,cy-fh,0,cy+chh*.4,[[0,'rgba(255,255,255,.34)'],[1,'rgba(96,66,24,.30)']]);
  ctx.fillStyle=sg2; ctx.fillRect(cx-cw/2,cy-fh,cw,fh+chh*.5);
  ctx.restore();
  ctx.strokeStyle='rgba(140,106,47,.6)'; ctx.lineWidth=2.2; ctx.stroke();
  // ظل السديلة على الجسم
  if(flap<.95){
    ctx.globalAlpha=(1-flap)*.5;
    ctx.fillStyle=g(ctx,0,cy,0,cy+chh*.5,[[0,'rgba(80,52,16,.45)'],[1,'rgba(80,52,16,0)']]);
    ctx.beginPath(); ctx.moveTo(cx-cw/2,cy); ctx.lineTo(cx,cy+chh*.46); ctx.lineTo(cx+cw/2,cy); ctx.lineTo(cx+cw/2,cy+chh*.3); ctx.lineTo(cx,cy+chh*.7); ctx.lineTo(cx-cw/2,cy+chh*.3); ctx.closePath(); ctx.fill();
    ctx.globalAlpha=1;
  }
  ctx.restore();
  // الختم الشمعي
  var sx=cx, sy=cy+chh*.10, sr=62;
  if(crack<1){
    ctx.save(); ctx.globalAlpha=1-crack;
    dualShadow(ctx,sx,sy,sr*.9,sr*.4,.5);
    ctx.fillStyle=rg(ctx,sx-sr*.35,sy-sr*.45,4,sx,sy,sr,[[0,'#E08494'],[.35,'#A93248'],[1,'#3E0B16']]);
    ctx.beginPath();
    for(var i=0;i<11;i++){ var ang=i*TAU/11, rr=sr*(.92+.1*Math.sin(i*2.7));
      if(i===0) ctx.moveTo(sx+Math.cos(ang)*rr,sy+Math.sin(ang)*rr); else ctx.lineTo(sx+Math.cos(ang)*rr,sy+Math.sin(ang)*rr); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(255,206,206,.5)'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(sx,sy,sr*.56,0,TAU); ctx.stroke();
    ctx.fillStyle=rg(ctx,sx-sr*.4,sy-sr*.5,2,sx-sr*.4,sy-sr*.5,sr,[[0,'rgba(255,255,255,.6)'],[1,'rgba(255,255,255,0)']]);
    ctx.beginPath(); ctx.arc(sx,sy,sr*.92,0,TAU); ctx.fill();
    ctx.restore();
  } else {
    ctx.save(); ctx.globalAlpha=Math.max(0,1-(crack-.6)/.4);
    [[-1,-1],[1,1]].forEach(function(d){
      var off=crack*74;
      ctx.save(); ctx.translate(sx+d[0]*off*.8,sy+d[1]*off*.7); ctx.rotate(d[0]*crack*.7);
      ctx.fillStyle=rg(ctx,-sr*.3,-sr*.3,4,0,0,sr,[[0,'#CE6779'],[.6,'#8E2A3C'],[1,'#4A0F1B']]);
      ctx.beginPath(); ctx.moveTo(-sr*.9,-sr*.2); ctx.lineTo(0,-sr*.9); ctx.lineTo(sr*.2,0);
      ctx.lineTo(0,sr*.9); ctx.lineTo(-sr*.9,sr*.3); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }
  dust(ctx,t,14,.16);
  vignette(ctx,.5); grain(ctx,.03);
}});

/* 6) باب قصر ذهبي — البابين بيتفتحوا على قاعة حقيقية */
T.push({id:'gate', premium:true, name:'باب قصر ذهبي', loop:15, draw:function(ctx,t,D,A){
  var img=photoImage('bg/palace-gold-gate.jpg');
  // القاعة اللي ورا الباب
  photoBg(ctx,'bg/hall-chandelier.jpg',{warm:.35,tint:'rgba(70,24,10,.22)',top:'rgba(12,4,6,.30)',bottom:'rgba(12,4,6,.60)'});
  var open=eo((t-1.1)/2.6), glow=eo((t-1.0)/1.8);
  ctx.fillStyle=rg(ctx,W/2,H*.42,10,W/2,H*.42,W*.72,[[0,'rgba(255,238,190,'+(.85*glow)+')'],[.5,'rgba(250,190,100,'+(.45*glow)+')'],[1,'rgba(250,190,100,0)']]);
  ctx.fillRect(0,0,W,H);
  if(img.complete&&img.naturalWidth){
    [0,1].forEach(function(side){
      var h=halfImg(img,side); if(!h) return;
      var shift=open*W*.215;
      ctx.save();
      var ax=side?W:0;
      ctx.translate(ax+(side?shift:-shift),0);
      ctx.scale(1-open*.16,1);
      ctx.translate(-ax,0);
      ctx.drawImage(h,0,0);
      // سماكة الباب: ظل + حد مذهّب عند الحرف الداخلي
      var x0 = side? W/2-190 : W/2;
      ctx.fillStyle = side
        ? g(ctx,W/2-190,0,W/2,0,[[0,'rgba(0,0,0,0)'],[.55,'rgba(0,0,0,.35)'],[1,'rgba(0,0,0,.78)']])
        : g(ctx,W/2,0,W/2+190,0,[[0,'rgba(0,0,0,.78)'],[.45,'rgba(0,0,0,.35)'],[1,'rgba(0,0,0,0)']]);
      ctx.fillRect(x0,0,190,H);
      ctx.strokeStyle='rgba(255,228,160,'+(.55*open)+')'; ctx.lineWidth=6;
      ctx.beginPath(); ctx.moveTo(side?W/2-4:W/2+4,0); ctx.lineTo(side?W/2-4:W/2+4,H); ctx.stroke();
      ctx.restore();
    });
  }
  // الدعوة
  var iw=W*.56, ih=H*.34, ix=W/2;
  var fall=eo((t-2.3)/1.9);
  var iy=lerp(H*.10,H*.45,fall)+Math.sin(t*2.2)*2*(1-fall);
  if(fall>0){
    ctx.save();
    dualShadow(ctx,ix,iy+ih*.5,iw*.44,ih*.20,.5);
    function banner(){
      ctx.beginPath();
      ctx.moveTo(ix-iw/2,iy+ih/2);
      ctx.lineTo(ix-iw/2,iy-ih*.28);
      ctx.quadraticCurveTo(ix,iy-ih*.80,ix+iw/2,iy-ih*.28);
      ctx.lineTo(ix+iw/2,iy+ih/2);
      for(var k=6;k>=0;k--){ var xx=ix-iw/2+iw*k/6; ctx.lineTo(xx,iy+ih/2+(k%2?-ih*.05:ih*.02)); }
      ctx.closePath();
    }
    ctx.fillStyle=g(ctx,ix-iw/2,iy-ih/2,ix+iw/2,iy+ih/2,[[0,'#FFFDF6'],[.45,'#F8EFDB'],[1,'#E5D3AE']]);
    banner(); ctx.fill();
    ctx.save(); banner(); ctx.clip();
    paperTex(ctx,ix-iw/2,iy-ih/2,iw,ih,.75);
    var ig=ctx.createRadialGradient(ix,iy,ih*.2,ix,iy,iw*.62);
    ig.addColorStop(0,'rgba(120,90,50,0)'); ig.addColorStop(1,'rgba(110,80,40,.24)');
    ctx.fillStyle=ig; ctx.fillRect(ix-iw/2,iy-ih/2,iw,ih);
    ctx.restore();
    ctx.strokeStyle='rgba(120,88,40,.6)'; ctx.lineWidth=8; banner(); ctx.stroke();
    ctx.strokeStyle=gold(ctx,ix-iw/2,iy,ix+iw/2,iy); ctx.lineWidth=5; banner(); ctx.stroke();
    photoInset(ctx,A,ix,iy-ih*.34,iw*.40,iw*.26,eo((t-3.1)/1.0)*fall,12);
    block(ctx,D,iy+ih*.03,eo((t-2.8)/1.6),{size:80,dhalf:170,dsize:32,hsize:26,scrim:false,ink:true,maxH:ih*.52,maxW:iw*0.80});
    ctx.restore();
  }
  dust(ctx,t,22,.2);
  vignette(ctx,.5); grain(ctx,.03);
}});

/* 7) لفافة على حرير */
T.push({id:'scroll', premium:true, name:'لفافة', loop:14, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/silk-cream.jpg',{warm:.30,tint:'rgba(60,34,10,.16)',top:'rgba(24,14,6,.42)',bottom:'rgba(24,14,6,.50)'});
  var cx=W/2, top=H*.16, w=W*.66;
  var unroll=eio((t-0.6)/3.0);
  var ph=H*.50*unroll, bottom=top+ph;
  dualShadow(ctx,cx,bottom+34,w*.5,34,.45);
  if(ph>4){
    ctx.save();
    ctx.beginPath(); ctx.rect(cx-w/2,top,w,ph); ctx.clip();
    ctx.fillStyle=g(ctx,cx-w/2,0,cx+w/2,0,[[0,'#E4D0A8'],[.12,'#F8EEDA'],[.5,'#FFFCF2'],[.88,'#F3E6CA'],[1,'#DCC69C']]);
    ctx.fillRect(cx-w/2,top,w,H);
    paperTex(ctx,cx-w/2,top,w,H,.85);
    // عروق
    ctx.strokeStyle='rgba(170,140,90,.13)'; ctx.lineWidth=1.5;
    for(var i=0;i<20;i++){ var yy=top+i*44;
      ctx.beginPath(); ctx.moveTo(cx-w/2,yy);
      ctx.bezierCurveTo(cx-w*.2,yy+6,cx+w*.2,yy-6,cx+w/2,yy); ctx.stroke(); }
    // ظل داخلي عند الجناب
    var sg=g(ctx,cx-w/2,0,cx+w/2,0,[[0,'rgba(90,60,25,.30)'],[.10,'rgba(90,60,25,0)'],[.90,'rgba(90,60,25,0)'],[1,'rgba(90,60,25,.30)']]);
    ctx.fillStyle=sg; ctx.fillRect(cx-w/2,top,w,ph);
    ctx.restore();
  }
  // إطار ذهبي مزدوج جوه الورق
  if(ph>40){
    ctx.save(); ctx.globalAlpha=Math.min(1,ph/(H*.12));
    ctx.strokeStyle=gold(ctx,cx-w/2,top,cx+w/2,top+ph); ctx.lineWidth=4;
    ctx.strokeRect(cx-w/2+26,top+26,w-52,Math.max(4,ph-52));
    ctx.strokeStyle='rgba(150,116,58,.45)'; ctx.lineWidth=1.5;
    ctx.strokeRect(cx-w/2+38,top+38,w-76,Math.max(4,ph-76));
    ctx.restore();
  }
  var tp=eo((t-1.0)/2.2);
  ctx.save();
  ctx.beginPath(); ctx.rect(cx-w/2,top,w,Math.max(0,ph-30)); ctx.clip();
  block(ctx,D,top+H*.115,tp,{size:96,dhalf:190,dsize:36,hsize:30,scrim:false,ink:true,maxW:w*0.84,maxH:H*.24});
  ctx.restore();
  photoInset(ctx,A,cx,top+H*.335,w*.30,w*.22,eo((t-2.6)/1.0),10);
  function rod(y,alpha){
    ctx.save(); ctx.globalAlpha=alpha;
    dualShadow(ctx,cx,y+10,w*.56,16,.35);
    ctx.fillStyle=g(ctx,cx-w*.6,y-17,cx+w*.6,y+17,[[0,'#4A3210'],[.15,'#C9A45C'],[.32,'#FFF6DC'],[.5,'#A8823C'],[.68,'#F3E0AE'],[.85,'#6E4E1C'],[1,'#EBD39A']]);
    ctx.beginPath(); ctx.roundRect(cx-w*.60,y-17,w*1.20,34,17); ctx.fill();
    ctx.fillStyle=gold(ctx,cx-w*.66,y-10,cx+w*.66,y+10);
    ctx.beginPath(); ctx.arc(cx-w*.62,y,20,0,TAU); ctx.arc(cx+w*.62,y,20,0,TAU); ctx.fill();
    ctx.restore();
  }
  if(ph>20){
    ctx.fillStyle=g(ctx,0,bottom-70,0,bottom,[[0,'rgba(90,62,24,0)'],[1,'rgba(90,62,24,.34)']]);
    ctx.fillRect(cx-w/2,bottom-70,w,70);
  }
  rod(top,eo((t-0.2)/0.5));
  rod(bottom,eo((t-0.4)/0.6));
  dust(ctx,t,16,.16);
  vignette(ctx,.45); grain(ctx,.028);
}});

/* الإطار المزخرف — إطار كريمي/ذهبي بنافذة صور متغيرة */
function goldColumn(ctx,x,y0,y1,w,noBase,vivid){
  var st = vivid
    ? [[0,'#2A1A04'],[.16,'#B57F26'],[.32,'#FFFCF0'],[.48,'#7E5514'],[.64,'#F2DC9E'],[.82,'#4A310C'],[1,'#E4C98C']]
    : [[0,'#6B4C1C'],[.22,'#E7CE96'],[.42,'#FFF8E4'],[.62,'#B08A42'],[.84,'#F3E0AE'],[1,'#5C4014']];
  var stCap = vivid
    ? [[0,'#2A1A04'],[.26,'#E7C87F'],[.46,'#FFFCF0'],[.66,'#B0801F'],[1,'#3A2606']]
    : [[0,'#5C4014'],[.3,'#F3E0AE'],[.5,'#FFF8E4'],[.7,'#C9A45C'],[1,'#5C4014']];
  var gf = vivid?goldVivid:gold;
  ctx.save();
  ctx.fillStyle=g(ctx,x-w/2,y0,x+w/2,y0,st);
  ctx.fillRect(x-w/2,y0,w,y1-y0);
  for(var i=0;i<4;i++){
    var xx=x-w/2+w*(i+0.5)/4;
    ctx.fillStyle=g(ctx,xx-6,y0,xx+6,y0,[[0,'rgba(90,62,20,0)'],[.5,(vivid?'rgba(46,28,6,.42)':'rgba(90,62,20,.30)')],[1,'rgba(90,62,20,0)']]);
    ctx.fillRect(xx-6,y0,12,y1-y0);
  }
  if(noBase){
    ctx.fillStyle=g(ctx,0,y1-160,0,y1,[[0,'rgba(246,236,214,0)'],[1,'rgba(246,236,214,1)']]);
    ctx.fillRect(x-w*1.1,y1-160,w*2.2,160);
  } else [y0,y1].forEach(function(yy,idx){
    var hh=idx?26:34, dy=idx?0:-34;
    ctx.fillStyle=g(ctx,x-w*.95,yy+dy,x+w*.95,yy+dy,stCap);
    ctx.beginPath(); ctx.roundRect(x-w*.95,yy+dy,w*1.9,hh,6); ctx.fill();
    ctx.strokeStyle=vivid?'rgba(42,26,4,.65)':'rgba(90,62,20,.45)'; ctx.lineWidth=2; ctx.stroke();
  });
  ctx.fillStyle=gf(ctx,x-w/2,y0,x+w/2,y1);
  for(var j=1;j<4;j++){ ctx.beginPath(); ctx.arc(x,y0+(y1-y0)*j/4,w*.42,0,TAU); ctx.fill(); }
  ctx.restore();
}
function cornerArt(ctx,cx,cy,size,sx,sy,alpha){
  ctx.save();
  ctx.translate(cx,cy); ctx.scale(sx,sy); ctx.globalAlpha=alpha;
  var G=ctx.createLinearGradient(0,0,size,size);
  G.addColorStop(0,'#FFFDF2'); G.addColorStop(.22,'#D9AE4F'); G.addColorStop(.48,'#6B4713'); G.addColorStop(.70,'#E8CE8A'); G.addColorStop(1,'#8A5F1C');
  ctx.strokeStyle=G; ctx.fillStyle=G; ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.lineWidth=size*0.041;
  ctx.beginPath(); ctx.moveTo(0,0);
  ctx.bezierCurveTo(size*.46,size*.05,size*.64,size*.28,size*.88,size*.50); ctx.stroke();
  ctx.lineWidth=size*0.029;
  ctx.beginPath(); ctx.moveTo(size*.15,size*.01);
  ctx.bezierCurveTo(size*.30,size*.20,size*.31,size*.42,size*.46,size*.62); ctx.stroke();
  function leaf(x,y,len,ang,wd){
    ctx.save(); ctx.translate(x,y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(0,0);
    ctx.bezierCurveTo(len*.35,-wd,len*.85,-wd*.75,len,0);
    ctx.bezierCurveTo(len*.85,wd*.75,len*.35,wd,0,0);
    ctx.stroke();
    ctx.lineWidth=size*0.016; ctx.beginPath(); ctx.moveTo(len*.06,0); ctx.lineTo(len*.90,0); ctx.stroke();
    ctx.lineWidth=size*0.029; ctx.restore();
  }
  leaf(size*.34,size*.09,size*.25,-0.30,size*.048);
  leaf(size*.54,size*.25,size*.29, 0.34,size*.054);
  leaf(size*.28,size*.33,size*.22, 1.15,size*.042);
  leaf(size*.67,size*.43,size*.25,-0.12,size*.048);
  leaf(size*.19,size*.19,size*.19,-0.85,size*.038);
  ctx.lineWidth=size*0.022;
  ctx.beginPath(); ctx.arc(size*.115,size*.115,size*.095,Math.PI*1.05,Math.PI*2.95); ctx.stroke();
  [[size*.80,size*.60,size*.019],[size*.45,size*.75,size*.015],[size*.09,size*.42,size*.013]].forEach(function(p){
    ctx.beginPath(); ctx.arc(p[0],p[1],p[2],0,TAU); ctx.fill();
  });
  ctx.restore();
}
function blendFlower(ctx,img,cx,cy,size,alpha,rot){
  if(!img||!img.complete||!img.naturalWidth) return;
  var k='fl'+size+'_'+(img.src||'').slice(-18);
  var c=_flcache[k];
  if(!c){
    c=document.createElement('canvas'); c.width=c.height=size;
    var x=c.getContext('2d');
    var sc=Math.max(size/img.width,size/img.height);
    x.drawImage(img,(size-img.width*sc)/2,(size-img.height*sc)/2,img.width*sc,img.height*sc);
    x.globalCompositeOperation='destination-in';
    var G=x.createRadialGradient(size/2,size/2,size*.26,size/2,size/2,size*.50);
    G.addColorStop(0,'rgba(0,0,0,1)'); G.addColorStop(.55,'rgba(0,0,0,1)'); G.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=G; x.fillRect(0,0,size,size);
    _flcache[k]=c;
  }
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.translate(cx,cy); if(rot) ctx.rotate(rot);
  ctx.globalCompositeOperation='multiply';
  ctx.drawImage(c,-size/2,-size/2,size,size);
  ctx.restore();
}
var _flcache={};
function verseTop(ctx,D,y,size,alpha,ink){
  if(!D.verse||alpha<=0) return;
  var fam='"Aref Ruqaa","Amiri",serif';
  var maxW=W*0.74, font='700 '+Math.round(size)+'px '+fam;
  ctx.save(); ctx.font=font;
  var words=String(D.verse).split(' '), line='', lines=[];
  for(var i=0;i<words.length;i++){
    var t=line?line+' '+words[i]:words[i];
    if(ctx.measureText(t).width>maxW && line){ lines.push(line); line=words[i]; } else line=t;
  }
  if(line) lines.push(line);
  var lh=size*2.05;
  var topEdge=y-(lines.length-1)*lh/2-size*0.62;
  if(topEdge<H*0.030) y+=(H*0.030-topEdge);
  var bandH=lines.length*lh+size*1.1;
  if(!ink){
    ctx.globalAlpha=alpha;
    ctx.fillStyle=g(ctx,0,y-bandH/2,0,y+bandH/2,[[0,'rgba(12,6,3,0)'],[.30,'rgba(12,6,3,.42)'],[.70,'rgba(12,6,3,.42)'],[1,'rgba(12,6,3,0)']]);
    ctx.fillRect(0,y-bandH/2,W,bandH);
  }
  ctx.globalAlpha=alpha; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle=ink?'#33200A':'#FBF0CE';
  ctx.shadowColor=ink?'rgba(255,253,244,.95)':'rgba(14,3,6,.95)';
  ctx.shadowBlur=3.5; ctx.shadowOffsetY=1;
  for(var k=0;k<lines.length;k++) ctx.fillText(lines[k],W/2,y+k*lh);
  ctx.restore();
}
var FRAME_DEMO=['demo/couple-main.jpg'];
T.push({id:'frame', premium:true, name:'الإطار المزخرف', loop:20, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/silk-cream.jpg',{warm:.28,tint:'rgba(120,96,54,.10)',top:'rgba(60,40,18,.20)',bottom:'rgba(60,40,18,.26)'});
  // كريمي متدرّج: فاتح في النص، أغمق ناحية الحواف
  ctx.fillStyle=rg(ctx,W/2,H*.46,H*.10,W/2,H*.46,H*.98,[[0,'rgba(255,251,238,.46)'],[.42,'rgba(255,246,226,.20)'],[.74,'rgba(150,114,60,.12)'],[1,'rgba(88,62,26,.30)']]);
  ctx.fillRect(0,0,W,H);

  var m=74, archY=H*.235;
  var wx=m+86, wy=archY+88, ww=W-(wx*2), wh=H*.28;
  function winPath(){
    ctx.beginPath();
    ctx.moveTo(wx,wy+wh); ctx.lineTo(wx,wy+ww/2);
    ctx.arc(wx+ww/2,wy+ww/2,ww/2,Math.PI,0);
    ctx.lineTo(wx+ww,wy+wh); ctx.closePath();
  }
  // ===== محتوى النافذة: صورة واحدة ثابتة =====
  var list=(A&&A.list&&A.list.length)?A.list:null;
  var it = list ? list[0] : {type:'image',el:photoImage(FRAME_DEMO[0])};
  var el=it.el, ok=(it.type==='video')?(el.readyState>=2):(el.complete&&el.naturalWidth);
  var fp=eo((t-0.25)/0.9);
  ctx.save(); winPath(); ctx.clip();
  ctx.fillStyle='#1A0F08'; ctx.fillRect(wx,wy,ww,wh);
  if(ok){
    ctx.save(); ctx.globalAlpha=fp;
    var iw=el.videoWidth||el.naturalWidth, ih=el.videoHeight||el.naturalHeight;
    var sc=Math.max(ww/iw,wh/ih);
    var ox=wx+ww/2-iw*sc/2;
    var py=(typeof D.posY==='number')?D.posY:0;
    var oy=wy+(wh-ih*sc)*py;
    ctx.drawImage(el,ox,oy,iw*sc,ih*sc);
    ctx.restore();
  }
  // ظل داخلي على الحرف
  var ish=30;
  ctx.fillStyle=g(ctx,wx,wy,wx,wy+ish,[[0,'rgba(0,0,0,.50)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(wx,wy,ww,ish);
  ctx.fillStyle=g(ctx,wx,wy+wh,wx,wy+wh-ish,[[0,'rgba(0,0,0,.50)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(wx,wy+wh-ish,ww,ish);
  ctx.fillStyle=g(ctx,wx,wy,wx+ish,wy,[[0,'rgba(0,0,0,.45)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(wx,wy,ish,wh);
  ctx.fillStyle=g(ctx,wx+ww,wy,wx+ww-ish,wy,[[0,'rgba(0,0,0,.45)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(wx+ww-ish,wy,ish,wh);
  // ظل داخلي
  ctx.fillStyle=rg(ctx,wx+ww/2,wy+wh/2,ww*.30,wx+ww/2,wy+wh/2,ww*.78,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.34)']]);
  ctx.fillRect(wx,wy,ww,wh);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle='rgba(46,28,4,.55)'; ctx.lineWidth=12; winPath(); ctx.stroke();
  ctx.strokeStyle=goldVivid(ctx,wx,wy,wx+ww,wy+wh); ctx.lineWidth=7; winPath(); ctx.stroke();
  ctx.strokeStyle='rgba(255,253,240,.85)'; ctx.lineWidth=1.8; winPath(); ctx.stroke(); ctx.restore();

  // ===== الإطار =====
  var colW=44;
  goldColumn(ctx,m+40,archY+30,H-m-34,colW,false,true);
  goldColumn(ctx,W-m-40,archY+30,H-m-34,colW,false,true);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(m+18,archY+40); ctx.lineTo(m+18,archY+10);
  ctx.arc(W/2,archY+10,(W-m*2-36)/2,Math.PI,0);
  ctx.lineTo(W-m-18,archY+40);
  ctx.strokeStyle='rgba(48,30,6,.50)'; ctx.lineWidth=24; ctx.stroke();
  ctx.strokeStyle=goldVivid(ctx,0,archY-120,W,archY+40); ctx.lineWidth=18; ctx.stroke();
  ctx.strokeStyle='rgba(255,253,240,.85)'; ctx.lineWidth=2.6; ctx.stroke();
  ctx.restore();


  // ===== ورد حقيقي بالـ multiply =====
  var rp=eo((t-0.35)/1.5);
  var cs=214;
  cornerArt(ctx,m+8,m+8,cs,1,1,rp);
  cornerArt(ctx,W-m-8,m+8,cs,-1,1,rp);
  cornerArt(ctx,m+8,H-m-8,cs,1,-1,rp);
  cornerArt(ctx,W-m-8,H-m-8,cs,-1,-1,rp);
  // ===== الأسماء والتاريخ تحت النافذة =====
  // ===== النص الموحّد تحت النافذة =====
  var topY=wy+wh+58, botY=H-m-64;
  block(ctx,D,(topY+botY)/2,eo((t-0.85)/1.8),{size:126,dhalf:160,scrim:false,ink:true,maxW:W*0.82,maxH:(botY-topY-6),verseY:H*.132,verseSize:42});
  dust(ctx,t,12,.12);
  vignette(ctx,.45); grain(ctx,.022);
}});

/* 1ب) ورود مرسومة (كلاسيك) */
T.push({hidden:true,id:'rose_drawn', name:'ورود (كلاسيك)', loop:14, draw:function(ctx,t,D,A){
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

/* 2) غروب البحر — خلفية فوتوغرافية */
T.push({hidden:true,id:'sea', premium:true, name:'غروب البحر', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/sea-sunset.jpg',{sharpBottom:.50,feather:.24,top:'rgba(26,10,16,.40)',bottom:'rgba(16,6,10,.66)'});
  var gp=eo((t-.3)/1.7);
  ctx.fillStyle=rg(ctx,W*.62,H*.40,20,W*.62,H*.40,W*.90,[[0,'rgba(255,214,150,'+(.28*gp)+')'],[1,'rgba(255,214,150,0)']]);
  ctx.fillRect(0,0,W,H);
  // خطان أبيض رفيعان
  var p1=eo((t-.5)/1.5), mm=W*.075;
  ctx.save(); ctx.globalAlpha=.50*p1; ctx.strokeStyle='rgba(255,252,245,.80)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(mm,H*.28); ctx.lineTo(mm,H*.72); ctx.moveTo(W-mm,H*.28); ctx.lineTo(W-mm,H*.72); ctx.stroke();
  ctx.restore();
  photoInset(ctx,A,W/2,H*.245,W*.32,W*.32,eo((t-1.5)/1.2),W*.16);
  block(ctx,D,H*.625,eo((t-.9)/1.8),{size:112,dhalf:260,dsize:44,hsize:34,scrim:true,ink:false});
  dust(ctx,t,10,.10); vignette(ctx,.46); grain(ctx,.024);
}});

/* 4) قاعة النجفة — خلفية فوتوغرافية */
T.push({hidden:true,id:'chandelier', premium:true, name:'قاعة النجفة', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/hall-empty.jpg',{warm:.16,top:'rgba(12,6,4,.46)',bottom:'rgba(10,4,2,.78)'});
  var gp=eo((t-.3)/1.8), e=lerp(0,1,gp), m=lerp(W*.015,W*.072,e);
  ctx.save(); ctx.globalAlpha=gp;
  ctx.strokeStyle='rgba(28,16,4,.55)'; ctx.lineWidth=9; ctx.strokeRect(m,m,W-2*m,H-2*m);
  ctx.strokeStyle=goldVivid(ctx,m,m,W-m,H-m); ctx.lineWidth=4; ctx.strokeRect(m,m,W-2*m,H-2*m);
  ctx.strokeStyle='rgba(255,253,240,.60)'; ctx.lineWidth=1.3; ctx.strokeRect(m+8,m+8,W-2*m-16,H-2*m-16);
  ctx.restore();
  photoInset(ctx,A,W/2,H*.345,W*.44,W*.48,eo((t-1.2)/1.2),10);
  block(ctx,D,H*.665,eo((t-.8)/1.8),{size:118,dhalf:280,dsize:46,hsize:34,scrim:true,ink:false});
  dust(ctx,t,18,.16); vignette(ctx,.50); grain(ctx,.026);
}});

T.push({hidden:true,id:'env', premium:true, name:'ظرف بختم شمع', loop:15, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/velvet-red.jpg',{warm:.22,tint:'rgba(46,8,16,.26)',top:'rgba(10,2,6,.50)',bottom:'rgba(10,2,6,.42)'});
  var cx=W/2, cy=H*.66, cw=W*.78, chh=H*.25;
  var crack=eo((t-1.90)/0.60), flap=eo((t-2.70)/1.15), up=eo((t-3.95)/1.70);
  function deckle(cx2,cy2,w,h){
    ctx.beginPath(); var steps=26,i,a2;
    for(i=0;i<=steps;i++){ a2=i/steps; var x=cx2-w/2+w*a2, wob=Math.sin(a2*22)*3+Math.sin(a2*7+1)*4;
      if(i===0) ctx.moveTo(x,cy2-h/2+wob); else ctx.lineTo(x,cy2-h/2+wob); }
    for(i=0;i<=steps;i++){ a2=i/steps; ctx.lineTo(cx2+w/2+Math.sin(a2*18+2)*3, cy2-h/2+h*a2); }
    for(i=steps;i>=0;i--){ a2=i/steps; ctx.lineTo(cx2+w/2-w*a2, cy2+h/2+Math.sin(a2*20+3)*3); }
    for(i=0;i<=steps;i++){ a2=i/steps; ctx.lineTo(cx2-w/2+Math.sin(a2*16+4)*3, cy2+h/2-h*a2); }
    ctx.closePath();
  }
  var kw=cw*.84, kh=H*.40;
  // الكارت جوه الظرف
  if(up>0){
    var kyy=cy-kh*.70+(1-up)*kh*.74;
    ctx.save();
    dualShadow(ctx,cx,kyy+kh*.5,kw*.46,kh*.16,.45);
    ctx.fillStyle=g(ctx,cx-kw/2,kyy-kh/2,cx+kw/2,kyy+kh/2,[[0,'#FFFDF7'],[.55,'#F8F1E2'],[1,'#E6D8BC']]);
    deckle(cx,kyy,kw,kh); ctx.fill();
    ctx.save(); deckle(cx,kyy,kw,kh); ctx.clip();
    paperTex(ctx,cx-kw/2,kyy-kh/2,kw,kh,.8);
    var ig=ctx.createRadialGradient(cx,kyy,kh*.18,cx,kyy,kw*.62);
    ig.addColorStop(0,'rgba(120,90,50,0)'); ig.addColorStop(1,'rgba(110,80,40,.26)');
    ctx.fillStyle=ig; ctx.fillRect(cx-kw/2,kyy-kh/2,kw,kh);
    ctx.restore();
    ctx.strokeStyle='rgba(150,120,70,.55)'; ctx.lineWidth=1.8; deckle(cx,kyy,kw,kh); ctx.stroke();
    photoInset(ctx,A,cx,kyy-kh*.30,kw*.33,kw*.24,eo((t-5.2)/1.0)*up,12);
    block(ctx,D,kyy-kh*.14,eo((t-4.5)/1.6),{size:92,dhalf:220,dsize:36,hsize:30,scrim:false,ink:true});
    ctx.restore();
  }
  // ظل الظرف على المخمل
  dualShadow(ctx,cx,cy+chh*.55,cw*.54,chh*.24,.55);
  // جسم الظرف
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx-cw/2,cy,cw,chh,10);
  ctx.fillStyle=g(ctx,cx-cw/2,cy,cx+cw/2,cy+chh,[[0,'#FFF8E8'],[.30,'#F1E3C4'],[.72,'#DFCAA0'],[1,'#BFA276']]);
  ctx.fill();
  ctx.save(); ctx.clip();
  paperTex(ctx,cx-cw/2,cy,cw,chh,.85);
  // جلد الجناب (العمق)
  ctx.fillStyle=g(ctx,cx-cw/2,0,cx,0,[[0,'rgba(90,60,20,.34)'],[.16,'rgba(90,60,20,0)'],[1,'rgba(90,60,20,0)']]);
  ctx.fillRect(cx-cw/2,cy,cw*.16,chh);
  ctx.fillStyle=g(ctx,cx,0,cx+cw/2,0,[[0,'rgba(90,60,20,0)'],[.84,'rgba(90,60,20,0)'],[1,'rgba(90,60,20,.34)']]);
  ctx.fillRect(cx+cw*.34,cy,cw*.16,chh);
  ctx.fillStyle=g(ctx,0,cy,0,cy+chh,[[0,'rgba(255,255,255,.30)'],[.4,'rgba(255,255,255,0)'],[1,'rgba(80,52,16,.30)']]);
  ctx.fillRect(cx-cw/2,cy,cw,chh);
  ctx.restore();
  ctx.strokeStyle='rgba(140,106,47,.55)'; ctx.lineWidth=2.4; ctx.stroke();
  // خطوط الطي
  ctx.save(); ctx.globalAlpha=.55; ctx.strokeStyle='rgba(150,118,64,.7)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(cx-cw/2,cy+chh*.06); ctx.lineTo(cx,cy+chh*.52); ctx.lineTo(cx+cw/2,cy+chh*.06); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx-cw/2,cy+chh); ctx.lineTo(cx-cw*.16,cy+chh*.46); ctx.moveTo(cx+cw/2,cy+chh); ctx.lineTo(cx+cw*.16,cy+chh*.46); ctx.stroke();
  ctx.restore();
  ctx.restore();
  // السديلة (بتتقلب لفوق)
  var fh=chh*.62;
  var apexY=lerp(cy+chh*.46, cy-fh, flap);
  var halfW=lerp(cw/2, cw*.46, flap);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx-cw/2,cy); ctx.lineTo(cx+cw/2,cy);
  ctx.lineTo(cx+halfW, cy+(apexY-cy)*.98); ctx.lineTo(cx,apexY); ctx.lineTo(cx-halfW, cy+(apexY-cy)*.98);
  ctx.closePath();
  ctx.fillStyle=g(ctx,cx-cw/2,cy-fh,cx+cw/2,cy+chh*.4,[[0,'#FFFCF0'],[.42,'#F3E5C6'],[1,'#D3B98D']]);
  ctx.fill();
  ctx.save(); ctx.clip(); paperTex(ctx,cx-cw/2,cy-fh,cw,fh+chh*.5,.9);
  var sg2=g(ctx,0,cy-fh,0,cy+chh*.4,[[0,'rgba(255,255,255,.34)'],[1,'rgba(96,66,24,.30)']]);
  ctx.fillStyle=sg2; ctx.fillRect(cx-cw/2,cy-fh,cw,fh+chh*.5);
  ctx.restore();
  ctx.strokeStyle='rgba(140,106,47,.6)'; ctx.lineWidth=2.2; ctx.stroke();
  // ظل السديلة على الجسم
  if(flap<.95){
    ctx.globalAlpha=(1-flap)*.5;
    ctx.fillStyle=g(ctx,0,cy,0,cy+chh*.5,[[0,'rgba(80,52,16,.45)'],[1,'rgba(80,52,16,0)']]);
    ctx.beginPath(); ctx.moveTo(cx-cw/2,cy); ctx.lineTo(cx,cy+chh*.46); ctx.lineTo(cx+cw/2,cy); ctx.lineTo(cx+cw/2,cy+chh*.3); ctx.lineTo(cx,cy+chh*.7); ctx.lineTo(cx-cw/2,cy+chh*.3); ctx.closePath(); ctx.fill();
    ctx.globalAlpha=1;
  }
  ctx.restore();
  // الختم الشمعي
  var sx=cx, sy=cy+chh*.10, sr=62;
  if(crack<1){
    ctx.save(); ctx.globalAlpha=1-crack;
    dualShadow(ctx,sx,sy,sr*.9,sr*.4,.5);
    ctx.fillStyle=rg(ctx,sx-sr*.35,sy-sr*.45,4,sx,sy,sr,[[0,'#E08494'],[.35,'#A93248'],[1,'#3E0B16']]);
    ctx.beginPath();
    for(var i=0;i<11;i++){ var ang=i*TAU/11, rr=sr*(.92+.1*Math.sin(i*2.7));
      if(i===0) ctx.moveTo(sx+Math.cos(ang)*rr,sy+Math.sin(ang)*rr); else ctx.lineTo(sx+Math.cos(ang)*rr,sy+Math.sin(ang)*rr); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(255,206,206,.5)'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(sx,sy,sr*.56,0,TAU); ctx.stroke();
    ctx.fillStyle=rg(ctx,sx-sr*.4,sy-sr*.5,2,sx-sr*.4,sy-sr*.5,sr,[[0,'rgba(255,255,255,.6)'],[1,'rgba(255,255,255,0)']]);
    ctx.beginPath(); ctx.arc(sx,sy,sr*.92,0,TAU); ctx.fill();
    ctx.restore();
  } else {
    ctx.save(); ctx.globalAlpha=Math.max(0,1-(crack-.6)/.4);
    [[-1,-1],[1,1]].forEach(function(d){
      var off=crack*74;
      ctx.save(); ctx.translate(sx+d[0]*off*.8,sy+d[1]*off*.7); ctx.rotate(d[0]*crack*.7);
      ctx.fillStyle=rg(ctx,-sr*.3,-sr*.3,4,0,0,sr,[[0,'#CE6779'],[.6,'#8E2A3C'],[1,'#4A0F1B']]);
      ctx.beginPath(); ctx.moveTo(-sr*.9,-sr*.2); ctx.lineTo(0,-sr*.9); ctx.lineTo(sr*.2,0);
      ctx.lineTo(0,sr*.9); ctx.lineTo(-sr*.9,sr*.3); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }
  dust(ctx,t,14,.16);
  vignette(ctx,.5); grain(ctx,.03);
}});

/* 6) باب قصر ذهبي — البابين بيتفتحوا على قاعة حقيقية */
T.push({hidden:true,id:'gate', premium:true, name:'باب قصر ذهبي', loop:15, draw:function(ctx,t,D,A){
  var img=photoImage('bg/palace-gold-gate.jpg');
  // القاعة اللي ورا الباب
  photoBg(ctx,'bg/hall-chandelier.jpg',{warm:.35,tint:'rgba(70,24,10,.22)',top:'rgba(12,4,6,.30)',bottom:'rgba(12,4,6,.60)'});
  var open=eo((t-1.1)/2.6), glow=eo((t-1.0)/1.8);
  ctx.fillStyle=rg(ctx,W/2,H*.42,10,W/2,H*.42,W*.72,[[0,'rgba(255,238,190,'+(.85*glow)+')'],[.5,'rgba(250,190,100,'+(.45*glow)+')'],[1,'rgba(250,190,100,0)']]);
  ctx.fillRect(0,0,W,H);
  if(img.complete&&img.naturalWidth){
    [0,1].forEach(function(side){
      var h=halfImg(img,side); if(!h) return;
      var shift=open*W*.215;
      ctx.save();
      var ax=side?W:0;
      ctx.translate(ax+(side?shift:-shift),0);
      ctx.scale(1-open*.16,1);
      ctx.translate(-ax,0);
      ctx.drawImage(h,0,0);
      // سماكة الباب: ظل + حد مذهّب عند الحرف الداخلي
      var x0 = side? W/2-190 : W/2;
      ctx.fillStyle = side
        ? g(ctx,W/2-190,0,W/2,0,[[0,'rgba(0,0,0,0)'],[.55,'rgba(0,0,0,.35)'],[1,'rgba(0,0,0,.78)']])
        : g(ctx,W/2,0,W/2+190,0,[[0,'rgba(0,0,0,.78)'],[.45,'rgba(0,0,0,.35)'],[1,'rgba(0,0,0,0)']]);
      ctx.fillRect(x0,0,190,H);
      ctx.strokeStyle='rgba(255,228,160,'+(.55*open)+')'; ctx.lineWidth=6;
      ctx.beginPath(); ctx.moveTo(side?W/2-4:W/2+4,0); ctx.lineTo(side?W/2-4:W/2+4,H); ctx.stroke();
      ctx.restore();
    });
  }
  // الدعوة
  var iw=W*.56, ih=H*.34, ix=W/2;
  var fall=eo((t-2.3)/1.9);
  var iy=lerp(H*.10,H*.45,fall)+Math.sin(t*2.2)*2*(1-fall);
  if(fall>0){
    ctx.save();
    dualShadow(ctx,ix,iy+ih*.5,iw*.44,ih*.20,.5);
    function banner(){
      ctx.beginPath();
      ctx.moveTo(ix-iw/2,iy+ih/2);
      ctx.lineTo(ix-iw/2,iy-ih*.28);
      ctx.quadraticCurveTo(ix,iy-ih*.80,ix+iw/2,iy-ih*.28);
      ctx.lineTo(ix+iw/2,iy+ih/2);
      for(var k=6;k>=0;k--){ var xx=ix-iw/2+iw*k/6; ctx.lineTo(xx,iy+ih/2+(k%2?-ih*.05:ih*.02)); }
      ctx.closePath();
    }
    ctx.fillStyle=g(ctx,ix-iw/2,iy-ih/2,ix+iw/2,iy+ih/2,[[0,'#FFFDF6'],[.45,'#F8EFDB'],[1,'#E5D3AE']]);
    banner(); ctx.fill();
    ctx.save(); banner(); ctx.clip();
    paperTex(ctx,ix-iw/2,iy-ih/2,iw,ih,.75);
    var ig=ctx.createRadialGradient(ix,iy,ih*.2,ix,iy,iw*.62);
    ig.addColorStop(0,'rgba(120,90,50,0)'); ig.addColorStop(1,'rgba(110,80,40,.24)');
    ctx.fillStyle=ig; ctx.fillRect(ix-iw/2,iy-ih/2,iw,ih);
    ctx.restore();
    ctx.strokeStyle='rgba(120,88,40,.6)'; ctx.lineWidth=8; banner(); ctx.stroke();
    ctx.strokeStyle=gold(ctx,ix-iw/2,iy,ix+iw/2,iy); ctx.lineWidth=5; banner(); ctx.stroke();
    photoInset(ctx,A,ix,iy-ih*.30,iw*.34,iw*.26,eo((t-3.1)/1.0)*fall,12);
    block(ctx,D,iy+ih*.02,eo((t-2.8)/1.6),{size:86,dhalf:200,dsize:34,hsize:28,scrim:false,ink:true});
    ctx.restore();
  }
  dust(ctx,t,22,.2);
  vignette(ctx,.5); grain(ctx,.03);
}});

/* 7) لفافة على حرير */
T.push({hidden:true,id:'scroll', premium:true, name:'لفافة', loop:14, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/silk-cream.jpg',{warm:.30,tint:'rgba(60,34,10,.16)',top:'rgba(24,14,6,.42)',bottom:'rgba(24,14,6,.50)'});
  var cx=W/2, top=H*.16, w=W*.66;
  var unroll=eio((t-0.6)/3.0);
  var ph=H*.50*unroll, bottom=top+ph;
  dualShadow(ctx,cx,bottom+34,w*.5,34,.45);
  if(ph>4){
    ctx.save();
    ctx.beginPath(); ctx.rect(cx-w/2,top,w,ph); ctx.clip();
    ctx.fillStyle=g(ctx,cx-w/2,0,cx+w/2,0,[[0,'#E4D0A8'],[.12,'#F8EEDA'],[.5,'#FFFCF2'],[.88,'#F3E6CA'],[1,'#DCC69C']]);
    ctx.fillRect(cx-w/2,top,w,H);
    paperTex(ctx,cx-w/2,top,w,H,.85);
    // عروق
    ctx.strokeStyle='rgba(170,140,90,.13)'; ctx.lineWidth=1.5;
    for(var i=0;i<20;i++){ var yy=top+i*44;
      ctx.beginPath(); ctx.moveTo(cx-w/2,yy);
      ctx.bezierCurveTo(cx-w*.2,yy+6,cx+w*.2,yy-6,cx+w/2,yy); ctx.stroke(); }
    // ظل داخلي عند الجناب
    var sg=g(ctx,cx-w/2,0,cx+w/2,0,[[0,'rgba(90,60,25,.30)'],[.10,'rgba(90,60,25,0)'],[.90,'rgba(90,60,25,0)'],[1,'rgba(90,60,25,.30)']]);
    ctx.fillStyle=sg; ctx.fillRect(cx-w/2,top,w,ph);
    ctx.restore();
  }
  // إطار ذهبي مزدوج جوه الورق
  if(ph>40){
    ctx.save(); ctx.globalAlpha=Math.min(1,ph/(H*.12));
    ctx.strokeStyle=gold(ctx,cx-w/2,top,cx+w/2,top+ph); ctx.lineWidth=4;
    ctx.strokeRect(cx-w/2+26,top+26,w-52,Math.max(4,ph-52));
    ctx.strokeStyle='rgba(150,116,58,.45)'; ctx.lineWidth=1.5;
    ctx.strokeRect(cx-w/2+38,top+38,w-76,Math.max(4,ph-76));
    ctx.restore();
  }
  var tp=eo((t-1.0)/2.2);
  ctx.save();
  ctx.beginPath(); ctx.rect(cx-w/2,top,w,Math.max(0,ph-30)); ctx.clip();
  block(ctx,D,top+H*.10,tp,{size:92,dhalf:210,dsize:36,hsize:30,scrim:false,ink:true});
  ctx.restore();
  photoInset(ctx,A,cx,top+H*.335,w*.30,w*.22,eo((t-2.6)/1.0),10);
  function rod(y,alpha){
    ctx.save(); ctx.globalAlpha=alpha;
    dualShadow(ctx,cx,y+10,w*.56,16,.35);
    ctx.fillStyle=g(ctx,cx-w*.6,y-17,cx+w*.6,y+17,[[0,'#4A3210'],[.15,'#C9A45C'],[.32,'#FFF6DC'],[.5,'#A8823C'],[.68,'#F3E0AE'],[.85,'#6E4E1C'],[1,'#EBD39A']]);
    ctx.beginPath(); ctx.roundRect(cx-w*.60,y-17,w*1.20,34,17); ctx.fill();
    ctx.fillStyle=gold(ctx,cx-w*.66,y-10,cx+w*.66,y+10);
    ctx.beginPath(); ctx.arc(cx-w*.62,y,20,0,TAU); ctx.arc(cx+w*.62,y,20,0,TAU); ctx.fill();
    ctx.restore();
  }
  if(ph>20){
    ctx.fillStyle=g(ctx,0,bottom-70,0,bottom,[[0,'rgba(90,62,24,0)'],[1,'rgba(90,62,24,.34)']]);
    ctx.fillRect(cx-w/2,bottom-70,w,70);
  }
  rod(top,eo((t-0.2)/0.5));
  rod(bottom,eo((t-0.4)/0.6));
  dust(ctx,t,16,.16);
  vignette(ctx,.45); grain(ctx,.028);
}});

/* الإطار المزخرف — إطار كريمي/ذهبي بنافذة صور متغيرة */
function goldColumn(ctx,x,y0,y1,w,noBase,vivid){
  var st = vivid
    ? [[0,'#2A1A04'],[.16,'#B57F26'],[.32,'#FFFCF0'],[.48,'#7E5514'],[.64,'#F2DC9E'],[.82,'#4A310C'],[1,'#E4C98C']]
    : [[0,'#6B4C1C'],[.22,'#E7CE96'],[.42,'#FFF8E4'],[.62,'#B08A42'],[.84,'#F3E0AE'],[1,'#5C4014']];
  var stCap = vivid
    ? [[0,'#2A1A04'],[.26,'#E7C87F'],[.46,'#FFFCF0'],[.66,'#B0801F'],[1,'#3A2606']]
    : [[0,'#5C4014'],[.3,'#F3E0AE'],[.5,'#FFF8E4'],[.7,'#C9A45C'],[1,'#5C4014']];
  var gf = vivid?goldVivid:gold;
  ctx.save();
  ctx.fillStyle=g(ctx,x-w/2,y0,x+w/2,y0,st);
  ctx.fillRect(x-w/2,y0,w,y1-y0);
  for(var i=0;i<4;i++){
    var xx=x-w/2+w*(i+0.5)/4;
    ctx.fillStyle=g(ctx,xx-6,y0,xx+6,y0,[[0,'rgba(90,62,20,0)'],[.5,(vivid?'rgba(46,28,6,.42)':'rgba(90,62,20,.30)')],[1,'rgba(90,62,20,0)']]);
    ctx.fillRect(xx-6,y0,12,y1-y0);
  }
  if(noBase){
    ctx.fillStyle=g(ctx,0,y1-160,0,y1,[[0,'rgba(246,236,214,0)'],[1,'rgba(246,236,214,1)']]);
    ctx.fillRect(x-w*1.1,y1-160,w*2.2,160);
  } else [y0,y1].forEach(function(yy,idx){
    var hh=idx?26:34, dy=idx?0:-34;
    ctx.fillStyle=g(ctx,x-w*.95,yy+dy,x+w*.95,yy+dy,stCap);
    ctx.beginPath(); ctx.roundRect(x-w*.95,yy+dy,w*1.9,hh,6); ctx.fill();
    ctx.strokeStyle=vivid?'rgba(42,26,4,.65)':'rgba(90,62,20,.45)'; ctx.lineWidth=2; ctx.stroke();
  });
  ctx.fillStyle=gf(ctx,x-w/2,y0,x+w/2,y1);
  for(var j=1;j<4;j++){ ctx.beginPath(); ctx.arc(x,y0+(y1-y0)*j/4,w*.42,0,TAU); ctx.fill(); }
  ctx.restore();
}
function cornerArt(ctx,cx,cy,size,sx,sy,alpha){
  ctx.save();
  ctx.translate(cx,cy); ctx.scale(sx,sy); ctx.globalAlpha=alpha;
  var G=ctx.createLinearGradient(0,0,size,size);
  G.addColorStop(0,'#FFFDF2'); G.addColorStop(.22,'#D9AE4F'); G.addColorStop(.48,'#6B4713'); G.addColorStop(.70,'#E8CE8A'); G.addColorStop(1,'#8A5F1C');
  ctx.strokeStyle=G; ctx.fillStyle=G; ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.lineWidth=size*0.041;
  ctx.beginPath(); ctx.moveTo(0,0);
  ctx.bezierCurveTo(size*.46,size*.05,size*.64,size*.28,size*.88,size*.50); ctx.stroke();
  ctx.lineWidth=size*0.029;
  ctx.beginPath(); ctx.moveTo(size*.15,size*.01);
  ctx.bezierCurveTo(size*.30,size*.20,size*.31,size*.42,size*.46,size*.62); ctx.stroke();
  function leaf(x,y,len,ang,wd){
    ctx.save(); ctx.translate(x,y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(0,0);
    ctx.bezierCurveTo(len*.35,-wd,len*.85,-wd*.75,len,0);
    ctx.bezierCurveTo(len*.85,wd*.75,len*.35,wd,0,0);
    ctx.stroke();
    ctx.lineWidth=size*0.016; ctx.beginPath(); ctx.moveTo(len*.06,0); ctx.lineTo(len*.90,0); ctx.stroke();
    ctx.lineWidth=size*0.029; ctx.restore();
  }
  leaf(size*.34,size*.09,size*.25,-0.30,size*.048);
  leaf(size*.54,size*.25,size*.29, 0.34,size*.054);
  leaf(size*.28,size*.33,size*.22, 1.15,size*.042);
  leaf(size*.67,size*.43,size*.25,-0.12,size*.048);
  leaf(size*.19,size*.19,size*.19,-0.85,size*.038);
  ctx.lineWidth=size*0.022;
  ctx.beginPath(); ctx.arc(size*.115,size*.115,size*.095,Math.PI*1.05,Math.PI*2.95); ctx.stroke();
  [[size*.80,size*.60,size*.019],[size*.45,size*.75,size*.015],[size*.09,size*.42,size*.013]].forEach(function(p){
    ctx.beginPath(); ctx.arc(p[0],p[1],p[2],0,TAU); ctx.fill();
  });
  ctx.restore();
}
function blendFlower(ctx,img,cx,cy,size,alpha,rot){
  if(!img||!img.complete||!img.naturalWidth) return;
  var k='fl'+size+'_'+(img.src||'').slice(-18);
  var c=_flcache[k];
  if(!c){
    c=document.createElement('canvas'); c.width=c.height=size;
    var x=c.getContext('2d');
    var sc=Math.max(size/img.width,size/img.height);
    x.drawImage(img,(size-img.width*sc)/2,(size-img.height*sc)/2,img.width*sc,img.height*sc);
    x.globalCompositeOperation='destination-in';
    var G=x.createRadialGradient(size/2,size/2,size*.26,size/2,size/2,size*.50);
    G.addColorStop(0,'rgba(0,0,0,1)'); G.addColorStop(.55,'rgba(0,0,0,1)'); G.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=G; x.fillRect(0,0,size,size);
    _flcache[k]=c;
  }
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.translate(cx,cy); if(rot) ctx.rotate(rot);
  ctx.globalCompositeOperation='multiply';
  ctx.drawImage(c,-size/2,-size/2,size,size);
  ctx.restore();
}
var _flcache={};
var FRAME_DEMO=['demo/couple-main.jpg'];
T.push({hidden:true,id:'frame', premium:true, name:'الإطار المزخرف', loop:20, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/silk-cream.jpg',{warm:.28,tint:'rgba(120,96,54,.10)',top:'rgba(60,40,18,.20)',bottom:'rgba(60,40,18,.26)'});
  // كريمي متدرّج: فاتح في النص، أغمق ناحية الحواف
  ctx.fillStyle=rg(ctx,W/2,H*.46,H*.10,W/2,H*.46,H*.98,[[0,'rgba(255,251,238,.46)'],[.42,'rgba(255,246,226,.20)'],[.74,'rgba(150,114,60,.12)'],[1,'rgba(88,62,26,.30)']]);
  ctx.fillRect(0,0,W,H);

  var m=74, archY=H*.235;
  var wx=m+86, wy=archY+40, ww=W-(wx*2), wh=H*.44;
  function winPath(){
    ctx.beginPath();
    ctx.moveTo(wx,wy+wh); ctx.lineTo(wx,wy+ww/2);
    ctx.arc(wx+ww/2,wy+ww/2,ww/2,Math.PI,0);
    ctx.lineTo(wx+ww,wy+wh); ctx.closePath();
  }
  // ===== محتوى النافذة: صورة واحدة ثابتة =====
  var list=(A&&A.list&&A.list.length)?A.list:null;
  var it = list ? list[0] : {type:'image',el:photoImage(FRAME_DEMO[0])};
  var el=it.el, ok=(it.type==='video')?(el.readyState>=2):(el.complete&&el.naturalWidth);
  var fp=eo((t-0.25)/0.9);
  ctx.save(); winPath(); ctx.clip();
  ctx.fillStyle='#1A0F08'; ctx.fillRect(wx,wy,ww,wh);
  if(ok){
    ctx.save(); ctx.globalAlpha=fp;
    var iw=el.videoWidth||el.naturalWidth, ih=el.videoHeight||el.naturalHeight;
    var sc=Math.max(ww/iw,wh/ih);
    ctx.drawImage(el,wx+ww/2-iw*sc/2,wy+wh/2-ih*sc/2,iw*sc,ih*sc);
    ctx.restore();
  }
  // ظل داخلي على الحرف
  var ish=30;
  ctx.fillStyle=g(ctx,wx,wy,wx,wy+ish,[[0,'rgba(0,0,0,.50)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(wx,wy,ww,ish);
  ctx.fillStyle=g(ctx,wx,wy+wh,wx,wy+wh-ish,[[0,'rgba(0,0,0,.50)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(wx,wy+wh-ish,ww,ish);
  ctx.fillStyle=g(ctx,wx,wy,wx+ish,wy,[[0,'rgba(0,0,0,.45)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(wx,wy,ish,wh);
  ctx.fillStyle=g(ctx,wx+ww,wy,wx+ww-ish,wy,[[0,'rgba(0,0,0,.45)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(wx+ww-ish,wy,ish,wh);
  // ظل داخلي
  ctx.fillStyle=rg(ctx,wx+ww/2,wy+wh/2,ww*.30,wx+ww/2,wy+wh/2,ww*.78,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.34)']]);
  ctx.fillRect(wx,wy,ww,wh);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle='rgba(46,28,4,.55)'; ctx.lineWidth=12; winPath(); ctx.stroke();
  ctx.strokeStyle=goldVivid(ctx,wx,wy,wx+ww,wy+wh); ctx.lineWidth=7; winPath(); ctx.stroke();
  ctx.strokeStyle='rgba(255,253,240,.85)'; ctx.lineWidth=1.8; winPath(); ctx.stroke(); ctx.restore();

  // ===== الإطار =====
  var colW=44;
  goldColumn(ctx,m+40,archY+30,H-m-34,colW,false,true);
  goldColumn(ctx,W-m-40,archY+30,H-m-34,colW,false,true);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(m+18,archY+40); ctx.lineTo(m+18,archY+10);
  ctx.arc(W/2,archY+10,(W-m*2-36)/2,Math.PI,0);
  ctx.lineTo(W-m-18,archY+40);
  ctx.strokeStyle='rgba(48,30,6,.50)'; ctx.lineWidth=24; ctx.stroke();
  ctx.strokeStyle=goldVivid(ctx,0,archY-120,W,archY+40); ctx.lineWidth=18; ctx.stroke();
  ctx.strokeStyle='rgba(255,253,240,.85)'; ctx.lineWidth=2.6; ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.fillStyle=goldVivid(ctx,W/2-40,archY-120,W/2+40,archY-20);
  ctx.beginPath(); ctx.moveTo(W/2,archY-104); ctx.lineTo(W/2+34,archY-46); ctx.lineTo(W/2,archY-6); ctx.lineTo(W/2-34,archY-46); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(255,252,232,.65)'; ctx.lineWidth=2; ctx.stroke();
  ctx.restore();

  // ===== ورد حقيقي بالـ multiply =====
  var rp=eo((t-0.35)/1.5);
  var cs=214;
  cornerArt(ctx,m+8,m+8,cs,1,1,rp);
  cornerArt(ctx,W-m-8,m+8,cs,-1,1,rp);
  cornerArt(ctx,m+8,H-m-8,cs,1,-1,rp);
  cornerArt(ctx,W-m-8,H-m-8,cs,-1,-1,rp);
  // ===== الأسماء والتاريخ تحت النافذة =====
  var np=eo((t-0.9)/1.6);
  if(np>0){
    names(ctx,D,wy+wh+66,92,np,0,false);
    divider(ctx,wy+wh+152,eo((t-1.15)/1.5),210,false);
    dateLine(ctx,D,wy+wh+212,eo((t-1.35)/1.5),38,false);
    hallLine(ctx,D,wy+wh+264,eo((t-1.55)/1.5),30,false);
  }
  // فاصل ذهبي رفيع فوق سطر الآية
  // ===== سطر آية =====
  var vp=eo((t-1.1)/1.5);
  ctx.save(); ctx.globalAlpha=vp; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.font='700 36px "Aref Ruqaa", "Amiri", serif';
  ctx.fillStyle='#4A2C0E'; ctx.strokeStyle='#4A2C0E'; ctx.lineWidth=1.4; ctx.lineJoin='round';
  var vt=(D.verse||'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا');
  var maxW=W*.62, words=vt.split(' '), line='', lines=[];
  for(var wi=0;wi<words.length;wi++){
    var test=line?line+' '+words[wi]:words[wi];
    if(ctx.measureText(test).width>maxW && line){ lines.push(line); line=words[wi]; } else line=test;
  }
  if(line) lines.push(line);
  for(var li=0;li<lines.length;li++){ var ly=H*.866+li*46;
    ctx.strokeText(lines[li],W/2,ly); ctx.fillText(lines[li], W/2, ly); }
  ctx.restore();

  dust(ctx,t,12,.12);
  vignette(ctx,.34); grain(ctx,.024);
}});

/* 9) قوس القصر — صورة قوس + إطار قوس ذهبي */
T.push({id:'arch', premium:true, name:'قوس القصر', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/palace-arch.jpg',{top:'rgba(14,8,4,.42)',bottom:'rgba(12,6,3,.72)',warm:.16});
  var p=eo((t-.3)/1.6), m=W*.105, top=H*.20;
  ctx.save(); ctx.globalAlpha=p*.92;
  var R=(W-2*m)/2;
  ctx.beginPath(); ctx.moveTo(m,H*.80); ctx.lineTo(m,top+R); ctx.arc(W/2,top+R,R,Math.PI,0); ctx.lineTo(W-m,H*.80);
  ctx.strokeStyle='rgba(30,18,4,.50)'; ctx.lineWidth=8; ctx.stroke();
  ctx.strokeStyle=goldVivid(ctx,m,top,W-m,H*.80); ctx.lineWidth=3.4; ctx.stroke();
  ctx.restore();
  photoInset(ctx,A,W/2,H*.44,W*.40,W*.44,eo((t-1.2)/1.2),W*.20);
  block(ctx,D,H*.71,eo((t-.8)/1.8),{size:110,dhalf:250,dsize:44,hsize:33,scrim:true,ink:false,maxH:H*.38});
  dust(ctx,t,12,.12); vignette(ctx,.46); grain(ctx,.024);
}});

/* 10) قاعة الورد — كارت ورقي بيطلع من تحت */
T.push({id:'blossom', premium:true, name:'قاعة الورد', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/hall-blossom.jpg',{warm:.14,top:'rgba(20,10,6,.26)',bottom:'rgba(18,8,4,.52)'});
  var p=eo((t-.4)/1.7), cw=W*.84, ch=H*.36, cx=W/2, cy=H*.685+lerp(70,0,p);
  ctx.save(); ctx.globalAlpha=p;
  softShadow(ctx,cx,cy+ch*.05,cw*.50,ch*.58,.42);
  ctx.fillStyle=g(ctx,0,cy-ch/2,0,cy+ch/2,[[0,'#FFFDF6'],[.55,'#F8F0DE'],[1,'#EADCC0']]);
  ctx.beginPath(); ctx.roundRect(cx-cw/2,cy-ch/2,cw,ch,12); ctx.fill();
  ctx.strokeStyle='rgba(120,92,48,.38)'; ctx.lineWidth=2; ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.globalAlpha=p; ctx.strokeStyle=goldVivid(ctx,cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2); ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(cx-cw*.40,cy-ch/2-2); ctx.lineTo(cx+cw*.40,cy-ch/2-2); ctx.stroke(); ctx.restore();
  photoInset(ctx,A,cx,cy-ch*.52,W*.30,W*.30,eo((t-1.4)/1.2),W*.15);
  cardBlock(ctx,D,cy-ch*.52+W*.15+16,cy+ch/2-24,eo((t-1.0)/1.8),{size:104,dhalf:Math.min(230,cw*.30),dsize:40,hsize:31,scrim:false,ink:true,namesW:cw*0.86});
  dust(ctx,t,10,.10); vignette(ctx,.40); grain(ctx,.022);
}});

/* 11) ترابيزة البحر — شريط داكن شفاف */
T.push({id:'table', premium:true, name:'ترابيزة البحر', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/table-seaside.jpg',{top:'rgba(10,6,10,.32)',bottom:'rgba(8,4,8,.62)'});
  var p=eo((t-.4)/1.6), bh=H*.30, by=H*.52;
  ctx.save(); ctx.globalAlpha=p;
  ctx.fillStyle=g(ctx,0,by,0,by+bh,[[0,'rgba(16,8,10,0)'],[.16,'rgba(16,8,10,.64)'],[.84,'rgba(16,8,10,.64)'],[1,'rgba(16,8,10,0)']]);
  ctx.fillRect(0,by,W,bh);
  ctx.strokeStyle=goldVivid(ctx,W*.12,by,W*.88,by); ctx.lineWidth=2.2;
  ctx.beginPath(); ctx.moveTo(W*.12,by+2); ctx.lineTo(W*.88,by+2); ctx.moveTo(W*.12,by+bh-2); ctx.lineTo(W*.88,by+bh-2); ctx.stroke();
  ctx.restore();
  block(ctx,D,by+bh*.40,eo((t-.9)/1.8),{size:102,dhalf:220,dsize:40,hsize:31,scrim:false,ink:false,maxH:H*.38});
  dust(ctx,t,10,.10); vignette(ctx,.48); grain(ctx,.024);
}});

/* 12) زيتون وذهب — ميدالية دائرية */
T.push({id:'olive', premium:true, name:'شاطئ بنفسجي', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/olive-branch.jpg',{warm:.10,top:'rgba(18,14,8,.34)',bottom:'rgba(14,10,6,.62)'});
  var p=eo((t-.3)/1.7), R=W*.34, cy=H*.40;
  var hasM=!!(A&&A.media);
  photoInset(ctx,A,W/2,cy,R*1.42,R*1.42,eo((t-1.1)/1.2),R*.71);
  ctx.save(); ctx.globalAlpha=p;
  ctx.beginPath(); ctx.arc(W/2,cy,R,0,TAU);
  ctx.strokeStyle='rgba(30,18,4,.45)'; ctx.lineWidth=9; ctx.stroke();
  ctx.strokeStyle=goldVivid(ctx,W/2-R,cy-R,W/2+R,cy+R); ctx.lineWidth=3.6; ctx.stroke();
  ctx.strokeStyle='rgba(255,253,240,.55)'; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.arc(W/2,cy,R*.90,0,TAU); ctx.stroke();
  ctx.restore();
  if(hasM) block(ctx,D,H*.72,eo((t-.9)/1.8),{size:106,dhalf:240,dsize:42,hsize:32,scrim:true,ink:false,maxH:H*.38});
  else block(ctx,D,cy-R*.06,eo((t-.9)/1.8),{size:84,dhalf:170,dsize:32,hsize:26,scrim:false,ink:false});
  dust(ctx,t,12,.12); vignette(ctx,.46); grain(ctx,.024);
}});


/* 13) الخاتم — خاتمين ذهبيين متشابكين والصورة جوّه */
T.push({id:'ring', premium:true, name:'الخاتم', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/velvet-red.jpg',{blur:true,top:'rgba(12,2,6,.55)',bottom:'rgba(10,2,5,.80)',warm:.08});
  var p=eo((t-.25)/1.5), R=W*.30, cy=H*.325;
  ctx.save(); ctx.globalAlpha=p;
  var off=lerp(W*.16,0,p);
  // الخاتم الخلفي
  ctx.beginPath(); ctx.arc(W/2-off,cy+R*.10,R*.92,0,TAU);
  ctx.strokeStyle='rgba(20,6,2,.55)'; ctx.lineWidth=R*.16; ctx.stroke();
  ctx.strokeStyle=goldVivid(ctx,W/2-R,cy-R,W/2+R,cy+R); ctx.lineWidth=R*.13; ctx.stroke();
  ctx.restore();
  photoInset(ctx,A,W/2-off*.5,cy+R*.04,R*1.42,R*1.42,eo((t-1.0)/1.2),R*.71);
  ctx.save(); ctx.globalAlpha=p;
  // الخاتم الأمامي (مفتوح من تحت)
  ctx.beginPath(); ctx.arc(W/2+off*.6,cy+R*.12,R*.92,Math.PI*.12,Math.PI*.88,true);
  ctx.strokeStyle=goldVivid(ctx,W/2,cy-R,W/2+R*2,cy+R); ctx.lineWidth=R*.13; ctx.lineCap='round'; ctx.stroke();
  // فصّة
  ctx.fillStyle=goldVivid(ctx,W/2-R*.2,cy+R*.95,W/2+R*.2,cy+R*1.3);
  ctx.beginPath(); ctx.moveTo(W/2,cy+R*.90); ctx.lineTo(W/2+R*.13,cy+R*1.05); ctx.lineTo(W/2,cy+R*1.20); ctx.lineTo(W/2-R*.13,cy+R*1.05); ctx.closePath(); ctx.fill();
  ctx.restore();
  block(ctx,D,H*.70,eo((t-.85)/1.8),{size:104,dhalf:225,dsize:40,hsize:31,scrim:true,ink:false,maxH:H*.30});
  dust(ctx,t,12,.14); vignette(ctx,.52); grain(ctx,.024);
}});

/* 14) مراية ذهبية — مراية بيضاوية واقفة */
T.push({id:'mirror', premium:true, name:'مراية ذهبية', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/roses-table.jpg',{blur:true,top:'rgba(26,14,6,.42)',bottom:'rgba(20,10,4,.66)',warm:.16});
  var p=eo((t-.3)/1.6), cy=H*.315, rw=W*.36, rh=H*.195;
  var rise=lerp(60,0,p);
  ctx.save(); ctx.globalAlpha=p;
  softShadow(ctx,W/2,cy+rh*.9,rw*.95,rh*.30,.40);
  // قاعدة المراية
  ctx.fillStyle=g(ctx,W/2-rw*.5,cy+rh*.72,W/2+rw*.5,cy+rh*1.05,[[0,'#F3E3BC'],[.5,'#B98F45'],[1,'#6B4A18']]);
  ctx.beginPath(); ctx.ellipse(W/2,cy+rh*.92+rise,rw*.52,rh*.12,0,0,TAU); ctx.fill();
  // إطار
  ctx.beginPath(); ctx.ellipse(W/2,cy+rise,rw,rh,0,0,TAU);
  ctx.strokeStyle='rgba(30,16,4,.55)'; ctx.lineWidth=16; ctx.stroke();
  ctx.strokeStyle=goldVivid(ctx,W/2-rw,cy-rh,W/2+rw,cy+rh); ctx.lineWidth=11; ctx.stroke();
  ctx.strokeStyle='rgba(255,252,236,.45)'; ctx.lineWidth=2; ctx.stroke();
  ctx.restore();
  // الصورة جوّه المراية (بيضاوي)
  ctx.save();
  ctx.globalAlpha=eo((t-1.1)/1.2);
  ctx.beginPath(); ctx.ellipse(W/2,cy+rise,rw-9,rh-9,0,0,TAU); ctx.clip();
  if(A&&A.media){ var m=A.media;
    var s=Math.max((rw*2)/ (m.videoWidth||m.width||1),(rh*2)/(m.videoHeight||m.height||1));
    try{ ctx.drawImage(m,W/2-(m.videoWidth||m.width)*s/2,cy+rise-(m.videoHeight||m.height)*s/2,(m.videoWidth||m.width)*s,(m.videoHeight||m.height)*s); }catch(e){}
  }
  ctx.restore();
  block(ctx,D,H*.72,eo((t-.9)/1.8),{size:102,dhalf:215,dsize:39,hsize:30,scrim:true,ink:false,maxH:H*.29});
  dust(ctx,t,10,.10); vignette(ctx,.44); grain(ctx,.022);
}});

/* 15) بولارويد — كارت فوتوغرافي مايل */
T.push({id:'polaroid', premium:true, name:'بولارويد', loop:15, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/silk-cream.jpg',{blur:true,top:'rgba(60,40,20,.26)',bottom:'rgba(50,32,14,.44)',warm:.12});
  var p=eo((t-.3)/1.5), cw=W*.78, ch=H*.56, cx=W/2, cy=H*.50;
  var rot=lerp(-0.10,0.028,p), drop=lerp(-70,0,p);
  ctx.save(); ctx.translate(cx,cy+drop); ctx.rotate(rot);
  // بولارويد خلفي
  ctx.globalAlpha=p*.55;
  ctx.save(); ctx.rotate(0.16); ctx.translate(-W*.06,-H*.02);
  ctx.fillStyle='#FBF6EA'; ctx.beginPath(); ctx.roundRect(-cw*.42,-ch*.40,cw*.84,ch*.72,10); ctx.fill();
  ctx.restore();
  ctx.globalAlpha=p;
  dualShadow(ctx,0,0,cw*.52,ch*.40,.38);
  ctx.fillStyle='#FFFDF8'; ctx.beginPath(); ctx.roundRect(-cw/2,-ch/2,cw,ch,8); ctx.fill();
  ctx.strokeStyle='rgba(150,120,70,.35)'; ctx.lineWidth=2; ctx.stroke();
  ctx.restore();
  // الصورة داخل البولارويد (بدون دوران لسهولة الرسم)
  ctx.save(); ctx.translate(cx,cy+drop); ctx.rotate(rot);
  var pw=cw*.86, ph=ch*.56;
  ctx.save(); ctx.beginPath(); ctx.rect(-pw/2,-ch/2+18,pw,ph); ctx.clip();
  if(A&&A.media){ var m=A.media, iw=m.videoWidth||m.width||1, ih=m.videoHeight||m.height||1;
    var s=Math.max(pw/iw,ph/ih);
    ctx.globalAlpha=eo((t-1.0)/1.1);
    try{ ctx.drawImage(m,-pw/2+(pw-iw*s)/2,-ch/2+18+(ph-ih*s)/2,iw*s,ih*s); }catch(e){}
  }
  ctx.restore(); ctx.restore();
  cardBlock(ctx,D,cy-ch/2+18+ch*.56+12,cy+ch/2-16,eo((t-1.2)/1.8),{size:88,dhalf:Math.min(160,cw*.26),dsize:32,hsize:26,scrim:false,ink:true,verseY:H*.072,verseSize:33,namesW:cw*0.82});
  dust(ctx,t,9,.09); vignette(ctx,.38); grain(ctx,.020);
}});

/* 16) باقة — هيدر باقة ورد وكارت تحته */
T.push({id:'bouquet', premium:true, name:'باقة ورد', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/roses-white.jpg',{blur:true,top:'rgba(40,26,12,.28)',bottom:'rgba(34,20,8,.52)',warm:.14});
  var p=eo((t-.25)/1.5);
  var bq=photoImage('deco/bouquet.png');
  ctx.save(); ctx.globalAlpha=p;
  blendFlower(ctx,bq,W*.16,H*.20,W*.46,1.0,0.10);
  blendFlower(ctx,bq,W*.84,H*.20,W*.46,1.0,-0.10);
  ctx.restore();
  photoInset(ctx,A,W/2,H*.33,W*.44,W*.44,eo((t-.9)/1.2),W*.22);
  var cw=W*.86, ch=H*.30, cy=H*.70;
  ctx.save(); ctx.globalAlpha=eo((t-1.1)/1.4);
  ctx.translate(W/2,cy+lerp(40,0,eo((t-1.1)/1.4)));
  dualShadow(ctx,0,0,cw*.5,ch*.5,.34);
  ctx.fillStyle=g(ctx,0,-ch/2,0,ch/2,[[0,'#FFFDF6'],[.6,'#F7EFDC'],[1,'#EADCC2']]);
  ctx.beginPath(); ctx.roundRect(-cw/2,-ch/2,cw,ch,14); ctx.fill();
  ctx.strokeStyle='rgba(140,106,52,.42)'; ctx.lineWidth=2; ctx.stroke();
  ctx.strokeStyle=gold(ctx,-cw/2,-ch/2,cw/2,ch/2); ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.roundRect(-cw/2+10,-ch/2+10,cw-20,ch-20,10); ctx.stroke();
  ctx.restore();
  cardBlock(ctx,D,cy-ch/2+26,cy+ch/2-26,eo((t-1.3)/1.8),{size:86,dhalf:Math.min(180,cw*.26),dsize:33,hsize:26,scrim:false,ink:true,namesW:cw*0.84});
  dust(ctx,t,9,.09); vignette(ctx,.36); grain(ctx,.020);
}});

/* 17) راية مخمل — راية معلقة بشرابات */
T.push({id:'banner', premium:true, name:'راية مخمل', loop:17, draw:function(ctx,t,D,A){
  velvet(ctx,'#6B1220','#38060F',11,t);
  var p=eo((t-.2)/1.6), drop=lerp(-H*.30,0,p);
  // عمود ذهبي
  ctx.save(); ctx.globalAlpha=p;
  goldColumn(ctx,W/2,drop+H*.055,drop+H*.075,W*.98,false,true);
  ctx.restore();
  // الراية
  var bw=W*.74, top=drop+H*.085, bh=H*.40;
  ctx.save(); ctx.globalAlpha=p;
  dualShadow(ctx,W/2,top+bh*.55,bw*.48,bh*.45,.40);
  ctx.fillStyle=g(ctx,0,top,0,top+bh,[[0,'#8A1B2A'],[.5,'#5E0E1B'],[1,'#32060D']]);
  ctx.beginPath();
  ctx.moveTo(W/2-bw/2,top); ctx.lineTo(W/2+bw/2,top);
  ctx.lineTo(W/2+bw/2,top+bh*.86);
  ctx.quadraticCurveTo(W/2+bw*.28,top+bh*1.02,W/2,top+bh*.90);
  ctx.quadraticCurveTo(W/2-bw*.28,top+bh*1.02,W/2-bw/2,top+bh*.86);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle=goldVivid(ctx,W/2-bw/2,top,W/2+bw/2,top+bh); ctx.lineWidth=3.2; ctx.stroke();
  // شرابات
  for(var i=0;i<2;i++){
    var sx=W/2+(i?1:-1)*(bw/2-6);
    ctx.strokeStyle=goldVivid(ctx,sx-8,top+bh*.86,sx+8,top+bh*1.02); ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.moveTo(sx,top+bh*.88); ctx.lineTo(sx,top+bh*.98); ctx.stroke();
    ctx.fillStyle=gold(ctx,sx-7,top+bh*.98,sx+7,top+bh*1.05);
    ctx.beginPath(); ctx.arc(sx,top+bh*1.00,7,0,TAU); ctx.fill();
  }
  ctx.restore();
  photoInset(ctx,A,W/2,top+bh*.30,W*.34,W*.34,eo((t-1.0)/1.2),W*.17);
  block(ctx,D,top+bh*.62,eo((t-1.1)/1.8),{size:96,dhalf:190,dsize:36,hsize:28,scrim:false,ink:false,maxH:H*.30,verseY:H*.062,verseSize:32});
  dust(ctx,t,12,.12); vignette(ctx,.50); grain(ctx,.026);
}});

/* 18) كارت يتفتح — كارت دعوة بيفتح من الجنب */
T.push({id:'invcard', premium:true, name:'كارت يتفتح', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/marble-gold.jpg',{blur:true,top:'rgba(30,20,8,.42)',bottom:'rgba(24,14,4,.66)',warm:.14});
  var p=eo((t-.25)/1.7);
  var cw=W*.80, ch=H*.62, cx=W/2, cy=H*.53;
  var openW=cw*lerp(0.10,1,p);
  ctx.save();
  ctx.globalAlpha=c01(p*1.4);
  dualShadow(ctx,cx,cy,cw*.52,ch*.5,.40);
  ctx.fillStyle=g(ctx,0,cy-ch/2,0,cy+ch/2,[[0,'#FFFDF6'],[.55,'#F6EDD9'],[1,'#E7D8BA']]);
  ctx.beginPath(); ctx.roundRect(cx-openW/2,cy-ch/2,openW,ch,12); ctx.fill();
  ctx.strokeStyle='rgba(130,98,46,.45)'; ctx.lineWidth=2; ctx.stroke();
  if(openW>cw*.5){
    ctx.strokeStyle=gold(ctx,cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2); ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.roundRect(cx-cw*.47,cy-ch*.47,cw*.94,ch*.94,9); ctx.stroke();
    ctx.strokeStyle='rgba(150,116,52,.5)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.roundRect(cx-cw*.44,cy-ch*.44,cw*.88,ch*.88,8); ctx.stroke();
  }
  ctx.restore();
  photoInset(ctx,A,cx,cy-ch*.245,W*.28,W*.24,eo((t-1.2)/1.2),W*.05);
  cardBlock(ctx,D,cy-ch*.245+W*.12+16,cy+ch/2-30,eo((t-1.3)/1.8),{size:94,dhalf:Math.min(165,cw*.26),dsize:33,hsize:27,scrim:false,ink:true,verseY:H*.070,verseSize:33,namesW:cw*0.84});
  dust(ctx,t,9,.09); vignette(ctx,.42); grain(ctx,.020);
}});

/* 19) لوح رخام منقوش */
T.push({id:'tablet', premium:true, name:'لوح رخام', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/palace-gold-gate.jpg',{blur:true,top:'rgba(18,12,4,.50)',bottom:'rgba(14,8,2,.74)',warm:.10});
  var p=eo((t-.3)/1.6);
  var sw=W*.88, sh=H*.62, cx=W/2, cy=H*.55;
  ctx.save(); ctx.globalAlpha=p;
  softShadow(ctx,cx,cy,sw*.5,sh*.5,.44);
  ctx.fillStyle=g(ctx,0,cy-sh/2,0,cy+sh/2,[[0,'#2B2118'],[.45,'#191009'],[1,'#0D0704']]);
  ctx.beginPath(); ctx.roundRect(cx-sw/2,cy-sh/2,sw,sh,6); ctx.fill();
  // عروق الرخام
  var R=rnd(23);
  for(var i=0;i<9;i++){
    ctx.strokeStyle='rgba(226,200,150,'+(0.05+R()*0.09).toFixed(3)+')'; ctx.lineWidth=1+R()*2;
    ctx.beginPath(); var x0=cx-sw/2+R()*sw, y0=cy-sh/2;
    ctx.moveTo(x0,y0);
    for(var y=y0;y<cy+sh/2;y+=40) ctx.lineTo(x0+Math.sin(y*.01+i)*22,y);
    ctx.stroke();
  }
  // حافة ذهبية محفورة
  ctx.strokeStyle=goldVivid(ctx,cx-sw/2,cy-sh/2,cx+sw/2,cy+sh/2); ctx.lineWidth=3;
  ctx.beginPath(); ctx.roundRect(cx-sw/2+12,cy-sh/2+12,sw-24,sh-24,4); ctx.stroke();
  ctx.restore();
  // لمعان يمر
  var sp=c01((t-1.6)/1.8);
  if(sp>0&&sp<1){
    ctx.save(); ctx.globalAlpha=.5*Math.sin(sp*Math.PI);
    ctx.fillStyle=g(ctx,cx-sw/2+sp*sw-80,0,cx-sw/2+sp*sw+80,H,[[0,'rgba(255,240,200,0)'],[.5,'rgba(255,246,220,.55)'],[1,'rgba(255,240,200,0)']]);
    ctx.fillRect(cx-sw/2,cy-sh/2,sw,sh); ctx.restore();
  }
  photoInset(ctx,A,cx,cy-sh*.24,W*.36,W*.30,eo((t-1.1)/1.2),W*.04);
  cardBlock(ctx,D,cy-sh*.24+W*.15+16,cy+sh/2-38,eo((t-1.2)/1.8),{size:84,dhalf:Math.min(165,sw*.24),dsize:31,hsize:25,scrim:false,ink:false,verseY:H*.068,verseSize:32,namesW:sw*0.84});
  dust(ctx,t,8,.08); vignette(ctx,.52); grain(ctx,.024);
}});

/* 20) فانوس — عمودين ذهبيين وإضاءة دافية */
T.push({id:'lantern', premium:true, name:'فانوس', loop:16, draw:function(ctx,t,D,A){
  photoBg(ctx,'bg/hall-chandelier.jpg',{blur:true,top:'rgba(16,10,4,.52)',bottom:'rgba(12,6,2,.76)',warm:.12});
  var p=eo((t-.25)/1.6);
  // إضاءة دافية
  ctx.save(); ctx.globalAlpha=.55*p;
  ctx.fillStyle=rg(ctx,W/2,H*.30,20,W/2,H*.30,W*.95,[[0,'rgba(255,226,168,.55)'],[.5,'rgba(255,200,120,.18)'],[1,'rgba(255,180,90,0)']]);
  ctx.fillRect(0,0,W,H); ctx.restore();
  // عمودين
  ctx.save(); ctx.globalAlpha=p;
  goldColumn(ctx,W*.075,H*.10,H*.92,W*.030,false,true);
  goldColumn(ctx,W*.925,H*.10,H*.92,W*.030,false,true);
  ctx.restore();
  // فانوس معلق فوق الصورة
  var lx=W/2, ly=H*.145;
  ctx.save(); ctx.globalAlpha=p;
  ctx.strokeStyle=goldVivid(ctx,lx-30,ly-30,lx+30,ly+30); ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(lx,0); ctx.lineTo(lx,ly-H*.035); ctx.stroke();
  ctx.fillStyle=goldVivid(ctx,lx-26,ly-H*.035,lx+26,ly+H*.03);
  ctx.beginPath(); ctx.moveTo(lx-20,ly-H*.035); ctx.lineTo(lx+20,ly-H*.035); ctx.lineTo(lx+13,ly+H*.02); ctx.lineTo(lx-13,ly+H*.02); ctx.closePath(); ctx.fill();
  ctx.fillStyle=rg(ctx,lx,ly,2,ly,ly,26,[[0,'rgba(255,240,200,.95)'],[1,'rgba(255,200,120,0)']]);
  ctx.beginPath(); ctx.arc(lx,ly-H*.008,22,0,TAU); ctx.fill();
  ctx.restore();
  photoInset(ctx,A,W/2,H*.40,W*.52,W*.52,eo((t-1.0)/1.2),W*.26);
  block(ctx,D,H*.70,eo((t-1.1)/1.8),{size:98,dhalf:200,dsize:38,hsize:29,scrim:true,ink:false,maxH:H*.30,verseY:H*.062,verseSize:32});
  dust(ctx,t,14,.14); vignette(ctx,.52); grain(ctx,.024);
}});

/* ================= v60 — محرك الحركة داخل الكانفس =================
   كل الدوال هنا بتشتغل على نفس ctx وتاخد t (ثانية) فبتتحرك في المعاينة
   وفي الـMP4 المصدَّر بنفس الشكل. مفيش أي حركة على مستوى الـCSS.
   الصور كلها فوتوغرافية (bg/ و deco/ و demo/) — مفيش خلفية مرسومة بالكود.
*/
function pf(x){ return x-Math.floor(x); }

/* حركة كاميرا هادئة: زووم 1.05 → 1.15 ورجوع، مع انزلاق خفيف */
function kbK(t,period,z0,z1){
  period=period||14;
  var s=0.5+0.5*Math.sin(TAU*t/period-Math.PI/2);
  return (z0==null?1.05:z0)+((z1==null?1.15:z1)-(z0==null?1.05:z0))*s;
}
function kbDraw(ctx,m,cx,cy,w,h,t,o){
  o=o||{};
  var period=o.period||14;
  var ph=TAU*t/period+(o.phase||0);
  var k=kbK(t,period,o.z0,o.z1);
  var dx=Math.sin(ph)*w*(o.panX==null?0.040:o.panX);
  var dy=Math.sin(ph*0.72+1.1)*h*(o.panY==null?0.030:o.panY);
  var iw=m.videoWidth||m.naturalWidth||m.width, ih=m.videoHeight||m.naturalHeight||m.height;
  if(!iw||!ih) return;
  var s=Math.max(w/iw,h/ih)*k;
  var dw=iw*s, dh=ih*s;
  var fx=o.fx==null?0.5:o.fx, fy=o.fy==null?0.35:o.fy;
  try{ ctx.drawImage(m,cx-w/2+(w-dw)*fx-dx,cy-h/2+(h-dh)*fy-dy,dw,dh); }catch(e){}
}
/* صورة العروسين بحركة كن-بيرنز + إطار ذهبي */
function photoKB(ctx,A,cx,cy,w,h,alpha,round,t,o){
  o=o||{};
  if(!A||!A.media||alpha<=0) return;
  var r=round==null?24:round;
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.beginPath(); ctx.roundRect(cx-w/2,cy-h/2,w,h,r); ctx.clip();
  kbDraw(ctx,A.media,cx,cy,w,h,t,o);
  /* لمعة زجاج بتعدي على الصورة نفسها */
  if(o.gloss!==false){
    var gp=pf(t/(o.glossPeriod||7)+0.15);
    if(gp<0.6){
      var u=gp/0.6, bx=cx-w/2+lerp(-w*0.35,w*1.35,eo(u));
      ctx.save(); ctx.globalCompositeOperation='screen'; ctx.globalAlpha=.20*Math.sin(u*Math.PI);
      ctx.translate(bx,cy); ctx.rotate(-0.42);
      ctx.fillStyle=g(ctx,-w*0.12,0,w*0.12,0,[[0,'rgba(255,250,230,0)'],[.5,'rgba(255,252,236,.95)'],[1,'rgba(255,250,230,0)']]);
      ctx.fillRect(-w*0.12,-h,w*0.24,h*2); ctx.restore();
    }
  }
  ctx.restore();
  ctx.save(); ctx.globalAlpha=alpha;
  ctx.strokeStyle=gold(ctx,cx-w/2,cy-h/2,cx+w/2,cy+h/2); ctx.lineWidth=5;
  ctx.beginPath(); ctx.roundRect(cx-w/2,cy-h/2,w,h,r); ctx.stroke();
  ctx.strokeStyle='rgba(255,250,226,.42)'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.roundRect(cx-w/2+7,cy-h/2+7,w-14,h-14,Math.max(6,r-4)); ctx.stroke();
  ctx.restore();
}

/* خلفية فوتوغرافية ببارالاكس: بتتحرك أبطأ من الكارت اللي قدامها */
function bgKB(ctx,src,opt,t,o){
  opt=opt||{}; o=o||{};
  var img=photoImage(src);
  var period=o.period||14;
  var k=kbK(t,period,o.z0==null?1.07:o.z0,o.z1==null?1.13:o.z1);
  var amp=o.pan==null?16:o.pan;
  var dx=Math.sin(TAU*t/period)*amp;
  var dy=Math.cos(TAU*t/period*0.7)*amp*0.6;
  ctx.save();
  if(!img.complete||!img.naturalWidth){ ctx.fillStyle='#1B080E'; ctx.fillRect(0,0,W,H); }
  else {
    var src=img;
    if(opt.blur){ var sc=softCopy(img); if(sc) src=sc; }
    var s=Math.max(W/src.width,H/src.height)*k;
    ctx.drawImage(src,(W-src.width*s)/2+dx,(H-src.height*s)/2+dy,src.width*s,src.height*s);
    if(opt.sharpBottom){
      var sl=sharpSlice(img,opt.sharpBottom,opt.feather==null?.17:opt.feather);
      ctx.drawImage(sl,dx*0.6,dy*0.6,W,H);
    }
  }
  if(opt.warm){
    ctx.fillStyle=rg(ctx,W*.5,H*.30,20,W*.5,H*.30,W*.95,[[0,'rgba(255,222,170,'+opt.warm+')'],[.55,'rgba(240,180,110,'+(opt.warm*.45)+')'],[1,'rgba(240,180,110,0)']]);
    ctx.fillRect(0,0,W,H);
  }
  if(opt.tint){ ctx.fillStyle=opt.tint; ctx.fillRect(0,0,W,H); }
  ctx.fillStyle=g(ctx,0,0,0,H,[[0,(opt.top||'rgba(10,3,8,.55)')],[.45,'rgba(10,3,8,0)'],[1,(opt.bottom||'rgba(10,3,8,.75)')]]);
  ctx.fillRect(0,0,W,H);
  ctx.restore();
}

/* بتلات ورد متساقطة — كثافة وسرعة مضبوطين */
function petalsFall(ctx,t,n,o){
  o=o||{};
  var pal=[['#FFFFFF','#F7EFE7','#D8C8BA'],['#FFF7F5','#F4DBD8','#D8AFAC']];
  var band=H+260;
  for(var i=0;i<n;i++){
    var R=rnd(i*37+13);
    var x0=R()*W, y0=R()*band;
    var vy=26+R()*44, sway=16+R()*38, sp=0.45+R()*0.85;
    var sz=(o.size||1)*(9+R()*12);
    var y=pf((y0+t*vy)/band)*band-130;
    var x=x0+Math.sin(t*sp+i*1.7)*sway+Math.sin(t*0.31+i)*22;
    var ang=R()*TAU+t*(0.3+R()*0.55)*(R()>.5?1:-1);
    var a=(o.alpha||.85)*(0.5+0.5*Math.abs(Math.sin(t*0.8+i*1.1)));
    if(y<-120||y>H+120) continue;
    petal(ctx,x,y,sz,ang,pal[i%2],a);
  }
}

/* غبار ذهبي طاير */
function goldMotes(ctx,t,n,o){
  o=o||{};
  var band=H+140;
  for(var i=0;i<n;i++){
    var R=rnd(i*53+7);
    var x0=R()*W, y0=R()*band, sp=9+R()*20, ph=R()*TAU;
    var sz=1.2+R()*2.4;
    var y=band-pf((y0+t*sp)/band)*band-20;
    var x=x0+Math.sin(t*0.42+ph)*28;
    var tw=0.30+0.70*Math.abs(Math.sin(t*1.35+ph*2));
    var a=(o.alpha||.55)*tw;
    ctx.save(); ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=rg(ctx,x,y,0,x,y,sz*7,[[0,'rgba(255,240,196,'+a.toFixed(3)+')'],[1,'rgba(255,206,120,0)']]);
    ctx.beginPath(); ctx.arc(x,y,sz*7,0,TAU); ctx.fill();
    ctx.restore();
    sparkle(ctx,x,y,sz*2.3,a*1.15);
  }
}

/* أشعة ضوء بتتحرك ببطء */
function godRays(ctx,t,o){
  o=o||{};
  var sx=o.x==null?W*.5:o.x, sy=o.y==null?-H*.02:o.y;
  var n=o.n||7, base=o.angle==null?Math.PI*.55:o.angle;
  var spread=o.spread==null?1.25:o.spread;
  var len=o.len||H*1.35, al0=o.alpha==null?.10:o.alpha;
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var i=0;i<n;i++){
    var a=base+(i-(n-1)/2)*spread/n+Math.sin(t*0.16+i*1.3)*0.05;
    var wd=(o.w||W*0.055)*(0.65+0.55*Math.abs(Math.sin(t*0.23+i*0.9)));
    var al=al0*(0.45+0.55*Math.abs(Math.sin(t*0.45+i*2.1)));
    if(al<=0.004) continue;
    var ex=sx+Math.cos(a)*len, ey=sy+Math.sin(a)*len;
    ctx.fillStyle=g(ctx,sx,sy,ex,ey,[[0,'rgba(255,242,208,'+al.toFixed(3)+')'],[.5,'rgba(255,226,172,'+(al*0.36).toFixed(3)+')'],[1,'rgba(255,208,140,0)']]);
    ctx.beginPath();
    ctx.moveTo(sx+Math.cos(a+Math.PI/2)*wd*.22, sy+Math.sin(a+Math.PI/2)*wd*.22);
    ctx.lineTo(ex+Math.cos(a+Math.PI/2)*wd, ey+Math.sin(a+Math.PI/2)*wd);
    ctx.lineTo(ex-Math.cos(a+Math.PI/2)*wd, ey-Math.sin(a+Math.PI/2)*wd);
    ctx.lineTo(sx-Math.cos(a+Math.PI/2)*wd*.22, sy-Math.sin(a+Math.PI/2)*wd*.22);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/* لمعة بتمر على الذهب كل شوية */
function sheen(ctx,t,o){
  o=o||{};
  var per=o.period||6.5, ph=pf(t/per+(o.off||0));
  if(ph>0.58) return;
  var u=ph/0.58;
  var x=lerp(-W*0.95,W*1.15,eo(u));
  var band=o.band||W*0.30, al=(o.alpha==null?.26:o.alpha)*Math.sin(u*Math.PI);
  if(al<=0.002) return;
  ctx.save(); ctx.globalCompositeOperation='screen';
  ctx.translate(x,0); ctx.rotate(o.rot==null?-0.30:o.rot);
  ctx.fillStyle=g(ctx,-band/2,0,band/2,0,[[0,'rgba(255,246,214,0)'],[.5,'rgba(255,251,232,'+al.toFixed(3)+')'],[1,'rgba(255,246,214,0)']]);
  ctx.fillRect(-band/2,-H*0.7,band,H*2.4);
  ctx.restore();
}

/* صور متحركة في الكانفس: تحويل الصورة لنسخة مصغّرة مرة واحدة */
var _offCache={};
function offCover(key,m,w,h,focus){
  w=Math.max(2,Math.round(w)); h=Math.max(2,Math.round(h));
  var ck=key+'_'+w+'x'+h+'_'+(focus==null?0.5:focus);
  var e=_offCache[ck];
  var live=!!(m&&m.videoWidth);
  if(!live&&e&&e.src===m) return e.c;
  var c=document.createElement('canvas'); c.width=w; c.height=h;
  var x=c.getContext('2d'); x.imageSmoothingEnabled=true;
  var iw=m&&(m.videoWidth||m.naturalWidth||m.width), ih=m&&(m.videoHeight||m.naturalHeight||m.height);
  var ready=!!(iw&&ih&&(live||m.complete!==false));
  if(ready){
    var s=Math.max(w/iw,h/ih), dw=iw*s, dh=ih*s;
    var fx=focus==null?0.5:focus;
    x.drawImage(m,(w-dw)/2,-(dh-h)*fx,dw,dh);
  }
  if(!live&&ready) _offCache[ck]={c:c,src:m};
  return c;
}
/* تمويج حرير/ستارة: إزاحة جيبية على شرايح الصورة */
function silkStrip(ctx,m,cx,cy,w,h,t,o){
  o=o||{};
  var off=offCover(o.key||'silk',m,w,h,o.focus);
  var N=o.n||80, sw=off.width/N, i;
  var amp=o.amp==null?9:o.amp, sp=o.speed==null?1.6:o.speed, waves=o.waves||1.6;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx-w/2,cy-h/2,w,h,o.round==null?16:o.round); ctx.clip();
  for(i=0;i<N;i++){
    var sx=i*sw;
    var dx=Math.sin((sx/off.width)*TAU*waves+t*sp)*amp;
    ctx.drawImage(off,sx,0,sw+1,off.height,cx-w/2+sx+dx,cy-h/2,sw+2,h);
  }
  /* خطوط حرير فاتحة */
  ctx.globalCompositeOperation='screen'; ctx.globalAlpha=.10;
  for(i=0;i<5;i++){
    var lx=cx-w/2+((i*0.22+pf(t*0.06+i*0.3))*w)%w;
    ctx.fillStyle=g(ctx,lx,0,lx+w*0.10,0,[[0,'rgba(255,255,255,0)'],[.5,'rgba(255,255,255,.9)'],[1,'rgba(255,255,255,0)']]);
    ctx.fillRect(lx,cy-h/2,w*0.10,h);
  }
  ctx.restore();
  ctx.save(); ctx.strokeStyle=gold(ctx,cx-w/2,cy-h/2,cx+w/2,cy+h/2); ctx.lineWidth=5;
  ctx.beginPath(); ctx.roundRect(cx-w/2,cy-h/2,w,h,o.round==null?16:o.round); ctx.stroke(); ctx.restore();
}
/* انعكاس ماء بيرف تحت الصورة */
function waterReflect(ctx,m,cx,cy,w,h,t,o){
  o=o||{};
  if(!m) return;
  var off=offCover(o.key||'wr',m,w,h);
  var N=o.n||20, sh=off.height/N, j;
  var a0=o.alpha==null?.50:o.alpha;
  ctx.save();
  for(j=0;j<N;j++){
    var sy=off.height-(j+1)*sh;
    var dy=cy+h/2+2+j*sh*0.94;
    var dx=Math.sin(j*0.85+t*2.4)*(1.5+j*0.75);
    var fade=1-j/N;
    ctx.globalAlpha=a0*fade*fade;
    ctx.drawImage(off,0,sy,off.width,sh,cx-w/2+dx,dy,w,sh*0.92);
  }
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var k=0;k<9;k++){
    var yy=cy+h/2+(k+1)*(h*0.048);
    var al=(o.shimmer||.11)*(1-k/9)*(0.45+0.55*Math.abs(Math.sin(t*2.1+k)));
    ctx.fillStyle='rgba(255,236,192,'+al.toFixed(3)+')';
    ctx.fillRect(cx-w/2+Math.sin(t*1.3+k*1.1)*12,yy,w*0.92,2.4);
  }
  ctx.restore();
}
/* رفّة شمع/فانوس: ضوء بيفضل يتغير */
function flick(t,seed){
  var s=seed||0;
  return 0.84+0.16*(0.5+0.5*Math.sin(t*6.9+s))*(0.55+0.45*Math.sin(t*3.1+s*2.3));
}
/* هالة ضوء نابضة */
function glowPulse(ctx,x,y,r,col,al,t,seed){
  var a=al*flick(t,seed);
  if(a<=0) return;
  ctx.save(); ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=rg(ctx,x,y,0,x,y,r,[[0,col.replace('$A',a.toFixed(3))],[.45,col.replace('$A',(a*.42).toFixed(3))],[1,col.replace('$A','0')]]);
  ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.fill();
  ctx.restore();
}

/* ============ v60 — ٨ قوالب متحركة (حركة جوه الكانفس) ============ */
var MOTION=[];
function cardDrift(ctx,t,amp,period,fn){
  var dy=Math.sin(TAU*t/(period||14))*(amp==null?24:amp);
  ctx.save(); ctx.translate(0,dy); fn(); ctx.restore();
}
/* يقيس ارتفاع بلوك النص بعد أي تصغير، عشان نثبّت النص تحت الصورة بالظبط */
function planTotal(ctx,D,o){
  var oo=o, guard=0, rows=blockPlan(ctx,D,oo), total=0, i;
  for(i=0;i<rows.length;i++) total+=rows[i].h;
  var maxH=o.maxH||H*0.31;
  while(total>maxH && guard++<8){
    oo=Object.assign({},oo,{size:oo.size*0.92});
    rows=blockPlan(ctx,D,oo); total=0;
    for(i=0;i<rows.length;i++) total+=rows[i].h;
  }
  return {total:total,o:oo};
}
/* بلوك النص بستار أعلى الصفحة المحددة */
function blockAt(ctx,D,topY,p,o){
  var r=planTotal(ctx,D,o);
  block(ctx,D,topY+r.total/2,p,r.o);
  return r.total;
}
/* بلوك النص جوه كارت: بيتظبط على المساحة بين آخر الصورة وآخر الكارت */
function cardBlock(ctx,D,topY,botY,p,o){
  o=o||{};
  var zone=Math.max(140,botY-topY);
  var r=planTotal(ctx,D,Object.assign({},o,{maxH:zone}));
  var top=topY+Math.max(0,(zone-r.total)/2);
  block(ctx,D,top+r.total/2,p,r.o);
  return r.total;
}

/* ستارة ضوء داكنة ورا النص على خلفيات مزدحمة */
function textPlate(ctx,y,h,a){
  if(a<=0) return;
  ctx.save();
  ctx.fillStyle=g(ctx,0,y-h/2,0,y+h/2,[[0,'rgba(10,4,6,0)'],[.22,'rgba(10,4,6,'+(a*.86)+')'],[.78,'rgba(10,4,6,'+(a*.86)+')'],[1,'rgba(10,4,6,0)']]);
  ctx.fillRect(0,y-h/2,W,h);
  ctx.restore();
}
/* 1) ورود بيضاء — بتلات متساقطة */
MOTION.push({id:'anim_rose', premium:true, motion:true, name:'ورود بيضاء — متحرك', loop:14, draw:function(ctx,t,D,A){
  bgKB(ctx,'bg/roses-table.jpg',{warm:.30,tint:'rgba(255,247,235,.14)',top:'rgba(40,26,12,.26)',bottom:'rgba(34,22,10,.40)'},t,{pan:15,period:14,z0:1.06,z1:1.12});
  godRays(ctx,t,{x:W*.80,y:-H*.03,angle:Math.PI*.62,spread:1.05,alpha:.15,w:W*.052});
  glassPanel(ctx,photoImage('bg/roses-table.jpg'),W/2,H*.505,W*.82,H*.60,44,.18);
  ctx.save();
  ctx.fillStyle=rg(ctx,W*.5,H*.42,40,W*.5,H*.42,W*.80,[[0,'rgba(255,250,238,.20)'],[.6,'rgba(255,246,226,.08)'],[1,'rgba(255,240,214,0)']]);
  ctx.fillRect(0,0,W,H); ctx.restore();
  var p=eo((t-0.2)/1.4);
  ctx.save(); ctx.globalAlpha=p;
  var m=78;
  ctx.strokeStyle=gold(ctx,m,m,W-m,H-m); ctx.lineWidth=3; ctx.strokeRect(m,m,W-2*m,H-2*m);
  ctx.strokeStyle='rgba(255,238,196,.35)'; ctx.lineWidth=1.2; ctx.strokeRect(m+16,m+16,W-2*(m+16),H-2*(m+16));
  ctx.restore();
  cardDrift(ctx,t,26,14,function(){
    photoKB(ctx,A,W/2,H*.275,W*.40,W*.27,eo(t/0.45),14,t,{period:14,panX:.030,panY:.022,fx:.5,fy:.20});
    textPlate(ctx,H*.648,H*.30,.34);
    block(ctx,D,H*.648,eo((t-0.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:34,scrim:false,ink:false,maxH:H*.30});
  });
  sheen(ctx,t,{period:6.8,alpha:.24,rot:-0.30});
  petalsFall(ctx,t,20,{alpha:.80});
  goldMotes(ctx,t,26,{alpha:.50});
  vignette(ctx,.55); grain(ctx,.026);
}});

/* 2) غروب البحر — انعكاس ماء حي */
MOTION.push({id:'anim_sea', premium:true, motion:true, name:'بحر — انعكاس ماء', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'bg/sea-sunset.jpg',{sharpBottom:.50,feather:.24,top:'rgba(26,10,16,.40)',bottom:'rgba(16,6,10,.66)'},t,{pan:13,period:16,z0:1.06,z1:1.13});
  godRays(ctx,t,{x:W*.50,y:H*.30,angle:-Math.PI/2,spread:1.55,alpha:.13,w:W*.06,len:H*.9});
  var gp=eo((t-.2)/1.7);
  ctx.save(); ctx.globalAlpha=gp;
  ctx.fillStyle=rg(ctx,W*.50,H*.30,20,W*.50,H*.30,W*.95,[[0,'rgba(255,214,150,.30)'],[1,'rgba(255,214,150,0)']]);
  ctx.fillRect(0,0,W,H); ctx.restore();
  var p1=eo((t-.4)/1.5), mm=W*.075;
  ctx.save(); ctx.globalAlpha=.45*p1; ctx.strokeStyle='rgba(255,252,245,.80)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(mm,H*.30); ctx.lineTo(mm,H*.66); ctx.moveTo(W-mm,H*.30); ctx.lineTo(W-mm,H*.66); ctx.stroke();
  ctx.restore();
  var iy=H*.215, iw=W*.40, ih=W*.34;
  cardDrift(ctx,t,28,16,function(){
    if(A&&A.media) waterReflect(ctx,A.media,W/2,iy+ih*.50-ih*.30,iw*.92,ih*.60,t,{key:'sea',alpha:.55,n:18});
    photoKB(ctx,A,W/2,iy,iw,ih,eo(t/0.45),22,t,{period:16,panX:.026,panY:.018,glossPeriod:8,fx:.5,fy:.16});
    block(ctx,D,H*.690,eo((t-.8)/1.8),{size:112,dhalf:260,dsize:44,hsize:34,scrim:true,ink:false,maxH:H*.34});
  });
  sheen(ctx,t,{period:7.5,alpha:.18,off:.3});
  goldMotes(ctx,t,22,{alpha:.42});
  petalsFall(ctx,t,9,{alpha:.40,size:.85});
  vignette(ctx,.46); grain(ctx,.024);
}});

/* 3) حرير متمايل — تمويج جيبي على الصورة */
MOTION.push({id:'anim_silk', premium:true, motion:true, name:'حرير متمايل', loop:14, draw:function(ctx,t,D,A){
  bgKB(ctx,'bg/velvet-red.jpg',{warm:.10,tint:'rgba(40,6,14,.34)',top:'rgba(10,2,6,.52)',bottom:'rgba(10,2,6,.66)'},t,{pan:12,period:14,z0:1.06,z1:1.13});
  godRays(ctx,t,{x:W*.20,y:-H*.02,angle:Math.PI*.44,spread:1.05,alpha:.10,w:W*.05});
  cardDrift(ctx,t,30,14,function(){
    if(A&&A.media){
      softShadow(ctx,W/2,H*.335+H*.17,W*.36,H*.09,.44);
      silkStrip(ctx,A.media,W/2,H*.335,W*.56,H*.34,t,{key:'silk',amp:8,waves:1.6,speed:1.5,n:88,round:18,focus:.20});
    }
    textPlate(ctx,H*.715,H*.42,.42);
    block(ctx,D,H*.715,eo((t-.5)/1.8),{size:100,dhalf:230,dsize:40,hsize:32,scrim:false,ink:false,maxH:H*.36});
  });
  sheen(ctx,t,{period:7.0,alpha:.20,rot:-0.22});
  petalsFall(ctx,t,16,{alpha:.55,size:.9});
  goldMotes(ctx,t,20,{alpha:.40});
  vignette(ctx,.40); grain(ctx,.020);
}});

/* 4) فانوس — ضوء حي بيرفّ */
MOTION.push({id:'anim_lantern', premium:true, motion:true, name:'فانوس — ضوء حي', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'bg/hall-chandelier.jpg',{blur:true,warm:.10,top:'rgba(16,10,4,.56)',bottom:'rgba(12,6,2,.78)'},t,{pan:11,period:16,z0:1.06,z1:1.12});
  var f=flick(t,1.7);
  glowPulse(ctx,W/2,H*.15,W*.62,'rgba(255,214,150,$A)',.30*f,t,1.7);
  godRays(ctx,t,{x:W/2,y:H*.13,angle:Math.PI/2,spread:1.9,alpha:.10*f,w:W*.05,len:H*.85,n:6});
  var p=eo((t-.25)/1.6);
  ctx.save(); ctx.globalAlpha=p;
  goldColumn(ctx,W*.075,H*.10,H*.92,W*.030,false,true);
  goldColumn(ctx,W*.925,H*.10,H*.92,W*.030,false,true);
  ctx.restore();
  var lx=W/2, ly=H*.145;
  ctx.save(); ctx.globalAlpha=p;
  ctx.strokeStyle=goldVivid(ctx,lx-30,ly-30,lx+30,ly+30); ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(lx,0); ctx.lineTo(lx,ly-H*.035); ctx.stroke();
  ctx.fillStyle=goldVivid(ctx,lx-26,ly-H*.035,lx+26,ly+H*.03);
  ctx.beginPath(); ctx.moveTo(lx-20,ly-H*.035); ctx.lineTo(lx+20,ly-H*.035); ctx.lineTo(lx+13,ly+H*.02); ctx.lineTo(lx-13,ly+H*.02); ctx.closePath(); ctx.fill();
  ctx.restore();
  glowPulse(ctx,lx,ly-H*.008,54*f,'rgba(255,236,190,$A)',.95,t,3.3);
  cardDrift(ctx,t,24,16,function(){
    photoKB(ctx,A,W/2,H*.40,W*.52,W*.52,eo(t/0.45),W*.26,t,{period:16,panX:.024,panY:.018,glossPeriod:7,fx:.5,fy:.18});
    block(ctx,D,H*.700,eo((t-1.0)/1.8),{size:98,dhalf:200,dsize:38,hsize:29,scrim:true,ink:false,maxH:H*.30,verseY:H*.062,verseSize:32});
  });
  sheen(ctx,t,{period:6.2,alpha:.20,off:.5});
  goldMotes(ctx,t,30,{alpha:.55});
  petalsFall(ctx,t,10,{alpha:.45,size:.9});
  vignette(ctx,.54); grain(ctx,.024);
}});

/* 5) النجفة — بريق حي */
MOTION.push({id:'anim_chandelier', premium:true, motion:true, name:'النجفة — بريق حي', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'bg/hall-empty.jpg',{blur:true,warm:.14,top:'rgba(12,6,4,.50)',bottom:'rgba(10,4,2,.80)'},t,{pan:14,period:16,z0:1.06,z1:1.13});
  var f=flick(t,4.1);
  glowPulse(ctx,W*.50,H*.10,W*.55,'rgba(255,228,170,$A)',.34*f,t,4.1);
  godRays(ctx,t,{x:W*.50,y:H*.06,angle:Math.PI/2,spread:1.7,alpha:.12*f,w:W*.055,len:H*1.1,n:8});
  var gp=eo((t-.3)/1.8), e=lerp(0,1,gp), m=lerp(W*.015,W*.072,e);
  ctx.save(); ctx.globalAlpha=gp;
  ctx.strokeStyle='rgba(28,16,4,.55)'; ctx.lineWidth=9; ctx.strokeRect(m,m,W-2*m,H-2*m);
  ctx.strokeStyle=goldVivid(ctx,m,m,W-m,H-m); ctx.lineWidth=4; ctx.strokeRect(m,m,W-2*m,H-2*m);
  ctx.strokeStyle='rgba(255,253,240,.60)'; ctx.lineWidth=1.3; ctx.strokeRect(m+8,m+8,W-2*m-16,H-2*m-16);
  ctx.restore();
  cardDrift(ctx,t,26,16,function(){
    photoKB(ctx,A,W/2,H*.345,W*.44,W*.48,eo(t/0.45),10,t,{period:16,panX:.028,panY:.018,glossPeriod:6.5,fx:.5,fy:.20});
    block(ctx,D,H*.670,eo((t-.7)/1.8),{size:118,dhalf:280,dsize:46,hsize:34,scrim:true,ink:false,maxH:H*.34});
  });
  sheen(ctx,t,{period:5.8,alpha:.22,off:.2});
  goldMotes(ctx,t,28,{alpha:.52});
  petalsFall(ctx,t,8,{alpha:.38,size:.85});
  vignette(ctx,.50); grain(ctx,.026);
}});

/* 6) قوس القصر — بارالاكس بثلاث طبقات */
MOTION.push({id:'anim_palace', premium:true, motion:true, name:'قوس القصر — بارالاكس', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'bg/palace-arch.jpg',{warm:.12,top:'rgba(14,8,4,.44)',bottom:'rgba(12,6,3,.74)'},t,{pan:9,period:16,z0:1.05,z1:1.10});
  godRays(ctx,t,{x:W*.50,y:H*.02,angle:Math.PI*.52,spread:1.15,alpha:.12,w:W*.055});
  var mv=Math.sin(TAU*t/16)*16, p=eo((t-.3)/1.6), m=W*.105, top=H*.20;
  ctx.save(); ctx.translate(0,mv*0.55); ctx.globalAlpha=p*.92;
  var R=(W-2*m)/2;
  ctx.beginPath(); ctx.moveTo(m,H*.80); ctx.lineTo(m,top+R); ctx.arc(W/2,top+R,R,Math.PI,0); ctx.lineTo(W-m,H*.80);
  ctx.strokeStyle='rgba(30,18,4,.50)'; ctx.lineWidth=8; ctx.stroke();
  ctx.strokeStyle=goldVivid(ctx,m,top,W-m,H*.80); ctx.lineWidth=3.4; ctx.stroke();
  ctx.restore();
  cardDrift(ctx,t,32,16,function(){
    photoKB(ctx,A,W/2,H*.415,W*.40,W*.42,eo(t/0.45),W*.18,t,{period:16,panX:.028,panY:.020,glossPeriod:7,fx:.5,fy:.20});
    textPlate(ctx,H*.725,H*.40,.44);
    block(ctx,D,H*.725,eo((t-.7)/1.8),{size:110,dhalf:250,dsize:44,hsize:33,scrim:false,ink:false,maxH:H*.34});
  });
  sheen(ctx,t,{period:6.4,alpha:.24,off:.15});
  petalsFall(ctx,t,18,{alpha:.62});
  goldMotes(ctx,t,24,{alpha:.48});
  vignette(ctx,.46); grain(ctx,.024);
}});

/* 7) قاعة الورد — عاصفة بتلات */
MOTION.push({id:'anim_blossom', premium:true, motion:true, name:'قاعة الورد — بتلات', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'bg/hall-blossom.jpg',{warm:.10,tint:'rgba(40,16,14,.14)',top:'rgba(22,10,8,.34)',bottom:'rgba(18,8,4,.58)'},t,{pan:17,period:16,z0:1.06,z1:1.13});
  godRays(ctx,t,{x:W*.30,y:-H*.02,angle:Math.PI*.58,spread:1.15,alpha:.10,w:W*.05});
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var i=0;i<5;i++){
    var bx=W*(0.12+0.19*i)+Math.sin(t*0.35+i)*24, by=H*(0.14+0.05*(i%3))+Math.cos(t*0.28+i*2)*18;
    bokeh(ctx,bx,by,W*(0.13+0.03*(i%2)),'rgba(255,226,206,0.30)',0.28+0.16*Math.abs(Math.sin(t*0.5+i)));
  }
  ctx.restore();
  var cp=eo((t-.35)/1.7), cw=W*.84, ch=H*.36, cx=W/2, cy=H*.690;
  cardDrift(ctx,t,22,16,function(){
    ctx.save(); ctx.globalAlpha=cp;
    softShadow(ctx,cx,cy+ch*.05,cw*.50,ch*.58,.42);
    ctx.fillStyle=g(ctx,0,cy-ch/2,0,cy+ch/2,[[0,'#FFFDF6'],[.55,'#F8F0DE'],[1,'#EADCC0']]);
    ctx.beginPath(); ctx.roundRect(cx-cw/2,cy-ch/2,cw,ch,12); ctx.fill();
    ctx.strokeStyle='rgba(120,92,48,.38)'; ctx.lineWidth=2; ctx.stroke();
    ctx.restore();
    photoKB(ctx,A,cx,H*.335,W*.30,W*.27,eo(t/0.45),W*.14,t,{period:16,panX:.030,panY:.022,fx:.5,fy:.20});
    cardBlock(ctx,D,Math.max(H*.335+W*.27/2+14,cy-ch/2+20),cy+ch/2-30,eo((t-.9)/1.8),{size:104,dhalf:Math.min(230,cw*.30),dsize:40,hsize:31,scrim:false,ink:true,namesW:cw-2*Math.max(20,W*.030)});
  });
  sheen(ctx,t,{period:7.2,alpha:.18,off:.45});
  petalsFall(ctx,t,34,{alpha:.85});
  goldMotes(ctx,t,18,{alpha:.38});
  vignette(ctx,.40); grain(ctx,.022);
}});

/* 8) البوابة الذهبية — لمعة على الذهب */
MOTION.push({id:'anim_goldgate', premium:true, motion:true, name:'بوابة ذهبية — لمعة', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'bg/palace-gold-gate.jpg',{warm:.08,tint:'rgba(30,14,4,.22)',top:'rgba(14,8,2,.50)',bottom:'rgba(12,6,2,.72)'},t,{pan:12,period:16,z0:1.06,z1:1.14});
  godRays(ctx,t,{x:W*.50,y:H*.02,angle:Math.PI*.50,spread:1.0,alpha:.09,w:W*.06});
  sheen(ctx,t,{period:5.2,alpha:.30,rot:-0.26});
  sheen(ctx,t,{period:5.2,alpha:.16,rot:-0.26,off:.5});
  var p=eo((t-.3)/1.5), m=W*.085;
  ctx.save(); ctx.globalAlpha=p;
  ctx.strokeStyle='rgba(28,16,4,.55)'; ctx.lineWidth=7; ctx.strokeRect(m,m,W-2*m,H-2*m);
  ctx.strokeStyle=goldVivid(ctx,m,m,W-m,H-m); ctx.lineWidth=3; ctx.strokeRect(m,m,W-2*m,H-2*m);
  ctx.strokeStyle='rgba(255,253,240,.55)'; ctx.lineWidth=1.2; ctx.strokeRect(m+9,m+9,W-2*m-18,H-2*m-18);
  ctx.restore();
  cardDrift(ctx,t,30,16,function(){
    photoKB(ctx,A,W/2,H*.315,W*.46,W*.46,eo(t/0.45),W*.23,t,{period:16,panX:.026,panY:.018,glossPeriod:6,fx:.5,fy:.18});
    textPlate(ctx,H*.690,H*.40,.46);
    block(ctx,D,H*.690,eo((t-.6)/1.8),{size:110,dhalf:250,dsize:44,hsize:33,scrim:false,ink:false,maxH:H*.32});
  });
  petalsFall(ctx,t,14,{alpha:.55});
  goldMotes(ctx,t,26,{alpha:.50});
  vignette(ctx,.48); grain(ctx,.024);
}});

/* ============ v61 — قوالب مصرية متحركة (١٠) ============ */
var EGYPT=[];

/* اسم المحافظة تحت الأسماء */
function blockProv(ctx,D,y,p,o,prov){
  var r=planTotal(ctx,D,o);
  block(ctx,D,y,p,r.o);
  if(prov&&p>0.2){
    var yy=y+r.total/2+26;
    ctx.save(); ctx.globalAlpha=eo((p-0.15)/0.6);
    ctx.font='400 30px "Amiri",serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle=o.ink?'rgba(96,62,22,.88)':'rgba(240,226,196,.86)';
    ctx.shadowColor=o.ink?'rgba(255,253,244,.9)':'rgba(12,4,2,.9)'; ctx.shadowBlur=10;
    ctx.fillText('◆  '+prov+'  ◆',W/2,yy);
    ctx.restore();
  }
}
/* نسخة نص-حجم من الخلفية للتمويج */
var _bgc={};
function bgCanvas(src){
  var e=_bgc[src]; if(e) return e;
  var img=photoImage(src);
  if(!img||!img.complete||!img.naturalWidth) return null;
  var c=document.createElement('canvas'); c.width=W/2; c.height=H/2;
  var x=c.getContext('2d'); x.imageSmoothingEnabled=true;
  var s=Math.max(c.width/img.width,c.height/img.height);
  x.drawImage(img,(c.width-img.width*s)/2,(c.height-img.height*s)/2,img.width*s,img.height*s);
  _bgc[src]=c; return c;
}
/* تمويج شريط أفقي من الخلفية (ماء/هزّة حراري) */
function warpBand(ctx,src,y,h,t,o){
  o=o||{};
  var c=bgCanvas(src); if(!c) return;
  var sy=Math.max(0,Math.round(y/2)), sh=Math.min(c.height-sy,Math.round(h/2));
  if(sh<=2) return;
  var N=o.n||44, sw=c.width/N, i;
  ctx.save(); ctx.beginPath(); ctx.rect(0,y,W,h); ctx.clip();
  for(i=0;i<N;i++){
    var dx=Math.sin((i/N)*TAU*(o.waves||2.2)+t*(o.speed||1.3))*(o.amp==null?6:o.amp);
    ctx.drawImage(c,i*sw,sy,sw+1,sh,i*sw*2+dx,y,sw*2+2,h);
  }
  ctx.restore();
}
/* لمعة ماء: خطوط أفقية بتتحرك */
function waterSparkle(ctx,y0,y1,t,o){
  o=o||{};
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var i=0;i<(o.n||16);i++){
    var p=i/(o.n||16);
    var yy=y0+(y1-y0)*p+Math.sin(t*1.6+i)*3;
    var w=(o.w||W*0.16)*(0.4+0.9*Math.abs(Math.sin(t*0.9+i*1.7)));
    var x=W*0.5+Math.sin(t*0.5+i*2.1)*W*0.30;
    var a=(o.alpha||.16)*(1-p)*(0.4+0.6*Math.abs(Math.sin(t*1.3+i)));
    ctx.fillStyle='rgba(255,240,205,'+a.toFixed(3)+')';
    ctx.fillRect(x-w/2,yy,w,2.2);
  }
  ctx.restore();
}
/* شمس بتغيب / بتطلع */
function sunDisc(ctx,x,y,r,t,o){
  o=o||{};
  var ph=pf(t/(o.period||16));
  var yy=y+lerp(o.from==null?-40:o.from,o.to==null?60:o.to,ph);
  var a=(o.alpha||.9)*(0.55+0.45*Math.sin(ph*Math.PI));
  ctx.save(); ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=rg(ctx,x,yy,0,x,yy,r*7,[[0,'rgba(255,248,220,'+(a*.95).toFixed(3)+')'],[.12,'rgba(255,224,160,'+(a*.55).toFixed(3)+')'],[1,'rgba(255,190,110,0)']]);
  ctx.beginPath(); ctx.arc(x,yy,r*7,0,TAU); ctx.fill();
  ctx.fillStyle='rgba(255,252,236,'+(a*0.95).toFixed(3)+')';
  ctx.beginPath(); ctx.arc(x,yy,r,0,TAU); ctx.fill();
  ctx.restore();
}
/* بالونات طايرة */
function balloons(ctx,t,n,o){
  o=o||{};
  var band=H*0.62;
  for(var i=0;i<n;i++){
    var R=rnd(i*91+5);
    var x0=R()*W, y0=R()*band, sp=14+R()*22, ph=R()*TAU;
    var sz=(o.size||1)*(14+R()*16);
    var y=band-pf((y0+t*sp)/band)*band-60;
    var x=x0+Math.sin(t*0.5+ph)*30;
    if(y<-60||y>H+60) continue;
    var a=(o.alpha||.9)*(0.7+0.3*Math.sin(t*0.7+ph));
    ctx.save(); ctx.globalAlpha=a;
    var col=['#E2573B','#F2B03C','#C8402F','#EFD07A'][i%4];
    ctx.fillStyle=rg(ctx,x-sz*.3,y-sz*.4,1,x,y,sz,[[0,'#FFF3D0'],[.5,col],[1,'rgba(90,30,20,.9)']]);
    ctx.beginPath(); ctx.ellipse(x,y,sz*.72,sz*.86,0,0,TAU); ctx.fill();
    ctx.strokeStyle='rgba(40,16,10,.55)'; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(x-sz*.16,y+sz*.82); ctx.lineTo(x-sz*.10,y+sz*1.12);
    ctx.moveTo(x+sz*.16,y+sz*.82); ctx.lineTo(x+sz*.10,y+sz*1.12); ctx.stroke();
    ctx.fillStyle='rgba(70,44,20,.85)';
    ctx.fillRect(x-sz*.13,y+sz*1.10,sz*.26,sz*.20);
    ctx.restore();
  }
}
/* طيور بعيدة */
function birds(ctx,t,n,o){
  o=o||{};
  for(var i=0;i<n;i++){
    var R=rnd(i*57+3);
    var sp=(o.speed||26)+R()*22, ph=R()*TAU;
    var x=(o.from==null?-100:o.from)+pf((R()*0.7)+t*sp/W)* (W+220);
    var y=(o.y||H*0.2)+Math.sin(t*0.6+ph)*(o.amp||26)+R()*80;
    var s=(o.size||7)*(0.7+R()*0.7);
    var a=(o.alpha||.6)*(0.5+0.5*Math.abs(Math.sin(t*2.4+ph)));
    ctx.save(); ctx.globalAlpha=a; ctx.strokeStyle='rgba(30,22,18,.75)'; ctx.lineWidth=2;
    var f=Math.sin(t*7+ph)*0.5+0.6;
    ctx.beginPath();
    ctx.moveTo(x-s,y+s*f); ctx.quadraticCurveTo(x-s*.4,y-s*.2,x,y);
    ctx.quadraticCurveTo(x+s*.4,y-s*.2,x+s,y+s*f);
    ctx.stroke(); ctx.restore();
  }
}

/* ١) النيل — فلوكة */
EGYPT.push({id:'eg_nile_sail', premium:true, motion:true, name:'النيل — فلوكة', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'eg-nile-sail.jpg',{warm:.26,top:'rgba(28,14,6,.34)',bottom:'rgba(20,10,4,.52)'},t,{pan:13,period:16,z0:1.06,z1:1.13});
  warpBand(ctx,'eg-nile-sail.jpg',H*.60,H*.40,t,{amp:5,speed:1.1,waves:2.4,n:40});
  waterSparkle(ctx,H*.62,H*.96,t,{alpha:.20});
  godRays(ctx,t,{x:W*.62,y:H*.16,angle:Math.PI*.44,spread:.9,alpha:.12,w:W*.05});
  cardDrift(ctx,t,26,16,function(){
    if(A&&A.media) waterReflect(ctx,A.media,W/2,H*.235+(W*.28)/2-(W*.20)/2,W*.40,W*.20,t,{key:'eg1',alpha:.34,n:16});
    photoKB(ctx,A,W/2,H*.235,W*.40,W*.28,eo(t/0.45),18,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.20});
    textPlate(ctx,H*.655,H*.34,.40);
    block(ctx,D,H*.655,eo((t-.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.34});
  });
  sheen(ctx,t,{period:6.6,alpha:.20,off:.2});
  birds(ctx,t,4,{y:H*.22,alpha:.42,size:6});
  goldMotes(ctx,t,20,{alpha:.42});
  vignette(ctx,.44); grain(ctx,.022);
}});

/* ٢) النيل — غروب */
EGYPT.push({id:'eg_nile_dusk', premium:true, motion:true, name:'النيل — غروب', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'eg-nile-dusk.jpg',{warm:.30,top:'rgba(30,14,10,.30)',bottom:'rgba(18,8,6,.52)'},t,{pan:11,period:16,z0:1.05,z1:1.12});
  /* الشمس بتنزل ببطء */
  sunDisc(ctx,W*.58,H*.34,W*.045,t,{period:16,from:-30,to:70,alpha:.85});
  warpBand(ctx,'eg-nile-dusk.jpg',H*.50,H*.50,t,{amp:6,speed:1.0,waves:2.0,n:44});
  waterSparkle(ctx,H*.52,H*.99,t,{alpha:.22,n:18});
  var p1=eo((t-.4)/1.5), mm=W*.08;
  ctx.save(); ctx.globalAlpha=.40*p1; ctx.strokeStyle='rgba(255,250,240,.75)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(mm,H*.30); ctx.lineTo(mm,H*.62); ctx.moveTo(W-mm,H*.30); ctx.lineTo(W-mm,H*.62); ctx.stroke(); ctx.restore();
  cardDrift(ctx,t,24,16,function(){
    photoKB(ctx,A,W/2,H*.255,W*.36,W*.26,eo(t/0.45),18,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.18});
    textPlate(ctx,H*.665,H*.34,.42);
    block(ctx,D,H*.665,eo((t-.5)/1.8),{size:108,dhalf:250,dsize:43,hsize:33,scrim:false,ink:false,maxH:H*.34});
  });
  sheen(ctx,t,{period:7.4,alpha:.18,off:.35});
  birds(ctx,t,3,{y:H*.30,alpha:.34,size:6});
  goldMotes(ctx,t,18,{alpha:.38});
  vignette(ctx,.42); grain(ctx,.022);
}});

/* ٣) النيل — نخيل أسوان */
EGYPT.push({id:'eg_nile_palms', premium:true, motion:true, name:'أسوان — نخيل النيل', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'eg-nile-palms.jpg',{warm:.18,top:'rgba(20,16,8,.30)',bottom:'rgba(14,10,4,.50)'},t,{pan:15,period:16,z0:1.06,z1:1.14});
  warpBand(ctx,'eg-nile-palms.jpg',H*.55,H*.45,t,{amp:5,speed:1.2,waves:2.6,n:42});
  waterSparkle(ctx,H*.58,H*.96,t,{alpha:.18});
  /* رقص ضوء بين النخل */
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var i=0;i<6;i++){
    var x=W*(0.10+0.16*i)+Math.sin(t*0.55+i*1.7)*34;
    var y=H*(0.16+0.06*(i%3))+Math.cos(t*0.45+i)*20;
    bokeh(ctx,x,y,W*(0.09+0.03*(i%2)),'rgba(210,255,190,0.22)',0.20+0.12*Math.abs(Math.sin(t*0.8+i)));
  }
  ctx.restore();
  cardDrift(ctx,t,28,16,function(){
    photoKB(ctx,A,W/2,H*.265,W*.40,W*.28,eo(t/0.45),18,t,{period:16,panX:.028,panY:.020,fx:.5,fy:.20});
    textPlate(ctx,H*.655,H*.38,.44);
    blockProv(ctx,D,H*.655,eo((t-.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32},'أسوان');
  });
  sheen(ctx,t,{period:7.0,alpha:.18,off:.1});
  petalsFall(ctx,t,10,{alpha:.35,size:.8});
  goldMotes(ctx,t,18,{alpha:.40});
  vignette(ctx,.44); grain(ctx,.022);
}});

/* ٤) الأقصر — أعمدة الكرنك */
EGYPT.push({id:'eg_luxor_columns', premium:true, motion:true, name:'الأقصر — أعمدة الكرنك', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'eg-luxor-columns.jpg',{warm:.22,top:'rgba(30,18,6,.30)',bottom:'rgba(22,12,4,.52)'},t,{pan:12,period:16,z0:1.06,z1:1.13});
  /* الضوء بيتحرك بين الأعمدة */
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var i=0;i<5;i++){
    var ph=pf(t/16+i*0.13);
    var x=lerp(-W*.2,W*1.2,ph);
    ctx.fillStyle=g(ctx,x-W*.10,0,x+W*.10,0,[[0,'rgba(255,214,140,0)'],[.5,'rgba(255,226,168,.16)'],[1,'rgba(255,214,140,0)']]);
    ctx.fillRect(x-W*.10,0,W*.20,H*.80);
  }
  ctx.restore();
  godRays(ctx,t,{x:W*.86,y:-H*.02,angle:Math.PI*.58,spread:.8,alpha:.13,w:W*.05});
  warpBand(ctx,'eg-luxor-columns.jpg',H*.55,H*.25,t,{amp:2.5,speed:.7,waves:1.4,n:30});
  cardDrift(ctx,t,26,16,function(){
    photoKB(ctx,A,W/2,H*.265,W*.42,W*.30,eo(t/0.45),18,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.20});
    textPlate(ctx,H*.665,H*.36,.46);
    blockProv(ctx,D,H*.665,eo((t-.5)/1.8),{size:106,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32},'الأقصر');
  });
  sheen(ctx,t,{period:6.2,alpha:.22,off:.15});
  goldMotes(ctx,t,26,{alpha:.50});
  vignette(ctx,.46); grain(ctx,.024);
}});

/* ٥) الأقصر — شروق الكرنك */
EGYPT.push({id:'eg_luxor_sunrise', premium:true, motion:true, name:'الأقصر — شروق الكرنك', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'eg-luxor-sunrise.jpg',{warm:.24,top:'rgba(36,16,6,.28)',bottom:'rgba(24,12,4,.50)'},t,{pan:10,period:16,z0:1.05,z1:1.12});
  /* الشروق: النور بيزيد وبيقل */
  var ph=0.5-0.5*Math.cos(TAU*t/16);
  ctx.save(); ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=rg(ctx,W*.74,H*.10,20,W*.74,H*.10,W*.95,[[0,'rgba(255,236,190,'+(0.10+0.22*ph).toFixed(3)+')'],[1,'rgba(255,200,120,0)']]);
  ctx.fillRect(0,0,W,H); ctx.restore();
  godRays(ctx,t,{x:W*.74,y:H*.10,angle:Math.PI*.62,spread:1.1,alpha:.10+0.10*ph,w:W*.055});
  warpBand(ctx,'eg-luxor-sunrise.jpg',H*.62,H*.30,t,{amp:2.2,speed:.6,waves:1.2,n:28});
  cardDrift(ctx,t,26,16,function(){
    photoKB(ctx,A,W/2,H*.27,W*.42,W*.30,eo(t/0.45),18,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.20});
    textPlate(ctx,H*.665,H*.36,.44);
    blockProv(ctx,D,H*.665,eo((t-.5)/1.8),{size:106,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32},'الأقصر');
  });
  sheen(ctx,t,{period:6.0,alpha:.24,off:.4});
  goldMotes(ctx,t,24,{alpha:.48});
  vignette(ctx,.44); grain(ctx,.022);
}});

/* ٦) الأقصر — المسلات */
EGYPT.push({id:'eg_luxor_obelisks', premium:true, motion:true, name:'الأقصر — المسلات', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'eg-luxor-obelisks.jpg',{warm:.16,top:'rgba(20,20,30,.26)',bottom:'rgba(16,12,8,.48)'},t,{pan:14,period:16,z0:1.06,z1:1.14});
  /* لمعة عمودية بتمشي على الحجر */
  var ph=pf(t/7);
  ctx.save(); ctx.globalCompositeOperation='screen'; ctx.globalAlpha=.18*Math.sin(ph*Math.PI);
  ctx.fillStyle=g(ctx,W*.1,0,W*.9,0,[[0,'rgba(255,240,200,0)'],[.5,'rgba(255,248,220,.9)'],[1,'rgba(255,240,200,0)']]);
  ctx.fillRect(lerp(-W,W*1.4,eo(ph)),0,W*1.1,H*.85); ctx.restore();
  godRays(ctx,t,{x:W*.30,y:-H*.02,angle:Math.PI*.50,spread:.9,alpha:.10,w:W*.05});
  birds(ctx,t,5,{y:H*.16,alpha:.40,size:7});
  cardDrift(ctx,t,28,16,function(){
    photoKB(ctx,A,W/2,H*.27,W*.42,W*.30,eo(t/0.45),18,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.20});
    textPlate(ctx,H*.665,H*.36,.44);
    blockProv(ctx,D,H*.665,eo((t-.5)/1.8),{size:106,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32},'الأقصر');
  });
  sheen(ctx,t,{period:6.4,alpha:.20,off:.25});
  goldMotes(ctx,t,20,{alpha:.44});
  vignette(ctx,.44); grain(ctx,.022);
}});

/* ٧) الأقصر — البالونات */
EGYPT.push({id:'eg_luxor_balloons', premium:true, motion:true, name:'الأقصر — بالونات', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'eg-luxor-balloons.jpg',{warm:.20,top:'rgba(30,18,10,.26)',bottom:'rgba(20,12,6,.48)'},t,{pan:13,period:16,z0:1.05,z1:1.12});
  var ph=0.5-0.5*Math.cos(TAU*t/16);
  ctx.save(); ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=rg(ctx,W*.30,H*.12,20,W*.30,H*.12,W*.9,[[0,'rgba(255,226,170,'+(0.08+0.14*ph).toFixed(3)+')'],[1,'rgba(255,190,120,0)']]);
  ctx.fillRect(0,0,W,H); ctx.restore();
  balloons(ctx,t,5,{alpha:.62,size:.62});
  cardDrift(ctx,t,24,16,function(){
    photoKB(ctx,A,W/2,H*.28,W*.40,W*.28,eo(t/0.45),18,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.20});
    textPlate(ctx,H*.665,H*.36,.44);
    blockProv(ctx,D,H*.665,eo((t-.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32},'الأقصر');
  });
  sheen(ctx,t,{period:6.8,alpha:.18,off:.5});
  goldMotes(ctx,t,16,{alpha:.34});
  vignette(ctx,.44); grain(ctx,.022);
}});

/* ٨) الأقصر — وادي الملوك */
EGYPT.push({id:'eg_luxor_valley', premium:true, motion:true, name:'الأقصر — وادي الملوك', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'eg-luxor-valley.jpg',{warm:.20,top:'rgba(20,26,34,.26)',bottom:'rgba(18,14,8,.48)'},t,{pan:11,period:16,z0:1.05,z1:1.12});
  /* هزّة حرارية على الوادي */
  warpBand(ctx,'eg-luxor-valley.jpg',H*.34,H*.30,t,{amp:3.4,speed:.8,waves:1.6,n:34});
  sunDisc(ctx,W*.22,H*.22,W*.030,t,{period:16,from:-20,to:44,alpha:.55});
  balloons(ctx,t,3,{alpha:.45,size:.42});
  cardDrift(ctx,t,26,16,function(){
    photoKB(ctx,A,W/2,H*.29,W*.42,W*.30,eo(t/0.45),18,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.20});
    textPlate(ctx,H*.675,H*.36,.44);
    blockProv(ctx,D,H*.675,eo((t-.5)/1.8),{size:106,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32},'الأقصر');
  });
  sheen(ctx,t,{period:7.0,alpha:.18,off:.3});
  goldMotes(ctx,t,18,{alpha:.36});
  vignette(ctx,.44); grain(ctx,.022);
}});

/* ٩) الإسكندرية — الكورنيش */
EGYPT.push({id:'eg_alex', premium:true, motion:true, name:'الإسكندرية — الكورنيش', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'eg-alex.jpg',{warm:.14,tint:'rgba(180,220,240,.10)',top:'rgba(14,20,28,.28)',bottom:'rgba(10,14,20,.52)'},t,{pan:14,period:16,z0:1.06,z1:1.14});
  warpBand(ctx,'eg-alex.jpg',H*.40,H*.55,t,{amp:6,speed:1.4,waves:2.8,n:48});
  waterSparkle(ctx,H*.44,H*.96,t,{alpha:.22,n:20,w:W*.20});
  /* موج بيضرب على الصخر */
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var i=0;i<4;i++){
    var yy=H*(0.52+0.11*i)+Math.sin(t*1.1+i)*6;
    var a=0.10*(1-i/4)*(0.5+0.5*Math.abs(Math.sin(t*0.9+i)));
    ctx.fillStyle='rgba(240,250,255,'+a.toFixed(3)+')';
    ctx.fillRect(0,yy,W,3);
  }
  ctx.restore();
  birds(ctx,t,6,{y:H*.22,alpha:.55,size:8,speed:34});
  cardDrift(ctx,t,26,16,function(){
    photoKB(ctx,A,W/2,H*.25,W*.42,W*.30,eo(t/0.45),18,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.20});
    textPlate(ctx,H*.665,H*.36,.46);
    blockProv(ctx,D,H*.665,eo((t-.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32},'الإسكندرية');
  });
  sheen(ctx,t,{period:7.2,alpha:.16,off:.45});
  goldMotes(ctx,t,14,{alpha:.30});
  vignette(ctx,.42); grain(ctx,.022);
}});

/* ١٠) القاهرة — المآذن */
EGYPT.push({id:'eg_cairo', premium:true, motion:true, name:'القاهرة — المآذن', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'eg-cairo.jpg',{warm:.18,top:'rgba(24,18,26,.30)',bottom:'rgba(16,12,16,.50)'},t,{pan:12,period:16,z0:1.05,z1:1.13});
  /* السما بتتغيّر ناحية المغرب */
  var ph=0.5-0.5*Math.cos(TAU*t/16);
  ctx.save(); ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=g(ctx,0,0,0,H*.55,[[0,'rgba(255,170,120,'+(0.06+0.16*ph).toFixed(3)+')'],[1,'rgba(255,140,90,0)']]);
  ctx.fillRect(0,0,W,H*.55); ctx.restore();
  /* أنوار بتولّع في الشبابيك */
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var i=0;i<9;i++){
    var R=rnd(i*43+9);
    var x=W*(0.12+R()*0.76), y=H*(0.42+R()*0.42);
    var a=0.5*(0.35+0.65*Math.abs(Math.sin(t*0.9+i*2.3)))*ph;
    if(a<=0.02) continue;
    ctx.fillStyle=rg(ctx,x,y,0,x,y,16,[[0,'rgba(255,214,140,'+a.toFixed(3)+')'],[1,'rgba(255,180,90,0)']]);
    ctx.beginPath(); ctx.arc(x,y,16,0,TAU); ctx.fill();
  }
  ctx.restore();
  birds(ctx,t,5,{y:H*.24,alpha:.45,size:7,speed:28});
  cardDrift(ctx,t,26,16,function(){
    photoKB(ctx,A,W/2,H*.255,W*.42,W*.30,eo(t/0.45),18,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.20});
    textPlate(ctx,H*.665,H*.36,.46);
    blockProv(ctx,D,H*.665,eo((t-.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32},'القاهرة');
  });
  sheen(ctx,t,{period:6.6,alpha:.18,off:.2});
  goldMotes(ctx,t,16,{alpha:.34});
  vignette(ctx,.44); grain(ctx,.022);
}});

/* ============ v61 — ١٠ قوالب على الخلفيات الجديدة ============ */
var NEWBG=[];

/* ١) بوابة الحديقة — البوابة بتتفتح والورد بيدخل */
NEWBG.push({id:'nb_garden', premium:true, motion:true, name:'بوابة الحديقة', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'nb-garden-arch.jpg',{warm:.14,top:'rgba(16,22,12,.34)',bottom:'rgba(10,14,8,.56)'},t,{pan:12,period:16,z0:1.06,z1:1.14});
  /* نور البوابة بيكبر كأنها بتتفتح */
  var op=eo(t/4.0);
  ctx.save(); ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=rg(ctx,W*.5,H*.52,W*.06,W*.5,H*.52,W*(0.18+0.30*op),[[0,'rgba(255,246,214,'+(0.26+0.24*op).toFixed(3)+')'],[.5,'rgba(226,240,190,'+(0.10+0.10*op).toFixed(3)+')'],[1,'rgba(200,230,170,0)']]);
  ctx.fillRect(0,0,W,H); ctx.restore();
  godRays(ctx,t,{x:W*.5,y:H*.44,angle:-Math.PI*.5,spread:1.6,alpha:.10+0.06*op,w:W*.05,len:H*.9});
  cardDrift(ctx,t,26,16,function(){
    photoKB(ctx,A,W/2,H*.27,W*.42,W*.30,eo(t/0.45),W*.20,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.20});
    textPlate(ctx,H*.665,H*.36,.46);
    block(ctx,D,H*.665,eo((t-.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32});
  });
  sheen(ctx,t,{period:6.4,alpha:.20,off:.2});
  petalsFall(ctx,t,26,{alpha:.75});
  goldMotes(ctx,t,18,{alpha:.38});
  vignette(ctx,.44); grain(ctx,.022);
}});

/* ٢) ممر فاخر — الكارت بيمشي في الممر */
NEWBG.push({id:'nb_aisle', premium:true, motion:true, name:'ممر فاخر', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'nb-luxury-aisle.jpg',{warm:.14,top:'rgba(20,16,10,.34)',bottom:'rgba(12,10,6,.56)'},t,{pan:10,period:16,z0:1.05,z1:1.12});
  /* أنوار الممر بتولّع بالتدريج */
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var i=0;i<6;i++){
    var ph=pf(t/5+i*0.17);
    var y=H*(0.30+0.11*i);
    var a=0.22*Math.max(0,Math.sin(ph*Math.PI));
    ctx.fillStyle=rg(ctx,W*0.5,y,6,W*0.5,y,W*0.42,[[0,'rgba(255,238,190,'+a.toFixed(3)+')'],[1,'rgba(255,220,150,0)']]);
    ctx.fillRect(0,y-H*.06,W,H*.12);
  }
  ctx.restore();
  /* الكارت بيتقدّم في العمق */
  var adv=eo(t/5.5);
  var k=lerp(0.90,1.06,adv);
  ctx.save(); ctx.translate(W/2,H*0.52); ctx.scale(k,k); ctx.translate(-W/2,-H*0.52);
  photoKB(ctx,A,W/2,H*.27,W*.42,W*.30,eo(t/0.45),W*.20,t,{period:16,panX:.026,panY:.018,fx:.5,fy:.20});
  textPlate(ctx,H*.665,H*.36,.48);
  block(ctx,D,H*.665,eo((t-.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32});
  ctx.restore();
  sheen(ctx,t,{period:6.0,alpha:.22,off:.15});
  petalsFall(ctx,t,16,{alpha:.55});
  goldMotes(ctx,t,22,{alpha:.44});
  vignette(ctx,.46); grain(ctx,.022);
}});

/* ٣) طربيزة شمع — الشمع بيرقص والكارت بينور */
NEWBG.push({id:'nb_candle', premium:true, motion:true, name:'طربيزة شمع', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'nb-candle-stage.jpg',{warm:.16,top:'rgba(26,18,10,.30)',bottom:'rgba(16,10,6,.52)'},t,{pan:11,period:16,z0:1.06,z1:1.13});
  var f=flick(t,2.9);
  /* هالة الشمع */
  glowPulse(ctx,W*.30,H*.42,W*.30,'rgba(255,214,150,$A)',.34*f,t,2.9);
  glowPulse(ctx,W*.72,H*.50,W*.24,'rgba(255,206,140,$A)',.26*f,t,5.3);
  cardDrift(ctx,t,22,16,function(){
    /* الكارت بينور مع رفّة الشمع */
    ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=.10+0.12*f;
    ctx.fillStyle=rg(ctx,W/2,H*.60,20,W/2,H*.60,W*.55,[[0,'rgba(255,226,170,.9)'],[1,'rgba(255,200,130,0)']]);
    ctx.fillRect(0,H*.34,W,H*.55); ctx.restore();
    photoKB(ctx,A,W/2,H*.27,W*.42,W*.30,eo(t/0.45),W*.20,t,{period:16,panX:.024,panY:.016,fx:.5,fy:.20});
    textPlate(ctx,H*.665,H*.36,.44);
    block(ctx,D,H*.665,eo((t-.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32});
  });
  sheen(ctx,t,{period:5.4,alpha:.20,off:.4});
  goldMotes(ctx,t,26,{alpha:.50});
  vignette(ctx,.48); grain(ctx,.024);
}});

/* ٤) جدار أوركيد — الكارت بيطلع من بين الزهور */
NEWBG.push({id:'nb_orchids', premium:true, motion:true, name:'جدار أوركيد', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'nb-white-orchids.jpg',{warm:.06,tint:'rgba(255,252,246,.10)',top:'rgba(40,34,26,.22)',bottom:'rgba(30,24,18,.40)'},t,{pan:10,period:16,z0:1.06,z1:1.13});
  /* الكارت بيطلع من بين الزهور: قناع بيتوسّع */
  var g=eo((t-.15)/2.4);
  var cy=H*.52, chFull=H*.62, cwFull=W*.80;
  var ch=Math.max(2,chFull*g), cw=Math.max(2,cwFull*g), ctop=cy-ch/2;
  var pad=Math.max(20,W*.030), photoCY=H*.335, photoH=W*.28;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(W/2-cw/2,ctop,cw,ch,26); ctx.clip();
  ctx.fillStyle='rgba(255,253,247,.92)'; ctx.fillRect(0,0,W,H);
  ctx.fillStyle=rg(ctx,W*.5,H*.3,20,W*.5,H*.45,W*.8,[[0,'rgba(255,255,255,.6)'],[1,'rgba(240,232,214,.5)']]);
  ctx.fillRect(0,0,W,H);
  photoKB(ctx,A,W/2,photoCY,W*.40,photoH,eo(t/0.45),W*.18,t,{period:16,panX:.024,panY:.016,fx:.5,fy:.20});
  /* النص بيتظبط على المساحة الفاضية جوه الكارت (من تحت الصورة لحد حافة الكارت) */
  var textTop=photoCY+photoH/2+14;
  var avail=Math.max(140,(cy+chFull/2)-pad-textTop);
  cardBlock(ctx,D,textTop,cy+chFull/2-pad,eo((t-.35)/1.5),{size:100,dhalf:Math.min(220,cwFull*.30),dsize:40,hsize:31,scrim:false,ink:true,namesW:cwFull-2*pad-14});
  ctx.restore();
  ctx.save(); ctx.strokeStyle=gold(ctx,W*.1,H*.2,W*.9,H*.85); ctx.lineWidth=3; ctx.globalAlpha=eo((t-.3)/1.6);
  ctx.beginPath(); ctx.roundRect(W/2-cwFull/2,cy-chFull/2,cwFull,chFull,26); ctx.stroke(); ctx.restore();
  sheen(ctx,t,{period:7.0,alpha:.16,off:.3});
  petalsFall(ctx,t,18,{alpha:.60,size:.85});
  goldMotes(ctx,t,14,{alpha:.30});
  vignette(ctx,.34); grain(ctx,.020);
}});

NEWBG.push({id:'nb_mirror', premium:true, motion:true, name:'مراية ذهبية', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'nb-gold-mirror.jpg',{warm:.16,top:'rgba(30,22,14,.30)',bottom:'rgba(20,14,8,.52)'},t,{pan:10,period:16,z0:1.06,z1:1.13});
  /* وميض المراية */
  var f=flick(t,6.1);
  glowPulse(ctx,W*.5,H*.33,W*.34,'rgba(255,238,200,$A)',.22*f,t,6.1);
  /* الكارت جوه المراية: انعكاس بيرفّ (إزاحة أفقية بسيطة) */
  var wob=Math.sin(t*1.4)*5;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(W/2,H*.345,W*.215,H*.155,0,0,TAU); ctx.clip();
  ctx.fillStyle='rgba(24,16,10,.92)'; ctx.fillRect(0,0,W,H);
  ctx.translate(wob,0);
  photoKB(ctx,A,W/2,H*.345,W*.40,W*.27,eo(t/0.45),8,t,{period:16,panX:.020,panY:.014,fx:.5,fy:.20});
  ctx.restore();
  ctx.save(); ctx.globalAlpha=eo((t-.3)/1.4);
  ctx.beginPath(); ctx.ellipse(W/2,H*.345,W*.222,H*.162,0,0,TAU);
  ctx.strokeStyle='rgba(40,26,10,.55)'; ctx.lineWidth=14; ctx.stroke();
  ctx.strokeStyle=goldVivid(ctx,W/2-W*.22,H*.19,W/2+W*.22,H*.50); ctx.lineWidth=8; ctx.stroke();
  ctx.restore();
  cardDrift(ctx,t,20,16,function(){
    textPlate(ctx,H*.70,H*.34,.44);
    block(ctx,D,H*.70,eo((t-.6)/1.8),{size:100,dhalf:230,dsize:40,hsize:32,scrim:false,ink:false,maxH:H*.32});
  });
  sheen(ctx,t,{period:5.8,alpha:.22,off:.1});
  goldMotes(ctx,t,18,{alpha:.40});
  vignette(ctx,.44); grain(ctx,.022);
}});

/* ٦) ستارة مخمل — مسرح */
NEWBG.push({id:'nb_velvet', premium:true, motion:true, name:'ستارة مخمل', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'nb-red-velvet.jpg',{warm:.10,tint:'rgba(30,4,10,.28)',top:'rgba(12,2,6,.50)',bottom:'rgba(10,2,5,.62)'},t,{pan:9,period:16,z0:1.05,z1:1.12});
  /* الستارة بتتسحب: الضوء بيكشف المسرح */
  var open=eo((t-.3)/3.2);
  ctx.save(); ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=rg(ctx,W*.5,H*.42,10,W*.5,H*.42,W*(0.10+0.42*open),[[0,'rgba(255,236,190,'+(0.16+0.26*open).toFixed(3)+')'],[1,'rgba(255,200,140,0)']]);
  ctx.fillRect(0,0,W,H); ctx.restore();
  godRays(ctx,t,{x:W*.5,y:-H*.02,angle:Math.PI*.5,spread:1.3,alpha:.12,w:W*.055,len:H*1.1});
  cardDrift(ctx,t,24,16,function(){
    photoKB(ctx,A,W/2,H*.29,W*.44,W*.31,eo(t/0.45),W*.20,t,{period:16,panX:.024,panY:.016,fx:.5,fy:.20});
    textPlate(ctx,H*.675,H*.36,.48);
    block(ctx,D,H*.675,eo((t-.6)/1.8),{size:106,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32});
  });
  sheen(ctx,t,{period:6.2,alpha:.22,off:.25});
  petalsFall(ctx,t,14,{alpha:.50});
  goldMotes(ctx,t,20,{alpha:.42});
  vignette(ctx,.48); grain(ctx,.024);
}});

/* ٧) أقواس ذهبية — الكارت بيمشي في العمق */
NEWBG.push({id:'nb_arches', premium:true, motion:true, name:'أقواس ذهبية', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'nb-gold-arches.jpg',{warm:.20,top:'rgba(34,24,10,.28)',bottom:'rgba(24,16,6,.50)'},t,{pan:9,period:16,z0:1.05,z1:1.12});
  /* عمق: الكارت بيكبر ويطلع لفوق ببطء */
  var adv=0.5-0.5*Math.cos(TAU*t/16);
  var k=lerp(0.94,1.10,adv), dy=lerp(14,-14,adv);
  ctx.save(); ctx.translate(W/2,H*0.55); ctx.scale(k,k); ctx.translate(-W/2,-H*0.55+dy);
  photoKB(ctx,A,W/2,H*.285,W*.42,W*.30,eo(t/0.45),W*.20,t,{period:16,panX:.024,panY:.016,fx:.5,fy:.20});
  textPlate(ctx,H*.675,H*.36,.46);
  block(ctx,D,H*.675,eo((t-.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32});
  ctx.restore();
  sheen(ctx,t,{period:5.6,alpha:.24,off:.35});
  goldMotes(ctx,t,22,{alpha:.46});
  vignette(ctx,.44); grain(ctx,.022);
}});

/* ٨) نجفة — برق بيمشي على الكارت */
NEWBG.push({id:'nb_chandelier', premium:true, motion:true, name:'نجفة', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'nb-chandelier.jpg',{warm:.20,top:'rgba(24,16,6,.34)',bottom:'rgba(14,8,2,.60)'},t,{pan:10,period:16,z0:1.06,z1:1.13});
  var f=flick(t,3.7);
  glowPulse(ctx,W*.5,H*.16,W*.42,'rgba(255,232,180,$A)',.30*f,t,3.7);
  godRays(ctx,t,{x:W*.5,y:H*.12,angle:Math.PI/2,spread:1.8,alpha:.10*f,w:W*.05,len:H*.9,n:7});
  cardDrift(ctx,t,24,16,function(){
    photoKB(ctx,A,W/2,H*.28,W*.44,W*.31,eo(t/0.45),W*.20,t,{period:16,panX:.024,panY:.016,fx:.5,fy:.20,glossPeriod:5});
    textPlate(ctx,H*.675,H*.36,.46);
    block(ctx,D,H*.675,eo((t-.5)/1.8),{size:106,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32});
  });
  sheen(ctx,t,{period:4.8,alpha:.26,off:.2});
  goldMotes(ctx,t,24,{alpha:.46});
  vignette(ctx,.48); grain(ctx,.024);
}});

/* ٩) جدار زهور — الكارت بيطفو */
NEWBG.push({id:'nb_orchidwall', premium:true, motion:true, name:'جدار زهور', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'nb-orchid-wall.jpg',{warm:.10,top:'rgba(26,20,16,.30)',bottom:'rgba(18,14,10,.52)'},t,{pan:12,period:16,z0:1.06,z1:1.13});
  /* طفو: حركة رأسية أوسع من الباقي */
  var fl=Math.sin(TAU*t/16)*18;
  ctx.save(); ctx.translate(0,fl);
  photoKB(ctx,A,W/2,H*.29,W*.42,W*.30,eo(t/0.45),W*.20,t,{period:16,panX:.024,panY:.016,fx:.5,fy:.20});
  textPlate(ctx,H*.675,H*.36,.46);
  block(ctx,D,H*.675,eo((t-.5)/1.8),{size:104,dhalf:240,dsize:42,hsize:33,scrim:false,ink:false,maxH:H*.32});
  ctx.restore();
  sheen(ctx,t,{period:6.8,alpha:.18,off:.4});
  petalsFall(ctx,t,22,{alpha:.70});
  goldMotes(ctx,t,16,{alpha:.34});
  vignette(ctx,.40); grain(ctx,.022);
}});

/* ١٠) حرير عاجي — طيّات بتتحرك */
NEWBG.push({id:'nb_silk', premium:true, motion:true, name:'حرير عاجي', loop:16, draw:function(ctx,t,D,A){
  bgKB(ctx,'nb-silk-ivory.jpg',{warm:.08,tint:'rgba(255,250,240,.10)',top:'rgba(40,32,22,.26)',bottom:'rgba(30,24,16,.44)'},t,{pan:10,period:16,z0:1.06,z1:1.13});
  /* طيّات الحرير بتتحرك على الخلفية نفسها */
  warpBand(ctx,'nb-silk-ivory.jpg',0,H,t,{amp:7,speed:.9,waves:1.2,n:44});
  cardDrift(ctx,t,26,16,function(){
    if(A&&A.media){
      softShadow(ctx,W/2,H*.44,W*.38,H*.10,.30);
      silkStrip(ctx,A.media,W/2,H*.30,W*.66,H*.33,t,{key:'nbsilk',amp:9,waves:1.5,speed:1.4,n:84,round:20,focus:.20});
    }
    textPlate(ctx,H*.70,H*.36,.40);
    block(ctx,D,H*.70,eo((t-.5)/1.8),{size:102,dhalf:230,dsize:40,hsize:32,scrim:false,ink:false,maxH:H*.32});
  });
  sheen(ctx,t,{period:7.2,alpha:.18,off:.25});
  petalsFall(ctx,t,14,{alpha:.45,size:.85});
  goldMotes(ctx,t,16,{alpha:.34});
  vignette(ctx,.36); grain(ctx,.020);
}});

window.FARAH_TEMPLATES = EGYPT.concat(NEWBG, MOTION, T.filter(function(x){ return x.premium && !x.hidden; }));
})();
