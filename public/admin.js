/* Yankı — admin paneli */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = ['#7856ff', '#e0245e', '#1d9bf0', '#00ba7c', '#f45d22', '#ffad1f', '#794bc4', '#17bf63'];
const colorFor = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; };
const avatar = (u, n = 32) => `<div class="avw" style="--s:${n}px;width:${n}px;height:${n}px">${u?.avatar
  ? `<img class="av" src="${esc(u.avatar)}" alt="" referrerpolicy="no-referrer">`
  : `<div class="av av-fallback" style="background:${colorFor(u?.username)}">${esc((u?.name || u?.username || '?')[0].toUpperCase())}</div>`}</div>`;
const VER = '<svg class="verified" viewBox="0 0 24 24"><path d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91C2.63 9.33 1.75 10.57 1.75 12s.88 2.67 2.19 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z"/></svg>';
const X = '<svg class="i" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>';
const ROLE = { host: 'Ev sahibi', cohost: 'Ortak sahip', speaker: 'Konuşmacı', listener: 'Dinleyici' };
const STATUS = { live: 'Canlı', scheduled: 'Planlı', ended: 'Bitti' };
const ENDED_BY = { host: 'ev sahibi', admin: 'admin', host_left: 'ev sahibi ayrıldı', empty: 'boş kaldı', restart: 'sunucu yeniden başladı', cancelled: 'iptal' };
const fmt = t => t ? new Date(t).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
const dur = (a, b) => { if (!a) return '—'; const m = Math.round(((b || Date.now()) - a) / 60000); return m < 60 ? `${m} dk` : `${Math.floor(m / 60)} sa ${m % 60} dk`; };

async function api(path, opts = {}) {
  const r = await fetch(path, { method: opts.method || (opts.body ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json' }, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (r.status === 403 || r.status === 401) { location.href = '/'; throw new Error(d.error); }
  if (!r.ok) throw new Error(d.error || 'Hata');
  return d;
}
function toast(text, type = '') {
  const el = document.createElement('div'); el.className = 'toast ' + type; el.textContent = text;
  $('#toast-root').appendChild(el); setTimeout(() => el.remove(), 3000);
}
function confirmBox(title, text, ok = 'Onayla') {
  return new Promise(res => {
    const bd = document.createElement('div');
    bd.className = 'backdrop';
    bd.innerHTML = `<div class="sheet"><div class="sheet-grip"></div><div class="sheet-h"><h2>${esc(title)}</h2><p>${esc(text)}</p></div>
      <div class="sheet-body"><button class="btn btn-block btn-danger" data-ok>${esc(ok)}</button>
      <button class="btn btn-block btn-outline" style="margin-top:10px" data-no>Vazgeç</button></div></div>`;
    const done = v => { bd.remove(); res(v); };
    bd.onclick = e => { if (e.target === bd || e.target.closest('[data-no]')) done(false); if (e.target.closest('[data-ok]')) done(true); };
    $('#sheet-root').appendChild(bd);
  });
}

let tab = location.hash.slice(1) || 'overview';
let timer = null;
const state = { spacesFilter: '', spacesQ: '', usersQ: '', usersFilter: '' };

$$('.nav[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; location.hash = tab; render(); });
function render() {
  $$('.nav[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  clearInterval(timer);
  const views = { overview, live, spaces, users, settings, audit };
  (views[tab] || overview)();
  if (tab === 'overview' || tab === 'live') timer = setInterval(() => views[tab](true), 5000);
}

// ---------------------------------------------------------------- genel bakış
async function overview(refresh) {
  const s = await api('/api/admin/stats');
  const max = Math.max(1, ...s.days.map(d => d.spaces));
  const maxU = Math.max(1, ...s.days.map(d => d.users));
  const day = t => new Date(t).toLocaleDateString('tr-TR', { weekday: 'short' });
  $('#main').innerHTML = `
    <h1>Genel bakış</h1><p class="sub">Platform anlık durumu · her 5 sn’de yenilenir</p>
    <div class="stats">
      <div class="stat accent"><div class="k">Canlı Space</div><div class="v">${s.liveSpaces}</div></div>
      <div class="stat accent"><div class="k">Şu an dinleyen</div><div class="v">${s.listeningNow}</div></div>
      <div class="stat"><div class="k">Çevrimiçi bağlantı</div><div class="v">${s.onlineSockets}</div></div>
      <div class="stat"><div class="k">Toplam kullanıcı</div><div class="v">${s.users}</div></div>
      <div class="stat"><div class="k">Bugün yeni kullanıcı</div><div class="v">${s.newUsersToday}</div></div>
      <div class="stat"><div class="k">Bugün açılan Space</div><div class="v">${s.spacesToday}</div></div>
      <div class="stat"><div class="k">Toplam Space</div><div class="v">${s.totalSpaces}</div></div>
      <div class="stat"><div class="k">Planlı Space</div><div class="v">${s.scheduledSpaces}</div></div>
      <div class="stat"><div class="k">Yasaklı hesap</div><div class="v">${s.banned}</div></div>
    </div>
    <div class="row" style="flex-wrap:wrap">
      <div class="panel" style="min-width:280px"><h2>Son 7 gün · açılan Space</h2>
        <div class="chart">${s.days.map(d => `<div class="col"><span class="num">${d.spaces}</span><div class="barv" style="height:${d.spaces / max * 100}%"></div><span class="lbl">${day(d.date)}</span></div>`).join('')}</div></div>
      <div class="panel" style="min-width:280px"><h2>Son 7 gün · yeni kullanıcı</h2>
        <div class="chart">${s.days.map(d => `<div class="col"><span class="num">${d.users}</span><div class="barv" style="height:${d.users / maxU * 100}%;background:var(--blue)"></div><span class="lbl">${day(d.date)}</span></div>`).join('')}</div></div>
    </div>`;
}

// ---------------------------------------------------------------- canlı
async function live() {
  const { spaces } = await api('/api/admin/spaces?status=live');
  $('#main').innerHTML = `<h1>Canlı Space’ler</h1><p class="sub">${spaces.length} canlı yayın · her 5 sn’de yenilenir</p>
    ${spaces.length ? spaces.map(s => `
      <div class="live-card">
        <div class="top">${avatar(s.host, 44)}
          <div style="flex:1;min-width:0"><div class="ttl">${esc(s.title)}</div>
            <div class="muted small">@${esc(s.host?.username)} · ${dur(s.startedAt)} · ${s.listenerCount} kişi · zirve ${s.peakListeners}</div></div>
          <div class="actions"><a class="btn btn-outline" href="/s/${s.id}" target="_blank">Katıl</a><button class="btn btn-danger" data-end="${s.id}">Sonlandır</button></div>
        </div>
        <div class="members">${(s.members || []).map(m => `<span class="chip">${avatar(m, 22)} ${esc(m.name)} <span class="muted">· ${ROLE[m.role]}${m.role !== 'listener' ? (m.muted ? ' 🔇' : ' 🎙️') : ''}</span>
          ${m.role !== 'host' ? `<button title="Çıkar" data-kick="${s.id}:${m.id}:${esc(m.username)}">${X}</button>` : ''}</span>`).join('')}</div>
      </div>`).join('') : '<div class="empty">Şu an canlı Space yok.</div>'}`;
  bindSpaceActions(live);
}

function bindSpaceActions(reload) {
  $$('[data-end]').forEach(b => b.onclick = async () => {
    if (!await confirmBox('Space sonlandırılsın mı?', 'Tüm katılımcıların bağlantısı kesilecek.', 'Sonlandır')) return;
    try { await api(`/api/admin/spaces/${b.dataset.end}/end`, { method: 'POST' }); toast('Space sonlandırıldı'); reload(); } catch (e) { toast(e.message, 'err'); }
  });
  $$('[data-kick]').forEach(b => b.onclick = async () => {
    const [sid, uid, uname] = b.dataset.kick.split(':');
    if (!await confirmBox(`@${uname} çıkarılsın mı?`, 'Bu Space’e tekrar katılamaz.', 'Çıkar')) return;
    try { await api(`/api/admin/spaces/${sid}/kick`, { body: { userId: Number(uid) } }); toast('Çıkarıldı'); reload(); } catch (e) { toast(e.message, 'err'); }
  });
  $$('[data-del]').forEach(b => b.onclick = async () => {
    if (!await confirmBox('Space kaydı silinsin mi?', 'Kayıt kalıcı olarak silinir.', 'Sil')) return;
    try { await api(`/api/admin/spaces/${b.dataset.del}`, { method: 'DELETE' }); toast('Silindi'); reload(); } catch (e) { toast(e.message, 'err'); }
  });
}

// ---------------------------------------------------------------- tüm space'ler
async function spaces() {
  const q = new URLSearchParams({ status: state.spacesFilter, q: state.spacesQ });
  const { spaces: list } = await api('/api/admin/spaces?' + q);
  $('#main').innerHTML = `<h1>Tüm Space’ler</h1><p class="sub">Son 200 kayıt</p>
    <div class="toolbar">
      <input id="sq" placeholder="Başlıkta ara…" value="${esc(state.spacesQ)}">
      <div class="tabs">${[['', 'Tümü'], ['live', 'Canlı'], ['scheduled', 'Planlı'], ['ended', 'Biten']].map(([k, l]) => `<button data-f="${k}" class="${state.spacesFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    </div>
    <div class="panel tbl-wrap" style="padding:6px">
    <table><thead><tr><th>Space</th><th>Ev sahibi</th><th>Durum</th><th>Başlangıç</th><th>Süre</th><th>Katılım</th><th>Zirve</th><th></th></tr></thead><tbody>
    ${list.map(s => `<tr>
      <td style="max-width:280px"><b>${esc(s.title)}</b><div class="muted small">${s.id}</div></td>
      <td><div class="ucell" style="min-width:150px">${avatar(s.host, 28)} @${esc(s.host?.username)}</div></td>
      <td><span class="pill ${s.status}">${STATUS[s.status]}</span>${s.endedBy ? `<div class="muted small">${ENDED_BY[s.endedBy] || esc(s.endedBy)}</div>` : ''}</td>
      <td class="small">${s.status === 'scheduled' ? fmt(s.scheduledFor) : fmt(s.startedAt)}</td>
      <td class="small">${s.status === 'scheduled' ? '—' : dur(s.startedAt, s.endedAt)}</td>
      <td>${s.totalJoins}</td><td>${s.peakListeners}</td>
      <td><div class="actions">${s.status !== 'ended' ? `<button class="btn btn-danger" data-end="${s.id}">${s.status === 'live' ? 'Sonlandır' : 'İptal'}</button>` : ''}
        <button class="btn btn-ghost-red" data-del="${s.id}">Sil</button></div></td></tr>`).join('') || '<tr><td colspan="8" class="muted">Kayıt yok.</td></tr>'}
    </tbody></table></div>`;
  let t;
  $('#sq').oninput = e => { clearTimeout(t); t = setTimeout(() => { state.spacesQ = e.target.value; spaces().then(() => { const i = $('#sq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 300); };
  $$('[data-f]').forEach(b => b.onclick = () => { state.spacesFilter = b.dataset.f; spaces(); });
  bindSpaceActions(spaces);
}

// ---------------------------------------------------------------- kullanıcılar
async function users() {
  const q = new URLSearchParams({ q: state.usersQ, filter: state.usersFilter });
  const { users: list } = await api('/api/admin/users?' + q);
  $('#main').innerHTML = `<h1>Kullanıcılar</h1><p class="sub">Son görülme sırasına göre · en fazla 200</p>
    <div class="toolbar">
      <input id="uq" placeholder="Kullanıcı adı veya isim…" value="${esc(state.usersQ)}">
      <div class="tabs">${[['', 'Tümü'], ['admin', 'Adminler'], ['banned', 'Yasaklılar']].map(([k, l]) => `<button data-f="${k}" class="${state.usersFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    </div>
    <div class="panel tbl-wrap" style="padding:6px">
    <table><thead><tr><th>Kullanıcı</th><th>Giriş</th><th>Durum</th><th>Space</th><th>Katıldı</th><th>Son görülme</th><th></th></tr></thead><tbody>
    ${list.map(u => `<tr>
      <td><div class="ucell">${avatar(u, 36)}<div><b>${esc(u.name)}${u.verified ? VER : ''}</b><div class="muted small">@${esc(u.username)}</div></div></div></td>
      <td><span class="pill ${u.provider === 'x' ? 'ok' : 'ended'}">${u.provider === 'x' ? '𝕏' : 'Demo'}</span></td>
      <td>${u.role === 'admin' ? '<span class="pill admin">Admin</span> ' : ''}${u.banned ? '<span class="pill banned">Yasaklı</span>' : ''}${u.live ? `<span class="pill live">Canlıda · ${ROLE[u.live.role]}</span>` : ''}</td>
      <td>${u.spacesHosted}</td>
      <td class="small">${fmt(u.createdAt)}</td><td class="small">${fmt(u.lastSeen)}</td>
      <td><div class="actions">
        <button class="btn btn-outline" data-role="${u.id}" data-v="${u.role === 'admin' ? 'user' : 'admin'}">${u.role === 'admin' ? 'Adminliği al' : 'Admin yap'}</button>
        <button class="btn ${u.banned ? 'btn-outline' : 'btn-ghost-red'}" data-ban="${u.id}" data-v="${u.banned ? '0' : '1'}" data-u="${esc(u.username)}">${u.banned ? 'Yasağı kaldır' : 'Yasakla'}</button>
      </div></td></tr>`).join('') || '<tr><td colspan="7" class="muted">Kullanıcı yok.</td></tr>'}
    </tbody></table></div>`;
  let t;
  $('#uq').oninput = e => { clearTimeout(t); t = setTimeout(() => { state.usersQ = e.target.value; users().then(() => { const i = $('#uq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 300); };
  $$('[data-f]').forEach(b => b.onclick = () => { state.usersFilter = b.dataset.f; users(); });
  $$('[data-ban]').forEach(b => b.onclick = async () => {
    const ban = b.dataset.v === '1';
    if (ban && !await confirmBox(`@${b.dataset.u} yasaklansın mı?`, 'Oturumu kapatılır, sahibi olduğu Space’ler sonlandırılır ve tekrar giriş yapamaz.', 'Yasakla')) return;
    try { await api('/api/admin/users/' + b.dataset.ban, { body: { banned: ban } }); toast(ban ? 'Yasaklandı' : 'Yasak kaldırıldı'); users(); } catch (e) { toast(e.message, 'err'); }
  });
  $$('[data-role]').forEach(b => b.onclick = async () => {
    try { await api('/api/admin/users/' + b.dataset.role, { body: { role: b.dataset.v } }); toast('Güncellendi'); users(); } catch (e) { toast(e.message, 'err'); }
  });
}

// ---------------------------------------------------------------- ayarlar
async function settings() {
  const { settings: s } = await api('/api/admin/settings');
  $('#main').innerHTML = `<h1>Ayarlar</h1><p class="sub">Değişiklikler anında tüm kullanıcılara uygulanır.</p>
    <form class="panel form-grid" id="sf">
      <label><b>Duyuru</b><span>Ana sayfanın üstünde gösterilir. Boş bırakırsan gizlenir.</span>
        <textarea name="announcement" maxlength="280">${esc(s.announcement)}</textarea></label>
      <label><b>Space başlatma yetkisi</b><span>Kimler yeni Space açabilir?</span>
        <select name="allow_create"><option value="all" ${s.allow_create === 'all' ? 'selected' : ''}>Herkes</option><option value="admins" ${s.allow_create === 'admins' ? 'selected' : ''}>Yalnızca adminler</option></select></label>
      <label><b>Sahnedeki en fazla kişi</b><span>Ev sahibi, ortak sahipler ve konuşmacılar dahil (2–50). Sesli bağlantı eşler arası olduğu için 13 önerilir.</span>
        <input type="number" name="max_speakers" min="2" max="50" value="${esc(s.max_speakers)}"></label>
      <label class="switch"><input type="checkbox" name="comments_enabled" ${s.comments_enabled === '1' ? 'checked' : ''}> <b style="margin:0">Space içi yorumlar açık</b></label>
      <div><button class="btn btn-purple">Kaydet</button></div>
    </form>`;
  $('#sf').onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    try {
      await api('/api/admin/settings', { body: { announcement: f.announcement.value, allow_create: f.allow_create.value, max_speakers: Number(f.max_speakers.value), comments_enabled: f.comments_enabled.checked } });
      toast('Kaydedildi');
    } catch (err) { toast(err.message, 'err'); }
  };
}

// ---------------------------------------------------------------- işlem kaydı
async function audit() {
  const { entries } = await api('/api/admin/audit');
  const A = { ban: 'Yasakladı', unban: 'Yasağı kaldırdı', make_admin: 'Admin yaptı', remove_admin: 'Adminliği aldı', end_space: 'Space sonlandırdı', delete_space: 'Space sildi', kick: 'Space’ten çıkardı', settings: 'Ayarları değiştirdi' };
  $('#main').innerHTML = `<h1>İşlem kaydı</h1><p class="sub">Adminlerin yaptığı son 200 işlem</p>
    <div class="panel tbl-wrap" style="padding:6px"><table><thead><tr><th>Zaman</th><th>Admin</th><th>İşlem</th><th>Hedef</th></tr></thead><tbody>
    ${entries.map(e => `<tr><td class="small">${fmt(e.at)}</td><td>@${esc(e.username || '?')}</td><td>${A[e.action] || esc(e.action)}</td><td class="small" style="word-break:break-all">${esc(e.target)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Henüz kayıt yok.</td></tr>'}
    </tbody></table></div>`;
}

window.addEventListener('hashchange', () => { tab = location.hash.slice(1) || 'overview'; render(); });
render();
