/* مشوار — demo ride-hailing app.
   Everything here is simulated: drivers, dispatch, payments, accounts.
   No backend, no real drivers, no real money. */

(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Data
   * ------------------------------------------------------------------ */

  var CAIRO = { lat: 30.0444, lng: 31.2357 };

  var PRESETS = [
    { name: 'ميدان التحرير', detail: 'وسط البلد، القاهرة', lat: 30.0444, lng: 31.2357 },
    { name: 'ميدان طلعت حرب', detail: 'وسط البلد، القاهرة', lat: 30.0459, lng: 31.2408 },
    { name: 'الزمالك', detail: 'الزمالك، القاهرة', lat: 30.0600, lng: 31.2197 },
    { name: 'المهندسين', detail: 'المهندسين، الجيزة', lat: 30.0561, lng: 31.1997 },
    { name: 'عباس العقاد', detail: 'مدينة نصر، القاهرة', lat: 30.0566, lng: 31.3300 },
    { name: 'سيتي ستارز', detail: 'مدينة نصر، القاهرة', lat: 30.0722, lng: 31.3447 },
    { name: 'ميدان الحجاز', detail: 'مصر الجديدة، القاهرة', lat: 30.0910, lng: 31.3430 },
    { name: 'ميدان الحرية', detail: 'المعادي، القاهرة', lat: 29.9602, lng: 31.2569 },
    { name: 'كايرو فيستيفال سيتي', detail: 'التجمع الخامس، القاهرة', lat: 30.0074, lng: 31.4913 },
    { name: 'ميدان الجيزة', detail: 'الجيزة', lat: 30.0110, lng: 31.2070 },
    { name: 'مول مصر', detail: '6 أكتوبر، الجيزة', lat: 29.9734, lng: 31.0170 },
    { name: 'جامعة القاهرة', detail: 'الجيزة', lat: 30.0263, lng: 31.2060 },
    { name: 'مطار القاهرة الدولي', detail: 'المطار، القاهرة', lat: 30.1127, lng: 31.4000 }
  ];

  var HOME = { name: 'البيت', detail: 'ميدان الحرية، المعادي', lat: 29.9602, lng: 31.2569 };
  var WORK = { name: 'الشغل', detail: 'عباس العقاد، مدينة نصر', lat: 30.0566, lng: 31.3300 };

  var SIM_DRIVERS = [
    { name: 'أحمد سيد', initial: 'أ', car: 'تويوتا كورولا 2019', color: 'أبيض', plate: 'س ط ع 4827', rating: 4.9 },
    { name: 'محمود عبدالله', initial: 'م', car: 'هيونداي إلنترا 2021', color: 'رمادي', plate: 'ر ن ب 1734', rating: 4.8 },
    { name: 'كريم فتحي', initial: 'ك', car: 'شيفروليه أوبترا 2018', color: 'أسود', plate: 'ط ص ر 9251', rating: 4.7 }
  ];

  var ME_DRIVER = {
    name: 'محمد ح.', initial: 'م', car: 'تويوتا كورولا 2019', color: 'أبيض',
    plate: 'ن ر س 6184', rating: 4.9, mine: true
  };

  var RIDER = { name: 'منى عبدالرحمن', initial: 'م', rating: 4.9 };

  /* ------------------------------------------------------------------ *
   * Icons
   * ------------------------------------------------------------------ */

  var ICON = {
    car: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1.1 0 2 .9 2 2v1.2l1.4.6A4 4 0 0 1 18 9.5V18a2 2 0 0 1-2 2h-1.2a1.3 1.3 0 0 1-2.6 0h-.4a1.3 1.3 0 0 1-2.6 0H8a2 2 0 0 1-2-2V9.5a4 4 0 0 1 2.6-3.7l1.4-.6V4c0-1.1.9-2 2-2Zm0 4.6-2.2 1a2 2 0 0 0-1.2 1.7v.7h6.8v-.7a2 2 0 0 0-1.2-1.7l-2.2-1Z"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4h9l-1 3 1 3H5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H14a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h1"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 17.3-6.2 3.7 1.7-7L2 9.2l7.1-.6L12 2l2.9 6.6 7.1.6-5.5 4.8 1.7 7z"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="17" cy="14.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 3h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5L16 12l4 1.5v3a2 2 0 0 1-2.2 2A16 16 0 0 1 4.5 5.2 2 2 0 0 1 6.5 3Z"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 11 8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/></svg>',
    briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg>'
  };

  /* ------------------------------------------------------------------ *
   * State
   * ------------------------------------------------------------------ */

  var S = {
    mode: 'rider',
    stage: 'idle',          /* idle | searching | toPickup | arrived | onTrip | done */
    pickup: null,
    dest: null,
    pickTarget: null,       /* 'pickup' | 'dest' | null */
    searchQuery: '',
    suggestions: [],
    searching: false,
    searchError: false,
    route: null,            /* { coords, km, min } */
    routeLoading: false,
    request: null,          /* { km, min, fare } */
    driver: null,
    driverOnline: true,
    tripDone: null,
    rating: 0,
    earnings: [
      { route: 'مدينة نصر ← المعادي', fare: 68, at: '9:40 ص' },
      { route: 'الزمالك ← وسط البلد', fare: 42, at: '8:55 ص' },
      { route: 'المعادي ← التجمع الخامس', fare: 104, at: '8:10 ص' }
    ],
    timers: {},
    tokens: {}
  };

  /* ------------------------------------------------------------------ *
   * Map
   * ------------------------------------------------------------------ */

  var map = L.map('map', {
    zoomControl: false,
    attributionControl: true,
    preferCanvas: true,
    tap: true
  }).setView([CAIRO.lat, CAIRO.lng], 13);

  var ATTRIB = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> &middot; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>';

  var cartoLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    maxZoom: 19,
    subdomains: 'abcd',
    attribution: ATTRIB,
    crossOrigin: true
  }).addTo(map);

  var osmLayer = null;
  var tileErrors = 0;
  cartoLayer.on('tileerror', function () {
    tileErrors += 1;
    if (tileErrors === 5 && !osmLayer) {
      osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: ATTRIB
      }).addTo(map);
      map.removeLayer(cartoLayer);
    }
  });

  var layers = {
    route: L.layerGroup().addTo(map),
    idle: L.layerGroup().addTo(map),
    points: L.layerGroup().addTo(map)
  };

  var driverMarker = null;
  var carInner = null;

  /* ------------------------------------------------------------------ *
   * Utilities
   * ------------------------------------------------------------------ */

  function $(sel) { return document.querySelector(sel); }

  function haversine(a, b) {
    var R = 6371000;
    var dLat = (b.lat - a.lat) * Math.PI / 180;
    var dLng = (b.lng - a.lng) * Math.PI / 180;
    var la1 = a.lat * Math.PI / 180;
    var la2 = b.lat * Math.PI / 180;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function bearing(a, b) {
    var dLng = (b.lng - a.lng) * Math.PI / 180;
    var la1 = a.lat * Math.PI / 180;
    var la2 = b.lat * Math.PI / 180;
    var y = Math.sin(dLng) * Math.cos(la2);
    var x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function money(n) { return String(Math.round(n)); }

  function kmText(m) {
    if (m < 950) return Math.round(m / 10) * 10 + ' متر';
    return (Math.round(m / 100) / 10).toFixed(1).replace('.0', '') + ' كم';
  }

  function minText(m) {
    var n = Math.max(1, Math.round(m));
    return n + ' دقيقة';
  }

  function fareFor(km, min) {
    var raw = 12 + 5.5 * km + 0.9 * min;
    return Math.max(25, Math.round(raw));
  }

  function toast(msg, ms) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(S.timers.toast);
    S.timers.toast = setTimeout(function () { t.classList.remove('is-on'); }, ms || 2600);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function setLater(key, fn, ms) {
    clearTimeout(S.timers[key]);
    S.timers[key] = setTimeout(fn, ms);
  }

  function clearTimer(key) {
    clearTimeout(S.timers[key]);
    S.timers[key] = null;
  }

  /* ------------------------------------------------------------------ *
   * Geo services (public, keyless)
   * ------------------------------------------------------------------ */

  var routeCache = {};

  function osrmRoute(a, b) {
    var key = [a.lat.toFixed(4), a.lng.toFixed(4), b.lat.toFixed(4), b.lng.toFixed(4)].join(',');
    if (routeCache[key]) return Promise.resolve(routeCache[key]);
    var url = 'https://router.project-osrm.org/route/v1/driving/' +
      a.lng + ',' + a.lat + ';' + b.lng + ',' + b.lat +
      '?overview=full&geometries=geojson';
    return fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || data.code !== 'Ok' || !data.routes || !data.routes.length) throw new Error('no route');
        var route = data.routes[0];
        var coords = route.geometry.coordinates.map(function (c) { return { lat: c[1], lng: c[0] }; });
        var out = {
          coords: coords,
          km: route.distance / 1000,
          min: Math.max(2, Math.round((route.duration / 60) * 1.15))
        };
        routeCache[key] = out;
        return out;
      });
  }

  function fallbackRoute(a, b) {
    var d = haversine(a, b);
    var km = Math.max(0.3, (d / 1000) * 1.35);
    var mid = { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
    var dx = b.lng - a.lng;
    var dy = b.lat - a.lat;
    var coords = [];
    for (var i = 0; i <= 24; i++) {
      var t = i / 24;
      var bend = Math.sin(t * Math.PI) * 0.06;
      coords.push({
        lat: a.lat + dy * t + (-dx * bend),
        lng: a.lng + dx * t + (dy * bend)
      });
    }
    return { coords: coords, km: km, min: Math.max(3, Math.round(km * 2.6)) };
  }

  function getRoute(a, b) {
    return osrmRoute(a, b).catch(function () { return fallbackRoute(a, b); });
  }

  function searchPlaces(q) {
    var query = String(q || '').trim();
    var local = [];
    if (query.length) {
      local = PRESETS.filter(function (p) {
        return p.name.indexOf(query) !== -1 || p.detail.indexOf(query) !== -1;
      }).slice(0, 4);
    } else {
      local = PRESETS.slice(0, 5);
    }
    if (query.length < 2) return Promise.resolve(local);

    var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=ar' +
      '&viewbox=30.80,30.28,31.72,29.84&bounded=1&q=' + encodeURIComponent(query);

    return fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('search failed');
        return r.json();
      })
      .then(function (list) {
        var remote = (list || []).map(function (item) {
          var parts = String(item.display_name || '').split(',');
          return {
            name: (parts[0] || item.name || 'مكان').trim(),
            detail: parts.slice(1, 4).join(',').trim() || 'القاهرة',
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon)
          };
        }).filter(function (p) { return isFinite(p.lat) && isFinite(p.lng); });

        var seen = {};
        return local.concat(remote).filter(function (p) {
          var k = p.name + '|' + p.lat.toFixed(3);
          if (seen[k]) return false;
          seen[k] = 1;
          return true;
        }).slice(0, 8);
      })
      .catch(function () {
        S.searchError = true;
        return local;
      });
  }

  function reverseGeocode(lat, lng) {
    var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ar&zoom=18&lat=' + lat + '&lon=' + lng;
    return fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var parts = String((data && data.display_name) || '').split(',');
        return {
          name: (parts[0] || '').trim() || 'نقطة على الخريطة',
          detail: parts.slice(1, 4).join(',').trim() || 'القاهرة'
        };
      })
      .catch(function () {
        return { name: 'نقطة على الخريطة', detail: lat.toFixed(4) + '، ' + lng.toFixed(4) };
      });
  }

  /* ------------------------------------------------------------------ *
   * Rendering
   * ------------------------------------------------------------------ */

  var STAGES = ['searching', 'toPickup', 'arrived', 'onTrip', 'done'];
  var STAGE_LABELS = ['جاري البحث', 'السواق في الطريق', 'وصل', 'المشوار شغال', 'خلص'];

  var pickupMarker = null;
  var destMarker = null;
  var routeLine = null;
  var idleMarkers = [];

  function stepBar(stage) {
    var idx = STAGES.indexOf(stage);
    var dots = '';
    var labels = '';
    for (var i = 0; i < STAGES.length; i++) {
      var cls = i < idx ? ' is-done' : (i === idx ? ' is-now' : '');
      dots += '<span class="step-dot' + cls + '"></span>';
      labels += '<span class="' + (i === idx ? 'is-now' : '') + '">' + STAGE_LABELS[i] + '</span>';
    }
    return '<div class="steps">' + dots + '</div><div class="step-labels">' + labels + '</div>';
  }

  function driverCard(d) {
    return '<div class="driver-card">' +
      '<div class="avatar">' + esc(d.initial) + '</div>' +
      '<div class="driver-main">' +
      '<div class="driver-name">' + esc(d.name) +
      '<span class="rating">' + ICON.star + ' ' + d.rating + '</span></div>' +
      '<div class="driver-car">' + esc(d.car) + ' · ' + esc(d.color) + '</div>' +
      '</div>' +
      '<div class="plate">' + esc(d.plate) + '</div>' +
      '</div>';
  }

  function tripStops(from, to) {
    return '<div class="trip-line">' +
      '<div class="trip-rail"><span class="pin-dot"><span></span></span><i></i>' +
      '<span class="pin-flag" style="width:22px;height:22px">' + ICON.flag + '</span></div>' +
      '<div class="trip-stops">' +
      '<div class="trip-stop">' + esc(from) + '<small>الانطلاق</small></div>' +
      '<div class="trip-stop">' + esc(to) + '<small>الوجهة</small></div>' +
      '</div></div>';
  }

  function fareCard(km, min, fare) {
    return '<div class="fare">' +
      '<div class="fare-top">' +
      '<div class="fare-price">' + money(fare) + '<small>ج.م</small></div>' +
      '<div class="fare-meta" style="margin:0;padding:0;border:0">' +
      '<span>' + ICON.route + ' ' + kmText(km * 1000) + '</span>' +
      '<span>' + ICON.clock + ' ' + minText(min) + '</span>' +
      '</div></div>' +
      '<div class="fare-meta" style="margin-top:10px">' +
      '<span>' + ICON.wallet + ' الدفع كاش</span>' +
      '<span>' + ICON.car + ' مشوار عادي</span>' +
      '</div>' +
      '</div>';
  }

  function suggestionsHTML() {
    if (S.searching) return '<div class="sugg-empty">بندور على المكان...</div>';
    if (!S.suggestions.length) {
      return '<div class="sugg-empty">مفيش نتايج. جرّب اسم تاني أو اضغط على الخريطة.</div>';
    }
    var out = '';
    for (var i = 0; i < S.suggestions.length; i++) {
      var p = S.suggestions[i];
      out += '<button class="sugg" data-action="suggest" data-i="' + i + '">' +
        '<span class="sugg-icon">' + ICON.pin + '</span>' +
        '<span class="sugg-text"><span class="sugg-name">' + esc(p.name) + '</span>' +
        '<span class="sugg-detail">' + esc(p.detail || 'القاهرة') + '</span></span>' +
        '</button>';
    }
    return out;
  }

  function pickSheet() {
    var isPickup = S.pickTarget === 'pickup';
    return '<h2 class="s-title">' + (isPickup ? 'مكان الانطلاق' : 'رايح فين؟') + '</h2>' +
      '<p class="s-sub">اكتب اسم المكان، أو اضغط على الخريطة تختار نقطة.</p>' +
      '<div class="search-field">' + ICON.search +
      '<input id="place-input" type="text" inputmode="search" autocomplete="off" ' +
      'placeholder="' + (isPickup ? 'مثال: ميدان التحرير' : 'مثال: سيتي ستارز') + '" ' +
      'value="' + esc(S.searchQuery) + '"></div>' +
      '<div class="suggestions" id="suggestions">' + suggestionsHTML() + '</div>' +
      '<button class="btn btn-ghost" data-action="closePick">إلغاء</button>';
  }

  function idleSheet() {
    var body = '<h1 class="s-title">تحب نروح فين؟</h1>' +
      '<p class="s-sub">حدد مكان الانطلاق والوجهة، وشوف السعر قبل ما تطلب.</p>' +
      '<div class="places">' +
      '<button class="place-btn" data-action="pick" data-target="pickup">' +
      '<span class="pin-dot"><span></span></span>' +
      '<span class="val' + (S.pickup ? '' : ' ph') + '">' + (S.pickup ? esc(S.pickup.name) : 'مكان الانطلاق') + '</span>' +
      '</button>' +
      '<button class="place-btn" data-action="pick" data-target="dest">' +
      '<span class="pin-flag">' + ICON.flag + '</span>' +
      '<span class="val' + (S.dest ? '' : ' ph') + '">' + (S.dest ? esc(S.dest.name) : 'رايح فين؟') + '</span>' +
      '</button>' +
      '</div>' +
      '<div class="quick-chips">' +
      '<button class="chip" data-action="quick" data-kind="home">' + ICON.home + ' البيت</button>' +
      '<button class="chip" data-action="quick" data-kind="work">' + ICON.briefcase + ' الشغل</button>' +
      '</div>';

    if (S.pickup && S.dest) {
      if (S.routeLoading || !S.route) {
        body += '<div class="fare">' +
          '<div class="skeleton" style="width:55%;height:26px"></div>' +
          '<div class="spacer-8"></div>' +
          '<div class="skeleton" style="width:38%"></div>' +
          '</div>';
      } else {
        body += fareCard(S.route.km, S.route.min, fareFor(S.route.km, S.route.min));
        body += '<button class="btn btn-primary" data-action="request">اطلب مشوار</button>';
      }
    }

    body += '<p class="foot-note">نسخة تجريبية: السواقين والطلبات محاكاة، مفيش دفع ولا حسابات حقيقية.</p>';
    return body;
  }

  function searchingSheet() {
    return '<div class="searching">' +
      '<div class="radar">' + ICON.car + '</div>' +
      '<div><div class="status-title">بندور على أقرب سواق</div>' +
      '<div class="s-sub" style="margin:2px 0 0">الطلب اتبعت لسواقين قريبين منك...</div></div>' +
      '</div>' +
      stepBar('searching') +
      (S.request ? fareCard(S.request.km, S.request.min, S.request.fare) : '') +
      '<button class="btn btn-danger" data-action="cancelRequest">إلغاء الطلب</button>' +
      '<p class="foot-note">افتح تبويب «سواق» عشان تستقبل الطلب بنفسك وتقبله.</p>';
  }

  function toPickupSheet() {
    return '<h2 class="s-title">السواق في الطريق ليك</h2>' +
      stepBar('toPickup') +
      driverCard(S.driver) +
      '<div class="eta-pill">' + ICON.clock + ' <span id="eta-text">' +
      (S.request ? 'يوصل بعد ' + minText(S.request.min) : 'جاي عليك') + '</span></div>' +
      '<div class="btn-row">' +
      '<button class="btn btn-ghost" data-action="call">' + ICON.phone + ' اتصال</button>' +
      '<button class="btn btn-danger" data-action="cancelTrip">إلغاء</button>' +
      '</div>';
  }

  function arrivedSheet() {
    return '<h2 class="s-title">السواق وصل</h2>' +
      '<p class="s-sub">' + esc(S.driver.name) + ' مستنيك عند ' + esc(S.pickup ? S.pickup.name : 'نقطة الركوب') + '.</p>' +
      stepBar('arrived') +
      driverCard(S.driver) +
      '<button class="btn btn-primary" data-action="startTrip">ركبت، يلا بينا</button>';
  }

  function onTripSheet() {
    var km = S.request ? S.request.km : 0;
    var min = S.request ? S.request.min : 0;
    return '<h2 class="s-title">المشوار شغال</h2>' +
      '<p class="s-sub">رايحين ' + esc(S.dest ? S.dest.name : 'الوجهة') + '، استرخي.</p>' +
      stepBar('onTrip') +
      '<div class="fare">' +
      '<div class="fare-meta" style="margin:0;padding:0;border:0">' +
      '<span>' + ICON.route + ' فاضل <b id="left-km" style="margin:0 4px">' + kmText(km * 1000) + '</b></span>' +
      '<span>' + ICON.clock + ' <b id="left-min" style="margin:0 4px">' + minText(min) + '</b></span>' +
      '</div>' +
      '<div class="fare-meta" style="margin-top:10px">' +
      '<span>' + ICON.wallet + ' ' + money(S.request ? S.request.fare : 0) + ' ج.م كاش</span>' +
      '</div>' +
      '</div>' +
      driverCard(S.driver);
  }

  function receiptSheet() {
    var t = S.tripDone || {};
    var stars = '';
    for (var i = 1; i <= 5; i++) {
      stars += '<button class="star-btn' + (S.rating >= i ? ' is-on' : '') + '" data-action="rate" data-n="' + i + '" aria-label="تقييم ' + i + '">' + ICON.star + '</button>';
    }
    return '<h2 class="s-title">وصلنا بالسلامة</h2>' +
      '<p class="s-sub">المشوار خلص. دي تفاصيل الرحلة.</p>' +
      '<div class="receipt-total">' + money(t.fare || 0) + '<small>ج.م</small></div>' +
      '<div class="receipt-rows">' +
      '<div class="r-row"><span>من</span><span>' + esc(t.from || '') + '</span></div>' +
      '<div class="r-row"><span>إلى</span><span>' + esc(t.to || '') + '</span></div>' +
      '<div class="r-row"><span>المسافة</span><span>' + kmText((t.km || 0) * 1000) + '</span></div>' +
      '<div class="r-row"><span>الوقت</span><span>' + minText(t.min || 0) + '</span></div>' +
      '<div class="r-row"><span>طريقة الدفع</span><span>كاش</span></div>' +
      '<div class="r-row is-total"><span>الإجمالي</span><span>' + money(t.fare || 0) + ' ج.م</span></div>' +
      '</div>' +
      '<p class="s-sub" style="text-align:center;margin:14px 0 0">قيّم السواق</p>' +
      '<div class="stars">' + stars + '</div>' +
      '<button class="btn btn-primary" data-action="newRide">مشوار جديد</button>' +
      '<p class="foot-note">السواق في العرض التجريبي محاكاة، والسعر تقديري.</p>';
  }

  function riderSheet() {
    if (S.pickTarget) return pickSheet();
    if (S.stage === 'searching') return searchingSheet();
    if (S.stage === 'toPickup') return toPickupSheet();
    if (S.stage === 'arrived') return arrivedSheet();
    if (S.stage === 'onTrip') return onTripSheet();
    if (S.stage === 'done') return receiptSheet();
    return idleSheet();
  }

  function earningsTotal() {
    var t = 0;
    for (var i = 0; i < S.earnings.length; i++) t += S.earnings[i].fare;
    return t;
  }

  function earningsView(note) {
    var rows = '';
    for (var i = 0; i < Math.min(S.earnings.length, 4); i++) {
      var e = S.earnings[i];
      rows += '<div class="trip-item"><span class="t-route">' + esc(e.route) + ' <span style="opacity:.55">· ' + esc(e.at) + '</span></span>' +
        '<span class="t-fare">' + money(e.fare) + ' ج.م</span></div>';
    }
    return '<div class="drv-head"><div><h2 class="s-title" style="margin:0">لوحة السواق</h2>' +
      '<p class="s-sub" style="margin:2px 0 0">' + (S.driverOnline ? 'متاح لاستقبال الطلبات' : 'مش متاح دلوقتي') + '</p></div>' +
      '<button class="switch' + (S.driverOnline ? ' is-on' : '') + '" data-action="toggleOnline" aria-label="تبديل حالة الاتاحة"></button></div>' +
      '<div class="earn">' +
      '<div class="earn-label">أرباح النهاردة</div>' +
      '<div class="earn-value">' + money(earningsTotal()) + '<small>ج.م</small></div>' +
      '<div class="earn-foot"><span>' + S.earnings.length + ' مشاوير</span><span>متوسط ' +
      (S.earnings.length ? money(earningsTotal() / S.earnings.length) : 0) + ' ج.م للمشوار</span></div>' +
      '</div>' +
      (note || '') +
      '<div class="trip-list">' + rows + '</div>' +
      (S.driverOnline ? '<div class="waiting"><span class="pulse-dot"></span> مستني طلب جديد...</div>'
        : '<p class="foot-note">شغّل «متاح» عشان تستقبل طلبات.</p>') +
      '<p class="foot-note">الطلبات والأرباح هنا محاكاة للعرض، مفيش تحويل فلوس حقيقي.</p>';
  }

  function incomingCard() {
    var req = S.request || { km: 0, min: 0, fare: 0 };
    var away = S.pickup && S.driverFrom ? haversine(S.driverFrom, S.pickup) : 900;
    return '<div class="incoming">' +
      '<div class="incoming-top">' +
      '<span class="incoming-tag">' + ICON.car + ' طلب مشوار جديد</span>' +
      '<span class="countdown" id="cd-text">20 ثانية</span>' +
      '</div>' +
      '<div class="bar"><i></i></div>' +
      '<div class="driver-name">' + esc(RIDER.name) +
      '<span class="rating">' + ICON.star + ' ' + RIDER.rating + '</span></div>' +
      '<div class="driver-car">يبعد عنك ' + kmText(away) + '</div>' +
      tripStops(S.pickup ? S.pickup.name : '', S.dest ? S.dest.name : '') +
      '<div class="fare-meta" style="margin-top:12px">' +
      '<span>' + ICON.wallet + ' <b style="margin:0 4px">' + money(req.fare) + ' ج.م</b> كاش</span>' +
      '<span>' + ICON.route + ' ' + kmText(req.km * 1000) + '</span>' +
      '<span>' + ICON.clock + ' ' + minText(req.min) + '</span>' +
      '</div>' +
      '<div class="btn-row">' +
      '<button class="btn btn-accept" data-action="accept">قبول الطلب</button>' +
      '<button class="btn btn-reject" data-action="reject">رفض</button>' +
      '</div></div>';
  }

  function driverSheet() {
    if (!S.driverOnline) return earningsView('');

    if (S.stage === 'searching' && S.driverRejected) {
      return earningsView('<div class="waiting"><span class="pulse-dot"></span> رفضت الطلب، مستني طلب تاني</div>');
    }

    if (S.stage === 'searching') {
      if (S.stage === 'searching' && !S.driverFrom) {
        /* pick a start position for "you" so the incoming card can show distance */
        S.driverFrom = randomNear(S.pickup || CAIRO, 600, 1200);
      }
      return '<div class="drv-head"><h2 class="s-title" style="margin:0">طلب جديد</h2>' +
        '<button class="switch is-on" data-action="toggleOnline"></button></div>' +
        incomingCard();
    }

    if (S.stage === 'toPickup' || S.stage === 'arrived' || S.stage === 'onTrip') {
      if (S.driver && S.driver.mine) {
        var label = S.stage === 'toPickup' ? 'في الطريق للراكب' :
          (S.stage === 'arrived' ? 'واصل عند الراكب' : 'المشوار شغال');
        return '<div class="drv-head"><div><h2 class="s-title" style="margin:0">مشوارك الحالي</h2>' +
          '<p class="s-sub" style="margin:2px 0 0">' + label + '</p></div>' +
          '<button class="switch is-on" data-action="toggleOnline"></button></div>' +
          tripStops(S.pickup ? S.pickup.name : '', S.dest ? S.dest.name : '') +
          '<div class="fare">' +
          '<div class="fare-top"><div class="fare-price">' + money(S.request ? S.request.fare : 0) + '<small>ج.م</small></div>' +
          '<div class="fare-meta" style="margin:0;padding:0;border:0"><span>' + ICON.route + ' ' +
          kmText((S.request ? S.request.km : 0) * 1000) + '</span></div></div></div>' +
          '<div class="waiting"><span class="pulse-dot"></span> ' +
          (S.stage === 'onTrip' ? 'كمّل لحد الوجهة' : 'اتحرك لنقطة الركوب') + '</div>';
      }
      return earningsView('<div class="waiting"><span class="pulse-dot"></span> في مشوار شغال مع سواق تاني دلوقتي</div>');
    }

    return earningsView('');
  }

  function sheetHTML() {
    return S.mode === 'driver' ? driverSheet() : riderSheet();
  }

  function updateSheetHeight() {
    var sheet = $('#sheet');
    if (!sheet) return;
    document.documentElement.style.setProperty('--sheet-h', sheet.offsetHeight + 'px');
  }

  function render() {
    var sheet = $('#sheet');
    sheet.innerHTML = sheetHTML();
    updateSheetHeight();
    var btns = document.querySelectorAll('.seg-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-mode') === S.mode;
      btns[i].classList.toggle('is-on', on);
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    syncMap();
    if (S.pickTarget) {
      var input = $('#place-input');
      if (input) {
        input.focus();
        var len = input.value.length;
        try { input.setSelectionRange(len, len); } catch (err) { /* ignore */ }
      }
    }
    maybeStartIncoming();
  }

  /* ------------------------------------------------------------------ *
   * Map sync
   * ------------------------------------------------------------------ */

  function iconPin() {
    return L.divIcon({ className: '', html: '<div class="map-pin"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });
  }

  function iconDest() {
    return L.divIcon({ className: '', html: '<div class="map-dest">' + ICON.flag + '</div>', iconSize: [26, 26], iconAnchor: [13, 13] });
  }

  function iconCar(idle) {
    var size = idle ? 30 : 38;
    return L.divIcon({
      className: '',
      html: '<div class="map-car' + (idle ? ' is-idle' : '') + '">' + ICON.car + '</div>',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    });
  }

  function sheetHeight() {
    var el = $('#sheet');
    return el ? el.offsetHeight : 300;
  }

  function syncMap() {
    layers.points.clearLayers();
    if (S.pickup) L.marker([S.pickup.lat, S.pickup.lng], { icon: iconPin(), interactive: false }).addTo(layers.points);
    if (S.dest) L.marker([S.dest.lat, S.dest.lng], { icon: iconDest(), interactive: false }).addTo(layers.points);

    layers.route.clearLayers();
    if (S.route && S.route.coords && (S.stage === 'idle' || S.stage === 'searching' || S.stage === 'onTrip')) {
      var pts = S.route.coords.map(function (c) { return [c.lat, c.lng]; });
      L.polyline(pts, { color: '#0E1116', weight: 5, opacity: .82, lineCap: 'round', lineJoin: 'round' }).addTo(layers.route);
    }

    layers.idle.clearLayers();
    if (S.stage === 'searching' && S.idleCars) {
      for (var i = 0; i < S.idleCars.length; i++) {
        var c = S.idleCars[i];
        L.marker([c.lat, c.lng], { icon: iconCar(true), interactive: false }).addTo(layers.idle);
      }
    }
  }

  function fitAll() {
    var pts = [];
    if (S.pickup) pts.push([S.pickup.lat, S.pickup.lng]);
    if (S.dest) pts.push([S.dest.lat, S.dest.lng]);
    if (S.driverPos) pts.push([S.driverPos.lat, S.driverPos.lng]);
    if (!pts.length) return;
    if (pts.length === 1) {
      map.setView(pts[0], 15, { animate: true });
      return;
    }
    map.fitBounds(L.latLngBounds(pts).pad(0.14), {
      paddingTopLeft: [28, 120],
      paddingBottomRight: [28, sheetHeight() + 24],
      animate: true
    });
  }

  function randomNear(center, minM, maxM) {
    var d = minM + Math.random() * (maxM - minM);
    var b = Math.random() * Math.PI * 2;
    var dLat = (d * Math.cos(b)) / 111320;
    var dLng = (d * Math.sin(b)) / (111320 * Math.cos(center.lat * Math.PI / 180));
    return { lat: center.lat + dLat, lng: center.lng + dLng };
  }

  function nowLabel() {
    var d = new Date();
    var h = d.getHours();
    var m = d.getMinutes();
    var hh = h % 12;
    if (hh === 0) hh = 12;
    return hh + ':' + (m < 10 ? '0' + m : m) + ' ' + (h < 12 ? 'ص' : 'م');
  }

  /* ------------------------------------------------------------------ *
   * Driver marker + motion
   * ------------------------------------------------------------------ */

  function placeDriverMarker(pos) {
    if (!driverMarker) {
      driverMarker = L.marker([pos.lat, pos.lng], {
        icon: iconCar(false),
        interactive: false,
        zIndexOffset: 600
      }).addTo(map);
      var el = driverMarker.getElement();
      carInner = el ? el.querySelector('svg') : null;
    } else {
      driverMarker.setLatLng([pos.lat, pos.lng]);
      if (!carInner) {
        var el2 = driverMarker.getElement();
        carInner = el2 ? el2.querySelector('svg') : null;
      }
    }
  }

  function setDriverPos(pos, deg) {
    S.driverPos = pos;
    placeDriverMarker(pos);
    if (carInner && typeof deg === 'number') {
      carInner.style.transform = 'rotate(' + deg.toFixed(0) + 'deg)';
    }
  }

  function moveAlong(route, durationMs, onTick, onDone) {
    var coords = route.coords;
    if (!coords || coords.length < 2) { onDone(); return; }
    var cum = [0];
    for (var i = 1; i < coords.length; i++) {
      cum.push(cum[i - 1] + haversine(coords[i - 1], coords[i]));
    }
    var total = cum[cum.length - 1] || 1;
    var token = (S.tokens.move || 0) + 1;
    S.tokens.move = token;
    var start = null;

    function frame(now) {
      if (S.tokens.move !== token) return;
      if (start === null) start = now;
      var t = clamp((now - start) / durationMs, 0, 1);
      var target = total * t;
      var idx = 1;
      while (idx < cum.length - 1 && cum[idx] < target) idx++;
      var segLen = (cum[idx] - cum[idx - 1]) || 1;
      var f = clamp((target - cum[idx - 1]) / segLen, 0, 1);
      var a = coords[idx - 1];
      var b = coords[idx];
      var pos = { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f };
      onTick(t, Math.max(0, total - target), pos, bearing(a, b));
      if (t < 1) requestAnimationFrame(frame);
      else onDone();
    }

    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ *
   * Flow
   * ------------------------------------------------------------------ */

  function pickPlace(target) {
    S.pickTarget = target;
    S.searchQuery = '';
    S.searchError = false;
    S.searching = false;
    S.suggestions = PRESETS.slice(0, 6);
    render();
  }

  function closePick() {
    S.pickTarget = null;
    S.searchQuery = '';
    render();
  }

  function setPlace(target, place) {
    var p = {
      name: place.name,
      detail: place.detail,
      lat: place.lat,
      lng: place.lng
    };
    if (target === 'pickup') S.pickup = p;
    else S.dest = p;
    S.pickTarget = null;
    S.searchQuery = '';
    S.suggestions = [];
    S.route = null;
    render();
    fitAll();
    recalcRoute();
  }

  function recalcRoute() {
    if (!S.pickup || !S.dest) return;
    var token = (S.tokens.route || 0) + 1;
    S.tokens.route = token;
    S.routeLoading = true;
    render();
    getRoute(S.pickup, S.dest).then(function (r) {
      if (S.tokens.route !== token) return;
      S.route = r;
      S.routeLoading = false;
      render();
      fitAll();
    });
  }

  function onMapClick(e) {
    if (!S.pickTarget || S.mode !== 'rider') return;
    var target = S.pickTarget;
    var lat = e.latlng.lat;
    var lng = e.latlng.lng;
    setPlace(target, { name: 'نقطة على الخريطة', detail: 'بندور على اسم المكان...', lat: lat, lng: lng });
    reverseGeocode(lat, lng).then(function (info) {
      var p = target === 'pickup' ? S.pickup : S.dest;
      if (p && Math.abs(p.lat - lat) < 1e-6 && Math.abs(p.lng - lng) < 1e-6) {
        p.name = info.name;
        p.detail = info.detail;
        render();
      }
    });
  }

  function chooseSuggestion(i) {
    var p = S.suggestions[i];
    if (!p) return;
    setPlace(S.pickTarget || 'dest', p);
  }

  function quickPlace(kind) {
    var place = kind === 'home' ? HOME : WORK;
    if (!S.pickup) {
      S.pickup = { name: 'وسط القاهرة', detail: 'نقطة انطلاق افتراضية في العرض', lat: CAIRO.lat, lng: CAIRO.lng };
    }
    S.dest = { name: place.name, detail: place.detail, lat: place.lat, lng: place.lng };
    S.route = null;
    render();
    fitAll();
    recalcRoute();
  }

  function requestRide() {
    if (!S.pickup || !S.dest || !S.route) return;
    S.request = {
      km: S.route.km,
      min: S.route.min,
      fare: fareFor(S.route.km, S.route.min)
    };
    S.stage = 'searching';
    S.driver = null;
    S.driverRejected = false;
    S.incomingStarted = false;
    S.driverFrom = randomNear(S.pickup, 600, 1200);
    S.idleCars = [
      randomNear(S.pickup, 300, 700),
      randomNear(S.pickup, 450, 950),
      randomNear(S.pickup, 600, 1200)
    ];
    render();
    fitAll();
    setLater('autoAssign', autoAssign, 9000);
  }

  function autoAssign() {
    clearTimer('autoAssign');
    if (S.stage !== 'searching' || S.driver) return;
    var pick = SIM_DRIVERS[Math.floor(Math.random() * SIM_DRIVERS.length)];
    assignDriver(pick, false);
    toast('تم إسناد ' + pick.name + ' لمشوارك');
  }

  function assignDriver(profile, mine) {
    clearTimer('autoAssign');
    clearTimer('incoming');
    S.incomingStarted = false;
    S.stage = 'toPickup';
    S.driver = {
      name: profile.name, initial: profile.initial, car: profile.car,
      color: profile.color, plate: profile.plate, rating: profile.rating, mine: !!mine
    };
    var from = S.driverFrom || randomNear(S.pickup, 600, 1200);
    S.driverPos = from;
    S.idleCars = null;
    render();
    placeDriverMarker(from);
    getRoute(from, S.pickup).then(function (r) {
      S.approachRoute = r;
      fitAll();
      animateToPickup(r);
    });
  }

  function animateToPickup(route) {
    var dur = clamp(route.km * 8000, 8000, 18000);
    moveAlong(route, dur, function (t, remaining, pos, deg) {
      setDriverPos(pos, deg);
      var el = document.getElementById('eta-text');
      if (el) {
        var eta = Math.max(1, Math.round(route.min * (1 - t)));
        el.textContent = t > 0.94 ? 'قرب يوصلك' : 'يوصل بعد ' + minText(eta);
      }
    }, function () {
      if (S.stage !== 'toPickup') return;
      S.stage = 'arrived';
      render();
      setLater('startTrip', startTrip, 5000);
    });
  }

  function startTrip() {
    if (S.stage !== 'arrived' && S.stage !== 'toPickup') return;
    clearTimer('startTrip');
    S.stage = 'onTrip';
    render();
    var route = S.route || fallbackRoute(S.pickup, S.dest);
    var dur = clamp(route.km * 6500, 10000, 24000);
    moveAlong(route, dur, function (t, remaining, pos, deg) {
      setDriverPos(pos, deg);
      var kmEl = document.getElementById('left-km');
      var minEl = document.getElementById('left-min');
      if (kmEl) kmEl.textContent = kmText(remaining);
      if (minEl) minEl.textContent = minText(Math.max(1, (S.request ? S.request.min : route.min) * (1 - t)));
    }, finishTrip);
  }

  function finishTrip() {
    var fare = S.request ? S.request.fare : 0;
    S.stage = 'done';
    S.tripDone = {
      fare: fare,
      km: S.request ? S.request.km : 0,
      min: S.request ? S.request.min : 0,
      from: S.pickup ? S.pickup.name : '',
      to: S.dest ? S.dest.name : ''
    };
    if (S.driver && S.driver.mine) {
      S.earnings.unshift({
        route: (S.pickup ? S.pickup.name : '') + ' ← ' + (S.dest ? S.dest.name : ''),
        fare: fare,
        at: nowLabel()
      });
    }
    S.rating = 0;
    render();
    toast('المشوار خلص، وصلنا بالسلامة');
  }

  function resetTripState() {
    S.tokens.move = (S.tokens.move || 0) + 1;
    clearTimer('startTrip');
    clearTimer('autoAssign');
    clearTimer('incoming');
    clearInterval(S.timers.countdown);
    S.incomingStarted = false;
    S.driverRejected = false;
    if (driverMarker) {
      map.removeLayer(driverMarker);
      driverMarker = null;
      carInner = null;
    }
    S.driver = null;
    S.request = null;
    S.driverPos = null;
    S.idleCars = null;
    S.incomingStarted = false;
  }

  function cancelTrip() {
    resetTripState();
    S.stage = 'idle';
    render();
    fitAll();
    toast('تم إلغاء المشوار');
  }

  function newRide() {
    var lastDest = S.dest;
    resetTripState();
    S.stage = 'idle';
    S.tripDone = null;
    S.rating = 0;
    S.pickup = lastDest;
    S.dest = null;
    S.route = null;
    render();
    if (S.pickup) map.setView([S.pickup.lat, S.pickup.lng], 14, { animate: true });
    else map.setView([CAIRO.lat, CAIRO.lng], 13, { animate: true });
  }

  function acceptRequest() {
    if (S.stage !== 'searching') return;
    clearInterval(S.timers.countdown);
    clearTimer('autoAssign');
    S.incomingStarted = false;
    assignDriver(ME_DRIVER, true);
    toast('قبلت الطلب، اتجه لنقطة الركوب');
  }

  function rejectRequest() {
    clearInterval(S.timers.countdown);
    clearTimer('autoAssign');
    S.incomingStarted = false;
    S.driverRejected = true;
    render();
    toast('رفضت الطلب، بندور على سواق تاني');
    setLater('autoAssign', autoAssign, 2400);
  }

  function toggleOnline() {
    S.driverOnline = !S.driverOnline;
    if (!S.driverOnline) {
      clearTimer('autoAssign');
      clearTimer('incoming');
      clearInterval(S.timers.countdown);
      S.incomingStarted = false;
      if (S.stage === 'searching' && !S.driver) setLater('autoAssign', autoAssign, 4000);
    }
    render();
  }

  function setMode(mode) {
    if (S.mode === mode) return;
    S.mode = mode;
    if (mode === 'driver') {
      clearTimer('autoAssign');
    } else if (S.stage === 'searching' && !S.driver) {
      clearInterval(S.timers.countdown);
      S.incomingStarted = false;
      setLater('autoAssign', autoAssign, 7000);
    }
    render();
    if (mode === 'driver' && S.driverPos) {
      map.panTo([S.driverPos.lat, S.driverPos.lng], { animate: true });
    }
  }

  function maybeStartIncoming() {
    if (S.mode !== 'driver' || S.stage !== 'searching' || !S.driverOnline || S.driverRejected) {
      if (S.mode !== 'driver' || S.stage !== 'searching') {
        clearInterval(S.timers.countdown);
        S.incomingStarted = false;
      }
      return;
    }
    if (S.incomingStarted) return;
    S.incomingStarted = true;
    clearTimer('autoAssign');
    var end = Date.now() + 20000;
    clearInterval(S.timers.countdown);
    S.timers.countdown = setInterval(function () {
      var left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      var el = document.getElementById('cd-text');
      if (el) el.textContent = left + ' ثانية';
      if (left <= 0) {
        clearInterval(S.timers.countdown);
        S.incomingStarted = false;
        toast('الطلب راح لسواق تاني');
        autoAssign();
      }
    }, 250);
  }

  function onSearchInput(value) {
    S.searchQuery = value;
    S.searching = true;
    var box = document.getElementById('suggestions');
    if (box) box.innerHTML = suggestionsHTML();
    clearTimer('search');
    var token = (S.tokens.search || 0) + 1;
    S.tokens.search = token;
    S.timers.search = setTimeout(function () {
      searchPlaces(value).then(function (list) {
        if (S.tokens.search !== token) return;
        S.searching = false;
        S.suggestions = list;
        var box2 = document.getElementById('suggestions');
        if (box2) box2.innerHTML = suggestionsHTML();
        if (S.searchError) {
          S.searchError = false;
          toast('البحث على الإنترنت مش متاح، جرّب الأماكن السريعة أو الخريطة');
        }
      });
    }, 380);
  }

  /* ------------------------------------------------------------------ *
   * Events
   * ------------------------------------------------------------------ */

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var a = el.getAttribute('data-action');
    if (a === 'mode') setMode(el.getAttribute('data-mode'));
    else if (a === 'pick') pickPlace(el.getAttribute('data-target'));
    else if (a === 'quick') quickPlace(el.getAttribute('data-kind'));
    else if (a === 'suggest') chooseSuggestion(parseInt(el.getAttribute('data-i'), 10));
    else if (a === 'closePick') closePick();
    else if (a === 'request') requestRide();
    else if (a === 'cancelRequest' || a === 'cancelTrip') cancelTrip();
    else if (a === 'startTrip') startTrip();
    else if (a === 'newRide') newRide();
    else if (a === 'rate') {
      S.rating = parseInt(el.getAttribute('data-n'), 10);
      render();
      toast('شكراً على التقييم');
    } else if (a === 'call') {
      toast('الاتصال بالسواق مش مفعّل في النسخة التجريبية');
    } else if (a === 'toggleOnline') toggleOnline();
    else if (a === 'accept') acceptRequest();
    else if (a === 'reject') rejectRequest();
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'place-input') onSearchInput(e.target.value);
  });

  window.addEventListener('resize', function () { updateSheetHeight(); });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      map.invalidateSize();
      updateSheetHeight();
    }, 250);
  });

  map.on('click', onMapClick);
  map.setView([CAIRO.lat, CAIRO.lng], 13);

  render();
  setTimeout(function () {
    map.invalidateSize();
    updateSheetHeight();
  }, 400);

})();
