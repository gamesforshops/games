/* كنوز البر الغربي — dig and discover on the west bank (three.js r147) */
(function () {
  'use strict';

  var LANG = 'ar';
  var STR = {
    ar: {
      title: 'كنوز البر الغربي',
      sub: 'احفر في مواقع البر الغربي، نظّف القطع بالفرشاة،<br>واملأ رفوف المتحف.',
      start: 'ابدأ الحفر', digs: 'حفريات', finds: 'مكتشفات', site: 'الموقع',
      sites: 'المواقع', findsBtn: 'المكتشفات', tap: 'المس الرمل لتحفر', brush: 'اسحب الفرشاة لتنظيف القطعة',
      found: 'وجدت قطعة!', cleanSub: 'نظّفها بالفرشاة: اسحب إصبعك على القطعة حتى يزول التراب.',
      keep: 'أضف إلى المتحف', sitesTitle: 'مواقع الحفر', sitesSub: 'ثلاثة مواقع في البر الغربي، تُفتح بالترتيب.',
      findsTitle: 'المكتشفات', findsSub: 'كل قطعة وجدتها في البر الغربي.', back: 'رجوع',
      locked: 'مقفل', now: 'الموقع الحالي', done: 'مكتمل',
      siteDone: 'أنهيت الموقع!', nextSite: 'الموقع التالي', noDigs: 'نفدت الحفريات',
      noDigsSub: 'لم تجد كل القطع في هذا الموقع. جرّب مرة أخرى أو انتقل لموقع آخر.',
      again: 'حاول مرة أخرى', allDone: 'اكتملت المجموعة!', allSub: 'خمس عشرة قطعة من البر الغربي في متحفك.',
      museum: 'المتحف', pieces: 'قطعة', sitesWord: 'مواقع', tag: 'كنوز البر الغربي · نسخة ١',
      unknown: 'لم تُكتشف بعد', dug: 'حفرة فارغة'
    },
    en: {
      title: 'West Bank Treasures',
      sub: 'Dig at the west bank sites, clean each piece with the brush, and fill the museum shelves.',
      start: 'Start digging', digs: 'Digs', finds: 'Finds', site: 'Site',
      sites: 'Sites', findsBtn: 'Finds', tap: 'Tap the sand to dig', brush: 'Drag the brush to clean the piece',
      found: 'You found a piece!', cleanSub: 'Clean it: drag your finger over the piece until the dirt is gone.',
      keep: 'Add to the museum', sitesTitle: 'Dig sites', sitesSub: 'Three west bank sites, unlocked in order.',
      findsTitle: 'Finds', findsSub: 'Everything you have found on the west bank.', back: 'Back',
      locked: 'locked', now: 'current site', done: 'complete',
      siteDone: 'Site complete!', nextSite: 'Next site', noDigs: 'Out of digs',
      noDigsSub: 'You did not find every piece here. Try again or move to another site.',
      again: 'Try again', allDone: 'The collection is complete!', allSub: 'Fifteen pieces from the west bank in your museum.',
      museum: 'The museum', pieces: 'pieces', sitesWord: 'sites', tag: 'West Bank Treasures · build 1',
      unknown: 'not found yet', dug: 'empty hole'
    }
  };
  var T = STR.ar;
  function num(n) {
    if (LANG !== 'ar') return String(n);
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }

  /* ---------- pieces ---------- */
  var SITES = [
    { ar: 'دير المدينة', en: 'Deir el-Medina', arS: 'قرية العمال الذين بنوا المقابر', enS: 'the village of the tomb builders' },
    { ar: 'الدير البحري', en: 'Deir el-Bahari', arS: 'معبد حتشبسوت على الجرف', enS: 'Hatshepsut temple on the cliff' },
    { ar: 'وادي الملوك', en: 'Valley of the Kings', arS: 'مقابر الفراعنة في الجبل', enS: 'the pharaohs tombs in the hills' }
  ];

  function P(o) { return o; }
  var PIECES = [
    P({ site: 0, shape: 'jar', col: 0xb4713f, ar: 'جرة فخارية', en: 'Pottery jar', arD: 'جرة من طين النيل حفظت الماء والزيت.', enD: 'A Nile-clay jar that held water and oil.',
      draw: function (x) { x.beginPath(); x.ellipse(64, 74, 30, 34, 0, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(54, 42); x.lineTo(54, 26); x.lineTo(74, 26); x.lineTo(74, 42); x.stroke(); x.beginPath(); x.moveTo(48, 22); x.lineTo(80, 22); x.stroke(); } }),
    P({ site: 0, shape: 'amulet', col: 0x3f7a52, ar: 'تميمة الجعران', en: 'Scarab amulet', arD: 'تميمة من الحجر الأخضر للحماية في العالم الآخر.', enD: 'A green-stone amulet for protection in the afterlife.',
      draw: function (x) { x.beginPath(); x.ellipse(64, 70, 22, 28, 0, 0, 6.3); x.stroke(); x.beginPath(); x.arc(64, 36, 13, Math.PI, 0); x.stroke(); x.beginPath(); x.moveTo(42, 54); x.lineTo(20, 36); x.moveTo(86, 54); x.lineTo(108, 36); x.stroke(); } }),
    P({ site: 0, shape: 'figurine', col: 0x9fc4d8, ar: 'أوشابتي', en: 'Ushabti', arD: 'تمثال صغير كان يخدم صاحبه في العالم الآخر.', enD: 'A small figure that worked for its owner in the afterlife.',
      draw: function (x) { x.beginPath(); x.arc(64, 34, 14, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(44, 112); x.lineTo(54, 52); x.lineTo(74, 52); x.lineTo(84, 112); x.stroke(); x.beginPath(); x.moveTo(50, 74); x.lineTo(78, 74); x.stroke(); } }),
    P({ site: 0, shape: 'shard', col: 0xd8c8a8, ar: 'أوستراكا', en: 'Ostracon', arD: 'شظية حجرية كان العمال يكتبون عليها حساباتهم.', enD: 'A stone shard the workmen wrote their accounts on.',
      draw: function (x) { x.beginPath(); x.moveTo(30, 20); x.lineTo(96, 28); x.lineTo(104, 96); x.lineTo(40, 108); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(46, 50); x.lineTo(86, 54); x.moveTo(44, 68); x.lineTo(88, 72); x.moveTo(46, 86); x.lineTo(76, 89); x.stroke(); } }),
    P({ site: 0, shape: 'comb', col: 0xe0d2b0, ar: 'مشط عاجي', en: 'Ivory comb', arD: 'مشط من العاج وُجد في بيوت العمال.', enD: 'An ivory comb found in the workmen houses.',
      draw: function (x) { x.beginPath(); x.rect(26, 24, 76, 30); x.stroke(); for (var i = 0; i < 7; i++) { x.beginPath(); x.moveTo(32 + i * 11, 54); x.lineTo(32 + i * 11, 104); x.stroke(); } } }),

    P({ site: 1, shape: 'statue', col: 0xc9a45a, ar: 'تمثال حتحور', en: 'Hathor statue', arD: 'ربة الحب والموسيقى، بقرنيها على رأسها.', enD: 'The goddess of love and music, with her cow horns.',
      draw: function (x) { x.beginPath(); x.arc(64, 56, 18, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(46, 44); x.quadraticCurveTo(30, 16, 50, 18); x.moveTo(82, 44); x.quadraticCurveTo(98, 16, 78, 18); x.stroke(); x.beginPath(); x.moveTo(44, 116); x.lineTo(50, 78); x.lineTo(78, 78); x.lineTo(84, 116); x.stroke(); } }),
    P({ site: 1, shape: 'disc', col: 0xd8b878, ar: 'مرآة برونزية', en: 'Bronze mirror', arD: 'مرآة مصقولة كان يستخدمها الكهنة والنساء.', enD: 'A polished mirror used by priests and women.',
      draw: function (x) { x.beginPath(); x.arc(64, 48, 28, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(64, 76); x.lineTo(64, 112); x.stroke(); x.beginPath(); x.moveTo(50, 112); x.lineTo(78, 112); x.stroke(); } }),
    P({ site: 1, shape: 'mask', col: 0xe0c070, ar: 'قناع جنائزي', en: 'Funerary mask', arD: 'قناع من الذهب كان يغطي وجه المتوفى.', enD: 'A gold mask laid over the face of the dead.',
      draw: function (x) { x.beginPath(); x.ellipse(64, 64, 26, 34, 0, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(38, 52); x.lineTo(52, 50); x.moveTo(76, 50); x.lineTo(90, 52); x.stroke(); x.beginPath(); x.moveTo(56, 78); x.lineTo(72, 78); x.stroke(); x.beginPath(); x.moveTo(38, 34); x.lineTo(34, 96); x.moveTo(90, 34); x.lineTo(94, 96); x.stroke(); } }),
    P({ site: 1, shape: 'plate', col: 0xbfae86, ar: 'خرطوش ملكي', en: 'Royal cartouche', arD: 'إطار بيضاوي يحيط باسم الملك.', enD: 'An oval frame that holds a royal name.',
      draw: function (x) { x.beginPath(); x.ellipse(64, 64, 26, 44, 0, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(48, 96); x.lineTo(80, 96); x.stroke(); x.beginPath(); x.arc(64, 44, 8, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(64, 54); x.lineTo(64, 82); x.stroke(); } }),
    P({ site: 1, shape: 'bowl', col: 0xa87850, ar: 'مبخرة', en: 'Incense burner', arD: 'كان البخور يصعد منها في طقوس المعبد.', enD: 'Incense rose from it in the temple rituals.',
      draw: function (x) { x.beginPath(); x.moveTo(28, 62); x.quadraticCurveTo(64, 104, 100, 62); x.stroke(); x.beginPath(); x.moveTo(28, 62); x.lineTo(100, 62); x.stroke(); x.beginPath(); x.moveTo(48, 94); x.lineTo(44, 112); x.moveTo(80, 94); x.lineTo(84, 112); x.stroke(); x.beginPath(); x.moveTo(58, 52); x.quadraticCurveTo(48, 34, 60, 22); x.moveTo(74, 52); x.quadraticCurveTo(84, 34, 72, 24); x.stroke(); } }),

    P({ site: 2, shape: 'sarc', col: 0xd8c48c, ar: 'تابوت حجري', en: 'Stone sarcophagus', arD: 'تابوت من الحجر الجيري نُقش بوجه صاحبه.', enD: 'A limestone coffin carved with its owner face.',
      draw: function (x) { x.beginPath(); x.moveTo(46, 14); x.lineTo(82, 14); x.lineTo(90, 44); x.lineTo(84, 112); x.lineTo(44, 112); x.lineTo(38, 44); x.closePath(); x.stroke(); x.beginPath(); x.arc(64, 40, 9, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(50, 62); x.lineTo(78, 62); x.moveTo(48, 78); x.lineTo(80, 78); x.moveTo(48, 94); x.lineTo(80, 94); x.stroke(); } }),
    P({ site: 2, shape: 'canopic', col: 0xb98a5a, ar: 'جرة كانوبية', en: 'Canopic jar', arD: 'جرة حفظت أحشاء المتوفى تحت حماية الآلهة.', enD: 'A jar that held the organs of the dead under a god protection.',
      draw: function (x) { x.beginPath(); x.ellipse(64, 84, 24, 26, 0, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(50, 60); x.lineTo(50, 46); x.lineTo(78, 46); x.lineTo(78, 60); x.stroke(); x.beginPath(); x.arc(64, 34, 12, 0, 6.3); x.stroke(); } }),
    P({ site: 2, shape: 'ring', col: 0xf0d089, ar: 'خاتم ذهبي', en: 'Gold ring', arD: 'خاتم من الذهب نُقش عليه اسم الملك.', enD: 'A gold ring engraved with the king name.',
      draw: function (x) { x.beginPath(); x.arc(64, 70, 30, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(50, 40); x.lineTo(64, 18); x.lineTo(78, 40); x.closePath(); x.stroke(); } }),
    P({ site: 2, shape: 'stele', col: 0xc2ab7c, ar: 'لوحة جنائزية', en: 'Funerary stele', arD: 'لوحة حجرية تحمل صلاة القرابين للمتوفى.', enD: 'A stone slab with the offering prayer for the dead.',
      draw: function (x) { x.beginPath(); x.moveTo(34, 112); x.lineTo(34, 44); x.quadraticCurveTo(64, 12, 94, 44); x.lineTo(94, 112); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(48, 62); x.lineTo(80, 62); x.moveTo(46, 78); x.lineTo(82, 78); x.moveTo(46, 94); x.lineTo(82, 94); x.stroke(); } }),
    P({ site: 2, shape: 'beads', col: 0x8fc4c0, ar: 'عقد فايانس', en: 'Faience necklace', arD: 'خرز أزرق من الفايانس كان يوضع على المومياء.', enD: 'Blue faience beads laid on the mummy.',
      draw: function (x) { x.beginPath(); x.arc(64, 56, 40, 0.5, Math.PI - 0.5); x.stroke(); for (var i = 0; i < 5; i++) { var a = 0.7 + i * 0.42; x.beginPath(); x.arc(64 + Math.cos(a) * 40, 56 + Math.sin(a) * 40, 7, 0, 6.3); x.fill(); } } })
  ];

  var iconURL = [];
  function renderIcon(i) {
    var c = document.createElement('canvas');
    c.width = c.height = 160;
    var x = c.getContext('2d');
    var r = 26, w = 160, h = 160;
    x.beginPath();
    x.moveTo(r, 4); x.lineTo(w - r, 4); x.quadraticCurveTo(w - 4, 4, w - 4, r);
    x.lineTo(w - 4, h - r); x.quadraticCurveTo(w - 4, h - 4, w - r, h - 4);
    x.lineTo(r, h - 4); x.quadraticCurveTo(4, h - 4, 4, h - r);
    x.lineTo(4, r); x.quadraticCurveTo(4, 4, r, 4); x.closePath();
    var g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(52,34,16,.95)'); g.addColorStop(1, 'rgba(24,15,7,.97)');
    x.fillStyle = g; x.fill();
    x.strokeStyle = 'rgba(232,196,110,.7)'; x.lineWidth = 5; x.stroke();
    x.save(); x.translate(16, 16);
    x.strokeStyle = '#ffe4a3'; x.fillStyle = '#ffe4a3';
    x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round';
    x.shadowColor = 'rgba(255,196,90,.8)'; x.shadowBlur = 8;
    PIECES[i].draw(x);
    x.restore();
    return c;
  }

  /* ---------- three ---------- */
  var renderer, scene, camera, clock;
  var cells = [], shelfSlots = [], digAnims = [];
  var W = 0, H = 0;
  var GRID = 5, CELL = 2.2, DIGS = 15;
  var S = { mode: 'menu', site: 0, unlocked: 1, digs: DIGS, found: [], cells: null, totalDigs: 0 };

  function initRenderer() {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(window.innerWidth, window.innerHeight);
    if ('outputEncoding' in renderer) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    document.getElementById('stage').appendChild(renderer.domElement);
    W = window.innerWidth; H = window.innerHeight;
  }

  function sandTex() {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = '#a9895c'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 2200; i++) {
      x.fillStyle = 'rgba(' + (160 + Math.random() * 60 | 0) + ',' + (134 + Math.random() * 48 | 0) + ',' + (92 + Math.random() * 36 | 0) + ',' + (0.06 + Math.random() * 0.2).toFixed(2) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 3 + 1, Math.random() * 3 + 1);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 6);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function makePieceMesh(shape, col) {
    var g = new THREE.Group();
    var mat = new THREE.MeshStandardMaterial({ color: col, roughness: .72, metalness: .12 });
    if (shape === 'jar') {
      var b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), mat); b.scale.set(1, 1.25, 1); b.position.y = 0.5; g.add(b);
      var n = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.3, 10), mat); n.position.y = 1.0; g.add(n);
    } else if (shape === 'amulet') {
      var a = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), mat); a.position.y = 0.5; a.scale.set(1, 1.3, .7); g.add(a);
    } else if (shape === 'figurine') {
      var f = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.95, 8), mat); f.position.y = 0.5; g.add(f);
      var h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat); h.position.y = 1.08; g.add(h);
    } else if (shape === 'shard') {
      var sh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.9), mat); sh.position.y = 0.12; sh.rotation.y = 0.4; g.add(sh);
    } else if (shape === 'comb') {
      var cm = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.4), mat); cm.position.y = 0.2; g.add(cm);
    } else if (shape === 'statue') {
      var st = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.85, 8), mat); st.position.y = 0.45; g.add(st);
      var shd = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat); shd.position.y = 1.0; g.add(shd);
    } else if (shape === 'disc') {
      var d = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 18), mat); d.position.y = 0.55; d.rotation.x = Math.PI / 2.4; g.add(d);
      var hd = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), mat); hd.position.y = 0.2; g.add(hd);
    } else if (shape === 'mask') {
      var mk = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), mat); mk.scale.set(.85, 1.15, .5); mk.position.y = 0.6; g.add(mk);
    } else if (shape === 'plate') {
      var pl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16), mat); pl.position.y = 0.5; pl.rotation.x = Math.PI / 2.2; g.add(pl);
    } else if (shape === 'bowl') {
      var bw = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.22, 0.35, 14), mat); bw.position.y = 0.35; g.add(bw);
    } else if (shape === 'sarc') {
      var sc = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 1.3), mat); sc.position.y = 0.15; g.add(sc);
      var lid = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 1.1), mat); lid.position.y = 0.3; g.add(lid);
    } else if (shape === 'canopic') {
      var cj = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.8, 12), mat); cj.position.y = 0.45; g.add(cj);
      var cl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat); cl.position.y = 0.95; g.add(cl);
    } else if (shape === 'ring') {
      var rg = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 18), mat); rg.position.y = 0.45; g.add(rg);
    } else if (shape === 'stele') {
      var sl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.1), mat); sl.position.y = 0.55; g.add(sl);
    } else {
      var bd = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 18, Math.PI * 1.2), mat); bd.position.y = 0.5; g.add(bd);
    }
    return g;
  }

  function buildWorld() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x86b0cf);
    scene.fog = new THREE.Fog(0xdccdb0, 70, 190);

    camera = new THREE.PerspectiveCamera(52, W / H, 0.1, 300);
    camera.position.set(0, 24, 30);
    camera.lookAt(0, 1.5, -1);

    scene.add(new THREE.HemisphereLight(0xdff0ff, 0x6b5533, 0.7));
    var key = new THREE.DirectionalLight(0xffe9c4, 1.1);
    key.position.set(-16, 34, 20);
    scene.add(key);
    var fill = new THREE.DirectionalLight(0xbcd8ee, 0.28);
    fill.position.set(18, 12, -16);
    scene.add(fill);

    var sandMat = new THREE.MeshStandardMaterial({ map: sandTex(), roughness: .98 });
    var stoneMat = new THREE.MeshStandardMaterial({ color: 0xb99b6a, roughness: .94 });

    var ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), sandMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    scene.add(ground);

    // pit floor + rim
    var floor = new THREE.Mesh(new THREE.BoxGeometry(GRID * CELL + 1.4, 0.2, GRID * CELL + 1.4), new THREE.MeshStandardMaterial({ color: 0x4a3a22, roughness: 1 }));
    floor.position.set(0, -1.1, 4);
    scene.add(floor);
    var rimW = GRID * CELL + 2.6;
    [[0, -rimW / 2], [0, rimW / 2]].forEach(function (p) {
      var b = new THREE.Mesh(new THREE.BoxGeometry(rimW, 0.9, 0.8), stoneMat);
      b.position.set(p[0], 0.2, 4 + p[1]);
      scene.add(b);
    });
    [[-rimW / 2, 0], [rimW / 2, 0]].forEach(function (p) {
      var b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, rimW), stoneMat);
      b.position.set(p[0], 0.2, 4 + p[1]);
      scene.add(b);
    });

    // sand cells
    for (var r = 0; r < GRID; r++) {
      for (var c = 0; c < GRID; c++) {
        var x = (c - (GRID - 1) / 2) * CELL;
        var z = 4 + (r - (GRID - 1) / 2) * CELL;
        var m = new THREE.Mesh(new THREE.BoxGeometry(CELL - 0.08, 0.8, CELL - 0.08), sandMat);
        m.position.set(x, 0.0, z);
        m.userData.cell = cells.length;
        scene.add(m);
        cells.push({ mesh: m, x: x, z: z, dug: false, piece: -1, revealed: null, phase: 0 });
      }
    }

    // museum wall + shelves behind the pit
    var wall = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 0.8), new THREE.MeshStandardMaterial({ color: 0x9c7a4c, roughness: .96 }));
    wall.position.set(0, 5.4, -14);
    scene.add(wall);
    for (var row = 0; row < 3; row++) {
      var board = new THREE.Mesh(new THREE.BoxGeometry(26, 0.5, 2.6), stoneMat);
      board.position.set(0, 1.6 + row * 3.2, -13.2);
      scene.add(board);
      for (var s = 0; s < 5; s++) {
        var sx = (s - 2) * 5;
        var pad = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.22, 14), new THREE.MeshStandardMaterial({ color: 0x7a6238, roughness: .95 }));
        pad.position.set(sx, 1.95 + row * 3.2, -13.2);
        scene.add(pad);
        shelfSlots.push({ x: sx, y: 2.05 + row * 3.2, z: -13.2, mesh: null });
      }
    }
    // column stubs for flavour
    [-13, 13].forEach(function (cx) {
      var col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 11, 12), stoneMat);
      col.position.set(cx, 5.5, -13.4);
      scene.add(col);
    });
  }

  /* ---------- state ---------- */
  function save() {
    try {
      localStorage.setItem('luxor_dig_progress', JSON.stringify({ found: S.found, unlocked: S.unlocked, site: S.site }));
    } catch (e) {}
  }
  function load() {
    try {
      var raw = localStorage.getItem('luxor_dig_progress');
      if (!raw) return;
      var o = JSON.parse(raw);
      if (o && o.found) {
        S.found = o.found;
        S.unlocked = o.unlocked || 1;
        S.site = o.site || 0;
      }
    } catch (e) {}
  }

  function siteFound(site) {
    return PIECES.filter(function (p, i) { return p.site === site && S.found.indexOf(i) >= 0; }).length;
  }

  function startSite(site) {
    S.site = site;
    S.digs = DIGS;
    S.mode = 'run';
    // clear pit
    cells.forEach(function (c) {
      c.dug = false; c.piece = -1;
      c.mesh.visible = true;
      c.mesh.position.y = 0;
      c.mesh.scale.set(1, 1, 1);
      if (c.revealed) { scene.remove(c.revealed); c.revealed = null; }
    });
    digAnims = [];
    // hide already-collected shelf pieces? keep them (museum persists)
    // hide pieces that are already found
    var pool = [];
    PIECES.forEach(function (p, i) { if (p.site === site && S.found.indexOf(i) < 0) pool.push(i); });
    // place remaining pieces in random cells
    var idx = [];
    for (var k = 0; k < cells.length; k++) idx.push(k);
    for (var i2 = idx.length - 1; i2 > 0; i2--) { var j = (Math.random() * (i2 + 1)) | 0; var t = idx[i2]; idx[i2] = idx[j]; idx[j] = t; }
    pool.forEach(function (pi, n) { cells[idx[n]].piece = pi; });
    updateHud();
  }

  function updateHud() {
    el.gSite.textContent = LANG === 'ar' ? SITES[S.site].ar : SITES[S.site].en;
    el.gDigs.textContent = num(S.digs);
    el.gFinds.textContent = num(siteFound(S.site)) + '/' + num(5);
  }

  /* ---------- digging ---------- */
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function bindInput() {
    var cvs = renderer.domElement;
    var down = null;
    cvs.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; });
    cvs.addEventListener('pointerup', function (e) {
      if (!down) return;
      var moved = Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y);
      down = null;
      if (moved > 14) return;
      if (S.mode !== 'run') return;
      ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
      ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
      ray.setFromCamera(ndc, camera);
      var hit = ray.intersectObjects(cells.filter(function (c) { return !c.dug; }).map(function (c) { return c.mesh; }), false);
      if (!hit.length) return;
      var ci = hit[0].object.userData.cell;
      dig(ci);
    });
    el.btnLang.addEventListener('click', function () { LANG = LANG === 'ar' ? 'en' : 'ar'; applyLang(); });
    el.btnHome.addEventListener('click', function () { window.location.href = '../play/'; });
    el.btnStart.addEventListener('click', function () { el.startScreen.classList.add('hidden'); startSite(S.site); });
    el.btnSites.addEventListener('click', function () { openMap(); });
    el.btnFinds.addEventListener('click', function () { openFinds(); });
    el.btnMapClose.addEventListener('click', function () { el.mapScreen.classList.add('hidden'); });
    el.btnFindsClose.addEventListener('click', function () { el.findsScreen.classList.add('hidden'); });
    el.btnKeep.addEventListener('click', function () { keepPiece(); });
    el.btnRetry.addEventListener('click', function () { if (endAction) endAction(); });
    el.btnBack.addEventListener('click', function () {
      el.endScreen.classList.add('hidden');
      el.startScreen.classList.remove('hidden');
      S.mode = 'menu';
    });
  }

  function dig(ci) {
    var c = cells[ci];
    if (c.dug || S.digs <= 0) return;
    c.dug = true;
    S.digs -= 1;
    S.totalDigs += 1;
    c.mesh.visible = false;
    updateHud();
    if (c.piece >= 0) {
      var p = PIECES[c.piece];
      var m = makePieceMesh(p.shape, p.col);
      m.position.set(c.x, -0.9, c.z);
      m.scale.setScalar(1.5);
      scene.add(m);
      c.revealed = m;
      c.phase = 0.001;
      pendingPiece = c.piece;
    }
    if (S.digs <= 0 && siteFound(S.site) < 5 && !pendingPiece) {
      // wait for animation then show out of digs
      setTimeout(function () { if (S.mode === 'run' && S.digs <= 0 && siteFound(S.site) < 5 && !pendingPiece) outOfDigs(); }, 700);
    }
  }

  var pendingPiece = -1;
  function revealDone() {
    if (pendingPiece < 0) return;
    var pi = pendingPiece;
    pendingPiece = -1;
    openClean(pi);
  }

  /* ---------- cleaning ---------- */
  var cleanCv, cleanCtx, pieceCv, dirtCv, dirtCtx, dirt0 = 0, cleaning = -1;
  function openClean(pi) {
    cleaning = pi;
    S.mode = 'clean';
    el.cTitle.textContent = T.found;
    el.cSub.textContent = T.cleanSub;
    el.btnKeep.textContent = T.keep;
    el.btnKeep.disabled = true;
    el.cleanBar.style.width = '0%';
    el.cleanScreen.classList.remove('hidden');
    // draw the piece big
    var src = renderIcon(pi);
    pieceCv = document.createElement('canvas'); pieceCv.width = pieceCv.height = 520;
    var pc = pieceCv.getContext('2d');
    pc.drawImage(src, 0, 0, 520, 520);
    dirtCv = document.createElement('canvas'); dirtCv.width = dirtCv.height = 520;
    dirtCtx = dirtCv.getContext('2d');
    // dirt blobs over the piece
    for (var i = 0; i < 150; i++) {
      var a = Math.random() * 6.28, rr = Math.random() * 200;
      var dx = 260 + Math.cos(a) * rr, dy = 260 + Math.sin(a) * rr;
      if (dx < 40 || dx > 480 || dy < 40 || dy > 480) continue;
      dirtCtx.fillStyle = 'rgba(' + (122 + Math.random() * 34 | 0) + ',' + (98 + Math.random() * 26 | 0) + ',' + (64 + Math.random() * 22 | 0) + ',' + (0.6 + Math.random() * 0.4).toFixed(2) + ')';
      dirtCtx.beginPath(); dirtCtx.arc(dx, dy, 16 + Math.random() * 34, 0, 6.3); dirtCtx.fill();
    }
    dirt0 = countDirt();
    redrawClean();
  }
  function countDirt() {
    var d = dirtCtx.getImageData(0, 0, 520, 520).data, n = 0;
    for (var i = 3; i < d.length; i += 4 * 7) if (d[i] > 8) n++;
    return n;
  }
  function redrawClean() {
    cleanCtx.clearRect(0, 0, 520, 520);
    cleanCtx.drawImage(pieceCv, 0, 0);
    cleanCtx.drawImage(dirtCv, 0, 0);
  }
  function wipeAt(px, py) {
    dirtCtx.save();
    dirtCtx.globalCompositeOperation = 'destination-out';
    dirtCtx.beginPath();
    dirtCtx.arc(px, py, 34, 0, 6.3);
    dirtCtx.fill();
    dirtCtx.restore();
    redrawClean();
  }
  function bindClean() {
    cleanCv = document.getElementById('cleanCv');
    cleanCtx = cleanCv.getContext('2d');
    var drawing = false, moves = 0;
    function pos(e) {
      var r = cleanCv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (520 / r.width), y: (e.clientY - r.top) * (520 / r.height) };
    }
    function move(e) {
      if (!drawing) return;
      var p = pos(e);
      wipeAt(p.x, p.y);
      moves++;
      if (moves % 6 === 0) {
        var left = countDirt();
        var done = Math.max(0, Math.min(1, 1 - left / Math.max(1, dirt0)));
        el.cleanBar.style.width = (done * 100).toFixed(0) + '%';
        if (done > 0.8) {
          el.btnKeep.disabled = false;
          el.cleanBar.style.width = '100%';
        }
      }
      e.preventDefault();
    }
    cleanCv.addEventListener('pointerdown', function (e) { drawing = true; move(e); });
    cleanCv.addEventListener('pointermove', move);
    cleanCv.addEventListener('pointerup', function () { drawing = false; });
    cleanCv.addEventListener('pointerleave', function () { drawing = false; });
  }

  function keepPiece() {
    var pi = cleaning;
    cleaning = -1;
    el.cleanScreen.classList.add('hidden');
    if (pi < 0) return;
    if (S.found.indexOf(pi) < 0) S.found.push(pi);
    S.mode = 'run';
    save();
    placeOnShelf(pi);
    updateHud();
    var n = siteFound(S.site);
    if (n >= 5) {
      if (S.unlocked < S.site + 2) S.unlocked = Math.min(3, S.site + 2);
      save();
      if (S.found.length >= PIECES.length) allDone();
      else siteDone();
    } else if (S.digs <= 0) {
      outOfDigs();
    }
  }

  function placeOnShelf(pi) {
    var slot = shelfSlots[pi];
    if (!slot || slot.mesh) return;
    var m = makePieceMesh(PIECES[pi].shape, PIECES[pi].col);
    m.position.set(slot.x, slot.y, slot.z);
    m.scale.setScalar(1.1);
    scene.add(m);
    slot.mesh = m;
  }

  /* ---------- screens ---------- */
  var endAction = null;
  function showEnd(title, sub, btn, action) {
    S.mode = 'over';
    el.eTitle.textContent = title;
    el.eFound.textContent = num(S.found.length);
    el.eSites.textContent = num(Math.min(3, S.unlocked));
    el.eDigs.textContent = num(S.totalDigs);
    el.btnRetry.textContent = btn;
    el.btnRetry.disabled = false;
    endAction = action;
    el.endScreen.classList.remove('hidden');
  }
  function siteDone() {
    var next = Math.min(2, S.site + 1);
    showEnd(T.siteDone, '', T.nextSite, function () {
      el.endScreen.classList.add('hidden');
      startSite(next);
    });
  }
  function outOfDigs() {
    showEnd(T.noDigs, T.noDigsSub, T.again, function () {
      el.endScreen.classList.add('hidden');
      startSite(S.site);
    });
  }
  function allDone() {
    showEnd(T.allDone, T.allSub, T.museum, function () {
      el.endScreen.classList.add('hidden');
      openFinds();
    });
  }

  function openMap() {
    var html = '';
    SITES.forEach(function (s, i) {
      var locked = i >= S.unlocked;
      var n = siteFound(i);
      var cls = 'site' + (locked ? ' locked' : '') + (i === S.site ? ' now' : '');
      html += '<div class="' + cls + '" data-site="' + i + '">';
      html += '<div class="n">' + (locked ? '🔒' : num(i + 1)) + '</div>';
      html += '<div class="tx"><b>' + (LANG === 'ar' ? s.ar : s.en) + '</b>';
      html += '<span>' + (LANG === 'ar' ? s.arS : s.enS) + ' · ' + num(n) + '/' + num(5) + (locked ? ' · ' + T.locked : (n >= 5 ? ' · ' + T.done : '')) + '</span></div>';
      html += '</div>';
    });
    el.siteList.innerHTML = html;
    Array.prototype.forEach.call(el.siteList.querySelectorAll('.site'), function (node) {
      node.addEventListener('click', function () {
        var i = parseInt(node.getAttribute('data-site'), 10);
        if (i >= S.unlocked) return;
        el.mapScreen.classList.add('hidden');
        startSite(i);
      });
    });
    el.mapScreen.classList.remove('hidden');
  }

  function openFinds() {
    var html = '';
    PIECES.forEach(function (p, i) {
      var got = S.found.indexOf(i) >= 0;
      html += '<div class="find' + (got ? '' : ' off') + '">';
      html += '<img src="' + iconURL[i] + '" alt="">';
      html += '<div class="tx"><b>' + (LANG === 'ar' ? p.ar : p.en) + '</b>';
      html += '<span>' + (got ? (LANG === 'ar' ? p.arD : p.enD) : T.unknown) + '</span></div>';
      html += '</div>';
    });
    el.findsList.innerHTML = html;
    el.findsScreen.classList.remove('hidden');
  }

  /* ---------- i18n ---------- */
  function applyLang() {
    T = STR[LANG];
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    el.tTitle.textContent = T.title;
    el.tSub.innerHTML = T.sub;
    el.btnStart.textContent = T.start;
    el.hTap.textContent = T.tap;
    el.hBrush.textContent = T.brush;
    el.lSite.textContent = T.site;
    el.lDigs.textContent = T.digs;
    el.lFinds.textContent = T.finds;
    el.tSites.textContent = T.sites;
    el.tFinds.textContent = T.findsBtn;
    el.mTitle.textContent = T.sitesTitle;
    el.mSub.textContent = T.sitesSub;
    el.btnMapClose.textContent = T.back;
    el.fTitle.textContent = T.findsTitle;
    el.fSub.textContent = T.findsSub;
    el.btnFindsClose.textContent = T.back;
    el.eFoundLbl.textContent = T.pieces;
    el.eSitesLbl.textContent = T.sitesWord;
    el.eDigsLbl.textContent = T.digs;
    el.btnBack.textContent = LANG === 'ar' ? 'القائمة' : 'Menu';
    el.tag.textContent = T.tag;
    el.btnLang.textContent = LANG === 'ar' ? 'EN' : 'ع';
    el.cTitle.textContent = T.found;
    el.cSub.textContent = T.cleanSub;
    el.btnKeep.textContent = T.keep;
    updateHud();
  }

  /* ---------- loop ---------- */
  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    cells.forEach(function (c) {
      if (c.phase > 0 && c.revealed) {
        c.phase += dt;
        var k = Math.min(1, c.phase * 2.2);
        c.revealed.position.y = -0.9 + k * 1.75;
        c.revealed.rotation.y += dt * 1.6;
        if (k >= 1 && c.phase > 0.85) { c.phase = 0; revealDone(); }
      }
    });
    // gentle idle spin on museum pieces
    shelfSlots.forEach(function (s, i) {
      if (s.mesh) s.mesh.rotation.y = Math.sin(now * 0.0005 + i) * 0.25;
    });
    renderer.render(scene, camera);
  }

  function onResize() {
    W = window.innerWidth; H = window.innerHeight;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H);
  }

  /* ---------- boot ---------- */
  var el = {};
  function boot() {
    ['gSite', 'gDigs', 'gFinds', 'lSite', 'lDigs', 'lFinds', 'tSites', 'tFinds', 'btnSites', 'btnFinds',
      'btnLang', 'btnHome', 'startScreen', 'endScreen', 'eTitle', 'eFound', 'eSites', 'eDigs',
      'eFoundLbl', 'eSitesLbl', 'eDigsLbl', 'btnStart', 'btnRetry', 'btnBack', 'tTitle', 'tSub',
      'hTap', 'hBrush', 'tag', 'mapScreen', 'siteList', 'btnMapClose', 'mTitle', 'mSub',
      'findsScreen', 'findsList', 'btnFindsClose', 'fTitle', 'fSub',
      'cleanScreen', 'cTitle', 'cSub', 'btnKeep', 'cleanBar'].forEach(function (id) {
        el[id] = document.getElementById(id);
      });
    for (var i = 0; i < PIECES.length; i++) iconURL.push(renderIcon(i).toDataURL());
    initRenderer();
    buildWorld();
    bindInput();
    bindClean();
    load();
    applyLang();
    // restore shelf for pieces already found
    S.found.forEach(function (pi) { placeOnShelf(pi); });
    window.addEventListener('resize', onResize);
    requestAnimationFrame(frame);

    window.__dig = {
      start: function () { el.startScreen.classList.add('hidden'); startSite(S.site); },
      info: function () {
        return {
          mode: S.mode, site: S.site, digs: S.digs, found: S.found.length,
          siteFound: siteFound(S.site), unlocked: S.unlocked,
          cells: cells.map(function (c) { return c.dug ? 1 : 0; }).join('')
        };
      },
      dig: function (i) { dig(i); },
      digAll: function () { for (var i = 0; i < cells.length; i++) if (!cells[i].dug) dig(i); },
      findAt: function (i) { return cells[i] ? cells[i].piece : -1; },
      keep: function () { keepPiece(); },
      openMap: openMap,
      openFinds: openFinds,
      wipe: function () { el.btnKeep.disabled = false; },
      site: function (i) { startSite(i); },
      reset: function () { try { localStorage.removeItem('luxor_dig_progress'); } catch (e) {} S.found = []; S.unlocked = 1; S.site = 0; }
    };
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') boot();
  else window.addEventListener('DOMContentLoaded', boot);
})();
