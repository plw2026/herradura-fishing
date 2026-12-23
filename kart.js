/* Kike Gold Cart: puts the race in the app. The game itself is only downloaded when somebody opens it. */
(() => {
  'use strict';
  const app = document.getElementById('app'), main = app?.querySelector('main') || document.querySelector('main'), nav = document.getElementById('mainNav'); if (!main || !nav || document.getElementById('v-kart')) return;
  const section = document.createElement('section'); section.className = 'view'; section.id = 'v-kart'; section.setAttribute('aria-label', 'Kike Gold Cart'); main.appendChild(section);
  const b = document.createElement('button'); b.dataset.v = 'kart'; b.setAttribute('aria-selected', 'false'); b.textContent = 'Gold Cart'; nav.appendChild(b); b.addEventListener('click', () => { if (typeof selectView === 'function') selectView('kart'); });
  let game = null, wait = null, shown = false; const es = () => (document.documentElement.lang || 'es').startsWith('es');
  function trouble() { section.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:18px;padding:30px;text-align:center;color:#fff3cf"><p style="font-size:18px;max-width:300px">' + (es() ? 'No se pudo cargar la carrera. Revisa la conexión a internet.' : 'The race could not load. Check the internet connection.') + '</p><button id="kkRetry" style="min-height:52px;padding:0 26px;border:0;border-radius:26px;background:#ffc83a;color:#2a1700;font-weight:800;font-size:17px">' + (es() ? 'Intentar de nuevo' : 'Try again') + '</button><button id="kkBack" style="min-height:48px;padding:0 20px;border:0;background:none;color:#fff3cf;font-weight:700;font-size:16px">' + (es() ? 'Volver' : 'Back') + '</button></div>'; document.getElementById('kkRetry').onclick = () => { wait = null; section.innerHTML = ''; sync(true); }; document.getElementById('kkBack').onclick = () => window.KWShell?.go('games'); }
  async function sync(force) {
    const on = section.classList.contains('show'); if (on === shown && !force) return; shown = on; if (!on) { game?.close(); return; }
    if (!section.firstChild) section.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:15px;background:radial-gradient(circle at 50% 42%,#4a3208,#120c04 70%);color:#ffd24a;font:italic 900 30px system-ui"><img src="kw-jaguar.webp" width="112" height="112" alt="" style="border-radius:50%;box-shadow:0 0 0 5px #ffc83a">KIKE GOLD CART</div>';
    try { wait ||= import('./kart/game.mjs?v=1'); game = (await wait).kart; window.__kart = game; if (section.classList.contains('show')) game.open(); } catch (e) { console.error('Kart', e); game = null; wait = null; if (section.classList.contains('show')) trouble(); }
  }
  new MutationObserver(() => sync()).observe(section, { attributes: true, attributeFilter: ['class'] }); if (location.hash === '#kart') setTimeout(() => { if (!section.classList.contains('show')) b.click(); }, 90);
})();
