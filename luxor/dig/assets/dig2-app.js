/* كنوز البر الغربي — West Bank dig
   Tap the sand squares, uncover the pieces, fill the site.
   CC0 PBR maps, HDRI sky, shadowed sun, ACES tone mapping and bloom. */
(function () {
  'use strict';
  var T = window.THREE;
  var BUILD = 1;

  function fail(msg) {
    var f = document.getElementById('fail');
    if (f) f.style.display = 'grid';
    var l = document.getElementById('load');
    if (l) l.classList.add('gone');
    console.error('[dig]', msg);
  }
  if (!T) { fail('three missing'); return; }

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
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  var scene = new T.Scene();
  scene.fog = new T.FogExp2(0xd8c3a0, 0.016);
  var camera = new T.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 12.0, 11.8);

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
  function pbr(map, nor, rx, ry, color, rough, metal) {
    var m = new T.MeshStandardMaterial({
      color: color === undefined ? 0xffffff : color,
      roughness: rough === undefined ? 0.9 : rough,
      metalness: metal || 0
    });
    if (map) m.map = tex(map, true, rx, ry);
    if (nor) m.normalMap = tex(nor, false, rx, ry);
    return m;
  }

  var skyTex = LDR.load(BASE + 'sky.jpg');
  skyTex.mapping = T.EquirectangularReflectionMapping;
  skyTex.encoding = T.sRGBEncoding;
  var pmrem = new T.PMREMGenerator(renderer);
  scene.background = new T.Color(0x9fb6cf);
  var skyDone = false;
  function applySky() {
    if (skyDone || !skyTex.image || !skyTex.image.width) return;
    skyDone = true;
    scene.background = skyTex;
    try { scene.environment = pmrem.fromEquirectangular(skyTex).texture; } catch (e) {}
  }
  skyTex.addEventListener('load', applySky);
  var skyPoll = setInterval(function () { applySky(); if (skyDone) clearInterval(skyPoll); }, 300);

  scene.add(new T.HemisphereLight(0xcfe0f0, 0xa08050, 0.9));
  var sun = new T.DirectionalLight(0xffe8bd, 2.6);
  sun.position.set(-12, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  // desert floor and the excavation pit
  var matSand = pbr('sand_diff.jpg', 'sand_nor.jpg', 18, 18, 0xb89668, 0.97);
  var matStone = pbr('stone_diff.jpg', 'stone_nor.jpg', 4, 1, 0x9d8763, 0.95);
  var matWood = pbr('wood_diff.jpg', 'wood_nor.jpg', 1, 2, 0x7a5a38, 0.85);
  var matRock = pbr('rock_diff.jpg', 'rock_nor.jpg', 2, 2, 0xa08a68, 0.95);

  var ground = new T.Mesh(new T.PlaneGeometry(120, 120), matSand);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.42;
  ground.receiveShadow = true;
  scene.add(ground);

  // pit walls
  var pitW = 8.4;
  [[0, 0.0, -pitW / 2], [0, 0.0, pitW / 2]].forEach(function (p, i) {
    var w = new T.Mesh(new T.BoxGeometry(pitW + 0.8, 0.9, 0.4), matStone);
    w.position.set(p[0], 0.02, p[2]);
    w.castShadow = true; w.receiveShadow = true;
    scene.add(w);
  });
  [-1, 1].forEach(function (s) {
    var w = new T.Mesh(new T.BoxGeometry(0.4, 0.9, pitW + 0.8), matStone);
    w.position.set(s * (pitW / 2), 0.02, 0);
    w.castShadow = true; w.receiveShadow = true;
    scene.add(w);
  });

  // tools beside the pit
  function tool(x, z, rot, len) {
    var h = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, len, 6), matWood);
    h.position.set(x, 0.12, z);
    h.rotation.z = Math.PI / 2;
    h.rotation.y = rot;
    h.castShadow = true;
    scene.add(h);
    var head = new T.Mesh(new T.BoxGeometry(0.34, 0.1, 0.18), matRock);
    head.position.set(x + Math.cos(rot) * len / 2, 0.14, z - Math.sin(rot) * len / 2);
    head.rotation.y = rot;
    head.castShadow = true;
    scene.add(head);
  }
  tool(-5.4, 2.6, 0.4, 1.5);
  tool(5.2, 3.0, -0.3, 1.5);

  // palms at the edge of the dig
  var matPalm = pbr('palm_diff.jpg', 'palm_nor.jpg', 1, 2, 0x8f7a4a, 0.9);
  function palm(x, z, h) {
    var g = new T.Group();
    var trunk = new T.Mesh(new T.CylinderGeometry(0.2, 0.32, h, 8), matPalm);
    trunk.position.y = h / 2; trunk.castShadow = true;
    g.add(trunk);
    for (var i = 0; i < 7; i++) {
      var leaf = new T.Mesh(new T.ConeGeometry(0.38, 2.6, 5), new T.MeshStandardMaterial({ color: 0x5d7a3a, roughness: 0.85, flatShading: true }));
      var a = (i / 7) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 1.05, h + 0.12, Math.sin(a) * 1.05);
      leaf.rotation.z = Math.cos(a) * 0.9;
      leaf.rotation.x = -Math.sin(a) * 0.9;
      leaf.castShadow = true;
      g.add(leaf);
    }
    g.position.set(x, -0.42, z);
    scene.add(g);
  }
  palm(-8.5, -3, 6.4);
  palm(8.8, -5, 7.1);
  palm(-9.5, 6, 5.6);

  // scattered rocks and a broken pot for scale
  for (var ri = 0; ri < 9; ri++) {
    var rk = new T.Mesh(new T.DodecahedronGeometry(0.18 + Math.random() * 0.22, 0), matRock);
    var ang = Math.random() * Math.PI * 2, rad = 6 + Math.random() * 5;
    rk.position.set(Math.cos(ang) * rad, -0.3, Math.sin(ang) * rad);
    rk.rotation.set(Math.random(), Math.random(), Math.random());
    rk.castShadow = true; rk.receiveShadow = true;
    scene.add(rk);
  }
  var brokenPot = new T.Mesh(new T.CylinderGeometry(0.34, 0.26, 0.55, 12, 1, true), new T.MeshStandardMaterial({ color: 0xa9743f, roughness: 0.9, side: T.DoubleSide }));
  brokenPot.position.set(-5.2, -0.14, -3.4);
  brokenPot.rotation.z = 0.32;
  brokenPot.castShadow = true;
  scene.add(brokenPot);

  // ---------------------------------------------------------------- dig grid
  var GRID = 5;
  var TILE = 1.5;
  var cells = [];
  var cellGeo = new T.BoxGeometry(TILE * 0.94, 0.34, TILE * 0.94);
  var matSandTop = pbr('sand_diff.jpg', 'sand_nor.jpg', 1, 1, 0xe8d2a6, 0.98);
  var matHole = new T.MeshStandardMaterial({ color: 0x2b1f14, roughness: 1.0 });

  function buildGrid(n) {
    cells.forEach(function (c) {
      scene.remove(c.mesh);
      if (c.piece) scene.remove(c.piece);
    });
    cells.length = 0;
    GRID = n;
    var span = (GRID - 1) * TILE;
    for (var r = 0; r < GRID; r++) {
      for (var c = 0; c < GRID; c++) {
        var m = new T.Mesh(cellGeo, matSandTop);
        m.position.set(c * TILE - span / 2, 0.17, r * TILE - span / 2);
        m.receiveShadow = true;
        m.castShadow = true;
        scene.add(m);
        cells.push({ mesh: m, r: r, c: c, dug: false, piece: null, rise: 0 });
      }
    }
  }

  // artifacts
  function makePiece(kind) {
    var g = new T.Group();
    var matClay = new T.MeshStandardMaterial({ color: 0x8f5327, roughness: 0.88 });
    var matGoldP = new T.MeshStandardMaterial({ color: 0xd8b25a, roughness: 0.35, metalness: 0.8 });
    if (kind === 0) {          // amphora
      var body = new T.Mesh(new T.SphereGeometry(0.3, 14, 12), matClay);
      body.scale.y = 1.35; body.position.y = 0.42;
      g.add(body);
      var neck = new T.Mesh(new T.CylinderGeometry(0.1, 0.14, 0.26, 10), matClay);
      neck.position.y = 0.76;
      g.add(neck);
    } else if (kind === 1) {   // ushabti figure
      var body2 = new T.Mesh(new T.CapsuleGeometry ? new T.CapsuleGeometry(0.12, 0.34, 4, 8) : new T.CylinderGeometry(0.12, 0.12, 0.5, 8), matClay);
      body2.position.y = 0.36;
      g.add(body2);
      var head2 = new T.Mesh(new T.SphereGeometry(0.11, 12, 10), matClay);
      head2.position.y = 0.66;
      g.add(head2);
    } else if (kind === 2) {   // scarab amulet
      var s2 = new T.Mesh(new T.SphereGeometry(0.2, 14, 10), matGoldP);
      s2.scale.set(1.25, 0.6, 1);
      s2.position.y = 0.2;
      g.add(s2);
    } else {                   // painted jar
      var j = new T.Mesh(new T.CylinderGeometry(0.16, 0.24, 0.52, 12), matClay);
      j.position.y = 0.28;
      g.add(j);
      var band = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.08, 12), matGoldP);
      band.position.y = 0.4;
      g.add(band);
    }
    g.scale.setScalar(1.45);
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }

  // ---------------------------------------------------------------- levels
  var LV = [
    { ar: 'دير المدينة', en: 'Deir el-Medina', grid: 4, pieces: 2, digs: 9, par: 6 },
    { ar: 'ذراع أبو النجا', en: 'Dra Abu el-Naga', grid: 4, pieces: 3, digs: 11, par: 8 },
    { ar: 'قرنة مرعي', en: 'Qurna Marai', grid: 5, pieces: 3, digs: 14, par: 10 },
    { ar: 'وادي الملوك', en: 'Valley of the Kings', grid: 5, pieces: 4, digs: 17, par: 13 },
    { ar: 'الدير البحري', en: 'Deir el-Bahari', grid: 6, pieces: 4, digs: 21, par: 16 },
    { ar: 'البر الغربي', en: 'The West Bank', grid: 6, pieces: 5, digs: 25, par: 20 }
  ];
  var progress = { unlocked: 0, stars: {}, best: {} };
  try {
    var rawP = localStorage.getItem('luxor.dig.v2');
    if (rawP) progress = JSON.parse(rawP);
  } catch (e) {}
  if (!progress.stars) progress.stars = {};
  if (!progress.best) progress.best = {};
  function saveProgress() {
    try { localStorage.setItem('luxor.dig.v2', JSON.stringify(progress)); } catch (e) {}
  }

  var LANG = 'ar';
  var TXT = {
    ar: {
      digs: 'حفريات', finds: 'مكتشفات', site: 'الموقع', tap: 'اضغط على الرملة عشان تحفر',
      near: 'قريب!', far: 'بعيد…', siteDone: 'الموقع خلص!', noDigs: 'نفدت الحفريات',
      next: 'الموقع اللي بعده', retry: 'جرّب تاني', menu: 'اختيار الموقع',
      notPlayed: 'لسه ما اتحفرش', locked: 'مقفول', pieces: 'قطع'
    },
    en: {
      digs: 'digs', finds: 'finds', site: 'Site', tap: 'Tap a sand square to dig',
      near: 'Close!', far: 'Cold...', siteDone: 'Site cleared!', noDigs: 'Out of digs',
      next: 'Next site', retry: 'Try again', menu: 'Site select',
      notPlayed: 'not dug yet', locked: 'locked', pieces: 'pieces'
    }
  };
  function txt(a, b) { return LANG === 'ar' ? a : b; }
  function num(n) {
    var s = String(n);
    if (LANG !== 'ar') return s;
    return s.replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }

  var G = { mode: 'menu', level: 0, digs: 0, digsMax: 0, found: 0, total: 0, par: 6, grid: 4, heat: '' };

  var elHud = document.getElementById('hud');
  var elMenu = document.getElementById('scMenu');
  var elEnd = document.getElementById('scEnd');
  var elGrid = document.getElementById('lvGrid');
  var hLevel = document.getElementById('hLevel');
  var hLevels = document.getElementById('hLevels');
  var hDigs = document.getElementById('hDigs');
  var hFinds = document.getElementById('hFinds');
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
        '<div class="n">' + txt('الموقع', 'SITE') + ' ' + num(i + 1) + '</div>' +
        '<div class="nm">' + txt(LV[i].ar, LV[i].en) + '</div>' +
        '<div class="stars">' + (locked ? '☆☆☆' : stars) + '</div>' +
        '<div class="best">' + num(LV[i].pieces) + ' ' + txt('قطع', 'pieces') + ' · ' + num(LV[i].digs) + ' ' + txt('حفرية', 'digs') + ' · ' +
        (progress.best[i] !== undefined ? num(progress.best[i]) + ' ' + txt('حفريات', 'digs') : txt('لسه ما اتحفرش', 'not dug yet')) +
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
    if (hDigs) hDigs.textContent = num(G.digs) + '/' + num(G.digsMax);
    if (hFinds) hFinds.textContent = num(G.found) + '/' + num(G.total);
  }

  function startLevel(i) {
    G.level = i;
    G.mode = 'race';
    G.digsMax = LV[i].digs;
    G.digs = 0;
    G.found = 0;
    G.total = LV[i].pieces;
    G.par = LV[i].par;
    G.heat = '';
    buildGrid(LV[i].grid);
    camY = 3.2 + LV[i].grid * 1.75;
    camZ = 3.0 + LV[i].grid * 1.75;
    // bury the pieces
    var idx = [];
    for (var c = 0; c < cells.length; c++) idx.push(c);
    for (var s = idx.length - 1; s > 0; s--) {
      var j = Math.floor(Math.random() * (s + 1));
      var tmp = idx[s]; idx[s] = idx[j]; idx[j] = tmp;
    }
    for (var p = 0; p < G.total; p++) {
      var cell = cells[idx[p]];
      var piece = makePiece(Math.floor(Math.random() * 4));
      piece.position.set(cell.mesh.position.x, -0.9, cell.mesh.position.z);
      piece.visible = false;
      scene.add(piece);
      cell.piece = piece;
      cell.rise = 0;
    }
    show(elMenu, false);
    show(elEnd, false);
    show(elHud, true);
    if (hHint) { hHint.textContent = txt(TXT.ar.tap, TXT.en.tap); hHint.style.opacity = '1'; }
    updateHud();
  }

  function endLevel(won) {
    G.mode = 'end';
    var stars = 0;
    if (won) stars = G.digs <= G.par ? 3 : (G.digs <= Math.round(G.par * 1.5) ? 2 : 1);
    if (won) {
      if ((progress.stars[G.level] || 0) < stars) progress.stars[G.level] = stars;
      if (progress.best[G.level] === undefined || progress.best[G.level] > G.digs) progress.best[G.level] = G.digs;
      if (G.level >= (progress.unlocked || 0)) progress.unlocked = Math.min(LV.length - 1, G.level + 1);
      saveProgress();
    }
    var title = document.getElementById('endTitle');
    if (title) title.textContent = won ? txt(TXT.ar.siteDone, TXT.en.siteDone) : txt(TXT.ar.noDigs, TXT.en.noDigs);
    var starsEl = document.getElementById('endStars');
    if (starsEl) starsEl.textContent = stars ? '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars) : '☆☆☆';
    var st = document.getElementById('endStats');
    if (st) {
      st.innerHTML = txt(TXT.ar.finds, TXT.en.finds) + ': ' + num(G.found) + '/' + num(G.total) + '<br>' +
        txt(TXT.ar.digs, TXT.en.digs) + ': ' + num(G.digs);
    }
    var bn = document.getElementById('btnNext');
    if (bn) bn.style.display = (won && G.level < LV.length - 1) ? 'block' : 'none';
    show(elHud, false);
    show(elEnd, true);
  }

  // ---------------------------------------------------------------- digging
  var raycaster = new T.Raycaster();
  var ndc = new T.Vector2();
  var puffs = [];

  function puff(x, z) {
    var m = new T.Mesh(new T.SphereGeometry(0.3, 8, 6), new T.MeshStandardMaterial({ color: 0xd9c39c, transparent: true, opacity: 0.85, roughness: 1 }));
    m.position.set(x, 0.3, z);
    scene.add(m);
    puffs.push({ m: m, life: 0 });
  }

  function cellAt(cx, cy) {
    var r = renderer.domElement.getBoundingClientRect();
    ndc.x = ((cx - r.left) / r.width) * 2 - 1;
    ndc.y = -((cy - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    var hits = raycaster.intersectObjects(cells.map(function (c) { return c.mesh; }), false);
    if (!hits.length) return null;
    var m = hits[0].object;
    for (var i = 0; i < cells.length; i++) if (cells[i].mesh === m) return cells[i];
    return null;
  }

  function digCell(cell) {
    if (!cell || cell.dug || G.mode !== 'race') return false;
    cell.dug = true;
    G.digs++;
    cell.mesh.material = matHole;
    cell.mesh.position.y = 0.02;
    puff(cell.mesh.position.x, cell.mesh.position.z);
    if (cell.piece) {
      cell.piece.visible = true;
      cell.rise = 0.001;
      G.found++;
      G.heat = '';
    } else {
      // heat hint: how close is the nearest piece still buried
      var best = 99;
      for (var i = 0; i < cells.length; i++) {
        if (cells[i].piece && !cells[i].dug) {
          var d = Math.max(Math.abs(cells[i].r - cell.r), Math.abs(cells[i].c - cell.c));
          if (d < best) best = d;
        }
      }
      G.heat = best <= 1 ? txt(TXT.ar.near, TXT.en.near) : txt(TXT.ar.far, TXT.en.far);
    }
    updateHud();
    if (G.found >= G.total) { setTimeout(function () { endLevel(true); }, 700); }
    else if (G.digs >= G.digsMax) { setTimeout(function () { endLevel(false); }, 500); }
    return true;
  }

  function bindInput() {
    var el = renderer.domElement;
    function fire(x, y) {
      if (G.mode !== 'race') return;
      digCell(cellAt(x, y));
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
  }

  (function bindUi() {
    var bLang = document.getElementById('btnLang');
    if (bLang) bLang.addEventListener('click', function () {
      LANG = LANG === 'ar' ? 'en' : 'ar';
      document.documentElement.lang = LANG;
      document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
      bLang.textContent = LANG === 'ar' ? 'EN' : 'ع';
      renderMenu();
      updateHud();
    });
    var bn = document.getElementById('btnNext');
    if (bn) bn.addEventListener('click', function () { startLevel(Math.min(LV.length - 1, G.level + 1)); });
    var br = document.getElementById('btnRetry');
    if (br) br.addEventListener('click', function () { startLevel(G.level); });
    var bm = document.getElementById('btnMenu');
    if (bm) bm.addEventListener('click', function () {
      G.mode = 'menu';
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
    uniforms: { tDiffuse: { value: null }, thr: { value: 0.8 } },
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
    uniforms: { tScene: { value: null }, tBloom: { value: null }, amt: { value: 0.5 } },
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
  var camPos = new T.Vector3(0, 12.0, 11.8);
  var camY = 12.0, camZ = 11.8;

  function frame() {
    var dt = Math.min(0.05, clock.getDelta());
    var t = performance.now() / 1000;

    // pieces rise out of the sand
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      if (c.piece && c.rise > 0 && c.rise < 1) {
        c.rise = Math.min(1, c.rise + dt * 1.6);
        c.piece.position.y = -0.9 + 1.15 * (1 - Math.pow(1 - c.rise, 3));
        c.piece.rotation.y += dt * 0.8;
      }
    }
    // dust puffs
    for (var p = puffs.length - 1; p >= 0; p--) {
      var pf = puffs[p];
      pf.life += dt;
      pf.m.position.y += dt * 0.7;
      pf.m.scale.multiplyScalar(1 + dt * 0.9);
      pf.m.material.opacity = Math.max(0, 0.85 - pf.life * 1.1);
      if (pf.life > 0.9) { scene.remove(pf.m); puffs.splice(p, 1); }
    }
    if (hHint && G.mode === 'race') {
      hHint.textContent = G.heat || txt(TXT.ar.tap, TXT.en.tap);
    }

    camPos.set(Math.sin(t * 0.14) * 0.45, camY + Math.sin(t * 0.35) * 0.08, camZ);
    camera.position.lerp(camPos, Math.min(1, dt * 2.2));
    camera.lookAt(0, 0.15, 0);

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

  window.__dig = {
    build: BUILD,
    mode: function () { return G.mode; },
    digs: function () { return G.digs; },
    found: function () { return G.found; },
    total: function () { return G.total; },
    cells: function () { return cells.length; },
    heat: function () { return G.heat; },
    start: function (i) { startLevel(i); },
    cellScreen: function (i) {
      var c = cells[i];
      if (!c) return null;
      var p = new T.Vector3();
      c.mesh.getWorldPosition(p);
      p.project(camera);
      var r = renderer.domElement.getBoundingClientRect();
      return { x: (p.x * 0.5 + 0.5) * r.width + r.left, y: (-p.y * 0.5 + 0.5) * r.height + r.top };
    },
    buried: function () {
      return cells.map(function (c, i) { return c.piece ? i : -1; }).filter(function (i) { return i >= 0; });
    },
    digIndex: function (i) { return digCell(cells[i]); }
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
