/* مقبرة الفرعون — ممرات تحت الأرض
   Same pipeline as the felucca rebuild: CC0 PBR maps with normals, HDRI image-based
   light, torch point lights, shadowed spot over the runner, ACES tone mapping, bloom. */
(function () {
  'use strict';
  var T = window.THREE;
  var BUILD = 70;

  function fail(msg) {
    var f = document.getElementById('fail');
    if (f) f.style.display = 'grid';
    var l = document.getElementById('load');
    if (l) l.classList.add('gone');
    console.error('[tomb]', msg);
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
  renderer.toneMappingExposure = 0.74;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  var scene = new T.Scene();
  scene.fog = new T.FogExp2(0x120d08, 0.048);
  var camera = new T.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 2.4, 5.2);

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
  var stoneD = tex('stone_diff.jpg', true), stoneN = tex('stone_nor.jpg');
  var sandD = tex('sand_diff.jpg', true), sandN = tex('sand_nor.jpg');
  var rockD = tex('rock_diff.jpg', true), rockN = tex('rock_nor.jpg');
  var woodD = tex('wood_diff.jpg', true), woodN = tex('wood_nor.jpg');
  var linenD = tex('linen_diff.jpg', true), linenN = tex('linen_nor.jpg');

  function cloneTex(t, rx, ry) {
    if (!t) return null;
    var n = t.clone();
    n.wrapS = n.wrapT = T.RepeatWrapping;
    n.repeat.set(rx || 1, ry || 1);
    n.needsUpdate = true;
    return n;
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

  // ---------------------------------------------------------------- environment
  var skyTex = LDR.load(BASE + 'sky.jpg');
  skyTex.mapping = T.EquirectangularReflectionMapping;
  skyTex.encoding = T.sRGBEncoding;
  var pmrem = new T.PMREMGenerator(renderer);
  skyTex.addEventListener('load', function () {
    try {
      var rt = pmrem.fromEquirectangular(skyTex);
      scene.environment = rt.texture;
    } catch (e) { console.warn('[tomb] pmrem failed', e); }
  });
  scene.background = new T.Color(0x080503);

  var hemi = new T.HemisphereLight(0x8a7250, 0x241a12, 1.05);
  scene.add(hemi);

  // carried lamp: the one shadow caster
  var lamp = new T.SpotLight(0xffd9a0, 0.85, 24, 1.15, 0.7, 1.4);
  lamp.position.set(0, 4.2, 2.4);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.camera.near = 0.5;
  lamp.shadow.camera.far = 26;
  lamp.shadow.bias = -0.0008;
  scene.add(lamp);
  var lampTarget = new T.Object3D();
  lampTarget.position.set(0, 0, -4);
  scene.add(lampTarget);
  lamp.target = lampTarget;

  var carry = new T.PointLight(0xffb877, 0.55, 8, 1.9);
  carry.position.set(0.35, 2.1, 0.4);
  scene.add(carry);

  // ---------------------------------------------------------------- corridor
  var CH = 24, NCH = 12, WALL_X = 2.3, WALL_H = 4.8;
  var matFloor = pbr('sand_diff.jpg', 'sand_nor.jpg', 2, 12, 0x574631, 1.0);
  matFloor.envMapIntensity = 0.3;
  var matWall = pbr('stone_diff.jpg', 'stone_nor.jpg', 14, 3, 0xbaa17a, 0.94);
  var matWall2 = pbr('stone_diff.jpg', 'stone_nor.jpg', 14, 3, 0xa08a68, 0.95);
  var matCeil = pbr('rock_diff.jpg', 'rock_nor.jpg', 4, 14, 0x4a3f30, 0.98);
  var matPil = pbr('stone_diff.jpg', 'stone_nor.jpg', 1, 3, 0xb09873, 0.9);
  var matTorch = pbr('wood_diff.jpg', 'wood_nor.jpg', 1, 2, 0x6b4f30, 0.8);
  var matSand = pbr('sand_diff.jpg', 'sand_nor.jpg', 1, 10, 0x6a563c, 1.0);
  matSand.envMapIntensity = 0.35;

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
  var glowMat = new T.MeshBasicMaterial({
    map: radialTex('rgba(255,170,80,0.55)', 'rgba(255,110,30,0.18)'),
    transparent: true, opacity: 0.75, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide
  });

  var chunkProto = (function () {
    var g = new T.Group();
    var floor = new T.Mesh(new T.PlaneGeometry(WALL_X * 2, CH), matFloor);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);
    var sandStrip = new T.Mesh(new T.PlaneGeometry(1.4, CH), matSand);
    sandStrip.rotation.x = -Math.PI / 2;
    sandStrip.position.set(1.1, 0.01, 0);
    sandStrip.receiveShadow = true;
    g.add(sandStrip);
    var ceil = new T.Mesh(new T.PlaneGeometry(WALL_X * 2, CH), matCeil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = WALL_H;
    g.add(ceil);
    [-1, 1].forEach(function (s) {
      var wall = new T.Mesh(new T.PlaneGeometry(CH, WALL_H), s > 0 ? matWall : matWall2);
      wall.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      wall.position.set(s * WALL_X, WALL_H / 2, 0);
      wall.receiveShadow = true;
      g.add(wall);
      for (var i = 0; i < 6; i++) {
        var pil = new T.Mesh(new T.BoxGeometry(0.34, WALL_H, 0.62), matPil);
        pil.position.set(s * (WALL_X - 0.14), WALL_H / 2, -CH / 2 + 2 + i * 4);
        pil.castShadow = true; pil.receiveShadow = true;
        g.add(pil);
      }
      for (var k = 0; k < 3; k++) {
        var z = -CH / 2 + 4 + k * 8;
        var sconce = new T.Mesh(new T.BoxGeometry(0.22, 0.5, 0.22), matTorch);
        sconce.position.set(s * (WALL_X - 0.2), 2.5, z);
        sconce.castShadow = true;
        g.add(sconce);
        var flame = new T.Mesh(new T.PlaneGeometry(0.42, 0.62), flameMat);
        flame.position.set(s * (WALL_X - 0.34), 2.86, z);
        flame.userData.torch = 1;
        g.add(flame);
        var glow = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), glowMat);
        glow.position.set(s * (WALL_X - 0.30), 2.86, z);
        glow.userData.torch = 1;
        g.add(glow);
      }
    });
    return g;
  })();

  var chunks = [];
  var torches = [];
  function buildChunks() {
    for (var i = 0; i < NCH; i++) {
      var c = chunkProto.clone(true);
      c.position.z = -i * CH;
      scene.add(c);
      chunks.push(c);
    }
  }
  buildChunks();

  // torch point lights, reassigned to the nearest sconces each frame
  var torchLights = [];
  for (var tl = 0; tl < 4; tl++) {
    var L = new T.PointLight(0xffa64d, 1.25, 12, 1.9);
    L.position.set(0, 2.9, -3 - tl * 8);
    scene.add(L);
    torchLights.push(L);
  }

  // ---------------------------------------------------------------- player
  var player = {
    g: new T.Group(), lane: 1, x: 0, y: 0, vy: 0, air: false, sliding: 0,
    run: 0, mixer: null, actions: {}, ready: false
  };
  scene.add(player.g);

  var blob = new T.Mesh(new T.CircleGeometry(0.42, 20), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  player.g.add(blob);

  // procedural runner used when the GLB is missing or fails to load
  var fallbackLimbs = null;
  function buildRunnerFallback() {
    if (player.ready) return;
    var g = new T.Group();
    var skin = new T.MeshStandardMaterial({ color: 0x9c6b45, roughness: 0.85 });
    var cloth = new T.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.8 });
    var gold = new T.MeshStandardMaterial({ color: 0xc9a247, roughness: 0.4, metalness: 0.5 });
    function box(w, h, d, m, x, y, z) {
      var b = new T.Mesh(new T.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; g.add(b); return b;
    }
    box(0.46, 0.5, 0.26, cloth, 0, 0.98, 0);            // torso
    box(0.48, 0.16, 0.3, gold, 0, 0.72, 0);             // belt
    box(0.4, 0.34, 0.28, cloth, 0, 0.5, 0);             // kilt
    var head = new T.Mesh(new T.SphereGeometry(0.15, 14, 12), skin);
    head.position.set(0, 1.36, 0); head.castShadow = true; g.add(head);
    box(0.3, 0.2, 0.3, gold, 0, 1.44, -0.02);           // nemes crown
    box(0.12, 0.34, 0.06, gold, 0.16, 1.3, 0.02);       // nemes lappet
    box(0.12, 0.34, 0.06, gold, -0.16, 1.3, 0.02);
    var armL = new T.Group(), armR = new T.Group();
    armL.position.set(0.3, 1.14, 0); armR.position.set(-0.3, 1.14, 0);
    var a1 = new T.Mesh(new T.CapsuleGeometry(0.07, 0.3, 4, 8), skin); a1.position.y = -0.2; a1.castShadow = true; armL.add(a1);
    var a2 = new T.Mesh(new T.CapsuleGeometry(0.07, 0.3, 4, 8), skin); a2.position.y = -0.2; a2.castShadow = true; armR.add(a2);
    g.add(armL); g.add(armR);
    var legL = new T.Group(), legR = new T.Group();
    legL.position.set(0.14, 0.42, 0); legR.position.set(-0.14, 0.42, 0);
    var l1 = new T.Mesh(new T.CapsuleGeometry(0.08, 0.3, 4, 8), skin); l1.position.y = -0.18; l1.castShadow = true; legL.add(l1);
    var l2 = new T.Mesh(new T.CapsuleGeometry(0.08, 0.3, 4, 8), skin); l2.position.y = -0.18; l2.castShadow = true; legR.add(l2);
    g.add(legL); g.add(legR);
    g.rotation.y = Math.PI;
    player.g.add(g);
    fallbackLimbs = { armL: armL, armR: armR, legL: legL, legR: legR };
    player.ready = true;
    console.warn('[tomb] using procedural runner');
  }

  (function loadRunner() {
    if (!T.GLTFLoader) { console.warn('[tomb] no GLTFLoader'); buildRunnerFallback(); return; }
    var loader = new T.GLTFLoader();
    loader.load('assets/kid.glb', function (gltf) {
      var root = gltf.scene;
      var box = new T.Box3().setFromObject(root);
      var size = box.getSize(new T.Vector3());
      var s = 1.35 / size.y;
      root.scale.setScalar(s);
      root.rotation.y = Math.PI;
      root.position.y = -box.min.y * s;
      root.traverse(function (o) {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material) {
            o.material = new T.MeshStandardMaterial({
              color: o.material.color ? o.material.color.clone() : new T.Color(0xd8c9a8),
              roughness: 0.82, metalness: 0.02
            });
            if (o.material.color) o.material.color.offsetHSL(0.02, -0.45, -0.28);
            o.material.roughness = 0.9;
          }
        }
      });
      player.g.add(root);
      if (gltf.animations && gltf.animations.length) {
        player.mixer = new T.AnimationMixer(root);
        gltf.animations.forEach(function (clip) {
          player.actions[clip.name] = player.mixer.clipAction(clip);
        });
        var runClip = player.actions.run || player.actions.walk || player.actions.idle;
        if (runClip) { runClip.play(); player.current = runClip; }
      }
      player.ready = true;
    }, undefined, function (err) { console.warn('[tomb] runner failed', err); buildRunnerFallback(); });
  })();

  function setAction(name) {
    if (!player.mixer || !player.actions[name] || player.current === player.actions[name]) return;
    var next = player.actions[name];
    if (player.current) player.current.fadeOut(0.12);
    next.reset().fadeIn(0.12).play();
    player.current = next;
  }

  // ---------------------------------------------------------------- hazards
  var LANES = [-1.5, 0, 1.5];
  var hazGroup = new T.Group();
  scene.add(hazGroup);
  var hazards = [], coins = [];
  var matSpike = pbr('stone_diff.jpg', 'stone_nor.jpg', 1, 1, 0xcfc0a4, 0.75);
  var matGold = new T.MeshStandardMaterial({ color: 0xe0b552, roughness: 0.32, metalness: 0.55, emissive: 0x4a3208 });

  function makeHazard(type) {
    var g = new T.Group();
    if (type === 'spikes') {
      for (var i = 0; i < 5; i++) {
        var sp = new T.Mesh(new T.ConeGeometry(0.12, 0.62, 6), matSpike);
        sp.position.set(-0.56 + i * 0.28, 0.31, 0);
        sp.castShadow = true;
        g.add(sp);
      }
      var base = new T.Mesh(new T.BoxGeometry(1.4, 0.08, 0.5), matSpike);
      base.position.y = 0.04; g.add(base);
    } else if (type === 'pit') {
      var hole = new T.Mesh(new T.PlaneGeometry(1.5, 1.9), new T.MeshBasicMaterial({ color: 0x05040a }));
      hole.rotation.x = -Math.PI / 2; hole.position.y = 0.012; g.add(hole);
      var rim = new T.Mesh(new T.BoxGeometry(1.66, 0.12, 2.06), pbr('stone_diff.jpg', 'stone_nor.jpg', 1, 1, 0x6d5c44, 0.95));
      rim.position.y = 0.05; g.add(rim);
      var hole2 = new T.Mesh(new T.PlaneGeometry(1.42, 1.82), new T.MeshBasicMaterial({ color: 0x05040a }));
      hole2.rotation.x = -Math.PI / 2; hole2.position.y = 0.13; g.add(hole2);
    } else if (type === 'beam') {
      var beam = new T.Mesh(new T.BoxGeometry(1.55, 0.55, 0.6), pbr('stone_diff.jpg', 'stone_nor.jpg', 2, 1, 0x9c876a, 0.92));
      beam.position.y = 1.62; beam.castShadow = true; g.add(beam);
      var sup = new T.Mesh(new T.BoxGeometry(0.16, 1.9, 0.16), matPil);
      sup.position.set(-0.78, 0.95, 0); g.add(sup);
      var sup2 = sup.clone(); sup2.position.x = 0.78; g.add(sup2);
    } else {
      var blk = new T.Mesh(new T.BoxGeometry(1.35, 1.1, 1.1), pbr('stone_diff.jpg', 'stone_nor.jpg', 2, 2, 0x9a8568, 0.93));
      blk.position.y = 0.55; blk.castShadow = true; g.add(blk);
    }
    return g;
  }

  function spawnHazard(type, lane, z) {
    var m = makeHazard(type);
    m.position.set(LANES[lane], 0, z);
    hazGroup.add(m);
    hazards.push({ m: m, type: type, lane: lane, z: z, hit: false });
  }
  function spawnCoin(lane, z) {
    var m = new T.Mesh(new T.OctahedronGeometry(0.19, 0), matGold);
    m.position.set(LANES[lane], 0.85, z);
    hazGroup.add(m);
    coins.push({ m: m, lane: lane, z: z, got: false, ph: Math.random() * 6.28 });
  }
  function clearCourse() {
    hazards.forEach(function (h) { hazGroup.remove(h.m); });
    coins.forEach(function (c) { hazGroup.remove(c.m); });
    hazards.length = 0; coins.length = 0;
  }

  // ---------------------------------------------------------------- levels
  var LV = [
    { ar: 'المدخل', en: 'The Entrance', speed: 5.2, gap: 15, dist: 320, types: ['spikes'], torch: 1.0,
      ar2: 'أول ممر، أشواك على الأرض.', en2: 'First corridor, spikes on the floor.' },
    { ar: 'الممر الملون', en: 'Painted Corridor', speed: 6.0, gap: 13, dist: 380, types: ['spikes', 'pit'], torch: 1.0,
      ar2: 'حفر في الأرض بين النقوش.', en2: 'Pits in the floor between the paintings.' },
    { ar: 'قاعة الأعمدة', en: 'Hall of Columns', speed: 6.6, gap: 12, dist: 430, types: ['spikes', 'pit', 'beam'], torch: 0.95,
      ar2: 'عوارض منخفضة، لازم تنحني.', en2: 'Low beams, you have to duck.' },
    { ar: 'غرفة الدفن', en: 'Burial Chamber', speed: 7.2, gap: 11, dist: 470, types: ['spikes', 'pit', 'beam', 'block'], torch: 0.9,
      ar2: 'كتل حجرية في الطريق.', en2: 'Stone blocks in the way.' },
    { ar: 'ليل المومياء', en: 'Mummy Night', speed: 7.8, gap: 10, dist: 520, types: ['spikes', 'pit', 'beam', 'block'], torch: 0.55,
      ar2: 'المشاعل خفت والسرعة زادت.', en2: 'Torches dim, speed up.' },
    { ar: 'الآبار العميقة', en: 'Deep Shafts', speed: 8.4, gap: 9, dist: 560, types: ['pit', 'spikes', 'beam', 'block'], torch: 0.5,
      ar2: 'حفر كتير وممرات ضيقة.', en2: 'More pits, tighter gaps.' },
    { ar: 'ممر الكهنة', en: 'Priests Passage', speed: 9.2, gap: 8, dist: 620, types: ['spikes', 'pit', 'beam', 'block'], torch: 0.45,
      ar2: 'كله مع بعض بسرعة عالية.', en2: 'Everything, fast.' },
    { ar: 'الهروب', en: 'The Escape', speed: 10.0, gap: 7, dist: 700, types: ['spikes', 'pit', 'beam', 'block'], torch: 0.4,
      ar2: 'آخر ممر، أسرع ما يكون.', en2: 'Last corridor, flat out.' }
  ];
  var G = { mode: 'menu', level: 0, dist: 0, hearts: 3, coins: 0, nextSpawn: 0, nextCoin: 0, hits: 0, stars: 0 };
  var speed = 0;
  var progress = { unlocked: 0, stars: {}, best: {} };
  try { var raw = localStorage.getItem('luxor.tomb.v2'); if (raw) progress = JSON.parse(raw); } catch (e) {}
  function saveProgress() { try { localStorage.setItem('luxor.tomb.v2', JSON.stringify(progress)); } catch (e) {} }

  var LANG = 'ar';
  function txt(ar, en) { return LANG === 'ar' ? ar : en; }
  function num(n) {
    var s = String(n);
    return LANG === 'ar' ? s.replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }) : s;
  }

  var elHud = document.getElementById('hud');
  var scMenu = document.getElementById('scMenu');
  var scEnd = document.getElementById('scEnd');
  function show(el, on) { if (el) el.classList.toggle('on', !!on); }

  function starsFor(i) {
    if (G.hearts >= 3) return 3;
    if (G.hearts === 2) return 2;
    return 1;
  }

  function startLevel(i) {
    G.level = i; G.mode = 'race'; G.dist = 0; G.hearts = 3; G.coins = 0; G.hits = 0;
    G.nextSpawn = 22; G.nextCoin = 12;
    player.lane = 1; player.x = 0; player.y = 0; player.vy = 0; player.air = false; player.sliding = 0;
    speed = LV[i].speed * 0.5;
    clearCourse();
    applyMood(LV[i]);
    show(scMenu, false); show(scEnd, false); show(elHud, true);
    var hint = document.getElementById('hHint');
    if (hint) { hint.style.opacity = '1'; setTimeout(function () { hint.style.opacity = '0'; }, 3600); }
    setAction('run');
    updateHud();
  }

  function applyMood(L) {
    var t = L.torch;
    renderer.toneMappingExposure = 0.8 + 0.16 * t;
    hemi.intensity = 0.55 + 0.65 * t;
    torchLights.forEach(function (l) { l.intensity = 2.6 + 3.2 * t; });
    lamp.intensity = 1.2 + 1.2 * t;
    scene.fog.density = 0.052 - 0.02 * t;
    scene.fog.color.setHex(t < 0.6 ? 0x07060a : 0x0b0805);
  }

  function endLevel(won) {
    G.mode = 'end';
    var i = G.level;
    var st = won ? starsFor(i) : 0;
    if (won) {
      if (st > (progress.stars[i] || 0)) progress.stars[i] = st;
      var b = progress.best[i];
      if (!b || G.dist < b) progress.best[i] = G.dist;
      if (progress.unlocked < i + 1) progress.unlocked = Math.min(LV.length - 1, i + 1);
      saveProgress();
    }
    show(elHud, false);
    document.getElementById('endTitle').textContent = won ? txt('خرجت!', 'You made it out!') : txt('مسكتوك', 'They got you');
    document.getElementById('endStars').textContent = won ? ['★', '★★', '★★★'][st - 1] : '···';
    document.getElementById('endStats').innerHTML =
      txt('الممر: ', 'Level: ') + num(i + 1) + ' · ' + txt(LV[i].ar, LV[i].en) + '<br>' +
      txt('المسافة: ', 'Distance: ') + num(Math.round(G.dist)) + ' م · ' + txt('الجعارين: ', 'Scarabs: ') + num(G.coins) + '<br>' +
      txt('النجوم: ', 'Stars: ') + num(progress.stars[i] || 0) + '/3';
    document.getElementById('btnNext').style.display = (won && i + 1 < LV.length) ? 'block' : 'none';
    show(scEnd, true);
    renderMenu();
  }

  var lvGrid = document.getElementById('lvGrid');
  function renderMenu() {
    if (!lvGrid) return;
    var html = '';
    for (var i = 0; i < LV.length; i++) {
      var locked = i > (progress.unlocked || 0);
      var st = progress.stars[i] || 0;
      var stars = st ? '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st) : '☆☆☆';
      var isNext = !locked && !st;
      html += '<button class="lv' + (locked ? ' locked' : '') + (isNext ? ' next' : '') + '" data-i="' + i + '">' +
        (locked ? '<span class="lock">🔒</span>' : '') +
        '<div class="n">' + txt('الممر', 'PASSAGE') + ' ' + num(i + 1) + '</div>' +
        '<div class="nm">' + txt(LV[i].ar, LV[i].en) + '</div>' +
        '<div class="stars">' + (locked ? '☆☆☆' : stars) + '</div>' +
        '<div class="best">' + (progress.best[i] ? num(Math.round(progress.best[i])) + ' م' : txt('لسه ما اتجريش', 'not run yet')) + '</div>' +
        '</button>';
    }
    lvGrid.innerHTML = html;
    var btns = lvGrid.querySelectorAll('.lv');
    for (var k = 0; k < btns.length; k++) {
      btns[k].addEventListener('click', function (e) {
        var idx = +e.currentTarget.getAttribute('data-i');
        if (idx > (progress.unlocked || 0)) return;
        startLevel(idx);
      });
    }
  }

  // ---------------------------------------------------------------- input
  var swipe = { x0: 0, y0: 0, t0: 0, active: false };
  function laneMove(dir) {
    if (G.mode !== 'race') return;
    player.lane = Math.max(0, Math.min(2, player.lane + dir));
  }
  function jump() {
    if (G.mode !== 'race' || player.air) return;
    player.air = true; player.vy = 5.0;
    setAction('jump');
    setTimeout(function () { if (player.air) setAction('run'); }, 320);
  }
  function slide() {
    if (G.mode !== 'race') return;
    player.sliding = 0.62;
  }
  (function bindInput() {
    var el = renderer.domElement;
    var downX = 0, downY = 0, downT = 0, isDown = false;
    function begin(x, y) { downX = x; downY = y; downT = performance.now(); isDown = true; }
    function end(x, y) {
      if (!isDown) return;
      isDown = false;
      var dx = x - downX, dy = y - downY, dt = performance.now() - downT;
      if (dt > 900) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (Math.abs(dx) > 26) laneMove(dx > 0 ? 1 : -1);
      } else if (Math.abs(dy) > 26) {
        if (dy < 0) jump(); else slide();
      }
    }
    // touch path: always bound, so a finger swipe works even when the browser
    // cancels the pointer stream mid-gesture
    el.addEventListener('touchstart', function (e) {
      var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
      e.preventDefault();
      begin(t.clientX, t.clientY);
    }, { passive: false });
    el.addEventListener('touchend', function (e) {
      var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]) || e;
      end(t.clientX, t.clientY);
    }, { passive: false });
    el.addEventListener('touchcancel', function () { isDown = false; }, { passive: true });
    // pointer path for mouse and pen only, so one gesture is never counted twice
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault(); begin(e.clientX, e.clientY);
    }, { passive: false });
    window.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch') return;
      end(e.clientX, e.clientY);
    });
    window.addEventListener('pointercancel', function (e) {
      if (e.pointerType !== 'touch') isDown = false;
    });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'a') laneMove(-1);
      if (e.key === 'ArrowRight' || e.key === 'd') laneMove(1);
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') jump();
      if (e.key === 'ArrowDown' || e.key === 's') slide();
    });
  })();

  // ---------------------------------------------------------------- hud
  var hudEls = {
    lvl: document.getElementById('hLevel'), lvls: document.getElementById('hLevels'),
    coins: document.getElementById('hCoins'), hearts: document.getElementById('hHearts'),
    prog: document.getElementById('hProg')
  };
  function updateHud() {
    if (G.mode !== 'race') return;
    var L = LV[G.level];
    if (hudEls.lvl) hudEls.lvl.textContent = num(G.level + 1);
    if (hudEls.lvls) hudEls.lvls.textContent = num(LV.length);
    if (hudEls.coins) hudEls.coins.textContent = num(G.coins);
    if (hudEls.hearts) hudEls.hearts.textContent = '♥♥♥'.slice(0, Math.max(0, G.hearts)) + '♡♡♡'.slice(0, Math.max(0, 3 - G.hearts));
    if (hudEls.prog) hudEls.prog.style.width = Math.min(100, (G.dist / L.dist) * 100).toFixed(1) + '%';
  }

  (function wire() {
    var bLang = document.getElementById('btnLang');
    if (bLang) bLang.addEventListener('click', function () {
      LANG = LANG === 'ar' ? 'en' : 'ar';
      document.documentElement.lang = LANG;
      document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
      bLang.textContent = LANG === 'ar' ? 'EN' : 'ع';
      renderMenu();
      var hint = document.getElementById('hHint');
      if (hint) hint.textContent = txt('اسحب يمين أو شمال لتغيير الممر · لفوق للقفز · لتحت للانحناء',
        'Swipe left or right to change lane · up to jump · down to duck');
    });
    var bNext = document.getElementById('btnNext');
    if (bNext) bNext.addEventListener('click', function () { startLevel(Math.min(LV.length - 1, G.level + 1)); });
    var bRetry = document.getElementById('btnRetry');
    if (bRetry) bRetry.addEventListener('click', function () { startLevel(G.level); });
    var bMenu = document.getElementById('btnMenu');
    if (bMenu) bMenu.addEventListener('click', function () {
      G.mode = 'menu'; clearCourse(); show(scEnd, false); show(elHud, false); renderMenu(); show(scMenu, true);
    });
  })();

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
    uniforms: { tDiffuse: { value: null }, thr: { value: 0.62 } },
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
    uniforms: { tScene: { value: null }, tBloom: { value: null }, amt: { value: 0.85 } },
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
    rtA.setSize(bw, bh); rtB.setSize(bw, bh);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------------------------------------------------------------- loop
  var clock = new T.Clock();
  var t0 = performance.now();
  var camPos = new T.Vector3(0, 2.4, 5.2);
  var camLook = new T.Vector3(0, 1.1, -3);

  function recycleChunks(pz) {
    var far = 0;
    chunks.forEach(function (c) { far = Math.min(far, c.position.z); });
    chunks.forEach(function (c) {
      if (c.position.z > pz + CH * 1.5) {
        c.position.z = far - CH;
        far = c.position.z;
      }
    });
  }

  function spawnAhead(pz) {
    var L = LV[G.level];
    if (G.dist > G.nextSpawn) {
      G.nextSpawn += L.gap * (0.85 + Math.random() * 0.4);
      var type = L.types[Math.floor(Math.random() * L.types.length)];
      var lane = Math.floor(Math.random() * 3);
      spawnHazard(type, lane, pz - 48);
      if (Math.random() < 0.5) {
        var other = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
        spawnHazard(L.types[Math.floor(Math.random() * L.types.length)], other, pz - 48);
      }
    }
    if (G.dist > G.nextCoin) {
      G.nextCoin += 16;
      spawnCoin(Math.floor(Math.random() * 3), pz - 48);
    }
  }

  function frame() {
    var dt = Math.min(clock.getDelta(), 0.05);
    var t = (performance.now() - t0) / 1000;

    var L = LV[G.level] || LV[0];
    if (G.mode === 'race') {
      speed += (L.speed - speed) * Math.min(1, dt * 0.9);
      G.dist += speed * dt;
      spawnAhead(player.g.position.z);
      if (G.dist >= L.dist) endLevel(true);
    } else {
      speed += (2.2 - speed) * Math.min(1, dt * 1.2);
    }

    // player
    var targetX = LANES[player.lane];
    player.x += (targetX - player.x) * Math.min(1, dt * 12);
    if (player.air) {
      player.vy -= 14 * dt;
      player.y += player.vy * dt;
      if (player.y <= 0) { player.y = 0; player.vy = 0; player.air = false; setAction('run'); }
    }
    if (player.sliding > 0) player.sliding = Math.max(0, player.sliding - dt);
    player.g.position.set(player.x, player.y, 0);
    player.g.position.z -= speed * dt;
    player.g.scale.y = player.sliding > 0 ? 0.55 : 1;
    blob.visible = player.y < 0.05;
    blob.material.opacity = 0.34 - player.y * 0.25;
    if (player.mixer) player.mixer.update(dt * (0.7 + speed * 0.09));
    if (fallbackLimbs) {
      player.run += dt * (2.4 + speed * 0.35);
      var sw = Math.sin(player.run) * 0.55;
      fallbackLimbs.legL.rotation.x = sw;
      fallbackLimbs.legR.rotation.x = -sw;
      fallbackLimbs.armL.rotation.x = -sw * 0.7;
      fallbackLimbs.armR.rotation.x = sw * 0.7;
    }

    var pz = player.g.position.z;
    recycleChunks(pz);

    // torches follow the corridor
    for (var i = 0; i < torchLights.length; i++) {
      var z = Math.round((pz - 6 - i * 7) / 8) * 8;
      torchLights[i].position.set(((i % 2) ? 1 : -1) * (WALL_X - 0.4), 2.9, z);
      torchLights[i].intensity = (2.6 + 3.2 * L.torch) * (0.88 + 0.12 * Math.sin(t * 9 + i * 2.1));
    }
    // flame shimmer
    scene.traverse(function (o) {
      if (o.userData && o.userData.torch) {
        o.scale.y = 0.9 + 0.22 * Math.sin(t * 11 + o.position.z);
        o.material.opacity = 0.75 + 0.2 * Math.sin(t * 13 + o.position.z * 0.7);
      }
    });

    // hazards
    for (var h = hazards.length - 1; h >= 0; h--) {
      var o = hazards[h];
      var dz = pz - o.z;
      if (Math.abs(dz) < 1.15 && !o.hit && o.lane === player.lane) {
        var clear = false;
        if (o.type === 'spikes' || o.type === 'pit') clear = player.y > 0.55;
        else if (o.type === 'beam' || o.type === 'block') clear = player.sliding > 0;
        if (!clear) {
          o.hit = true; G.hearts--; G.hits++;
          if (G.hearts <= 0) { endLevel(false); return; }
        }
      }
      if (o.z > pz + 14) { hazGroup.remove(o.m); hazards.splice(h, 1); }
    }
    for (var c = coins.length - 1; c >= 0; c--) {
      var co = coins[c];
      co.m.rotation.y += dt * 3;
      co.m.position.y = 0.85 + Math.sin(t * 2.4 + co.ph) * 0.08;
      if (!co.got && Math.abs(pz - co.z) < 1.0 && co.lane === player.lane && player.y < 1.2) {
        co.got = true; G.coins++;
        hazGroup.remove(co.m); coins.splice(c, 1);
        continue;
      }
      if (co.z > pz + 14) { hazGroup.remove(co.m); coins.splice(c, 1); }
    }

    // camera + lamp follow
    camPos.set(player.x * 0.55, 2.55 + player.y * 0.25, pz + 5.4);
    camera.position.lerp(camPos, Math.min(1, dt * 6));
    camLook.set(player.x * 0.8, 1.25, pz - 5);
    camera.lookAt(camLook);
    carry.position.set(player.x + 0.4, 1.45 + player.y, pz + 0.5);
    carry.intensity = 3.6 + 1.6 * Math.sin(t * 7.3);
    lamp.position.set(player.x, 4.3, pz + 1.6);
    lampTarget.position.set(player.x, 0, pz - 3);

    updateHud();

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

  applyMood(LV[0]);
  renderMenu();
  show(scMenu, true);
  requestAnimationFrame(frame);

  window.__tomb = {
    build: BUILD, mode: function () { return G.mode; }, lane: function () { return player.lane; },
    x: function () { return player.x; }, y: function () { return player.y; },
    sliding: function () { return player.sliding; }, dist: function () { return G.dist; },
    start: function (i) { startLevel(i); }
  };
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
