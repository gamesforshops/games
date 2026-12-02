/* ---------- core ---------- */
var KEY = 'rawdati_v1';
function defaultState(){
  return {name:'', sound:true, steps:{}, words:0, sit:0, sent:0, gameBest:0, days:[], seen:{}, album:{days:{}, streak:0}, mission:{date:'', parts:{}}};
}
var state = defaultState();
function keyFor(n){ return 'rawdati_v1_' + n; }

function load(){
  try{
    var raw = localStorage.getItem(KEY);
    if(raw){ var o = JSON.parse(raw); for(var k in o){ if(o[k]!==undefined) state[k]=o[k]; } }
  }catch(e){}
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} }

function arNum(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function $(id){ return document.getElementById(id); }
function el(tag, cls, html){ var e=document.createElement(tag); if(cls) e.className=cls; if(html!==undefined) e.innerHTML=html; return e; }
function shuffle(a){ a=a.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }

/* ---------- speech ---------- */
var voices = [];
function refreshVoices(){ try{ voices = window.speechSynthesis.getVoices() || []; }catch(e){ voices=[]; } }
if('speechSynthesis' in window){
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}
function pickVoice(lang){
  if(!voices.length) refreshVoices();
  var want = (lang||'ar').slice(0,2).toLowerCase();
  var exact = null, near = null;
  for(var i=0;i<voices.length;i++){
    var v = voices[i], l = (v.lang||'').toLowerCase();
    if(l === (lang||'').toLowerCase()) { exact = v; break; }
    if(!near && l.indexOf(want) === 0) near = v;
  }
  return exact || near || null;
}
var clipEl = null, clipKey = null, speakingNow = false;
var speechQ = [];
function clipSrc(k){ return (window.AUDIO && AUDIO[k]) || null; }
function clipPackOf(k){
  if(!k || !window.CLIP_PACK) return null;
  var n = CLIP_PACK[k];
  return (n == null) ? null : ('audio' + n + '.js');
}
/* clip lives in a lazy pack: fetch that pack with priority, then cb(src|null) */
function ensureClip(k, cb){
  var src = clipSrc(k);
  if(src){ cb(src); return; }
  var pk = clipPackOf(k);
  if(!pk || !window.packWant){ cb(null); return; }
  var done = false;
  var to = setTimeout(function(){ fin(false); }, 25000);
  try{ window.packWant(pk, function(ok){ fin(ok); }); }catch(e){ fin(false); }
  function fin(ok){
    if(done) return; done = true; clearTimeout(to);
    cb(ok ? clipSrc(k) : null);
  }
}
function warmKey(k){ if(!clipSrc(k) && window.packWant){ var pk = clipPackOf(k); if(pk){ try{ window.packWant(pk, function(){}); }catch(e){} } } }
var sayTok = 0;
function startClip(k){
  var src = clipSrc(k); if(!src) return false;
  try{
    if(!clipEl){ clipEl = new Audio(); clipEl.preload = 'auto'; }
    if(clipKey !== k){ clipEl.src = src; clipKey = k; }
    try{ clipEl.currentTime = 0; }catch(e){}
    speakingNow = true;
    clipEl.onended = function(){ speakingNow = false; pumpSpeech(); };
    clipEl.onerror = function(){ try{ window.__aud.last = 'media error code ' + (clipEl.error && clipEl.error.code); window.__aud.errs++; }catch(x){} speakingNow = false; pumpSpeech(); };
    var p = clipEl.play();
    window.__aud = window.__aud || {plays:0, errs:0, last:''};
    window.__aud.plays++;
    if(p && p.catch) p.catch(function(e){
      window.__aud.errs++; window.__aud.last = (e && (e.name + ': ' + e.message)) || 'play rejected';
      var now = Date.now(); if(now - (window.__audToastAt||0) > 8000){ window.__audToastAt = now; try{ toast('الصوت مش متاح دلوقتي — دوس على الشاشة وجرّب تاني 🔇'); }catch(x){} }
      speakingNow = false; pumpSpeech();
    });
    return true;
  }catch(e){ speakingNow = false; return false; }
}
function playKey(k){
  if(!state.sound) return false;
  sayTok++;
  speechQ = [];
  if(clipEl){ try{ clipEl.pause(); }catch(e){} }
  speakingNow = false;
  if(startClip(k)) return true;
  ensureClip(k, function(src){ if(src) startClip(k); });
  return false;
}
function say(k, text, lang){
  if(!state.sound) return;
  var tok = ++sayTok;
  speechQ = [];
  if(clipEl){ try{ clipEl.pause(); }catch(e){} }
  if(window.speechSynthesis){ try{ speechSynthesis.cancel(); }catch(e){} }
  speakingNow = false;
  if(startClip(k)) return;
  if(clipPackOf(k) && window.packWant){
    // pack not loaded yet: hold the queue, fetch it, then play the clip;
    // fall back to device TTS only if the pack cannot be fetched
    speakingNow = true;
    try{ toast('الصوت بيتحمّل ⏳'); }catch(x){}
    ensureClip(k, function(src){
      if(tok !== sayTok) return; // a newer say() took over
      if(!src){ try{ toast('الصوت مش متاح 🔇'); }catch(x){} }
      speakingNow = false;
      if(src && startClip(k)) return;
      if(text){ speakText(text, lang); return; }
      pumpSpeech();
    });
    return;
  }
  if(text) speakText(text, lang);
}
function sayNext(k, text, lang){
  if(!state.sound) return;
  speechQ.push({k:k, text:text, lang:lang, tok:sayTok});
  pumpSpeech();
}
function afterSpeech(fn, fallbackMs){
  if(!state.sound){ setTimeout(fn, fallbackMs || 1500); return; }
  speechQ.push({fn:fn});
  pumpSpeech();
}
function pumpSpeech(){
  if(speakingNow) return;
  var it = speechQ.shift();
  if(!it) return;
  if(it.fn){ try{ it.fn(); }catch(e){} pumpSpeech(); return; }
  if(startClip(it.k)) return;
  if(clipPackOf(it.k) && window.packWant){
    speakingNow = true;
    ensureClip(it.k, function(src){
      speakingNow = false;
      if(it.tok != null && it.tok !== sayTok) return; // stale queue item
      if(src && startClip(it.k)) return;
      ttsItem(it);
    });
    return;
  }
  ttsItem(it);
}
function ttsItem(it){
  if(it.text && ('speechSynthesis' in window)){
    speakingNow = true;
    try{
      var u = new SpeechSynthesisUtterance(it.text);
      u.lang = it.lang || 'ar-EG';
      var v = pickVoice(u.lang); if(v) u.voice = v;
      u.rate = 0.82; u.pitch = 1.05;
      u.onend = u.onerror = function(){ speakingNow = false; pumpSpeech(); };
      window.speechSynthesis.speak(u);
    }catch(e){ speakingNow = false; pumpSpeech(); }
    return;
  }
  pumpSpeech();
}
function speakText(text, lang){
  if(!state.sound) return;
  if(!('speechSynthesis' in window)) return;
  try{
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = lang || 'ar-EG';
    var v = pickVoice(u.lang);
    if(v) u.voice = v;
    u.rate = 0.82; u.pitch = 1.05;
    window.speechSynthesis.speak(u);
  }catch(e){}
}
function speak(text, lang){ say(null, text, lang); }
function speakSeq(list, lang, gap){
  if(!state.sound) return;
  gap = gap || 750;
  list.forEach(function(t, i){ setTimeout(function(){ speak(t, lang); }, i*gap); });
}

/* ---------- sounds ---------- */
var actx = null;
function ac(){
  if(!actx){ try{ actx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ actx=null; } }
  if(actx && actx.state === 'suspended'){ try{ actx.resume(); }catch(e){} }
  return actx;
}
// mobile browsers (Android Chrome/Brave, in-app webviews) keep AudioContext
// suspended until a real user gesture: resume it on every tap, anywhere
if(typeof document !== 'undefined'){
  var unlock = function(){ if(actx && actx.state === 'suspended'){ try{ actx.resume(); }catch(e){} } };
  document.addEventListener('touchend', unlock, {passive:true});
  document.addEventListener('click', unlock);
}
function tone(freq, dur, type, vol, delay){
  if(!state.sound) return;
  var c = ac(); if(!c) return;
  try{
    var t0 = c.currentTime + (delay||0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol||0.14, t0+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0+dur+0.02);
  }catch(e){}
}
function sfxGood(){ tone(660,.12,'sine',.12,0); tone(880,.16,'sine',.12,.1); }
function sfxBad(){ tone(230,.2,'sine',.10,0); }
function sfxWin(){ [523,659,784,1046].forEach(function(f,i){ tone(f,.18,'triangle',.12,i*.11); }); }

/* ---------- toast ---------- */
var toastT = null;
function toast(msg){
  var t = $('toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(function(){ t.classList.remove('on'); }, 2200);
}

/* ---------- router ---------- */
var TITLES = {name:'رَوْضَتي', home:'رَوْضَتي', menu:'', games:'الألعاب', songs:'الأغاني', song:'هتفة', letters:'الحروف', letter:'', words:'الكلمات', count:'العدّ', cmp:'مين أكتر؟', addsub:'جمع وطرح',
  colors:'الألوان والأشكال', colorin:'لوّن صورة', chars:'شخصيات للتلوين', pad:'ارسم بحرية', mix:'خلط الألوان', pattern:'الأنماط', sort:'صنّف ولاقي', world:'ألوان في الحياة', sit:'المواقف', sent:'جُمل بسيطة', game:'لعبة الحروف', cert:'الشهادة', parent:'لولي الأمر'};
var GRIDHEAD = {
  ar:{t:'الحروف', d:'دوس على أي حرف: تسمع اسمه وصوته، تشوف كلمة وصورة، تكتبه بصباعك، وبعدين اختبار صغير.'},
  math:{t:'الأرقام', d:'دوس على أي رقم: تسمع اسمه، تشوف العدد، تكتبه بصباعك، وبعدين اختبار صغير.'},
  en:{t:'Letters', d:'Tap any letter: hear it, see a word and picture, trace it with your finger, then a quick quiz.'}
};
var LBL = {
  ar:{hint:'دوس على الحرف تسمعه', hear:'اسمع الحرف', trace:'اكتب الحرف بصباعك فوق الرسمة الرمادية', quiz:'فين حرف ', quizHint:'دوس على الحرف الصح', ask:'فين حرف '},
  math:{hint:'دوس على الرقم تسمعه', hear:'اسمع الرقم', trace:'اكتب الرقم بصباعك فوق الرسمة الرمادية', quiz:'فين رقم ', quizHint:'دوس على الرقم الصح', ask:'فين رقم '},
  en:{hint:'Tap the letter to hear it', hear:'Hear the letter', trace:'Trace the letter with your finger', quiz:'Where is the letter ', quizHint:'Tap the right letter', ask:'Where is the letter '}
};
function lbl(){ return LBL[curSub] || LBL.ar; }
var stack = ['name'];

function show(id, push){
  try{ var _sc = document.getElementById('stkCard'); if(_sc) _sc.remove(); }catch(e){}
  var secs = document.querySelectorAll('.screen');
  for(var i=0;i<secs.length;i++) secs[i].classList.remove('active');
  var s = $('s-'+id); if(s) s.classList.add('active');
  if(push !== false){ if(stack[stack.length-1] !== id) stack.push(id); }
  $('hdrTitle').textContent = TITLES[id] || '';
  if(id === 'letters'){ $('hdrTitle').textContent = (GRIDHEAD[curSub] || GRIDHEAD.ar).t; }
  $('hdrBack').classList.toggle('on', id !== 'name' && id !== 'home');
  window.scrollTo(0,0);
  if(id === 'home') renderHome();
  if(id === 'games') renderGames();
  if(id === 'songs') renderSongs();
  if(id === 'chars' && window.renderChars) renderChars();
  if(id !== 'song') stopSong();
}
function back(){
  if(stack.length > 1){ stack.pop(); var prev = stack[stack.length-1]; show(prev, false); if(prev==='menu') renderMenu(); if(prev==='letters') renderLetters(); }
  else show('home', false);
}
function go(id){ show(id); }

/* ---------- progress ---------- */
function stepsDone(subKey, itemId){ return state.steps[subKey+':'+itemId] || 0; }
function itemsDone(subKey){
  var sub = SUBJECTS[subKey], n = 0;
  sub.items.forEach(function(it){ if(stepsDone(subKey, it.id) >= stepCount(subKey)) n++; });
  return n;
}
function stepCount(subKey){ return subKey === 'math' ? 3 : 4; }
function totalStars(){
  var s = itemsDone('ar') + itemsDone('math') + itemsDone('en');
  return s;
}
function markDay(){
  var d = new Date().toISOString().slice(0,10);
  if(state.days.indexOf(d) < 0){ state.days.push(d); save(); }
}

/* ---------- home ---------- */
function renderHome(){
  $('homeName').textContent = state.name || 'صاحبي';
  $('homeStars').textContent = arNum(totalStars());
  $('tAr').textContent = arNum(itemsDone('ar')) + ' من ' + arNum(SUBJECTS.ar.items.length) + ' حرف';
  $('tMath').textContent = arNum(itemsDone('math')) + ' من ' + arNum(SUBJECTS.math.items.length) + ' رقم';
  $('tEn').textContent = arNum(itemsDone('en')) + ' من ' + arNum(SUBJECTS.en.items.length) + ' حرف';
  $('tGame').textContent = 'أحسن نتيجة: ' + arNum(state.gameBest);
  var canCert = itemsDone('ar') >= 3;
  $('tCert').textContent = canCert ? 'مفتوحة' : 'خلّص ' + arNum(3) + ' حروف';
  if(window.renderMission) renderMission();
}

/* ---------- menu ---------- */
var MENUS = {
  ar:{title:'العربية', sub:'حروف، كلمات، مواقف، وجُمل بسيطة.', items:[
    {t:'الحروف', d:arNum(SUBJECTS.ar.items.length)+' حرف: صوت، صورة، كتابة، اختبار', go:'letters', icon:'أ ب', cls:'t-letters'},
    {t:'الكلمات', d:'تسمع الكلمة وتختار الصورة', go:'words', icon:'🎧', cls:'t-words'},
    {t:'المواقف', d:'١٠٠ موقف يومي وتصرفات حلوة', go:'sit', icon:'🤝', cls:'t-sit'},
    {t:'جُمل بسيطة', d:'كلمات وجُمل وفهم بسيط', go:'sent', icon:'💬', cls:'t-sent'}
  ]},
  math:{title:'الحساب', sub:'أرقام من ١ لـ ٢٠، عدّ، مقارنة، وجمع وطرح بالصور.', items:[
    {t:'الأرقام', d:'٢٠ رقم: شكل، عدّ، كتابة، اختبار', go:'letters', icon:'١ ٢', cls:'t-words'},
    {t:'العدّ', d:'عدّ الحاجات واختار الرقم', go:'count', icon:'🔢', cls:'t-sent'},
    {t:'مين أكتر؟', d:'قارن بين مجموعتين واختار الأكتر', go:'cmp', icon:'⚖️', cls:'t-sent'},
    {t:'جمع وطرح', d:'اجمع واطرح بالصور والإيموجي', go:'addsub', icon:'➕', cls:'t-sent'}
  ]},
  en:{title:'English', sub:'Letters A to Z with words and sounds.', items:[
    {t:'Letters', d:'A to Z: sound, word, tracing, quiz', go:'letters', icon:'A B', cls:'t-colors'},
    {t:'Listen & pick', d:'Hear the word, tap the picture', go:'words', icon:'🎧', cls:'t-words'}
  ]},
  art:{title:'الرسم والتلوين', sub:'ألوان وأشكال، خلط، أنماط، تلوين '+ (window.DRAWINGS ? DRAWINGS.length : 50) +' رسمة، ورسم حر.', items:[
    {t:'الألوان والأشكال', d:'تسمع اسم اللون والشكل', go:'colors', icon:'🎨', cls:'t-color-in'},
    {t:'خلط الألوان', d:'أحمر + أصفر = إيه؟', go:'mix', icon:'🧪', cls:'t-color-in'},
    {t:'الأنماط', d:'إيه اللي يجي بعد كده؟', go:'pattern', icon:'🔁', cls:'t-color-in'},
    {t:'صنّف ولاقي', d:'دوس على كل حاجة لونها واحد', go:'sort', icon:'🖐️', cls:'t-color-in'},
    {t:'ألوان في الحياة', d:'فين الحاجة اللي لونها كذا؟', go:'world', icon:'🍎', cls:'t-color-in'},
    {t:'لوّن صورة', d:'اختار من رسومات كتير ولوّنها', go:'colorin', icon:'🖍️', cls:'t-color-in'},
    {t:'ارسم بحرية', d:'لوحة فاضية ترسم عليها بريشتك', go:'pad', icon:'✏️', cls:'t-color-in'}
  ]}
};
var curSub = 'ar';
function renderMenu(){
  var m = MENUS[curSub];
  $('menuTitle').textContent = m.title;
  $('menuSub').textContent = m.sub;
  $('hdrTitle').textContent = m.title;
  var body = $('menuBody'); body.innerHTML = '';
  var grid = el('div','tiles');
  m.items.forEach(function(it){
    var b = el('button','tile '+it.cls);
    b.innerHTML = '<span class="ico">'+it.icon+'</span><span class="tl">'+it.t+'</span><span class="ts">'+it.d+'</span>';
    b.onclick = function(){ openMenuTarget(it.go); };
    grid.appendChild(b);
  });
  body.appendChild(grid);
}
function openMenuTarget(target){
  if(target === 'letters'){ renderLetters(); show('letters'); }
  else if(target === 'words'){ startWords(curSub === 'en' ? 'en' : 'ar'); }
  else if(target === 'count'){ startCount(); }
  else if(target === 'cmp'){ startCmp(); }
  else if(target === 'addsub'){ startAddSub(); }
  else if(target === 'sit'){ startSit(); }
  else if(target === 'sent'){ startSent(); }
  else if(target === 'colors'){ renderColors(); show('colors'); }
  else if(target === 'mix'){ startMix(); }
  else if(target === 'pattern'){ startPattern(); }
  else if(target === 'sort'){ startSort(); }
  else if(target === 'world'){ startWorld(); }
  else if(target === 'colorin'){ renderColorin(); show('colorin'); }
  else if(target === 'pad'){ renderPad(); show('pad'); }
}

/* ---------- letters grid ---------- */
function renderLetters(){
  var sub = SUBJECTS[curSub];
  var g = $('lettersGrid'); g.innerHTML = '';
  var hd = GRIDHEAD[curSub] || GRIDHEAD.ar;
  $('hdrTitle').textContent = hd.t;
  if($('lettersTitle')) $('lettersTitle').textContent = hd.t;
  if($('lettersSub')){ $('lettersSub').textContent = hd.d; $('lettersSub').setAttribute('dir', curSub === 'en' ? 'ltr' : 'rtl'); }
  sub.items.forEach(function(it, i){
    var done = stepsDone(curSub, it.id) >= stepCount(curSub);
    var c = el('button','lcard'+(done?' done':''));
    c.innerHTML = '<span class="star">⭐</span><span class="big">'+it.glyph+'</span><span class="nm">'+(it.name||it.glyph)+'</span>';
    c.onclick = function(){ openLesson(i); };
    g.appendChild(c);
  });
}

/* ---------- lesson ---------- */
var lesson = {sub:'ar', idx:0, step:0};
function openLesson(idx){
  lesson.sub = curSub; lesson.idx = idx; lesson.step = 0;
  show('letter');
  renderLessonStep();
}
function currentItem(){ return SUBJECTS[lesson.sub].items[lesson.idx]; }
function lessonSteps(){
  return lesson.sub === 'math' ? ['learn','trace','count'] : ['learn','word','trace','quiz'];
}
function renderLessonStep(){
  var steps = lessonSteps(), stepName = steps[lesson.step], it = currentItem();
  var sub = SUBJECTS[lesson.sub];
  var bar = $('letterSteps'); bar.innerHTML = '';
  for(var i=0;i<steps.length;i++){ var d=el('i', i<=lesson.step ? 'on' : ''); bar.appendChild(d); }
  var box = $('letterBody'); box.innerHTML = '';
  $('hdrTitle').textContent = sub.title + ' · ' + (it.name||it.glyph);

  if(stepName === 'learn') return stepLearn(box, it, sub);
  if(stepName === 'word') return stepWord(box, it, sub);
  if(stepName === 'trace') return stepTrace(box, it, sub);
  if(stepName === 'quiz') return stepQuiz(box, it, sub);
  if(stepName === 'count') return stepCountQ(box, it, sub);
}
function nextStep(){
  var steps = lessonSteps();
  lesson.step++;
  if(lesson.step >= steps.length){ finishLesson(); return; }
  renderLessonStep();
}
function finishLesson(){
  var it = currentItem(), key = lesson.sub + ':' + it.id;
  var steps = lessonSteps();
  state.steps[key] = steps.length;
  save();
  sfxWin();
  var box = $('letterBody');
  box.innerHTML = '';
  var card = el('div','sit-card');
  card.innerHTML = '<div style="text-align:center;font-size:56px">⭐</div>'+
    '<h2 style="text-align:center">برافو يا '+(state.name||'صاحبي')+'!</h2>'+
    '<p class="sub" style="text-align:center;margin-bottom:16px">خلّصت '+(it.name||it.glyph)+' وحصلت على نجمة.</p>';
  var b1 = el('button','btn teal','اللي بعده'); b1.onclick = function(){ nextLesson(); };
  var b2 = el('button','btn ghost','رجوع للحروف'); b2.style.marginTop='10px'; b2.onclick = function(){ renderLetters(); show('letters', false); };
  card.appendChild(b1); card.appendChild(b2);
  box.appendChild(card);
  say('ui_hero');
  if(window.missionDone) missionDone('lesson');
}
function nextLesson(){
  var sub = SUBJECTS[lesson.sub];
  var nextIdx = lesson.idx + 1;
  if(nextIdx < sub.items.length){ lesson.idx = nextIdx; lesson.step = 0; renderLessonStep(); window.scrollTo(0,0); }
  else { renderLetters(); show('letters', false); toast('خلّصت كل حروف الوحدة! 🎉'); }
}

function stepLearn(box, it, sub){
  var big = el('div','bigletter', it.glyph);
  big.style.cursor = 'pointer';
  big.onclick = function(){ say(vkey('n',it), it.name, sub.lang); sayNext(vkey('s',it), it.sound, sub.lang); };
  box.appendChild(big);
  var hint = el('p','tap-hint', lbl().hint);
  box.appendChild(hint);
  if(lesson.sub === 'math'){
    var row = el('div','', '');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;font-size:34px;margin:6px 0 10px';
    for(var i=0;i<it.count;i++){ row.appendChild(el('span','',it.emoji)); }
    box.appendChild(row);
  }
  var b = el('button','btn', lbl().hear); b.onclick = function(){ say(vkey('n',it), it.name, sub.lang); sayNext(vkey('s',it), it.sound, sub.lang); };
  box.appendChild(b);
  var n = el('button','btn teal','التالي'); n.style.marginTop='10px'; n.onclick = nextStep;
  box.appendChild(n);
  setTimeout(function(){ say(vkey('n',it), it.name, sub.lang); }, 350);
}

function vkey(kind, it, i){
  if(it && typeof it.id === 'string' && it.id.length === 1 && it.id >= 'A' && it.id <= 'Z'){
    if(kind === 'n') return 'en_' + it.id;
    if(kind === 's') return 'es_' + it.id;
    if(kind === 'w'){
      var wl = (it.words && it.words.length) ? it.words : [{w:it.word}];
      var w = (wl[i || 0] || wl[0]).w;
      return 'ew_' + String(w).toLowerCase().replace(/[ -]+/g, '_');
    }
    return null;
  }
  if(kind === 'n') return 'n_' + it.id;
  if(kind === 's') return 's_' + it.id;
  if(kind === 'w') return (i === 0 ? 'w_' + it.id : 'w_' + it.id + '_' + (i + 1));
  if(kind === 'q') return 'q_' + it.id;
  return null;
}
function wordKey(it, i){ return vkey('w', it, i); }
function stepWord(box, it, sub){
  var list = (it.words && it.words.length) ? it.words : [{w:it.word, e:it.e || '❓', img:it.img}];
  var first = list[0];
  var hero = el('div','wordhero');
  hero.innerHTML = (first.img && IMG[first.img])
    ? '<img class="wordpic" src="'+IMG[first.img]+'" alt="">'
    : '<div class="wordpic emoji">'+first.e+'</div>';
  hero.onclick = function(){ say(wordKey(it,0), first.w, sub.lang); };
  box.appendChild(hero);
  var w = el('div','wordwrap');
  w.innerHTML = '<span class="lchip">'+it.glyph+'</span><span class="wordtext">'+first.w+'</span>';
  box.appendChild(w);
  var hint = el('p','tap-hint','دوس على أي كلمة تسمعها');
  box.appendChild(hint);
  var row = el('div','wordrow');
  list.forEach(function(wd, i){
    var b = el('button','wcard');
    b.innerHTML = '<span class="we">'+wd.e+'</span><span class="wt">'+wd.w+'</span>';
    b.onclick = function(){ say(wordKey(it,i), wd.w, sub.lang); };
    row.appendChild(b);
  });
  box.appendChild(row);
  var n = el('button','btn teal','التالي'); n.style.marginTop='14px'; n.onclick = nextStep;
  box.appendChild(n);
  setTimeout(function(){ say(wordKey(it,0), first.w, sub.lang); }, 350);
}

function stepTrace(box, it, sub){
  var wrap = el('div','trace-wrap');
  var c = el('canvas'); c.id = 'traceCanvas';
  wrap.appendChild(c);
  box.appendChild(wrap);
  var hint = el('p','tap-hint', lbl().trace);
  box.appendChild(hint);
  var row = el('div','row');
  var clear = el('button','btn ghost sm','امسح');
  var done = el('button','btn teal sm','خلّصت');
  row.appendChild(clear); row.appendChild(done);
  box.appendChild(row);
  setTimeout(function(){ setupTrace(c, it.glyph, sub.lang); }, 40);
  clear.onclick = function(){ setupTrace(c, it.glyph, sub.lang); };
  done.onclick = function(){ say('ui_good', 'شاطر', sub.lang); nextStep(); };
}

function setupTrace(canvas, glyph, lang){
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = canvas.parentElement.clientWidth - 12;
  var h = 320;
  canvas.width = Math.max(200, w) * dpr;
  canvas.height = h * dpr;
  canvas.style.width = '100%';
  canvas.style.height = h + 'px';
  var ctx = canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  var W = canvas.width / dpr, H = canvas.height / dpr;
  function guide(){
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle = '#fdf3e6'; ctx.fillRect(0,0,W,H);
    ctx.font = '800 ' + Math.floor(H*0.78) + 'px "Baloo Bhaijaan 2", Tahoma, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ece2d3';
    ctx.fillText(glyph, W/2, H/2 + H*0.04);
  }
  guide();
  var drawing = false, last = null;
  function pos(ev){
    var r = canvas.getBoundingClientRect();
    var t = ev.touches ? ev.touches[0] : ev;
    return {x: t.clientX - r.left, y: t.clientY - r.top};
  }
  function start(ev){ ev.preventDefault(); drawing = true; last = pos(ev); dot(last); }
  function move(ev){
    if(!drawing) return; ev.preventDefault();
    var p = pos(ev);
    ctx.strokeStyle = '#ff8a3d'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p;
  }
  function end(ev){ drawing = false; }
  function dot(p){ ctx.fillStyle='#ff8a3d'; ctx.beginPath(); ctx.arc(p.x,p.y,8,0,6.3); ctx.fill(); }
  canvas.onpointerdown = start; canvas.onpointermove = move; canvas.onpointerup = end; canvas.onpointerleave = end;
  canvas.onpointercancel = end;
  canvas._reset = guide;
}

function stepQuiz(box, it, sub){
  var q = el('h2','', lbl().quiz + it.glyph + (curSub === 'en' ? '?' : '؟'));
  q.style.textAlign = 'center';
  box.appendChild(q);
  var hint = el('p','tap-hint', lbl().quizHint);
  box.appendChild(hint);
  var others = shuffle(sub.items.filter(function(x){ return x.id !== it.id; })).slice(0,2);
  var opts = shuffle([it].concat(others));
  var grid = el('div','opt-grid');
  var answered = false;
  opts.forEach(function(o){
    var b = el('button','opt', o.glyph);
    b.onclick = function(){
      if(answered) return;
      if(o.id === it.id){
        answered = true; b.classList.add('good'); sfxGood(); say('ui_praise', 'برافو', 'ar-EG');
        setTimeout(function(){ nextStep(); }, 700);
      } else {
        b.classList.add('bad'); sfxBad(); say('ui_try', 'جرّب تاني', 'ar-EG');
        setTimeout(function(){ b.classList.remove('bad'); }, 600);
      }
    };
    grid.appendChild(b);
  });
  box.appendChild(grid);
  say(vkey('q',it), lbl().ask + it.name, sub.lang);
}

function stepCountQ(box, it, sub){
  var q = el('h2','','كام واحدة فيهم؟'); q.style.textAlign='center';
  box.appendChild(q);
  var row = el('div','');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;font-size:40px;background:#fff;border-radius:24px;box-shadow:var(--shadow);padding:18px;margin:10px 0 14px';
  for(var i=0;i<it.count;i++) row.appendChild(el('span','',it.emoji));
  box.appendChild(row);
  var others = shuffle(SUBJECTS.math.items.filter(function(x){ return x.id !== it.id; })).slice(0,2);
  var opts = shuffle([it].concat(others));
  var grid = el('div','opt-grid'); var answered=false;
  opts.forEach(function(o){
    var b = el('button','opt', o.glyph);
    b.onclick = function(){
      if(answered) return;
      if(o.id === it.id){ answered=true; b.classList.add('good'); sfxGood(); setTimeout(nextStep, 650); }
      else { b.classList.add('bad'); sfxBad(); setTimeout(function(){ b.classList.remove('bad'); }, 600); }
    };
    grid.appendChild(b);
  });
  box.appendChild(grid);
  say('ui_count', 'كام واحدة؟', 'ar-EG');
}

/* ---------- words: listen and pick a picture ---------- */
var wordsRun = {set:'ar', order:[], idx:0, correct:0, recent:[]};
var wordAdvToken = 0;
var WORDS_ROUNDS = 40;
/* a fixed varied set of 100 words spread over all the letters; every word has its own emoji (no two look alike) */
var __wordPools = {};
function wordPool(setKey){
  if(__wordPools[setKey]) return __wordPools[setKey];
  var items = SUBJECTS[setKey].items, total = 100, n = items.length;
  var base = Math.floor(total / n), extra = total - base * n, taken = {}, out = [];
  var wantMore = {};
  for(var q = 0; q < extra; q++) wantMore[Math.floor((q + 0.5) * n / extra)] = 1;
  var rest = [];
  items.forEach(function(it, li){
    var wl = (it.words && it.words.length) ? it.words : [{w:it.word, e:it.e, img:it.img}];
    var want = base + (wantMore[li] ? 1 : 0), got = 0;
    wl.forEach(function(w, i){
      var e = w.e || '❓';
      var rec = {id:it.id + '#' + i, _id:it.id + '#' + i, _key:vkey('w', it, i), word:w.w, name:w.w, e:e, img:w.img, L:it.id};
      if(got < want && !taken[e]){ taken[e] = 1; out.push(rec); got++; } else rest.push(rec);
    });
  });
  rest = rest.filter(function(r){ return !taken[r.e]; });
  while(out.length < total && rest.length){ var r = rest.shift(); if(taken[r.e]) continue; taken[r.e] = 1; out.push(r); }
  __wordPools[setKey] = out;
  return out;
}
function pickWordRounds(setKey, n){ return shuffle(wordPool(setKey)); }
var WORD_LOOK = (function(){
  var g = [['🐴','🐎','🦄'],['🐓','🐔'],['🐦','🐦‍⬛','🦅','🦉'],['🦆','🪿'],['🐑','🐐'],['🐋','🐟','🐙'],['🦁','🐯','🐱','🦊'],['🍊','🍋'],['🌙','⭐'],['☀️','🟡'],['🧄','🧅'],['🐊','🐸','🐢'],['🌸','🌹','🌼'],['🐶','🐺'],['🐰','🐭'],['🚗','🚐'],['🚂','🚀','✈️'],['⛵','🏺'],['✋','👂','👁️','👃','👅','🦷']];
  var m = {}; g.forEach(function(a, i){ a.forEach(function(e){ m[e] = i; }); }); return m;
})();
function wordLook(x){ return (WORD_LOOK[x.e] === undefined) ? x.e : 'g' + WORD_LOOK[x.e]; }
function pickWordOptions(pool, it, avoid){
  function ok(x, strict){
    if(x._id === it._id || x.e === it.e || x.word === it.word || wordLook(x) === wordLook(it)) return false;
    if(!!x.img !== !!it.img) return false;         // art-style picture never gives the answer away
    if(strict && avoid[x._id]) return false;
    return true;
  }
  var cand = shuffle(pool.filter(function(x){ return ok(x, true); }));
  if(cand.length < 6) cand = shuffle(pool.filter(function(x){ return ok(x, false); }));
  var pick = [];
  for(var i = 0; i < cand.length && pick.length < 2; i++){
    var c = cand[i], clash = false;
    for(var j = 0; j < pick.length; j++) if(pick[j].e === c.e || wordLook(pick[j]) === wordLook(c) || pick[j].L === c.L) clash = true;
    if(!clash) pick.push(c);
  }
  for(var k = 0; k < cand.length && pick.length < 2; k++){
    if(pick.indexOf(cand[k]) < 0 && pick.every(function(q){ return wordLook(q) !== wordLook(cand[k]); })) pick.push(cand[k]);
  }
  return pick;
}
function startWords(setKey){
  wordsRun.set = setKey; wordsRun.idx = 0; wordsRun.correct = 0; wordsRun.recent = [];
  wordsRun.order = pickWordRounds(setKey, WORDS_ROUNDS);
  show('words');
  renderWordRound();
}
function renderWordRound(){
  var sub = SUBJECTS[wordsRun.set], it = wordsRun.order[wordsRun.idx];
  var wk = it._key || vkey('w',it,0);
  warmKey(wk); warmKey('ui_praise');
  $('hdrTitle').textContent = wordsRun.set === 'en' ? 'Listen & pick' : 'الكلمات';
  $('wordProg').textContent = arNum(wordsRun.idx+1) + ' من ' + arNum(wordsRun.order.length);
  $('wordFb').textContent = '';
  if(!wordsRun.recent) wordsRun.recent = [];
  var avoid = {}; wordsRun.recent.forEach(function(id){ avoid[id] = 1; });
  var others = pickWordOptions(wordPool(wordsRun.set), it, avoid);
  wordsRun.recent = wordsRun.recent.concat(others.map(function(x){ return x._id; })).slice(-12);
  var opts = shuffle([it].concat(others));
  var box = $('wordOpts'); box.className = 'pic-list'; box.innerHTML = '';
  var answered = false;
  opts.forEach(function(o){
    var b = el('button','pic-row');
    b.innerHTML = (o.img && IMG[o.img]) ? '<img src="'+IMG[o.img]+'" alt="">' : '<span class="emoji-pic">'+(o.e||'❓')+'</span>';
    b.onclick = function(){
      if(answered) return;
      if(o.id === it.id){
        answered = true; b.classList.add('good'); sfxGood();
        wordsRun.correct++;
        if(window.missionDone) missionDone('words');
        $('wordFb').textContent = 'برافو! ' + (it.word || it.name);
        if(wordsRun.set === 'en'){ say(wk, 'Yes! ' + it.word, sub.lang); } else { say('ui_praise', 'برافو', sub.lang); }
        var advW = ++wordAdvToken;
        var advanceW = function(){ if(advW !== wordAdvToken) return;
          wordsRun.idx++;
          if(wordsRun.idx >= wordsRun.order.length){ finishWords(); } else { renderWordRound(); }
        };
        kgNextBtn($('wordFb').parentNode, advanceW);
      } else {
        b.classList.add('bad'); sfxBad();
        $('wordFb').textContent = 'مش دي… جرّب تاني';
        setTimeout(function(){ b.classList.remove('bad'); }, 600);
      }
    };
    box.appendChild(b);
  });
  setTimeout(function(){ say(wk, it.word, sub.lang); }, 350);
  $('wordHear').onclick = function(){ say(wk, it.word, sub.lang); };
}
function finishWords(){
  if(wordsRun.correct > state.words) state.words = wordsRun.correct;
  save(); sfxWin();
  toast('خلّصت الكلمات: ' + arNum(wordsRun.correct) + ' صح 🎉');
  show('menu', false); renderMenu();
  if(window.missionDone) missionDone('words');
}

/* ---------- count quiz ---------- */
var countRun = {idx:0, order:[], correct:0};
function startCount(){
  countRun.idx = 0; countRun.correct = 0;
  countRun.order = shuffle(SUBJECTS.math.items);
  show('count'); renderCountRound();
}
function renderCountRound(){
  var it = countRun.order[countRun.idx];
  $('countProg').textContent = arNum(countRun.idx+1) + ' من ' + arNum(countRun.order.length);
  $('countFb').textContent = '';
  var items = $('countItems'); items.innerHTML = '';
  for(var i=0;i<it.count;i++) items.appendChild(el('span','',it.emoji));
  var others = shuffle(SUBJECTS.math.items.filter(function(x){ return x.id !== it.id; })).slice(0,2);
  var opts = shuffle([it].concat(others));
  var box = $('countOpts'); box.innerHTML = ''; var answered = false;
  opts.forEach(function(o){
    var b = el('button','opt', o.glyph);
    b.onclick = function(){
      if(answered) return;
      if(o.id === it.id){ answered = true; b.classList.add('good'); sfxGood(); countRun.correct++;
        $('countFb').textContent = 'صح! ' + it.name;
        setTimeout(function(){ countRun.idx++;
          if(countRun.idx >= countRun.order.length){ sfxWin(); toast('برافو! خلّصت العدّ'); show('menu', false); renderMenu(); }
          else renderCountRound(); }, 900);
      } else { b.classList.add('bad'); sfxBad(); setTimeout(function(){ b.classList.remove('bad'); }, 600); }
    };
    box.appendChild(b);
  });
  say('ui_countwith', 'عدّ معايا', 'ar-EG');
}

/* ---------- audio unlock: the first touch plays a silent clip on the shared element, so later clips may play ---------- */
(function(){
  var SIL = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  var done = false;
  function unlock(){
    if(done) return; done = true;
    try{
      if(!clipEl){ clipEl = new Audio(); clipEl.preload = 'auto'; }
      var keep = clipEl.src; clipEl.src = SIL; clipKey = null;
      var p = clipEl.play(); if(p && p.catch) p.catch(function(e){ window.__aud = window.__aud || {plays:0,errs:0,last:''}; window.__aud.unlockErr = e && e.name; done = false; });
    }catch(e){}
    try{ var c = ac(); if(c && c.state === 'suspended') c.resume(); }catch(e){}
  }
  ['touchstart','pointerdown','click','keydown'].forEach(function(ev){ document.addEventListener(ev, unlock, {capture:true, passive:true}); });
})();

/* the child decides when to move on: a visible "next" button instead of auto-advance */
function kgNextBtn(parent, fn){
  var old = parent.querySelector('.kg-next'); if(old) old.remove();
  var nb = el('button','btn teal kg-next','التالي ◀');
  nb.style.cssText = 'width:100%;margin-top:14px;font-size:20px';
  var once = false;
  nb.onclick = function(){ if(once) return; once = true; try{ nb.remove(); }catch(x){} try{ fn(); }catch(e){} };
  parent.appendChild(nb);
  try{ nb.scrollIntoView({block:'nearest', behavior:'smooth'}); }catch(x){}
}
/* fixed display order per item: the correct answer rotates through the positions (same every time; clips are keyed by option identity) */
function kgOptOrder(opts, gi, salt){
  var ci = 0; for(var i=0;i<opts.length;i++){ if(opts[i].ok){ ci = i; break; } }
  var pat = [0,2,1,1,0,2,2,1,0];
  var p = pat[(gi + (salt||0)) % pat.length] % opts.length;
  var others = []; for(var j=0;j<opts.length;j++){ if(j !== ci) others.push(j); }
  if((gi % 2) === 1) others.reverse();
  var order = []; var oi = 0;
  for(var k=0;k<opts.length;k++){ order.push(k === p ? ci : others[oi++]); }
  return order;
}
/* ---------- situations ---------- */
var sitRun = {idx:0};
var sitAdvToken = 0;
function startSit(){ sitRun.idx = state.sitIdx || 0; show('sit'); renderSit(); }
function renderSit(){
  var box = $('sitBody'); box.innerHTML = '';
  if(sitRun.idx >= SITUATIONS.length){
    state.sitIdx = 0; save();
    sfxWin();
    var c = el('div','sit-card');
    c.innerHTML = '<div style="text-align:center;font-size:52px">🎉</div><h2 style="text-align:center">خلّصت المواقف!</h2><p class="sub" style="text-align:center">تصرفاتك حلوة يا '+(state.name||'صاحبي')+'.</p>';
    var b = el('button','btn teal','رجوع'); b.onclick = function(){ show('menu', false); renderMenu(); };
    c.appendChild(b); box.appendChild(c);
    say('ui_hero');
    return;
  }
  var s = SITUATIONS[sitRun.idx];
  var card = el('div','sit-card');
  var q = el('div','sit-q');
  q.innerHTML = '<span class="sit-emoji">'+s.emoji+'</span><span>'+s.q+'</span>';
  card.appendChild(q);
  var fb = el('div','feedback','');
  var answered = false;
  kgOptOrder(s.opts, sitRun.idx, 0).forEach(function(oi){
    var o = s.opts[oi];
    var b = el('button','sit-opt');
    b.innerHTML = '<span class="e">'+o.e+'</span><span>'+o.t+'</span>';
    b.onclick = function(){
      if(answered) return;
      if(o.ok){
        answered = true; b.classList.add('good'); sfxGood();
        fb.textContent = o.fb;
        state.seen['sit:'+s.id] = 1; state.sit = Object.keys(state.seen).filter(function(k){return k.indexOf('sit:')===0;}).length;
        state.sitIdx = sitRun.idx + 1; save();
        if(window.missionDone) missionDone('sit');
        var advT = ++sitAdvToken;
        var advance = function(){ if(advT !== sitAdvToken) return; sitRun.idx++; renderSit(); };
        say('sito_' + s.id + '_' + oi, o.t, 'ar-EG');
        sayNext('sitf_' + s.id + '_' + oi, o.fb, 'ar-EG');
        kgNextBtn(card, advance);
      } else {
        b.classList.add('bad'); sfxBad(); fb.textContent = o.fb;
        say('sitf_' + s.id + '_' + oi, o.fb, 'ar-EG');
        setTimeout(function(){ b.classList.remove('bad'); }, 900);
      }
    };
    card.appendChild(b);
  });
  card.appendChild(fb);
  box.appendChild(card);
  say('sitq_' + s.id, s.q, 'ar-EG');
  [s, SITUATIONS[sitRun.idx+1]].forEach(function(z){ if(!z) return; warmKey('sitq_'+z.id); z.opts.forEach(function(o,i){ warmKey('sito_'+z.id+'_'+i); warmKey('sitf_'+z.id+'_'+i); }); });
}

/* ---------- sentences ---------- */
var sentRun = {idx:0};
var sentAdvToken = 0;
function startSent(){ sentRun.idx = state.sentIdx || 0; show('sent'); renderSent(); }
function renderSent(){
  var box = $('sentBody'); box.innerHTML = '';
  if(sentRun.idx >= SENTENCES.length){
    state.sentIdx = 0; save();
    sfxWin();
    var c = el('div','sit-card');
    c.innerHTML = '<div style="text-align:center;font-size:52px">👏</div><h2 style="text-align:center">برافو! خلّصت الجُمل</h2>';
    var b = el('button','btn teal','رجوع'); b.onclick = function(){ show('menu', false); renderMenu(); };
    c.appendChild(b); box.appendChild(c);
    say('ui_hero');
    return;
  }
  var s = SENTENCES[sentRun.idx];
  var card = el('div','sent-card');
  var head = el('div','', '<span style="font-size:44px">'+s.emoji+'</span>');
  head.style.textAlign = 'center';
  card.appendChild(head);
  var words = el('div','sent-words');
  s.words.forEach(function(w, wi){
    var b = el('button','sent-w', w);
    b.onclick = function(){ b.classList.add('on'); say('sentw_' + s.id + '_' + wi, w, 'ar-EG'); setTimeout(function(){ b.classList.remove('on'); }, 800); };
    words.appendChild(b);
  });
  card.appendChild(words);
  var hear = el('button','btn blue sm','🔊 اسمع الجملة');
  hear.onclick = function(){
    var bs = words.querySelectorAll('.sent-w');
    if((window.CLIP_PACK && CLIP_PACK['sentf_' + s.id] != null) || clipSrc('sentf_' + s.id)){
      // one recorded clip for the whole sentence; highlight the words evenly while it plays
      say('sentf_' + s.id, s.words.join(' '), 'ar-EG');
      s.words.forEach(function(w, i){ setTimeout(function(){ for(var k=0;k<bs.length;k++) bs[k].classList.remove('on'); if(bs[i]) bs[i].classList.add('on'); }, i*750); });
      setTimeout(function(){ for(var k=0;k<bs.length;k++) bs[k].classList.remove('on'); }, s.words.length*750 + 400);
      return;
    }
    s.words.forEach(function(w,i){
      if(i === 0){
        for(var k=0;k<bs.length;k++) bs[k].classList.remove('on');
        if(bs[0]) bs[0].classList.add('on');
        say('sentw_' + s.id + '_0', s.words[0], 'ar-EG');
      } else {
        (function(idx){
          afterSpeech(function(){ for(var k=0;k<bs.length;k++) bs[k].classList.remove('on'); if(bs[idx]) bs[idx].classList.add('on'); }, idx*900);
          sayNext('sentw_' + s.id + '_' + idx, s.words[idx], 'ar-EG');
        })(i);
      }
    });
    afterSpeech(function(){ for(var k=0;k<bs.length;k++) bs[k].classList.remove('on'); }, s.words.length*900);
  };
  card.appendChild(hear);
  var q = el('h2','', s.q); q.style.marginTop = '16px';
  card.appendChild(q);
  var opts = el('div','pic-opts');
  opts.style.gridTemplateColumns = 'repeat(3,1fr)';
  var answered = false;
  say('sentq_' + s.id, s.q, 'ar-EG');
  var sentOrder = kgOptOrder(s.opts, sentRun.idx, 1).map(function(i){ return {o:s.opts[i], i:i}; });
  sentOrder.forEach(function(pair){
    var o = pair.o, oi = pair.i;
    var b = el('button','pic-opt');
    b.innerHTML = '<div style="font-size:40px;padding:10px 0;text-align:center">'+o.e+'</div><div style="text-align:center;font-weight:700;font-size:14px;padding-bottom:6px">'+o.t+'</div>';
    b.onclick = function(){
      if(answered) return;
      if(o.ok){ answered = true; b.classList.add('good'); sfxGood();
        say('sento_' + s.id + '_' + oi, o.t, 'ar-EG');
        state.seen['sent:'+s.id] = 1; state.sent = Object.keys(state.seen).filter(function(k){return k.indexOf('sent:')===0;}).length;
        state.sentIdx = sentRun.idx + 1; save();
        var advS = ++sentAdvToken;
        var advanceS = function(){ if(advS !== sentAdvToken) return; sentRun.idx++; renderSent(); };
        kgNextBtn(card, advanceS);
      } else { b.classList.add('bad'); sfxBad(); setTimeout(function(){ b.classList.remove('bad'); }, 700); }
    };
    opts.appendChild(b);
  });
  card.appendChild(opts);
  box.appendChild(card);
}

/* ---------- colors and shapes ---------- */
function renderColors(){
  var g = $('colorGrid'); g.innerHTML = '';
  COLORS.forEach(function(c){
    var b = el('button','swatch', c.name);
    b.style.background = c.hex;
    if(c.ink) b.style.color = c.ink;
    if(c.id === 'white') b.style.boxShadow = 'inset 0 0 0 3px #ced4da, var(--shadow)';
    b.onclick = function(){ say('c_'+c.id, c.name, 'ar-EG'); b.style.transform='scale(.94)'; setTimeout(function(){ b.style.transform=''; }, 180); };
    g.appendChild(b);
  });
  var r = $('shapeRow'); r.innerHTML = '';
  SHAPES.forEach(function(s){
    var b = el('button','shape');
    b.innerHTML = '<svg width="48" height="48" viewBox="0 0 48 48">'+s.svg+'</svg><span>'+s.name+'</span>';
    b.onclick = function(){ say('sh_'+s.id, s.name, 'ar-EG'); };
    r.appendChild(b);
  });
}

/* ---------- coloring: pick one of many drawings, tap regions to fill ---------- */
var colorState = {color:'#e03131', d:0};
function bindColorSvg(){
  var svg = $('colorSvg');
  if(!svg) return;
  svg.addEventListener('click', function(ev){
    var t = ev.target;
    if(t && t.classList && t.classList.contains('fillable')){
      t.setAttribute('fill', colorState.color);
      tone(520 + Math.random()*180, .09, 'sine', .07, 0);
    }
  });
}
function buildColorTarget(){
  var wrap = $('colorSvgWrap');
  var d = DRAWINGS[colorState.d];
  wrap.innerHTML = d.svg.replace('<svg ', '<svg id="colorSvg" ');
  bindColorSvg();
  var btns = $('colorPick').querySelectorAll('.pickbtn');
  for(var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', i === colorState.d);
}
function renderColorin(){
  var pick = $('colorPick');
  if(!pick.dataset.built){
    DRAWINGS.forEach(function(d, i){
      var b = el('button', 'pickbtn');
      b.innerHTML = d.svg + '<span>' + d.name + '</span>';
      b.onclick = function(){ colorState.d = i; buildColorTarget(); tone(700,.08,'sine',.08,0); };
      pick.appendChild(b);
    });
    pick.dataset.built = '1';
  }
  buildColorTarget();
  var p = $('palette'); p.innerHTML = '';
  PALETTE.forEach(function(hex){
    var b = el('button','pal' + (hex === colorState.color ? ' on' : ''));
    b.style.background = hex;
    b.onclick = function(){
      colorState.color = hex;
      var all = p.querySelectorAll('.pal');
      for(var i=0;i<all.length;i++) all[i].classList.remove('on');
      b.classList.add('on');
      tone(700,.08,'sine',.08,0);
    };
    p.appendChild(b);
  });
  $('colorClear').onclick = function(){
    var svg = $('colorSvg');
    var f = svg.querySelectorAll('.fillable');
    for(var i=0;i<f.length;i++) f[i].setAttribute('fill','#ffffff');
  };
  $('colorSave').onclick = function(){ saveColoring(); };
}
function saveColoring(){
  try{
    var svg = $('colorSvg');
    var clone = svg.cloneNode(true);
    clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
    var data = new XMLSerializer().serializeToString(clone);
    var img = new Image();
    img.onload = function(){
      var c = document.createElement('canvas');
      c.width = 1200; c.height = 900;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,c.width,c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(function(blob){
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'لوحة-' + DRAWINGS[colorState.d].name + '.png';
        document.body.appendChild(a); a.click(); a.remove();
        toast('اللوحة اتحفظت 🖍️');
      }, 'image/png');
    };
    img.onerror = function(){ toast('مش قادر أحفظ اللوحة على المتصفح ده'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data);
  }catch(e){ toast('مش قادر أحفظ اللوحة على المتصفح ده'); }
}

/* ---------- free drawing pad ---------- */
var padState = {color:'#e03131', size:10, built:false};
function renderPad(){
  var cv = $('padCanvas');
  var ctx = cv.getContext('2d');
  if(!padState.built){
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
    var drawing = false, lx = 0, ly = 0;
    function pos(ev){
      var r = cv.getBoundingClientRect();
      return {x:(ev.clientX - r.left) * cv.width / r.width, y:(ev.clientY - r.top) * cv.height / r.height};
    }
    cv.addEventListener('pointerdown', function(ev){
      ev.preventDefault(); drawing = true;
      var p = pos(ev); lx = p.x; ly = p.y;
      ctx.fillStyle = padState.color;
      ctx.beginPath(); ctx.arc(lx, ly, padState.size / 2, 0, 7); ctx.fill();
      cv.setPointerCapture(ev.pointerId);
    });
    cv.addEventListener('pointermove', function(ev){
      if(!drawing) return;
      var p = pos(ev);
      ctx.strokeStyle = padState.color; ctx.lineWidth = padState.size;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(p.x, p.y); ctx.stroke();
      lx = p.x; ly = p.y;
    });
    cv.addEventListener('pointerup', function(){ drawing = false; });
    cv.addEventListener('pointercancel', function(){ drawing = false; });
    $('padBrushS').onclick = function(){ padState.size = 8; $('padBrushS').classList.add('on'); $('padBrushL').classList.remove('on'); };
    $('padBrushL').onclick = function(){ padState.size = 24; $('padBrushL').classList.add('on'); $('padBrushS').classList.remove('on'); };
    $('padClear').onclick = function(){ ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height); };
    $('padSave').onclick = function(){
      cv.toBlob(function(blob){
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'رسمتي.png';
        document.body.appendChild(a); a.click(); a.remove();
        toast('الرسمة اتحفظت 🎨');
      }, 'image/png');
    };
    padState.built = true;
  }
  var p = $('padPalette'); p.innerHTML = '';
  PALETTE.forEach(function(hex){
    var b = el('button','pal' + (hex === padState.color ? ' on' : ''));
    b.style.background = hex;
    b.onclick = function(){
      padState.color = hex;
      var all = p.querySelectorAll('.pal');
      for(var i=0;i<all.length;i++) all[i].classList.remove('on');
      b.classList.add('on');
      tone(700,.08,'sine',.08,0);
    };
    p.appendChild(b);
  });
}

/* ---------- game ---------- */
var game = {run:false, score:0, time:30, items:[], raf:null, lastT:0, spawnT:0, target:null, area:null};
function gameLetters(){ return SUBJECTS.ar.items.map(function(x){ return x.glyph; }); }
function startGame(){
  var area = $('playArea');
  game.area = area;
  game.run = true; game.score = 0; game.time = 30; game.items = []; game.spawnT = 0;
  var old = area.querySelectorAll('.bubble');
  for(var i=0;i<old.length;i++) old[i].remove();
  $('gOverlay').classList.remove('on');
  $('gScore').textContent = arNum(0);
  $('gTime').textContent = arNum(30);
  newTarget();
  game.lastT = performance.now();
  if(game.raf) cancelAnimationFrame(game.raf);
  game.raf = requestAnimationFrame(gameLoop);
}
function newTarget(){
  var ls = gameLetters();
  var pick = ls[Math.floor(Math.random()*ls.length)];
  game.target = pick;
  $('gTarget').textContent = pick;
  say('ui_letterask', 'دوس على الحرف اللي تسمعه', 'ar-EG');
  var pit = SUBJECTS.ar.items.filter(function(x){ return x.glyph === pick; })[0];
  if(pit) sayNext('n_' + pit.id, pit.name, 'ar-EG');
}
function spawnBubble(){
  var area = game.area;
  var W = area.clientWidth, H = area.clientHeight;
  var ls = gameLetters();
  var ch = ls[Math.floor(Math.random()*ls.length)];
  var b = el('div','bubble', ch);
  var x = 8 + Math.random() * Math.max(10, W - 82);
  b.style.left = x + 'px';
  b.style.top = H + 'px';
  b.dataset.ch = ch;
  b.dataset.y = H;
  b.dataset.vy = -(70 + Math.random()*55);
  b.onpointerdown = function(ev){
    ev.preventDefault();
    if(!game.run) return;
    if(ch === game.target){
      b.classList.add('hit'); sfxGood();
      game.score++; $('gScore').textContent = arNum(game.score);
      setTimeout(function(){ b.remove(); }, 150);
      newTarget();
    } else {
      b.classList.add('miss'); sfxBad();
      game.score = Math.max(0, game.score - 1); $('gScore').textContent = arNum(game.score);
      setTimeout(function(){ b.remove(); }, 150);
    }
  };
  area.appendChild(b);
  game.items.push(b);
}
function gameLoop(t){
  if(!game.run) return;
  var dt = Math.min(0.05, (t - game.lastT) / 1000);
  game.lastT = t;
  game.time -= dt;
  $('gTime').textContent = arNum(Math.max(0, Math.ceil(game.time)));
  game.spawnT -= dt;
  if(game.spawnT <= 0){ spawnBubble(); game.spawnT = 0.85; }
  var H = game.area.clientHeight;
  for(var i=game.items.length-1;i>=0;i--){
    var b = game.items[i];
    if(!b.parentNode){ game.items.splice(i,1); continue; }
    var y = parseFloat(b.dataset.y) + parseFloat(b.dataset.vy) * dt;
    b.dataset.y = y;
    b.style.top = y + 'px';
    if(y < -90){ b.remove(); game.items.splice(i,1); }
  }
  if(game.time <= 0){ endGame(); return; }
  game.raf = requestAnimationFrame(gameLoop);
}
function endGame(){
  game.run = false;
  if(game.raf) cancelAnimationFrame(game.raf);
  var area = game.area;
  for(var i=0;i<game.items.length;i++){ if(game.items[i].parentNode) game.items[i].remove(); }
  game.items = [];
  if(game.score > state.gameBest){ state.gameBest = game.score; save(); }
  var stars = game.score >= 12 ? 3 : game.score >= 7 ? 2 : game.score >= 3 ? 1 : 0;
  var ov = $('gOverlay');
  ov.innerHTML = '';
  var big = el('div','big','خلص الوقت!');
  var sc = el('div','','نتيجتك: ' + arNum(game.score) + ' نقطة');
  sc.style.fontWeight = '800'; sc.style.fontSize = '20px';
  var st = el('div','','⭐'.repeat(stars) || '—');
  st.style.fontSize = '30px';
  var b1 = el('button','btn','تاني'); b1.style.maxWidth='220px'; b1.onclick = startGame;
  var b2 = el('button','btn ghost sm','رجوع'); b2.onclick = function(){ show('home', false); };
  ov.appendChild(big); ov.appendChild(sc); ov.appendChild(st); ov.appendChild(b1); ov.appendChild(b2);
  ov.classList.add('on');
  sfxWin();
}

/* ---------- certificate ---------- */
function drawStar(ctx, cx, cy, r, color){
  ctx.beginPath();
  for(var i=0;i<10;i++){
    var ang = -Math.PI/2 + i*Math.PI/5;
    var rad = i%2 ? r*0.45 : r;
    var x = cx + Math.cos(ang)*rad, y = cy + Math.sin(ang)*rad;
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
function renderCert(){
  var can = $('certCanvas');
  var ctx = can.getContext('2d');
  var W = can.width, H = can.height;
  var lettersDone = itemsDone('ar');
  var unlocked = lettersDone >= 3;
  var cm = certMode, cnt = albumCount();
  if(cm){ unlocked = cnt >= cm; lettersDone = cnt; }
  $('certSub').textContent = cm ? (unlocked ? 'شهادة ' + (state.name || 'صاحبي') + ' — اضغط «احفظ الشهادة» عشان تحتفظ بيها.' : 'اجمع ' + arNum(cm) + ' ملصقات عشان تفتح الشهادة دي. (معاك ' + arNum(cnt) + ')') : unlocked
    ? 'شهادة ' + (state.name || 'صاحبي') + ' — اضغط «احفظ الشهادة» عشان تحتفظ بيها.'
    : 'خلّص ' + arNum(3) + ' حروف على الأقل عشان تفتح شهادتك. (خلّصت ' + arNum(lettersDone) + ')';
  var g = ctx.createLinearGradient(0,0,W,H);
  g.addColorStop(0,'#fff8ea'); g.addColorStop(1,'#ffe9c9');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 14; ctx.strokeRect(28,28,W-56,H-56);
  ctx.strokeStyle = '#f0d67a'; ctx.lineWidth = 4; ctx.strokeRect(54,54,W-108,H-108);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b8860b';
  ctx.font = '600 40px "Baloo Bhaijaan 2", Tahoma, sans-serif';
  ctx.fillText('رَوْضَتي', W/2, 150);
  ctx.fillStyle = '#3b2b1f';
  ctx.font = '800 78px "Baloo Bhaijaan 2", Tahoma, sans-serif';
  ctx.fillText('شهادة تقدير', W/2, 260);
  ctx.fillStyle = '#7a6a5c';
  ctx.font = '600 38px "Baloo Bhaijaan 2", Tahoma, sans-serif';
  ctx.fillText('تُمنح إلى', W/2, 350);
  ctx.fillStyle = '#e8590c';
  ctx.font = '800 92px "Baloo Bhaijaan 2", Tahoma, sans-serif';
  ctx.fillText(state.name || 'صاحبي', W/2, 470);
  ctx.fillStyle = '#3b2b1f';
  ctx.font = '600 40px "Baloo Bhaijaan 2", Tahoma, sans-serif';
  if(cm){ ctx.fillText(unlocked ? 'لجمع ' + (cm >= STICKERS.length ? 'كل ملصقات الألبوم' : arNum(cm) + ' ملصقات') : 'لسه محتاج يجمع ' + arNum(cm) + ' ملصقات', W/2, 570); ctx.fillText('ومعاه ' + arNum(cnt) + ' ملصق 🎁', W/2, 640); }
  else { ctx.fillText(unlocked ? 'لإتمام وحدة الحروف بنجاح' : 'لسه محتاج يخلّص ٣ حروف', W/2, 570);
  ctx.fillText('ومعاه ' + arNum(lettersDone) + ' نجوم ⭐', W/2, 640); }
  var stars = cm ? (cm >= 24 ? 5 : cm >= 12 ? 4 : 3) : Math.min(5, Math.max(1, lettersDone));
  for(var i=0;i<5;i++){
    drawStar(ctx, W/2 - 200 + i*100, 760, 40, i < stars ? '#f0a800' : '#e6dcc8');
  }
  try{
    var mi = new Image();
    mi.onload = function(){ ctx.save(); ctx.beginPath(); ctx.arc(W/2, 960, 120, 0, 6.3); ctx.clip(); ctx.drawImage(mi, W/2-120, 840, 240, 240); ctx.restore();
      ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(W/2, 960, 120, 0, 6.3); ctx.stroke(); };
    mi.src = IMG.mascot;
  }catch(e){}
  var d = new Date();
  var dateStr = '';
  try{ dateStr = new Intl.DateTimeFormat('ar-EG',{day:'numeric',month:'long',year:'numeric'}).format(d); }catch(e){ dateStr = d.toLocaleDateString(); }
  ctx.fillStyle = '#7a6a5c';
  ctx.font = '600 32px "Baloo Bhaijaan 2", Tahoma, sans-serif';
  ctx.fillText(dateStr, W/2, 1180);
  ctx.fillStyle = '#b8860b';
  ctx.font = '600 30px "Baloo Bhaijaan 2", Tahoma, sans-serif';
  ctx.fillText('تعلّم ولعب مع بندق', W/2, 1250);
}
function saveCert(){
  try{
    var can = $('certCanvas');
    can.toBlob(function(blob){
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'شهادة-' + (state.name || 'روضتي') + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      toast('الشهادة اتحفظت 🏅');
    }, 'image/png');
  }catch(e){ toast('لو التحميل مشتغلش، دوس مطوّل على الصورة واحفظها'); }
}

/* ---------- parent ---------- */
function renderParent(){
  $('pName').textContent = state.name || '—';
  $('pLetters').textContent = arNum(itemsDone('ar')) + ' من ' + arNum(SUBJECTS.ar.items.length);
  $('pWords').textContent = arNum(state.words);
  $('pSit').textContent = arNum(state.sit) + ' من ' + arNum(window.SITUATIONS ? SITUATIONS.length : 100);
  $('pGame').textContent = arNum(state.gameBest);
  $('pStars').textContent = arNum(totalStars());
  $('pDays').textContent = arNum(Math.max(1, state.days.length));
  if($('pAlbum')) $('pAlbum').textContent = arNum(albumCount());
  if($('pDiag')){
    var swOn = ('serviceWorker' in navigator);
    var swCtl = swOn && navigator.serviceWorker.controller ? 'شغّالة' : (swOn ? 'لسه بتتسجّل' : 'مش مدعومة');
    var audioOk = !!(window.AudioContext || window.webkitAudioContext);
    var storeOk = true; try{ localStorage.setItem('__t','1'); localStorage.removeItem('__t'); }catch(e){ storeOk = false; }
    $('pDiag').textContent = 'فحص الجهاز: إصدار ' + arNum(APP_VERSION) + ' · خدمة الخلفية: ' + swCtl + ' · الصوت: ' + (audioOk ? 'مدعوم' : 'غير مدعوم') + ' · الحفظ: ' + (storeOk ? 'شغّال' : 'مقفول');
    try{
      var off = window.kgOff; if(off){ $('pDiag').textContent += ' · بدون نت: ' + (off.state === 'done' ? 'جاهز' : (arNum(off.done) + ' من ' + arNum(off.total))); }
      var lf = localStorage.getItem('kg_lastfail'); if(lf){ $('pDiag').textContent += ' · آخر تعثّر: ' + lf; }
    }catch(e){}
  }
  if($('pStreak')) $('pStreak').textContent = arNum(state.album && state.album.streak || 0);
}

/* ---------- init ---------- */
function init(){
  try{ if('serviceWorker' in navigator && location.protocol.indexOf('http') === 0){
    var regSw = function(){ setTimeout(function(){
      try{
        navigator.serviceWorker.register('app-sw.js', {updateViaCache:'none'}).then(function(reg){
          window.__swReg = reg;
          try{ reg.update(); }catch(e){}
        }).catch(function(){});
      }catch(e){}
    }, 1500); };
    if(document.readyState === 'complete') regSw(); else window.addEventListener('load', regSw);
    navigator.serviceWorker.addEventListener('message', function(ev){
      var d = ev.data || {};
      if(d.type === 'kg-ping'){
        try{ if(ev.source) ev.source.postMessage({type:'kg-ack', v:APP_VERSION}); }catch(e){}
        if(d.v > APP_VERSION) swReloadOnce(d.v);
      }
    });
    // no reload on controllerchange alone: a first-time claim must NOT reload the page.
    // Old pages are healed by the worker itself (navigate); newer-worker reload happens on kg-ping.
    document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'visible') swCheckUpdate(); });
  } }catch(e){}
  refreshVoices();
  try{ renderCredit(); wireMusicBtn(); }catch(e){}
  $('hdrSound').textContent = state.sound ? '🔊' : '🔇';
  $('hdrSound').onclick = function(){
    state.sound = !state.sound; save();
    $('hdrSound').textContent = state.sound ? '🔊' : '🔇';
    if(!state.sound && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    if(!state.sound) stopMusic();
  };
  $('hdrBack').onclick = back;
  // do NOT clear nameInput here: on slow networks the child has often typed their name
  // before app.js finishes loading; wiping it would lose it. (state.name is never remembered.)
  window.__startBound = true;
  $('btnStart').onclick = function(){
    var v = ($('nameInput').value || '').trim();
    var nm = v || 'صاحبي';
    KEY = keyFor(nm);
    var had = null;
    try{ had = localStorage.getItem(KEY); }catch(e){}
    state = defaultState();
    if(had){ load(); }
    else {
      // one-time migration: the old single profile becomes the first named profile
      try{
        var legacy = localStorage.getItem('rawdati_v1');
        if(legacy){ localStorage.setItem(KEY, legacy); localStorage.removeItem('rawdati_v1'); load(); }
      }catch(e){}
    }
    state.name = nm;
    save(); markDay();
    if(stack[stack.length-1] !== 'home') stack.push('home');
    show('home');
    setTimeout(function(){ try{ ac(); say('ui_welcome'); }catch(e){} }, 400);
  };
  // tapped before app.js finished loading? run the start now
  if(window.__pendingStart){
    window.__pendingStart = false;
    var pb = $('btnStart'); pb.textContent = 'يَلَّا نبدأ'; pb.style.opacity = '';
    try{ var bb = document.querySelector('#bootDiag'); if(bb && bb.parentNode) bb.parentNode.style.display = 'none'; }catch(e){}
    setTimeout(function(){ try{ pb.click(); }catch(e){} }, 30);
  }
  $('nameInput').addEventListener('keydown', function(e){ if(e.key === 'Enter') $('btnStart').click(); });

  var navs = document.querySelectorAll('[data-go]');
  for(var i=0;i<navs.length;i++){
    (function(b){
      b.onclick = function(){
        var g = b.getAttribute('data-go');
        if(g === 'menu'){ curSub = b.getAttribute('data-sub') || 'ar'; renderMenu(); show('menu'); }
        else if(g === 'game'){ show('game'); $('gOverlay').innerHTML = '<div class="big">جاهز؟</div><p class="sub" style="margin:0">٣٠ ثانية… دوس على الحرف اللي فوق بس.</p>'; var sb = el('button','btn','ابدأ اللعب'); sb.style.maxWidth='220px'; sb.onclick = startGame; $('gOverlay').appendChild(sb); $('gOverlay').classList.add('on'); }
        else if(g === 'cert'){ certMode = null; renderCert(); show('cert'); }
        else if(g === 'parent'){ renderParent(); show('parent'); }
        else if(g === 'album'){ renderAlbum(); show('album'); }
        else show(g);
        var a = b.getAttribute('data-anchor');
        if(a){ var t = document.getElementById(a); if(t){ setTimeout(function(){ try{ t.scrollIntoView({block:'start'}); }catch(e){} }, 120); } }
      };
    })(navs[i]);
  }
  $('certSave').onclick = saveCert;
  $('pReset').onclick = function(){
    if(confirm('متأكد إنك عايز تمسح كل التقدّم؟')){
      try{ localStorage.removeItem(KEY); }catch(e){}
      var __nm = state.name, __snd = state.sound; state = defaultState(); state.name = __nm; state.sound = __snd;
      save(); renderHome(); toast('اتمسح التقدّم');
    }
  };
  $('pNameBtn').onclick = function(){
    $('nameInput').value = state.name || '';
    stack = ['name']; show('name', false);
  };
  if(!SHOW_SONGS){ var st = document.querySelector('[data-go="songs"]'); if(st && st.parentNode) st.parentNode.removeChild(st); }
  // the name is never remembered across opens: always ask, then load that name's progress
  show('name', false);
}
if(document.readyState === 'loading'){ document.addEventListener('DOMContentLoaded', init); } else { setTimeout(init, 0); } // after the whole script has run


/* ---------- compare: which group has more ---------- */
var CMP_EMOJIS = ['🍎','🍌','⭐','🐟','🎈','🍇','🐥','🍊','🚗','🌹'];
var cmpRun = {idx:0, rounds:10, correct:0, a:0, b:0, em:'🍎'};
function startCmp(){
  cmpRun.idx = 0; cmpRun.correct = 0;
  show('cmp'); renderCmpRound();
}
function renderCmpRound(){
  var a = 1 + Math.floor(Math.random()*10);
  var b = 1 + Math.floor(Math.random()*10);
  while(b === a){ b = 1 + Math.floor(Math.random()*10); }
  cmpRun.a = a; cmpRun.b = b;
  cmpRun.em = CMP_EMOJIS[Math.floor(Math.random()*CMP_EMOJIS.length)];
  $('cmpProg').textContent = arNum(cmpRun.idx+1) + ' من ' + arNum(cmpRun.rounds);
  $('cmpFb').textContent = '';
  var box = $('cmpGroups'); box.innerHTML = '';
  var groups = shuffle([{n:a},{n:b}]);
  var answered = false;
  var hi = Math.max(a,b), lo = Math.min(a,b);
  groups.forEach(function(g){
    var card = el('button','opt','');
    card.style.cssText = 'flex:1;max-width:46%;min-height:150px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;font-size:28px;padding:12px;line-height:1.1';
    for(var i=0;i<g.n;i++) card.appendChild(el('span','',cmpRun.em));
    card.onclick = function(){
      if(answered) return;
      if(g.n === hi){
        answered = true; card.classList.add('good'); sfxGood(); cmpRun.correct++;
        $('cmpFb').textContent = 'صح! ' + arNum(hi) + ' أكتر من ' + arNum(lo);
        setTimeout(function(){
          cmpRun.idx++;
          if(cmpRun.idx >= cmpRun.rounds){ sfxWin(); toast('برافو! خلّصت المقارنة 🎉'); show('menu', false); renderMenu(); }
          else renderCmpRound();
        }, 1100);
      } else {
        card.classList.add('bad'); sfxBad(); say('ui_try','جرّب تاني','ar-EG');
        setTimeout(function(){ card.classList.remove('bad'); }, 600);
      }
    };
    box.appendChild(card);
  });
  say('ui_cmp', 'فين الأكتر؟', 'ar-EG');
}

/* ---------- add & subtract with pictures ---------- */
var asRun = {idx:0, rounds:10, correct:0, ans:0, add:true, a:0, b:0};
function mathItemByCount(n){
  var it = SUBJECTS.math.items;
  for(var i=0;i<it.length;i++) if(it[i].count === n) return it[i];
  return null;
}
function startAddSub(){
  asRun.idx = 0; asRun.correct = 0;
  show('addsub'); renderAddSubRound();
}
function renderAddSubRound(){
  var add = (asRun.idx % 2 === 0);
  var a, b, ans;
  if(add){ a = 1 + Math.floor(Math.random()*8); b = 1 + Math.floor(Math.random()*(10-a)); ans = a + b; }
  else { a = 3 + Math.floor(Math.random()*8); b = 1 + Math.floor(Math.random()*(a-1)); ans = a - b; }
  asRun.ans = ans; asRun.add = add; asRun.a = a; asRun.b = b;
  $('asProg').textContent = arNum(asRun.idx+1) + ' من ' + arNum(asRun.rounds);
  $('asFb').textContent = '';
  $('asQ').textContent = add ? 'كام المجموع؟ ➕' : 'كام فاضل؟ ➖';
  var em = CMP_EMOJIS[Math.floor(Math.random()*CMP_EMOJIS.length)];
  var box = $('asItems'); box.innerHTML = '';
  var i, x;
  if(add){
    for(i=0;i<a;i++) box.appendChild(el('span','',em));
    x = el('span','','➕'); x.style.fontSize = '26px'; box.appendChild(x);
    for(i=0;i<b;i++) box.appendChild(el('span','',em));
  } else {
    for(i=0;i<a;i++){
      x = el('span','',em);
      if(i >= a-b){ x.style.cssText = 'opacity:.3;text-decoration:line-through'; }
      box.appendChild(x);
    }
  }
  var seen = {}; seen[ans] = true;
  while(Object.keys(seen).length < 3){
    var d = ans + (Math.floor(Math.random()*5)-2);
    if(d >= 1 && d <= 20) seen[d] = true;
  }
  var nums = shuffle(Object.keys(seen).map(Number));
  var grid = $('asOpts'); grid.innerHTML = '';
  var answered = false;
  nums.forEach(function(n){
    var itm = mathItemByCount(n);
    var btn = el('button','opt', itm ? itm.glyph : (''+n));
    btn.onclick = function(){
      if(answered) return;
      if(n === asRun.ans){
        answered = true; btn.classList.add('good'); sfxGood(); asRun.correct++;
        $('asFb').textContent = asRun.add
          ? ('صح! ' + arNum(asRun.a) + ' زائد ' + arNum(asRun.b) + ' يساوي ' + arNum(asRun.ans))
          : ('صح! ' + arNum(asRun.a) + ' ناقص ' + arNum(asRun.b) + ' يساوي ' + arNum(asRun.ans));
        setTimeout(function(){
          asRun.idx++;
          if(asRun.idx >= asRun.rounds){ sfxWin(); toast('برافو! خلّصت الجمع والطرح 🎉'); show('menu', false); renderMenu(); }
          else renderAddSubRound();
        }, 1400);
      } else {
        btn.classList.add('bad'); sfxBad(); say('ui_try','جرّب تاني','ar-EG');
        setTimeout(function(){ btn.classList.remove('bad'); }, 600);
      }
    };
    grid.appendChild(btn);
  });
  if(add) say('ui_addq', 'كام المجموع؟', 'ar-EG');
  else say('ui_subq', 'كام فاضل؟', 'ar-EG');
}

/* ---------- colours & shapes expansion: mixing, patterns, sorting, real world ---------- */
function colorById(id){ for(var i=0;i<COLORS.length;i++){ if(COLORS[i].id===id) return COLORS[i]; } return null; }
function colorName(id){ var c=colorById(id); return c ? c.name : ''; }
function colorTile(c, size, label){
  var d = el('div','');
  d.style.cssText = 'width:'+size+'px;height:'+size+'px;border-radius:'+(size>50?22:14)+'px;box-shadow:var(--shadow);display:grid;place-items:center;font-weight:800;font-size:'+(label?14:0)+'px;color:#fff;text-align:center;padding:2px;background:'+c.hex;
  if(c.ink) d.style.color = c.ink;
  if(c.id === 'white') d.style.boxShadow = 'inset 0 0 0 3px #ced4da, var(--shadow)';
  if(label) d.textContent = c.name;
  return d;
}
function shapeTile(s, size){
  var d = el('div','');
  d.style.cssText = 'display:grid;place-items:center';
  d.innerHTML = '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48">'+s.svg+'</svg>';
  return d;
}

/* --- 1) mixing two colours --- */
var mixRun = {idx:0, rounds:6};
function startMix(){ mixRun.idx = 0; show('mix'); renderMixRound(); }
function renderMixRound(){
  var m = MIXES[mixRun.idx % MIXES.length];
  var ca = colorById(m.a), cb = colorById(m.b), cr = colorById(m.r);
  $('mixProg').textContent = arNum(mixRun.idx+1) + ' من ' + arNum(mixRun.rounds);
  $('mixFb').textContent = '';
  var tray = $('mixTray'); tray.innerHTML = '';
  tray.appendChild(colorTile(ca, 78, true));
  var plus = el('span','','+'); plus.style.cssText = 'font-size:28px;font-weight:800'; tray.appendChild(plus);
  tray.appendChild(colorTile(cb, 78, true));
  var eq = el('span','','='); eq.style.cssText = 'font-size:28px;font-weight:800'; tray.appendChild(eq);
  var res = el('div','');
  res.id = 'mixResult';
  res.style.cssText = 'width:78px;height:78px;border-radius:22px;border:4px dashed #adb5bd;display:grid;place-items:center;font-size:28px;font-weight:800;color:#868e96';
  res.textContent = '؟';
  tray.appendChild(res);
  var opts = [m.r];
  var pool = COLORS.map(function(c){ return c.id; }).filter(function(id){ return id !== m.r; });
  var sh = shuffle(pool);
  opts.push(sh[0]); opts.push(sh[1]);
  var grid = $('mixOpts'); grid.innerHTML = '';
  var answered = false;
  function next(){
    mixRun.idx++;
    if(mixRun.idx >= mixRun.rounds){ sfxWin(); toast('برافو! خلّصت خلط الألوان 🎉'); show('menu', false); renderMenu(); }
    else renderMixRound();
  }
  shuffle(opts).forEach(function(id){
    var c = colorById(id);
    var b = el('button','opt','');
    b.style.cssText = 'height:72px;border-radius:20px;font-weight:800;font-size:16px;border:0;box-shadow:var(--shadow);background:'+c.hex+';color:'+(c.ink||'#fff');
    b.textContent = c.name;
    b.onclick = function(){
      if(answered) return;
      if(id === m.r){
        answered = true; sfxGood(); b.classList.add('good');
        var r = $('mixResult');
        if(r){ r.style.background = c.hex; r.style.borderStyle = 'solid'; r.style.borderColor = '#fff'; r.style.color = (c.ink||'#fff'); r.textContent = c.name; }
        $('mixFb').textContent = 'صح! ' + ca.name + ' + ' + cb.name + ' = ' + cr.name;
        say('c_' + c.id, c.name, 'ar-EG');
        setTimeout(next, 1700);
      } else {
        sfxBad(); b.classList.add('bad'); say('ui_try','جرّب تاني','ar-EG');
        setTimeout(function(){ b.classList.remove('bad'); }, 600);
      }
    };
    grid.appendChild(b);
  });
  say('ui_mix', 'إيه اللون اللي هيطلع؟', 'ar-EG');
}

/* --- 2) patterns: what comes next? --- */
var patRun = {idx:0, rounds:8};
function startPattern(){ patRun.idx = 0; show('pattern'); renderPatternRound(); }
function renderPatternRound(){
  var useShapes = (patRun.idx % 3 === 2);
  var unitLen = (patRun.idx % 2 === 0) ? 2 : 3;
  var len = 5 + (patRun.idx % 2);
  var unit, pool;
  if(useShapes){ pool = SHAPES.map(function(s){ return {kind:'shape', s:s, key:s.id}; }); }
  else { pool = COLORS.map(function(c){ return {kind:'color', c:c, key:c.id}; }); }
  unit = shuffle(pool.slice()).slice(0, unitLen);
  var seq = [], i;
  for(i=0;i<len-1;i++) seq.push(unit[i % unitLen]);
  var ans = unit[(len-1) % unitLen];
  $('patProg').textContent = arNum(patRun.idx+1) + ' من ' + arNum(patRun.rounds);
  $('patFb').textContent = '';
  var row = $('patRow'); row.innerHTML = '';
  seq.forEach(function(it){
    var cell = el('div','');
    cell.style.cssText = 'width:56px;height:56px;display:grid;place-items:center';
    cell.appendChild(it.kind === 'shape' ? shapeTile(it.s, 52) : colorTile(it.c, 52, false));
    row.appendChild(cell);
  });
  var q = el('div','');
  q.style.cssText = 'width:56px;height:56px;border-radius:16px;border:3px dashed #adb5bd;display:grid;place-items:center;font-size:26px;font-weight:800;color:#868e96';
  q.textContent = '؟';
  row.appendChild(q);
  var others = shuffle(pool.filter(function(p){ return p.key !== ans.key; })).slice(0, 2);
  var choices = shuffle([ans].concat(others));
  var grid = $('patOpts'); grid.innerHTML = '';
  var answered = false;
  function next(){
    patRun.idx++;
    if(patRun.idx >= patRun.rounds){ sfxWin(); toast('برافو! خلّصت الأنماط 🎉'); show('menu', false); renderMenu(); }
    else renderPatternRound();
  }
  choices.forEach(function(ch){
    var b = el('button','opt','');
    b.style.cssText = 'height:80px;display:grid;place-items:center';
    b.appendChild(ch.kind === 'shape' ? shapeTile(ch.s, 54) : colorTile(ch.c, 54, false));
    b.onclick = function(){
      if(answered) return;
      if(ch.key === ans.key){
        answered = true; sfxGood(); b.classList.add('good');
        q.style.borderStyle = 'solid'; q.style.borderColor = '#37b24d';
        q.innerHTML = '';
        q.appendChild(ch.kind === 'shape' ? shapeTile(ch.s, 52) : colorTile(ch.c, 52, false));
        $('patFb').textContent = 'صح! كملت النمط';
        if(ch.kind === 'shape') say('sh_' + ch.s.id, ch.s.name, 'ar-EG');
        else say('c_' + ch.c.id, ch.c.name, 'ar-EG');
        setTimeout(next, 1500);
      } else {
        sfxBad(); b.classList.add('bad'); say('ui_try','جرّب تاني','ar-EG');
        setTimeout(function(){ b.classList.remove('bad'); }, 600);
      }
    };
    grid.appendChild(b);
  });
  say('ui_pattern', 'إيه اللي يجي بعد كده؟', 'ar-EG');
}

/* --- 3) sorting: tap everything of one colour / one shape --- */
var sortRun = {idx:0, rounds:5, left:0};
function startSort(){ sortRun.idx = 0; show('sort'); renderSortRound(); }
function renderSortRound(){
  var byShape = (sortRun.idx % 2 === 1);
  var grid = $('sortGrid'); grid.innerHTML = '';
  $('sortFb').textContent = '';
  var answered = false, need = 4, got = 0;
  var targetColor = null, targetShape = null, items = [], i;
  if(byShape){
    targetShape = SHAPES[Math.floor(Math.random()*SHAPES.length)];
    $('sortQ').textContent = 'دوس على كل شكل ' + targetShape.name;
    for(i=0;i<need;i++) items.push({shape:targetShape, ok:true});
    while(items.length < 9){
      var s2 = SHAPES[Math.floor(Math.random()*SHAPES.length)];
      if(s2.id !== targetShape.id) items.push({shape:s2, ok:false});
    }
  } else {
    var cc = COLORS[Math.floor(Math.random()*COLORS.length)];
    targetColor = cc;
    $('sortQ').textContent = 'دوس على كل حاجة لونها ' + cc.name;
    for(i=0;i<need;i++) items.push({color:cc, ok:true});
    while(items.length < 9){
      var c2 = COLORS[Math.floor(Math.random()*COLORS.length)];
      if(c2.id !== cc.id) items.push({color:c2, ok:false});
    }
  }
  function next(){
    sortRun.idx++;
    if(sortRun.idx >= sortRun.rounds){ sfxWin(); toast('برافو! خلّصت التصنيف 🎉'); show('menu', false); renderMenu(); }
    else renderSortRound();
  }
  shuffle(items).forEach(function(it){
    var b = el('button','opt','');
    b.style.cssText = 'height:74px;display:grid;place-items:center;border-radius:20px';
    if(it.color) b.appendChild(colorTile(it.color, 50, false));
    else b.appendChild(shapeTile(it.shape, 54));
    b.onclick = function(){
      if(answered || b.dataset.done) return;
      if(it.ok){
        b.dataset.done = '1'; b.classList.add('good'); sfxGood();
        b.style.opacity = '.55';
        got++;
        if(got >= need){
          answered = true;
          $('sortFb').textContent = 'صح! لقيتهم كلهم 👏';
          setTimeout(next, 1200);
        }
      } else {
        sfxBad(); b.classList.add('bad'); say('ui_try','جرّب تاني','ar-EG');
        setTimeout(function(){ b.classList.remove('bad'); }, 600);
      }
    };
    grid.appendChild(b);
  });
  $('sortProg').textContent = arNum(sortRun.idx+1) + ' من ' + arNum(sortRun.rounds);
  if(byShape){ say('ui_sortsh', 'دوس على كل شكل', 'ar-EG'); sayNext('sh_' + targetShape.id, targetShape.name, 'ar-EG'); }
  else { say('ui_sort', 'دوس على كل حاجة لونها', 'ar-EG'); sayNext('c_' + targetColor.id, targetColor.name, 'ar-EG'); }
}

/* --- 4) real-world objects and their colours --- */
var worldRun = {idx:0, rounds:8, order:[]};
function startWorld(){
  worldRun.idx = 0;
  worldRun.order = shuffle(WORLD.slice());
  show('world'); renderWorldRound();
}
function renderWorldRound(){
  var target = worldRun.order[worldRun.idx % worldRun.order.length];
  var opts = [target];
  var guard = 0;
  while(opts.length < 3 && guard < 200){
    guard++;
    var w = WORLD[Math.floor(Math.random()*WORLD.length)];
    var dup = false;
    for(var j=0;j<opts.length;j++){ if(opts[j].id === w.id || opts[j].c === w.c) dup = true; }
    if(!dup) opts.push(w);
  }
  var cname = colorName(target.c);
  $('worldProg').textContent = arNum(worldRun.idx+1) + ' من ' + arNum(worldRun.rounds);
  $('worldQ').textContent = 'فين اللي لونه ' + cname + '؟';
  $('worldFb').textContent = '';
  var grid = $('worldOpts'); grid.innerHTML = '';
  var answered = false;
  function next(){
    worldRun.idx++;
    if(worldRun.idx >= worldRun.rounds){ sfxWin(); toast('برافو! عرفت الألوان في الحياة 🎉'); show('menu', false); renderMenu(); }
    else renderWorldRound();
  }
  shuffle(opts).forEach(function(w){
    var b = el('button','opt','');
    b.style.cssText = 'height:96px;display:grid;place-items:center;gap:2px;font-size:38px';
    b.innerHTML = '<span>' + w.e + '</span><span style="font-size:13px;font-weight:800">' + w.t + '</span>';
    b.onclick = function(){
      if(answered) return;
      if(w.id === target.id){
        answered = true; sfxGood(); b.classList.add('good');
        $('worldFb').textContent = 'صح! ' + w.t + ' لونه ' + cname;
        say('o_' + w.id, w.t, 'ar-EG');
        setTimeout(next, 1600);
      } else {
        sfxBad(); b.classList.add('bad'); say('ui_try','جرّب تاني','ar-EG');
        setTimeout(function(){ b.classList.remove('bad'); }, 600);
      }
    };
    grid.appendChild(b);
  });
  say('ui_world', 'فين الحاجة اللي لونها', 'ar-EG'); sayNext('c_' + target.c, cname, 'ar-EG');
}

/* ---------- games hub ---------- */
var GAMES = [
  {t:'لعبة الحروف', d:'٣٠ ثانية: دوس على الحرف اللي فوق', icon:'🎮', cls:'t-game', run:function(){ launchLetterGame(); }},
  {t:'العدّ', d:'عدّ الحاجات واختار الرقم', icon:'🔢', cls:'t-words', run:function(){ startCount(); }},
  {t:'مين أكتر؟', d:'قارن بين مجموعتين', icon:'⚖️', cls:'t-words', run:function(){ startCmp(); }},
  {t:'جمع وطرح', d:'اجمع واطرح بالصور', icon:'➕', cls:'t-words', run:function(){ startAddSub(); }},
  {t:'خلط الألوان', d:'أحمر + أصفر = إيه؟', icon:'🧪', cls:'t-colors', run:function(){ startMix(); }},
  {t:'الأنماط', d:'كمّل النمط اللي ناقص', icon:'🔁', cls:'t-colors', run:function(){ startPattern(); }},
  {t:'صنّف ولاقي', d:'دوس على كل حاجة لونها واحد', icon:'🖐️', cls:'t-colors', run:function(){ startSort(); }},
  {t:'ألوان في الحياة', d:'فين الحاجة اللي لونها كذا؟', icon:'🍎', cls:'t-colors', run:function(){ startWorld(); }},
  {t:'الكلمات', d:'اسمع الكلمة واختار الصورة', icon:'🎧', cls:'t-letters', run:function(){ startWords('ar'); }},
  {t:'المواقف', d:'مواقف يومية وتصرفات حلوة', icon:'🤝', cls:'t-letters', run:function(){ startSit(); }},
  {t:'جُمل بسيطة', d:'كلمات وجُمل وفهم بسيط', icon:'💬', cls:'t-letters', run:function(){ startSent(); }}
];
function launchLetterGame(){
  show('game');
  $('gOverlay').innerHTML = '<div class="big">جاهز؟</div><p class="sub" style="margin:0">٣٠ ثانية… دوس على الحرف اللي فوق بس.</p>';
  var sb = el('button','btn','ابدأ اللعب'); sb.style.maxWidth = '220px'; sb.onclick = startGame;
  $('gOverlay').appendChild(sb); $('gOverlay').classList.add('on');
}
function renderGames(){
  var body = $('gamesBody'); if(!body) return;
  body.innerHTML = '';
  var grid = el('div','tiles');
  GAMES.forEach(function(g){
    var b = el('button','tile ' + g.cls);
    b.innerHTML = '<span class="ico">' + g.icon + '</span><span class="tl">' + g.t + '</span><span class="ts">' + g.d + '</span>';
    b.onclick = g.run;
    grid.appendChild(b);
  });
  body.appendChild(grid);
}

/* ---------- songs corner: original songs ---------- */
var SONGS = [
  {id:'s1', keyf:'song1_l', t:'يَلَّا نِغَنِّي', d:'أغنية عن يوم ولد في مصر: الصبح، العيلة، النيل والأهرامات', icon:'🎵', lines:[
    {w:"صَحِيت الصُّبْح بُدْرِي وِ قُلْت يَا مَامَا", img:'s1_l0', dur:3.98},
    {w:"عَايِز أَلْبِس وِ أَنْزِل أَلْعَب مَعَ بَابَا", img:'s1_l1', dur:4.03},
    {w:"الشَّمْس طَلْعَة وِ السَّمَا صَافِيَة", img:'s1_l2', dur:3.62},
    {w:"وِ النِّيل بِيجْرِي وِ المَيَّة دَافِيَة", img:'s1_l3', dur:3.59},
    {w:"يَلَّا نِغَنِّي وِ نِلْعَب سَوَا", img:'s1_l4', dur:3.45},
    {w:"فِي شَارِع مِصْر تَحْت الهَوَا", img:'s1_l5', dur:3.50},
    {w:"شُوف الأَهْرَامَات فَوْق فِي السَّمَا", img:'s1_l6', dur:3.59},
    {w:"وِ النِّيل بِيْحْكِي لِلنَّاس حِكَايَة", img:'s1_l7', dur:3.67},
    {w:"بَابَا بِيِحْكِي لِي حِكَايَة", img:'s1_l8', dur:3.40},
    {w:"وِ مَامَا بِنَادِي عَلَى العَشَايَا", img:'s1_l9', dur:3.69},
    {w:"وِ أَنَا بَقُول لِكُل النَّاس", img:'s1_l10', dur:3.81},
    {w:"نَنَام بُدْرِي وِ نِصْحَى بِأَحْلَى إِحْسَاس", img:'s1_l11', dur:4.10}
  ]}
];
var SONGS_MORE = [
{
"id": "s2",
"keyf": "song2_l",
"t": "أغنية الحروف ١: أ ب ت ث ج ح خ",
"d": "الحروف أ ب ت ث ج ح خ بكلمات من حياتنا",
"icon": "🎶",
"lines": [
{
"w": "أَلِف زِي الأَرْنَب بِيِجْرِي",
"img": "song2_s0",
"dur": 3.12
},
{
"w": "بَاء زِي البَطَّة فِي المَيَّة",
"img": "song2_s1",
"dur": 3.9
},
{
"w": "تَاء زِي التُّفَّاحَة الحُمْرَا",
"img": "song2_s2",
"dur": 3.55
},
{
"w": "ثَاء زِي الثَّعْلَب الشَّاطِر",
"img": "song2_s3",
"dur": 3.01
},
{
"w": "جِيم زِي الجَمَل فِي الصَّحْرَا",
"img": "song2_s4",
"dur": 3.2
},
{
"w": "حَاء زِي الحُوت فِي البَحْر",
"img": "song2_s5",
"dur": 3.87
},
{
"w": "خَاء زِي الخَرُوف فِي البَيْت",
"img": "song2_s6",
"dur": 3.73
},
{
"w": "أ ب ت ث ج ح خ، أَحْلَى حُرُوف، هَيَّا نِغَنِّي لِلحُرُوف",
"img": "song2_s7",
"dur": 9.23
}
]
},
{
"id": "s3",
"keyf": "song3_l",
"t": "أغنية الحروف ٢: د ذ ر ز س ش ص",
"d": "الحروف د ذ ر ز س ش ص بكلمات من حياتنا",
"icon": "🎶",
"lines": [
{
"w": "دَال زِي الدِّيك بِيْقُول كُوكُو",
"img": "song3_s0",
"dur": 4.41
},
{
"w": "ذَال زِي الذِّئْب فِي الغَابَة",
"img": "song3_s1",
"dur": 3.14
},
{
"w": "رَاء زِي الرِّيشَة الخَفِيفَة",
"img": "song3_s2",
"dur": 3.38
},
{
"w": "زَاي زِي الزَّرَافَة الطُّوِيلَة",
"img": "song3_s3",
"dur": 4.23
},
{
"w": "سِين زِي السَّمَكَة فِي النِّيل",
"img": "song3_s4",
"dur": 3.68
},
{
"w": "شِين زِي الشَّمْس فِي السَّمَا",
"img": "song3_s5",
"dur": 3.54
},
{
"w": "صَاد زِي الصَّارُوخ بِيِطِير",
"img": "song3_s6",
"dur": 4.83
},
{
"w": "د ذ ر ز س ش ص، كَمَلْنَاهُم بِالحُب",
"img": "song3_s7",
"dur": 8.51
}
]
},
{
"id": "s4",
"keyf": "song4_l",
"t": "أغنية الحروف ٣: ض ط ظ ع غ ف ق",
"d": "الحروف ض ط ظ ع غ ف ق بكلمات من حياتنا",
"icon": "🎶",
"lines": [
{
"w": "ضَاد زِي الضِّفْدَع بِيِنُطّ",
"img": "song4_s0",
"dur": 3.56
},
{
"w": "طَاء زِي الطَّائِرَة فِي السَّمَا",
"img": "song4_s1",
"dur": 4.71
},
{
"w": "ظَاء زِي الظِّلّ تَحْت الشَّجَرَة",
"img": "song4_s2",
"dur": 4.31
},
{
"w": "عَيْن زِي العُصْفُور بِيْغَنِّي",
"img": "song4_s3",
"dur": 3.63
},
{
"w": "غَيْن زِي الغَيْمَة فَوْق البَيْت",
"img": "song4_s4",
"dur": 4.11
},
{
"w": "فَاء زِي الفِيل الكَبِير",
"img": "song4_s5",
"dur": 3.65
},
{
"w": "قَاف زِي القَمَر بِيْنُوِّر",
"img": "song4_s6",
"dur": 3.78
},
{
"w": "ض ط ظ ع غ ف ق، حُرُوف عَرَبِي حِلْوَة",
"img": "song4_s7",
"dur": 10.7
}
]
},
{
"id": "s5",
"keyf": "song5_l",
"t": "أغنية الحروف ٤: ك ل م ن هـ و ي",
"d": "الحروف ك ل م ن هـ و ي بكلمات من حياتنا",
"icon": "🎶",
"lines": [
{
"w": "كَاف زِي الكِتَاب اللِّي بِنِحِبُّه",
"img": "song5_s0",
"dur": 3.99
},
{
"w": "لَام زِي اللَّيْمُون البَلَدِي",
"img": "song5_s1",
"dur": 3.64
},
{
"w": "مِيم زِي المُوز الحِلْو",
"img": "song5_s2",
"dur": 3.2
},
{
"w": "نُون زِي النَّحْلَة فِي الوَرْد",
"img": "song5_s3",
"dur": 4.02
},
{
"w": "هَاء زِي الهِلَال فِي اللِّيل",
"img": "song5_s4",
"dur": 4.39
},
{
"w": "وَاو زِي الوَرْدَة الجَمِيلَة",
"img": "song5_s5",
"dur": 3.7
},
{
"w": "يَاء زِي اليَاسَمِين فِي البَلْكُونَة",
"img": "song5_s6",
"dur": 4.77
},
{
"w": "ك ل م ن هـ و ي، خَلَّصْنَا الحُرُوف يَا حِلْوِين",
"img": "song5_s7",
"dur": 5.4
}
]
}
];
SONGS.push.apply(SONGS, SONGS_MORE);
var songRun = {timer:null, audio:null, on:false, cur:null};
function stopSong(){
  songRun.on = false;
  stopMusic();
  if(songRun.timer){ clearTimeout(songRun.timer); songRun.timer = null; }
  if(songRun.audio){ try{ songRun.audio.pause(); songRun.audio.src=''; }catch(e){} songRun.audio = null; }
  if(songRun.echo){ songRun.echo.forEach(function(a){ try{ a.pause(); a.src=''; }catch(e){} }); songRun.echo = null; }
  if(songRun.echoTimer){ clearTimeout(songRun.echoTimer); songRun.echoTimer = null; }
  var b = $('songPlay'); if(b) b.textContent = '▶ شغّل';
}
function renderSongs(){
  var body = $('songsBody'); if(!body) return;
  body.innerHTML = '';
  var grid = el('div','tiles');
  SONGS.forEach(function(sg){
    var b = el('button','tile t-colors');
    b.innerHTML = '<span class="ico">'+sg.icon+'</span><span class="tl">'+sg.t+'</span><span class="ts">'+sg.d+'</span>';
    b.onclick = function(){ openSong(sg); };
    grid.appendChild(b);
  });
  body.appendChild(grid);
}
function openSong(sg){
  stopSong(); songRun.cur = sg; show('song'); $('hdrTitle').textContent = sg.t;
  for(var wi = 0; wi < sg.lines.length; wi++){ warmKey((sg.keyf || ('song_'+sg.id+'_l')) + wi); }
  var d = $('songDots'); d.innerHTML = '';
  sg.lines.forEach(function(){ var i = el('i',''); i.style.cssText = 'width:11px;height:11px;border-radius:50%;background:#e9ecef;display:inline-block'; d.appendChild(i); });
  setSongLine(sg, 0, false);
  $('songPlay').onclick = function(){ if(songRun.on){ stopSong(); } else { playSong(sg); } };
}
function setSongLine(sg, i, speak){
  var ln = sg.lines[i];
  var w = $('songImgWrap'); w.innerHTML = '';
  var im = el('img',''); im.src = (window.SONG_IMG && SONG_IMG[ln.img]) || IMG[ln.img];
  im.style.cssText = 'max-height:306px;max-width:96%;border-radius:22px;box-shadow:0 10px 22px rgba(150,100,40,.18);animation:songbounce 1.3s ease-in-out infinite alternate';
  w.appendChild(im);
  $('songLine').textContent = ln.w;
  var dots = $('songDots').children;
  for(var k=0;k<dots.length;k++) dots[k].style.background = (k===i) ? '#ff8a3d' : (k<i ? '#ffc93c' : '#e9ecef');
}
function playSong(sg){
  stopSong(); songRun.on = true;
  // priority-load this song's voice packs first; start when they arrive (capped wait)
  var need = {};
  for(var wli = 0; wli < sg.lines.length; wli++){
    var wk = (sg.keyf || ('song_'+sg.id+'_l')) + wli;
    if(!clipSrc(wk)){ var wpk = clipPackOf(wk); if(wpk) need[wpk] = 1; }
  }
  var packs = Object.keys(need);
  if(packs.length && window.packWant){
    var pb = $('songPlay'); if(pb) pb.textContent = '⏳ بيحمّل الصوت…';
    var begun = false, pending = packs.length;
    var begin = function(){
      if(begun) return; begun = true;
      clearTimeout(beginTo);
      if(songRun.on) playSongBody(sg);
    };
    var beginTo = setTimeout(begin, 8000);
    packs.forEach(function(pk){ try{ window.packWant(pk, function(){ begin(); }); }catch(e){ begin(); } });
    return;
  }
  playSongBody(sg);
}
function playSongBody(sg){
  if(!songRun.on) songRun.on = true;
  var c0 = ac(); if(c0 && c0.state === 'suspended'){ try{ c0.resume(); }catch(e){} }
  setTimeout(function(){
    var c2 = (typeof actx !== 'undefined') ? actx : null;
    if(songRun.on && state.sound && state.music !== false && c2 && c2.state !== 'running'){
      toast('لو المزيكا مش شغّالة، دوس على الشاشة مرة كمان 🎵');
    }
  }, 1200);
  if(!document.getElementById('songCss')){ var st = document.createElement('style'); st.id='songCss'; st.textContent='@keyframes songbounce{from{transform:translateY(0) scale(1)}to{transform:translateY(-10px) scale(1.03)}}'; document.head.appendChild(st); }
  $('songPlay').textContent = '⏹ وقّف';
  var seed = parseInt(String(sg.id).slice(1), 10) || 0;
  var cfg = SONG_MUSIC[((seed - 1) % SONG_MUSIC.length + SONG_MUSIC.length) % SONG_MUSIC.length];
  var durs = sg.lines.map(function(l){ return l.dur || 3; });
  var fit = fitTempo(cfg, durs);
  var tr = startMusic(seed, cfg, fit.bpm, fit.slots);
  var starts, bar;
  if(tr){ starts = tr.starts; bar = tr.bar; }
  else {
    // music muted: still keep the grid timing
    var acc = 2; starts = []; bar = fit.bar;
    fit.slots.forEach(function(b){ starts.push(acc); acc += b; });
  }
  var totalMs = (starts[starts.length - 1] + fit.slots[fit.slots.length - 1]) * bar * 1000;
  var t0 = Date.now();
  var i = 0;
  (function step(){
    if(!songRun.on) return;
    if(i >= sg.lines.length){
      stopSong(); sfxWin(); toast('برافو! خلّصنا الأغنية 🎉');
      return;
    }
    var li = i; i++;
    var ln = sg.lines[li];
    var lineAt = t0 + starts[li] * bar * 1000;
    var delay = Math.max(0, lineAt - Date.now());
    setTimeout(function(){
      if(!songRun.on) return;
      setSongLine(sg, li, true);
      // read the clip at line time: a pack that finished loading mid-song still plays
      var src = (window.AUDIO && AUDIO[(sg.keyf || ('song_'+sg.id+'_l')) + li]) || null;
      if(src && state.sound){
        try{
          var a = new Audio(src);
          songRun.audio = a;
          var p = a.play(); if(p && p.catch) p.catch(function(){ try{ speakText(ln.w, 'ar-EG'); }catch(e2){} });
          if(li === sg.lines.length - 1){
            songRun.echo = [];
            [280, 520].forEach(function(ms, ei){
              setTimeout(function(){
                if(!songRun.on) return;
                try{
                  var ea = new Audio(src);
                  ea.volume = ei === 0 ? 0.45 : 0.25;
                  songRun.echo.push(ea);
                  var ep = ea.play(); if(ep && ep.catch) ep.catch(function(){});
                }catch(e){}
              }, ms);
            });
          }
        }catch(e){}
      } else if(state.sound && window.speechSynthesis){
        // pack could not be fetched: stay on the grid with device TTS, never silent
        try{ speakText(ln.w, 'ar-EG'); }catch(e){}
      }
    }, delay);
    var nextAt = (i < sg.lines.length) ? t0 + starts[i] * bar * 1000 : t0 + totalMs + 400;
    songRun.timer = setTimeout(step, Math.max(50, nextAt - Date.now()));
  })();
}

/* ---------- background music: original procedural backing, generated per song ---------- */
var musicRun = {on:false, timer:null, gain:null, evs:null, idx:0, t0:0, noise:null};
var SONG_MUSIC = [
  {root:261.63, bpm:116, wave:'triangle', kick:[1,0,1,0], swing:0.0,  shk:0.7},
  {root:293.66, bpm:100, wave:'sine',     kick:[1,0,0,0], swing:0.35, shk:0.5},
  {root:349.23, bpm:128, wave:'square',   kick:[1,1,1,1], swing:0.0,  shk:1.0},
  {root:220.00, bpm:108, wave:'triangle', kick:[1,0,1,0], swing:0.15, shk:0.6},
  {root:392.00, bpm:122, wave:'sawtooth', kick:[1,0,1,1], swing:0.0,  shk:0.8}
];
var PENT = [0,2,4,7,9];
var PROG = [[0,4,7],[-3,1,4],[5,9,12],[7,11,14]];
function mulberry32(a){
  return function(){
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function fitTempo(cfg, durs){
  var best = null;
  for(var d = -6; d <= 6; d++){
    var bpm = cfg.bpm + d, bar = 240 / bpm, pad = 0, slots = [];
    for(var i = 0; i < durs.length; i++){
      var b = Math.ceil((durs[i] + 0.06) / bar);
      slots.push(b); pad += b * bar - durs[i];
    }
    if(!best || pad < best.pad) best = {bpm:bpm, bar:bar, slots:slots, pad:pad};
  }
  return best;
}
function buildTrack(seed, cfg, bpm, slots){
  var rnd = mulberry32(seed * 1013 + 7);
  var spb = 60 / bpm, bar = spb * 4, eighth = spb / 2;
  var introBars = 2;
  var starts = [], acc = introBars;
  slots.forEach(function(b){ starts.push(acc); acc += b; });
  var totalBars = acc;
  var chorusFrom = starts[starts.length - 1];
  var accent = {}; starts.forEach(function(b){ accent[b] = 1; });
  var evs = [];
  function degF(deg, oct){
    var n = PENT.length, o = Math.floor(deg / n), s = PENT[((deg % n) + n) % n];
    return cfg.root * Math.pow(2, (s + 12 * (o + (oct || 0))) / 12);
  }
  function motif(){
    var m = [], deg = 3 + Math.floor(rnd() * 4);
    for(var i = 0; i < 16; i++){
      if(rnd() < 0.16){ m.push(-1); continue; }
      deg += rnd() < 0.8 ? (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.85 ? 1 : 2) : (rnd() < 0.5 ? -3 : 3);
      deg = Math.max(0, Math.min(10, deg));
      m.push(deg);
    }
    return m;
  }
  function vary(m, amt){
    return m.map(function(d){
      if(d < 0) return -1;
      return Math.max(0, Math.min(10, d + (rnd() < amt ? (rnd() < 0.5 ? -2 : 2) : 0)));
    });
  }
  var mA = motif(), mB = motif();
  var lineIdx = 0;
  for(var b = 0; b < totalBars; b++){
    while(lineIdx < slots.length - 1 && b >= starts[lineIdx] + slots[lineIdx]) lineIdx++;
    var inLine = b >= introBars ? lineIdx : -1;
    var section = b < introBars ? 'intro' : (b >= chorusFrom ? 'chorus' : 'verse');
    var chord = PROG[Math.floor(b / 2) % 4];
    var t0 = b * bar;
    var padV = section === 'chorus' ? 1.15 : 1.0;
    chord.forEach(function(s){
      evs.push({t:t0, f:cfg.root * Math.pow(2, s / 12), d:bar * 2, k:'pad', v:padV});
      evs.push({t:t0, f:cfg.root * Math.pow(2, s / 12) * 1.004, d:bar * 2, k:'pad', v:padV * 0.7});
    });
    for(var bt = 0; bt < 4; bt++){
      if(bt === 0 || bt === 2 || (section === 'chorus' && cfg.kick[bt]))
        evs.push({t:t0 + bt * spb, f:cfg.root * Math.pow(2, chord[bt === 2 ? 1 : 0] / 12) / 2, d:spb * 0.9, k:'bass', v:1});
    }
    for(var kb = 0; kb < 4; kb++){
      if(cfg.kick[kb] && section !== 'intro')
        evs.push({t:t0 + kb * spb, f:0, d:0.12, k:'kick', v:(accent[b] && kb === 0 ? 1.25 : 1) * (section === 'chorus' ? 1 : 0.8)});
    }
    for(var sh = 0; sh < 8; sh++){
      evs.push({t:t0 + sh * eighth + (sh % 2 ? cfg.swing * eighth * 0.5 : 0), f:0, d:0.05,
        k:'shk', v:(sh % 2 ? 0.6 : 1.0) * cfg.shk * (section === 'chorus' ? 1.2 : 1)});
    }
    if(section !== 'intro' && inLine >= 0){
      var base = inLine % 2 ? mB : mA;
      var j = b - starts[inLine];
      var chunk = Math.floor(j / 2);
      var m = chunk === 0 ? base : vary(base, 0.25 + 0.1 * chunk);
      var oct = section === 'chorus' ? 1 : 0;
      for(var s2 = 0; s2 < 8; s2++){
        var d2 = m[(j % 2) * 8 + s2];
        if(d2 < 0) continue;
        evs.push({t:t0 + s2 * eighth + (s2 % 2 ? cfg.swing * eighth * 0.5 : 0), f:degF(d2, oct),
          d:eighth * 0.92, k:'mel', v:section === 'chorus' ? 1.1 : 1});
      }
    }
  }
  evs.sort(function(a, b){ return a.t - b.t; });
  return {evs:evs, totalBars:totalBars, starts:starts, bar:bar, chorusFrom:chorusFrom};
}
function makeNoiseBuf(c){
  if(musicRun.noise) return musicRun.noise;
  var len = Math.floor(c.sampleRate * 0.5), buf = c.createBuffer(1, len, c.sampleRate);
  var d = buf.getChannelData(0);
  for(var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  musicRun.noise = buf; return buf;
}
function startMusic(seed, cfg, bpm, slots){
  if(!state.sound || state.music === false) return null;
  var c = ac(); if(!c) return null;
  if(c.state === 'suspended'){ try{ c.resume(); }catch(e){} }
  stopMusic();
  var tr = buildTrack(seed, cfg, bpm, slots);
  var g = c.createGain(); g.gain.value = 0.9; g.connect(c.destination);
  var noiseBuf = makeNoiseBuf(c);
  musicRun.on = true; musicRun.gain = g; musicRun.evs = tr.evs; musicRun.idx = 0;
  musicRun.t0 = c.currentTime + 0.08;
  if(c.state !== 'running'){
    // context still unlocking: re-anchor t0 when it starts running so nothing is skipped
    c.resume().then(function(){
      if(musicRun.on && musicRun.gain === g){ musicRun.t0 = c.currentTime + 0.08; musicRun.idx = 0; }
    }).catch(function(){});
  }
  updateMusicBtn();
  function playEv(e, t){
    try{
      var o, og;
      if(e.k === 'kick'){
        o = c.createOscillator(); og = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(45, t + 0.11);
        og.gain.setValueAtTime(0.12 * e.v, t);
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        o.connect(og); og.connect(g); o.start(t); o.stop(t + 0.14);
      } else if(e.k === 'shk'){
        var s = c.createBufferSource(); s.buffer = noiseBuf;
        var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000;
        og = c.createGain();
        og.gain.setValueAtTime(0.016 * e.v, t);
        og.gain.exponentialRampToValueAtTime(0.0001, t + e.d);
        s.connect(hp); hp.connect(og); og.connect(g);
        s.start(t, Math.random() * 0.4, e.d + 0.02);
      } else {
        o = c.createOscillator(); og = c.createGain();
        o.type = e.k === 'mel' ? cfg.wave : (e.k === 'pad' ? 'sine' : 'triangle');
        o.frequency.value = e.f;
        var peak = (e.k === 'mel' ? 0.05 : (e.k === 'pad' ? 0.010 : 0.05)) * e.v;
        og.gain.setValueAtTime(0.0001, t);
        og.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + (e.k === 'pad' ? 0.4 : 0.02));
        og.gain.exponentialRampToValueAtTime(0.0001, t + e.d);
        o.connect(og); og.connect(g);
        o.start(t); o.stop(t + e.d + 0.03);
      }
    }catch(err){}
  }
  (function sched(){
    if(!musicRun.on) return;
    var ahead = c.currentTime + 0.25 - musicRun.t0;
    while(musicRun.idx < tr.evs.length && tr.evs[musicRun.idx].t < ahead){
      playEv(tr.evs[musicRun.idx], musicRun.t0 + tr.evs[musicRun.idx].t);
      musicRun.idx++;
    }
    if(musicRun.idx < tr.evs.length) musicRun.timer = setTimeout(sched, 60);
  })();
  return tr;
}
function stopMusic(){
  musicRun.on = false;
  if(musicRun.timer){ clearTimeout(musicRun.timer); musicRun.timer = null; }
  if(musicRun.gain){ try{ musicRun.gain.disconnect(); }catch(e){} musicRun.gain = null; }
  updateMusicBtn();
}
function updateMusicBtn(){
  var mb = $('songMusic'); if(!mb) return;
  var base = musicLabel();
  if(state.music !== false){
    var c = (typeof actx !== 'undefined') ? actx : null;
    if(musicRun.on && c && c.state === 'running') mb.innerHTML = '🎵 المزيكا: شغّالة <span style="color:#2ea44f">●</span>';
    else if(musicRun.on) mb.textContent = '🎵 المزيكا: بتجهّز…';
    else mb.textContent = base;
  } else mb.textContent = base;
}
function musicLabel(){ return state.music === false ? '🎵 المزيكا: مكتومة' : '🎵 المزيكا: شغّالة'; }
setInterval(updateMusicBtn, 1500);
function wireMusicBtn(){
  var mb = $('songMusic'); if(!mb) return;
  mb.textContent = musicLabel();
  mb.onclick = function(){
    state.music = (state.music === false); save();
    mb.textContent = musicLabel();
    // turning music back on mid-song would start the backing off-grid;
    // it resumes from the next song play instead.
    if(state.music === false) stopMusic();
  };
}

/* ---------- credits ---------- */
function renderCredit(){
  if(typeof CONTACT === 'undefined') return;
  var inner = 'للشكاوى والمقترحات وخدمة العملاء:<br>' +
    '<a href="mailto:' + CONTACT.email + '" style="font-weight:800;color:#1971c2;direction:ltr;display:inline-block">' + CONTACT.email + '</a>' +
    '<br><span style="direction:ltr;display:inline-block">' + CONTACT.name + '</span>';
  var h = $('creditHome'); if(h) h.innerHTML = inner;
  var p = $('creditParent'); if(p) p.innerHTML = '<b>تواصل معنا</b><br>' + inner;
}

/* ---------- resume: reopen at the same screen and step ---------- */
var SHOW_SONGS = true;
var RUNS = {
  words:  {run:function(){return wordsRun;}, render:'renderWordRound'},
  count:  {run:function(){return countRun;}, render:'renderCountRound'},
  cmp:    {run:function(){return cmpRun;}, render:'renderCmpRound'},
  addsub: {run:function(){return asRun;}, render:'renderAddSubRound'},
  mix:    {run:function(){return mixRun;}, render:'renderMixRound'},
  pattern:{run:function(){return patRun;}, render:'renderPatternRound'},
  sort:   {run:function(){return sortRun;}, render:'renderSortRound'},
  world:  {run:function(){return worldRun;}, render:'renderWorldRound'},
  sit:    {run:function(){return sitRun;}, render:'renderSit'},
  sent:   {run:function(){return sentRun;}, render:'renderSent'}
};
var resumeOn = false;


/* ---------- version update helpers ---------- */
var APP_VERSION = 54;
function swReloadOnce(v){
  var key = 'kg-rel-' + (v || 'x');
  try{ if(sessionStorage.getItem(key)){ showUpdateBanner(); return; } sessionStorage.setItem(key, '1'); }catch(e){}
  location.reload();
}
function showUpdateBanner(){
  if($('updBanner')){ $('updBanner').style.display = 'block'; return; }
  var b = el('button', 'btn teal', 'تحديث جديد جاهز 🎉 اضغط هنا');
  b.id = 'updBanner';
  b.style.cssText = 'position:fixed;bottom:14px;left:14px;right:14px;z-index:9999;width:auto;box-shadow:0 6px 24px rgba(0,0,0,.25)';
  b.onclick = function(){
    try{ if(window.__swReg && __swReg.waiting) __swReg.waiting.postMessage({type:'kg-skip-waiting'}); }catch(e){}
    setTimeout(function(){ location.reload(); }, 300);
  };
  document.body.appendChild(b);
}
function swCheckUpdate(){
  try{
    if(window.__swReg) __swReg.update().catch(function(){});
    fetch('app-sw.js?ts=' + Date.now(), {cache:'no-store'}).then(function(r){ return r.text(); }).then(function(t){
      var m = t.match(/kg-(\d+)/);
      if(m && +m[1] > APP_VERSION){
        try{ if(window.__swReg) __swReg.update().catch(function(){}); }catch(e){}
        setTimeout(function(){ showUpdateBanner(); }, 4000);
      }
    }).catch(function(){});
  }catch(e){}
}

/* ---------- daily mission + sticker album ---------- */
var STICKERS = [
  {e:'👦', n:'صاحب روضتي'}, {e:'👧', n:'صاحبة روضتي'},
  {e:'🦁', n:'الأسد'}, {e:'🐱', n:'القطة'}, {e:'🐶', n:'الكلب'}, {e:'🐰', n:'الأرنب'},
  {e:'🦒', n:'الزرافة'}, {e:'🐘', n:'الفيل'}, {e:'🐢', n:'السلحفاة'}, {e:'🦉', n:'البومة'},
  {e:'🐥', n:'الكتكوت'}, {e:'🐠', n:'السمكة'}, {e:'🐴', n:'الحصان'}, {e:'🐑', n:'الخروف'},
  {e:'🐄', n:'البقرة'}, {e:'🐒', n:'القرد'}, {e:'🐪', n:'الجمل'}, {e:'🦋', n:'الفراشة'},
  {e:'🐝', n:'النحلة'}, {e:'🐿️', n:'السنجاب'}, {e:'🦆', n:'البطة'}, {e:'🐸', n:'الضفدع'},
  {e:'🦜', n:'الببغاء'}, {e:'🐊', n:'التمساح'}
];
/* ---------- sticker cards (each sticker = a small learning card) ---------- */
var STK_INFO = [
  {s:'أَنَا صَاحِبُ رَوْضَتِي، وَأُحِبُّ أَتَعَلَّمُ', c:'boy'},
  {s:'أَنَا صَاحِبَةُ رَوْضَتِي، وَأُحِبُّ أَلْعَبُ', c:'girl'},
  {s:'الْأَسَدُ يَعِيشُ فِي الْغَابَةِ', c:'lion'},
  {s:'الْقِطَّةُ تَشْرَبُ اللَّبَنَ', c:'cat'},
  {s:'الْكَلْبُ يَحْرُسُ الْبَيْتَ'},
  {s:'الْأَرْنَبُ يُحِبُّ الْجَزَرَ', c:'bunny'},
  {s:'الزَّرَافَةُ رَقَبَتُهَا طَوِيلَةٌ', c:'giraffe'},
  {s:'الْفِيلُ كَبِيرٌ جِدًّا', c:'elephant'},
  {s:'السُّلَحْفَاةُ تَمْشِي بِبُطْءٍ'},
  {s:'الْبُومَةُ تَسْهَرُ فِي اللَّيْلِ'},
  {s:'الْكُتْكُوتُ صَغِيرٌ وَأَصْفَرُ'},
  {s:'السَّمَكَةُ تَعُومُ فِي الْمَاءِ'},
  {s:'الْحِصَانُ يَجْرِي بِسُرْعَةٍ', c:'horse'},
  {s:'الْخَرُوفُ صُوفُهُ نَاعِمٌ', c:'sheep'},
  {s:'الْبَقَرَةُ تُعْطِينَا اللَّبَنَ', c:'cow'},
  {s:'الْقِرْدُ يَتَسَلَّقُ الشَّجَرَةَ', c:'monkey'},
  {s:'الْجَمَلُ يَمْشِي فِي الصَّحْرَاءِ', c:'camel'},
  {s:'الْفَرَاشَةُ تَطِيرُ بَيْنَ الزُّهُورِ'},
  {s:'النَّحْلَةُ تَصْنَعُ الْعَسَلَ'},
  {s:'السِّنْجَابُ يُحِبُّ الْمَكَسَّرَاتِ'},
  {s:'الْبَطَّةُ تَعُومُ فِي الْبُحَيْرَةِ', c:'duck'},
  {s:'الضِّفْدَعُ يَقْفِزُ عَالِيًا'},
  {s:'الْبَبْغَاءُ يُقَلِّدُ الْكَلَامَ'},
  {s:'التِّمْسَاحُ يَعِيشُ فِي النِّيلِ'}
];
var ALBUM_MILESTONES = [5, 12, 24];
var certMode = null; // null = letters certificate, else the sticker milestone it is for
function closeStickerCard(){ var o = $('stkCard'); if(o) o.remove(); }
function speakSticker(i){
  var st = STICKERS[i], inf = STK_INFO[i]; if(!st || !inf) return;
  say('stkn_' + i, st.n, 'ar-EG');
  sayNext('stks_' + i, inf.s, 'ar-EG');
}
function openStickerCard(i){
  var st = STICKERS[i], inf = STK_INFO[i]; if(!st || !inf) return;
  closeStickerCard();
  var o = el('div', ''); o.id = 'stkCard';
  o.style.cssText = 'position:fixed;inset:0;z-index:9000;background:rgba(40,25,10,.55);display:flex;align-items:center;justify-content:center;padding:18px';
  o.onclick = function(e){ if(e.target === o) closeStickerCard(); };
  var c = el('div', '');
  c.style.cssText = 'background:#fff8e1;border-radius:24px;box-shadow:var(--shadow2);padding:20px 16px;width:100%;max-width:380px;text-align:center';
  var big = el('div', '', st.e); big.style.cssText = 'font-size:96px;line-height:1.1;cursor:pointer';
  big.onclick = function(){ speakSticker(i); };
  c.appendChild(big);
  var nm = el('div', '', st.n); nm.style.cssText = 'font-size:34px;font-weight:800;margin-top:6px;color:#3b2b1f';
  c.appendChild(nm);
  var sen = el('div', '', inf.s); sen.style.cssText = 'font-size:24px;font-weight:700;line-height:1.7;margin:12px 4px;background:#fff;border-radius:16px;padding:10px 8px';
  c.appendChild(sen);
  var hear = el('button', 'btn blue', '🔊 اسمع'); hear.onclick = function(){ speakSticker(i); };
  c.appendChild(hear);
  if(inf.c){
    var col = el('button', 'btn teal', '🎨 لوّن ' + st.n); col.style.marginTop = '10px';
    col.onclick = function(){ closeStickerCard(); if(window.openChar) openChar(inf.c); };
    c.appendChild(col);
  }
  var x = el('button', 'btn ghost', 'إغلاق'); x.style.marginTop = '10px'; x.onclick = closeStickerCard;
  c.appendChild(x);
  o.appendChild(c); document.body.appendChild(o);
  speakSticker(i);
}
function milestoneLabel(n){ return n >= STICKERS.length ? 'كل الملصقات' : arNum(n) + ' ملصقات'; }
var MISSION_PARTS = [
  {k:'lesson', icon:'📖', label:'اتعلم حرف'},
  {k:'words', icon:'🎧', label:'العب الكلمات'},
  {k:'sit', icon:'🤝', label:'موقف حلو'}
];
function todayKey(){
  var d = new Date();
  return d.getFullYear() + '-' + ('0'+(d.getMonth()+1)).slice(-2) + '-' + ('0'+d.getDate()).slice(-2);
}
function getMission(){
  try{
  if(!state.mission || state.mission.date !== todayKey()){
    state.mission = {date: todayKey(), parts: {lesson:false, words:false, sit:false}};
    save();
  }
  return state.mission;

  }catch(e){}
}
function missionDone(part){
  try{
  var m = getMission();
  if(m.parts[part]) return;
  m.parts[part] = true; save();
  var left = MISSION_PARTS.filter(function(p){ return !m.parts[p.k]; }).length;
  if(left > 0){
    toast('برافو! باقي ' + arNum(left) + ' في مهمة النهاردة 🌟');
  } else {
    awardSticker();
  }
  if($('missionList')) renderMission();

  }catch(e){}
}
function stickerFor(dateKeyStr){
  if(!state.album) state.album = {days:{}, streak:0};
  var owned = {}; for(var k in state.album.days) owned[state.album.days[k]] = 1;
  var seed = 0; for(var i = 0; i < dateKeyStr.length; i++) seed = (seed * 31 + dateKeyStr.charCodeAt(i)) >>> 0;
  for(var j = 0; j < STICKERS.length; j++){ var idx = (seed + j) % STICKERS.length; if(!owned[idx]) return idx; }
  return seed % STICKERS.length;
}
function awardSticker(){
  try{
  if(!state.album) state.album = {days:{}, streak:0};
  var tk = todayKey();
  if(state.album.days[tk] !== undefined) return;
  var idx = stickerFor(tk);
  state.album.days[tk] = idx;
  var y = new Date(); y.setDate(y.getDate() - 1);
  var yk = y.getFullYear() + '-' + ('0'+(y.getMonth()+1)).slice(-2) + '-' + ('0'+y.getDate()).slice(-2);
  state.album.streak = state.album.days[yk] !== undefined ? (state.album.streak || 0) + 1 : 1;
  save();
  var st = STICKERS[idx];
  sfxWin(); say('ui_hero');
  var nowN = albumCount(), hit = ALBUM_MILESTONES.filter(function(n){ return n === nowN; })[0];
  toast('مبروك! ملصق جديد: ' + st.e + ' ' + st.n + ' 🎁' + (hit ? ' وفتحت شهادة ' + milestoneLabel(hit) + ' 🏅' : ''));

  }catch(e){}
}
function albumCount(){ return state.album && state.album.days ? Object.keys(state.album.days).length : 0; }
function renderMission(){
  try{
  var m = getMission();
  var list = $('missionList'); if(!list) return;
  list.innerHTML = '';
  MISSION_PARTS.forEach(function(p){
    var row = el('div', '', '');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px';
    var done = !!m.parts[p.k];
    var txt = el('span', '', p.icon + ' ' + p.label);
    txt.style.cssText = 'flex:1;font-weight:700';
    row.appendChild(txt);
    if(done){
      row.appendChild(el('b', '', '✅'));
    } else {
      var btn = el('button', 'btn teal sm', 'يلّا');
      btn.style.cssText = 'padding:6px 18px;min-height:36px;width:auto;flex:none;margin:0';
      btn.onclick = function(){
        if(p.k === 'lesson'){ curSub = 'ar'; renderLetters(); show('letters'); }
        else if(p.k === 'words'){ startWords('ar'); }
        else { startSit(); }
      };
      row.appendChild(btn);
    }
    list.appendChild(row);
  });
  var all = MISSION_PARTS.every(function(p){ return m.parts[p.k]; });
  if(all) list.appendChild(el('p', 'sub', 'مهمة النهاردة خلصت! شوف ملصقك في الألبوم 🎉'));
  if($('missionStreak')){
    var s = state.album && state.album.streak || 0;
    $('missionStreak').textContent = s > 1 ? '· ' + arNum(s) + ' أيام ورا بعض 🔥' : '';
  }
  if($('albumCount')) $('albumCount').textContent = arNum(albumCount());

  }catch(e){}
}
function renderAlbum(){
  try{
  var g = $('albumGrid'); if(!g) return;
  g.innerHTML = '';
  var ownedDates = state.album && state.album.days ? state.album.days : {};
  var owned = {}; for(var k in ownedDates) owned[ownedDates[k]] = k;
  STICKERS.forEach(function(st, idx){
    var has = owned[idx] !== undefined;
    var c = el('div', '', '');
    c.style.cssText = 'background:' + (has ? '#fff8e1' : '#f3f4f6') + ';border-radius:16px;padding:12px 6px;text-align:center;box-shadow:var(--shadow);' + (has ? 'cursor:pointer' : 'opacity:.55');
    c.innerHTML = '<div style="font-size:38px">' + (has ? st.e : '❓') + '</div>' +
      '<div style="font-size:13px;font-weight:800;margin-top:4px">' + (has ? st.n : 'لسه') + '</div>' +
      (has ? '<div style="font-size:11px;color:#b8860b">👆</div>' : '<div style="font-size:11px;color:#888">خلّص مهمة يوم</div>');
    c.onclick = function(){ if(has) openStickerCard(idx); else toast('خلّص مهمة يوم عشان تفتح الملصق ده 🎁'); };
    g.appendChild(c);
  });
  var ms = $('albumMiles');
  if(ms){
    ms.innerHTML = '';
    var cnt = albumCount();
    ALBUM_MILESTONES.forEach(function(n){
      var ok = cnt >= n;
      var b = el('button', ok ? 'btn teal sm' : 'btn ghost sm', ok ? '🏅 شهادة ' + milestoneLabel(n) : '🔒 ' + milestoneLabel(n) + ' (باقي ' + arNum(n - cnt) + ')');
      b.style.cssText = 'width:auto;flex:1 1 auto;margin:0;font-size:13px;padding:8px 10px;' + (ok ? '' : 'opacity:.75');
      b.onclick = function(){ if(ok){ certMode = n; renderCert(); show('cert'); } else toast('لسه باقي ' + arNum(n - cnt) + ' ملصق عشان تفتح الشهادة دي'); };
      ms.appendChild(b);
    });
  }
  var s = state.album && state.album.streak || 0;
  $('albumSub').textContent = 'ألبوم ' + (state.name || 'صاحبي') + ': ' + arNum(albumCount()) + ' ملصق' +
    (s > 0 ? ' · ' + arNum(s) + (s > 1 ? ' أيام ورا بعض 🔥' : ' يوم 🔥') : '') + ' · اضغط على الملصق 👆';

  }catch(e){}
}

function curScreenId(){ var a = document.querySelector('.screen.active'); return a ? a.id.replace(/^s-/, '') : 'home'; }
function snapResume(){
  if(!resumeOn) return;
  var id = curScreenId();
  var r = {id:id, sub:curSub};
  if(id === 'letter') r.lesson = {sub:lesson.sub, idx:lesson.idx, step:lesson.step};
  if(RUNS[id]){ try{ r.run = JSON.parse(JSON.stringify(RUNS[id].run())); }catch(e){} }
  state.resume = r; save();
}
function wrapForResume(name){
  var f = window[name]; if(typeof f !== 'function') return;
  window[name] = function(){ var out = f.apply(this, arguments); snapResume(); return out; };
}
['show','renderLessonStep','renderWordRound','renderCountRound','renderCmpRound','renderAddSubRound','renderMixRound','renderPatternRound','renderSortRound','renderWorldRound','renderSit','renderSent'].forEach(wrapForResume);
function restoreResume(){
  var r = state.resume;
  resumeOn = true;
  if(!r || !r.id || r.id === 'home' || r.id === 'name' || r.id === 'song' || r.id === 'songs' || r.id === 'game' || r.id === 'chars') return;
  try{
    if(r.sub) curSub = r.sub;
    stack = ['home'];
    if(r.id === 'menu'){ renderMenu(); show('menu'); return; }
    if(r.id === 'letters'){ renderMenu(); stack.push('menu'); renderLetters(); show('letters'); return; }
    if(r.id === 'letter' && r.lesson){
      renderMenu(); stack.push('menu'); renderLetters(); stack.push('letters');
      lesson.sub = r.lesson.sub; lesson.idx = r.lesson.idx; lesson.step = r.lesson.step;
      show('letter'); renderLessonStep(); return;
    }
    if(RUNS[r.id] && r.run){
      var run = RUNS[r.id].run();
      for(var k in r.run){ run[k] = r.run[k]; }
      if(r.id === 'words'){ $('hdrTitle').textContent = run.set === 'en' ? 'Listen & pick' : 'الكلمات'; }
      show(r.id); window[RUNS[r.id].render](); return;
    }
    if(r.id === 'colors'){ renderColors(); show('colors'); return; }
    if(r.id === 'colorin'){ renderColorin(); show('colorin'); return; }
    if(r.id === 'pad'){ renderPad(); show('pad'); return; }
  }catch(e){ stack = ['home']; show('home', false); }
}

/* ---------- parent extras: worksheets, mic, share summary ---------- */

/* ===== worksheets ===== */
var WS_FONT = '800 %dpx "Baloo Bhaijaan 2", "Noto Kufi Arabic", Tahoma, sans-serif';
var wsReady = false;

function wsFill(){
  var sel = $('wsPick'); if(!sel || sel.options.length) return;
  var subs = [['ar','عربي'],['math','أرقام'],['en','English']];
  for(var i=0;i<subs.length;i++){
    var sub = SUBJECTS[subs[i][0]]; if(!sub) continue;
    var g = document.createElement('optgroup'); g.label = subs[i][1];
    for(var j=0;j<sub.items.length;j++){
      var it = sub.items[j];
      var o = document.createElement('option');
      o.value = subs[i][0] + '|' + j;
      o.textContent = subs[i][1] + ' — ' + (it.name || it.glyph);
      g.appendChild(o);
    }
    sel.appendChild(g);
  }
}

function wsDraw(){
  var cv = $('wsCanvas'); if(!cv) return;
  var v = ($('wsPick').value || 'ar|0').split('|');
  var sub = SUBJECTS[v[0]]; if(!sub) return;
  var it = sub.items[+v[1]]; if(!it) return;
  var ctx = cv.getContext('2d');
  var W = cv.width, H = cv.height;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,W,H);
  ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

  // header
  ctx.fillStyle = '#ff8a3d'; ctx.fillRect(0,0,W,120);
  ctx.fillStyle = '#fff';
  ctx.font = WS_FONT.replace('%d',62);
  ctx.textAlign = 'right';
  ctx.fillText('رَوْضَتي · ورقة عمل', W-60, 62);
  ctx.textAlign = 'left';
  ctx.fillText(state.name ? state.name : '', 60, 62);

  // name / date line
  ctx.textAlign = 'right'; ctx.fillStyle = '#6b5b4b';
  ctx.font = WS_FONT.replace('%d',38);
  ctx.fillText('الاسم: ......................................', W-60, 175);
  ctx.textAlign = 'left';
  ctx.fillText('التاريخ: ................', 60, 175);

  // glyph header
  var glyph = it.glyph || '';
  ctx.textAlign = 'center'; ctx.fillStyle = '#3b2b1f';
  ctx.font = WS_FONT.replace('%d',150);
  ctx.fillText(glyph, W/2, 320);
  ctx.fillStyle = '#b98b5e';
  ctx.font = WS_FONT.replace('%d',44);
  ctx.fillText((it.name || '') + (it.sound ? '  ·  صوت: ' + it.sound : ''), W/2, 425);

  // trace rows
  var rows = 4, top = 500, rh = 225;
  for(var r=0;r<rows;r++){
    var y = top + r*rh;
    // baseline guides
    ctx.strokeStyle = '#e7dccd'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(90, y+rh-60); ctx.lineTo(W-90, y+rh-60); ctx.stroke();
    ctx.setLineDash([12,12]);
    ctx.beginPath(); ctx.moveTo(90, y+rh-140); ctx.lineTo(W-90, y+rh-140); ctx.stroke();
    ctx.setLineDash([]);
    var n = (r===0) ? 1 : 3;
    var fs = (r===0) ? 180 : 150;
    ctx.font = WS_FONT.replace('%d', fs);
    ctx.textBaseline = 'alphabetic';
    for(var k=0;k<n;k++){
      var cx = W - (W/(n+1))*(k+1) - 0;
      ctx.fillStyle = (r===0) ? '#dccdb8' : '#e8dcc9';
      ctx.fillText(glyph, cx, y + rh - 68);
    }
    ctx.textBaseline = 'middle';
  }

  // words
  var words = (it.words || []).slice(0,4);
  var wy = top + rows*rh + 30;
  ctx.fillStyle = '#3b2b1f'; ctx.font = WS_FONT.replace('%d',44); ctx.textAlign = 'right';
  ctx.fillText('كلمات فيها ' + (it.glyph||''), W-90, wy);
  ctx.font = WS_FONT.replace('%d',52);
  var cols = 2, cw = (W-180)/cols;
  for(var i=0;i<words.length;i++){
    var cx2 = W - 90 - cw*(i%cols) - cw/2;
    var cy2 = wy + 78 + Math.floor(i/cols)*100;
    ctx.textAlign = 'center'; ctx.fillStyle = '#3b2b1f';
    ctx.fillText((words[i].e ? words[i].e + '  ' : '') + words[i].w, cx2, cy2);
  }
  if(!words.length){
    ctx.textAlign = 'center'; ctx.fillStyle = '#3b2b1f';
    ctx.fillText(it.name || glyph, W/2, wy+90);
  }

  // footer
  ctx.textAlign = 'center'; ctx.fillStyle = '#b9a894';
  ctx.font = WS_FONT.replace('%d',30);
  ctx.fillText('روضتي — تعلّم ولعب', W/2, H-45);

  wsReady = true;
  $('wsSave').disabled = false; $('wsPrint').disabled = false;
}

function wsSave(){
  if(!wsReady) return;
  try{
    var cv = $('wsCanvas');
    var url = cv.toDataURL('image/png');
    var a = document.createElement('a');
    a.href = url; a.download = 'ورقة-عمل-' + (state.name || 'روضتي') + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    toast('الورقة اتحفظت 🖨️');
  }catch(e){ toast('لو التحميل مشتغلش، دوس مطوّل على الورقة واحفظها'); }
}

function wsPrint(){
  if(!wsReady) return;
  try{
    var cv = $('wsCanvas');
    var url = cv.toDataURL('image/png');
    var w = window.open('', '_blank');
    if(!w){ toast('المتصفح منع النافذة. احفظ الصورة واطبعها من المعرض'); return; }
    w.document.write('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>ورقة عمل</title><style>body{margin:0}img{width:100%;display:block}@media print{img{width:100%}}</style></head><body><img src="' + url + '"></body></html>');
    w.document.close();
    setTimeout(function(){ try{ w.focus(); w.print(); }catch(e){} }, 500);
  }catch(e){ toast('الطباعة مش متاحة هنا. احفظ الصورة واطبعها'); }
}

/* ===== mic: parent gate, device only ===== */
var micQ = null, micUnlocked = false;
var micStream = null, micRec = null, micChunks = [], micBlob = null, micUrl = null, micT0 = 0, micTimer = null;

function micNewQ(){
  var a = 6 + Math.floor(Math.random()*4), b = 6 + Math.floor(Math.random()*4);
  micQ = a*b;
  var el2 = $('micQLabel');
  if(el2) el2.textContent = 'قفل لولي الأمر: كام ' + arNum(a) + ' × ' + arNum(b) + '؟';
  if($('micAns')) $('micAns').value = '';
  if($('micLockMsg')) $('micLockMsg').textContent = '';
}
function micUnlock(){
  var v = parseInt(($('micAns').value || '').replace(/[٠-٩]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10);
  if(v === micQ){
    micUnlocked = true;
    $('micLock').style.display = 'none';
    $('micBox').style.display = '';
    $('micState').textContent = 'مسموح. التسجيل على الجهاز بس.';
  }else{
    if($('micLockMsg')) $('micLockMsg').textContent = 'الإجابة غلط. جرّب تاني.';
    micNewQ();
  }
}
function micSetState(t){ var e2 = $('micState'); if(e2) e2.textContent = t; }
function micButtons(){
  $('micRec').disabled = !!micRec;
  $('micStop').disabled = !micRec;
  $('micPlay').disabled = !micBlob;
  $('micShare').disabled = !micBlob;
  $('micDel').disabled = !micBlob;
}
function micStart(){
  if(!micUnlocked) return;
  if(!navigator.mediaDevices || !window.MediaRecorder){ micSetState('التسجيل مش مدعوم على المتصفح ده.'); return; }
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){
    micStream = st; micChunks = [];
    var mt = (window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm')) ? 'audio/webm' : '';
    try{ micRec = mt ? new MediaRecorder(st, {mimeType:mt}) : new MediaRecorder(st); }
    catch(e){ micRec = new MediaRecorder(st); }
    micRec.ondataavailable = function(ev){ if(ev.data && ev.data.size) micChunks.push(ev.data); };
    micRec.onstop = function(){
      try{
        micBlob = new Blob(micChunks, {type: micRec.mimeType || 'audio/webm'});
        if(micUrl) URL.revokeObjectURL(micUrl);
        micUrl = URL.createObjectURL(micBlob);
      }catch(e){}
      if(micStream){ micStream.getTracks().forEach(function(t){ try{ t.stop(); }catch(e){} }); micStream = null; }
      micRec = null; clearInterval(micTimer);
      micSetState('التسجيل جاهز. تقدر تسمعه أو تشاركه لو عايز.');
      micButtons();
    };
    micRec.start();
    micT0 = Date.now();
    micTimer = setInterval(function(){ micSetState('بيسجّل… ' + arNum(Math.round((Date.now()-micT0)/1000)) + ' ثانية'); }, 400);
    micSetState('بيسجّل… ٠ ثانية');
    micButtons();
  }).catch(function(){ micSetState('الميكروفون مش متاح. لازم تسمح للمتصفح بالميكروفون.'); micButtons(); });
}
function micStop(){ try{ if(micRec && micRec.state !== 'inactive') micRec.stop(); }catch(e){} }
function micPlay(){
  if(!micUrl) return;
  try{ var a = new Audio(micUrl); a.play(); }catch(e){}
}
function micShare(){
  if(!micBlob) return;
  try{
    var f = new File([micBlob], 'تسجيل-روضتي.webm', {type: micBlob.type || 'audio/webm'});
    if(navigator.canShare && navigator.canShare({files:[f]})){
      navigator.share({files:[f], title:'تسجيل صوت الطفل'}).catch(function(){});
      micSetState('لو المشاركة اتلغت، التسجيل لسه على الجهاز.');
      return;
    }
    var a = document.createElement('a');
    a.href = micUrl; a.download = 'تسجيل-روضتي.webm';
    document.body.appendChild(a); a.click(); a.remove();
    micSetState('اتحفظ على الجهاز. مفيش حاجة اتبعتت لأي مكان.');
  }catch(e){ micSetState('المشاركة مش متاحة هنا. التسجيل لسه على الجهاز.'); }
}
function micDelete(){
  try{ if(micUrl) URL.revokeObjectURL(micUrl); }catch(e){}
  micBlob = null; micUrl = null; micChunks = [];
  micSetState('اتمسح. مفيش تسجيل محفوظ.');
  micButtons();
}

/* ===== share summary (never automatic) ===== */
function summaryText(){
  var ar = itemsDone('ar'), mt = itemsDone('math'), en = itemsDone('en');
  var lines = [];
  lines.push('رَوْضَتي — ملخص تقدّم' + (state.name ? ' · ' + state.name : ''));
  lines.push('حروف عربية: ' + arNum(ar) + ' من ' + arNum(SUBJECTS.ar.items.length));
  lines.push('أرقام: ' + arNum(mt) + ' من ' + arNum(SUBJECTS.math.items.length));
  lines.push('حروف إنجليزي: ' + arNum(en) + ' من ' + arNum(SUBJECTS.en.items.length));
  lines.push('كلمات صح: ' + arNum(state.words) + ' · مواقف: ' + arNum(state.sit) + ' · جُمل: ' + arNum(state.sent));
  lines.push('أحسن نتيجة في اللعبة: ' + arNum(state.gameBest));
  lines.push('نجوم: ' + arNum(totalStars()) + ' · أيام لعب: ' + arNum(Math.max(1, state.days.length)));
  lines.push('(ملخص من تطبيق روضتي على الجهاز. مفيش بيانات مرفوعة.)');
  return lines.join('\n');
}
function sumShare(){
  var t = summaryText();
  try{
    if(navigator.share){ navigator.share({text:t, title:'ملخص تقدّم روضتي'}).catch(function(){}); return; }
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(t).then(function(){ toast('الملخص اتنسخ'); }, function(){ toast('مش قادر أنسخ هنا'); });
      return;
    }
    toast('المشاركة مش متاحة هنا');
  }catch(e){ toast('المشاركة مش متاحة هنا'); }
}

/* ===== wire ===== */
function initParentExtras(){
  wsFill();
  if($('wsMake')) $('wsMake').onclick = wsDraw;
  if($('wsSave')) $('wsSave').onclick = wsSave;
  if($('wsPrint')) $('wsPrint').onclick = wsPrint;
  if($('micUnlock')) $('micUnlock').onclick = micUnlock;
  if($('micAns')) $('micAns').addEventListener('keydown', function(e){ if(e.key === 'Enter') micUnlock(); });
  if($('micRec')) $('micRec').onclick = micStart;
  if($('micStop')) $('micStop').onclick = micStop;
  if($('micPlay')) $('micPlay').onclick = micPlay;
  if($('micShare')) $('micShare').onclick = micShare;
  if($('micDel')) $('micDel').onclick = micDelete;
  if($('sumShare')) $('sumShare').onclick = sumShare;
  micNewQ(); micButtons();
  // lock again every time the parent screen opens, so a child cannot reuse an open mic
  var pv = window.show;
  if(typeof pv === 'function' && !window.__micWrapped){
    window.__micWrapped = true;
    window.show = function(id, push){
      var out = pv.apply(this, arguments);
      if(id === 'parent'){
        micUnlocked = false;
        if($('micLock')) $('micLock').style.display = '';
        if($('micBox')) $('micBox').style.display = 'none';
        micNewQ();
      }
      return out;
    };
  }
}
if(document.readyState === 'loading'){ document.addEventListener('DOMContentLoaded', function(){ try{ initParentExtras(); }catch(e){} }); } else { setTimeout(function(){ try{ initParentExtras(); }catch(e){} }, 0); }

/* ===== offline download: everything is saved on the device once, in the background ===== */
var kgOff = {state:'idle', done:0, total:0, fails:0, running:false, bar:null};
window.kgOff = kgOff;
var KG_SHELL = ['./', 'index.html', 'data.js', 'data2.js', '50_drawings.js', 'app.js', 'manifest.webmanifest', 'icon.svg'];
function kgOffUrls(){
  var base = location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '');
  return (window.LAZY_PACKS || []).map(function(f){ return {f:f, url: base + f + '?p=' + (window.PACK_HASH || '')}; });
}
function kgOffUI(){
  if(kgOff.bar) return kgOff.bar;
  var home = document.getElementById('s-home'); if(!home) return null;
  var card = document.createElement('div');
  card.id = 'offCard';
  card.style.cssText = 'margin:0 0 12px;padding:10px 12px;border-radius:14px;background:#e7f5ff;display:none';
  card.innerHTML = '<div id="offTxt" style="font-weight:800;font-size:14px"></div>' +
    '<div style="height:10px;border-radius:6px;background:#fff;margin-top:6px;overflow:hidden"><div id="offBar" style="height:100%;width:0;background:#1c7ed6;transition:width .4s"></div></div>';
  var mc = document.getElementById('missionCard');
  if(mc && mc.parentNode) mc.parentNode.insertBefore(card, mc); else home.appendChild(card);
  kgOff.bar = card;
  return card;
}
function kgOffPaint(){
  var c = kgOffUI(); if(!c) return;
  var t = document.getElementById('offTxt'), b = document.getElementById('offBar');
  if(kgOff.state === 'done'){
    t.textContent = '✅ جاهز! اللعبة بتشتغل من غير نت دلوقتي';
    b.style.width = '100%';
    c.style.display = '';
    setTimeout(function(){ c.style.display = 'none'; }, 6000);
  } else if(kgOff.state === 'running' || kgOff.state === 'paused'){
    t.textContent = (kgOff.state === 'paused' ? '⏸ هنكمّل لما النت يرجع · ' : '📥 بنجهّز اللعبة تشتغل من غير نت · ') + arNum(kgOff.done) + ' من ' + arNum(kgOff.total);
    b.style.width = Math.round(100 * kgOff.done / Math.max(1, kgOff.total)) + '%';
    c.style.display = '';
  }
}
async function kgOffRun(){
  if(kgOff.running) return;
  if(!window.caches || !window.fetch){ return; }
  kgOff.running = true;
  try{
    try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist(); }catch(e){}
    var media = await caches.open('kg-media');
    var shell = await caches.open('kg-' + APP_VERSION);
    var list = kgOffUrls();
    kgOff.total = list.length + KG_SHELL.length;
    // what is already saved counts (this is what makes it resumable)
    var need = [];
    kgOff.done = 0;
    for(var i = 0; i < list.length; i++){
      var h = await media.match(list[i].url);
      if(h) kgOff.done++; else need.push({kind:'pack', url:list[i].url});
    }
    for(var j = 0; j < KG_SHELL.length; j++){
      var hs = await shell.match(KG_SHELL[j], {ignoreSearch:true});
      if(hs) kgOff.done++; else need.push({kind:'shell', url:KG_SHELL[j]});
    }
    if(!need.length){ kgOff.state = 'done'; kgOff.running = false; try{ localStorage.setItem('kg_off_' + APP_VERSION, '1'); }catch(e){} kgOffPaint(); return; }
    kgOff.state = 'running'; kgOffPaint();
    var idx = 0, active = 0, fails = 0;
    await new Promise(function(resolve){
      function pump(){
        if(!navigator.onLine){ kgOff.state = 'paused'; kgOffPaint(); if(active === 0) resolve(); else setTimeout(pump, 700); return; }
        if(window.__kgBusy > 0 || (Date.now() - (window.__kgBusyAt || 0)) < 3000){ setTimeout(pump, 500); return; }
        while(active < 2 && idx < need.length){
          (function(it){
            active++;
            fetch(it.url, it.kind === 'shell' ? {cache:'reload'} : undefined).then(function(res){
              if(!res || !res.ok) throw new Error('bad');
              return (it.kind === 'pack' ? media : shell).put(it.url, res.clone()).then(function(){ return res.arrayBuffer(); });
            }).then(function(){ if(kgOff.done < kgOff.total) kgOff.done++; kgOffPaint(); }, function(){ fails++; })
              .then(function(){ active--; setTimeout(pump, 80); });
          })(need[idx++]);
        }
        if(active === 0 && idx >= need.length) resolve();
      }
      pump();
    });
    kgOff.fails = fails;
    if(kgOff.state === 'paused'){ kgOff.running = false; return; }
    if(fails === 0){ kgOff.state = 'done'; try{ localStorage.setItem('kg_off_' + APP_VERSION, '1'); }catch(e){} }
    else { kgOff.state = 'paused'; setTimeout(function(){ kgOff.running = false; kgOffRun(); }, 20000); kgOffPaint(); return; }
    kgOffPaint();
  }catch(e){ kgOff.state = 'paused'; }
  kgOff.running = false;
}
var KG_OFF_MB = 21;
function kgOffNet(){
  try{ var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection; if(c){ if(c.saveData) return 'save'; if(c.type === 'cellular') return 'cell'; if(c.type === 'wifi' || c.type === 'ethernet') return 'wifi'; if(/2g|3g/.test(c.effectiveType || '')) return 'cell'; } }catch(e){}
  return '';
}
function kgOffAsk(){
  var c = kgOffUI(); if(!c) return;
  var t = document.getElementById('offTxt'), b = document.getElementById('offBar');
  var net = kgOffNet();
  t.innerHTML = '📥 تحب تحمّل اللعبة عشان تشتغل من غير نت؟<br><span style="font-weight:700">حجم التحميل حوالي ' + arNum(KG_OFF_MB) + ' ميجا، مرة واحدة بس.' +
    (net === 'wifi' ? ' إنت على واي فاي 👍' : ' يفضّل تكون على واي فاي.') + (net === 'cell' || net === 'save' ? ' <b style="color:#c92a2a">⚠️ باين إنك على بيانات الموبايل.</b>' : '') + '</span>';
  b.parentNode.style.display = 'none';
  var old = document.getElementById('offBtns'); if(old) old.remove();
  var row = document.createElement('div'); row.id = 'offBtns'; row.style.cssText = 'display:flex;gap:8px;margin-top:8px';
  var yes = document.createElement('button'); yes.className = 'btn teal sm'; yes.textContent = 'حمّل (' + arNum(KG_OFF_MB) + ' ميجا)'; yes.style.cssText = 'flex:1;margin:0';
  var no = document.createElement('button'); no.className = 'btn ghost sm'; no.textContent = 'مش دلوقتي'; no.style.cssText = 'flex:1;margin:0';
  yes.onclick = function(){ try{ localStorage.setItem('kg_off_ok', '1'); }catch(e){} try{ window.kgLazyStart && window.kgLazyStart(); }catch(e){} row.remove(); b.parentNode.style.display = ''; kgOffRun(); };
  no.onclick = function(){ try{ localStorage.setItem('kg_off_later', String(Date.now())); }catch(e){} row.remove(); c.style.display = 'none'; };
  row.appendChild(yes); row.appendChild(no); c.appendChild(row); c.style.display = '';
}
function kgOffStart(){
  // nothing downloads in the background until the parent says yes (size shown first); an earlier yes is remembered
  var okBefore = false, later = 0;
  try{ okBefore = localStorage.getItem('kg_off_ok') === '1' || localStorage.getItem('kg_off_' + APP_VERSION) === '1'; later = +(localStorage.getItem('kg_off_later') || 0); }catch(e){}
  var go = function(){ setTimeout(function(){ try{ if(okBefore) kgOffRun(); else if(Date.now() - later > 3 * 86400000) kgOffAsk(); }catch(e){} }, 4000); };
  var h = document.getElementById('s-home');
  if(h && h.classList.contains('active')){ go(); return; }
  var mo = new MutationObserver(function(){
    var h2 = document.getElementById('s-home');
    if(h2 && h2.classList.contains('active')){ mo.disconnect(); go(); }
  });
  mo.observe(document.body, {subtree:true, attributes:true, attributeFilter:['class']});
}
window.addEventListener('online', function(){ if(!kgOff.running && kgOff.state !== 'done' && kgOff.state !== 'idle'){ kgOffRun(); } });
if(window.caches) kgOffStart();

/* ---------- sound test on the parent page ---------- */
var KG_TEST_MP3 = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjEyLjEwMwAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAAGgAACKwAHR0dJycnJzAwMDA5OTk5QkJCQktLS0tUVFRdXV1dZmZmZm9vb294eHh4gYGBgYqKipOTk5OcnJycpaWlpa6urq63t7e3wMDAwMnJydLS0tLb29vb5OTk5O3t7e329vb2////AAAAAExhdmM2Mi4yOAAAAAAAAAAAAAAAACQD/AAAAAAAAAis8uSLUgAAAAAAAAAAAAAAAAD/8zDEAAyohiAMekYgCYC+IWaQKg+pwoYtEKm4GBi+RBFPQ0TQAAeGIg+D4EBAT4Pg+DjhANeop/94Y//Lv5dSAIwCAA2iBKMHPBgYXRL/8zLEDg/SUigVVCgAgxCVLWWpZyxywWipwC4VAExg2FeG/+GYaPw6MG438bxw7xo8d///hn/wr/r+Ox6fwqrzBzyAD/B+T/GPFvGY/A3h//MwxBAQ4jasAYeYABhr/y6OeRMPk/d8XIHyAcxht5J//6KROEmQAcAlP//8Zs3PlAqG5ggYf///5ACcN///+XqkPC3oODKRBcFHhJaC//MyxA0RoUrsAYJ4AOQr2YkFbj5K+li1hapSLetomYGp+5q5jf5lZ4clHaRc8zUpbOpdV1q2osS1d6hgUtxAFUZ/t/KnPrqKvPEsCNAAJv/zMMQIEDD+8lfPUAK+PUXQMBjpVSnESZ3FhHeqSZNTEqlmmO3CYEZfKALj93IglBZ7Geac3ItZpJUtlGI6gsYO/+nckH6RHHEIDgDSwP/zMMQIECDm2kxTzDgkJTP+VaGnI98FYcX87UbxB1HfwmJb/5pABoRANZCIYiYWnZEJJIX0hIJwN+MSJTR8XCQz7mezaPrZ7Ox1utzAAf/zMsQIEHDzFl4LxhoR9rYUbb7oqgHoWiL/gYJ9335YiD0nVTOUMLAELZ0iHx0EIqsoGLHA0NQElq0jmmCJlfui/2LIB8g6ECkgQQsA9V7/8zDECA5Q2uI0A9AULssfdMtQ73+66lN0nDh+NAFCU/9ilv4aYr5VHudiQemgbA6gr/WHyRr6FWI6EAkLgGoFE1uzWSgAHoQjINUl+Fz/8zDEDw447urWU8Zsk4BMCgZ/XDewTb9YBU/2DJT8qp/Plc+qQoEACIm/WA4oFSH7P82YQLPRgDdkAMJjzuJpPlGMMubjQOsLIin81dj/8zLEFw5I3tYqDgo0yzmT4fQ0zeYx/UxlfegAipWJRN+yoOkgcWgi6p6O05cUDaoEoCACzpLRheAEpg4L3ZsqAD51K5UNlTX+BGMbqAsZ//MwxB8NqMqwTqLEUOqAQY4ND4ddhrrdntZ3/50OyoiP//qgzQCq2Hd1gfdpL4IgAaDAy3/z7qUqwcli3Hf5n9G9B0DQTVGrKGtU7OV6//MyxCkOofKltAaOEHVW/P2////893q7nyCN3/7JBQLv/7ZePqhBF+TzPTN07OQzKwIxyaSyp0DhCNO8785zgIMh8bw+P+5Cc7sx8hCM7//zMMQwDjlq3bhqylWc50AQCJ/MHgbcsAQwXuLRvyYHYOI284Tg7vnMv2B/0FIZ3HGBk2ZmCP//r+4Iv+GdRMD5fJQGcizLuSsNotvLxf/zMMQ4CelizAAERBni4dV+QTb7uY2c6Lqc6FQyEYJoVuH92x4dD4IkDH2+qfHogGeUiulJ1S0IFyCgA9xSACILdnjwLuaibRgKDLnsAP/zMsRRDnDuyKSKylAHS3/+Zn901b/BRaHexYVBoKBlx4d/xG479f7DSmzv/8mqAhID1AlBq09vCcznqCQqa/mKxoNS5hA+f+8tXjLYdN3/8zDEWQ4I0s4GiwxgImlihVw5V3ppWYQIxiUfvljKbP/Vzg8CnjBEbR/AVQEAtYlLk1DReL7GZahc6QVWgHfurwwfrl9QCZ7u5F/+5C7/8zDEYQ3AxsVEgkxQcgc9D9QIh1BZrP21gqE1EnP3RgGHq17XasdjZeoBrBHOBuwR6H1Lx1EAYU0+TBKDEaf3hsktmkRBimlNI8MNGvb/8zLEaxGQ1roii9I0Z49e/v53r2aZESvQcD/lOYqUIrV8F/jR4DAhwL/e+963TutWS/0/6VgsBwUDV1P/ciYrVXrgRa4CPknkJAUJSvjv//MwxGYT+lqt4pPEXFYhTNLKhz39Dz4MppePJ5vI/k8sioQ5VSqZoAcNpWU/GhWWLS//5WUlpQqVKB0blSn//lpXL//6qgFKmQUQEoKi//MwxFcTwdap6MPOXPEu/Zq9qOJXejDbfhzTd+eRLhDh6tM1VAYIBEuGNETpRYLKMANn6jTgWYUJfdUtP/+xOZVGsRADgSIJxsu0s/OH//MyxEkO4MayLAPGGKVSTl8TWenjMZRrKqcWpPwawRL0VD1syHZNpnNt/13KY1TBgmtx11nbb//+TQkIA/qJEEU5TP1Sxqudgp4GOEkMgf/zMMRPDnFqlAKSRHgerLd8FLOFBpgYg1JvTSrurN/TertuFjyS3eYWpkJqNqEKnoHqBgQEPI8Kg1lIc+5vk5EJnpbVVWFhJWp/2RpaLf/zMsRWDllajUR4ykwgaHcYRNbf9u9VSyB0Sn/tNLBsqt3cxxLKjGrDVYSuQ5nLadMz6f/1evaqUtrt6wq2L/a1cbexbWy9uwsum45kKYX/8zDEXg4Y+njSSNbkWCuiYsiHIczbr/CfbCgIC35S//9jknIkdBUQYBAIKeadH/9jiOZUFoiCoKoQt4dhKyrAcsqX/7LJkatZbHKpONP/8zDEZhQplkwAeI1ghQkUBmHmA4Gf4qLCxp/6AqKigsaHiosSAoqKCwtVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/8zLEVgyI0YTKCMw8VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV';
function kgBeepWav(){
  var sr = 8000, n = 2400, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  function s(o, t){ for(var i=0;i<t.length;i++) v.setUint8(o+i, t.charCodeAt(i)); }
  s(0,'RIFF'); v.setUint32(4, 36 + n*2, true); s(8,'WAVE'); s(12,'fmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
  v.setUint32(24,sr,true); v.setUint32(28,sr*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true); s(36,'data'); v.setUint32(40,n*2,true);
  for(var i=0;i<n;i++){ v.setInt16(44+i*2, Math.round(Math.sin(i*2*Math.PI*660/sr) * 9000), true); }
  var bin = ''; var u = new Uint8Array(buf); for(var j=0;j<u.length;j++) bin += String.fromCharCode(u[j]);
  return 'data:audio/wav;base64,' + btoa(bin);
}
function kgPlayTest(src, label, out){
  return new Promise(function(res){
    var a = new Audio(), done = false, t0 = Date.now();
    function fin(m){ if(done) return; done = true; out.push(label + ': ' + m); res(); }
    a.onended = function(){ fin('تمام، اشتغل (' + (Date.now()-t0) + 'ms, مدة ' + (a.duration||0).toFixed(2) + 's)'); };
    a.onerror = function(){ fin('خطأ تشغيل كود ' + (a.error && a.error.code) + ' ' + ((a.error && a.error.message)||'')); };
    a.src = src;
    var p; try{ p = a.play(); }catch(e){ fin('استثناء ' + e.name + ': ' + e.message); return; }
    if(p && p.then) p.then(function(){ setTimeout(function(){ fin('بدأ التشغيل (play ok) ولسه ماخلصش: paused=' + a.paused + ' t=' + a.currentTime.toFixed(2)); }, 1500); }, function(e){ fin('play() اترفض: ' + e.name + ' - ' + e.message); });
    setTimeout(function(){ fin('انتهت المهلة بدون نتيجة'); }, 4000);
  });
}
async function kgSoundTest(){
  var out = [], box = document.getElementById('pSoundOut');
  function show(){ if(box) box.textContent = out.join('\n'); }
  out.push('--- فحص الصوت ---'); show();
  var t = new Audio(); var fm = {};
  ['audio/mpeg','audio/wav','audio/ogg; codecs=opus','audio/mp4; codecs="mp4a.40.2"','audio/aac'].forEach(function(m){ fm[m] = t.canPlayType(m) || 'لأ'; });
  out.push('الصيغ: ' + Object.keys(fm).map(function(k){ return k + '=' + fm[k]; }).join(' | '));
  try{ var C = window.AudioContext || window.webkitAudioContext; if(C){ var c = new C(); out.push('AudioContext قبل: ' + c.state); try{ await c.resume(); }catch(e){} out.push('AudioContext بعد: ' + c.state); try{ c.close(); }catch(e){} } else out.push('AudioContext: مش موجود'); }catch(e){ out.push('AudioContext خطأ: ' + e.message); }
  show();
  await kgPlayTest(kgBeepWav(), 'نغمة WAV داخلية', out); show();
  await kgPlayTest(KG_TEST_MP3, 'كلمة MP3 داخلية', out); show();
  try{
    var base = location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '');
    var u = base + 'audio1.js?p=' + (window.PACK_HASH || '');
    var t1 = Date.now(), r = await fetch(u), tx = await r.text();
    out.push('تحميل حزمة الصوت: حالة ' + r.status + ' حجم ' + tx.length + ' بايت في ' + (Date.now()-t1) + 'ms');
  }catch(e){ out.push('تحميل حزمة الصوت فشل: ' + e.message); }
  show();
  try{
    var n = Object.keys(window.AUDIO || {}).length; out.push('كلمات صوتية محمّلة في الذاكرة: ' + n);
    var k0 = Object.keys(window.AUDIO || {})[0];
    if(k0){
      await kgPlayTest(window.AUDIO[k0], 'أول كلمة من الحزم (' + k0 + ')', out); show();
      try{
        var Cx = window.AudioContext || window.webkitAudioContext; var cx = new Cx();
        var ab = await (await fetch(window.AUDIO[k0])).arrayBuffer();
        var dec = await new Promise(function(ok, no){ var pr = cx.decodeAudioData(ab, ok, no); if(pr && pr.catch) pr.catch(no); });
        out.push('فك الترميز (decode): تمام، ' + dec.duration.toFixed(2) + 's'); try{ cx.close(); }catch(e){}
      }catch(e){ out.push('فك الترميز (decode) فشل: ' + (e && (e.message || e.name) || e)); }
    }
  }catch(e){ out.push('خطأ: ' + e.message); }
  try{ out.push('أصوات الجهاز (TTS): ' + (window.speechSynthesis ? speechSynthesis.getVoices().length : 'مش مدعوم') + ' | عربي: ' + (window.speechSynthesis ? speechSynthesis.getVoices().filter(function(v){return /^ar/i.test(v.lang)}).length : 0)); }catch(e){}
  var au = window.__aud || {}; out.push('تشغيلات التطبيق: ' + (au.plays||0) + ' | رفض/خطأ: ' + (au.errs||0) + ' | آخر خطأ: ' + (au.last || 'مفيش') + (au.unlockErr ? ' | فتح الصوت: ' + au.unlockErr : ''));
  out.push('الصوت شغّال في التطبيق: ' + (state.sound ? 'أيوه' : 'لأ (مقفول)'));
  show();
}
window.kgSoundTest = kgSoundTest;
(function(){
  function addBtn(){
    var d = document.getElementById('pDiag'); if(!d || document.getElementById('btnSoundTest')) return;
    var b = document.createElement('button'); b.className = 'btn blue sm'; b.id = 'btnSoundTest'; b.textContent = '🔊 جرّب الصوت'; b.style.marginTop = '8px';
    b.onclick = function(){ kgSoundTest(); };
    var pre = document.createElement('pre'); pre.id = 'pSoundOut'; pre.style.cssText = 'white-space:pre-wrap;direction:rtl;text-align:right;font-size:12px;color:#555;background:#fff;border-radius:10px;padding:8px;margin-top:8px';
    d.parentNode.insertBefore(b, d.nextSibling); d.parentNode.insertBefore(pre, b.nextSibling);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();
})();


/* ---------- coloring characters (3D-style pictures, lazy per category) ---------- */
(function(){
  var CH = {meta:false, loading:false, cat:null, key:null, orig:null, undo:[], color:'#e03131', tool:'fill', drawing:false, last:null, bundles:{}, built:false};
  var cv, px;
  function msg(t){ var m = $('chMsg'); if(m) m.textContent = t || ''; }
  function loadScript(src, ok, bad){
    var s = document.createElement('script'); s.src = src + '?v=54'; s.onload = ok; s.onerror = bad || function(){}; document.head.appendChild(s);
  }
  function hex(c){ return [parseInt(c.substr(1,2),16), parseInt(c.substr(3,2),16), parseInt(c.substr(5,2),16)]; }
  function catById(id){ for(var i=0;i<KGMETA.length;i++) if(KGMETA[i].id === id) return KGMETA[i]; return KGMETA[0]; }
  function catOf(k){ for(var i=0;i<KGMETA.length;i++) for(var j=0;j<KGMETA[i].items.length;j++) if(KGMETA[i].items[j].k === k) return KGMETA[i].id; return KGMETA[0].id; }
  function build(){
    CH.built = true;
    cv = $('chCv'); px = cv.getContext('2d', {willReadFrequently:true});
    var cats = $('chCats'); cats.innerHTML = '';
    KGMETA.forEach(function(c){
      var b = el('button', ''); b.textContent = c.name; b.setAttribute('data-c', c.id);
      b.onclick = function(){ showCat(c.id, false); };
      cats.appendChild(b);
    });
    var p = $('chPal'); p.innerHTML = '';
    PALETTE.forEach(function(h){
      var b = el('button', 'pal' + (h === CH.color ? ' on' : '')); b.style.background = h;
      b.onclick = function(){ CH.color = h; var all = p.querySelectorAll('.pal'); for(var i=0;i<all.length;i++) all[i].classList.remove('on'); b.classList.add('on'); tone(700,.08,'sine',.08,0); };
      p.appendChild(b);
    });
    function setTool(t){ CH.tool = t; $('chTFill').classList.toggle('on', t === 'fill'); $('chTBrush').classList.toggle('on', t === 'brush'); }
    $('chTFill').onclick = function(){ setTool('fill'); };
    $('chTBrush').onclick = function(){ setTool('brush'); };
    $('chUndo').onclick = function(){ var s = CH.undo.pop(); if(s) px.putImageData(s, 0, 0); };
    $('chReset').onclick = function(){ if(CH.key) loadChar(CH.key, CH.cat); };
    $('chSave').onclick = function(){
      try{
        cv.toBlob(function(b){ var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'rawdaty-character.png'; document.body.appendChild(a); a.click(); a.remove(); toast('الصورة اتحفظت 🎨'); }, 'image/png');
      }catch(e){ toast('لو التحميل مشتغلش، دوس مطوّل على الصورة واحفظها'); }
    };
    function pos(e){ var r = cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*cv.width/r.width, y:(e.clientY-r.top)*cv.height/r.height}; }
    function snap(){ CH.undo.push(px.getImageData(0,0,cv.width,cv.height)); if(CH.undo.length > 8) CH.undo.shift(); }
    cv.addEventListener('pointerdown', function(e){
      if(!CH.orig) return; e.preventDefault(); var p = pos(e); snap();
      if(CH.tool === 'fill'){ flood(Math.round(p.x), Math.round(p.y), CH.color); tone(520+Math.random()*180,.09,'sine',.07,0); return; }
      CH.drawing = true; CH.last = p; try{ cv.setPointerCapture(e.pointerId); }catch(x){}
      px.fillStyle = CH.color; px.beginPath(); px.arc(p.x, p.y, 8, 0, 7); px.fill();
    });
    cv.addEventListener('pointermove', function(e){
      if(!CH.drawing) return; e.preventDefault(); var p = pos(e);
      px.strokeStyle = CH.color; px.lineWidth = 16; px.lineCap = 'round'; px.beginPath(); px.moveTo(CH.last.x, CH.last.y); px.lineTo(p.x, p.y); px.stroke(); CH.last = p;
    });
    ['pointerup','pointercancel'].forEach(function(n){ cv.addEventListener(n, function(){ CH.drawing = false; }); });
  }
  function flood(sx, sy, col){
    var w = cv.width, h = cv.height; if(sx < 0 || sy < 0 || sx >= w || sy >= h) return;
    var src = CH.orig.data, id = px.getImageData(0,0,w,h), d = id.data, f = hex(col);
    var n = w*h, i0 = (sy*w+sx)*4;
    function Y(p){ return src[p]*.3 + src[p+1]*.59 + src[p+2]*.11; }
    var sY = Y(i0), sU = src[i0+2]-sY, sV = src[i0]-sY;
    // distance to the seed (chroma matters most, shading is allowed to vary a lot)
    var LL = sY > 238 ? 16 : 85;
    function dSeed(p){ var y = Y(p), a = y - sY, u = src[p+2]-y-sU, v = src[p]-y-sV; if(a > LL || a < -LL) return 1e9; return .06*a*a + u*u + v*v; }
    // step between two neighbours (follows smooth shading, stops at real edges)
    function dStep(p, q){ var a = Y(p)-Y(q), u = (src[p+2]-Y(p))-(src[q+2]-Y(q)), v = (src[p]-Y(p))-(src[q]-Y(q)); return .5*a*a + 2*(u*u + v*v); }
    var TS = 46*46, TN = 11*11;
    var mark = new Uint8Array(n), q = new Int32Array(n), qh = 0, qt = 0;
    mark[sy*w+sx] = 1; q[qt++] = sy*w+sx;
    while(qh < qt){
      var i = q[qh++], x = i % w, y = (i - x) / w, p = i*4;
      for(var k = 0; k < 4; k++){
        var nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if(nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        var j = ny*w + nx; if(mark[j]) continue;
        var pj = j*4;
        if(dSeed(pj) <= TS && dStep(p, pj) <= TN){ mark[j] = 1; q[qt++] = j; }
      }
    }
    // close tiny holes: an unmarked pixel with 3+ marked neighbours belongs to the region
    for(var hp = 0; hp < 2; hp++){
      var add = [];
      for(var yy = 1; yy < h-1; yy++) for(var xx = 1; xx < w-1; xx++){
        var ii = yy*w + xx; if(mark[ii]) continue;
        var c4 = (mark[ii+1]?1:0) + (mark[ii-1]?1:0) + (mark[ii+w]?1:0) + (mark[ii-w]?1:0);
        if(c4 >= 3) add.push(ii);
      }
      for(var ai = 0; ai < add.length; ai++){ mark[add[ai]] = 1; q[qt++] = add[ai]; }
    }
    // reach into the soft edge pixels around the region so no light specks are left behind
    var cnt = qt;
    for(var pass = 0; pass < 2; pass++){
      var e = qt, start = (pass === 0 ? 0 : cnt);
      for(var a2 = start; a2 < e; a2++){
        var i2 = q[a2], x2 = i2 % w, y2 = (i2 - x2) / w;
        for(var k2 = 0; k2 < 4; k2++){
          var mx = x2 + (k2 === 0 ? 1 : k2 === 1 ? -1 : 0), my = y2 + (k2 === 2 ? 1 : k2 === 3 ? -1 : 0);
          if(mx < 0 || my < 0 || mx >= w || my >= h) continue;
          var j2 = my*w + mx; if(mark[j2]) continue;
          if(dSeed(j2*4) <= TS*3.2){ mark[j2] = 2; q[qt++] = j2; }
        }
      }
      cnt = qt;
    }
    // mean brightness of the region = the "true color" level
    var sum = 0, m = 0;
    for(var t = 0; t < qt; t++){ if(mark[q[t]] === 1){ sum += Y(q[t]*4); m++; } }
    var mean = m ? sum/m : sY; if(mean < 40) mean = 40;
    for(var t2 = 0; t2 < qt; t2++){
      var pp = q[t2]*4, r = Y(pp)/mean; if(r < .55) r = .55; if(r > 1.7) r = 1.7;
      for(var c = 0; c < 3; c++){
        var base = f[c], v = r <= 1 ? base*(0.35 + 0.65*r) : base + (255-base)*(r-1)*.55;
        if(mark[q[t2]] === 2){ v = v*.8 + d[pp+c]*.2; }
        d[pp+c] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
      d[pp+3] = 255;
    }
    px.putImageData(id, 0, 0);
  }
  function showCat(cid, first){
    CH.cat = cid;
    var bs = $('chCats').children; for(var i=0;i<bs.length;i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-c') === cid);
    var g = $('chGrid'); g.innerHTML = '';
    var c = catById(cid);
    c.items.forEach(function(it){
      var b = el('button', 'pickbtn'); b.id = 'chp_' + it.k;
      b.innerHTML = '<img alt="" src="' + KGTHUMBS[it.k] + '"><span>' + it.n + '</span>';
      b.onclick = function(){ loadChar(it.k, cid); tone(700,.08,'sine',.08,0); };
      g.appendChild(b);
    });
    if(first) loadChar(c.items[0].k, cid);
  }
  function loadChar(k, cid){
    cid = cid || catOf(k);
    if(CH.cat !== cid) showCat(cid, false);
    CH.key = k; CH.undo = [];
    var g = $('chGrid').children; for(var i=0;i<g.length;i++) g[i].classList.toggle('on', g[i].id === 'chp_' + k);
    function draw(){
      if(CH.key !== k) return;
      var im = new Image();
      im.onload = function(){
        cv.width = im.width; cv.height = im.height;
        var t = document.createElement('canvas'); t.width = im.width; t.height = im.height;
        var tx = t.getContext('2d'); try{ tx.filter = 'blur(1.6px)'; }catch(e){} tx.drawImage(im, 0, 0);
        CH.orig = tx.getImageData(0, 0, t.width, t.height);
        px.drawImage(im, 0, 0);
        var id = px.getImageData(0, 0, cv.width, cv.height), d = id.data;
        for(var i = 0; i < d.length; i += 4){ var l = d[i]*.3 + d[i+1]*.59 + d[i+2]*.11; var v = Math.min(255, 235 - (255-l)*.55); d[i] = d[i+1] = d[i+2] = v; }
        px.putImageData(id, 0, 0);
      };
      im.src = KGCHARS[k];
    }
    if(CH.bundles[cid]) return draw();
    msg('بنحمّل الشخصيات…');
    loadScript('chars/cat_' + cid + '.js', function(){ CH.bundles[cid] = true; msg(''); draw(); }, function(){ msg('محتاجين نت عشان نحمّل الشخصيات، جرّب تاني'); });
  }
  window.openChar = function(k){
    CH.want = k; show('chars');
    if(CH.meta){ CH.want = null; loadChar(k, catOf(k)); }
  };
  window.renderChars = function(){
    if(!CH.meta){
      if(CH.loading) return;
      CH.loading = true; msg('بنحمّل الشخصيات…');
      loadScript('chars/meta.js', function(){ CH.meta = true; CH.loading = false; msg(''); build(); if(CH.want){ var w = CH.want; CH.want = null; showCat(catOf(w), false); loadChar(w, catOf(w)); } else showCat('kids', true); },
        function(){ CH.loading = false; msg('محتاجين نت عشان نحمّل الشخصيات، جرّب تاني'); });
      return;
    }
    if(!CH.key) showCat('kids', true);
  };
})();
