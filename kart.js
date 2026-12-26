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
    try { wait ||= import('./kart/game.mjs?v=2'); game = (await wait).kart; window.__kart = game; if (section.classList.contains('show')) game.open(); } catch (e) { console.error('Kart', e); game = null; wait = null; if (section.classList.contains('show')) trouble(); }
  }
  new MutationObserver(() => sync()).observe(section, { attributes: true, attributeFilter: ['class'] }); if (location.hash === '#kart') setTimeout(() => { if (!section.classList.contains('show')) b.click(); }, 90);
})();

/* The two racing games register their views before app.js binds navigation. */
(() => {
  if(document.getElementById('v-mx'))return;
  const css=document.createElement('link');
  css.rel='stylesheet';css.href='mx.css?v=3';document.head.append(css);
  const root=document.createElement('section');
  root.className='view';root.id='v-mx';root.setAttribute('aria-label','Dirt Rush MX');
  document.querySelector('main').append(root);
  const nav=document.createElement('button');nav.dataset.v='mx';nav.textContent='Dirt Rush MX';
  document.getElementById('mainNav').append(nav);
  let game,seq=0;
  async function sync(){
    const n=++seq;
    if(!root.classList.contains('show')){game?.close();return}
    const es=document.documentElement.lang.startsWith('es');
    root.innerHTML='<div class="mxCenter"><h2>DIRT RUSH</h2></div>';
    try{
      game=await import('./mx.mjs?v=3');
      if(n===seq)game.open();
    }catch(e){
      console.error('Dirt Rush',e);
      if(n!==seq)return;
      root.innerHTML='<div class="mxCenter"><div class="mxCard"><p>'+(es?'No se pudo cargar el circuito.':'Could not load the track.')+'</p><button>'+(es?'Volver':'Back')+'</button></div></div>';
      root.querySelector('button').onclick=()=>KWShell.go('games');
    }
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
  if(location.hash==='#mx')addEventListener('DOMContentLoaded',()=>window.KWShell?.go('mx'));
})();

/* Moto Soccer is loaded when the match lobby opens. */
(() => {
  if(document.getElementById('v-soccer'))return;
  const css=document.createElement('link');
  css.rel='stylesheet';css.href='soccer/style.css?v=2';document.head.append(css);
  const root=document.createElement('section');
  root.className='view';root.id='v-soccer';root.setAttribute('aria-label','Moto Soccer');
  document.querySelector('main').append(root);
  const nav=document.createElement('button');nav.dataset.v='soccer';nav.textContent='Moto Soccer';
  document.getElementById('mainNav').append(nav);
  let game,seq=0;
  async function sync(){
    const n=++seq;
    if(!root.classList.contains('show')){game?.close();return}
    const es=document.documentElement.lang.startsWith('es');
    root.innerHTML='<div class="msScrim"><h2>MOTO SOCCER</h2></div>';
    try{
      game=await import('./soccer/game.mjs?v=2');
      if(n===seq)game.open();
    }catch(e){
      console.error('Moto Soccer',e);
      if(n!==seq)return;
      root.innerHTML='<div class="msScrim"><div class="msCard"><p>'+(es?'No se pudo cargar el estadio.':'Could not load the stadium.')+'</p><button>'+(es?'Volver':'Back')+'</button></div></div>';
      root.querySelector('button').onclick=()=>KWShell.go('games');
    }
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
  if(location.hash==='#soccer')addEventListener('DOMContentLoaded',()=>window.KWShell?.go('soccer'));
})();

/* World War III runs in its own frame, so its styles and keys stay apart from the app. It saves the battle by itself. */
(() => {
  if(document.getElementById('v-ww3'))return;
  const root=document.createElement('section');
  root.className='view';root.id='v-ww3';root.setAttribute('aria-label','World War III');
  document.querySelector('main').append(root);
  const nav=document.createElement('button');nav.dataset.v='ww3';nav.textContent='World War III';
  document.getElementById('mainNav').append(nav);
  let frame=null,bye=0;
  const drop=()=>{clearTimeout(bye);bye=0;frame?.remove();frame=null};
  function sync(){
    const on=root.classList.contains('show');
    if(!on){
      if(!frame||bye)return;
      frame.contentWindow?.postMessage({type:'kw-ww3-hide'},location.origin); // saves the battle
      bye=setTimeout(drop,400);return;
    }
    if(frame&&!bye)return;
    drop();
    const es=document.documentElement.lang.startsWith('es');
    frame=document.createElement('iframe');frame.title='World War III';frame.allow='autoplay; web-share; clipboard-write';
    frame.onload=()=>frame?.contentWindow?.focus();
    frame.src='ww3/index.html?kw=1&lang='+(es?'es':'en');root.append(frame);
  }
  addEventListener('message',e=>{if(frame&&e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='kw-ww3-exit')window.KWShell?.go('games')});
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
  if(location.hash==='#ww3')addEventListener('DOMContentLoaded',()=>window.KWShell?.go('ww3'));
})();
