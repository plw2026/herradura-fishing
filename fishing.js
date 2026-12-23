/* Best fishing times: says in plain words when to go and why. Tide, sun and moon maths live in app.js. */
(() => {
'use strict';
const $ = id => document.getElementById(id), tr = (en, es) => document.documentElement.lang === 'es' ? es : en;
const hm = ms => fmtTime(ms).replace(' ', '\u00a0'), las = ms => crParts(ms).h % 12 === 1 ? 'la\u00a0' : 'las\u00a0', nb_ = s => s.replace(/ /g, '\u00a0');
const FX = (() => {
  const P = {
    up: '<path d="M12 20V5M6 11l6-6 6 6"/>', down: '<path d="M12 4v15M6 13l6 6 6-6"/>', wave: '<path d="M2 9c2.500 0 2.500 2 5 2s2.500-2 5-2 2.500 2 5 2 2.500-2 5-2M2 15c2.500 0 2.500 2 5 2s2.500-2 5-2 2.500 2 5 2 2.500-2 5-2"/>',
    sun: '<circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2.300M12 19.200v2.300M2.500 12h2.300M19.200 12h2.300M5.300 5.300l1.600 1.600M17.100 17.100l1.600 1.600M5.300 18.700l1.600-1.600M17.100 6.900l1.600-1.600"/>', rise: '<path d="M3 19h18M6.500 15a5.500 5.500 0 0 1 11 0M12 3v5M9 5.500L12 2.700l3 2.800M3 14l1.800.6M21 14l-1.800.6M5.500 8.500l1.300 1.300M18.500 8.500l-1.300 1.300"/>', set: '<path d="M3 19h18M6.500 15a5.500 5.500 0 0 1 11 0M12 2.700v5M9 5.300l3 2.800 3-2.800M3 14l1.800.6M21 14l-1.800.6M5.500 8.500l1.300 1.300M18.500 8.500l-1.300 1.300"/>',
    moon: '<path d="M20 14.500A8.300 8.300 0 0 1 9.500 4a8.300 8.300 0 1 0 10.500 10.500z"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.300l3.400 2"/>', fish: '<path d="M3 12c3-5 9-6 13-2l5-3v10l-5-3c-4 4-10 3-13-2z"/><circle cx="8" cy="11" r=".9" fill="currentColor"/>', chev: '<path d="M9 5l7 7-7 7"/>', back: '<path d="M15 5l-7 7 7 7"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', book: '<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>', law: '<path d="M12 3l8 3v5.500c0 5-3.400 8.300-8 9.500-4.600-1.200-8-4.500-8-9.500V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>', cal: '<rect x="4" y="5.500" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>'
  };
  const ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>';
  const DAY = [['Sunday', 'domingo'], ['Monday', 'lunes'], ['Tuesday', 'martes'], ['Wednesday', 'miércoles'], ['Thursday', 'jueves'], ['Friday', 'viernes'], ['Saturday', 'sábado']], DS = [['Sun', 'dom'], ['Mon', 'lun'], ['Tue', 'mar'], ['Wed', 'mié'], ['Thu', 'jue'], ['Fri', 'vie'], ['Sat', 'sáb']];
  const MO = [['January', 'enero'], ['February', 'febrero'], ['March', 'marzo'], ['April', 'abril'], ['May', 'mayo'], ['June', 'junio'], ['July', 'julio'], ['August', 'agosto'], ['September', 'septiembre'], ['October', 'octubre'], ['November', 'noviembre'], ['December', 'diciembre']];
  // reason from the calculation -> [icon, short words, why it matters]
  const WHY = {
    'Sunrise': ['rise', 'Sunrise', 'Amanecer'], 'Sunset': ['set', 'Sunset', 'Atardecer'], 'Rising tide': ['up', 'Tide coming in', 'Marea subiendo'], 'Falling tide': ['down', 'Tide going out', 'Marea bajando'],
    'First of the rising tide': ['wave', 'Tide just turned', 'La marea acaba de cambiar'], 'First of the falling tide': ['wave', 'Tide just turned', 'La marea acaba de cambiar'], 'Moon overhead': ['moon', 'Moon at its highest', 'Luna en lo más alto'], 'Moon underfoot': ['moon', 'Moon on the far side', 'Luna al otro lado'], 'Moonrise': ['moon', 'Moon coming up', 'Sale la luna'], 'Moonset': ['moon', 'Moon going down', 'Se mete la luna']
  };
  const level = s => s >= 6 ? 3 : s >= 4 ? 2 : s >= 2 ? 1 : 0;
  const word = l => [tr('Slow', 'Lenta'), tr('Fair', 'Regular'), tr('Good', 'Buena'), tr('Very good', 'Muy buena')][l];
  const dayWord = n => ['', tr('Slow day', 'Día lento'), tr('Fair day', 'Día regular'), tr('Good day', 'Buen día'), tr('Very good day', 'Muy buen día'), tr('Excellent day', 'Día excelente')][n];
  const span = ms => { const m = Math.max(1, Math.round(ms / 6e4)), h = Math.floor(m / 60), r = m % 60; return nb_(h ? h + ' h' + (r ? ' ' + r + ' min' : '') : r + ' min'); };
  const chips = why => { const seen = new Set(); return why.filter(w => WHY[w] && !seen.has(WHY[w][1]) && seen.add(WHY[w][1])).map(w => '<span>' + ic(WHY[w][0]) + tr(WHY[w][1], WHY[w][2]) + '</span>').join(''); };
  const metres = h => (Math.abs(h) < .05 ? 0 : h).toFixed(1) + ' m';
  const slotAt = (a, t) => a.slots[Math.max(0, Math.min(143, Math.floor((t - a.t0) / 600e3)))];
  const midnight = () => { const p = crParts(Date.now()); return crMidnight(p.y, p.m, p.d); };
  function moonSvg(age, r = 26) { const k = Math.cos(2 * Math.PI * age / 29.530588853), wax = age < 14.765, rx = Math.abs(k) * r, s = wax ? 1 : 0, inner = (k > 0) === wax ? 0 : 1; return '<svg class="fxMoon" viewBox="-30 -30 60 60" aria-hidden="true"><circle r="' + r + '" fill="#2b2d3d"/><path d="M0 ' + -r + 'A' + r + ' ' + r + ' 0 0 ' + s + ' 0 ' + r + 'A' + rx.toFixed(2) + ' ' + r + ' 0 0 ' + inner + ' 0 ' + -r + 'Z" fill="#fff3cf"/><g fill="#d9c48f" opacity=".32"><circle cx="-8" cy="-7" r="5"/><circle cx="7" cy="5" r="6.500"/><circle cx="-5" cy="12" r="3"/><circle cx="10" cy="-12" r="2.500"/></g></svg>'; }
  // half-circle meter: how good it is right now
  function gauge(score) { const f = Math.min(1, score / 8), pt = (u, r) => { const a = Math.PI * (1 - u); return [(60 + Math.cos(a) * r).toFixed(1), (62 - Math.sin(a) * r).toFixed(1)]; }, arc = (u, v, c) => { const a = pt(u, 48), b = pt(v, 48); return '<path d="M' + a + 'A48 48 0 0 1 ' + b + '" stroke="' + c + '" stroke-width="11" fill="none" stroke-linecap="round"/>'; }, n = pt(Math.max(.03, Math.min(.97, f)), 48); return '<svg class="fxGauge" viewBox="0 0 120 74" aria-hidden="true">' + arc(.02, .23, '#5b4d2f') + arc(.29, .48, '#a5813a') + arc(.54, .73, '#f4c95d') + arc(.79, .98, '#2fd39a') + '<circle cx="' + n[0] + '" cy="' + n[1] + '" r="9.500" fill="#fff" stroke="#15100a" stroke-width="4"/><g transform="translate(39 36) scale(1.750)" fill="none" stroke="#ffe7a6" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round">' + P.fish + '</g></svg>'; }
  return { ic, DAY, DS, MO, WHY, level, word, dayWord, span, chips, metres, slotAt, midnight, moonSvg, gauge, cache: new Map() };
})();
const fxDay = t0 => { let a = FX.cache.get(t0); if (!a) { a = analyzeDay(t0); FX.cache.set(t0, a); if (FX.cache.size > 40) FX.cache.delete(FX.cache.keys().next().value); } return a; };

function renderFish() {
  const a = fxDay(ffDay), p = crParts(ffDay + 3600e3), isToday = todayKey() === $('dPick').value, i = document.documentElement.lang === 'es' ? 1 : 0, t = Date.now(), one = 86400e3;
  const diff = Math.round((ffDay - FX.midnight()) / one);
  $('fishTitle').textContent = diff === 0 ? tr('Today', 'Hoy') : diff === 1 ? tr('Tomorrow', 'Mañana') : diff === -1 ? tr('Yesterday', 'Ayer') : FX.DAY[p.wd][i].replace(/^./, c => c.toUpperCase());
  $('fishSub').textContent = i ? (Math.abs(diff) < 2 ? FX.DAY[p.wd][1] + ' ' : '') + p.d + ' de ' + FX.MO[p.m][1] : (Math.abs(diff) < 2 ? FX.DAY[p.wd][0] + ', ' : '') + FX.MO[p.m][0] + ' ' + p.d;
  $('dToday').hidden = isToday;
  $('fishWeek').querySelectorAll('[data-d]').forEach(b => { const on = +b.dataset.d === ffDay; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });

  /* the answer, first */
  const top = a.best.slice().sort((x, y) => y.max - x.max || y.sum - x.sum)[0]; let kind = 'wait', head, sub, why = [], score, tag, extra = '';
  const dark = w => { const c = (w.a + w.b) / 2; return (a.rise && c < a.rise.t - 45 * 6e4) || (a.set && c > a.set.t + 45 * 6e4); };
  if (isToday) {
    const s = FX.slotAt(a, t), cur = a.best.find(w => t >= w.a && t < w.b), nb = a.best.find(w => w.a > t); score = s.s; tag = tr('Right now: ', 'Ahora mismo: ') + FX.word(FX.level(s.s)).toLowerCase();
    if (cur) { kind = 'go'; head = cur.max >= 6 ? tr('Go now, this is the best part!', '¡Vaya ahora, es lo mejor del día!') : tr('Go now, it is a good time', '¡Vaya ahora, es buen momento!'); sub = tr('Good until ', 'Bueno hasta ' + las(cur.b)) + '<b>' + hm(cur.b) + '</b> · ' + tr(FX.span(cur.b - t) + ' left', 'quedan ' + FX.span(cur.b - t)); why = cur.why; }
    else if (nb) { head = tr('Best to go at ', 'Mejor vaya a ' + las(nb.a)) + hm(nb.a); sub = tr('Starts in ', 'Empieza en ') + '<b>' + FX.span(nb.a - t) + '</b> · ' + tr('lasts ', 'dura ') + FX.span(nb.b - nb.a); why = nb.why; }
    else { const m = fxDay(ffDay + one), b = m.best[0]; kind = 'done'; head = tr('The best of today is over', 'Lo mejor de hoy ya pasó'); sub = b ? tr('Tomorrow, go at ', 'Mañana vaya a ' + las(b.a)) + '<b>' + hm(b.a) + '</b>' : tr('Look at tomorrow', 'Mire el día de mañana'); why = b ? b.why : []; }
  } else { score = top ? top.max : 1; kind = a.rating >= 4 ? 'go' : 'wait'; tag = FX.dayWord(a.rating); head = top ? tr('Best at ', 'Lo mejor: ') + hm(top.a) : tr('No strong time this day', 'Sin una hora fuerte este día'); sub = top ? tr('until ', 'hasta ' + las(top.b)) + '<b>' + hm(top.b) + '</b> · ' + tr('lasts ', 'dura ') + FX.span(top.b - top.a) : tr('Fish while the tide is moving', 'Pesque mientras la marea se mueve'); why = top ? top.why : []; if (top && dark(top)) { const d = a.best.filter(w => !dark(w)).sort((x, y) => y.max - x.max)[0]; if (d) extra = tr('In daylight: ', 'De día: ') + '<b>' + hm(d.a) + '</b> ' + tr('to', 'a') + ' <b>' + hm(d.b) + '</b>'; } }
  $('fishNow').innerHTML = '<div class="fxHero ' + kind + '"><div class="fxMeter">' + FX.gauge(score) + '<small>' + tag + '</small></div><div class="fxSay"><h2>' + head + '</h2><p>' + sub + '</p>' + (extra ? '<p class="fxDayT">' + FX.ic('sun') + '<span>' + extra + '</span></p>' : '') + '</div>' + (why.length ? '<div class="fxWhy"><em>' + tr('Why', 'Por qué') + '</em>' + FX.chips(why) + '</div>' : '') + '<button class="fxSea" id="fxSea">' + FX.ic('wave') + '<span>' + tr('Check the sea before you leave', 'Revise el mar antes de salir') + '</span>' + FX.ic('chev') + '</button></div>';
  $('fxSea').onclick = () => selectView('water');
  $('fxKey').innerHTML = ['#2fd39a', '#f4c95d', '#a5813a', '#4b3f28'].map((c, n) => '<span><i style="background:' + c + '"></i>' + FX.word(3 - n) + '</span>').join('');
  drawChart(a, isToday);

  /* best windows, in order */
  const best = a.best.map((w, n) => { const past = isToday && w.b < t, now = isToday && t >= w.a && t < w.b, l = FX.level(w.max); return '<li class="l' + l + (past ? ' past' : '') + (now ? ' now' : '') + '"><i>' + (past ? FX.ic('check') : n + 1) + '</i><div><b>' + hm(w.a) + ' <u>' + tr('to', 'a') + '</u> ' + hm(w.b) + '</b><span class="fxTag">' + (now ? tr('Now', 'Ahora') : past ? tr('Over', 'Ya pasó') : FX.word(l)) + '</span><div class="fxChips">' + (dark(w) ? '<span class="n">' + FX.ic('moon') + tr('At night', 'De noche') + '</span>' : '') + FX.chips(w.why) + '</div></div></li>'; }).join('');
  const tides = a.dayT.map(x => '<li class="' + (x.hi ? 'hi' : 'lo') + (isToday && x.t < t ? ' past' : '') + '">' + FX.ic(x.hi ? 'up' : 'down') + '<b>' + hm(x.t) + '</b><span>' + (x.hi ? tr('High', 'Alta') : tr('Low', 'Baja')) + ' · ' + FX.metres(x.h) + '</span></li>').join('');
  const strong = 1 + Math.cos(4 * Math.PI * a.age / 29.530588853), nx = isToday ? tideExtremes(t, t + 14 * 3600e3)[0] : null, h = tideAt(t);
  const PH = { 'New moon': 'Luna nueva', 'Waxing crescent': 'Luna creciente', 'First quarter': 'Cuarto creciente', 'Waxing gibbous': 'Casi llena', 'Full moon': 'Luna llena', 'Waning gibbous': 'Empieza a menguar', 'Last quarter': 'Cuarto menguante', 'Waning crescent': 'Casi nueva' }, ph = moonPhaseName(a.age);
  $('fishDay').innerHTML = '<div class="card fxBest"><h3>' + tr('Best times', 'Mejores horas') + '</h3>' + (best ? '<ol>' + best + '</ol>' : '<p class="mute">' + tr('No strong time this day. Fish while the tide is moving.', 'Este día no hay una hora fuerte. Pesque mientras la marea se mueve.') + '</p>') + '</div>'
    + '<div class="fxThree"><div class="card fxTide"><h3>' + FX.ic('wave') + tr('Tide', 'Marea') + '</h3>' + (isToday ? '<p class="fxNowT"><b>' + FX.metres(h) + '</b> ' + (tideAt(t + 6e5) > h ? tr('and coming in', 'y subiendo') : tr('and going out', 'y bajando')) + (nx ? tr(' until ', ' hasta ' + las(nx.t)) + hm(nx.t) : '') + '</p>' : '') + '<ul>' + tides + '</ul><p class="fxTip">' + tr('Moving water carries food, so fish eat more.', 'El agua en movimiento arrastra comida y los peces comen más.') + '</p></div>'
    + '<div class="card fxSun"><h3>' + FX.ic('sun') + tr('Sun', 'Sol') + '</h3><ul><li>' + FX.ic('rise') + '<b>' + (a.rise ? hm(a.rise.t) : '—') + '</b><span>' + tr('Sunrise', 'Amanecer') + '</span></li><li>' + FX.ic('set') + '<b>' + (a.set ? hm(a.set.t) : '—') + '</b><span>' + tr('Sunset', 'Atardecer') + '</span></li></ul><p class="fxTip">' + tr('Big fish hunt in low light.', 'Con poca luz, los peces grandes salen a cazar.') + '</p></div>'
    + '<div class="card fxLuna"><h3>' + FX.ic('moon') + tr('Moon', 'Luna') + '</h3><div class="fxPh">' + FX.moonSvg(a.age) + '<b>' + tr(ph, PH[ph] || ph) + '</b></div><p class="fxTip">' + (strong > 1.4 ? tr('Strong tides these days. Better fishing.', 'Mareas fuertes en estos días. Mejor pesca.') : strong < .6 ? tr('Weak tides these days. Slower fishing.', 'Mareas flojas en estos días. Pesca más lenta.') : tr('Medium tides these days.', 'Mareas medianas en estos días.')) + '</p></div></div>';
  renderSeason(p.m);
}

/* the day at a glance: tide on top, a coloured strip underneath, and a finger can read any hour */
function drawChart(a, isToday) {
  const svg = $('tidechart'), W = svg.clientWidth || 340, H = 214, pl = 14, pr = 14, top = 30, base = 136, by = 150, bh = 20, C = ['#4b3f28', '#a5813a', '#f4c95d', '#2fd39a'];
  const X = t => pl + (t - a.t0) / 86400e3 * (W - pl - pr), Y = h => top + 8 + (3.3 - h) / 3.7 * (base - top - 12), f = v => v.toFixed(1), es = document.documentElement.lang === 'es'; let s = '';
  s += '<defs><linearGradient id="fxW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fc8e8" stop-opacity=".62"/><stop offset="1" stop-color="#1d6f96" stop-opacity=".12"/></linearGradient><clipPath id="fxC"><rect x="' + pl + '" y="' + by + '" width="' + (W - pl - pr) + '" height="' + bh + '" rx="10"/></clipPath><clipPath id="fxS"><rect x="' + pl + '" y="' + (top - 18) + '" width="' + (W - pl - pr) + '" height="' + (base - top + 18) + '" rx="14"/></clipPath><linearGradient id="fxD" x1="0" x2="1" y1="0" y2="0">';
  const r = a.rise ? (a.rise.t - a.t0) / 86400e3 : .24, q = a.set ? (a.set.t - a.t0) / 86400e3 : .74; for (const [o, c] of [[0, '#10132a'], [r - .05, '#1c1f42'], [r, '#8a5a4c'], [r + .06, '#2c5a78'], [.5, '#2f6f95'], [q - .06, '#2c5a78'], [q, '#95553f'], [q + .05, '#1c1f42'], [1, '#10132a']]) s += '<stop offset="' + f(Math.max(0, Math.min(1, o)) * 100) + '%" stop-color="' + c + '"/>';
  s += '</linearGradient></defs><g clip-path="url(#fxS)"><rect x="' + pl + '" y="' + (top - 18) + '" width="' + (W - pl - pr) + '" height="' + (base - top + 18) + '" fill="url(#fxD)"/>'; let path = ''; for (let n = 0; n <= 144; n++) { const t = a.t0 + n * 600e3; path += (n ? 'L' : 'M') + f(X(t)) + ' ' + f(Y(tideAt(t))); }
  s += '<path d="' + path + 'L' + f(X(a.t1)) + ' ' + base + 'L' + pl + ' ' + base + 'Z" fill="url(#fxW)"/><path d="' + path + '" fill="none" stroke="#c9f1ff" stroke-width="2.600" stroke-linejoin="round"/></g>';
  s += '<g clip-path="url(#fxC)">'; for (let n = 0; n < 144;) { const l = FX.level(a.slots[n].s); let m = n; while (m < 144 && FX.level(a.slots[m].s) === l) m++; s += '<rect x="' + f(X(a.t0 + n * 600e3)) + '" y="' + by + '" width="' + f((m - n) / 144 * (W - pl - pr) + .6) + '" height="' + bh + '" fill="' + C[l] + '"/>'; n = m; } s += '</g>';
  for (const w of a.best) s += '<path d="M' + f(X(w.a) + 1) + ' ' + (by + bh + 5) + 'h' + f(X(w.b) - X(w.a) - 2) + '" stroke="' + C[FX.level(w.max)] + '" stroke-width="3" stroke-linecap="round"/>';
  for (const x of a.dayT) { const cx = Math.min(W - 40, Math.max(40, X(x.t))); s += '<circle cx="' + f(X(x.t)) + '" cy="' + f(Y(x.h)) + '" r="4" fill="#fff"/><text x="' + f(cx) + '" y="' + f(x.hi ? Y(x.h) - 9 : Y(x.h) - 10) + '" font-size="11.500" font-weight="700" text-anchor="middle" fill="#fff" paint-order="stroke" stroke="#0d1a2499" stroke-width="3">' + (x.hi ? (es ? 'Alta ' : 'High ') : (es ? 'Baja ' : 'Low ')) + hm(x.t).replace(/\s.m/, '') + '</text>'; }
  for (const [n, l] of [[0, '12'], [6, '6 am'], [12, es ? '12 md' : 'Noon'], [18, '6 pm'], [24, '12']]) s += '<text x="' + f(X(a.t0 + n * 3600e3)) + '" y="' + (H - 12) + '" font-size="12.500" font-weight="650" text-anchor="' + (n ? n === 24 ? 'end' : 'middle' : 'start') + '" fill="#d9ccaf">' + l + '</text>';
  s += '<g id="fxPin" style="display:none"><line y1="' + (top - 18) + '" y2="' + (by + bh + 3) + '" stroke="#fff" stroke-width="2.200"/><circle cy="' + (by + bh / 2) + '" r="8" fill="#fff" stroke="#15100a" stroke-width="3"/></g>';
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.height = H + 'px'; svg.innerHTML = s;
  const read = t => { t = Math.max(a.t0, Math.min(a.t1 - 1, t)); const l = FX.level(FX.slotAt(a, t).s), up = tideAt(t + 6e5) > tideAt(t), x = X(t); $('fxPin').style.display = ''; $('fxPin').setAttribute('transform', 'translate(' + f(x) + ' 0)'); $('fishRead').innerHTML = '<b>' + hm(t) + '</b><i style="background:' + C[l] + '"></i>' + FX.word(l) + ' · ' + (up ? tr('tide coming in', 'marea subiendo') : tr('tide going out', 'marea bajando')); };
  const home = () => { if (isToday) read(Date.now()); else { const w = a.best.slice().sort((x, y) => y.max - x.max)[0]; read(w ? (w.a + w.b) / 2 : a.t0 + 43200e3); } }; home();
  const at = e => { const b = svg.getBoundingClientRect(); read(a.t0 + ((e.clientX - b.left) / b.width * W - pl) / (W - pl - pr) * 86400e3); };
  svg.onpointerdown = e => { FX.hold = 1; try { svg.setPointerCapture(e.pointerId); } catch (_) {} at(e); }; svg.onpointermove = e => { if (FX.hold) at(e); }; svg.onpointerup = svg.onpointercancel = () => { FX.hold = 0; clearTimeout(FX.back); if (isToday) FX.back = setTimeout(home, 5000); };
}

function renderWeek() {
  const t0 = FX.midnight(), i = document.documentElement.lang === 'es' ? 1 : 0; let h = '', top = 0; const days = []; for (let n = 0; n < 14; n++) { const a = fxDay(t0 + n * 86400e3); days.push(a); top = Math.max(top, a.rating); }
  for (const [n, a] of days.entries()) { const q = crParts(a.t0 + 3600e3); h += '<button data-d="' + a.t0 + '" class="r' + a.rating + (a.rating === top ? ' top' : '') + '" aria-label="' + FX.DAY[q.wd][i] + ' ' + q.d + ', ' + FX.dayWord(a.rating) + '"><small>' + (n ? FX.DS[q.wd][i] : tr('Today', 'Hoy')) + '</small><b>' + q.d + '</b><span>' + [1, 2, 3, 4, 5].map(k => '<i class="' + (k <= a.rating ? 'f' : '') + '"></i>').join('') + '</span></button>'; }
  $('fishWeek').innerHTML = h; $('fishWeek').querySelectorAll('[data-d]').forEach(b => { b.classList.toggle('sel', +b.dataset.d === ffDay); b.onclick = () => { setDay(+b.dataset.d); b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }; });
}

function renderSeason(month) {
  // months count from 0; the fish and their seasons are the ones the app already listed
  const S = [['Roosterfish', 'Pez gallo', 0, 11], ['Snook', 'Róbalo', 0, 11], ['Sailfish and marlin', 'Pez vela y marlín', 11, 4], ['Cubera snapper', 'Pargo cubera', 4, 10], ['Dorado (mahi mahi)', 'Dorado', 4, 8], ['Yellowfin tuna', 'Atún aleta amarilla', 7, 9]], i = document.documentElement.lang === 'es' ? 1 : 0;
  const inn = (a, b) => a <= b ? month >= a && month <= b : month >= a || month <= b, L = S.map(s => ({ n: s[i], on: inn(s[2], s[3]), all: s[2] === 0 && s[3] === 11, from: FX.MO[s[2]][i], to: FX.MO[s[3]][i] })).sort((a, b) => b.on - a.on);
  $('season').innerHTML = '<ul class="fxSeason">' + L.map(s => '<li class="' + (s.on ? 'on' : '') + '">' + FX.ic('fish') + '<b>' + s.n + '</b><span>' + (s.all ? tr('All year', 'Todo el año') : s.from.replace(/^./, c => i ? c : c.toUpperCase()) + tr(' to ', ' a ') + s.to) + '</span><em>' + (s.on ? tr('In season', 'En temporada') : tr('Not now', 'Ahora no')) + '</em></li>').join('') + '</ul>';
}
new MutationObserver(() => { if (typeof ffDay === 'number') { renderWeek(); renderFish(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
setInterval(() => { const v = document.getElementById('v-fish'); if (!document.hidden && v?.classList.contains('show') && !FX.hold && typeof ffDay === 'number' && ffDay === FX.midnight()) renderFish(); }, 60e3);
window.renderFish = renderFish; window.renderWeek = renderWeek;
})();
