/* حارس الكرنك — Karnak Guardian
   Defend the pylon gate at the end of the avenue of sphinxes.
   Same pipeline as the felucca and tomb rebuilds: CC0 PBR maps with normals,
   HDRI image-based light, a shadow-casting sun, ACES tone mapping and bloom. */
(function () {
  'use strict';
  var T = window.THREE;
  var BUILD = 1;

  function fail(msg) {
    var f = document.getElementById('fail');
    if (f) f.style.display = 'grid';
    var l = document.getElementById('load');
    if (l) l.classList.add('gone');
    console.error('[guardian]', msg);
  }
  if (!T) { fail('three missing'); return; }

  // ---------------------------------------------------------------- renderer
  var stage = document.getElementById('stage');
  var renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: false });
  } catch (e) { fail('webgl'); return; }
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  var scene = new T.Scene();
  scene.fog = new T.FogExp2(0xc9a97a, 0.012);
  var camera = new T.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 400);
  camera.position.set(0, 6.4, 13);

  // ---------------------------------------------------------------- textures
  var BASE = '../nile/assets/';
  var LDR = new T.TextureLoader();
  function tex(file, srgb, rx, ry) {
    var t = LDR.load(BASE + file);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (srgb) t.encoding = T.sRGBEncoding;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (rx || ry) t.repeat.set(rx || 1, ry || 1);
    return t;
  }
  function pbr(mapFile, norFile, rx, ry, color, rough, metal) {
    var m = new T.MeshStandardMaterial({
      color: color === undefined ? 0xffffff : color,
      roughness: rough === undefined ? 0.9 : rough,
      metalness: metal || 0
    });
    if (mapFile) m.map = tex(mapFile, true, rx, ry);
    if (norFile) m.normalMap = tex(norFile, false, rx, ry);
    return m;
  }

  // ---------------------------------------------------------------- sky + light
  var skyTex = LDR.load(BASE + 'sky.jpg');
  skyTex.mapping = T.EquirectangularReflectionMapping;
  skyTex.encoding = T.sRGBEncoding;
  var pmrem = new T.PMREMGenerator(renderer);
  skyTex.addEventListener('load', function () {
    try {
      var rt = pmrem.fromEquirectangular(skyTex);
      scene.environment = rt.texture;
    } catch (e) { console.warn('[guardian] pmrem failed', e); }
  });
  scene.background = new T.Color(0x9fb6cf);
  // the HDRI may already be cached, so poll instead of trusting a single load event
  var skyDone = false;
  function applySky() {
    if (skyDone) return;
    if (!skyTex.image || !skyTex.image.width) return;
    skyDone = true;
    scene.background = skyTex;
    try {
      var rtSky = pmrem.fromEquirectangular(skyTex);
      scene.environment = rtSky.texture;
    } catch (e) { console.warn('[guardian] env failed', e); }
  }
  skyTex.addEventListener('load', applySky);
  var skyPoll = setInterval(function () {
    applySky();
    if (skyDone) clearInterval(skyPoll);
  }, 300);

  var hemi = new T.HemisphereLight(0xcfe0f0, 0x9a7f52, 0.95);
  scene.add(hemi);

  var sun = new T.DirectionalLight(0xffe8bd, 2.7);
  sun.position.set(-26, 34, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -34;
  sun.shadow.camera.right = 34;
  sun.shadow.camera.top = 34;
  sun.shadow.camera.bottom = -34;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 130;
  sun.shadow.bias = -0.0009;
  scene.add(sun);
  var sunTarget = new T.Object3D();
  sunTarget.position.set(0, 0, -20);
  scene.add(sunTarget);
  sun.target = sunTarget;

  // ---------------------------------------------------------------- world
  var matSand = pbr('sand_diff.jpg', 'sand_nor.jpg', 16, 26, 0xd8bd93, 0.97);
  var matStone = pbr('stone_diff.jpg', 'stone_nor.jpg', 3, 3, 0xcdb894, 0.92);
  var matStoneWarm = pbr('stone_diff.jpg', 'stone_nor.jpg', 2, 4, 0xc0a67e, 0.93);
  var matRock = pbr('rock_diff.jpg', 'rock_nor.jpg', 2, 2, 0x9c8564, 0.95);
  var matPalm = pbr('palm_diff.jpg', 'palm_nor.jpg', 1, 2, 0x8f7a4a, 0.9);
  var matWood = pbr('wood_diff.jpg', 'wood_nor.jpg', 1, 2, 0x6b4f30, 0.85);

  var AVENUE_LEN = 76;            // z from +4 (gate) to -72 (far end)
  var LANES = [-3.3, 0, 3.3];

  var ground = new T.Mesh(new T.PlaneGeometry(160, 200), matSand);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -40);
  ground.receiveShadow = true;
  scene.add(ground);

  // stone causeway down the middle
  var path = new T.Mesh(new T.PlaneGeometry(9.6, AVENUE_LEN + 20), pbr('stone_diff.jpg', 'stone_nor.jpg', 6, 30, 0xbfa87f, 0.94));
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.02, -32);
  path.receiveShadow = true;
  scene.add(path);

  // sphinxes along both sides
  function sphinx(x, z, flip) {
    var g = new T.Group();
    var body = new T.Mesh(new T.BoxGeometry(1.5, 1.25, 3.4), matStone);
    body.position.y = 0.72; body.castShadow = true; body.receiveShadow = true;
    g.add(body);
    var plinth = new T.Mesh(new T.BoxGeometry(1.9, 0.42, 3.9), matRock);
    plinth.position.y = 0.21; plinth.castShadow = true; plinth.receiveShadow = true;
    g.add(plinth);
    var chest = new T.Mesh(new T.BoxGeometry(1.15, 1.1, 1.1), matStone);
    chest.position.set(0, 1.25, 1.25); chest.castShadow = true;
    g.add(chest);
    var head = new T.Mesh(new T.SphereGeometry(0.62, 16, 14), matStoneWarm);
    head.position.set(0, 2.12, 1.55); head.castShadow = true;
    g.add(head);
    var nemes = new T.Mesh(new T.BoxGeometry(1.28, 1.1, 0.95), matStoneWarm);
    nemes.position.set(0, 2.05, 1.3); nemes.castShadow = true;
    g.add(nemes);
    var paws = new T.Mesh(new T.BoxGeometry(1.3, 0.34, 1.2), matStone);
    paws.position.set(0, 0.3, 2.0); paws.castShadow = true;
    g.add(paws);
    g.position.set(x, 0, z);
    g.rotation.y = flip ? Math.PI : 0;
    g.scale.setScalar(1.55);
    scene.add(g);
    return g;
  }
  for (var sz = -6; sz > -70; sz -= 9) {
    sphinx(-6.4, sz, true);
    sphinx(6.4, sz, true);
  }

  // pylon gate behind the player (the thing being defended)
  (function gate() {
    var g = new T.Group();
    [-1, 1].forEach(function (s) {
      var tower = new T.Mesh(new T.BoxGeometry(6.4, 12, 5.2), matStone);
      tower.position.set(s * 7.4, 6, 0);
      tower.castShadow = true; tower.receiveShadow = true;
      g.add(tower);
      var cap = new T.Mesh(new T.BoxGeometry(7.0, 0.7, 5.6), matStoneWarm);
      cap.position.set(s * 7.4, 12.2, 0);
      cap.castShadow = true;
      g.add(cap);
    });
    var lintel = new T.Mesh(new T.BoxGeometry(9.0, 1.5, 4.2), matStoneWarm);
    lintel.position.set(0, 11.6, 0);
    lintel.castShadow = true;
    g.add(lintel);
    var wall = new T.Mesh(new T.BoxGeometry(30, 2.4, 1.4), matStone);
    wall.position.set(0, 1.2, 4.6);
    wall.receiveShadow = true; wall.castShadow = true;
    g.add(wall);
    g.position.set(0, 0, 20);
    scene.add(g);
  })();

  // hypostyle hall far away, closing the avenue
  (function farHall() {
    for (var i = 0; i < 8; i++) {
      var x = -14 + i * 4;
      var col = new T.Mesh(new T.CylinderGeometry(0.95, 1.15, 15, 12), matStone);
      col.position.set(x, 7.5, -74);
      col.castShadow = true; col.receiveShadow = true;
      scene.add(col);
      var cap = new T.Mesh(new T.BoxGeometry(2.6, 0.8, 2.6), matStoneWarm);
      cap.position.set(x, 15.2, -74);
      cap.castShadow = true;
      scene.add(cap);
    }
    var roof = new T.Mesh(new T.BoxGeometry(40, 1.6, 6), matStone);
    roof.position.set(0, 16.4, -74);
    roof.castShadow = true;
    scene.add(roof);
  })();

  // palms
  function palm(x, z, h) {
    var g = new T.Group();
    var trunk = new T.Mesh(new T.CylinderGeometry(0.24, 0.36, h, 8), matPalm);
    trunk.position.y = h / 2; trunk.castShadow = true;
    g.add(trunk);
    for (var i = 0; i < 7; i++) {
      var leaf = new T.Mesh(new T.ConeGeometry(0.42, 2.9, 5), new T.MeshStandardMaterial({ color: 0x5d7a3a, roughness: 0.85, flatShading: true }));
      var a = (i / 7) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 1.15, h + 0.15, Math.sin(a) * 1.15);
      leaf.rotation.z = Math.cos(a) * 0.9;
      leaf.rotation.x = -Math.sin(a) * 0.9;
      leaf.castShadow = true;
      g.add(leaf);
    }
    g.position.set(x, 0, z);
    g.rotation.y = Math.random() * 3;
    scene.add(g);
  }
  for (var pz = -10; pz > -70; pz -= 14) {
    palm(-11.5 + Math.random() * 1.6, pz, 6 + Math.random() * 2.4);
    palm(11.5 - Math.random() * 1.6, pz - 6, 6 + Math.random() * 2.4);
  }

  // torches along the causeway with flame sprites
  function radialTex(inner, outer) {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, outer);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    return t;
  }
  var flameMat = new T.MeshBasicMaterial({
    map: radialTex('rgba(255,246,214,1)', 'rgba(255,150,50,0.85)'),
    transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide
  });
  var flames = [];
  for (var tz = -4; tz > -70; tz -= 11) {
    [-5.6, 5.6].forEach(function (tx) {
      var post = new T.Mesh(new T.CylinderGeometry(0.1, 0.13, 2.4, 6), matWood);
      post.position.set(tx, 1.2, tz); post.castShadow = true;
      scene.add(post);
      var bowl = new T.Mesh(new T.SphereGeometry(0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), matStoneWarm);
      bowl.position.set(tx, 2.45, tz); bowl.rotation.x = Math.PI;
      scene.add(bowl);
      var fl = new T.Mesh(new T.PlaneGeometry(0.85, 1.15), flameMat);
      fl.position.set(tx, 2.95, tz);
      scene.add(fl);
      flames.push({ m: fl, ph: Math.random() * 6.28 });
    });
  }
  // only a few real point lights, near the gate
  var torchLights = [];
  for (var li = 0; li < 3; li++) {
    var L = new T.PointLight(0xffb060, 1.5, 20, 1.6);
    L.position.set(li % 2 ? 5.6 : -5.6, 3.0, -4 - li * 11);
    scene.add(L);
    torchLights.push(L);
  }

  // ---------------------------------------------------------------- enemies
  var matRobe1 = new T.MeshStandardMaterial({ color: 0x3a4a6b, roughness: 0.9 });
  var matRobe2 = new T.MeshStandardMaterial({ color: 0x6b3a34, roughness: 0.9 });
  var matRobe3 = new T.MeshStandardMaterial({ color: 0x2f2a24, roughness: 0.95 });
  var matSkin = new T.MeshStandardMaterial({ color: 0x8a5a3b, roughness: 0.85 });
  var matBronze = new T.MeshStandardMaterial({ color: 0xb08a3a, roughness: 0.45, metalness: 0.6 });

  var enemies = [];
  function makeEnemy(kind) {
    var g = new T.Group();
    var robe = kind === 3 ? matRobe3 : (kind === 2 ? matRobe2 : matRobe1);
    var scale = kind === 3 ? 1.28 : (kind === 2 ? 1.12 : 1);
    var body = new T.Mesh(new T.CapsuleGeometry ? new T.CapsuleGeometry(0.34, 0.85, 4, 10) : new T.CylinderGeometry(0.34, 0.34, 1.2, 10), robe);
    body.position.y = 0.95; body.castShadow = true;
    g.add(body);
    var head = new T.Mesh(new T.SphereGeometry(0.27, 14, 12), matSkin);
    head.position.y = 1.72; head.castShadow = true;
    g.add(head);
    var hood = new T.Mesh(new T.SphereGeometry(0.31, 12, 10, 0, Math.PI * 2, 0, Math.PI / 1.7), robe);
    hood.position.y = 1.78; hood.castShadow = true;
    g.add(hood);
    var spear = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 2.5, 6), matWood);
    spear.position.set(0.42, 1.25, 0.1);
    spear.rotation.z = 0.16;
    spear.castShadow = true;
    g.add(spear);
    var tip = new T.Mesh(new T.ConeGeometry(0.11, 0.42, 6), matBronze);
    tip.position.set(0.42, 2.5, 0.1);
    g.add(tip);
    g.scale.setScalar(scale);
    g.userData = { kind: kind, hp: kind === 3 ? 3 : (kind === 2 ? 2 : 1), maxHp: kind === 3 ? 3 : (kind === 2 ? 2 : 1) };
    return g;
  }

  function spawnEnemy(kind, lane) {
    var g = makeEnemy(kind);
    var x = LANES[lane];
    g.position.set(x, 0, -34 - Math.random() * 7);
    g.userData.lane = lane;
    g.userData.speed = (kind === 3 ? 2.0 : kind === 2 ? 2.5 : 3.1) * G.speedMul * (1 + G.wave * 0.035);
    g.userData.bob = Math.random() * 6.28;
    scene.add(g);
    enemies.push(g);
  }

  // ---------------------------------------------------------------- arrows
  var arrows = [];
  var arrowGeo = new T.CylinderGeometry(0.035, 0.035, 1.15, 5);
  var arrowMat = new T.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.7 });

  function shootAt(target) {
    if (G.mode !== 'race' || G.cool > 0) return false;
    G.cool = 0.26;
    var from = new T.Vector3(0, 2.1, 6.4);
    var a = new T.Mesh(arrowGeo, arrowMat);
    a.position.copy(from);
    scene.add(a);
    arrows.push({ m: a, target: target, life: 0 });
    G.shots++;
    return true;
  }

  // ---------------------------------------------------------------- progress
  var LV = [
    { ar: 'بوابة الكرنك', en: 'Karnak Gate', waves: 4, speed: 1.0, gap: 1.35, kinds: [1] },
    { ar: 'طريق الكباش', en: 'Avenue of Sphinxes', waves: 5, speed: 1.08, gap: 1.25, kinds: [1, 1, 2] },
    { ar: 'صالة الأعمدة', en: 'Hypostyle Hall', waves: 6, speed: 1.16, gap: 1.15, kinds: [1, 2, 2] },
    { ar: 'الفناء الأول', en: 'First Courtyard', waves: 7, speed: 1.24, gap: 1.05, kinds: [1, 2, 3] },
    { ar: 'الصرح الشمالي', en: 'Northern Pylon', waves: 8, speed: 1.32, gap: 0.95, kinds: [2, 3, 3] },
    { ar: 'قدس الأقداس', en: 'Holy of Holies', waves: 10, speed: 1.42, gap: 0.85, kinds: [2, 3, 3, 3] }
  ];
  var progress = { unlocked: 0, stars: {}, best: {} };
  try {
    var raw = localStorage.getItem('luxor.guardian.v2');
    if (raw) progress = JSON.parse(raw);
  } catch (e) {}
  if (!progress.stars) progress.stars = {};
  if (!progress.best) progress.best = {};
  function saveProgress() {
    try { localStorage.setItem('luxor.guardian.v2', JSON.stringify(progress)); } catch (e) {}
  }

  // ---------------------------------------------------------------- language
  var LANG = 'ar';
  var TXT = {
    ar: {
      hearts: 'القلوب', wave: 'الموجة', level: 'المرحلة', tapShoot: 'اضغط على الغازي عشان ترميه بالسهم',
      gateHeld: 'البوابة صمدت!', gateLost: 'الغزاة دخلوا البوابة',
      kills: 'قتلت', shots: 'أسهم', stars: 'النجوم', next: 'المرحلة اللي بعدها', retry: 'جرّب تاني',
      menu: 'اختيار المرحلة', notPlayed: 'لسه ما اتدافعتش', bestScore: 'أحسن نتيجة',
      waveIn: 'الموجة اللي بعدها', waves: 'موجات', locked: 'مقفولة'
    },
    en: {
      hearts: 'Hearts', wave: 'Wave', level: 'Level', tapShoot: 'Tap an invader to loose an arrow',
      gateHeld: 'The gate held!', gateLost: 'The invaders broke through',
      kills: 'Kills', shots: 'Arrows', stars: 'Stars', next: 'Next stage', retry: 'Try again',
      menu: 'Stage select', notPlayed: 'not defended yet', bestScore: 'best score',
      waveIn: 'Next wave in', waves: 'waves', locked: 'locked'
    }
  };
  function txt(a, b) { return LANG === 'ar' ? a : b; }
  function num(n) {
    var s = String(n);
    if (LANG !== 'ar') return s;
    return s.replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }

  // ---------------------------------------------------------------- state
  var G = {
    mode: 'menu', level: 0, wave: 0, wavesTotal: 0, hearts: 3, kills: 0, shots: 0,
    score: 0, speedMul: 1, gapMul: 1, kinds: [1], cool: 0, spawnQueue: [], spawnTimer: 0,
    waveActive: false, waveGap: 0, heartsLost: 0
  };

  var elHud = document.getElementById('hud');
  var elMenu = document.getElementById('scMenu');
  var elEnd = document.getElementById('scEnd');
  var elGrid = document.getElementById('lvGrid');
  var hLevel = document.getElementById('hLevel');
  var hLevels = document.getElementById('hLevels');
  var hWave = document.getElementById('hWave');
  var hHearts = document.getElementById('hHearts');
  var hProg = document.getElementById('hProg');
  var hHint = document.getElementById('hHint');

  function show(el, on) { if (el) el.classList.toggle('on', !!on); }

  function renderMenu() {
    if (!elGrid) return;
    var html = '';
    for (var i = 0; i < LV.length; i++) {
      var locked = i > (progress.unlocked || 0);
      var st = progress.stars[i] || 0;
      var stars = st ? '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st) : '☆☆☆';
      html += '<button class="lv' + (locked ? ' locked' : '') + (i === (progress.unlocked || 0) ? ' next' : '') + '" data-i="' + i + '">' +
        (locked ? '<span class="lock">🔒</span>' : '') +
        '<div class="n">' + txt('المرحلة', 'STAGE') + ' ' + num(i + 1) + '</div>' +
        '<div class="nm">' + txt(LV[i].ar, LV[i].en) + '</div>' +
        '<div class="stars">' + (locked ? '☆☆☆' : stars) + '</div>' +
        '<div class="best">' + num(LV[i].waves) + ' ' + txt('موجات', 'waves') + ' · ' +
        (progress.best[i] ? num(progress.best[i]) + ' ' + txt('نقطة', 'pts') : txt('لسه ما اتدافعتش', 'not defended yet')) +
        '</div></button>';
    }
    elGrid.innerHTML = html;
    var btns = elGrid.querySelectorAll('.lv');
    for (var k = 0; k < btns.length; k++) {
      btns[k].addEventListener('click', function (e) {
        var idx = +e.currentTarget.getAttribute('data-i');
        if (idx > (progress.unlocked || 0)) return;
        startLevel(idx);
      });
    }
  }

  function updateHud() {
    if (hLevel) hLevel.textContent = num(G.level + 1);
    if (hLevels) hLevels.textContent = num(LV.length);
    if (hWave) hWave.textContent = txt('الموجة', 'Wave') + ' ' + num(Math.min(G.wave + 1, G.wavesTotal)) + ' / ' + num(G.wavesTotal);
    if (hHearts) {
      var s = '';
      for (var i = 0; i < 3; i++) s += i < G.hearts ? '♥' : '♡';
      hHearts.textContent = s;
    }
    if (hProg) hProg.style.width = Math.round(100 * (G.wave / Math.max(1, G.wavesTotal))) + '%';
  }

  function clearField() {
    for (var i = 0; i < enemies.length; i++) scene.remove(enemies[i]);
    enemies.length = 0;
    for (var j = 0; j < arrows.length; j++) scene.remove(arrows[j].m);
    arrows.length = 0;
  }

  function startLevel(i) {
    G.level = i;
    G.mode = 'race';
    G.wave = 0;
    G.wavesTotal = LV[i].waves;
    G.hearts = 3;
    G.heartsLost = 0;
    G.kills = 0;
    G.shots = 0;
    G.score = 0;
    G.speedMul = LV[i].speed;
    G.gapMul = LV[i].gap;
    G.kinds = LV[i].kinds;
    G.cool = 0;
    G.spawnQueue = [];
    G.spawnTimer = 0;
    G.waveActive = false;
    G.waveGap = 1.2;
    clearField();
    show(elMenu, false);
    show(elEnd, false);
    show(elHud, true);
    if (hHint) { hHint.style.opacity = '1'; }
    updateHud();
  }

  function startWave() {
    var count = 4 + Math.round(G.wave * 1.2) + Math.round(G.level * 1.1);
    G.spawnQueue = [];
    for (var i = 0; i < count; i++) {
      G.spawnQueue.push({ kind: G.kinds[Math.floor(Math.random() * G.kinds.length)], lane: Math.floor(Math.random() * 3) });
    }
    G.spawnTimer = 0;
    G.waveActive = true;
  }

  function endLevel(won) {
    G.mode = 'end';
    var stars = 0;
    if (won) stars = G.heartsLost === 0 ? 3 : (G.heartsLost === 1 ? 2 : 1);
    if (won) {
      if ((progress.stars[G.level] || 0) < stars) progress.stars[G.level] = stars;
      if (!progress.best[G.level] || progress.best[G.level] < G.score) progress.best[G.level] = G.score;
      if (G.level >= (progress.unlocked || 0)) progress.unlocked = Math.min(LV.length - 1, G.level + 1);
      saveProgress();
    }
    var title = document.getElementById('endTitle');
    if (title) title.textContent = won ? txt(TXT.ar.gateHeld, TXT.en.gateHeld) : txt(TXT.ar.gateLost, TXT.en.gateLost);
    var starsEl = document.getElementById('endStars');
    if (starsEl) starsEl.textContent = stars ? '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars) : '☆☆☆';
    var st = document.getElementById('endStats');
    if (st) {
      st.innerHTML = txt(TXT.ar.kills, TXT.en.kills) + ': ' + num(G.kills) + '<br>' +
        txt(TXT.ar.shots, TXT.en.shots) + ': ' + num(G.shots) + '<br>' +
        txt('النقطة', 'Score') + ': ' + num(G.score);
    }
    var bn = document.getElementById('btnNext');
    if (bn) bn.style.display = (won && G.level < LV.length - 1) ? 'block' : 'none';
    show(elHud, false);
    show(elEnd, true);
  }

  // ---------------------------------------------------------------- input
  var raycaster = new T.Raycaster();
  var ndc = new T.Vector2();
  function enemyAt(clientX, clientY) {
    var r = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    var hits = raycaster.intersectObjects(enemies, true);
    if (hits.length) {
      var o = hits[0].object;
      while (o && enemies.indexOf(o) === -1) o = o.parent;
      if (o) return o;
    }
    // fallback: nearest enemy on screen to the tap point
    var best = null, bestD = 1e9;
    for (var i = 0; i < enemies.length; i++) {
      var p = enemies[i].position.clone();
      p.y += 1.1;
      p.project(camera);
      var sx = (p.x * 0.5 + 0.5) * r.width + r.left;
      var sy = (-p.y * 0.5 + 0.5) * r.height + r.top;
      var d = Math.hypot(sx - clientX, sy - clientY);
      if (d < bestD) { bestD = d; best = enemies[i]; }
    }
    if (best && bestD < 90) return best;
    return null;
  }

  function bindInput() {
    var el = renderer.domElement;
    function fire(x, y) {
      if (G.mode !== 'race') return;
      var e = enemyAt(x, y);
      if (e) shootAt(e);
    }
    el.addEventListener('touchstart', function (e) {
      var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
      e.preventDefault();
      fire(t.clientX, t.clientY);
    }, { passive: false });
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      fire(e.clientX, e.clientY);
    }, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (G.mode !== 'race') return;
      if (e.key === ' ' || e.key === 'ArrowUp') {
        // shoot the closest enemy to the gate
        var best = null, bz = -1e9;
        for (var i = 0; i < enemies.length; i++) if (enemies[i].position.z > bz) { bz = enemies[i].position.z; best = enemies[i]; }
        if (best) shootAt(best);
      }
    });
  }

  (function bindUi() {
    var bLang = document.getElementById('btnLang');
    if (bLang) bLang.addEventListener('click', function () {
      LANG = LANG === 'ar' ? 'en' : 'ar';
      document.documentElement.lang = LANG;
      document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
      bLang.textContent = LANG === 'ar' ? 'EN' : 'ع';
      renderMenu();
      if (G.mode === 'race') updateHud();
      if (hHint) hHint.textContent = txt(TXT.ar.tapShoot, TXT.en.tapShoot);
    });
    var bn = document.getElementById('btnNext');
    if (bn) bn.addEventListener('click', function () { startLevel(Math.min(LV.length - 1, G.level + 1)); });
    var br = document.getElementById('btnRetry');
    if (br) br.addEventListener('click', function () { startLevel(G.level); });
    var bm = document.getElementById('btnMenu');
    if (bm) bm.addEventListener('click', function () {
      G.mode = 'menu';
      clearField();
      show(elEnd, false);
      show(elHud, false);
      renderMenu();
      show(elMenu, true);
    });
  })();

  bindInput();

  // ---------------------------------------------------------------- bloom
  var W = 1, H = 1;
  var rtScene = new T.WebGLRenderTarget(2, 2, { minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  rtScene.texture.encoding = T.sRGBEncoding;
  var rtA = new T.WebGLRenderTarget(2, 2, { minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  var rtB = new T.WebGLRenderTarget(2, 2, { minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  var quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  var quad = new T.Mesh(new T.PlaneGeometry(2, 2), null);
  var quadScene = new T.Scene();
  quadScene.add(quad);
  var brightMat = new T.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, thr: { value: 0.72 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }',
    fragmentShader: ['uniform sampler2D tDiffuse; uniform float thr; varying vec2 vUv;',
      'void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;',
      ' float l = max(max(c.r,c.g),c.b); float k = smoothstep(thr, thr+0.30, l);',
      ' gl_FragColor = vec4(c*k, 1.0); }'].join('\n')
  });
  var blurMat = new T.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, dir: { value: new T.Vector2(1, 0) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }',
    fragmentShader: ['uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;',
      'void main(){ vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227;',
      ' s += (texture2D(tDiffuse, vUv + dir*1.3846).rgb + texture2D(tDiffuse, vUv - dir*1.3846).rgb) * 0.3162;',
      ' s += (texture2D(tDiffuse, vUv + dir*3.2308).rgb + texture2D(tDiffuse, vUv - dir*3.2308).rgb) * 0.0702;',
      ' gl_FragColor = vec4(s, 1.0); }'].join('\n')
  });
  var compMat = new T.ShaderMaterial({
    uniforms: { tScene: { value: null }, tBloom: { value: null }, amt: { value: 0.55 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }',
    fragmentShader: ['uniform sampler2D tScene, tBloom; uniform float amt; varying vec2 vUv;',
      'void main(){ vec3 c = texture2D(tScene, vUv).rgb; vec3 b = texture2D(tBloom, vUv).rgb;',
      ' gl_FragColor = vec4(c + b*amt, 1.0); }'].join('\n')
  });

  function resize() {
    W = Math.floor(window.innerWidth * DPR);
    H = Math.floor(window.innerHeight * DPR);
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    rtScene.setSize(W, H);
    var bw = Math.max(2, Math.floor(W / 4)), bh = Math.max(2, Math.floor(H / 4));
    rtA.setSize(bw, bh);
    rtB.setSize(bw, bh);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------------------------------------------------------------- loop
  var clock = new T.Clock();
  var camPos = new T.Vector3(0, 6.4, 13);
  var camLook = new T.Vector3(0, 2.4, -20);
  var tmpV = new T.Vector3();

  function frame() {
    var dt = Math.min(0.05, clock.getDelta());
    var t = performance.now() / 1000;

    if (G.mode === 'race') {
      G.cool = Math.max(0, G.cool - dt);

      // wave flow
      if (!G.waveActive) {
        G.waveGap -= dt;
        if (G.waveGap <= 0) {
          if (G.wave >= G.wavesTotal) { endLevel(true); }
          else { startWave(); G.wave++; updateHud(); }
        }
      } else {
        if (G.spawnQueue.length) {
          G.spawnTimer -= dt;
          if (G.spawnTimer <= 0) {
            var q = G.spawnQueue.shift();
            spawnEnemy(q.kind, q.lane);
            G.spawnTimer = G.gapMul * (0.55 + Math.random() * 0.45) * (1 - Math.min(0.3, G.wave * 0.02));
          }
        } else if (enemies.length === 0) {
          G.waveActive = false;
          G.waveGap = 2.0;
          G.score += 25;
        }
      }

      // enemies advance
      for (var i = enemies.length - 1; i >= 0; i--) {
        var e = enemies[i];
        e.position.z += e.userData.speed * dt;
        e.userData.bob += dt * 7;
        e.position.y = Math.abs(Math.sin(e.userData.bob)) * 0.06;
        e.rotation.z = Math.sin(e.userData.bob * 0.5) * 0.03;
        if (e.position.z > 3.4) {
          scene.remove(e);
          enemies.splice(i, 1);
          G.hearts--;
          G.heartsLost++;
          updateHud();
          if (G.hearts <= 0) { endLevel(false); }
        }
      }

      // arrows fly
      for (var j = arrows.length - 1; j >= 0; j--) {
        var ar = arrows[j];
        ar.life += dt;
        var tgt = ar.target;
        var alive = tgt && enemies.indexOf(tgt) !== -1;
        tmpV.set(alive ? tgt.position.x : ar.m.position.x, alive ? tgt.position.y + 1.1 : ar.m.position.y, alive ? tgt.position.z : ar.m.position.z - 40);
        var dir = tmpV.clone().sub(ar.m.position);
        var dist = dir.length();
        if (dist < 0.9) {
          scene.remove(ar.m);
          arrows.splice(j, 1);
          if (alive) {
            tgt.userData.hp--;
            if (tgt.userData.hp <= 0) {
              scene.remove(tgt);
              var idx = enemies.indexOf(tgt);
              if (idx !== -1) enemies.splice(idx, 1);
              G.kills++;
              G.score += tgt.userData.kind === 3 ? 40 : (tgt.userData.kind === 2 ? 25 : 15);
            } else {
              tgt.scale.multiplyScalar(0.96);
            }
          }
          continue;
        }
        dir.normalize();
        ar.m.position.addScaledVector(dir, Math.min(dist, 52 * dt));
        ar.m.lookAt(tmpV);
        ar.m.rotateX(Math.PI / 2);
        if (ar.life > 2.4) { scene.remove(ar.m); arrows.splice(j, 1); }
      }
    }

    // flame flicker
    for (var f = 0; f < flames.length; f++) {
      var fl = flames[f];
      var k = 0.85 + 0.3 * Math.sin(t * 9 + fl.ph);
      fl.m.scale.set(0.9 + 0.16 * Math.sin(t * 7 + fl.ph), k, 1);
      fl.m.material.opacity = 0.8 + 0.15 * Math.sin(t * 11 + fl.ph);
    }

    // camera: natural view down the avenue from behind the gate
    camPos.set(Math.sin(t * 0.12) * 0.8, 6.35 + Math.sin(t * 0.3) * 0.1, 13.0);
    camera.position.lerp(camPos, Math.min(1, dt * 2.2));
    camLook.set(0, 2.6, -24);
    camera.lookAt(camLook);

    if (G.mode === 'race') updateHud();

    renderer.setRenderTarget(rtScene);
    renderer.render(scene, camera);

    quad.material = brightMat;
    brightMat.uniforms.tDiffuse.value = rtScene.texture;
    renderer.setRenderTarget(rtA);
    renderer.render(quadScene, quadCam);

    quad.material = blurMat;
    blurMat.uniforms.tDiffuse.value = rtA.texture;
    blurMat.uniforms.dir.value.set(1.4 / (W / 4), 0);
    renderer.setRenderTarget(rtB);
    renderer.render(quadScene, quadCam);

    blurMat.uniforms.tDiffuse.value = rtB.texture;
    blurMat.uniforms.dir.value.set(0, 1.4 / (H / 4));
    renderer.setRenderTarget(rtA);
    renderer.render(quadScene, quadCam);

    quad.material = compMat;
    compMat.uniforms.tScene.value = rtScene.texture;
    compMat.uniforms.tBloom.value = rtA.texture;
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCam);

    if (!window.__ready) {
      window.__ready = 1;
      var l = document.getElementById('load');
      if (l) l.classList.add('gone');
      document.title = 'ready ' + BUILD;
    }
    requestAnimationFrame(frame);
  }

  // test/debug hook
  window.__guardian = {
    build: BUILD,
    mode: function () { return G.mode; },
    level: function () { return G.level; },
    wave: function () { return G.wave; },
    hearts: function () { return G.hearts; },
    enemies: function () { return enemies.length; },
    kills: function () { return G.kills; },
    shots: function () { return G.shots; },
    score: function () { return G.score; },
    sky: function () { return scene.background && scene.background.isTexture ? 'texture' : 'colour'; },
    start: function (i) { startLevel(i); },
    shootNearest: function () {
      var best = null, bz = -1e9;
      for (var i = 0; i < enemies.length; i++) if (enemies[i].position.z > bz) { bz = enemies[i].position.z; best = enemies[i]; }
      return best ? shootAt(best) : false;
    },
    enemyScreen: function () {
      if (!enemies.length) return null;
      var e = enemies[0], p = e.position.clone();
      p.y += 1.1; p.project(camera);
      var r = renderer.domElement.getBoundingClientRect();
      return { x: (p.x * 0.5 + 0.5) * r.width + r.left, y: (-p.y * 0.5 + 0.5) * r.height + r.top };
    }
  };
  renderMenu();
  show(elMenu, true);
  updateHud();
  frame();

})();

/* in-play exit: returns to the level screen */
(function(){
  function wire(){
    var bb=document.getElementById('btnBack'), bm=document.getElementById('btnMenu');
    if(!bb||!bm) return;
    ['touchstart','pointerdown','mousedown'].forEach(function(t){
      bb.addEventListener(t,function(e){e.stopPropagation();},{passive:true});
    });
    bb.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();bm.click();});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',wire); else setTimeout(wire,0);
})();
