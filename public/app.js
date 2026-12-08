/* Yankı — istemci */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------------------------------------------------------- ikonlar
const P = {
  logo: '<path d="M10 8v16M16 4v24M22 10v12"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4"/>',
  micOff: '<path d="M2 2l20 20M15 9.3V5a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 5.1 2.1M19 10v1a7 7 0 0 1-1.1 3.8M5 10v1a7 7 0 0 0 11.2 5.6M12 18v4"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  people: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/>',
  comment: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  spaceAdd: '<path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v3"/><path d="M19 2v6M16 5h6"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="M4.9 4.9l14.2 14.2"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
};
const icon = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const VERIFIED = '<svg class="verified" viewBox="0 0 24 24" aria-label="Onaylı"><path d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91C2.63 9.33 1.75 10.57 1.75 12s.88 2.67 2.19 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z"/></svg>';

const COLORS = ['#7856ff', '#e0245e', '#1d9bf0', '#00ba7c', '#f45d22', '#ffad1f', '#794bc4', '#17bf63'];
const colorFor = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; };
function avatar(u, size = 40) {
  const inner = u?.avatar
    ? `<img class="av" src="${esc(u.avatar)}" alt="" referrerpolicy="no-referrer" loading="lazy">`
    : `<div class="av av-fallback" style="background:${colorFor(u?.username || '?')}">${esc((u?.name || u?.username || '?').trim()[0]?.toUpperCase() || '?')}</div>`;
  return `<div class="avw" style="--s:${size}px;width:${size}px;height:${size}px">${inner}</div>`;
}
const nameHTML = u => `${esc(u.name)}${u.verified ? VERIFIED : ''}`;
const ROLE_LABEL = { host: 'Ev sahibi', cohost: 'Ortak sahip', speaker: 'Konuşmacı', listener: 'Dinleyici' };
const fmtCount = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.', ',') + ' B' : String(n);
const fmtDate = t => new Date(t).toLocaleString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const fmtElapsed = ms => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); };

// ---------------------------------------------------------------- yardımcılar
async function api(path, opts = {}) {
  const r = await fetch(path, {
    method: opts.method || (opts.body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || 'Bir şeyler ters gitti.'); e.data = d; throw e; }
  return d;
}
function toast(text, type = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = text;
  $('#toast-root').appendChild(el);
  setTimeout(() => el.remove(), 3200);
}
function openSheet(html, { onMount, className = '' } = {}) {
  closeSheet();
  const bd = document.createElement('div');
  bd.className = 'backdrop';
  bd.innerHTML = `<div class="sheet ${className}" role="dialog"><div class="sheet-grip"></div>${html}</div>`;
  bd.addEventListener('click', e => { if (e.target === bd) closeSheet(); });
  $('#sheet-root').appendChild(bd);
  onMount?.(bd.firstElementChild);
  return bd.firstElementChild;
}
const closeSheet = () => { $('#sheet-root').innerHTML = ''; };
function confirmSheet(title, text, okLabel, danger = true) {
  return new Promise(res => {
    openSheet(`<div class="sheet-h"><h2>${esc(title)}</h2><p>${esc(text)}</p></div>
      <div class="sheet-body"><button class="btn btn-block ${danger ? 'btn-danger' : 'btn-white'}" data-ok>${esc(okLabel)}</button>
      <button class="btn btn-block btn-outline" style="margin-top:10px" data-no>Vazgeç</button></div>`, {
      onMount: s => {
        $('[data-ok]', s).onclick = () => { closeSheet(); res(true); };
        $('[data-no]', s).onclick = () => { closeSheet(); res(false); };
      },
    });
  });
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Bağlantı kopyalandı'); }
  catch { prompt('Bağlantıyı kopyala:', text); }
}

// ---------------------------------------------------------------- durum
let CONFIG = null;
let ME = null;
let socket = null;
let homeTimer = null;

const R = {
  id: null, space: null, me: null, members: [], role: null, muted: true,
  stream: null, peers: new Map(), speaking: new Map(), comments: [], unread: 0,
  showComments: false, invited: false, elapsedTimer: null, vad: null, ended: null,
};

// ---------------------------------------------------------------- yönlendirme
function navigate(path, replace = false) {
  if (location.pathname !== path) history[replace ? 'replaceState' : 'pushState']({}, '', path);
  route();
}
window.addEventListener('popstate', route);

function route() {
  closeSheet();
  clearInterval(homeTimer);
  if (!ME) return renderLogin();
  const m = location.pathname.match(/^\/s\/([A-Za-z0-9]+)/);
  if (m) return openSpace(m[1]);
  renderHome();
}

// ---------------------------------------------------------------- giriş
function renderLogin() {
  const err = new URLSearchParams(location.search).get('err');
  const ERR = {
    oauth_denied: 'X ile giriş iptal edildi.',
    oauth_state: 'Oturum süresi doldu, lütfen tekrar dene.',
    oauth_failed: 'X ile giriş başarısız oldu. Uygulama ayarlarını (Callback URL, izinler) kontrol et.',
    banned: 'Bu hesap platformdan yasaklandı.',
    x_disabled: 'X ile giriş henüz yapılandırılmadı.',
  };
  const next = location.pathname.startsWith('/s/') ? location.pathname : '/';
  $('#app').innerHTML = `
  <main class="login"><div class="login-card">
    <div class="logo">${icon('logo')}</div>
    <h1>Şu an konuşuluyor.</h1>
    <p class="lead">Canlı sesli sohbetlere katıl, dinle, sahneye çık.</p>
    ${err && ERR[err] ? `<div class="err">${esc(ERR[err])}</div>` : ''}
    ${CONFIG.xEnabled
      ? `<a class="btn btn-white btn-block" href="/auth/x?next=${encodeURIComponent(next)}"><span class="xglyph">𝕏</span> ile giriş yap</a>`
      : `<div class="err">X ile giriş için sunucuda X anahtarları tanımlı değil.</div>`}
    ${CONFIG.demoLogin ? `
      <div class="or">veya demo giriş</div>
      <form id="demoForm">
        <input class="field" name="username" placeholder="Kullanıcı adı (ör. ahmet)" maxlength="15" required autocomplete="off">
        <input class="field" name="name" placeholder="Görünen ad (isteğe bağlı)" maxlength="50" autocomplete="off">
        <input class="field" name="adminPassword" type="password" placeholder="Admin şifresi (yalnızca adminler)" autocomplete="current-password">
        <button class="btn btn-outline btn-block">Demo olarak gir</button>
        <p class="muted small">Demo giriş yalnızca test içindir. Admin paneli için admin şifresini gir.</p>
      </form>` : ''}
  </div></main>`;
  const f = $('#demoForm');
  if (f) f.onsubmit = async e => {
    e.preventDefault();
    try {
      await api('/auth/demo', { body: { username: f.username.value, name: f.name.value, adminPassword: f.adminPassword.value } });
      await boot();
    } catch (err) { toast(err.message, 'err'); }
  };
}

// ---------------------------------------------------------------- ana sayfa
async function renderHome() {
  $('#app').innerHTML = `
  <div class="shell">
    <header class="topbar">
      <h1><span class="mini-logo">${icon('logo')}</span>Space’ler</h1>
      ${ME.isAdmin ? `<a class="icon-btn" href="/admin" title="Admin paneli">${icon('shield')}</a>` : ''}
      <button class="icon-btn me-btn" id="meBtn" title="Hesap">${avatar(ME, 32)}</button>
    </header>
    <div id="announce"></div>
    <h2 class="section-h"><span class="live-pill" style="color:var(--purple-2)"><span class="bars"><i></i><i></i><i></i></span></span> Şu an canlı</h2>
    <p class="section-sub">Dinlemek için bir Space’e dokun.</p>
    <div id="liveList" class="cards"><div class="empty">Yükleniyor…</div></div>
    <div id="schedWrap"></div>
  </div>
  <button class="fab" id="fab" title="Space başlat">${icon('spaceAdd')}</button>`;
  renderAnnouncement();
  $('#meBtn').onclick = openMeMenu;
  $('#fab').onclick = openCreate;
  renderDock();
  await loadSpaces();
  homeTimer = setInterval(loadSpaces, 8000);
}

function renderAnnouncement() {
  const el = $('#announce');
  if (!el) return;
  el.innerHTML = CONFIG.announcement ? `<div class="announce">${icon('megaphone')}<div>${esc(CONFIG.announcement)}</div></div>` : '';
}

async function loadSpaces() {
  let data;
  try { data = await api('/api/spaces'); } catch (e) { if (e.message.includes('Giriş')) return boot(); return; }
  const list = $('#liveList');
  if (!list) return;
  list.innerHTML = data.live.length ? data.live.map(spaceCard).join('') : `
    <div class="empty"><b>Şu an canlı Space yok</b>İlk sohbeti sen başlat — sağ alttaki butona dokun.</div>`;
  $$('.space-card', list).forEach(c => c.onclick = () => navigate('/s/' + c.dataset.id));
  const sw = $('#schedWrap');
  sw.innerHTML = data.scheduled.length ? `
    <h2 class="section-h">${icon('calendar')} Yakında</h2>
    ${data.scheduled.map(s => `
      <div class="sched">
        ${avatar(s.host, 44)}
        <div class="sched-info">
          <div class="sched-when">${esc(fmtDate(s.scheduledFor))}</div>
          <div class="sched-title">${esc(s.title)}</div>
          <div class="muted small">${nameHTML(s.host)} · @${esc(s.host.username)}</div>
        </div>
        ${s.host.id === ME.id ? `<button class="btn btn-purple" data-start="${s.id}">Başlat</button>
          <button class="icon-btn" data-cancel="${s.id}" title="İptal et">${icon('x')}</button>` : ''}
      </div>`).join('')}` : '';
  $$('[data-start]', sw).forEach(b => b.onclick = async () => {
    try { const r = await api(`/api/spaces/${b.dataset.start}/start`, { method: 'POST' }); navigate('/s/' + r.id); }
    catch (e) { toast(e.message, 'err'); if (e.data?.id) navigate('/s/' + e.data.id); }
  });
  $$('[data-cancel]', sw).forEach(b => b.onclick = async () => {
    if (!await confirmSheet('Planlanmış Space iptal edilsin mi?', 'Bu işlem geri alınamaz.', 'İptal et')) return;
    try { await api('/api/spaces/' + b.dataset.cancel, { method: 'DELETE' }); loadSpaces(); } catch (e) { toast(e.message, 'err'); }
  });
}

function spaceCard(s) {
  const faces = s.speakers.length ? s.speakers : [s.host];
  return `
  <button class="space-card" data-id="${s.id}">
    <div class="sc-top"><span class="live-pill"><span class="bars"><i></i><i></i><i></i></span>CANLI</span></div>
    <h3>${esc(s.title)}</h3>
    <div class="sc-mid">
      <div class="stack">${faces.slice(0, 4).map(u => avatar(u, 28)).join('')}</div>
      <span>${fmtCount(s.listenerCount)} kişi dinliyor</span>
    </div>
    <div class="sc-foot">${avatar(s.host, 24)}<span>${nameHTML(s.host)}</span><span class="host-tag">Ev sahibi</span></div>
  </button>`;
}

function openMeMenu() {
  openSheet(`
    <div class="profile-head">${avatar(ME, 72)}<b>${nameHTML(ME)}</b><span class="muted">@${esc(ME.username)}</span></div>
    ${ME.isAdmin ? `<a class="menu-item" href="/admin">${icon('shield')} Admin paneli</a>` : ''}
    <button class="menu-item danger" id="logoutBtn">${icon('logout')} Çıkış yap</button>`, {
    onMount: s => $('#logoutBtn', s).onclick = async () => {
      if (R.id) await leaveSpace();
      await api('/auth/logout', { method: 'POST' });
      location.href = '/';
    },
  });
}

function openCreate() {
  if (CONFIG.allowCreate === 'admins' && !ME.isAdmin) return toast('Şu anda yalnızca adminler Space başlatabilir.', 'err');
  let mode = 'now';
  const sheet = openSheet(`
    <div class="sheet-h"><h2>Space’ini oluştur</h2><p>Sohbetin neyle ilgili?</p></div>
    <form class="sheet-body" id="createForm">
      <input class="field" name="title" maxlength="70" placeholder="Space’ine bir ad ver" required autocomplete="off">
      <div class="counter"><span id="cnt">0</span>/70</div>
      <div class="toggle-row"><button type="button" class="on" data-mode="now">Şimdi başlat</button><button type="button" data-mode="later">Planla</button></div>
      <div id="whenWrap" class="hidden"><label class="label">Başlangıç zamanı</label><input class="field" type="datetime-local" name="when"></div>
      <button class="btn btn-purple btn-block" id="createBtn">Şimdi başlat</button>
    </form>`);
  const f = $('#createForm', sheet);
  f.title.focus();
  f.title.oninput = () => { $('#cnt', sheet).textContent = f.title.value.length; };
  $$('[data-mode]', sheet).forEach(b => b.onclick = () => {
    mode = b.dataset.mode;
    $$('[data-mode]', sheet).forEach(x => x.classList.toggle('on', x === b));
    $('#whenWrap', sheet).classList.toggle('hidden', mode !== 'later');
    $('#createBtn', sheet).textContent = mode === 'later' ? 'Planla' : 'Şimdi başlat';
  });
  f.onsubmit = async e => {
    e.preventDefault();
    const body = { title: f.title.value };
    if (mode === 'later') {
      if (!f.when.value) return toast('Bir tarih seç.', 'err');
      body.scheduledFor = new Date(f.when.value).toISOString();
    }
    try {
      const r = await api('/api/spaces', { body });
      closeSheet();
      if (mode === 'later') { toast('Space planlandı'); loadSpaces(); } else navigate('/s/' + r.id);
    } catch (err) {
      toast(err.message, 'err');
      if (err.data?.id) { closeSheet(); navigate('/s/' + err.data.id); }
    }
  };
}

function renderDock() {
  $('.dock')?.remove();
  document.body.classList.toggle('has-dock', Boolean(R.id));
  if (!R.id || location.pathname.startsWith('/s/')) return;
  const d = document.createElement('div');
  d.className = 'dock';
  d.innerHTML = `
    <span class="live-pill" style="color:var(--purple-2)"><span class="bars"><i></i><i></i><i></i></span></span>
    <div class="dock-info"><div class="dock-title">${esc(R.space?.title)}</div><div class="dock-sub">${R.members.length} kişi · ${ROLE_LABEL[R.role] || ''}</div></div>
    ${R.role && R.role !== 'listener' ? `<button class="icon-btn" data-mic title="Mikrofon">${icon(R.muted ? 'micOff' : 'mic')}</button>` : ''}
    <button class="btn btn-outline" data-leave>Ayrıl</button>`;
  d.onclick = e => {
    if (e.target.closest('[data-leave]')) return void leaveSpace().then(renderDock);
    if (e.target.closest('[data-mic]')) return toggleMute();
    navigate('/s/' + R.id);
  };
  document.body.appendChild(d);
}

// ---------------------------------------------------------------- oda
function openSpace(id) {
  $('.dock')?.remove();
  if (R.id === id) return renderRoom();
  $('#app').innerHTML = `<div class="room"><div class="room-inner"><div class="ended"><div class="muted">Space’e bağlanılıyor…</div></div></div></div>`;
  const doJoin = async () => {
    if (R.id) await leaveSpace();
    socket.emit('join', { spaceId: id }, res => {
      if (res?.error) return renderEnded(res.error, res.status === 'scheduled' ? 'Ev sahibi başlattığında burada olacak.' : '');
      Object.assign(R, { id, space: res.space, me: res.me, comments: res.comments || [], unread: 0, ended: null, members: [], role: null, muted: true });
      renderRoom();
    });
  };
  doJoin();
}

function renderRoom() {
  if (!R.id) return;
  const isMod = R.role === 'host' || R.role === 'cohost' || ME.isAdmin;
  $('#app').innerHTML = `
  <div class="room"><div class="room-inner" style="position:relative">
    <header class="room-top">
      <button class="icon-btn" id="minBtn" title="Küçült">${icon('down')}</button>
      <div class="spacer"></div>
      <button class="icon-btn" id="moreBtn" title="Diğer">${icon('more')}</button>
      <button class="leave-btn" id="leaveBtn">Ayrıl</button>
    </header>
    <div class="room-scroll">
      <div class="room-meta"><span class="live-pill"><span class="bars"><i></i><i></i><i></i></span>CANLI</span><span id="elapsed"></span></div>
      <h1 class="room-title">${esc(R.space.title)}</h1>
      <div class="grid" id="grid"></div>
      <p class="listen-count" id="listenCount"></p>
    </div>
    <footer class="room-bar">
      <div class="mic-area" id="micArea"></div>
      <button class="icon-btn" id="reqBtn" title="İstekler">${icon('hand')}<span class="badge hidden" id="reqBadge"></span></button>
      <button class="icon-btn" id="peopleBtn" title="Katılımcılar">${icon('people')}</button>
      <button class="icon-btn" id="reactBtn" title="Tepki">${icon('heart')}</button>
      <button class="icon-btn" id="cmtBtn" title="Yorumlar">${icon('comment')}<span class="badge hidden" id="cmtBadge"></span></button>
      <button class="icon-btn" id="shareBtn" title="Paylaş">${icon('share')}</button>
    </footer>
    <aside class="comments hidden" id="comments">
      <div class="comments-h"><span>Yorumlar</span><button class="icon-btn" id="cmtClose">${icon('x')}</button></div>
      <div class="comments-list" id="cmtList"></div>
      <form class="comments-form" id="cmtForm"><input name="text" maxlength="280" placeholder="Yorum ekle…" autocomplete="off"><button class="btn btn-purple">Gönder</button></form>
    </aside>
  </div></div>`;

  $('#minBtn').onclick = () => navigate('/');
  $('#leaveBtn').onclick = onLeaveClick;
  $('#moreBtn').onclick = openMoreMenu;
  $('#reqBtn').onclick = openRequests;
  $('#peopleBtn').onclick = openPeople;
  $('#reactBtn').onclick = openReactions;
  $('#shareBtn').onclick = openShare;
  $('#cmtBtn').onclick = () => toggleComments(true);
  $('#cmtClose').onclick = () => toggleComments(false);
  $('#cmtForm').onsubmit = e => {
    e.preventDefault();
    const inp = e.target.text;
    const text = inp.value.trim();
    if (!text) return;
    socket.emit('comment', { text }, r => { if (r?.error) toast(r.error, 'err'); else inp.value = ''; });
  };
  clearInterval(R.elapsedTimer);
  const tick = () => { const el = $('#elapsed'); if (el && R.space?.startedAt) el.textContent = fmtElapsed(Date.now() - R.space.startedAt); };
  tick();
  R.elapsedTimer = setInterval(tick, 1000);
  if (R.showComments) toggleComments(true);
  updateRoomUI();
  if (isMod) { /* rozetler updateRoomUI'da */ }
}

function updateRoomUI() {
  if (!R.id) return;
  renderDock();
  const grid = $('#grid');
  if (!grid) return;
  const stage = R.members.filter(m => m.role !== 'listener');
  const listeners = R.members.filter(m => m.role === 'listener');
  const tile = m => `
    <button class="tile ${m.role !== 'listener' ? 'stage' : ''} ${R.speaking.get(m.id) ? 'speaking' : ''}" data-id="${m.id}">
      <div class="avw" style="--s:64px">${avatar(m, 64).replace(/^<div class="avw"[^>]*>/, '').replace(/<\/div>$/, '')}
        ${m.role !== 'listener' ? `<span class="mic-badge ${m.muted ? '' : 'on'}">${icon(m.muted ? 'micOff' : 'mic')}</span>` : ''}
        ${m.hand && (R.role === 'host' || R.role === 'cohost' || ME.isAdmin) ? '<span class="hand-badge">✋</span>' : ''}
        <span class="react-float"></span>
      </div>
      <div class="tile-name">${nameHTML(m)}</div>
      <div class="tile-role ${m.role === 'host' || m.role === 'cohost' ? 'host' : ''}">${m.id === R.me ? 'Sen · ' : ''}${ROLE_LABEL[m.role]}</div>
    </button>`;
  grid.innerHTML = stage.map(tile).join('') + (stage.length && listeners.length ? '<div class="grid-sep"></div>' : '') + listeners.map(tile).join('');
  $$('.tile', grid).forEach(t => t.onclick = () => openMember(Number(t.dataset.id)));
  $('#listenCount').textContent = `${fmtCount(R.members.length)} kişi bu Space’te`;

  // mikrofon alanı
  const mic = $('#micArea');
  if (R.role && R.role !== 'listener') {
    mic.innerHTML = `<button class="mic-btn ${R.muted ? '' : 'live'}" id="micBtn" title="Mikrofon">${icon(R.muted ? 'micOff' : 'mic')}</button>
      <div class="mic-label"><b>${R.muted ? 'Mikrofon kapalı' : 'Mikrofon açık'}</b>${R.muted ? 'Konuşmak için dokun' : 'Herkes seni duyuyor'}</div>`;
    $('#micBtn').onclick = toggleMute;
  } else {
    const me = R.members.find(m => m.id === R.me);
    const up = me?.hand;
    mic.innerHTML = `<button class="mic-btn hand-btn ${up ? 'up' : ''}" id="handBtn" title="Konuşma isteği">${icon('hand')}</button>
      <div class="mic-label"><b>${up ? 'İstek gönderildi' : 'Dinliyorsun'}</b>${up ? 'Geri çekmek için dokun' : 'Konuşmak için istek gönder'}</div>`;
    $('#handBtn').onclick = () => socket.emit('hand', { up: !up });
  }
  const isMod = R.role === 'host' || R.role === 'cohost' || ME.isAdmin;
  const reqs = R.members.filter(m => m.hand).length;
  $('#reqBtn').classList.toggle('hidden', !isMod);
  $('#reqBadge').classList.toggle('hidden', !reqs);
  $('#reqBadge').textContent = reqs;
  $('#cmtBtn').classList.toggle('hidden', !CONFIG.commentsEnabled);
  $('#cmtBadge').classList.toggle('hidden', !R.unread);
  $('#cmtBadge').textContent = R.unread > 9 ? '9+' : R.unread;
}

function toggleComments(open) {
  R.showComments = open;
  const el = $('#comments');
  if (!el) return;
  el.classList.toggle('hidden', !open);
  if (open) { R.unread = 0; renderComments(); $('#cmtForm input')?.focus(); updateRoomUI(); }
}
function renderComments() {
  const list = $('#cmtList');
  if (!list) return;
  list.innerHTML = R.comments.length ? R.comments.map(c => `
    <div class="cmt">${avatar(c.user, 36)}<div class="cmt-body">
      <div class="cmt-head"><b>${nameHTML(c.user)}</b><span class="muted">@${esc(c.user.username)} · ${new Date(c.at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span></div>
      <div class="cmt-text">${esc(c.text)}</div></div></div>`).join('')
    : '<div class="empty" style="margin:16px">Henüz yorum yok. İlk yorumu sen yaz.</div>';
  list.scrollTop = list.scrollHeight;
}

async function onLeaveClick() {
  if (R.role === 'host') {
    openSheet(`<div class="sheet-h"><h2>Space’ten ayrıl</h2><p>Ev sahibisin. Space’i herkes için sonlandırabilir ya da sadece ayrılabilirsin (60 sn içinde dönmezsen sona erer).</p></div>
      <div class="sheet-body"><button class="btn btn-block btn-danger" data-end>Space’i sonlandır</button>
      <button class="btn btn-block btn-outline" style="margin-top:10px" data-leave>Sadece ayrıl</button></div>`, {
      onMount: s => {
        $('[data-end]', s).onclick = () => { closeSheet(); socket.emit('end', {}, r => r?.error && toast(r.error, 'err')); };
        $('[data-leave]', s).onclick = async () => { closeSheet(); await leaveSpace(); navigate('/'); };
      },
    });
    return;
  }
  await leaveSpace();
  navigate('/');
}

function openMoreMenu() {
  const canEnd = R.role === 'host' || ME.isAdmin;
  openSheet(`
    <button class="menu-item" data-a="share">${icon('link')} Bağlantıyı kopyala</button>
    ${R.role === 'speaker' || R.role === 'cohost' ? `<button class="menu-item" data-a="down">${icon('user')} Dinleyicilere geç</button>` : ''}
    ${canEnd ? `<button class="menu-item danger" data-a="end">${icon('x')} Space’i sonlandır</button>` : ''}`, {
    onMount: s => s.onclick = async e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      closeSheet();
      if (a === 'share') copy(`${location.origin}/s/${R.id}`);
      if (a === 'down') socket.emit('step-down');
      if (a === 'end' && await confirmSheet('Space sonlandırılsın mı?', 'Herkes için sona erecek.', 'Sonlandır')) {
        socket.emit('end', {}, r => r?.error && toast(r.error, 'err'));
      }
    },
  });
}

function openShare() {
  const url = `${location.origin}/s/${R.id}`;
  const tweet = `https://x.com/intent/post?text=${encodeURIComponent('Canlı sohbetteyiz: ' + R.space.title)}&url=${encodeURIComponent(url)}`;
  openSheet(`<div class="sheet-h"><h2>Paylaş</h2></div>
    <button class="menu-item" data-copy>${icon('link')} Bağlantıyı kopyala</button>
    <a class="menu-item" href="${esc(tweet)}" target="_blank" rel="noopener"><span class="xglyph" style="width:22px;text-align:center">𝕏</span> X’te paylaş</a>`, {
    onMount: s => $('[data-copy]', s).onclick = () => { closeSheet(); copy(url); },
  });
}

function openReactions() {
  openSheet(`<div class="sheet-h"><h2>Tepki ver</h2></div>
    <div class="emoji-grid">${CONFIG.reactions.map(e => `<button data-e="${e}">${e}</button>`).join('')}</div>`, {
    onMount: s => s.onclick = e => {
      const b = e.target.closest('[data-e]');
      if (!b) return;
      socket.emit('react', { emoji: b.dataset.e });
      closeSheet();
    },
  });
}

function personRow(m, actions = '') {
  return `<div class="person">${avatar(m, 44)}<div class="person-info"><div class="person-name">${nameHTML(m)}</div>
    <div class="person-sub">@${esc(m.username)} · ${ROLE_LABEL[m.role]}</div></div>${actions}</div>`;
}
function openPeople() {
  const groups = ['host', 'cohost', 'speaker', 'listener'];
  openSheet(`<div class="sheet-h"><h2>Katılımcılar</h2><p>${R.members.length} kişi</p></div>
    ${groups.map(g => R.members.filter(m => m.role === g).map(m => personRow(m)).join('')).join('')}`, {
    onMount: s => $$('.person', s).forEach((p, i) => { const m = groups.flatMap(g => R.members.filter(x => x.role === g))[i]; p.style.cursor = 'pointer'; p.onclick = () => openMember(m.id); }),
  });
}
function openRequests() {
  const reqs = R.members.filter(m => m.hand);
  openSheet(`<div class="sheet-h"><h2>Konuşma istekleri</h2><p>${reqs.length ? 'Sahneye almak istediklerini onayla.' : 'Şu an bekleyen istek yok.'}</p></div>
    ${reqs.map(m => personRow(m, `<button class="btn btn-purple" data-ok="${m.id}">Onayla</button><button class="icon-btn" data-no="${m.id}">${icon('x')}</button>`)).join('')}`, {
    onMount: s => s.onclick = e => {
      const ok = e.target.closest('[data-ok]'), no = e.target.closest('[data-no]');
      if (ok) mod('approve', ok.dataset.ok);
      if (no) mod('decline', no.dataset.no);
      if (ok || no) closeSheet();
    },
  });
}
function mod(action, userId) {
  socket.emit('mod', { action, userId: Number(userId) }, r => {
    if (r?.error) toast(r.error, 'err'); else if (r?.text) toast(r.text);
  });
}
function openMember(id) {
  const m = R.members.find(x => x.id === id);
  if (!m) return;
  const me = R.members.find(x => x.id === R.me);
  const amHost = R.role === 'host' || ME.isAdmin;
  const isMod = R.role === 'host' || R.role === 'cohost' || ME.isAdmin;
  const self = id === R.me;
  const items = [];
  if (!self && isMod && m.role !== 'host' && (m.role !== 'cohost' || amHost)) {
    if (m.role === 'listener') items.push(m.hand ? ['approve', 'Konuşmacı yap', 'mic'] : ['invite', 'Konuşmaya davet et', 'mic']);
    if (m.role !== 'listener' && !m.muted) items.push(['mute', 'Mikrofonunu kapat', 'micOff']);
    if (amHost && m.role !== 'cohost') items.push(['cohost', 'Ortak sahip yap', 'star']);
    if (amHost && m.role === 'cohost') items.push(['uncohost', 'Ortak sahiplikten çıkar', 'star']);
    if (m.role !== 'listener') items.push(['demote', 'Dinleyicilere al', 'user']);
    items.push(['kick', 'Space’ten çıkar', 'ban', true]);
  }
  if (self && me && me.role !== 'listener' && me.role !== 'host') items.push(['stepdown', 'Dinleyicilere geç', 'user']);
  openSheet(`
    <div class="profile-head">${avatar(m, 72)}<b>${nameHTML(m)}</b><span class="muted">@${esc(m.username)} · ${ROLE_LABEL[m.role]}</span></div>
    ${m.fromX ? `<a class="menu-item" href="https://x.com/${encodeURIComponent(m.username)}" target="_blank" rel="noopener">${icon('user')} X profilini görüntüle</a>` : ''}
    ${items.map(([a, l, ic, danger]) => `<button class="menu-item ${danger ? 'danger' : ''}" data-a="${a}">${icon(ic)} ${l}</button>`).join('')}`, {
    onMount: s => s.onclick = async e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      closeSheet();
      if (a === 'stepdown') return socket.emit('step-down');
      if (a === 'kick' && !await confirmSheet(`${m.name} çıkarılsın mı?`, 'Bu Space’e tekrar katılamaz.', 'Çıkar')) return;
      mod(a, id);
    },
  });
}

function showReaction(id, emoji) {
  const t = $(`.tile[data-id="${id}"] .react-float`);
  if (!t) return;
  const s = document.createElement('span');
  s.textContent = emoji;
  t.innerHTML = '';
  t.appendChild(s);
  setTimeout(() => s.remove(), 1800);
}

function renderEnded(title, sub = '') {
  cleanupRoom();
  $('#app').innerHTML = `<div class="room"><div class="room-inner"><div class="ended"><div>
    <div class="logo">${icon('logo')}</div>
    <h2>${esc(title)}</h2>${sub ? `<p class="muted">${esc(sub)}</p>` : ''}
    <button class="btn btn-white" id="homeBtn" style="margin-top:12px">Space’lere dön</button></div></div></div></div>`;
  $('#homeBtn').onclick = () => navigate('/');
}

async function leaveSpace() {
  if (!R.id) return;
  await new Promise(res => socket.emit('leave', {}, res));
  cleanupRoom();
}
function cleanupRoom() {
  stopMic();
  for (const id of [...R.peers.keys()]) closePeer(id);
  clearInterval(R.elapsedTimer);
  Object.assign(R, { id: null, space: null, members: [], role: null, muted: true, comments: [], unread: 0, showComments: false });
  R.speaking.clear();
  renderDock();
}

// ---------------------------------------------------------------- ses (WebRTC, perfect negotiation)
function sendSignal(to, data) { socket.emit('signal', { to, data }); }

function getPeer(uid) {
  let p = R.peers.get(uid);
  if (p) return p;
  const pc = new RTCPeerConnection({ iceServers: CONFIG.iceServers });
  p = { pc, polite: R.me < uid, makingOffer: false, ignoreOffer: false, audio: null };
  pc.onnegotiationneeded = async () => {
    try {
      p.makingOffer = true;
      await pc.setLocalDescription();
      sendSignal(uid, { description: pc.localDescription });
    } catch (e) { console.warn(e); } finally { p.makingOffer = false; }
  };
  pc.onicecandidate = ({ candidate }) => { if (candidate) sendSignal(uid, { candidate }); };
  pc.ontrack = ({ streams, track }) => {
    if (!p.audio) {
      p.audio = document.createElement('audio');
      p.audio.autoplay = true;
      p.audio.playsInline = true;
      $('#audios').appendChild(p.audio);
    }
    p.audio.srcObject = streams[0] || new MediaStream([track]);
    p.audio.play().catch(showUnlock);
  };
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed') pc.restartIce?.();
  };
  if (R.stream) for (const t of R.stream.getTracks()) pc.addTrack(t, R.stream);
  R.peers.set(uid, p);
  return p;
}
function closePeer(uid) {
  const p = R.peers.get(uid);
  if (!p) return;
  try { p.pc.close(); } catch {}
  p.audio?.remove();
  R.peers.delete(uid);
}
async function onSignal({ from, data }) {
  if (!R.id) return;
  const p = getPeer(from);
  const pc = p.pc;
  try {
    if (data.description) {
      const collision = data.description.type === 'offer' && (p.makingOffer || pc.signalingState !== 'stable');
      p.ignoreOffer = !p.polite && collision;
      if (p.ignoreOffer) return;
      await pc.setRemoteDescription(data.description);
      if (data.description.type === 'offer') {
        await pc.setLocalDescription();
        sendSignal(from, { description: pc.localDescription });
      }
    } else if (data.candidate) {
      try { await pc.addIceCandidate(data.candidate); } catch (e) { if (!p.ignoreOffer) console.warn(e); }
    }
  } catch (e) { console.warn('signal', e); }
}
function syncPeers() {
  const ids = new Set(R.members.map(m => m.id));
  for (const id of [...R.peers.keys()]) if (!ids.has(id)) closePeer(id);
  if (R.stream) for (const m of R.members) if (m.id !== R.me) getPeer(m.id);
}

async function startMic() {
  if (R.stream) return;
  try {
    R.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch (e) {
    toast('Mikrofona erişilemedi. Tarayıcı izinlerini kontrol et.', 'err');
    socket.emit('step-down');
    return;
  }
  for (const t of R.stream.getAudioTracks()) t.enabled = !R.muted;
  for (const [, p] of R.peers) for (const t of R.stream.getTracks()) p.pc.addTrack(t, R.stream);
  syncPeers();
  startVAD();
}
function stopMic() {
  stopVAD();
  if (!R.stream) return;
  for (const [, p] of R.peers) for (const s of p.pc.getSenders()) if (s.track) { try { p.pc.removeTrack(s); } catch {} }
  R.stream.getTracks().forEach(t => t.stop());
  R.stream = null;
}
function toggleMute() {
  if (!R.role || R.role === 'listener') return;
  const muted = !R.muted;
  R.muted = muted;
  R.stream?.getAudioTracks().forEach(t => { t.enabled = !muted; });
  socket.emit('mute', { muted });
  updateRoomUI();
}

// konuşma algılama (kendi mikrofonun)
function startVAD() {
  stopVAD();
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = ctx.createMediaStreamSource(R.stream);
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    let on = false, lastLoud = 0;
    const timer = setInterval(() => {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) { const x = (v - 128) / 128; sum += x * x; }
      const rms = Math.sqrt(sum / buf.length);
      const t = Date.now();
      if (rms > 0.035 && !R.muted) lastLoud = t;
      const now = t - lastLoud < 350;
      if (now !== on) { on = now; socket.emit('speaking', { on }); setSpeaking(R.me, on); }
    }, 100);
    R.vad = { ctx, timer };
  } catch (e) { console.warn('VAD', e); }
}
function stopVAD() {
  if (!R.vad) return;
  clearInterval(R.vad.timer);
  R.vad.ctx.close().catch(() => {});
  R.vad = null;
  setSpeaking(R.me, false);
}
function setSpeaking(id, on) {
  R.speaking.set(id, on);
  $(`.tile[data-id="${id}"]`)?.classList.toggle('speaking', on);
}

function showUnlock() {
  if ($('.unlock')) return;
  const b = document.createElement('button');
  b.className = 'btn btn-purple unlock';
  b.textContent = '🔊 Sesi aç';
  b.onclick = () => { $$('#audios audio').forEach(a => a.play().catch(() => {})); b.remove(); };
  document.body.appendChild(b);
}

// ---------------------------------------------------------------- soket
function connectSocket() {
  socket = io({ transports: ['websocket', 'polling'] });
  socket.on('auth-required', () => { ME = null; route(); });
  socket.on('connect', () => {
    if (R.id) {
      const id = R.id;
      for (const k of [...R.peers.keys()]) closePeer(k);
      stopMic();
      R.id = null;
      openSpace(id);
    }
  });
  socket.on('state', st => {
    if (st.id !== R.id) return;
    const prevRole = R.role;
    R.members = st.members;
    const me = st.members.find(m => m.id === R.me);
    R.role = me?.role || null;
    R.muted = me ? me.muted : true;
    R.stream?.getAudioTracks().forEach(t => { t.enabled = !R.muted; });
    const wasStage = prevRole && prevRole !== 'listener';
    const isStage = R.role && R.role !== 'listener';
    if (isStage && !wasStage) startMic();
    if (!isStage && wasStage) stopMic();
    syncPeers();
    if (prevRole !== R.role && location.pathname.startsWith('/s/')) renderRoom(); else updateRoomUI();
  });
  socket.on('signal', onSignal);
  socket.on('speaking', ({ id, on }) => setSpeaking(id, on));
  socket.on('react', ({ id, emoji }) => showReaction(id, emoji));
  socket.on('comment', c => {
    R.comments.push(c);
    if (R.comments.length > 200) R.comments.shift();
    if (R.showComments) renderComments(); else { R.unread++; updateRoomUI(); }
  });
  socket.on('notice', ({ text }) => toast(text));
  socket.on('invited', ({ by }) => {
    openSheet(`<div class="sheet-h"><h2>Konuşmaya davet edildin</h2><p>${esc(by)} seni konuşmacı olarak davet etti.</p></div>
      <div class="sheet-body"><button class="btn btn-block btn-purple" data-ok>Kabul et</button>
      <button class="btn btn-block btn-outline" style="margin-top:10px" data-no>Şimdi değil</button></div>`, {
      onMount: s => {
        $('[data-ok]', s).onclick = () => { closeSheet(); socket.emit('accept-invite', {}, r => r?.error && toast(r.error, 'err')); };
        $('[data-no]', s).onclick = closeSheet;
      },
    });
  });
  socket.on('ended', ({ by }) => {
    const sub = { admin: 'Bir admin tarafından sonlandırıldı.', host_left: 'Ev sahibi ayrıldı.', host: 'Ev sahibi Space’i sonlandırdı.' }[by] || '';
    if (location.pathname.startsWith('/s/')) renderEnded('Bu Space sona erdi', sub);
    else { cleanupRoom(); toast('Space sona erdi'); }
  });
  socket.on('kicked', ({ reason }) => {
    if (location.pathname.startsWith('/s/')) renderEnded('Space’ten ayrıldın', reason);
    else { cleanupRoom(); toast(reason, 'err'); }
  });
  socket.on('config', c => { Object.assign(CONFIG, c); renderAnnouncement(); updateRoomUI(); });
}

// ---------------------------------------------------------------- başlat
async function boot() {
  CONFIG = await api('/api/config');
  ME = (await api('/api/me')).user;
  if (ME && !socket) connectSocket();
  if (ME && location.search.includes('err=')) history.replaceState({}, '', location.pathname);
  route();
}
boot();
