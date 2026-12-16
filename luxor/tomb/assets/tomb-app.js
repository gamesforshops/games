/* مقبرة الفرعون — endless tomb runner (three.js r147, no external assets) */
(function () {
  'use strict';

  /* ---------- i18n ---------- */
  var LANG = 'ar';
  var STR = {
    ar: {
      title: 'مقبرة الفرعون',
      sub: 'اجرِ في ممر المقبرة، تفادَ الفِخاخ، واجمع الكنوز.<br>كلما تقدمت زادت السرعة.',
      start: 'ابدأ الجري', score: 'النقاط', best: 'الأفضل', meters: 'متر',
      lane: '↔ تغيير الممر', jump: '↑ قفز', swipe: 'أو اسحب بإصبعك',
      over: 'انتهت المحاولة', retry: 'حاول مرة أخرى', back: 'القائمة',
      newbest: 'رقم قياسي جديد!', tag: 'مقبرة الفرعون · نسخة ١'
    },
    en: {
      title: "The Pharaoh's Tomb",
      sub: 'Run the tomb corridor, dodge the traps, collect the treasure.<br>It speeds up as you go.',
      start: 'Start running', score: 'Score', best: 'Best', meters: 'm',
      lane: '↔ change lane', jump: '↑ jump', swipe: 'or swipe',
      over: 'Run over', retry: 'Try again', back: 'Menu',
      newbest: 'New best score!', tag: "The Pharaoh's Tomb · build 1"
    }
  };
  var T = STR.ar;
  function num(n) {
    if (LANG !== 'ar') return String(n);
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }

  /* ---------- canvas textures ---------- */
  function cv(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function texFloor() {
    var c = cv(512, 512), x = c.getContext('2d');
    x.fillStyle = '#b8935a'; x.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 4200; i++) {
      x.fillStyle = 'rgba(' + (150 + Math.random() * 70 | 0) + ',' + (110 + Math.random() * 60 | 0) + ',' + (60 + Math.random() * 40 | 0) + ',' + rnd(0.05, 0.22) + ')';
      x.fillRect(Math.random() * 512, Math.random() * 512, rnd(1, 4), rnd(1, 4));
    }
    // stone slabs
    x.strokeStyle = 'rgba(70,44,20,.55)'; x.lineWidth = 3;
    for (var r = 0; r < 4; r++) {
      var y = r * 128;
      x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke();
      var off = (r % 2) ? 128 : 0;
      for (var k = 0; k < 2; k++) {
        x.beginPath(); x.moveTo(off + k * 256, y); x.lineTo(off + k * 256, y + 128); x.stroke();
      }
    }
    // worn sand
    for (var j = 0; j < 26; j++) {
      var g = x.createRadialGradient(Math.random() * 512, Math.random() * 512, 4, Math.random() * 512, Math.random() * 512, rnd(30, 90));
      g.addColorStop(0, 'rgba(214,182,124,.30)'); g.addColorStop(1, 'rgba(214,182,124,0)');
      x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function glyph(x, gx, gy, s, col) {
    x.save(); x.translate(gx, gy); x.scale(s, s);
    x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 1.7; x.lineCap = 'round';
    var kind = Math.floor(Math.random() * 9);
    x.beginPath();
    if (kind === 0) { // ankh
      x.arc(0, -6, 3.4, 0, Math.PI * 2); x.moveTo(0, -2.6); x.lineTo(0, 10);
      x.moveTo(-4.5, 1); x.lineTo(4.5, 1); x.stroke();
    } else if (kind === 1) { // eye
      x.moveTo(-7, 0); x.quadraticCurveTo(0, -6, 7, 0); x.quadraticCurveTo(0, 5, -7, 0); x.stroke();
      x.beginPath(); x.arc(0, 0, 2.1, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.moveTo(-2, 5); x.lineTo(2, 8); x.stroke();
    } else if (kind === 2) { // bird
      x.moveTo(-6, 6); x.quadraticCurveTo(-2, -6, 6, -4); x.stroke();
      x.beginPath(); x.moveTo(-1, 0); x.lineTo(4, 4); x.stroke();
      x.beginPath(); x.arc(6, -5, 1.6, 0, Math.PI * 2); x.fill();
    } else if (kind === 3) { // water
      for (var w = 0; w < 3; w++) { x.beginPath(); x.moveTo(-7, w * 4 - 2); x.quadraticCurveTo(-3, w * 4 - 6, 0, w * 4 - 2); x.quadraticCurveTo(3, w * 4 + 2, 7, w * 4 - 2); x.stroke(); }
    } else if (kind === 4) { // sun disk
      x.arc(0, 0, 5, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.arc(0, 0, 1.8, 0, Math.PI * 2); x.fill();
    } else if (kind === 5) { // reed / column
      x.moveTo(0, 8); x.lineTo(0, -8); x.stroke();
      x.beginPath(); x.moveTo(0, -8); x.quadraticCurveTo(6, -6, 3, 0); x.stroke();
    } else if (kind === 6) { // seated figure
      x.arc(0, -6, 2.4, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.moveTo(0, -3.6); x.lineTo(0, 5); x.moveTo(0, 5); x.lineTo(6, 7); x.moveTo(0, 1); x.lineTo(-5, 4); x.stroke();
    } else if (kind === 7) { // zigzag / snake
      x.moveTo(-7, 4); x.lineTo(-2, -3); x.lineTo(2, 4); x.lineTo(7, -3); x.stroke();
    } else { // box / house
      x.rect(-5, -4, 10, 9); x.stroke();
      x.beginPath(); x.moveTo(-5, -4); x.lineTo(0, -8); x.lineTo(5, -4); x.stroke();
    }
    x.restore();
  }

  function texWall() {
    var W = 512, H = 512, c = cv(W, H), x = c.getContext('2d');
    // plaster
    var g0 = x.createLinearGradient(0, 0, 0, H);
    g0.addColorStop(0, '#caa870'); g0.addColorStop(.55, '#bd9a62'); g0.addColorStop(1, '#9d7c48');
    x.fillStyle = g0; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 3800; i++) {
      x.fillStyle = 'rgba(' + (90 + Math.random() * 60 | 0) + ',' + (70 + Math.random() * 40 | 0) + ',' + (40 + Math.random() * 30 | 0) + ',' + rnd(0.03, 0.13) + ')';
      x.fillRect(Math.random() * W, Math.random() * H, rnd(1, 5), rnd(1, 5));
    }
    // painted frieze band at the top
    var band = 0;
    x.fillStyle = '#2b4f6e'; x.fillRect(0, band, W, 46);
    x.fillStyle = '#d8b45e'; x.fillRect(0, band + 46, W, 7);
    x.fillStyle = '#8c2f24'; x.fillRect(0, band + 53, W, 5);
    for (var d = 0; d < 16; d++) {
      x.save(); x.translate(d * 32 + 16, band + 23);
      x.fillStyle = '#e8c877'; x.beginPath();
      x.moveTo(0, -11); x.lineTo(9, 0); x.lineTo(0, 11); x.lineTo(-9, 0); x.closePath(); x.fill();
      x.fillStyle = '#2b4f6e'; x.beginPath(); x.arc(0, 0, 4.2, 0, Math.PI * 2); x.fill();
      x.restore();
    }
    // hieroglyph registers
    var cols = ['#2f4f6d', '#8c2f24', '#3b6b3f', '#2a2018'];
    var y = 84;
    for (var row = 0; row < 6; row++) {
      var gy = y + row * 62;
      x.strokeStyle = 'rgba(60,40,20,.28)'; x.lineWidth = 1.4;
      x.beginPath(); x.moveTo(0, gy - 12); x.lineTo(W, gy - 12); x.stroke();
      for (var gx = 18; gx < W - 10; gx += 34) {
        glyph(x, gx + rnd(-2, 2), gy + 12, rnd(1.15, 1.5), cols[(Math.random() * cols.length) | 0]);
      }
    }
    // painted figure panel
    x.save();
    x.translate(W * .5, 330);
    x.fillStyle = 'rgba(140,47,36,.75)';
    x.beginPath(); x.ellipse(0, 60, 44, 78, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(43,79,110,.8)';
    x.beginPath(); x.ellipse(0, -34, 20, 24, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(216,180,94,.85)';
    x.fillRect(-26, -58, 52, 8);
    x.restore();
    // grime
    for (var j = 0; j < 30; j++) {
      var g = x.createRadialGradient(rnd(0, W), rnd(0, H), 3, rnd(0, W), rnd(0, H), rnd(24, 80));
      g.addColorStop(0, 'rgba(40,26,12,.22)'); g.addColorStop(1, 'rgba(40,26,12,0)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function texCeil() {
    var c = cv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#1b2340'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 700; i++) {
      x.fillStyle = 'rgba(30,40,70,' + rnd(.05, .25) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, rnd(1, 3), rnd(1, 3));
    }
    for (var s = 0; s < 26; s++) {
      var sx = Math.random() * 256, sy = Math.random() * 256, r = rnd(2.2, 4.6);
      x.fillStyle = 'rgba(232,200,119,' + rnd(.5, .95) + ')';
      x.beginPath();
      for (var p = 0; p < 5; p++) {
        var a1 = -Math.PI / 2 + p * Math.PI * 2 / 5, a2 = a1 + Math.PI / 5;
        x.lineTo(sx + Math.cos(a1) * r, sy + Math.sin(a1) * r);
        x.lineTo(sx + Math.cos(a2) * r * .45, sy + Math.sin(a2) * r * .45);
      }
      x.closePath(); x.fill();
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function texFlame() {
    var c = cv(128, 128), x = c.getContext('2d');
    var g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,250,225,1)');
    g.addColorStop(.22, 'rgba(255,214,120,.95)');
    g.addColorStop(.5, 'rgba(255,150,40,.55)');
    g.addColorStop(1, 'rgba(255,90,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  /* ---------- three setup ---------- */
  var stage = document.getElementById('stage');
  var renderer, scene, camera, clock;
  var W = 1, H = 1;
  var LANES = [-1.85, 0, 1.85];
  var CORR_W = 5.7, WALL_H = 4.6;

  var world = { floor: null, ceil: null, wallL: null, wallR: null, colL: [], colR: [], torches: [] };
  var player = { g: null, lane: 1, x: 0, y: 0, vy: 0, air: false, run: 0, legs: [], arms: [], body: null, shadow: null };
  var obstacles = [], coins = [], pools = {};
  var dust = null;
  var G = {
    mode: 'menu', dist: 0, coins: 0, speed: 8.6, best: 0, t: 0,
    spawnZ: -60, hit: 0, shake: 0, startT: 0
  };

  function initRenderer() {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(window.innerWidth, window.innerHeight);
    if ('outputEncoding' in renderer) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setClearColor(0x0d0703, 1);
    stage.appendChild(renderer.domElement);
    W = window.innerWidth; H = window.innerHeight;
  }

  function buildWorld() {
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x120a05, 16, 62);

    camera = new THREE.PerspectiveCamera(62, W / H, 0.1, 220);
    camera.position.set(0, 3.15, 6.35);
    camera.lookAt(0, 1.35, -7);

    var hemi = new THREE.HemisphereLight(0x8a6a42, 0x140c06, 0.85);
    scene.add(hemi);
    var key = new THREE.PointLight(0xffc074, 1.15, 20, 2);
    key.position.set(0.4, 3.0, 3.4);
    scene.add(key);
    var rim = new THREE.DirectionalLight(0x9fc2ff, 0.28);
    rim.position.set(-2, 4, -6);
    scene.add(rim);

    var fTex = texFloor(), wTex = texWall(), cTex = texCeil();
    var L = 200;

    fTex.repeat.set(3, 34);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(CORR_W, L), new THREE.MeshStandardMaterial({ map: fTex, roughness: .96, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -L / 2 + 10);
    scene.add(floor);
    world.floor = floor;

    cTex.repeat.set(4, 30);
    var ceil = new THREE.Mesh(new THREE.PlaneGeometry(CORR_W, L), new THREE.MeshStandardMaterial({ map: cTex, roughness: .95, metalness: 0 }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, WALL_H, -L / 2 + 10);
    scene.add(ceil);
    world.ceil = ceil;

    wTex.repeat.set(26, 1);
    var wm = new THREE.MeshStandardMaterial({ map: wTex, roughness: .93, metalness: 0 });
    var wl = new THREE.Mesh(new THREE.PlaneGeometry(L, WALL_H), wm);
    wl.rotation.y = Math.PI / 2;
    wl.position.set(-CORR_W / 2, WALL_H / 2, -L / 2 + 10);
    scene.add(wl);
    world.wallL = wl;

    var wTex2 = wTex.clone(); wTex2.needsUpdate = true; wTex2.repeat.set(26, 1);
    var wr = new THREE.Mesh(new THREE.PlaneGeometry(L, WALL_H), new THREE.MeshStandardMaterial({ map: wTex2, roughness: .93, metalness: 0 }));
    wr.rotation.y = -Math.PI / 2;
    wr.position.set(CORR_W / 2, WALL_H / 2, -L / 2 + 10);
    scene.add(wr);
    world.wallR = wr;

    // columns
    var colGeo = new THREE.CylinderGeometry(0.34, 0.38, WALL_H, 14);
    var colMat = new THREE.MeshStandardMaterial({ color: 0x9d7c48, roughness: .88, metalness: 0 });
    var capGeo = new THREE.BoxGeometry(0.92, 0.26, 0.92);
    for (var i = 0; i < 14; i++) {
      var z = -6 - i * 9;
      [-1, 1].forEach(function (side) {
        var g = new THREE.Group();
        var c = new THREE.Mesh(colGeo, colMat);
        c.position.y = WALL_H / 2;
        g.add(c);
        var cap = new THREE.Mesh(capGeo, colMat);
        cap.position.y = WALL_H - 0.2;
        g.add(cap);
        var base = new THREE.Mesh(capGeo, colMat);
        base.position.y = 0.13; base.scale.set(1.15, 1, 1.15);
        g.add(base);
        g.position.set(side * (CORR_W / 2 - 0.16), 0, z);
        scene.add(g);
        (side < 0 ? world.colL : world.colR).push(g);
      });
    }

    // torches
    var flameTex = texFlame();
    var bracketMat = new THREE.MeshStandardMaterial({ color: 0x4a3520, roughness: .8, metalness: .3 });
    for (var t2 = 0; t2 < 12; t2++) {
      var side2 = (t2 % 2) ? 1 : -1;
      var zz = -4 - t2 * 11;
      var g2 = new THREE.Group();
      var br = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.5, 8), bracketMat);
      br.rotation.z = side2 * Math.PI / 2.6;
      br.position.set(-side2 * 0.20, 2.62, 0);
      g2.add(br);
      var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.07, 0.2, 10), bracketMat);
      cup.position.set(-side2 * 0.40, 2.74, 0);
      g2.add(cup);
      var fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: 0xffb45a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
      fl.scale.set(0.62, 0.78, 1);
      fl.position.set(-side2 * 0.40, 3.02, 0);
      g2.add(fl);
      g2.position.set(side2 * (CORR_W / 2 - 0.06), 0, zz);
      scene.add(g2);
      world.torches.push({ g: g2, flame: fl, side: side2, z: zz, ph: Math.random() * 6.28 });
    }

    // two reusable torch lights
    for (var li = 0; li < 2; li++) {
      var pl = new THREE.PointLight(0xff9a3c, 0.9, 11, 2);
      pl.position.set(0, 2.7, -6 - li * 12);
      scene.add(pl);
      world['tl' + li] = pl;
    }

    // dust
    var dGeo = new THREE.BufferGeometry();
    var N = 220, pos = new Float32Array(N * 3);
    for (var d2 = 0; d2 < N; d2++) {
      pos[d2 * 3] = rnd(-CORR_W / 2, CORR_W / 2);
      pos[d2 * 3 + 1] = rnd(0.2, WALL_H - 0.4);
      pos[d2 * 3 + 2] = rnd(-70, 8);
    }
    dGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xd8b98a, size: 0.045, transparent: true, opacity: .45, depthWrite: false }));
    scene.add(dust);
  }

  function buildPlayer() {
    var g = new THREE.Group();
    var skin = new THREE.MeshStandardMaterial({ color: 0x8d5a34, roughness: .62, metalness: 0 });
    var gold = new THREE.MeshStandardMaterial({ color: 0xd9a63f, roughness: .38, metalness: .55 });
    var blue = new THREE.MeshStandardMaterial({ color: 0x2f5f86, roughness: .55, metalness: .05 });
    var white = new THREE.MeshStandardMaterial({ color: 0xf0e4cb, roughness: .8, metalness: 0 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: .8, metalness: 0 });

    var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.5, 12), skin);
    torso.position.y = 0.92;
    g.add(torso);

    var kilt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.26, 0.3, 12), white);
    kilt.position.y = 0.62;
    g.add(kilt);
    var belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.06, 12), gold);
    belt.position.y = 0.77;
    g.add(belt);

    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 8), skin);
    neck.position.y = 1.2;
    g.add(neck);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), skin);
    head.position.y = 1.35; head.scale.set(1, 1.06, .98);
    g.add(head);

    // nemes headdress
    var nem = new THREE.Mesh(new THREE.SphereGeometry(0.178, 16, 14, 0, Math.PI * 2, 0, Math.PI * .62), blue);
    nem.position.y = 1.37; nem.scale.set(1.02, 1.06, 1.04);
    g.add(nem);
    var flapL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.26, 0.1), gold);
    flapL.position.set(-0.14, 1.24, 0.02);
    g.add(flapL);
    var flapR = flapL.clone(); flapR.position.x = 0.14;
    g.add(flapR);
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.163, 0.017, 8, 18), gold);
    band.rotation.x = Math.PI / 2; band.position.y = 1.44;
    g.add(band);
    // eyes
    var eyeGeo = new THREE.SphereGeometry(0.022, 8, 8);
    var eyeMat = new THREE.MeshStandardMaterial({ color: 0x120c07, roughness: .3 });
    var e1 = new THREE.Mesh(eyeGeo, eyeMat); e1.position.set(-0.055, 1.36, 0.138); g.add(e1);
    var e2 = new THREE.Mesh(eyeGeo, eyeMat); e2.position.set(0.055, 1.36, 0.138); g.add(e2);

    function limb(x, y, len, w, mat) {
      var p = new THREE.Group();
      var m = new THREE.Mesh(new THREE.CylinderGeometry(w, w * .85, len, 8), mat);
      m.position.y = -len / 2;
      p.add(m);
      p.position.set(x, y, 0);
      return p;
    }
    var armL = limb(-0.24, 1.12, 0.42, 0.055, skin);
    var armR = limb(0.24, 1.12, 0.42, 0.055, skin);
    var legL = limb(-0.09, 0.52, 0.48, 0.07, skin);
    var legR = limb(0.09, 0.52, 0.48, 0.07, skin);
    var footL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.2), dark); footL.position.y = -0.46; legL.add(footL);
    var footR = footL.clone(); legR.add(footR);
    g.add(armL); g.add(armR); g.add(legL); g.add(legR);

    // amulet
    var am = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 12), gold);
    am.position.set(0, 1.04, 0.18); am.rotation.x = Math.PI / 2;
    g.add(am);

    g.position.set(0, 0, 0);
    scene.add(g);

    var sh = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .34, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012;
    scene.add(sh);

    player.g = g; player.legs = [legL, legR]; player.arms = [armL, armR];
    player.body = torso; player.shadow = sh;
  }

  /* ---------- obstacle pools ---------- */
  function matStone() {
    return new THREE.MeshStandardMaterial({ color: 0x8e7448, roughness: .92, metalness: 0 });
  }
  function makeSpikes() {
    var g = new THREE.Group();
    var m = new THREE.MeshStandardMaterial({ color: 0xb9b0a0, roughness: .55, metalness: .25 });
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        var c = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.42, 7), m);
        c.position.set(-0.5 + i * 0.5, 0.21, -0.34 + j * 0.34);
        g.add(c);
      }
    }
    var plate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.05, 1.2), new THREE.MeshStandardMaterial({ color: 0x5b4a2c, roughness: .95 }));
    plate.position.y = 0.02;
    g.add(plate);
    return g;
  }
  function makePit() {
    var g = new THREE.Group();
    var hole = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.7), new THREE.MeshBasicMaterial({ color: 0x05030a }));
    hole.rotation.x = -Math.PI / 2; hole.position.y = 0.028;
    g.add(hole);
    var rim = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.88), new THREE.MeshBasicMaterial({ color: 0x2a1c0e, transparent: true, opacity: .85 }));
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.024;
    g.add(rim);
    return g;
  }
  function makeBlock() {
    var g = new THREE.Group();
    var m = matStone();
    var b = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.25, 1.25), m);
    b.position.y = 0.62;
    g.add(b);
    var cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 1.4), new THREE.MeshStandardMaterial({ color: 0x6f5a35, roughness: .9 }));
    cap.position.y = 1.3;
    g.add(cap);
    return g;
  }
  function makeCoin() {
    var g = new THREE.Group();
    var m = new THREE.MeshStandardMaterial({ color: 0xf2c75a, emissive: 0x6a4a08, emissiveIntensity: .6, roughness: .3, metalness: .85 });
    var c = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.045, 18), m);
    c.rotation.x = Math.PI / 2;
    g.add(c);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.028, 6, 20), m);
    g.add(ring);
    return g;
  }

  function spawn(type, lane, z) {
    var o;
    if (type === 'spikes') o = { type: type, mesh: makeSpikes(), lane: lane, z: z, h: 0.45 };
    else if (type === 'pit') o = { type: type, mesh: makePit(), lane: lane, z: z, h: 0 };
    else if (type === 'block') o = { type: type, mesh: makeBlock(), lane: lane, z: z, h: 1.3, fall: 0, state: 'wait' };
    o.mesh.position.set(LANES[lane], type === 'block' ? 2.6 : 0, z);
    scene.add(o.mesh);
    obstacles.push(o);
    return o;
  }
  function spawnCoin(lane, z, y) {
    var m = makeCoin();
    m.position.set(LANES[lane], y || 0.95, z);
    scene.add(m);
    coins.push({ mesh: m, lane: lane, z: z, y: y || 0.95, got: false, ph: Math.random() * 6.28 });
  }

  function chunk() {
    var d = G.dist;
    var z = G.spawnZ;
    var lanesFree = [0, 1, 2];
    var r = Math.random();
    var patterns;
    if (d < 60) patterns = ['one', 'one', 'coins'];
    else if (d < 160) patterns = ['one', 'two', 'pit', 'coins', 'one'];
    else patterns = ['one', 'two', 'pit', 'pit2', 'block', 'coins', 'two'];
    var p = patterns[(Math.random() * patterns.length) | 0];

    function pick(arr) { return arr.splice((Math.random() * arr.length) | 0, 1)[0]; }

    if (p === 'one') {
      var l = pick(lanesFree);
      spawn(Math.random() < .55 ? 'spikes' : 'pit', l, z);
    } else if (p === 'two') {
      var a = pick(lanesFree), b = pick(lanesFree);
      spawn('spikes', a, z);
      spawn(Math.random() < .5 ? 'spikes' : 'pit', b, z + rnd(-1, 1));
    } else if (p === 'pit') {
      var l2 = pick(lanesFree);
      spawn('pit', l2, z);
    } else if (p === 'pit2') {
      var a2 = pick(lanesFree), b2 = pick(lanesFree);
      spawn('pit', a2, z);
      spawn('pit', b2, z);
    } else if (p === 'block') {
      var l3 = pick(lanesFree);
      spawn('block', l3, z);
    }
    // coins in a free lane
    if (lanesFree.length && Math.random() < .8) {
      var cl = lanesFree[(Math.random() * lanesFree.length) | 0];
      var n = 3 + ((Math.random() * 3) | 0);
      for (var i = 0; i < n; i++) spawnCoin(cl, z + 3 + i * 2.0);
    }
    G.spawnZ = z - (11 + Math.random() * 6) * (1 - Math.min(.35, G.dist / 900));
  }

  function resetRun() {
    obstacles.forEach(function (o) { scene.remove(o.mesh); });
    coins.forEach(function (c) { scene.remove(c.mesh); });
    obstacles = []; coins = [];
    G.dist = 0; G.coins = 0; G.speed = 8.6; G.spawnZ = -58; G.hit = 0; G.shake = 0;
    player.lane = 1; player.x = 0; player.y = 0; player.vy = 0; player.air = false;
    player.g.position.set(0, 0, 0);
    for (var i = 0; i < 5; i++) { chunk(); }
  }

  /* ---------- input ---------- */
  function moveLane(dir) {
    if (G.mode !== 'run') return;
    var n = Math.max(0, Math.min(2, player.lane + dir));
    if (n !== player.lane) { player.lane = n; }
  }
  function jump() {
    if (G.mode !== 'run') return;
    if (!player.air) { player.air = true; player.vy = 7.5; }
  }
  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { moveLane(-1); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { moveLane(1); e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { jump(); e.preventDefault(); }
    else if (k === 'Enter') { if (G.mode === 'menu') startRun(); else if (G.mode === 'over') startRun(); }
  }, { passive: false });

  var touch = null;
  function onDown(x, y) { touch = { x: x, y: y, t: performance.now(), used: false }; }
  function onMove(x, y) {
    if (!touch || touch.used) return;
    var dx = x - touch.x, dy = y - touch.y;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) {
      moveLane(dx > 0 ? 1 : -1); touch.used = true;
    } else if (dy < -26 && Math.abs(dy) > Math.abs(dx)) {
      jump(); touch.used = true;
    }
  }
  function onUp(x, y) {
    if (!touch) return;
    if (!touch.used && performance.now() - touch.t < 400) jump();
    touch = null;
  }
  function bindTouch() {
    var el = renderer.domElement;
    el.addEventListener('pointerdown', function (e) { onDown(e.clientX, e.clientY); });
    el.addEventListener('pointermove', function (e) { onMove(e.clientX, e.clientY); });
    el.addEventListener('pointerup', function (e) { onUp(e.clientX, e.clientY); });
    el.addEventListener('pointercancel', function () { touch = null; });
    el.addEventListener('touchstart', function (e) { if (e.touches[0]) onDown(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    el.addEventListener('touchmove', function (e) { if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    el.addEventListener('touchend', function (e) { var t = e.changedTouches[0]; onUp(t ? t.clientX : 0, t ? t.clientY : 0); }, { passive: true });
  }

  /* ---------- ui ---------- */
  var el = {
    score: document.getElementById('score'), best: document.getElementById('best'),
    scoreLbl: document.getElementById('scoreLbl'), bestLbl: document.getElementById('bestLbl'),
    start: document.getElementById('startScreen'), over: document.getElementById('overScreen'),
    tTitle: document.getElementById('tTitle'), tSub: document.getElementById('tSub'),
    btnStart: document.getElementById('btnStart'), btnRetry: document.getElementById('btnRetry'), btnBack: document.getElementById('btnBack'),
    hLane: document.getElementById('hLane'), hJump: document.getElementById('hJump'), hSwipe: document.getElementById('hSwipe'),
    oTitle: document.getElementById('oTitle'), oScore: document.getElementById('oScore'), oBest: document.getElementById('oBest'),
    oDist: document.getElementById('oDist'), oScoreLbl: document.getElementById('oScoreLbl'), oBestLbl: document.getElementById('oBestLbl'),
    oDistLbl: document.getElementById('oDistLbl'), oNew: document.getElementById('oNew'),
    btnLang: document.getElementById('btnLang'), buildTag: document.getElementById('buildTag'),
    btnHome: document.getElementById('btnHome')
  };

  function applyLang() {
    T = STR[LANG];
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    el.tTitle.innerHTML = T.title;
    el.tSub.innerHTML = T.sub;
    el.btnStart.textContent = T.start;
    el.btnRetry.textContent = T.retry;
    el.btnBack.textContent = T.back;
    el.oTitle.textContent = T.over;
    el.oNew.textContent = T.newbest;
    el.hLane.textContent = T.lane;
    el.hJump.textContent = T.jump;
    el.hSwipe.textContent = T.swipe;
    el.scoreLbl.textContent = T.score;
    el.bestLbl.textContent = T.best;
    el.oScoreLbl.textContent = T.score;
    el.oBestLbl.textContent = T.best;
    el.oDistLbl.textContent = T.meters;
    el.btnLang.textContent = LANG === 'ar' ? 'EN' : 'ع';
    el.buildTag.textContent = T.tag;
    document.title = T.title;
    el.score.textContent = num(G.score || 0);
    el.best.textContent = num(G.best);
  }

  function startRun() {
    resetRun();
    G.mode = 'run';
    el.start.classList.add('hidden');
    el.over.classList.add('hidden');
    G.startT = performance.now();
  }
  function gameOver() {
    G.mode = 'over';
    var score = Math.floor(G.dist) + G.coins * 5;
    var isBest = score > G.best;
    if (isBest) { G.best = score; try { localStorage.setItem('luxor_tomb_best', String(score)); } catch (e) {} }
    el.oScore.textContent = num(score);
    el.oBest.textContent = num(G.best);
    el.oDist.textContent = num(Math.floor(G.dist));
    el.oNew.classList.toggle('hidden', !isBest || score < 5);
    el.over.classList.remove('hidden');
    el.best.textContent = num(G.best);
  }

  el.btnStart.addEventListener('click', startRun);
  el.btnRetry.addEventListener('click', startRun);
  el.btnBack.addEventListener('click', function () { G.mode = 'menu'; el.over.classList.add('hidden'); el.start.classList.remove('hidden'); });
  el.btnLang.addEventListener('click', function () { LANG = LANG === 'ar' ? 'en' : 'ar'; applyLang(); });
  el.btnHome.addEventListener('click', function () { window.location.href = '../play/'; });

  /* ---------- loop ---------- */
  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!last) last = now;
    var dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    G.t += dt;

    var speed = G.mode === 'run' ? G.speed : (G.mode === 'menu' ? 2.2 : 0.6);

    if (G.mode === 'run') {
      G.dist += speed * dt;
      G.speed = Math.min(27, 8.6 + G.dist * 0.0115);
    }

    // scroll textures
    var fl = world.floor.material.map, wm1 = world.wallL.material.map, wm2 = world.wallR.material.map, cm = world.ceil.material.map;
    fl.offset.y -= speed * dt / 8.5;
    cm.offset.y -= speed * dt / 10.0;
    wm1.offset.x -= speed * dt / 7.7;
    wm2.offset.x -= speed * dt / 7.7;

    // columns + torches recycle
    [world.colL, world.colR].forEach(function (arr) {
      arr.forEach(function (g) {
        g.position.z += speed * dt;
        if (g.position.z > 12) g.position.z -= 14 * 9;
      });
    });
    world.torches.forEach(function (t) {
      t.g.position.z += speed * dt;
      if (t.g.position.z > 12) t.g.position.z -= 12 * 11;
      var s = 0.55 + Math.sin(G.t * 11 + t.ph) * 0.07 + Math.sin(G.t * 27 + t.ph) * 0.03;
      t.flame.scale.set(0.62 * s * 1.6, 0.78 * s * 1.6, 1);
      t.flame.material.opacity = 0.85 + Math.sin(G.t * 9 + t.ph) * 0.12;
    });
    // nearest torches light
    var near = world.torches.slice().sort(function (a, b) { return Math.abs(a.g.position.z) - Math.abs(b.g.position.z); });
    if (near[0]) { world.tl0.position.set(near[0].g.position.x * 0.8, 2.7, near[0].g.position.z); world.tl0.intensity = 0.85 + Math.sin(G.t * 8) * 0.12; }
    if (near[1]) { world.tl1.position.set(near[1].g.position.x * 0.8, 2.7, near[1].g.position.z); world.tl1.intensity = 0.7; }

    // spawn ahead
    if (G.mode === 'run') {
      var far = G.spawnZ;
      while (far > -95) { chunk(); far = G.spawnZ; }
    }

    // player
    var targetX = LANES[player.lane];
    player.x += (targetX - player.x) * Math.min(1, dt * 15);
    if (player.air) {
      player.vy -= 23 * dt;
      player.y += player.vy * dt;
      if (player.y <= 0) { player.y = 0; player.vy = 0; player.air = false; }
    }
    player.g.position.x = player.x;
    player.g.position.y = player.y;
    player.run += dt * (G.mode === 'run' ? G.speed * 0.62 : 4);
    var sw = Math.sin(player.run) * (G.mode === 'run' ? 0.72 : 0.28);
    player.legs[0].rotation.x = sw;
    player.legs[1].rotation.x = -sw;
    player.arms[0].rotation.x = -sw * 0.75;
    player.arms[1].rotation.x = sw * 0.75;
    player.g.rotation.z = Math.sin(player.run * .5) * 0.045;
    player.g.rotation.y = player.x * -0.06;
    var bob = Math.abs(Math.sin(player.run)) * 0.05;
    player.g.position.y = player.y + bob * (player.air ? 0 : 1);
    player.shadow.position.set(player.x, 0.012, 0.02);
    var sc = 1 - Math.min(0.6, player.y * 0.35);
    player.shadow.scale.set(sc, sc, sc);
    player.shadow.material.opacity = 0.34 * sc;

    // obstacles
    for (var i = obstacles.length - 1; i >= 0; i--) {
      var o = obstacles[i];
      var pz = o.z;
      o.z += speed * dt;
      o.mesh.position.z = o.z;
      if (o.type === 'block') {
        if (o.state === 'wait' && o.z > -9.5) o.state = 'falling';
        if (o.state === 'falling') {
          o.fall += dt;
          o.mesh.position.y = Math.max(0, 2.6 - o.fall * 9.5);
          if (o.mesh.position.y <= 0) { o.state = 'down'; o.fall = 0; }
        } else if (o.state === 'down') {
          o.fall += dt;
          if (o.fall > 1.6) { o.state = 'rising'; }
        } else if (o.state === 'rising') {
          o.fall += dt;
          o.mesh.position.y = Math.min(2.6, (o.fall - 1.6) * 6);
          if (o.mesh.position.y >= 2.6) { o.state = 'gone'; }
        }
      }
      // collision
      if (G.mode === 'run' && pz < 0.62 && o.z > -0.62 && o.lane === player.lane) {
        var hit = false;
        if (o.type === 'spikes' && player.y < 0.55) hit = true;
        if (o.type === 'pit' && player.y < 0.22) hit = true;
        if (o.type === 'block' && (o.state === 'down' || o.state === 'falling') && player.y < 1.35) hit = true;
        if (hit) { G.mode = 'over'; G.shake = 0.5; gameOver(); }
      }
      if (o.z > 10 || (o.type === 'block' && o.state === 'gone' && o.z > 4)) {
        scene.remove(o.mesh);
        obstacles.splice(i, 1);
      }
    }

    // coins
    for (var j = coins.length - 1; j >= 0; j--) {
      var c = coins[j];
      var cpz = c.z;
      c.z += speed * dt;
      c.mesh.position.z = c.z;
      c.mesh.rotation.y += dt * 3.2;
      c.mesh.position.y = c.y + Math.sin(G.t * 2.4 + c.ph) * 0.07;
      if (!c.got && G.mode === 'run' && cpz < 0.75 && c.z > -0.75 && c.lane === player.lane && Math.abs(player.y + 0.9 - c.mesh.position.y) < 1.15) {
        c.got = true; G.coins++;
        scene.remove(c.mesh); coins.splice(j, 1);
        continue;
      }
      if (c.z > 10) { scene.remove(c.mesh); coins.splice(j, 1); }
    }

    // dust drift
    if (dust) {
      var pa = dust.geometry.attributes.position;
      for (var k = 0; k < pa.count; k++) {
        var zz = pa.getZ(k) + speed * dt * 0.85;
        if (zz > 9) zz -= 78;
        pa.setZ(k, zz);
        pa.setY(k, pa.getY(k) + Math.sin(G.t * 1.7 + k) * 0.0016);
      }
      pa.needsUpdate = true;
    }

    // camera shake + sway
    G.shake = Math.max(0, G.shake - dt);
    var shk = G.shake > 0 ? (Math.random() - 0.5) * 0.22 : 0;
    camera.position.x = Math.sin(G.dist * 0.045) * 0.12 + shk;
    camera.position.y = 3.15 + Math.sin(G.dist * 0.07) * 0.05 + shk * 0.5;
    camera.lookAt(player.x * 0.32, 1.35, -7);

    // hud
    if (G.mode === 'run') {
      var sc2 = Math.floor(G.dist) + G.coins * 5;
      if (G.score !== sc2) { G.score = sc2; el.score.textContent = num(sc2); }
    }

    renderer.render(scene, camera);
  }

  function onResize() {
    W = window.innerWidth; H = window.innerHeight;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H);
  }
  window.addEventListener('resize', onResize);

  function boot() {
    try { G.best = parseInt(localStorage.getItem('luxor_tomb_best') || '0', 10) || 0; } catch (e) { G.best = 0; }
    initRenderer();
    buildWorld();
    buildPlayer();
    bindTouch();
    applyLang();
    el.best.textContent = num(G.best);
    resetRun();
    requestAnimationFrame(frame);
  }

  window.__tomb = {
    start: startRun,
    info: function () { return { mode: G.mode, dist: Math.floor(G.dist), coins: G.coins, speed: +G.speed.toFixed(2), best: G.best, obstacles: obstacles.length, coinsLeft: coins.length }; },
    lane: function (d) { moveLane(d); },
    jump: jump,
    forceSpawn: function (type, lane, z) { return spawn(type, lane, z || -12); }
  };

  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(boot, 0);
  else window.addEventListener('DOMContentLoaded', boot);
})();
