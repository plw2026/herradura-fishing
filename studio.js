'use strict';
(()=>{
const $=id=>document.getElementById(id),show=(id,t,bad=false)=>{$(id).textContent=t;$(id).classList.toggle('warning',bad)};
if(window.top!==window.self){document.body.replaceChildren();return}
const root='https://api.github.com/repos/plw2026/herradura-fishing',branch='music-library';
const clean=s=>s.normalize('NFC').replace(/[\x00-\x1f\x7f]/g,' ').replace(/[\\/:*?"<>|#%]/g,' ').replace(/\s+/g,' ').replace(/^[. ]+|[. ]+$/g,'');
const titleSet=new Set(tripTitles.map(clean)),origIds=new Set(originals.map(x=>x.id)),videoRE=/^[a-zA-Z0-9_-]{11}$/;
const parseName=file=>{
 const m=file.normalize('NFC').match(/^(.*?)\s+\[([\w-]{11})\]\.mp3$/i);
 const id=m?.[2]||file.match(/^([\w-]{11})\.mp3$/i)?.[1];
 if(!id)return null;
 const title=m?m[1]:id;
 return {id,title,file:clean(title)+' ['+id+'].mp3'};
};
function list(id,lines){
 const frag=document.createDocumentFragment();
 for(const txt of lines){const li=document.createElement('li');li.textContent=txt;frag.append(li)}
 $(id).replaceChildren(frag);
}
let token='',folder=null,files=new Map(),sent=new Map(),failed=new Map(),publishing=false,scanning=false,running=false,abortAfter=false,paired='',extra=new Set(),snapshot=null;
let native=false,handling=false,previousFolder=null;
const linked=()=>!!token||native;
const chosen=t=>(includeOriginal&&t.batch)||extra.has(t.id);
let includeOriginal=false;
function rememberFolder(next){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('herradura-studio',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('access');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result;
   const txn=db.transaction('access',next?'readwrite':'readonly'),s=txn.objectStore('access');
   const op=next?s.put(next,'songs'):s.get('songs');
   txn.oncomplete=()=>{db.close();resolve(op.result)};
   txn.onabort=()=>{db.close();reject(txn.error)};
  };
 });
}
async function restore(){
 if(!window.showDirectoryPicker){show('folderStatus','Open Music Studio in Chrome on your Mac for publishing. Use Music here to play and save songs.');return}
 try{
  previousFolder=await rememberFolder();
  if(!previousFolder||folder)return;
  if(await previousFolder.queryPermission({mode:'readwrite'})==='granted'){
   if(folder)return;
   folder=previousFolder;await scan();paintJobs();
   show('status','Folder restored. Connect your Mac to continue.');
  }else{$('folder').textContent='Reconnect songs folder';show('folderStatus','Chrome needs access to '+previousFolder.name+'.')}
 }catch{}
}
async function connectNative(action){
 const result=await macRequest(action);
 if(!result.linked){native=false;show('keyNote','Set up publishing once to send new songs from your Mac.');render();return false}
 native=true;updateSent(result);
 show('keyNote','Connected through Mac Keychain · herradura-fishing');
 show('status','Ready to add songs.');render();return true;
}
$('setupMac').onclick=async()=>{
 if(!paired||linked())return;
 $('setupMac').disabled=true;show('keyNote','Follow the prompt on your Mac. Keep your token out of chat.');
 try{await connectNative('setup')}catch(e){show('keyNote',e.message,true)}finally{render()}
};
async function nativeUpload(t,f){
 let r;
 try{
  r=await fetch('http://127.0.0.1:43188/mp3/publish',{method:'POST',mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(145000),headers:{'Content-Type':'audio/mpeg','X-My-Sounds':'1','X-Herradura-Session':paired,'X-Herradura-File':encodeURIComponent(t.file)},body:f});
 }catch{throw Error('Connection interrupted. Reconnect and check your library.')}
 const result=await r.json();
 if(!r.ok){const e=Error(result.error||'Upload failed.');e.status=r.status;throw e}
 return result;
}
async function startAutomatic(){
 if(!linked()||!folder)return false;
 if(publishing)return true;
 if(scanning){show('status','Finishing the current upload. Try again shortly.');return false}
 publishing=true;render();
 try{await refreshRemote();void watch();return true}
 catch(e){publishing=false;render();show('status',e.message,true);return false}
}
$('instant').onclick=async()=>{
 if(running||handling)return;
 const picked=parseLinks($('links').value);
 if(!picked.length){show('pairStatus','Paste one or more new YouTube links. Duplicates and headings are skipped.');return}
 if(!paired||!folder||!linked()){show('pairStatus','Connect your songs folder, Mac and publishing first. Your links are still here.',true);return}
 handling=true;render();
 try{
  if(!await startAutomatic())return;
  for(const job of picked){
   job.public=true;
   if(sent.has(job.id)&&files.has(job.id)){job.state='done';extra.add(job.id)}
   jobs.push(job)
  }
  $('links').value='';paintJobs();
  show('pairStatus',picked.length+' added. Their MP3s will publish automatically.');
  await runJobs(true);
 }finally{handling=false;paintJobs()}
};
$('resumePublic').onclick=async()=>{
 if(running||handling)return;
 handling=true;render();
 try{
  if(!paired||!folder||!linked()){show('pairStatus','Connect your Mac, publishing and songs folder first.',true);return}
  if(!await startAutomatic())return;
  failed.clear();
  for(const job of jobs)if(job.public&&job.state==='done')extra.add(job.id);
  await runJobs(true);if(!scanning)void watch()
 }finally{handling=false;paintJobs()}
};
$('sendFiles').onclick=()=>{
 if(!linked()||!folder){show('pairStatus','Connect your songs folder and publishing before choosing MP3s.',true);return}
 $('publicFiles').click();
};
$('publicFiles').onchange=async e=>{
 const picks=[...e.target.files];e.target.value='';
 if(!picks.length||!linked()||!folder||handling||running)return;
 handling=true;render();
 let added=0,skipped=0;const errors=[];
 try{
  if(!await startAutomatic())return;
  for(const file of picks){
   try{
    show('pairStatus','Checking '+file.name);
    if(!/\.mp3$/i.test(file.name))throw Error('Choose an MP3');
    await checkMp3(file);
    const sha=await digest(file),parsed=parseName(file.name);
    const id=parsed?.id||sha.slice(0,11);
    const name=parsed?.title||clean(file.name.slice(0,-4)).slice(0,90)||id;
    if(sent.has(id)||[...sent.values()].includes(sha)){skipped++;continue}
    if(files.has(id)){
     if(await digest(await files.get(id).handle.getFile())!==sha)throw Error('Different local recording already uses this ID');
    }else{
     const filename=safeLabel(name,id)+' ['+id+'].mp3';
     let existing;
     try{existing=await folder.getFileHandle(filename)}catch(err){if(err.name!=='NotFoundError')throw err}
     if(existing)throw Error('Check existing file');
     const handle=await folder.getFileHandle(filename,{create:true});
     const w=await handle.createWritable();
     try{await w.write(file);await w.close()}catch(err){await w.abort().catch(()=>{});throw err}
     if(await digest(await handle.getFile())!==sha)throw Error('Saved file did not match');
    }
    extra.add(id);added++;
    if(!jobs.some(j=>j.id===id))jobs.push({id,name,public:true,state:'done',fromFile:true});
    paintJobs();
   }catch(err){errors.push(file.name+' — '+err.message)}
  }
  await scan();if(!scanning)void watch();
  show('pairStatus',added+' added · '+skipped+' already published · '+errors.length+' failed. '+errors.slice(0,2).join(' '),!!errors.length);
 }finally{handling=false;paintJobs()}
};

const safeLabel=(s,id)=>{
 const chars=Array.from(clean(s)||id).slice(0,115);
 while(new TextEncoder().encode(chars.join('')).length>220)chars.pop();
 return chars.join('').trim()||id;
};
const audioTitle=blob=>blob.trackName?safeLabel(blob.trackName,''):'';
const jobsKey='herradura:mac-queue:v1';
let jobs=[];
try{jobs=JSON.parse(localStorage.getItem(jobsKey)||'[]').filter(t=>videoRE.test(t.id)&&typeof t.name==='string')}catch{}
const headers=()=>({Authorization:'Bearer '+token,Accept:'application/vnd.github+json'});
async function api(path,options={}){
 if(!token)throw Error('Connect GitHub first.');
 let r;
 try{r=await fetch(root+path,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(125000),...options,headers:{...headers(),...options.headers}})}
 catch{throw Error('Connection interrupted. Reconnect to check progress.')}
 if(!r.ok){
  const e=Error(r.status===401?'Permission expired. Reconnect GitHub.':r.status===403||r.status===429?'GitHub denied the upload or paused requests. Check Contents permission and retry later.':r.status===409||r.status===422?'This file may already exist. Refresh the list before retrying.':'GitHub could not complete the transfer ('+r.status+').');
  e.status=r.status;throw e;
 }
 return r.json();
}
async function refreshRemote(){
 const data=native?await macRequest('library'):await api('/git/trees/'+branch+'?recursive=1');
 if(native&&!data.linked)throw Error('Reconnect publishing.');
 updateSent(data);
}
function updateSent(data){
 if(data.truncated||!Array.isArray(data.tree))throw Error('Could not verify the full transfer list.');
 const known=new Map();
 for(const r of data.tree){
  if(!r.path.startsWith('tracks/')||!r.size)continue;
  const t=parseName(r.path.slice(7));if(t)known.set(t.id,r.sha);
 }
 sent=known;
}
function render(){
 const chosen=[...files.values()].filter(t=>(includeOriginal&&t.batch)||extra.has(t.id));
 const done=chosen.filter(t=>sent.has(t.id));
 $('available').textContent=folder?chosen.length:'—';
 $('uploaded').textContent=linked()?done.length:'—';
 $('waiting').textContent=folder&&linked()?chosen.length-done.length:'—';
 $('progress').max=chosen.length||1;$('progress').value=done.length;
 $('start').disabled=!token||!folder||!$('consent').checked||scanning||publishing;
 $('start').hidden=publishing;$('stop').hidden=!publishing;
 $('consent').disabled=publishing;$('folder').disabled=publishing||running||scanning;
 $('forget').disabled=publishing;$('keyLine').hidden=!!token;$('locked').hidden=!token;
 $('folder').textContent=folder?'Change folder':'Connect songs folder';
 $('lamp').classList.toggle('ready',!!folder);
 $('signal').textContent=publishing?'Watching songs folder':folder?'Folder connected':'Mac folder disconnected';
 $('failed').hidden=!failed.size;
 $('instant').disabled=handling||running;
 $('resumePublic').disabled=handling||running;
 $('resumePublic').hidden=!jobs.some(j=>j.public&&(j.state==='pending'||j.state==='done'&&!sent.has(j.id)&&(!publishing||!extra.has(j.id))))||running;
 $('sendFiles').disabled=handling||running;
 $('setupMac').disabled=!paired||linked()||running||handling;
 $('setupMac').hidden=linked();
 $('pair').disabled=running||handling||native&&publishing;
 $('folder').disabled=publishing||running||scanning||handling;
 $('forget').disabled=publishing||handling||scanning||running;
 $('forget').textContent=native?'Disconnect this session':'Disconnect GitHub';
 $('temporary').hidden=linked();
 $('locked').hidden=!linked();
 $('consent').disabled=publishing||scanning;
 $('start').disabled=!linked()||!folder||!$('consent').checked||scanning||publishing;
 $('start').hidden=publishing;
 $('linkedState').textContent=linked()?'Publishing connected':'Publishing setup';
 $('authorize').disabled=linked()||handling;
 $('setupHint').hidden=!!paired;
 $('autoReady').textContent=paired&&folder&&linked()?'Ready · auto-publish on':!folder?'Connect your songs folder':!paired?'Connect your Mac':'Connect publishing';
 list('matches',chosen.map(r=>(sent.has(r.id)?'✓  ':'•  ')+r.title));
 list('errors',[...failed.entries()].map(([id,e])=>(files.get(id)?.title||id)+' — '+e));
}
async function scan(){
 if(!folder)return;
 const next=new Map();
 for await(const h of folder.values()){
  if(h.kind!=='file')continue;
  const parsed=parseName(h.name);if(!parsed)continue;
  parsed.batch=titleSet.has(clean(parsed.title))||origIds.has(parsed.id);
  if(!next.has(parsed.id))next.set(parsed.id,{...parsed,handle:h});
 }
 files=next;
 show('folderStatus',folder.name+' · '+files.size+' tagged MP3s found');
 render();
}
$('folder').onclick=async()=>{
 try{
  if(!window.showDirectoryPicker)throw Error('Choose the folder in desktop Chrome on your Mac.');
  let d;
  if(previousFolder&&!folder&&await previousFolder.requestPermission({mode:'readwrite'})==='granted')d=previousFolder;
  else d=await window.showDirectoryPicker({id:'herradura-music',mode:'readwrite',startIn:'downloads'});
  if(d.name!=='songs'&&d.name.startsWith('My-Sounds-Bridge'))d=await d.getDirectoryHandle('songs');
  folder=d;previousFolder=d;void rememberFolder(d).catch(()=>{});includeOriginal=false;extra.clear();failed.clear();$('consent').checked=false;await scan();paintJobs();
  show('status',linked()?'Ready for new songs.':'Connect publishing to share songs.');
 }catch(e){if(e.name!=='AbortError')show('folderStatus',e.message,true)}
};
$('authorize').onclick=async()=>{
 if($('authorize').disabled)return;
 const key=$('key').value.trim();$('key').value='';
 if(!/^github_pat_[A-Za-z0-9_]{35,250}$/.test(key)){show('keyNote','Use a fine-grained GitHub token for this repository.',true);return}
 $('authorize').disabled=true;token=key;show('keyNote','Checking this repository…');
 try{
  const r=await api('');if(r.permissions?.push===false||r.full_name.toLowerCase()!=='plw2026/herradura-fishing')throw Error('Check Contents read and write access to this repository.');
  await refreshRemote();show('keyNote','Connected for this tab only · plw2026/herradura-fishing');
  show('status',folder?'Review matching songs and start publishing.':'Connect your songs folder.');
 }catch(e){token='';show('keyNote',e.message,true)}
 finally{$('authorize').disabled=false;render()}
};
$('forget').onclick=()=>{if(publishing||scanning)return;token='';if(native){native=false;paired=''}sent.clear();extra.clear();includeOriginal=false;$('consent').checked=false;show('keyNote','Disconnected. Revoke access in GitHub to disable the credential.');render()};
function bytesToBase64(blob){
 return new Promise((ok,bad)=>{let reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=()=>bad(Error('Could not read MP3.'));reader.readAsDataURL(blob)});
}
async function digest(blob){
 const buf=await new Blob(['blob '+blob.size+'\0',blob]).arrayBuffer();
 return [...new Uint8Array(await crypto.subtle.digest('SHA-1',buf))].map(x=>x.toString(16).padStart(2,'0')).join('');
}
async function checkMp3(f){
 if(f.size<1024||f.size>92*1024*1024)throw Error('File incomplete or larger than 92 MB.');
 const b=new Uint8Array(await f.slice(0,3).arrayBuffer());
 if(!(b[0]===73&&b[1]===68&&b[2]===51||b[0]===255&&(b[1]&224)===224))throw Error('Invalid MP3 header.');
 const a=new Audio(),url=URL.createObjectURL(f);
 try{await new Promise((ok,bad)=>{
 const timer=setTimeout(()=>bad(Error('Audio check timed out.')),18000);
 a.onloadedmetadata=()=>{clearTimeout(timer);Number.isFinite(a.duration)&&a.duration>0.25?ok():bad(Error('Invalid duration.'))};
 a.onerror=()=>{clearTimeout(timer);bad(Error('Unplayable MP3.'))};a.preload='metadata';a.muted=true;a.src=url;
 })}finally{a.removeAttribute('src');a.load();URL.revokeObjectURL(url)}
}
async function upload(t){
 const f=await t.handle.getFile();if(!f.size||Date.now()-f.lastModified<3500)return false;
 await checkMp3(f);const sha=await digest(f);
 const body=native?null:JSON.stringify({message:'Publish verified music · '+t.id,branch,content:await bytesToBase64(f)});
 const resp=native?await nativeUpload(t,f):await api('/contents/tracks/'+encodeURIComponent(t.file),{method:'PUT',headers:{'Content-Type':'application/json'},body});
 if(resp.content?.sha!==sha||resp.content.size!==f.size)throw Error('Upload verification failed.');
 sent.set(t.id,sha);failed.delete(t.id);return true;
}
async function watch(){
 if(scanning||!publishing)return;
 scanning=true;render();
 try{
  await scan();
  for(const t of files.values()){
   if(!publishing)break;
   if(!chosen(t)||sent.has(t.id)||failed.has(t.id))continue;
   show('status','Publishing · '+t.title);
   try{if(await upload(t)){render();await new Promise(r=>setTimeout(r,1200))}}
   catch(e){
    if([409,422].includes(e.status)){await refreshRemote();if(sent.has(t.id))continue}
    failed.set(t.id,e.message);render();
    if(e.status===401||e.status===403||e.status===429||e.message.startsWith('Connection')){
     if(native&&e.status===401){native=false;show('keyNote','Reconnect publishing or renew your token.',true)}
     throw e;
    }
   }
  }
  if(publishing)show('status',failed.size?'Watching for new files · '+failed.size+' need attention.':'Watching for new MP3s · checks every 20 seconds.',!!failed.size);
 }catch(e){publishing=false;show('status',e.message,true)}
 finally{scanning=false;render()}
}
$('start').onclick=async()=>{
 if(!linked()||!folder||!$('consent').checked||publishing||scanning)return;
 includeOriginal=true;
 publishing=true;render();show('status','Checking published songs…');
 try{await refreshRemote();await watch()}catch(e){publishing=false;render();show('status',e.message,true)}
};
$('stop').onclick=()=>{publishing=false;show('status','Paused. Resume to check for new songs.');render()};
$('retry').onclick=()=>{failed.clear();render();if(publishing)watch();else if(linked()&&folder)void startAutomatic();else show('status','Reconnect publishing to retry.')};
$('consent').onchange=()=>{includeOriginal=$('consent').checked;render()};setInterval(watch,20000);
window.addEventListener('beforeunload',e=>{if(running||publishing||scanning||handling){e.preventDefault();e.returnValue=''}});
window.addEventListener('pagehide',()=>{token='';native=false;paired='';publishing=false;$('key').value='';render()});
function parseLinks(text){
 const found=[],seen=new Set(jobs.map(j=>j.id));
 let previous='';
 for(const line of text.split(/\r?\n/)){
  const trimmed=line.trim().replace(/^\d{1,4}[.)]\s+/,'');if(!trimmed){previous='';continue}
  const matches=[...trimmed.matchAll(/https?:\/\/[^\s<>"']+/ig)];
  if(!matches.length){previous=trimmed.includes(' — ')&&!/youtube links|more songs|^[-=*#]/i.test(trimmed)?trimmed:'';continue}
  for(const m of matches){
   let u;try{u=new URL(m[0].replace(/[),;.]+$/,''))}catch{continue}
   const host=u.hostname.replace(/^(m\.|music\.|www\.)/,'');
   const id=host==='youtu.be'?u.pathname.split('/')[1]:host==='youtube.com'?(u.pathname==='/watch'?u.searchParams.get('v'):/^\/(shorts|live|embed)\//.test(u.pathname)?u.pathname.split('/')[2]:''):'';
   if(!id||!videoRE.test(id)||seen.has(id))continue;
   const title=matches.length===1?(trimmed.slice(0,m.index).replace(/[|\s:-]+$/,'')||previous):'';
   found.push({id,name:clean(title).slice(0,100)||id,state:'pending'});seen.add(id);
  }
  previous='';
 }
 return found;
}
function paintJobs(){
 try{localStorage.setItem(jobsKey,JSON.stringify(jobs))}catch{show('pairStatus','This tab could not save the queue for later.',true)}
 $('privateJobs').hidden=!jobs.some(t=>!t.public&&t.state==='pending');
 $('conversion').hidden=!jobs.length;$('halt').hidden=!running;$('run').hidden=running;
 $('again').hidden=running||!jobs.some(t=>t.state==='failed');
 $('run').disabled=!folder||!paired||!$('rights').checked||!jobs.some(t=>t.state==='pending'&&!t.public);
 for(const id of ['add','pair','rights','shareNew'])$(id).disabled=running;
 show('counts',jobs.filter(t=>t.state==='done').length+' saved · '+jobs.filter(t=>t.state==='pending').length+' waiting · '+jobs.filter(t=>t.state==='failed').length+' failed');
 list('jobs',jobs.map(t=>t.name+' · '+(t.error||t.state)));
 render();
}
$('add').onclick=()=>{
 const picked=parseLinks($('links').value);jobs.push(...picked);
 if(picked.length)$('links').value='';
 $('rights').checked=false;$('shareNew').checked=false;paintJobs();
 show('pairStatus',picked.length+' new video links. Skipped duplicates and non-video text.');
};
$('rights').onchange=paintJobs;
async function macRequest(action,video){
 let res;
 try{res=await fetch('http://127.0.0.1:43188/mp3/v1',{method:'POST',mode:'cors',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(video?1600000:120000),headers:{'Content-Type':'application/json','X-My-Sounds':'1'},body:JSON.stringify({action,video,session:paired,approved:!!video})})}
 catch{throw Error('Open Kike World Music.command and allow local access, then reconnect.')}
 if(!res.ok){const err=Error((await res.json().catch(()=>({}))).error||'Mac connection failed.');err.status=res.status;throw err}
 if(action==='setup'||action==='library')return res.json();
 if(action==='connect')return (await res.json()).session;
 const audio=await res.blob();if(audio.type!=='audio/mpeg'||audio.size!==Number(res.headers.get('content-length')))throw Error('Interrupted audio transfer.');
 if(video){try{audio.trackName=clean(decodeURIComponent(res.headers.get('X-Herradura-Title')||''))}catch{}}
 await checkMp3(audio);return audio;
}
$('pair').onclick=async()=>{
 $('pair').disabled=true;show('pairStatus','Confirm the connection on your Mac…');
 try{paired=await macRequest('connect');if(!/^[\w-]{43}$/.test(paired))throw Error('Connection failed.');await macRequest('test');show('pairStatus','Mac ready · zero cloud credits');
 $('pair').textContent='Mac ready · Test again';
 if(!token){try{await connectNative('library')}catch(e){show('keyNote',e.message,true)}}
 }
 catch(e){paired='';native=false;show('pairStatus',e.message,true)}
 finally{paintJobs()}
};
$('halt').onclick=()=>{abortAfter=true;show('job','Finishing the current file…')};
$('again').onclick=()=>{for(const j of jobs)if(j.state==='failed'){j.state='pending';delete j.error}paintJobs()};
$('run').onclick=async()=>{if($('rights').checked)await runJobs(false)};
async function runJobs(automatic){
 if(running||!paired||!folder)return;
 const todo=jobs.filter(x=>x.state==='pending'&&!!x.public===automatic);if(!todo.length)return;
 if(!automatic&&$('shareNew').checked){
  if(!await startAutomatic()){show('pairStatus','Connect publishing before sharing.',true);return}
  for(const item of todo)item.public=true;
 }
 running=true;abortAfter=false;paintJobs();let broken=0;
 const loop=async()=>{
  await scan();
  for(let i=0;i<todo.length&&!abortAfter;i++){
   const row=todo[i];show('job',(i+1)+' / '+todo.length+' · '+row.name);
   try{
    if(files.has(row.id))await checkMp3(await files.get(row.id).handle.getFile());
    else{
     const blob=await macRequest('convert',row.id);
     if(row.name===row.id&&audioTitle(blob))row.name=audioTitle(blob);
     const path=safeLabel(row.name,row.id)+' ['+row.id+'].mp3';
     let handle;try{handle=await folder.getFileHandle(path)}catch(e){if(e.name!=='NotFoundError')throw e}
     if(handle)throw Error('An existing recording needs review.');
     handle=await folder.getFileHandle(path,{create:true});
     const w=await handle.createWritable();try{await w.write(blob);await w.close()}catch(e){await w.abort().catch(()=>{});throw e}
     const f=await handle.getFile();
     if(f.size!==blob.size||await digest(f)!==await digest(blob))throw Error('Saved file did not match.');
    }
    row.state='done';if(row.public)extra.add(row.id);delete row.error;broken=0;
   }catch(e){
    if([401,403,409,429,503,507].includes(e.status)||e.name==='NotAllowedError'||e.name==='QuotaExceededError'||e.message.startsWith('Open Kike World')){throw e}
    row.state='failed';row.error=e.message;if(e.status!==422&&++broken>=3)throw Error('Three transfers failed. Check your Mac and retry.');
   }
   paintJobs();
  }
 };
 try{
  if(navigator.locks)await navigator.locks.request('herradura-mp3',loop);else await loop();
  show('job',abortAfter?'Paused. Your progress is saved.':'Finished checking this batch.');await scan();
 }catch(e){show('job',e.message,true)}
 finally{running=false;paintJobs()}
};
render();paintJobs();void restore();if(typeof KikeWorld!=='undefined')KikeWorld.rain();
})();
