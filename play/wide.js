// The shared side of the game: who is here, one map for everybody, one list of names. Small messages over public relays; every phone keeps a copy and heals what is missing.
import {clean} from './career.js?v=p14';
import {CREWS} from './hood.js?v=p14';
const Q=new URLSearchParams(location.search),NS='hoodorwar/'+(Q.get('ns')||'').replace(/[^a-z0-9]/gi,'').slice(0,12)+(Q.get('ns')?'':'v1')+'/',HOSTS=()=>window.KW_BROKERS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const enc=s=>new TextEncoder().encode(s),dec=b=>new TextDecoder().decode(b),id=(n=10)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>'abcdefghijkmnpqrstuvwxyz23456789'[v&31]).join('');
/* ---- a very small MQTT client that can leave a message pinned ---- */
class Line{
 constructor(url,subs,on,up){Object.assign(this,{url,subs,on,up,ok:false,dead:false,gap:600,buf:new Uint8Array(0),n:0});this.open();this.iv=setInterval(()=>{if(this.ok)this.send(0xC0,[]);if(this.ws&&Date.now()-this.at>40000)this.drop()},12000)}
 str(s){const e=enc(s);return[e.length>>8,e.length&255,...e]}
 send(h,b){let n=b.length;const l=[];do{let d=n%128;n=n/128|0;if(n)d|=128;l.push(d)}while(n);const o=new Uint8Array(1+l.length+b.length);o[0]=h;o.set(l,1);o.set(b,1+l.length);try{if(this.ws?.readyState===1)this.ws.send(o)}catch{}}
 open(){if(this.dead)return;let ws;this.at=Date.now();try{ws=this.ws=new WebSocket(this.url,'mqtt')}catch{this.again();return}ws.binaryType='arraybuffer';this.buf=new Uint8Array(0);ws.onopen=()=>this.send(0x10,[...this.str('MQTT'),4,2,0,40,...this.str('hw'+id(14))]);ws.onmessage=e=>{if(this.ws===ws){this.at=Date.now();this.feed(new Uint8Array(e.data))}};ws.onclose=ws.onerror=()=>{if(this.ws!==ws)return;this.ws=null;this.ok=false;this.up();this.again()}}
 again(){if(this.dead)return;clearTimeout(this.rt);this.rt=setTimeout(()=>this.open(),this.gap);this.gap=Math.min(15000,this.gap*1.8)}
 drop(){const ws=this.ws;this.ws=null;this.ok=false;if(ws){ws.onclose=ws.onerror=ws.onmessage=null;try{ws.close()}catch{}}this.again()}
 feed(a){const b=new Uint8Array(this.buf.length+a.length);b.set(this.buf);b.set(a,this.buf.length);this.buf=b;for(;;){const q=this.buf;if(q.length<2)return;let m=1,len=0,i=1,d;do{if(i>=q.length)return;d=q[i++];len+=(d&127)*m;m*=128}while(d&128);if(q.length<i+len)return;const t=q[0]>>4,y=q.subarray(i,i+len),qos=q[0]>>1&3;this.buf=q.slice(i+len);
  if(t===2){if(y[1]){this.drop();return}this.ok=true;this.gap=600;this.n=this.n%6e4+1;this.send(0x82,[this.n>>8,this.n&255,...this.subs().flatMap(s=>[...this.str(s),0])]);this.up()}
  else if(t===3){const n=y[0]<<8|y[1];try{this.on(dec(y.subarray(2,2+n)),dec(y.subarray(2+n+(qos?2:0))))}catch{}}}}
 more(l){if(this.ok){this.n=this.n%6e4+1;this.send(0x82,[this.n>>8,this.n&255,...l.flatMap(s=>[...this.str(s),0])])}}
 pub(t,s,pin){this.send(pin?0x31:0x30,[...this.str(t),...enc(s)])}
 end(){this.dead=true;clearInterval(this.iv);clearTimeout(this.rt);try{this.ws?.close()}catch{}this.ws=null;this.ok=false}}
/* ---- time: a new map every Monday, the same moment for everybody ---- */
export const week=(t=Date.now())=>Math.floor((t/864e5+3)/7),left=()=>((week()+1)*7-3)*864e5-Date.now(),seedOf=(army,w=week())=>4000+w*2+(army==='hood'?1:0);
const N=24,num=(v,a,b,d=a)=>Number.isFinite(+v)?Math.max(a,Math.min(b,Math.round(+v))):d,col=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#ff8a2b',txt=(s,n)=>clean(String(s||'').replace(/[^\p{L}\p{N} ._'-]/gu,''),n);
const K='gz.wide.',rd=k=>{try{return JSON.parse(localStorage.getItem(K+k))||null}catch{return null}},wr=(k,v)=>{try{localStorage.setItem(K+k,JSON.stringify(v))}catch{}};
/* one battle a day, the same for everybody */
export const day=(t=Date.now())=>Math.floor(t/864e5);
export const crewOf=c=>Array.isArray(c)?[(CREWS.find(k=>k[0]===c[0])?c[0]:txt(c[0],22))||'Crew',col(c[1]),(txt(c[2],2)||'C').toUpperCase()]:null;
/* a piece of land as it travels: who took it, for whom, how strong, when */
const land=r=>{if(!r||typeof r!=='object')return null;const t=+r.t;if(!(t>16e11)||t>Date.now()+9e4||!r.o)return null;return{o:String(r.o).slice(0,24),n:txt(r.n,16)||'?',c:r.c?crewOf(r.c):null,f:r.f==='ru'?'ru':'ua',d:num(r.d,1,6),t,g:Math.min(t,+r.g||t),p:num(r.p,0,1e6)}};
const person=r=>{if(!r||!r.i)return null;return{i:String(r.i).slice(0,24),n:txt(r.n,16)||'?',war:num(r.war,0,1e6),hood:num(r.hood,0,1e6),l:num(r.l,0,99),t:Math.min(Date.now(),+r.t||0)}};
export class Wide{
 constructor(me,on){this.me=me;this.on=on;this.cells={hood:{},war:{}};this.past={hood:{},war:{}};this.dy=day();this.job={hood:new Map(),war:new Map()};this.folk=new Map();this.here=new Map();this.lines=[];this.w=week();this.busy=0;this.sess=id(8);this.seen=new Set();this.seek=null;
  for(const a of ['hood','war']){const o=rd(a);if(o?.w===this.w)for(const [i,r] of Object.entries(o.c||{})){const q=land(r);if(q&&+i<N)this.cells[a][i]=q}}}
 subs(){return[NS+'t/hood/'+this.w+'/+',NS+'t/war/'+this.w+'/+',NS+'t/hood/'+(this.w-1)+'/+',NS+'t/war/'+(this.w-1)+'/+',NS+'p/+',NS+'d/hood/'+this.dy+'/+',NS+'d/war/'+this.dy+'/+',NS+'on',NS+'q/+',NS+'i/'+this.me().i]}
 open(){if(this.lines.length)return;this.lines=HOSTS().map(u=>new Line(u,()=>this.subs(),(t,s)=>this.take(t,s),()=>{this.on('line');if(this.ok){this.hi();clearTimeout(this.ht);this.ht=setTimeout(()=>this.heal(),3500)}}));this.iv=setInterval(()=>this.tick(),1200);this.at=0;this.t0=Date.now();setTimeout(()=>{if(!this.ok)this.on('line')},14500)}
 get ok(){return this.lines.some(l=>l.ok)}
 close(){this.stop();clearInterval(this.iv);clearTimeout(this.ht);if(this.ok)this.pub('on',{i:this.me().i,z:1});const l=this.lines;this.lines=[];setTimeout(()=>l.forEach(q=>q.end()),200)}
 pub(t,o,pin){const s=JSON.stringify(o);for(const l of this.lines)l.pub(NS+t,s,pin)}
 hi(){this.at=Date.now();const m=this.me();if(m)this.pub('on',{i:m.i,n:m.n,b:this.busy?1:0,s:this.sess})}
 tick(){const t=Date.now();if(day()!==this.dy){this.dy=day();this.job={hood:new Map(),war:new Map()};for(const l of this.lines)l.more(this.subs().filter(s=>s.includes('/d/')));this.on('job')}if(week()!==this.w){this.w=week();this.past=this.cells;this.cells={hood:{},war:{}};for(const l of this.lines)l.more(this.subs());this.on('land')}
  if(t-this.at>7000)this.hi();let c=false;for(const [k,p] of this.here)if(t-p.t>20000){this.here.delete(k);c=true}if(c)this.on('here');if(this.seek)this.pub('q/'+this.seek.a,{i:this.seek.id,v:this.seek.v,n:this.me().n})}
 free(i){const p=this.here.get(i);return!!p&&!p.b&&Date.now()-p.t<16000}
 take(topic,s){if(s.length>1500||!topic.startsWith(NS))return;const p=topic.slice(NS.length).split('/');let o;try{o=JSON.parse(s)}catch{return}if(!o||typeof o!=='object')return;
  if(p[0]==='t'&&(p[1]==='hood'||p[1]==='war')){const i=+p[3],w=+p[2];if(!(i>=0&&i<N))return;const r=land(o);if(!r)return;const L=w===this.w?this.cells[p[1]]:w===this.w-1?this.past[p[1]]:null;if(!L)return;const q=L[i];r.up=1;if(q&&q.t>r.t){if(w===this.w&&Date.now()-(this['r'+p[1]+i]||0)>9000){this['r'+p[1]+i]=Date.now();this.pub('t/'+p[1]+'/'+w+'/'+i,q,true)}return}if(q&&q.t===r.t){q.up=1;if(q.d===r.d)return}L[i]=r;if(w===this.w){this.store(p[1]);this.on('land',{a:p[1],i,r,was:q})}}
  else if(p[0]==='p'){const r=person(o);if(!r||r.i!==p[1])return;const q=this.folk.get(r.i);if(q&&q.t>=r.t)return;if(this.folk.size>400&&!q)return;this.folk.set(r.i,r);clearTimeout(this.ft);this.ft=setTimeout(()=>this.on('folk'),250)}
  else if(p[0]==='d'&&this.job[p[1]]&&+p[2]===this.dy){const M=this.job[p[1]],k=String(p[3]).slice(0,24),v=num(o.v,0,9999,0),q=M.get(k);if(!k||q&&q.v>=v||M.size>300&&!q)return;M.set(k,{i:k,n:txt(o.n,16)||'?',v});clearTimeout(this.jt);this.jt=setTimeout(()=>this.on('job'),250)}
  else if(p[0]==='on'){if(!o.i)return;const k=String(o.i).slice(0,24);if(o.z){this.here.delete(k);this.on('here');return}const n=!this.here.has(k);if(this.here.size>300&&n)return;this.here.set(k,{n:txt(o.n,16)||'?',b:o.b?1:0,t:Date.now()});if(n)this.on('here')}
  else if(p[0]==='q'&&this.seek&&p[1]===this.seek.a){const S=this.seek;if(o.i===S.id)return;if(o.b===S.id&&o.k){if(o.v!==S.v)return;this.seek=null;S.found(false,String(o.k).replace(/\D/g,'').slice(0,9));return}if(o.v===S.v&&o.i&&!o.b&&S.id<o.i&&!S.hold){S.hold=1;const key=String(1e8+crypto.getRandomValues(new Uint32Array(1))[0]%9e8);for(let k=0;k<3;k++)setTimeout(()=>this.pub('q/'+S.a,{i:S.id,v:S.v,b:o.i,k:key}),k*500);this.seek=null;S.found(true,key)}}
  else if(p[0]==='i'){if(!o.m||this.seen.has(o.m))return;this.seen.add(o.m);if(Math.abs(Date.now()-(+o.t||0))<6e4)this.on('note',{...o,n:txt(o.n,16)||'?',from:String(o.from||'').slice(0,24)})}}
 store(a){clearTimeout(this['s'+a]);this['s'+a]=setTimeout(()=>wr(a,{w:this.w,c:this.cells[a]}),400)}
 /* what I remember and the relay forgot goes back up */
 heal(){for(const a of ['hood','war'])for(const [i,r] of Object.entries(this.cells[a]))if(!r.up)this.pub('t/'+a+'/'+this.w+'/'+i,r,true);this.post()}
 set(a,i,r){r=land({...r,t:Date.now()});if(!r)return;this.cells[a][i]=r;this.store(a);this.pub('t/'+a+'/'+this.w+'/'+i,r,true);this.on('land',{a,i,r})}
 post(){const m=this.me();if(!m)return;const l=['hood','war'].reduce((n,a)=>n+Object.values(this.cells[a]).filter(r=>r.o===m.i).length,0),r={i:m.i,n:m.n,war:m.war,hood:m.hood,l,t:Date.now()};this.folk.set(m.i,r);this.pub('p/'+m.i,r,true)}
 score(a,v){const m=this.me(),q=this.job[a].get(m.i);if(q&&q.v>=v)return;this.job[a].set(m.i,{i:m.i,n:m.n,v});this.pub('d/'+a+'/'+this.dy+'/'+m.i,{n:m.n,v},true)}
 tell(to,o){const m={...o,m:id(),t:Date.now(),from:this.me().i,n:this.me().n};this.pub('i/'+to,m);setTimeout(()=>this.pub('i/'+to,m),700)}
 look(a,v,found){this.seek={a,v,found,id:id(12)}}
 stop(){this.seek=null}
 ranking(){return[...this.folk.values()].sort((a,b)=>b.war+b.hood-a.war-a.hood).slice(0,100)}
 champ(a){const n={};for(const r of Object.values(this.past[a]))n[r.o]={n:r.n,k:(n[r.o]?.k||0)+1};return Object.values(n).sort((x,y)=>y.k-x.k)[0]||null}}
