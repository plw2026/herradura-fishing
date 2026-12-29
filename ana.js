/* Ana — a private organiser inside Kike World: the week, the kids' activities, bills and school payments, her cycle and notes.
   Everything she types is kept only in this phone's storage. Nothing is uploaded or sent anywhere. Only a hash of the PIN is in this file. */
(() => {
  'use strict';
  if (window.KWAna) return;
  const main = document.querySelector('main'); if (!main) return;
  let sec = document.getElementById('v-ana');
  if (!sec) { sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-ana'; main.appendChild(sec); }
  if (!document.getElementById('anaStyle')) { const l = document.createElement('link'); l.id = 'anaStyle'; l.rel = 'stylesheet'; l.href = 'ana.css?v=4'; document.head.appendChild(l); }

  const PIN_HASH = 'f845d649a0821253b3fd490bcdc4e0825bc02a949000be499ccca5c150439787', SALT = 'kw-ana:', KEY = 'kw.ana.v1';
  const es = () => (document.documentElement.lang || 'es').startsWith('es'), t = (e, s) => es() ? s : e;
  const cap = x => { x = String(x); return x.charAt(0).toUpperCase() + x.slice(1); };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad2 = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const days = (a, b) => Math.round((parse(ymd(b)) - parse(ymd(a))) / 864e5);
  const monthKey = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  const loc = () => es() ? 'es-CR' : 'en-US';
  const fmtDay = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => d.toLocaleDateString(loc(), o);
  const fmtTime = s => { if (!s) return ''; const [h, m] = s.split(':').map(Number); const d = new Date(2000, 0, 1, h, m); return d.toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' }); };
  const money = (a, c) => a === '' || a == null || isNaN(+a) ? '' : (c || '₡') + Number(a).toLocaleString(loc(), { maximumFractionDigits: 2 });
  const WD = () => es() ? ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const COLORS = ['#ff8fb1', '#6ec8ff', '#ffc95c', '#8fe3a8', '#c79bff', '#ff9f6e'];
  const BILLS = { school: ['School', 'Escuela'], light: ['Electricity', 'Luz'], water: ['Water', 'Agua'], internet: ['Internet', 'Internet'], phone: ['Phone', 'Teléfono'], rent: ['Rent', 'Alquiler'], other: ['Other', 'Otro'] };
  const P = {
    star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
    school: 'M5 9.5h14v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8.5 9.5V7a3.5 3.5 0 0 1 7 0v2.5M9 14h6',
    light: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z',
    water: 'M12 3.5s-6 6.6-6 10.6a6 6 0 0 0 12 0c0-4-6-10.6-6-10.6z',
    internet: 'M2.5 9a14 14 0 0 1 19 0M5.5 12.3a9.5 9.5 0 0 1 13 0M8.6 15.6a5 5 0 0 1 6.8 0M12 19.5h.01',
    phone: 'M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM11 18.5h2',
    rent: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5h4v5',
    other: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    note: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7M8.5 17h4',
    cake: 'M4 20.5h16M5.5 20.5v-7h13v7M5.5 15.5c2 1.5 3.5 1.5 5 0s3.5-1.5 5 0 2.3 1.2 3 .5M12 13.5V9.5M12 7.5c-1-1-1-2.3 0-3.5 1 1.2 1 2.5 0 3.5z',
    flower: 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 9.5C10 6.5 10.5 3.5 12 3s2 3.5 0 6.5zM14.4 11.2c1.6-3.2 4.5-4 5.3-2.8s-2 3.9-5.3 2.8zM13.5 14.2c3.5.3 5.5 2.6 4.7 3.8s-4 .2-4.7-3.8zM10.5 14.2c-.7 4-3.9 5-4.7 3.8s1.2-3.5 4.7-3.8zM9.6 11.2C6.3 12.3 3.5 9.6 4.3 8.4s3.7-.4 5.3 2.8z',
    today: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    week: 'M4 6h16v14H4zM4 10h16M8.5 3.5v4M15.5 3.5v4',
    kids: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16.5 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2.5 20c.4-3.6 2.6-5.5 5.5-5.5s5.1 1.9 5.5 5.5M14.5 15.2c2.8-.4 5.4 1 6 4.8',
    bills: 'M3 7h18v11H3zM3 11h18M7 15h3',
    notes: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7M8.5 17h4',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    lock: 'M6.5 10.5h11v10h-11zM9 10.5V7.5a3 3 0 0 1 6 0v3'
  };
  P.cycle = P.flower;
  const svg = (k, c = '') => '<svg class="anaSvg ' + c + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (P[k] || P.other) + '"/></svg>';
  const bsvg = k => svg(P[k] ? k : 'other');
  const BICON = { school: '🎒', light: '💡', water: '💧', internet: '📶', phone: '📱', rent: '🏠', other: '🧾' };
  const SYM = [['cramps', 'Cramps', 'Cólicos'], ['head', 'Headache', 'Dolor de cabeza'], ['tired', 'Tired', 'Cansancio'], ['mood', 'Low mood', 'Ánimo bajo'], ['crave', 'Cravings', 'Antojos'], ['bloat', 'Bloating', 'Hinchazón'], ['skin', 'Skin', 'Granitos'], ['back', 'Back pain', 'Dolor de espalda']];
  const FLOW = [['light', 'Light', 'Leve'], ['medium', 'Medium', 'Normal'], ['heavy', 'Heavy', 'Abundante']];

  /* ---------- data, kept only on this phone ---------- */
  const blank = () => ({ kids: [], acts: [], bills: [], cycle: { starts: [], period: 5, fixed: 0, log: {} }, notes: [], opt: { badge: false, discreet: true, pin: '' } });
  let D = blank();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') D = Object.assign(blank(), s, { cycle: Object.assign(blank().cycle, s.cycle || {}), opt: Object.assign(blank().opt, s.opt || {}) }); } catch (_) {}
  try { if (localStorage.getItem(KEY) === null) D.kids = [['Amanda', '#ff8fb1', 9], ['Enzo', '#6ec8ff', 6], ['Camila', '#ffc95c', 3]].map(([name, color, age]) => ({ id: uid(), name, color, age, bday: '' })); } catch (_) {}
  const ageOf = k => { if (k.bday) { const b = parse(k.bday), n = today(); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || n.getMonth() === b.getMonth() && n.getDate() < b.getDate()) a--; return a >= 0 ? a : ''; } return k.age ?? ''; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (_) { toast(t('This phone has no room to save', 'El teléfono no tiene espacio para guardar')); } badge(); };
  try { navigator.storage?.persist?.().catch(() => {}); } catch (_) {}
  const kid = id => D.kids.find(k => k.id === id);

  /* ---------- cycle estimates ---------- */
  function cycleInfo() {
    const s = [...new Set(D.cycle.starts)].sort(), gaps = [];
    for (let i = 1; i < s.length; i++) { const g = days(parse(s[i - 1]), parse(s[i])); if (g >= 18 && g <= 45) gaps.push(g); }
    const recent = gaps.slice(-6), avg = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : 28;
    const len = D.cycle.fixed >= 18 && D.cycle.fixed <= 45 ? +D.cycle.fixed : avg, per = Math.min(10, Math.max(2, +D.cycle.period || 5));
    const last = s.length ? parse(s[s.length - 1]) : null;
    if (!last) return { len, per, last: null, starts: s, gaps: recent };
    const now = today(); let next = add(last, len); while (days(next, now) > 10) next = add(next, len);
    const dayOf = days(last, now) + 1, ov = add(next, -14);
    return { len, per, last, next, dayOf, ov, fertA: add(ov, -5), fertB: add(ov, 1), starts: s, gaps: recent, irregular: recent.length >= 3 && Math.max(...recent) - Math.min(...recent) > 7 };
  }
  function phase(c, d = today()) {
    if (!c.last) return null;
    const n = days(c.last, d);
    if (n >= 0 && n < c.per) return 'period';
    if (d >= c.fertA && d <= c.fertB) return 'fertile';
    if (n >= 0 && days(d, c.next) <= 5 && days(d, c.next) >= 0) return 'pre';
    return n >= 0 && n < days(c.last, c.ov) ? 'follicular' : 'luteal';
  }

  /* ---------- everything on a given day ---------- */
  function billDue(b, d) {
    if (b.freq === 'once') return b.date === ymd(d);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), day = Math.min(+b.day || 1, last);
    if (b.start && ymd(d) < b.start) return false;
    return d.getDate() === day;
  }
  const billKey = (b, d) => b.freq === 'once' ? 'once' : monthKey(d);
  const isPaid = (b, d) => !!(b.paid || {})[billKey(b, d)];
  function itemsOn(d) {
    const k = ymd(d), wd = d.getDay(), out = [];
    for (const a of D.acts) {
      if (a.kind === 'once' ? a.date === k : (a.days || []).includes(wd) && (!a.until || k <= a.until) && (!a.from || k >= a.from)) out.push({ type: 'act', ref: a, time: a.time || '', title: a.title, kid: a.kid });
    }
    for (const b of D.bills) if (billDue(b, d)) out.push({ type: 'bill', ref: b, time: '', title: b.name || t(...BILLS[b.type] || BILLS.other), kid: b.kid, paid: isPaid(b, d), date: d });
    for (const n of D.notes) if (n.date === k && !n.done) out.push({ type: 'note', ref: n, time: n.time || '', title: n.text });
    for (const c of D.kids) if (c.bday && c.bday.slice(5) === k.slice(5)) out.push({ type: 'bday', ref: c, time: '', title: t('Birthday: ', 'Cumpleaños: ') + c.name, kid: c.id });
    const c = cycleInfo();
    if (c.last) {
      const since = days(c.last, d); if (since >= 0 && since < c.per) out.push({ type: 'cycle', title: since === 0 ? t('Period started', 'Empezó el periodo') : t('Period, day ', 'Periodo, día ') + (since + 1), time: '' });
      for (let s = c.next, i = 0; i < 4; i++, s = add(s, c.len)) {
        const n = days(s, d); if (n >= 0 && n < c.per && days(today(), s) >= 0) out.push({ type: 'cycle', title: n === 0 ? t('Period may start', 'Podría empezar el periodo') : t('Period (estimate)', 'Periodo (aprox.)'), time: '' });
      }
      if (ymd(d) === ymd(c.ov)) out.push({ type: 'cycle', title: t('Ovulation (estimate)', 'Ovulación (aprox.)'), time: '' });
    }
    return out.sort((a, b) => (a.time || '99') < (b.time || '99') ? -1 : 1);
  }
  function attention() {
    const now = today(), list = [];
    for (const b of D.bills) {
      for (let i = -45; i <= 30; i++) {
        const d = add(now, i); if (!billDue(b, d) || isPaid(b, d)) continue;
        const left = i, warn = +b.remind || 3;
        if (left < 0) list.push({ b, d, left, late: true });
        else if (left <= warn) list.push({ b, d, left });
      }
    }
    return list.sort((a, b) => a.d - b.d);
  }
  function badge() {
    try {
      if (!('setAppBadge' in navigator)) return;
      if (!D.opt.badge) { navigator.clearAppBadge?.(); return; }
      const n = attention().length + itemsOn(today()).filter(x => x.type === 'act' || x.type === 'note').length;
      n ? navigator.setAppBadge(n) : navigator.clearAppBadge();
    } catch (_) {}
  }

  /* ---------- PIN ---------- */
  let open = false, entry = '', wrong = 0, waitUntil = 0;
  const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
  function lockScreen(msg = '') {
    sec.innerHTML = '<div class="anaLock"><div class="anaLockCard"><div class="anaFlower">' + svg('flower') + '</div><h2 class="anaTitle">Ana</h2><p>' + esc(msg || t('Enter your PIN', 'Ingresa tu PIN')) + '</p><div class="anaDots">' + [0, 1, 2, 3].map(i => '<i class="' + (i < entry.length ? 'on' : '') + '"></i>').join('') + '</div><div class="anaKeys">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : '<button data-k="' + k + '" aria-label="' + (k === '⌫' ? t('Delete', 'Borrar') : k) + '">' + k + '</button>').join('') + '</div></div><button class="anaGhost" data-a="leave">' + t('Back to Kike World', 'Volver a Kike World') + '</button></div>';
  }
  async function key(k) {
    if (Date.now() < waitUntil) return lockScreen(t('Wait a moment and try again', 'Espera un momento y vuelve a intentar'));
    if (k === '⌫') entry = entry.slice(0, -1); else if (entry.length < 4) entry += k;
    if (entry.length < 4) return lockScreen();
    lockScreen();
    const h = await sha(SALT + entry); entry = '';
    if (h === (D.opt.pin || PIN_HASH)) { open = true; wrong = 0; tab = tab || 'today'; render(); return; }
    if (++wrong >= 5) { waitUntil = Date.now() + 30e3; wrong = 0; }
    navigator.vibrate?.(80);
    lockScreen(t('Wrong PIN', 'PIN incorrecto'));
  }
  const lock = () => { open = false; entry = ''; closeSheet(); if (sec.classList.contains('show')) lockScreen(); else sec.innerHTML = ''; };
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (open && Date.now() - hiddenAt > 120e3) lock(); else badge(); });
  new MutationObserver(() => { if (sec.classList.contains('show')) { open ? render() : lockScreen(); } else if (open || sec.innerHTML) lock(); }).observe(sec, { attributes: true, attributeFilter: ['class'] });

  /* ---------- screens ---------- */
  let tab = 'today', weekStart = null;
  const TABS = () => [['today', t('Today', 'Hoy')], ['week', t('Week', 'Semana')], ['kids', t('Kids', 'Niños')], ['bills', t('Payments', 'Pagos')], ['cycle', t('Cycle', 'Ciclo')], ['notes', t('Notes', 'Notas')], ['more', t('More', 'Más')]];
  const kidTag = id => { const k = kid(id); return k ? '<span class="anaKid" style="--c:' + esc(k.color) + '">' + esc(k.name) + '</span>' : ''; };
  const icon = x => x.type === 'act' ? svg('star') : x.type === 'bill' ? bsvg(x.ref.type) : x.type === 'note' ? svg('note') : x.type === 'bday' ? svg('cake') : svg('flower');
  function row(x) {
    const amount = x.type === 'bill' ? money(x.ref.amount, x.ref.cur) : '';
    const sub = [x.time ? fmtTime(x.time) + (x.ref?.end ? '–' + fmtTime(x.ref.end) : '') : '', x.ref?.place || '', amount, x.extra || ''].filter(Boolean).join(' · ');
    const edit = x.type === 'act' ? 'act' : x.type === 'bill' ? 'bill' : x.type === 'note' ? 'note' : x.type === 'bday' ? 'kid' : '';
    return '<div class="anaRow ' + x.type + (x.paid ? ' paid' : '') + '"' + (edit ? ' data-edit="' + edit + '" data-id="' + esc(x.ref.id) + '"' : ' data-a="tab" data-t="cycle"') + '><span class="anaIc">' + icon(x) + '</span><span class="anaTx"><b>' + esc(x.title) + '</b>' + (sub || x.kid ? '<small>' + kidTag(x.kid) + esc(sub) + '</small>' : '') + '</span>' +
      (x.type === 'bill' ? '<button class="anaCheck' + (x.paid ? ' ok' : '') + '" data-a="pay" data-id="' + esc(x.ref.id) + '" data-d="' + ymd(x.date) + '" aria-label="' + (x.paid ? t('Paid', 'Pagado') : t('Mark as paid', 'Marcar pagado')) + '">' + (x.paid ? '✓' : '') + '</button>' : '') + '</div>';
  }
  const dayList = (d, empty) => { const l = itemsOn(d); return l.length ? l.map(row).join('') : '<p class="anaEmpty">' + empty + '</p>'; };
  function head(title, sub) { sub = cap(sub); return '<div class="anaHead"><div><small>' + esc(sub) + '</small><h2 class="anaTitle">' + esc(title) + '</h2></div><button class="anaLockBtn" data-a="lock" aria-label="' + t('Lock', 'Bloquear') + '">' + svg('lock') + '</button></div>'; }
  function render() {
    if (!open) return lockScreen();
    const y = sec.querySelector('.anaBody')?.scrollTop || 0, same = sec.dataset.tab === tab;
    let body = '';
    try { body = ({ today: vToday, week: vWeek, kids: vKids, bills: vBills, cycle: vCycle, notes: vNotes, more: vMore })[tab](); } catch (e) { console.error('Ana', e); body = '<p class="anaEmpty">' + t('Something went wrong on this screen.', 'Algo falló en esta pantalla.') + '</p>'; }
    sec.innerHTML = '<div class="anaApp"><nav class="anaTabs" role="tablist">' + TABS().map(([k, l]) => '<button role="tab" data-a="tab" data-t="' + k + '" aria-selected="' + (k === tab) + '">' + svg(k) + '<span>' + l + '</span></button>').join('') + '</nav><div class="anaBody">' + body + '</div></div><div class="anaToast" role="status"></div>';
    sec.dataset.tab = tab; if (same) sec.querySelector('.anaBody').scrollTop = y;
  }
  function vToday() {
    const now = today(), c = cycleInfo(), att = attention();
    const hi = new Date().getHours(), greet = hi < 12 ? t('Good morning', 'Buenos días') : hi < 19 ? t('Good afternoon', 'Buenas tardes') : t('Good evening', 'Buenas noches');
    const tdy = itemsOn(now).filter(x => x.type === 'act' || x.type === 'note').length, nx = c.last ? days(now, c.next) : null;
    let h = '<div class="anaHero"><div class="anaHeroTop"><div><small>' + esc(cap(fmtDay(now, { weekday: 'long', day: 'numeric', month: 'long' }))) + '</small><h2 class="anaTitle">' + esc(greet) + ', Ana</h2></div><button class="anaLockBtn" data-a="lock" aria-label="' + t('Lock', 'Bloquear') + '">' + svg('lock') + '</button></div>' +
      '<div class="anaStats"><button data-a="tab" data-t="week"><b>' + tdy + '</b><small>' + t('today', 'hoy') + '</small></button><button data-a="tab" data-t="bills"><b>' + att.length + '</b><small>' + t('to pay', 'por pagar') + '</small></button><button data-a="tab" data-t="cycle"><b>' + (nx === null ? '—' : nx >= 0 ? nx : '+' + -nx) + '</b><small>' + (nx === null ? t('cycle', 'ciclo') : nx >= 0 ? t('days to period', 'días al periodo') : t('days late', 'días de atraso')) + '</small></button></div>' +
      (D.kids.length ? '<div class="anaKidsRow">' + D.kids.map(k => '<button data-a="tab" data-t="kids" class="anaMini" style="--c:' + esc(k.color) + '"><span class="anaAvatar">' + esc((k.name || '?').slice(0, 1).toUpperCase()) + '</span><span>' + esc(k.name) + '</span></button>').join('') + '</div>' : '') + '</div>';
    if (!D.bills.length && !D.acts.length) h += '<div class="anaCard anaStart"><b>' + t('Let’s set things up', 'Vamos a prepararlo') + '</b><p>' + t('Add the kids’ activities and the bills you pay each month: school, electricity, water, internet. Everything stays only on this phone.', 'Agrega las actividades de los niños y los pagos de cada mes: escuela, luz, agua, internet. Todo se queda solo en este teléfono.') + '</p><div class="anaBtns"><button class="anaPri" data-new="act">' + t('Add an activity', 'Agregar actividad') + '</button><button data-new="bill">' + t('Add a payment', 'Agregar pago') + '</button></div></div>';
    if (att.length) h += '<div class="anaCard anaWarn"><h3>' + t('Payments coming up', 'Pagos pendientes') + '</h3>' + att.map(a => '<div class="anaRow bill" data-edit="bill" data-id="' + esc(a.b.id) + '"><span class="anaIc">' + bsvg(a.b.type) + '</span><span class="anaTx"><b>' + esc(a.b.name || t(...BILLS[a.b.type] || BILLS.other)) + '</b><small>' + kidTag(a.b.kid) + esc((a.late ? t('Was due ', 'Venció el ') : a.left === 0 ? t('Due today · ', 'Vence hoy · ') : a.left === 1 ? t('Due tomorrow · ', 'Vence mañana · ') : t('Due ', 'Vence el ')) + (a.left > 1 || a.late ? fmtDay(a.d) : '') + (money(a.b.amount, a.b.cur) ? ' · ' + money(a.b.amount, a.b.cur) : '')) + '</small></span><button class="anaCheck" data-a="pay" data-id="' + esc(a.b.id) + '" data-d="' + ymd(a.d) + '" aria-label="' + t('Mark as paid', 'Marcar pagado') + '"></button></div>').join('') + '</div>';
    h += '<div class="anaCard"><h3>' + t('Today', 'Hoy') + '</h3>' + dayList(now, t('Nothing planned today.', 'Nada planeado para hoy.')) + '</div>';
    h += '<div class="anaCard"><h3>' + t('Tomorrow', 'Mañana') + ' · ' + esc(fmtDay(add(now, 1), { weekday: 'long' })) + '</h3>' + dayList(add(now, 1), t('Nothing planned tomorrow.', 'Nada planeado para mañana.')) + '</div>';
    if (c.last) { const n = days(now, c.next), p = phase(c); h += '<button class="anaCard anaCycleMini" data-a="tab" data-t="cycle"><span class="anaRing" style="--p:' + Math.min(1, c.dayOf / c.len) + '"><strong class="anaNum">' + c.dayOf + '</strong></span><span><small>' + t('Cycle day', 'Día del ciclo') + ' · ' + esc(PH()[p] || '') + '</small><b>' + (n > 1 ? t('Next period in about ' + n + ' days', 'Próximo periodo en unos ' + n + ' días') : n === 1 ? t('Period may start tomorrow', 'El periodo podría empezar mañana') : n === 0 ? t('Period may start today', 'El periodo podría empezar hoy') : t('Period is late by ' + -n + ' days', 'El periodo lleva ' + -n + ' días de atraso')) + '</b></span></button>'; }
    h += '<div class="anaQuick"><button data-new="act">' + svg('star') + t('Activity', 'Actividad') + '</button><button data-new="bill">' + svg('bills') + t('Payment', 'Pago') + '</button><button data-new="note">' + svg('note') + t('Reminder', 'Recordatorio') + '</button></div>';
    return h;
  }
  function vWeek() {
    const now = today(); if (!weekStart) { weekStart = add(now, -((now.getDay() + 6) % 7)); }
    const end = add(weekStart, 6);
    let h = head(t('Week', 'Semana'), fmtDay(weekStart, { day: 'numeric', month: 'short' }) + ' – ' + fmtDay(end, { day: 'numeric', month: 'short' }));
    h += '<div class="anaWeekNav"><button data-a="wk" data-n="-7" aria-label="' + t('Previous week', 'Semana anterior') + '">‹</button><button data-a="wk" data-n="0">' + t('This week', 'Esta semana') + '</button><button data-a="wk" data-n="7" aria-label="' + t('Next week', 'Semana siguiente') + '">›</button></div>';
    for (let i = 0; i < 7; i++) { const d = add(weekStart, i), l = itemsOn(d), isT = ymd(d) === ymd(now); h += '<div class="anaDay' + (isT ? ' today' : '') + '"><div class="anaDate"><small>' + WD()[d.getDay()] + '</small><b>' + d.getDate() + '</b></div><div class="anaDayList">' + (l.length ? l.map(row).join('') : '<p class="anaEmpty">—</p>') + '</div></div>'; }
    return h;
  }
  function vKids() {
    let h = head(t('Kids', 'Niños'), t('Activities and birthdays', 'Actividades y cumpleaños'));
    if (!D.kids.length) h += '<p class="anaEmpty">' + t('No kids yet. Add each one with a color so you can tell their activities apart.', 'Todavía no hay niños. Agrega a cada uno con un color para distinguir sus actividades.') + '</p>';
    for (const k of D.kids) {
      const acts = D.acts.filter(a => a.kid === k.id), bills = D.bills.filter(b => b.kid === k.id), age = ageOf(k);
      let bd = ''; if (k.bday) { const b = parse(k.bday), now = today(); let n = new Date(now.getFullYear(), b.getMonth(), b.getDate()); if (n < now) n = new Date(now.getFullYear() + 1, b.getMonth(), b.getDate()); const left = days(now, n); bd = left === 0 ? t('Birthday today! 🎉', '¡Cumple hoy! 🎉') : t('Birthday in ' + left + ' days', 'Cumple en ' + left + ' días'); }
      h += '<div class="anaCard anaKidCard" style="--c:' + esc(k.color) + '"><div class="anaKidHead" data-edit="kid" data-id="' + esc(k.id) + '"><span class="anaAvatar">' + esc((k.name || '?').slice(0, 1).toUpperCase()) + '</span><span><b>' + esc(k.name) + '</b><small>' + [age !== '' ? age + t(' years old', ' años') : '', bd].filter(Boolean).join(' · ') + '</small></span><span class="anaEdit">' + t('Edit', 'Editar') + '</span></div>' +
        (acts.length ? acts.map(a => '<div class="anaRow act" data-edit="act" data-id="' + esc(a.id) + '"><span class="anaIc">' + svg('star') + '</span><span class="anaTx"><b>' + esc(a.title) + '</b><small>' + esc(when(a)) + '</small></span></div>').join('') : '<p class="anaEmpty">' + t('No activities yet.', 'Sin actividades todavía.') + '</p>') +
        (bills.length ? bills.map(b => '<div class="anaRow bill" data-edit="bill" data-id="' + esc(b.id) + '"><span class="anaIc">' + bsvg(b.type) + '</span><span class="anaTx"><b>' + esc(b.name || t(...BILLS[b.type])) + '</b><small>' + esc(billWhen(b)) + '</small></span></div>').join('') : '') +
        '<button class="anaAdd" data-new="act" data-kid="' + esc(k.id) + '">+ ' + t('Activity for ', 'Actividad para ') + esc(k.name) + '</button></div>';
    }
    h += '<div class="anaQuick"><button data-new="kid">+ ' + t('Add a kid', 'Agregar hijo/a') + '</button><button data-new="act">+ ' + t('Activity', 'Actividad') + '</button></div>';
    return h;
  }
  const when = a => a.kind === 'once' ? fmtDay(parse(a.date)) + (a.time ? ' · ' + fmtTime(a.time) : '') : (a.days || []).sort().map(d => WD()[d]).join(', ') + (a.time ? ' · ' + fmtTime(a.time) + (a.end ? '–' + fmtTime(a.end) : '') : '') + (a.place ? ' · ' + a.place : '');
  const billWhen = b => (b.freq === 'once' ? fmtDay(parse(b.date)) : t('Every month on the ' + b.day, 'Cada mes el día ' + b.day)) + (money(b.amount, b.cur) ? ' · ' + money(b.amount, b.cur) : '');
  function vBills() {
    const now = today(), mk = monthKey(now), first = new Date(now.getFullYear(), now.getMonth(), 1), last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    let h = head(t('Payments', 'Pagos'), fmtDay(now, { month: 'long', year: 'numeric' }));
    const month = []; for (let d = first; d <= last; d = add(d, 1)) for (const b of D.bills) if (billDue(b, d)) month.push({ b, d });
    const sum = (list, paid) => { const tot = {}; for (const x of list) if (isPaid(x.b, x.d) === paid && x.b.amount !== '' && !isNaN(+x.b.amount)) tot[x.b.cur || '₡'] = (tot[x.b.cur || '₡'] || 0) + +x.b.amount; return Object.entries(tot).map(([c, a]) => money(a, c)).join(' + ') || money(0, '₡'); };
    if (month.length) h += '<div class="anaTotals"><div><small>' + t('Still to pay', 'Falta pagar') + '</small><b>' + sum(month, false) + '</b></div><div><small>' + t('Paid this month', 'Pagado este mes') + '</small><b>' + sum(month, true) + '</b></div></div>';
    h += '<div class="anaCard"><h3>' + t('This month', 'Este mes') + '</h3>' + (month.length ? month.map(({ b, d }) => row({ type: 'bill', ref: b, title: b.name || t(...BILLS[b.type] || BILLS.other), kid: b.kid, paid: isPaid(b, d), date: d, time: '', extra: fmtDay(d, { day: 'numeric', month: 'short' }) })).join('') : '<p class="anaEmpty">' + t('No payments this month yet.', 'Todavía no hay pagos este mes.') + '</p>') + '</div>';
    if (D.bills.length) h += '<div class="anaCard"><h3>' + t('All payments', 'Todos los pagos') + '</h3>' + D.bills.map(b => '<div class="anaRow bill" data-edit="bill" data-id="' + esc(b.id) + '"><span class="anaIc">' + bsvg(b.type) + '</span><span class="anaTx"><b>' + esc(b.name || t(...BILLS[b.type] || BILLS.other)) + '</b><small>' + kidTag(b.kid) + esc(billWhen(b)) + '</small></span>' + (b.freq === 'once' ? '' : '<span class="anaHist">' + [5, 4, 3, 2, 1, 0].map(i => { const m = new Date(now.getFullYear(), now.getMonth() - i, 1), k = monthKey(m); return '<i class="' + ((b.paid || {})[k] ? 'on' : '') + '" title="' + esc(fmtDay(m, { month: 'short' })) + '"></i>'; }).join('') + '</span>') + '</div>').join('') + '<p class="anaHint">' + t('The dots show the last 6 months. Filled means paid.', 'Los puntos son los últimos 6 meses. Lleno es pagado.') + '</p></div>';
    h += '<div class="anaQuick"><button data-new="bill">+ ' + t('Add a payment', 'Agregar pago') + '</button></div>';
    return h;
  }
  const PH = () => ({ period: t('Period', 'Periodo'), fertile: t('Fertile days (estimate)', 'Días fértiles (aprox.)'), pre: t('Days before the period', 'Días antes del periodo'), follicular: t('After the period', 'Después del periodo'), luteal: t('Second half of the cycle', 'Segunda mitad del ciclo') });
  const TIPS = () => ({
    period: t('Heat on the belly, rest and water help with cramps. Foods with iron (beans, greens, meat) help you get your energy back.', 'Calor en la panza, descanso y agua ayudan con los cólicos. Comidas con hierro (frijoles, hojas verdes, carne) ayudan a recuperar energía.'),
    pre: t('Energy can dip these days. Plan lighter evenings, keep snacks and pads ready in your bag.', 'La energía puede bajar estos días. Planea noches tranquilas y ten toallas y algo de comer en el bolso.'),
    fertile: t('These dates are an estimate from your past cycles. They are not a reliable way to avoid or plan a pregnancy.', 'Estas fechas son un cálculo con tus ciclos pasados. No sirven como método seguro para evitar o buscar un embarazo.'),
    follicular: t('Energy usually rises after the period. A good time for errands and bigger tasks.', 'La energía suele subir después del periodo. Buen momento para mandados y tareas grandes.'),
    luteal: t('Sleep and regular meals help keep mood and energy steady.', 'Dormir bien y comer a sus horas ayuda a mantener el ánimo y la energía.')
  });
  function vCycle() {
    const c = cycleInfo(), now = today(), k = ymd(now), log = D.cycle.log[k] || {};
    let h = head(t('Cycle', 'Ciclo'), t('Only on this phone', 'Solo en este teléfono'));
    if (!c.last) h += '<div class="anaCard anaStart"><b>' + t('When did your last period start?', '¿Cuándo empezó tu último periodo?') + '</b><p>' + t('Add the first day of your last period. With two or more, the dates get more accurate.', 'Agrega el primer día de tu último periodo. Con dos o más, las fechas salen más exactas.') + '</p></div>';
    else {
      const n = days(now, c.next), p = phase(c);
      h += '<div class="anaCard anaCycle"><span class="anaRing big" style="--p:' + Math.min(1, c.dayOf / c.len) + '"><strong class="anaNum">' + c.dayOf + '</strong><em>' + t('day', 'día') + '</em></span><div><small>' + esc(PH()[p] || '') + '</small><b>' + (n > 0 ? t('Next period ≈ ', 'Próximo periodo ≈ ') + esc(fmtDay(c.next)) : n === 0 ? t('Period may start today', 'El periodo podría empezar hoy') : t('Late by ' + -n + ' days', 'Atrasado ' + -n + ' días')) + '</b><small>' + t('Cycle ', 'Ciclo de ') + c.len + t(' days · period ', ' días · periodo de ') + c.per + t(' days', ' días') + '</small></div></div>';
      h += '<div class="anaStrip">' + Array.from({ length: 35 }, (_, i) => { const d = add(now, i - 3), ph = phase(c, d) || ''; return '<span class="' + ph + (i === 3 ? ' now' : '') + '"><small>' + WD()[d.getDay()].slice(0, 1) + '</small><b>' + d.getDate() + '</b></span>'; }).join('') + '</div><p class="anaHint anaLegend"><i class="period"></i>' + t('Period', 'Periodo') + ' <i class="fertile"></i>' + t('Fertile (estimate)', 'Fértil (aprox.)') + ' <i class="pre"></i>' + t('Before period', 'Antes del periodo') + '</p>';
      if (p && TIPS()[p]) h += '<div class="anaCard anaTip"><b>' + t('For these days', 'Para estos días') + '</b><p>' + TIPS()[p] + '</p></div>';
      if (c.irregular) h += '<p class="anaHint">' + t('Your cycles change a lot in length, so the dates are rougher. If that is new for you, it is worth mentioning to your doctor.', 'Tus ciclos cambian bastante de duración, así que las fechas son menos exactas. Si eso es nuevo para ti, vale la pena comentarlo con tu doctor.') + '</p>';
    }
    h += '<div class="anaBtns"><button class="anaPri" data-a="start" data-d="' + k + '">' + t('My period started today', 'Hoy empezó mi periodo') + '</button><button data-a="startOther">' + t('Another day', 'Otro día') + '</button></div>';
    h += '<div class="anaCard"><h3>' + t('How I feel today', 'Cómo me siento hoy') + '</h3><div class="anaChips">' + FLOW.map(([v, e, s]) => '<button data-a="flow" data-v="' + v + '" aria-pressed="' + (log.flow === v) + '">' + t(e, s) + '</button>').join('') + '</div><div class="anaChips">' + SYM.map(([v, e, s]) => '<button data-a="sym" data-v="' + v + '" aria-pressed="' + (log.sym || []).includes(v) + '">' + t(e, s) + '</button>').join('') + '</div><textarea data-a="clog" rows="2" placeholder="' + t('Note for today (optional)', 'Nota de hoy (opcional)') + '">' + esc(log.note || '') + '</textarea></div>';
    const past = c.starts.slice(-8).reverse();
    if (past.length) h += '<div class="anaCard"><h3>' + t('Past periods', 'Periodos anteriores') + '</h3>' + past.map((s, i) => { const prev = c.starts[c.starts.indexOf(s) - 1]; return '<div class="anaRow"><span class="anaIc">' + svg('flower') + '</span><span class="anaTx"><b>' + esc(fmtDay(parse(s), { day: 'numeric', month: 'long', year: 'numeric' })) + '</b>' + (prev ? '<small>' + t('Cycle of ', 'Ciclo de ') + days(parse(prev), parse(s)) + t(' days', ' días') + '</small>' : '') + '</span><button class="anaX" data-a="unstart" data-d="' + s + '" aria-label="' + t('Remove', 'Quitar') + '">×</button></div>'; }).join('') + '</div>';
    h += '<div class="anaCard"><h3>' + t('Settings', 'Ajustes') + '</h3><label class="anaField">' + t('Period usually lasts (days)', 'El periodo suele durar (días)') + '<input type="number" min="2" max="10" inputmode="numeric" data-a="per" value="' + esc(c.per) + '"></label><label class="anaField">' + t('Cycle length (leave empty to use your average)', 'Duración del ciclo (vacío para usar tu promedio)') + '<input type="number" min="18" max="45" inputmode="numeric" data-a="fixed" value="' + esc(D.cycle.fixed || '') + '" placeholder="' + c.len + '"></label></div>';
    h += '<p class="anaHint">' + t('Dates are estimates from your own entries, not medical advice. Very painful, very heavy or missed periods are worth checking with a doctor.', 'Las fechas son cálculos con tus propios datos, no consejo médico. Periodos muy dolorosos, muy abundantes o que no llegan vale la pena revisarlos con un doctor.') + '</p>';
    return h;
  }
  function vNotes() {
    let h = head(t('Notes', 'Notas'), t('Lists and reminders', 'Listas y recordatorios'));
    const open = D.notes.filter(n => !n.done).sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1), done = D.notes.filter(n => n.done);
    h += '<div class="anaNew"><input data-a="quicknote" placeholder="' + t('Write a note and press enter', 'Escribe una nota y presiona enter') + '" enterkeyhint="done"><button class="anaPri" data-a="addnote">+</button></div>';
    h += '<div class="anaCard">' + (open.length ? open.map(n => '<div class="anaRow note"><button class="anaCheck" data-a="done" data-id="' + esc(n.id) + '" aria-label="' + t('Done', 'Hecho') + '"></button><span class="anaTx" data-edit="note" data-id="' + esc(n.id) + '"><b>' + esc(n.text) + '</b>' + (n.date ? '<small>' + esc(fmtDay(parse(n.date)) + (n.time ? ' · ' + fmtTime(n.time) : '')) + '</small>' : '') + '</span></div>').join('') : '<p class="anaEmpty">' + t('No notes. Use them for shopping lists, things to buy for school or calls to make.', 'Sin notas. Úsalas para la lista del súper, cosas para la escuela o llamadas pendientes.') + '</p>') + '</div>';
    if (done.length) h += '<div class="anaCard anaDone"><h3>' + t('Done', 'Hechas') + '</h3>' + done.slice(-15).reverse().map(n => '<div class="anaRow note"><button class="anaCheck ok" data-a="done" data-id="' + esc(n.id) + '">✓</button><span class="anaTx"><b>' + esc(n.text) + '</b></span><button class="anaX" data-a="delnote" data-id="' + esc(n.id) + '" aria-label="' + t('Delete', 'Borrar') + '">×</button></div>').join('') + '<button class="anaGhost" data-a="cleardone">' + t('Clear finished notes', 'Borrar las terminadas') + '</button></div>';
    return h;
  }
  function vMore() {
    const canBadge = 'setAppBadge' in navigator;
    let h = head(t('More', 'Más'), t('Reminders, backup and privacy', 'Recordatorios, respaldo y privacidad'));
    h += '<div class="anaCard"><h3>' + svg('week') + t('Reminders on your iPhone', 'Recordatorios en tu iPhone') + '</h3><p>' + t('A web app on iPhone can’t send alerts on its own while it is closed. To get real alerts, add everything to the phone’s Calendar: payments warn you the days you chose before, activities 30 minutes before.', 'Una app web en iPhone no puede mandar avisos sola mientras está cerrada. Para recibir avisos de verdad, agrega todo al Calendario del teléfono: los pagos avisan los días que elegiste antes y las actividades 30 minutos antes.') + '</p><button class="anaPri wide" data-a="ics">' + t('Add everything to Calendar', 'Agregar todo al Calendario') + '</button><p class="anaHint">' + t('If you change something later, add it again. Calendar may show the old ones too; you can delete them there.', 'Si cambias algo después, agrégalo otra vez. El Calendario puede mostrar también los anteriores; los puedes borrar ahí.') + '</p><label class="anaSwitch"><input type="checkbox" data-a="discreet"' + (D.opt.discreet ? ' checked' : '') + '><span>' + t('Write cycle dates in Calendar as a flower only (🌸)', 'Escribir las fechas del ciclo en el Calendario solo con una flor (🌸)') + '</span></label>' +
      (canBadge ? '<label class="anaSwitch"><input type="checkbox" data-a="badge"' + (D.opt.badge ? ' checked' : '') + '><span>' + t('Show a number on the app icon for payments due and today’s activities', 'Mostrar un número en el ícono de la app con pagos por vencer y actividades de hoy') + '</span></label>' : '') + '</div>';
    h += '<div class="anaCard"><h3>' + svg('lock') + t('Privacy', 'Privacidad') + '</h3><p>' + t('Everything you write here is saved only on this phone. It is not uploaded and does not pass to other phones. The PIN keeps casual eyes out, but it is not strong protection: anyone who has this phone unlocked and knows the PIN can see it.', 'Todo lo que escribes aquí se guarda solo en este teléfono. No se sube a internet y no pasa a otros teléfonos. El PIN evita que otros miren por casualidad, pero no es una protección fuerte: quien tenga este teléfono desbloqueado y sepa el PIN lo puede ver.') + '</p><button data-a="pin">' + t('Change my PIN', 'Cambiar mi PIN') + '</button></div>';
    h += '<div class="anaCard"><h3>' + svg('notes') + t('Backup', 'Respaldo') + '</h3><p>' + t('Save a copy as a file to keep it safe or move it to a new phone. Keep the file private.', 'Guarda una copia como archivo para tenerla segura o pasarla a un teléfono nuevo. Guarda el archivo en privado.') + '</p><div class="anaBtns"><button data-a="export">' + t('Save a copy', 'Guardar copia') + '</button><label class="anaFile">' + t('Restore from a copy', 'Restaurar copia') + '<input type="file" accept=".json,application/json" data-a="import"></label></div></div>';
    h += '<button class="anaGhost danger" data-a="wipe">' + t('Delete all of Ana’s data on this phone', 'Borrar todos los datos de Ana en este teléfono') + '</button>';
    return h;
  }

  /* ---------- add and edit ---------- */
  let sheet = null;
  function closeSheet() { sheet?.remove(); sheet = null; }
  function openSheet(title, html, onSave, onDelete, extra = '') {
    closeSheet();
    sheet = document.createElement('div'); sheet.className = 'anaSheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
    sheet.innerHTML = '<form class="anaPanel" novalidate><div class="anaGrab"></div><h3>' + esc(title) + '</h3>' + html + '<div class="anaBtns">' + (onDelete ? '<button type="button" class="anaGhost danger" data-s="del">' + t('Delete', 'Borrar') + '</button>' : '') + extra + '<button type="button" data-s="cancel">' + t('Cancel', 'Cancelar') + '</button><button type="submit" class="anaPri">' + t('Save', 'Guardar') + '</button></div></form>';
    sec.appendChild(sheet);
    const f = sheet.querySelector('form');
    f.onsubmit = e => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); v._days = [...f.querySelectorAll('[name=wd]:checked')].map(x => +x.value); if (onSave(v, f) === false) return; save(); closeSheet(); render(); };
    sheet.addEventListener('click', e => { if (e.target === sheet || e.target.dataset.s === 'cancel') closeSheet(); if (e.target.dataset.s === 'del' && confirm(t('Delete this?', '¿Borrar esto?'))) { onDelete(); save(); closeSheet(); render(); } if (e.target.dataset.s === 'ics1') e.target.dispatchEvent(new CustomEvent('ana-ics', { bubbles: true })); });
    setTimeout(() => f.querySelector('input:not([type=hidden]),select,textarea')?.focus({ preventScroll: true }), 60);
    return f;
  }
  const field = (label, input) => '<label class="anaField">' + label + input + '</label>';
  const inp = (name, val, type = 'text', more = '') => '<input name="' + name + '" type="' + type + '" value="' + esc(val ?? '') + '" ' + more + '>';
  const kidSelect = (sel, none = true) => '<select name="kid">' + (none ? '<option value="">' + t('— No kid —', '— Ningún niño —') + '</option>' : '') + D.kids.map(k => '<option value="' + esc(k.id) + '"' + (k.id === sel ? ' selected' : '') + '>' + esc(k.name) + '</option>').join('') + '</select>';
  function editKid(id) {
    const k = kid(id) || { id: uid(), name: '', color: COLORS[D.kids.length % COLORS.length], bday: '' }, isNew = !kid(id);
    openSheet(isNew ? t('Add a kid', 'Agregar hijo/a') : k.name,
      field(t('Name', 'Nombre'), inp('name', k.name, 'text', 'required maxlength="30" autocomplete="off"')) +
      '<div class="anaField">' + t('Color', 'Color') + '<div class="anaColors">' + COLORS.map(c => '<label><input type="radio" name="color" value="' + c + '"' + (c === k.color ? ' checked' : '') + '><i style="--c:' + c + '"></i></label>').join('') + '</div></div>' +
      '<div class="anaTwo">' + field(t('Age', 'Edad'), inp('age', k.age ?? '', 'number', 'inputmode="numeric" min="0" max="25"')) + field(t('Birthday (optional)', 'Cumpleaños (opcional)'), inp('bday', k.bday, 'date')) + '</div><p class="anaHint">' + t('With the birthday, the age updates by itself and you get a reminder a week before.', 'Con el cumpleaños, la edad se actualiza sola y te avisa una semana antes.') + '</p>',
      v => { if (!v.name.trim()) { toast(t('Write a name', 'Escribe un nombre')); return false; } Object.assign(k, { name: v.name.trim(), color: v.color || k.color, bday: v.bday || '', age: v.age === '' ? '' : Math.max(0, Math.round(+v.age)) }); if (isNew) D.kids.push(k); },
      isNew ? null : () => { D.kids = D.kids.filter(x => x.id !== k.id); D.acts.forEach(a => { if (a.kid === k.id) a.kid = ''; }); D.bills.forEach(b => { if (b.kid === k.id) b.kid = ''; }); });
  }
  function editAct(id, kidId) {
    const a = D.acts.find(x => x.id === id) || { id: uid(), kid: kidId || '', title: '', kind: 'weekly', days: [], date: ymd(today()), time: '', end: '', place: '', notes: '', until: '' }, isNew = !D.acts.find(x => x.id === id);
    const f = openSheet(isNew ? t('New activity', 'Nueva actividad') : a.title,
      field(t('What', 'Qué'), inp('title', a.title, 'text', 'required maxlength="60" placeholder="' + t('Swimming, football, dentist…', 'Natación, fútbol, dentista…') + '"')) +
      field(t('Who', 'Quién'), kidSelect(a.kid)) +
      '<div class="anaSeg"><label><input type="radio" name="kind" value="weekly"' + (a.kind !== 'once' ? ' checked' : '') + '><span>' + t('Every week', 'Cada semana') + '</span></label><label><input type="radio" name="kind" value="once"' + (a.kind === 'once' ? ' checked' : '') + '><span>' + t('One day', 'Un día') + '</span></label></div>' +
      '<div class="anaField anaWeekly">' + t('Days', 'Días') + '<div class="anaWd">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<label><input type="checkbox" name="wd" value="' + d + '"' + ((a.days || []).includes(d) ? ' checked' : '') + '><span>' + WD()[d] + '</span></label>').join('') + '</div></div>' +
      '<div class="anaOnce">' + field(t('Date', 'Fecha'), inp('date', a.date, 'date')) + '</div>' +
      '<div class="anaTwo">' + field(t('Starts', 'Empieza'), inp('time', a.time, 'time')) + field(t('Ends', 'Termina'), inp('end', a.end, 'time')) + '</div>' +
      field(t('Where', 'Dónde'), inp('place', a.place, 'text', 'maxlength="60"')) +
      '<div class="anaWeekly">' + field(t('Until (optional, e.g. end of school year)', 'Hasta (opcional, ej. fin de curso)'), inp('until', a.until, 'date')) + '</div>' +
      field(t('Notes (what to bring, who picks up)', 'Notas (qué llevar, quién recoge)'), '<textarea name="notes" rows="2" maxlength="300">' + esc(a.notes) + '</textarea>'),
      v => { if (!v.title.trim()) { toast(t('Write what it is', 'Escribe qué es')); return false; } if (v.kind === 'weekly' && !v._days.length) { toast(t('Pick at least one day', 'Elige al menos un día')); return false; } if (v.kind === 'once' && !v.date) { toast(t('Pick the date', 'Elige la fecha')); return false; }
        Object.assign(a, { title: v.title.trim(), kid: v.kid, kind: v.kind, days: v._days, date: v.date, time: v.time, end: v.end, place: v.place.trim(), until: v.until, notes: v.notes.trim() }); if (isNew) { a.from = ymd(today()); D.acts.push(a); } },
      isNew ? null : () => { D.acts = D.acts.filter(x => x.id !== a.id); }, isNew ? '' : '<button type="button" data-s="ics1">' + t('Add to Calendar', 'Al Calendario') + '</button>');
    const sync = () => { const once = f.kind.value === 'once'; f.querySelectorAll('.anaWeekly').forEach(e => e.hidden = once); f.querySelectorAll('.anaOnce').forEach(e => e.hidden = !once); };
    f.addEventListener('change', sync); sync();
    f.addEventListener('ana-ics', () => download(ics([evAct(a)]), 'ana-' + slug(a.title) + '.ics'));
  }
  function editBill(id) {
    const b = D.bills.find(x => x.id === id) || { id: uid(), type: 'school', name: '', kid: '', amount: '', cur: '₡', freq: 'monthly', day: 1, date: ymd(today()), remind: 3, notes: '', paid: {} }, isNew = !D.bills.find(x => x.id === id);
    const f = openSheet(isNew ? t('New payment', 'Nuevo pago') : (b.name || t(...BILLS[b.type])),
      field(t('Type', 'Tipo'), '<select name="type">' + Object.entries(BILLS).map(([k, [e, s]]) => '<option value="' + k + '"' + (k === b.type ? ' selected' : '') + '>' + t(e, s) + '</option>').join('') + '</select>') +
      field(t('Name (optional)', 'Nombre (opcional)'), inp('name', b.name, 'text', 'maxlength="50" placeholder="' + t('School monthly fee, ICE, AyA…', 'Mensualidad escuela, ICE, AyA…') + '"')) +
      '<div class="anaKidField">' + field(t('For which kid', 'Para cuál hijo/a'), kidSelect(b.kid)) + '</div>' +
      '<div class="anaTwo">' + field(t('Amount', 'Monto'), inp('amount', b.amount, 'number', 'inputmode="decimal" min="0" step="any"')) + field(t('Currency', 'Moneda'), '<select name="cur"><option' + (b.cur !== '$' ? ' selected' : '') + '>₡</option><option' + (b.cur === '$' ? ' selected' : '') + '>$</option></select>') + '</div>' +
      '<div class="anaSeg"><label><input type="radio" name="freq" value="monthly"' + (b.freq !== 'once' ? ' checked' : '') + '><span>' + t('Every month', 'Cada mes') + '</span></label><label><input type="radio" name="freq" value="once"' + (b.freq === 'once' ? ' checked' : '') + '><span>' + t('One time', 'Una vez') + '</span></label></div>' +
      '<div class="anaMonthly">' + field(t('Due on day of the month', 'Vence el día del mes'), inp('day', b.day, 'number', 'inputmode="numeric" min="1" max="31"')) + '</div>' +
      '<div class="anaOnce">' + field(t('Due date', 'Fecha de pago'), inp('date', b.date, 'date')) + '</div>' +
      field(t('Remind me this many days before', 'Avisarme estos días antes'), inp('remind', b.remind, 'number', 'inputmode="numeric" min="0" max="30"')) +
      field(t('Notes (account number stays out of here)', 'Notas (sin números de cuenta)'), '<textarea name="notes" rows="2" maxlength="300">' + esc(b.notes) + '</textarea>'),
      v => { const day = Math.round(+v.day); if (v.freq !== 'once' && !(day >= 1 && day <= 31)) { toast(t('Day must be 1 to 31', 'El día debe ser de 1 a 31')); return false; } if (v.freq === 'once' && !v.date) { toast(t('Pick the date', 'Elige la fecha')); return false; }
        Object.assign(b, { type: v.type, name: v.name.trim(), kid: v.type === 'school' || v.kid ? v.kid : '', amount: v.amount === '' ? '' : Math.max(0, +v.amount), cur: v.cur, freq: v.freq, day: day || 1, date: v.date, remind: Math.min(30, Math.max(0, Math.round(+v.remind || 0))), notes: v.notes.trim() }); if (isNew) { if (b.freq !== 'once') { const n = today(); b.start = ymd(new Date(n.getFullYear(), n.getMonth(), 1)); } D.bills.push(b); } },
      isNew ? null : () => { D.bills = D.bills.filter(x => x.id !== b.id); }, isNew ? '' : '<button type="button" data-s="ics1">' + t('Add to Calendar', 'Al Calendario') + '</button>');
    const sync = () => { const once = f.freq.value === 'once'; f.querySelector('.anaMonthly').hidden = once; f.querySelector('.anaOnce').hidden = !once; };
    f.addEventListener('change', sync); sync();
    f.addEventListener('ana-ics', () => download(ics([evBill(b)]), 'ana-' + slug(b.name || b.type) + '.ics'));
  }
  function editNote(id) {
    const n = D.notes.find(x => x.id === id) || { id: uid(), text: '', date: '', time: '', done: false }, isNew = !D.notes.find(x => x.id === id);
    openSheet(isNew ? t('New reminder', 'Nuevo recordatorio') : t('Reminder', 'Recordatorio'),
      field(t('What', 'Qué'), '<textarea name="text" rows="2" maxlength="300" required>' + esc(n.text) + '</textarea>') +
      '<div class="anaTwo">' + field(t('Day (optional)', 'Día (opcional)'), inp('date', n.date, 'date')) + field(t('Time', 'Hora'), inp('time', n.time, 'time')) + '</div>',
      v => { if (!v.text.trim()) { toast(t('Write the reminder', 'Escribe el recordatorio')); return false; } Object.assign(n, { text: v.text.trim(), date: v.date, time: v.time }); if (isNew) D.notes.push(n); },
      isNew ? null : () => { D.notes = D.notes.filter(x => x.id !== n.id); });
  }
  function pickStart() {
    openSheet(t('First day of the period', 'Primer día del periodo'), field(t('Date', 'Fecha'), inp('date', ymd(today()), 'date', 'max="' + ymd(today()) + '" required')), v => { if (!v.date) return false; addStart(v.date); });
  }
  function addStart(s) { if (!D.cycle.starts.includes(s)) D.cycle.starts.push(s); D.cycle.starts.sort(); toast(t('Saved', 'Guardado')); }
  function changePin() {
    openSheet(t('Change my PIN', 'Cambiar mi PIN'), field(t('New 4-digit PIN', 'Nuevo PIN de 4 dígitos'), '<input name="p1" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off">') + field(t('Write it again', 'Escríbelo otra vez'), '<input name="p2" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off">') + '<p class="anaHint">' + t('The new PIN works only on this phone. If you forget it, the data can only be reached by deleting this phone’s website data.', 'El nuevo PIN funciona solo en este teléfono. Si lo olvidas, solo se recupera el acceso borrando los datos del sitio en el teléfono.') + '</p>',
      (v, f) => { if (!/^\d{4}$/.test(v.p1) || v.p1 !== v.p2) { toast(t('The two PINs must be the same 4 digits', 'Los dos PIN deben ser los mismos 4 dígitos')); return false; } sha(SALT + v.p1).then(h => { D.opt.pin = h; save(); toast(t('PIN changed', 'PIN cambiado')); }); });
  }

  /* ---------- calendar file ---------- */
  const slug = s => String(s || 'ana').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'ana';
  const icsText = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const dt = (date, time) => date.replace(/-/g, '') + (time ? 'T' + time.replace(':', '') + '00' : '');
  const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const nextWd = (from, list) => { for (let i = 0; i < 7; i++) { const d = add(from, i); if (list.includes(d.getDay())) return d; } return from; };
  function alarm(trigger, text) { return ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(text), 'TRIGGER:' + trigger, 'END:VALARM']; }
  const dayAlarm = n => n > 0 ? '-PT' + (n * 24 - 9) + 'H' : 'PT9H';
  function evAct(a) {
    const k = kid(a.kid), title = (k ? k.name + ': ' : '') + a.title;
    const start = a.kind === 'once' ? a.date : ymd(nextWd(today(), a.days || []));
    const L = ['BEGIN:VEVENT', 'UID:act-' + a.id + '@kikeworld-ana', 'SUMMARY:' + icsText(title)];
    if (a.time) { L.push('DTSTART:' + dt(start, a.time)); L.push('DTEND:' + dt(start, a.end && a.end > a.time ? a.end : (pad2(Math.min(23, +a.time.slice(0, 2) + 1)) + a.time.slice(2)))); }
    else { L.push('DTSTART;VALUE=DATE:' + dt(start)); L.push('DTEND;VALUE=DATE:' + dt(ymd(add(parse(start), 1)))); }
    if (a.kind !== 'once') L.push('RRULE:FREQ=WEEKLY;BYDAY=' + (a.days || []).map(d => BYDAY[d]).join(',') + (a.until ? ';UNTIL=' + dt(a.until) + 'T235959' : ''));
    if (a.place) L.push('LOCATION:' + icsText(a.place)); if (a.notes) L.push('DESCRIPTION:' + icsText(a.notes));
    L.push(...alarm(a.time ? '-PT30M' : 'PT8H', title), 'END:VEVENT'); return L;
  }
  function evBill(b) {
    const k = kid(b.kid), title = (BICON[b.type] || '🧾') + ' ' + t('Pay ', 'Pagar ') + (b.name || t(...BILLS[b.type] || BILLS.other)) + (k ? ' (' + k.name + ')' : '') + (money(b.amount, b.cur) ? ' ' + money(b.amount, b.cur) : '');
    let start; if (b.freq === 'once') start = b.date; else { const n = today(); let d = new Date(n.getFullYear(), n.getMonth(), Math.min(b.day, new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate())); if (d < n) d = new Date(n.getFullYear(), n.getMonth() + 1, Math.min(b.day, new Date(n.getFullYear(), n.getMonth() + 2, 0).getDate())); start = ymd(d); }
    const L = ['BEGIN:VEVENT', 'UID:bill-' + b.id + '@kikeworld-ana', 'SUMMARY:' + icsText(title), 'DTSTART;VALUE=DATE:' + dt(start), 'DTEND;VALUE=DATE:' + dt(ymd(add(parse(start), 1)))];
    if (b.freq !== 'once') L.push(b.day > 28 ? 'RRULE:FREQ=MONTHLY;BYMONTHDAY=' + Math.min(+b.day, 28) + ',' + [29, 30, 31].filter(x => x <= b.day).join(',') + ';BYSETPOS=-1' : 'RRULE:FREQ=MONTHLY;BYMONTHDAY=' + b.day);
    if (b.notes) L.push('DESCRIPTION:' + icsText(b.notes));
    L.push(...alarm(dayAlarm(+b.remind || 0), title)); if (+b.remind > 0) L.push(...alarm(dayAlarm(0), title)); L.push('END:VEVENT'); return L;
  }
  function ics(events) {
    const now = new Date(), stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kike World//Ana//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Ana'];
    for (const e of events) lines.push(...e.slice(0, 2), 'DTSTAMP:' + stamp, ...e.slice(2));
    lines.push('END:VCALENDAR');
    const fold = l => { const out = []; let s = l; while (new TextEncoder().encode(s).length > 73) { let n = 73; while (new TextEncoder().encode(s.slice(0, n)).length > 73) n--; if (/[\uD800-\uDBFF]/.test(s[n - 1])) n--; out.push(s.slice(0, n)); s = ' ' + s.slice(n); } out.push(s); return out.join('\r\n'); };
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  function allEvents() {
    const ev = [...D.acts.filter(a => a.kind !== 'once' || a.date >= ymd(today())).map(evAct), ...D.bills.filter(b => b.freq !== 'once' || b.date >= ymd(today())).map(evBill)];
    for (const n of D.notes) if (!n.done && n.date && n.date >= ymd(today())) { const L = ['BEGIN:VEVENT', 'UID:note-' + n.id + '@kikeworld-ana', 'SUMMARY:📝 ' + icsText(n.text)]; if (n.time) L.push('DTSTART:' + dt(n.date, n.time), 'DTEND:' + dt(n.date, n.time)); else L.push('DTSTART;VALUE=DATE:' + dt(n.date), 'DTEND;VALUE=DATE:' + dt(ymd(add(parse(n.date), 1)))); L.push(...alarm(n.time ? '-PT15M' : 'PT8H', n.text), 'END:VEVENT'); ev.push(L); }
    for (const k of D.kids) if (k.bday) { const b0 = parse(k.bday), n = today(); let b1 = new Date(n.getFullYear(), b0.getMonth(), b0.getDate()); if (b1 < n) b1 = new Date(n.getFullYear() + 1, b0.getMonth(), b0.getDate()); ev.push(['BEGIN:VEVENT', 'UID:bday-' + k.id + '@kikeworld-ana', 'SUMMARY:🎂 ' + icsText(t('Birthday: ', 'Cumpleaños: ') + k.name), 'DTSTART;VALUE=DATE:' + dt(ymd(b1)), 'DTEND;VALUE=DATE:' + dt(ymd(add(b1, 1))), 'RRULE:FREQ=YEARLY', ...alarm('-PT' + (7 * 24 - 9) + 'H', t('Birthday in a week: ', 'Cumpleaños en una semana: ') + k.name), 'END:VEVENT']); }
    const c = cycleInfo();
    if (c.last) for (let i = 0, s = c.next; i < 6; i++, s = add(s, c.len)) { if (days(today(), s) < 0) continue; const title = D.opt.discreet ? '🌸' : t('Period (estimate)', 'Periodo (aprox.)'); ev.push(['BEGIN:VEVENT', 'UID:cycle-' + ymd(s) + '@kikeworld-ana', 'SUMMARY:' + icsText(title), 'DTSTART;VALUE=DATE:' + dt(ymd(s)), 'DTEND;VALUE=DATE:' + dt(ymd(add(s, c.per))), 'TRANSP:TRANSPARENT', ...alarm(dayAlarm(2), title), 'END:VEVENT']); }
    return ev;
  }
  function download(text, name, type = 'text/calendar') {
    const blob = new Blob([text], { type: type + ';charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60e3);
  }

  /* ---------- small helpers ---------- */
  let toastTimer = 0;
  function toast(msg) { const e = sec.querySelector('.anaToast'); if (!e) return; e.textContent = msg; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 2200); }
  const tLog = () => { const k = ymd(today()); return D.cycle.log[k] || (D.cycle.log[k] = {}); };
  function trimLog() { const keys = Object.keys(D.cycle.log).sort(); for (const k of keys) { const v = D.cycle.log[k]; if (!v.flow && !(v.sym || []).length && !v.note) delete D.cycle.log[k]; } const left = Object.keys(D.cycle.log).sort(); while (left.length > 400) delete D.cycle.log[left.shift()]; }

  /* ---------- taps ---------- */
  sec.addEventListener('click', e => {
    const k = e.target.closest('[data-k]'); if (k && !open) { key(k.dataset.k); return; }
    if (e.target.closest('.anaSheet')) return;
    const n = e.target.closest('[data-new]'); if (n) { const w = n.dataset.new; if (w === 'kid') editKid(); else if (w === 'act') editAct(null, n.dataset.kid); else if (w === 'bill') editBill(); else editNote(); return; }
    const a = e.target.closest('[data-a]'), act = a?.dataset.a;
    if (act === 'leave') { window.KWShell?.go('home'); return; }
    if (act === 'lock') { lock(); return; }
    if (act === 'tab') { tab = a.dataset.t; if (tab === 'week') weekStart = null; render(); sec.querySelector('.anaBody').scrollTop = 0; return; }
    if (act === 'wk') { const v = +a.dataset.n; weekStart = v ? add(weekStart, v) : null; render(); return; }
    if (act === 'pay') { const b = D.bills.find(x => x.id === a.dataset.id); if (!b) return; const d = parse(a.dataset.d), key2 = billKey(b, d); b.paid = b.paid || {}; if (b.paid[key2]) delete b.paid[key2]; else { b.paid[key2] = ymd(today()); navigator.vibrate?.(20); } save(); render(); toast(b.paid[key2] ? t('Marked as paid', 'Marcado como pagado') : t('Marked as not paid', 'Marcado como no pagado')); return; }
    if (act === 'start') { addStart(a.dataset.d); save(); render(); return; }
    if (act === 'startOther') { pickStart(); return; }
    if (act === 'unstart') { if (!confirm(t('Remove this date?', '¿Quitar esta fecha?'))) return; D.cycle.starts = D.cycle.starts.filter(s => s !== a.dataset.d); save(); render(); return; }
    if (act === 'flow') { const l = tLog(); l.flow = l.flow === a.dataset.v ? '' : a.dataset.v; trimLog(); save(); render(); return; }
    if (act === 'sym') { const l = tLog(), s = new Set(l.sym || []); s.has(a.dataset.v) ? s.delete(a.dataset.v) : s.add(a.dataset.v); l.sym = [...s]; trimLog(); save(); render(); return; }
    if (act === 'addnote') { const i = sec.querySelector('[data-a=quicknote]'); if (i && i.value.trim()) { D.notes.push({ id: uid(), text: i.value.trim().slice(0, 300), done: false }); save(); render(); sec.querySelector('[data-a=quicknote]')?.focus(); } return; }
    if (act === 'done') { const x = D.notes.find(q => q.id === a.dataset.id); if (x) { x.done = !x.done; save(); render(); } return; }
    if (act === 'delnote') { D.notes = D.notes.filter(q => q.id !== a.dataset.id); save(); render(); return; }
    if (act === 'cleardone') { D.notes = D.notes.filter(q => !q.done); save(); render(); return; }
    if (act === 'ics') { const ev = allEvents(); if (!ev.length) { toast(t('Add activities or payments first', 'Primero agrega actividades o pagos')); return; } download(ics(ev), 'ana-recordatorios.ics'); toast(t('Open the file and tap Add All', 'Abre el archivo y toca Agregar todo')); return; }
    if (act === 'pin') { changePin(); return; }
    if (act === 'export') { download(JSON.stringify({ app: 'kw-ana', v: 1, at: new Date().toISOString(), data: D }, null, 1), 'ana-respaldo-' + ymd(today()) + '.json', 'application/json'); return; }
    if (act === 'wipe') { if (!confirm(t('Delete everything in Ana on this phone? This can’t be undone unless you saved a copy.', '¿Borrar todo lo de Ana en este teléfono? No se puede deshacer si no guardaste una copia.'))) return; D = blank(); save(); try { localStorage.removeItem(KEY); } catch (_) {} lock(); return; }
    const ed = e.target.closest('[data-edit]');
    if (ed && !e.target.closest('button')) { const w = ed.dataset.edit, id = ed.dataset.id; if (w === 'kid') editKid(id); else if (w === 'act') editAct(id); else if (w === 'bill') editBill(id); else if (w === 'note') editNote(id); }
  });
  sec.addEventListener('change', e => {
    const a = e.target.dataset.a; if (!a || !open) return;
    if (a === 'per') { D.cycle.period = Math.min(10, Math.max(2, Math.round(+e.target.value || 5))); save(); render(); }
    if (a === 'fixed') { const v = Math.round(+e.target.value); D.cycle.fixed = v >= 18 && v <= 45 ? v : 0; save(); render(); }
    if (a === 'clog') { tLog().note = e.target.value.trim().slice(0, 500); trimLog(); save(); }
    if (a === 'discreet') { D.opt.discreet = e.target.checked; save(); }
    if (a === 'badge') { D.opt.badge = e.target.checked; save(); }
    if (a === 'import') { const f = e.target.files?.[0]; if (!f) return; f.text().then(s => { const j = JSON.parse(s); if (j?.app !== 'kw-ana' || !j.data) throw 0; if (!confirm(t('Replace what is on this phone with the copy?', '¿Reemplazar lo de este teléfono con la copia?'))) return; D = Object.assign(blank(), j.data, { cycle: Object.assign(blank().cycle, j.data.cycle || {}), opt: Object.assign(blank().opt, j.data.opt || {}) }); save(); render(); toast(t('Copy restored', 'Copia restaurada')); }).catch(() => toast(t('That file is not an Ana copy', 'Ese archivo no es una copia de Ana'))); }
  });
  sec.addEventListener('keydown', e => { if (e.target.dataset?.a === 'quicknote' && e.key === 'Enter') { e.preventDefault(); sec.querySelector('[data-a=addnote]')?.click(); } if (e.key === 'Escape') closeSheet(); });
  addEventListener('keydown', e => { if (!open && sec.classList.contains('show') && !e.target.closest?.('input,textarea')) { if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('⌫'); } });
  new MutationObserver(() => { if (sec.classList.contains('show')) open ? (closeSheet(), render()) : lockScreen(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  badge();
  window.KWAna = { home: () => '<button class="anaHome" data-go="ana"><span class="anaHomeArt">' + svg('flower') + '</span><span class="anaHomeTx"><small>' + t('Private · PIN', 'Privado · PIN') + '</small><b>Ana</b><span>' + t('Week, kids’ activities, payments and cycle', 'Semana, actividades de los niños, pagos y ciclo') + '</span></span><i>' + svg('lock') + '</i></button>',
     open: () => window.KWShell?.go('ana'), calendarText: () => ics(allEvents()) };
})();
