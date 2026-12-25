/* Kike World — what each card is worth today.
   Prices are TCGplayer's market price (what people really paid lately), read through the free TCGdex service. A price is only shown when set, number and name all agree with the card: no price is better than a wrong one. */
(() => {
  'use strict';
  const API = 'https://api.tcgdex.net/v2/en/', BOX = 'kw-pk-1', DAY = 864e5, plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  const ODD = { base6: 'lc', bp: 'bog', tk1a: 'tk-ex-latia', tk1b: 'tk-ex-latio', tk2a: 'tk-ex-p', tk2b: 'tk-ex-m', mcd11: '2011bw', mcd12: '2012bw', mcd14: '2014xy', mcd15: '2015xy', mcd16: '2016xy', mcd17: '2017sm', mcd18: '2018sm', mcd19: '2019sm', mcd21: '2021swsh', mcd22: '2022swsh', mcd23: '2023sv', mcd24: '2024sv', fut20: 'fut2020', cel25c: 'cel25cc', me55: '30th', me55c: '30th-c', hsp: 'hgssp', sm35: 'sm3.5', sm75: 'sm7.5', swsh35: 'swsh3.5', swsh45: 'swsh4.5', swsh45sv: 'swsh4.5sv', swsh12pt5: 'swsh12.5', swsh12pt5gg: 'swsh12.5gg', pgo: 'swsh10.5', zsv10pt5: 'sv10.5b', rsv10pt5: 'sv10.5w' };
  const NAMES = { 'mcdonald s promos 2023': '2023sv', 'mcdonald s promos 2024': '2024sv', 'scarlet and violet promo cards': 'svp', 'mega evolution promo': 'mep', 'scarlet and violet energies': 'sve', 'mega evolution energies': 'mee', 'my first battle': 'mfb', 'nintendo promos': 'np', 'sword and shield promo cards': 'swshp' };
  const setOf = c => ODD[c.sid] || String(c.sid || '').replace(/^(sv|me)(\d+)(?:pt(\d+))?$/, (_, a, n, d) => a + n.padStart(2, '0') + (d ? '.' + d : '')).replace(/^t-.*$/, '') || NAMES[plain(c.set)] || '';
  const code = n => String(n || '').toUpperCase().replace(/\s/g, '').replace(/^([A-Z]*)0+(?=\d)/, '$1');
  async function get(path, keep) { // set lists are kept a week; prices are asked fresh
    const url = API + path, box = keep && 'caches' in window ? await caches.open(BOX).catch(() => null) : null, old = await box?.match(url); if (old && Date.now() - +(old.headers.get('x-at') || 0) < 7 * DAY) return old.json();
    try { const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.status === 404) return null; if (!r.ok) throw Error('http ' + r.status); const t = await r.text(); if (box) box.put(url, new Response(t, { headers: { 'content-type': 'application/json', 'x-at': String(Date.now()) } })).catch(() => {}); return JSON.parse(t); } catch (e) { if (old) return old.json(); throw e; }
  }
  const sets = new Map(), setList = id => { if (!sets.has(id)) { const p = get('sets/' + encodeURIComponent(id), true).then(s => s?.cards || []); p.catch(() => sets.delete(id)); sets.set(id, p); } return sets.get(id); };
  const alike = (a, b) => { a = plain(a); b = plain(b); if (a === b || a.replace(/ /g, '') === b.replace(/ /g, '')) return true; const x = a.split(' '), y = b.split(' '), n = x.filter(w => y.includes(w)).length; return n >= Math.min(x.length, y.length) * .6 && n > 0; };
  async function find(c) { // the same card in the price service
    const id = setOf(c); if (!id) return null; const l = await setList(id), n = code(c.num), d = n.replace(/\D/g, ''); return l.find(x => code(x.localId) === n && alike(x.name, c.name)) || l.find(x => { const k = code(x.localId); return k.replace(/\D/g, '') === d && (k.replace(/\d/g, '') === '' || n.replace(/\d/g, '') === '') && alike(x.name, c.name); }) || null;
  }
  const num = v => typeof v === 'number' && v > 0 ? Math.round(v * 100) / 100 : 0;
  function list(card) { // one line per version of the card that is sold on its own
    const out = new Map(), add = (tp, extra) => { if (!tp) return; for (const [k, v] of Object.entries(tp)) { if (!v || typeof v !== 'object') continue; const m = num(v.marketPrice), id = v.productId || 0, key = id + ':' + k; if (out.has(key) || !(m || num(v.midPrice))) continue; out.set(key, { k, id, m: m || num(v.midPrice), est: m ? 0 : 1, low: num(v.lowPrice), tag: extra || '' }); } };
    add(card.pricing?.tcgplayer); const main = new Set([...out.values()].map(o => o.id));
    for (const v of card.variants_detailed || []) { const tag = [v.subtype && !/^(unlimited|\d)/.test(v.subtype) ? v.subtype : '', ...(v.stamp || [])].filter(Boolean).join('+'), tp = v.pricing?.tcgplayer; if (v.size && v.size !== 'standard') continue; if (tp && Object.values(tp).some(o => o && o.productId && !main.has(o.productId))) add(tp, tag || 'other'); else if (!tp && tag) { const cm = v.pricing?.cardmarket, e = num(cm?.trend) || num(cm?.avg30) || num(cm?.avg); if (e && !out.has('e:' + tag + v.type)) out.set('e:' + tag + v.type, { k: v.type || '', id: 0, m: e, eur: 1, low: num(cm.low), tag }); } }
    if (!out.size) { const cm = card.pricing?.cardmarket; const n = num(cm?.trend) || num(cm?.avg30) || num(cm?.avg), h = num(cm?.['trend-holo']) || num(cm?.['avg30-holo']); if (n) out.set('e:normal', { k: 'normal', id: 0, m: n, eur: 1, low: num(cm.low), tag: '' }); if (h) out.set('e:holo', { k: 'reverse-holofoil', id: 0, m: h, eur: 1, low: num(cm['low-holo']), tag: '' }); }
    return [...out].map(([key, o]) => ({ key, ...o }));
  }
  /* which version to assume until someone says otherwise: the common one, never the 1st edition or a stamped one */
  function usual(opts, c) { const holo = /holo|ultra|secret|double|illustration|hyper|v$|vmax|vstar|gx|ex$|radiant|amazing|shiny|break|prime|legend|star/i.test(c.rar || ''), rank = o => (o.tag ? 100 : 0) + (/1st/.test(o.k) ? 50 : 0) + (/reverse/.test(o.k) ? 20 : 0) + (/holo/.test(o.k) === holo ? 0 : 5) + (o.eur ? 3 : 0); return opts.slice().sort((a, b) => rank(a) - rank(b) || a.m - b.m)[0] || null; }
  async function of(c) { const hit = await find(c); if (!hit) return { at: Date.now(), opts: [] }; const card = await get('cards/' + encodeURIComponent(hit.id)); if (!card) return { at: Date.now(), opts: [] }; const opts = list(card), u = usual(opts, c), day = card.pricing?.tcgplayer?.updated || card.pricing?.cardmarket?.updated || ''; return { at: Date.now(), day, id: hit.id, opts, def: u?.key || '' }; }
  window.KWPrice = { of, find, setOf, list, usual };
})();
