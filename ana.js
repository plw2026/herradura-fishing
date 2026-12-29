/* Ana — a private organiser inside Kike World: the kids, the house, food, her cycle and everything else a mom keeps track of.
   Everything she types is kept only in this phone's storage. Nothing is uploaded or sent anywhere. Only a hash of the PIN is in this file. */
(() => {
  'use strict';
  if (window.KWAna) return;
  const main = document.querySelector('main'); if (!main) return;
  let sec = document.getElementById('v-ana');
  if (!sec) { sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-ana'; main.appendChild(sec); }
  if (!document.getElementById('anaStyle')) { const l = document.createElement('link'); l.id = 'anaStyle'; l.rel = 'stylesheet'; l.href = 'ana.css?v=5'; document.head.appendChild(l); }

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
  const BILLS = { school: ['School', 'Escuela'], light: ['Electricity', 'Luz'], water: ['Water', 'Agua'], internet: ['Internet', 'Internet'], phone: ['Phone', 'Teléfono'], gas: ['Gas', 'Gas'], rent: ['Rent', 'Alquiler'], maid: ['Housekeeper', 'Empleada'], subs: ['Subscription', 'Suscripción'], car: ['Car', 'Carro'], other: ['Other', 'Otro'] };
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
    lock: 'M6.5 10.5h11v10h-11zM9 10.5V7.5a3 3 0 0 1 6 0v3',
    gas: 'M8.5 3.5h7v3h-7zM7 6.5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2zM12 10.5s-2.5 2.3-2.5 4a2.5 2.5 0 0 0 5 0c0-1.7-2.5-4-2.5-4z',
    maid: 'M15.5 3 11 12M6.5 12h9l2 9h-13zM9.5 16v5M13 16v5',
    food: 'M3.5 11.5h17a8.5 8.5 0 0 1-17 0zM8 8.5c0-1.5 1-2 1-3.5M12 8.5c0-1.5 1-2 1-3.5M16 8.5c0-1.5 1-2 1-3.5',
    health: 'M12 20.5s-8-4.6-8-10.6A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 8 2.6c0 6-8 10.6-8 10.6zM12 10.5v5M9.5 13h5',
    shirt: 'M8.5 3.5 4 6l1.8 4.2 2.2-1v11.3h8V9.2l2.2 1L20 6l-4.5-2.5c-.5 1.7-1.9 2.7-3.5 2.7s-3-1-3.5-2.7z',
    cart: 'M3 4h2.2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.3h8.3a1.5 1.5 0 0 0 1.5-1.2L20.5 8H6.2M9.5 20.5h.01M17 20.5h.01',
    gift: 'M4 9.5h16v4H4zM5.5 13.5v7h13v-7M12 9.5v11M12 9.5C10.5 6 7.5 5.5 7.5 7.5S10 9.5 12 9.5zM12 9.5c1.5-3.5 4.5-4 4.5-2S14 9.5 12 9.5z',
    call: 'M5 3.5h3.5l1.5 4-2 1.5a11 11 0 0 0 7 7l1.5-2 4 1.5V19a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3 5.5a2 2 0 0 1 2-2z',
    pie: 'M11 3.6A8.5 8.5 0 1 0 20.4 13H11zM14 3.4V10h6.6A7 7 0 0 0 14 3.4z',
    syringe: 'M17.5 3.5l3 3M16 5l3 3M14.5 6.5 6.5 14.5l-1 4 4-1 8-8zM9 11l3 3M3.5 20.5l2-2',
    pill: 'M10.5 20.5a4.6 4.6 0 0 1-6.5-6.5l6-6a4.6 4.6 0 0 1 6.5 6.5zM7 11l6 6',
    camera: 'M4 7.5h3.5L9 5h6l1.5 2.5H20v12H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
    tools: 'M14.5 4.5a4 4 0 0 0 5 5l-9.5 9.5a2.1 2.1 0 0 1-3-3zM5 5l3 3',
    shield: 'M12 3l7.5 3v5.5c0 4.7-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.8-7.5-9.5V6zM9 12l2 2 4-4',
    search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20.5 20.5',
    speak: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
    stop: 'M7 7h10v10H7z',
    back: 'M15 5l-7 7 7 7',
    chev: 'M9 5l7 7-7 7',
    me: 'M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.6-4 3.6-6.5 7.5-6.5s6.9 2.5 7.5 6.5',
    book: 'M4 5.5c3-1 5.5-1 8 1 2.5-2 5-2 8-1v13c-3-1-5.5-1-8 1-2.5-2-5-2-8-1zM12 6.5v13',
    check: 'M5 12.5l4.5 4.5L19 7.5',
    trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20.5h7M10 17h4v3.5h-4z',
    route: 'M6 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 8.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17.5h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16',
    sos: 'M12 3l9.5 17h-19zM12 9.5v5M12 17.5h.01',
    car: 'M5 16.5h14v-4l-2-5H7l-2 5zM5 12.5h14M7.5 19.5v-3M16.5 19.5v-3M8 14.5h.01M16 14.5h.01',
    subs: 'M4 5.5h16v11H4zM9 20.5h6M12 16.5v4M10 8.5l4.5 2.5-4.5 2.5z',
    plus: 'M12 5v14M5 12h14'
  };
  P.cycle = P.flower; P.home = P.rent; P.bday = P.cake; P.house = P.tools; P.act = P.star; P.me2 = P.me;
  const svg = (k, c = '') => '<svg class="anaSvg ' + c + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (P[k] || P.other) + '"/></svg>';
  const bsvg = k => svg(P[k] ? k : 'other');
  const BICON = { school: '🎒', light: '💡', water: '💧', internet: '📶', phone: '📱', gas: '🔥', rent: '🏠', maid: '🧹', subs: '📺', car: '🚗', other: '🧾' };
  const SYM = [['cramps', 'Cramps', 'Cólicos'], ['head', 'Headache', 'Dolor de cabeza'], ['tired', 'Tired', 'Cansancio'], ['mood', 'Low mood', 'Ánimo bajo'], ['crave', 'Cravings', 'Antojos'], ['bloat', 'Bloating', 'Hinchazón'], ['skin', 'Skin', 'Granitos'], ['back', 'Back pain', 'Dolor de espalda']];
  const FLOW = [['light', 'Light', 'Leve'], ['medium', 'Medium', 'Normal'], ['heavy', 'Heavy', 'Abundante']];
  const DISHES = [['Gallo pinto', 'arroz, frijoles negros, cebolla, chile dulce, culantro, salsa Lizano, huevos'], ['Casado', 'arroz, frijoles, plátano maduro, lechuga, tomate, pollo'], ['Arroz con pollo', 'arroz, pollo, chile dulce, zanahoria, petit pois, culantro'], ['Sopa de frijoles', 'frijoles negros, huevos, cebolla, culantro'], ['Olla de carne', 'carne de res, papa, yuca, elote, chayote, zanahoria, plátano verde'], ['Picadillo de papa', 'papa, carne molida, cebolla, chile dulce, tortillas'], ['Pasta con carne', 'pasta, carne molida, salsa de tomate, queso'], ['Tacos', 'tortillas, pollo, repollo, salsa de tomate, natilla'], ['Pescado con ensalada', 'filete de pescado, limón, lechuga, tomate, pepino, arroz'], ['Sándwich de jamón y queso', 'pan, jamón, queso, mantequilla'], ['Wrap de pollo', 'tortillas de harina, pollo, lechuga, queso'], ['Frutas picadas', 'banano, papaya, piña, sandía'], ['Yogurt con granola', 'yogurt, granola, fresas']];
  const LUNCH = () => es() ? ['Sándwich de jamón y queso', 'Wrap de pollo', 'Pinto con huevo', 'Arroz con pollo', 'Pasta con queso', 'Frutas picadas', 'Yogurt con granola', 'Empanadas', 'Galletas y fruta', 'Tortilla con queso'] : ['Ham and cheese sandwich', 'Chicken wrap', 'Rice and beans with egg', 'Chicken and rice', 'Pasta with cheese', 'Cut fruit', 'Yogurt with granola', 'Empanadas', 'Crackers and fruit', 'Tortilla with cheese'];
  const SPEND = { food: ['Groceries', 'Súper'], out: ['Eating out', 'Comer fuera'], ride: ['Transport', 'Transporte'], health: ['Health', 'Salud'], kids: ['Kids', 'Niños'], clothes: ['Clothes', 'Ropa'], house: ['House', 'Casa'], other: ['Other', 'Otros'] };
  const DATES = [['car', 'Marchamo', 12], ['car', 'RTV (revisión técnica)', 12], ['car', 'Seguro del carro', 12], ['car', 'Cambio de aceite', 4], ['house', 'Tanque de gas', 1], ['house', 'Filtro de agua', 6], ['house', 'Fumigación', 6]];

  /* ---------- data, kept only on this phone ---------- */
  const KIDX = () => ({ health: { blood: '', allergies: '', meds: '', doctor: '', docPhone: '', dentist: '', dentPhone: '', ins: '', notes: '' }, shots: [], visits: [], sizes: { top: '', bottom: '', shoes: '', uniform: '', notes: '', updated: '' }, school: { name: '', grade: '', teacher: '', phone: '', email: '', notes: '' }, supplies: [], sevents: [], hw: [], grades: [], chores: [], stars: 0, reward: { text: '', goal: 20 }, pick: {}, medlog: [], memories: [] });
  const fixKid = k => { const x = KIDX(); for (const key of Object.keys(x)) { if (k[key] == null) k[key] = x[key]; else if (x[key] && typeof x[key] === 'object' && !Array.isArray(x[key])) k[key] = Object.assign(x[key], k[key]); } return k; };
  const blank = () => ({ kids: [], acts: [], bills: [], cycle: { starts: [], period: 5, fixed: 0, log: {} }, notes: [], opt: { badge: false, discreet: true, pin: '', sayCycle: false }, maid: { name: '', phone: '', days: [], notes: '', agui: {} }, budget: { income: [], spend: [] }, food: { menu: {}, lunch: {}, dishes: null, shop: [] }, people: [], contacts: [], dates: [], warr: [], appts: [], journal: [] });
  function load(s) {
    const out = Object.assign(blank(), s || {});
    for (const k of ['cycle', 'opt', 'maid', 'budget', 'food']) out[k] = Object.assign(blank()[k], (s || {})[k] || {});
    for (const k of ['kids', 'acts', 'bills', 'notes', 'people', 'contacts', 'dates', 'warr', 'appts', 'journal']) if (!Array.isArray(out[k])) out[k] = [];
    out.kids.forEach(fixKid);
    if (!Array.isArray(out.food.dishes)) out.food.dishes = DISHES.map(([name, ing]) => ({ id: uid(), name, ing }));
    return out;
  }
  let D = load(null);
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') D = load(s); } catch (_) {}
  function seedKids() { D.kids = [['Amanda', '#ff8fb1', 9], ['Enzo', '#6ec8ff', 6], ['Camila', '#ffc95c', 3]].map(([name, color, age]) => fixKid({ id: uid(), name, color, age, bday: '' })); }
  try { if (localStorage.getItem(KEY) === null) seedKids(); } catch (_) {}
  const ageOf = k => { if (k.bday) { const b = parse(k.bday), n = today(); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || n.getMonth() === b.getMonth() && n.getDate() < b.getDate()) a--; return a >= 0 ? a : ''; } return k.age ?? ''; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (_) { toast(t('This phone has no room to save', 'El teléfono no tiene espacio para guardar')); } badge(); };
  try { navigator.storage?.persist?.().catch(() => {}); } catch (_) {}
  const kid = id => D.kids.find(k => k.id === id);
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const splitList = s => String(s || '').split(/[,\n;]/).map(x => x.trim()).filter(Boolean);
  const bringList = a => splitList(a?.bring).slice(0, 8);
  const hhmm = () => { const n = new Date(); return pad2(n.getHours()) + ':' + pad2(n.getMinutes()); };
  const nextYearly = s => { if (!s) return null; const [, m, d] = s.split('-').map(Number), n = today(); let x = new Date(n.getFullYear(), m - 1, d); if (x < n) x = new Date(n.getFullYear() + 1, m - 1, d); return x; };
  const addMonths = (s, m) => { const d = parse(s); const x = new Date(d.getFullYear(), d.getMonth() + +m, 1); x.setDate(Math.min(d.getDate(), new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return ymd(x); };
  const tel = p => String(p || '').replace(/[^\d+]/g, '');
  const maidOn = () => !!(D.maid.name || D.bills.some(b => b.type === 'maid'));

  /* ---------- photos for memories, kept in this phone's database ---------- */
  const idb = () => new Promise((ok, no) => { const r = indexedDB.open('kw-ana', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function photoPut(id, blob) { const db = await idb(); await new Promise((ok, no) => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').put(blob, id); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); }
  async function photoGet(id) { const db = await idb(); return new Promise(ok => { const r = db.transaction('photos').objectStore('photos').get(id); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); }); }
  async function photoDel(id) { try { const db = await idb(); db.transaction('photos', 'readwrite').objectStore('photos').delete(id); } catch (_) {} }
  async function photoClear() { try { const db = await idb(); db.transaction('photos', 'readwrite').objectStore('photos').clear(); } catch (_) {} }
  const urls = new Map();
  async function hydratePhotos() { for (const img of sec.querySelectorAll('img[data-photo]')) { const id = img.dataset.photo; if (!urls.has(id)) { const b = await photoGet(id).catch(() => null); urls.set(id, b ? URL.createObjectURL(b) : ''); } const u = urls.get(id); if (u) img.src = u; else img.closest('.anaPhoto')?.remove(); } }
  function shrink(file) {
    return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const s = Math.min(1, 1100 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? ok(b) : no(Error('photo')), 'image/jpeg', .78); }; im.onerror = () => { URL.revokeObjectURL(u); no(Error('photo')); }; im.src = u; });
  }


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
    if (b.start && ymd(d) < b.start) return false;
    if (b.freq === 'weekly') return d.getDay() === +b.wd;
    if (b.freq === 'biweekly') { const n = days(parse(b.start || ymd(d)), d); return n >= 0 && n % 14 === 0; }
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), day = Math.min(+b.day || 1, last);
    return d.getDate() === day;
  }
  const billKey = (b, d) => b.freq === 'once' ? 'once' : b.freq === 'weekly' || b.freq === 'biweekly' ? ymd(d) : monthKey(d);
  const isPaid = (b, d) => !!(b.paid || {})[billKey(b, d)];
  const billName = b => b.name || t(...BILLS[b.type] || BILLS.other);
  function itemsOn(d) {
    const k = ymd(d), md = k.slice(5), wd = d.getDay(), out = [], week = ymd(add(d, 7)).slice(5);
    for (const a of D.acts) {
      if (a.kind === 'once' ? a.date === k : (a.days || []).includes(wd) && (!a.until || k <= a.until) && (!a.from || k >= a.from)) out.push({ type: 'act', ref: a, time: a.time || '', title: a.title, kid: a.kid });
    }
    for (const b of D.bills) if (billDue(b, d)) out.push({ type: 'bill', ref: b, time: '', title: billName(b), kid: b.kid, paid: isPaid(b, d), date: d });
    for (const n of D.notes) if (n.date === k && !n.done) out.push({ type: 'note', ref: n, time: n.time || '', title: n.text });
    for (const c of D.kids) {
      if (c.bday && c.bday.slice(5) === md) out.push({ type: 'bday', ref: c, time: '', title: t('Birthday: ', 'Cumpleaños: ') + c.name, kid: c.id });
      else if (c.bday && c.bday.slice(5) === week) out.push({ type: 'bday', ref: c, time: '', title: t('Birthday in a week: ', 'Cumple en una semana: ') + c.name, kid: c.id });
      for (const s of c.shots) if (s.next === k) out.push({ type: 'health', ref: s, time: '', title: t('Vaccine: ', 'Vacuna: ') + s.name, kid: c.id });
      for (const v of c.visits) if (v.date === k) out.push({ type: 'health', ref: v, time: v.time || '', title: visitName(v) + (v.note ? ': ' + v.note : ''), kid: c.id });
      for (const e of c.sevents) if (e.date === k) out.push({ type: 'school', ref: e, time: e.time || '', title: e.title, kid: c.id });
      for (const h of c.hw) if (h.due === k && !h.done) out.push({ type: 'school', ref: h, time: '', title: (h.kind === 'exam' ? t('Exam: ', 'Examen: ') : t('Homework: ', 'Tarea: ')) + h.title, kid: c.id });
    }
    for (const p of D.people) if (p.date) { const pm = p.date.slice(5); if (pm === md) out.push({ type: 'bday', ref: p, time: '', title: t('Birthday: ', 'Cumpleaños: ') + p.name }); else if (pm === week) out.push({ type: 'bday', ref: p, time: '', title: t('Birthday in a week: ', 'Cumple en una semana: ') + p.name }); }
    for (const x of D.dates) if (x.next === k) out.push({ type: 'house', ref: x, time: '', title: x.name });
    for (const w of D.warr) if (w.until === k) out.push({ type: 'house', ref: w, time: '', title: t('Warranty ends: ', 'Vence la garantía: ') + w.item });
    for (const a of D.appts) if (a.date === k) out.push({ type: 'me', ref: a, time: a.time || '', title: a.what });
    if (md === '12-15' && maidOn()) out.push({ type: 'maid', time: '', title: t('Aguinaldo for ', 'Aguinaldo de ') + (D.maid.name || t('the housekeeper', 'la empleada')) + t(' (by Dec 20)', ' (a más tardar el 20)') });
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
  const visitName = v => v.kind === 'dentist' ? t('Dentist', 'Dentista') : v.kind === 'other' ? t('Appointment', 'Cita') : t('Doctor', 'Doctor');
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
  // things worth a heads-up that are not payments
  function alerts() {
    const now = today(), out = [];
    for (const k of D.kids) {
      for (const s of k.shots) if (s.next) { const n = days(now, parse(s.next)); if (n <= 21) out.push({ n, ic: 'syringe', kid: k.id, p: 'health', title: t('Vaccine: ', 'Vacuna: ') + s.name }); }
      for (const h of k.hw) if (h.due && !h.done) { const n = days(now, parse(h.due)); if (n <= 2) out.push({ n, ic: 'book', kid: k.id, p: 'school', title: (h.kind === 'exam' ? t('Exam: ', 'Examen: ') : t('Homework: ', 'Tarea: ')) + h.title }); }
      if (k.bday) { const n = days(now, nextYearly(k.bday)); if (n <= 7) out.push({ n, ic: 'cake', kid: k.id, p: 'agenda', title: t('Birthday: ', 'Cumpleaños: ') + k.name }); }
    }
    for (const p of D.people) if (p.date) { const n = days(now, nextYearly(p.date)); if (n <= 7) out.push({ n, ic: 'gift', go: 'bdays', title: t('Birthday: ', 'Cumpleaños: ') + p.name }); }
    for (const x of D.dates) if (x.next) { const n = days(now, parse(x.next)); if (n <= 14) out.push({ n, ic: x.cat === 'car' ? 'car' : 'tools', go: 'home', p: 'dates', title: x.name }); }
    for (const w of D.warr) if (w.until) { const n = days(now, parse(w.until)); if (n >= 0 && n <= 30) out.push({ n, ic: 'shield', go: 'home', p: 'warr', title: t('Warranty ends: ', 'Vence la garantía: ') + w.item }); }
    for (const a of D.appts) if (a.date) { const n = days(now, parse(a.date)); if (n >= 0 && n <= 3) out.push({ n, ic: 'me', go: 'appts', title: a.what }); }
    if (maidOn() && now.getMonth() === 11 && now.getDate() <= 20 && !D.maid.agui[now.getFullYear()]) out.push({ n: 20 - now.getDate(), ic: 'maid', go: 'home', p: 'maid', title: t('Aguinaldo for ', 'Aguinaldo de ') + (D.maid.name || t('the housekeeper', 'la empleada')) });
    return out.sort((a, b) => a.n - b.n);
  }
  const whenN = (n, d) => n < 0 ? t('Overdue ' + -n + ' days', 'Atrasado ' + -n + (n === -1 ? ' día' : ' días')) : n === 0 ? t('Today', 'Hoy') : n === 1 ? t('Tomorrow', 'Mañana') : t('In ' + n + ' days', 'En ' + n + ' días') + (d ? ' · ' + fmtDay(d) : '');

  /* ---------- the kids at a glance ---------- */
  const KIDTYPES = ['act', 'school', 'health'];
  const kidItems = (d, id) => itemsOn(d).filter(x => x.kid === id && KIDTYPES.includes(x.type));
  const ahead = (x, clock) => !x.time || (x.ref?.end || x.time) >= clock;
  function kidState(k) {
    const now = today(), clock = hhmm(), td = kidItems(now, k.id), tm = kidItems(add(now, 1), k.id), ws = add(now, -((now.getDay() + 6) % 7));
    let week = 0; for (let i = 0; i < 7; i++) week += kidItems(add(ws, i), k.id).length;
    let next = null; for (let i = 0; i < 14 && !next; i++) { const l = kidItems(add(now, i), k.id).filter(x => i || ahead(x, clock)); if (l.length) next = { d: add(now, i), i, x: l[0] }; }
    return { week, next, td, tm, pay: attention().filter(a => a.b.kid === k.id), live: td.some(x => ahead(x, clock)), state: td.length ? 'red' : tm.length ? 'amber' : 'green' };
  }
  const dayWord = (i, d) => i === 0 ? t('Today', 'Hoy') : i === 1 ? t('Tomorrow', 'Mañana') : cap(fmtDay(d));
  const initial = k => esc((k.name || '?').slice(0, 1).toUpperCase());
  function board() {
    if (!D.kids.length) return '';
    return '<div class="anaBoard" style="--n:' + Math.min(D.kids.length, 4) + '">' + D.kids.map(k => {
      const s = kidState(k), n = s.next, line = n ? dayWord(n.i, n.d) + (n.x.time ? ' ' + fmtTime(n.x.time) : '') + ' · ' + n.x.title : t('No activities', 'Sin actividades');
      return '<button class="anaKidBig s-' + s.state + (s.state === 'red' && s.live ? ' live' : '') + (n ? '' : ' none') + '" data-a="kid" data-id="' + esc(k.id) + '" style="--c:' + esc(k.color) + '" aria-label="' + esc(k.name + ', ' + s.week + t(' this week', ' esta semana')) + '"><span class="anaBig"><span class="anaAvatar">' + initial(k) + '</span><b class="anaCount">' + s.week + '</b>' + (s.pay.length ? '<i class="anaPay">' + svg('bills') + '</i>' : '') + (n ? '' : '<i class="anaDot" aria-hidden="true"></i>') + '</span><span class="anaKName">' + esc(k.name) + '</span><small>' + esc(line) + '</small></button>';
    }).join('') + '</div><p class="anaKey"><i class="g"></i>' + t('Free', 'Libre') + '<i class="a"></i>' + t('Tomorrow', 'Mañana') + '<i class="r"></i>' + t('Today', 'Hoy') + '<i class="d"></i>' + t('Nothing planned', 'Sin nada') + '<span>' + t('Number: this week', 'Número: esta semana') + '</span></p>';
  }
  function packChips(a, d) {
    const b = bringList(a); if (!b.length) return '';
    const k = ymd(d), got = (a.packed || {})[k] || [];
    return '<div class="anaPack"><span>' + t('Bring', 'Llevar') + '</span>' + b.map((x, i) => '<button data-a="pack" data-id="' + esc(a.id) + '" data-d="' + k + '" data-i="' + i + '" aria-pressed="' + got.includes(i) + '">' + (got.includes(i) ? '✓ ' : '') + esc(x) + '</button>').join('') + '</div>';
  }
  function togglePack(id, k, i) {
    const a = D.acts.find(x => x.id === id); if (!a) return;
    a.packed = a.packed || {}; const s = new Set(a.packed[k] || []); s.has(i) ? s.delete(i) : s.add(i); a.packed[k] = [...s];
    const old = ymd(add(today(), -7)); for (const x of D.acts) for (const key of Object.keys(x.packed || {})) if (key < old || !x.packed[key].length) delete x.packed[key];
    navigator.vibrate?.(15); save();
  }
  function togglePay(id, ds) {
    const b = D.bills.find(x => x.id === id); if (!b) return;
    const k = billKey(b, parse(ds)); b.paid = b.paid || {};
    if (b.paid[k]) delete b.paid[k]; else { b.paid[k] = ymd(today()); navigator.vibrate?.(20); }
    save(); toast(b.paid[k] ? t('Marked as paid', 'Marcado como pagado') : t('Marked as not paid', 'Marcado como no pagado'));
  }

  /* ---------- the summary, on screen and out loud ---------- */
  const dot = s => /[.!?]$/.test(s) ? s : s + '.';
  function lst(a, last) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + last + a[a.length - 1]; }
  function summary() {
    const now = today(), clock = hhmm(), hr = new Date().getHours(), lines = [], say = [];
    const hello = hr < 12 ? t('Good morning, my love.', 'Buenos días, mi amor.') : hr < 19 ? t('Good afternoon, my love.', 'Buenas tardes, mi amor.') : t('Good evening, my love.', 'Buenas noches, mi amor.');
    say.push(hello);
    const who = x => { const k = kid(x.kid); return (k ? k.name + ', ' : '') + x.title + (x.time ? (es() ? ' a las ' : ' at ') + fmtTime(x.time) : ''); };
    const left = itemsOn(now).filter(x => x.type !== 'cycle' && x.type !== 'bill' && ahead(x, clock));
    if (left.length) { const s = dot(t('Still today: ', 'Todavía hoy tienes: ') + left.map(who).join('; ')); lines.push(['today', s]); say.push(s); }
    else { const s = t('You have nothing else left today.', 'No tienes más pendientes hoy.'); lines.push(['today', s]); say.push(s); }
    const tm = itemsOn(add(now, 1)).filter(x => x.type !== 'cycle' && x.type !== 'bill');
    if (tm.length) { const s = dot(t('Tomorrow: ', 'Mañana: ') + tm.map(who).join('; ')); lines.push(['week', s]); say.push(s); }
    for (const k of D.kids) { const p = (k.pick || {})[now.getDay()]; if (p && (p.drop || p.pick) && now.getDay() >= 1 && now.getDay() <= 5) { const s = k.name + ': ' + [p.drop ? t('drop-off ', 'lo lleva ') + p.drop : '', p.pick ? t('pick-up ', 'lo recoge ') + p.pick : ''].filter(Boolean).join(', ') + '.'; lines.push(['route', s]); say.push(s); } }
    const free = D.kids.filter(k => !kidState(k).next).map(k => k.name);
    if (free.length) { const s = (es() ? (free.length > 1 ? lst(free,' y ') + ' no tienen actividades programadas.' : free[0] + ' no tiene actividades programadas.') : lst(free,' and ') + (free.length > 1 ? ' have' : ' has') + ' no activities planned.'); lines.push(['dot', s]); say.push(s); }
    const att = attention();
    if (att.length) { const late = att.filter(a => a.late).length, s = t(att.length + (att.length > 1 ? ' payments' : ' payment') + ' to make', 'Tienes ' + att.length + (att.length > 1 ? ' pagos pendientes' : ' pago pendiente')) + (late ? t(', ' + late + ' late', ', ' + late + (late > 1 ? ' atrasados' : ' atrasado')) : '') + ': ' + [...new Set(att.map(a => billName(a.b)))].slice(0, 4).join(', ') + '.'; lines.push(['bills', s]); say.push(s); }
    const al = alerts().filter(a => a.n <= 7);
    if (al.length) { const s = dot(al.slice(0, 4).map(a => a.title + ' (' + whenN(a.n).toLowerCase() + ')').join('; ')); lines.push(['star', s]); say.push(s); }
    const c = cycleInfo();
    if (c.last) { const n = days(now, c.next); if (n >= 0 && n <= 3) { const s = n === 0 ? t('Your period may start today.', 'Tu periodo podría empezar hoy.') : t('Your period may start in ' + n + ' days.', 'Tu periodo podría empezar en ' + n + (n === 1 ? ' día.' : ' días.')); lines.push(['flower', s]); if (D.opt.sayCycle) say.push(s); } }
    if (lines.length === 1 && !left.length && !tm.length) say.push(t('Enjoy your day.', 'Disfruta tu día.'));
    return { hello, lines, say: say.join(' ') };
  }
  let speaking = false;
  function speak() {
    const s = window.speechSynthesis; if (!s) { toast(t('This phone can’t read aloud here', 'Este teléfono no puede leer en voz alta aquí')); return; }
    if (speaking) { s.cancel(); speaking = false; render(); return; }
    const u = new SpeechSynthesisUtterance(summary().say), lang = es() ? 'es' : 'en', vs = s.getVoices().filter(v => v.lang.toLowerCase().startsWith(lang));
    const pref = es() ? ['es-mx', 'es-us', 'es-419', 'es-co', 'es-es'] : ['en-us'];
    u.voice = pref.map(p => vs.find(v => v.lang.toLowerCase().replace('_', '-') === p)).find(Boolean) || vs[0] || null; u.lang = u.voice?.lang || (es() ? 'es-MX' : 'en-US'); u.rate = 1; u.pitch = 1.05;
    u.onend = u.onerror = () => { speaking = false; sec.querySelector('.anaSpeak')?.classList.remove('on'); };
    s.cancel(); s.speak(u); speaking = true; sec.querySelector('.anaSpeak')?.classList.add('on');
  }
  function badge() {
    try {
      if (!('setAppBadge' in navigator)) return;
      if (!D.opt.badge) { navigator.clearAppBadge?.(); return; }
      const n = attention().length + itemsOn(today()).filter(x => ['act', 'note', 'school', 'health', 'me'].includes(x.type)).length;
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
  let tab = 'today', weekStart = null, kidId = null, kidPart = 'agenda', homePart = 'bills', foodPart = 'menu', query = '', sosKid = null;
  const PARENT = { week: 'today', search: 'today', kid: 'kids', sos: 'kids', notes: 'more', bdays: 'more', contacts: 'more', appts: 'more', journal: 'more' };
  const TABS = () => [['today', t('Today', 'Hoy'), 'today'], ['kids', t('Kids', 'Niños'), 'kids'], ['home', t('Home', 'Casa'), 'home'], ['food', t('Food', 'Comida'), 'food'], ['cycle', t('My cycle', 'Mi ciclo'), 'flower'], ['more', t('More', 'Más'), 'more']];
  const KPARTS = () => [['agenda', t('Agenda', 'Agenda'), 'week'], ['school', t('School', 'Escuela'), 'book'], ['health', t('Health', 'Salud'), 'health'], ['care', t('Day to day', 'Día a día'), 'shirt'], ['memories', t('Memories', 'Recuerdos'), 'camera']];
  const HPARTS = () => [['bills', t('Payments', 'Pagos'), 'bills'], ['subs', t('Subscriptions', 'Suscripciones'), 'subs'], ['maid', t('Housekeeper', 'Empleada'), 'maid'], ['budget', t('Budget', 'Presupuesto'), 'pie'], ['dates', t('Car & house', 'Carro y casa'), 'car'], ['warr', t('Warranties', 'Garantías'), 'shield']];
  const FPARTS = () => [['menu', t('Menu', 'Menú'), 'food'], ['lunch', t('Lunch boxes', 'Loncheras'), 'school'], ['shop', t('Shopping', 'Súper'), 'cart']];
  const kidTag = id => { const k = kid(id); return k ? '<span class="anaKid" style="--c:' + esc(k.color) + '">' + esc(k.name) + '</span>' : ''; };
  const icon = x => ({ act: svg('star'), bill: bsvg(x.ref?.type), note: svg('note'), bday: svg('cake'), health: svg('health'), school: svg('book'), house: svg(x.ref?.cat === 'car' ? 'car' : x.ref?.until ? 'shield' : 'tools'), me: svg('me'), maid: svg('maid') })[x.type] || svg('flower');
  function row(x) {
    const amount = x.type === 'bill' ? money(x.ref.amount, x.ref.cur) : '', bring = x.type === 'act' ? bringList(x.ref) : [];
    const sub = [x.time ? fmtTime(x.time) + (x.ref?.end ? '–' + fmtTime(x.ref.end) : '') : '', x.ref?.place || '', amount, bring.length ? t('bring ', 'llevar ') + bring.join(', ') : '', x.extra || ''].filter(Boolean).join(' · ');
    const at = x.type === 'act' ? 'data-edit="act" data-id="' + esc(x.ref.id) + '"' : x.type === 'bill' ? 'data-edit="bill" data-id="' + esc(x.ref.id) + '"' : x.type === 'note' ? 'data-edit="note" data-id="' + esc(x.ref.id) + '"' :
      x.type === 'health' || x.type === 'school' ? 'data-a="kid" data-id="' + esc(x.kid) + '" data-p="' + x.type + '"' : x.type === 'bday' ? (x.kid ? 'data-a="kid" data-id="' + esc(x.kid) + '"' : 'data-a="tab" data-t="bdays"') :
      x.type === 'house' ? 'data-a="tab" data-t="home" data-p="' + (x.ref?.until ? 'warr' : 'dates') + '"' : x.type === 'me' ? 'data-a="tab" data-t="appts"' : x.type === 'maid' ? 'data-a="tab" data-t="home" data-p="maid"' : 'data-a="tab" data-t="cycle"';
    return '<div class="anaRow ' + x.type + (x.paid ? ' paid' : '') + '" ' + at + '><span class="anaIc">' + icon(x) + '</span><span class="anaTx"><b>' + esc(x.title) + '</b>' + (sub || x.kid ? '<small>' + kidTag(x.kid) + esc(sub) + '</small>' : '') + '</span>' +
      (x.type === 'bill' ? '<button class="anaCheck' + (x.paid ? ' ok' : '') + '" data-a="pay" data-id="' + esc(x.ref.id) + '" data-d="' + ymd(x.date) + '" aria-label="' + (x.paid ? t('Paid', 'Pagado') : t('Mark as paid', 'Marcar pagado')) + '">' + (x.paid ? '✓' : '') + '</button>' : '') + '</div>';
  }
  const dayList = (d, emptyText) => { const l = itemsOn(d); return l.length ? l.map(row).join('') : '<p class="anaEmpty">' + emptyText + '</p>'; };
  const lockBtn = () => '<button class="anaLockBtn" data-a="lock" aria-label="' + t('Lock', 'Bloquear') + '">' + svg('lock') + '</button>';
  function head(title, sub, back) { sub = cap(sub); return '<div class="anaHead">' + (back ? '<button class="anaBack" data-a="tab" data-t="' + back + '" aria-label="' + t('Back', 'Volver') + '">' + svg('back') + '</button>' : '') + '<div class="anaHeadTx"><small>' + esc(sub) + '</small><h2 class="anaTitle">' + esc(title) + '</h2></div>' + lockBtn() + '</div>'; }
  const seg = (w, cur, items) => '<div class="anaSegTabs" role="tablist">' + items.map(([k, l, ic]) => '<button role="tab" data-a="part" data-w="' + w + '" data-v="' + k + '" aria-selected="' + (k === cur) + '">' + svg(ic) + '<span>' + esc(l) + '</span></button>').join('') + '</div>';
  const card = (title, ic, body, cls = '') => '<div class="anaCard' + cls + '"><h3>' + (ic ? svg(ic) : '') + esc(title) + '</h3>' + body + '</div>';
  const addBtn = (attrs, label) => '<button class="anaAdd" ' + attrs + '>' + svg('plus') + '<span>' + esc(label) + '</span></button>';
  const editBtn = (f, id) => '<button class="anaEditBtn" data-a="form" data-f="' + f + '"' + (id ? ' data-id="' + esc(id) + '"' : '') + '>' + t('Edit', 'Editar') + '</button>';
  const itemAttrs = (f, k, id) => 'data-a="item" data-f="' + f + '"' + (k ? ' data-kid="' + esc(k.id) + '"' : '') + (id ? ' data-id="' + esc(id) + '"' : '');
  const empty = s => '<p class="anaEmpty">' + esc(s) + '</p>';
  const telLink = (label, p) => p ? '<a class="anaTel" href="tel:' + esc(tel(p)) + '">' + svg('call') + '<span>' + esc(label) + '</span><b>' + esc(p) + '</b></a>' : '';
  const info = rows => { rows = rows.filter(r => r[1] !== '' && r[1] != null); return rows.length ? '<dl class="anaInfo">' + rows.map(([l, v]) => '<div><dt>' + esc(l) + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl>' : ''; };
  const chev = () => svg('chev', 'anaChev');
  const fmtLong = s => s ? fmtDay(parse(s), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const ago = iso => { const m = Math.round((Date.now() - new Date(iso)) / 6e4); return m < 1 ? t('just now', 'recién') : m < 60 ? t(m + ' min ago', 'hace ' + m + ' min') : m < 2880 ? t(Math.round(m / 60) + ' h ago', 'hace ' + Math.round(m / 60) + ' h') : t(Math.round(m / 1440) + ' days ago', 'hace ' + Math.round(m / 1440) + ' días'); };
  function sums(list) { const tot = {}; for (const [a, c] of list) if (a !== '' && a != null && !isNaN(+a)) tot[c || '₡'] = (tot[c || '₡'] || 0) + +a; return tot; }
  const sumText = tot => Object.entries(tot).map(([c, a]) => money(a, c)).join(' + ') || money(0, '₡');
  function monthBills(ref) { const first = new Date(ref.getFullYear(), ref.getMonth(), 1), last = new Date(ref.getFullYear(), ref.getMonth() + 1, 0), out = []; for (let d = first; d <= last; d = add(d, 1)) for (const b of D.bills) if (billDue(b, d)) out.push({ b, d }); return out; }

  function render() {
    if (!open) return lockScreen();
    const key = tab + kidPart + homePart + foodPart + (kidId || ''), y = sec.querySelector('.anaBody')?.scrollTop || 0, same = sec.dataset.tab === key;
    let body = '';
    try { body = ({ today: vToday, week: vWeek, kids: vKids, kid: vKid, sos: vSos, home: vHome, food: vFood, cycle: vCycle, more: vMore, notes: vNotes, bdays: vBdays, contacts: vContacts, appts: vAppts, journal: vJournal, search: vSearch })[tab](); } catch (e) { console.error('Ana', e); body = '<p class="anaEmpty">' + t('Something went wrong on this screen.', 'Algo falló en esta pantalla.') + '</p>'; }
    const cur = PARENT[tab] || tab;
    sec.innerHTML = '<div class="anaApp"><nav class="anaTabs" role="tablist">' + TABS().map(([k, l, ic]) => '<button role="tab" data-a="tab" data-t="' + k + '" aria-selected="' + (k === cur) + '">' + svg(ic) + '<span>' + l + '</span></button>').join('') + '</nav><div class="anaBody">' + body + '</div></div><div class="anaToast" role="status"></div>';
    sec.dataset.tab = key; if (same) sec.querySelector('.anaBody').scrollTop = y;
    if (sec.querySelector('img[data-photo]')) hydratePhotos();
  }

  /* Hoy */
  function packCard() {
    const now = today(), clock = hhmm(), withBring = x => x.type === 'act' && bringList(x.ref).length;
    let d = now, l = new Date().getHours() < 15 ? itemsOn(now).filter(x => withBring(x) && ahead(x, clock)) : [];
    if (!l.length) { d = add(now, 1); l = itemsOn(d).filter(withBring); }
    if (!l.length) return '';
    return card(t('Ready to go', 'Para llevar') + ' · ' + dayWord(days(now, d), d), 'check', l.map(x => { const k = kid(x.kid); return '<div class="anaHL"' + (k ? ' style="--c:' + esc(k.color) + '"' : '') + '><p>' + (k ? '<b>' + esc(k.name) + '</b> · ' : '') + esc(x.title) + (x.time ? ' · ' + esc(fmtTime(x.time)) : '') + '</p>' + packChips(x.ref, d) + '</div>'; }).join(''), ' anaHeads');
  }
  const alRow = a => '<div class="anaRow alert' + (a.n < 0 ? ' late' : a.n <= 1 ? ' soon' : '') + '" ' + (a.kid ? 'data-a="kid" data-id="' + esc(a.kid) + '" data-p="' + a.p + '"' : 'data-a="tab" data-t="' + a.go + '"' + (a.p ? ' data-p="' + a.p + '"' : '')) + '><span class="anaIc">' + svg(a.ic) + '</span><span class="anaTx"><b>' + esc(a.title) + '</b><small>' + (a.kid ? kidTag(a.kid) : '') + esc(whenN(a.n)) + '</small></span>' + chev() + '</div>';
  const payRow = a => '<div class="anaRow bill" data-edit="bill" data-id="' + esc(a.b.id) + '"><span class="anaIc">' + bsvg(a.b.type) + '</span><span class="anaTx"><b>' + esc(billName(a.b)) + '</b><small>' + kidTag(a.b.kid) + esc((a.late ? t('Was due ', 'Venció el ') : a.left === 0 ? t('Due today', 'Vence hoy') : a.left === 1 ? t('Due tomorrow', 'Vence mañana') : t('Due ', 'Vence el ')) + (a.left > 1 || a.late ? fmtDay(a.d) : '') + (money(a.b.amount, a.b.cur) ? ' · ' + money(a.b.amount, a.b.cur) : '')) + '</small></span><button class="anaCheck" data-a="pay" data-id="' + esc(a.b.id) + '" data-d="' + ymd(a.d) + '" aria-label="' + t('Mark as paid', 'Marcar pagado') + '"></button></div>';
  function vToday() {
    const now = today(), c = cycleInfo(), att = attention(), al = alerts(), sm = summary();
    const tdy = itemsOn(now).filter(x => !['cycle', 'bill'].includes(x.type)).length, nx = c.last ? days(now, c.next) : null;
    let h = '<div class="anaHero"><div class="anaHeroTop"><div><small>' + esc(cap(fmtDay(now, { weekday: 'long', day: 'numeric', month: 'long' }))) + '</small><h2 class="anaTitle">' + esc(sm.hello.replace(/\.$/, '')) + '</h2></div><div class="anaTopBtns"><button class="anaLockBtn" data-a="tab" data-t="search" aria-label="' + t('Search', 'Buscar') + '">' + svg('search') + '</button>' + lockBtn() + '</div></div>' + board() + '</div>';
    h += '<div class="anaCard anaSummary"><div class="anaSumTop"><h3>' + svg('speak') + t('Your summary', 'Tu resumen') + '</h3><button class="anaSpeak' + (speaking ? ' on' : '') + '" data-a="speak">' + svg(speaking ? 'stop' : 'speak') + '<span>' + (speaking ? t('Stop', 'Parar') : t('Listen', 'Escuchar')) + '</span></button></div>' + sm.lines.map(([ic, s]) => '<p class="anaSumLine"><i>' + (ic === 'dot' ? '<b class="anaRedDot"></b>' : svg(ic)) + '</i><span>' + esc(s) + '</span></p>').join('') + '</div>';
    h += '<div class="anaStats"><button data-a="tab" data-t="week"><b>' + tdy + '</b><small>' + t('today', 'hoy') + '</small></button><button data-a="tab" data-t="home" data-p="bills"><b>' + att.length + '</b><small>' + t('to pay', 'por pagar') + '</small></button><button data-a="tab" data-t="cycle"><b>' + (nx === null ? '—' : nx >= 0 ? nx : '+' + -nx) + '</b><small>' + (nx === null ? t('cycle', 'ciclo') : nx >= 0 ? t('days to period', 'días al periodo') : t('days late', 'días de atraso')) + '</small></button></div>';
    h += packCard();
    if (al.length) h += card(t('Heads-up', 'Atención'), 'star', al.slice(0, 8).map(alRow).join(''), ' anaAlert');
    if (att.length) h += card(t('Payments coming up', 'Pagos pendientes'), 'bills', att.map(payRow).join(''), ' anaWarn');
    if (!D.bills.length && !D.acts.length) h += '<div class="anaCard anaStart"><b>' + t('Let’s set things up', 'Vamos a prepararlo') + '</b><p>' + t('Add the kids’ activities and the bills you pay each month: school, electricity, water, internet. Everything stays only on this phone.', 'Agrega las actividades de los niños y los pagos de cada mes: escuela, luz, agua, internet. Todo se queda solo en este teléfono.') + '</p><div class="anaBtns"><button class="anaPri" data-new="act">' + t('Add an activity', 'Agregar actividad') + '</button><button data-new="bill">' + t('Add a payment', 'Agregar pago') + '</button></div></div>';
    h += card(t('Today', 'Hoy'), 'today', dayList(now, t('Nothing planned today.', 'Nada planeado para hoy.')));
    h += card(t('Tomorrow', 'Mañana') + ' · ' + fmtDay(add(now, 1), { weekday: 'long' }), 'week', dayList(add(now, 1), t('Nothing planned tomorrow.', 'Nada planeado para mañana.')));
    if (c.last) { const n = days(now, c.next), p = phase(c); h += '<button class="anaCard anaCycleMini" data-a="tab" data-t="cycle"><span class="anaRing" style="--p:' + Math.min(1, c.dayOf / c.len) + '"><strong class="anaNum">' + c.dayOf + '</strong></span><span><small>' + t('Cycle day', 'Día del ciclo') + ' · ' + esc(PH()[p] || '') + '</small><b>' + (n > 1 ? t('Next period in about ' + n + ' days', 'Próximo periodo en unos ' + n + ' días') : n === 1 ? t('Period may start tomorrow', 'El periodo podría empezar mañana') : n === 0 ? t('Period may start today', 'El periodo podría empezar hoy') : t('Period is late by ' + -n + ' days', 'El periodo lleva ' + -n + ' días de atraso')) + '</b></span></button>'; }
    h += '<div class="anaQuick"><button data-new="act">' + svg('star') + t('Activity', 'Actividad') + '</button><button data-new="bill">' + svg('bills') + t('Payment', 'Pago') + '</button><button data-new="note">' + svg('note') + t('Reminder', 'Recordatorio') + '</button><button data-a="tab" data-t="food" data-p="shop">' + svg('cart') + t('Shopping', 'Súper') + '</button></div>';
    h += '<button class="anaWide" data-a="tab" data-t="week">' + svg('week') + '<span>' + t('See the whole week', 'Ver toda la semana') + '</span>' + chev() + '</button>';
    return h;
  }
  function vWeek() {
    const now = today(); if (!weekStart) { weekStart = add(now, -((now.getDay() + 6) % 7)); }
    const end = add(weekStart, 6);
    let h = head(t('Week', 'Semana'), fmtDay(weekStart, { day: 'numeric', month: 'short' }) + ' – ' + fmtDay(end, { day: 'numeric', month: 'short' }), 'today');
    h += '<div class="anaWeekNav"><button data-a="wk" data-n="-7" aria-label="' + t('Previous week', 'Semana anterior') + '">‹</button><button data-a="wk" data-n="0">' + t('This week', 'Esta semana') + '</button><button data-a="wk" data-n="7" aria-label="' + t('Next week', 'Semana siguiente') + '">›</button></div>';
    for (let i = 0; i < 7; i++) { const d = add(weekStart, i), l = itemsOn(d), isT = ymd(d) === ymd(now); h += '<div class="anaDay' + (isT ? ' today' : '') + '"><div class="anaDate"><small>' + WD()[d.getDay()] + '</small><b>' + d.getDate() + '</b></div><div class="anaDayList">' + (l.length ? l.map(row).join('') : '<p class="anaEmpty">—</p>') + '</div></div>'; }
    return h;
  }

  /* Niños */
  function vKids() {
    let h = head(t('Kids', 'Niños'), t('Tap a kid to see everything', 'Toca a un niño para ver todo'));
    if (!D.kids.length) h += empty(t('No kids yet. Add each one with a color.', 'Todavía no hay niños. Agrega a cada uno con un color.'));
    for (const k of D.kids) {
      const s = kidState(k), age = ageOf(k), n = s.next;
      h += '<div class="anaCard anaKidCard s-' + s.state + (s.state === 'red' && s.live ? ' live' : '') + '" style="--c:' + esc(k.color) + '"><button class="anaKidHead" data-a="kid" data-id="' + esc(k.id) + '"><span class="anaBig"><span class="anaAvatar">' + initial(k) + '</span><b class="anaCount">' + s.week + '</b>' + (n ? '' : '<i class="anaDot"></i>') + (s.pay.length ? '<i class="anaPay">' + svg('bills') + '</i>' : '') + '</span><span class="anaTx"><b>' + esc(k.name) + '</b><small>' + esc([age !== '' ? age + t(' years old', ' años') : '', s.week + t(' this week', ' esta semana')].filter(Boolean).join(' · ')) + '</small><small class="anaNext">' + esc(n ? dayWord(n.i, n.d) + (n.x.time ? ' ' + fmtTime(n.x.time) : '') + ' · ' + n.x.title : t('No activities planned', 'Sin actividades programadas')) + '</small></span>' + chev() + '</button><div class="anaKidLinks">' + KPARTS().map(([p, l, ic]) => '<button data-a="kid" data-id="' + esc(k.id) + '" data-p="' + p + '">' + svg(ic) + '<span>' + esc(l) + '</span></button>').join('') + '</div></div>';
    }
    h += '<div class="anaQuick"><button data-new="kid">' + svg('plus') + t('Add a kid', 'Agregar hijo/a') + '</button><button data-new="act">' + svg('star') + t('Activity', 'Actividad') + '</button></div>';
    return h;
  }
  function vKid() {
    const k = kid(kidId); if (!k) { tab = 'kids'; return vKids(); }
    const s = kidState(k), age = ageOf(k);
    let h = '<div class="anaKidHero s-' + s.state + (s.state === 'red' && s.live ? ' live' : '') + '" style="--c:' + esc(k.color) + '"><button class="anaBack" data-a="tab" data-t="kids" aria-label="' + t('Back', 'Volver') + '">' + svg('back') + '</button><span class="anaBig"><span class="anaAvatar">' + initial(k) + '</span><b class="anaCount">' + s.week + '</b>' + (s.next ? '' : '<i class="anaDot"></i>') + '</span><div class="anaKidHeroTx"><h2 class="anaTitle">' + esc(k.name) + '</h2><small>' + esc([age !== '' ? age + t(' years old', ' años') : '', k.bday ? t('birthday ', 'cumple ') + fmtDay(parse(k.bday), { day: 'numeric', month: 'long' }) : ''].filter(Boolean).join(' · ')) + '</small><button class="anaEditLink" data-edit="kid" data-id="' + esc(k.id) + '">' + t('Edit name, color and birthday', 'Editar nombre, color y cumpleaños') + '</button></div><button class="anaSosBtn" data-a="sos" data-id="' + esc(k.id) + '">' + svg('sos') + '<span>' + t('Emergency', 'Emergencia') + '</span></button></div>';
    h += seg('kid', kidPart, KPARTS());
    h += ({ agenda: kAgenda, school: kSchool, health: kHealth, care: kCare, memories: kMem })[kidPart](k, s);
    return h;
  }
  function occ(x, d, i) {
    const tone = i === 0 ? 'red' : i === 1 ? 'amber' : 'green', isAct = x.type === 'act';
    return '<div class="anaOcc s-' + tone + '"><div class="anaOccMain" ' + (isAct ? 'data-edit="act" data-id="' + esc(x.ref.id) + '"' : 'data-a="part" data-w="kid" data-v="' + (x.type === 'health' ? 'health' : 'school') + '"') + '><small>' + esc(dayWord(i, d) + (i < 2 ? ' · ' + fmtDay(d, { day: 'numeric', month: 'short' }) : '')) + '</small><b>' + esc(x.title) + '</b><span>' + esc([x.time ? fmtTime(x.time) + (x.ref.end ? '–' + fmtTime(x.ref.end) : '') : '', x.ref.place || '', isAct && x.ref.kind !== 'once' ? t('every week', 'cada semana') : ''].filter(Boolean).join(' · ')) + '</span></div>' + (isAct ? '<button class="anaCal" data-a="cal" data-id="' + esc(x.ref.id) + '" aria-label="' + t('Add to Calendar', 'Agregar al Calendario') + '">' + svg('week') + '<span>' + t('Calendar', 'Calendario') + '</span></button>' : '') + packChips(x.ref, d) + '</div>';
  }
  function kAgenda(k, s) {
    const now = today(); let h = '', list = '';
    if (s.pay.length) h += card(t('Payments', 'Pagos'), 'bills', s.pay.map(payRow).join(''), ' anaWarn');
    for (let i = 0; i < 14; i++) { const d = add(now, i); for (const x of kidItems(d, k.id)) list += occ(x, d, i); }
    h += card(t('Next 2 weeks', 'Próximas 2 semanas'), 'week', list || '<p class="anaEmpty anaNoAct"><b class="anaRedDot"></b>' + t('No activities in the next 2 weeks.', 'Sin actividades en las próximas 2 semanas.') + '</p>');
    const acts = D.acts.filter(a => a.kid === k.id && (a.kind !== 'once' || a.date >= ymd(now)));
    h += card(t('All activities', 'Todas sus actividades'), 'star', (acts.length ? acts.map(a => '<div class="anaRow act" data-edit="act" data-id="' + esc(a.id) + '"><span class="anaIc">' + svg('star') + '</span><span class="anaTx"><b>' + esc(a.title) + '</b><small>' + esc(when(a) + (bringList(a).length ? ' · ' + t('bring ', 'llevar ') + bringList(a).join(', ') : '')) + '</small></span>' + chev() + '</div>').join('') : empty(t('No activities yet.', 'Sin actividades todavía.'))) + addBtn('data-new="act" data-kid="' + esc(k.id) + '"', t('Activity for ', 'Actividad para ') + k.name));
    return h;
  }
  function kSchool(k) {
    const sc = k.school, now = ymd(today());
    let h = card(t('School', 'Escuela'), 'school', (info([[t('School', 'Escuela'), sc.name], [t('Grade', 'Grado'), sc.grade], [t('Teacher', 'Maestra'), sc.teacher], ['Email', sc.email], [t('Notes', 'Notas'), sc.notes]]) || empty(t('Add the school, grade and teacher.', 'Agrega la escuela, el grado y la maestra.'))) + telLink(t('Call the teacher', 'Llamar a la maestra'), sc.phone) + editBtn('school', k.id));
    const hw = k.hw.filter(x => !x.done).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1), done = k.hw.filter(x => x.done);
    h += card(t('Homework and exams', 'Tareas y exámenes'), 'book', (hw.length ? hw.map(x => { const n = x.due ? days(today(), parse(x.due)) : null; return '<div class="anaRow' + (n !== null && n < 0 ? ' late' : n !== null && n <= 1 ? ' soon' : '') + '"><button class="anaCheck" data-a="hwdone" data-kid="' + esc(k.id) + '" data-id="' + esc(x.id) + '" aria-label="' + t('Done', 'Hecho') + '"></button><span class="anaTx" ' + itemAttrs('hw', k, x.id) + '><b>' + esc((x.kind === 'exam' ? t('Exam: ', 'Examen: ') : '') + x.title) + '</b><small>' + esc([x.subject, x.due ? whenN(n, parse(x.due)) : ''].filter(Boolean).join(' · ')) + '</small></span></div>'; }).join('') : empty(t('Nothing pending.', 'Nada pendiente.'))) + (done.length ? '<button class="anaGhost" data-a="hwclear" data-kid="' + esc(k.id) + '">' + t('Clear ' + done.length + ' finished', 'Borrar ' + done.length + (done.length > 1 ? ' terminadas' : ' terminada')) + '</button>' : '') + addBtn(itemAttrs('hw', k), t('Homework or exam', 'Tarea o examen')));
    const ev = k.sevents.filter(e => e.date >= now).sort((a, b) => a.date < b.date ? -1 : 1);
    h += card(t('School dates', 'Fechas de la escuela'), 'week', (ev.length ? ev.map(e => '<div class="anaRow school" ' + itemAttrs('sevent', k, e.id) + '><span class="anaIc">' + svg(e.kind === 'holiday' ? 'today' : 'school') + '</span><span class="anaTx"><b>' + esc(e.title) + '</b><small>' + esc(fmtDay(parse(e.date)) + (e.time ? ' · ' + fmtTime(e.time) : '') + ' · ' + (SEV()[e.kind] || '')) + '</small></span>' + chev() + '</div>').join('') : empty(t('Meetings, holidays and events go here.', 'Aquí van reuniones, feriados y actividades.'))) + addBtn(itemAttrs('sevent', k), t('School date', 'Fecha')));
    const terms = [...new Set(k.grades.map(g => g.term || '—'))].reverse();
    h += card(t('Grades', 'Notas'), 'trophy', (terms.length ? terms.map(tm => '<div class="anaTerm"><b>' + esc(tm) + '</b>' + k.grades.filter(g => (g.term || '—') === tm).map(g => '<div class="anaGrade" ' + itemAttrs('grade', k, g.id) + '><span>' + esc(g.subject) + '</span><b>' + esc(g.grade) + '</b></div>').join('') + '</div>').join('') : empty(t('Write each term’s report card here.', 'Anota aquí las notas de cada periodo.'))) + addBtn(itemAttrs('grade', k), t('Grade', 'Nota')));
    const sup = k.supplies, got = sup.filter(x => x.done).length;
    h += card(t('Supplies', 'Útiles') + (sup.length ? ' · ' + got + '/' + sup.length : ''), 'cart', '<div class="anaNew"><input data-a="supq" data-kid="' + esc(k.id) + '" placeholder="' + t('Add a supply and press enter', 'Agrega un útil y presiona enter') + '" enterkeyhint="done"><button class="anaPri" data-a="supadd" data-kid="' + esc(k.id) + '" aria-label="' + t('Add', 'Agregar') + '">+</button></div>' + sup.map(x => '<div class="anaRow' + (x.done ? ' paid' : '') + '"><button class="anaCheck' + (x.done ? ' ok' : '') + '" data-a="sup" data-kid="' + esc(k.id) + '" data-id="' + esc(x.id) + '">' + (x.done ? '✓' : '') + '</button><span class="anaTx"><b>' + esc(x.text) + '</b></span><button class="anaX" data-a="supdel" data-kid="' + esc(k.id) + '" data-id="' + esc(x.id) + '" aria-label="' + t('Delete', 'Borrar') + '">×</button></div>').join(''));
    const pays = D.bills.filter(b => b.kid === k.id);
    h += card(t('School payments', 'Pagos de la escuela'), 'bills', (pays.length ? pays.map(b => '<div class="anaRow bill" data-edit="bill" data-id="' + esc(b.id) + '"><span class="anaIc">' + bsvg(b.type) + '</span><span class="anaTx"><b>' + esc(billName(b)) + '</b><small>' + esc(billWhen(b)) + '</small></span>' + chev() + '</div>').join('') : empty(t('No payments for ', 'Sin pagos para ') + k.name)) + addBtn('data-new="bill" data-kid="' + esc(k.id) + '" data-type="school"', t('School payment', 'Pago de escuela')));
    return h;
  }
  const SEV = () => ({ meeting: t('Meeting', 'Reunión'), holiday: t('Holiday', 'Feriado'), exam: t('Exam', 'Examen'), event: t('Event', 'Actividad') });
  function kHealth(k) {
    const he = k.health, now = today();
    let h = card(t('Health', 'Salud'), 'health', (info([[t('Blood type', 'Tipo de sangre'), he.blood], [t('Allergies', 'Alergias'), he.allergies], [t('Medicines they take', 'Medicinas que toma'), he.meds], [t('Health insurance', 'Seguro médico'), he.ins], [t('Notes', 'Notas'), he.notes]]) || empty(t('Add blood type, allergies and doctors.', 'Agrega tipo de sangre, alergias y doctores.'))) + telLink(t('Pediatrician', 'Pediatra') + (he.doctor ? ': ' + he.doctor : ''), he.docPhone) + telLink(t('Dentist', 'Dentista') + (he.dentist ? ': ' + he.dentist : ''), he.dentPhone) + editBtn('health', k.id));
    const shots = [...k.shots].sort((a, b) => (a.next || '9') < (b.next || '9') ? -1 : 1);
    h += card(t('Vaccines', 'Vacunas'), 'syringe', (shots.length ? shots.map(s => { const n = s.next ? days(now, parse(s.next)) : null; return '<div class="anaRow' + (n !== null && n < 0 ? ' late' : n !== null && n <= 21 ? ' soon' : '') + '" ' + itemAttrs('shot', k, s.id) + '><span class="anaIc">' + svg('syringe') + '</span><span class="anaTx"><b>' + esc(s.name) + '</b><small>' + esc([s.given ? t('Given ', 'Puesta ') + fmtLong(s.given) : '', s.next ? t('Next ', 'Próxima ') + fmtLong(s.next) + ' · ' + whenN(n) : ''].filter(Boolean).join(' · ')) + '</small></span>' + chev() + '</div>'; }).join('') : empty(t('Add each vaccine and when the next dose is due.', 'Agrega cada vacuna y cuándo toca la siguiente dosis.'))) + addBtn(itemAttrs('shot', k), t('Vaccine', 'Vacuna')));
    const vis = [...k.visits].sort((a, b) => a.date < b.date ? 1 : -1), up = vis.filter(v => v.date >= ymd(now)).reverse(), past = vis.filter(v => v.date < ymd(now)).slice(0, 4);
    h += card(t('Doctor and dentist', 'Doctor y dentista'), 'health', ([...up, ...past].length ? [...up, ...past].map(v => '<div class="anaRow health' + (v.date < ymd(now) ? ' past' : '') + '" ' + itemAttrs('visit', k, v.id) + '><span class="anaIc">' + svg('health') + '</span><span class="anaTx"><b>' + esc(visitName(v) + (v.note ? ': ' + v.note : '')) + '</b><small>' + esc([fmtDay(parse(v.date)), v.time ? fmtTime(v.time) : '', v.place].filter(Boolean).join(' · ')) + '</small></span>' + chev() + '</div>').join('') : empty(t('No appointments yet.', 'Sin citas todavía.'))) + addBtn(itemAttrs('visit', k), t('Appointment', 'Cita')));
    const meds = [...k.medlog].sort((a, b) => a.at < b.at ? 1 : -1).slice(0, 8);
    h += card(t('Medicine given', 'Medicinas que le di'), 'pill', (meds.length ? meds.map(m => '<div class="anaRow" ' + itemAttrs('med', k, m.id) + '><span class="anaIc">' + svg('pill') + '</span><span class="anaTx"><b>' + esc(m.name + (m.dose ? ' · ' + m.dose : '')) + '</b><small>' + esc(new Date(m.at).toLocaleString(loc(), { weekday: 'short', hour: 'numeric', minute: '2-digit' }) + ' · ' + ago(m.at)) + '</small></span><button class="anaMini2" data-a="medagain" data-kid="' + esc(k.id) + '" data-id="' + esc(m.id) + '">' + t('Again now', 'Otra vez') + '</button></div>').join('') : empty(t('Write it down each time you give a medicine, so nobody gives a double dose.', 'Anótalo cada vez que le des una medicina, así nadie le da doble dosis.'))) + addBtn(itemAttrs('med', k), t('Medicine', 'Medicina')) + '<p class="anaHint">' + t('Follow the dose from the doctor or the box. This only helps you remember when it was given.', 'Sigue la dosis del doctor o de la caja. Esto solo te ayuda a recordar cuándo se la diste.') + '</p>');
    return h + '<p class="anaHint">' + t('Saved only on this phone. Not medical advice.', 'Guardado solo en este teléfono. No es consejo médico.') + '</p>';
  }
  function kCare(k) {
    const z = k.sizes;
    let h = card(t('Sizes', 'Tallas'), 'shirt', '<div class="anaSizes">' + [[t('Top', 'Camisa'), z.top], [t('Bottom', 'Pantalón'), z.bottom], [t('Shoes', 'Zapatos'), z.shoes], [t('Uniform', 'Uniforme'), z.uniform]].map(([l, v]) => '<div><small>' + esc(l) + '</small><b>' + esc(v || '—') + '</b></div>').join('') + '</div>' + (z.notes ? '<p>' + esc(z.notes) + '</p>' : '') + (z.updated ? '<p class="anaHint">' + t('Updated ', 'Actualizado ') + esc(fmtLong(z.updated)) + '</p>' : '') + editBtn('sizes', k.id));
    const goal = Math.max(1, +k.reward.goal || 20), st = +k.stars || 0;
    h += card(t('Chores and stars', 'Tareas y estrellas'), 'star', '<div class="anaStars"><div class="anaStarBig">' + svg('star') + '<b>' + st + '</b><small>/ ' + goal + '</small></div><div class="anaStarTx"><small>' + t('Reward', 'Premio') + '</small><b>' + esc(k.reward.text || t('Pick a reward', 'Elige un premio')) + '</b><span class="anaBar"><i style="width:' + Math.min(100, st / goal * 100) + '%"></i></span></div></div>' +
      (st >= goal ? '<button class="anaPri wide" data-a="redeem" data-kid="' + esc(k.id) + '">' + svg('trophy') + t('Reward earned! Use ' + goal + ' stars', '¡Ganó el premio! Usar ' + goal + ' estrellas') + '</button>' : '') +
      k.chores.map(c => '<div class="anaRow"><span class="anaIc">' + svg('check') + '</span><span class="anaTx" ' + itemAttrs('chore', k, c.id) + '><b>' + esc(c.title) + '</b></span><button class="anaStarBtn" data-a="chore" data-kid="' + esc(k.id) + '" data-id="' + esc(c.id) + '">+' + (+c.stars || 1) + ' ★</button></div>').join('') +
      '<div class="anaBtns">' + addBtn(itemAttrs('chore', k), t('Chore', 'Tarea de la casa')) + '<button data-a="unstar" data-kid="' + esc(k.id) + '">−1 ★</button>' + editBtn('reward', k.id) + '</div>');
    h += card(t('Drop-off and pick-up', 'Quién lo lleva y lo recoge'), 'route', '<div class="anaPick"><div class="anaPickHead"><span></span><small>' + t('Drops off', 'Lo lleva') + '</small><small>' + t('Picks up', 'Lo recoge') + '</small></div>' + [1, 2, 3, 4, 5].map(d => { const p = (k.pick || {})[d] || {}; return '<div class="anaPickRow' + (new Date().getDay() === d ? ' today' : '') + '"><b>' + WD()[d] + '</b><input data-a="pick" data-kid="' + esc(k.id) + '" data-d="' + d + '" data-w="drop" value="' + esc(p.drop || '') + '" placeholder="—" maxlength="40"><input data-a="pick" data-kid="' + esc(k.id) + '" data-d="' + d + '" data-w="pick" value="' + esc(p.pick || '') + '" placeholder="—" maxlength="40"></div>'; }).join('') + '</div><p class="anaHint">' + t('It shows up in your summary each school day.', 'Sale en tu resumen cada día de escuela.') + '</p>');
    return h;
  }
  function kMem(k) {
    const list = [...k.memories].sort((a, b) => (a.date || '') < (b.date || '') ? 1 : -1);
    return '<div class="anaQuick">' + addBtn(itemAttrs('mem', k), t('Add a memory', 'Agregar recuerdo')) + '</div>' + (list.length ? '<div class="anaMems">' + list.map(m => '<button class="anaMem" ' + itemAttrs('mem', k, m.id) + '>' + (m.photo ? '<span class="anaPhoto"><img data-photo="' + esc(m.id) + '" alt=""></span>' : '') + '<small>' + esc(m.date ? fmtLong(m.date) : '') + '</small><b>' + esc(m.text) + '</b></button>').join('') + '</div>' : empty(t('First words, lost teeth, funny moments. Add a photo if you like.', 'Primeras palabras, dientes que se caen, momentos chistosos. Con foto si quieres.')));
  }
  function vSos() {
    const k = kid(sosKid); if (!k) { tab = 'kids'; return vKids(); }
    const he = k.health, age = ageOf(k), sos = D.contacts.filter(c => c.sos && c.phone);
    let h = '<div class="anaHead"><button class="anaBack" data-a="kid" data-id="' + esc(k.id) + '" data-p="health" aria-label="' + t('Back', 'Volver') + '">' + svg('back') + '</button><div class="anaHeadTx"><small>' + t('Show this at the clinic', 'Muestra esto en la clínica') + '</small><h2 class="anaTitle">' + t('Emergency card', 'Tarjeta de emergencia') + '</h2></div>' + lockBtn() + '</div>';
    h += '<div class="anaSos" style="--c:' + esc(k.color) + '"><div class="anaSosTop"><span class="anaAvatar">' + initial(k) + '</span><div><b>' + esc(k.name) + '</b><small>' + esc([age !== '' ? age + t(' years old', ' años') : '', k.bday ? fmtLong(k.bday) : ''].filter(Boolean).join(' · ')) + '</small></div></div>' +
      '<div class="anaSosGrid"><div><small>' + t('Blood type', 'Tipo de sangre') + '</small><b>' + esc(he.blood || '—') + '</b></div><div class="hot"><small>' + t('Allergies', 'Alergias') + '</small><b>' + esc(he.allergies || t('None written', 'Ninguna anotada')) + '</b></div><div><small>' + t('Medicines they take', 'Medicinas que toma') + '</small><b>' + esc(he.meds || '—') + '</b></div><div><small>' + t('Health insurance', 'Seguro médico') + '</small><b>' + esc(he.ins || '—') + '</b></div></div>' +
      (he.notes ? '<p>' + esc(he.notes) + '</p>' : '') + telLink(t('Pediatrician', 'Pediatra') + (he.doctor ? ': ' + he.doctor : ''), he.docPhone) + sos.map(c => telLink(c.name + (c.role ? ' · ' + c.role : ''), c.phone)).join('') + '</div>';
    h += '<p class="anaHint">' + t('Add emergency contacts in More → Contacts and fill in Health to complete this card.', 'Agrega contactos de emergencia en Más → Contactos y llena Salud para completar esta tarjeta.') + '</p>' + editBtn('health', k.id);
    return h;
  }
  const when = a => a.kind === 'once' ? fmtDay(parse(a.date)) + (a.time ? ' · ' + fmtTime(a.time) : '') : (a.days || []).slice().sort().map(d => WD()[d]).join(', ') + (a.time ? ' · ' + fmtTime(a.time) + (a.end ? '–' + fmtTime(a.end) : '') : '') + (a.place ? ' · ' + a.place : '');
  const billWhen = b => (b.freq === 'once' ? fmtDay(parse(b.date)) : b.freq === 'weekly' ? t('Every ', 'Cada ') + WD()[+b.wd || 0] : b.freq === 'biweekly' ? t('Every 2 weeks', 'Cada 2 semanas') : t('Every month on the ' + b.day, 'Cada mes el día ' + b.day)) + (money(b.amount, b.cur) ? ' · ' + money(b.amount, b.cur) : '');

  /* Casa */
  function vHome() {
    let h = head(t('Home', 'Casa'), fmtDay(today(), { month: 'long', year: 'numeric' })) + seg('home', homePart, HPARTS());
    return h + ({ bills: hBills, subs: hSubs, maid: hMaid, budget: hBudget, dates: hDates, warr: hWarr })[homePart]();
  }
  const TILES = ['light', 'water', 'internet', 'phone', 'gas', 'rent', 'school', 'maid'];
  function hBills() {
    const now = today(), month = monthBills(now);
    const all = sums(month.map(x => [x.b.amount, x.b.cur])), paid = sums(month.filter(x => isPaid(x.b, x.d)).map(x => [x.b.amount, x.b.cur])), left = sums(month.filter(x => !isPaid(x.b, x.d)).map(x => [x.b.amount, x.b.cur]));
    let h = '<div class="anaTotals three"><div><small>' + t('This month', 'Este mes') + '</small><b>' + sumText(all) + '</b></div><div class="ok"><small>' + t('Paid', 'Pagado') + '</small><b>' + sumText(paid) + '</b></div><div class="due"><small>' + t('Still to pay', 'Falta') + '</small><b>' + sumText(left) + '</b></div></div>';
    h += '<div class="anaTiles">' + TILES.map(type => {
      const bs = D.bills.filter(b => b.type === type), m = month.filter(x => x.b.type === type), un = m.filter(x => !isPaid(x.b, x.d)), late = un.some(x => x.d < now);
      const st = !bs.length ? 'none' : !m.length ? 'idle' : late ? 'late' : un.length ? 'due' : 'paid';
      const amt = sumText(sums(m.map(x => [x.b.amount, x.b.cur])));
      const txt = st === 'none' ? t('Add', 'Agregar') : st === 'idle' ? t('Not this month', 'No este mes') : st === 'paid' ? '✓ ' + amt : st === 'late' ? t('Late · ', 'Atrasado · ') + amt : t('Due ', 'Vence ') + fmtDay(un[0].d, { day: 'numeric', month: 'short' });
      return '<button class="anaTile st-' + st + '" data-a="tile" data-v="' + type + '">' + bsvg(type) + '<b>' + esc(t(...BILLS[type])) + '</b><small>' + esc(txt) + '</small></button>';
    }).join('') + '</div>';
    h += card(t('This month', 'Este mes'), 'week', month.length ? month.map(({ b, d }) => row({ type: 'bill', ref: b, title: billName(b), kid: b.kid, paid: isPaid(b, d), date: d, time: '', extra: fmtDay(d, { day: 'numeric', month: 'short' }) })).join('') : empty(t('No payments this month yet.', 'Todavía no hay pagos este mes.')));
    if (D.bills.length) h += card(t('All payments', 'Todos los pagos'), 'bills', D.bills.map(b => '<div class="anaRow bill" data-edit="bill" data-id="' + esc(b.id) + '"><span class="anaIc">' + bsvg(b.type) + '</span><span class="anaTx"><b>' + esc(billName(b)) + '</b><small>' + kidTag(b.kid) + esc(billWhen(b)) + '</small></span>' + (b.freq === 'monthly' || !b.freq ? '<span class="anaHist">' + [5, 4, 3, 2, 1, 0].map(i => { const m = new Date(now.getFullYear(), now.getMonth() - i, 1), k = monthKey(m); return '<i class="' + ((b.paid || {})[k] ? 'on' : '') + '" title="' + esc(fmtDay(m, { month: 'short' })) + '"></i>'; }).join('') + '</span>' : '') + '</div>').join('') + '<p class="anaHint">' + t('The dots show the last 6 months. Filled means paid.', 'Los puntos son los últimos 6 meses. Lleno es pagado.') + '</p>');
    return h + '<div class="anaQuick"><button data-new="bill">' + svg('plus') + t('Add a payment', 'Agregar pago') + '</button></div>';
  }
  function hSubs() {
    const subs = D.bills.filter(b => b.type === 'subs'), per = b => b.freq === 'weekly' ? (+b.amount || 0) * 52 / 12 : b.freq === 'biweekly' ? (+b.amount || 0) * 26 / 12 : b.freq === 'once' ? 0 : +b.amount || 0;
    const tot = sums(subs.map(b => [per(b), b.cur]));
    return '<div class="anaTotals"><div><small>' + t('Every month', 'Cada mes') + '</small><b>' + sumText(tot) + '</b></div><div><small>' + t('Every year', 'Cada año') + '</small><b>' + sumText(Object.fromEntries(Object.entries(tot).map(([c, a]) => [c, a * 12]))) + '</b></div></div>' +
      card(t('Subscriptions', 'Suscripciones'), 'subs', (subs.length ? subs.map(b => '<div class="anaRow bill" data-edit="bill" data-id="' + esc(b.id) + '"><span class="anaIc">' + svg('subs') + '</span><span class="anaTx"><b>' + esc(billName(b)) + '</b><small>' + esc(billWhen(b)) + '</small></span>' + chev() + '</div>').join('') : empty(t('Netflix, Spotify, phone plans, Disney+…', 'Netflix, Spotify, planes de celular, Disney+…'))) + addBtn('data-new="bill" data-type="subs"', t('Subscription', 'Suscripción')));
  }
  function hMaid() {
    const m = D.maid, pays = D.bills.filter(b => b.type === 'maid'), now = today();
    let h = card(m.name || t('Housekeeper', 'Empleada'), 'maid', (info([[t('Days she comes', 'Días que viene'), (m.days || []).slice().sort().map(d => WD()[d]).join(', ')], [t('Notes', 'Notas'), m.notes]]) || empty(t('Add her name, phone and the days she comes.', 'Agrega su nombre, teléfono y los días que viene.'))) + telLink(t('Call', 'Llamar'), m.phone) + editBtn('maid'));
    h += card(t('Her pay', 'Su pago'), 'bills', (pays.length ? pays.map(b => { let nd = null; for (let i = -14; i < 40 && !nd; i++) { const d = add(now, i); if (billDue(b, d) && (!isPaid(b, d) || i >= 0)) nd = d; } return '<div class="anaRow bill" data-edit="bill" data-id="' + esc(b.id) + '"><span class="anaIc">' + svg('maid') + '</span><span class="anaTx"><b>' + esc(billName(b)) + '</b><small>' + esc(billWhen(b) + (nd ? ' · ' + t('next ', 'próximo ') + fmtDay(nd) : '')) + '</small></span>' + (nd ? '<button class="anaCheck' + (isPaid(b, nd) ? ' ok' : '') + '" data-a="pay" data-id="' + esc(b.id) + '" data-d="' + ymd(nd) + '">' + (isPaid(b, nd) ? '✓' : '') + '</button>' : '') + '</div>'; }).join('') : empty(t('Add how much and how often you pay her.', 'Agrega cuánto y cada cuánto le pagas.'))) + addBtn('data-new="bill" data-type="maid"', t('Her pay', 'Su pago')));
    const monthly = sums(pays.map(b => [b.freq === 'weekly' ? (+b.amount || 0) * 52 / 12 : b.freq === 'biweekly' ? (+b.amount || 0) * 26 / 12 : b.freq === 'once' ? 0 : +b.amount || 0, b.cur]));
    const y = now.getMonth() === 11 && now.getDate() > 20 ? now.getFullYear() + 1 : now.getFullYear(), paidY = !!m.agui[y], left = days(now, new Date(y, 11, 20));
    h += card(t('Aguinaldo ', 'Aguinaldo ') + y, 'gift', '<div class="anaAgui"><div><small>' + t('About', 'Aproximado') + '</small><b>' + sumText(monthly) + '</b><span>' + t('Due by December 20', 'A más tardar el 20 de diciembre') + (left >= 0 && !paidY ? ' · ' + whenN(left) : '') + '</span></div><button class="anaCheck' + (paidY ? ' ok' : '') + '" data-a="agui" data-y="' + y + '" aria-label="' + t('Paid', 'Pagado') + '">' + (paidY ? '✓' : '') + '</button></div><p class="anaHint">' + t('It is what you paid her from December to November, divided by 12. This is an estimate from the pay you saved here.', 'Es lo que le pagaste de diciembre a noviembre, dividido entre 12. Es un cálculo aproximado con el pago que guardaste aquí.') + '</p>');
    return h;
  }
  function hBudget() {
    const now = today(), mk = monthKey(now), month = monthBills(now);
    const inc = sums(D.budget.income.map(x => [x.amount, x.cur])), fixed = sums(month.map(x => [x.b.amount, x.b.cur])), sp = D.budget.spend.filter(x => (x.date || '').slice(0, 7) === mk), spent = sums(sp.map(x => [x.amount, x.cur]));
    const out = { ...fixed }; for (const [c, a] of Object.entries(spent)) out[c] = (out[c] || 0) + a;
    const left = {}; for (const c of new Set([...Object.keys(inc), ...Object.keys(out)])) left[c] = (inc[c] || 0) - (out[c] || 0);
    let h = '<div class="anaTotals three"><div class="ok"><small>' + t('Money in', 'Entra') + '</small><b>' + sumText(inc) + '</b></div><div class="due"><small>' + t('Money out', 'Sale') + '</small><b>' + sumText(out) + '</b></div><div class="' + (Object.values(left).some(v => v < 0) ? 'neg' : 'ok') + '"><small>' + t('Left', 'Queda') + '</small><b>' + sumText(left) + '</b></div></div>';
    const cats = {}; const addC = (k, a, c) => { if ((c || '₡') !== '₡' || isNaN(+a) || a === '') return; cats[k] = (cats[k] || 0) + +a; };
    for (const x of month) addC(['light', 'water', 'internet', 'phone', 'gas', 'rent'].includes(x.b.type) ? 'house' : x.b.type, x.b.amount, x.b.cur);
    for (const x of sp) addC('s:' + (x.cat || 'other'), x.amount, x.cur);
    const names = k => k.startsWith('s:') ? t(...SPEND[k.slice(2)] || SPEND.other) : k === 'house' ? t('Home bills', 'Servicios de la casa') : t(...BILLS[k] || BILLS.other), max = Math.max(1, ...Object.values(cats));
    if (Object.keys(cats).length) h += card(t('Where the money goes (₡)', 'A dónde se va la plata (₡)'), 'pie', Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, a]) => '<div class="anaBarRow"><span>' + esc(names(k)) + '</span><b>' + money(a, '₡') + '</b><span class="anaBar"><i style="width:' + (a / max * 100) + '%"></i></span></div>').join(''));
    h += card(t('Money in each month', 'Lo que entra cada mes'), 'bills', (D.budget.income.length ? D.budget.income.map(x => '<div class="anaRow" ' + itemAttrs('income', null, x.id) + '><span class="anaIc">' + svg('plus') + '</span><span class="anaTx"><b>' + esc(x.name) + '</b><small>' + esc(money(x.amount, x.cur)) + '</small></span>' + chev() + '</div>').join('') : empty(t('Salary, help from family, sales…', 'Salario, ayuda de la familia, ventas…'))) + addBtn(itemAttrs('income'), t('Income', 'Ingreso')));
    h += card(t('Spending this month', 'Gastos de este mes'), 'cart', (sp.length ? sp.slice().sort((a, b) => a.date < b.date ? 1 : -1).map(x => '<div class="anaRow" ' + itemAttrs('spend', null, x.id) + '><span class="anaIc">' + svg('cart') + '</span><span class="anaTx"><b>' + esc(x.name) + '</b><small>' + esc([money(x.amount, x.cur), t(...SPEND[x.cat] || SPEND.other), x.date ? fmtDay(parse(x.date)) : ''].join(' · ')) + '</small></span>' + chev() + '</div>').join('') : empty(t('Groceries, gas, outings…', 'Súper, gasolina, salidas…'))) + addBtn(itemAttrs('spend'), t('Expense', 'Gasto')));
    return h + '<p class="anaHint">' + t('Payments from the Payments tab count by themselves.', 'Los pagos de la pestaña Pagos se suman solos.') + '</p>';
  }
  function hDates() {
    const list = [...D.dates].sort((a, b) => (a.next || '9') < (b.next || '9') ? -1 : 1), now = today(), have = new Set(D.dates.map(x => norm(x.name)));
    let h = card(t('Car and house', 'Carro y casa'), 'car', (list.length ? list.map(x => { const n = x.next ? days(now, parse(x.next)) : null; return '<div class="anaRow' + (n !== null && n < 0 ? ' late' : n !== null && n <= 14 ? ' soon' : '') + '"><span class="anaIc">' + svg(x.cat === 'car' ? 'car' : 'tools') + '</span><span class="anaTx" ' + itemAttrs('date', null, x.id) + '><b>' + esc(x.name) + '</b><small>' + esc([x.next ? fmtLong(x.next) + ' · ' + whenN(n) : '', +x.every ? t('every ' + x.every + ' months', 'cada ' + x.every + (+x.every === 1 ? ' mes' : ' meses')) : ''].filter(Boolean).join(' · ')) + '</small></span><button class="anaMini2" data-a="datedone" data-id="' + esc(x.id) + '">' + t('Done', 'Hecho') + '</button></div>'; }).join('') : empty(t('Marchamo, RTV, insurance, oil, gas tank, water filter…', 'Marchamo, RTV, seguro, aceite, tanque de gas, filtro de agua…'))) + addBtn(itemAttrs('date'), t('Date', 'Fecha')));
    const pre = DATES.map((d, i) => [d, i]).filter(([d]) => !have.has(norm(d[1])));
    if (pre.length) h += card(t('Quick add', 'Agregar rápido'), 'plus', '<div class="anaChips">' + pre.map(([d, i]) => '<button data-a="datepre" data-i="' + i + '">' + svg(d[0] === 'car' ? 'car' : 'tools') + esc(d[1]) + '</button>').join('') + '</div>');
    return h + '<p class="anaHint">' + t('Tap Done and the next date moves forward by itself.', 'Toca Hecho y la próxima fecha se corre sola.') + '</p>';
  }
  function hWarr() {
    const list = [...D.warr].sort((a, b) => (a.until || '9') < (b.until || '9') ? -1 : 1), now = today();
    return card(t('Warranties', 'Garantías'), 'shield', (list.length ? list.map(w => { const n = w.until ? days(now, parse(w.until)) : null; return '<div class="anaRow' + (n !== null && n < 0 ? ' past' : n !== null && n <= 30 ? ' soon' : '') + '" ' + itemAttrs('warr', null, w.id) + '><span class="anaIc">' + svg('shield') + '</span><span class="anaTx"><b>' + esc(w.item) + '</b><small>' + esc([w.store, w.until ? (n < 0 ? t('Ended ', 'Venció ') : t('Until ', 'Hasta ')) + fmtLong(w.until) : ''].filter(Boolean).join(' · ')) + '</small></span>' + chev() + '</div>'; }).join('') : empty(t('Fridge, washer, phones, TV… and until when they are covered.', 'Refri, lavadora, celulares, tele… y hasta cuándo los cubre la garantía.'))) + addBtn(itemAttrs('warr'), t('Warranty', 'Garantía')));
  }

  /* Comida */
  function vFood() {
    const h = head(t('Food', 'Comida'), t('Menu, lunch boxes and shopping', 'Menú, loncheras y súper')) + seg('food', foodPart, FPARTS());
    return h + ({ menu: fMenu, lunch: fLunch, shop: fShop })[foodPart]();
  }
  const dishList = () => '<datalist id="anaDishList">' + D.food.dishes.map(d => '<option value="' + esc(d.name) + '">').join('') + '</datalist>';
  function fMenu() {
    let h = dishList() + '<div class="anaCard anaMenu"><h3>' + svg('food') + t('This week', 'Esta semana') + '</h3><div class="anaMenuHead"><span></span><small>' + t('Lunch', 'Almuerzo') + '</small><small>' + t('Dinner', 'Cena') + '</small></div>' + [1, 2, 3, 4, 5, 6, 0].map(d => { const m = D.food.menu[d] || {}; return '<div class="anaMenuRow' + (new Date().getDay() === d ? ' today' : '') + '"><b>' + WD()[d] + '</b><input list="anaDishList" data-a="menu" data-k="' + d + '.l" value="' + esc(m.l || '') + '" placeholder="—" maxlength="60"><input list="anaDishList" data-a="menu" data-k="' + d + '.d" value="' + esc(m.d || '') + '" placeholder="—" maxlength="60"></div>'; }).join('') + '<div class="anaBtns"><button class="anaPri" data-a="mklist">' + svg('cart') + t('Build the shopping list', 'Armar la lista del súper') + '</button><button data-a="menuclear">' + t('Clear', 'Limpiar') + '</button></div></div>';
    h += card(t('My dishes', 'Mis platos'), 'food', D.food.dishes.map(d => '<div class="anaRow" ' + itemAttrs('dish', null, d.id) + '><span class="anaIc">' + svg('food') + '</span><span class="anaTx"><b>' + esc(d.name) + '</b><small>' + esc(d.ing || '') + '</small></span>' + chev() + '</div>').join('') + addBtn(itemAttrs('dish'), t('Dish', 'Plato')));
    return h + '<p class="anaHint">' + t('Write dishes from your list and their ingredients go to the shopping list.', 'Escribe platos de tu lista y sus ingredientes pasan a la lista del súper.') + '</p>';
  }
  function fLunch() {
    let h = '<datalist id="anaLunchList">' + [...LUNCH(), ...D.food.dishes.map(d => d.name)].map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>';
    if (!D.kids.length) h += empty(t('Add the kids first.', 'Primero agrega a los niños.'));
    for (const k of D.kids) { const l = D.food.lunch[k.id] || {}; h += '<div class="anaCard anaMenu" style="--c:' + esc(k.color) + '"><h3><span class="anaKid">' + esc(k.name) + '</span></h3>' + [1, 2, 3, 4, 5].map(d => '<div class="anaMenuRow one' + (new Date().getDay() === d ? ' today' : '') + '"><b>' + WD()[d] + '</b><input list="anaLunchList" data-a="lunch" data-k="' + esc(k.id) + '.' + d + '" value="' + esc(l[d] || '') + '" placeholder="' + t('Lunch box', 'Lonchera') + '" maxlength="60"></div>').join('') + '</div>'; }
    h += card(t('Ideas', 'Ideas'), 'star', '<div class="anaChips">' + LUNCH().map(x => '<span class="anaIdea">' + esc(x) + '</span>').join('') + '</div>');
    return h + '<div class="anaBtns"><button class="anaPri" data-a="mklist">' + svg('cart') + t('Add to the shopping list', 'Pasar a la lista del súper') + '</button></div>';
  }
  function fShop() {
    const openL = D.food.shop.filter(x => !x.done), done = D.food.shop.filter(x => x.done);
    let h = '<div class="anaNew"><input data-a="shopq" placeholder="' + t('Add an item and press enter', 'Agrega algo y presiona enter') + '" enterkeyhint="done"><button class="anaPri" data-a="shopadd" aria-label="' + t('Add', 'Agregar') + '">+</button></div>';
    h += card(t('To buy', 'Por comprar') + (openL.length ? ' · ' + openL.length : ''), 'cart', openL.length ? openL.map(x => '<div class="anaRow"><button class="anaCheck" data-a="shop" data-id="' + esc(x.id) + '"></button><span class="anaTx"><b>' + esc(x.text) + '</b>' + (x.from ? '<small>' + esc(x.from) + '</small>' : '') + '</span><button class="anaX" data-a="shopdel" data-id="' + esc(x.id) + '" aria-label="' + t('Delete', 'Borrar') + '">×</button></div>').join('') : empty(t('The list is empty.', 'La lista está vacía.')));
    if (done.length) h += card(t('In the cart', 'En el carrito'), 'check', done.map(x => '<div class="anaRow paid"><button class="anaCheck ok" data-a="shop" data-id="' + esc(x.id) + '">✓</button><span class="anaTx"><b>' + esc(x.text) + '</b></span></div>').join('') + '<button class="anaGhost" data-a="shopclear">' + t('Clear bought items', 'Borrar lo comprado') + '</button>', ' anaDone');
    return h + '<div class="anaBtns"><button data-a="mklist">' + svg('food') + t('Add ingredients from the menu', 'Sumar ingredientes del menú') + '</button></div>';
  }

  /* Más */
  function vMore() {
    const canBadge = 'setAppBadge' in navigator;
    let h = head(t('More', 'Más'), t('Everything else, in one place', 'Todo lo demás, en un solo lugar'));
    h += '<div class="anaGridTiles">' + [['appts', 'me', t('My appointments', 'Mis citas')], ['journal', 'note', t('My notes', 'Mis notas')], ['notes', 'check', t('Reminders', 'Recordatorios')], ['bdays', 'gift', t('Birthdays', 'Cumpleaños')], ['contacts', 'call', t('Contacts', 'Contactos')], ['search', 'search', t('Search', 'Buscar')], ['week', 'week', t('Week', 'Semana')]].map(([k, ic, l]) => '<button data-a="tab" data-t="' + k + '">' + svg(ic) + '<span>' + esc(l) + '</span></button>').join('') + '</div>';
    h += '<div class="anaCard"><h3>' + svg('week') + t('Reminders on your iPhone', 'Recordatorios en tu iPhone') + '</h3><p>' + t('A web app on iPhone can’t send alerts on its own while it is closed. To get real alerts, add everything to the phone’s Calendar: payments warn you the days you chose before, activities 30 minutes before.', 'Una app web en iPhone no puede mandar avisos sola mientras está cerrada. Para recibir avisos de verdad, agrega todo al Calendario del teléfono: los pagos avisan los días que elegiste antes y las actividades 30 minutos antes.') + '</p><button class="anaPri wide" data-a="ics">' + t('Add everything to Calendar', 'Agregar todo al Calendario') + '</button><p class="anaHint">' + t('If you change something later, add it again. Calendar may show the old ones too; you can delete them there.', 'Si cambias algo después, agrégalo otra vez. El Calendario puede mostrar también los anteriores; los puedes borrar ahí.') + '</p><label class="anaSwitch"><input type="checkbox" data-a="discreet"' + (D.opt.discreet ? ' checked' : '') + '><span>' + t('Write cycle dates in Calendar as a flower only (🌸)', 'Escribir las fechas del ciclo en el Calendario solo con una flor (🌸)') + '</span></label><label class="anaSwitch"><input type="checkbox" data-a="sayCycle"' + (D.opt.sayCycle ? ' checked' : '') + '><span>' + t('Include my cycle when the summary is read aloud', 'Incluir mi ciclo cuando se lee el resumen en voz alta') + '</span></label>' +
      (canBadge ? '<label class="anaSwitch"><input type="checkbox" data-a="badge"' + (D.opt.badge ? ' checked' : '') + '><span>' + t('Show a number on the app icon for payments due and today’s activities', 'Mostrar un número en el ícono de la app con pagos por vencer y actividades de hoy') + '</span></label>' : '') + '</div>';
    h += '<div class="anaCard"><h3>' + svg('lock') + t('Privacy', 'Privacidad') + '</h3><p>' + t('Everything you write here is saved only on this phone. It is not uploaded and does not pass to other phones. The PIN keeps casual eyes out, but it is not strong protection: anyone who has this phone unlocked and knows the PIN can see it.', 'Todo lo que escribes aquí se guarda solo en este teléfono. No se sube a internet y no pasa a otros teléfonos. El PIN evita que otros miren por casualidad, pero no es una protección fuerte: quien tenga este teléfono desbloqueado y sepa el PIN lo puede ver.') + '</p><button data-a="pin">' + t('Change my PIN', 'Cambiar mi PIN') + '</button></div>';
    h += '<div class="anaCard"><h3>' + svg('notes') + t('Backup', 'Respaldo') + '</h3><p>' + t('Save a copy as a file, photos included, to keep it safe or move it to a new phone. Keep the file private.', 'Guarda una copia como archivo, con las fotos, para tenerla segura o pasarla a un teléfono nuevo. Guarda el archivo en privado.') + '</p><div class="anaBtns"><button data-a="export">' + t('Save a copy', 'Guardar copia') + '</button><label class="anaFile">' + t('Restore from a copy', 'Restaurar copia') + '<input type="file" accept=".json,application/json" data-a="import"></label></div></div>';
    h += '<button class="anaGhost danger" data-a="wipe">' + t('Delete all of Ana’s data on this phone', 'Borrar todos los datos de Ana en este teléfono') + '</button>';
    return h;
  }
  function vNotes() {
    let h = head(t('Reminders', 'Recordatorios'), t('Lists and reminders', 'Listas y recordatorios'), 'more');
    const op = D.notes.filter(n => !n.done).sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1), done = D.notes.filter(n => n.done);
    h += '<div class="anaNew"><input data-a="quicknote" placeholder="' + t('Write a reminder and press enter', 'Escribe un recordatorio y presiona enter') + '" enterkeyhint="done"><button class="anaPri" data-a="addnote">+</button></div>';
    h += '<div class="anaCard">' + (op.length ? op.map(n => '<div class="anaRow note"><button class="anaCheck" data-a="done" data-id="' + esc(n.id) + '" aria-label="' + t('Done', 'Hecho') + '"></button><span class="anaTx" data-edit="note" data-id="' + esc(n.id) + '"><b>' + esc(n.text) + '</b>' + (n.date ? '<small>' + esc(fmtDay(parse(n.date)) + (n.time ? ' · ' + fmtTime(n.time) : '')) + '</small>' : '') + '</span></div>').join('') : empty(t('Calls to make, things to buy for school, errands. Give one a day and it shows on that day.', 'Llamadas, cosas para la escuela, mandados. Si le pones día, sale ese día.'))) + addBtn('data-new="note"', t('Reminder with a date', 'Recordatorio con fecha')) + '</div>';
    if (done.length) h += '<div class="anaCard anaDone"><h3>' + t('Done', 'Hechos') + '</h3>' + done.slice(-15).reverse().map(n => '<div class="anaRow note"><button class="anaCheck ok" data-a="done" data-id="' + esc(n.id) + '">✓</button><span class="anaTx"><b>' + esc(n.text) + '</b></span><button class="anaX" data-a="delnote" data-id="' + esc(n.id) + '" aria-label="' + t('Delete', 'Borrar') + '">×</button></div>').join('') + '<button class="anaGhost" data-a="cleardone">' + t('Clear finished', 'Borrar los terminados') + '</button></div>';
    return h;
  }
  function vAppts() {
    const now = ymd(today()), up = D.appts.filter(a => a.date >= now).sort((a, b) => (a.date + a.time) < (b.date + b.time) ? -1 : 1), past = D.appts.filter(a => a.date < now).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 6);
    const r = a => '<div class="anaRow me' + (a.date < now ? ' past' : '') + '" ' + itemAttrs('appt', null, a.id) + '><span class="anaIc">' + svg('me') + '</span><span class="anaTx"><b>' + esc(a.what) + '</b><small>' + esc([fmtDay(parse(a.date)), a.time ? fmtTime(a.time) : '', a.place].filter(Boolean).join(' · ')) + '</small></span>' + chev() + '</div>';
    return head(t('My appointments', 'Mis citas'), t('Doctor, dentist, hair, anything for you', 'Doctor, dentista, salón, todo lo tuyo'), 'more') + card(t('Coming up', 'Próximas'), 'week', (up.length ? up.map(r).join('') : empty(t('Nothing scheduled.', 'Nada agendado.'))) + addBtn(itemAttrs('appt'), t('Appointment', 'Cita'))) + (past.length ? card(t('Past', 'Pasadas'), 'check', past.map(r).join(''), ' anaDone') : '');
  }
  function vJournal() {
    const list = [...D.journal].sort((a, b) => a.at < b.at ? 1 : -1);
    return head(t('My notes', 'Mis notas'), t('Only for you', 'Solo para ti'), 'more') + '<div class="anaCard"><textarea data-a="jtext" rows="3" placeholder="' + t('Write anything…', 'Escribe lo que quieras…') + '"></textarea><div class="anaBtns"><button class="anaPri" data-a="jadd">' + t('Save note', 'Guardar nota') + '</button></div></div>' + list.map(j => '<button class="anaCard anaJournal" ' + itemAttrs('journal', null, j.id) + '><small>' + esc(new Date(j.at).toLocaleString(loc(), { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })) + '</small><p>' + esc(j.text) + '</p></button>').join('');
  }
  function vBdays() {
    const now = today(), rows = [...D.kids.filter(k => k.bday).map(k => ({ k, name: k.name, date: k.bday, rel: t('Your kid', 'Tu hijo/a') })), ...D.people.filter(p => p.date).map(p => ({ p, name: p.name, date: p.date, rel: p.rel, gifts: p.gifts }))].map(x => ({ ...x, nx: nextYearly(x.date) })).sort((a, b) => a.nx - b.nx);
    return head(t('Birthdays', 'Cumpleaños'), t('With gift ideas and a reminder a week before', 'Con ideas de regalo y aviso una semana antes'), 'more') + card(t('Coming up', 'Próximos'), 'gift', (rows.length ? rows.map(x => { const n = days(now, x.nx), yr = +x.date.slice(0, 4), turns = yr > 1900 ? x.nx.getFullYear() - yr : 0; return '<div class="anaRow bday' + (n <= 7 ? ' soon' : '') + '" ' + (x.k ? 'data-a="kid" data-id="' + esc(x.k.id) + '"' : itemAttrs('person', null, x.p.id)) + '><span class="anaIc">' + svg(x.k ? 'cake' : 'gift') + '</span><span class="anaTx"><b>' + esc(x.name) + (turns > 0 ? ' · ' + t('turns ' + turns, 'cumple ' + turns) : '') + '</b><small>' + esc([x.rel, fmtDay(x.nx, { day: 'numeric', month: 'long' }) + ' · ' + whenN(n), x.gifts ? '🎁 ' + x.gifts : ''].filter(Boolean).join(' · ')) + '</small></span>' + chev() + '</div>'; }).join('') : empty(t('Family and friends’ birthdays go here.', 'Aquí van los cumpleaños de familia y amigos.'))) + addBtn(itemAttrs('person'), t('Birthday', 'Cumpleaños')));
  }
  function vContacts() {
    const auto = [];
    for (const k of D.kids) { const he = k.health, sc = k.school; if (he.docPhone) auto.push([t('Pediatrician', 'Pediatra') + ' · ' + k.name, he.doctor, he.docPhone]); if (he.dentPhone) auto.push([t('Dentist', 'Dentista') + ' · ' + k.name, he.dentist, he.dentPhone]); if (sc.phone) auto.push([t('Teacher', 'Maestra') + ' · ' + k.name, sc.teacher, sc.phone]); }
    if (D.maid.phone) auto.push([t('Housekeeper', 'Empleada'), D.maid.name, D.maid.phone]);
    let h = head(t('Contacts', 'Contactos'), t('Tap to call', 'Toca para llamar'), 'more');
    h += card(t('My contacts', 'Mis contactos'), 'call', (D.contacts.length ? D.contacts.map(c => '<div class="anaContact"><span class="anaTx" ' + itemAttrs('contact', null, c.id) + '><b>' + esc(c.name) + (c.sos ? ' <em class="anaSosTag">SOS</em>' : '') + '</b><small>' + esc([c.role, c.phone].filter(Boolean).join(' · ')) + '</small></span>' + (c.phone ? '<a class="anaCallBtn" href="tel:' + esc(tel(c.phone)) + '" aria-label="' + t('Call', 'Llamar') + '">' + svg('call') + '</a>' : '') + '</div>').join('') : empty(t('Plumber, pharmacy, family, emergency contacts…', 'Plomero, farmacia, familia, contactos de emergencia…'))) + addBtn(itemAttrs('contact'), t('Contact', 'Contacto')));
    if (auto.length) h += card(t('From the kids and the house', 'De los niños y la casa'), 'kids', auto.map(([role, name, p]) => '<div class="anaContact"><span class="anaTx"><b>' + esc(name || role) + '</b><small>' + esc(role + ' · ' + p) + '</small></span><a class="anaCallBtn" href="tel:' + esc(tel(p)) + '" aria-label="' + t('Call', 'Llamar') + '">' + svg('call') + '</a></div>').join(''));
    return h;
  }
  function vSearch() {
    return head(t('Search', 'Buscar'), t('Find anything by typing a word', 'Encuentra lo que sea escribiendo una palabra'), 'today') + '<div class="anaSearch">' + svg('search') + '<input data-a="q" type="search" value="' + esc(query) + '" placeholder="' + t('Swimming, vaccine, light, Enzo…', 'Natación, vacuna, luz, Enzo…') + '" enterkeyhint="search" autocomplete="off"></div><div class="anaResults">' + results(query) + '</div>';
  }
  function results(q) {
    q = norm(q); if (q.length < 2) return empty(t('Type at least two letters.', 'Escribe al menos dos letras.'));
    const out = [], hit = (...xs) => xs.some(x => norm(x).includes(q)), push = (ic, title, sub, attrs) => out.push('<div class="anaRow" ' + attrs + '><span class="anaIc">' + svg(ic) + '</span><span class="anaTx"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span>' + chev() + '</div>');
    const K = id => kid(id)?.name || '';
    for (const a of D.acts) if (hit(a.title, a.place, a.notes, a.bring, K(a.kid))) push('star', a.title, [K(a.kid), when(a)].filter(Boolean).join(' · '), 'data-edit="act" data-id="' + esc(a.id) + '"');
    for (const b of D.bills) if (hit(billName(b), b.notes, t(...BILLS[b.type] || BILLS.other), K(b.kid))) push(P[b.type] ? b.type : 'bills', billName(b), billWhen(b), 'data-edit="bill" data-id="' + esc(b.id) + '"');
    for (const n of D.notes) if (hit(n.text)) push('note', n.text, t('Reminder', 'Recordatorio'), 'data-edit="note" data-id="' + esc(n.id) + '"');
    for (const k of D.kids) {
      const go = p => 'data-a="kid" data-id="' + esc(k.id) + '" data-p="' + p + '"';
      if (hit(k.name)) push('kids', k.name, t('Kid', 'Niño/a'), go('agenda'));
      if (hit(...Object.values(k.health))) push('health', k.name + ' · ' + t('Health', 'Salud'), [k.health.allergies, k.health.blood].filter(Boolean).join(' · '), go('health'));
      for (const s of k.shots) if (hit(s.name)) push('syringe', s.name, k.name, go('health'));
      for (const v of k.visits) if (hit(v.note, v.place, visitName(v))) push('health', visitName(v), k.name + ' · ' + fmtDay(parse(v.date)), go('health'));
      for (const m of k.medlog) if (hit(m.name)) push('pill', m.name, k.name + ' · ' + ago(m.at), go('health'));
      if (hit(...Object.values(k.school))) push('school', k.name + ' · ' + t('School', 'Escuela'), k.school.name || '', go('school'));
      for (const x of [...k.hw, ...k.sevents]) if (hit(x.title, x.subject)) push('book', x.title, k.name, go('school'));
      for (const g of k.grades) if (hit(g.subject, g.term)) push('trophy', g.subject + ' · ' + g.grade, k.name + ' · ' + (g.term || ''), go('school'));
      for (const s of k.supplies) if (hit(s.text)) push('cart', s.text, k.name + ' · ' + t('Supplies', 'Útiles'), go('school'));
      if (hit(...Object.values(k.sizes))) push('shirt', k.name + ' · ' + t('Sizes', 'Tallas'), [k.sizes.top, k.sizes.shoes].filter(Boolean).join(' · '), go('care'));
      for (const m of k.memories) if (hit(m.text)) push('camera', m.text, k.name, go('memories'));
    }
    for (const p of D.people) if (hit(p.name, p.rel, p.gifts)) push('gift', p.name, [p.rel, p.date ? fmtDay(parse(p.date), { day: 'numeric', month: 'long' }) : ''].filter(Boolean).join(' · '), itemAttrs('person', null, p.id));
    for (const c of D.contacts) if (hit(c.name, c.role, c.phone)) push('call', c.name, [c.role, c.phone].filter(Boolean).join(' · '), itemAttrs('contact', null, c.id));
    for (const x of D.dates) if (hit(x.name, x.note)) push(x.cat === 'car' ? 'car' : 'tools', x.name, x.next ? fmtLong(x.next) : '', itemAttrs('date', null, x.id));
    for (const w of D.warr) if (hit(w.item, w.store, w.note)) push('shield', w.item, w.until ? fmtLong(w.until) : '', itemAttrs('warr', null, w.id));
    for (const a of D.appts) if (hit(a.what, a.place, a.note)) push('me', a.what, fmtDay(parse(a.date)), itemAttrs('appt', null, a.id));
    for (const j of D.journal) if (hit(j.text)) push('note', j.text.slice(0, 60), t('My notes', 'Mis notas'), itemAttrs('journal', null, j.id));
    for (const d of D.food.dishes) if (hit(d.name, d.ing)) push('food', d.name, d.ing || '', itemAttrs('dish', null, d.id));
    for (const s of D.food.shop) if (hit(s.text)) push('cart', s.text, t('Shopping list', 'Lista del súper'), 'data-a="tab" data-t="food" data-p="shop"');
    for (const x of [...D.budget.income, ...D.budget.spend]) if (hit(x.name)) push('pie', x.name, money(x.amount, x.cur), 'data-a="tab" data-t="home" data-p="budget"');
    if (hit(D.maid.name, D.maid.notes, t('Housekeeper', 'Empleada'))) push('maid', D.maid.name || t('Housekeeper', 'Empleada'), t('Housekeeper', 'Empleada'), 'data-a="tab" data-t="home" data-p="maid"');
    return out.length ? '<div class="anaCard">' + out.slice(0, 60).join('') + '</div>' : empty(t('Nothing found.', 'No encontré nada.'));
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
    let h = head(t('My cycle', 'Mi ciclo'), t('Only on this phone', 'Solo en este teléfono'));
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
    const k = kid(id) || fixKid({ id: uid(), name: '', color: COLORS[D.kids.length % COLORS.length], bday: '' }), isNew = !kid(id);
    openSheet(isNew ? t('Add a kid', 'Agregar hijo/a') : k.name,
      field(t('Name', 'Nombre'), inp('name', k.name, 'text', 'required maxlength="30" autocomplete="off"')) +
      '<div class="anaField">' + t('Color', 'Color') + '<div class="anaColors">' + COLORS.map(c => '<label><input type="radio" name="color" value="' + c + '"' + (c === k.color ? ' checked' : '') + '><i style="--c:' + c + '"></i></label>').join('') + '</div></div>' +
      '<div class="anaTwo">' + field(t('Age', 'Edad'), inp('age', k.age ?? '', 'number', 'inputmode="numeric" min="0" max="25"')) + field(t('Birthday (optional)', 'Cumpleaños (opcional)'), inp('bday', k.bday, 'date')) + '</div><p class="anaHint">' + t('With the birthday, the age updates by itself and you get a reminder a week before.', 'Con el cumpleaños, la edad se actualiza sola y te avisa una semana antes.') + '</p>',
      v => { if (!v.name.trim()) { toast(t('Write a name', 'Escribe un nombre')); return false; } Object.assign(k, { name: v.name.trim(), color: v.color || k.color, bday: v.bday || '', age: v.age === '' ? '' : Math.max(0, Math.round(+v.age)) }); if (isNew) D.kids.push(k); },
      isNew ? null : () => { D.kids = D.kids.filter(x => x.id !== k.id); D.acts.forEach(a => { if (a.kid === k.id) a.kid = ''; }); D.bills.forEach(b => { if (b.kid === k.id) b.kid = ''; }); delete D.food.lunch[k.id]; for (const m of k.memories) photoDel(m.id); if (kidId === k.id) { kidId = null; tab = 'kids'; } });
  }
  function editAct(id, kidId0) {
    const a = D.acts.find(x => x.id === id) || { id: uid(), kid: kidId0 || '', title: '', kind: 'weekly', days: [], date: ymd(today()), time: '', end: '', place: '', notes: '', until: '', bring: '' }, isNew = !D.acts.find(x => x.id === id);
    const f = openSheet(isNew ? t('New activity', 'Nueva actividad') : a.title,
      field(t('What', 'Qué'), inp('title', a.title, 'text', 'required maxlength="60" placeholder="' + t('Swimming, football, dentist…', 'Natación, fútbol, dentista…') + '"')) +
      field(t('Who', 'Quién'), kidSelect(a.kid)) +
      '<div class="anaSeg"><label><input type="radio" name="kind" value="weekly"' + (a.kind !== 'once' ? ' checked' : '') + '><span>' + t('Every week', 'Cada semana') + '</span></label><label><input type="radio" name="kind" value="once"' + (a.kind === 'once' ? ' checked' : '') + '><span>' + t('One day', 'Un día') + '</span></label></div>' +
      '<p class="anaHint anaWeekly">' + t('“Every week” repeats by itself on the days you pick.', '“Cada semana” se repite sola los días que elijas.') + '</p>' +
      '<div class="anaField anaWeekly">' + t('Days', 'Días') + '<div class="anaWd">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<label><input type="checkbox" name="wd" value="' + d + '"' + ((a.days || []).includes(d) ? ' checked' : '') + '><span>' + WD()[d] + '</span></label>').join('') + '</div></div>' +
      '<div class="anaOnce">' + field(t('Date', 'Fecha'), inp('date', a.date, 'date')) + '</div>' +
      '<div class="anaTwo">' + field(t('Starts', 'Empieza'), inp('time', a.time, 'time')) + field(t('Ends', 'Termina'), inp('end', a.end, 'time')) + '</div>' +
      field(t('Where', 'Dónde'), inp('place', a.place, 'text', 'maxlength="60"')) +
      field(t('What to bring (separate with commas)', 'Qué llevar (separa con comas)'), inp('bring', a.bring, 'text', 'maxlength="160" placeholder="' + t('uniform, snack, money', 'uniforme, merienda, plata') + '"')) +
      '<div class="anaWeekly">' + field(t('Until (optional, e.g. end of school year)', 'Hasta (opcional, ej. fin de curso)'), inp('until', a.until, 'date')) + '</div>' +
      field(t('Notes (who picks up, anything else)', 'Notas (quién recoge, otros detalles)'), '<textarea name="notes" rows="2" maxlength="300">' + esc(a.notes) + '</textarea>') +
      '<label class="anaCheckLine"><input type="checkbox" name="cal"><span>' + t('Also add it to the iPhone Calendar (alert 30 minutes before)', 'Agregarla también al Calendario del iPhone (avisa 30 minutos antes)') + '</span></label>',
      v => { if (!v.title.trim()) { toast(t('Write what it is', 'Escribe qué es')); return false; } if (v.kind === 'weekly' && !v._days.length) { toast(t('Pick at least one day', 'Elige al menos un día')); return false; } if (v.kind === 'once' && !v.date) { toast(t('Pick the date', 'Elige la fecha')); return false; }
        Object.assign(a, { title: v.title.trim(), kid: v.kid, kind: v.kind, days: v._days, date: v.date, time: v.time, end: v.end, place: v.place.trim(), bring: (v.bring || '').trim(), until: v.until, notes: v.notes.trim() }); if (isNew) { a.from = ymd(today()); D.acts.push(a); }
        if (v.cal) { download(ics([evAct(a)]), 'ana-' + slug(a.title) + '.ics'); setTimeout(() => toast(t('Open the file and tap Add', 'Abre el archivo y toca Agregar')), 300); } },
      isNew ? null : () => { D.acts = D.acts.filter(x => x.id !== a.id); });
    const sync = () => { const once = f.kind.value === 'once'; f.querySelectorAll('.anaWeekly').forEach(e => e.hidden = once); f.querySelectorAll('.anaOnce').forEach(e => e.hidden = !once); };
    f.addEventListener('change', sync); sync();
  }
  function editBill(id, preset = {}) {
    const found = D.bills.find(x => x.id === id), b = found || Object.assign({ id: uid(), type: 'school', name: '', kid: '', amount: '', cur: '₡', freq: 'monthly', day: 1, wd: 6, date: ymd(today()), start: ymd(today()), remind: 3, notes: '', paid: {} }, preset);
    if (!found && b.type === 'maid' && !b.name) b.name = t('Pay ', 'Pago de ') + (D.maid.name || t('the housekeeper', 'la empleada'));
    if (!found && b.type === 'maid' && !preset.freq) b.freq = 'weekly';
    const FQ = [['monthly', t('Every month', 'Cada mes')], ['weekly', t('Every week', 'Cada semana')], ['biweekly', t('Every 2 weeks', 'Cada 2 semanas')], ['once', t('One time', 'Una vez')]];
    const f = openSheet(found ? billName(b) : t('New payment', 'Nuevo pago'),
      field(t('Type', 'Tipo'), '<select name="type">' + Object.entries(BILLS).map(([k, [e, s]]) => '<option value="' + k + '"' + (k === b.type ? ' selected' : '') + '>' + t(e, s) + '</option>').join('') + '</select>') +
      field(t('Name (optional)', 'Nombre (opcional)'), inp('name', b.name, 'text', 'maxlength="50" placeholder="' + t('School monthly fee, ICE, AyA, Netflix…', 'Mensualidad escuela, ICE, AyA, Netflix…') + '"')) +
      field(t('For which kid (optional)', 'Para cuál hijo/a (opcional)'), kidSelect(b.kid)) +
      '<div class="anaTwo">' + field(t('Amount', 'Monto'), inp('amount', b.amount, 'number', 'inputmode="decimal" min="0" step="any"')) + field(t('Currency', 'Moneda'), '<select name="cur"><option' + (b.cur !== '$' ? ' selected' : '') + '>₡</option><option' + (b.cur === '$' ? ' selected' : '') + '>$</option></select>') + '</div>' +
      field(t('How often', 'Cada cuánto'), '<select name="freq">' + FQ.map(([k, l]) => '<option value="' + k + '"' + ((b.freq || 'monthly') === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>') +
      '<div class="anaFq m">' + field(t('Due on day of the month', 'Vence el día del mes'), inp('day', b.day, 'number', 'inputmode="numeric" min="1" max="31"')) + '</div>' +
      '<div class="anaFq w">' + field(t('Day of the week', 'Día de la semana'), '<select name="wd">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<option value="' + d + '"' + (+b.wd === d ? ' selected' : '') + '>' + WD()[d] + '</option>').join('') + '</select>') + '</div>' +
      '<div class="anaFq b">' + field(t('First payment date', 'Fecha del primer pago'), inp('start', b.start, 'date')) + '</div>' +
      '<div class="anaFq o">' + field(t('Due date', 'Fecha de pago'), inp('date', b.date, 'date')) + '</div>' +
      field(t('Remind me this many days before', 'Avisarme estos días antes'), inp('remind', b.remind, 'number', 'inputmode="numeric" min="0" max="30"')) +
      field(t('Notes (account number stays out of here)', 'Notas (sin números de cuenta)'), '<textarea name="notes" rows="2" maxlength="300">' + esc(b.notes) + '</textarea>'),
      v => { const day = Math.round(+v.day); if (v.freq === 'monthly' && !(day >= 1 && day <= 31)) { toast(t('Day must be 1 to 31', 'El día debe ser de 1 a 31')); return false; } if (v.freq === 'once' && !v.date) { toast(t('Pick the date', 'Elige la fecha')); return false; } if (v.freq === 'biweekly' && !v.start) { toast(t('Pick the first payment date', 'Elige la fecha del primer pago')); return false; }
        const was = b.freq;
        Object.assign(b, { type: v.type, name: v.name.trim(), kid: v.kid, amount: v.amount === '' ? '' : Math.max(0, +v.amount), cur: v.cur, freq: v.freq, day: day || 1, wd: +v.wd, date: v.date, remind: Math.min(30, Math.max(0, Math.round(+v.remind || 0))), notes: v.notes.trim() });
        if (v.freq === 'biweekly') b.start = v.start; else if (v.freq === 'weekly') b.start = found && was === 'weekly' ? b.start : ymd(today()); else if (v.freq === 'monthly' && (!found || was !== 'monthly')) { const n = today(); b.start = ymd(new Date(n.getFullYear(), n.getMonth(), 1)); }
        if (!found) D.bills.push(b); },
      found ? () => { D.bills = D.bills.filter(x => x.id !== b.id); } : null, found ? '<button type="button" data-s="ics1">' + t('Add to Calendar', 'Al Calendario') + '</button>' : '');
    const sync = () => { const q = f.freq.value; f.querySelector('.anaFq.m').hidden = q !== 'monthly'; f.querySelector('.anaFq.w').hidden = q !== 'weekly'; f.querySelector('.anaFq.b').hidden = q !== 'biweekly'; f.querySelector('.anaFq.o').hidden = q !== 'once'; };
    f.addEventListener('change', sync); sync();
    f.addEventListener('ana-ics', () => { const e = evBill(b); if (e) download(ics([e]), 'ana-' + slug(billName(b)) + '.ics'); });
  }

  /* simple forms for the smaller lists */
  const opt = (...pairs) => ({ opts: pairs });
  const FORMS = () => ({
    hw: { list: k => k.hw, title: [t('Homework or exam', 'Tarea o examen'), t('Homework or exam', 'Tarea o examen')], spec: [['title', t('What', 'Qué'), 'text', { req: 1, ph: t('Math page 20, science project…', 'Página 20 de mate, proyecto de ciencias…') }], ['kind', t('Type', 'Tipo'), 'select', opt(['hw', t('Homework', 'Tarea')], ['exam', t('Exam', 'Examen')], ['project', t('Project', 'Proyecto')])], ['due', t('Due on', 'Para el'), 'date', { req: 1, half: 1 }], ['subject', t('Subject', 'Materia'), 'text', { half: 1 }]] },
    sevent: { list: k => k.sevents, title: [t('School date', 'Fecha de la escuela'), t('School date', 'Fecha de la escuela')], spec: [['title', t('What', 'Qué'), 'text', { req: 1, ph: t('Parents’ meeting, school holiday…', 'Reunión de padres, feriado…') }], ['kind', t('Type', 'Tipo'), 'select', opt(...Object.entries(SEV()))], ['date', t('Date', 'Fecha'), 'date', { req: 1, half: 1 }], ['time', t('Time', 'Hora'), 'time', { half: 1 }]] },
    grade: { list: k => k.grades, title: [t('Grade', 'Nota'), t('Grade', 'Nota')], spec: [['term', t('Term', 'Periodo'), 'text', { ph: t('First term 2027', 'I trimestre 2027') }], ['subject', t('Subject', 'Materia'), 'text', { req: 1, half: 1 }], ['grade', t('Grade', 'Nota'), 'text', { req: 1, half: 1 }]] },
    shot: { list: k => k.shots, title: [t('Vaccine', 'Vacuna'), t('Vaccine', 'Vacuna')], spec: [['name', t('Vaccine', 'Vacuna'), 'text', { req: 1, ph: t('Flu, booster…', 'Influenza, refuerzo…') }], ['given', t('Given on', 'Puesta el'), 'date', { half: 1 }], ['next', t('Next dose', 'Próxima dosis'), 'date', { half: 1 }], ['note', t('Notes', 'Notas'), 'text']] },
    visit: { list: k => k.visits, title: [t('Appointment', 'Cita'), t('Appointment', 'Cita')], spec: [['kind', t('With', 'Con'), 'select', opt(['doctor', t('Doctor', 'Doctor')], ['dentist', t('Dentist', 'Dentista')], ['other', t('Other', 'Otro')])], ['date', t('Date', 'Fecha'), 'date', { req: 1, half: 1 }], ['time', t('Time', 'Hora'), 'time', { half: 1 }], ['place', t('Where', 'Dónde'), 'text'], ['note', t('What for', 'Para qué'), 'text']] },
    med: { list: k => k.medlog, title: [t('Medicine given', 'Medicina que le di'), t('Medicine given', 'Medicina que le di')], def: () => ({ at: ymd(new Date()) + 'T' + hhmm() }), spec: [['name', t('Medicine', 'Medicina'), 'text', { req: 1 }], ['dose', t('How much', 'Cuánto'), 'text', { ph: t('5 ml, 1 tablet…', '5 ml, 1 pastilla…') }], ['at', t('When', 'Cuándo'), 'datetime-local', { req: 1 }]] },
    chore: { list: k => k.chores, title: [t('Chore', 'Tarea de la casa'), t('Chore', 'Tarea de la casa')], def: () => ({ stars: 1 }), spec: [['title', t('What', 'Qué'), 'text', { req: 1, ph: t('Make the bed, feed the dog…', 'Tender la cama, darle comida al perro…') }], ['stars', t('Stars', 'Estrellas'), 'number', {}]] },
    mem: { list: k => k.memories, title: [t('New memory', 'Nuevo recuerdo'), t('Memory', 'Recuerdo')], def: () => ({ date: ymd(today()) }), spec: [['date', t('Date', 'Fecha'), 'date'], ['text', t('What happened', 'Qué pasó'), 'area', { req: 1 }], ['photo', t('Photo (optional)', 'Foto (opcional)'), 'file']],
      after: (o, f) => { const file = f.querySelector('[name=photo]')?.files?.[0]; if (!file) return; o.photo = true; shrink(file).then(b => photoPut(o.id, b)).then(() => { urls.delete(o.id); render(); }).catch(() => { o.photo = false; save(); render(); toast(t('That photo could not be saved', 'No se pudo guardar esa foto')); }); }, del: o => photoDel(o.id) },
    person: { list: () => D.people, title: [t('Birthday', 'Cumpleaños'), t('Birthday', 'Cumpleaños')], spec: [['name', t('Name', 'Nombre'), 'text', { req: 1 }], ['rel', t('Who is it', 'Quién es'), 'text', { ph: t('Mom, friend, cousin…', 'Mamá, amiga, primo…') }], ['date', t('Birthday', 'Cumpleaños'), 'date', { req: 1 }], ['gifts', t('Gift ideas', 'Ideas de regalo'), 'area']] },
    contact: { list: () => D.contacts, title: [t('Contact', 'Contacto'), t('Contact', 'Contacto')], spec: [['name', t('Name', 'Nombre'), 'text', { req: 1 }], ['role', t('Who is it', 'Quién es'), 'text', { ph: t('Pharmacy, plumber, grandma…', 'Farmacia, plomero, abuela…') }], ['phone', t('Phone', 'Teléfono'), 'tel'], ['sos', t('Emergency contact (shows on the kids’ emergency card)', 'Contacto de emergencia (sale en la tarjeta de emergencia de los niños)'), 'check']] },
    date: { list: () => D.dates, title: [t('Car or house date', 'Fecha del carro o la casa'), t('Car or house date', 'Fecha del carro o la casa')], def: () => ({ cat: 'car', every: 12 }), spec: [['name', t('What', 'Qué'), 'text', { req: 1 }], ['cat', t('For', 'Para'), 'select', opt(['car', t('Car', 'Carro')], ['house', t('House', 'Casa')])], ['next', t('Next time', 'Próxima vez'), 'date', { req: 1, half: 1 }], ['every', t('Every (months)', 'Cada (meses)'), 'number', { half: 1 }], ['note', t('Notes', 'Notas'), 'text']] },
    warr: { list: () => D.warr, title: [t('Warranty', 'Garantía'), t('Warranty', 'Garantía')], spec: [['item', t('What', 'Qué'), 'text', { req: 1, ph: t('Fridge, washer…', 'Refri, lavadora…') }], ['store', t('Where it was bought', 'Dónde se compró'), 'text'], ['bought', t('Bought', 'Comprado'), 'date', { half: 1 }], ['until', t('Covered until', 'Cubierto hasta'), 'date', { req: 1, half: 1 }], ['note', t('Notes', 'Notas'), 'text']] },
    appt: { list: () => D.appts, title: [t('My appointment', 'Mi cita'), t('My appointment', 'Mi cita')], spec: [['what', t('What', 'Qué'), 'text', { req: 1, ph: t('Gynecologist, dentist, hair…', 'Ginecóloga, dentista, salón…') }], ['date', t('Date', 'Fecha'), 'date', { req: 1, half: 1 }], ['time', t('Time', 'Hora'), 'time', { half: 1 }], ['place', t('Where', 'Dónde'), 'text'], ['note', t('Notes', 'Notas'), 'text']] },
    journal: { list: () => D.journal, title: [t('Note', 'Nota'), t('Note', 'Nota')], def: () => ({ at: new Date().toISOString() }), spec: [['text', t('Note', 'Nota'), 'area', { req: 1 }]] },
    income: { list: () => D.budget.income, title: [t('Money in each month', 'Ingreso del mes'), t('Money in each month', 'Ingreso del mes')], def: () => ({ cur: '₡' }), spec: [['name', t('What', 'Qué'), 'text', { req: 1, ph: t('Salary', 'Salario') }], ['amount', t('Amount', 'Monto'), 'number', { req: 1, half: 1 }], ['cur', t('Currency', 'Moneda'), 'cur', { half: 1 }]] },
    spend: { list: () => D.budget.spend, title: [t('Expense', 'Gasto'), t('Expense', 'Gasto')], def: () => ({ cur: '₡', date: ymd(today()), cat: 'food' }), spec: [['name', t('What', 'Qué'), 'text', { req: 1 }], ['amount', t('Amount', 'Monto'), 'number', { req: 1, half: 1 }], ['cur', t('Currency', 'Moneda'), 'cur', { half: 1 }], ['cat', t('Category', 'Categoría'), 'select', opt(...Object.entries(SPEND).map(([k, v]) => [k, t(...v)]))], ['date', t('Date', 'Fecha'), 'date']] },
    dish: { list: () => D.food.dishes, title: [t('Dish', 'Plato'), t('Dish', 'Plato')], spec: [['name', t('Name', 'Nombre'), 'text', { req: 1 }], ['ing', t('Ingredients, separated by commas', 'Ingredientes, separados por comas'), 'area']] }
  });
  const OBJS = () => ({
    health: { obj: k => k.health, title: t('Health', 'Salud'), spec: [['blood', t('Blood type', 'Tipo de sangre'), 'select', opt(['', '—'], ...['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(x => [x, x]))], ['allergies', t('Allergies', 'Alergias'), 'area'], ['meds', t('Medicines they take', 'Medicinas que toma'), 'text'], ['doctor', t('Pediatrician', 'Pediatra'), 'text', { half: 1 }], ['docPhone', t('Phone', 'Teléfono'), 'tel', { half: 1 }], ['dentist', t('Dentist', 'Dentista'), 'text', { half: 1 }], ['dentPhone', t('Phone', 'Teléfono'), 'tel', { half: 1 }], ['ins', t('Health insurance', 'Seguro médico'), 'text', { ph: 'CCSS, INS…' }], ['notes', t('Notes', 'Notas'), 'area']] },
    school: { obj: k => k.school, title: t('School', 'Escuela'), spec: [['name', t('School', 'Escuela'), 'text'], ['grade', t('Grade', 'Grado'), 'text', { half: 1 }], ['teacher', t('Teacher', 'Maestra'), 'text', { half: 1 }], ['phone', t('Teacher’s phone', 'Teléfono de la maestra'), 'tel'], ['email', 'Email', 'email'], ['notes', t('Notes', 'Notas'), 'area']] },
    sizes: { obj: k => k.sizes, title: t('Sizes', 'Tallas'), spec: [['top', t('Top', 'Camisa'), 'text', { half: 1 }], ['bottom', t('Bottom', 'Pantalón'), 'text', { half: 1 }], ['shoes', t('Shoes', 'Zapatos'), 'text', { half: 1 }], ['uniform', t('Uniform', 'Uniforme'), 'text', { half: 1 }], ['notes', t('Notes', 'Notas'), 'area']], after: o => { o.updated = ymd(today()); } },
    reward: { obj: k => k.reward, title: t('Reward', 'Premio'), spec: [['text', t('Reward', 'Premio'), 'text', { ph: t('Ice cream, a trip to the park…', 'Helado, ir al parque…') }], ['goal', t('Stars to earn it', 'Estrellas para ganarlo'), 'number']] },
    maid: { obj: () => D.maid, title: t('Housekeeper', 'Empleada'), spec: [['name', t('Name', 'Nombre'), 'text'], ['phone', t('Phone', 'Teléfono'), 'tel'], ['days', t('Days she comes', 'Días que viene'), 'wd'], ['notes', t('Notes', 'Notas'), 'area']] }
  });
  function fieldHtml(fd, o) {
    const [n, label, type = 'text', x = {}] = fd, v = o[n] ?? '', ph = x.ph ? ' placeholder="' + esc(x.ph) + '"' : '';
    if (type === 'area') return field(label, '<textarea name="' + n + '" rows="3" maxlength="1500"' + ph + '>' + esc(v) + '</textarea>');
    if (type === 'select') return field(label, '<select name="' + n + '">' + x.opts.map(([k, l]) => '<option value="' + esc(k) + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>');
    if (type === 'cur') return field(label, '<select name="' + n + '"><option' + (v !== '$' ? ' selected' : '') + '>₡</option><option' + (v === '$' ? ' selected' : '') + '>$</option></select>');
    if (type === 'check') return '<label class="anaCheckLine"><input type="checkbox" name="' + n + '"' + (v ? ' checked' : '') + '><span>' + esc(label) + '</span></label>';
    if (type === 'wd') return '<div class="anaField">' + label + '<div class="anaWd">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<label><input type="checkbox" name="wd" value="' + d + '"' + ((v || []).includes(d) ? ' checked' : '') + '><span>' + WD()[d] + '</span></label>').join('') + '</div></div>';
    if (type === 'file') return field(label, '<input name="' + n + '" type="file" accept="image/*">');
    return field(label, inp(n, v, type, (type === 'number' ? 'inputmode="decimal" step="any" min="0"' : type === 'tel' ? 'inputmode="tel" autocomplete="off" maxlength="30"' : type === 'text' || type === 'email' ? 'autocomplete="off" maxlength="200"' : '') + ph));
  }
  function formHtml(spec, o) { let h = ''; for (let i = 0; i < spec.length; i++) { const fd = spec[i]; if (fd[3]?.half && spec[i + 1]?.[3]?.half) { h += '<div class="anaTwo">' + fieldHtml(fd, o) + fieldHtml(spec[i + 1], o) + '</div>'; i++; } else h += fieldHtml(fd, o); } return h; }
  function readForm(spec, v) { const out = {}; for (const [n, , type = 'text'] of spec) { if (type === 'file') continue; if (type === 'check') out[n] = !!v[n]; else if (type === 'wd') out[n] = v._days; else if (type === 'number') out[n] = v[n] === '' || v[n] == null ? '' : Math.max(0, +v[n]); else out[n] = String(v[n] ?? '').trim(); } return out; }
  function missing(spec, out) { const fd = spec.find(([n, , , x = {}]) => x.req && (out[n] === '' || out[n] == null)); if (fd) { toast(t('Fill in: ', 'Falta: ') + fd[1]); return true; } return false; }
  function editItem(name, kidId0, id) {
    const F = FORMS()[name]; if (!F) return; const k = kid(kidId0), list = F.list(k); if (!list) return;
    const found = list.find(x => x.id === id), o = found || Object.assign({ id: uid() }, F.def?.() || {});
    openSheet(found ? F.title[1] : F.title[0], formHtml(F.spec, o), (v, fm) => { const out = readForm(F.spec, v); if (missing(F.spec, out)) return false; Object.assign(o, out); if (!found) list.push(o); F.after?.(o, fm, k); },
      found ? () => { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); F.del?.(o); } : null);
  }
  function editObj(name, kidId0) {
    const F = OBJS()[name]; if (!F) return; const o = F.obj(kid(kidId0)); if (!o) return;
    openSheet(F.title, formHtml(F.spec, o), v => { const out = readForm(F.spec, v); Object.assign(o, out); F.after?.(o); });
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
  function evDay(id, title, date, time, alarms, rule, loc) {
    const L = ['BEGIN:VEVENT', 'UID:' + id + '@kikeworld-ana', 'SUMMARY:' + icsText(title)];
    if (time) L.push('DTSTART:' + dt(date, time), 'DTEND:' + dt(date, pad2(Math.min(23, +time.slice(0, 2) + 1)) + time.slice(2)));
    else L.push('DTSTART;VALUE=DATE:' + dt(date), 'DTEND;VALUE=DATE:' + dt(ymd(add(parse(date), 1))));
    if (rule) L.push(rule); if (loc) L.push('LOCATION:' + icsText(loc));
    for (const a of alarms) L.push(...alarm(a, title)); L.push('END:VEVENT'); return L;
  }
  function evAct(a) {
    const k = kid(a.kid), title = (k ? k.name + ': ' : '') + a.title, bring = bringList(a);
    const start = a.kind === 'once' ? a.date : ymd(nextWd(today(), a.days || []));
    const L = ['BEGIN:VEVENT', 'UID:act-' + a.id + '@kikeworld-ana', 'SUMMARY:' + icsText(title)];
    if (a.time) { L.push('DTSTART:' + dt(start, a.time)); L.push('DTEND:' + dt(start, a.end && a.end > a.time ? a.end : (pad2(Math.min(23, +a.time.slice(0, 2) + 1)) + a.time.slice(2)))); }
    else { L.push('DTSTART;VALUE=DATE:' + dt(start)); L.push('DTEND;VALUE=DATE:' + dt(ymd(add(parse(start), 1)))); }
    if (a.kind !== 'once') L.push('RRULE:FREQ=WEEKLY;BYDAY=' + (a.days || []).map(d => BYDAY[d]).join(',') + (a.until ? ';UNTIL=' + dt(a.until) + 'T235959' : ''));
    if (a.place) L.push('LOCATION:' + icsText(a.place));
    const desc = [bring.length ? t('Bring: ', 'Llevar: ') + bring.join(', ') : '', a.notes || ''].filter(Boolean).join('\n'); if (desc) L.push('DESCRIPTION:' + icsText(desc));
    L.push(...alarm(a.time ? '-PT30M' : 'PT8H', title + (bring.length ? ' · ' + t('bring ', 'llevar ') + bring.join(', ') : '')), 'END:VEVENT'); return L;
  }
  function evBill(b) {
    const k = kid(b.kid), title = (BICON[b.type] || '🧾') + ' ' + t('Pay ', 'Pagar ') + billName(b) + (k ? ' (' + k.name + ')' : '') + (money(b.amount, b.cur) ? ' ' + money(b.amount, b.cur) : '');
    let start, rule = '';
    if (b.freq === 'once') start = b.date;
    else if (b.freq === 'weekly' || b.freq === 'biweekly') { for (let i = 0; i < 28 && !start; i++) { const x = add(today(), i); if (billDue(b, x)) start = ymd(x); } if (!start) return null; rule = 'RRULE:FREQ=WEEKLY;' + (b.freq === 'biweekly' ? 'INTERVAL=2;' : '') + 'BYDAY=' + BYDAY[+b.wd || parse(start).getDay()]; }
    else { const n = today(); let d = new Date(n.getFullYear(), n.getMonth(), Math.min(b.day, new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate())); if (d < n) d = new Date(n.getFullYear(), n.getMonth() + 1, Math.min(b.day, new Date(n.getFullYear(), n.getMonth() + 2, 0).getDate())); start = ymd(d); rule = b.day > 28 ? 'RRULE:FREQ=MONTHLY;BYMONTHDAY=' + Math.min(+b.day, 28) + ',' + [29, 30, 31].filter(x => x <= b.day).join(',') + ';BYSETPOS=-1' : 'RRULE:FREQ=MONTHLY;BYMONTHDAY=' + b.day; }
    if (b.freq === 'biweekly') rule = rule.replace('BYDAY=' + BYDAY[+b.wd || 0], 'BYDAY=' + BYDAY[parse(start).getDay()]);
    const L = ['BEGIN:VEVENT', 'UID:bill-' + b.id + '@kikeworld-ana', 'SUMMARY:' + icsText(title), 'DTSTART;VALUE=DATE:' + dt(start), 'DTEND;VALUE=DATE:' + dt(ymd(add(parse(start), 1)))];
    if (rule) L.push(rule);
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
    const now = ymd(today()), ev = [...D.acts.filter(a => a.kind !== 'once' || a.date >= now).map(evAct), ...D.bills.filter(b => b.freq !== 'once' || b.date >= now).map(evBill)].filter(Boolean);
    for (const n of D.notes) if (!n.done && n.date && n.date >= now) ev.push(evDay('note-' + n.id, '📝 ' + n.text, n.date, n.time, [n.time ? '-PT15M' : 'PT8H']));
    const yearly = (id, title, md, alarms) => { const x = nextYearly(md); if (x) ev.push(evDay(id, title, ymd(x), '', alarms, 'RRULE:FREQ=YEARLY')); };
    for (const k of D.kids) {
      if (k.bday) yearly('bday-' + k.id, '🎂 ' + t('Birthday: ', 'Cumpleaños: ') + k.name, k.bday, ['-PT' + (7 * 24 - 9) + 'H', 'PT9H']);
      for (const s of k.shots) if (s.next && s.next >= now) ev.push(evDay('shot-' + s.id, '💉 ' + k.name + ': ' + t('vaccine ', 'vacuna ') + s.name, s.next, '', [dayAlarm(7), dayAlarm(0)]));
      for (const v of k.visits) if (v.date >= now) ev.push(evDay('visit-' + v.id, '🩺 ' + k.name + ': ' + visitName(v) + (v.note ? ' · ' + v.note : ''), v.date, v.time, [v.time ? '-PT1H' : 'PT8H', dayAlarm(1)], '', v.place));
      for (const e of k.sevents) if (e.date >= now) ev.push(evDay('sev-' + e.id, '🏫 ' + k.name + ': ' + e.title, e.date, e.time, [dayAlarm(1)]));
      for (const h of k.hw) if (!h.done && h.due && h.due >= now) ev.push(evDay('hw-' + h.id, '📚 ' + k.name + ': ' + (h.kind === 'exam' ? t('exam ', 'examen ') : '') + h.title, h.due, '', ['-PT6H']));
    }
    for (const p of D.people) if (p.date) yearly('p-' + p.id, '🎂 ' + t('Birthday: ', 'Cumpleaños: ') + p.name + (p.gifts ? ' · 🎁 ' + p.gifts : ''), p.date, ['-PT' + (7 * 24 - 9) + 'H', 'PT9H']);
    for (const x of D.dates) if (x.next && x.next >= now) ev.push(evDay('d-' + x.id, (x.cat === 'car' ? '🚗 ' : '🔧 ') + x.name, x.next, '', [dayAlarm(7), dayAlarm(0)]));
    for (const w of D.warr) if (w.until && w.until >= now) ev.push(evDay('w-' + w.id, '🛡️ ' + t('Warranty ends: ', 'Vence la garantía: ') + w.item, w.until, '', [dayAlarm(14)]));
    for (const a of D.appts) if (a.date >= now) ev.push(evDay('ap-' + a.id, '📅 ' + a.what, a.date, a.time, [a.time ? '-PT1H' : 'PT8H', dayAlarm(1)], '', a.place));
    if (maidOn()) yearly('agui', '🎁 ' + t('Aguinaldo for ', 'Aguinaldo de ') + (D.maid.name || t('the housekeeper', 'la empleada')), '2000-12-15', [dayAlarm(5), 'PT9H']);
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
  const goKid = (id, p) => { kidId = id; kidPart = p || 'agenda'; tab = 'kid'; render(); sec.querySelector('.anaBody').scrollTop = 0; };
  function buildList() {
    const byName = new Map(D.food.dishes.map(d => [norm(d.name), d]));
    const texts = [...Object.values(D.food.menu).flatMap(m => [m?.l, m?.d]), ...Object.values(D.food.lunch).flatMap(o => Object.values(o || {}))].filter(Boolean);
    const have = new Set(D.food.shop.filter(x => !x.done).map(x => norm(x.text))); let added = 0;
    for (const tx of texts) { const d = byName.get(norm(tx)); if (!d) continue; for (const i of splitList(d.ing)) if (!have.has(norm(i))) { D.food.shop.push({ id: uid(), text: i, done: false, from: d.name }); have.add(norm(i)); added++; } }
    save(); toast(added ? t(added + ' items added to the list', 'Agregué ' + added + ' cosas a la lista') : t('Nothing new. Use dishes from your list so their ingredients add up.', 'Nada nuevo. Usa platos de tu lista para que sumen sus ingredientes.'));
    return added;
  }
  async function exportAll() {
    const photos = {};
    for (const k of D.kids) for (const m of k.memories) if (m.photo) { const b = await photoGet(m.id).catch(() => null); if (b) photos[m.id] = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(''); r.readAsDataURL(b); }); }
    download(JSON.stringify({ app: 'kw-ana', v: 2, at: new Date().toISOString(), data: D, photos }), 'ana-respaldo-' + ymd(today()) + '.json', 'application/json');
  }
  sec.addEventListener('click', e => {
    const k = e.target.closest('[data-k]'); if (k && !open) { key(k.dataset.k); return; }
    if (e.target.closest('.anaSheet')) return;
    const n = e.target.closest('[data-new]'); if (n) { const w = n.dataset.new; if (w === 'kid') editKid(); else if (w === 'act') editAct(null, n.dataset.kid); else if (w === 'bill') editBill(null, Object.fromEntries(Object.entries({ type: n.dataset.type, kid: n.dataset.kid }).filter(([, v]) => v))); else editNote(); return; }
    const a = e.target.closest('[data-a]'), act = a?.dataset.a, K = () => kid(a.dataset.kid), redo = () => { save(); render(); };
    if (act === 'leave') { window.KWShell?.go('home'); return; }
    if (act === 'lock') { lock(); return; }
    if (act === 'tab') { tab = a.dataset.t; if (tab === 'week') weekStart = null; if (a.dataset.p) { if (tab === 'home') homePart = a.dataset.p; if (tab === 'food') foodPart = a.dataset.p; } render(); sec.querySelector('.anaBody').scrollTop = 0; if (tab === 'search') sec.querySelector('[data-a=q]')?.focus(); return; }
    if (act === 'part') { const v = a.dataset.v; if (a.dataset.w === 'kid') kidPart = v; else if (a.dataset.w === 'home') homePart = v; else foodPart = v; render(); return; }
    if (act === 'kid') { goKid(a.dataset.id, a.dataset.p); return; }
    if (act === 'sos') { sosKid = a.dataset.id; tab = 'sos'; render(); sec.querySelector('.anaBody').scrollTop = 0; return; }
    if (act === 'speak') { speak(); render(); return; }
    if (act === 'wk') { const v = +a.dataset.n; weekStart = v ? add(weekStart, v) : null; render(); return; }
    if (act === 'pay') { togglePay(a.dataset.id, a.dataset.d); render(); return; }
    if (act === 'pack') { togglePack(a.dataset.id, a.dataset.d, +a.dataset.i); render(); return; }
    if (act === 'cal') { const x = D.acts.find(q => q.id === a.dataset.id); if (x) { download(ics([evAct(x)]), 'ana-' + slug(x.title) + '.ics'); toast(t('Open the file and tap Add', 'Abre el archivo y toca Agregar')); } return; }
    if (act === 'form') { editObj(a.dataset.f, a.dataset.id); return; }
    if (act === 'item') { editItem(a.dataset.f, a.dataset.kid, a.dataset.id); return; }
    if (act === 'tile') { const bs = D.bills.filter(b => b.type === a.dataset.v); bs.length ? editBill(bs[0].id) : editBill(null, { type: a.dataset.v }); return; }
    if (act === 'hwdone') { const x = K()?.hw.find(q => q.id === a.dataset.id); if (x) { x.done = true; navigator.vibrate?.(20); redo(); toast(t('Well done!', '¡Listo!')); } return; }
    if (act === 'hwclear') { const c = K(); if (c) { c.hw = c.hw.filter(q => !q.done); redo(); } return; }
    if (act === 'sup') { const x = K()?.supplies.find(q => q.id === a.dataset.id); if (x) { x.done = !x.done; redo(); } return; }
    if (act === 'supdel') { const c = K(); if (c) { c.supplies = c.supplies.filter(q => q.id !== a.dataset.id); redo(); } return; }
    if (act === 'supadd') { const c = K(), i = sec.querySelector('[data-a=supq]'); if (c && i?.value.trim()) { for (const s of splitList(i.value)) c.supplies.push({ id: uid(), text: s.slice(0, 80), done: false }); redo(); sec.querySelector('[data-a=supq]')?.focus(); } return; }
    if (act === 'chore') { const c = K(), x = c?.chores.find(q => q.id === a.dataset.id); if (x) { c.stars = (+c.stars || 0) + (+x.stars || 1); navigator.vibrate?.([20, 40, 20]); redo(); toast('+' + (+x.stars || 1) + ' ★ ' + c.name); } return; }
    if (act === 'unstar') { const c = K(); if (c && c.stars > 0) { c.stars--; redo(); } return; }
    if (act === 'redeem') { const c = K(); if (c) { c.stars = Math.max(0, (+c.stars || 0) - Math.max(1, +c.reward.goal || 20)); redo(); toast(t('Enjoy the reward!', '¡A disfrutar el premio!')); } return; }
    if (act === 'medagain') { const c = K(), x = c?.medlog.find(q => q.id === a.dataset.id); if (x && confirm(t('Write down ' + x.name + ' given now?', '¿Anotar ' + x.name + ' dada ahora?'))) { c.medlog.push({ id: uid(), name: x.name, dose: x.dose, at: ymd(new Date()) + 'T' + hhmm() }); if (c.medlog.length > 200) c.medlog.sort((p, q) => p.at < q.at ? -1 : 1).splice(0, c.medlog.length - 200); redo(); } return; }
    if (act === 'agui') { const y = a.dataset.y; if (D.maid.agui[y]) delete D.maid.agui[y]; else D.maid.agui[y] = ymd(today()); redo(); return; }
    if (act === 'datedone') { const x = D.dates.find(q => q.id === a.dataset.id); if (x) { x.last = ymd(today()); if (+x.every) x.next = addMonths(x.next && x.next > ymd(today()) ? x.next : ymd(today()), +x.every); redo(); toast(x.next ? t('Next: ', 'Próxima: ') + fmtLong(x.next) : t('Done', 'Hecho')); } return; }
    if (act === 'datepre') { const [cat, name, every] = DATES[+a.dataset.i]; const x = { id: uid(), cat, name, every, next: '', note: '' }; D.dates.push(x); editItem('date', null, x.id); return; }
    if (act === 'mklist') { if (buildList() && foodPart !== 'shop') { foodPart = 'shop'; } render(); return; }
    if (act === 'menuclear') { if (confirm(t('Clear the week’s menu?', '¿Limpiar el menú de la semana?'))) { D.food.menu = {}; redo(); } return; }
    if (act === 'shop') { const x = D.food.shop.find(q => q.id === a.dataset.id); if (x) { x.done = !x.done; navigator.vibrate?.(10); redo(); } return; }
    if (act === 'shopdel') { D.food.shop = D.food.shop.filter(q => q.id !== a.dataset.id); redo(); return; }
    if (act === 'shopclear') { D.food.shop = D.food.shop.filter(q => !q.done); redo(); return; }
    if (act === 'shopadd') { const i = sec.querySelector('[data-a=shopq]'); if (i?.value.trim()) { for (const s of splitList(i.value)) D.food.shop.push({ id: uid(), text: s.slice(0, 80), done: false }); redo(); sec.querySelector('[data-a=shopq]')?.focus(); } return; }
    if (act === 'jadd') { const i = sec.querySelector('[data-a=jtext]'); if (i?.value.trim()) { D.journal.push({ id: uid(), at: new Date().toISOString(), text: i.value.trim().slice(0, 3000) }); redo(); toast(t('Saved', 'Guardado')); } return; }
    if (act === 'start') { addStart(a.dataset.d); redo(); return; }
    if (act === 'startOther') { pickStart(); return; }
    if (act === 'unstart') { if (!confirm(t('Remove this date?', '¿Quitar esta fecha?'))) return; D.cycle.starts = D.cycle.starts.filter(s => s !== a.dataset.d); redo(); return; }
    if (act === 'flow') { const l = tLog(); l.flow = l.flow === a.dataset.v ? '' : a.dataset.v; trimLog(); redo(); return; }
    if (act === 'sym') { const l = tLog(), s = new Set(l.sym || []); s.has(a.dataset.v) ? s.delete(a.dataset.v) : s.add(a.dataset.v); l.sym = [...s]; trimLog(); redo(); return; }
    if (act === 'addnote') { const i = sec.querySelector('[data-a=quicknote]'); if (i && i.value.trim()) { D.notes.push({ id: uid(), text: i.value.trim().slice(0, 300), done: false }); redo(); sec.querySelector('[data-a=quicknote]')?.focus(); } return; }
    if (act === 'done') { const x = D.notes.find(q => q.id === a.dataset.id); if (x) { x.done = !x.done; redo(); } return; }
    if (act === 'delnote') { D.notes = D.notes.filter(q => q.id !== a.dataset.id); redo(); return; }
    if (act === 'cleardone') { D.notes = D.notes.filter(q => !q.done); redo(); return; }
    if (act === 'ics') { const ev = allEvents(); if (!ev.length) { toast(t('Add activities or payments first', 'Primero agrega actividades o pagos')); return; } download(ics(ev), 'ana-recordatorios.ics'); toast(t('Open the file and tap Add All', 'Abre el archivo y toca Agregar todo')); return; }
    if (act === 'pin') { changePin(); return; }
    if (act === 'export') { exportAll().catch(() => toast(t('The copy could not be made', 'No se pudo hacer la copia'))); return; }
    if (act === 'wipe') { if (!confirm(t('Delete everything in Ana on this phone? This can’t be undone unless you saved a copy.', '¿Borrar todo lo de Ana en este teléfono? No se puede deshacer si no guardaste una copia.'))) return; D = load(null); try { localStorage.removeItem(KEY); } catch (_) {} seedKids(); photoClear(); urls.clear(); tab = 'today'; lock(); return; }
    const ed = e.target.closest('[data-edit]');
    if (ed && !e.target.closest('button:not([data-edit])')) { const w = ed.dataset.edit, id = ed.dataset.id; if (w === 'kid') editKid(id); else if (w === 'act') editAct(id); else if (w === 'bill') editBill(id); else if (w === 'note') editNote(id); }
  });
  sec.addEventListener('change', e => {
    const a = e.target.dataset.a; if (!a || !open) return;
    if (a === 'per') { D.cycle.period = Math.min(10, Math.max(2, Math.round(+e.target.value || 5))); save(); render(); }
    if (a === 'fixed') { const v = Math.round(+e.target.value); D.cycle.fixed = v >= 18 && v <= 45 ? v : 0; save(); render(); }
    if (a === 'clog') { tLog().note = e.target.value.trim().slice(0, 500); trimLog(); save(); }
    if (a === 'discreet') { D.opt.discreet = e.target.checked; save(); }
    if (a === 'sayCycle') { D.opt.sayCycle = e.target.checked; save(); }
    if (a === 'badge') { D.opt.badge = e.target.checked; save(); }
    if (a === 'menu') { const [d, w] = e.target.dataset.k.split('.'); (D.food.menu[d] = D.food.menu[d] || {})[w] = e.target.value.trim().slice(0, 60); save(); }
    if (a === 'lunch') { const [id, d] = e.target.dataset.k.split('.'); (D.food.lunch[id] = D.food.lunch[id] || {})[d] = e.target.value.trim().slice(0, 60); save(); }
    if (a === 'pick') { const c = kid(e.target.dataset.kid); if (c) { c.pick = c.pick || {}; (c.pick[e.target.dataset.d] = c.pick[e.target.dataset.d] || {})[e.target.dataset.w] = e.target.value.trim().slice(0, 40); save(); } }
    if (a === 'import') { const f = e.target.files?.[0]; if (!f) return; f.text().then(async s => { const j = JSON.parse(s); if (j?.app !== 'kw-ana' || !j.data) throw 0; if (!confirm(t('Replace what is on this phone with the copy?', '¿Reemplazar lo de este teléfono con la copia?'))) return; D = load(j.data); for (const [id, url] of Object.entries(j.photos || {})) { try { await photoPut(id, await (await fetch(url)).blob()); } catch (_) {} } urls.clear(); save(); render(); toast(t('Copy restored', 'Copia restaurada')); }).catch(() => toast(t('That file is not an Ana copy', 'Ese archivo no es una copia de Ana'))); }
  });
  sec.addEventListener('input', e => { if (e.target.dataset?.a === 'q') { query = e.target.value; const r = sec.querySelector('.anaResults'); if (r) r.innerHTML = results(query); } });
  sec.addEventListener('keydown', e => {
    const a = e.target.dataset?.a;
    if (e.key === 'Enter' && a === 'quicknote') { e.preventDefault(); sec.querySelector('[data-a=addnote]')?.click(); }
    if (e.key === 'Enter' && a === 'shopq') { e.preventDefault(); sec.querySelector('[data-a=shopadd]')?.click(); }
    if (e.key === 'Enter' && a === 'supq') { e.preventDefault(); sec.querySelector('[data-a=supadd]')?.click(); }
    if (e.key === 'Enter' && (a === 'menu' || a === 'lunch' || a === 'pick' || a === 'q')) e.target.blur();
    if (e.key === 'Escape') closeSheet();
  });
  addEventListener('keydown', e => { if (!open && sec.classList.contains('show') && !e.target.closest?.('input,textarea')) { if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('⌫'); } });
  new MutationObserver(() => { if (sec.classList.contains('show')) open ? (closeSheet(), render()) : lockScreen(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  badge();
  window.KWAna = { home: () => '<button class="anaHome" data-go="ana"><span class="anaHomeArt">' + svg('flower') + '</span><span class="anaHomeTx"><small>' + t('Private · PIN', 'Privado · PIN') + '</small><b>Ana</b><span>' + t('Kids, home, food, cycle and more', 'Niños, casa, comida, ciclo y más') + '</span></span><i>' + svg('lock') + '</i></button>',
     open: () => window.KWShell?.go('ana'), calendarText: () => ics(allEvents()) };
})();
