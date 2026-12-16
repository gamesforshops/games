/* حارس الكرنك — Karnak Guardian (three.js r147, no external assets) */
(function () {
  'use strict';

  /* ---------- i18n ---------- */
  var LANG = 'ar';
  var STR = {
    ar: {
      title: 'حارس الكرنك',
      sub: 'دافع عن بوابة المعبد من موجات اللصوص ومخلوقات الرمال،<br>ضع الحراس والفِخاخ على المسار.',
      start: 'ابدأ الدفاع', gold: 'ذهب', lives: 'قلوب', wave: 'الموجة',
      tap: 'المس مكانًا فارغًا لتضع حارسًا', up: 'المس حارسًا لترقيته',
      choose: 'اختر حاميًا', upgrade: 'ترقية', level: 'مستوى', lvlShort: 'مستوى',
      archer: 'رامي', spear: 'حارس', trap: 'فخ',
      archerD: 'مدى بعيد', spearD: 'قوي قريب', trapD: 'يبطئ الزحف',
      win: 'انتصرت!', lose: 'سقطت البوابة',
      waves: 'موجات', bestWave: 'أفضل موجة', retry: 'حاول مرة أخرى', back: 'القائمة',
      newbest: 'أفضل نتيجة جديدة!', tag: 'حارس الكرنك · نسخة ١',
      waveN: 'الموجة ', next: 'تبدأ بعد ', secs: ' ثانية', soon: 'استعد',
      nomoney: 'الذهب لا يكفي', maxed: 'أقصى مستوى', cleared: 'انتهت الموجة', all: 'كل الموجات!'
    },
    en: {
      title: 'Karnak Guardian',
      sub: 'Defend the temple gate from waves of tomb robbers and sand creatures. Place guards and traps along the path.',
      start: 'Start defending', gold: 'Gold', lives: 'Lives', wave: 'Wave',
      tap: 'Tap an empty pad to place a guard', up: 'Tap a guard to upgrade it',
      choose: 'Choose a defender', upgrade: 'Upgrade', level: 'level', lvlShort: 'Lv',
      archer: 'Archer', spear: 'Spearman', trap: 'Trap',
      archerD: 'long range', spearD: 'strong, close', trapD: 'slows them down',
      win: 'You held the gate!', lose: 'The gate has fallen',
      waves: 'Waves', bestWave: 'Best wave', retry: 'Try again', back: 'Menu',
      newbest: 'New best result!', tag: 'Karnak Guardian · build 1',
      waveN: 'Wave ', next: 'starts in ', secs: 's', soon: 'Get ready',
      nomoney: 'Not enough gold', maxed: 'Max level', cleared: 'Wave cleared', all: 'All waves!'
    }
  };
  var T = STR.ar;

  function num(n) {
    if (LANG !== 'ar') return String(n);
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }

  var el = {};
  ['gGold', 'gLives', 'gWave', 'lGold', 'lLives', 'lWave', 'banner', 'bannerT', 'bannerS', 'prog',
    'sheet', 'sheetTitle', 'sheetOpts', 'startScreen', 'endScreen', 'eTitle', 'eWave', 'eGold',
    'eBest', 'eNew', 'eWaveLbl', 'eGoldLbl', 'eBestLbl', 'btnStart', 'btnRetry', 'btnBack',
    'btnLang', 'btnHome', 'tTitle', 'tSub', 'hTap', 'hUp', 'tag'].forEach(function (id) {
      el[id] = document.getElementById(id);
    });

  /* ---------- canvas textures ---------- */
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function tex(c, rx, ry) {
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rx || ry) t.repeat.set(rx || 1, ry || 1);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  function texSand() {
    var c = cv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#ac8f63'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 2400; i++) {
      x.fillStyle = 'rgba(' + (168 + Math.random() * 62 | 0) + ',' + (140 + Math.random() * 50 | 0) + ',' + (96 + Math.random() * 40 | 0) + ',' + rnd(.05, .22).toFixed(2) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, rnd(1, 3), rnd(1, 3));
    }
    for (var j = 0; j < 34; j++) {
      x.strokeStyle = 'rgba(150,120,80,.16)'; x.lineWidth = 1;
      x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, rnd(12, 52), 0, 6.3); x.stroke();
    }
    return tex(c, 14, 14);
  }
  function texStone() {
    var c = cv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#c9b48c'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 1500; i++) {
      x.fillStyle = 'rgba(' + (172 + Math.random() * 50 | 0) + ',' + (150 + Math.random() * 42 | 0) + ',' + (110 + Math.random() * 38 | 0) + ',' + rnd(.05, .18).toFixed(2) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, rnd(1, 4), rnd(1, 4));
    }
    x.strokeStyle = 'rgba(120,100,70,.3)'; x.lineWidth = 2;
    for (var r = 0; r < 6; r++) { x.beginPath(); x.moveTo(0, r * 42); x.lineTo(256, r * 42); x.stroke(); }
    for (var k = 0; k < 5; k++) { var px = k * 52; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 256); x.stroke(); }
    return tex(c, 4, 4);
  }
  function texRoad() {
    var c = cv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#b9a37a'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 1400; i++) {
      x.fillStyle = 'rgba(' + (150 + Math.random() * 60 | 0) + ',' + (132 + Math.random() * 50 | 0) + ',' + (96 + Math.random() * 40 | 0) + ',' + rnd(.06, .2).toFixed(2) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, rnd(2, 6), rnd(2, 5));
    }
    x.strokeStyle = 'rgba(96,78,52,.35)'; x.lineWidth = 3;
    for (var r = 0; r < 5; r++) { x.beginPath(); x.moveTo(0, r * 52); x.lineTo(256, r * 52 + rnd(-4, 4)); x.stroke(); }
    return tex(c, 2, 10);
  }
  function texWater() {
    var c = cv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#2f7f96'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 500; i++) {
      var y = Math.random() * 256, sx = Math.random() * 256, len = rnd(8, 40);
      x.strokeStyle = 'rgba(200,240,246,' + rnd(.03, .1).toFixed(2) + ')'; x.lineWidth = rnd(.6, 1.6);
      x.beginPath(); x.moveTo(sx, y); x.quadraticCurveTo(sx + len / 2, y + rnd(-2, 2), sx + len, y); x.stroke();
    }
    return tex(c, 6, 8);
  }

  /* ---------- path ---------- */
  var PATH = [[13, 36], [8, 25], [3, 14], [-4, 2], [-2, -10], [0, -22], [0, -31]];
  var SEG = [], TOTAL = 0;
  (function buildPath() {
    for (var i = 0; i < PATH.length - 1; i++) {
      var a = PATH[i], b = PATH[i + 1];
      var dx = b[0] - a[0], dz = b[1] - a[1], len = Math.sqrt(dx * dx + dz * dz);
      SEG.push({ a: a, b: b, len: len, start: TOTAL, dx: dx / len, dz: dz / len });
      TOTAL += len;
    }
  })();
  function atDist(d) {
    d = Math.max(0, Math.min(TOTAL, d));
    for (var i = 0; i < SEG.length; i++) {
      var s = SEG[i];
      if (d <= s.start + s.len) { var k = d - s.start; return { x: s.a[0] + s.dx * k, z: s.a[1] + s.dz * k, dx: s.dx, dz: s.dz }; }
    }
    var l = SEG[SEG.length - 1];
    return { x: l.b[0], z: l.b[1], dx: l.dx, dz: l.dz };
  }
  function sidePos(d, off) {
    var p = atDist(d);
    return { x: p.x - p.dz * off, z: p.z + p.dx * off };
  }

  /* ---------- game state ---------- */
  var G = {
    mode: 'menu', gold: 130, lives: 5, wave: 0, best: 0, kills: 0, countdown: 0,
    waveActive: false, queue: [], qt: 0, t: 0, running: false
  };
  var SLOT_D = [7, 15, 23, 31, 39, 47, 55, 63, 70];
  var slots = [], guards = [], enemies = [], shots = [], pads = [];
  var WAVES = [
    { r: 4 }, { r: 6 }, { r: 4, s: 3 }, { r: 8 }, { s: 6 },
    { r: 6, s: 4 }, { r: 10, s: 4 }, { b: 1, r: 8 }
  ];
  var ETYPE = {
    robber: { hp: 34, speed: 2.7, gold: 9, life: 1, col: 0x3b2a1c, sc: 1 },
    sand: { hp: 72, speed: 1.9, gold: 15, life: 1, col: 0xc19a63, sc: 1.12 },
    boss: { hp: 460, speed: 1.15, gold: 95, life: 3, col: 0x2a2030, sc: 1.9 }
  };
  var GTYPE = {
    archer: { cost: 50, dmg: 11, rate: .8, range: 9.5, proj: true, col: 0x2f6f8f },
    spear: { cost: 70, dmg: 27, rate: 1.05, range: 3.6, proj: false, col: 0x8f4a2f },
    trap: { cost: 40, dmg: 7, rate: .55, range: 4.4, proj: false, slow: .45, col: 0x7a6633 }
  };

  var renderer, scene, camera, clock, sun;
  var W = 0, H = 0;

  /* ---------- scene ---------- */
  function initRenderer() {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(window.innerWidth, window.innerHeight);
    if ('outputEncoding' in renderer) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    document.getElementById('stage').appendChild(renderer.domElement);
    W = window.innerWidth; H = window.innerHeight;
  }

  function buildWorld() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8fb6d6);
    scene.fog = new THREE.Fog(0xd6c9a8, 190, 330);

    camera = new THREE.PerspectiveCamera(62, W / H, 0.1, 400);
    camera.position.set(16, 37, 56);
    camera.lookAt(0, 0, -6);

    scene.add(new THREE.HemisphereLight(0xdff0ff, 0x6b5533, 0.62));
    sun = new THREE.DirectionalLight(0xffe9c4, 1.35);
    sun.position.set(-30, 48, 26);
    scene.add(sun);
    var fill = new THREE.DirectionalLight(0xbcd8ee, 0.3);
    fill.position.set(26, 16, -20);
    scene.add(fill);

    var sandMat = new THREE.MeshStandardMaterial({ map: texSand(), roughness: .97 });
    var stoneMat = new THREE.MeshStandardMaterial({ map: texStone(), roughness: .92 });
    var roadMat = new THREE.MeshStandardMaterial({ map: texRoad(), roughness: .95 });

    // ground
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(480, 480), sandMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    scene.add(ground);

    // the avenue (a ribbon of stone slabs along the path)
    for (var d = 2; d < TOTAL; d += 3.4) {
      var p = atDist(d);
      var slab = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 3.1), roadMat);
      slab.position.set(p.x, 0.08, p.z);
      slab.rotation.y = Math.atan2(p.dx, p.dz);
      scene.add(slab);
    }

    // sacred lake on the east side
    var lake = new THREE.Mesh(new THREE.PlaneGeometry(17, 24), new THREE.MeshStandardMaterial({ map: texWater(), roughness: .35, metalness: 0 }));
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(20, 0.06, -8);
    scene.add(lake);
    var rim = new THREE.Mesh(new THREE.BoxGeometry(19, 0.7, 26), stoneMat);
    rim.position.set(20, 0.18, -8);
    scene.add(rim);
    lake.position.y = 0.62;

    // pylon gate at the end of the avenue
    var gate = new THREE.Group();
    [-1, 1].forEach(function (s) {
      var pylon = new THREE.Mesh(new THREE.BoxGeometry(7.5, 17, 7), stoneMat);
      pylon.position.set(s * 7.2, 8.5, 0);
      gate.add(pylon);
      var top = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.2, 7.8), stoneMat);
      top.position.set(s * 7.2, 17.6, 0);
      gate.add(top);
      var band = new THREE.Mesh(new THREE.BoxGeometry(8.0, 1.4, 7.4), new THREE.MeshStandardMaterial({ color: 0x8f6a3c, roughness: .9 }));
      band.position.set(s * 7.2, 13.4, 0);
      gate.add(band);
    });
    var lintel = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.4, 6.2), stoneMat);
    lintel.position.set(0, 11.2, 0);
    gate.add(lintel);
    gate.position.set(0, 0, -34);
    scene.add(gate);

    // obelisks flanking the gate
    [-1, 1].forEach(function (s) {
      var ob = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.05, 15, 4), stoneMat);
      ob.position.set(s * 4.4, 7.5, -27.5);
      ob.rotation.y = Math.PI / 4;
      scene.add(ob);
      var tip = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.4, 4), new THREE.MeshStandardMaterial({ color: 0xe0c070, roughness: .4, metalness: .5 }));
      tip.position.set(s * 4.4, 15.6, -27.5);
      tip.rotation.y = Math.PI / 4;
      scene.add(tip);
    });

    // hypostyle hall behind the gate
    for (var cx = -1; cx <= 1; cx++) {
      for (var cz = 0; cz < 4; cz++) {
        var col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 13, 10), stoneMat);
        col.position.set(cx * 6, 6.5, -42 - cz * 5.5);
        scene.add(col);
        var cap = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1, 3.1), stoneMat);
        cap.position.set(cx * 6, 13.4, -42 - cz * 5.5);
        scene.add(cap);
      }
    }
    var roof = new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 24), stoneMat);
    roof.position.set(0, 14.4, -50);
    scene.add(roof);

    // avenue of ram-headed sphinxes
    for (var sd = 4; sd < 34; sd += 5.6) {
      [-1, 1].forEach(function (s) {
        var sp = sidePos(sd, s * 5.6);
        var g = new THREE.Group();
        var base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 2.9), stoneMat);
        base.position.y = 0.4; g.add(base);
        var body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 2.1), stoneMat);
        body.position.set(0, 1.25, 0.1); g.add(body);
        var head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 6), stoneMat);
        head.position.set(0, 1.9, -0.95); g.add(head);
        var crown = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.5), stoneMat);
        crown.position.set(0, 2.25, -0.9); g.add(crown);
        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = Math.atan2(atDist(sd).dx, atDist(sd).dz) + Math.PI;
        scene.add(g);
      });
    }

    // low mud-brick wall and rubble west of the avenue
    var brickMat = new THREE.MeshStandardMaterial({ color: 0x9a7748, roughness: .96 });
    for (var wz = 34; wz > -24; wz -= 4.3) {
      var seg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.1 + Math.random() * 0.6, 4.0), brickMat);
      seg.position.set(-14.5 - Math.random() * 0.7, 1.1, wz);
      scene.add(seg);
    }
    for (var rb = 0; rb < 12; rb++) {
      var rock = new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(0.5, 1.4), 0), brickMat);
      var rx = (Math.random() < .5 ? -1 : 1) * rnd(8, 19);
      rock.position.set(rx, rnd(0.1, 0.5), rnd(-28, 34));
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      scene.add(rock);
    }

    // build slots
    SLOT_D.forEach(function (d, i) {
      var s = i % 2 === 0 ? 1 : -1;
      var p = sidePos(d, s * 4.2);
      var pad = new THREE.Group();
      var disc = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.18, 18), new THREE.MeshStandardMaterial({ color: 0x6b5a3c, roughness: .9 }));
      disc.position.y = 0.1; pad.add(disc);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.1, 6, 20), new THREE.MeshStandardMaterial({ color: 0xe8c46e, roughness: .5, emissive: 0x3a2a08 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; pad.add(ring);
      pad.position.set(p.x, 0, p.z);
      pad.userData.slot = null;
      scene.add(pad);
      pads.push(pad);
      var slot = { x: p.x, z: p.z, pad: pad, guard: null, ring: ring, disc: disc };
      pad.userData.slot = slot;
      slots.push(slot);
    });
  }

  /* ---------- units ---------- */
  function makeGuard(type, level) {
    var cfg = GTYPE[type];
    var g = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: cfg.col, roughness: .8 });
    var skin = new THREE.MeshStandardMaterial({ color: 0xb07a4a, roughness: .9 });
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 1.1, 10), bodyMat);
    body.position.y = 0.75; g.add(body);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), skin);
    head.position.y = 1.5; g.add(head);
    var helm = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.36, 10), bodyMat);
    helm.position.y = 1.72; g.add(helm);
    if (type === 'archer') {
      var bow = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 5, 12, Math.PI * 1.2), new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: .9 }));
      bow.position.set(0.4, 1.0, 0); bow.rotation.y = Math.PI / 2; g.add(bow);
    } else if (type === 'spear') {
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.1, 6), new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: .9 }));
      shaft.position.set(0.36, 1.1, 0); g.add(shaft);
      var tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: .6, roughness: .35 }));
      tip.position.set(0.36, 2.2, 0); g.add(tip);
      var shield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.66, 0.5), new THREE.MeshStandardMaterial({ color: 0x9a7a3a, roughness: .7 }));
      shield.position.set(-0.4, 0.95, 0); g.add(shield);
    } else {
      var disc2 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0x5c4a22, roughness: .95 }));
      disc2.position.y = 0.02; g.add(disc2);
      for (var i = 0; i < 5; i++) {
        var spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 4), new THREE.MeshStandardMaterial({ color: 0xb9a06a, roughness: .6 }));
        var a = i / 5 * 6.28;
        spike.position.set(Math.cos(a) * 0.85, 0.2, Math.sin(a) * 0.85);
        g.add(spike);
      }
      body.visible = false; head.visible = false; helm.visible = false;
    }
    if (level > 1) {
      var star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: 0xffd97a, emissive: 0x6a4a00, roughness: .4 }));
      star.position.y = 2.05; g.add(star);
    }
    g.scale.setScalar(0.92);
    return g;
  }

  function makeEnemy(type) {
    var cfg = ETYPE[type];
    var g = new THREE.Group();
    if (type === 'sand') {
      var blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ color: cfg.col, roughness: 1, flatShading: true }));
      blob.position.y = 0.8; blob.scale.set(1, 1.15, 1); g.add(blob);
      for (var i = 0; i < 4; i++) {
        var sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 4), new THREE.MeshStandardMaterial({ color: 0xa8845a, roughness: 1, flatShading: true }));
        sp.position.set(Math.cos(i * 1.6) * 0.45, 1.35, Math.sin(i * 1.6) * 0.45);
        sp.rotation.z = Math.cos(i * 1.6) * 0.5; sp.rotation.x = -Math.sin(i * 1.6) * 0.5;
        g.add(sp);
      }
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), new THREE.MeshBasicMaterial({ color: 0x201008 }));
      eye.position.set(0, 0.95, -0.6); g.add(eye);
    } else {
      var cloak = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 8), new THREE.MeshStandardMaterial({ color: cfg.col, roughness: .9 }));
      cloak.position.y = 0.78; g.add(cloak);
      var hd = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: type === 'boss' ? 0xd8c07a : 0x9a6a44, roughness: .9 }));
      hd.position.y = 1.6; g.add(hd);
      if (type === 'boss') {
        var mask = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.2), new THREE.MeshStandardMaterial({ color: 0xffd97a, metalness: .5, roughness: .35 }));
        mask.position.set(0, 1.62, -0.24); g.add(mask);
        var crown2 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x8f2f2f, roughness: .7 }));
        crown2.position.y = 1.9; g.add(crown2);
      } else {
        var hood = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.44, 8), new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: .9 }));
        hood.position.y = 1.78; g.add(hood);
      }
    }
    var hpBar = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.16), new THREE.MeshBasicMaterial({ color: 0x6be08a, transparent: true, opacity: .95, depthWrite: false }));
    hpBar.position.y = type === 'boss' ? 2.7 : 2.1;
    hpBar.rotation.x = -0.9;
    g.add(hpBar);
    g.scale.setScalar(cfg.sc);
    g.userData.hpBar = hpBar;
    return g;
  }

  function spawnEnemy(type) {
    var cfg = ETYPE[type];
    var m = makeEnemy(type);
    var p = atDist(0);
    m.position.set(p.x, 0, p.z);
    scene.add(m);
    var hp = cfg.hp * (1 + 0.16 * Math.max(0, G.wave - 1));
    enemies.push({ type: type, mesh: m, d: 0, hp: hp, maxHp: hp, speed: cfg.speed, slow: 0, bob: Math.random() * 6 });
  }

  /* ---------- waves ---------- */
  function buildQueue(n) {
    var w = WAVES[n - 1], q = [], t = 0;
    var list = [];
    if (w.b) for (var i = 0; i < w.b; i++) list.push('boss');
    if (w.r) for (var j = 0; j < w.r; j++) list.push('robber');
    if (w.s) for (var k = 0; k < w.s; k++) list.push('sand');
    // interleave so it does not dump one type at a time
    for (var a = list.length - 1; a > 0; a--) { var b = (Math.random() * (a + 1)) | 0; var tmp = list[a]; list[a] = list[b]; list[b] = tmp; }
    list.forEach(function (type, i) {
      q.push({ type: type, at: t + i * (type === 'boss' ? 2.2 : 1.15) });
    });
    return q;
  }

  function startWave() {
    G.wave += 1;
    if (G.wave > WAVES.length) { G.wave = WAVES.length; return; }
    G.queue = buildQueue(G.wave);
    G.qt = 0;
    G.waveActive = true;
    G.countdown = 0;
    showBanner(T.waveN + num(G.wave), '');
    updateHud();
  }

  function nextWaveCountdown() {
    if (G.wave >= WAVES.length) return;
    G.countdown = 11;
    showBanner(T.cleared, T.waveN + num(G.wave + 1) + ' ' + T.next + num(11) + T.secs);
  }

  /* ---------- hud ---------- */
  var bannerT = 0;
  function showBanner(title, sub) {
    el.bannerT.textContent = title;
    el.bannerS.textContent = sub || '';
    el.banner.classList.add('on');
    bannerT = 2.4;
  }
  function updateHud() {
    el.gGold.textContent = num(G.gold);
    el.gLives.textContent = num(G.lives);
    el.gWave.textContent = num(G.wave) + '/' + num(WAVES.length);
    el.prog.style.width = Math.min(100, (G.wave / WAVES.length) * 100) + '%';
  }

  /* ---------- build sheet ---------- */
  var activeSlot = null;
  function openSheet(slot) {
    activeSlot = slot;
    el.sheetOpts.innerHTML = '';
    if (slot.guard) {
      var g = slot.guard, cfg = GTYPE[g.type];
      el.sheetTitle.textContent = T[g.type] + ' · ' + T.lvlShort + ' ' + num(g.level);
      if (g.level >= 3) {
        addOpt(T.maxed, '', function () { closeSheet(); }, true);
      } else {
        var cost = g.level === 1 ? 80 : 130;
        addOpt(T.upgrade, num(cost) + ' ' + T.gold, function () {
          if (G.gold < cost) { flashNoMoney(); return; }
          G.gold -= cost;
          g.level += 1;
          scene.remove(g.mesh);
          g.mesh = makeGuard(g.type, g.level);
          g.mesh.position.set(slot.x, 0, slot.z);
          scene.add(g.mesh);
          updateHud();
          closeSheet();
        }, G.gold < cost);
      }
    } else {
      el.sheetTitle.textContent = T.choose;
      ['archer', 'spear', 'trap'].forEach(function (type) {
        var cfg = GTYPE[type];
        addOpt(T[type], num(cfg.cost) + ' ' + T.gold + ' · ' + T[type + 'D'], function () {
          if (G.gold < cfg.cost) { flashNoMoney(); return; }
          G.gold -= cfg.cost;
          var gm = { type: type, level: 1, mesh: makeGuard(type, 1), cd: 0 };
          gm.mesh.position.set(slot.x, 0, slot.z);
          scene.add(gm.mesh);
          slot.guard = gm;
          slot.ring.material.color.setHex(0x8fe0a0);
          guards.push(gm);
          updateHud();
          closeSheet();
        }, G.gold < cfg.cost);
      });
    }
    el.sheet.classList.add('on');
  }
  function addOpt(title, sub, fn, off) {
    var d = document.createElement('div');
    d.className = 'opt' + (off ? ' off' : '');
    d.innerHTML = '<b></b><span></span>';
    d.querySelector('b').textContent = title;
    d.querySelector('span').textContent = sub;
    d.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
    el.sheetOpts.appendChild(d);
  }
  function closeSheet() { el.sheet.classList.remove('on'); activeSlot = null; }
  function flashNoMoney() { showBanner(T.nomoney, ''); }

  /* ---------- combat ---------- */
  function damage(en, dmg) {
    en.hp -= dmg;
    if (en.hp <= 0) {
      G.gold += ETYPE[en.type].gold;
      G.kills += 1;
      scene.remove(en.mesh);
      en.dead = true;
      updateHud();
    }
  }

  function updateGuards(dt) {
    guards.forEach(function (g) {
      var cfg = GTYPE[g.type];
      if (!g.mesh) return;
      var range = cfg.range * (1 + (g.level - 1) * 0.12);
      var dmg = cfg.dmg * Math.pow(1.75, g.level - 1);
      var rate = cfg.rate / (1 + (g.level - 1) * 0.25);
      g.cd -= dt;
      // pick the enemy closest to the gate within range
      var best = null, bestD = -1;
      for (var i = 0; i < enemies.length; i++) {
        var en = enemies[i];
        if (en.dead) continue;
        var dx = en.mesh.position.x - g.mesh.position.x;
        var dz = en.mesh.position.z - g.mesh.position.z;
        if (dx * dx + dz * dz <= range * range && en.d > bestD) { bestD = en.d; best = en; }
      }
      if (!best) return;
      if (cfg.slow) {
        best.slow = Math.max(best.slow, 0.6);
        if (g.cd <= 0) { g.cd = rate; damage(best, dmg); }
        return;
      }
      if (g.cd > 0) return;
      g.cd = rate;
      if (cfg.proj) {
        var pr = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe6a0 }));
        pr.position.copy(g.mesh.position); pr.position.y = 1.4;
        scene.add(pr);
        shots.push({ mesh: pr, target: best, dmg: dmg, sp: 22 });
      } else {
        damage(best, dmg);
        g.mesh.userData.swing = 0.18;
      }
    });
  }

  function updateShots(dt) {
    for (var i = shots.length - 1; i >= 0; i--) {
      var s = shots[i];
      if (!s.target || s.target.dead) { scene.remove(s.mesh); shots.splice(i, 1); continue; }
      var tp = s.target.mesh.position;
      var dx = tp.x - s.mesh.position.x, dy = (tp.y + 1.0) - s.mesh.position.y, dz = tp.z - s.mesh.position.z;
      var len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (len < 0.4) { damage(s.target, s.dmg); scene.remove(s.mesh); shots.splice(i, 1); continue; }
      var k = Math.min(1, (s.sp * dt) / len);
      s.mesh.position.x += dx * k; s.mesh.position.y += dy * k; s.mesh.position.z += dz * k;
    }
  }

  function updateEnemies(dt) {
    for (var i = enemies.length - 1; i >= 0; i--) {
      var en = enemies[i];
      if (en.dead) { enemies.splice(i, 1); continue; }
      var sp = en.speed * (en.slow > 0 ? 0.45 : 1);
      if (en.slow > 0) en.slow -= dt;
      en.d += sp * dt;
      var p = atDist(en.d);
      en.bob += dt * 7;
      en.mesh.position.set(p.x, Math.abs(Math.sin(en.bob)) * 0.12, p.z);
      en.mesh.rotation.y = Math.atan2(p.dx, p.dz) + Math.PI;
      var r = Math.max(0, en.hp / en.maxHp);
      if (en.mesh.userData.hpBar) {
        en.mesh.userData.hpBar.scale.x = Math.max(0.001, r);
        en.mesh.userData.hpBar.material.color.setHex(r > .55 ? 0x6be08a : (r > .28 ? 0xffd97a : 0xe0644e));
      }
      if (en.d >= TOTAL) {
        G.lives -= ETYPE[en.type].life;
        scene.remove(en.mesh);
        en.dead = true;
        updateHud();
        if (G.lives <= 0) { G.lives = 0; endGame(false); return; }
      }
    }
  }

  /* ---------- loop ---------- */
  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    G.t += dt;

    if (G.mode === 'run') {
      // wave pacing
      if (G.waveActive) {
        G.qt += dt;
        while (G.queue.length && G.queue[0].at <= G.qt) {
          spawnEnemy(G.queue.shift().type);
        }
        if (!G.queue.length && enemies.length === 0) {
          G.waveActive = false;
          G.gold += 25 + G.wave * 8;
          updateHud();
          if (G.wave >= WAVES.length) { endGame(true); }
          else nextWaveCountdown();
        }
      } else if (G.countdown > 0) {
        G.countdown -= dt;
        if (G.countdown > 0) {
          el.bannerS.textContent = T.waveN + num(G.wave + 1) + ' ' + T.next + num(Math.ceil(G.countdown)) + T.secs;
        } else {
          startWave();
        }
      }
      updateEnemies(dt);
      if (G.mode !== 'run') { renderer.render(scene, camera); return; }
      updateGuards(dt);
      updateShots(dt);
    }

    // idle animation on empty pads
    slots.forEach(function (s) {
      if (!s.guard) {
        var k = 0.5 + Math.sin(G.t * 2 + s.x) * 0.5;
        s.ring.material.emissive = new THREE.Color().setHex(0x3a2a08 + (k * 0x1a1000 | 0));
        s.ring.rotation.z = G.t * 0.4;
      }
    });
    enemies.forEach(function (en) {
      if (en.mesh) en.mesh.position.y = Math.abs(Math.sin(en.bob)) * 0.12;
    });
    if (bannerT > 0) {
      bannerT -= dt;
      if (bannerT <= 0) el.banner.classList.remove('on');
    }
    renderer.render(scene, camera);
  }

  /* ---------- flow ---------- */
  function resetGame() {
    enemies.forEach(function (e) { scene.remove(e.mesh); });
    shots.forEach(function (s) { scene.remove(s.mesh); });
    enemies = []; shots = [];
    guards.forEach(function (g) { if (g.mesh) scene.remove(g.mesh); });
    guards = [];
    slots.forEach(function (s) { s.guard = null; s.ring.material.color.setHex(0xe8c46e); });
    G.gold = 130; G.lives = 5; G.wave = 0; G.kills = 0; G.countdown = 0;
    G.waveActive = false; G.queue = []; G.qt = 0; G.mode = 'run';
    closeSheet();
    updateHud();
    startWave();
  }

  function endGame(won) {
    G.mode = 'over';
    var reached = G.wave;
    if (reached > G.best) {
      G.best = reached;
      try { localStorage.setItem('luxor_karnak_best', String(reached)); } catch (e) {}
      el.eNew.classList.remove('hidden');
    } else {
      el.eNew.classList.add('hidden');
    }
    el.eTitle.textContent = won ? T.win : T.lose;
    el.eWave.textContent = num(reached);
    el.eGold.textContent = num(G.gold);
    el.eBest.textContent = num(G.best);
    el.endScreen.classList.remove('hidden');
  }

  function applyLang() {
    T = STR[LANG];
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    el.tTitle.textContent = T.title;
    el.tSub.innerHTML = T.sub;
    el.btnStart.textContent = T.start;
    el.hTap.textContent = T.tap;
    el.hUp.textContent = T.up;
    el.lGold.textContent = T.gold;
    el.lLives.textContent = T.lives;
    el.lWave.textContent = T.wave;
    el.eWaveLbl.textContent = T.waves;
    el.eGoldLbl.textContent = T.gold;
    el.eBestLbl.textContent = T.bestWave;
    el.eNew.textContent = T.newbest;
    el.btnRetry.textContent = T.retry;
    el.btnBack.textContent = T.back;
    el.tag.textContent = T.tag;
    el.btnLang.textContent = LANG === 'ar' ? 'EN' : 'ع';
    el.sheetTitle.textContent = T.choose;
    updateHud();
  }

  /* ---------- input ---------- */
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y) {
    ndc.x = (x / window.innerWidth) * 2 - 1;
    ndc.y = -(y / window.innerHeight) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    var hit = ray.intersectObjects(pads, true);
    if (!hit.length) return null;
    var o = hit[0].object;
    while (o && !o.userData.slot) o = o.parent;
    return o ? o.userData.slot : null;
  }
  var downPt = null;
  function bindInput() {
    var cv2 = renderer.domElement;
    cv2.addEventListener('pointerdown', function (e) {
      downPt = { x: e.clientX, y: e.clientY };
    });
    cv2.addEventListener('pointerup', function (e) {
      if (!downPt) return;
      var moved = Math.abs(e.clientX - downPt.x) + Math.abs(e.clientY - downPt.y);
      downPt = null;
      if (moved > 14) return;
      if (G.mode !== 'run') return;
      var slot = pick(e.clientX, e.clientY);
      if (slot) openSheet(slot);
      else closeSheet();
    });
    el.btnLang.addEventListener('click', function () { LANG = LANG === 'ar' ? 'en' : 'ar'; applyLang(); });
    el.btnHome.addEventListener('click', function () { window.location.href = '../play/'; });
    el.btnStart.addEventListener('click', function () {
      el.startScreen.classList.add('hidden');
      resetGame();
    });
    el.btnRetry.addEventListener('click', function () {
      el.endScreen.classList.add('hidden');
      resetGame();
    });
    el.btnBack.addEventListener('click', function () {
      el.endScreen.classList.add('hidden');
      el.startScreen.classList.remove('hidden');
      G.mode = 'menu';
    });
  }

  function onResize() {
    W = window.innerWidth; H = window.innerHeight;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H);
  }

  /* ---------- boot ---------- */
  function boot() {
    initRenderer();
    buildWorld();
    bindInput();
    applyLang();
    try {
      var b = localStorage.getItem('luxor_karnak_best');
      if (b) G.best = parseInt(b, 10) || 0;
    } catch (e) {}
    window.addEventListener('resize', onResize);
    requestAnimationFrame(frame);
    window.__guardian = {
      start: function () { el.startScreen.classList.add('hidden'); resetGame(); },
      info: function () {
        return {
          mode: G.mode, gold: G.gold, lives: G.lives, wave: G.wave, best: G.best,
          enemies: enemies.length, guards: guards.length, waveActive: G.waveActive,
          countdown: +G.countdown.toFixed(1)
        };
      },
      addGold: function (n) { G.gold += n; updateHud(); },
      tapSlot: function (i) { if (slots[i]) openSheet(slots[i]); },
      place: function (i, type) {
        var s = slots[i]; if (!s || s.guard) return;
        var gm = { type: type, level: 1, mesh: makeGuard(type, 1), cd: 0 };
        gm.mesh.position.set(s.x, 0, s.z);
        scene.add(gm.mesh);
        s.guard = gm; guards.push(gm);
      },
      spawn: function (type, d) {
        spawnEnemy(type || 'robber');
        var e = enemies[enemies.length - 1];
        if (d && e) { e.d = d; var p = atDist(d); e.mesh.position.set(p.x, 0, p.z); }
      },
      skip: function () { G.countdown = 0.01; },
      win: function () { endGame(true); },
      lose: function () { endGame(false); }
    };
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') boot();
  else window.addEventListener('DOMContentLoaded', boot);
})();
