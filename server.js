// Yankı — X ile giriş yapılan canlı sesli sohbet (Spaces tarzı) platformu
import express from 'express';
import session from 'express-session';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

// ---------------------------------------------------------------- Ayarlar
const PORT = Number(process.env.PORT || 3000);
// Render, sitenin adresini RENDER_EXTERNAL_URL ile verir.
const BASE_URL = (process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || `http://127.0.0.1:${PORT}`).replace(/\/$/, '');
const X_CLIENT_ID = process.env.X_CLIENT_ID || '';
const X_CLIENT_SECRET = process.env.X_CLIENT_SECRET || '';
const X_CONSUMER_KEY = process.env.X_CONSUMER_KEY || '';
const X_CONSUMER_SECRET = process.env.X_CONSUMER_SECRET || '';
// OAuth 2.0 (Client ID) tanımlıysa o kullanılır; X yeni uygulamalarda OAuth 1.0a'yı kabul etmiyor.
const X_OAUTH1 = Boolean(X_CONSUMER_KEY && X_CONSUMER_SECRET) && !X_CLIENT_ID;
const X_ENABLED = Boolean(X_CLIENT_ID) || X_OAUTH1;
const DEMO_LOGIN = process.env.DEMO_LOGIN ? process.env.DEMO_LOGIN === 'true' : !X_ENABLED;
const ADMIN_USERNAMES = (process.env.ADMIN_USERNAMES || 'admin')
  .split(',').map(s => s.trim().replace(/^@/, '').toLowerCase()).filter(Boolean);
const DEMO_ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || '';
const SESSION_SECRET =process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const HOST_GRACE_MS = 60_000;
const EMPTY_SPACE_MS = 120_000;
const MAX_COHOSTS = 2;
const REACTIONS = ['💯', '😂', '❤️', '👍', '👋', '🙌', '🔥', '😮', '😢', '👏'];

const ICE_SERVERS = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
if (process.env.TURN_URL) {
  ICE_SERVERS.push({
    urls: process.env.TURN_URL,
    username: process.env.TURN_USERNAME || '',
    credential: process.env.TURN_CREDENTIAL || '',
  });
}

// ---------------------------------------------------------------- Veritabanı
const db = new DatabaseSync(path.join(__dirname, 'data.db'));
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  username TEXT NOT NULL,
  name TEXT,
  avatar TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  role TEXT NOT NULL DEFAULT 'user',
  banned INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER,
  last_seen INTEGER,
  UNIQUE(provider, provider_id)
);
CREATE TABLE IF NOT EXISTS spaces (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  host_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'live',
  created_at INTEGER,
  started_at INTEGER,
  ended_at INTEGER,
  scheduled_for INTEGER,
  peak_listeners INTEGER NOT NULL DEFAULT 0,
  total_joins INTEGER NOT NULL DEFAULT 0,
  ended_by TEXT
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER, actor_id INTEGER, action TEXT, target TEXT
);
`);

const now = () => Date.now();
// Sunucu yeniden başladığında canlı odalar bellekten silinir; kayıtları kapat.
db.prepare("UPDATE spaces SET status='ended', ended_at=?, ended_by='restart' WHERE status='live'").run(now());

const SETTINGS_DEFAULTS = {
  announcement: '',
  allow_create: 'all',      // all | admins
  max_speakers: '13',       // ev sahibi + ortak sahipler + konuşmacılar
  comments_enabled: '1',
};
function allSettings() {
  const o = { ...SETTINGS_DEFAULTS };
  for (const r of db.prepare('SELECT key, value FROM settings').all()) o[r.key] = r.value;
  return o;
}
const getSetting = k => allSettings()[k];
function setSetting(k, v) {
  db.prepare('INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(k, String(v));
}
function audit(actorId, action, target) {
  db.prepare('INSERT INTO audit(at, actor_id, action, target) VALUES(?, ?, ?, ?)').run(now(), actorId, action, String(target ?? ''));
}

const getUser = id => db.prepare('SELECT * FROM users WHERE id = ?').get(id);
const getSpace = id => db.prepare('SELECT * FROM spaces WHERE id = ?').get(String(id));
function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id, username: u.username, name: u.name || u.username,
    avatar: u.avatar || null, verified: Boolean(u.verified), isAdmin: u.role === 'admin',
    fromX: u.provider === 'x',
  };
}
function upsertUser(provider, providerId, username, name, avatar, verified, demoAdmin = false) {
  // Demo girişte kimlik doğrulaması yoktur: adminlik yalnızca DEMO_ADMIN_PASSWORD ile verilir, her girişte yeniden belirlenir.
  const isDemo = provider === 'demo';
  const isAdmin = isDemo ? demoAdmin : ADMIN_USERNAMES.includes(username.toLowerCase());
  const ex = db.prepare('SELECT * FROM users WHERE provider = ? AND provider_id = ?').get(provider, providerId);
  if (ex && isDemo) {
    db.prepare('UPDATE users SET name = ?, last_seen = ?, role = ? WHERE id = ?').run(name ?? null, now(), isAdmin ? 'admin' : 'user', ex.id);
    return getUser(ex.id);
  }
  if (ex) {
    db.prepare(`UPDATE users SET username = ?, name = ?, avatar = COALESCE(?, avatar), verified = ?, last_seen = ?,
                role = CASE WHEN ? = 1 THEN 'admin' ELSE role END WHERE id = ?`)
      .run(username, name ?? null, avatar ?? null, verified ? 1 : 0, now(), isAdmin ? 1 : 0, ex.id);
    return getUser(ex.id);
  }
  const r = db.prepare(`INSERT INTO users(provider, provider_id, username, name, avatar, verified, role, created_at, last_seen)
                        VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(provider, providerId, username, name ?? null, avatar ?? null, verified ? 1 : 0, isAdmin ? 'admin' : 'user', now(), now());
  return getUser(Number(r.lastInsertRowid));
}
const newId = (n = 11) => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  return Array.from(crypto.randomBytes(n), b => abc[b % abc.length]).join('');
};
const b64url = buf => buf.toString('base64url');
const safeNext = n => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') ? n : '/');

// ---------------------------------------------------------------- Uygulama
const app = express();
app.set('trust proxy', 1);
const sessionMiddleware = session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: BASE_URL.startsWith('https'), maxAge: 30 * 864e5 },
});
app.use(express.json({ limit: '100kb' }));
app.use(sessionMiddleware);
app.use((req, _res, next) => {
  const u = req.session.userId ? getUser(req.session.userId) : null;
  req.user = u && !u.banned ? u : null;
  next();
});
const requireUser = (req, res, next) => (req.user ? next() : res.status(401).json({ error: 'Giriş yapmalısın.' }));
const requireAdmin = (req, res, next) => (req.user?.role === 'admin' ? next() : res.status(403).json({ error: 'Bu işlem için admin yetkisi gerekli.' }));

// ---- Giriş: X OAuth 1.0a (Consumer Key / Secret)
const pct = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
function oauth1Header(method, url, extra = {}, token = '', tokenSecret = '', query = {}) {
  const o = {
    oauth_consumer_key: X_CONSUMER_KEY,
    oauth_nonce: crypto.randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: Math.floor(now() / 1000).toString(),
    oauth_version: '1.0',
    ...(token ? { oauth_token: token } : {}),
    ...extra,
  };
  const all = { ...o, ...query };
  const paramStr = Object.keys(all).sort().map(k => `${pct(k)}=${pct(all[k])}`).join('&');
  const base = [method.toUpperCase(), pct(url), pct(paramStr)].join('&');
  o.oauth_signature = crypto.createHmac('sha1', `${pct(X_CONSUMER_SECRET)}&${pct(tokenSecret)}`).update(base).digest('base64');
  return 'OAuth ' + Object.keys(o).sort().map(k => `${pct(k)}="${pct(o[k])}"`).join(', ');
}

async function oauth1Start(req, res) {
  const url = 'https://api.x.com/oauth/request_token';
  const callback = `${BASE_URL}/auth/x/callback`;
  const r = await fetch(url, { method: 'POST', headers: { Authorization: oauth1Header('POST', url, { oauth_callback: callback }) } });
  const text = await r.text();
  const p = new URLSearchParams(text);
  if (!r.ok || !p.get('oauth_token')) throw new Error('request_token: ' + text);
  req.session.oauth1 = { token: p.get('oauth_token'), secret: p.get('oauth_token_secret'), next: safeNext(req.query.next) };
  req.session.save(() => res.redirect(`https://api.x.com/oauth/authenticate?oauth_token=${pct(p.get('oauth_token'))}`));
}

async function oauth1Callback(req, res) {
  const o = req.session.oauth1;
  delete req.session.oauth1;
  if (req.query.denied) return res.redirect('/?err=oauth_denied');
  if (!o || req.query.oauth_token !== o.token || !req.query.oauth_verifier) return res.redirect('/?err=oauth_state');
  const atUrl = 'https://api.x.com/oauth/access_token';
  const r = await fetch(atUrl, {
    method: 'POST',
    headers: { Authorization: oauth1Header('POST', atUrl, { oauth_verifier: String(req.query.oauth_verifier) }, o.token, o.secret) },
  });
  const text = await r.text();
  const p = new URLSearchParams(text);
  if (!r.ok || !p.get('oauth_token')) throw new Error('access_token: ' + text);
  const tok = p.get('oauth_token'), sec = p.get('oauth_token_secret');
  const meUrl = 'https://api.x.com/2/users/me';
  const q = { 'user.fields': 'profile_image_url,verified,name,username' };
  const meRes = await fetch(`${meUrl}?${new URLSearchParams(q)}`, { headers: { Authorization: oauth1Header('GET', meUrl, {}, tok, sec, q) } });
  const me = await meRes.json().catch(() => ({}));
  let d = me.data;
  if (!meRes.ok || !d) {
    // API planı /2/users/me'ye izin vermiyorsa: access_token yanıtındaki bilgilerle devam et
    console.warn('[X OAuth1] users/me başarısız, temel bilgiler kullanılıyor:', JSON.stringify(me).slice(0, 300));
    d = { id: p.get('user_id'), username: p.get('screen_name'), name: p.get('screen_name') };
  }
  const user = upsertUser('x', d.id, d.username, d.name, d.profile_image_url?.replace('_normal', '_400x400'), d.verified);
  if (user.banned) return res.redirect('/?err=banned');
  req.session.regenerate(err => {
    if (err) return res.redirect('/?err=oauth_failed');
    req.session.userId = user.id;
    req.session.save(() => res.redirect(o.next || '/'));
  });
}

// ---- Giriş: X OAuth 2.0 (PKCE)
app.get('/auth/x', async (req, res) => {
  if (!X_ENABLED) return res.redirect('/?err=x_disabled');
  if (X_OAUTH1) {
    try { return await oauth1Start(req, res); } catch (e) { console.error('[X OAuth1]', e.message); return res.redirect('/?err=oauth_failed'); }
  }
  const verifier = b64url(crypto.randomBytes(32));
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
  const state = b64url(crypto.randomBytes(16));
  req.session.oauth = { verifier, state, next: safeNext(req.query.next) };
  const p = new URLSearchParams({
    response_type: 'code',
    client_id: X_CLIENT_ID,
    redirect_uri: `${BASE_URL}/auth/x/callback`,
    scope: 'users.read tweet.read',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });
  req.session.save(() => res.redirect(`https://x.com/i/oauth2/authorize?${p}`));
});

app.get('/auth/x/callback', async (req, res) => {
  if (X_OAUTH1 && (req.query.oauth_token || req.query.denied)) {
    try { return await oauth1Callback(req, res); } catch (e) { console.error('[X OAuth1]', e.message); return res.redirect('/?err=oauth_failed'); }
  }
  const o = req.session.oauth;
  delete req.session.oauth;
  if (req.query.error) return res.redirect('/?err=oauth_denied');
  if (!o || req.query.state !== o.state || !req.query.code) return res.redirect('/?err=oauth_state');
  try {
    const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
    if (X_CLIENT_SECRET) headers.Authorization = 'Basic ' + Buffer.from(`${X_CLIENT_ID}:${X_CLIENT_SECRET}`).toString('base64');
    const tokRes = await fetch('https://api.x.com/2/oauth2/token', {
      method: 'POST', headers,
      body: new URLSearchParams({
        grant_type: 'authorization_code', code: String(req.query.code),
        redirect_uri: `${BASE_URL}/auth/x/callback`, code_verifier: o.verifier, client_id: X_CLIENT_ID,
      }),
    });
    const tok = await tokRes.json();
    if (!tokRes.ok) throw new Error('token: ' + JSON.stringify(tok));
    const meRes = await fetch('https://api.x.com/2/users/me?user.fields=profile_image_url,verified,name,username', {
      headers: { Authorization: `Bearer ${tok.access_token}` },
    });
    const me = await meRes.json();
    if (!meRes.ok || !me.data) throw new Error('users/me: ' + JSON.stringify(me));
    const d = me.data;
    const user = upsertUser('x', d.id, d.username, d.name, d.profile_image_url?.replace('_normal', '_400x400'), d.verified);
    if (user.banned) return res.redirect('/?err=banned');
    req.session.regenerate(err => {
      if (err) return res.redirect('/?err=oauth_failed');
      req.session.userId = user.id;
      req.session.save(() => res.redirect(o.next || '/'));
    });
  } catch (e) {
    console.error('[X OAuth]', e.message);
    res.redirect('/?err=oauth_failed');
  }
});

// ---- Demo giriş (yalnızca test için)
app.post('/auth/demo', (req, res) => {
  if (!DEMO_LOGIN) return res.status(403).json({ error: 'Demo giriş kapalı.' });
  const username = String(req.body?.username || '').trim().replace(/^@/, '');
  if (!/^[A-Za-z0-9_]{2,15}$/.test(username)) return res.status(400).json({ error: 'Kullanıcı adı 2-15 karakter olmalı (harf, rakam, _).' });
  const name = String(req.body?.name || '').trim().slice(0, 50) || username;
  const pw = String(req.body?.adminPassword || '');
  let demoAdmin = false;
  if (pw) {
    const ok = DEMO_ADMIN_PASSWORD && pw.length === DEMO_ADMIN_PASSWORD.length
      && crypto.timingSafeEqual(Buffer.from(pw), Buffer.from(DEMO_ADMIN_PASSWORD));
    if (!ok) return res.status(403).json({ error: 'Admin şifresi yanlış.' });
    demoAdmin = true;
  }
  const user = upsertUser('demo', username.toLowerCase(), username, name, null, false, demoAdmin);
  if (user.banned) return res.status(403).json({ error: 'Bu hesap yasaklandı.' });
  req.session.regenerate(() => {
    req.session.userId = user.id;
    req.session.save(() => res.json({ ok: true }));
  });
});

app.post('/auth/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));

// ---- Genel API
app.get('/api/config', (req, res) => {
  const s = allSettings();
  res.json({
    siteName: 'Yankı', xEnabled: X_ENABLED, demoLogin: DEMO_LOGIN,
    announcement: s.announcement, allowCreate: s.allow_create,
    commentsEnabled: s.comments_enabled === '1', maxSpeakers: Number(s.max_speakers),
    reactions: REACTIONS, iceServers: ICE_SERVERS,
  });
});
app.get('/api/me', (req, res) => res.json({ user: req.user ? publicUser(req.user) : null }));

function spaceSummary(s, withMembers = false) {
  const room = rooms.get(s.id);
  const members = room ? [...room.members.values()] : [];
  const out = {
    id: s.id, title: s.title, status: s.status,
    host: publicUser(getUser(s.host_id)),
    createdAt: s.created_at, startedAt: s.started_at, endedAt: s.ended_at, scheduledFor: s.scheduled_for,
    listenerCount: members.length,
    speakers: members.filter(m => m.role !== 'listener').slice(0, 5).map(m => m.user),
    peakListeners: s.peak_listeners, totalJoins: s.total_joins, endedBy: s.ended_by,
  };
  if (withMembers) out.members = members.map(memberView);
  return out;
}

app.get('/api/spaces', requireUser, (_req, res) => {
  const live = db.prepare("SELECT * FROM spaces WHERE status = 'live' ORDER BY started_at DESC").all().map(s => spaceSummary(s));
  live.sort((a, b) => b.listenerCount - a.listenerCount);
  const scheduled = db.prepare("SELECT * FROM spaces WHERE status = 'scheduled' ORDER BY scheduled_for ASC LIMIT 30").all().map(s => spaceSummary(s));
  res.json({ live, scheduled });
});

app.get('/api/spaces/:id', requireUser, (req, res) => {
  const s = getSpace(req.params.id);
  if (!s) return res.status(404).json({ error: 'Space bulunamadı.' });
  res.json({ space: spaceSummary(s) });
});

app.post('/api/spaces', requireUser, (req, res) => {
  if (getSetting('allow_create') === 'admins' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Şu anda yalnızca adminler Space başlatabilir.' });
  }
  const title = String(req.body?.title || '').trim().replace(/\s+/g, ' ').slice(0, 70);
  if (title.length < 3) return res.status(400).json({ error: 'Başlık en az 3 karakter olmalı.' });
  const scheduledFor = req.body?.scheduledFor ? Number(new Date(req.body.scheduledFor)) : null;
  if (scheduledFor !== null && (!Number.isFinite(scheduledFor) || scheduledFor < now() - 60_000)) {
    return res.status(400).json({ error: 'Geçerli, ileri bir tarih seç.' });
  }
  if (!scheduledFor) {
    const live = db.prepare("SELECT id FROM spaces WHERE host_id = ? AND status = 'live'").get(req.user.id);
    if (live) return res.status(409).json({ error: 'Zaten canlı bir Space’in var.', id: live.id });
  }
  const id = newId();
  db.prepare('INSERT INTO spaces(id, title, host_id, status, created_at, started_at, scheduled_for) VALUES(?, ?, ?, ?, ?, ?, ?)')
    .run(id, title, req.user.id, scheduledFor ? 'scheduled' : 'live', now(), scheduledFor ? null : now(), scheduledFor);
  res.json({ id });
});

app.post('/api/spaces/:id/start', requireUser, (req, res) => {
  const s = getSpace(req.params.id);
  if (!s || s.status !== 'scheduled') return res.status(404).json({ error: 'Planlanmış Space bulunamadı.' });
  if (s.host_id !== req.user.id) return res.status(403).json({ error: 'Yalnızca ev sahibi başlatabilir.' });
  const live = db.prepare("SELECT id FROM spaces WHERE host_id = ? AND status = 'live'").get(req.user.id);
  if (live) return res.status(409).json({ error: 'Zaten canlı bir Space’in var.', id: live.id });
  db.prepare("UPDATE spaces SET status = 'live', started_at = ? WHERE id = ?").run(now(), s.id);
  res.json({ id: s.id });
});

app.delete('/api/spaces/:id', requireUser, (req, res) => {
  const s = getSpace(req.params.id);
  if (!s || s.status !== 'scheduled') return res.status(404).json({ error: 'Planlanmış Space bulunamadı.' });
  if (s.host_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'Yetkisiz.' });
  endSpace(s.id, 'cancelled');
  res.json({ ok: true });
});

// ---- Admin API
const dayStart = back => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() - back * 864e5; };
const count = (sql, ...a) => db.prepare(sql).get(...a).n;

app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  let listeningNow = 0;
  for (const r of rooms.values()) listeningNow += r.members.size;
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const a = dayStart(i), b = a + 864e5;
    days.push({
      date: a,
      spaces: count('SELECT COUNT(*) n FROM spaces WHERE created_at >= ? AND created_at < ?', a, b),
      users: count('SELECT COUNT(*) n FROM users WHERE created_at >= ? AND created_at < ?', a, b),
    });
  }
  res.json({
    users: count('SELECT COUNT(*) n FROM users'),
    banned: count('SELECT COUNT(*) n FROM users WHERE banned = 1'),
    admins: count("SELECT COUNT(*) n FROM users WHERE role = 'admin'"),
    newUsersToday: count('SELECT COUNT(*) n FROM users WHERE created_at >= ?', dayStart(0)),
    liveSpaces: count("SELECT COUNT(*) n FROM spaces WHERE status = 'live'"),
    scheduledSpaces: count("SELECT COUNT(*) n FROM spaces WHERE status = 'scheduled'"),
    totalSpaces: count('SELECT COUNT(*) n FROM spaces'),
    spacesToday: count('SELECT COUNT(*) n FROM spaces WHERE created_at >= ?', dayStart(0)),
    onlineSockets: io.engine.clientsCount,
    listeningNow, days,
  });
});

app.get('/api/admin/users', requireAdmin, (req, res) => {
  const q = `%${String(req.query.q || '').trim().replace(/^@/, '')}%`;
  const filter = req.query.filter;
  let where = '(username LIKE ? OR name LIKE ?)';
  if (filter === 'banned') where += ' AND banned = 1';
  if (filter === 'admin') where += " AND role = 'admin'";
  const rows = db.prepare(`SELECT * FROM users WHERE ${where} ORDER BY last_seen DESC LIMIT 200`).all(q, q);
  const inRoom = new Map();
  for (const r of rooms.values()) for (const [uid, m] of r.members) inRoom.set(uid, { spaceId: r.id, role: m.role });
  res.json({
    users: rows.map(u => ({
      ...publicUser(u), provider: u.provider, role: u.role, banned: Boolean(u.banned),
      createdAt: u.created_at, lastSeen: u.last_seen, live: inRoom.get(u.id) || null,
      spacesHosted: count('SELECT COUNT(*) n FROM spaces WHERE host_id = ?', u.id),
    })),
  });
});

app.post('/api/admin/users/:id', requireAdmin, (req, res) => {
  const u = getUser(Number(req.params.id));
  if (!u) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  if (u.id === req.user.id) return res.status(400).json({ error: 'Kendi hesabında bu işlemi yapamazsın.' });
  const { banned, role } = req.body || {};
  if (typeof banned === 'boolean') {
    db.prepare('UPDATE users SET banned = ? WHERE id = ?').run(banned ? 1 : 0, u.id);
    audit(req.user.id, banned ? 'ban' : 'unban', `@${u.username}`);
    if (banned) {
      for (const s of io.sockets.sockets.values()) {
        if (s.data.userId === u.id) { s.emit('kicked', { reason: 'Hesabın yasaklandı.' }); s.disconnect(true); }
      }
      // Ev sahibi olduğu canlı/planlı Space'leri kapat
      for (const s of db.prepare("SELECT id FROM spaces WHERE host_id = ? AND status IN ('live','scheduled')").all(u.id)) endSpace(s.id, 'admin');
    }
  }
  if (role === 'admin' && u.provider === 'demo') {
    return res.status(400).json({ error: 'Demo hesaplar admin yapılamaz (kimlik doğrulaması yok, herkes bu adla girebilir).' });
  }
  if (role === 'admin' || role === 'user') {
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, u.id);
    audit(req.user.id, role === 'admin' ? 'make_admin' : 'remove_admin', `@${u.username}`);
  }
  res.json({ ok: true });
});

app.get('/api/admin/spaces', requireAdmin, (req, res) => {
  const status = ['live', 'scheduled', 'ended'].includes(req.query.status) ? req.query.status : null;
  const q = `%${String(req.query.q || '').trim()}%`;
  const rows = status
    ? db.prepare('SELECT * FROM spaces WHERE status = ? AND title LIKE ? ORDER BY created_at DESC LIMIT 200').all(status, q)
    : db.prepare('SELECT * FROM spaces WHERE title LIKE ? ORDER BY created_at DESC LIMIT 200').all(q);
  res.json({ spaces: rows.map(s => spaceSummary(s, true)) });
});

app.post('/api/admin/spaces/:id/end', requireAdmin, (req, res) => {
  const s = getSpace(req.params.id);
  if (!s || s.status === 'ended') return res.status(404).json({ error: 'Aktif Space bulunamadı.' });
  endSpace(s.id, 'admin');
  audit(req.user.id, 'end_space', `${s.title} (${s.id})`);
  res.json({ ok: true });
});

app.post('/api/admin/spaces/:id/kick', requireAdmin, (req, res) => {
  const room = rooms.get(req.params.id);
  const uid = Number(req.body?.userId);
  if (!room || !room.members.has(uid)) return res.status(404).json({ error: 'Katılımcı bulunamadı.' });
  const m = room.members.get(uid);
  if (m.role === 'host') return res.status(400).json({ error: 'Ev sahibini çıkarmak yerine Space’i sonlandır.' });
  kickFromRoom(room, uid, 'Bir admin seni bu Space’ten çıkardı.');
  audit(req.user.id, 'kick', `@${m.user.username} — ${room.id}`);
  res.json({ ok: true });
});

app.delete('/api/admin/spaces/:id', requireAdmin, (req, res) => {
  const s = getSpace(req.params.id);
  if (!s) return res.status(404).json({ error: 'Space bulunamadı.' });
  if (s.status !== 'ended') endSpace(s.id, 'admin');
  db.prepare('DELETE FROM spaces WHERE id = ?').run(s.id);
  audit(req.user.id, 'delete_space', `${s.title} (${s.id})`);
  res.json({ ok: true });
});

app.get('/api/admin/settings', requireAdmin, (_req, res) => res.json({ settings: allSettings() }));
app.post('/api/admin/settings', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (typeof b.announcement === 'string') setSetting('announcement', b.announcement.trim().slice(0, 280));
  if (['all', 'admins'].includes(b.allow_create)) setSetting('allow_create', b.allow_create);
  if (b.max_speakers !== undefined) {
    const n = Math.max(2, Math.min(50, Number(b.max_speakers) || 13));
    setSetting('max_speakers', n);
  }
  if (b.comments_enabled !== undefined) setSetting('comments_enabled', b.comments_enabled ? '1' : '0');
  audit(req.user.id, 'settings', JSON.stringify(b).slice(0, 300));
  io.emit('config', { announcement: getSetting('announcement'), commentsEnabled: getSetting('comments_enabled') === '1' });
  res.json({ settings: allSettings() });
});

app.get('/api/admin/audit', requireAdmin, (_req, res) => {
  const rows = db.prepare(`SELECT a.*, u.username FROM audit a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT 200`).all();
  res.json({ entries: rows });
});

// ---- Sayfalar
app.get('/admin', (req, res) => {
  if (req.user?.role !== 'admin') return res.redirect('/');
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});
app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html' }));
app.get('/s/:id', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// ---------------------------------------------------------------- Canlı odalar (Socket.IO)
const server = createServer(app);
const io = new Server(server);
io.engine.use(sessionMiddleware);

/** rooms: spaceId -> { id, hostId, members: Map<userId, member>, invites:Set, kicked:Set, comments:[], hostTimer } */
const rooms = new Map();
const ROLE_ORDER = { host: 0, cohost: 1, speaker: 2, listener: 3 };

function memberView(m) {
  return { ...m.user, role: m.role, muted: m.muted, hand: m.hand, joinedAt: m.joinedAt };
}
function broadcast(room) {
  const members = [...room.members.values()].map(memberView)
    .sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.joinedAt - b.joinedAt);
  io.to(room.id).emit('state', { id: room.id, members });
}
const stageCount = room => [...room.members.values()].filter(m => m.role !== 'listener').length;
const maxSpeakers = () => Number(getSetting('max_speakers')) || 13;

function endSpace(id, by) {
  const room = rooms.get(id);
  if (room) {
    clearTimeout(room.hostTimer);
    io.to(id).emit('ended', { by });
    for (const m of room.members.values()) {
      const s = io.sockets.sockets.get(m.socketId);
      if (s) { s.leave(id); s.data.spaceId = null; }
    }
    rooms.delete(id);
  }
  db.prepare("UPDATE spaces SET status = 'ended', ended_at = ?, ended_by = ? WHERE id = ? AND status != 'ended'").run(now(), by, id);
}

function kickFromRoom(room, uid, reason) {
  const m = room.members.get(uid);
  if (!m) return;
  room.kicked.add(uid);
  room.members.delete(uid);
  const s = io.sockets.sockets.get(m.socketId);
  if (s) { s.emit('kicked', { reason }); s.leave(room.id); s.data.spaceId = null; }
  broadcast(room);
}

function leaveCurrent(socket) {
  const sid = socket.data.spaceId;
  if (!sid) return;
  socket.data.spaceId = null;
  socket.leave(sid);
  const room = rooms.get(sid);
  if (!room) return;
  const uid = socket.data.userId;
  const m = room.members.get(uid);
  if (!m || m.socketId !== socket.id) return;
  room.members.delete(uid);
  room.invites.delete(uid);
  if (m.role === 'host') {
    clearTimeout(room.hostTimer);
    room.hostTimer = setTimeout(() => endSpace(sid, 'host_left'), HOST_GRACE_MS);
    io.to(sid).emit('notice', { text: 'Ev sahibi ayrıldı. 60 saniye içinde dönmezse Space sona erecek.' });
  }
  broadcast(room);
}

// Boş kalan canlı Space'leri kapat
setInterval(() => {
  for (const s of db.prepare("SELECT id, started_at FROM spaces WHERE status = 'live'").all()) {
    const room = rooms.get(s.id);
    if ((!room || room.members.size === 0) && now() - s.started_at > EMPTY_SPACE_MS) endSpace(s.id, 'empty');
  }
}, 30_000);

io.on('connection', socket => {
  const uid = socket.request.session?.userId;
  const u = uid ? getUser(uid) : null;
  if (!u || u.banned) { socket.emit('auth-required'); return socket.disconnect(true); }
  socket.data.userId = u.id;
  socket.data.spaceId = null;
  const last = {};
  const throttle = (key, ms) => { const t = now(); if (last[key] && t - last[key] < ms) return true; last[key] = t; return false; };
  const ack = fn => (typeof fn === 'function' ? fn : () => {});

  function ctx() {
    const room = rooms.get(socket.data.spaceId);
    const me = room?.members.get(socket.data.userId);
    if (!room || !me || me.socketId !== socket.id) return null;
    return { room, me, isMod: me.role === 'host' || me.role === 'cohost' || me.user.isAdmin };
  }

  socket.on('join', ({ spaceId } = {}, cb) => {
    cb = ack(cb);
    const user = getUser(socket.data.userId);
    if (!user || user.banned) return cb({ error: 'Giriş gerekli.' });
    const s = getSpace(spaceId);
    if (!s) return cb({ error: 'Space bulunamadı.' });
    if (s.status !== 'live') return cb({ error: s.status === 'ended' ? 'Bu Space sona erdi.' : 'Bu Space henüz başlamadı.', status: s.status });
    leaveCurrent(socket);
    let room = rooms.get(s.id);
    if (!room) {
      room = { id: s.id, hostId: s.host_id, members: new Map(), invites: new Set(), kicked: new Set(), comments: [], hostTimer: null };
      rooms.set(s.id, room);
    }
    if (room.kicked.has(user.id) && user.role !== 'admin') return cb({ error: 'Bu Space’ten çıkarıldın.' });
    const existing = room.members.get(user.id);
    if (existing && existing.socketId !== socket.id) {
      const old = io.sockets.sockets.get(existing.socketId);
      if (old) { old.emit('kicked', { reason: 'Bu Space’e başka bir sekmeden katıldın.' }); old.leave(room.id); old.data.spaceId = null; }
    }
    const role = existing?.role ?? (user.id === s.host_id ? 'host' : 'listener');
    room.members.set(user.id, {
      user: publicUser(user), role, muted: true, hand: false,
      socketId: socket.id, joinedAt: existing?.joinedAt ?? now(),
    });
    if (role === 'host' && room.hostTimer) { clearTimeout(room.hostTimer); room.hostTimer = null; }
    socket.join(room.id);
    socket.data.spaceId = room.id;
    if (!existing) {
      db.prepare('UPDATE spaces SET total_joins = total_joins + 1, peak_listeners = MAX(peak_listeners, ?) WHERE id = ?').run(room.members.size, room.id);
    }
    db.prepare('UPDATE users SET last_seen = ? WHERE id = ?').run(now(), user.id);
    cb({ ok: true, me: user.id, space: spaceSummary(getSpace(s.id)), comments: room.comments.slice(-50) });
    broadcast(room);
  });

  socket.on('leave', (_p, cb) => { leaveCurrent(socket); ack(cb)({ ok: true }); });

  socket.on('hand', ({ up } = {}) => {
    const c = ctx(); if (!c || c.me.role !== 'listener') return;
    c.me.hand = Boolean(up);
    broadcast(c.room);
  });

  socket.on('mute', ({ muted } = {}) => {
    const c = ctx(); if (!c || c.me.role === 'listener') return;
    c.me.muted = Boolean(muted);
    broadcast(c.room);
  });

  socket.on('step-down', () => {
    const c = ctx(); if (!c || c.me.role === 'listener' || c.me.role === 'host') return;
    c.me.role = 'listener'; c.me.muted = true;
    broadcast(c.room);
  });

  socket.on('accept-invite', (_p, cb) => {
    cb = ack(cb);
    const c = ctx(); if (!c || !c.room.invites.has(c.me.user.id)) return cb({ error: 'Davet geçersiz.' });
    c.room.invites.delete(c.me.user.id);
    if (stageCount(c.room) >= maxSpeakers()) return cb({ error: 'Konuşmacı sınırı doldu.' });
    c.me.role = 'speaker'; c.me.hand = false; c.me.muted = true;
    broadcast(c.room);
    cb({ ok: true });
  });

  socket.on('mod', ({ action, userId } = {}, cb) => {
    cb = ack(cb);
    const c = ctx(); if (!c) return cb({ error: 'Odada değilsin.' });
    const { room, me, isMod } = c;
    const target = room.members.get(Number(userId));
    if (!isMod || !target) return cb({ error: 'Yetkisiz.' });
    if (target.role === 'host') return cb({ error: 'Ev sahibine bu işlem yapılamaz.' });
    const isHostOrAdmin = me.role === 'host' || me.user.isAdmin;
    if (target.role === 'cohost' && !isHostOrAdmin) return cb({ error: 'Ortak sahipleri yalnızca ev sahibi yönetebilir.' });
    const tSock = io.sockets.sockets.get(target.socketId);

    switch (action) {
      case 'approve':
        if (target.role !== 'listener') break;
        if (stageCount(room) >= maxSpeakers()) return cb({ error: `Konuşmacı sınırı (${maxSpeakers()}) doldu.` });
        target.role = 'speaker'; target.hand = false; target.muted = true;
        tSock?.emit('notice', { text: 'Artık konuşmacısın. Konuşmak için mikrofonunu aç.' });
        break;
      case 'decline':
        target.hand = false;
        break;
      case 'invite':
        if (target.role !== 'listener') break;
        if (stageCount(room) >= maxSpeakers()) return cb({ error: `Konuşmacı sınırı (${maxSpeakers()}) doldu.` });
        room.invites.add(target.user.id);
        tSock?.emit('invited', { by: me.user.name });
        return cb({ ok: true, text: 'Davet gönderildi.' });
      case 'demote':
        if (target.role === 'listener') break;
        target.role = 'listener'; target.muted = true;
        tSock?.emit('notice', { text: 'Dinleyicilere alındın.' });
        break;
      case 'mute':
        target.muted = true;
        tSock?.emit('notice', { text: `${me.user.name} mikrofonunu kapattı.` });
        break;
      case 'cohost': {
        if (!isHostOrAdmin) return cb({ error: 'Yalnızca ev sahibi ortak sahip ekleyebilir.' });
        const cohosts = [...room.members.values()].filter(m => m.role === 'cohost').length;
        if (cohosts >= MAX_COHOSTS) return cb({ error: `En fazla ${MAX_COHOSTS} ortak sahip olabilir.` });
        if (target.role === 'listener' && stageCount(room) >= maxSpeakers()) return cb({ error: 'Konuşmacı sınırı doldu.' });
        target.role = 'cohost'; target.hand = false;
        tSock?.emit('notice', { text: 'Ortak sahip yapıldın.' });
        break;
      }
      case 'uncohost':
        if (target.role !== 'cohost') break;
        target.role = 'speaker';
        break;
      case 'kick':
        kickFromRoom(room, target.user.id, `${me.user.name} seni bu Space’ten çıkardı.`);
        return cb({ ok: true });
      default:
        return cb({ error: 'Bilinmeyen işlem.' });
    }
    broadcast(room);
    cb({ ok: true });
  });

  socket.on('end', (_p, cb) => {
    cb = ack(cb);
    const c = ctx(); if (!c) return cb({ error: 'Odada değilsin.' });
    if (c.me.role !== 'host' && !c.me.user.isAdmin) return cb({ error: 'Yalnızca ev sahibi sonlandırabilir.' });
    if (c.me.user.isAdmin && c.me.role !== 'host') audit(c.me.user.id, 'end_space', c.room.id);
    endSpace(c.room.id, c.me.role === 'host' ? 'host' : 'admin');
    cb({ ok: true });
  });

  socket.on('speaking', ({ on } = {}) => {
    const c = ctx(); if (!c || c.me.role === 'listener') return;
    socket.to(c.room.id).volatile.emit('speaking', { id: c.me.user.id, on: Boolean(on) && !c.me.muted });
  });

  socket.on('react', ({ emoji } = {}) => {
    const c = ctx(); if (!c || !REACTIONS.includes(emoji) || throttle('react', 250)) return;
    io.to(c.room.id).emit('react', { id: c.me.user.id, emoji });
  });

  socket.on('comment', ({ text } = {}, cb) => {
    cb = ack(cb);
    const c = ctx(); if (!c) return cb({ error: 'Odada değilsin.' });
    if (getSetting('comments_enabled') !== '1') return cb({ error: 'Yorumlar kapalı.' });
    const t = String(text || '').trim().slice(0, 280);
    if (!t) return cb({ error: 'Boş yorum.' });
    if (throttle('comment', 1500)) return cb({ error: 'Biraz yavaş :)' });
    const msg = { id: newId(8), at: now(), text: t, user: c.me.user };
    c.room.comments.push(msg);
    if (c.room.comments.length > 200) c.room.comments.shift();
    io.to(c.room.id).emit('comment', msg);
    cb({ ok: true });
  });

  // WebRTC sinyalleşmesi — yalnızca aynı odadaki üyelere iletilir
  socket.on('signal', ({ to, data } = {}) => {
    const c = ctx(); if (!c) return;
    const target = c.room.members.get(Number(to));
    if (!target) return;
    io.to(target.socketId).emit('signal', { from: c.me.user.id, data });
  });

  socket.on('disconnect', () => leaveCurrent(socket));
});

// Yerel ağdan (telefon vb.) test: mikrofon yalnızca HTTPS'te çalıştığı için
// certs/ klasöründe sertifika varsa ayrıca HTTPS sunucusu açılır.
const HTTPS_PORT = Number(process.env.HTTPS_PORT || 3443);
const certDir = path.join(__dirname, 'certs');
if (fs.existsSync(path.join(certDir, 'key.pem')) && fs.existsSync(path.join(certDir, 'cert.pem'))) {
  const { createServer: createHttpsServer } = await import('node:https');
  const httpsServer = createHttpsServer({
    key: fs.readFileSync(path.join(certDir, 'key.pem')),
    cert: fs.readFileSync(path.join(certDir, 'cert.pem')),
  }, app);
  io.attach(httpsServer);
  httpsServer.listen(HTTPS_PORT, '0.0.0.0', () => {
    const lan = Object.values(os.networkInterfaces()).flat()
      .filter(i => i && i.family === 'IPv4' && !i.internal).map(i => `https://${i.address}:${HTTPS_PORT}`);
    console.log(`  Yerel ağ (HTTPS): ${lan.join('  ')}`);
  });
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  Yankı çalışıyor → ${BASE_URL}`);
  console.log(`  X ile giriş: ${X_ENABLED ? 'AÇIK' : 'KAPALI (.env içinde X_CLIENT_ID yok)'}`);
  console.log(`  Demo giriş:  ${DEMO_LOGIN ? 'AÇIK (yalnızca test için)' : 'kapalı'}`);
  console.log(`  Adminler:    ${ADMIN_USERNAMES.map(a => '@' + a).join(', ')}\n`);
});
