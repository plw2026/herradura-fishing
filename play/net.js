// Online, one against one, in the war and in the hood. The phone that opened the room runs the battle; the other sends orders and gets back what its army can see.
import {createRoom} from '../arena-room.js?v=2';
import {command,flush,SQ,VEH,WPN,stripes} from './sim.js?v=p10';
import {apply} from './world.js?v=p10';
import {clean} from './career.js?v=p10';
export const code=()=>String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
const RO=Object.keys(WPN),KI=Object.keys(SQ),ST=['ok','down','dead','pow'],SK=['mine','nest','tent','hq','barr','fact','depot','radar','fob','tower','bunker','jam'],WY=['','hide','smoke','fall','left','right','on','house','dig'],r1=v=>Math.round(v*10),VK=Object.keys(VEH);
const flat=f=>{const o={};for(const k in f){const v=f[k];if(typeof v==='number')o[k]=Math.round(v*100)/100;else if(typeof v==='string'||typeof v==='boolean')o[k]=v}return o};
export function encode(g,clips,evs){
 const men=[];for(const m of g.men)if(m.s===1||m.seen>0||m.st==='dead')men.push([m.id,m.q,m.s,RO.indexOf(m.r),r1(m.x),r1(m.z),r1(m.y),Math.round(m.f*20),clips.indexOf(m.a),ST.indexOf(m.st),m.b,m.st==='dead'?Math.round(m.dn):0,Math.round((m.bl||0)*9),m.k||0,m.air>0?r1(m.air):0]);
 const veh=g.veh.filter(v=>v.s===1||v.seen>0).map(v=>[v.id,v.s,VK.indexOf(v.kind),r1(v.x),r1(v.z),Math.round(v.f*50),Math.round(v.a*50),Math.round(v.hp),r1(v.v),v.trk>0?1:0,v.swat?1:v.out?2:0]);
 const sq=g.sq.filter(q=>q.s===1).map(q=>[q.id,KI.indexOf(q.kind),q.name,Math.round(q.x),Math.round(q.z),q.ctc>0?1:0,q.build?2:q.path.length&&!q.done?1:0,q.b,g.men.filter(m=>m.q===q.id).map(m=>[m.id,m.n]),Math.max(0,WY.indexOf(q.why||'')),q.stance|0,q.no||0]);
 const ev=[];const site=g.site.filter(t=>t.k!=='mine'||t.s===1).map(t=>[t.id,SK.indexOf(t.k),t.s,r1(t.x),r1(t.z),Math.round((t.a||0)*20),Math.round((t.f??t.a??0)*20),Math.round(t.hp||0)]);evs=evs.filter(e=>e.k!=='rank'||e.s===1);if(evs.length>62)evs=evs.filter(e=>e.k!=='hit'&&(e.k!=='shot'||Math.random()<.6));for(const e of evs.slice(-62)){if(e.k==='shot')ev.push(['s',e.i||0,r1(e.x),r1(e.z),r1(e.y),r1(e.tx),r1(e.tz),r1(e.ty),e.w,e.n,Math.round(e.f*20)]);else if(e.k!=='say'||e.s===1)ev.push(e)}
 return[Math.round(g.t*10)/10,men,veh,sq,g.cash.map(v=>g.hood?r1(v)/10:Math.round(v)),g.tick.map(r1),g.pts.map(p=>[p.own,p.by,Math.round(p.bar*100),p.fight?1:0]),g.fly.slice(0,14).map(flat),g.result,Object.fromEntries(Object.entries(g.cd[1]).map(([k,v])=>[k,Math.max(0,Math.round(v-g.t))])),g.kills,g.saves,g.lost,g.used,ev,site,g.pow,g.hood?[Math.round(g.heat),r1(Math.min(99,g.quiet||0)),g.noise?r1(g.noise.x):0,g.noise?r1(g.noise.z):0,g.jail1||0]:0]}
export function decode(g,p,clips){
 const [t,men,veh,sq,cash,tick,pts,fly,res,cd,kills,saves,lost,used,ev,site,pow,hd]=p;if(hd){g.heat=hd[0];g.quiet=hd[1]/10;g.jail=hd[4];if(hd[2]||hd[3])g.noise={x:hd[2]/10,z:hd[3]/10,t:t-g.quiet}}const old=new Map(g.men.map(m=>[m.id,m]));g.t=t;
 g.men=men.map(a=>{const m=old.get(a[0])||{id:a[0],at:0};const an=clips[a[8]]||'idle';if(m.a!==an)m.at=0;Object.assign(m,{q:a[1],s:a[2],r:RO[a[3]]||'r',x:a[4]/10,z:a[5]/10,y:a[6]/10,f:a[7]/20,a:an,st:ST[a[9]]||'ok',b:a[10],dn:a[11]||20,bl:a[12]/9,k:a[13],air:a[14]/10,seen:1,hp:100});return m});
 const ov=new Map(g.veh.map(v=>[v.id,v]));g.veh=veh.map(a=>Object.assign(ov.get(a[0])||{id:a[0],path:[]},{s:a[1],kind:VK[a[2]],x:a[3]/10,z:a[4]/10,f:a[5]/50,a:a[6]/50,hp:a[7],v:a[8]/10,trk:a[9],swat:a[10]===1,out:a[10]?1:0,seen:1}));g.site=(site||[]).map(a=>({id:a[0],k:SK[a[1]],s:a[2],x:a[3]/10,z:a[4]/10,a:a[5]/20,f:a[6]/20,hp:a[7]||1}));g.pow=pow||[0,0];{const nm=new Map(sq.flatMap(a=>a[8]||[]));for(const m of g.men)if(nm.has(m.id))m.n=String(nm.get(m.id)).slice(0,14)}
 g.sq=sq.map(a=>({id:a[0],s:1,kind:KI[a[1]],name:String(a[2]).slice(0,10),x:a[3],z:a[4],ctc:a[5],path:a[6]===1?[[a[3],a[4]]]:[],done:a[6]!==1,build:a[6]===2?[1]:null,b:a[7],full:SQ[KI[a[1]]].men.length,why:WY[a[9]]||'',stance:a[10]|0,no:a[11]|0}));
 g.cash=cash;g.tick=tick.map(v=>v/10);pts.forEach((a,i)=>Object.assign(g.pts[i],{own:a[0],by:a[1],bar:a[2]/100,fight:!!a[3]}));g.fly=fly.filter(f=>f&&typeof f==='object');g.cd[1]=Object.fromEntries(Object.entries(cd).map(([k,v])=>[k,t+v]));Object.assign(g,{kills,saves,lost,used});g.next=res;
 for(const e of ev)g.ev.push(Array.isArray(e)?{k:'shot',i:e[1],x:e[2]/10,z:e[3]/10,y:e[4]/10,tx:e[5]/10,tz:e[6]/10,ty:e[7]/10,w:e[8],n:e[9],f:e[10]/20}:e)}
const okCmd=c=>c&&typeof c==='object'&&['go','stop','buy','sup','dig','set','mode','hood'].includes(c.k)&&JSON.stringify(c).length<1500&&(!c.ids||Array.isArray(c.ids)&&c.ids.length<=24)&&[c.x,c.z,c.x2,c.z2,c.a,c.v].every(v=>v===undefined||Number.isFinite(v))&&(!c.pts||Array.isArray(c.pts)&&c.pts.every(p=>Array.isArray(p)&&p.length===2));
let room,hk;
const CARD=o=>({i:String(o?.i||'').slice(0,24),n:clean(o?.n)||'?',war:+o?.war||0,hood:+o?.hood||0});
const CREW=c=>Array.isArray(c)?[clean(c[0],22)||'Crew',/^#[0-9a-f]{6}$/i.test(c[1])?c[1]:'#ff8a2b',clean(c[2],2).toUpperCase()||'C']:null;
export function connect(host,key,cfg,cb,clips,{who=null,crew=null,build=0,wait:lim=150000}={}){
 let peer=null,state='find',closed=false,n=0,last=0,to,acc=0,sent=0,ready=false,other=false,seenAt=0;const wait=new Map();let next=0;
 hk={onStatus:(s,x)=>{if(closed)return;if(s==='idle')fail('idle');else if(!peer)cb.status(x?.online)},holding:()=>!closed&&['load','play'].includes(state),
  onRoom({members}){if(closed)return;if(peer){if(state!=='end'&&!members.some(p=>p.id===peer))fail('left');return}const o=members.find(p=>!p.me&&p.card?.hw&&p.card.host===!host);if(!o)return;if(o.card.hw!==build){fail('old');return}const c=host?cfg:o.card.cfg;if(!c||!Number.isInteger(c.seed)||!['winter','desert','summer','autumn','hood'].includes(c.biome))return;const foe=CARD(o.card.who),fc=CREW(o.card.crew),mc=CREW(crew);peer=o.id;state='load';clearTimeout(to);to=setTimeout(()=>fail('slow'),45000);net.hold(24000);cb.prepare({foe,crews:c.biome==='hood'?(host?[mc,fc]:[fc,mc]):null,seed:c.seed,biome:c.biome,light:['day','dusk','night','storm'].includes(c.light)?c.light:'day',size:['s','m','l','x'].includes(c.size)?c.size:'m',rules:['war','raid','base','front'].includes(c.rules)?c.rules:'war',nat:c.biome==='hood'?['cr0','cr1','cop']:c.nat?.[0]==='ru'?['ru','ua']:['ua','ru']})},
  onMessage(type,d,from){if(closed||from!==peer)return;if(type==='ready'){other=true;go();return}
   if(host){if(type==='cmd'&&state==='play'&&okCmd(d))cb.command(d);if(type==='need'&&Number.isInteger(d))sent=Math.max(0,Math.min(sent,d));return}
   if(type==='mut'&&Array.isArray(d)&&Array.isArray(d[1])){d[1].forEach((m,i)=>{if(d[0]+i>=next&&Array.isArray(m))wait.set(d[0]+i,m)});const l=[];while(wait.has(next)){l.push(wait.get(next));wait.delete(next);next++}if(l.length)cb.muts(l)}
   if(type==='st'&&Array.isArray(d)&&(d[0]>last||d[8]!==null&&state==='play')){last=d[0];seenAt=performance.now();if(state==='load'&&ready){clearTimeout(to);state='play';cb.start()}if(state==='play')cb.snapshot(d);if(d[8]!==null)state='end'}}};
 const net=room||=createRoom({onStatus:(...a)=>hk.onStatus(...a),onRoom:r=>hk.onRoom(r),onMessage:(...a)=>hk.onMessage(...a),holding:()=>hk.holding()});
 const send=(t,d,sure=true)=>net.send(t,d,{to:peer,reliable:sure});
 function go(){if(host&&ready&&other&&state==='load'){clearTimeout(to);state='play';cb.start()}}
 function leave(){clearTimeout(to);closed=true;net.leave(true)}function fail(why){if(!closed){leave();cb.failed(why)}}
 net.setCard({hw:build,host,cfg:host?cfg:null,who,crew});to=setTimeout(()=>fail('none'),lim);net.join('hood-or-war-1-'+key);
 return{host,leave,loaded(){ready=true;net.ready();net.setInfo('game','hw'+key);send('ready',1);go()},command(c){send('cmd',c)},
  tick(g,dt,evs){if(closed||state!=='play'||!host)return;this.q=(this.q||[]).concat(evs);acc+=dt;if(g.total>sent){const l=g.hist.slice(sent,sent+40);send('mut',[sent,l]);sent+=l.length}if(acc>.17||g.result!==null){acc=0;send('st',encode(g,clips,this.q),g.result!==null);this.q=[];if(g.result!==null)state='end'}},
  check(){if(!host&&state==='play'&&wait.size&&performance.now()-(this.nt||0)>1800){this.nt=performance.now();send('need',next)}return state==='play'&&!host&&performance.now()-seenAt>2600}}}
