
(function(){
'use strict';
var cv=document.getElementById('c');
var ctx=cv.getContext('2d',{alpha:false});
var W=390,H=844,DPR=1;
function resize(){
  DPR=Math.min(window.devicePixelRatio||1,2);
  W=window.innerWidth; H=window.innerHeight;
  cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR);
  ctx.setTransform(DPR,0,0,DPR,0,0);
}
window.addEventListener('resize',resize);
resize();

var ARD='٠١٢٣٤٥٦٧٨٩';
function ar(n){ if(LANG!=='ar') return String(Math.round(n)); return String(Math.round(n)).replace(/[0-9]/g,function(d){return ARD[+d];}); }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function lerp(a,b,t){ return a+(b-a)*t; }
function hash(n){ var x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }
function hashStr(s){ var h=2166136261; for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function shade(hex,amt){
  var m=/^#?([0-9a-f]{6})$/i.exec(hex);
  if(!m) return hex;
  var v=parseInt(m[1],16);
  return 'rgb('+clamp(((v>>16)&255)+amt,0,255)+','+clamp(((v>>8)&255)+amt,0,255)+','+clamp((v&255)+amt,0,255)+')';
}

/* ================= the governorate on its real geography =================
   Every place sits at its own latitude and longitude, projected to the world
   at 130 px per kilometre, so the Nile runs where it runs, the east bank is
   east and the west bank is west, and the villages keep their real spacing. */
var TZ=15, TPX=256*Math.pow(2,TZ);
function merc(lat){ var sn=Math.sin(lat*Math.PI/180); return 0.5-Math.log((1+sn)/(1-sn))/(4*Math.PI); }
function gx(lon){ return (lon+180)/360*TPX; }
function gy(lat){ return merc(lat)*TPX; }
var WORLD={w:gx(32.840),h:gy(25.230)};
var NILE=[[25.245,32.548],[25.293,32.541],[25.340,32.536],[25.400,32.533],[25.450,32.532],
          [25.478,32.536],[25.520,32.540],[25.560,32.528],[25.584,32.519],[25.620,32.530],
          [25.655,32.556],[25.690,32.596],[25.705,32.620],[25.730,32.628],[25.760,32.648],
          [25.800,32.668],[25.830,32.690]];
var NILE_PTS=NILE.map(function(p){ return {x:gx(p[1]),y:gy(p[0])}; });
var RIVER_HALF=46;
function nileX(y){
  var p=NILE_PTS;
  if(y<=p[0].y) return p[0].x;
  if(y>=p[p.length-1].y) return p[p.length-1].x;
  for(var i=1;i<p.length;i++){
    if(y<=p[i].y){ var t=(y-p[i-1].y)/(p[i].y-p[i-1].y); return p[i-1].x+(p[i].x-p[i-1].x)*t; }
  }
  return p[p.length-1].x;
}
function distToNile(x,y){
  var best=1e9;
  for(var i=1;i<NILE_PTS.length;i++){
    var a=NILE_PTS[i-1],b=NILE_PTS[i];
    var dx=b.x-a.x, dy=b.y-a.y, l2=dx*dx+dy*dy||1;
    var t=clamp(((x-a.x)*dx+(y-a.y)*dy)/l2,0,1);
    var px=a.x+t*dx, py=a.y+t*dy, d=(x-px)*(x-px)+(y-py)*(y-py);
    if(d<best) best=d;
  }
  return Math.sqrt(best);
}

var CENTERS=[
  {key:'tiba',name:'مدينة طيبة الجديدة',kind:'مدينة',stops:[
    {n:'طيبة الجديدة',lat:25.7330,lon:32.7660,kind:'town',desert:1}]},
  {key:'zeyneya',name:'مركز الزينية',kind:'مركز',stops:[
    {n:'الزينية',lat:25.7550,lon:32.6900,kind:'town'},
    {n:'الزينية قبلي',lat:25.7450,lon:32.6830},
    {n:'الزينية بحري',lat:25.7660,lon:32.6980},
    {n:'الصعايدة',lat:25.7753,lon:32.7165},
    {n:'العشي',lat:25.7810,lon:32.7240},
    {n:'الدامود بحري',lat:25.7330,lon:32.6780},
    {n:'الدامود قبلي',lat:25.7150,lon:32.6700}]},
  {key:'luxor',name:'قسم الأقصر',kind:'قسم',stops:[
    {n:'الأقصر',lat:25.7010,lon:32.6420,kind:'town'},
    {n:'العوامية',lat:25.6830,lon:32.6330},
    {n:'الكرنك القديم',lat:25.7215,lon:32.6620},
    {n:'الكرنك الجديدة',lat:25.7250,lon:32.6690},
    {n:'منشأة العماري',lat:25.6900,lon:32.6530},
    {n:'معبد الكرنك',lat:25.7186,lon:32.6573,kind:'site',site:'karnak'},
    {n:'معبد الأقصر',lat:25.6990,lon:32.6360,kind:'site',site:'luxorTemple'},
    {n:'متحف الأقصر',lat:25.6975,lon:32.6445,kind:'site',site:'luxorMuseum'},
    {n:'متحف التحنيط',lat:25.7030,lon:32.6320,kind:'site',site:'mummification'}]},
  {key:'korna',name:'مركز القرنة',kind:'مركز',stops:[
    {n:'القرنة',lat:25.7150,lon:32.6050,kind:'town'},
    {n:'الأقالتة',lat:25.6830,lon:32.6170},
    {n:'البعيرات',lat:25.6620,lon:32.6020},
    {n:'الشيخ عامر',lat:25.6700,lon:32.5750},
    {n:'الضبعية',lat:25.6900,lon:32.5850},
    {n:'الغربي قامولا',lat:25.6300,lon:32.5700},
    {n:'القبلي قامولا',lat:25.6200,lon:32.5650},
    {n:'المريس',lat:25.6100,lon:32.5600},
    {n:'الملاحية',lat:25.6450,lon:32.5550},
    {n:'سوزان مبارك',lat:25.6550,lon:32.5720},
    {n:'الدير البحري',lat:25.7379,lon:32.6065,kind:'site',site:'deir'},
    {n:'وادي الملوك',lat:25.7402,lon:32.6014,kind:'site',site:'valley'},
    {n:'الرامسيوم',lat:25.7285,lon:32.6106,kind:'site',site:'ramesseum'}]},
  {key:'biadeya',name:'مركز البياضية',kind:'مركز',stops:[
    {n:'البياضية',lat:25.6480,lon:32.5880,kind:'town'},
    {n:'البغدادي',lat:25.6400,lon:32.5800},
    {n:'الحبيل',lat:25.6350,lon:32.5750},
    {n:'الروافعة الغربية',lat:25.6300,lon:32.5850}]},
  {key:'newluxor',name:'مدينة الأقصر الجديدة',kind:'مدينة',stops:[
    {n:'الأقصر الجديدة',lat:25.6300,lon:32.6900,kind:'town',desert:1}]},
  {key:'arment',name:'مركز أرمنت',kind:'مركز',stops:[
    {n:'أرمنت',lat:25.4780,lon:32.5480,kind:'town'},
    {n:'الدمقراط',lat:25.4950,lon:32.5650},
    {n:'الرزيقات قبلي',lat:25.5050,lon:32.5550},
    {n:'الرزيقات بحري',lat:25.5200,lon:32.5650},
    {n:'الريانية',lat:25.4650,lon:32.5200,star:1},
    {n:'السلام الفرز',lat:25.4700,lon:32.5350},
    {n:'المحاميد قبلي',lat:25.5150,lon:32.5450},
    {n:'المحاميد بحري',lat:25.5300,lon:32.5560}]},
  {key:'tod',name:'مركز الطود',kind:'مركز',stops:[
    {n:'الطود',lat:25.5840,lon:32.5310,kind:'town'},
    {n:'الطود غرب',lat:25.5880,lon:32.5120},
    {n:'العديسات بحري',lat:25.6050,lon:32.5400},
    {n:'العديسات قبلي',lat:25.5950,lon:32.5350},
    {n:'منشية النوبة',lat:25.6120,lon:32.5736},
    {n:'معبد الطود',lat:25.5905,lon:32.5330,kind:'site',site:'todTemple'}]},
  {key:'esna',name:'مركز إسنا',kind:'مركز',stops:[
    {n:'إسنا',lat:25.2930,lon:32.5530,kind:'town'},
    {n:'أصفون',lat:25.3050,lon:32.5450},
    {n:'الترعة',lat:25.3150,lon:32.5400},
    {n:'الحلة',lat:25.3250,lon:32.5480},
    {n:'الحميدات',lat:25.3350,lon:32.5560},
    {n:'الدبابية',lat:25.3450,lon:32.5300,desert:1},
    {n:'الدير',lat:25.3550,lon:32.5450},
    {n:'الشغب',lat:25.3650,lon:32.5520},
    {n:'العضايمة',lat:25.3750,lon:32.5600},
    {n:'الغريرة',lat:25.3850,lon:32.5480},
    {n:'القرايا',lat:25.3950,lon:32.5560},
    {n:'الكلابية',lat:25.4050,lon:32.5650},
    {n:'المساوية',lat:25.4150,lon:32.5520},
    {n:'المعلة',lat:25.4750,lon:32.5161},
    {n:'النجوع بحري',lat:25.4250,lon:32.5450},
    {n:'النجوع قبلي',lat:25.4150,lon:32.5400},
    {n:'النمسا',lat:25.4350,lon:32.5600},
    {n:'الهنادي',lat:25.4450,lon:32.5500},
    {n:'جزيرة راجح',lat:25.3050,lon:32.5650,island:1},
    {n:'زرنيخ',lat:25.2850,lon:32.5800,desert:1},
    {n:'طفنيس',lat:25.3000,lon:32.5900},
    {n:'كومير',lat:25.3200,lon:32.6000},
    {n:'كيمان المطاعنة',lat:25.3400,lon:32.6200,desert:1},
    {n:'بورات المطاعنة',lat:25.3550,lon:32.6300,desert:1},
    {n:'معبد إسنا',lat:25.2932,lon:32.5517,kind:'site',site:'esnaTemple'}]}
];

var BUILD=12;
var STOPS=[];
function buildStops(){
  STOPS=[];
  for(var c=0;c<CENTERS.length;c++){
    var C=CENTERS[c];
    for(var i=0;i<C.stops.length;i++){
      var s=C.stops[i];
      STOPS.push({name:s.n,center:C.name,centerKey:C.key,kind:s.kind||'v',site:s.site||null,
        x:gx(s.lon),y:gy(s.lat),seen:false,desert:!!s.desert,island:!!s.island,star:!!s.star,
        lat:s.lat,lon:s.lon});
    }
  }
  STOPS.sort(function(a,b){ return a.y-b.y||a.x-b.x; });
}
buildStops();

/* spread the places out so no two sit on top of each other, keeping their real order and bank */
function separateStops(){
  var MIN=250;
  for(var it=0; it<80; it++){
    var moved=false;
    for(var i=0;i<STOPS.length;i++){
      for(var j=i+1;j<STOPS.length;j++){
        var a=STOPS[i], b=STOPS[j];
        if(a.site&&b.site) continue;
        var dx=b.x-a.x, dy=b.y-a.y;
        var d=Math.sqrt(dx*dx+dy*dy)||0.01;
        if(d<MIN){
          var push=(MIN-d)/2, ux=dx/d, uy=dy/d;
          if(!a.site){ a.x-=ux*push; a.y-=uy*push; }
          if(!b.site){ b.x+=ux*push; b.y+=uy*push; }
          if(a.site){ b.x+=ux*push*2; b.y+=uy*push*2; }
          if(b.site){ a.x-=ux*push*2; a.y-=uy*push*2; }
          moved=true;
        }
      }
    }
    if(!moved) break;
  }
  for(var k=0;k<STOPS.length;k++){
    var s2=STOPS[k], nx=nileX(s2.y);
    if(Math.abs(s2.x-nx)<RIVER_HALF+28){
      s2.x = (s2.x<nx) ? (nx-RIVER_HALF-28) : (nx+RIVER_HALF+28);
    }
  }
}
separateStops();
var TOTAL_STOPS=STOPS.length;
/* the dawn launch field: the west-bank fields opposite Luxor, where the balloons go up */
var LAUNCH={lat:25.7105,lon:32.5935};
LAUNCH.x=gx(LAUNCH.lon); LAUNCH.y=gy(LAUNCH.lat);

var VNAMES={
 'الأقصر':'Luxor','العوامية':'El-Awamiya','الكرنك القديم':'Karnak El-Qadim','الكرنك الجديدة':'Karnak El-Gedida','منشأة العماري':'Monshaat El-Amari',
 'معبد الكرنك':'Karnak Temple','معبد الأقصر':'Luxor Temple','متحف الأقصر':'Luxor Museum','متحف التحنيط':'Mummification Museum',
 'الدير البحري':'Deir el-Bahari','وادي الملوك':'Valley of the Kings','الرامسيوم':'Ramesseum','معبد الطود':'Tod Temple','معبد إسنا':'Esna Temple',
 'البياضية':'El-Biadeya','البغدادي':'El-Baghdadi','الحبيل':'El-Habil','الروافعة الغربية':'El-Rawafea El-Gharbeya',
 'الطود':'El-Toud','الطود غرب':'El-Toud Gharb','العديسات بحري':'El-Adissat Bahri','العديسات قبلي':'El-Adissat Qibli','منشية النوبة':'Monshiyet El-Nuba',
 'الزينية':'El-Zeiniya','الزينية قبلي':'El-Zeiniya Qibli','الزينية بحري':'El-Zeiniya Bahri','الصعايدة':'El-Saayda','العشي':'El-Ashi','الدامود بحري':'El-Madamud Bahri','الدامود قبلي':'El-Madamud Qibli',
 'القرنة':'El-Qurna','الأقالتة':'El-Aqalta','البعيرات':'El-Bairat','الشيخ عامر':'El-Sheikh Amer','الضبعية':'El-Dabiya','الغربي قامولا':'El-Gharbi Qamula','القبلي قامولا':'El-Qibli Qamula','المريس':'El-Meris','الملاحية':'El-Mallaha','سوزان مبارك':'Suzanne Mubarak',
 'أرمنت':'Arment','الدمقراط':'El-Demqrat','الرزيقات بحري':'El-Rizeiqat Bahri','الرزيقات قبلي':'El-Rizeiqat Qibli','الريانية':'El-Reyaniya','السلام الفرز':'El-Salam El-Farz','المحاميد بحري':'El-Mahamid Bahri','المحاميد قبلي':'El-Mahamid Qibli',
 'إسنا':'Esna','أصفون':'Asfun','الترعة':'El-Tar\'a','الحلة':'El-Hella','الحميدات':'El-Hamidat','الدبابية':'El-Dababiya','الدير':'El-Deir','الشغب':'El-Shaghab','العضايمة':'El-Adaima','الغريرة':'El-Gharira','القرايا':'El-Qaraya','الكلابية':'El-Klabiya','المساوية':'El-Masawiya','المعلة':'El-Ma\'alla','النجوع بحري':'El-Nogu Bahri','النجوع قبلي':'El-Nogu Qibli','النمسا':'El-Nemsa','الهنادي':'El-Hanadi','جزيرة راجح':'Geziret Rageh','زرنيخ':'Zarnikh','طفنيس':'Tafnis','كومير':'Komeir','كيمان المطاعنة':'Kiman El-Mata\'na','بورات المطاعنة':'Bourat El-Mata\'na',
 'طيبة الجديدة':'New Tiba','الأقصر الجديدة':'New Luxor',
 'قسم الأقصر':'Luxor district','مدينة طيبة الجديدة':'New Tiba city','مدينة الأقصر الجديدة':'New Luxor city',
 'مركز الزينية':'El-Zeiniya','مركز القرنة':'El-Qurna','مركز البياضية':'El-Biadeya','مركز الطود':'El-Toud','مركز أرمنت':'Arment','مركز إسنا':'Esna'
};
function vn(s){ return LANG!=='ar' ? (VNAMES[s]||s) : s; }

/* ---------------- save, skins, upgrades ---------------- */
var SAVE_KEY='luxor_tour_save_v1';
var SAVE={coins:0,best:0,bestSeen:0,name:'',up:{burner:0,basket:0,wind:0},skin:'luxor',skins:{luxor:1},lang:'ar'};
var PLATFORM={
  storage:{ get:function(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },
            set:function(k,v){ try{ localStorage.setItem(k,v); }catch(e){} } },
  audio:{ make:function(){ var C=window.AudioContext||window.webkitAudioContext; return C? new C():null; } },
  share:{ send:function(t){ window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank'); } }
};
function loadSave(){
  try{
    var o=JSON.parse(PLATFORM.storage.get(SAVE_KEY)||'{}');
    for(var k in SAVE) if(o[k]!==undefined&&o[k]!==null) SAVE[k]=o[k];
  }catch(e){}
  if(!SAVE.up||typeof SAVE.up!=='object') SAVE.up={burner:0,basket:0,wind:0};
  if(!SAVE.skins||typeof SAVE.skins!=='object') SAVE.skins={luxor:1};
  SAVE.skins.luxor=1;
}
function writeSave(){ try{ PLATFORM.storage.set(SAVE_KEY,JSON.stringify(SAVE)); }catch(e){} }
function upLevel(id){ return SAVE.up[id]||0; }

var SKINS=[
  {id:'luxor',name:'الأقصر',cost:0,sw:'#A8322A',env:['#C4463A','#8E2A22','#F3E2B8','#C08A28'],band:'#F7E4B4',basket:'#7A4B22',text:'الأقصر'},
  {id:'nile',name:'نيل',cost:300,sw:'#2E7E92',env:['#3A93A8','#1D5F73','#DCF1F4','#8ED3DE'],band:'#E8F7F9',basket:'#5C4A2A',text:'الأقصر'},
  {id:'karnak',name:'كرنك',cost:600,sw:'#C08A28',env:['#D19A33','#8A5C18','#FBF0CE','#E8C273'],band:'#FDF0CC',basket:'#6B4320',text:'الأقصر'},
  {id:'night',name:'ليل',cost:1000,sw:'#3A2E6E',env:['#4A3C86','#241C4E','#E8E2FF','#7E6EC4'],band:'#E8E2FF',basket:'#3A2E1A',text:'الأقصر'}
];
function skinData(){
  for(var i=0;i<SKINS.length;i++) if(SKINS[i].id===SAVE.skin) return SKINS[i];
  return SKINS[0];
}
var UPGRADES=[
  {id:'basket',name:'سلة أكبر',desc:'سائحان إضافيان في كل جولة',max:2,cost:function(l){ return 180+l*240; }},
  {id:'burner',name:'موقد أقوى',desc:'صعود أسرع وتحكم أدق',max:2,cost:function(l){ return 150+l*200; }},
  {id:'wind',name:'ريح مواتية',desc:'سرعة طيران أعلى في الجولة',max:2,cost:function(l){ return 200+l*260; }}
];
/* ================= language ================= */
var DICT={
'جولة شروق':'SUNRISE TOUR','بالون':'Balloon',
'الفجر في ميدان الإقلاع غرب الأقصر. السائحون يصلون، والبالون ينتظر. حمّلهم في السلة، ثم حلّق فوق المحافظة: ٧ مراكز و٥٦ قرية بأسمائها، من الزينية شمالًا إلى إسنا جنوبًا، والمعابد في مواضعها.':
 'Dawn at the launch field west of Luxor. The tourists are arriving and the balloon is waiting. Load them into the basket, then fly the governorate: 7 centers and 56 villages by name, from El-Zeiniya in the north to Esna in the south, with the monuments where they stand.',
'الرحلة':'The tour','اركب كل السياح':'Board all tourists','اضغط انطلق للطيران':'Tap take off to fly','جولة فوق ٦٥ مكانًا':'65 places to cross','التحكم':'Controls','اسحب بإصبعك للطيران':'Drag to fly',
'اذهب إلى ميدان الإقلاع':'Go to the launch field','دليل القرى':'Village guide','المتجر':'Shop',
'أفضل جولة:':'Best tour:','محمد حجاج':'Mohammed Hajjaj','واتساب':'WhatsApp',
'نموذج تجريبي مستقل، غير تابع لأي جهة رسمية. الأسماء الإدارية والقرى من مصادر محافظة الأقصر.':
 'An independent demo, not affiliated with any official body. Administrative names and villages follow Luxor governorate sources.',
'نموذج تجريبي مستقل، غير تابع لأي جهة رسمية.':'An independent demo, not affiliated with any official body.',
'هبوط':'Landing','نقطة الجولة':'tour points','جولة جديدة':'New tour','رجوع':'Back',
'المس السائحين ليركبوا البالون':'Tap the tourists to board','انطلق':'Take off','اهبط':'Land',
'سائحين':'tourists','سائح':'tourist','مراكز':'centers','مركز':'center','أماكن':'places','مكان':'place',
'المسافة':'Distance','المراكز المكتملة':'Centers completed','السائحون':'Tourists','الأماكن':'Places seen',
'متجر البالون':'Balloon shop','عملاتك: ':'Your coins: ','الشكل':'Envelope','الترقيات':'Upgrades',
'شراء':'Buy','مملوك':'Owned','مختار':'Selected','اختيار':'Select','السعر ':'Price ',' عملة':' coins',
'تحتاج ':'You need ',' عملة أخرى':' more coins','مكتمل':'Maxed',
'أول مرة ✓':'New ✓','مرة أخرى':'Again','الصوت':'Sound','ميدان الإقلاع':'Launch field',
'سلة أكبر':'Bigger basket','سائحان إضافيان في كل جولة':'Two more tourists each tour',
'موقد أقوى':'Stronger burner','صعود أسرع وتحكم أدق':'Faster climb and sharper control',
'ريح مواتية':'Favourable wind','سرعة طيران أعلى في الجولة':'More speed on the tour',
'الأقصر':'Luxor','نيل':'Nile','كرنك':'Karnak','ليل':'Night',
'أكملت الجولة':'Tour complete','القرية':'Village','المركز':'Center'
};
var LANG=(SAVE.lang==='en')?'en':'ar';
var _dk=null;
function dictKeys(){ if(_dk) return _dk; _dk=Object.keys(DICT).sort(function(a,b){return b.length-a.length;}); return _dk; }
function isEN(){ return LANG!=='ar'; }
function T(s){
  if(!isEN()||!s) return s;
  var k=dictKeys();
  for(var i=0;i<k.length;i++){ if(s.indexOf(k[i])>=0) s=s.split(k[i]).join(DICT[k[i]]); }
  return s;
}
function walkText(node,fn){
  for(var n=node.firstChild;n;n=n.nextSibling){
    if(n.nodeType===3){ var v=fn(n.nodeValue); if(v!==null) n.nodeValue=v; }
    else if(n.nodeType===1){
      var t=n.tagName;
      if(t!=='SCRIPT'&&t!=='STYLE'&&t!=='CANVAS'&&n.id!=='langBtn'&&n.id!=='vName'&&n.id!=='vCenter'&&n.id!=='hereName'&&n.id!=='hereSub') walkText(n,fn);
    }
  }
}
function applyLang(){
  var en=isEN();
  document.documentElement.lang=en?'en':'ar';
  document.documentElement.dir=(typeof langDir==='function'?langDir():(en?'ltr':'rtl'));
  if(document.body) document.body.classList.toggle('en',en);
  var digits='٠١٢٣٤٥٦٧٨٩';
  walkText(document.body,function(v){
    var o=v;
    if(en){
      if(/[ء-ي]/.test(o)) o=T(o);
      o=o.replace(/[٠-٩]/g,function(d){ return String(digits.indexOf(d)); });
    } else {
      o=o.replace(/[0-9]/g,function(d){ return digits.charAt(+d); });
    }
    return o===v?null:o;
  });
  var b=document.getElementById('langBtn'); if(b) b.textContent=isEN()?'ع':'EN';
  try{ paintHUD(); }catch(e){}
  try{ renderGuide(); }catch(e){}
  try{ paintBest(); }catch(e){}
}
function setLang(l){ LANG=(l==='ar')?'ar':l; SAVE.lang=LANG; writeSave(); applyLang(); if(typeof paintMenu==='function') paintMenu(); }
var _lt=0;
function langTick(ts){ if(!isEN()) return; if(ts-_lt<300) return; _lt=ts; applyLang(); }

/* ================= state ================= */

var G={
  mode:'start', t:0, seen:0, dist:0, score:0, coins:0, pax:0, maxPax:6,
  cam:{x:LAUNCH.x,y:LAUNCH.y},
  bal:{x:LAUNCH.x,y:LAUNCH.y,vx:0,vy:0,burn:0,rot:0,alt:0},
  guests:[], drag:null, inp:{x:0,y:0}, lastTap:0, bannerT:0, here:null, zoom:1, landing:0,
  complete:false, adhanDone:false, hintT:0
};
var RNG=Math.random;
function rnd(){ return RNG(); }
function maxPax(){ return 6+upLevel('basket')*2; }
function topSpeed(){ return 252+upLevel('wind')*36; }
function centerOf(key){ for(var i=0;i<CENTERS.length;i++) if(CENTERS[i].key===key) return CENTERS[i]; return CENTERS[0]; }
function resetTour(){
  G.seen=0; G.dist=0; G.score=0; G.coins=0; G.pax=0; G.maxPax=maxPax();
  G.complete=false; G.landing=0; G.hintT=0;
  for(var i=0;i<STOPS.length;i++) STOPS[i].seen=false;
  G.bal.x=LAUNCH.x; G.bal.y=LAUNCH.y; G.bal.vx=0; G.bal.vy=0; G.bal.alt=0; G.bal.burn=0; G.bal.rot=0;
  G.bal.pax=0;
  G.cam.x=LAUNCH.x; G.cam.y=LAUNCH.y;
  G.guests=[];
  var n=G.maxPax, shirts=['#3E7E92','#C8543C','#4A8A5E','#8A5EA8','#C08A28','#3A5A8A','#A85A7A','#5A8A8A'];
  for(var k=0;k<n;k++){
    var a=-0.4+k*(6.2832/(n*1.15));
    G.guests.push({x:LAUNCH.x+Math.cos(a)*265+(rnd()-0.5)*50, y:LAUNCH.y+Math.sin(a)*225+(rnd()-0.5)*50,
                   tx:LAUNCH.x+Math.cos(a)*84, ty:LAUNCH.y+Math.sin(a)*72, state:'walk', ph:rnd()*6.28, shirt:shirts[k%shirts.length]});
  }
}
function showScreen(s){
  ['startScreen','landScreen','guideScreen','storeScreen','placeScreen','settingsScreen','loginScreen'].forEach(function(id){
    var e=document.getElementById(id); if(e) e.classList.add('hidden');
  });
  if(s) document.getElementById(s).classList.remove('hidden');
}
var el=function(id){ return document.getElementById(id); };
function cnt(a,b){ return isEN()?(a+' of '+b):(ar(a)+' من '+ar(b)); }
function mtr(v){ return isEN()?(Math.round(v)+' m'):(ar(v)+' م'); }
/* ================= ten languages ================= */
var LANGS=[{c:'ar',n:'العربية',dir:'rtl'},{c:'en',n:'English',dir:'ltr'},{c:'fr',n:'Français',dir:'ltr'},{c:'de',n:'Deutsch',dir:'ltr'},{c:'es',n:'Español',dir:'ltr'},{c:'it',n:'Italiano',dir:'ltr'},{c:'ru',n:'Русский',dir:'ltr'},{c:'zh',n:'中文',dir:'ltr'},{c:'ja',n:'日本語',dir:'ltr'},{c:'tr',n:'Türkçe',dir:'ltr'}];
var STR={
"جولة شروق":{en:"Sunrise tour",fr:"Tour du lever du soleil",de:"Sonnenaufgangstour",es:"Tour al amanecer",it:"Tour all'alba",ru:"Тур на рассвете",zh:"日出之旅",ja:"日の出ツアー",tr:"Gün doğumu turu"},
"بالون الأقصر":{en:"Luxor Balloon",fr:"Ballon de Louxor",de:"Luxor-Ballon",es:"Globo de Luxor",it:"Pallone di Luxor",ru:"Воздушный шар Луксора",zh:"卢克索热气球",ja:"ルクソール気球",tr:"Luksor Balonu"},
"جولة شروق فوق المحافظة":{en:"A sunrise tour over the governorate",fr:"Une tour au lever du soleil sur le gouvernorat",de:"Eine Sonnenaufgangstour über das Gouvernement",es:"Un recorrido al amanecer por la gobernación",it:"Un giro all'alba sul governatorato",ru:"Тур на рассвете над губернаторством",zh:"黎明时分飞越全省",ja:"県をめぐる日の出の旅",tr:"İl üzerinde gün doğumu turu"},
"ابدأ الرحلة":{en:"Start the tour",fr:"Commencer le tour",de:"Tour starten",es:"Comenzar el recorrido",it:"Inizia il giro",ru:"Начать тур",zh:"开始旅程",ja:"ツアーを開始",tr:"Tura başla"},
"دليل القرى":{en:"Village guide",fr:"Guide des villages",de:"Dorf-Führer",es:"Guía de aldeas",it:"Guida dei villaggi",ru:"Гид по деревням",zh:"村庄指南",ja:"村ガイド",tr:"Köy rehberi"},
"المتجر":{en:"Shop",fr:"Boutique",de:"Shop",es:"Tienda",it:"Negozio",ru:"Магазин",zh:"商店",ja:"ショップ",tr:"Mağaza"},
"إعدادات":{en:"Settings",fr:"Réglages",de:"Einstellungen",es:"Ajustes",it:"Impostazioni",ru:"Настройки",zh:"设置",ja:"設定",tr:"Ayarlar"},
"دخول":{en:"Sign in",fr:"Connexion",de:"Anmelden",es:"Entrar",it:"Accedi",ru:"Вход",zh:"登录",ja:"ログイン",tr:"Giriş"},
"أفضل جولة: ":{en:"Best tour: ",fr:"Meilleur tour : ",de:"Beste Tour: ",es:"Mejor recorrido: ",it:"Miglior giro: ",ru:"Лучший тур: ",zh:"最佳旅程：",ja:"ベストツアー：",tr:"En iyi tur: "},
"اختر مكان الإقلاع":{en:"Choose your take-off place",fr:"Choisissez le lieu de décollage",de:"Startplatz wählen",es:"Elige el lugar de despegue",it:"Scegli il punto di decollo",ru:"Выберите место взлёта",zh:"选择起飞地点",ja:"離陸地点を選ぶ",tr:"Kalkış yerini seç"},
"اكتب اسمك ليظهر في اللعبة":{en:"Type your name to show in the game",fr:"Entrez votre nom pour l'afficher dans le jeu",de:"Namen eingeben, der im Spiel erscheint",es:"Escribe tu nombre para mostrarlo en el juego",it:"Scrivi il tuo nome da mostrare nel gioco",ru:"Введите имя для игры",zh:"输入你的名字",ja:"ゲームに表示する名前",tr:"Oyunda görünecek adınız"},
"اسمك":{en:"Your name",fr:"Votre nom",de:"Dein Name",es:"Tu nombre",it:"Il tuo nome",ru:"Ваше имя",zh:"你的名字",ja:"あなたの名前",tr:"Adınız"},
"حفظ ومتابعة":{en:"Save and continue",fr:"Enregistrer et continuer",de:"Speichern und weiter",es:"Guardar y continuar",it:"Salva e continua",ru:"Сохранить и продолжить",zh:"保存并继续",ja:"保存して続行",tr:"Kaydet ve devam et"},
"متابعة كزائر":{en:"Continue as a guest",fr:"Continuer en invité",de:"Als Gast fortfahren",es:"Continuar como invitado",it:"Continua come ospite",ru:"Продолжить как гость",zh:"以访客身份继续",ja:"ゲストで続行",tr:"Misafir olarak devam"},
"رجوع":{en:"Back",fr:"Retour",de:"Zurück",es:"Atrás",it:"Indietro",ru:"Назад",zh:"返回",ja:"戻る",tr:"Geri"},
"التقدم يُحفظ على هذا الجهاز فقط.":{en:"Progress is saved on this device only.",fr:"La progression est enregistrée sur cet appareil uniquement.",de:"Fortschritt wird nur auf diesem Gerät gespeichert.",es:"El progreso se guarda solo en este dispositivo.",it:"I progressi sono salvati solo su questo dispositivo.",ru:"Прогресс сохраняется только на этом устройстве.",zh:"进度仅保存在本设备。",ja:"進行状況はこの端末にのみ保存されます。",tr:"İlerleme yalnızca bu cihazda saklanır."},
"الصوت":{en:"Sound",fr:"Son",de:"Ton",es:"Sonido",it:"Audio",ru:"Звук",zh:"声音",ja:"サウンド",tr:"Ses"},
"اللغة":{en:"Language",fr:"Langue",de:"Sprache",es:"Idioma",it:"Lingua",ru:"Язык",zh:"语言",ja:"言語",tr:"Dil"},
"إعادة التقدم":{en:"Reset progress",fr:"Réinitialiser",de:"Fortschritt löschen",es:"Reiniciar progreso",it:"Azzera progressi",ru:"Сбросить прогресс",zh:"重置进度",ja:"進行状況をリセット",tr:"İlerlemeyi sıfırla"},
"مسح":{en:"Clear",fr:"Effacer",de:"Löschen",es:"Borrar",it:"Cancella",ru:"Очистить",zh:"清除",ja:"消去",tr:"Temizle"},
"مفتوح":{en:"On",fr:"Activé",de:"An",es:"Activado",it:"Attivo",ru:"Вкл",zh:"开",ja:"オン",tr:"Açık"},
"مغلق":{en:"Off",fr:"Désactivé",de:"Aus",es:"Desactivado",it:"Disattivo",ru:"Выкл",zh:"关",ja:"オフ",tr:"Kapalı"},
"اركب كل السياح":{en:"Board all tourists",fr:"Embarquer tous les touristes",de:"Alle Touristen einsteigen",es:"Subir a todos los turistas",it:"ImbarCa tutti i turisti",ru:"Посадить всех туристов",zh:"全体登船",ja:"全員を乗せる",tr:"Tüm turistleri bindir"},
"انطلق":{en:"Take off",fr:"Décoller",de:"Abheben",es:"Despegar",it:"Decolla",ru:"Взлёт",zh:"起飞",ja:"離陸",tr:"Kalkış"},
"المس السائحين ليركبوا البالون":{en:"Tap the tourists to board",fr:"Touchez les touristes pour embarquer",de:"Touristen antippen zum Einsteigen",es:"Toca a los turistas para subir",it:"Tocca i turisti per salire",ru:"Коснитесь туристов",zh:"点击游客登船",ja:"観光客をタップして搭乗",tr:"Turistlere dokunun"},
"اضغط انطلق للطيران":{en:"Tap take off to fly",fr:"Appuyez sur décoller",de:"Zum Fliegen abheben tippen",es:"Toca despegar para volar",it:"Tocca decolla per volare",ru:"Нажмите взлёт",zh:"点击起飞",ja:"離陸をタップ",tr:"Kalkışa dokun"},
"اهبط":{en:"Land",fr:"Atterrir",de:"Landen",es:"Aterrizar",it:"Atterra",ru:"Приземлиться",zh:"降落",ja:"着陸",tr:"İn"},
"من الداخل":{en:"Inside",fr:"Intérieur",de:"Innen",es:"Dentro",it:"Dentro",ru:"Изнутри",zh:"舱内",ja:"船内",tr:"İçeriden"},
"من الخارج":{en:"Outside",fr:"Extérieur",de:"Außen",es:"Fuera",it:"Fuori",ru:"Снаружи",zh:"舱外",ja:"外から",tr:"Dışarıdan"},
"هبوط":{en:"Landing",fr:"Atterrissage",de:"Landung",es:"Aterrizaje",it:"Atterraggio",ru:"Посадка",zh:"降落",ja:"着陸",tr:"İniş"},
"نقطة الجولة":{en:"Tour score",fr:"Score du tour",de:"Tour-Punkte",es:"Puntos del recorrido",it:"Punti del giro",ru:"Очки тура",zh:"旅程得分",ja:"ツアー得点",tr:"Tur puanı"},
"المستوى":{en:"Level",fr:"Niveau",de:"Level",es:"Nivel",it:"Livello",ru:"Уровень",zh:"关卡",ja:"レベル",tr:"Seviye"},
"المهام":{en:"Missions",fr:"Missions",de:"Missionen",es:"Misiones",it:"Missioni",ru:"Задания",zh:"任务",ja:"ミッション",tr:"Görevler"},
"المهام المكتملة":{en:"Missions done",fr:"Missions réussies",de:"Erledigte Missionen",es:"Misiones completadas",it:"Missioni completate",ru:"Выполнено заданий",zh:"已完成任务",ja:"完了したミッション",tr:"Tamamlanan görevler"},
"مكافأة الوقت":{en:"Time bonus",fr:"Bonus de temps",de:"Zeitbonus",es:"Bonus de tiempo",it:"Bonus tempo",ru:"Бонус за время",zh:"时间奖励",ja:"タイムボーナス",tr:"Süre bonusu"},
"عملاتك: ":{en:"Your coins: ",fr:"Vos pièces : ",de:"Deine Münzen: ",es:"Tus monedas: ",it:"Le tue monete: ",ru:"Ваши монеты: ",zh:"你的金币：",ja:"コイン：",tr:"Paran: "},
"جولة جديدة":{en:"New tour",fr:"Nouveau tour",de:"Neue Tour",es:"Nuevo recorrido",it:"Nuovo giro",ru:"Новый тур",zh:"新旅程",ja:"新しいツアー",tr:"Yeni tur"},
"المستوى التالي":{en:"Next level",fr:"Niveau suivant",de:"Nächstes Level",es:"Siguiente nivel",it:"Livello successivo",ru:"Следующий уровень",zh:"下一关",ja:"次のレベル",tr:"Sonraki seviye"},
"حاول مرة أخرى":{en:"Try again",fr:"Réessayer",de:"Nochmal",es:"Reintentar",it:"Riprova",ru:"Ещё раз",zh:"再试一次",ja:"もう一度",tr:"Tekrar dene"},
"أكملت المستوى":{en:"Level complete",fr:"Niveau terminé",de:"Level geschafft",es:"Nivel completado",it:"Livello completato",ru:"Уровень пройден",zh:"关卡完成",ja:"レベルクリア",tr:"Seviye tamam"},
"انتهى الوقت":{en:"Time is up",fr:"Temps écoulé",de:"Zeit abgelaufen",es:"Se acabó el tiempo",it:"Tempo scaduto",ru:"Время вышло",zh:"时间到",ja:"時間切れ",tr:"Süre doldu"},
"السائحون":{en:"Tourists",fr:"Touristes",de:"Touristen",es:"Turistas",it:"Turisti",ru:"Туристы",zh:"游客",ja:"観光客",tr:"Turistler"},
"الأماكن":{en:"Places",fr:"Lieux",de:"Orte",es:"Lugares",it:"Luoghi",ru:"Места",zh:"地点",ja:"場所",tr:"Yerler"},
"المسافة":{en:"Distance",fr:"Distance",de:"Entfernung",es:"Distancia",it:"Distanza",ru:"Расстояние",zh:"距离",ja:"距離",tr:"Mesafe"},
"المراكز المكتملة":{en:"Centers completed",fr:"Centres terminés",de:"Zentren komplett",es:"Centros completados",it:"Centri completati",ru:"Районы пройдены",zh:"已完成区域",ja:"完了した中心地",tr:"Tamamlanan merkezler"},
"أفضل جولة:":{en:"Best tour:",fr:"Meilleur tour :",de:"Beste Tour:",es:"Mejor recorrido:",it:"Miglior giro:",ru:"Лучший тур:",zh:"最佳旅程：",ja:"ベストツアー：",tr:"En iyi tur:"},
"محمد حجاج":{en:"Mohammed Hajjaj",fr:"Mohammed Hajjaj",de:"Mohammed Hajjaj",es:"Mohammed Hajjaj",it:"Mohammed Hajjaj",ru:"Мохаммед Хаггаг",zh:"Mohammed Hajjaj",ja:"Mohammed Hajjaj",tr:"Mohammed Hajjaj"},
"نموذج تجريبي مستقل، غير تابع لأي جهة رسمية.":{en:"An independent demo, not affiliated with any official body.",fr:"Une démo indépendante, sans affiliation officielle.",de:"Eine unabhängige Demo ohne offizielle Verbindung.",es:"Una demo independiente, sin afiliación oficial.",it:"Una demo indipendente, senza affiliazioni ufficiali.",ru:"Независимая демоверсия, не связанная с официальными органами.",zh:"独立演示，与任何官方机构无关。",ja:"公式機関とは無関係の独立デモです。",tr:"Resmî bir kuruma bağlı olmayan bağımsız bir demo."},
"نموذج تجريبي مستقل، غير تابع لأي جهة رسمية. الأسماء الإدارية والقرى من مصادر محافظة الأقصر.":{en:"An independent demo, not affiliated with any official body. Administrative names and villages follow Luxor governorate sources.",fr:"Une démo indépendante, sans affiliation officielle. Les noms administratifs et les villages proviennent des sources du gouvernorat de Louxor.",de:"Eine unabhängige Demo ohne offizielle Verbindung. Verwaltungsnamen und Dörfer stammen aus Quellen des Gouvernements Luxor.",es:"Una demo independiente, sin afiliación oficial. Los nombres administrativos y las aldeas provienen de fuentes de la gobernación de Luxor.",it:"Una demo indipendente, senza affiliazioni ufficiali. Nomi amministrativi e villaggi provengono da fonti del governatorato di Luxor.",ru:"Независимая демоверсия. Административные названия и деревни — по источникам губернаторства Луксор.",zh:"独立演示，与任何官方机构无关。行政区划与村庄名称来自卢克索省资料。",ja:"公式機関とは無関係の独立デモです。行政区名と村名はルクソール県の資料によります。",tr:"Resmî bir kuruma bağlı olmayan bağımsız bir demo. İdari adlar ve köyler Luksor valiliği kaynaklarına dayanır."},
"واتساب":{en:"WhatsApp",fr:"WhatsApp",de:"WhatsApp",es:"WhatsApp",it:"WhatsApp",ru:"WhatsApp",zh:"WhatsApp",ja:"WhatsApp",tr:"WhatsApp"},
"شراء":{en:"Buy",fr:"Acheter",de:"Kaufen",es:"Comprar",it:"Compra",ru:"Купить",zh:"购买",ja:"購入",tr:"Satın al"},
"مملوك":{en:"Owned",fr:"Possédé",de:"Besitzt",es:"En posesión",it:"Posseduto",ru:"Куплено",zh:"已拥有",ja:"所持",tr:"Sahipsin"},
"مختار":{en:"Selected",fr:"Choisi",de:"Gewählt",es:"Elegido",it:"Scelto",ru:"Выбрано",zh:"已选",ja:"選択中",tr:"Seçili"},
"اختيار":{en:"Select",fr:"Choisir",de:"Wählen",es:"Elegir",it:"Scegli",ru:"Выбрать",zh:"选择",ja:"選択",tr:"Seç"},
"مكتمل":{en:"Maxed",fr:"Au max",de:"Maximum",es:"Al máximo",it:"Al massimo",ru:"Максимум",zh:"已满级",ja:"最大",tr:"Tam"},
"أول مرة ✓":{en:"New ✓",fr:"Nouveau ✓",de:"Neu ✓",es:"Nuevo ✓",it:"Nuovo ✓",ru:"Впервые ✓",zh:"首次 ✓",ja:"初めて ✓",tr:"İlk kez ✓"},
"السعر ":{en:"Price ",fr:"Prix ",de:"Preis ",es:"Precio ",it:"Prezzo ",ru:"Цена ",zh:"价格 ",ja:"価格 ",tr:"Fiyat "},
" عملة":{en:" coins",fr:" pièces",de:" Münzen",es:" monedas",it:" monete",ru:" монет",zh:" 金币",ja:" コイン",tr:" para"},
"تحتاج ":{en:"You need ",fr:"Il vous faut ",de:"Du brauchst ",es:"Necesitas ",it:"Ti servono ",ru:"Нужно ",zh:"需要 ",ja:"必要 ",tr:"Gerekli "},
" عملة أخرى":{en:" more coins",fr:" pièces de plus",de:" weitere Münzen",es:" monedas más",it:" monete in più",ru:" монет",zh:" 金币",ja:" コイン",tr:" para daha"},
"سلة أكبر":{en:"Bigger basket",fr:"Panier plus grand",de:"Größerer Korb",es:"Cesta más grande",it:"Cesto più grande",ru:"Большая корзина",zh:"更大的吊篮",ja:"大きなかご",tr:"Daha büyük sepet"},
"سائحان إضافيان في كل جولة":{en:"Two more tourists each tour",fr:"Deux touristes de plus",de:"Zwei Touristen mehr",es:"Dos turistas más",it:"Due turisti in più",ru:"Ещё два туриста",zh:"每趟多两名游客",ja:"毎回2名増える",tr:"Her turda iki turist fazla"},
"موقد أقوى":{en:"Stronger burner",fr:"Brûleur plus fort",de:"Stärkerer Brenner",es:"Quemador más fuerte",it:"Bruciatore più forte",ru:"Мощная горелка",zh:"更强的燃烧器",ja:"強力バーナー",tr:"Daha güçlü brülör"},
"صعود أسرع وتحكم أدق":{en:"Faster climb and sharper control",fr:"Montée plus rapide",de:"Schnellerer Aufstieg",es:"Ascenso más rápido",it:"Salita più rapida",ru:"Быстрый подъём",zh:"爬升更快",ja:"上昇が速い",tr:"Daha hızlı tırmanış"},
"ريح مواتية":{en:"Favourable wind",fr:"Vent favorable",de:"Günstiger Wind",es:"Viento favorable",it:"Vento favorevole",ru:"Попутный ветер",zh:"顺风",ja:"追い風",tr:"Elverişli rüzgâr"},
"سرعة طيران أعلى في الجولة":{en:"More speed on the tour",fr:"Plus de vitesse",de:"Mehr Tempo",es:"Más velocidad",it:"Più velocità",ru:"Больше скорости",zh:"飞行更快",ja:"速度アップ",tr:"Daha fazla hız"},
"الأقصر":{en:"Luxor",fr:"Louxor",de:"Luxor",es:"Luxor",it:"Luxor",ru:"Луксор",zh:"卢克索",ja:"ルクソール",tr:"Luksor"},
"نيل":{en:"Nile",fr:"Nil",de:"Nil",es:"Nilo",it:"Nilo",ru:"Нил",zh:"尼罗河",ja:"ナイル",tr:"Nil"},
"كرنك":{en:"Karnak",fr:"Karnak",de:"Karnak",es:"Karnak",it:"Karnak",ru:"Карнак",zh:"卡纳克",ja:"カルナック",tr:"Karnak"},
"ليل":{en:"Night",fr:"Nuit",de:"Nacht",es:"Noche",it:"Notte",ru:"Ночь",zh:"夜晚",ja:"夜",tr:"Gece"},
"الشكل":{en:"Envelope",fr:"Enveloppe",de:"Hülle",es:"Envolvente",it:"Involucro",ru:"Оболочка",zh:"球囊",ja:"気球",tr:"Zarf"},
"الترقيات":{en:"Upgrades",fr:"Améliorations",de:"Verbesserungen",es:"Mejoras",it:"Potenzamenti",ru:"Улучшения",zh:"升级",ja:"アップグレード",tr:"Yükseltmeler"},
"متجر البالون":{en:"Balloon shop",fr:"Boutique du ballon",de:"Ballon-Shop",es:"Tienda del globo",it:"Negozio del pallone",ru:"Магазин шара",zh:"气球商店",ja:"気球ショップ",tr:"Balon mağazası"},
"سائحين":{en:"tourists",fr:"touristes",de:"Touristen",es:"turistas",it:"turisti",ru:"туристов",zh:"游客",ja:"観光客",tr:"turist"},
"سائح":{en:"tourist",fr:"touriste",de:"Tourist",es:"turista",it:"turista",ru:"турист",zh:"游客",ja:"観光客",tr:"turist"},
"مراكز":{en:"centers",fr:"centres",de:"Zentren",es:"centros",it:"centri",ru:"районов",zh:"区域",ja:"中心地",tr:"merkez"},
"مركز":{en:"center",fr:"centre",de:"Zentrum",es:"centro",it:"centro",ru:"район",zh:"区域",ja:"中心地",tr:"merkez"},
"أماكن":{en:"places",fr:"lieux",de:"Orte",es:"lugares",it:"luoghi",ru:"мест",zh:"地点",ja:"場所",tr:"yer"},
"مكان":{en:"place",fr:"lieu",de:"Ort",es:"lugar",it:"luogo",ru:"место",zh:"地点",ja:"場所",tr:"yer"},
"ميدان الإقلاع":{en:"Launch field",fr:"Terrain de décollage",de:"Startfeld",es:"Campo de despegue",it:"Campo di decollo",ru:"Стартовое поле",zh:"起飞场",ja:"離陸場",tr:"Kalkış alanı"},
"الرحلة":{en:"The tour",fr:"Le tour",de:"Die Tour",es:"El recorrido",it:"Il giro",ru:"Тур",zh:"旅程",ja:"ツアー",tr:"Tur"},
"جولة فوق ٦٥ مكانًا":{en:"65 places to cross",fr:"65 lieux à survoler",de:"65 Orte",es:"65 lugares",it:"65 luoghi",ru:"65 мест",zh:"65 个地点",ja:"65 か所",tr:"65 yer"},
"التحكم":{en:"Controls",fr:"Commandes",de:"Steuerung",es:"Controles",it:"Comandi",ru:"Управление",zh:"操作",ja:"操作",tr:"Kontrol"},
"اسحب بإصبعك للطيران":{en:"Drag to fly",fr:"Glissez pour voler",de:"Zum Fliegen ziehen",es:"Arrastra para volar",it:"Trascina per volare",ru:"Проведите, чтобы лететь",zh:"滑动飞行",ja:"ドラッグで飛行",tr:"Sürükleyerek uç"},
"اذهب إلى ميدان الإقلاع":{en:"Go to the launch field",fr:"Aller au terrain de décollage",de:"Zum Startfeld",es:"Ir al campo de despegue",it:"Vai al campo di decollo",ru:"К стартовому полю",zh:"前往起飞场",ja:"離陸場へ",tr:"Kalkış alanına git"},
"القرية":{en:"Village",fr:"Village",de:"Dorf",es:"Aldea",it:"Villaggio",ru:"Деревня",zh:"村庄",ja:"村",tr:"Köy"},
"المركز":{en:"Center",fr:"Centre",de:"Zentrum",es:"Centro",it:"Centro",ru:"Район",zh:"区域",ja:"中心地",tr:"Merkez"},
"أهلًا، ":{en:"Welcome, ",fr:"Bienvenue, ",de:"Willkommen, ",es:"Bienvenido, ",it:"Benvenuto, ",ru:"Добро пожаловать, ",zh:"欢迎，",ja:"ようこそ、",tr:"Hoş geldin, "},
"المهمة ":{en:"Mission ",fr:"Mission ",de:"Mission ",es:"Misión ",it:"Missione ",ru:"Задание ",zh:"任务 ",ja:"ミッション ",tr:"Görev "},
" من ":{en:" of ",fr:" sur ",de:" von ",es:" de ",it:" di ",ru:" из ",zh:" / ",ja:" / ",tr:" / "},
" · المستوى ":{en:" · Level ",fr:" · Niveau ",de:" · Level ",es:" · Nivel ",it:" · Livello ",ru:" · Уровень ",zh:" · 关卡 ",ja:" · レベル ",tr:" · Seviye "},
"صوّر ":{en:"Photograph ",fr:"Photographiez ",de:"Fotografiere ",es:"Fotografía ",it:"Fotografa ",ru:"Сфотографируй ",zh:"拍摄 ",ja:"撮影 ",tr:"Fotoğrafla "},
"التقط سائحًا من ":{en:"Pick up a tourist from ",fr:"Prenez un touriste à ",de:"Hol einen Touristen aus ",es:"Recoge un turista en ",it:"Prendi un turista da ",ru:"Заберите туриста из ",zh:"接一位游客自 ",ja:"観光客を乗せる：",tr:"Turist al: "},
"أوصله إلى ":{en:"Deliver them to ",fr:"Déposez-le à ",de:"Bringe ihn nach ",es:"Llévalo a ",it:"Portalo a ",ru:"Доставьте в ",zh:"送他到 ",ja:"送り先：",tr:"Şuraya götür: "}
};

var _keys=null;
function strKeys(){ if(_keys) return _keys; _keys=Object.keys(STR).sort(function(a,b){return b.length-a.length;}); return _keys; }
function T(s){
  if(!s) return s;
  if(LANG==='ar') return s;
  var k=strKeys();
  for(var i=0;i<k.length;i++){
    if(s.indexOf(k[i])>=0){
      var tr=STR[k[i]][LANG]||STR[k[i]].en||k[i];
      s=s.split(k[i]).join(tr);
    }
  }
  return s;
}
function langDir(){ for(var i=0;i<LANGS.length;i++) if(LANGS[i].c===LANG) return LANGS[i].dir; return 'ltr'; }
/* ================= the governorate, drawn as a real map ================= */
var sandTile=null;
function makeSand(){
  var s=180, c=document.createElement('canvas'); c.width=c.height=s;
  var g=c.getContext('2d');
  g.fillStyle='#E6CB96'; g.fillRect(0,0,s,s);
  var r=mulberry32(7);
  for(var i=0;i<900;i++){
    var x=r()*s, y=r()*s, w=1+r()*2.4;
    g.fillStyle='rgba('+(190+r()*40|0)+','+(166+r()*34|0)+','+(120+r()*30|0)+','+(0.25+r()*0.35).toFixed(2)+')';
    g.fillRect(x,y,w,w*0.8);
  }
  for(var j=0;j<26;j++){
    g.fillStyle='rgba(210,186,142,'+(0.10+r()*0.10).toFixed(2)+')';
    g.beginPath(); g.ellipse(r()*s,r()*s,14+r()*30,6+r()*12,r()*3,0,6.2832); g.fill();
  }
  return c;
}
function riverPath(){
  ctx.beginPath();
  ctx.moveTo(NILE_PTS[0].x,NILE_PTS[0].y);
  for(var i=1;i<NILE_PTS.length;i++){
    var a=NILE_PTS[i-1], b=NILE_PTS[i];
    ctx.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2);
  }
  var L=NILE_PTS[NILE_PTS.length-1];
  ctx.lineTo(L.x,L.y);
}
function drawGround(cam){
  if(!sandTile) sandTile=makeSand();
  var pat=ctx.createPattern(sandTile,'repeat');
  ctx.fillStyle=pat||'#DCC08E';
  ctx.fillRect(cam.x-80,cam.y-80,cam.w+160,cam.h+160);
  riverPath();
  ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.strokeStyle='rgba(214,206,150,.5)'; ctx.lineWidth=(300+RIVER_HALF)*2; ctx.stroke();
  ctx.strokeStyle='#A8CB74'; ctx.lineWidth=(390+RIVER_HALF)*2; ctx.stroke();
  ctx.strokeStyle='#98C066'; ctx.lineWidth=(366+RIVER_HALF)*2; ctx.stroke();
}
function drawFields(cam){
  var cell=88;
  var x0=Math.floor(cam.x/cell)*cell, y0=Math.floor(cam.y/cell)*cell;
  var x1=cam.x+cam.w, y1=cam.y+cam.h;
  for(var x=x0;x<x1;x+=cell){
    for(var y=y0;y<y1;y+=cell){
      var d=distToNile(x+cell/2,y+cell/2);
      if(d>372+RIVER_HALF||d<RIVER_HALF*0.62) continue;
      var r=mulberry32(hashStr('f'+x+':'+y));
      var half=cell/2;
      for(var q=0;q<4;q++){
        var qx=x+(q%2)*half, qy=y+Math.floor(q/2)*half;
        if(distToNile(qx+half/2,qy+half/2)>372+RIVER_HALF) continue;
        var crop=r();
        var col=crop<0.28?'#7FB253':(crop<0.52?'#8FBE63':(crop<0.74?'#A3CC78':(crop<0.88?'#C3D98E':'#CBB57C')));
        ctx.fillStyle=col;
        ctx.fillRect(qx-0.6,qy-0.6,half+1.2,half+1.2);
        ctx.strokeStyle='rgba(70,100,40,.16)'; ctx.lineWidth=1;
        for(var f=6;f<half;f+=13){ ctx.beginPath(); ctx.moveTo(qx+1,qy+f); ctx.lineTo(qx+half-1,qy+f); ctx.stroke(); }
        ctx.strokeStyle='rgba(255,255,225,.14)';
        ctx.strokeRect(qx+0.5,qy+0.5,half-1,half-1);
      }
    }
  }
}
function drawDesertEdges(cam){
  var cell=210;
  var x0=Math.floor(cam.x/cell)*cell, y0=Math.floor(cam.y/cell)*cell;
  var x1=cam.x+cam.w, y1=cam.y+cam.h;
  for(var x=x0;x<x1;x+=cell){
    for(var y=y0;y<y1;y+=cell){
      var d=distToNile(x+cell/2,y+cell/2);
      if(d<380||d>1000) continue;
      var r=mulberry32(hashStr('d'+x+':'+y));
      if(r()>0.7) continue;
      var w=90+r()*90, h=12+r()*10, rot=(r()-0.5)*0.5;
      ctx.save(); ctx.translate(x+cell/2,y+cell/2); ctx.rotate(rot);
      ctx.fillStyle='rgba(200,166,110,.30)';
      ctx.beginPath(); ctx.ellipse(0,6,w,h,0,0,6.2832); ctx.fill();
      ctx.fillStyle='rgba(246,224,176,.65)';
      ctx.beginPath(); ctx.ellipse(0,0,w,h,0,0,6.2832); ctx.fill();
      ctx.strokeStyle='rgba(198,166,112,.45)'; ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.moveTo(-w*0.8,2); ctx.quadraticCurveTo(0,-h*1.2,w*0.8,2); ctx.stroke();
      ctx.restore();
    }
  }
}
function drawGroves(cam){
  var cell=120;
  var x0=Math.floor(cam.x/cell)*cell, y0=Math.floor(cam.y/cell)*cell;
  var x1=cam.x+cam.w, y1=cam.y+cam.h;
  for(var x=x0;x<x1;x+=cell){
    for(var y=y0;y<y1;y+=cell){
      var d=distToNile(x+cell/2,y+cell/2);
      if(d<RIVER_HALF+8||d>330) continue;
      var r=mulberry32(hashStr('g'+x+':'+y));
      if(r()>0.55) continue;
      var n=2+Math.floor(r()*3);
      for(var k=0;k<n;k++){
        palmTop(x+10+r()*(cell-20),y+10+r()*(cell-20),0.8+r()*0.5,(x*31+y*7+k*97)|0);
      }
    }
  }
}
function drawNile(cam){
  var top=cam.y-40, bot=cam.y+cam.h+40;
  var g=ctx.createLinearGradient(0,top,0,bot);
  g.addColorStop(0,'#63B4C8'); g.addColorStop(.5,'#57A8BE'); g.addColorStop(1,'#4A97B0');
  riverPath();
  ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.strokeStyle='#E9D3A4'; ctx.lineWidth=(RIVER_HALF+15)*2; ctx.stroke();
  ctx.strokeStyle='#8FBE63'; ctx.lineWidth=(RIVER_HALF+7)*2; ctx.stroke();
  ctx.strokeStyle=g; ctx.lineWidth=RIVER_HALF*2; ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.16)'; ctx.lineWidth=RIVER_HALF*1.1; ctx.stroke();
  var y0=Math.floor(top/46)*46;
  for(var y=y0;y<bot;y+=46){
    var cx=nileX(y);
    if(cx<cam.x-120||cx>cam.x+cam.w+120) continue;
    var r=mulberry32(hashStr('w'+y));
    for(var i=0;i<3;i++){
      var ox=(r()-0.5)*RIVER_HALF*1.5, oy=(r()-0.5)*26;
      ctx.strokeStyle='rgba(255,255,255,'+(0.05+r()*0.09).toFixed(2)+')';
      ctx.lineWidth=1.4;
      ctx.beginPath(); ctx.moveTo(cx+ox-7,y+oy); ctx.quadraticCurveTo(cx+ox,y+oy-2,cx+ox+7,y+oy); ctx.stroke();
    }
  }
}
function felucca(x,y,s,ang){
  ctx.save(); ctx.translate(x,y); ctx.rotate(ang||0); ctx.scale(s,s);
  ctx.fillStyle='rgba(30,60,70,.18)';
  ctx.beginPath(); ctx.ellipse(0,5,17,4,0,0,6.2832); ctx.fill();
  ctx.fillStyle='#F4EAD2';
  ctx.beginPath(); ctx.moveTo(0,-2); ctx.quadraticCurveTo(15,-16,2,-22); ctx.quadraticCurveTo(-3,-12,0,-2); ctx.fill();
  ctx.fillStyle='#8A5230';
  ctx.beginPath(); ctx.moveTo(-11,0); ctx.lineTo(11,0); ctx.lineTo(7,5); ctx.lineTo(-7,5); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawBoats(cam){
  for(var i=0;i<9;i++){
    var y=90+i*640;
    if(y<cam.y-80||y>cam.y+cam.h+80) continue;
    var x=nileX(y)+(i%2?26:-22);
    felucca(x,y,0.9+(i%3)*0.15,(i%2?0.06:-0.05));
  }
}
function houseTop(x,y,s,seed,dome){
  var r=mulberry32(seed|0);
  var w=(15+r()*11)*s, h=(13+r()*9)*s;
  var rot=(r()-0.5)*0.16;
  ctx.save();
  ctx.translate(x,y); ctx.rotate(rot);
  ctx.fillStyle='rgba(58,36,14,.22)';
  ctx.beginPath(); ctx.moveTo(-w/2+4,-h/2+5); ctx.lineTo(w/2+5,-h/2+5); ctx.lineTo(w/2+5,h/2+6); ctx.lineTo(-w/2+4,h/2+6); ctx.closePath(); ctx.fill();
  var wall=r()<0.30?'#FBF1DA':(r()<0.45?'#F0DDB8':'#E7CD9E');
  ctx.fillStyle=wall;
  ctx.fillRect(-w/2,-h/2,w,h);
  ctx.fillStyle=shade(wall,-26);
  ctx.fillRect(-w/2,h/2-h*0.34,w,h*0.34);
  ctx.fillStyle=shade(wall,18);
  ctx.fillRect(-w/2,-h/2,w,Math.max(2,h*0.18));
  if(dome){
    ctx.fillStyle='#EFE7D2';
    ctx.beginPath(); ctx.arc(0,-h/2-1,w*0.26,Math.PI,0); ctx.fill();
    ctx.fillStyle='rgba(70,50,26,.20)';
    ctx.beginPath(); ctx.arc(0,-h/2-1,w*0.26,Math.PI*1.05,Math.PI*1.9); ctx.fill();
  }
  ctx.strokeStyle='rgba(92,62,28,.30)'; ctx.lineWidth=1.2;
  ctx.strokeRect(-w/2,-h/2,w,h);
  ctx.restore();
}
function palmTop(x,y,s,seed){
  var r=mulberry32(seed|0);
  var h=(20+r()*12)*s;
  ctx.save(); ctx.translate(x,y);
  ctx.strokeStyle='rgba(60,40,16,.22)'; ctx.lineWidth=2.4*s;
  ctx.beginPath(); ctx.moveTo(3,2); ctx.lineTo(4,2); ctx.stroke();
  ctx.strokeStyle='#8A6A38'; ctx.lineWidth=1.8*s;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-h*0.5); ctx.stroke();
  ctx.fillStyle='#4E8C46';
  for(var i=0;i<7;i++){
    var a=-Math.PI/2+(i-3)*0.42+(r()-0.5)*0.1;
    ctx.beginPath();
    ctx.moveTo(0,-h*0.5);
    ctx.quadraticCurveTo(Math.cos(a)*h*0.4,-h*0.5+Math.sin(a)*h*0.4,Math.cos(a)*h*0.62,-h*0.5+Math.sin(a)*h*0.62+h*0.12);
    ctx.quadraticCurveTo(Math.cos(a)*h*0.34,-h*0.5+Math.sin(a)*h*0.3,0,-h*0.5);
    ctx.fill();
  }
  ctx.fillStyle='rgba(120,170,80,.35)';
  ctx.beginPath(); ctx.arc(0,-h*0.52,2.2*s,0,6.2832); ctx.fill();
  ctx.restore();
}
function mosqueTop(x,y,s){
  ctx.save(); ctx.translate(x,y);
  ctx.fillStyle='rgba(58,36,14,.22)'; ctx.fillRect(-12*s+4,-8*s+5,24*s,16*s);
  ctx.fillStyle='#EFE7D2'; ctx.fillRect(-11*s,-7*s,22*s,14*s);
  ctx.fillStyle='#DCD2B8'; ctx.fillRect(-11*s,3*s,22*s,4*s);
  ctx.fillStyle='#EFE7D2'; ctx.beginPath(); ctx.arc(0,-1*s,7*s,Math.PI,0); ctx.fill();
  ctx.fillStyle='rgba(90,70,40,.22)'; ctx.beginPath(); ctx.arc(0,-1*s,7*s,Math.PI*1.15,Math.PI*1.85); ctx.fill();
  ctx.fillStyle='#E3D8BE'; ctx.fillRect(8*s,-16*s,3*s,10*s);
  ctx.fillStyle='#C08A28'; ctx.beginPath(); ctx.arc(9.5*s,-17*s,2*s,0,6.2832); ctx.fill();
  ctx.restore();
}
function stoneRect(x,y,w,h,c){
  ctx.fillStyle='rgba(96,64,28,.20)'; ctx.fillRect(x+4,y+5,w,h);
  ctx.fillStyle=c||'#E8D6AE'; ctx.fillRect(x,y,w,h);
  ctx.fillStyle='rgba(255,250,232,.35)'; ctx.fillRect(x,y,w,Math.max(2,h*0.2));
  ctx.fillStyle='rgba(90,66,34,.18)'; ctx.fillRect(x,y+h*0.76,w,h*0.24);
  ctx.strokeStyle='rgba(96,70,36,.4)'; ctx.lineWidth=1; ctx.strokeRect(x,y,w,h);
}
function pylon(x,y,w,h){
  stoneRect(x-w/2,y-h,w/2-2,h);
  stoneRect(x+w/2-2,y-h,w/2-2,h);
  ctx.fillStyle='rgba(60,42,18,.35)'; ctx.fillRect(x-3,y-h,6,h);
}
function columnsGrid(x,y,cols,rows,gap,c){
  for(var i=0;i<cols;i++) for(var j=0;j<rows;j++){
    ctx.fillStyle=c||'#D6C098';
    ctx.beginPath(); ctx.arc(x+i*gap,y+j*gap,3.4,0,6.2832); ctx.fill();
    ctx.fillStyle='rgba(80,58,28,.35)';
    ctx.beginPath(); ctx.arc(x+i*gap+1,y+j*gap+1.4,2.4,0,6.2832); ctx.fill();
  }
}
function siteKarnak(x,y){
  ctx.fillStyle='rgba(90,62,30,.28)'; ctx.fillRect(x-38,y-14,84,62);
  ctx.fillStyle='#E2CEA2'; ctx.fillRect(x-42,y-20,84,64);
  ctx.strokeStyle='rgba(110,76,34,.55)'; ctx.lineWidth=2.4; ctx.strokeRect(x-42,y-20,84,64);
  ctx.fillStyle='#D3B682'; ctx.fillRect(x-34,y-16,22,26); ctx.fillRect(x+12,y-16,22,26);
  ctx.fillStyle='rgba(120,86,40,.35)'; ctx.fillRect(x-34,y+4,22,6); ctx.fillRect(x+12,y+4,22,6);
  ctx.fillStyle='#B89A66'; ctx.fillRect(x-12,y-16,24,20);
  ctx.fillStyle='#E8B84A';
  ctx.beginPath(); ctx.moveTo(x-24,y-24); ctx.lineTo(x-20,y-8); ctx.lineTo(x-28,y-8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x+24,y-24); ctx.lineTo(x+28,y-8); ctx.lineTo(x+20,y-8); ctx.closePath(); ctx.fill();
  columnsGrid(x-26,y+16,6,3,11,'#D8C296');
  ctx.fillStyle='#6FB6C8';
  ctx.beginPath(); ctx.ellipse(x+24,y+34,15,9,0.15,0,6.2832); ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.4)'; ctx.lineWidth=1.6; ctx.stroke();
}
function siteLuxorTemple(x,y){
  stoneRect(x-26,y-10,52,44,'#D9C69C');
  pylon(x,y-10,30,18);
  columnsGrid(x-14,y+8,3,2,14);
  ctx.fillStyle='#C08A28';
  ctx.beginPath(); ctx.moveTo(x-30,y-34); ctx.lineTo(x-26,y-12); ctx.lineTo(x-34,y-12); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x+30,y-30); ctx.lineTo(x+34,y-12); ctx.lineTo(x+26,y-12); ctx.closePath(); ctx.fill();
}
function siteMuseum(x,y){
  ctx.fillStyle='rgba(70,48,22,.22)'; ctx.fillRect(x-22,y-6,46,26);
  ctx.fillStyle='#E7E0CE'; ctx.fillRect(x-24,y-8,48,24);
  ctx.fillStyle='#9FB6BE'; ctx.fillRect(x-20,y-5,40,10);
  ctx.fillStyle='rgba(255,255,255,.55)'; ctx.fillRect(x-20,y-5,40,4);
  ctx.fillStyle='#C9BFA6'; ctx.fillRect(x-24,y+12,48,4);
  ctx.strokeStyle='rgba(96,70,36,.35)'; ctx.lineWidth=1; ctx.strokeRect(x-24,y-8,48,24);
}
function siteDeir(x,y){
  ctx.fillStyle='rgba(150,120,80,.45)';
  ctx.beginPath(); ctx.moveTo(x-54,y+22); ctx.quadraticCurveTo(x-10,y-34,x+50,y+22); ctx.closePath(); ctx.fill();
  for(var i=0;i<3;i++){
    stoneRect(x-26+i*4,y-6+i*9,52-i*8,7,'#DCC79E');
    columnsGrid(x-20+i*4,y-3+i*9,7,1,7,'#EAD9B4');
  }
}
function siteValley(x,y){
  ctx.fillStyle='rgba(160,128,84,.55)';
  ctx.beginPath(); ctx.moveTo(x-56,y+24); ctx.lineTo(x-30,y-26); ctx.lineTo(x-6,y+2); ctx.lineTo(x+16,y-32); ctx.lineTo(x+54,y+24); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(120,92,54,.45)';
  ctx.beginPath(); ctx.moveTo(x-6,y+2); ctx.lineTo(x+16,y-32); ctx.lineTo(x+54,y+24); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#3B2A14';
  for(var i=0;i<5;i++){ var px=x-30+i*13; ctx.fillRect(px,y+6+(i%2)*5,6,8); }
}
function siteRamesseum(x,y){
  stoneRect(x-30,y-4,60,34,'#D3BC92');
  columnsGrid(x-22,y+6,5,2,11);
  ctx.fillStyle='#C9B189';
  ctx.beginPath(); ctx.ellipse(x+16,y+26,13,6,-0.3,0,6.2832); ctx.fill();
  ctx.fillStyle='rgba(80,58,28,.3)'; ctx.fillRect(x-34,y+30,68,4);
}
function siteTempleSmall(x,y){
  stoneRect(x-20,y-6,40,32,'#D8C398');
  pylon(x,y-6,24,14);
  columnsGrid(x-12,y+8,3,2,11);
}
var SITE_DRAW={karnak:siteKarnak,luxorTemple:siteLuxorTemple,luxorMuseum:siteMuseum,
  mummification:siteMuseum,deir:siteDeir,valley:siteValley,ramesseum:siteRamesseum,
  todTemple:siteTempleSmall,esnaTemple:siteTempleSmall};
function villageTop(s){
  var seed=hashStr(s.name+'v');
  var r=mulberry32(seed);
  var town=(s.kind==='town');
  var n=town?34+Math.floor(r()*12):17+Math.floor(r()*9);
  var spread=town?78:46;
  for(var i=0;i<n;i++){
    var a=r()*6.2832, rad=Math.sqrt(r())*spread;
    var px=s.x+Math.cos(a)*rad, py=s.y+Math.sin(a)*rad*0.78;
    houseTop(px,py,town?1.28:1.12,(seed+i*97)|0,(r()<0.26));
  }
  if(town) mosqueTop(s.x+10,s.y-26,1.05);
  var palms=town?9:5;
  for(var p=0;p<palms;p++){
    var aa=r()*6.2832, rr=spread*(0.75+r()*0.5);
    palmTop(s.x+Math.cos(aa)*rr,s.y+Math.sin(aa)*rr*0.8,0.85+r()*0.4,(seed+p*31)|0);
  }
}
function drawRoads(cam){
  ctx.strokeStyle='rgba(208,182,132,.75)'; ctx.lineWidth=7; ctx.lineCap='round';
  for(var i=0;i<STOPS.length;i++){
    var s=STOPS[i];
    if(s.kind!=='town') continue;
    if(s.x<cam.x-300||s.x>cam.x+cam.w+300||s.y<cam.y-300||s.y>cam.y+cam.h+300) continue;
    for(var k=0;k<STOPS.length;k++){
      var t=STOPS[k];
      if(t.centerKey!==s.centerKey||t===s) continue;
      ctx.beginPath(); ctx.moveTo(s.x,s.y);
      ctx.quadraticCurveTo((s.x+t.x)/2+18,(s.y+t.y)/2-14,t.x,t.y);
      ctx.stroke();
    }
  }
}

function drawCliffs(cam){
  var cell=150;
  var x0=Math.floor(cam.x/cell)*cell, y0=Math.floor(cam.y/cell)*cell;
  var x1=cam.x+cam.w, y1=cam.y+cam.h;
  for(var x=x0;x<x1;x+=cell){
    for(var y=y0;y<y1;y+=cell){
      var d=distToNile(x+cell/2,y+cell/2);
      if(d<380||d>820) continue;
      var r=mulberry32(hashStr('c'+x+':'+y));
      if(r()>0.45) continue;
      var w=100+r()*80, h=26+r()*18;
      var cx2=x+cell/2, cy2=y+cell/2;
      ctx.fillStyle='rgba(120,92,54,.22)';
      ctx.beginPath(); ctx.ellipse(cx2+5,cy2+7,w,h,(r()-0.5)*0.4,0,6.2832); ctx.fill();
      ctx.fillStyle='#DDBE86';
      ctx.beginPath(); ctx.ellipse(cx2,cy2,w,h,(r()-0.5)*0.4,0,6.2832); ctx.fill();
      ctx.fillStyle='rgba(255,238,196,.55)';
      ctx.beginPath(); ctx.ellipse(cx2-3,cy2-4,w*0.8,h*0.6,(r()-0.5)*0.4,0,6.2832); ctx.fill();
    }
  }
}

function drawWorld(cam){
  drawGround(cam);
  drawCliffs(cam);
  drawDesertEdges(cam);
  drawFields(cam);
  drawNile(cam);
  drawGroves(cam);
  drawBoats(cam);
  drawRoads(cam);
  var x0=cam.x-90, x1=cam.x+cam.w+90, y0=cam.y-90, y1=cam.y+cam.h+90;
  for(var i=0;i<STOPS.length;i++){
    var s=STOPS[i];
    if(s.x<x0||s.x>x1||s.y<y0||s.y>y1) continue;
    if(s.island){
      ctx.fillStyle='#C9B98A';
      ctx.beginPath(); ctx.ellipse(s.x,s.y,34,20,0.2,0,6.2832); ctx.fill();
    }
    if(s.site){
      var fn=SITE_DRAW[s.site];
      if(fn){ ctx.save(); ctx.translate(s.x,s.y); ctx.scale(2.3,2.3); fn(0,0); ctx.restore(); }
    } else {
      villageTop(s);
    }
  }
  for(var k=0;k<STOPS.length;k++){
    var p=STOPS[k];
    if(p.x<x0-60||p.x>x1+60||p.y<y0-60||p.y>y1+60) continue;
    var label=vn(p.name);
    ctx.font=(p.kind==='town'?'800 13px':(p.site?'700 12px':'600 11.5px'))+' "Segoe UI",Tahoma,sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.direction='rtl';
    var ly=p.y+(p.kind==='town'?52:(p.site?44:38));
    ctx.lineWidth=3.4; ctx.strokeStyle='rgba(30,20,8,.55)';
    ctx.strokeText(label,p.x,ly);
    ctx.fillStyle=p.seen?'#FFF6DC':(p.site?'#FFE9B0':'#FFF3D8');
    ctx.fillText(label,p.x,ly);
    if(p.site){
      ctx.font='600 10px "Segoe UI",Tahoma,sans-serif';
      ctx.strokeStyle='rgba(30,20,8,.5)'; ctx.lineWidth=2.6;
      ctx.strokeText('✦',p.x,ly-15);
      ctx.fillStyle='#E8B84A'; ctx.fillText('✦',p.x,ly-15);
    }
  }
}
/* ================= the balloon: a Luxor envelope, drawn to look real ================= */
function envelopePath(h,w){
  ctx.beginPath();
  ctx.moveTo(0,-h);
  ctx.bezierCurveTo(w*0.52,-h*0.99, w*0.60,-h*0.74, w*0.60,-h*0.44);
  ctx.bezierCurveTo(w*0.60,-h*0.16, w*0.40,-h*0.02, w*0.20,0);
  ctx.lineTo(-w*0.20,0);
  ctx.bezierCurveTo(-w*0.40,-h*0.02, -w*0.60,-h*0.16, -w*0.60,-h*0.44);
  ctx.bezierCurveTo(-w*0.60,-h*0.74, -w*0.52,-h*0.99, 0,-h);
  ctx.closePath();
}
function drawBalloonShadow(x,y,alt){
  var a=0.26*(1-alt*0.55), rr=52*(1+alt*0.55);
  ctx.save();
  ctx.globalAlpha=a;
  ctx.fillStyle='#3A2410';
  ctx.beginPath(); ctx.ellipse(x+26+alt*40,y+18,rr*0.62,rr*0.22,0.05,0,6.2832); ctx.fill();
  ctx.globalAlpha=a*0.55;
  ctx.beginPath(); ctx.ellipse(x+26+alt*40,y+18,rr*0.95,rr*0.34,0.05,0,6.2832); ctx.fill();
  ctx.restore();
}
function drawBalloon(b,t,scale){
  var SK=skinData(), i, k;
  var s=scale||1, h=200*s, w=168*s;
  var burn=b.burn||0;
  var sway=Math.sin(t*0.55)*0.014;
  ctx.save();
  ctx.translate(b.x,b.y);
  ctx.rotate((b.rot||0)+sway);
  var br=1+Math.sin(t*1.3)*0.016;
  ctx.scale(br,2-br);
  envelopePath(h,w);
  ctx.save(); ctx.clip();
  var base=ctx.createLinearGradient(-w*0.6,0,w*0.6,0);
  base.addColorStop(0,shade(SK.env[0],26)); base.addColorStop(.34,SK.env[0]);
  base.addColorStop(.72,SK.env[1]); base.addColorStop(1,shade(SK.env[1],-24));
  ctx.fillStyle=base; ctx.fillRect(-w,-h*1.02,w*2,h*1.1);
  for(i=0;i<10;i++){
    var gx0=-w*0.62+i*(w*1.24/10), gx1=gx0+w*1.24/10;
    var g=ctx.createLinearGradient(gx0,0,gx1,0);
    var even=(i%2===0);
    g.addColorStop(0,even?'rgba(255,236,208,.16)':'rgba(40,10,6,.14)');
    g.addColorStop(.5,even?'rgba(255,236,208,.05)':'rgba(40,10,6,.05)');
    g.addColorStop(1,even?'rgba(40,10,6,.12)':'rgba(255,236,208,.10)');
    ctx.fillStyle=g; ctx.fillRect(gx0,-h*1.02,w*1.24/10,h*1.1);
    ctx.strokeStyle='rgba(60,20,12,.18)'; ctx.lineWidth=1.2*s;
    ctx.beginPath(); ctx.moveTo(gx0,-h); ctx.lineTo(gx0,0); ctx.stroke();
  }
  var bandY=-h*0.62, bandH=h*0.20;
  var bg2=ctx.createLinearGradient(0,bandY,0,bandY+bandH);
  bg2.addColorStop(0,shade(SK.env[2],14)); bg2.addColorStop(.5,SK.env[2]); bg2.addColorStop(1,shade(SK.env[2],-22));
  ctx.fillStyle=bg2; ctx.fillRect(-w,bandY,w*2,bandH);
  ctx.fillStyle='rgba(150,40,32,.55)';
  ctx.fillRect(-w,bandY,w*2,2.6*s); ctx.fillRect(-w,bandY+bandH-2.6*s,w*2,2.6*s);
  for(i=0;i<5;i++){
    var tx=-w*0.42+i*(w*0.21);
    ctx.fillStyle='rgba(214,164,70,.75)'; ctx.fillRect(tx-1.6*s,bandY,3.2*s,bandH);
  }
  var cy=-h*0.86;
  ctx.fillStyle='#E8B84A';
  ctx.beginPath(); ctx.arc(0,cy,10*s,0,6.2832); ctx.fill();
  ctx.fillStyle='rgba(255,238,190,.9)';
  ctx.beginPath(); ctx.arc(-2*s,cy-2*s,4.4*s,0,6.2832); ctx.fill();
  for(i=0;i<3;i++){
    var wing=20*s-i*4*s;
    ctx.fillStyle='rgba(226,176,66,'+(0.85-i*0.16)+')';
    ctx.beginPath();
    ctx.moveTo(6*s,cy-4*s+i*4.4*s);
    ctx.quadraticCurveTo(wing,cy-9*s+i*5*s,wing+7*s,cy+2*s+i*5*s);
    ctx.quadraticCurveTo(12*s,cy+1*s+i*4*s,6*s,cy+1*s+i*4*s);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6*s,cy-4*s+i*4.4*s);
    ctx.quadraticCurveTo(-wing,cy-9*s+i*5*s,-wing-7*s,cy+2*s+i*5*s);
    ctx.quadraticCurveTo(-12*s,cy+1*s+i*4*s,-6*s,cy+1*s+i*4*s);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle='rgba(70,20,12,.30)';
  ctx.font='900 '+(40*s)+'px "Segoe UI",Tahoma,sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.direction='rtl';
  ctx.fillText(SK.text||'الأقصر',0,bandY+bandH*0.56+2.5*s);
  ctx.fillStyle=SK.env[1];
  ctx.fillText(SK.text||'الأقصر',0,bandY+bandH*0.56);
  var sh=ctx.createLinearGradient(-w*0.6,-h*0.2,w*0.62,h*0.2);
  sh.addColorStop(0,'rgba(255,248,222,.34)');
  sh.addColorStop(.24,'rgba(255,248,222,.05)');
  sh.addColorStop(.58,'rgba(30,10,4,.10)');
  sh.addColorStop(1,'rgba(26,8,2,.46)');
  ctx.fillStyle=sh; ctx.fillRect(-w,-h*1.02,w*2,h*1.1);
  ctx.restore();
  envelopePath(h,w);
  ctx.strokeStyle='rgba(48,16,8,.42)'; ctx.lineWidth=2.2*s; ctx.stroke();
  ctx.fillStyle=shade(SK.band,-6);
  ctx.beginPath();
  ctx.moveTo(-w*0.22,-2*s); ctx.lineTo(w*0.22,-2*s);
  ctx.lineTo(w*0.17,16*s); ctx.lineTo(-w*0.17,16*s); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(40,16,6,.55)';
  ctx.beginPath(); ctx.ellipse(0,15*s,w*0.17,4.2*s,0,0,6.2832); ctx.fill();
  ctx.strokeStyle='rgba(70,52,30,.9)'; ctx.lineWidth=2.4*s;
  ctx.beginPath(); ctx.moveTo(-16*s,16*s); ctx.lineTo(-10*s,44*s); ctx.moveTo(16*s,16*s); ctx.lineTo(10*s,44*s); ctx.stroke();
  ctx.fillStyle='#6E6A62';
  ctx.fillRect(-7*s,40*s,14*s,9*s);
  if(burn>0.05){
    var fl=burn*(0.85+Math.sin(t*22)*0.15);
    var fg=ctx.createRadialGradient(0,34*s,1,0,34*s,26*s*fl);
    fg.addColorStop(0,'rgba(255,246,200,'+(0.95*fl).toFixed(2)+')');
    fg.addColorStop(.45,'rgba(255,168,60,'+(0.75*fl).toFixed(2)+')');
    fg.addColorStop(1,'rgba(255,90,20,0)');
    ctx.fillStyle=fg;
    ctx.beginPath(); ctx.ellipse(0,30*s,10*s*fl,20*s*fl,0,0,6.2832); ctx.fill();
  }
  ctx.strokeStyle='rgba(58,40,22,.85)'; ctx.lineWidth=1.8*s;
  for(k=0;k<4;k++){
    var rx=(k<2?-1:1)*(26*s), ry=(k%2?38*s:42*s);
    ctx.beginPath(); ctx.moveTo(rx,16*s); ctx.lineTo(rx*0.92,ry+40*s); ctx.stroke();
  }
  var bx=-34*s, by=80*s, bw=68*s, bh=40*s;
  ctx.fillStyle='rgba(40,24,10,.28)';
  ctx.beginPath(); ctx.ellipse(2*s,by+bh+5*s,bw*0.52,bh*0.16,0,0,6.2832); ctx.fill();
  var wg=ctx.createLinearGradient(bx,0,bx+bw,0);
  wg.addColorStop(0,'#8A5A2A'); wg.addColorStop(.45,'#A5713A'); wg.addColorStop(1,'#6E4620');
  ctx.fillStyle=wg;
  ctx.beginPath();
  ctx.moveTo(bx,by); ctx.lineTo(bx+bw,by); ctx.lineTo(bx+bw-6*s,by+bh); ctx.lineTo(bx+6*s,by+bh); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(60,36,14,.35)'; ctx.lineWidth=1.1*s;
  for(k=1;k<5;k++){ var yy=by+k*(bh/5); ctx.beginPath(); ctx.moveTo(bx+k*0.4*s,yy); ctx.lineTo(bx+bw-k*0.4*s,yy); ctx.stroke(); }
  var pax=Math.min(6,b.pax||0);
  for(k=0;k<pax;k++){
    var hx=bx+12*s+k*(bw-24*s)/Math.max(1,(pax-1)||1);
    var bob=Math.sin(t*1.7+k*1.3)*1.6*s;
    ctx.fillStyle='#E8C39A';
    ctx.beginPath(); ctx.arc(hx,by-3*s+bob,5.2*s,0,6.2832); ctx.fill();
    ctx.fillStyle='rgba(50,34,20,.85)';
    ctx.beginPath(); ctx.arc(hx,by-5*s+bob,5.2*s,Math.PI*0.95,Math.PI*2.05); ctx.fill();
    ctx.fillStyle='rgba(40,26,14,.5)';
    ctx.beginPath(); ctx.arc(hx+1.4*s,by-1.4*s+bob,2.6*s,0,6.2832); ctx.fill();
  }
  ctx.fillStyle='#C8A06A';
  ctx.beginPath();
  ctx.moveTo(bx-3*s,by); ctx.lineTo(bx+bw+3*s,by); ctx.lineTo(bx+bw+1*s,by-6*s); ctx.lineTo(bx-1*s,by-6*s); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(255,240,210,.35)';
  ctx.fillRect(bx-1*s,by-6*s,bw+2*s,1.6*s);
  ctx.restore();
}
function personTop(x,y,shirt,ph,walk){
  var bob=walk?Math.sin(ph*9)*1.6:Math.sin(ph*2)*0.5;
  ctx.save(); ctx.translate(x,y);
  ctx.fillStyle='rgba(30,20,8,.22)';
  ctx.beginPath(); ctx.ellipse(3,2,7.5,3.4,0,0,6.2832); ctx.fill();
  ctx.strokeStyle='#3E4A5A'; ctx.lineWidth=3; ctx.lineCap='round';
  var sw=walk?Math.sin(ph*9)*3.2:1.6;
  ctx.beginPath(); ctx.moveTo(-1.6,-2); ctx.lineTo(-1.6-sw,-11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1.6,-2); ctx.lineTo(1.6+sw,-11); ctx.stroke();
  ctx.fillStyle=shirt;
  ctx.beginPath();
  ctx.moveTo(-5.4,-10); ctx.quadraticCurveTo(-6.4,-20,-3.6,-23);
  ctx.lineTo(3.6,-23); ctx.quadraticCurveTo(6.4,-20,5.4,-10);
  ctx.quadraticCurveTo(0,-8.4,-5.4,-10); ctx.closePath(); ctx.fill();
  ctx.strokeStyle=shirt; ctx.lineWidth=2.6;
  ctx.beginPath(); ctx.moveTo(-4.6,-20); ctx.lineTo(-6.6,-12+bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4.6,-20); ctx.lineTo(6.6,-12-bob); ctx.stroke();
  ctx.fillStyle='#E8C39A';
  ctx.beginPath(); ctx.arc(0,-27.4+bob*0.4,4.4,0,6.2832); ctx.fill();
  ctx.fillStyle='rgba(48,34,20,.9)';
  ctx.beginPath(); ctx.arc(0,-29+bob*0.4,4.5,Math.PI*0.92,Math.PI*2.08); ctx.fill();
  ctx.restore();
}
/* ================= believable people ================= */
function drawFace(cx,cy,r,skin,hair,opt){
  opt=opt||{};
  var dark=shade(skin,-34), light=shade(skin,18);
  ctx.fillStyle=dark;
  ctx.beginPath(); ctx.ellipse(cx-r*0.94,cy+r*0.06,r*0.17,r*0.24,0,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx+r*0.94,cy+r*0.06,r*0.17,r*0.24,0,0,6.2832); ctx.fill();
  ctx.fillStyle=skin;
  ctx.beginPath();
  ctx.moveTo(cx-r,cy-r*0.30);
  ctx.bezierCurveTo(cx-r,cy-r*1.06,cx+r,cy-r*1.06,cx+r,cy-r*0.30);
  ctx.bezierCurveTo(cx+r,cy+r*0.42,cx+r*0.52,cy+r*0.98,cx,cy+r*1.02);
  ctx.bezierCurveTo(cx-r*0.52,cy+r*0.98,cx-r,cy+r*0.42,cx-r,cy-r*0.30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(140,92,60,.14)';
  ctx.beginPath(); ctx.ellipse(cx-r*0.55,cy+r*0.34,r*0.40,r*0.32,0.2,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx+r*0.55,cy+r*0.34,r*0.40,r*0.32,-0.2,0,6.2832); ctx.fill();
  ctx.strokeStyle=shade(hair,-6); ctx.lineWidth=Math.max(1.6,r*0.13); ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(cx-r*0.58,cy-r*0.30); ctx.quadraticCurveTo(cx-r*0.34,cy-r*0.44,cx-r*0.12,cy-r*0.30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx+r*0.12,cy-r*0.30); ctx.quadraticCurveTo(cx+r*0.34,cy-r*0.44,cx+r*0.58,cy-r*0.30); ctx.stroke();
  var ex=r*0.36, ey=cy-r*0.08, ew=r*0.19, eh=r*0.13;
  ctx.fillStyle='#FBF7F0';
  ctx.beginPath(); ctx.ellipse(cx-ex,ey,ew,eh,0,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx+ex,ey,ew,eh,0,0,6.2832); ctx.fill();
  ctx.fillStyle=opt.eyes||'#4A3A24';
  ctx.beginPath(); ctx.arc(cx-ex,ey,eh*0.72,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(cx+ex,ey,eh*0.72,0,6.2832); ctx.fill();
  ctx.fillStyle='#1E160E';
  ctx.beginPath(); ctx.arc(cx-ex,ey,eh*0.36,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(cx+ex,ey,eh*0.36,0,6.2832); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.92)';
  ctx.beginPath(); ctx.arc(cx-ex+eh*0.24,ey-eh*0.26,eh*0.18,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(cx+ex+eh*0.24,ey-eh*0.26,eh*0.18,0,6.2832); ctx.fill();
  ctx.strokeStyle='rgba(90,60,36,.5)'; ctx.lineWidth=Math.max(1,r*0.06);
  ctx.beginPath(); ctx.moveTo(cx-ex-ew*0.9,ey-eh*0.7); ctx.quadraticCurveTo(cx-ex,ey-eh*1.2,cx-ex+ew*0.9,ey-eh*0.7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx+ex-ew*0.9,ey-eh*0.7); ctx.quadraticCurveTo(cx+ex,ey-eh*1.2,cx+ex+ew*0.9,ey-eh*0.7); ctx.stroke();
  ctx.strokeStyle='rgba(150,100,66,.42)'; ctx.lineWidth=Math.max(1,r*0.07);
  ctx.beginPath(); ctx.moveTo(cx-r*0.05,cy-r*0.04); ctx.quadraticCurveTo(cx-r*0.10,cy+r*0.22,cx-r*0.02,cy+r*0.28); ctx.stroke();
  ctx.fillStyle='rgba(150,100,66,.28)';
  ctx.beginPath(); ctx.ellipse(cx-r*0.12,cy+r*0.30,r*0.09,r*0.05,0,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx+r*0.12,cy+r*0.30,r*0.09,r*0.05,0,0,6.2832); ctx.fill();
  ctx.fillStyle=light;
  ctx.beginPath(); ctx.ellipse(cx,cy+r*0.15,r*0.08,r*0.15,0,0,6.2832); ctx.fill();
  ctx.strokeStyle='rgba(140,70,60,.7)'; ctx.lineWidth=Math.max(1.4,r*0.10);
  ctx.beginPath(); ctx.moveTo(cx-r*0.30,cy+r*0.60); ctx.quadraticCurveTo(cx,cy+r*0.72,cx+r*0.30,cy+r*0.60); ctx.stroke();
  ctx.fillStyle=hair;
  ctx.beginPath();
  ctx.moveTo(cx-r*1.02,cy-r*0.24);
  ctx.bezierCurveTo(cx-r*1.04,cy-r*1.14,cx+r*1.04,cy-r*1.14,cx+r*1.02,cy-r*0.24);
  ctx.bezierCurveTo(cx+r*0.72,cy-r*0.60,cx+r*0.30,cy-r*0.52,cx-r*0.06,cy-r*0.60);
  ctx.bezierCurveTo(cx-r*0.46,cy-r*0.68,cx-r*0.74,cy-r*0.50,cx-r*1.02,cy-r*0.24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.16)'; ctx.lineWidth=Math.max(1,r*0.05);
  for(var i=-2;i<=2;i++){
    ctx.beginPath(); ctx.moveTo(cx+i*r*0.30,cy-r*0.64); ctx.quadraticCurveTo(cx+i*r*0.40,cy-r*0.90,cx+i*r*0.34,cy-r*1.00); ctx.stroke();
  }
  if(opt.beard){
    ctx.fillStyle='rgba(60,44,30,.28)';
    ctx.beginPath();
    ctx.moveTo(cx-r*0.60,cy+r*0.46); ctx.quadraticCurveTo(cx,cy+r*1.14,cx+r*0.60,cy+r*0.46);
    ctx.quadraticCurveTo(cx,cy+r*0.84,cx-r*0.60,cy+r*0.46); ctx.fill();
  }
}
/* ================= first person: the pilot, the burner, the basket ================= */
function drawFirstPerson(){
  var W2=W, H2=H;
  var burn=G.bal.burn||0;
  var sway=Math.sin(G.t*0.8)*0.012;
  var lean=clamp((G.bal.vx||0)/2600,-0.10,0.10);

  /* the underside of the envelope, above your head */
  var eg=ctx.createLinearGradient(0,0,0,H2*0.18);
  eg.addColorStop(0,'#7E241C'); eg.addColorStop(.55,'#A8322A'); eg.addColorStop(1,'rgba(120,40,30,0)');
  ctx.fillStyle=eg;
  ctx.beginPath();
  ctx.moveTo(-10,-10); ctx.lineTo(W2+10,-10); ctx.lineTo(W2+10,H2*0.048);
  ctx.quadraticCurveTo(W2*0.5,H2*0.175,-10,H2*0.048);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(58,14,8,.55)'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(-10,H2*0.048); ctx.quadraticCurveTo(W2*0.5,H2*0.175,W2+10,H2*0.048); ctx.stroke();

  /* the ropes running up to the crown */
  ctx.strokeStyle='rgba(58,40,22,.62)'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(W2*0.14,H2*0.84); ctx.lineTo(W2*0.33,H2*0.10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W2*0.86,H2*0.84); ctx.lineTo(W2*0.67,H2*0.10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W2*0.27,H2*0.86); ctx.lineTo(W2*0.41,H2*0.11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W2*0.73,H2*0.86); ctx.lineTo(W2*0.59,H2*0.11); ctx.stroke();

  /* ---- the burner block hanging over the basket ---- */
  var bx=W2/2+sway*40, by=H2*0.285;
  ctx.save(); ctx.translate(bx,by); ctx.rotate(lean*0.5);
  /* the flame, tied to the controls */
  if(burn>0.22){
    var fl=Math.min(1,burn)*(0.85+Math.sin(G.t*24)*0.15);
    var fg=ctx.createRadialGradient(0,-6,2,0,-6,58*fl);
    fg.addColorStop(0,'rgba(255,250,214,'+(0.95*fl).toFixed(2)+')');
    fg.addColorStop(.4,'rgba(255,178,66,'+(0.8*fl).toFixed(2)+')');
    fg.addColorStop(1,'rgba(255,96,20,0)');
    ctx.fillStyle=fg;
    ctx.beginPath(); ctx.ellipse(0,-10,26*fl,44*fl,0,0,6.2832); ctx.fill();
    ctx.fillStyle='rgba(255,232,170,'+(0.55*fl).toFixed(2)+')';
    ctx.beginPath(); ctx.ellipse(0,-2,9*fl,17*fl,0,0,6.2832); ctx.fill();
  }
  /* the metal frame and its jets */
  ctx.fillStyle='#6E6A62';
  ctx.fillRect(-38,-2,76,16);
  ctx.fillStyle='#8B877E'; ctx.fillRect(-38,-2,76,5);
  ctx.fillStyle='#4E4A44';
  ctx.fillRect(-26,10,10,7); ctx.fillRect(16,10,10,7);
  ctx.fillStyle='#9A958C';
  ctx.fillRect(-34,-14,6,14); ctx.fillRect(28,-14,6,14);
  ctx.restore();

  /* ---- the pilot, seen from behind ---- */
  var px=W2*0.42, py=H2*0.545, bob=Math.sin(G.t*1.1)*2.4;
  ctx.save();
  ctx.translate(px,py+bob);
  ctx.rotate(lean*0.6);
  ctx.scale(1.0,1.0);
  /* arms up to the controls */
  ctx.strokeStyle='#3F5E7A'; ctx.lineWidth=17; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-44,34); ctx.lineTo(-34,-46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44,34); ctx.lineTo(34,-46); ctx.stroke();
  /* gloves on the control lines */
  ctx.fillStyle='#C8A06A';
  ctx.beginPath(); ctx.arc(-34,-52,9,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(34,-52,9,0,6.2832); ctx.fill();
  /* torso: a quilted flight jacket */
  var jg=ctx.createLinearGradient(-60,0,60,0);
  jg.addColorStop(0,'#3A566F'); jg.addColorStop(.45,'#4A6B88'); jg.addColorStop(1,'#2F475C');
  ctx.fillStyle=jg;
  ctx.beginPath();
  ctx.moveTo(-58,150); ctx.lineTo(-52,26);
  ctx.quadraticCurveTo(-46,-14,0,-18);
  ctx.quadraticCurveTo(46,-14,52,26);
  ctx.lineTo(58,150); ctx.closePath(); ctx.fill();
  /* quilting seams */
  ctx.strokeStyle='rgba(20,32,44,.35)'; ctx.lineWidth=2;
  for(var i=-2;i<=2;i++){ ctx.beginPath(); ctx.moveTo(i*22,0); ctx.lineTo(i*24,148); ctx.stroke(); }
  ctx.strokeStyle='rgba(255,255,255,.12)'; ctx.lineWidth=2;
  for(var j=1;j<5;j++){ ctx.beginPath(); ctx.moveTo(-52,j*30); ctx.lineTo(52,j*30); ctx.stroke(); }
  /* collar and harness straps */
  ctx.fillStyle='#2A3E52';
  ctx.beginPath(); ctx.moveTo(-20,-16); ctx.quadraticCurveTo(0,6,20,-16); ctx.quadraticCurveTo(0,-4,-20,-16); ctx.fill();
  ctx.strokeStyle='#8A5A2A'; ctx.lineWidth=9;
  ctx.beginPath(); ctx.moveTo(-30,-6); ctx.lineTo(-22,140); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30,-6); ctx.lineTo(22,140); ctx.stroke();
  /* neck */
  ctx.fillStyle='#C08E64';
  ctx.fillRect(-13,-34,26,20);
  /* head, turned three-quarters so we see his cheek and jaw */
  ctx.fillStyle='#D9A97E';
  ctx.beginPath();
  ctx.moveTo(-30,-58);
  ctx.bezierCurveTo(-30,-92,30,-92,30,-58);
  ctx.bezierCurveTo(30,-32,14,-16,2,-14);
  ctx.bezierCurveTo(-12,-16,-30,-32,-30,-58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(150,100,64,.22)';
  ctx.beginPath(); ctx.ellipse(14,-46,15,20,0.2,0,6.2832); ctx.fill();
  ctx.fillStyle='#C08E64';
  ctx.beginPath(); ctx.ellipse(-30,-56,6,9,0,0,6.2832); ctx.fill();
  ctx.strokeStyle='rgba(60,40,24,.55)'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(18,-64); ctx.quadraticCurveTo(24,-68,29,-64); ctx.stroke();
  ctx.fillStyle='#3A2A1C';
  ctx.beginPath();
  ctx.moveTo(-31,-52); ctx.bezierCurveTo(-34,-90,34,-90,31,-52);
  ctx.bezierCurveTo(24,-74,8,-80,-6,-78);
  ctx.bezierCurveTo(-18,-76,-26,-66,-31,-52);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.18)'; ctx.lineWidth=1.6;
  for(var hh=-2;hh<=2;hh++){ ctx.beginPath(); ctx.moveTo(hh*9,-58); ctx.quadraticCurveTo(hh*11,-72,hh*9,-84); ctx.stroke(); }
  ctx.fillStyle='#2E4A63';
  ctx.beginPath();
  ctx.moveTo(-33,-62);
  ctx.bezierCurveTo(-33,-96,33,-96,33,-62);
  ctx.lineTo(20,-60); ctx.bezierCurveTo(8,-70,-10,-70,-20,-60);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='#24394D';
  ctx.beginPath(); ctx.ellipse(6,-60,30,7,-0.06,0,6.2832); ctx.fill();
  ctx.fillStyle='#8A5A2A';
  ctx.beginPath(); ctx.arc(0,-88,4.6,0,6.2832); ctx.fill();
  /* a warm rim of light from the burner on his shoulders */
  if(burn>0.22){
    ctx.fillStyle='rgba(255,196,110,'+(0.20*burn).toFixed(2)+')';
    ctx.beginPath(); ctx.ellipse(0,-26,58,26,0,0,6.2832); ctx.fill();
  }
  ctx.restore();


  /* ---- the passengers in the basket with him ---- */
  var paxN=Math.min(3,Math.max(1,G.pax||1));
  var shirts=['#C8543C','#4A8A5E','#8A5EA8'];
  for(var q=0;q<paxN;q++){
    var qx=W2*(0.615+q*0.115), qy=H2*0.735+Math.sin(G.t*1.4+q)*2.2;
    ctx.save(); ctx.translate(qx,qy); ctx.scale(0.78,0.78);
    ctx.fillStyle=shirts[q%3];
    ctx.beginPath();
    ctx.moveTo(-30,120); ctx.quadraticCurveTo(-34,-6,0,-12);
    ctx.quadraticCurveTo(34,-6,30,120); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(0,0,0,.14)';
    ctx.beginPath(); ctx.moveTo(-30,120); ctx.quadraticCurveTo(-34,-6,0,-12); ctx.lineTo(0,120); ctx.closePath(); ctx.fill();
    drawFace(0,-52,25,['#E8C39A','#C98A5E','#F2D2AE'][q%3],['#3A2A1A','#5E3E22','#1C1C1C'][q%3],{beard:q===1});
    ctx.fillStyle='rgba(190,140,100,.9)';
    ctx.fillRect(-7,-32,14,10);
    ctx.fillStyle='rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.moveTo(-16,-24); ctx.lineTo(0,-14); ctx.lineTo(16,-24); ctx.lineTo(10,-28); ctx.lineTo(0,-20); ctx.lineTo(-10,-28); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(0,0,0,.14)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-18,20); ctx.quadraticCurveTo(-8,60,-14,110); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18,26); ctx.quadraticCurveTo(10,64,16,112); ctx.stroke();
    ctx.restore();
  }
  /* the control lines running from the burner down into his hands */
  ctx.strokeStyle='rgba(52,38,22,.85)'; ctx.lineWidth=2.6;
  ctx.beginPath(); ctx.moveTo(bx-16,by+18); ctx.lineTo(px-29,py+bob-45); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx+16,by+18); ctx.lineTo(px+29,py+bob-45); ctx.stroke();

  /* ---- the basket rim in the foreground ---- */
  var rimY=H2*0.80, rimH=H2*0.20;
  var wg=ctx.createLinearGradient(0,rimY,0,H2);
  wg.addColorStop(0,'#C08A4E'); wg.addColorStop(.35,'#9A6832'); wg.addColorStop(1,'#5E3C18');
  ctx.fillStyle=wg;
  ctx.beginPath();
  ctx.moveTo(-20,H2+10); ctx.lineTo(-20,rimY+26);
  ctx.quadraticCurveTo(W2*0.5,rimY-20,W2+20,rimY+26);
  ctx.lineTo(W2+20,H2+10); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(70,44,18,.40)'; ctx.lineWidth=2;
  for(var k=1;k<7;k++){
    var yy=rimY+8+k*((H2-rimY)/7);
    ctx.beginPath(); ctx.moveTo(-20,yy); ctx.quadraticCurveTo(W2*0.5,yy-30,W2+20,yy); ctx.stroke();
  }
  ctx.strokeStyle='rgba(255,226,180,.55)'; ctx.lineWidth=3.4;
  ctx.beginPath(); ctx.moveTo(-20,rimY+26); ctx.quadraticCurveTo(W2*0.5,rimY-20,W2+20,rimY+26); ctx.stroke();
}
/* ================= the minimap: where you are, where you are going ================= */
var MMB={x0:0,y0:0,x1:0,y1:0,ready:false};
function mmBounds(){
  if(MMB.ready) return;
  var x0=1e12,y0=1e12,x1=-1e12,y1=-1e12;
  for(var i=0;i<STOPS.length;i++){ var s=STOPS[i];
    if(s.x<x0)x0=s.x; if(s.x>x1)x1=s.x; if(s.y<y0)y0=s.y; if(s.y>y1)y1=s.y; }
  var px=(x1-x0)*0.10, py=(y1-y0)*0.10;
  MMB={x0:x0-px,y0:y0-py,x1:x1+px,y1:y1+py,ready:true};
}
function drawMinimap(){
  mmBounds();
  var S=Math.min(120,Math.round(W*0.31));
  var px=10, py=H-S-104, r=14;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(px+r,py); ctx.lineTo(px+S-r,py); ctx.quadraticCurveTo(px+S,py,px+S,py+r);
  ctx.lineTo(px+S,py+S-r); ctx.quadraticCurveTo(px+S,py+S,px+S-r,py+S);
  ctx.lineTo(px+r,py+S); ctx.quadraticCurveTo(px,py+S,px,py+S-r);
  ctx.lineTo(px,py+r); ctx.quadraticCurveTo(px,py,px+r,py); ctx.closePath();
  var mg=ctx.createLinearGradient(px,py,px+S,py+S);
  mg.addColorStop(0,'#EBD5A2'); mg.addColorStop(.5,'#CFDD9A'); mg.addColorStop(1,'#E4C994');
  ctx.fillStyle=mg; ctx.fill();
  ctx.strokeStyle='rgba(120,84,40,.65)'; ctx.lineWidth=1.6; ctx.stroke();
  ctx.clip();
  var pad=9;
  var w=(MMB.x1-MMB.x0), h=(MMB.y1-MMB.y0);
  var sc=Math.min((S-pad*2)/w,(S-pad*2)/h);
  var ox=px+pad+((S-pad*2)-w*sc)/2, oy=py+pad+((S-pad*2)-h*sc)/2;
  function mx(x){ return ox+(x-MMB.x0)*sc; }
  function my(y){ return oy+(y-MMB.y0)*sc; }
  ctx.strokeStyle='#57A8BE'; ctx.lineWidth=3.2; ctx.lineJoin='round'; ctx.beginPath();
  for(var i=0;i<NILE_PTS.length;i++){ var p=NILE_PTS[i]; if(i===0) ctx.moveTo(mx(p.x),my(p.y)); else ctx.lineTo(mx(p.x),my(p.y)); }
  ctx.stroke();
  for(var k=0;k<STOPS.length;k++){
    var s2=STOPS[k];
    ctx.fillStyle=s2.site?'#C98A1E':(s2.kind==='town'?'#B23A2C':'rgba(120,90,50,.55)');
    ctx.beginPath(); ctx.arc(mx(s2.x),my(s2.y),s2.site?2.3:(s2.kind==='town'?2.5:1.4),0,6.2832); ctx.fill();
  }
  var m=curMission();
  var t=m?targetOf(m):null;
  if(t){
    var pulse=3.0+Math.sin(G.t*4)*1.2;
    ctx.strokeStyle='#2E8B57'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(mx(t.x),my(t.y),pulse+2.4,0,6.2832); ctx.stroke();
    ctx.fillStyle='#2E8B57'; ctx.beginPath(); ctx.arc(mx(t.x),my(t.y),2.3,0,6.2832); ctx.fill();
  }
  var bx=mx(G.bal.x), by=my(G.bal.y);
  var ang=Math.atan2(G.bal.vy||0,G.bal.vx||0);
  if(!G.bal.vx&&!G.bal.vy) ang=-Math.PI/2;
  ctx.save(); ctx.translate(bx,by); ctx.rotate(ang+Math.PI/2);
  ctx.fillStyle='#FFF8E8'; ctx.strokeStyle='rgba(70,40,16,.9)'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(0,-7); ctx.lineTo(4.8,5); ctx.lineTo(0,2.6); ctx.lineTo(-4.8,5); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
}
/* ================= audio ================= */
var AC=null,master=null,sfxBus=null,musBus=null,noiseBuf=null,windSrc=null,windGain=null,windFilter=null;
var MUTE_KEY='luxor_tour_mute_v1';
var muted=(function(){ try{ return (localStorage.getItem(MUTE_KEY)||'0')==='1'; }catch(e){ return false; } })();
var musicOn=false,mNext=0,mStep=0,lastBurn=0;
var ICON_ON='<svg viewBox="0 0 24 24" width="21" height="21"><path d="M4 9.2h3.1L11.4 6v12L7.1 14.8H4z" fill="#33261A"/><path d="M14.6 8.6a4.6 4.6 0 010 6.8" fill="none" stroke="#33261A" stroke-width="1.7" stroke-linecap="round"/><path d="M17.2 6.1a7.6 7.6 0 010 11.8" fill="none" stroke="#33261A" stroke-width="1.7" stroke-linecap="round" opacity=".65"/></svg>';
var ICON_OFF='<svg viewBox="0 0 24 24" width="21" height="21"><path d="M4 9.2h3.1L11.4 6v12L7.1 14.8H4z" fill="#33261A" opacity=".8"/><path d="M15.4 9.4l4.4 5.2M19.8 9.4l-4.4 5.2" fill="none" stroke="#A8402F" stroke-width="1.9" stroke-linecap="round"/></svg>';
function audioInit(){
  if(AC) return;
  AC=PLATFORM.audio.make(); if(!AC) return;
  master=AC.createGain(); master.gain.value=muted?0:0.9; master.connect(AC.destination);
  sfxBus=AC.createGain(); sfxBus.gain.value=0.95; sfxBus.connect(master);
  musBus=AC.createGain(); musBus.gain.value=0.24; musBus.connect(master);
  var len=Math.floor(AC.sampleRate*2);
  noiseBuf=AC.createBuffer(1,len,AC.sampleRate);
  var d=noiseBuf.getChannelData(0);
  for(var i=0;i<len;i++) d[i]=Math.random()*2-1;
  windSrc=AC.createBufferSource(); windSrc.buffer=noiseBuf; windSrc.loop=true;
  windFilter=AC.createBiquadFilter(); windFilter.type='bandpass'; windFilter.frequency.value=480; windFilter.Q.value=0.7;
  windGain=AC.createGain(); windGain.gain.value=0;
  windSrc.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
  try{ windSrc.start(); }catch(e){}
}
function aNoise(dur,type,freq,q,gain,dest){
  if(!AC||muted) return;
  var s=AC.createBufferSource(); s.buffer=noiseBuf;
  var f=AC.createBiquadFilter(); f.type=type; f.frequency.value=freq; f.Q.value=q;
  var g=AC.createGain(), t=AC.currentTime;
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(gain,t+0.012);
  g.gain.exponentialRampToValueAtTime(0.0008,t+dur);
  s.connect(f); f.connect(g); g.connect(dest||sfxBus); s.start(t); s.stop(t+dur+0.02);
}
function aTone(freq,dur,type,gain,when,dest,slideTo){
  if(!AC||muted) return;
  var o=AC.createOscillator(), g=AC.createGain(), t=when||AC.currentTime;
  o.type=type||'sine'; o.frequency.setValueAtTime(freq,t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t+dur);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(gain,t+0.014);
  g.gain.exponentialRampToValueAtTime(0.0008,t+dur);
  o.connect(g); g.connect(dest||sfxBus); o.start(t); o.stop(t+dur+0.03);
}
function sfxBurner(){
  if(!AC||muted) return; var t=AC.currentTime;
  if(t-lastBurn<0.18) return; lastBurn=t;
  aNoise(0.22,'bandpass',720,0.8,0.10); aTone(118,0.16,'sine',0.05,t,null,76);
}
function sfxBoard(){ if(!AC||muted) return; var t=AC.currentTime; aTone(523.25,0.12,'triangle',0.09,t); aTone(783.99,0.16,'triangle',0.07,t+0.07); }
function sfxPlace(){ if(!AC||muted) return; var t=AC.currentTime; aTone(659.25,0.5,'sine',0.07,t); aTone(987.77,0.6,'sine',0.04,t+0.06); aNoise(0.3,'highpass',1600,0.6,0.03); }
function sfxWin(){ if(!AC||muted) return; var t=AC.currentTime,n=[523.25,587.33,659.25,783.99,880]; for(var i=0;i<n.length;i++) aTone(n[i],0.36,'triangle',0.10,t+i*0.10); }
function sfxAll(){ if(!AC||muted) return; var t=AC.currentTime,n=[659.25,783.99,987.77,1174.66]; for(var i=0;i<n.length;i++) aTone(n[i],0.5,'triangle',0.09,t+i*0.13); }
function sfxAdhan(){
  if(!AC||muted) return;
  var seq=[[440,1.0],[466.16,0.62],[440,0.72],[392,0.86],[349.23,0.95],[392,0.72],[440,1.5]];
  var t=AC.currentTime+0.3;
  for(var i=0;i<seq.length;i++){
    var o=AC.createOscillator(), g=AC.createGain(), lp=AC.createBiquadFilter();
    var lfo=AC.createOscillator(), lg=AC.createGain();
    o.type='sine'; o.frequency.setValueAtTime(seq[i][0],t);
    lfo.frequency.value=5.1; lg.gain.value=3.4; lfo.connect(lg); lg.connect(o.frequency);
    lp.type='lowpass'; lp.frequency.value=1300;
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.045,t+0.2);
    g.gain.linearRampToValueAtTime(0.034,t+seq[i][1]*0.72);
    g.gain.linearRampToValueAtTime(0,t+seq[i][1]);
    o.connect(lp); lp.connect(g); g.connect(sfxBus);
    o.start(t); lfo.start(t); o.stop(t+seq[i][1]+0.06); lfo.stop(t+seq[i][1]+0.06);
    t+=seq[i][1]*0.94;
  }
}
var MUS=[293.66,311.13,369.99,392.00,440.00,466.16,523.25,587.33];
var PHRASE=[0,-1,2,3,-1,4,3,2,1,-1,2,3,4,-1,3,-1];
var MUS_STEP=0.46;
function musStep(step,t){
  var n=PHRASE[step%PHRASE.length];
  if(n>=0) aTone(MUS[n],0.62,'triangle',0.07,t,musBus);
  if(step%8===0) aTone(MUS[0]/2,1.6,'sine',0.055,t,musBus);
  if(step%8===4) aTone(MUS[3]/2,1.0,'sine',0.04,t,musBus);
  if(step%2===0) aNoise(0.10,'lowpass',420,0.8,0.025,musBus);
}
function musicTick(){
  if(!AC||!musicOn||muted) return;
  if(AC.currentTime>mNext-0.15){ while(mNext<AC.currentTime+0.25){ musStep(mStep,mNext); mNext+=MUS_STEP; mStep++; } }
}
function musicStart(){ if(!AC||musicOn) return; musicOn=true; mNext=AC.currentTime+0.1; }
function paintMute(){ var b=el('muteBtn'); if(!b) return; b.innerHTML=muted?ICON_OFF:ICON_ON; b.setAttribute('aria-pressed',muted?'true':'false'); }
function toggleMute(){
  muted=!muted;
  try{ localStorage.setItem(MUTE_KEY,muted?'1':'0'); }catch(e){}
  if(master) master.gain.value=muted?0:0.9;
  paintMute(); if(!muted){ audioInit(); musicStart(); }
}

/* ================= the launch field ================= */
function drawLaunchField(){
  var x=LAUNCH.x, y=LAUNCH.y;
  /* the cleared sand of the field */
  ctx.fillStyle='rgba(230,206,158,.55)';
  ctx.beginPath(); ctx.ellipse(x,y,218,172,0,0,6.2832); ctx.fill();
  ctx.strokeStyle='rgba(180,146,96,.5)'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.ellipse(x,y,218,172,0,0,6.2832); ctx.stroke();
  /* the track the trucks and the tourists came in on */
  ctx.strokeStyle='rgba(198,170,120,.75)'; ctx.lineWidth=16;
  ctx.beginPath(); ctx.moveTo(x-240,y+76); ctx.quadraticCurveTo(x-160,y+38,x-30,y+22); ctx.stroke();
  /* a low fence on the north side */
  ctx.strokeStyle='rgba(150,120,80,.6)'; ctx.lineWidth=2;
  for(var i=-3;i<=3;i++){
    ctx.beginPath(); ctx.moveTo(x+i*48,y-172); ctx.lineTo(x+i*48,y-150); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x-150,y-160); ctx.lineTo(x+150,y-160); ctx.stroke();
  /* the crew tent and a windsock */
  ctx.fillStyle='rgba(30,20,8,.2)'; ctx.fillRect(x+140,y-64,60,44);
  ctx.fillStyle='#F2E6CC'; ctx.fillRect(x+134,y-72,60,44);
  ctx.fillStyle='#C8543C'; ctx.fillRect(x+134,y-72,60,9);
  ctx.strokeStyle='#8A6A44'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(x-170,y-24); ctx.lineTo(x-170,y-108); ctx.stroke();
  ctx.fillStyle='#D9583F';
  ctx.beginPath(); ctx.moveTo(x-170,y-108); ctx.lineTo(x-134,y-100); ctx.lineTo(x-170,y-90); ctx.closePath(); ctx.fill();
  /* the sign */
  ctx.fillStyle='rgba(60,42,24,.55)';
  ctx.fillRect(x-56,y+150,112,30);
  ctx.fillStyle='#FFF6E2';
  ctx.font='700 12px "Segoe UI",Tahoma,sans-serif'; ctx.textAlign='center'; ctx.direction='rtl';
  ctx.fillText(T('ميدان الإقلاع'),x,y+170);
}
function drawGuests(){
  for(var i=0;i<G.guests.length;i++){
    var g=G.guests[i];
    if(g.state==='in') continue;
    personTop(g.x,g.y,g.shirt,g.ph,g.state!=='wait');
  }
}

/* ================= update ================= */
function updateBoard(dt){
  var b=G.bal;
  b.burn=0.25+Math.sin(G.t*3)*0.12;
  for(var i=0;i<G.guests.length;i++){
    var g=G.guests[i];
    if(g.state==='in') continue;
    g.ph+=dt*(g.state==='wait'?1.2:5);
    var tx=g.state==='toBasket'?LAUNCH.x+14:g.tx, ty=g.state==='toBasket'?LAUNCH.y+58:g.ty;
    var dx=tx-g.x, dy=ty-g.y, d=Math.sqrt(dx*dx+dy*dy);
    var sp=g.state==='toBasket'?128:34;
    if(d>2){ g.x+=dx/d*sp*dt; g.y+=dy/d*sp*dt; }
    else if(g.state==='walk') g.state='wait';
    else if(g.state==='toBasket'){ g.state='in'; G.pax++; b.pax=G.pax; sfxBoard(); paintHUD(); }
  }
  if(G.pax>=G.maxPax&&!G.ready){ G.ready=true; paintHUD(); }
}
function boardAll(){
  if(G.mode!=='board') return;
  if(G.pax<G.maxPax){
    for(var i=0;i<G.guests.length;i++) G.guests[i].state='in';
    G.pax=G.maxPax; G.bal.pax=G.pax; G.ready=true;
    paintHUD(); sfxBoard();
    el('boardAllBtn').textContent=T('انطلق');
    el('boardHint').classList.add('hidden');
    return;
  }
  takeOff();
}
function takeOff(){
  G.mode='fly'; G.ready=false;
  G.bal.pax=G.pax;
  sfxBurner(); musicStart();
  el('boardHint').classList.add('hidden');
  el('boardBtns').classList.add('hidden');
  el('boardCount').classList.add('hidden');
  el('flightBtns').classList.remove('hidden');
  el('hud').classList.remove('hidden');
  paintHUD();
  showScreen(null);
}
function markStop(s){
  s.seen=true; G.seen++;
  G.score+=40;
  showBanner(s);
  if(G.seen===TOTAL_STOPS){ G.complete=true; sfxAll(); } else sfxPlace();
  paintHUD();
}
function showBanner(s){
  el('vName').textContent=vn(s.name);
  el('vCenter').textContent=T(s.center);
  el('vTick').textContent=T('أول مرة ✓');
  var b=el('vBanner');
  b.classList.add('show');
  clearTimeout(showBanner._t);
  showBanner._t=setTimeout(function(){ b.classList.remove('show'); },3000);
}
function updateFly(dt){
  var b=G.bal, i;
  var speed=topSpeed();
  b.alt=Math.min(1,b.alt+dt*0.5);
  if(G.drag){
    var m=Math.sqrt(G.inp.x*G.inp.x+G.inp.y*G.inp.y);
    if(m>0.8){
      var k=Math.min(1,m/26);
      b.vx+=(G.inp.x/m)*speed*k*7.2*dt;
      b.vy+=(G.inp.y/m)*speed*k*7.2*dt;
      if(m>4) sfxBurner();
    }
  } else {
    G.inp.x*=0.86; G.inp.y*=0.86;
  }
  var fr=G.drag?0.62:0.46;
  b.vx-=b.vx*Math.min(1,fr*dt); b.vy-=b.vy*Math.min(1,fr*dt);
  b.vy-=15*dt;                       /* the wind off the river drifts north */
  var sp=Math.sqrt(b.vx*b.vx+b.vy*b.vy);
  if(sp>speed){ b.vx*=speed/sp; b.vy*=speed/sp; sp=speed; }
  b.x=clamp(b.x+b.vx*dt,140,WORLD.w-140);
  b.y=clamp(b.y+b.vy*dt,140,WORLD.h-140);
  G.dist+=sp*dt;
  b.rot=clamp(b.vx/800,-0.13,0.13)+Math.sin(G.t*0.8)*0.012;
  b.burn=sp>20?0.75:0.10;
  G.cam.x+=(b.x-G.cam.x)*Math.min(1,dt*2.6);
  G.cam.y+=(b.y-G.cam.y)*Math.min(1,dt*2.6);
  /* crossing a place marks it in the guide */
  for(i=0;i<STOPS.length;i++){
    var s=STOPS[i];
    if(s.seen) continue;
    var ddx=s.x-b.x, ddy=s.y-b.y;
    if(ddx*ddx+ddy*ddy<95*95) markStop(s);
  }
  missionTick(dt);
  G.here=nearestStop();
  if(windGain&&AC){
    var t2=0.02+sp/speed*0.05;
    windGain.gain.value+=(t2-windGain.gain.value)*Math.min(1,dt*2);
    windFilter.frequency.value=420+sp/speed*420;
  }
}
function nearestStop(){
  var best=null,bd=1e9;
  for(var i=0;i<STOPS.length;i++){
    var dx=STOPS[i].x-G.bal.x, dy=STOPS[i].y-G.bal.y, d=dx*dx+dy*dy;
    if(d<bd){ bd=d; best=STOPS[i]; }
  }
  return best;
}
function land(){
  if(G.mode!=='fly') return;
  G.mode='land'; G.landing=0; G.touched=false; G.touchT=0;
  G.bal.vx*=0.25; G.bal.vy*=0.25;
  el('flightBtns').classList.add('hidden');
  el('missionCard').classList.add('hidden');
  el('clock').classList.add('hidden');
  sfxBurner();
}
function updateLand(dt){
  G.landing+=dt;
  G.bal.alt=Math.max(0,G.bal.alt-dt*0.40);
  G.bal.x+=G.bal.vx*dt; G.bal.y+=G.bal.vy*dt;
  G.bal.vx*=0.93; G.bal.vy*=0.93;
  G.bal.rot*=0.94; G.bal.burn=0.05;
  G.cam.x+=(G.bal.x-G.cam.x)*Math.min(1,dt*2.4);
  G.cam.y+=(G.bal.y-G.cam.y)*Math.min(1,dt*2.4);
  if(G.bal.alt<=0.002&&!G.touched){ G.touched=true; G.touchT=0; sfxPlace(); }
  if(G.touched){ G.touchT+=dt; if(G.touchT>1.1) landEnd(); }
}
function landEnd(){
  if(G.mode!=='land') return;
  MIS.active=false;
  var done=MIS.i, total=MIS.list.length;
  SAVE.coins+=Math.round(MIS.score/12);
  if(MIS.score>SAVE.best) SAVE.best=MIS.score;
  writeSave();
  el('landKicker').textContent=T('هبوط');
  el('landScore').textContent=ar(MIS.score);
  el('landRows').innerHTML=
    '<div class="row"><span>'+T('المستوى')+'</span><span>'+ar(MIS.level)+'</span></div>'+
    '<div class="row"><span>'+T('المهام المكتملة')+'</span><span>'+cnt(done,total)+'</span></div>'+
    '<div class="row"><span>'+T('عملاتك: ')+'</span><span>+'+ar(Math.round(MIS.score/12))+' ◉</span></div>';
  el('againBtn').textContent=T('جولة جديدة');
  G.mode='levelend';
  showScreen('landScreen');
  paintBest();
  sfxWin();
}
function finishTour(){
  G.mode='land';
  var centersDone=0;
  for(var i=0;i<CENTERS.length;i++){
    var C=CENTERS[i], all=true;
    for(var j=0;j<STOPS.length;j++) if(STOPS[j].centerKey===C.key&&!STOPS[j].seen){ all=false; break; }
    if(all) centersDone++;
  }
  var score=G.seen*40+centersDone*250+G.pax*60+Math.round(G.dist/40);
  G.score=score;
  var coins=Math.round(score/10);
  G.coins=coins; SAVE.coins+=coins;
  if(score>SAVE.best) SAVE.best=score;
  if(G.seen>SAVE.bestSeen) SAVE.bestSeen=G.seen;
  writeSave();
  el('landKicker').textContent=T(G.complete?'أكملت الجولة':'هبوط');
  el('landScore').textContent=ar(score);
  el('landRows').innerHTML=
    '<div class="row"><span>'+T('الأماكن')+'</span><span>'+cnt(G.seen,TOTAL_STOPS)+'</span></div>'+
    '<div class="row"><span>'+T('المراكز المكتملة')+'</span><span>'+cnt(centersDone,CENTERS.length)+'</span></div>'+
    '<div class="row"><span>'+T('السائحون')+'</span><span>'+ar(G.pax)+'</span></div>'+
    '<div class="row"><span>'+T('المسافة')+'</span><span>'+mtr(G.dist/3)+'</span></div>'+
    '<div class="row"><span>'+T('عملاتك: ')+'</span><span>+'+ar(coins)+' ◉</span></div>';
  showScreen('landScreen');
  el('hud').classList.add('hidden');
  paintBest();
}
function update(dt){
  G.t+=dt;
  if(G.mode==='start'||G.mode==='board') updateBoard(dt);
  else if(G.mode==='fly') updateFly(dt);
  else if(G.mode==='land') updateLand(dt);
  if(musicOn) musicTick();
}

/* ================= render ================= */
function render(){
  var flying=(G.mode==='fly'||G.mode==='land');
  ctx.fillStyle='#B08653'; ctx.fillRect(0,0,W,H);
  var zoom=(G.mode==='fly'||G.mode==='land')?lerp(0.68,0.44,G.bal.alt):0.62;
  var cx=(G.mode==='fly'||G.mode==='land')?G.cam.x:LAUNCH.x;
  var cy=(G.mode==='fly'||G.mode==='land')?G.cam.y:LAUNCH.y-16;
  ctx.save();
  ctx.translate(W/2,H/2); ctx.scale(zoom,zoom); ctx.translate(-cx,-cy);
  var vis={x:cx-W/(2*zoom)-60,y:cy-H/(2*zoom)-60,w:W/zoom+120,h:H/zoom+120};
  drawWorld(vis);
  if(G.mode==='start'||G.mode==='board'){
    drawLaunchField();
    drawGuests();
  }
  /* its shadow on the ground, far below and soft, so it reads as free in the air */
  drawBalloonShadow(G.bal.x,G.bal.y,(G.mode==='fly'||G.mode==='land')?G.bal.alt:0);
  ctx.restore();
  /* the balloon itself, in screen space: big, and floating rather than fixed to the ground */
  if(G.mode==='fly'||G.mode==='land'){
    var haze=0.10+G.bal.alt*0.24;
    var hg=ctx.createLinearGradient(0,0,0,H);
    hg.addColorStop(0,'rgba(198,216,228,'+haze.toFixed(3)+')');
    hg.addColorStop(.55,'rgba(216,214,198,'+(haze*0.72).toFixed(3)+')');
    hg.addColorStop(1,'rgba(228,208,172,'+(haze*0.5).toFixed(3)+')');
    ctx.fillStyle=hg; ctx.fillRect(0,0,W,H);
  }
  var bs=(G.mode==='fly'||G.mode==='land')?0.92:1.02;
  var bobY=Math.sin(G.t*0.9)*3.4;
  var offx=clamp((G.bal.vx||0)/38,-18,18);
  var offy=clamp((G.bal.vy||0)/38,-14,14);
  if(flying&&G.view==='fp'){ drawFirstPerson(); }
  else { drawBalloon({x:W/2+offx,y:H*0.44+bobY+offy,rot:G.bal.rot,burn:G.bal.burn,pax:G.pax},G.t,bs); }
  /* warm dawn light over everything, and a soft vignette */
  var lg=ctx.createLinearGradient(0,0,0,H);
  lg.addColorStop(0,'rgba(255,214,168,.20)'); lg.addColorStop(.45,'rgba(255,206,160,.05)'); lg.addColorStop(1,'rgba(60,30,10,.22)');
  ctx.fillStyle=lg; ctx.fillRect(0,0,W,H);
  var vg=ctx.createRadialGradient(W*0.5,H*0.5,H*0.30,W*0.5,H*0.5,H*0.86);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(40,20,6,.30)');
  ctx.fillStyle=vg; ctx.fillRect(0,0,W,H);
  if(G.mode==='fly'||G.mode==='land') drawMinimap();
}

/* ================= HUD, guide, shop ================= */
function paintHUD(){
  el('seenNum').textContent=ar(G.seen);
  el('totalNum').textContent=ar(TOTAL_STOPS);
  el('tourNum').textContent=ar(G.pax);
  el('coinsNum').textContent=ar(SAVE.coins);
  var here=G.here||nearestStop();
  if(here){
    el('hereName').textContent=vn(here.name);
    el('hereSub').textContent=T(here.center);
  }
  if(G.mode==='board'||G.mode==='start'){
    el('boardCount').textContent=cnt(G.pax,G.maxPax)+' '+T('سائحين');
    el('boardHint').textContent=G.pax>=G.maxPax?T('انطلق'):T('المس السائحين ليركبوا البالون');
  }
  var lb=el('landBtn');
  if(lb) lb.textContent=T(G.complete?'اهبط':'اهبط');
}
function paintBest(){
  var b=el('bestLine');
  if(b) b.innerHTML=T('أفضل جولة:')+' <b>'+ar(SAVE.best)+'</b>';
}
function renderGuide(){
  var body=el('guideBody'); if(!body) return;
  var h='', i, j, seen=0;
  for(i=0;i<CENTERS.length;i++){
    var C=CENTERS[i], n=0, sn=0;
    var items='';
    for(j=0;j<STOPS.length;j++){
      var s=STOPS[j];
      if(s.centerKey!==C.key) continue;
      n++; if(s.seen){ sn++; seen++; }
      items+='<span class="g-v'+(s.kind==='town'?' town':'')+(s.seen?' seen':'')+'">'+vn(s.name)+'</span>';
    }
    h+='<div class="g-sec"><span>'+T(C.name)+'</span><span class="g-n">'+cnt(sn,n)+'</span></div><div class="g-list">'+items+'</div>';
  }
  el('guideTitle').textContent=(isEN()?(seen+' of '+TOTAL_STOPS+' places seen'):(ar(seen)+' من '+ar(TOTAL_STOPS)+' مكانًا'));
  body.innerHTML=h;
}
function openGuide(){ renderGuide(); showScreen('guideScreen'); }
function renderStore(){
  var list=el('storeList'); if(!list) return;
  el('storeCoins').textContent=ar(SAVE.coins);
  var h='<div class="store-sec">'+T('الشكل')+'</div>', i;
  for(i=0;i<SKINS.length;i++){
    var sk=SKINS[i], own=!!SAVE.skins[sk.id], sel=SAVE.skin===sk.id;
    h+='<div class="item'+(sel?' sel':'')+'"><span class="it-swatch" style="background:linear-gradient(135deg,'+sk.env[0]+','+sk.env[1]+' 55%,'+sk.env[2]+')"></span>'+
       '<div class="it-main"><div class="it-name">'+T(sk.name)+'</div><div class="it-sub">'+(own?T('مملوك'):T('السعر ')+ar(sk.cost)+T(' عملة'))+'</div></div>'+
       '<button class="mini" data-skin="'+sk.id+'"'+(sel?' disabled':'')+'>'+(sel?T('مختار'):(own?T('اختيار'):T('شراء')))+'</button></div>';
  }
  h+='<div class="store-sec">'+T('الترقيات')+'</div>';
  for(var j=0;j<UPGRADES.length;j++){
    var u=UPGRADES[j], lv=upLevel(u.id), maxed=lv>=u.max;
    h+='<div class="item"><div class="it-main"><div class="it-name">'+T(u.name)+' <span class="lv">'+ar(lv)+'/'+ar(u.max)+'</span></div>'+
       '<div class="it-sub">'+T(u.desc)+'</div></div>'+
       '<button class="mini" data-up="'+u.id+'"'+(maxed?' disabled':'')+'>'+(maxed?T('مكتمل'):ar(u.cost(lv))+' ◉')+'</button></div>';
  }
  list.innerHTML=h;
  var bs=list.querySelectorAll('button[data-skin]');
  for(i=0;i<bs.length;i++) bs[i].addEventListener('click',function(){ buySkin(this.getAttribute('data-skin')); });
  var bu=list.querySelectorAll('button[data-up]');
  for(i=0;i<bu.length;i++) bu[i].addEventListener('click',function(){ buyUp(this.getAttribute('data-up')); });
}
function toast(msg){
  var m=el('storeMsg'); if(!m) return;
  m.textContent=T(msg);
  clearTimeout(toast._t); toast._t=setTimeout(function(){ m.textContent=''; },2200);
}
function buySkin(id){
  var sk=null; for(var i=0;i<SKINS.length;i++) if(SKINS[i].id===id) sk=SKINS[i];
  if(!sk) return;
  if(!SAVE.skins[id]){
    if(SAVE.coins<sk.cost){ toast('تحتاج '+ar(sk.cost-SAVE.coins)+' عملة أخرى'); return; }
    SAVE.coins-=sk.cost; SAVE.skins[id]=1;
  }
  SAVE.skin=id; writeSave(); renderStore(); paintHUD(); sfxBoard(); toast('اخترت '+sk.name);
}
function buyUp(id){
  var u=null; for(var i=0;i<UPGRADES.length;i++) if(UPGRADES[i].id===id) u=UPGRADES[i];
  if(!u) return;
  var lv=upLevel(id); if(lv>=u.max) return;
  var c=u.cost(lv);
  if(SAVE.coins<c){ toast('تحتاج '+ar(c-SAVE.coins)+' عملة أخرى'); return; }
  SAVE.coins-=c; SAVE.up[id]=lv+1; writeSave(); renderStore(); paintHUD(); sfxBoard();
  toast(u.name+' '+ar(lv+1));
}

/* ================= input ================= */
function screenToWorld(sx,sy){
  var zoom=(G.mode==='fly'||G.mode==='land')?lerp(0.68,0.44,G.bal.alt):0.62;
  var cx=(G.mode==='fly'||G.mode==='land')?G.cam.x:LAUNCH.x;
  var cy=(G.mode==='fly'||G.mode==='land')?G.cam.y:LAUNCH.y-16;
  return {x:cx+(sx-W/2)/zoom, y:cy+(sy-H/2)/zoom};
}
function pointerDown(e){
  var sx=e.clientX, sy=e.clientY;
  if(G.mode==='board'){
    var wp=screenToWorld(sx,sy), best=null, bd=52*52;
    for(var i=0;i<G.guests.length;i++){
      var g=G.guests[i];
      if(g.state==='in') continue;
      var dx=g.x-wp.x, dy=g.y-wp.y, d=dx*dx+dy*dy;
      if(d<bd){ bd=d; best=g; }
    }
    if(best){ best.state='toBasket'; sfxBoard(); }
    else if(G.pax>=G.maxPax) takeOff();
    if(e.cancelable) e.preventDefault();
    return;
  }
  if(G.mode==='fly'){
    audioInit(); musicStart();
    G.drag={px:sx,py:sy,cx:sx,cy:sy};
    if(e.cancelable) e.preventDefault();
  }
}
function pointerMove(e){
  if(G.mode==='fly'&&G.drag){
    var dx=e.clientX-G.drag.cx, dy=e.clientY-G.drag.cy;
    /* keep a smoothed steering vector so the balloon never jerks */
    G.inp.x=G.inp.x*0.62+dx*0.38;
    G.inp.y=G.inp.y*0.62+dy*0.38;
    G.drag.cx=e.clientX; G.drag.cy=e.clientY;
  }
}
function pointerUp(){ G.drag=null; }
window.addEventListener('pointerdown',pointerDown,{passive:false});
window.addEventListener('pointermove',pointerMove,{passive:true});
window.addEventListener('pointerup',pointerUp);
window.addEventListener('pointercancel',pointerUp);
window.addEventListener('pointerleave',pointerUp);
window.addEventListener('blur',pointerUp);
document.addEventListener('contextmenu',function(e){ e.preventDefault(); });
window.addEventListener('keydown',function(e){
  if(e.code==='Space'||e.code==='Enter'){
    e.preventDefault();
    if(G.mode==='board'&&G.pax>=G.maxPax) takeOff();
    else if(G.mode==='fly') land();
  }
});

/* buttons */
el('playBtn').addEventListener('click',function(){
  audioInit();
  renderPlaces();
  showScreen('placeScreen');
});
el('againBtn').addEventListener('click',function(){
  var lvl=MIS.failed?MIS.level:(MIS.level+1);
  resetTour(); G.mode='board';
  el('hud').classList.remove('hidden');
  el('buildTagHud').classList.remove('hidden');
  el('boardHint').classList.remove('hidden');
  el('boardBtns').classList.remove('hidden');
  el('boardAllBtn').textContent=T('اركب كل السياح');
  el('boardCount').classList.remove('hidden');
  el('flightBtns').classList.add('hidden');
  showScreen(null); startLevel(lvl); paintHUD(); });
el('guideBtn').addEventListener('click',openGuide);
el('guideBtn2').addEventListener('click',openGuide);
el('guideBtn3').addEventListener('click',openGuide);
el('guideBack').addEventListener('click',function(){ showScreen(G.mode==='land'?'landScreen':(G.mode==='start'?'startScreen':null)); });
el('storeBtn').addEventListener('click',function(){ renderStore(); showScreen('storeScreen'); });
el('storeBtn2').addEventListener('click',function(){ renderStore(); showScreen('storeScreen'); });
el('storeBack').addEventListener('click',function(){ showScreen(G.mode==='land'?'landScreen':'startScreen'); paintBest(); });
el('boardAllBtn').addEventListener('click',function(e){ e.stopPropagation(); boardAll(); });
el('viewBtn').addEventListener('click',function(e){ e.stopPropagation(); G.view=(G.view==='fp')?'tp':'fp'; el('viewBtn').textContent=(G.view==='fp')?T('من الخارج'):T('من الداخل'); });
el('landBtn').addEventListener('click',function(e){ e.stopPropagation(); land(); });
el('muteBtn').addEventListener('pointerdown',function(e){ e.stopPropagation(); });
el('muteBtn').addEventListener('click',function(e){ e.stopPropagation(); toggleMute(); });
el('langBtn').addEventListener('pointerdown',function(e){ e.stopPropagation(); });
el('langBtn').addEventListener('click',function(e){ e.stopPropagation(); setLang(isEN()?'ar':'en'); });

/* ================= front menu, place picker, settings, entry ================= */
var EXTRA_DICT={
'إعدادات':'Settings','دخول':'Sign in','ابدأ الرحلة':'Start the tour','اختر مكان الإقلاع':'Choose your take-off place',
'اكتب اسمك ليظهر في اللعبة':'Type your name to show in the game','اسمك':'Your name','حفظ ومتابعة':'Save and continue',
'متابعة كزائر':'Continue as a guest','الصوت':'Sound','اللغة':'Language','إعادة التقدم':'Reset progress',
'مسح':'Clear','مفتوح':'On','مغلق':'Off','التقدم يُحفظ على هذا الجهاز فقط.':'Progress is saved on this device only.',
'جولة شروق فوق المحافظة':'A sunrise tour over the governorate','أفضل جولة: ':'Best tour: ','أهلًا، ':'Welcome, ',
'رجوع':'Back'
};
for(var _mk in EXTRA_DICT) DICT[_mk]=EXTRA_DICT[_mk];

function renderLangs(){
  var box=el('langRow'); if(!box) return;
  var h='';
  for(var i=0;i<LANGS.length;i++){
    h+='<button class="lbtn'+(LANGS[i].c===LANG?' on':'')+'" data-c="'+LANGS[i].c+'">'+LANGS[i].n+'</button>';
  }
  box.innerHTML=h;
  var bs=box.querySelectorAll('.lbtn');
  for(var k=0;k<bs.length;k++) bs[k].addEventListener('click',function(){
    setLang(this.getAttribute('data-c'));
    renderLangs();
    el('boardAllBtn').textContent=T('اركب كل السياح');
    el('viewBtn').textContent=(G.view==='fp')?T('من الخارج'):T('من الداخل');
  });
}
function paintMenu(){
  var nm=SAVE.name||'';
  var mn=el('menuName'); if(mn) mn.textContent=nm?(T('أهلًا، ')+nm):'';
  var lb=el('loginBtn'); if(lb) lb.textContent=nm?nm:T('دخول');
}
function renderPlaces(){
  var h='';
  for(var i=0;i<CENTERS.length;i++){
    var C=CENTERS[i];
    h+='<div class="pgroup"><div class="pgh">'+vn(C.name)+'</div><div class="pchips">';
    for(var j=0;j<STOPS.length;j++){
      var s=STOPS[j];
      if(s.centerKey!==C.key) continue;
      h+='<button class="pchip'+(s.kind==='town'?' town':'')+'" data-n="'+s.name+'">'+vn(s.name)+'</button>';
    }
    h+='</div></div>';
  }
  el('placeList').innerHTML=h;
  var bs=el('placeList').querySelectorAll('.pchip');
  for(var k=0;k<bs.length;k++) bs[k].addEventListener('click',function(){ startAt(this.getAttribute('data-n')); });
}
function startAt(name){
  for(var i=0;i<STOPS.length;i++) if(STOPS[i].name===name){
    LAUNCH.x=STOPS[i].x; LAUNCH.y=STOPS[i].y+60; break;
  }
  beginBoard();
}
function beginBoard(){
  audioInit(); musicStart();
  resetTour();
  G.mode='board';
  el('hud').classList.remove('hidden');
  el('boardHint').classList.remove('hidden');
  el('boardBtns').classList.remove('hidden');
  el('boardAllBtn').textContent=T('اركب كل السياح');
  el('boardCount').classList.remove('hidden');
  el('flightBtns').classList.add('hidden');
  showScreen(null); paintHUD();
  startLevel(1);
  if(!G.adhanDone){ G.adhanDone=true; sfxAdhan(); }
}
function openSettings(){ renderSettings(); showScreen('settingsScreen'); }
function renderSettings(){
  el('settingsBody').innerHTML=
    '<div class="set-row"><span>'+T('الصوت')+'</span><button class="sw" id="swSound">'+(muted?T('مغلق'):T('مفتوح'))+'</button></div>'+
    '<div class="set-row"><span>'+T('اللغة')+'</span><button class="sw" id="swLang">'+(isEN()?'العربية':'English')+'</button></div>'+
    '<div class="set-row"><span>'+T('إعادة التقدم')+'</span><button class="sw" id="swReset">'+T('مسح')+'</button></div>'+
    '<div class="set-note">'+T('محمد حجاج')+' · <a href="https://wa.me/201554170087">واتساب</a><br>'+
    T('نموذج تجريبي مستقل، غير تابع لأي جهة رسمية.')+'</div>';
  el('swSound').onclick=function(){ toggleMute(); renderSettings(); };
  el('swLang').onclick=function(){ setLang(isEN()?'ar':'en'); renderSettings(); };
  el('swReset').onclick=function(){
    SAVE.coins=0; SAVE.best=0; SAVE.bestSeen=0; SAVE.up={burner:0,basket:0,wind:0};
    SAVE.skin='luxor'; SAVE.skins={luxor:1};
    writeSave(); paintBest(); renderSettings();
  };
}
function openLogin(){ el('nameInput').value=SAVE.name||''; showScreen('loginScreen'); }
function saveName(v){ SAVE.name=(v||'').trim().slice(0,18); writeSave(); paintMenu(); showScreen('startScreen'); }

el('playBtn').addEventListener('click',function(){ audioInit(); renderPlaces(); showScreen('placeScreen'); });
el('placeBack').addEventListener('click',function(){ showScreen('startScreen'); });
el('settingsBtn').addEventListener('click',openSettings);
el('settingsBack').addEventListener('click',function(){ showScreen('startScreen'); paintBest(); });
el('loginBtn').addEventListener('click',openLogin);
el('loginGo').addEventListener('click',function(){ saveName(el('nameInput').value); });
el('loginSkip').addEventListener('click',function(){ saveName(''); });
el('loginBack').addEventListener('click',function(){ showScreen('startScreen'); });

/* ================= missions: the balloon has a job ================= */
var MIS={level:1,score:0,time:0,list:[],i:0,radius:95,active:false,failed:false,best:0};
function stopByName(n){ for(var i=0;i<STOPS.length;i++) if(STOPS[i].name===n) return STOPS[i]; return null; }
function makeLevel(n){
  var sites=[],villages=[];
  for(var i=0;i<STOPS.length;i++){ var s=STOPS[i];
    if(s.site) sites.push(s); else if(s.kind!=='town') villages.push(s); }
  var r=mulberry32(9001+n*137), out=[], used={};
  var count=3+Math.min(3,n);
  for(var k=0;k<count;k++){
    if(k%2===0){
      var from=null,to=null,tries=0;
      while((!from||used[from.name])&&tries<40){ from=villages[Math.floor(r()*villages.length)]; tries++; }
      tries=0;
      while((!to||used[to.name])&&tries<40){ to=sites[Math.floor(r()*sites.length)]; tries++; }
      used[from.name]=1; used[to.name]=1;
      out.push({type:'transfer',from:from.name,to:to.name,stage:0});
    }else{
      var at=null,tries2=0;
      while((!at||used[at.name])&&tries2<40){ at=sites[Math.floor(r()*sites.length)]; tries2++; }
      used[at.name]=1;
      out.push({type:'photo',at:at.name,stage:0});
    }
  }
  return out;
}
function startLevel(n){
  MIS.level=n; MIS.list=makeLevel(n); MIS.i=0; MIS.active=true;
  MIS.time=175-18*n; MIS.radius=105-10*n; MIS.score=0;
  G.score=0; G.pax=0;
  el('missionCard').classList.remove('hidden');
  el('clock').classList.remove('hidden');
  paintMission();
}
function curMission(){ return MIS.list[MIS.i]||null; }
function targetOf(m){
  if(!m) return null;
  if(m.type==='transfer') return stopByName(m.stage===0?m.from:m.to);
  return stopByName(m.at);
}
function missionLabel(m){
  if(!m) return '';
  if(m.type==='photo') return 'صوّر '+vn(m.at);
  return m.stage===0 ? ('التقط سائحًا من '+vn(m.from)) : ('أوصله إلى '+vn(m.to));
}
function paintMission(){
  var m=curMission();
  if(!m){ el('mText').textContent='انتهت المهام'; return; }
  el('mKick').textContent='المهمة '+ar(MIS.i+1)+' من '+ar(MIS.list.length)+' · المستوى '+ar(MIS.level);
  el('mText').textContent=T(missionLabel(m));
  paintHUD();
}
function paintClock(){
  var t=Math.max(0,Math.ceil(MIS.time));
  var mm=Math.floor(t/60), ss=t%60;
  el('clock').textContent=(isEN()?(mm+':'+(ss<10?'0'+ss:ss)):(ar(mm)+':'+ar(ss<10?0:ss)));
  el('clock').classList.toggle('low',t<=20);
}
function missionTick(dt){
  if(!MIS.active) return;
  MIS.time-=dt;
  paintClock();
  if(MIS.time<=0){ MIS.active=false; levelFail(); return; }
  var m=curMission(); if(!m) return;
  var t=targetOf(m); if(!t) return;
  var dx=t.x-G.bal.x, dy=t.y-G.bal.y, d=Math.sqrt(dx*dx+dy*dy);
  el('mDist').textContent=mtr(d/4.3);
  var ang=Math.atan2(dy,dx)*180/Math.PI+90;
  el('mArrow').style.transform='rotate('+ang+'deg)';
  if(d<MIS.radius){
    if(m.type==='photo'){ flashShot(); completeMission(180); }
    else if(m.stage===0){ m.stage=1; G.pax++; sfxBoard(); paintMission(); }
    else { m.stage=2; G.pax=Math.max(0,G.pax-1); completeMission(260); }
  }
}
function flashShot(){
  var f=el('flash'); f.classList.add('on');
  setTimeout(function(){ f.classList.remove('on'); },160);
  sfxPlace();
}
function completeMission(points){
  MIS.score+=points; G.score=MIS.score;
  showBanner(targetOf(curMission()));
  MIS.i++;
  paintHUD();
  if(MIS.i>=MIS.list.length) levelDone();
  else paintMission();
}
function levelDone(){
  MIS.active=false; MIS.failed=false;
  var bonus=Math.round(MIS.time)*5;
  MIS.score+=bonus; G.score=MIS.score;
  SAVE.coins+=Math.round(MIS.score/10);
  if(MIS.score>SAVE.best) SAVE.best=MIS.score;
  writeSave();
  el('landKicker').textContent=T('أكملت المستوى');
  el('landScore').textContent=ar(MIS.score);
  el('landRows').innerHTML=
    '<div class="row"><span>'+T('المستوى')+'</span><span>'+ar(MIS.level)+'</span></div>'+
    '<div class="row"><span>'+T('المهام')+'</span><span>'+cnt(MIS.list.length,MIS.list.length)+'</span></div>'+
    '<div class="row"><span>'+T('مكافأة الوقت')+'</span><span>+'+ar(bonus)+'</span></div>'+
    '<div class="row"><span>'+T('عملاتك: ')+'</span><span>+'+ar(Math.round(MIS.score/10))+' ◉</span></div>';
  el('againBtn').textContent=T('المستوى التالي');
  G.mode='levelend';
  showScreen('landScreen');
  el('missionCard').classList.add('hidden');
  el('clock').classList.add('hidden');
  sfxWin();
}
function levelFail(){
  el('landKicker').textContent=T('انتهى الوقت');
  el('landScore').textContent=ar(MIS.score);
  el('landRows').innerHTML=
    '<div class="row"><span>'+T('المستوى')+'</span><span>'+ar(MIS.level)+'</span></div>'+
    '<div class="row"><span>'+T('المهام المكتملة')+'</span><span>'+cnt(MIS.i,MIS.list.length)+'</span></div>';
  el('againBtn').textContent=T('حاول مرة أخرى');
  G.mode='levelend';
  showScreen('landScreen');
  el('missionCard').classList.add('hidden');
  el('clock').classList.add('hidden');
  sfxBurner();
}
/* ================= boot ================= */
loadSave();
G.maxPax=maxPax();
resetTour();
G.mode='start';
paintMute(); paintBest(); renderGuide(); renderLangs();
var last=0, frame=0;
function loop(ts){
  langTick(ts);
  if(!last) last=ts;
  var dt=Math.min(0.045,(ts-last)/1000);
  last=ts;
  update(dt);
  render();
  frame++;
  if(frame%4===0&&(G.mode==='fly'||G.mode==='board')) paintHUD();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
document.addEventListener('visibilitychange',function(){
  if(!AC) return;
  if(document.hidden){ try{ AC.suspend(); }catch(e){} }
  else { try{ AC.resume(); }catch(e){} mNext=AC.currentTime+0.15; }
});
window.__luxor={
  G:G,STOPS:STOPS,CENTERS:CENTERS,
  board:function(){ resetTour(); G.mode='board'; el('hud').classList.remove('hidden');
    el('boardHint').classList.remove('hidden');
  el('boardBtns').classList.remove('hidden');
  el('boardAllBtn').textContent=T('اركب كل السياح'); el('boardCount').classList.remove('hidden');
    el('flightBtns').classList.add('hidden'); showScreen(null); paintHUD(); },
  loadAll:function(){ for(var i=0;i<G.guests.length;i++){ G.guests[i].state='in'; } G.pax=G.maxPax; G.bal.pax=G.pax; paintHUD(); },
  fly:function(){ takeOff(); },
  goto:function(x,y){ G.bal.x=x; G.bal.y=y; G.cam.x=x; G.cam.y=y; },
  gotoStop:function(n){ for(var i=0;i<STOPS.length;i++) if(STOPS[i].name===n){ G.bal.x=STOPS[i].x; G.bal.y=STOPS[i].y; G.cam.x=STOPS[i].x; G.cam.y=STOPS[i].y; G.bal.alt=1; return true; } return false; },
  land:land,
  shareCanvas:function(){ return makeShareCanvas(); },
  info:function(){ return {mode:G.mode,seen:G.seen,total:TOTAL_STOPS,pax:G.pax,x:Math.round(G.bal.x),y:Math.round(G.bal.y),here:(G.here||{}).name}; }
};
/* ===== build 8: tourist missions, place cards, passport, shareable result ===== */
var STR2={
"التقط سائحًا من فندق على كورنيش الأقصر":{en:"Pick up a tourist from a hotel on the Luxor corniche",fr:"Prenez un touriste dans un hôtel du corniche de Louxor",de:"Hol einen Touristen aus einem Hotel an der Luxor-Corniche",es:"Recoge un turista en un hotel del paseo de Luxor",it:"Prendi un turista in un hotel sul lungonilo di Luxor",ru:"Заберите туриста из отеля на набережной Луксора",zh:"从卢克索滨海大道的一家酒店接一位游客",ja:"ルクソール・コルニッシュのホテルで観光客を乗せる",tr:"Luksor kordonundaki bir otelden turist al"},
"عند الشروق":{en:"at sunrise",fr:"au lever du soleil",de:"bei Sonnenaufgang",es:"al amanecer",it:"all'alba",ru:"на рассвете",zh:"在日出时",ja:"日の出に",tr:"gün doğumunda"},
"مرّ فوق ":{en:"Fly over ",fr:"Survolez ",de:"Überfliege ",es:"Sobrevuela ",it:"Sorvola ",ru:"Пролетите над ",zh:"飞越 ",ja:"上空を飛ぶ：",tr:"Üzerinden geç: "},
"جواز الرحلة":{en:"Tour passport",fr:"Passeport du tour",de:"Tour-Pass",es:"Pasaporte del recorrido",it:"Passaporto del giro",ru:"Паспорт тура",zh:"旅程护照",ja:"ツアーパスポート",tr:"Tur pasaportu"},
"مكانًا في الجواز":{en:"places in the passport",fr:"lieux au passeport",de:"Orte im Pass",es:"lugares en el pasaporte",it:"luoghi nel passaporto",ru:"мест в паспорте",zh:"个地点已盖章",ja:"か所を記録",tr:"pasaporttaki yer"},
"صورة الجولة":{en:"Tour picture",fr:"Image du tour",de:"Tour-Bild",es:"Imagen del recorrido",it:"Immagine del giro",ru:"Картинка тура",zh:"旅程图片",ja:"ツアー画像",tr:"Tur resmi"},
"احفظ الصورة":{en:"Save the picture",fr:"Enregistrer l'image",de:"Bild speichern",es:"Guardar la imagen",it:"Salva l'immagine",ru:"Сохранить картинку",zh:"保存图片",ja:"画像を保存",tr:"Resmi kaydet"},
"شارك الصورة":{en:"Share the picture",fr:"Partager l'image",de:"Bild teilen",es:"Compartir la imagen",it:"Condividi l'immagine",ru:"Поделиться картинкой",zh:"分享图片",ja:"画像を共有",tr:"Resmi paylaş"},
"المهمة ":{en:"Mission ",fr:"Mission ",de:"Mission ",es:"Misión ",it:"Missione ",ru:"Задание ",zh:"任务 ",ja:"ミッション ",tr:"Görev "},
"مهمة السائح":{en:"Tourist mission",fr:"Mission du touriste",de:"Touristen-Mission",es:"Misión del turista",it:"Missione del turista",ru:"Задание туриста",zh:"游客任务",ja:"観光客のミッション",tr:"Turist görevi"},
"قرية تابعة لـ":{en:"A village in ",fr:"Un village de ",de:"Ein Dorf in ",es:"Una aldea de ",it:"Un villaggio di ",ru:"Деревня в ",zh:"村庄，隶属",ja:"村（所属：",tr:"Köy: "},
"على الضفة الغربية للنيل":{en:"on the west bank of the Nile",fr:"sur la rive ouest du Nil",de:"am Westufer des Nils",es:"en la orilla oeste del Nilo",it:"sulla riva ovest del Nilo",ru:"на западном берегу Нила",zh:"位于尼罗河西岸",ja:"ナイル川西岸",tr:"Nil'in batı yakasında"},
"على الضفة الشرقية للنيل":{en:"on the east bank of the Nile",fr:"sur la rive est du Nil",de:"am Ostufer des Nils",es:"en la orilla este del Nilo",it:"sulla riva est del Nilo",ru:"на восточном берегу Нила",zh:"位于尼罗河东岸",ja:"ナイル川東岸",tr:"Nil'in doğu yakasında"},
"لم تزره بعد":{en:"not visited yet",fr:"pas encore visité",de:"noch nicht besucht",es:"aún no visitado",it:"non ancora visitato",ru:"ещё не посещено",zh:"尚未到访",ja:"未訪問",tr:"henüz ziyaret edilmedi"},
"المعالم":{en:"Landmarks",fr:"Monuments",de:"Sehenswürdigkeiten",es:"Monumentos",it:"Monumenti",ru:"Достопримечательности",zh:"古迹",ja:"史跡",tr:"Anıtlar"},
"القرى":{en:"Villages",fr:"Villages",de:"Dörfer",es:"Aldeas",it:"Villaggi",ru:"Деревни",zh:"村庄",ja:"村",tr:"Köyler"},
"جوازك":{en:"Your passport",fr:"Votre passeport",de:"Dein Pass",es:"Tu pasaporte",it:"Il tuo passaporto",ru:"Ваш паспорт",zh:"你的护照",ja:"あなたのパスポート",tr:"Pasaportunuz"},
"اقرأ البطاقة عند كل مكان":{en:"A card opens at every place you cross",fr:"Une fiche s'ouvre à chaque lieu traversé",de:"An jedem Ort öffnet sich eine Karte",es:"Se abre una ficha en cada lugar",it:"Una scheda si apre a ogni luogo",ru:"Карточка открывается у каждого места",zh:"每经过一处都会弹出卡片",ja:"通るたびにカードが出ます",tr:"Her yer için kart açılır"}
};
for(var _k2 in STR2) STR[_k2]=STR2[_k2];
_keys=null;

var SITE_INFO={
 karnak:{n:{ar:'معبد الكرنك',en:'Karnak Temple'},
  ar:['أكبر مجمع معابد في العالم القديم، بُني على مدى ألفي عام.','قاعة الأعمدة وحدها فيها ١٣٤ عمودًا من الحجر.'],
  en:['The largest temple complex of the ancient world, built over two thousand years.','Its Hypostyle Hall alone holds 134 stone columns.']},
 luxorTemple:{n:{ar:'معبد الأقصر',en:'Luxor Temple'},
  ar:['بناه أمنحتب الثالث وأكمله رمسيس الثاني.','كان موصولًا بالكرنك بطريق الكباش الممتد نحو ٢٧٠٠ متر.'],
  en:['Begun by Amenhotep III and completed by Ramses II.','It was linked to Karnak by an avenue of sphinxes about 2.7 km long.']},
 luxorMuseum:{n:{ar:'متحف الأقصر',en:'Luxor Museum'},
  ar:['افتُتح سنة ١٩٧٥ على كورنيش النيل.','يعرض قطعًا من الأقصر ومن خبيئة تمثال الكرنك.'],
  en:['Opened in 1975 on the Nile corniche.','It shows pieces from Luxor and the Karnak statue cachette.']},
 mummification:{n:{ar:'متحف التحنيط',en:'Mummification Museum'},
  ar:['يشرح خطوات التحنيط عند المصري القديم.','فيه مومياء ماساهرتا ومومياوات حيوانات محنطة.'],
  en:['It explains how the ancient Egyptians embalmed their dead.','It holds the mummy of Masaharta and mummified animals.']},
 deir:{n:{ar:'الدير البحري',en:'Deir el-Bahari'},
  ar:['معبد حتشبسوت المدرّج على سفح الجبل، من القرن الخامس عشر قبل الميلاد.','صمّمه سننموت، وله ثلاث مصاطب تصعد إلى المقصورة.'],
  en:["Hatshepsut's terraced temple on the cliff, from the 15th century BC.",'Designed by Senenmut, its three terraces climb to the sanctuary.']},
 valley:{n:{ar:'وادي الملوك',en:'Valley of the Kings'},
  ar:['مقابر ملوك الدولة الحديثة، أكثر من ستين مقبرة.','فيها مقبرة توت عنخ آمون التي كشفها هوارد كارتر سنة ١٩٢٢.'],
  en:['Tombs of the New Kingdom pharaohs, more than sixty of them.','It holds Tutankhamun\u2019s tomb, found by Howard Carter in 1922.']},
 ramesseum:{n:{ar:'الرامسيوم',en:'Ramesseum'},
  ar:['المعبد الجنائزي لرمسيس الثاني على الضفة الغربية.','التمثال الساقط فيه هو الذي ألهم قصيدة «أوزيماندياس».'],
  en:['The memorial temple of Ramses II on the west bank.','Its fallen colossus inspired Shelley\u2019s poem Ozymandias.']},
 todTemple:{n:{ar:'معبد الطود',en:'Tod Temple'},
  ar:['معبد للإله مونتو، أقدم أجزائه من الدولة الوسطى.','فيه وُجد كنز الطود من الأواني الفضية سنة ١٩٣٦.'],
  en:['A temple of the god Montu, its oldest parts from the Middle Kingdom.','The Tod treasure of silver vessels was found here in 1936.']},
 esnaTemple:{n:{ar:'معبد إسنا',en:'Esna Temple'},
  ar:['معبد بطلمي للإله خنوم، على بعد نحو ٥٥ كم جنوب الأقصر.','قاعة الأعمدة فيه مشهورة بتيجانها المزخرفة.'],
  en:['A Ptolemaic temple of the god Khnum, about 55 km south of Luxor.','Its column hall is famous for its carved capitals.']}
};

/* ---------- place card ---------- */
var cardEl=null,cardT=0;
function ensureCard(){
  if(cardEl) return cardEl;
  cardEl=document.createElement('div');
  cardEl.id='siteCard'; cardEl.className='sitecard';
  document.body.appendChild(cardEl);
  return cardEl;
}
function westBank(s){ return s.x < nileX(s.y); }
function showSiteCard(s){
  var c=ensureCard(), info=s.site?SITE_INFO[s.site]:null, L=(LANG==='ar')?'ar':'en', h='';
  var name = info ? info.n[L] : vn(s.name);
  h+='<div class="sc-kick">'+name+'</div>';
  h+='<div class="sc-sub">'+vn(s.center)+'</div>';
  if(info){
    h+='<div class="sc-line">'+info[L][0]+'</div>';
    h+='<div class="sc-line">'+info[L][1]+'</div>';
  }else{
    h+='<div class="sc-line">'+T('قرية تابعة لـ')+vn(s.center)+'</div>';
    h+='<div class="sc-line">'+T(westBank(s)?'على الضفة الغربية للنيل':'على الضفة الشرقية للنيل')+'</div>';
  }
  c.innerHTML=h;
  c.classList.add('show');
  clearTimeout(cardT);
  cardT=setTimeout(function(){ c.classList.remove('show'); },6200);
}
function hideSiteCard(){ var c=ensureCard(); c.classList.remove('show'); }

/* ---------- passport ---------- */
function recordVisit(s){
  if(!SAVE.stamps) SAVE.stamps={};
  if(!SAVE.stamps[s.name]){ SAVE.stamps[s.name]=1; writeSave(); }
}
function passportCount(){ return SAVE.stamps?Object.keys(SAVE.stamps).length:0; }
function renderPassport(){
  if(!SAVE.stamps) SAVE.stamps={};
  var sites=[],i,s,h='';
  for(i=0;i<STOPS.length;i++){ s=STOPS[i]; if(s.site) sites.push(s); }
  h+='<div class="pp-sec">'+T('المعالم')+'</div>';
  for(i=0;i<sites.length;i++){
    s=sites[i];
    var got=!!SAVE.stamps[s.name];
    var info=SITE_INFO[s.site], nm=info?info.n[(LANG==='ar')?'ar':'en']:vn(s.name);
    h+='<div class="pp-row'+(got?' got':'')+'"><span class="pp-nm">'+nm+'</span><span class="pp-st">'+(got?'✓':T('لم تزره بعد'))+'</span></div>';
  }
  var vil=0,vtot=0;
  for(i=0;i<STOPS.length;i++){ if(!STOPS[i].site){ vtot++; if(SAVE.stamps[STOPS[i].name]) vil++; } }
  h+='<div class="pp-sec">'+T('القرى')+'</div>';
  h+='<div class="pp-row got"><span class="pp-nm">'+T('القرى')+'</span><span class="pp-st">'+cnt(vil,vtot)+'</span></div>';
  el('ppBody').innerHTML=h;
  el('ppCount').textContent=ar(passportCount());
  el('ppKick').textContent=T('جوازك');
  el('ppCountT').textContent=T('مكانًا في الجواز');
  el('ppShare').textContent=T('صورة الجولة');
  el('ppBack').textContent=T('رجوع');
}

/* ---------- the shareable picture ---------- */
function makeShareCanvas(){
  var W=1080,H=1350,c=document.createElement('canvas');
  c.width=W; c.height=H;
  var x=c.getContext('2d');
  var g=x.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#F7D9A0'); g.addColorStop(.42,'#F3C07E'); g.addColorStop(.72,'#E9A96C'); g.addColorStop(1,'#C98B52');
  x.fillStyle=g; x.fillRect(0,0,W,H);
  /* sun */
  x.fillStyle='rgba(255,244,214,.85)'; x.beginPath(); x.arc(W*0.5,H*0.30,150,0,6.2832); x.fill();
  /* dunes */
  x.fillStyle='rgba(214,160,96,.55)'; x.beginPath(); x.moveTo(0,H*0.72);
  x.quadraticCurveTo(W*0.28,H*0.63,W*0.55,H*0.71); x.quadraticCurveTo(W*0.8,H*0.78,W,H*0.69);
  x.lineTo(W,H); x.lineTo(0,H); x.closePath(); x.fill();
  x.fillStyle='rgba(176,124,68,.45)'; x.beginPath(); x.moveTo(0,H*0.80);
  x.quadraticCurveTo(W*0.35,H*0.74,W*0.62,H*0.81); x.quadraticCurveTo(W*0.85,H*0.86,W,H*0.80);
  x.lineTo(W,H); x.lineTo(0,H); x.closePath(); x.fill();
  /* balloon */
  var bx=W*0.5, by=H*0.28, bw=142, bh=158;
  x.fillStyle='#B23A2C'; x.beginPath();
  x.moveTo(bx,by-bh); x.bezierCurveTo(bx+bw,by-bh+10,bx+bw,by+bh*0.35,bx+26,by+bh*0.62);
  x.lineTo(bx-26,by+bh*0.62); x.bezierCurveTo(bx-bw,by+bh*0.35,bx-bw,by-bh+10,bx,by-bh); x.closePath(); x.fill();
  x.fillStyle='rgba(255,255,255,.16)'; x.beginPath();
  x.moveTo(bx,by-bh); x.bezierCurveTo(bx-34,by-bh+8,bx-44,by+bh*0.1,bx-30,by+bh*0.3);
  x.lineTo(bx-8,by+bh*0.3); x.bezierCurveTo(bx-16,by+bh*0.1,bx-12,by-bh+8,bx,by-bh); x.fill();
  x.fillStyle='rgba(255,255,255,.13)';
  x.beginPath(); x.moveTo(bx-30,by-bh*0.94); x.bezierCurveTo(bx-70,by-bh*0.4,bx-56,by+bh*0.35,bx-30,by+bh*0.66);
  x.lineTo(bx-10,by+bh*0.66); x.bezierCurveTo(bx-34,by+bh*0.3,bx-52,by-bh*0.4,bx-14,by-bh*0.94); x.fill();
  x.beginPath(); x.moveTo(bx+30,by-bh*0.94); x.bezierCurveTo(bx+70,by-bh*0.4,bx+56,by+bh*0.35,bx+30,by+bh*0.66);
  x.lineTo(bx+10,by+bh*0.66); x.bezierCurveTo(bx+34,by+bh*0.3,bx+52,by-bh*0.4,bx+14,by-bh*0.94); x.fill();
  x.fillStyle='#FBEBC4'; x.fillRect(bx-52,by+bh*0.16,104,28);
  x.fillStyle='#8E2A22'; x.font='900 20px Tahoma,Arial,sans-serif'; x.textAlign='center';
  x.fillText('الأقصر',bx,by+bh*0.16+19); x.textAlign='start';
  x.strokeStyle='#6B4A22'; x.lineWidth=4;
  x.beginPath(); x.moveTo(bx-26,by+bh*0.62); x.lineTo(bx-16,by+bh*0.78); x.moveTo(bx+26,by+bh*0.62); x.lineTo(bx+16,by+bh*0.78); x.stroke();
  x.fillStyle='#8A5A2A'; x.fillRect(bx-20,by+bh*0.78,40,26);
  x.fillStyle='#C8A06A'; x.fillRect(bx-20,by+bh*0.78,40,7);
  /* text block */
  x.textAlign='center'; x.fillStyle='#4A3218';
  x.font='900 62px Tahoma,Arial,sans-serif'; x.fillText(T('بالون الأقصر'),W/2,H*0.63);
  x.font='700 30px Tahoma,Arial,sans-serif'; x.fillStyle='#6B4A22';
  x.fillText(T('جولة شروق فوق المحافظة'),W/2,H*0.675);
  x.fillStyle='#4A3218'; x.font='900 128px Tahoma,Arial,sans-serif';
  x.fillText(ar(G.score||0),W/2,H*0.80);
  x.font='700 28px Tahoma,Arial,sans-serif'; x.fillStyle='#6B4A22';
  x.fillText(T('نقطة الجولة'),W/2,H*0.845);
  var rows=[[T('الأماكن'),cnt(G.seen,TOTAL_STOPS)],[T('السائحون'),ar(G.pax||0)],[T('المسافة'),mtr(G.dist/3)]];
  x.font='700 30px Tahoma,Arial,sans-serif';
  for(var i=0;i<rows.length;i++){
    var yy=H*0.868+i*44;
    x.textAlign=LANG==='ar'?'right':'left';
    x.fillStyle='#5A3E1E';
    if(LANG==='ar'){ x.fillText(rows[i][0],W*0.82,yy); x.textAlign='left'; x.fillText(rows[i][1],W*0.18,yy); }
    else { x.fillText(rows[i][0],W*0.18,yy); x.textAlign='right'; x.fillText(rows[i][1],W*0.82,yy); }
  }
  x.textAlign='center'; x.font='700 24px Tahoma,Arial,sans-serif'; x.fillStyle='rgba(74,50,24,.75)';
  x.fillText('محمد حجاج · بالون الأقصر · نسخة '+ar(BUILD),W/2,H-34);
  return c;
}
function sharePicture(){
  var c=makeShareCanvas();
  c.toBlob(function(b){
    if(!b) return;
    var f=null;
    try{ f=new File([b],'luxor-tour.png',{type:'image/png'}); }catch(e){}
    if(f&&navigator.canShare&&navigator.canShare({files:[f]})){
      try{ navigator.share({files:[f],title:T('بالون الأقصر'),text:T('جولة شروق فوق المحافظة')}); return; }catch(e){}
    }
    var u=URL.createObjectURL(b), a=document.createElement('a');
    a.href=u; a.download='luxor-tour.png'; document.body.appendChild(a); a.click();
    setTimeout(function(){ document.body.removeChild(a); URL.revokeObjectURL(u); },1200);
  },'image/png');
}

/* ---------- tourist missions ---------- */
function makeLevel(n){
  var sites=[],villages=[],i,s;
  for(i=0;i<STOPS.length;i++){ s=STOPS[i];
    if(s.site) sites.push(s); else if(s.kind!=='town') villages.push(s); }
  var r=mulberry32(4242+n*97), out=[], used={};
  function pick(arr){
    var t=0,p=arr[Math.floor(r()*arr.length)];
    while(used[p.name]&&t<80){ p=arr[Math.floor(r()*arr.length)]; t++; }
    used[p.name]=1; return p;
  }
  /* 1: hotel on the corniche -> Karnak at sunrise */
  out.push({type:'transfer',from:'معبد الأقصر',to:'معبد الكرنك',stage:0,hotel:true});
  /* 2: photograph five landmarks */
  for(i=0;i<5;i++) out.push({type:'photo',at:pick(sites).name});
  /* 3: pass over three villages */
  for(i=0;i<3;i++) out.push({type:'pass',at:pick(villages).name});
  return out;
}
function startLevel(n){
  MIS.level=n; MIS.list=makeLevel(n); MIS.i=0; MIS.active=true;
  MIS.time=Math.max(160,310-22*(n-1)); MIS.radius=110; MIS.score=0;
  G.score=0; G.pax=0;
  el('missionCard').classList.remove('hidden');
  el('clock').classList.remove('hidden');
  paintMission();
}
function targetOf(m){
  if(!m) return null;
  if(m.type==='transfer') return stopByName(m.stage===0?m.from:m.to);
  return stopByName(m.at);
}
function missionLabel(m){
  if(!m) return '';
  if(m.type==='photo') return T('صوّر ')+vn(m.at);
  if(m.type==='pass') return T('مرّ فوق ')+vn(m.at);
  if(m.stage===0) return T('التقط سائحًا من فندق على كورنيش الأقصر');
  return T('أوصله إلى ')+vn(m.to)+' '+T('عند الشروق');
}
function paintMission(){
  var m=curMission();
  if(!m){ el('mText').textContent=T('انتهت المهام'); return; }
  el('mKick').textContent=T('المهمة ')+ar(MIS.i+1)+' / '+ar(MIS.list.length);
  el('mText').textContent=missionLabel(m);
  paintHUD();
}
function missionTick(dt){
  if(!MIS.active) return;
  MIS.time-=dt;
  paintClock();
  if(MIS.time<=0){ MIS.active=false; levelFail(); return; }
  var m=curMission(); if(!m) return;
  var t=targetOf(m); if(!t) return;
  var dx=t.x-G.bal.x, dy=t.y-G.bal.y, d=Math.sqrt(dx*dx+dy*dy);
  el('mDist').textContent=mtr(d/4.3);
  el('mArrow').style.transform='rotate('+(Math.atan2(dy,dx)*180/Math.PI+90)+'deg)';
  if(d<MIS.radius){
    if(m.type==='photo'){ flashShot(); completeMission(180); }
    else if(m.type==='pass'){ sfxPlace(); completeMission(120); }
    else if(m.stage===0){ m.stage=1; G.pax++; sfxBoard(); paintMission(); }
    else { m.stage=2; G.pax=Math.max(0,G.pax-1); completeMission(260); }
  }
}
function markStop(s){
  s.seen=true; G.seen++; G.score+=40;
  showBanner(s); showSiteCard(s); recordVisit(s);
  if(G.seen===TOTAL_STOPS){ G.complete=true; sfxAll(); } else sfxPlace();
  paintHUD();
}

/* ---------- wiring ---------- */
if(el('ppBtn')) el('ppBtn').addEventListener('click',function(){ renderPassport(); showScreen('passScreen'); });
if(el('ppBtn2')) el('ppBtn2').addEventListener('click',function(){ renderPassport(); showScreen('passScreen'); });
if(el('ppBack')) el('ppBack').addEventListener('click',function(){ showScreen(G.mode==='levelend'?'landScreen':'startScreen'); });
if(el('ppShare')) el('ppShare').addEventListener('click',sharePicture);
if(el('shareBtn')) el('shareBtn').addEventListener('click',sharePicture);
/* ===== build 9: characters drawn in a polished animated-cartoon style ===== */
function chHash(n){ var x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }

/* one glossy, rounded, studio-lit character head (3D-render look, canvas 2D) */
function gloss(x,y,r,c1,c2,lx,ly){
  var g=ctx.createRadialGradient(x+lx*r,y+ly*r,r*0.10,x,y,r*1.08);
  g.addColorStop(0,c1); g.addColorStop(.62,shade(c1,-8)); g.addColorStop(1,c2);
  return g;
}
function drawFace(cx,cy,r,skin,hair,opt){
  opt=opt||{};
  var t=G.t||0, seed=opt.seed||0, style=opt.hair||'short';
  var deep=shade(skin,-30), warm=shade(skin,16), rim=shade(skin,34);
  var s=Math.sin(t*0.8+seed*2.3);
  var blink=s>0.982?Math.min(1,(s-0.982)/0.018):0;
  var openY=1-blink*0.9;
  ctx.save();
  ctx.translate(cx,cy); ctx.rotate(opt.tilt||0);
  /* neck, rounded and shadowed */
  ctx.fillStyle=gloss(0,r*0.98,r*0.44,shade(skin,-12),shade(skin,-38),-0.2,-0.3);
  ctx.beginPath(); ctx.moveTo(-r*0.34,r*0.70); ctx.lineTo(r*0.34,r*0.70);
  ctx.quadraticCurveTo(r*0.40,r*1.16,r*0.30,r*1.22);
  ctx.lineTo(-r*0.30,r*1.22); ctx.quadraticCurveTo(-r*0.40,r*1.16,-r*0.34,r*0.70);
  ctx.closePath(); ctx.fill();
  /* ears */
  for(var e=-1;e<=1;e+=2){
    ctx.fillStyle=gloss(e*r*0.95,r*0.06,r*0.20,shade(skin,4),shade(skin,-34),-0.3,-0.4);
    ctx.beginPath(); ctx.ellipse(e*r*0.95,r*0.06,r*0.15,r*0.21,0,0,6.2832); ctx.fill();
    ctx.fillStyle='rgba(150,90,60,.18)';
    ctx.beginPath(); ctx.ellipse(e*r*0.96,r*0.08,r*0.07,r*0.11,0,0,6.2832); ctx.fill();
  }
  /* the head volume */
  ctx.beginPath();
  ctx.moveTo(-r*0.98,-r*0.16);
  ctx.bezierCurveTo(-r*0.98,-r*0.92,-r*0.44,-r*1.10,0,-r*1.10);
  ctx.bezierCurveTo(r*0.44,-r*1.10,r*0.98,-r*0.92,r*0.98,-r*0.16);
  ctx.bezierCurveTo(r*0.98,r*0.34,r*0.62,r*0.74,r*0.24,r*0.94);
  ctx.bezierCurveTo(r*0.10,r*1.02,-r*0.10,r*1.02,-r*0.24,r*0.94);
  ctx.bezierCurveTo(-r*0.62,r*0.74,-r*0.98,r*0.34,-r*0.98,-r*0.16);
  ctx.closePath();
  ctx.fillStyle=gloss(0,0,r*1.05,warm,deep,-0.34,-0.44);
  ctx.fill();
  /* rim light on the shadow side and a soft bounce under the jaw */
  ctx.save(); ctx.clip();
  ctx.fillStyle='rgba(255,240,214,.30)';
  ctx.beginPath(); ctx.ellipse(r*0.86,r*0.18,r*0.30,r*0.62,-0.18,0,6.2832); ctx.fill();
  ctx.fillStyle='rgba(140,86,54,.16)';
  ctx.beginPath(); ctx.ellipse(0,r*0.94,r*0.62,r*0.20,0,0,6.2832); ctx.fill();
  ctx.restore();
  /* cheeks */
  ctx.fillStyle='rgba(226,124,104,.18)';
  ctx.beginPath(); ctx.ellipse(-r*0.58,r*0.42,r*0.22,r*0.12,0.1,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r*0.58,r*0.42,r*0.22,r*0.12,-0.1,0,6.2832); ctx.fill();
  /* brows: soft, rounded */
  ctx.strokeStyle=shade(opt.brow||hair,-4); ctx.lineWidth=Math.max(1.6,r*0.11); ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-r*0.64,-r*0.44); ctx.quadraticCurveTo(-r*0.40,-r*0.62,-r*0.16,-r*0.46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r*0.16,-r*0.46); ctx.quadraticCurveTo(r*0.40,-r*0.62,r*0.64,-r*0.44); ctx.stroke();
  /* eyes: big, glossy, with iris depth and two speculars */
  var ex=r*0.45, ey=-r*0.04, ew=r*0.32, eh=(r*0.36)*openY+0.001;
  var irisC=opt.eyes||'#6B4A2A';
  for(var k=-1;k<=1;k+=2){
    var ox=ex*k, ix=ox+(opt.look||0)*r*0.06;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(ox,ey,ew,eh,0,0,6.2832); ctx.clip();
    ctx.fillStyle='#FFFDF8';
    ctx.fillRect(ox-ew,ey-eh,ew*2,eh*2);
    if(openY>0.18){
      var ig=ctx.createRadialGradient(ix,ey+eh*0.16,eh*0.06,ix,ey+eh*0.10,eh*0.90);
      ig.addColorStop(0,shade(irisC,42)); ig.addColorStop(.55,irisC); ig.addColorStop(1,shade(irisC,-44));
      ctx.fillStyle=ig;
      ctx.beginPath(); ctx.arc(ix,ey+eh*0.08,eh*0.74,0,6.2832); ctx.fill();
      ctx.fillStyle='#241708';
      ctx.beginPath(); ctx.arc(ix,ey+eh*0.10,eh*0.32,0,6.2832); ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.97)';
      ctx.beginPath(); ctx.ellipse(ix-eh*0.24,ey-eh*0.26,eh*0.19,eh*0.16,-0.4,0,6.2832); ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.60)';
      ctx.beginPath(); ctx.arc(ix+eh*0.26,ey+eh*0.28,eh*0.10,0,6.2832); ctx.fill();
    }
    /* lid shadow and lashes */
    ctx.fillStyle='rgba(96,58,34,.22)';
    ctx.beginPath(); ctx.ellipse(ox,ey-eh*0.86,ew*1.06,eh*0.42,0,0,6.2832); ctx.fill();
    ctx.restore();
    ctx.strokeStyle=shade(hair,-40); ctx.lineWidth=Math.max(1.8,r*0.10);
    ctx.beginPath(); ctx.moveTo(ox-ew*1.04,ey-eh*0.26);
    ctx.quadraticCurveTo(ox,ey-eh*1.34,ox+ew*1.04,ey-eh*0.26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox+ew*k*1.04,ey-eh*0.30);
    ctx.lineTo(ox+ew*k*1.36,ey-eh*0.60); ctx.stroke();
    ctx.strokeStyle='rgba(150,96,60,.28)'; ctx.lineWidth=Math.max(1,r*0.045);
    ctx.beginPath(); ctx.moveTo(ox-ew*0.86,ey+eh*0.66); ctx.quadraticCurveTo(ox,ey+eh*1.04,ox+ew*0.86,ey+eh*0.66); ctx.stroke();
  }
  /* nose: a soft shadow and a tiny highlight */
  ctx.fillStyle='rgba(150,92,58,.20)';
  ctx.beginPath(); ctx.ellipse(r*0.03,r*0.34,r*0.10,r*0.06,0,0,6.2832); ctx.fill();
  ctx.fillStyle='rgba(255,248,232,.45)';
  ctx.beginPath(); ctx.ellipse(r*0.02,r*0.22,r*0.05,r*0.08,0,0,6.2832); ctx.fill();
  /* mouth */
  var mo=opt.mouth||'smile';
  if(mo==='open'){
    var mg=ctx.createLinearGradient(0,r*0.54,0,r*0.94);
    mg.addColorStop(0,'#8E3838'); mg.addColorStop(1,'#B24A46');
    ctx.fillStyle=mg;
    ctx.beginPath(); ctx.moveTo(-r*0.30,r*0.60); ctx.quadraticCurveTo(0,r*0.50,r*0.30,r*0.60);
    ctx.quadraticCurveTo(0,r*0.98,-r*0.30,r*0.60); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#FFFAF2';
    ctx.beginPath(); ctx.moveTo(-r*0.24,r*0.605); ctx.quadraticCurveTo(0,r*0.56,r*0.24,r*0.605);
    ctx.quadraticCurveTo(0,r*0.68,-r*0.24,r*0.605); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(226,120,112,.55)';
    ctx.beginPath(); ctx.ellipse(0,r*0.86,r*0.12,r*0.06,0,0,6.2832); ctx.fill();
  } else {
    var lg=ctx.createLinearGradient(0,r*0.58,0,r*0.78);
    lg.addColorStop(0,'#C4645C'); lg.addColorStop(1,'#9E4340');
    ctx.strokeStyle=lg; ctx.lineWidth=Math.max(1.6,r*0.085); ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-r*0.27,r*0.62); ctx.quadraticCurveTo(0,r*0.76,r*0.27,r*0.62); ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.ellipse(0,r*0.70,r*0.11,r*0.035,0,0,6.2832); ctx.fill();
  }
  /* hair as a rounded, glossy volume */
  var hairDark=shade(hair,-34), hairLite=shade(hair,26);
  ctx.fillStyle=hair;
  if(style==='scarf'){
    var hg=ctx.createRadialGradient(-r*0.30,-r*0.50,r*0.10,0,-r*0.10,r*1.30);
    hg.addColorStop(0,hairLite); hg.addColorStop(.62,hair); hg.addColorStop(1,hairDark);
    ctx.fillStyle=hg;
    ctx.beginPath();
    ctx.moveTo(-r*1.08,r*0.20);
    ctx.bezierCurveTo(-r*1.18,-r*1.16,r*1.18,-r*1.16,r*1.08,r*0.20);
    ctx.bezierCurveTo(r*0.94,-r*0.26,r*0.62,-r*0.50,r*0.30,-r*0.54);
    ctx.bezierCurveTo(-r*0.10,-r*0.60,-r*0.66,-r*0.38,-r*1.08,r*0.20);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.moveTo(-r*0.78,-r*0.30); ctx.quadraticCurveTo(-r*0.30,-r*0.92,r*0.28,-r*0.86);
    ctx.quadraticCurveTo(-r*0.24,-r*0.74,-r*0.66,-r*0.14); ctx.closePath(); ctx.fill();
  } else {
    var hg2=ctx.createRadialGradient(-r*0.28,-r*0.62,r*0.08,0,-r*0.30,r*1.34);
    hg2.addColorStop(0,hairLite); hg2.addColorStop(.55,hair); hg2.addColorStop(1,hairDark);
    ctx.fillStyle=hg2;
    ctx.beginPath();
    ctx.moveTo(-r*1.08,r*0.08);
    ctx.bezierCurveTo(-r*1.18,-r*1.14,r*1.18,-r*1.14,r*1.08,r*0.08);
    if(style==='long'){ ctx.lineTo(r*1.04,r*0.92); ctx.lineTo(r*0.74,r*0.50); }
    else { ctx.lineTo(r*1.00,-r*0.12); }
    ctx.bezierCurveTo(r*0.84,-r*0.50,r*0.42,-r*0.66,r*0.04,-r*0.58);
    ctx.bezierCurveTo(-r*0.34,-r*0.50,-r*0.78,-r*0.40,-r*0.96,-r*0.02);
    if(style==='long'){ ctx.lineTo(-r*0.74,r*0.50); ctx.lineTo(-r*1.04,r*0.92); }
    ctx.closePath(); ctx.fill();
    /* fringe: two soft locks over the brow */
    ctx.beginPath();
    ctx.moveTo(-r*1.00,-r*0.16);
    ctx.quadraticCurveTo(-r*0.64,-r*0.62,-r*0.26,-r*0.46);
    ctx.quadraticCurveTo(-r*0.54,-r*0.20,-r*0.64,r*0.12);
    ctx.quadraticCurveTo(-r*0.88,-r*0.04,-r*1.00,-r*0.16); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r*0.30,-r*0.54);
    ctx.quadraticCurveTo(r*0.04,-r*0.88,r*0.38,-r*0.50);
    ctx.quadraticCurveTo(r*0.10,-r*0.40,-r*0.06,-r*0.14);
    ctx.quadraticCurveTo(-r*0.24,-r*0.30,-r*0.30,-r*0.54); ctx.closePath(); ctx.fill();
    if(style==='curly'){
      for(var c=0;c<8;c++){
        var a=-2.6+c*0.30;
        var cxx=Math.cos(a)*r*0.88, cyy=Math.sin(a)*r*0.84-r*0.30;
        ctx.fillStyle=gloss(cxx,cyy,r*0.32,hairLite,hairDark,-0.3,-0.4);
        ctx.beginPath(); ctx.arc(cxx,cyy,r*0.30,0,6.2832); ctx.fill();
      }
      ctx.fillStyle=hg2;
    }
    if(style==='ponytail'){
      ctx.fillStyle=gloss(r*1.02,-r*0.44,r*0.44,hairLite,hairDark,-0.3,-0.4);
      ctx.beginPath(); ctx.ellipse(r*1.02,-r*0.44,r*0.30,r*0.48,-0.5,0,6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r*0.90,-r*0.82,r*0.22,r*0.24,0,0,6.2832); ctx.fill();
    }
    /* glossy sheen across the crown */
    ctx.fillStyle='rgba(255,255,255,.26)';
    ctx.beginPath();
    ctx.moveTo(-r*0.72,-r*0.66);
    ctx.quadraticCurveTo(-r*0.10,-r*1.00,r*0.54,-r*0.56);
    ctx.quadraticCurveTo(-r*0.02,-r*0.78,-r*0.72,-r*0.66); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.14)';
    ctx.beginPath(); ctx.ellipse(r*0.10,-r*0.86,r*0.30,r*0.10,-0.12,0,6.2832); ctx.fill();
    ctx.strokeStyle='rgba(0,0,0,.13)'; ctx.lineWidth=Math.max(1,r*0.05);
    for(var hh=-2;hh<=2;hh++){
      ctx.beginPath(); ctx.moveTo(hh*r*0.22,-r*0.56);
      ctx.quadraticCurveTo(hh*r*0.32,-r*0.84,hh*r*0.22,-r*1.00); ctx.stroke();
    }
  }
  if(opt.beard){
    ctx.fillStyle='rgba(52,36,24,.26)';
    ctx.beginPath();
    ctx.moveTo(-r*0.64,r*0.42); ctx.quadraticCurveTo(0,r*1.18,r*0.64,r*0.42);
    ctx.quadraticCurveTo(0,r*0.82,-r*0.64,r*0.42); ctx.fill();
  }
  ctx.restore();
}

/* the small figures on the map: clean silhouette, real proportions, a breathing idle */
function personTop(x,y,shirt,ph,walk){
  var t=G.t||0, h=chHash(x*0.013+y*0.007);
  var skin=['#F0C9A4','#D9A377','#B87B4E','#EFD3B4'][Math.floor(h*4)%4];
  var hair=['#2A1B12','#3E2A18','#5E3E22','#1C1C1C','#7A5230'][Math.floor(h*5)%5];
  var pants=['#3E4A5A','#4A4038','#2E3E52'][Math.floor(h*3)%3];
  var bob=walk?Math.abs(Math.sin(ph*8))*1.5:Math.sin(t*1.6+h*6)*0.6;
  var swing=walk?Math.sin(ph*8)*3.0:Math.sin(t*1.2+h*4)*0.7;
  ctx.save(); ctx.translate(x,y);
  ctx.fillStyle='rgba(30,20,8,.20)';
  ctx.beginPath(); ctx.ellipse(2,1.6,7.2,3.0,0,0,6.2832); ctx.fill();
  ctx.strokeStyle=pants; ctx.lineWidth=3.1; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-1.7,-8.5); ctx.lineTo(-1.9-swing*0.8,-1.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1.7,-8.5); ctx.lineTo(1.9+swing*0.8,-1.6); ctx.stroke();
  ctx.strokeStyle='#3A2A1C'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(-1.9-swing*0.8,-1.4); ctx.lineTo(-3.0-swing*0.8,-1.0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1.9+swing*0.8,-1.4); ctx.lineTo(3.0+swing*0.8,-1.0); ctx.stroke();
  ctx.fillStyle=gloss(0,-13,11,shade(shirt,18),shade(shirt,-26),-0.3,-0.4);
  ctx.beginPath();
  ctx.moveTo(-4.6,-8.2);
  ctx.quadraticCurveTo(-5.6,-15.5,-3.4,-17.6);
  ctx.lineTo(3.4,-17.6);
  ctx.quadraticCurveTo(5.6,-15.5,4.6,-8.2);
  ctx.quadraticCurveTo(0,-6.9,-4.6,-8.2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.13)';
  ctx.beginPath();
  ctx.moveTo(-4.6,-8.2); ctx.quadraticCurveTo(-5.6,-15.5,-3.4,-17.6);
  ctx.lineTo(-0.4,-17.6); ctx.lineTo(-0.9,-7.4); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.55)';
  ctx.beginPath(); ctx.moveTo(-2.6,-17.4); ctx.lineTo(0,-14.6); ctx.lineTo(2.6,-17.4);
  ctx.lineTo(1.6,-17.9); ctx.lineTo(0,-16.0); ctx.lineTo(-1.6,-17.9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle=shirt; ctx.lineWidth=2.6;
  ctx.beginPath(); ctx.moveTo(-4.2,-16.6); ctx.lineTo(-5.8-swing*0.5,-10.4+bob*0.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4.2,-16.6); ctx.lineTo(5.8+swing*0.5,-10.4-bob*0.3); ctx.stroke();
  ctx.fillStyle=skin;
  ctx.beginPath(); ctx.arc(-5.9-swing*0.5,-9.9+bob*0.3,1.5,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(5.9+swing*0.5,-9.9-bob*0.3,1.5,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0,-21.4+bob*0.35,4.0,4.5,0,0,6.2832); ctx.fill();
  ctx.fillStyle=hair;
  ctx.beginPath();
  ctx.moveTo(-4.1,-21.8+bob*0.35);
  ctx.bezierCurveTo(-4.5,-26.6+bob*0.35,4.5,-26.6+bob*0.35,4.1,-21.8+bob*0.35);
  ctx.bezierCurveTo(2.4,-24.0+bob*0.35,-2.4,-24.0+bob*0.35,-4.1,-21.8+bob*0.35);
  ctx.closePath(); ctx.fill();
  if(h>0.55){
    ctx.beginPath(); ctx.ellipse(-3.6,-20.2+bob*0.35,1.5,2.6,0.2,0,6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3.6,-20.2+bob*0.35,1.5,2.6,-0.2,0,6.2832); ctx.fill();
  }
  ctx.fillStyle='rgba(40,26,14,.75)';
  ctx.beginPath(); ctx.arc(-1.3,-21.6+bob*0.35,0.55,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(1.3,-21.6+bob*0.35,0.55,0,6.2832); ctx.fill();
  ctx.restore();
}

/* ================= first person: the pilot, the burner, the basket ================= */
function drawFirstPerson(){
  var W2=W, H2=H;
  var burn=G.bal.burn||0;
  var sway=Math.sin(G.t*0.8)*0.012;
  var lean=clamp((G.bal.vx||0)/2600,-0.10,0.10);

  /* the underside of the envelope, above your head */
  var eg=ctx.createLinearGradient(0,0,0,H2*0.18);
  eg.addColorStop(0,'#7E241C'); eg.addColorStop(.55,'#A8322A'); eg.addColorStop(1,'rgba(120,40,30,0)');
  ctx.fillStyle=eg;
  ctx.beginPath();
  ctx.moveTo(-10,-10); ctx.lineTo(W2+10,-10); ctx.lineTo(W2+10,H2*0.048);
  ctx.quadraticCurveTo(W2*0.5,H2*0.175,-10,H2*0.048);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(58,14,8,.55)'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(-10,H2*0.048); ctx.quadraticCurveTo(W2*0.5,H2*0.175,W2+10,H2*0.048); ctx.stroke();

  /* the ropes running up to the crown */
  ctx.strokeStyle='rgba(58,40,22,.62)'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(W2*0.14,H2*0.84); ctx.lineTo(W2*0.33,H2*0.10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W2*0.86,H2*0.84); ctx.lineTo(W2*0.67,H2*0.10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W2*0.27,H2*0.86); ctx.lineTo(W2*0.41,H2*0.11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W2*0.73,H2*0.86); ctx.lineTo(W2*0.59,H2*0.11); ctx.stroke();

  /* ---- the burner block hanging over the basket ---- */
  var bx=W2/2+sway*40, by=H2*0.285;
  ctx.save(); ctx.translate(bx,by); ctx.rotate(lean*0.5);
  /* the flame, tied to the controls */
  if(burn>0.22){
    var fl=Math.min(1,burn)*(0.85+Math.sin(G.t*24)*0.15);
    var fg=ctx.createRadialGradient(0,-6,2,0,-6,58*fl);
    fg.addColorStop(0,'rgba(255,250,214,'+(0.95*fl).toFixed(2)+')');
    fg.addColorStop(.4,'rgba(255,178,66,'+(0.8*fl).toFixed(2)+')');
    fg.addColorStop(1,'rgba(255,96,20,0)');
    ctx.fillStyle=fg;
    ctx.beginPath(); ctx.ellipse(0,-10,26*fl,44*fl,0,0,6.2832); ctx.fill();
    ctx.fillStyle='rgba(255,232,170,'+(0.55*fl).toFixed(2)+')';
    ctx.beginPath(); ctx.ellipse(0,-2,9*fl,17*fl,0,0,6.2832); ctx.fill();
  }
  /* the metal frame and its jets */
  ctx.fillStyle='#6E6A62';
  ctx.fillRect(-38,-2,76,16);
  ctx.fillStyle='#8B877E'; ctx.fillRect(-38,-2,76,5);
  ctx.fillStyle='#4E4A44';
  ctx.fillRect(-26,10,10,7); ctx.fillRect(16,10,10,7);
  ctx.fillStyle='#9A958C';
  ctx.fillRect(-34,-14,6,14); ctx.fillRect(28,-14,6,14);
  ctx.restore();

  var px=W2*0.42, py=H2*0.545, bob=Math.sin(G.t*1.1)*2.4;
  var use3D=t3firstPerson();
  if(!use3D){
  /* ---- the pilot, seen from behind: shoulders, jacket, hair ---- */
  var px=W2*0.42, py=H2*0.545, bob=Math.sin(G.t*1.1)*2.4;
  ctx.save();
  ctx.translate(px,py+bob);
  ctx.rotate(lean*0.6);
  /* arms raised to the controls, sleeves with a cuff */
  ctx.strokeStyle='#3B5872'; ctx.lineWidth=19; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-44,44); ctx.lineTo(-33,-44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44,44); ctx.lineTo(33,-44); ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.12)'; ctx.lineWidth=6;
  ctx.beginPath(); ctx.moveTo(-46,26); ctx.lineTo(-38,-30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(46,26); ctx.lineTo(38,-30); ctx.stroke();
  ctx.strokeStyle='#2C4459'; ctx.lineWidth=20;
  ctx.beginPath(); ctx.moveTo(-36,-40); ctx.lineTo(-33,-52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(36,-40); ctx.lineTo(33,-52); ctx.stroke();
  /* hands on the lines */
  ctx.fillStyle='#E2B48C';
  ctx.beginPath(); ctx.ellipse(-33,-56,7.5,8.5,0.2,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(33,-56,7.5,8.5,-0.2,0,6.2832); ctx.fill();
  ctx.strokeStyle='rgba(120,74,44,.45)'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.moveTo(-37,-58); ctx.lineTo(-29,-54); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(37,-58); ctx.lineTo(29,-54); ctx.stroke();
  /* the torso: a proper jacket with a yoke, seams and folds */
  var jg=ctx.createLinearGradient(-46,0,46,0);
  jg.addColorStop(0,'#2F4A62'); jg.addColorStop(.45,'#3F6180'); jg.addColorStop(1,'#2A4258');
  ctx.fillStyle=jg;
  ctx.beginPath();
  ctx.moveTo(-44,66);
  ctx.bezierCurveTo(-48,26,-42,-8,-30,-18);
  ctx.quadraticCurveTo(0,-30,30,-18);
  ctx.bezierCurveTo(42,-8,48,26,44,66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.10)';
  ctx.beginPath(); ctx.ellipse(-32,-16,13,11,0.3,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(32,-16,13,11,-0.3,0,6.2832); ctx.fill();
  /* shoulder yoke */
  ctx.fillStyle='rgba(255,255,255,.07)';
  ctx.beginPath();
  ctx.moveTo(-46,18); ctx.quadraticCurveTo(0,-6,46,18);
  ctx.quadraticCurveTo(0,6,-46,18); ctx.closePath(); ctx.fill();
  /* back seam and folds */
  ctx.strokeStyle='rgba(16,28,40,.35)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(0,-18); ctx.lineTo(0,60); ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.10)'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(-30,4); ctx.quadraticCurveTo(-22,30,-26,58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30,4); ctx.quadraticCurveTo(22,30,26,58); ctx.stroke();
  /* collar */
  ctx.fillStyle='#34506B';
  ctx.beginPath();
  ctx.moveTo(-22,-22); ctx.quadraticCurveTo(0,-40,22,-22);
  ctx.quadraticCurveTo(0,-30,-22,-22); ctx.closePath(); ctx.fill();
  /* neck */
  ctx.fillStyle='#D9A377';
  ctx.beginPath(); ctx.moveTo(-10,-22); ctx.lineTo(10,-22); ctx.lineTo(8,-46); ctx.lineTo(-8,-46); ctx.closePath(); ctx.fill();
  /* ears */
  ctx.fillStyle='#D9A377';
  ctx.beginPath(); ctx.ellipse(-16,-62,4.0,5.6,0.15,0,6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(16,-62,4.0,5.6,-0.15,0,6.2832); ctx.fill();
  /* head from behind */
  ctx.fillStyle='#E2B48C';
  ctx.beginPath(); ctx.ellipse(0,-64,15.5,17.5,0,0,6.2832); ctx.fill();
  /* hair: a full mass with locks and a highlight band */
  var hg=ctx.createLinearGradient(0,-92,0,-48);
  hg.addColorStop(0,'#3B2716'); hg.addColorStop(1,'#241708');
  ctx.fillStyle=hg;
  ctx.beginPath();
  ctx.moveTo(-17,-60);
  ctx.bezierCurveTo(-20,-84,-10,-92,0,-88);
  ctx.bezierCurveTo(10,-92,20,-84,17,-60);
  ctx.bezierCurveTo(14,-50,8,-48,5,-54);
  ctx.bezierCurveTo(1,-48,-1,-48,-5,-54);
  ctx.bezierCurveTo(-8,-48,-14,-50,-17,-60);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-8,-86); ctx.quadraticCurveTo(-4,-96,0,-88); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(2,-88); ctx.quadraticCurveTo(7,-97,10,-86); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.22)'; ctx.lineWidth=1.8;
  for(var hh=-2;hh<=2;hh++){
    ctx.beginPath(); ctx.moveTo(hh*6,-88);
    ctx.quadraticCurveTo(hh*8,-74,hh*6.5,-62); ctx.stroke();
  }
  ctx.fillStyle='rgba(255,255,255,.13)';
  ctx.beginPath();
  ctx.moveTo(-13,-84); ctx.quadraticCurveTo(0,-92,13,-84);
  ctx.quadraticCurveTo(0,-86,-13,-84); ctx.closePath(); ctx.fill();
  /* warm rim of light from the burner on his shoulders */
  if(burn>0.22){
    ctx.fillStyle='rgba(255,196,110,'+(0.22*burn).toFixed(2)+')';
    ctx.beginPath(); ctx.ellipse(0,-14,56,26,0,0,6.2832); ctx.fill();
    ctx.fillStyle='rgba(255,214,150,'+(0.18*burn).toFixed(2)+')';
    ctx.beginPath(); ctx.ellipse(0,-80,26,12,0,0,6.2832); ctx.fill();
  }
  ctx.restore();

  /* ---- the tourists in the basket with him ---- */
  var paxN=Math.min(3,Math.max(1,G.pax||1));
  var shirts=['#C8543C','#4A8A5E','#8A5EA8'];
  var skins=['#F0C9A4','#C98A5E','#EFD3B4'];
  var hairs=['#3A2A1A','#5E3E22','#1C1C1C'];
  var styles=['long','scarf','curly'];
  for(var q=0;q<paxN;q++){
    var qx=W2*(0.575+q*0.135), qy=H2*0.628+Math.sin(G.t*1.4+q*1.7)*2.0;
    ctx.save(); ctx.translate(qx,qy); ctx.scale(0.82,0.82);
    ctx.rotate(Math.sin(G.t*1.1+q*2.1)*0.02);
    /* shoulders and body with folds */
    var sg=ctx.createLinearGradient(-30,0,30,0);
    sg.addColorStop(0,shade(shirts[q%3],-18)); sg.addColorStop(.5,shirts[q%3]); sg.addColorStop(1,shade(shirts[q%3],-24));
    ctx.fillStyle=sg;
    ctx.beginPath();
    ctx.moveTo(-36,300);
    ctx.bezierCurveTo(-42,70,-34,4,-20,-8);
    ctx.quadraticCurveTo(0,-20,20,-8);
    ctx.bezierCurveTo(34,4,42,70,36,300);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.ellipse(-11,26,15,30,0.12,0,6.2832); ctx.fill();
    ctx.fillStyle='rgba(0,0,0,.13)';
    ctx.beginPath(); ctx.ellipse(18,60,14,60,0.05,0,6.2832); ctx.fill();
    /* collar */
    ctx.fillStyle='rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.moveTo(-13,-8); ctx.lineTo(0,6); ctx.lineTo(13,-8);
    ctx.lineTo(9,-11); ctx.lineTo(0,-1); ctx.lineTo(-9,-11); ctx.closePath(); ctx.fill();
    /* folds */
    ctx.strokeStyle='rgba(0,0,0,.14)'; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.moveTo(-17,24); ctx.quadraticCurveTo(-8,60,-13,104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18,30); ctx.quadraticCurveTo(10,64,16,106); ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.18)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-24,34); ctx.quadraticCurveTo(-16,70,-20,100); ctx.stroke();
    /* arms resting on the rim */
    for(var ar=-1;ar<=1;ar+=2){
      var ax=ar*27, elbowY=90, handY=170;
      ctx.strokeStyle=shade(shirts[q%3],-14); ctx.lineWidth=15; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(ax,6); ctx.quadraticCurveTo(ax+ar*8,elbowY,ax+ar*9,handY-14); ctx.stroke();
      ctx.strokeStyle='rgba(255,255,255,.16)'; ctx.lineWidth=5;
      ctx.beginPath(); ctx.moveTo(ax-2,14); ctx.quadraticCurveTo(ax+ar*6,elbowY-20,ax+ar*7,handY-40); ctx.stroke();
      ctx.fillStyle=gloss(ax+ar*9,handY,11,shade(skins[q%3],8),shade(skins[q%3],-30),-0.3,-0.4);
      ctx.beginPath(); ctx.ellipse(ax+ar*9,handY,8.0,9.0,ar*0.1,0,6.2832); ctx.fill();
    }
    /* the face */
    drawFace(0,-52,25,skins[q%3],hairs[q%3],{hair:styles[q%3],seed:q+1,eyes:['#6B4A2A','#3A5A6A','#4A6B3A'][q%3],mouth:q===0?'open':'smile'});
    ctx.restore();
  }
  }
  /* the control lines running from the burner down into his hands */
  ctx.strokeStyle='rgba(52,38,22,.85)'; ctx.lineWidth=2.6;
  var hy=(use3D?H2*0.705:(py+bob-45));
  var hx=(use3D?W2*0.345:px);
  var sp=(use3D?27:29);
  ctx.beginPath(); ctx.moveTo(bx-16,by+18); ctx.lineTo(hx-sp,hy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx+16,by+18); ctx.lineTo(hx+sp,hy); ctx.stroke();

  /* ---- the basket rim in the foreground ---- */
  var rimY=H2*0.80, rimH=H2*0.20;
  var wg=ctx.createLinearGradient(0,rimY,0,H2);
  wg.addColorStop(0,'#C08A4E'); wg.addColorStop(.35,'#9A6832'); wg.addColorStop(1,'#5E3C18');
  ctx.fillStyle=wg;
  ctx.beginPath();
  ctx.moveTo(-20,H2+10); ctx.lineTo(-20,rimY+26);
  ctx.quadraticCurveTo(W2*0.5,rimY-20,W2+20,rimY+26);
  ctx.lineTo(W2+20,H2+10); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(70,44,18,.40)'; ctx.lineWidth=2;
  for(var k=1;k<7;k++){
    var yy=rimY+8+k*((H2-rimY)/7);
    ctx.beginPath(); ctx.moveTo(-20,yy); ctx.quadraticCurveTo(W2*0.5,yy-30,W2+20,yy); ctx.stroke();
  }
  ctx.strokeStyle='rgba(255,226,180,.55)'; ctx.lineWidth=3.4;
  ctx.beginPath(); ctx.moveTo(-20,rimY+26); ctx.quadraticCurveTo(W2*0.5,rimY-20,W2+20,rimY+26); ctx.stroke();
}
var T3M={};
/* ===== build 11: licensed CC0 3D character models (glTF, "Cozy Villagers" by Grab3D, CC0-1.0) ===== */
var T3={ok:false,r:null,scene:null,cam:null,cv:null,loader:null,ready:false,fail:false,busy:false,chars:{},last:0};

/* palette: glTF material name -> colour. These models use flat colours, so tinting is safe. */
var T3SPECS=[
  {key:'pilot',model:'mail-carrier',face:-1,yaw:0.26,h:0.240,x:0.415,y:0.872,tint:{
     top_primary:0x3E6187, top_secondary:0x2C4A66, top_metal:0x8A5A2A,
     hat_primary:0x2A4661, hat_secondary:0x1E3549, hat_metal:0x8A5A2A,
     shoes_secondary:0x2B2B31, shoes_accent:0x1E1E22,
     back_primary:0x35526F, back_secondary:0x24384A, back_metal:0x8A5A2A,
     handL_primary:0xC49A72, handL_accent:0x8A5A2A}},
  {key:'pax0',model:'genkid',face:1,rot:-Math.PI/2,yaw:0.10,h:0.198,x:0.645,y:0.900,tint:{
     top_primary:0xCC5A3E, top_secondary:0xE8DCC6, hair:0x4A2A16,
     bottom_primary:0x3A4E6B, bottom_secondary:0x2E3F58,
     shoes_primary:0x8B3A2E, shoes_secondary:0xF0E6D6, shoes_accent:0x5A2418,
     back_primary:0xCC5A3E, back_secondary:0xB04A32, back_accent:0xE8DCC6}},
  {key:'pax1',model:'market-vendor',face:1,yaw:-0.10,h:0.205,x:0.757,y:0.894,tint:{
     top_primary:0x3E7A57, top_secondary:0xD8E0D0, top_metal:0xC8A44A,
     bottom_primary:0x3A3F4C, bottom_secondary:0x2C3038,
     shoes_primary:0x6B4A32, shoes_secondary:0x8A6446, shoes_accent:0x4A3220,
     handL_primary:0x8B5A3C, handL_secondary:0x6B422A, handL_accent:0xC8A44A}},
  {key:'pax2',model:'grandma',face:1,yaw:0.08,h:0.195,x:0.865,y:0.899,tint:{
     top_primary:0x7A5EA8, top_secondary:0xC9B8DE,
     bottom_primary:0x4A4258, bottom_secondary:0x3A3346,
     shoes_primary:0x6B4A32, shoes_secondary:0x8A6446, shoes_accent:0x4A3220}}
];

function t3init(){
  if(T3.ok) return true;
  if(typeof THREE==='undefined') return false;
  try{
    var cv=document.createElement('canvas');
    var r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true,premultipliedAlpha:true});
    r.setPixelRatio(1);
    r.setClearAlpha(0);
    if('outputColorSpace' in r) r.outputColorSpace=THREE.SRGBColorSpace;
    if('outputEncoding' in r) r.outputEncoding=THREE.sRGBEncoding;
    r.toneMapping=THREE.ACESFilmicToneMapping;
    r.toneMappingExposure=0.98;
    var scene=new THREE.Scene();
    var cam=new THREE.OrthographicCamera(0,390,0,-844,-500,500);
    cam.position.set(0,0,100);
    scene.add(new THREE.HemisphereLight(0xFFF3D8,0xB07B45,0.40));
    var key=new THREE.DirectionalLight(0xFFF6E2,1.00); key.position.set(-2.4,3.4,4.2); scene.add(key);
    var fill=new THREE.DirectionalLight(0x9FC4E8,0.28); fill.position.set(3.2,0.6,-2.4); scene.add(fill);
    var rim=new THREE.DirectionalLight(0xFFE0AE,0.35); rim.position.set(0.4,-2.2,3.0); scene.add(rim);
    try{
      var ec=document.createElement('canvas'); ec.width=64; ec.height=32;
      var ex=ec.getContext('2d');
      var eg=ex.createLinearGradient(0,0,0,32);
      eg.addColorStop(0,'#d8ecff'); eg.addColorStop(.48,'#fff2d8');
      eg.addColorStop(.52,'#e8cfae'); eg.addColorStop(1,'#6d5236');
      ex.fillStyle=eg; ex.fillRect(0,0,64,32);
      var etex=new THREE.CanvasTexture(ec); etex.mapping=THREE.EquirectangularReflectionMapping;
      var pm=new THREE.PMREMGenerator(r); pm.compileEquirectangularShader();
      scene.environment=pm.fromEquirectangular(etex).texture;
      etex.dispose(); pm.dispose();
    }catch(e2){}
    T3.r=r; T3.scene=scene; T3.cam=cam; T3.cv=cv; T3.ok=true; T3.last=0;
    if(typeof THREE.GLTFLoader==='function') T3.loader=new THREE.GLTFLoader();
    t3load();
    return true;
  }catch(e){ T3.ok=false; return false; }
}
function t3resize(){
  if(!T3.ok) return;
  T3.r.setSize(Math.round(W),Math.round(H),false);
  T3.cam.left=0; T3.cam.right=W; T3.cam.top=0; T3.cam.bottom=-H;
  T3.cam.updateProjectionMatrix();
}
function t3dec(b64){
  var s=atob(b64), n=s.length, a=new Uint8Array(n);
  for(var i=0;i<n;i++) a[i]=s.charCodeAt(i);
  return a.buffer;
}
function t3bone(root,name){
  return root.getObjectByName(name)||root.getObjectByName(name.replace('.',''))||null;
}
function t3build(spec,g){
  var root=g.scene;
  var box=new THREE.Box3().setFromObject(root);
  var size=box.getSize(new THREE.Vector3());
  root.position.y-=box.min.y;
  root.traverse(function(o){
    o.frustumCulled=false;
    if(o.isMesh&&o.material){
      var ms=o.material.length?o.material:[o.material];
      for(var i=0;i<ms.length;i++){
        var m=ms[i];
        if(spec.tint&&spec.tint[m.name]!==undefined) m.color.setHex(spec.tint[m.name]);
        if(m.roughness!==undefined) m.roughness=Math.max(0.34,Math.min(0.70,m.roughness));
        m.metalness=0.0;
        m.envMapIntensity=0.18;
        m.needsUpdate=true;
      }
    }
  });
  var wrap=new THREE.Group();
  wrap.add(root);
  wrap.rotation.y=(spec.rot!==undefined?spec.rot:(spec.face<0?Math.PI:0))+(spec.yaw||0);
  var clip=null;
  for(var c=0;c<g.animations.length;c++) if(g.animations[c].name==='idle') clip=g.animations[c];
  if(!clip&&g.animations.length) clip=g.animations[0];
  var mixer=new THREE.AnimationMixer(root);
  if(clip){ mixer.clipAction(clip).play(); mixer.setTime(1.4+Math.random()*2.0); }
  T3.chars[spec.key]={wrap:wrap,root:root,mixer:mixer,spec:spec,h:size.y,
    head:t3bone(root,'head'),armL:t3bone(root,'upperArm.L'),armR:t3bone(root,'upperArm.R'),
    foreL:t3bone(root,'lowerArm.L'),foreR:t3bone(root,'lowerArm.R'),chest:t3bone(root,'chest')};
  T3.scene.add(wrap);
}
function t3load(){
  if(!T3.loader||T3.busy||T3.ready) return;
  T3.busy=true;
  var i=0;
  function next(){
    if(i>=T3SPECS.length){ T3.ready=true; T3.busy=false; return; }
    var spec=T3SPECS[i++];
    var url='assets/'+spec.model+'.glb';
    try{
      T3.loader.load(url,function(g){
        try{ t3build(spec,g); }catch(e){ T3.fail=true; }
        setTimeout(next,60);
      },undefined,function(){ T3.fail=true; setTimeout(next,60); });
    }catch(e){ T3.fail=true; next(); }
  }
  next();
}
function t3place(ch,x,y,h,z,tilt){
  var c=T3.chars[ch];
  if(!c) return;
  var s=(h||1)/c.h;
  c.wrap.position.set(x,-y,z||0);
  c.wrap.scale.set(s,s,s);
  c.wrap.rotation.z=tilt||0;
}
function t3draw(){
  if(!T3.ok) return false;
  if(!T3.chars||!Object.keys(T3.chars).length) return false;
  try{
    T3.r.render(T3.scene,T3.cam);
    ctx.drawImage(T3.cv,0,0,W,H);
    return true;
  }catch(e){ T3.ok=false; return false; }
}
window.__t3={specs:T3SPECS,chars:T3.chars,pose:{x:-0.50,y:0,z:1.35},st:function(){return T3;}};
setTimeout(function(){ try{ t3init(); }catch(e){} },1100);
function t3firstPerson(){
  if(!T3.ok&&!t3init()) return false;
  if(!T3.ready) return false;
  t3resize();
  var t=G.t||0;
  var now=performance.now();
  var dt=T3.last?Math.min(0.05,(now-T3.last)/1000):0.016;
  T3.last=now;
  var lean=clamp((G.bal.vx||0)/2600,-0.10,0.10);
  var pose=window.__t3.pose;

  /* the pilot, seen from behind, hands up on the control lines */
  var c=T3.chars.pilot;
  if(c){
    var ps=c.spec;
    t3place('pilot',W*ps.x,H*ps.y+Math.sin(t*1.1)*1.8,H*ps.h,0.6,lean*0.45);
    c.mixer.update(dt);
    if(c.head) c.head.rotation.y+=Math.sin(t*0.55)*0.10;
    if(c.armL){ c.armL.rotation.x+=pose.x+Math.sin(t*1.5)*0.03; c.armL.rotation.z+=pose.z; }
    if(c.armR){ c.armR.rotation.x+=pose.x-Math.sin(t*1.5)*0.03; c.armR.rotation.z-=pose.z; }
    if(c.foreL){ c.foreL.rotation.x+=pose.y; }
    if(c.foreR){ c.foreR.rotation.x+=pose.y; }
  }

  /* the tourists in the basket with him */
  var n=Math.min(3,Math.max(1,G.pax||1));
  var keys=['pax0','pax1','pax2'];
  for(var q=0;q<3;q++){
    var pc=T3.chars[keys[q]];
    if(!pc) continue;
    var vis=(q<n);
    pc.wrap.visible=vis;
    if(!vis) continue;
    var qs=pc.spec;
    t3place(keys[q],W*qs.x,H*qs.y+Math.sin(t*1.4+q*1.7)*1.8,H*qs.h,-0.4-q*0.5,0);
    pc.mixer.update(dt);
    if(pc.head) pc.head.rotation.y+=Math.sin(t*0.8+q*2.1)*0.18;
    if(pc.chest) pc.chest.rotation.z+=Math.sin(t*1.2+q)*0.02;
  }
  return t3draw();
}
})();
