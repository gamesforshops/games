/* سباق المراكب — felucca race on the Nile at Luxor (three.js r147, no external assets) */
(function () {
  'use strict';

  /* ---------- i18n ---------- */
  var LANG = 'ar';
  var STR = {
    ar: {
      title: 'سباق المراكب',
      sub: 'سُق مركبك في النيل بين الكورنيش والبر الغربي،<br>اجمع الركاب وتفادَ المراكب والرمال.',
      start: 'ابدأ السباق', timer: 'الوقت', best: 'أفضل وقت', pax: 'ركاب',
      steer: '↔ وجّه المركب', swipe: 'أو اسحب بإصبعك',
      done: 'وصلت!', yourTime: 'وقتك', retry: 'سباق آخر', back: 'القائمة',
      newbest: 'أفضل وقت جديد!', tag: 'سباق المراكب · نسخة ١',
      go: 'انطلق!', ready: 'استعد'
    },
    en: {
      title: 'Felucca Race',
      sub: 'Sail the Nile between the Luxor corniche and the west bank. Pick up passengers and dodge boats and sandbars.',
      start: 'Start the race', timer: 'Time', best: 'Best time', pax: 'Passengers',
      steer: '↔ steer', swipe: 'or drag your finger',
      done: 'Finished!', yourTime: 'Your time', retry: 'Race again', back: 'Menu',
      newbest: 'New best time!', tag: 'Felucca Race · build 1',
      go: 'GO!', ready: 'Ready'
    }
  };
  var T = STR.ar;
  function num(n) {
    if (LANG !== 'ar') return String(n);
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }
  function fmt(sec) {
    sec = Math.max(0, sec);
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    var str = m + ':' + (s < 10 ? '0' + s : String(s));
    return num(str);
  }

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

  function texWater() {
    var c = cv(512, 512), x = c.getContext('2d');
    x.fillStyle = '#2c7288'; x.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 34; i++) {
      var g = x.createRadialGradient(Math.random() * 512, Math.random() * 512, 2, Math.random() * 512, Math.random() * 512, rnd(60, 180));
      g.addColorStop(0, 'rgba(76,158,178,0.10)'); g.addColorStop(1, 'rgba(76,158,178,0)');
      x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    }
    for (var j = 0; j < 1500; j++) {
      var y = Math.random() * 512, sx = Math.random() * 512, len = rnd(8, 46);
      x.strokeStyle = 'rgba(196,238,246,' + rnd(.02, .09).toFixed(3) + ')';
      x.lineWidth = rnd(.5, 1.6);
      x.beginPath(); x.moveTo(sx, y);
      x.quadraticCurveTo(sx + len / 2, y + rnd(-2.4, 2.4), sx + len, y + rnd(-1, 1));
      x.stroke();
    }
    for (var k = 0; k < 300; k++) {
      var y2 = Math.random() * 512, sx2 = Math.random() * 512, l2 = rnd(10, 40);
      x.strokeStyle = 'rgba(18,64,84,' + rnd(.03, .10).toFixed(3) + ')';
      x.lineWidth = rnd(.6, 1.8);
      x.beginPath(); x.moveTo(sx2, y2); x.lineTo(sx2 + l2, y2 + rnd(-1, 1)); x.stroke();
    }
    return tex(c, 26, 26);
  }

  function texSand() {
    var c = cv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#cbb083'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 2200; i++) {
      x.fillStyle = 'rgba(' + (160 + Math.random() * 70 | 0) + ',' + (130 + Math.random() * 60 | 0) + ',' + (90 + Math.random() * 40 | 0) + ',' + rnd(.05, .25) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, rnd(1, 3), rnd(1, 3));
    }
    for (var j = 0; j < 40; j++) {
      x.strokeStyle = 'rgba(150,120,80,.18)'; x.lineWidth = 1;
      x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, rnd(10, 60), 0, 6.3); x.stroke();
    }
    return tex(c, 6, 6);
  }

  function texField() {
    var c = cv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#5f8f45'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 1200; i++) {
      x.fillStyle = 'rgba(' + (60 + Math.random() * 60 | 0) + ',' + (110 + Math.random() * 70 | 0) + ',' + (50 + Math.random() * 40 | 0) + ',' + rnd(.08, .3) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, rnd(2, 6), rnd(2, 6));
    }
    x.strokeStyle = 'rgba(40,70,30,.35)'; x.lineWidth = 2;
    for (var k = 0; k < 8; k++) { var y = k * 32; x.beginPath(); x.moveTo(0, y); x.lineTo(256, y + rnd(-6, 6)); x.stroke(); }
    return tex(c, 8, 8);
  }

  function texStone() {
    var c = cv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#c9b48c'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 1500; i++) {
      x.fillStyle = 'rgba(' + (170 + Math.random() * 50 | 0) + ',' + (150 + Math.random() * 40 | 0) + ',' + (110 + Math.random() * 40 | 0) + ',' + rnd(.05, .2) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, rnd(1, 4), rnd(1, 4));
    }
    x.strokeStyle = 'rgba(120,100,70,.35)'; x.lineWidth = 2;
    for (var r = 0; r < 6; r++) { x.beginPath(); x.moveTo(0, r * 42); x.lineTo(256, r * 42); x.stroke(); }
    return tex(c, 3, 3);
  }

  function texSail() {
    var c = cv(128, 128), x = c.getContext('2d');
    x.fillStyle = '#f4ecda'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = 'rgba(210,196,168,.9)'; x.lineWidth = 3;
    for (var i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, i * 24); x.lineTo(128, i * 24 + 6); x.stroke(); }
    x.strokeStyle = 'rgba(180,160,130,.6)'; x.lineWidth = 1;
    for (var j = 0; j < 10; j++) { x.beginPath(); x.moveTo(j * 14, 0); x.lineTo(j * 14 + 4, 128); x.stroke(); }
    var t = new THREE.CanvasTexture(c);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function texSky() {
    var c = cv(8, 256), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#2f6f9e');
    g.addColorStop(.42, '#7fb6cf');
    g.addColorStop(.68, '#d9e4d8');
    g.addColorStop(.86, '#f2dcb4');
    g.addColorStop(1, '#f6e3c2');
    x.fillStyle = g; x.fillRect(0, 0, 8, 256);
    var t = new THREE.CanvasTexture(c);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  /* ---------- globals ---------- */
  var stage = document.getElementById('stage');
  var renderer, scene, camera, clock;
  var W = 1, H = 1;
  var G = {
    mode: 'menu', t: 0, dist: 0, speed: 11, steer: 0, x: 0, roll: 0,
    time: 0, pax: 0, best: 0, slow: 0, shake: 0, countdown: 0, prog: 0
  };
  var COURSE = 900;
  var CHAN = 24;
  var water = null, waterMat = null, banks = [], deco = [], obstacles = [], pickups = [], gate = null;
  var boat = null;

  /* ---------- scene ---------- */
  function initRenderer() {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(window.innerWidth, window.innerHeight);
    if ('outputEncoding' in renderer) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    stage.appendChild(renderer.domElement);
    W = window.innerWidth; H = window.innerHeight;
  }

  function buildWorld() {
    scene = new THREE.Scene();
    var sky = texSky();
    scene.background = sky;
    scene.fog = new THREE.Fog(0xd7e3dc, 120, 520);

    camera = new THREE.PerspectiveCamera(74, W / H, 0.1, 900);
    camera.position.set(0, 10.5, 21);
    camera.lookAt(0, 1.4, -46);

    scene.add(new THREE.HemisphereLight(0xdff0ff, 0x5a4a30, 0.82));
    var sun = new THREE.DirectionalLight(0xffe6bb, 1.02);
    sun.position.set(-40, 46, -30);
    scene.add(sun);
    var fill = new THREE.DirectionalLight(0xbcd8ee, 0.35);
    fill.position.set(30, 14, 26);
    scene.add(fill);

    // water
    waterMat = new THREE.MeshStandardMaterial({ map: texWater(), roughness: .64, metalness: 0.0, color: 0xe6f4f7 });
    water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0, -420);
    scene.add(water);

    // banks
    var sandMat = new THREE.MeshStandardMaterial({ map: texSand(), roughness: .96 });
    var fieldMat = new THREE.MeshStandardMaterial({ map: texField(), roughness: .95 });
    var stoneMat = new THREE.MeshStandardMaterial({ map: texStone(), roughness: .9 });
    var paveMat = new THREE.MeshStandardMaterial({ map: texStone(), color: 0xd8cdb4, roughness: .92 });

    // east bank: stone quay wall, corniche walk, city ground
    var quay = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 760), stoneMat);
    quay.position.set(27.5, 1.2, -240);
    scene.add(quay);
    var corniche = new THREE.Mesh(new THREE.PlaneGeometry(11, 760), paveMat);
    corniche.rotation.x = -Math.PI / 2;
    corniche.position.set(34.5, 3.35, -240);
    scene.add(corniche);
    var eastGround = new THREE.Mesh(new THREE.PlaneGeometry(190, 760), sandMat);
    eastGround.rotation.x = -Math.PI / 2;
    eastGround.position.set(134, 3.3, -240);
    scene.add(eastGround);

    // west bank: sand shelf, fields, then the Theban cliffs
    var westSand = new THREE.Mesh(new THREE.PlaneGeometry(20, 760), sandMat);
    westSand.rotation.x = -Math.PI / 2;
    westSand.position.set(-36, 1.05, -240);
    scene.add(westSand);
    var westFields = new THREE.Mesh(new THREE.PlaneGeometry(120, 760), fieldMat);
    westFields.rotation.x = -Math.PI / 2;
    westFields.position.set(-106, 0.95, -240);
    scene.add(westFields);
    banks = [eastGround, westFields, westSand, corniche, quay];

    // decor pools
    for (var i = 0; i < 30; i++) addBuilding();
    for (var j = 0; j < 46; j++) addPalm();
    for (var k = 0; k < 14; k++) addCliff();
    for (var m = 0; m < 3; m++) addTemple();

    // finish gate
    gate = new THREE.Group();
    var gMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .6 });
    var b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.2, 12), new THREE.MeshStandardMaterial({ color: 0xe05a3c, roughness: .6 }));
    b1.position.set(-26, 1, 0); gate.add(b1);
    var b2 = b1.clone(); b2.position.x = 26; gate.add(b2);
    var banner = new THREE.Mesh(new THREE.PlaneGeometry(52, 4), new THREE.MeshStandardMaterial({ map: makeBannerTex(), side: THREE.DoubleSide, roughness: .85 }));
    banner.position.set(0, 8.6, 0);
    gate.add(banner);
    var post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 8, 8), gMat); post1.position.set(-26, 4, 0); gate.add(post1);
    var post2 = post1.clone(); post2.position.x = 26; gate.add(post2);
    gate.position.set(0, 0, -COURSE);
    scene.add(gate);
  }

  function makeBannerTex() {
    var c = cv(512, 64), x = c.getContext('2d');
    x.fillStyle = '#12798f'; x.fillRect(0, 0, 512, 64);
    x.fillStyle = '#f6e7b8'; x.fillRect(0, 0, 512, 7); x.fillRect(0, 57, 512, 7);
    x.fillStyle = '#eaf7fa';
    for (var i = 0; i < 24; i++) { x.beginPath(); x.moveTo(i * 22 + 11, 18); x.lineTo(i * 22 + 20, 32); x.lineTo(i * 22 + 11, 46); x.lineTo(i * 22 + 2, 32); x.closePath(); x.fill(); }
    var t = new THREE.CanvasTexture(c);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function addBuilding() {
    var w = rnd(6, 14), h = rnd(5, 13), d = rnd(6, 14);
    var cols = [0xd8c39a, 0xcdb489, 0xe0cfae, 0xbfa87e, 0xc9b9a0];
    var m = new THREE.MeshStandardMaterial({ color: cols[(Math.random() * cols.length) | 0], roughness: .92 });
    var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    var east = Math.random() < .6;
    var base = east ? 3.3 : 0.95;
    b.position.set(east ? rnd(58, 165) : rnd(-165, -62), base + h / 2, rnd(-300, 40));
    b.userData.side = east ? 1 : -1;
    scene.add(b);
    deco.push({ m: b, side: b.userData.side, kind: 'bld' });
    if (Math.random() < .4) {
      var dome = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * .34, 14, 9, 0, 6.3, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb9d6cf, roughness: .7 }));
      dome.position.set(b.position.x, base + h, b.position.z);
      scene.add(dome);
      deco.push({ m: dome, side: b.userData.side, kind: 'bld' });
    }
    if (Math.random() < .5) {
      var win = new THREE.Mesh(new THREE.BoxGeometry(w * .82, h * .18, d * 1.02), new THREE.MeshStandardMaterial({ color: 0x7d6a52, roughness: .8 }));
      win.position.set(b.position.x, base + h * .62, b.position.z);
      scene.add(win);
      deco.push({ m: win, side: b.userData.side, kind: 'bld' });
    }
  }

  function addPalm() {
    var g = new THREE.Group();
    var th = rnd(7, 12);
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, th, 7), new THREE.MeshStandardMaterial({ color: 0x8a6b45, roughness: .95 }));
    trunk.position.y = th / 2;
    g.add(trunk);
    var leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: .9, side: THREE.DoubleSide });
    var leafMat2 = new THREE.MeshStandardMaterial({ color: 0x4f8f44, roughness: .9, side: THREE.DoubleSide });
    for (var i = 0; i < 9; i++) {
      var leaf = new THREE.Mesh(new THREE.ConeGeometry(0.42, rnd(3.4, 4.6), 4), i % 2 ? leafMat : leafMat2);
      leaf.position.y = th;
      leaf.rotation.z = rnd(0.7, 1.35) * (i % 2 ? 1 : -1);
      leaf.rotation.y = (i / 9) * 6.28;
      leaf.position.x = Math.cos(i * 1.3) * 0.5;
      leaf.position.z = Math.sin(i * 1.3) * 0.5;
      g.add(leaf);
    }
    var east = Math.random() < .62;
    g.position.set(east ? rnd(29, 40) : rnd(-48, -30), east ? 3.3 : 0.95, rnd(-300, 40));
    g.scale.setScalar(rnd(.9, 1.25));
    scene.add(g);
    deco.push({ m: g, side: east ? 1 : -1, kind: 'palm' });
  }

  function addCliff() {
    var geo = new THREE.IcosahedronGeometry(rnd(13, 21), 1);
    var mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xbf9a6b, roughness: 1, flatShading: true }));
    mesh.scale.set(rnd(1.2, 1.9), rnd(1.1, 1.8), rnd(1.3, 2.2));
    mesh.position.set(rnd(-240, -125), rnd(-4, 4), rnd(-320, 40));
    scene.add(mesh);
    deco.push({ m: mesh, side: -1, kind: 'cliff' });
  }

  function addTemple() {
    var g = new THREE.Group();
    var mat = new THREE.MeshStandardMaterial({ map: texStone(), color: 0xdec9a2, roughness: .93 });
    // platform
    var plat = new THREE.Mesh(new THREE.BoxGeometry(26, 1.6, 15), mat);
    plat.position.set(0, 0.8, 0); g.add(plat);
    // colonnade
    for (var i = 0; i < 6; i++) {
      var col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 10, 10), mat);
      col.position.set(-10 + i * 4, 6.6, 0); g.add(col);
      var cap = new THREE.Mesh(new THREE.BoxGeometry(3, 0.9, 3), mat);
      cap.position.set(-10 + i * 4, 11.9, 0); g.add(cap);
    }
    var arch = new THREE.Mesh(new THREE.BoxGeometry(25, 1.8, 3.6), mat);
    arch.position.set(0, 13.2, 0); g.add(arch);
    var cornice = new THREE.Mesh(new THREE.BoxGeometry(27, 1.2, 5.4), mat);
    cornice.position.set(0, 14.6, 0); g.add(cornice);
    // pylon towers
    [-13, 13].forEach(function (x) {
      var p = new THREE.Mesh(new THREE.BoxGeometry(6.5, 17, 8), mat);
      p.position.set(x, 8.5, 0); g.add(p);
      var top = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.1, 8.8), mat);
      top.position.set(x, 17.4, 0); g.add(top);
    });
    // obelisk
    var ob = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 15, 4), mat);
    ob.position.set(0, 8.1, 9.5); g.add(ob);
    g.position.set(rnd(34, 44), 3.3, rnd(-260, 10));
    scene.add(g);
    deco.push({ m: g, side: 1, kind: 'temple' });
  }

  /* ---------- boats ---------- */
  function makeFelucca(scale, sailCol) {
    var g = new THREE.Group();
    var hullMat = new THREE.MeshStandardMaterial({ color: 0x53341d, roughness: .85 });
    var deckMat = new THREE.MeshStandardMaterial({ color: 0x7d5a2e, roughness: .9 });
    var hull = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), hullMat);
    hull.scale.set(1.15, 0.42, 3.1);
    hull.position.y = 0.22;
    g.add(hull);
    var deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 4.4), deckMat);
    deck.position.y = 0.42;
    g.add(deck);
    // thwarts + stern deck
    [-1.1, 0.15, 1.25].forEach(function (z) {
      var t = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 0.28), deckMat);
      t.position.set(0, 0.5, z); g.add(t);
    });
    var stern = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.14, 1.0), new THREE.MeshStandardMaterial({ color: 0x8a6535, roughness: .9 }));
    stern.position.set(0, 0.52, 1.85); g.add(stern);
    var tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), deckMat);
    tiller.position.set(0, 0.62, 2.35); tiller.rotation.x = 0.5; g.add(tiller);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 6, 20), deckMat);
    rim.rotation.x = Math.PI / 2; rim.scale.set(1.05, 2.8, 1);
    rim.position.y = 0.44;
    g.add(rim);
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.6, 8), new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: .9 }));
    mast.position.set(0, 3.0, -0.2);
    g.add(mast);
    var yard = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.25, 6), new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: .9 }));
    yard.position.set(-0.71, 3.4, -0.16);
    yard.rotation.z = -0.756;
    g.add(yard);
    var sailGeo = new THREE.BufferGeometry();
    var v = new Float32Array([
      -2.5, 1.5, -0.14, 1.08, 5.3, -0.14, -0.15, 0.9, -0.14,
      -0.15, 0.9, -0.14, 1.08, 5.3, -0.14, 1.0, 1.5, -0.14
    ]);
    sailGeo.setAttribute('position', new THREE.BufferAttribute(v, 3));
    sailGeo.computeVertexNormals();
    var sailMat = new THREE.MeshStandardMaterial({ map: texSail(), color: sailCol || 0xffffff, side: THREE.DoubleSide, roughness: .85 });
    var sail = new THREE.Mesh(sailGeo, sailMat);
    g.add(sail);
    var rudder = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.5), hullMat);
    rudder.position.set(0, 0.3, 2.9);
    g.add(rudder);
    g.scale.setScalar(scale || 1);
    return g;
  }

  function buildPlayerBoat() {
    boat = makeFelucca(0.92, 0xf6efdd);
    scene.add(boat);
    // wake
    var wc = cv(64, 64), wx = wc.getContext('2d');
    var g = wx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    wx.fillStyle = g; wx.fillRect(0, 0, 64, 64);
    var wt = new THREE.CanvasTexture(wc);
    var wakeMat = new THREE.MeshBasicMaterial({ map: wt, transparent: true, opacity: .38, depthWrite: false });
    var wake = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 9), wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(0, 0.06, 4.2);
    boat.add(wake);
    boat.userData.wake = wake;
  }

  function makeFerry() {
    var g = new THREE.Group();
    var hull = new THREE.Mesh(new THREE.BoxGeometry(7, 1.2, 15), new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: .85 }));
    hull.position.y = 0.5; g.add(hull);
    var cabin = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.9, 8), new THREE.MeshStandardMaterial({ color: 0xd6cdb6, roughness: .9 }));
    cabin.position.y = 1.9; g.add(cabin);
    var roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.2, 9), new THREE.MeshStandardMaterial({ color: 0x8a6f4c, roughness: .9 }));
    roof.position.y = 2.95; g.add(roof);
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.35, 15.1), new THREE.MeshStandardMaterial({ color: 0x2f6f86, roughness: .8 }));
    stripe.position.y = 1.05; g.add(stripe);
    return g;
  }

  function makeSandbar() {
    var g = new THREE.Group();
    var m = new THREE.MeshStandardMaterial({ map: texSand(), color: 0xd9c295, roughness: 1 });
    var s = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.1, 0.35, 18), m);
    s.scale.set(rnd(3.4, 6), 1, rnd(4.4, 9));
    s.position.y = 0.1;
    g.add(s);
    var foam = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 22), new THREE.MeshBasicMaterial({ color: 0xeaf7fa, transparent: true, opacity: .45, side: THREE.DoubleSide }));
    foam.rotation.x = -Math.PI / 2; foam.position.y = 0.06; foam.scale.set(s.scale.x, s.scale.z, 1);
    g.add(foam);
    return g;
  }

  function makePontoon() {
    var g = new THREE.Group();
    var deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 2.4), new THREE.MeshStandardMaterial({ color: 0xb98f5a, roughness: .9 }));
    deck.position.y = 0.2; g.add(deck);
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 6), new THREE.MeshStandardMaterial({ color: 0x6b4a2c }));
    post.position.set(-1, 0.8, -1); g.add(post);
    var post2 = post.clone(); post2.position.set(1, 0.8, -1); g.add(post2);
    // passenger
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.15, 10), new THREE.MeshStandardMaterial({ color: 0xf0ead8, roughness: .9 }));
    body.position.y = 0.95; g.add(body);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), new THREE.MeshStandardMaterial({ color: 0x8d5a34, roughness: .7 }));
    head.position.y = 1.68; g.add(head);
    var turban = new THREE.Mesh(new THREE.SphereGeometry(0.235, 12, 8, 0, 6.3, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f6f86, roughness: .85 }));
    turban.position.y = 1.74; g.add(turban);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 6, 22), new THREE.MeshBasicMaterial({ color: 0x9fe6f2, transparent: true, opacity: .55 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; g.add(ring);
    g.userData.ring = ring;
    return g;
  }

  function makeBuoy() {
    var g = new THREE.Group();
    var b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe4663c, roughness: .7 }));
    b.position.y = 0.25; g.add(b);
    var top = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .7 }));
    top.position.y = 0.85; g.add(top);
    return g;
  }

  /* ---------- spawning ---------- */
  function spawnObstacle(kind, z, x) {
    var o = { kind: kind, z: z, x: x === undefined ? rnd(-CHAN + 3, CHAN - 3) : x, vx: 0 };
    if (kind === 'felucca') {
      o.mesh = makeFelucca(rnd(.8, 1.05), [0xffffff, 0xe9dcc0, 0xd8e8ea][(Math.random() * 3) | 0]);
      o.vx = rnd(-1.2, 1.2);
    } else if (kind === 'ferry') {
      o.mesh = makeFerry();
      o.x = Math.random() < .5 ? -CHAN - 8 : CHAN + 8;
      o.vx = o.x < 0 ? rnd(3.2, 4.6) : -rnd(3.2, 4.6);
      o.mesh.rotation.y = o.vx > 0 ? 0 : Math.PI;
    } else {
      o.mesh = makeSandbar();
      o.x = Math.random() < .6 ? (Math.random() < .5 ? rnd(-CHAN, -CHAN + 9) : rnd(CHAN - 9, CHAN)) : rnd(-8, 8);
    }
    o.mesh.position.set(o.x, 0, z);
    scene.add(o.mesh);
    obstacles.push(o);
    return o;
  }

  function spawnPickup(z) {
    var g = makePontoon();
    var x = rnd(-CHAN + 4, CHAN - 4);
    g.position.set(x, 0, z);
    scene.add(g);
    pickups.push({ mesh: g, x: x, z: z, got: false, ph: Math.random() * 6.28 });
  }

  function spawnBuoys(z) {
    [-1, 1].forEach(function (s) {
      var b = makeBuoy();
      b.position.set(s * (CHAN + 2.5), 0, z);
      scene.add(b);
      deco.push({ m: b, side: s, tmp: true });
    });
  }

  var nextSpawn = -60, nextPickup = -40, nextBuoy = -30;
  function pumpSpawns() {
    while (nextSpawn > G.dist - 260) {
      var d = G.dist;
      var r = Math.random();
      var kind = r < .42 ? 'felucca' : (r < .68 ? 'sandbar' : 'ferry');
      if (d < 90) kind = 'felucca';
      spawnObstacle(kind, -170 + (nextSpawn - G.dist));
      nextSpawn -= rnd(34, 52);
    }
    while (nextPickup > G.dist - 200) {
      spawnPickup(-150 + (nextPickup - G.dist));
      nextPickup -= rnd(48, 78);
    }
    while (nextBuoy > G.dist - 120) {
      spawnBuoys(-110 + (nextBuoy - G.dist));
      nextBuoy -= 40;
    }
  }

  function resetRace() {
    obstacles.forEach(function (o) { scene.remove(o.mesh); });
    pickups.forEach(function (p) { scene.remove(p.mesh); });
    deco.forEach(function (d) { if (d.tmp) scene.remove(d.m); });
    deco = deco.filter(function (d) { return !d.tmp; });
    obstacles = []; pickups = [];
    G.dist = 0; G.speed = 11; G.x = 0; G.steer = 0; G.time = 0; G.pax = 0; G.slow = 0; G.shake = 0; G.prog = 0;
    nextSpawn = -60; nextPickup = -40; nextBuoy = -30;
    for (var i = 0; i < 30; i++) addBuilding();
    for (var j = 0; j < 30; j++) addPalm();
    for (var k = 0; k < 14; k++) addCliff();
    for (var m = 0; m < 2; m++) addTemple();
    gate.position.z = -COURSE;
    pumpSpawns();
    boat.position.set(0, 0, 0);
  }

  /* ---------- input ---------- */
  var keys = { left: false, right: false };
  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.left = true; e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.right = true; e.preventDefault(); }
    if (e.key === 'Enter') { if (G.mode === 'menu' || G.mode === 'over') startRace(); }
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  });

  var drag = null;
  function bindTouch() {
    var el = renderer.domElement;
    function down(x) { drag = { x0: x, steer: 0 }; }
    function move(x) { if (drag) drag.steer = Math.max(-1, Math.min(1, (x - drag.x0) / 90)); }
    function up() { drag = null; }
    el.addEventListener('pointerdown', function (e) { down(e.clientX); });
    el.addEventListener('pointermove', function (e) { move(e.clientX); });
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('touchstart', function (e) { if (e.touches[0]) down(e.touches[0].clientX); }, { passive: true });
    el.addEventListener('touchmove', function (e) { if (e.touches[0]) move(e.touches[0].clientX); }, { passive: true });
    el.addEventListener('touchend', up, { passive: true });
  }

  /* ---------- ui ---------- */
  var el = {
    timer: document.getElementById('timer'), best: document.getElementById('best'),
    timerLbl: document.getElementById('timerLbl'), bestLbl: document.getElementById('bestLbl'),
    start: document.getElementById('startScreen'), end: document.getElementById('endScreen'),
    tTitle: document.getElementById('tTitle'), tSub: document.getElementById('tSub'), btnStart: document.getElementById('btnStart'),
    hSteer: document.getElementById('hSteer'), hSwipe: document.getElementById('hSwipe'),
    eTitle: document.getElementById('eTitle'), eTime: document.getElementById('eTime'), eBest: document.getElementById('eBest'),
    ePax: document.getElementById('ePax'), eTimeLbl: document.getElementById('eTimeLbl'), eBestLbl: document.getElementById('eBestLbl'),
    ePaxLbl: document.getElementById('ePaxLbl'), eNew: document.getElementById('eNew'),
    btnRetry: document.getElementById('btnRetry'), btnBack: document.getElementById('btnBack'),
    btnLang: document.getElementById('btnLang'), btnHome: document.getElementById('btnHome'),
    buildTag: document.getElementById('buildTag'), prog: document.getElementById('prog'),
    count: document.getElementById('count'), flash: document.getElementById('flash')
  };

  function applyLang() {
    T = STR[LANG];
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    el.tTitle.textContent = T.title;
    el.tSub.innerHTML = T.sub;
    el.btnStart.textContent = T.start;
    el.hSteer.textContent = T.steer;
    el.hSwipe.textContent = T.swipe;
    el.timerLbl.textContent = T.timer;
    el.bestLbl.textContent = T.best;
    el.eTitle.textContent = T.done;
    el.eTimeLbl.textContent = T.yourTime;
    el.eBestLbl.textContent = T.best;
    el.ePaxLbl.textContent = T.pax;
    el.eNew.textContent = T.newbest;
    el.btnRetry.textContent = T.retry;
    el.btnBack.textContent = T.back;
    el.btnLang.textContent = LANG === 'ar' ? 'EN' : 'ع';
    el.buildTag.textContent = T.tag;
    document.title = T.title;
    el.best.textContent = G.best ? fmt(G.best) : '—';
  }

  function startRace() {
    resetRace();
    G.mode = 'count';
    G.countdown = 3.6;
    el.start.classList.add('hidden');
    el.end.classList.add('hidden');
    el.count.classList.add('on');
    el.count.textContent = num(3);
  }
  function finishRace() {
    G.mode = 'over';
    var t = Math.max(0, G.time);
    var isBest = !G.best || t < G.best;
    if (isBest) { G.best = t; try { localStorage.setItem('luxor_nile_best', String(t)); } catch (e) {} }
    el.eTime.textContent = fmt(t);
    el.eBest.textContent = fmt(G.best);
    el.ePax.textContent = num(G.pax);
    el.eNew.classList.toggle('hidden', !isBest);
    el.end.classList.remove('hidden');
    el.best.textContent = fmt(G.best);
  }

  el.btnStart.addEventListener('click', startRace);
  el.btnRetry.addEventListener('click', startRace);
  el.btnBack.addEventListener('click', function () { G.mode = 'menu'; el.end.classList.add('hidden'); el.start.classList.remove('hidden'); });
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

    // countdown
    if (G.mode === 'count') {
      G.countdown -= dt;
      var n = Math.ceil(G.countdown - 0.6);
      if (G.countdown > 0.6) {
        el.count.textContent = num(Math.max(1, n));
      } else {
        el.count.textContent = T.go;
      }
      if (G.countdown <= 0) { G.mode = 'run'; el.count.classList.remove('on'); }
    }

    var sailing = (G.mode === 'run');
    var wind = 1.0 + (1 - Math.min(1, Math.abs(G.steer))) * 0.14;
    var targetSpeed = sailing ? 11.5 * wind : 0;
    if (G.slow > 0) { G.slow -= dt; targetSpeed *= 0.25; }
    G.speed += (targetSpeed - G.speed) * Math.min(1, dt * 2.4);

    if (sailing) {
      G.time += dt;
      G.dist += G.speed * dt;
    }

    // steering
    var steerTarget = 0;
    if (keys.left) steerTarget -= 1;
    if (keys.right) steerTarget += 1;
    if (drag) steerTarget = drag.steer;
    G.steer += (steerTarget - G.steer) * Math.min(1, dt * 7);
    G.x += G.steer * 15 * dt;
    G.x = Math.max(-CHAN, Math.min(CHAN, G.x));

    // boat pose
    if (boat) {
      boat.position.x = G.x;
      boat.position.y = Math.sin(G.t * 2.1) * 0.07;
      boat.rotation.z = -G.steer * 0.22;
      boat.rotation.y = -G.steer * 0.16;
      boat.rotation.x = Math.sin(G.t * 1.6) * 0.02;
      var wk = boat.userData.wake;
      if (wk) wk.material.opacity = sailing ? 0.42 + Math.sin(G.t * 6) * 0.06 : 0.2;
    }

    // scroll water + banks
    var sc = G.speed * dt;
    if (waterMat && waterMat.map) { waterMat.map.offset.y -= sc / 26; waterMat.map.offset.x += Math.sin(G.t * .2) * 0.0004; }
    banks.forEach(function (b, i) {
      if (b.material && b.material.map) b.material.map.offset.y -= sc / 70;
      void i;
    });

    // decor recycle
    deco.forEach(function (d) {
      if (d.m) {
        d.m.position.z += sc;
        if (d.m.position.z > 70) {
          d.m.position.z -= 400;
          var east = d.side === 1;
          if (d.kind === 'palm') d.m.position.x = east ? rnd(29, 40) : rnd(-48, -30);
          else if (d.kind === 'temple') d.m.position.x = rnd(34, 44);
          else if (d.kind === 'cliff') d.m.position.x = rnd(-240, -125);
          else d.m.position.x = east ? rnd(58, 165) : rnd(-165, -62);
        }
      }
    });
    gate.position.z = -(COURSE - G.dist);

    // obstacles
    for (var i = obstacles.length - 1; i >= 0; i--) {
      var o = obstacles[i];
      var pz = o.z;
      o.z += sc;
      if (o.kind === 'ferry') { o.x += o.vx * dt; o.mesh.position.x = o.x; }
      else if (o.kind === 'felucca') { o.x += o.vx * dt; o.mesh.position.x = o.x; o.mesh.position.z = o.z; }
      else { o.mesh.position.z = o.z; }
      if (o.kind === 'felucca') {
        o.mesh.position.y = Math.sin(G.t * 2.2 + o.x) * 0.06;
        o.mesh.rotation.z = Math.sin(G.t * 1.7 + o.x) * 0.05;
      }
      // collision (swept on z)
      var hitZ = pz < 2.4 && o.z > -2.4;
      var hitX = Math.abs(o.x - G.x) < (o.kind === 'ferry' ? 6.5 : o.kind === 'sandbar' ? 5.2 : 2.9);
      if (sailing && hitZ && hitX && G.slow <= 0) {
        if (o.kind === 'sandbar') { G.slow = 1.5; G.speed *= 0.05; }
        else { G.slow = 0.9; G.speed *= 0.3; G.x += (G.x > o.x ? 1 : -1) * 2.2; }
        G.shake = 0.5;
        el.flash.classList.add('on');
        setTimeout(function () { el.flash.classList.remove('on'); }, 160);
      }
      if (o.z > 40) { scene.remove(o.mesh); obstacles.splice(i, 1); }
    }

    // pickups
    for (var j = pickups.length - 1; j >= 0; j--) {
      var p = pickups[j];
      var ppz = p.z;
      p.z += sc;
      p.mesh.position.z = p.z;
      p.mesh.position.y = Math.sin(G.t * 1.8 + p.ph) * 0.05;
      p.mesh.userData.ring.rotation.z += dt * 0.9;
      if (!p.got && sailing && ppz < 3 && p.z > -3 && Math.abs(p.x - G.x) < 3.6) {
        p.got = true; G.pax++;
        scene.remove(p.mesh); pickups.splice(j, 1);
        continue;
      }
      if (p.z > 40) { scene.remove(p.mesh); pickups.splice(j, 1); }
    }

    pumpSpawns();

    // finish
    if (sailing && G.dist >= COURSE) finishRace();

    // camera
    G.shake = Math.max(0, G.shake - dt);
    var shk = G.shake > 0 ? (Math.random() - 0.5) * 0.35 : 0;
    camera.position.x = G.x * 0.34 + shk;
    camera.position.y = 10.5 + shk * 0.6;
    camera.position.z = 21 - G.speed * 0.07;
    camera.lookAt(G.x * 0.5, 1.4, -46);

    // hud
    if (sailing) {
      el.timer.textContent = fmt(G.time);
      var pr = Math.min(100, (G.dist / COURSE) * 100);
      if (Math.abs(pr - G.prog) > 0.4) { G.prog = pr; el.prog.style.width = pr + '%'; }
    }

    renderer.render(scene, camera);
  }

  function onResize() {
    W = window.innerWidth; H = window.innerHeight;
    camera.aspect = W / H; camera.updateProjectionMatrix();
    renderer.setSize(W, H);
  }
  window.addEventListener('resize', onResize);

  function boot() {
    try { G.best = parseFloat(localStorage.getItem('luxor_nile_best') || '0') || 0; } catch (e) { G.best = 0; }
    initRenderer();
    buildWorld();
    buildPlayerBoat();
    bindTouch();
    applyLang();
    resetRace();
    requestAnimationFrame(frame);
  }

  window.__nile = {
    start: startRace,
    info: function () { return { mode: G.mode, dist: Math.round(G.dist), time: +G.time.toFixed(1), x: +G.x.toFixed(1), speed: +G.speed.toFixed(1), pax: G.pax, best: G.best, obstacles: obstacles.length, pickups: pickups.length }; },
    steerTo: function (x) { G.x = x; },
    hit: function () { G.slow = 1; },
    finish: function () { G.dist = COURSE; },
    spawn: function (kind, z, x) { return spawnObstacle(kind, z, x); }
  };

  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(boot, 0);
  else window.addEventListener('DOMContentLoaded', boot);
})();
