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
  function moonSvg(age) { const r = 26; const k = Math.cos(2 * Math.PI * age / 29.530588853), wax = age < 14.765, rx = Math.abs(k) * r, s = wax ? 1 : 0, inner = (k > 0) === wax ? 0 : 1; return '<svg class="fxMoon" viewBox="-30 -30 60 60" aria-hidden="true"><circle r="' + r + '" fill="#0c2a3a"/><path d="M0 ' + -r + 'A' + r + ' ' + r + ' 0 0 ' + s + ' 0 ' + r + 'A' + rx.toFixed(2) + ' ' + r + ' 0 0 ' + inner + ' 0 ' + -r + 'Z" fill="#fff3cf"/><g fill="#d9c48f" opacity=".32"><circle cx="-8" cy="-7" r="5"/><circle cx="7" cy="5" r="6.500"/><circle cx="-5" cy="12" r="3"/><circle cx="10" cy="-12" r="2.500"/></g></svg>'; }
  // half-circle meter: how good it is right now
  function gauge(score) {
    const f = Math.min(1,Math.max(0,score/8));
    const point = (u,r) => [60-Math.cos(Math.PI*u)*r,64-Math.sin(Math.PI*u)*r].map(v=>v.toFixed(2)).join(',');
    const arc = (u,v,r) => 'M'+point(u,r)+'A'+r+' '+r+' 0 0 1 '+point(v,r);
    const ticks=Array.from({length:33},(_,i)=>'<path d="M'+point(i/32,i%4?41:37)+'L'+point(i/32,43)+'" stroke="#caf0f4" opacity="'+(i%4?.35:.8)+'" stroke-width="'+(i%4?.9:1.4)+'"/>').join('');
    const segments=KWChart.Q.map((col,i)=>'<path d="'+arc(i*.25+.01,i*.25+.24,50)+'" fill="none" stroke="'+col+'" stroke-width="7"/>').join('');
    return '<svg class="fxGauge" viewBox="0 0 120 74" aria-hidden="true"><path d="'+arc(0,1,50)+'" fill="none" stroke="#031725" stroke-width="12"/>'+segments+ticks+
      '<g transform="rotate('+(f*180-90)+' 60 64)"><path d="M57 63L60 13L63 63Z" fill="#ffcf79" stroke="#061928" stroke-width="1"/><circle cx="60" cy="14" r="5" fill="#ffcf79" stroke="#0b1c30" stroke-width="2"/></g><circle cx="60" cy="64" r="8" fill="#091c2b" stroke="#7092a7" stroke-width="1"/><circle cx="60" cy="64" r="4" fill="#ffe2a2"/></svg>';
  }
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

  const top = a.best.slice().sort((x,y)=>y.max-x.max||y.sum-x.sum)[0];
  const dark = w => { const c = (w.a + w.b) / 2; return (a.rise && c < a.rise.t - 45 * 6e4) || (a.set && c > a.set.t + 45 * 6e4); };
  const current=isToday&&a.best.find(w=>t>=w.a&&t<w.b);
  const later=isToday&&a.best.find(w=>w.a>t);
  const tomorrow=isToday&&!current&&!later;
  let hw = isToday ? a.best.find(w => t >= w.a && t < w.b) || a.best.find(w => w.a > t) : top, hd = hw ? dark(hw) : false; if (!hw && isToday) { const m = fxDay(ffDay + one); hw = m.best[0]; if (hw) { const c = (hw.a + hw.b) / 2; hd = c < m.rise?.t - 45 * 6e4 || c > m.set?.t + 45 * 6e4; } }
  const score=isToday?FX.slotAt(a,t).s:(top?.max||1);
  const when=!hw?tr('No peak','Sin hora destacada'):!isToday?tr('Best time','Mejor hora'):current?tr('Good right now','Buen momento'):tomorrow?tr('Tomorrow','Mañana'):tr('Next good time','Siguiente hora buena');
  $('fishNow').innerHTML='<div class="bvHours"><div class="bvGauge">'+FX.gauge(score)+'<small>'+(isToday?tr('Now · ','Ahora · '):'')+FX.word(FX.level(score))+'</small></div><div class="bvPeriod"><span>'+when+'</span><b>'+(hw?hm(hw.a)+' <i>→</i> '+hm(hw.b):'—')+'</b><small>'+(!hw?tr('Check the tides','Revisa la marea'):hd?tr('Night fishing','Pesca nocturna'):tr('Daylight','Luz de día'))+' · '+tr('Estimate','Estimado')+'</small></div>'+
    (hw?'<button id="fxAsk">'+FX.ic('fish')+tr('Why then?','¿Por qué?')+'</button>':'')+
    '<button id="fxSea">'+FX.ic('wave')+tr('Sea forecast','Ver el mar')+'</button></div>';
  $('fxSea').onclick=()=>selectView('water');
  $('bvDay').textContent=tr('All times, tides, sun and moon','Horas, mareas, sol y luna');
  $('bvMonth').textContent=tr('Fish in season','Peces de temporada');
  $('bvSources').textContent=tr('Estimates and sources','Estimaciones y fuentes');
  const ask = (w, dk) => KWFish.hour(w, dk, p.m, hm(w.a) + tr(' to ', ' a ') + hm(w.b)); if ($('fxAsk')) $('fxAsk').onclick = () => hw && ask(hw, hd);
  /* fish for this hour, with pictures */
  const pick = hw ? KWFish.forWindow(hw.why, hd, p.m, 5) : KWFish.forWindow(['Rising tide'], false, p.m, 5);
  $('fishPick').innerHTML = '<h3>' + (hw ? tr('Fish to look for', 'Qué buscar') : tr('What to fish', 'Qué pescar')) + '</h3><p class="fxTip">' + tr('Tap a fish for tips', 'Toca un pez para ver cómo pescarlo') + '</p><div class="fgCards">' + pick.map(f => '<button data-fish="' + f.id + '" class="' + (f.sea ? 'deep' : '') + '">' + f.pic() + '<b>' + KWFish.nm(f) + '</b><small>' + KWChart.shortWhy(f, hw ? hw.why : [], hd) + '</small><em class="h' + f.hard + '">' + KWFish.HARD(f.hard) + '</em></button>').join('') + '</div>';
  $('fishPick').querySelectorAll('[data-fish]').forEach(b => b.onclick = () => KWFish.open(b.dataset.fish)); $('fishNew').onclick = KWFish.start;
  $('fxKey').innerHTML = KWChart.Q.map((c, n) => '<span><i style="background:' + c + '"></i>' + FX.word(n) + '</span>').join('');
  drawChart(a, isToday);

  /* best windows, in order */
  const best = a.best.map((w, n) => { const past = isToday && w.b < t, now = isToday && t >= w.a && t < w.b, l = FX.level(w.max); return '<li data-w="' + n + '" role="button" tabindex="0" class="l' + l + (past ? ' past' : '') + (now ? ' now' : '') + '"><i>' + (past ? FX.ic('check') : n + 1) + '</i><div><b>' + hm(w.a) + ' <u>' + tr('to', 'a') + '</u> ' + hm(w.b) + '</b><span class="fxTag">' + (now ? tr('Now', 'Ahora') : past ? tr('Over', 'Ya pasó') : FX.word(l)) + '</span><div class="fxChips">' + (dark(w) ? '<span class="n">' + FX.ic('moon') + tr('At night', 'De noche') + '</span>' : '') + FX.chips(w.why) + '</div><p class="fxMoreT">' + tr('See why and which fish', 'Ver por qué y qué peces') + FX.ic('chev') + '</p></div></li>'; }).join('');
  const tides = a.dayT.map(x => '<li class="' + (x.hi ? 'hi' : 'lo') + (isToday && x.t < t ? ' past' : '') + '">' + FX.ic(x.hi ? 'up' : 'down') + '<b>' + hm(x.t) + '</b><span>' + (x.hi ? tr('High', 'Alta') : tr('Low', 'Baja')) + ' · ' + FX.metres(x.h) + '</span></li>').join('');
  const strong = 1 + Math.cos(4 * Math.PI * a.age / 29.530588853), nx = isToday ? tideExtremes(t, t + 14 * 3600e3)[0] : null, h = tideAt(t);
  const PH = { 'New moon': 'Luna nueva', 'Waxing crescent': 'Luna creciente', 'First quarter': 'Cuarto creciente', 'Waxing gibbous': 'Casi llena', 'Full moon': 'Luna llena', 'Waning gibbous': 'Empieza a menguar', 'Last quarter': 'Cuarto menguante', 'Waning crescent': 'Casi nueva' }, ph = moonPhaseName(a.age);
  $('fishDay').innerHTML = '<div class="card fxBest"><h3>' + tr('Best times', 'Mejores horas') + '</h3>' + (best ? '<ol>' + best + '</ol>' : '<p class="mute">' + tr('No strong time this day. Fish while the tide is moving.', 'Este día no hay una hora fuerte. Pesque mientras la marea se mueve.') + '</p>') + '</div>'
    + '<div class="card fxTide"><h3>' + tr('The tide', 'La marea') + '</h3><div class="fxTk">' + (isToday ? KWChart.tank(a, t) : '') + '<div>' + (isToday ? '<p class="fxNowT"><b>' + FX.metres(h) + '</b>' + (tideAt(t + 6e5) > h ? tr('Coming in', 'Subiendo') : tr('Going out', 'Bajando')) + (nx ? tr(' until ', ' hasta ' + las(nx.t)) + hm(nx.t) : '') + '</p>' : '') + '<ul>' + tides + '</ul></div></div><p class="fxTip">' + tr('Moving water carries food, so fish eat more. When it stops, they rest.', 'El agua en movimiento arrastra comida, por eso los peces comen más. Cuando se detiene, descansan.') + '</p></div>'
    + '<div class="card fxLuna"><h3>' + tr('The moon that day', 'La luna de ese día') + '</h3><div class="fxPh">' + FX.moonSvg(a.age) + '<div><b>' + tr(ph, PH[ph] || ph) + '</b><p>' + KWChart.whyDay(a) + '</p></div></div></div>'
    + '<div class="card fxSun"><h3>' + tr('Light', 'La luz') + '</h3><ul><li>' + FX.ic('rise') + '<b>' + (a.rise ? hm(a.rise.t) : '—') + '</b><span>' + tr('Sunrise', 'Amanecer') + '</span></li><li>' + FX.ic('set') + '<b>' + (a.set ? hm(a.set.t) : '—') + '</b><span>' + tr('Sunset', 'Atardecer') + '</span></li></ul><p class="fxTip">' + tr('Go from an hour before to an hour after: with little light, big fish come out to hunt.', 'Vaya desde una hora antes hasta una hora después: con poca luz, los peces grandes salen a cazar.') + '</p></div>';
  $('fishDay').querySelectorAll('[data-w]').forEach(li => { const w = a.best[+li.dataset.w]; li.onclick = () => ask(w, dark(w)); li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ask(w, dark(w)); } }; });
  renderSeason(p.m);
}

const drawChart = (a, isToday) => KWChart.day(a, isToday, FX);

function renderWeek() {
  const t0 = FX.midnight(), i = document.documentElement.lang === 'es' ? 1 : 0, days = []; for (let n = 0; n < 14; n++) days.push(fxDay(t0 + n * 86400e3)); const best = days.slice().sort((a, b) => b.rating - a.rating || KWChart.pull(b.age) - KWChart.pull(a.age))[0], q = crParts(best.t0 + 3600e3);
  $('fishWeek').innerHTML = KWChart.week(days, ffDay, FX); $('fishWeek').querySelectorAll('[data-d]').forEach(b => { b.onclick = () => { setDay(+b.dataset.d); b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }; });
  let n = $('fishWeekNote'); if (!n) { n = document.createElement('p'); n.id = 'fishWeekNote'; $('fishWeek').after(n); } n.innerHTML = tr('Best day · ', 'Mejor día · ') + '<b>' + FX.DAY[q.wd][i] + ' ' + q.d + '</b>.';
}

function renderSeason(month) {
  const L = KWFish.list.slice().sort((a, b) => b.m[month] - a.m[month] || a.hard - b.hard);
  $('season').innerHTML = '<p class="fxTip">' + tr('Lighter means more fish. The outlined column is this month. Tap a fish to learn how.', 'Más claro, más peces. La columna marcada es este mes. Toque un pez para aprender cómo.') + '</p>' + KWChart.year(L, month);
  $('season').querySelectorAll('[data-fish]').forEach(b => b.onclick = () => KWFish.open(b.dataset.fish));
}
new MutationObserver(() => { if (typeof ffDay === 'number') { renderWeek(); renderFish(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
setInterval(() => { const v = document.getElementById('v-fish'); if (!document.hidden && v?.classList.contains('show') && !FX.hold && typeof ffDay === 'number' && ffDay === FX.midnight()) renderFish(); }, 60e3);
window.renderFish = renderFish; window.renderWeek = renderWeek;
})();
