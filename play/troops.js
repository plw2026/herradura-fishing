// Real people for the game: bodies, faces and clothes from the Microsoft Rocketbox library (MIT licence, see troops-licence.txt),
// fitted to our own skeleton. Each point follows two bones, so shoulders, hips and knees bend like cloth and not like a doll.
import {T} from './models.js?v=p80';
export function unpackPeople(meta,buf){const n=meta.nv;let o=0;const a=new Int16Array(buf,o,n*6);o+=n*12;const uv=new Uint16Array(buf,o,n*2);o+=n*4;const ix=new Uint16Array(buf,o,meta.ni);o+=meta.ni*2;const b=new Int8Array(buf,o,n*6);return{meta,a,uv,ix,b}}
/* body K at detail lod (0 near, 1 far), wearing what "gear" keeps: rifle, packs and the coloured bands */
export function wear(P,K,lod,gear,keep,grow=1){const [v0,nv,i0,ni]=P.meta.m[K].slice(lod*4,lod*4+4);
 const hat=keep===KEEPHOOD||keep===KEEPREB;const g=gear.attributes,GI=gear.index,map=new Map(),gi=[],use=[];for(let t=0;t<GI.count;t+=3){const q=[GI.getX(t),GI.getX(t+1),GI.getX(t+2)];if(q.every(i=>keep(g.rb.getY(i),g.rb.getX(i),g.position.getX(i),g.position.getY(i),g.position.getZ(i))))for(const i of q){let k=map.get(i);if(k===undefined){k=use.length;map.set(i,k);use.push(i)}gi.push(k+nv)}}
 const N=nv+use.length,p=new Float32Array(N*3),m=new Float32Array(N*3),u=new Float32Array(N*2),rb=new Float32Array(N*2),p2=new Float32Array(N*4),I=new (N>65535?Uint32Array:Uint16Array)(ni+gi.length);
 for(let i=0;i<nv;i++){const s=(v0+i)*6;for(let k=0;k<3;k++){p[i*3+k]=P.a[s+k]/8192;p2[i*4+k]=P.a[s+3+k]/8192;m[i*3+k]=P.b[s+k]/127}u[i*2]=P.uv[(v0+i)*2]/65535;u[i*2+1]=P.uv[(v0+i)*2+1]/65535;rb[i*2]=10;rb[i*2+1]=P.b[s+3];p2[i*4+3]=P.b[s+4]+Math.min(.98,(P.b[s+5]+125)/250)}
 use.forEach((i,k)=>{k+=nv;const b=g.rb.getY(i),r=g.rb.getX(i),w=r===6&&b!==16&&b!==2?grow:1;const RB=keep===KEEPREB,H=hat&&b===3?(RB?1.02:1.03):1,C=hat&&b===3?g.position.getY(i)-.13:0;p[k*3]=g.position.getX(i)*w*H;p[k*3+1]=H!==1?(RB?.162:.172)+C*(C>0?(RB?1.02:.92):1):g.position.getY(i);p[k*3+2]=g.position.getZ(i)*w*H+(H!==1?RB?.026:.034:0);m[k*3]=g.normal.getX(i);m[k*3+1]=g.normal.getY(i);m[k*3+2]=g.normal.getZ(i);rb[k*2]=r;rb[k*2+1]=b});
 I.set(P.ix.subarray(i0,i0+ni));I.set(gi,ni);
 const o=new T.BufferGeometry();o.setAttribute('position',new T.BufferAttribute(p,3));o.setAttribute('normal',new T.BufferAttribute(m,3));o.setAttribute('uv',new T.BufferAttribute(u,2));o.setAttribute('rb',new T.BufferAttribute(rb,2));o.setAttribute('p2',new T.BufferAttribute(p2,4));o.setIndex(new T.BufferAttribute(I,1));return o}
export const KEEPWAR=(b,r,x,y,z)=>b===16||r===6&&(b===4||b===7)||b===2&&z<-.165;
/* in the street: the weapon, the hat and what hangs on the back */
export const KEEPHOOD=(b,r,x,y,z)=>b===16||b===3&&(r===5||r===6)||(b===2||b===0)&&(r===6||r===9)&&(z<-.15||Math.abs(x)>.19);
export const KEEPBARE=(b,r,x,y,z)=>b!==3&&KEEPHOOD(b,r,x,y,z);
/* rebels: their own clothes under a chest rig, a rifle, a cap or a wool hat, a scarf and the orange bands */
export const KEEPREB=(b,r,x,y,z)=>b===16||r===6&&(b===4||b===7)||b===2&&(r===7||r===9||r===3)&&(z>.105||z<-.125)||b===3&&(r===5||r===7&&y<.05);
