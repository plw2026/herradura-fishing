/* Kike World progression v1. Additive, device-local, no legacy save writes. */
(function (g) {
  'use strict';
  if (g.KWProgress) return;
  const KEY='kw.progress.v1:', defs=new Map(), themes=[
    {id:'jungle',name:['Jungle Weekend','Fin de semana selvático'],color:0x2ac890},
    {id:'ocean',name:['Ocean Weekend','Fin de semana marino'],color:0x22b7ec},
    {id:'sunset',name:['Sunset Weekend','Fin de semana dorado'],color:0xf69138},
    {id:'stars',name:['Star Weekend','Fin de semana estelar'],color:0x9d7bea}
  ];
  const cap=(n,a,b)=>Math.max(a,Math.min(b,Math.floor(Number(n)||0)));
  const price=l=>l<4?[100,150,250,400][l]:Math.round(400*1.5**(l-3));
  function weekend(date=new Date()){
    const d=new Date(date.getTime()-6*3600000), day=d.getUTCDay();
    const midnight=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());
    const week=Math.floor((midnight-Date.UTC(2026,0,3))/604800000);
    const t=themes[((week%4)+4)%4];
    return {...t,active:day===6||day===0,week};
  }
  function key(profile,game){
    if(typeof profile!=='string'||!profile.trim()) throw new Error('Existing player profile ID required');
    if(game==='camila')throw new Error('Camila has no wallet');
    return KEY+(game==='ww3'?'war:':'kids:')+encodeURIComponent(profile);
  }
  function read(profile,game){
    const k=key(profile,game); let raw=null;
    try { raw=g.localStorage.getItem(k); } catch(e){throw new Error('Storage unavailable');}
    if(!raw)return {v:1,balance:0,games:{}};
    const x=JSON.parse(raw);
    if(x?.v!==1 || !Number.isSafeInteger(x.balance) || x.balance<0 || !x.games) throw new Error('Invalid progression save; not overwritten');
    return x;
  }
  function write(profile,game,x){g.localStorage.setItem(key(profile,game),JSON.stringify(x));}
  const record=(x,game)=>x.games[game] ||= {levels:{},rounds:0,receipts:{},events:{},looks:[],collect:{},last:null};
  function register(game, tracks){if(!Array.isArray(tracks)||tracks.length!==3||tracks.some(t=>!t.id||!t.unlocks?.length))throw new Error('Three unlock tracks required');defs.set(game,tracks);}
  function status(profile,game){
    const x=read(profile,game),r=record(x,game),tracks=(defs.get(game)||[]).map(t=>{
      const level=cap(r.levels[t.id],0,t.unlocks.length), unlock=t.unlocks[level];
      return {id:t.id,name:t.name,level,unlock,cost:unlock?price(level):null,affordable:!!unlock&&x.balance>=price(level)};
    });
    const next=tracks.filter(t=>t.unlock).sort((a,b)=>a.cost-b.cost)[0]||null;
    return {balance:x.balance,tracks,next,rounds:r.rounds,looks:r.looks.slice(),collect:{...r.collect},last:r.last,event:weekend()};
  }
  function finish(profile,game,{id,won=false,pickups=0,complete=true,collect=[],date=new Date()}={}){
    if(!id||!complete)return null;
    const x=read(profile,game),r=record(x,game),receipt='r:'+String(id);
    if(r.receipts[receipt])return r.receipts[receipt];
    const event=weekend(date),base=200,win=won?100:0,bonus=cap(pickups,0,20)*5,earned=(base+win+bonus)*(event.active?2:1);
    let look=null;
    if(event.active){
      const k=String(event.week), n=r.events[k]=(r.events[k]||0)+1;
      if(n>=3&&!r.looks.includes(event.id)){r.looks.push(event.id);look=event.id;}
      for(const old of Object.keys(r.events))if(Number(old)<event.week-8)delete r.events[old];
    }
    for(const item of collect)if(typeof item==='string'&&item.length<=80)r.collect[item]=(r.collect[item]||0)+1;
    x.balance+=earned;r.rounds++;
    const result={id:String(id),base,win,bonus,earned,multiplier:event.active?2:1,look,balance:x.balance};
    r.receipts[receipt]=result;r.last=result;
    // Stable IDs prevent ordinary repeated result/render events from paying twice.
    const ids=Object.keys(r.receipts);for(const old of ids.slice(0,Math.max(0,ids.length-256)))delete r.receipts[old];
    write(profile,game,x);return result;
  }
  function buy(profile,game,track){
    const x=read(profile,game),r=record(x,game),t=(defs.get(game)||[]).find(t=>t.id===track);
    if(!t)return null;
    const level=cap(r.levels[track],0,t.unlocks.length),unlock=t.unlocks[level],cost=price(level);
    if(!unlock||x.balance<cost)return null;
    x.balance-=cost;r.levels[track]=level+1;write(profile,game,x);
    return {track,level:level+1,cost,unlock,balance:x.balance};
  }
  function power(profile,game,solo){return Object.fromEntries(status(profile,game).tracks.map(t=>[t.id,solo===true?t.level:0]));}
  g.KWProgress=Object.freeze({register,status,finish,buy,power,weekend,price,themes});
})(globalThis);
