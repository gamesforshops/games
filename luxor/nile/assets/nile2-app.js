/* سباق الفلوكة — النيل، الأقصر
   Real PBR pipeline: Poly Haven CC0 maps (wood, linen, sandstone, sand, rock),
   CC0 sky for image-based lighting, planar-reflection water with sun glint,
   sun shadows, ACES tone mapping and a bloom pass. */
(function () {
  'use strict';
  var T = window.THREE;
  var BUILD = 60;
  var QA = (function(){ var m=/[?&]view=(side|front)/.exec(location.search); return m?m[1]:''; })();
  var DBG = (function(){ var m=/[?&]dbg=(noreflect|nowater|nobank)/.exec(location.search); return m?m[1]:''; })();

  function fail(msg) {
    var f = document.getElementById('fail');
    if (f) f.style.display = 'grid';
    var l = document.getElementById('load');
    if (l) l.classList.add('gone');
    console.error('[nile]', msg);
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
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  var scene = new T.Scene();
  scene.fog = new T.FogExp2(0xa9aebe, 0.0022);
  var camera = new T.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 1600);
  camera.position.set(0, 3.4, 12);

  // ---------------------------------------------------------------- textures
  var LDR = new T.TextureLoader();
  var BASE = 'assets/';
  function tex(file, srgb, rx, ry) {
    var t = LDR.load(BASE + file);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (srgb) t.encoding = T.sRGBEncoding;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (rx || ry) t.repeat.set(rx || 1, ry || 1);
    return t;
  }
  var woodD = tex('wood_diff.jpg', true), woodN = tex('wood_nor.jpg');
  var stoneD = tex('stone_diff.jpg', true), stoneN = tex('stone_nor.jpg');
  var sandD = tex('sand_diff.jpg', true), sandN = tex('sand_nor.jpg');
  var rockD = tex('rock_diff.jpg', true), rockN = tex('rock_nor.jpg');
  var palmD = tex('palm_diff.jpg', true), palmN = tex('palm_nor.jpg');
  var linenD = tex('linen_diff.jpg', true), linenN = tex('linen_nor.jpg');
  var waterN = tex('water_nor.jpg'), foamT = tex('foam.jpg');

  // ---------------------------------------------------------------- sky + IBL
  var skyTex = LDR.load(BASE + 'sky.jpg');
  skyTex.mapping = T.EquirectangularReflectionMapping;
  skyTex.encoding = T.sRGBEncoding;
  var pmrem = new T.PMREMGenerator(renderer);
  var envRT = null;
  scene.background = skyTex;
  skyTex.addEventListener('load', function () {
    try {
      envRT = pmrem.fromEquirectangular(skyTex);
      scene.environment = envRT.texture;
    } catch (e) { console.warn('[nile] pmrem failed', e); }
  });

  // ---------------------------------------------------------------- sun
  var sunDir = new T.Vector3(-0.40, 0.52, 0.76).normalize();
  var sun = new T.DirectionalLight(0xffe7c2, 2.6);
  sun.position.copy(sunDir).multiplyScalar(120);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 40;
  sun.shadow.camera.far = 260;
  sun.shadow.camera.left = -34; sun.shadow.camera.right = 34;
  sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);
  var hemi = new T.HemisphereLight(0xbcd6ea, 0x8a6f4c, 0.35);
  scene.add(hemi);

  // ---------------------------------------------------------------- water
  var reflectRT = new T.WebGLRenderTarget(2, 2, {
    minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: T.HalfFloatType
  });
  var mirrorCam = new T.PerspectiveCamera();
  var reflectClip = [new T.Plane(new T.Vector3(0, 1, 0), 0.02)];
  var reflectTexMatrix = new T.Matrix4();
  var waterUniforms = {
    tReflect: { value: reflectRT.texture },
    uTexMatrix: { value: reflectTexMatrix },
    tNormal: { value: waterN },
    tFoam: { value: foamT },
    tSky: { value: skyTex },
    uTime: { value: 0 },
    uRes: { value: new T.Vector2(1, 1) },
    uCamPos: { value: new T.Vector3() },
    uSunDir: { value: sunDir.clone() },
    uDeep: { value: new T.Color(0x0e3138) },
    uShallow: { value: new T.Color(0x235c58) },
    uBoat: { value: new T.Vector2(0, 0) },
    uBoatDir: { value: new T.Vector2(0, -1) },
    uWake: { value: 1.0 }
  };
  var waterMat = new T.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: [
      'uniform mat4 uTexMatrix;',
      'varying vec3 vWorld;',
      'varying vec4 vRefl;',
      'void main(){',
      '  vec4 wp = modelMatrix * vec4(position,1.0);',
      '  vWorld = wp.xyz;',
      '  vRefl = uTexMatrix * wp;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'precision highp float;',
      'uniform sampler2D tReflect, tNormal, tFoam, tSky;',
      'uniform float uTime, uWake;',
      'uniform vec2 uRes, uBoat, uBoatDir;',
      'uniform vec3 uCamPos, uSunDir;',
      'uniform vec3 uDeep, uShallow;',
      'varying vec3 vWorld;',
      'varying vec4 vRefl;',
      'void main(){',
      '  vec2 p = vWorld.xz;',
      '  vec3 n1 = texture2D(tNormal, p*0.085 + vec2(uTime*0.021, uTime*0.013)).xyz*2.0-1.0;',
      '  vec3 n2 = texture2D(tNormal, p*0.115 - vec2(uTime*0.017, uTime*0.024)).xyz*2.0-1.0;',
      '  vec3 n3 = texture2D(tNormal, p*0.24 + vec2(uTime*0.035, -uTime*0.019)).xyz*2.0-1.0;',
      '  vec3 n = normalize(vec3(n1.x*1.15+n2.x*0.32+n3.x*0.18, 1.0, n1.z*0.55+n2.z*0.32+n3.z*0.18));',
      '  vec3 V = normalize(uCamPos - vWorld);',
      '  float fres = 0.03 + 0.97*pow(1.0 - clamp(dot(n,V),0.0,1.0), 5.0);',
      '  vec2 uv = vRefl.xy / max(vRefl.w, 0.0001);',
      '  vec2 dis = vec2(n.x, n.z) * (0.055 / (1.0 + length(uCamPos - vWorld)*0.012));',
      '  vec3 refl = texture2D(tReflect, clamp(uv + dis, vec2(0.001), vec2(0.999))).rgb;',
      '  refl = pow(max(refl, vec3(0.0)), vec3(0.4545));',
      '  float depthTint = clamp(0.5 + 0.5*n.y, 0.0, 1.0);',
      '  vec3 body = mix(uDeep, uShallow, depthTint*0.55);',
      '  vec3 col = mix(body, refl, clamp(fres*1.05 + 0.30, 0.0, 1.0));',
      '  vec3 H = normalize(uSunDir + V);',
      '  float spec = pow(max(dot(n,H),0.0), 420.0)*2.6;',
      '  float glit = pow(max(dot(n,H),0.0), 46.0)*0.22;',
      '  col += vec3(1.0,0.93,0.78)*(spec + glit);',
      // wake behind the boat
      '  vec2 rel = p - uBoat;',
      '  vec2 fwd = uBoatDir; vec2 side = vec2(-fwd.y, fwd.x);',
      '  float along = -dot(rel, fwd);',
      '  float across = abs(dot(rel, side));',
      '  float w = 0.9 + max(along,0.0)*0.30;',
      '  float trail = smoothstep(w, w*0.10, across) * smoothstep(70.0, 0.0, along) * step(-1.5, along);',
      '  float f = texture2D(tFoam, p*0.75 + vec2(0.0, uTime*0.12)).r * 0.6',
      '          + texture2D(tFoam, p*1.9 - vec2(uTime*0.09, uTime*0.04)).r * 0.4;',
      '  float foam = trail * smoothstep(0.50, 0.86, f) * 0.85;',
      '  vec2 bowRel = rel - fwd * 4.6;',
'  float bw = length(vec2(dot(bowRel, side)*1.35, dot(bowRel, fwd)));',
'  float bow = smoothstep(2.9, 0.2, bw) * smoothstep(0.40, 0.80, f) * 0.85;',
'  float sideFoam = smoothstep(2.6, 0.6, abs(dot(rel, side))) * smoothstep(0.55, 0.85, f) * smoothstep(4.0, -1.0, along) * 0.35;',
      '  col = mix(col, vec3(0.96,0.97,0.98), clamp(foam+bow+sideFoam,0.0,0.92)*uWake);',
      '  float dcam = length(uCamPos - vWorld);',
      '  float haze = 1.0 - exp(-pow(dcam*0.0018, 2.0));',
      '  vec3 vd = normalize(vWorld - uCamPos);',
      '  vec2 suv = vec2(atan(vd.z, vd.x)*0.1591549 + 0.5, 0.512);',
      '  vec3 skyLin = pow(texture2D(tSky, suv).rgb, vec3(2.2)) * 1.06;',
      '  skyLin = (skyLin*(2.51*skyLin + 0.03)) / (skyLin*(2.43*skyLin + 0.59) + 0.14);',
      '  vec3 skyH = pow(clamp(skyLin, 0.0, 1.0), vec3(0.4545));',
      '  col = mix(col, skyH, clamp(haze, 0.0, 1.0));',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n')
  });
  var waterGeo = new T.PlaneGeometry(2400, 2400, 1, 1);
  waterGeo.rotateX(-Math.PI / 2);
  var water = new T.Mesh(waterGeo, waterMat);
  water.position.y = 0;
  water.renderOrder = -1;
  if (DBG === 'nowater') water.visible = false;
  scene.add(water);

  // ---------------------------------------------------------------- helpers
  function cloneTex(t, rx, ry) {
    if (!t) return null;
    var n = t.clone();
    n.wrapS = n.wrapT = T.RepeatWrapping;
    n.repeat.set(rx || 1, ry || 1);
    n.needsUpdate = true;
    return n;
  }
  function pbrMat(map, nor, rx, ry, color, rough) {
    var m = new T.MeshStandardMaterial({
      map: cloneTex(map, rx, ry),
      normalMap: cloneTex(nor, rx, ry),
      color: color || 0xffffff,
      roughness: rough === undefined ? 0.85 : rough,
      metalness: 0.0
    });
    return m;
  }

  // ---------------------------------------------------------------- felucca
  var boat = new T.Group();
  scene.add(boat);
  var L = 8.4, B = 2.72;

  function halfW(t) { return (B * 0.5) * (0.60 + 0.40 * Math.sin(Math.PI * Math.pow(t, 0.58))) * (1.0 - 0.96 * Math.pow(t, 8)); }
  function yTop(t) { return 0.72 + 0.42 * Math.pow(t, 2.0) + 0.95 * Math.pow(t, 6); }
  function yBot(t) { return -0.06 - 0.50 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.70); }
  function zAt(t) { return -L * 0.5 + L * t; }

  function hullGeometry() {
    var NT = 64, NJ = 26;
    var pos = [], uv = [], idx = [];
    for (var i = 0; i <= NT; i++) {
      var t = i / NT, hw = halfW(t), yt = yTop(t), yb = yBot(t), z = zAt(t);
      for (var j = 0; j <= NJ; j++) {
        var th = -Math.PI / 2 + Math.PI * (j / NJ);
        var x = hw * Math.sin(th);
        var y = yb + (yt - yb) * Math.pow(1 - Math.cos(th), 0.52);
        pos.push(x, y, z);
        uv.push(t * 3.2, (j / NJ) * 1.4);
      }
    }
    for (var i2 = 0; i2 < NT; i2++) {
      for (var j2 = 0; j2 < NJ; j2++) {
        var a = i2 * (NJ + 1) + j2, b = a + NJ + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  var hullMat = pbrMat(woodD, woodN, 1, 1, 0xb08b62, 0.66);
  hullMat.side = T.DoubleSide;
  var hull = new T.Mesh(hullGeometry(), hullMat);
  hull.castShadow = true; hull.receiveShadow = true;
  boat.add(hull);

  // stern transom
  (function () {
    var hw = halfW(0), yt = yTop(0), yb = yBot(0), NJ = 12, pos = [], uv = [], idx = [];
    var cx = 0, cy = 0, cz = zAt(0);
    for (var j = 0; j <= NJ; j++) {
      var th = -Math.PI / 2 + Math.PI * (j / NJ);
      var px = hw * Math.sin(th), py = yb + (yt - yb) * Math.pow(1 - Math.cos(th), 0.52);
      pos.push(px, py, zAt(0));
      uv.push(j / NJ, 0);
      cy += py;
    }
    cy /= (NJ + 1);
    pos.push(cx, cy, cz); uv.push(0.5, 1);
    var ci = (NJ + 1);
    for (var j2 = 0; j2 < NJ; j2++) idx.push(ci, j2 + 1, j2);
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    var t2 = new T.Mesh(g, hullMat);
    t2.castShadow = true; boat.add(t2);
  })();

  // deck
  function deckGeometry() {
    var NT = 40, NJ = 12, pos = [], uv = [], idx = [];
    for (var i = 0; i <= NT; i++) {
      var t = 0.02 + 0.93 * (i / NT), hw = halfW(t) * 0.92, y = yTop(t) - 0.34, z = zAt(t);
      for (var j = 0; j <= NJ; j++) {
        pos.push(-hw + 2 * hw * (j / NJ), y, z);
        uv.push((j / NJ) * 1.6, t * 3.0);
      }
    }
    for (var i2 = 0; i2 < NT; i2++) for (var j2 = 0; j2 < NJ; j2++) {
      var a = i2 * (NJ + 1) + j2, b = a + NJ + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  var deck = new T.Mesh(deckGeometry(), pbrMat(woodD, woodN, 1, 1, 0xc9a878, 0.62));
  deck.receiveShadow = true; deck.castShadow = true;
  boat.add(deck);

  // gunwale rails
  function rail(sign) {
    var pts = [];
    for (var i = 0; i <= 40; i++) {
      var t = i / 40;
      pts.push(new T.Vector3(sign * halfW(t), yTop(t) + 0.02, zAt(t)));
    }
    var curve = new T.CatmullRomCurve3(pts);
    var g = new T.TubeGeometry(curve, 60, 0.055, 6, false);
    var m = new T.Mesh(g, pbrMat(woodD, woodN, 3, 1, 0x8d6a44, 0.55));
    m.castShadow = true;
    return m;
  }
  boat.add(rail(1)); boat.add(rail(-1));

  // mast, lateen yard, sail
  var mastMat = pbrMat(woodD, woodN, 2, 1, 0xa98a63, 0.55);
  var mast = new T.Mesh(new T.CylinderGeometry(0.065, 0.095, 8.4, 12), mastMat);
  mast.position.set(0, 4.0, 0.55);
  mast.rotation.x = 0.05;
  mast.castShadow = true;
  boat.add(mast);

  var yardA = new T.Vector3(0, 7.55, 2.45);   // aft, high
  var yardB = new T.Vector3(0, 2.15, -4.55);  // forward, low
  var yardDir = new T.Vector3().subVectors(yardA, yardB);
  var yard = new T.Mesh(new T.CylinderGeometry(0.045, 0.055, yardDir.length(), 10), mastMat);
  yard.position.copy(yardA).add(yardB).multiplyScalar(0.5);
  yard.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), yardDir.clone().normalize());
  yard.castShadow = true;
  boat.add(yard);

  function sailGeometry() {
    var A = yardA.clone();                       // yard aft-high
    var Bc = yardB.clone();                      // yard forward-low
    var C = new T.Vector3(0, 0.95, 2.75);        // clew at deck, aft
    var NU = 26, NV = 18, pos = [], uv = [], idx = [];
    var nrm = new T.Vector3().subVectors(Bc, A).cross(new T.Vector3().subVectors(C, A)).normalize();
    if (nrm.x > 0) nrm.negate();
    for (var i = 0; i <= NU; i++) {
      var u = i / NU;
      for (var j = 0; j <= NV; j++) {
        var v = j / NV;
        var far = new T.Vector3().lerpVectors(Bc, C, v);
        var p = new T.Vector3().lerpVectors(A, far, u);
        var billow = 0.95 * Math.pow(Math.sin(Math.PI * u), 0.80) * Math.sin(Math.PI * (0.08 + 0.92 * v));
        p.addScaledVector(nrm, billow);
        pos.push(p.x, p.y, p.z);
        uv.push(v * 2.2, u * 2.6);
      }
    }
    for (var i2 = 0; i2 < NU; i2++) for (var j2 = 0; j2 < NV; j2++) {
      var a = i2 * (NV + 1) + j2, b = a + NV + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  var sailMat = pbrMat(linenD, linenN, 1, 1, 0xf3ead6, 0.92);
  sailMat.side = T.DoubleSide;
  sailMat.emissive = new T.Color(0x3a3226);
  sailMat.emissiveIntensity = 0.16;
  var sailGeo = sailGeometry();
  var sail = new T.Mesh(sailGeo, sailMat);
  sail.castShadow = true; sail.receiveShadow = true;
  boat.add(sail);
  var sailBase = new Float32Array(sailGeo.attributes.position.array);
  var sailU = new Float32Array(sailGeo.attributes.uv.array);
  function flutterSail(t) {
    var pa = sailGeo.attributes.position;
    var arr = pa.array;
    for (var i = 0, n = pa.count; i < n; i++) {
      var u = sailU[i * 2], v = sailU[i * 2 + 1];
      var w = Math.sin(u * 5.2 + t * 2.6) * Math.sin(v * 4.1 - t * 1.9) * 0.055
            + Math.sin(v * 7.3 - t * 3.4) * 0.022;
      var edge = Math.sin(Math.PI * Math.min(1, u * 1.1)) * Math.sin(Math.PI * Math.min(1, v * 1.1));
      arr[i * 3] = sailBase[i * 3] + w * edge;
      arr[i * 3 + 1] = sailBase[i * 3 + 1] + w * 0.35 * edge;
      arr[i * 3 + 2] = sailBase[i * 3 + 2] + w * 0.25 * edge;
    }
    pa.needsUpdate = true;
  }

  // rigging
  function rope(a, b, r) {
    var d = new T.Vector3().subVectors(b, a);
    var m = new T.Mesh(new T.CylinderGeometry(r || 0.012, r || 0.012, d.length(), 5),
      new T.MeshStandardMaterial({ color: 0x6b5b45, roughness: 0.95 }));
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
    return m;
  }
  var mastTop = new T.Vector3(0, 8.15, 0.42);
  boat.add(rope(mastTop, yardA, 0.016));
  boat.add(rope(mastTop, new T.Vector3(0, 0.72, -3.55)));
  boat.add(rope(new T.Vector3(0.9, 0.6, 0.4), mastTop, 0.01));
  boat.add(rope(new T.Vector3(-0.9, 0.6, 0.4), mastTop, 0.01));

  // steering oar at the stern
  var oar = new T.Group();
  var shaft = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 4.6, 8), mastMat);
  shaft.position.y = -0.4;
  oar.add(shaft);
  var blade = new T.Mesh(new T.BoxGeometry(0.42, 1.15, 0.05), mastMat);
  blade.position.y = -2.5;
  oar.add(blade);
  oar.position.set(0.55, 1.05, 3.15);
  oar.rotation.z = -0.22; oar.rotation.x = -0.30;
  boat.add(oar);


  // ---------------------------------------------------------------- boats
  var feluccaGroup = new T.Group();
  while (boat.children.length) feluccaGroup.add(boat.children[0]);
  boat.add(feluccaGroup);

  function emblemTex() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    var x = c.getContext('2d');
    x.clearRect(0, 0, 512, 256);
    var gold = '#e8c063', lapis = '#1f3fa0';
    // winged sun disc
    x.save();
    x.translate(256, 120);
    x.fillStyle = gold;
    for (var side = -1; side <= 1; side += 2) {
      for (var i = 0; i < 4; i++) {
        x.beginPath();
        x.moveTo(side * 30, 6 + i * 13);
        x.quadraticCurveTo(side * (95 + i * 22), -14 + i * 16, side * (150 + i * 16), 18 + i * 20);
        x.quadraticCurveTo(side * (95 + i * 20), 12 + i * 15, side * 30, 18 + i * 13);
        x.closePath();
        x.fill();
      }
    }
    x.restore();
    x.beginPath(); x.arc(256, 108, 40, 0, Math.PI * 2); x.fillStyle = gold; x.fill();
    x.beginPath(); x.arc(256, 108, 32, 0, Math.PI * 2); x.fillStyle = lapis; x.fill();
    x.beginPath(); x.arc(256, 108, 22, 0, Math.PI * 2); x.fillStyle = '#f2d68a'; x.fill();
    // two uraei
    x.strokeStyle = gold; x.lineWidth = 7; x.lineCap = 'round';
    x.beginPath(); x.moveTo(216, 152); x.quadraticCurveTo(206, 186, 224, 200); x.stroke();
    x.beginPath(); x.moveTo(296, 152); x.quadraticCurveTo(306, 186, 288, 200); x.stroke();
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    return t;
  }
  var emblem = emblemTex();
  var matGold = new T.MeshStandardMaterial({ color: 0xd9ab4e, roughness: 0.34, metalness: 0.72 });
  var matLapis = new T.MeshStandardMaterial({ color: 0x1c3f96, roughness: 0.42, metalness: 0.18 });
  var matEmblem = new T.MeshBasicMaterial({ map: emblem, transparent: true, depthWrite: false });
  var matGlass = new T.MeshStandardMaterial({ color: 0x0e1a21, roughness: 0.32, metalness: 0.08, envMapIntensity: 0.3 });
  var matWhite = new T.MeshStandardMaterial({ color: 0xe9e3d4, roughness: 0.55, metalness: 0.04 });

  function passenger(x, y, z, hue) {
    var g = new T.Group();
    var body = new T.Mesh(new T.CapsuleGeometry ? new T.CapsuleGeometry(0.16, 0.34, 4, 8) : new T.CylinderGeometry(0.16, 0.18, 0.6, 8),
      new T.MeshStandardMaterial({ color: hue, roughness: 0.85 }));
    body.position.y = 0.42; body.castShadow = true;
    g.add(body);
    var head = new T.Mesh(new T.SphereGeometry(0.13, 12, 10), new T.MeshStandardMaterial({ color: 0x8a5a3b, roughness: 0.8 }));
    head.position.y = 0.78; head.castShadow = true;
    g.add(head);
    g.position.set(x, y, z);
    return g;
  }

  function addEmblem(parent, w, h, x, y, z, ry) {
    var m = new T.Mesh(new T.PlaneGeometry(w, h), matEmblem);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    parent.add(m);
    return m;
  }

  // ---- motor boat: low fast launch with a small cabin
  var motorGroup = new T.Group();
  (function () {
    var NL = 10, NW = 2.0;
    function halfW(t) { return (NW * 0.5) * (0.55 + 0.45 * Math.sin(Math.PI * Math.pow(t, 0.7))) * (1 - 0.85 * Math.pow(t, 5)); }
    function yTop(t) { return 0.55 + 0.35 * Math.pow(t, 2.2); }
    function yBot(t) { return -0.06 - 0.34 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.03)), 0.7); }
    var NT = 40, NJ = 18, pos = [], uv = [], idx = [];
    for (var i = 0; i <= NT; i++) {
      var t = i / NT, hw = halfW(t), yt = yTop(t), yb = yBot(t), z = -NL / 2 + NL * t;
      for (var j = 0; j <= NJ; j++) {
        var th = -Math.PI / 2 + Math.PI * (j / NJ);
        pos.push(hw * Math.sin(th), yb + (yt - yb) * Math.pow(1 - Math.cos(th), 0.45), z);
        uv.push(t * 3, (j / NJ) * 1.2);
      }
    }
    for (var i2 = 0; i2 < NT; i2++) for (var j2 = 0; j2 < NJ; j2++) {
      var a = i2 * (NJ + 1) + j2, b = a + NJ + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    var hullM = new T.MeshStandardMaterial({ map: cloneTex(woodD, 1, 1), normalMap: cloneTex(woodN, 1, 1), color: 0xf0e6d2, roughness: 0.5, metalness: 0.08, side: T.DoubleSide });
    var hull2 = new T.Mesh(g, hullM);
    hull2.castShadow = true; hull2.receiveShadow = true;
    motorGroup.add(hull2);
    var deck = new T.Mesh(new T.BoxGeometry(1.7, 0.1, 6.2), new T.MeshStandardMaterial({ map: cloneTex(woodD, 2, 6), color: 0xc9a878, roughness: 0.6 }));
    deck.position.set(0, 0.42, 0.2); deck.receiveShadow = true;
    motorGroup.add(deck);
    var stripe = new T.Mesh(new T.BoxGeometry(2.02, 0.12, 9.2), matLapis);
    stripe.position.set(0, 0.2, 0); motorGroup.add(stripe);
    var stripe2 = new T.Mesh(new T.BoxGeometry(2.04, 0.05, 9.2), matGold);
    stripe2.position.set(0, 0.28, 0); motorGroup.add(stripe2);
    var cab = new T.Mesh(new T.BoxGeometry(1.5, 0.85, 2.0), matWhite);
    cab.position.set(0, 0.9, 0.6); cab.castShadow = true;
    motorGroup.add(cab);
    var wind = new T.Mesh(new T.BoxGeometry(1.35, 0.5, 0.08), matGlass);
    wind.position.set(0, 1.12, -0.42); motorGroup.add(wind);
    var outboard = new T.Mesh(new T.BoxGeometry(0.42, 0.6, 0.4), new T.MeshStandardMaterial({ color: 0x2b2b2e, roughness: 0.5, metalness: 0.4 }));
    outboard.position.set(0, 0.45, 4.9); motorGroup.add(outboard);
    addEmblem(motorGroup, 2.4, 1.2, 0, 0.55, -1.4, 0);
    motorGroup.add(passenger(-0.45, 0.45, 1.6, 0x2f6f8f));
    motorGroup.add(passenger(0.45, 0.45, 1.9, 0x9c3a2f));
    motorGroup.add(passenger(0.0, 0.45, -0.6, 0x3f7a44));
  })();
  motorGroup.visible = false;
  boat.add(motorGroup);

  // ---- Nile cruise boat: long multi-deck hull
  var cruiseGroup = new T.Group();
  (function () {
    var LEN = 26, W = 6.4;
    var hullM = new T.MeshStandardMaterial({ map: cloneTex(woodD, 3, 6), normalMap: cloneTex(woodN, 3, 6), color: 0xf2ebda, roughness: 0.52, metalness: 0.06 });
    var hull = new T.Mesh(new T.BoxGeometry(W, 2.2, LEN), hullM);
    hull.position.y = 0.1; hull.castShadow = true; hull.receiveShadow = true;
    cruiseGroup.add(hull);
    var bow = new T.Mesh(new T.CylinderGeometry(0.01, W * 0.52, 3.2, 16, 1, false, 0, Math.PI), hullM);
    bow.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    bow.position.set(0, 0.1, -LEN / 2 - 1.4);
    bow.castShadow = true;
    cruiseGroup.add(bow);
    var keel = new T.Mesh(new T.BoxGeometry(W * 0.9, 0.9, LEN * 0.98), matLapis);
    keel.position.y = -0.9; cruiseGroup.add(keel);
    var gold1 = new T.Mesh(new T.BoxGeometry(W + 0.06, 0.16, LEN + 0.04), matGold);
    gold1.position.y = 0.62; cruiseGroup.add(gold1);
    var gold2 = new T.Mesh(new T.BoxGeometry(W + 0.06, 0.1, LEN + 0.04), matGold);
    gold2.position.y = -0.42; cruiseGroup.add(gold2);
    var matCabin = new T.MeshStandardMaterial({ color: 0xd2c5a6, roughness: 0.62, metalness: 0.05 });
    var matFrame = new T.MeshStandardMaterial({ color: 0x8a6a2f, roughness: 0.34, metalness: 0.6 });
    for (var d = 0; d < 2; d++) {
      var y = 1.4 + d * 2.5;
      var cz = d * 1.2;
      var cLen = LEN * 0.86;
      var winY = y + 0.18;
      var sternZ = cz + cLen / 2;
      var deckBox = new T.Mesh(new T.BoxGeometry(W * 0.94, 2.2, cLen), matCabin);
      deckBox.position.set(0, y, cz);
      deckBox.castShadow = true; deckBox.receiveShadow = true;
      cruiseGroup.add(deckBox);
      // dark glazing running the length of the cabin, standing proud of the wall
      var band = new T.Mesh(new T.BoxGeometry(W * 0.965, 0.98, cLen + 0.1), matGlass);
      band.position.set(0, winY, cz);
      cruiseGroup.add(band);
      for (var mi = 0; mi < 9; mi++) {
        var mz = cz - (cLen - 0.6) / 2 + mi * ((cLen - 0.6) / 8);
        [-1, 1].forEach(function (sx) {
          var mull = new T.Mesh(new T.BoxGeometry(0.08, 1.12, 0.14), matFrame);
          mull.position.set(sx * (W * 0.484), winY, mz);
          cruiseGroup.add(mull);
        });
      }
      // stern glazing with frames at both ends of the cabin: the chase camera
      // looks at the -z end, so both ends carry windows
      var foreZ = cz - cLen / 2;
      [-1, 1].forEach(function (ez) {
        var endZ = ez > 0 ? sternZ : foreZ;
        var out = ez > 0 ? 1 : -1;
        var endBand = new T.Mesh(new T.BoxGeometry(W * 0.88, 0.98, 0.1), matGlass);
        endBand.position.set(0, winY, endZ + out * 0.05);
        cruiseGroup.add(endBand);
        for (var sw = -1; sw <= 1; sw++) {
          var fr = new T.Mesh(new T.BoxGeometry(1.2, 1.14, 0.1), matFrame);
          fr.position.set(sw * 1.75, winY, endZ + out * 0.08);
          cruiseGroup.add(fr);
          var pane = new T.Mesh(new T.BoxGeometry(1.0, 0.94, 0.08), matGlass);
          pane.position.set(sw * 1.75, winY, endZ + out * 0.14);
          cruiseGroup.add(pane);
        }
      });
      var trim = new T.Mesh(new T.BoxGeometry(W * 0.96, 0.09, LEN * 0.87), matGold);
      trim.position.set(0, y - 1.06, d * 1.2);
      cruiseGroup.add(trim);
      var railTop = new T.Mesh(new T.BoxGeometry(W * 0.98, 0.07, LEN * 0.88), matGold);
      railTop.position.set(0, y + 1.15, d * 1.2);
      cruiseGroup.add(railTop);
    }

    // railing stanchions along both sides of the open decks
    for (var sd = 0; sd < 2; sd++) {
      var ry = 1.4 + sd * 2.5;
      for (var si = 0; si < 10; si++) {
        var sz = -LEN * 0.38 + si * (LEN * 0.76 / 9);
        [-1, 1].forEach(function (sx2) {
          var post = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1.1, 6), matGold);
          post.position.set(sx2 * (W * 0.49), ry + 0.58, sz);
          cruiseGroup.add(post);
        });
      }
    }
    // crowd on the sun deck and a few on the lower open deck
    var hues = [0x2f6f8f, 0x9c3a2f, 0x3f7a44, 0x8a6a2f, 0x4a3f8a, 0x2f7a72, 0xb0553a, 0x40628a];
    for (var p = 0; p < 12; p++) {
      cruiseGroup.add(passenger(-2.0 + (p % 4) * 1.35, 4.0, -4.5 + Math.floor(p / 4) * 2.4, hues[p % hues.length]));
    }
    for (var q = 0; q < 4; q++) {
      cruiseGroup.add(passenger(-1.7 + q * 1.15, 1.45, 8.4, hues[(q + 3) % hues.length]));
    }
    for (var sb = 0; sb < 6; sb++) {
      cruiseGroup.add(passenger(-2.1 + sb * 0.86, 3.95, 7.9 + (sb % 2) * 1.4, hues[(sb + 2) % hues.length]));
    }
  })();
  cruiseGroup.visible = false;
  boat.add(cruiseGroup);

  (function swingRig() {
    var pivot = new T.Group();
    pivot.position.set(0, 0, 0.55);
    feluccaGroup.add(pivot);
    var moving = [];
    feluccaGroup.children.forEach(function (o) {
      if (o === pivot) return;
      if (o.geometry && (o.geometry.type === 'CylinderGeometry' || o.geometry.type === 'BufferGeometry' || o.geometry.type === 'TubeGeometry')) {
        if (o.position.y > 1.2) moving.push(o);
      }
    });
    moving.forEach(function (o) {
      o.position.z -= 0.55;
      pivot.add(o);
    });
    pivot.rotation.y = 1.45;
  })();

  // crew on the felucca deck (added after the rig swing so they stay on the hull)
  feluccaGroup.add(passenger(-0.34, 0.78, 2.30, 0x2f6f8f));
  feluccaGroup.add(passenger(0.36, 0.78, 2.62, 0x9c3a2f));
  feluccaGroup.add(passenger(0.04, 0.78, 1.20, 0x3f7a44));

  var BOATS = {
    felucca: { group: feluccaGroup, ar: 'فلوكة', en: 'Felucca', speed: 1.0, turn: 1.0, hits: 3, cam: [-3.6, 10.4, 22.5], look: 2.9,
      ar2: 'خفيفة وسريعة في اللف، بس بطيئة.', en2: 'Nimble and light, but slow.' },
    motor: { group: motorGroup, ar: 'موتور', en: 'Motor Boat', speed: 1.34, turn: 1.45, hits: 2, cam: [0, 3.4, 12.0], look: 2.4,
      ar2: 'أسرع حاجة في النيل، بس بتلف بسرعة زيادة.', en2: 'Fastest thing on the river, twitchy.' },
    cruise: { group: cruiseGroup, ar: 'باخرة النيل', en: 'Nile Cruise Boat', speed: 0.82, turn: 0.55, hits: 5, cam: [0, 17.5, 66.0], look: 6.0,
      ar2: 'ثقيلة وواسعة، بتاخد وقت في اللف وتستحمل الخبط.', en2: 'Heavy and wide, slow to turn, takes hits.' }
  };
  var boatPick = 'felucca';
  try { var bp = localStorage.getItem('luxor.nile.boat'); if (bp && BOATS[bp]) boatPick = bp; } catch (e) {}
  function selectBoat(k) {
    boatPick = k;
    for (var key in BOATS) if (BOATS.hasOwnProperty(key)) BOATS[key].group.visible = (key === k);
    if (typeof G !== 'undefined' && G.mode === 'race') applyBoatStats();
  }
  function applyBoatStats() {
    var b = BOATS[boatPick];
    G.maxHearts = b.hits;
    if (G.hearts > b.hits) G.hearts = b.hits;
  }
  function renderBoatRow() {
    var row = document.getElementById('boatRow');
    if (!row) return;
    var html = '';
    for (var k in BOATS) {
      if (!BOATS.hasOwnProperty(k)) continue;
      var b = BOATS[k];
      html += '<button class="boat' + (k === boatPick ? ' on' : '') + '" data-b="' + k + '">' +
        '<b>' + txt(b.ar, b.en) + '</b><span>' + txt(b.ar2, b.en2) + '</span></button>';
    }
    row.innerHTML = html;
    var bs = row.querySelectorAll('.boat');
    for (var i = 0; i < bs.length; i++) {
      bs[i].addEventListener('click', function (e) {
        selectBoat(e.currentTarget.getAttribute('data-b'));
        try { localStorage.setItem('luxor.nile.boat', boatPick); } catch (er) {}
        renderBoatRow();
      });
    }
  }

  // distant feluccas for depth
  var farBoats = [];
  function distantBoat(x, z, sc, rot) {
    var b = boat.clone(true);
    b.scale.setScalar(sc);
    b.position.set(x, 0, z);
    b.rotation.y = rot;
    b.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    scene.add(b);
    farBoats.push({ obj: b, base: b.position.clone(), ph: Math.random() * 6.28 });
    return b;
  }
  distantBoat(14, -78, 0.95, Math.PI * 0.92);
  distantBoat(-18, -120, 0.9, Math.PI * 1.08);
  distantBoat(9, -170, 1.0, Math.PI * 0.97);

  // reeds and wet shoreline along the east bank
  (function () {
    var reedMat = new T.MeshStandardMaterial({ color: 0x5a6b31, roughness: 0.9, side: T.DoubleSide });
    var reedGeo = new T.PlaneGeometry(0.14, 1.5, 1, 3);
    var rp = reedGeo.attributes.position;
    for (var i = 0; i < rp.count; i++) {
      var y = rp.getY(i);
      rp.setX(i, rp.getX(i) + Math.pow((y + 0.75) / 1.5, 2) * 0.25);
    }
    reedGeo.computeVertexNormals();
    var inst = new T.InstancedMesh(reedGeo, reedMat, 260);
    var m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), pos = new T.Vector3();
    var k = 0;
    for (var i2 = 0; i2 < 260; i2++) {
      var z = -260 + Math.random() * 300;
      var x = 21.2 + Math.random() * 1.6;
      pos.set(x, 0.55 + Math.random() * 0.25, z);
      q.setFromAxisAngle(new T.Vector3(0, 1, 0), Math.random() * Math.PI);
      sc.set(0.8 + Math.random() * 0.9, 0.8 + Math.random() * 1.1, 1);
      m4.compose(pos, q, sc);
      inst.setMatrixAt(k++, m4);
    }
    inst.count = k;
    inst.castShadow = true;
    scene.add(inst);

    var wet = new T.Mesh(new T.PlaneGeometry(6, 620, 1, 1),
      new T.MeshStandardMaterial({ color: 0x3c3524, roughness: 0.55, transparent: true, opacity: 0.85 }));
    wet.rotation.x = -Math.PI / 2;
    wet.position.set(20.5, 0.02, -60);
    scene.add(wet);
  })();

  boat.position.set(0, -0.16, 0);
  boat.rotation.y = Math.PI;      // bow toward -z

  // ---------------------------------------------------------------- banks
  var bankGroup = new T.Group();
  scene.add(bankGroup);
  if (DBG === 'nobank') bankGroup.visible = false;

  // east bank: quay, parapet, colonnade, palms
  var quayMat = pbrMat(stoneD, stoneN, 12, 1.5, 0xd9c39c, 0.92);
  var quay = new T.Mesh(new T.BoxGeometry(9, 3.2, 620), quayMat);
  quay.position.set(27, 0.7, -60);
  quay.receiveShadow = true; quay.castShadow = true;
  bankGroup.add(quay);

  var parapet = new T.Mesh(new T.BoxGeometry(0.85, 1.15, 620), pbrMat(stoneD, stoneN, 20, 1, 0xe0cba6, 0.9));
  parapet.position.set(22.2, 2.9, -60);
  parapet.castShadow = true; parapet.receiveShadow = true;
  bankGroup.add(parapet);

  var groundE = new T.Mesh(new T.PlaneGeometry(340, 700, 1, 1), pbrMat(sandD, sandN, 40, 80, 0xc9ad7f, 0.96));
  groundE.rotation.x = -Math.PI / 2;
  groundE.position.set(202, 2.25, -60);
  groundE.receiveShadow = true;
  bankGroup.add(groundE);

  var colMat = pbrMat(stoneD, stoneN, 3, 5, 0xd8c19b, 0.9);
  var capMat = pbrMat(stoneD, stoneN, 2, 1, 0xe4d1ad, 0.87);
  var innerMat = pbrMat(stoneD, stoneN, 6, 4, 0x6d5c45, 0.95);
  function column(x, z, h, r) {
    var g = new T.Group();
    var shaftC = new T.Mesh(new T.CylinderGeometry(r * 0.94, r, h, 24), colMat);
    shaftC.position.y = h / 2; shaftC.castShadow = true; shaftC.receiveShadow = true;
    g.add(shaftC);
    var base = new T.Mesh(new T.CylinderGeometry(r * 1.30, r * 1.42, 0.45, 24), capMat);
    base.position.y = 0.22; base.castShadow = true; base.receiveShadow = true;
    g.add(base);
    var bell = new T.Mesh(new T.CylinderGeometry(r * 1.42, r * 0.96, 1.15, 24, 1, true), capMat);
    bell.position.y = h + 0.57; bell.castShadow = true;
    g.add(bell);
    var abacus = new T.Mesh(new T.BoxGeometry(r * 3.0, 0.30, r * 3.0), capMat);
    abacus.position.y = h + 1.30; abacus.castShadow = true;
    g.add(abacus);
    g.position.set(x, 2.25, z);
    return g;
  }
  for (var c = 0; c < 15; c++) {
    bankGroup.add(column(40, -170 + c * 15.5, 7.4, 0.92));
    bankGroup.add(column(48.5, -170 + c * 15.5, 6.6, 0.80));
  }
  // architrave + cornice over the front row
  var architrave = new T.Mesh(new T.BoxGeometry(3.6, 1.25, 240), pbrMat(stoneD, stoneN, 1, 28, 0xdfcaa5, 0.9));
  architrave.position.set(40, 10.0, -60);
  architrave.castShadow = true; architrave.receiveShadow = true;
  bankGroup.add(architrave);
  var cornice = new T.Mesh(new T.BoxGeometry(4.4, 0.55, 242), pbrMat(stoneD, stoneN, 1, 30, 0xe8d7b4, 0.85));
  cornice.position.set(40, 10.9, -60);
  cornice.castShadow = true; cornice.receiveShadow = true;
  bankGroup.add(cornice);
  // shadowed portico interior: ceiling slab and a recessed dark wall
  var ceil = new T.Mesh(new T.BoxGeometry(12, 0.6, 240), innerMat);
  ceil.position.set(46.5, 9.3, -60);
  ceil.receiveShadow = true;
  bankGroup.add(ceil);
  var innerFloor = new T.Mesh(new T.BoxGeometry(12, 0.2, 240), pbrMat(stoneD, stoneN, 10, 40, 0x9d8a6d, 0.95));
  innerFloor.position.set(46.5, 2.3, -60);
  innerFloor.receiveShadow = true;
  bankGroup.add(innerFloor);
  var backWall = new T.Mesh(new T.BoxGeometry(1.6, 9.6, 240), innerMat);
  backWall.position.set(52.5, 7.0, -60);
  backWall.castShadow = true; backWall.receiveShadow = true;
  bankGroup.add(backWall);

  // palms
  var frondMat = new T.MeshStandardMaterial({ color: 0x3d5a26, roughness: 0.82, metalness: 0.0, side: T.DoubleSide });
  function frondGeometry(len, wid, droop) {
    var SEG = 9, pos = [], uv = [], idx = [];
    for (var i = 0; i <= SEG; i++) {
      var u = i / SEG;
      var z = u * len;
      var y = Math.sin(u * 1.35) * len * 0.34 - Math.pow(u, 2.4) * droop * len;
      var w = wid * (1.0 - Math.pow(u, 1.5)) * (0.35 + 0.65 * Math.sin(Math.min(1, u * 2.2) * Math.PI * 0.5));
      pos.push(-w, y, z, w, y, z);
      uv.push(0, u, 1, u);
    }
    for (var i2 = 0; i2 < SEG; i2++) {
      var a = i2 * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  function palm(h, seed) {
    var g = new T.Group();
    var trunk = new T.Mesh(new T.CylinderGeometry(0.20, 0.34, h, 10), pbrMat(palmD, palmN, 1, 4, 0xa99274, 0.9));
    trunk.position.y = h / 2;
    trunk.rotation.z = (seed % 2 ? 1 : -1) * 0.05;
    trunk.castShadow = true;
    g.add(trunk);
    var crown = new T.Group();
    crown.position.y = h;
    var nF = 15;
    for (var i = 0; i < nF; i++) {
      var a = (i / nF) * Math.PI * 2 + seed;
      var len = 2.9 + (i % 3) * 0.45;
      var fr = new T.Mesh(frondGeometry(len, 0.30, 0.72 + (i % 4) * 0.06), frondMat);
      fr.rotation.y = a;
      fr.rotation.x = -0.30 - (i % 5) * 0.11;
      fr.castShadow = true;
      crown.add(fr);
    }
    var crownTop = new T.Mesh(frondGeometry(1.5, 0.22, 0.25), frondMat);
    crownTop.rotation.x = -1.25;
    crown.add(crownTop);
    g.add(crown);
    return g;
  }
  for (var p = 0; p < 9; p++) {
    var pl = palm(9.5 + (p % 4) * 1.4, p * 1.7);
    pl.position.set(30.5 + (p % 3) * 1.4, 2.3, -140 + p * 20);
    bankGroup.add(pl);
  }

  // west bank: fields, cliffs
  var fieldMat = pbrMat(sandD, sandN, 20, 60, 0x8f9c5f, 0.97);
  var groundW = new T.Mesh(new T.BoxGeometry(240, 3.4, 700), fieldMat);
  groundW.position.set(-142, -0.6, -60);
  groundW.receiveShadow = true; groundW.castShadow = true;
  bankGroup.add(groundW);
  var stripMat = pbrMat(sandD, sandN, 26, 6, 0xb9b071, 0.96);
  for (var fs = 0; fs < 7; fs++) {
    var strip = new T.Mesh(new T.PlaneGeometry(180, 9), stripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(-142, 1.12, -240 + fs * 52);
    strip.receiveShadow = true;
    bankGroup.add(strip);
  }

  var cliffMat = pbrMat(rockD, rockN, 14, 6, 0xc0a077, 0.95);
  var cliffGeo = new T.PlaneGeometry(700, 130, 90, 18);
  var cp = cliffGeo.attributes.position;
  for (var i = 0; i < cp.count; i++) {
    var x = cp.getX(i), y = cp.getY(i);
    var n = Math.sin(x * 0.021) * 6 + Math.cos(x * 0.047 + y * 0.03) * 3.4 + Math.sin(y * 0.06) * 2.2;
    cp.setZ(i, n);
  }
  cliffGeo.computeVertexNormals();
  var cliff = new T.Mesh(cliffGeo, cliffMat);
  cliff.rotation.y = Math.PI / 2;
  cliff.position.set(-96, 46, -60);
  cliff.receiveShadow = true;
  bankGroup.add(cliff);

  // ---------------------------------------------------------------- bloom post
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
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform float thr; varying vec2 vUv;',
      'void main(){',
      '  vec3 c = texture2D(tDiffuse, vUv).rgb;',
      '  float l = max(max(c.r,c.g),c.b);',
      '  float k = smoothstep(thr, thr+0.28, l);',
      '  gl_FragColor = vec4(c*k, 1.0);',
      '}'
    ].join('\n')
  });
  var blurMat = new T.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, dir: { value: new T.Vector2(1, 0) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }',
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;',
      'void main(){',
      '  vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227;',
      '  s += (texture2D(tDiffuse, vUv + dir*1.3846).rgb + texture2D(tDiffuse, vUv - dir*1.3846).rgb) * 0.3162;',
      '  s += (texture2D(tDiffuse, vUv + dir*3.2308).rgb + texture2D(tDiffuse, vUv - dir*3.2308).rgb) * 0.0702;',
      '  gl_FragColor = vec4(s, 1.0);',
      '}'
    ].join('\n')
  });
  var compMat = new T.ShaderMaterial({
    uniforms: { tScene: { value: null }, tBloom: { value: null }, amt: { value: 0.55 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }',
    fragmentShader: [
      'uniform sampler2D tScene, tBloom; uniform float amt; varying vec2 vUv;',
      'void main(){',
      '  vec3 c = texture2D(tScene, vUv).rgb;',
      '  vec3 b = texture2D(tBloom, vUv).rgb;',
      '  gl_FragColor = vec4(c + b*amt, 1.0);',
      '}'
    ].join('\n')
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
    reflectRT.setSize(Math.max(2, Math.floor(W * 0.5)), Math.max(2, Math.floor(H * 0.5)));
    waterUniforms.uRes.value.set(W, H);
    blurMat.uniforms.dir.value.set(1.4 / bw, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------------------------------------------------------------- loop
  var clock = new T.Clock();
  var t0 = performance.now();
  var camPos = new T.Vector3(0, 3.2, 11.5);
  var camLook = new T.Vector3(0, 2.6, -6);
  var boatPos = new T.Vector3(0, 0, 0);
  var boatHeading = Math.PI;
  var speed = 0, targetSpeed = 7.2;

  function updateReflection() {
    var cp2 = camera.position;
    mirrorCam.position.set(cp2.x, -cp2.y, cp2.z);
    var dir = new T.Vector3();
    camera.getWorldDirection(dir);
    var look = new T.Vector3(cp2.x + dir.x * 10, -(cp2.y + dir.y * 10), cp2.z + dir.z * 10);
    mirrorCam.up.set(0, 1, 0);
    mirrorCam.lookAt(look);
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
    mirrorCam.updateMatrixWorld();
    water.visible = false;
    renderer.clippingPlanes = reflectClip;
    renderer.setRenderTarget(reflectRT);
    renderer.clear();
    renderer.render(scene, mirrorCam);
    renderer.clippingPlanes = [];
    water.visible = true;
    renderer.setRenderTarget(null);
    reflectTexMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    reflectTexMatrix.multiply(mirrorCam.projectionMatrix);
    reflectTexMatrix.multiply(mirrorCam.matrixWorldInverse);
    reflectTexMatrix.multiply(water.matrixWorld);
  }

  function frame() {
    var dt = Math.min(clock.getDelta(), 0.05);
    var t = (performance.now() - t0) / 1000;

    updateBoat(dt, t);

    for (var fb = 0; fb < farBoats.length; fb++) {
      var f = farBoats[fb];
      f.obj.position.y = Math.sin(t * 0.8 + f.ph) * 0.07;
      f.obj.rotation.z = -0.06 + Math.sin(t * 0.7 + f.ph) * 0.03;
    }
    flutterSail(t);
    waterUniforms.uTime.value = t;
    waterUniforms.uCamPos.value.copy(camera.position);
    waterUniforms.uBoat.value.set(boat.position.x, boat.position.z);
    waterUniforms.uBoatDir.value.set(0, -1);

    // chase camera
    var wob = Math.sin(t * 0.9) * 0.06;
    if (G.mode === 'race') {
      // natural chase camera: straight behind and a little above, aimed down the course
      var bk = BOATS[boatPick] || BOATS.felucca;
      var lagX = boat.position.x * 0.35;
      camPos.set(lagX + bk.cam[0], bk.cam[1] + wob * 0.6, boat.position.z + bk.cam[2]);
      camera.position.lerp(camPos, Math.min(1, dt * 4.5));
      camLook.set(boat.position.x * 0.75 + bk.cam[0] * 0.92, bk.look, boat.position.z - 20.0);
    } else if (QA === 'side') {
      camPos.set(boat.position.x + 14.0, 3.2, boat.position.z + 1.0);
      camera.position.lerp(camPos, Math.min(1, dt * 4.0));
      camLook.set(boat.position.x, 3.0, boat.position.z);
    } else if (QA === 'front') {
      camPos.set(boat.position.x + 1.5, 3.0, boat.position.z - 13.0);
      camera.position.lerp(camPos, Math.min(1, dt * 4.0));
      camLook.set(boat.position.x, 3.2, boat.position.z);
    } else {
      camPos.set(boat.position.x - 5.2 + Math.sin(t * 0.21) * 0.35, 4.9 + wob, boat.position.z + 15.5);
      camera.position.lerp(camPos, Math.min(1, dt * 3.0));
      camLook.set(boat.position.x + 1.6, 3.6, boat.position.z - 9.0);
    }
    camera.lookAt(camLook);

    sun.position.copy(boat.position).addScaledVector(sunDir, 130);
    sun.target.position.copy(boat.position);
    sun.target.updateMatrixWorld();

    if (DBG !== 'noreflect') updateReflection();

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

    updateHud();

    if (!window.__ready) {
      window.__ready = 1;
      var l = document.getElementById('load');
      if (l) l.classList.add('gone');
      document.title = 'ready ' + BUILD;
    }
    requestAnimationFrame(frame);
  }
  // ======================= levels & game =======================
  var LV = [
    { ar: 'الشراع الأول', en: 'First Sail', wind: 6.2, len: 620, obs: 0.45, sky: 'day',
      ar2: 'نيل هادي وشمس عالية، شوية رملة في الطريق.', en2: 'Calm noon Nile, a couple of sandbars.' },
    { ar: 'نسيم الكورنيش', en: 'Corniche Breeze', wind: 7.0, len: 760, obs: 0.8, sky: 'day',
      ar2: 'الهوا بيقوى والعوامات بتزحم المية.', en2: 'Stronger wind, pontoons in the channel.' },
    { ar: 'المياه الضحلة', en: 'Shallow Waters', wind: 7.2, len: 820, obs: 1.0, sky: 'golden',
      ar2: 'ضفاف ظاهرة وعروق رمل تحت السطح.', en2: 'Low banks, sandbars just under the surface.' },
    { ar: 'عبّارة الأقصر', en: 'Luxor Ferry', wind: 7.6, len: 900, obs: 1.15, sky: 'golden',
      ar2: 'العبّارة بتقطع النيل قدامك.', en2: 'The ferry cuts across the river in front of you.' },
    { ar: 'ليلة النيل', en: 'Nile Night', wind: 7.8, len: 900, obs: 1.1, sky: 'night',
      ar2: 'القرية نايمة والنيل أسود تحت القمر.', en2: 'The village sleeps, the Nile runs black.' },
    { ar: 'فجر الكرنك', en: 'Karnak Dawn', wind: 8.4, len: 980, obs: 1.3, sky: 'dawn',
      ar2: 'أول ضوء على الأعمدة والهوا لسه باردة.', en2: 'First light on the colonnade, cold wind.' },
    { ar: 'ريح البر الغربي', en: 'West Bank Wind', wind: 9.2, len: 1050, obs: 1.55, sky: 'day',
      ar2: 'ريح قوية وصخور نازلة من الجبل.', en2: 'Hard wind, rocks off the cliffs.' },
    { ar: 'سباق المعبد الكبير', en: 'Grand Temple Race', wind: 9.8, len: 1200, obs: 1.85, sky: 'sunset',
      ar2: 'كل حاجة في النيل بقت في طريقك.', en2: 'Everything on the river at once.' }
  ];
  var G = { mode: 'menu', level: 0, time: 0, dist: 0, hearts: 3, boost: 0, nextObs: 0, nextTok: 0, hits: 0, stars: 0 };
  var steer = 0;
  var progress = { unlocked: 0, stars: {}, best: {} };
  try {
    var raw = localStorage.getItem('luxor.felucca.v1');
    if (raw) progress = JSON.parse(raw);
  } catch (e) {}
  function saveProgress() {
    try { localStorage.setItem('luxor.felucca.v1', JSON.stringify(progress)); } catch (e) {}
  }
  var LANG = 'ar';
  function txt(ar, en) { return LANG === 'ar' ? ar : en; }
  function num(n) {
    var s = String(n);
    return LANG === 'ar' ? s.replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }) : s;
  }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return num((m < 10 ? '0' : '') + m) + ':' + num((s < 10 ? '0' : '') + s);
  }

  // ---------- level scenery objects ----------
  var obsGroup = new T.Group();
  scene.add(obsGroup);
  var obstacles = [], tokens = [];
  var matSand = pbrMat(sandD, sandN, 3, 3, 0xb99f74, 0.95);
  var matWood = pbrMat(woodD, woodN, 3, 1, 0x9a7a52, 0.72);
  var matRock = pbrMat(rockD, rockN, 2, 2, 0xb59a76, 0.95);
  var matGold = new T.MeshStandardMaterial({ color: 0xe6c26a, roughness: 0.35, metalness: 0.35, emissive: 0x3a2a08 });

  function makeObstacle(type) {
    var g = new T.Group();
    if (type === 'sandbar') {
      var m = new T.Mesh(new T.SphereGeometry(3.4, 16, 10), matSand);
      m.scale.set(1.25, 0.34, 1.0);
      m.position.y = 0.1;
      g.add(m);
    } else if (type === 'pontoon') {
      var b = new T.Mesh(new T.BoxGeometry(4.6, 0.7, 2.6), matWood);
      b.position.y = 0.3; g.add(b);
      var c = new T.Mesh(new T.BoxGeometry(2.2, 1.4, 1.8), matWood);
      c.position.y = 1.3; g.add(c);
    } else if (type === 'ferry') {
      var h = new T.Mesh(new T.BoxGeometry(13, 1.5, 4.2), matWood);
      h.position.y = 0.5; g.add(h);
      var cab = new T.Mesh(new T.BoxGeometry(7, 2.0, 3.4), matWood);
      cab.position.set(-1.5, 2.0, 0); g.add(cab);
      g.userData.mover = 2.4;
    } else {
      var r = new T.Mesh(new T.DodecahedronGeometry(2.2, 0), matRock);
      r.position.y = 0.7; r.scale.y = 0.8; g.add(r);
    }
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }
  function addObstacle(type, x, z) {
    var m = makeObstacle(type);
    m.position.set(x, 0, z);
    m.userData.type = type;
    m.userData.dir = Math.random() < 0.5 ? -1 : 1;
    obsGroup.add(m);
    obstacles.push(m);
  }
  function addToken(x, z) {
    var m = new T.Mesh(new T.OctahedronGeometry(0.75, 0), matGold);
    m.position.set(x, 1.4, z);
    obsGroup.add(m);
    tokens.push(m);
  }
  function clearCourse() {
    for (var i = 0; i < obstacles.length; i++) obsGroup.remove(obstacles[i]);
    for (var j = 0; j < tokens.length; j++) obsGroup.remove(tokens[j]);
    obstacles.length = 0; tokens.length = 0;
  }

  // ---------- lighting moods ----------
  function applySky(kind) {
    var s = { col: 0xffe7c2, int: 2.6, hemi: 0.35, exp: 1.06, fog: 0xa9aebe, dens: 0.0022, bg: true };
    if (kind === 'golden') s = { col: 0xffc98a, int: 2.7, hemi: 0.3, exp: 1.02, fog: 0xc0a98c, dens: 0.0026, bg: true };
    if (kind === 'sunset') s = { col: 0xff9d55, int: 2.5, hemi: 0.24, exp: 1.0, fog: 0xc08a63, dens: 0.003, bg: true };
    if (kind === 'dawn') s = { col: 0xffc6a0, int: 2.1, hemi: 0.26, exp: 0.96, fog: 0xa8a3b6, dens: 0.0032, bg: true };
    if (kind === 'night') s = { col: 0x9fb6e8, int: 0.42, hemi: 0.14, exp: 0.72, fog: 0x0a1626, dens: 0.005, bg: false };
    sun.color.setHex(s.col);
    sun.intensity = s.int;
    hemi.intensity = s.hemi;
    renderer.toneMappingExposure = s.exp;
    scene.fog.color.setHex(s.fog);
    scene.fog.density = s.dens;
    if (s.bg) { scene.background = skyTex; }
    else { scene.background = new T.Color(0x0a1626); }
    waterUniforms.uDeep.value.setHex(kind === 'night' ? 0x061a20 : 0x0e3138);
    waterUniforms.uShallow.value.setHex(kind === 'night' ? 0x0d2f38 : 0x235c58);
  }

  // ---------- flow ----------
  var elHud = document.getElementById('hud');
  var scMenu = document.getElementById('scMenu');
  var scEnd = document.getElementById('scEnd');
  function show(el, on) { if (el) el.classList.toggle('on', !!on); }

  function starsFor(i, time) {
    var L = LV[i], base = L.len / L.wind;
    if (time <= base * 1.02) return 3;
    if (time <= base * 1.22) return 2;
    return 1;
  }
  function startLevel(i) {
    G.level = i;
    G.mode = 'race';
    G.time = 0; G.dist = 0; G.hearts = (BOATS[boatPick] || BOATS.felucca).hits; G.boost = 0; G.hits = 0;
    G.nextObs = 55; G.nextTok = 110;
    boatPos.set(0, 0, 0);
    boat.position.set(0, -0.16, 0);
    speed = 3.0; steer = 0;
    clearCourse();
    applySky(LV[i].sky);
    show(scMenu, false); show(scEnd, false); show(elHud, true);
    var hint = document.getElementById('hHint');
    if (hint) { hint.style.opacity = '1'; setTimeout(function () { hint.style.opacity = '0'; }, 3200); }
    updateHud();
  }
  function endLevel(won) {
    G.mode = 'end';
    steer = 0;
    var i = G.level;
    var st = won ? starsFor(i, G.time) : 0;
    if (won) {
      var prev = progress.stars[i] || 0;
      if (st > prev) progress.stars[i] = st;
      var b = progress.best[i];
      if (!b || G.time < b) progress.best[i] = G.time;
      if (progress.unlocked < i + 1) progress.unlocked = Math.min(LV.length - 1, i + 1);
      saveProgress();
    }
    show(elHud, false);
    document.getElementById('endTitle').textContent = won ? txt('وصلت!', 'You made it!') : txt('الفلوكة اتكسرت', 'Boat wrecked');
    document.getElementById('endStars').textContent = won ? ['★', '★★', '★★★'][st - 1] : '···';
    document.getElementById('endStats').innerHTML =
      txt('المرحلة: ', 'Level: ') + num(i + 1) + ' · ' + txt(LV[i].ar, LV[i].en) + '<br>' +
      txt('الوقت: ', 'Time: ') + fmtTime(G.time) + ' · ' + txt('أفضل: ', 'Best: ') + (progress.best[i] ? fmtTime(progress.best[i]) : '—') + '<br>' +
      txt('النجوم: ', 'Stars: ') + num(progress.stars[i] || 0) + '/3';
    document.getElementById('btnNext').style.display = (won && i + 1 < LV.length) ? 'block' : 'none';
    show(scEnd, true);
    renderMenu();
  }

  // ---------- menu ----------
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
        '<div class="n">' + txt('المرحلة', 'LEVEL') + ' ' + num(i + 1) + '</div>' +
        '<div class="nm">' + txt(LV[i].ar, LV[i].en) + '</div>' +
        '<div class="stars">' + (locked ? '☆☆☆' : stars) + '</div>' +
        '<div class="best">' + (progress.best[i] ? fmtTime(progress.best[i]) : txt('لسه ما اتلعبتش', 'not sailed yet')) + '</div>' +
        '</button>';
    }
    lvGrid.innerHTML = html;
    renderBoatRow();
    var btns = lvGrid.querySelectorAll('.lv');
    for (var k = 0; k < btns.length; k++) {
      btns[k].addEventListener('click', function (e) {
        var idx = +e.currentTarget.getAttribute('data-i');
        if (idx > (progress.unlocked || 0)) return;
        startLevel(idx);
      });
    }
  }

  // ---------- controls ----------
  (function bindControls() {
    var el = renderer.domElement;
    var active = false, startX = 0, pid = null;
    function clamp(v) { return v < -1 ? -1 : (v > 1 ? 1 : v); }
    function begin(x, id) {
      active = true; startX = x; pid = id;
      try { if (id !== null && el.setPointerCapture) el.setPointerCapture(id); } catch (e) {}
    }
    function move(x) {
      if (!active) return;
      steer = clamp((x - startX) / 60);
    }
    function end() {
      active = false; pid = null; steer = 0;
      try { if (pid !== null && el.releasePointerCapture) el.releasePointerCapture(pid); } catch (e) {}
    }
    if (window.PointerEvent) {
      el.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        begin(e.clientX, e.pointerId);
      }, { passive: false });
      window.addEventListener('pointermove', function (e) { move(e.clientX); }, { passive: true });
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
      el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    } else {
      el.addEventListener('touchstart', function (e) {
        if (e.touches[0]) { e.preventDefault(); begin(e.touches[0].clientX, null); }
      }, { passive: false });
      el.addEventListener('touchmove', function (e) {
        if (e.touches[0]) { e.preventDefault(); move(e.touches[0].clientX); }
      }, { passive: false });
      el.addEventListener('touchend', end);
      el.addEventListener('touchcancel', end);
    }
    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') steer = -1;
      if (e.key === 'ArrowRight') steer = 1;
    });
    window.addEventListener('keyup', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') steer = 0;
    });
  })();

  function pickType(L, i) {
    var pool = ['sandbar', 'sandbar', 'pontoon'];
    if (i >= 3) pool = pool.concat(['ferry', 'pontoon']);
    if (i >= 5) pool = pool.concat(['rock']);
    if (i >= 6) pool = pool.concat(['rock', 'ferry']);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function updateBoat(dt, t) {
    var L = LV[G.level] || LV[0];
    var bk = BOATS[boatPick] || BOATS.felucca;
    var want = G.mode === 'race' ? (L.wind * bk.speed + G.boost) : 4.4;
    speed += (want - speed) * Math.min(1, dt * 1.1);
    if (G.mode === 'race') {
      G.dist += speed * dt;
      G.time += dt;
      if (G.boost > 0) G.boost = Math.max(0, G.boost - dt * 0.9);
      boatPos.x += steer * 9.0 * bk.turn * dt;
      if (boatPos.x > 17) boatPos.x = 17;
      if (boatPos.x < -17) boatPos.x = -17;
    }
    boatPos.z -= speed * dt;
    boat.position.set(boatPos.x, -0.16 + Math.sin(t * 1.15) * 0.055 + Math.sin(t * 0.63) * 0.03, boatPos.z);
    boat.rotation.y = Math.PI - steer * 0.07;
    boat.rotation.z = -0.075 - steer * 0.12 + Math.sin(t * 1.05) * 0.028;
    boat.rotation.x = Math.sin(t * 0.83 + 1.2) * 0.02;
    waterUniforms.uBoat.value.set(boatPos.x, boatPos.z);
    if (G.mode !== 'race') return;

    // spawn ahead
    var gap = 34 / Math.max(0.3, L.obs);
    if (G.dist > G.nextObs) {
      G.nextObs += gap;
      addObstacle(pickType(L, G.level), (Math.random() * 2 - 1) * 15, boatPos.z - 105);
    }
    if (G.dist > G.nextTok) {
      G.nextTok += 150;
      addToken((Math.random() * 2 - 1) * 15, boatPos.z - 105);
    }
    // move / recycle
    for (var i = obstacles.length - 1; i >= 0; i--) {
      var o = obstacles[i];
      if (o.userData.mover) {
        o.position.x += o.userData.dir * o.userData.mover * dt;
        if (o.position.x > 19 || o.position.x < -19) o.userData.dir *= -1;
      }
      var dz = boatPos.z - o.position.z, dx = boatPos.x - o.position.x;
      var rad = o.userData.type === 'ferry' ? 4.6 : (o.userData.type === 'pontoon' ? 3.0 : 3.2);
      if (Math.abs(dz) < rad + 3.2 && Math.abs(dx) < rad) {
        if (!o.userData.hit) {
          o.userData.hit = true;
          G.hearts--; G.hits++;
          speed *= 0.45;
          if (G.hearts <= 0) { endLevel(false); return; }
        }
      }
      if (o.position.z > boatPos.z + 30) {
        obsGroup.remove(o);
        obstacles.splice(i, 1);
      }
    }
    for (var j = tokens.length - 1; j >= 0; j--) {
      var tk = tokens[j];
      tk.rotation.y += dt * 2.2;
      tk.position.y = 1.4 + Math.sin(t * 2.0 + j) * 0.18;
      var tdz = boatPos.z - tk.position.z, tdx = boatPos.x - tk.position.x;
      if (Math.abs(tdz) < 4 && Math.abs(tdx) < 2.6) {
        G.boost = Math.min(3.2, G.boost + 1.7);
        obsGroup.remove(tk); tokens.splice(j, 1);
        continue;
      }
      if (tk.position.z > boatPos.z + 30) { obsGroup.remove(tk); tokens.splice(j, 1); }
    }
    if (G.dist >= L.len) { endLevel(true); }
  }

  var hudEls = {
    lvl: document.getElementById('hLevel'), lvls: document.getElementById('hLevels'),
    time: document.getElementById('hTime'), hearts: document.getElementById('hHearts'),
    prog: document.getElementById('hProg'), spd: document.getElementById('hSpd')
  };
  function updateHud() {
    if (G.mode !== 'race') return;
    if (hudEls.lvl) hudEls.lvl.textContent = num(G.level + 1);
    if (hudEls.lvls) hudEls.lvls.textContent = num(LV.length);
    if (hudEls.time) hudEls.time.textContent = fmtTime(G.time);
    var mx = (BOATS[boatPick] || BOATS.felucca).hits;
    if (hudEls.hearts) hudEls.hearts.textContent = '♥♥♥♥♥'.slice(0, Math.max(0, G.hearts)) + '♡♡♡♡♡'.slice(0, Math.max(0, mx - G.hearts));
    if (hudEls.prog) hudEls.prog.style.width = Math.min(100, (G.dist / LV[G.level].len) * 100).toFixed(1) + '%';
    if (hudEls.spd) hudEls.spd.textContent = num(Math.round(speed * 3.6 / 1.8));
  }

  // ---------- UI wiring ----------
  (function wire() {
    var bLang = document.getElementById('btnLang');
    if (bLang) bLang.addEventListener('click', function () {
      LANG = LANG === 'ar' ? 'en' : 'ar';
      document.documentElement.lang = LANG;
      document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
      bLang.textContent = LANG === 'ar' ? 'EN' : 'ع';
      renderMenu();
      var hint = document.getElementById('hHint');
      if (hint) hint.textContent = txt('اسحب يمين وشمال عشان تسوق', 'Drag left and right to steer');
    });
    var bNext = document.getElementById('btnNext');
    if (bNext) bNext.addEventListener('click', function () { startLevel(Math.min(LV.length - 1, G.level + 1)); });
    var bRetry = document.getElementById('btnRetry');
    if (bRetry) bRetry.addEventListener('click', function () { startLevel(G.level); });
    var bMenu = document.getElementById('btnMenu');
    if (bMenu) bMenu.addEventListener('click', function () {
      G.mode = 'menu'; clearCourse(); show(scEnd, false); show(elHud, false);
      applySky('day'); renderMenu(); show(scMenu, true);
    });
  })();

  applySky('day');
  renderMenu();
  show(scMenu, true);

  requestAnimationFrame(frame);
  window.__nile = { renderer: renderer, scene: scene, camera: camera, boat: boat, build: BUILD, steer: function () { return steer; }, mode: function () { return G.mode; }, x: function () { return boatPos.x; } };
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
