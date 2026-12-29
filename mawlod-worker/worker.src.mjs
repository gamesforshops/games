/* mawlod edit worker — serves edit pages + client additions (photos/voice/firsts) */
const OWNER = 'gamesforshops', REPO = 'games', BRANCH = 'main';
const RAW = 'https://raw.githubusercontent.com/' + OWNER + '/' + REPO + '/' + BRANCH + '/';
const API = 'https://api.github.com/repos/' + OWNER + '/' + REPO;
const SLUGRE = /^[a-z0-9][a-z0-9-]{1,39}$/;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const MAXITEM = 3 * 1024 * 1024;   // decoded bytes per item
const MAXTOTAL = 12 * 1024 * 1024;

const EDIT_HTML = __EDIT_HTML__;

function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, CORS, extra) });
}
function html(s, status = 200) {
  return new Response(s, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
async function sha256hex(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function rid(prefix) {
  const b = crypto.getRandomValues(new Uint8Array(9));
  return prefix + [...b].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 12);
}
function extOf(mime, fallback) {
  const m = String(mime || '').toLowerCase();
  if (m.includes('jpeg') || m.includes('jpg')) return 'jpg';
  if (m.includes('png')) return 'png';
  if (m.includes('webp')) return 'webp';
  if (m.includes('mp4') || m.includes('m4a') || m.includes('aac')) return 'm4a';
  if (m.includes('mpeg') || m.includes('mp3')) return 'mp3';
  if (m.includes('ogg')) return 'ogg';
  if (m.includes('webm')) return 'webm';
  return fallback || 'bin';
}
function mimeOf(ext) {
  return ({ jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', m4a: 'audio/mp4', mp3: 'audio/mpeg', ogg: 'audio/ogg', webm: 'audio/webm' })[ext] || 'application/octet-stream';
}
function b64ToBytes(dataUrl) {
  const i = dataUrl.indexOf(',');
  const meta = dataUrl.slice(0, i);
  const mime = (meta.match(/data:([^;]+)/) || [])[1] || '';
  const bin = atob(dataUrl.slice(i + 1));
  const u = new Uint8Array(bin.length);
  for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
  return { bytes: u, mime };
}
function bytesToB64(bytes) {
  let s = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  return btoa(s);
}

/* ---- page data.json (published by the form) ---- */
async function pageData(slug) {
  const r = await fetch(RAW + 's/' + slug + '/data.json?t=' + Math.floor(Date.now() / 60000), { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) return null;
  try { return await r.json(); } catch (e) { return null; }
}
async function auth(req, slug) {
  if (!SLUGRE.test(slug)) return null;
  const data = await pageData(slug);
  if (!data || !data.keyHash) return null;
  const k = new URL(req.url).searchParams.get('k') || '';
  if (k.length < 16) return null;
  const h = await sha256hex(k);
  if (h !== String(data.keyHash)) return null;
  return data;
}

/* ---- stored state ---- */
async function getState(env, slug) {
  const raw = await env.MAWLOD.get('add:' + slug);
  if (!raw) return { photos: [], main: null, voice: null, firsts: {}, updated: null };
  try { return JSON.parse(raw); } catch (e) { return { photos: [], main: null, voice: null, firsts: {}, updated: null }; }
}
function mediaUrl(origin, slug, item) { return origin + '/m/' + slug + '/' + item.name; }
function fileName(kind, id, ext) { return kind + '-' + id + '.' + ext; }
function publicJson(origin, slug, st) {
  return {
    v: 1,
    updated: st.updated || null,
    main: st.main ? { src: mediaUrl(origin, slug, st.main), file: st.main.name } : null,
    photos: (st.photos || []).map(p => ({ src: mediaUrl(origin, slug, p), file: p.name })),
    voice: st.voice ? { src: mediaUrl(origin, slug, st.voice), file: st.voice.name, mime: st.voice.mime } : null,
    firsts: st.firsts || {}
  };
}
async function getLog(env, slug) {
  const raw = await env.MAWLOD.get('log:' + slug);
  if (!raw) return [];
  try { return JSON.parse(raw); } catch (e) { return []; }
}
async function addLog(env, slug, entry) {
  const log = await getLog(env, slug);
  log.unshift(entry);
  await env.MAWLOD.put('log:' + slug, JSON.stringify(log.slice(0, 60)));
}

/* ---- github mirror commit ---- */
async function ghCommit(env, files, message) {
  const h = { 'Authorization': 'Bearer ' + env.GH_TOKEN, 'Accept': 'application/vnd.github+json', 'User-Agent': 'mawlod-edit-worker' };
  const ref = await (await fetch(API + '/git/ref/heads/' + BRANCH, { headers: h })).json();
  if (!ref || !ref.object) throw new Error('no ref');
  const headSha = ref.object.sha;
  const commit = await (await fetch(API + '/git/commits/' + headSha, { headers: h })).json();
  const tree = [];
  for (const f of files) {
    const body = { content: f.b64, encoding: 'base64' };
    const blob = await (await fetch(API + '/git/blobs', { method: 'POST', headers: h, body: JSON.stringify(body) })).json();
    if (!blob.sha) throw new Error('blob failed');
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const nt = await (await fetch(API + '/git/trees', { method: 'POST', headers: h, body: JSON.stringify({ base_tree: commit.tree.sha, tree }) })).json();
  const nc = await (await fetch(API + '/git/commits', { method: 'POST', headers: h, body: JSON.stringify({ message, parents: [headSha], tree: nt.sha }) })).json();
  if (!nc.sha) throw new Error('commit failed');
  await fetch(API + '/git/refs/heads/' + BRANCH, { method: 'PATCH', headers: h, body: JSON.stringify({ sha: nc.sha }) });
  return nc.sha;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const origin = url.origin;
    const p = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    if (p === '/' || p === '') {
      return html('<!doctype html><meta charset="utf-8"><title>mawlod</title><p style="font-family:sans-serif;padding:24px">خدمة تعديل صفحات المولود شغالة ✓</p>');
    }

    /* edit page */
    let m = p.match(/^\/e\/([a-z0-9-]+)\/?$/);
    if (m && req.method === 'GET') {
      const slug = m[1];
      const data = await auth(req, slug);
      if (!data) return html('<!doctype html><meta charset="utf-8"><title>اللينك مش شغال</title><body style="font-family:system-ui;direction:rtl;padding:40px;text-align:center;background:#F6F2E9;color:#15453A"><h2>اللينك ده مش شغال</h2><p>اتأكد من اللينك اللي وصلك، أو اطلب واحد جديد من صاحب الصفحة.</p></body>', 404);
      const k = url.searchParams.get('k');
      const base = { name: data.name || '', birth: data.birth || '', from: data.from || '', slug };
      const out = EDIT_HTML
        .replace(/__SLUG__/g, slug)
        .replace(/__KEY__/g, encodeURIComponent(k))
        .replace(/__NAME__/g, String(base.name).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])))
        .replace(/__BIRTH__/g, String(base.birth))
        .replace(/__FROM__/g, String(base.from).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])));
      return html(out);
    }

    /* state for the edit page */
    m = p.match(/^\/api\/([a-z0-9-]+)\/state$/);
    if (m && req.method === 'GET') {
      const slug = m[1];
      const data = await auth(req, slug);
      if (!data) return json({ error: 'bad key' }, 403);
      const st = await getState(env, slug);
      return json({ ok: true, base: { name: data.name, birth: data.birth, from: data.from, slug }, state: publicJson(origin, slug, st), log: await getLog(env, slug), page: 'https://' + OWNER + '.github.io/' + REPO + '/s/' + slug + '/' });
    }

    /* save */
    m = p.match(/^\/api\/([a-z0-9-]+)\/save$/);
    if (m && req.method === 'POST') {
      const slug = m[1];
      const data = await auth(req, slug);
      if (!data) return json({ error: 'bad key' }, 403);
      let body;
      try { body = await req.json(); } catch (e) { return json({ error: 'bad body' }, 400); }

      const old = await getState(env, slug);
      const oldById = {};
      (old.photos || []).forEach(x => oldById[x.id] = x);
      if (old.main) oldById[old.main.id] = old.main;
      if (old.voice) oldById[old.voice.id] = old.voice;

      const files = [];
      const keep = new Set();
      const st = { photos: [], main: null, voice: null, firsts: {}, updated: new Date().toISOString() };
      let total = 0;
      const newItems = [];

      async function take(kind, item) {
        if (!item) return null;
        if (item.id) {
          const ex = oldById[item.id];
          if (!ex) return null;
          keep.add(ex.id);
          return ex;
        }
        if (!item.data || typeof item.data !== 'string') return null;
        const { bytes, mime } = b64ToBytes(item.data);
        if (!bytes.length || bytes.length > MAXITEM) throw new Error('file too big');
        total += bytes.length;
        if (total > MAXTOTAL) throw new Error('too big');
        const id = rid('p');
        const ext = extOf(mime, kind === 'voice' ? 'm4a' : 'jpg');
        const it = { id, ext, mime: mime || mimeOf(ext), name: fileName(kind, id, ext) };
        await env.MAWLOD.put('m:' + slug + ':' + id, bytes);
        files.push({ path: 's/' + slug + '/' + it.name, b64: bytesToB64(bytes) });
        newItems.push(it);
        return it;
      }

      try {
        st.main = await take('main', body.main);
        for (const ph of (body.photos || []).slice(0, 14)) {
          const it = await take('add', ph);
          if (it) st.photos.push(it);
        }
        st.voice = await take('voice', body.voice);
      } catch (e) {
        return json({ error: String(e.message || e) }, 400);
      }

      const firsts = {};
      for (const key of ['f1', 'f2', 'f3', 'f4', 'f5']) {
        const v = body.firsts && body.firsts[key];
        if (v && /^\d{4}-\d{2}-\d{2}$/.test(v)) firsts[key] = v;
      }
      st.firsts = firsts;

      await env.MAWLOD.put('add:' + slug, JSON.stringify(st));

      /* delete dropped media */
      for (const id of Object.keys(oldById)) if (!keep.has(id)) { try { await env.MAWLOD.delete('m:' + slug + ':' + id); } catch (e) { } }

      const pub = publicJson(origin, slug, st);
      const mirror = files.concat([{ path: 's/' + slug + '/live.json', b64: bytesToB64(new TextEncoder().encode(JSON.stringify(Object.assign({}, pub, { worker: origin }), null, 1))) }]);
      let committed = false;
      if (env.GH_TOKEN) {
        try {
          ctx.waitUntil(ghCommit(env, mirror, 'تعديل صفحة مولود: ' + slug).then(() => { }).catch(() => { }));
          committed = true;
        } catch (e) { }
      }

      const ip = req.headers.get('CF-Connecting-IP') || '';
      await addLog(env, slug, { t: st.updated, ip, photos: st.photos.length, voice: !!st.voice, main: !!st.main, firsts: Object.keys(firsts).length });
      return json({ ok: true, state: pub, committed });
    }

    /* public data */
    m = p.match(/^\/d\/([a-z0-9-]+)\.json$/);
    if (m && req.method === 'GET') {
      const slug = m[1];
      if (!SLUGRE.test(slug)) return json({ error: 'bad slug' }, 400);
      const st = await getState(env, slug);
      return json(publicJson(origin, slug, st), 200, { 'Cache-Control': 'no-store' });
    }

    /* media */
    m = p.match(/^\/m\/([a-z0-9-]+)\/([a-z0-9-]{3,40}\.(jpg|png|webp|m4a|mp3|ogg|webm))$/);
    if (m && req.method === 'GET') {
      const slug = m[1], name = m[2], ext = m[3];
      const id = name.replace(/^[a-z]+-/, '').replace(/\.[a-z0-9]+$/, '');
      const v = await env.MAWLOD.get('m:' + slug + ':' + id, 'arrayBuffer');
      if (!v) return new Response('not found', { status: 404, headers: CORS });
      return new Response(v, { headers: Object.assign({ 'Content-Type': mimeOf(ext), 'Cache-Control': 'public, max-age=31536000, immutable' }, CORS) });
    }

    return json({ error: 'not found' }, 404);
  }
};
