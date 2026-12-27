// What a mission tells you around the fighting: the big orders card, the tip before you go, and what you got and what is next at the end.
const ES=()=>typeof document!=='undefined'&&document.documentElement.lang==='es',L=t=>Array.isArray(t)?t[ES()?1:0]:t||'';
/* short tips for new players, one at a time */
export const TIPS=[
 ['Double tap the ground to run without stopping.','Toca dos veces el suelo para correr sin parar.'],
 ['Supplies pile up fast. Tap Reinforce for more men before you run short.','Los suministros se juntan rápido. Toca Refuerzos para pedir más hombres antes de quedarte corto.'],
 ['A team in cover takes far less damage. Walls, trenches and craters all count.','Un equipo a cubierto recibe mucho menos daño. Muros, trincheras y cráteres cuentan.'],
 ['Hit tanks from the side or the back. From the front they shrug it off.','A los tanques dales por el costado o por detrás. De frente casi no les hace nada.'],
 ['Smoke hides a crossing. Throw it before you run over open ground.','El humo tapa un cruce. Tíralo antes de correr por campo abierto.'],
 ['Tap the small map to open the big one and give orders from there.','Toca el mapa pequeño para abrir el grande y dar órdenes desde ahí.'],
 ['Keep a medic near the fight. Wounded men can still be saved.','Ten un médico cerca de la pelea. A los heridos todavía se les puede salvar.'],
 ['The thin yellow bar under each team is its ammo. It refills near your sectors.','La barra amarilla bajo cada equipo es su munición. Se llena cerca de tus sectores.'],
 ['Machine guns pin the enemy down. A pinned man cannot shoot back well.','Las ametralladoras clavan al enemigo. Un hombre clavado casi no puede responder.'],
 ['Use 2× speed, at the top right, when the road is long and quiet.','Usa la velocidad 2×, arriba a la derecha, cuando el camino es largo y tranquilo.']];
export const tipOf=(M,n)=>M&&M.tip&&!(n%2)?M.tip:TIPS[(n>>1)%TIPS.length];
/* the big card in the middle of the screen: the mission, then each new order */
let css=0,hideT=0;function style(){if(css||typeof document==='undefined')return;css=1;const s=document.createElement('style');s.textContent=`
#orders{position:fixed;left:50%;top:21%;transform:translate(-50%,0);z-index:8000;pointer-events:none;min-width:min(440px,86vw);max-width:92vw;padding:12px 26px 14px;background:linear-gradient(90deg,#0b1419f0,#0b1419d8);border-left:4px solid var(--gold,#ffc14b);border-radius:6px;box-shadow:0 10px 40px #0008;text-align:left;opacity:0;transition:opacity .35s,transform .35s}
#orders.on{opacity:1;transform:translate(-50%,6px)}#orders small{display:block;font:700 13px/1.2 Bar,system-ui;letter-spacing:.16em;color:var(--gold,#ffc14b);text-transform:uppercase}
#orders b{display:block;font:700 clamp(24px,4.4vw,38px)/1.05 Bar,system-ui;color:#fff;text-transform:uppercase;margin-top:3px}#orders span{display:block;font:500 15px/1.35 system-ui;color:#d7e1e3;margin-top:5px}
.morebox{margin:10px 0 12px;display:grid;gap:6px}.morebox p{margin:0;font-size:14.5px;line-height:1.4}.morebox .tip{background:#1b2a1ee0;border-left:3px solid #7fcf8a;padding:7px 11px;border-radius:4px}.morebox .tip b{color:#9fe0a8}
.morebox .rw{display:flex;flex-wrap:wrap;gap:6px}.morebox .rw span{font-size:13px;font-weight:650;padding:4px 9px;border-radius:4px;background:#2a2410;border:1px solid #6b5520;color:#ffdf9c}
.morebox .unl{background:#2a2410;border:1px solid var(--gold,#ffc14b);color:#ffe7b0;padding:8px 12px;border-radius:5px;font-weight:650}.morebox .unl small{display:block;font:700 12px Bar,system-ui;letter-spacing:.14em;color:var(--gold,#ffc14b)}
.morebox .miss u{display:inline-block;width:12px;height:12px;margin-right:6px;vertical-align:-1px;clip-path:polygon(50% 0,62% 34%,98% 35%,69% 57%,79% 91%,50% 71%,21% 91%,31% 57%,2% 35%,38% 34%);background:#ffffff40}`;document.head.appendChild(s)}
export function banner(top,big,line,ms=4200){if(typeof document==='undefined')return;style();let e=document.getElementById('orders');if(!e){e=document.createElement('div');e.id='orders';e.setAttribute('role','status');document.body.appendChild(e)}
 e.innerHTML='<small>'+L(top)+'</small><b>'+L(big)+'</b>'+(line?'<span>'+L(line)+'</span>':'');e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(hideT);hideT=setTimeout(()=>e.classList.remove('on'),ms)}
export function unbanner(){if(typeof document==='undefined')return;clearTimeout(hideT);document.getElementById('orders')?.classList.remove('on')}
/* under the briefing: one tip, what winning brings, what your rank gives you */
export function briefMore(M,o){style();const S=o.stars[M.id]||[],left=3-S.filter(Boolean).length,n=(+(o.seen||0));const rw=[];
 rw.push(L(S[0]?['Already won: medals still count','Ya ganada: las medallas siguen contando']:['First win: about 100 rank points','Primera victoria: unos 100 puntos de rango']));if(left)rw.push(left+L([left===1?' medal left to earn':' medals left to earn',left===1?' medalla por ganar':' medallas por ganar']));if(o.bonus)rw.push('+'+o.bonus+L([' supplies from your rank',' suministros por tu rango']));
 return'<div class="morebox"><p class="tip"><b>'+L(['Tip: ','Consejo: '])+'</b>'+L(tipOf(M,n))+'</p><div class="rw">'+rw.map(t=>'<span>'+t+'</span>').join('')+'</div></div>'}
/* at the end: what opened up, which medals you missed, how far the next rank is, and one thing to try next time */
export function overMore(o){style();const {won,M,aims,got,next,rank,nextRank,seen}=o,h=[];if(!M)return'';
 if(won&&next)h.push('<p class="unl"><small>'+L(o.fresh?['Unlocked','Desbloqueado']:['Up next','Lo que sigue'])+'</small>'+L(['Level ','Nivel '])+next.n+': '+L(next.m.t)+'</p>');
 if(won&&got&&got.some(v=>!v))h.push('<p class="miss">'+L(['Missed: ','Te faltó: '])+got.map((v,i)=>v?'':'<span><u></u>'+L(aims[i])+'</span>').filter(Boolean).join(' · ')+'</p>');
 if(nextRank)h.push('<p>'+nextRank.left.toLocaleString()+L([' points to ',' puntos para '])+'<b>'+L(nextRank.t)+'</b>.'+(o.bonusNext?L([' Each rank brings 5 more supplies at the start of a mission.',' Cada rango trae 5 suministros más al empezar una misión.']):'')+'</p>');
 if(!won)h.push('<p class="tip"><b>'+L(['Next time: ','La próxima: '])+'</b>'+L(tipOf(M,(seen|0)*2))+'</p>');
 return h.length?'<div class="morebox">'+h.join('')+'</div>':''}
