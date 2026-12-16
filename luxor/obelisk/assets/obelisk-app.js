/* لغز المسلة — the obelisk puzzle (three.js r147, no external assets) */
(function () {
  'use strict';

  var LANG = 'ar';
  var STR = {
    ar: {
      title: 'لغز المسلة',
      sub: 'دوّر مسلة الأقصر وطابِق الرموز في كل صف،<br>والمس أي رمز لتعرف اسمه ومعناه.',
      start: 'ابدأ اللغز', moves: 'حركات', time: 'الوقت', hint: 'تلميح', reset: 'ابدأ من جديد',
      rot: 'اسحب لتدوير المسلة', tap: 'المس الرمز لتغييره',
      row: 'الصف', win: 'أضاءت المسلة!', best: 'أفضل وقت', retry: 'لغز جديد', back: 'القائمة',
      newbest: 'أفضل وقت جديد!', tag: 'لغز المسلة · نسخة ١', face: 'الوجه',
      done: 'تم', all: 'أكملت كل الأوجه'
    },
    en: {
      title: 'Obelisk Puzzle',
      sub: 'Turn the obelisk of Luxor and match the glyphs in every row. Tap a glyph to read its name and meaning.',
      start: 'Start the puzzle', moves: 'Moves', time: 'Time', hint: 'Hint', reset: 'Restart',
      rot: 'Drag to turn the obelisk', tap: 'Tap a glyph to change it',
      row: 'Row', win: 'The obelisk is lit!', best: 'Best time', retry: 'New puzzle', back: 'Menu',
      newbest: 'New best time!', tag: 'Obelisk Puzzle · build 1', face: 'Face',
      done: 'done', all: 'Every face complete'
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
    return num(m + ':' + (s < 10 ? '0' + s : String(s)));
  }

  var el = {};
  ['gMoves', 'gTime', 'lMoves', 'lTime', 'targets', 'gcard', 'gcImg', 'gcName', 'gcMean',
    'btnHint', 'btnReset', 'tHint', 'tReset', 'startScreen', 'endScreen', 'eTitle', 'eTime',
    'eMoves', 'eBest', 'eNew', 'eTimeLbl', 'eMovesLbl', 'eBestLbl', 'btnStart', 'btnRetry',
    'btnBack', 'btnLang', 'btnHome', 'tTitle', 'tSub', 'hRot', 'hTap', 'tag'].forEach(function (id) {
      el[id] = document.getElementById(id);
    });

  /* ---------- glyph library ---------- */
  var G = [
    { ar: 'عنخ', en: 'Ankh', arM: 'الحياة الأبدية', enM: 'life, the breath of the gods',
      draw: function (x) {
        x.beginPath(); x.arc(64, 36, 17, 0, 6.3); x.stroke();
        x.beginPath(); x.moveTo(64, 53); x.lineTo(64, 112); x.stroke();
        x.beginPath(); x.moveTo(38, 72); x.lineTo(90, 72); x.stroke();
      } },
    { ar: 'قرص الشمس', en: 'Sun disk', arM: 'رع والنور', enM: 'Ra, light and creation',
      draw: function (x) {
        x.beginPath(); x.arc(64, 64, 31, 0, 6.3); x.stroke();
        x.beginPath(); x.arc(64, 64, 6, 0, 6.3); x.fill();
      } },
    { ar: 'ماء', en: 'Water', arM: 'النيل والفيضان', enM: 'the Nile and the flood',
      draw: function (x) {
        [44, 64, 84].forEach(function (y) {
          x.beginPath(); x.moveTo(18, y);
          for (var i = 0; i < 5; i++) { x.lineTo(18 + i * 19 + 9, y - 9); x.lineTo(18 + i * 19 + 19, y); }
          x.stroke();
        });
      } },
    { ar: 'عين حورس', en: 'Eye of Horus', arM: 'الحماية والشفاء', enM: 'protection and healing',
      draw: function (x) {
        x.beginPath(); x.moveTo(20, 66); x.quadraticCurveTo(64, 26, 108, 66);
        x.quadraticCurveTo(64, 100, 20, 66); x.stroke();
        x.beginPath(); x.arc(64, 64, 12, 0, 6.3); x.fill();
        x.beginPath(); x.moveTo(24, 40); x.lineTo(104, 34); x.stroke();
        x.beginPath(); x.moveTo(60, 92); x.lineTo(54, 112); x.stroke();
      } },
    { ar: 'ريشة ماعت', en: 'Feather of Maat', arM: 'الحق والعدل', enM: 'truth, order and justice',
      draw: function (x) {
        x.beginPath(); x.moveTo(64, 16); x.quadraticCurveTo(88, 46, 78, 86);
        x.quadraticCurveTo(70, 108, 64, 114); x.quadraticCurveTo(58, 108, 50, 86);
        x.quadraticCurveTo(40, 46, 64, 16); x.stroke();
        x.beginPath(); x.moveTo(64, 24); x.lineTo(64, 112); x.stroke();
      } },
    { ar: 'جعران', en: 'Scarab', arM: 'الشمس عند الشروق', enM: 'the rising sun, rebirth',
      draw: function (x) {
        x.beginPath(); x.ellipse(64, 68, 21, 29, 0, 0, 6.3); x.stroke();
        x.beginPath(); x.arc(64, 34, 12, Math.PI, 0); x.stroke();
        x.beginPath(); x.moveTo(43, 52); x.lineTo(20, 34); x.moveTo(85, 52); x.lineTo(108, 34); x.stroke();
        x.beginPath(); x.moveTo(43, 70); x.lineTo(16, 74); x.moveTo(85, 70); x.lineTo(112, 74); x.stroke();
        x.beginPath(); x.moveTo(46, 94); x.lineTo(26, 110); x.moveTo(82, 94); x.lineTo(102, 110); x.stroke();
      } },
    { ar: 'كوبرا', en: 'Cobra', arM: 'حماية الملك', enM: 'royal power and protection',
      draw: function (x) {
        x.beginPath(); x.moveTo(52, 114); x.quadraticCurveTo(78, 96, 62, 74);
        x.quadraticCurveTo(46, 54, 66, 44); x.stroke();
        x.beginPath(); x.arc(70, 34, 13, 0, 6.3); x.stroke();
        x.beginPath(); x.moveTo(57, 42); x.quadraticCurveTo(46, 30, 58, 22); x.stroke();
        x.beginPath(); x.arc(74, 32, 2.4, 0, 6.3); x.fill();
      } },
    { ar: 'قصب', en: 'Reed', arM: 'الملكية والنمو', enM: 'kingship, growth',
      draw: function (x) {
        x.beginPath(); x.moveTo(64, 114); x.quadraticCurveTo(44, 74, 64, 18);
        x.quadraticCurveTo(84, 74, 64, 114); x.stroke();
        x.beginPath(); x.moveTo(64, 24); x.lineTo(64, 112); x.stroke();
      } },
    { ar: 'رغيف', en: 'Bread', arM: 'القربان والعطاء', enM: 'offering and giving',
      draw: function (x) {
        x.beginPath(); x.arc(64, 84, 38, Math.PI, 0); x.stroke();
        x.beginPath(); x.moveTo(22, 84); x.lineTo(106, 84); x.stroke();
        x.beginPath(); x.moveTo(44, 62); x.lineTo(44, 84); x.moveTo(64, 54); x.lineTo(64, 84);
        x.moveTo(84, 62); x.lineTo(84, 84); x.stroke();
      } },
    { ar: 'عمود جد', en: 'Djed pillar', arM: 'الاستقرار والثبات', enM: 'stability and endurance',
      draw: function (x) {
        x.beginPath(); x.moveTo(64, 14); x.lineTo(64, 108); x.stroke();
        [34, 50, 66, 82].forEach(function (y) { x.beginPath(); x.moveTo(34, y); x.lineTo(94, y); x.stroke(); });
        x.beginPath(); x.moveTo(34, 108); x.lineTo(94, 108); x.stroke();
      } },
    { ar: 'صقر', en: 'Falcon', arM: 'حورس والملك', enM: 'Horus and kingship',
      draw: function (x) {
        x.beginPath(); x.ellipse(62, 72, 22, 26, 0.2, 0, 6.3); x.stroke();
        x.beginPath(); x.arc(78, 38, 14, 0, 6.3); x.stroke();
        x.beginPath(); x.moveTo(90, 38); x.lineTo(108, 46); x.lineTo(90, 50); x.stroke();
        x.beginPath(); x.moveTo(52, 52); x.quadraticCurveTo(24, 60, 26, 92); x.stroke();
        x.beginPath(); x.moveTo(56, 98); x.lineTo(52, 114); x.moveTo(70, 98); x.lineTo(74, 114); x.stroke();
      } },
    { ar: 'لوتس', en: 'Lotus', arM: 'الخلق والنهضة', enM: 'creation and rebirth',
      draw: function (x) {
        x.beginPath(); x.moveTo(64, 114); x.lineTo(64, 70); x.stroke();
        x.beginPath(); x.moveTo(64, 70); x.quadraticCurveTo(30, 56, 30, 24); x.quadraticCurveTo(56, 40, 64, 70); x.stroke();
        x.beginPath(); x.moveTo(64, 70); x.quadraticCurveTo(98, 56, 98, 24); x.quadraticCurveTo(72, 40, 64, 70); x.stroke();
        x.beginPath(); x.moveTo(64, 70); x.lineTo(64, 22); x.stroke();
        x.beginPath(); x.moveTo(20, 96); x.quadraticCurveTo(64, 118, 108, 96); x.stroke();
      } }
  ];

  var glyphTex = [], glyphURL = [];
  function renderGlyph(i) {
    var c = document.createElement('canvas');
    c.width = c.height = 160;
    var x = c.getContext('2d');
    var r = 26, w = 160, h = 160;
    x.beginPath();
    x.moveTo(r, 4); x.lineTo(w - r, 4); x.quadraticCurveTo(w - 4, 4, w - 4, r);
    x.lineTo(w - 4, h - r); x.quadraticCurveTo(w - 4, h - 4, w - r, h - 4);
    x.lineTo(r, h - 4); x.quadraticCurveTo(4, h - 4, 4, h - r);
    x.lineTo(4, r); x.quadraticCurveTo(4, 4, r, 4); x.closePath();
    var grd = x.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(46,31,16,.94)');
    grd.addColorStop(1, 'rgba(22,14,7,.96)');
    x.fillStyle = grd; x.fill();
    x.strokeStyle = 'rgba(232,196,110,.75)'; x.lineWidth = 5; x.stroke();
    x.save();
    x.translate(16, 16);
    x.strokeStyle = '#ffe4a3';
    x.fillStyle = '#ffe4a3';
    x.lineWidth = 8;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.shadowColor = 'rgba(255,196,90,.9)';
    x.shadowBlur = 9;
    G[i].draw(x);
    x.restore();
    return c;
  }

  /* ---------- three ---------- */
  var renderer, scene, camera, group, clock;
  var faces = [], tiles = [], bands = [];
  var W = 0, H = 0;
  var G2 = { mode: 'menu', moves: 0, time: 0, hints: 0, best: 0, rot: 0, targetRot: 0, face: 0 };
  var FACE_PAL = [[0, 2, 1, 11], [3, 4, 6, 10], [5, 8, 9, 7], [1, 10, 11, 9]];

  function initRenderer() {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(window.innerWidth, window.innerHeight);
    if ('outputEncoding' in renderer) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    document.getElementById('stage').appendChild(renderer.domElement);
    W = window.innerWidth; H = window.innerHeight;
  }

  function stoneTex() {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = '#c9b287'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 1600; i++) {
      x.fillStyle = 'rgba(' + (170 + Math.random() * 55 | 0) + ',' + (148 + Math.random() * 45 | 0) + ',' + (108 + Math.random() * 40 | 0) + ',' + (0.05 + Math.random() * 0.16).toFixed(2) + ')';
      x.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 3 + 1, Math.random() * 3 + 1);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 6);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function buildWorld() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x24405c);
    scene.fog = new THREE.Fog(0x1d3348, 40, 120);

    camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 300);
    camera.position.set(0, 17.0, 35);
    camera.lookAt(0, 15.3, 0);

    scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x40301a, 0.85));
    var key = new THREE.DirectionalLight(0xffe6b8, 1.25);
    key.position.set(9, 26, 16);
    scene.add(key);
    var rim = new THREE.DirectionalLight(0x88c8ff, 0.5);
    rim.position.set(-12, 10, -14);
    scene.add(rim);

    var stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex(), roughness: .92, color: 0xd8c49a });

    // ground + temple backdrop
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x8a7248, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    scene.add(ground);

    for (var i = -1; i <= 1; i++) {
      var col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 17, 12), stoneMat);
      col.position.set(i * 5.6, 9, -16);
      scene.add(col);
      var cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1, 3.2), stoneMat);
      cap.position.set(i * 5.6, 17.4, -16);
      scene.add(cap);
    }

    var wall = new THREE.Mesh(new THREE.BoxGeometry(34, 4.5, 1.2), stoneMat);
    wall.position.set(0, 2.2, -19);
    scene.add(wall);

    // pedestal
    var base = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.6, 7.4), stoneMat);
    base.position.y = 0.8;
    scene.add(base);
    var step = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.7, 9.4), stoneMat);
    step.position.y = 0.15;
    scene.add(step);

    // obelisk (rotating group)
    group = new THREE.Group();
    group.position.y = 1.6;
    scene.add(group);

    var shaft = new THREE.Mesh(new THREE.BoxGeometry(3.4, 24, 3.4), new THREE.MeshStandardMaterial({ map: stoneTex(), roughness: .9, color: 0xdcc79d }));
    shaft.position.y = 12;
    group.add(shaft);
    var cap2 = new THREE.Mesh(new THREE.ConeGeometry(2.42, 2.6, 4), new THREE.MeshStandardMaterial({ color: 0xf0d089, metalness: .55, roughness: .3 }));
    cap2.position.y = 25.3;
    cap2.rotation.y = Math.PI / 4;
    group.add(cap2);
    var plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.7, 4.2), stoneMat);
    plinth.position.y = 0.2;
    group.add(plinth);

    // four faces of glyph tiles
    for (var f = 0; f < 4; f++) {
      var fg = new THREE.Group();
      fg.rotation.y = f * Math.PI / 2;
      group.add(fg);
      var pal = FACE_PAL[f];
      var faceObj = { index: f, group: fg, tiles: [], rows: [], solved: false };

      // soft glow behind the glyph field
      var glow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.6),
        new THREE.MeshBasicMaterial({ color: 0xffd97a, transparent: true, opacity: 0, depthWrite: false }));
      glow.position.set(0, 15.6, 1.705);
      fg.add(glow);
      faceObj.glow = glow;

      var targets = [];
      for (var r = 0; r < 2; r++) {
        var rowTiles = [];
        var tgt = [];
        for (var c = 0; c < 3; c++) tgt.push(pal[(Math.random() * pal.length) | 0]);
        targets.push(tgt);
        for (var c2 = 0; c2 < 3; c2++) {
          var gi = pal[(Math.random() * pal.length) | 0];
          var mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92),
            new THREE.MeshBasicMaterial({ map: glyphTex[gi], transparent: true, depthWrite: false }));
          mesh.position.set(-1.06 + c2 * 1.06, r === 0 ? 17.0 : 14.2, 1.72);
          mesh.userData = { face: f, row: r, col: c2 };
          fg.add(mesh);
          var tile = { mesh: mesh, face: f, row: r, col: c2, glyph: gi, target: tgt[c2], solved: false, pulse: 0 };
          tiles.push(tile);
          rowTiles.push(tile);
        }
        var band = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.26),
          new THREE.MeshBasicMaterial({ color: 0x6b5a2a, transparent: true, opacity: .5, depthWrite: false }));
        band.position.set(0, (r === 0 ? 17.0 : 14.2) - 0.62, 1.715);
        fg.add(band);
        bands.push(band);
        faceObj.rows.push({ tiles: rowTiles, target: tgt, solved: false, band: band, anim: 0 });
      }
      faces.push(faceObj);
    }
  }

  /* ---------- puzzle ---------- */
  function shufflePuzzle() {
    faces.forEach(function (face) {
      face.solved = false;
      face.glow.material.opacity = 0;
      face.rows.forEach(function (row) {
        row.solved = false;
        row.anim = 0;
        row.band.material.color.setHex(0x6b5a2a);
        row.band.material.opacity = .5;
        var pal = FACE_PAL[face.index];
        var wrong = [];
        row.tiles.forEach(function (t) {
          t.solved = false;
          // start wrong on purpose, but keep it varied
          var g;
          var guard = 0;
          do { g = pal[(Math.random() * pal.length) | 0]; guard++; } while (g === t.target && guard < 20);
          t.glyph = g;
          t.mesh.material.map = glyphTex[g];
          t.mesh.material.opacity = 1;
          if (g !== t.target) wrong.push(t);
        });
        // guarantee at least one wrong tile per row
        if (!wrong.length) {
          var t0 = row.tiles[0];
          t0.glyph = pal[(pal.indexOf(t0.target) + 1) % pal.length];
          t0.mesh.material.map = glyphTex[t0.glyph];
        }
      });
    });
  }

  function rowComplete(row) {
    return row.tiles.every(function (t) { return t.glyph === t.target; });
  }

  function checkRows() {
    var changed = false;
    faces.forEach(function (face) {
      face.rows.forEach(function (row) {
        if (!row.solved && rowComplete(row)) {
          row.solved = true;
          row.anim = 0.001;
          row.tiles.forEach(function (t) { t.solved = true; });
          changed = true;
        }
      });
      if (!face.solved && face.rows.every(function (r) { return r.solved; })) {
        face.solved = true;
        changed = true;
      }
    });
    if (changed) {
      updateTargets();
      if (faces.every(function (f) { return f.solved; })) endGame();
    }
  }

  /* ---------- ui ---------- */
  var cardT = 0;
  function showCard(gi) {
    var g = G[gi];
    el.gcImg.src = glyphURL[gi];
    el.gcName.textContent = LANG === 'ar' ? g.ar : g.en;
    el.gcMean.textContent = LANG === 'ar' ? g.arM : g.enM;
    el.gcard.classList.add('on');
    cardT = 4.5;
  }

  function updateTargets() {
    var face = faces[G2.face];
    if (!face) return;
    var html = '';
    face.rows.forEach(function (row, ri) {
      html += '<div class="trow' + (row.solved ? ' done' : '') + '"><i>' + T.row + ' ' + num(ri + 1) + '</i>';
      row.target.forEach(function (gi) { html += '<img src="' + glyphURL[gi] + '" alt="">'; });
      html += '</div>';
    });
    el.targets.innerHTML = html;
  }

  function updateHud() {
    el.gMoves.textContent = num(G2.moves);
    el.gTime.textContent = fmt(G2.time);
  }

  function endGame() {
    G2.mode = 'over';
    var t = G2.time;
    var best = G2.best;
    var isBest = !best || t < best;
    if (isBest) {
      G2.best = t;
      try { localStorage.setItem('luxor_obelisk_best', String(Math.round(t))); } catch (e) {}
      el.eNew.classList.remove('hidden');
    } else el.eNew.classList.add('hidden');
    el.eTime.textContent = fmt(t);
    el.eMoves.textContent = num(G2.moves);
    el.eBest.textContent = fmt(G2.best);
    el.endScreen.classList.remove('hidden');
  }

  function resetPuzzle() {
    G2.moves = 0; G2.time = 0; G2.hints = 0; G2.mode = 'run';
    shufflePuzzle();
    G2.rot = 0; G2.targetRot = 0; G2.face = 0;
    group.rotation.y = 0;
    updateHud();
    updateTargets();
    el.gcard.classList.remove('on');
  }

  function applyLang() {
    T = STR[LANG];
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    el.tTitle.textContent = T.title;
    el.tSub.innerHTML = T.sub;
    el.btnStart.textContent = T.start;
    el.hRot.textContent = T.rot;
    el.hTap.textContent = T.tap;
    el.lMoves.textContent = T.moves;
    el.lTime.textContent = T.time;
    el.tHint.textContent = T.hint;
    el.tReset.textContent = T.reset;
    el.eTitle.textContent = T.win;
    el.eTimeLbl.textContent = T.time;
    el.eMovesLbl.textContent = T.moves;
    el.eBestLbl.textContent = T.best;
    el.eNew.textContent = T.newbest;
    el.btnRetry.textContent = T.retry;
    el.btnBack.textContent = T.back;
    el.tag.textContent = T.tag;
    el.btnLang.textContent = LANG === 'ar' ? 'EN' : 'ع';
    updateHud();
    updateTargets();
  }

  /* ---------- input ---------- */
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  var drag = null;
  function bindInput() {
    var cvs = renderer.domElement;
    cvs.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, dx: 0, moved: 0, rot0: G2.targetRot };
    });
    cvs.addEventListener('pointermove', function (e) {
      if (!drag) return;
      drag.dx = e.clientX - drag.x;
      drag.moved = Math.max(drag.moved, Math.abs(drag.dx) + Math.abs(e.clientY - drag.y));
      if (drag.moved > 8) G2.targetRot = drag.rot0 + drag.dx * 0.012;
    });
    cvs.addEventListener('pointerup', function (e) {
      if (!drag) return;
      var moved = drag.moved;
      drag = null;
      if (moved > 12) {
        G2.targetRot = Math.round(G2.targetRot / (Math.PI / 2)) * (Math.PI / 2);
        return;
      }
      if (G2.mode !== 'run') return;
      tapAt(e.clientX, e.clientY);
    });
    el.btnLang.addEventListener('click', function () { LANG = LANG === 'ar' ? 'en' : 'ar'; applyLang(); });
    el.btnHome.addEventListener('click', function () { window.location.href = '../play/'; });
    el.btnStart.addEventListener('click', function () { el.startScreen.classList.add('hidden'); resetPuzzle(); });
    el.btnRetry.addEventListener('click', function () { el.endScreen.classList.add('hidden'); resetPuzzle(); });
    el.btnBack.addEventListener('click', function () {
      el.endScreen.classList.add('hidden');
      el.startScreen.classList.remove('hidden');
      G2.mode = 'menu';
    });
    el.btnHint.addEventListener('click', function () {
      if (G2.mode !== 'run') return;
      hint();
    });
    el.btnReset.addEventListener('click', function () { if (G2.mode === 'run') resetPuzzle(); });
  }

  function tapAt(x, y) {
    ndc.x = (x / window.innerWidth) * 2 - 1;
    ndc.y = -(y / window.innerHeight) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    var hit = ray.intersectObjects(tiles.map(function (t) { return t.mesh; }), false);
    if (!hit.length) return;
    var mesh = hit[0].object;
    var tile = tiles.filter(function (t) { return t.mesh === mesh; })[0];
    if (!tile) return;
    if (tile.face !== G2.face) return;      // only the face turned to the front
    if (tile.solved) { showCard(tile.glyph); return; }
    var pal = FACE_PAL[tile.face];
    var idx = pal.indexOf(tile.glyph);
    tile.glyph = pal[(idx + 1) % pal.length];
    tile.mesh.material.map = glyphTex[tile.glyph];
    tile.pulse = 0.35;
    G2.moves += 1;
    updateHud();
    showCard(tile.glyph);
    checkRows();
  }

  function hint() {
    var face = faces[G2.face];
    for (var r = 0; r < face.rows.length; r++) {
      var row = face.rows[r];
      if (row.solved) continue;
      for (var i = 0; i < row.tiles.length; i++) {
        var t = row.tiles[i];
        if (t.glyph !== t.target) {
          t.glyph = t.target;
          t.mesh.material.map = glyphTex[t.glyph];
          t.pulse = 0.5;
          G2.moves += 1;
          G2.hints += 1;
          updateHud();
          showCard(t.glyph);
          checkRows();
          return;
        }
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

    if (G2.mode === 'run') { G2.time += dt; updateHud(); }

    // rotation easing + snap
    G2.rot += (G2.targetRot - G2.rot) * Math.min(1, dt * 9);
    group.rotation.y = G2.rot;
    var f = ((-Math.round(G2.rot / (Math.PI / 2))) % 4 + 4) % 4;
    if (f !== G2.face && Math.abs(G2.rot - G2.targetRot) < 0.02) { G2.face = f; updateTargets(); }

    // bands and tiles animation
    faces.forEach(function (face) {
      face.rows.forEach(function (row) {
        if (row.anim > 0 && row.anim < 1) {
          row.anim = Math.min(1, row.anim + dt * 2.2);
          var k = row.anim;
          row.band.material.color.setRGB(0.42 + 0.58 * k, 0.35 + 0.55 * k, 0.16 + 0.35 * k);
          row.band.material.opacity = 0.5 + 0.5 * k;
        }
      });
      if (face.solved) {
        face.glow.material.opacity = Math.min(0.16, face.glow.material.opacity + dt * 0.3);
      }
    });
    tiles.forEach(function (t) {
      if (t.pulse > 0) {
        t.pulse = Math.max(0, t.pulse - dt);
        var s = 1 + t.pulse * 0.5;
        t.mesh.scale.set(s, s, 1);
      } else if (t.mesh.scale.x !== 1) {
        t.mesh.scale.set(1, 1, 1);
      }
      if (!t.solved && t.face === G2.face) {
        t.mesh.material.opacity = 0.86 + Math.sin(now * 0.003 + t.col) * 0.1;
      } else {
        t.mesh.material.opacity = t.solved ? 1 : 0.72;
      }
    });

    if (cardT > 0) { cardT -= dt; if (cardT <= 0) el.gcard.classList.remove('on'); }

    group.rotation.y += Math.sin(now * 0.0006) * 0.0006;
    renderer.render(scene, camera);
  }

  function onResize() {
    W = window.innerWidth; H = window.innerHeight;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H);
  }

  function boot() {
    // glyph textures + data urls for the html bits
    for (var i = 0; i < G.length; i++) {
      var c = renderGlyph(i);
      var t = new THREE.CanvasTexture(c);
      if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
      glyphTex.push(t);
      glyphURL.push(c.toDataURL());
    }
    initRenderer();
    buildWorld();
    bindInput();
    applyLang();
    try {
      var b = localStorage.getItem('luxor_obelisk_best');
      if (b) G2.best = parseFloat(b) || 0;
    } catch (e) {}
    window.addEventListener('resize', onResize);
    requestAnimationFrame(frame);
    window.__obelisk = {
      start: function () { el.startScreen.classList.add('hidden'); resetPuzzle(); },
      info: function () {
        return {
          mode: G2.mode, moves: G2.moves, time: +G2.time.toFixed(1), face: G2.face,
          solvedRows: faces.reduce(function (n, f) { return n + f.rows.filter(function (r) { return r.solved; }).length; }, 0),
          solvedFaces: faces.filter(function (f) { return f.solved; }).length
        };
      },
      face: function (i) { G2.targetRot = -i * Math.PI / 2; G2.rot = G2.targetRot; G2.face = i; group.rotation.y = G2.rot; updateTargets(); },
      solveRow: function (f, r) {
        var row = faces[f].rows[r];
        row.tiles.forEach(function (t) { t.glyph = t.target; t.mesh.material.map = glyphTex[t.target]; });
        checkRows();
      },
      tapTile: function (f, r, c) { var t = faces[f].rows[r].tiles[c]; tapAtMesh(t); },
      hint: hint,
      win: function () {
        faces.forEach(function (fa) { fa.rows.forEach(function (ro) {
          ro.tiles.forEach(function (t) { t.glyph = t.target; t.mesh.material.map = glyphTex[t.target]; });
        }); });
        checkRows();
      }
    };
  }
  function tapAtMesh(t) {
    if (t.solved) { showCard(t.glyph); return; }
    var pal = FACE_PAL[t.face];
    var idx = pal.indexOf(t.glyph);
    t.glyph = pal[(idx + 1) % pal.length];
    t.mesh.material.map = glyphTex[t.glyph];
    t.pulse = 0.35;
    G2.moves += 1;
    updateHud();
    showCard(t.glyph);
    checkRows();
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') boot();
  else window.addEventListener('DOMContentLoaded', boot);
})();
