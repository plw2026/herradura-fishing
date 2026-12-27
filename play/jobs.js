// On the big maps every place is worth taking for a reason of its own: one builds armour, one sees everything, one shells them, one sends men.
import {W,H,hyp,clamp,freeNear} from './world.js?v=p77';
import {addSquad,addVeh,support,capOf,menOf} from './sim.js?v=p77';
import {banner} from './msnui.js?v=p77';
const R=Math.random,pick=a=>a[R()*a.length|0];
/* name, what it gives, seconds between gifts */
export const JOBS={
 fac:[['Factory','Fábrica'],['a new vehicle every 2 minutes','un vehículo nuevo cada 2 minutos'],115],
 bar:[['Barracks','Cuartel'],['a new team every minute','un equipo nuevo cada minuto'],70],
 rad:[['Radio tower','Torre de radio'],['you see every enemy again and again','ves a todos los enemigos una y otra vez'],42],
 gun:[['Artillery','Artillería'],['it shells them for you','les tira por ti'],40],
 med:[['Hospital','Hospital'],['your men heal by themselves','tus hombres se curan solos'],0],
 dep:[['Supplies','Suministros'],['more supplies all the time','más suministros todo el tiempo'],0],
 air:[['Drone base','Base de drones'],['free drone attacks','ataques de dron gratis'],36],
 cash:[['Money house','Casa del dinero'],['double money','doble dinero'],0],
 crib:[['The crib','La guarida'],['a new guy every minute','un compa nuevo cada minuto'],65],
 look:[['Lookout','Mirador'],['you see all of them again and again','los ves a todos una y otra vez'],38],
 clin:[['Clinic','Clínica'],['your guys heal by themselves','tu gente se cura sola'],0]};
export const jobOf=(g,i)=>!g.md&&g.w.jobs?.[i]&&JOBS[g.w.jobs[i]]||null;
/* a strike that costs nothing */
function gift(g,s,k,x,z){const c=g.cash[s],d=g.cd[s][k],u=g.used[s];g.cash[s]=999;g.cd[s][k]=0;const ok=support(g,s,k,x,z);g.cash[s]=c;g.cd[s][k]=d||0;g.used[s]=u;return ok}
const foes=(g,s,p,r)=>g.men.filter(m=>m.s!==s&&m.st==='ok'&&m.seen>0&&hyp(m.x-p.x,m.z-p.z)<r);
export function jobTick(g,dt){const J=g.w.jobs;if(!J||g.md||g.result!==null)return;const T=g.jb||=J.map(()=>[-1,0]);
 J.forEach((k,i)=>{const o=g.pts[i],s=o.own,t=T[i],p=g.w.points[i],D=JOBS[k][2];if(t[0]!==s){if(s===0&&t.ok&&g.mode!=='online'&&!g.coop)banner(['Place taken','Lugar tomado'],JOBS[k][0],["Now it gives you "+JOBS[k][1][0]+'.','Ahora te da '+JOBS[k][1][1]+'.'],3600);t.ok=1;t[0]=s;t[1]=D*.35}if(s<0||s>1||o.fight)return;
  if(k==='dep'){g.cash[s]=Math.min(400,g.cash[s]+dt*.3);return}if(k==='cash'){g.cash[s]=Math.min(400,g.cash[s]+dt*.09);return}
  if(k==='med'||k==='clin'){for(const m of g.men)if(m.s===s&&m.st==='ok'&&m.hp<100){const q=g.sq.find(q=>q.id===m.q);if(q&&q.ctc<=0)m.hp=Math.min(100,m.hp+dt*(hyp(m.x-p.x,m.z-p.z)<26?5:1.1))}return}
  t[1]+=dt;if(t[1]<D)return;const d=s?-1:1,done=()=>{t[1]=0;g.ev.push({k:'job',s,i,j:k,x:p.x,z:p.z})},wait=n=>t[1]=D-n,n=g.men.filter(m=>m.s===s&&m.st!=='dead').length;
  if(k==='rad'||k==='look'){g.intel[s]=Math.max(g.intel[s]||0,g.t+8);return done()}
  if(k==='bar'||k==='crib'){if(n>capOf(g)-4)return wait(12);const q=freeNear(g.w,clamp(p.x-d*7,4,W-4),clamp(p.z+(R()-.5)*8,4,H-4));t.n=(t.n||0)+1;addSquad(g,s,k==='crib'?pick(['hsh','hsg','hak','hmo']):['rifle','mg','at','inf'][t.n%4],q.x,q.z);return done()}
  if(k==='fac'){const v=g.veh.filter(v=>v.s===s&&!['truck','sup','cop','ride'].includes(v.kind));if(v.length>(W>420?5:3))return wait(20);const reb=g.cfg.nat?.[s]==='reb',q=freeNear(g.w,clamp(p.x-d*8,6,W-6),clamp(p.z+4,6,H-6),true);t.n=(t.n||0)+1;addVeh(g,s,reb?'tech':['ifv','tank','ifv','aa'][t.n%4],q.x,q.z);return done()}
  if(k==='gun'||k==='air'){const l=foes(g,s,p,k==='gun'?190:230).filter(m=>!g.men.some(a=>a.s===s&&a.st==='ok'&&hyp(a.x-m.x,a.z-m.z)<13));let b=null;for(const m of l){const c=l.filter(o=>hyp(o.x-m.x,o.z-m.z)<9).length+R();if(!b||c>b[0])b=[c,m]}if(!b||!gift(g,s,k==='gun'?'arty':'drone',b[1].x,b[1].z))return wait(5);return done()}})}
