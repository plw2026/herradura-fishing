// A desert town: rows of flats, walled houses, a market, ruins of old yards and palms between them.
import {W,H,hyp,ix} from './world.js?v=p36';
const PI=Math.PI;
/* which surfaces each house may wear (numbers of the desert wall sheet) */
export const WALLS={tower:[0,1,0,3,1],block:[1,0,2,3],apt:[0,1,3,1],shop:[2,7,4,3],villa:[14,2,3,7,12,4,3],hut:[14,12,4,5,7,2]};
export function quarters(w,r,put,ring,onRoad){const P=w.points,S=w.cfg.size||'s',big=S!=='s',M=P.length===3?1:P.length===7?3:2,set=w.set=[],j=k=>(r()-.5)*k,FL=['tower','block','tower','apt','block'],f2=v=>+v.toFixed(1);
 const free=(x,z,m)=>x>36&&z>6&&x<W-36&&z<H-6&&!w.blds.some(b=>x>b.x-m&&x<b.x+b.a+m&&z>b.z-m&&z<b.z+b.b+m)&&!onRoad(x,z,3.4)&&!P.some(p=>hyp(p.x-x,p.z-z)<6);
 const flats=(p,l,k)=>{for(const [a,b,t] of l)if(r()<k)for(let q=0;q<5;q++)if(put(FL[r()*FL.length|0],p.x+a+j(4+q*4),p.z+b+j(3+q*3),q>2?r()<.5:!!t))break};
 /* what is left of a yard: broken walls you can fight from */
 const ruin=(x,z)=>{const a=2+(r()*3|0),b=2+(r()*2|0);if(!free(x+a*1.5,z+b*1.5,3))return;for(let i=0;i<a;i++)for(const s of [0,1])if(r()<.72)set.push([0,'wall',f2(x+i*3+1.5),f2(z+s*b*3),0]);for(let i=0;i<b;i++)for(const s of [0,1])if(r()<.66)set.push([0,'wall',f2(x+s*a*3),f2(z+i*3+1.5),+(PI/2).toFixed(2)]);if(r()<.6)set.push([0,'crate',f2(x+a*1.5),f2(z+b*1.5),f2(r()*3)])};
 const market=(x,z,n,rot)=>{for(let i=0;i<n;i++)for(const s of [0,1])if(r()<.86){const u=(i-n/2)*4.1+j(.5),v=(s-.5)*6.2+j(.4),X=f2(x+(rot?v:u)),Z=f2(z+(rot?u:v));if(free(X,Z,1.6))set.push([0,'stall',X,Z,rot?+(PI/2).toFixed(2):0])}};
 const water=(x,z)=>{for(let q=0;q<26;q++){const a=r()*6.28,d=6+q*.9,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(!free(u,v,4.2))continue;w.round.push(['water',f2(u),f2(v),2.2]);for(let a=-2.2;a<=2.2;a+=.5)for(let b=-2.2;b<=2.2;b+=.5)if(a*a+b*b<4.8){const q=ix(u+a,v+b);w.block[q]=1}return}};
 for(const [i,p] of P.entries()){const c=i===M;
  if(!big){if(c){flats(p,[[-31,-18],[25,-20],[-27,17],[30,18],[-3,-27]],.92);ring(p.x,p.z,12,18,['villa','shop','hut','villa','shop']);market(p.x-11,p.z-9,3,0)}else{flats(p,[[-24,6],[25,-3]],.6);ring(p.x,p.z,5,12,['hut','villa','villa'])}ruin(p.x+(c?12:-16),p.z+(c?9:-6));continue}
  if(c){flats(p,[[-37,-20],[-14,-27],[11,-28],[35,-21],[-36,22],[-12,28],[13,27],[37,21],[-55,1,1],[56,-2,1]],1);if(S!=='m')flats(p,[[-34,-40],[-8,-45],[22,-44],[-30,42],[2,46],[30,41]],.85);
   ring(p.x,p.z,S==='m'?12:17,24,['shop','villa','villa','shop','hut']);ring(p.x,p.z,8,46,['villa','hut']);market(p.x+(r()<.5?-1:1)*13,p.z+9*(r()<.5?-1:1),4,0);market(p.x+j(20),p.z-17,3,1);water(p.x+20,p.z+12)}
  else{const s=r()<.5?1:-1;flats(p,[[-22*s,-15],[1,-21],[23*s,15],[-3,22]],S==='m'?.7:.8);ring(p.x,p.z,8,17,['villa','hut','shop','villa']);if(r()<.6)market(p.x+j(18),p.z+10*s,3,r()<.5);if(r()<.5)water(p.x,p.z)}
  for(let k=0;k<(c?4:2);k++)ruin(p.x+j(c?70:44),p.z+j(c?56:36))}
 // loose houses and old yards out in the sand
 const n=S==='x'?20:S==='l'?12:S==='m'?7:3;for(let i=0;i<n;i++){const x=42+r()*(W-84),z=14+r()*(H-28);ring(x,z,1+(r()*3|0),9,['hut','villa','hut']);if(r()<.6)ruin(x+j(24),z+j(20))}}
