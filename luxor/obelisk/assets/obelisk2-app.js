/* لغز المسلة — Luxor Obelisk Puzzle
   Turn the obelisk, match the glyphs on every face.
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
    console.error('[obelisk]', msg);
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
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  var scene = new T.Scene();
  scene.fog = new T.FogExp2(0xcbb08a, 0.014);
  var camera = new T.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 5.0, 17.5);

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

  // sky + light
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

  scene.add(new T.HemisphereLight(0xcfe0f0, 0x9a7f52, 0.95));
  var sun = new T.DirectionalLight(0xffe8bd, 2.6);
  sun.position.set(-14, 22, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -6;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  var sunTarget = new T.Object3D();
  sunTarget.position.set(0, 3, 0);
  scene.add(sunTarget);
  sun.target = sunTarget;

  // courtyard
  var matSand = pbr('sand_diff.jpg', 'sand_nor.jpg', 14, 14, 0xd6bb91, 0.97);
  var matStone = pbr('stone_diff.jpg', 'stone_nor.jpg', 4, 2, 0xcdb894, 0.92);
  var matGranite = pbr('rock_diff.jpg', 'rock_nor.jpg', 2, 6, 0xa8917a, 0.72, 0.05);
  matGranite.flatShading = true;
  var matGold = new T.MeshStandardMaterial({ color: 0xd8b25a, roughness: 0.28, metalness: 0.85, flatShading: true });

  var ground = new T.Mesh(new T.PlaneGeometry(90, 90), matSand);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  var plinth = new T.Mesh(new T.BoxGeometry(5.4, 1.1, 5.4), matStone);
  plinth.position.y = 0.55;
  plinth.castShadow = true; plinth.receiveShadow = true;
  scene.add(plinth);

  // temple wall behind, so the obelisk has a backdrop
  var wall = new T.Mesh(new T.BoxGeometry(34, 9, 1.6), pbr('stone_diff.jpg', 'stone_nor.jpg', 6, 2, 0xc3ab86, 0.93));
  wall.position.set(0, 4.5, -14);
  wall.castShadow = true; wall.receiveShadow = true;
  scene.add(wall);

  var obelisk = new T.Group();
  obelisk.position.y = 1.1;
  scene.add(obelisk);

  var shaft = new T.Mesh(new T.CylinderGeometry(0.86, 1.32, 9.4, 4, 1), matGranite);
  shaft.rotation.y = Math.PI / 4;
  shaft.position.y = 4.7;
  shaft.castShadow = true; shaft.receiveShadow = true;
  obelisk.add(shaft);

  var pyramidion = new T.Mesh(new T.ConeGeometry(1.06, 1.5, 4), matGold);
  pyramidion.rotation.y = Math.PI / 4;
  pyramidion.position.y = 10.15;
  pyramidion.castShadow = true;
  obelisk.add(pyramidion);

  // glyph symbols drawn once, reused as textures
  function drawGlyph(kind) {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var x = c.getContext('2d');
    x.clearRect(0, 0, 128, 128);
    x.strokeStyle = '#f0d68a';
    x.fillStyle = '#f0d68a';
    x.lineWidth = 7;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    if (kind === 0) {          // ankh
      x.beginPath(); x.arc(64, 40, 17, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.moveTo(64, 57); x.lineTo(64, 112); x.stroke();
      x.beginPath(); x.moveTo(36, 72); x.lineTo(92, 72); x.stroke();
    } else if (kind === 1) {   // eye of horus
      x.beginPath(); x.moveTo(24, 62); x.quadraticCurveTo(64, 28, 104, 62); x.quadraticCurveTo(64, 88, 24, 62); x.stroke();
      x.beginPath(); x.arc(64, 60, 11, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.moveTo(52, 84); x.lineTo(46, 108); x.stroke();
    } else if (kind === 2) {   // scarab
      x.beginPath(); x.ellipse(64, 66, 22, 28, 0, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.moveTo(42, 52); x.lineTo(20, 40); x.moveTo(86, 52); x.lineTo(108, 40);
      x.moveTo(42, 78); x.lineTo(20, 92); x.moveTo(86, 78); x.lineTo(108, 92); x.stroke();
      x.beginPath(); x.arc(64, 34, 10, 0, Math.PI * 2); x.stroke();
    } else if (kind === 3) {   // falcon
      x.beginPath(); x.moveTo(30, 92); x.lineTo(58, 34); x.lineTo(74, 58); x.lineTo(100, 44); x.stroke();
      x.beginPath(); x.arc(62, 32, 8, 0, Math.PI * 2); x.fill();
    } else if (kind === 4) {   // water
      for (var i = 0; i < 3; i++) {
        x.beginPath();
        var y = 44 + i * 22;
        x.moveTo(22, y);
        x.quadraticCurveTo(43, y - 14, 64, y);
        x.quadraticCurveTo(85, y + 14, 106, y);
        x.stroke();
      }
    } else if (kind === 5) {   // sun disc
      x.beginPath(); x.arc(64, 64, 26, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.arc(64, 64, 9, 0, Math.PI * 2); x.fill();
    } else if (kind === 6) {   // feather
      x.beginPath(); x.moveTo(64, 108); x.lineTo(64, 30); x.stroke();
      x.beginPath(); x.moveTo(64, 34); x.quadraticCurveTo(96, 52, 64, 86); x.stroke();
      x.beginPath(); x.moveTo(64, 34); x.quadraticCurveTo(32, 52, 64, 86); x.stroke();
    } else {                   // djed pillar
      x.beginPath(); x.moveTo(46, 108); x.lineTo(46, 44); x.lineTo(82, 44); x.lineTo(82, 108); x.stroke();
      for (var j = 0; j < 3; j++) {
        x.beginPath(); x.moveTo(42, 52 + j * 14); x.lineTo(86, 52 + j * 14); x.stroke();
      }
      x.beginPath(); x.moveTo(40, 44); x.lineTo(88, 44); x.stroke();
    }
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  var GLYPH_TEX = [];
  var GLYPH_URL = [];
  for (var gi = 0; gi < 8; gi++) {
    GLYPH_TEX.push(drawGlyph(gi));
    GLYPH_URL.push(document.createElement('canvas'));
  }
  // data urls for the HUD targets
  GLYPH_TEX.forEach(function (t, i) {
    try { GLYPH_URL[i] = t.image.toDataURL('image/png'); } catch (e) { GLYPH_URL[i] = ''; }
  });

  var tileGeo = new T.PlaneGeometry(0.86, 0.86);
  var tileBackMat = new T.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.85 });
  var FACES = 4;
  var faceGroups = [];

  function buildFace(f) {
    var g = new T.Group();
    g.rotation.y = (Math.PI / 2) * f;
    obelisk.add(g);
    faceGroups.push(g);
    return g;
  }
  for (var f = 0; f < FACES; f++) buildFace(f);

  var tiles = [];   // {group, mesh, face, idx, glyph}
  function layoutTiles(count) {
    tiles.forEach(function (t) { t.mesh.parent.remove(t.mesh); t.back.parent.remove(t.back); });
    tiles.length = 0;
    var step = Math.min(1.0, 5.4 / count);
    for (var f = 0; f < FACES; f++) {
      var g = faceGroups[f];
      for (var i = 0; i < count; i++) {
        var y = 2.0 + i * step;
        var r = 1.32 - (1.32 - 0.86) * (y / 9.4);
        var zf = r * 0.7071 + 0.035;
        var back = new T.Mesh(tileGeo, tileBackMat);
        back.position.set(0, y, zf);
        g.add(back);
        var mesh = new T.Mesh(tileGeo, new T.MeshBasicMaterial({ map: GLYPH_TEX[0], transparent: true }));
        mesh.position.set(0, y, zf + 0.012);
        g.add(mesh);
        tiles.push({ group: g, mesh: mesh, back: back, face: f, idx: i, glyph: 0 });
      }
    }
  }

  // ---------------------------------------------------------------- levels
  var LV = [
    { ar: 'مسلة صغيرة', en: 'Small Obelisk', faces: 1, tiles: 3, pal: 3, par: 5 },
    { ar: 'الوجهان', en: 'Two Faces', faces: 2, tiles: 3, pal: 3, par: 10 },
    { ar: 'نقش الجرانيت', en: 'Granite Inscription', faces: 2, tiles: 4, pal: 4, par: 16 },
    { ar: 'ثلاثة وجوه', en: 'Three Faces', faces: 3, tiles: 4, pal: 5, par: 24 },
    { ar: 'قدس الأقداس', en: 'Holy of Holies', faces: 3, tiles: 5, pal: 6, par: 32 },
    { ar: 'مسلة الأقصر', en: 'The Luxor Obelisk', faces: 4, tiles: 5, pal: 7, par: 44 }
  ];
  var progress = { unlocked: 0, stars: {}, best: {} };
  try {
    var rawP = localStorage.getItem('luxor.obelisk.v2');
    if (rawP) progress = JSON.parse(rawP);
  } catch (e) {}
  if (!progress.stars) progress.stars = {};
  if (!progress.best) progress.best = {};
  function saveProgress() {
    try { localStorage.setItem('luxor.obelisk.v2', JSON.stringify(progress)); } catch (e) {}
  }

  var LANG = 'ar';
  var TXT = {
    ar: {
      moves: 'حركة', face: 'الوجه', level: 'المرحلة', tap: 'المس الرمز عشان تغيّره · طابِق رموز الوجه اللي فوق',
      solved: 'الوجه اتحلّ!', won: 'أضاءت المسلة!', movesLabel: 'الحركات', par: 'الحد الأمثل',
      next: 'المرحلة اللي بعدها', retry: 'جرّب تاني', menu: 'اختيار المرحلة',
      notPlayed: 'لسه ما اتحلّتش', faces: 'وجوه', locked: 'مقفولة'
    },
    en: {
      moves: 'moves', face: 'Face', level: 'Level', tap: 'Tap a glyph to change it - match the pattern above',
      solved: 'Face solved!', won: 'The obelisk lit up!', movesLabel: 'Moves', par: 'Par',
      next: 'Next stage', retry: 'Try again', menu: 'Stage select',
      notPlayed: 'not solved yet', faces: 'faces', locked: 'locked'
    }
  };
  function txt(a, b) { return LANG === 'ar' ? a : b; }
  function num(n) {
    var s = String(n);
    if (LANG !== 'ar') return s;
    return s.replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }

  var G = { mode: 'menu', level: 0, face: 0, faces: 1, tiles: 3, pal: 3, moves: 0, par: 5, turnTo: 0, busy: 0, solvedFaces: [] };
  var elHud = document.getElementById('hud');
  var elMenu = document.getElementById('scMenu');
  var elEnd = document.getElementById('scEnd');
  var elGrid = document.getElementById('lvGrid');
  var elTargets = document.getElementById('targets');
  var hLevel = document.getElementById('hLevel');
  var hLevels = document.getElementById('hLevels');
  var hMoves = document.getElementById('hMoves');
  var hFace = document.getElementById('hFace');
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
        '<div class="best">' + num(LV[i].faces) + ' ' + txt('وجوه', 'faces') + ' · ' + num(LV[i].tiles) + ' × ' + num(LV[i].pal) + ' · ' +
        (progress.best[i] !== undefined ? num(progress.best[i]) + ' ' + txt('حركة', 'moves') : txt('لسه ما اتحلّتش', 'not solved yet')) +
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

  var targets = [];   // per face: array of glyph ids
  function renderTargets() {
    if (!elTargets) return;
    var html = '';
    var row = targets[G.face] || [];
    for (var i = 0; i < row.length; i++) {
      var t = tiles.filter(function (x) { return x.face === G.face && x.idx === i; })[0];
      var ok = t && t.glyph === row[i];
      html += '<div class="tg' + (ok ? ' done' : '') + '"><img src="' + GLYPH_URL[row[i]] + '" alt=""></div>';
    }
    elTargets.innerHTML = html;
  }

  function updateHud() {
    if (hLevel) hLevel.textContent = num(G.level + 1);
    if (hLevels) hLevels.textContent = num(LV.length);
    if (hMoves) hMoves.textContent = num(G.moves);
    if (hFace) hFace.textContent = txt('الوجه', 'Face') + ' ' + num(G.face + 1) + '/' + num(G.faces);
  }

  function startLevel(i) {
    G.level = i;
    G.mode = 'race';
    G.faces = LV[i].faces;
    G.tiles = LV[i].tiles;
    G.pal = LV[i].pal;
    G.par = LV[i].par;
    G.moves = 0;
    G.face = 0;
    G.turnTo = 0;
    G.busy = 0;
    G.solvedFaces = [];
    layoutTiles(G.tiles);
    // random start and target, never already solved
    targets = [];
    for (var f = 0; f < FACES; f++) {
      var row = [];
      for (var t = 0; t < G.tiles; t++) row.push(Math.floor(Math.random() * G.pal));
      targets.push(row);
    }
    tiles.forEach(function (tl) {
      tl.glyph = Math.floor(Math.random() * G.pal);
      tl.mesh.material.map = GLYPH_TEX[tl.glyph];
      tl.mesh.material.needsUpdate = true;
    });
    // make sure the first face is not already correct
    if (faceSolved(0)) {
      var first = tiles.filter(function (x) { return x.face === 0; })[0];
      first.glyph = (first.glyph + 1) % G.pal;
      first.mesh.material.map = GLYPH_TEX[first.glyph];
    }
    show(elMenu, false);
    show(elEnd, false);
    show(elHud, true);
    updateHud();
    renderTargets();
  }

  function faceSolved(f) {
    var row = targets[f] || [];
    var list = tiles.filter(function (x) { return x.face === f; });
    for (var i = 0; i < list.length; i++) {
      if (list[i].glyph !== row[list[i].idx]) return false;
    }
    return list.length === row.length;
  }

  function endLevel() {
    G.mode = 'end';
    var stars = G.moves <= G.par ? 3 : (G.moves <= G.par * 1.6 ? 2 : 1);
    if ((progress.stars[G.level] || 0) < stars) progress.stars[G.level] = stars;
    if (progress.best[G.level] === undefined || progress.best[G.level] > G.moves) progress.best[G.level] = G.moves;
    if (G.level >= (progress.unlocked || 0)) progress.unlocked = Math.min(LV.length - 1, G.level + 1);
    saveProgress();
    var title = document.getElementById('endTitle');
    if (title) title.textContent = txt(TXT.ar.won, TXT.en.won);
    var starsEl = document.getElementById('endStars');
    if (starsEl) starsEl.textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
    var st = document.getElementById('endStats');
    if (st) {
      st.innerHTML = txt(TXT.ar.movesLabel, TXT.en.movesLabel) + ': ' + num(G.moves) + '<br>' +
        txt(TXT.ar.par, TXT.en.par) + ': ' + num(G.par);
    }
    var bn = document.getElementById('btnNext');
    if (bn) bn.style.display = G.level < LV.length - 1 ? 'block' : 'none';
    show(elHud, false);
    show(elEnd, true);
  }

  // ---------------------------------------------------------------- input
  var raycaster = new T.Raycaster();
  var ndc = new T.Vector2();
  function tileAt(cx, cy) {
    var r = renderer.domElement.getBoundingClientRect();
    ndc.x = ((cx - r.left) / r.width) * 2 - 1;
    ndc.y = -((cy - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    var meshes = tiles.filter(function (t) { return t.face === G.face; }).map(function (t) { return t.mesh; });
    var hits = raycaster.intersectObjects(meshes, false);
    if (!hits.length) return null;
    var m = hits[0].object;
    for (var i = 0; i < tiles.length; i++) if (tiles[i].mesh === m) return tiles[i];
    return null;
  }

  function tapTile(t) {
    if (!t || G.busy) return;
    t.glyph = (t.glyph + 1) % G.pal;
    t.mesh.material.map = GLYPH_TEX[t.glyph];
    t.mesh.material.needsUpdate = true;
    G.moves++;
    updateHud();
    renderTargets();
    if (faceSolved(G.face)) {
      G.solvedFaces.push(G.face);
      if (G.solvedFaces.length >= G.faces) {
        G.busy = 1.2;
        setTimeout(endLevel, 700);
      } else {
        // turn to the next unsolved face
        var next = 0;
        for (var f = 0; f < G.faces; f++) {
          if (G.solvedFaces.indexOf(f) === -1) { next = f; break; }
        }
        G.face = next;
        G.turnTo = -(Math.PI / 2) * next;
        G.busy = 0.9;
        updateHud();
        renderTargets();
      }
    }
  }

  function bindInput() {
    var el = renderer.domElement;
    function fire(x, y) {
      if (G.mode !== 'race') return;
      tapTile(tileAt(x, y));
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
      if (e.key >= '1' && e.key <= '9') {
        var idx = +e.key - 1;
        var t = tiles.filter(function (x) { return x.face === G.face && x.idx === idx; })[0];
        if (t) tapTile(t);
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
      updateHud();
      if (hHint) hHint.textContent = txt(TXT.ar.tap, TXT.en.tap);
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
    uniforms: { tDiffuse: { value: null }, thr: { value: 0.78 } },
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
    uniforms: { tScene: { value: null }, tBloom: { value: null }, amt: { value: 0.7 } },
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
  var camPos = new T.Vector3(0, 5.0, 17.5);

  function frame() {
    var dt = Math.min(0.05, clock.getDelta());
    var t = performance.now() / 1000;

    if (G.busy > 0) G.busy = Math.max(0, G.busy - dt);

    // smooth turn to the active face
    var d = G.turnTo - obelisk.rotation.y;
    if (Math.abs(d) > 0.001) obelisk.rotation.y += d * Math.min(1, dt * 5);

    // pyramidion glow pulse when the level is solved
    if (G.mode === 'end') {
      matGold.emissive = new T.Color(0xffcf6a);
      matGold.emissiveIntensity = 0.6 + 0.4 * Math.sin(t * 4);
    }

    camPos.set(Math.sin(t * 0.16) * 0.6, 4.95 + Math.sin(t * 0.4) * 0.08, 17.4);
    camera.position.lerp(camPos, Math.min(1, dt * 2.4));
    camera.lookAt(0, 5.1, 0);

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

  window.__obelisk = {
    build: BUILD,
    mode: function () { return G.mode; },
    level: function () { return G.level; },
    face: function () { return G.face; },
    moves: function () { return G.moves; },
    tiles: function () { return tiles.length; },
    glyphs: function () { return tiles.map(function (t) { return t.glyph; }); },
    target: function () { return targets[G.face] || []; },
    solved: function (f) { return faceSolved(f); },
    start: function (i) { startLevel(i); },
    tapIndex: function (i) {
      var t = tiles.filter(function (x) { return x.face === G.face && x.idx === i; })[0];
      if (t) tapTile(t);
      return t ? t.glyph : -1;
    },
    screenOf: function (i) {
      var t = tiles.filter(function (x) { return x.face === G.face && x.idx === i; })[0];
      if (!t) return null;
      var p = new T.Vector3();
      t.mesh.getWorldPosition(p);
      p.project(camera);
      var r = renderer.domElement.getBoundingClientRect();
      return { x: (p.x * 0.5 + 0.5) * r.width + r.left, y: (-p.y * 0.5 + 0.5) * r.height + r.top };
    },
    solve: function () {
      for (var f = 0; f < G.faces; f++) {
        var row = targets[f];
        tiles.filter(function (x) { return x.face === f; }).forEach(function (tl) {
          tl.glyph = row[tl.idx];
          tl.mesh.material.map = GLYPH_TEX[tl.glyph];
          tl.mesh.material.needsUpdate = true;
        });
      }
      G.solvedFaces = [];
      for (var k = 0; k < G.faces; k++) G.solvedFaces.push(k);
      setTimeout(endLevel, 400);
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
