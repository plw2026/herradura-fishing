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
let token='',folder=null,files=new Map(),sent=new Map(),failed=new Map(),publishing=false,scanning=false,running=false,abortAfter=false,extra=new Set(),snapshot=null;
let native=false,handling=false,previousFolder=null;
let indexPublicTree=()=>{},canSearch=false,freeMiB=0,refreshMix=()=>{},mixRunning=false,turboWorkers=1;
let resumeMix=async()=>false,mixPublicWork=()=>false,mixHasReview=()=>false;
const pairedKey='herradura:mac-session:v1',autoKey='herradura:studio-autopilot:v1';
let paired='',autoPilot=true,autoSuppressed=false,autoResumeBusy=false,reconnecting=false,initializing=false;
let autoDelay=5000,nextAutoTry=0,retryUntil=0,wakeLock=null,wakeLockPending=false;
try{const saved=localStorage.getItem(pairedKey);if(/^[\w-]{43}$/.test(saved||''))paired=saved}catch{}
try{const saved=localStorage.getItem(autoKey);if(saved!==null)autoPilot=saved==='true'}catch{}
const linked=()=>!!token||native;
const chosen=t=>(includeOriginal&&t.batch)||extra.has(t.id);
let includeOriginal=false;
function savePaired(){try{localStorage.setItem(pairedKey,paired)}catch{}}
function clearPaired(){paired='';canSearch=false;try{localStorage.removeItem(pairedKey)}catch{}}
function saveAutoPilot(){try{localStorage.setItem(autoKey,String(autoPilot))}catch{}}
function transient(e){return [408,429,500,502,503,504].includes(e?.status)||/^(Connection interrupted|Open Kike World|Interrupted audio transfer)/.test(e?.message||'')}
function noteAutoProgress(){autoDelay=5000;nextAutoTry=0;retryUntil=0;updateAutoStatus()}
function noteAutoFailure(){
 if(!autoPilot||autoSuppressed||abortAfter)return;
 retryUntil=0;nextAutoTry=Date.now()+autoDelay;autoDelay=Math.min(300000,autoDelay*2);updateAutoStatus();
}
function updateAutoStatus(){
 const el=$('autoReady'),button=$('studioAutopilot'),now=Date.now();
 if(el){
  const wait=Math.max(retryUntil,nextAutoTry),seconds=Math.max(1,Math.ceil((wait-now)/1000));
  let text='Auto-pilot on · Turbo '+turboWorkers;
  if(!autoPilot)text='Auto-pilot paused';
  else if(autoSuppressed)text='Auto-pilot · paused until Resume';
  else if(previousFolder&&!folder)text='Reconnect songs folder · Auto-pilot waiting';
  else if(!paired)text='Connect Mac · Auto-pilot waiting';
  else if(wait>now)text='Auto-pilot · reconnect/backoff '+seconds+'s · Turbo '+turboWorkers;
  else if(mixRunning||running)text='Auto-pilot · Turbo '+turboWorkers+' active';
  else if(reconnecting)text='Auto-pilot · reconnecting · Turbo '+turboWorkers;
  else if(autoResumeBusy)text='Auto-pilot · resuming · Turbo '+turboWorkers;
  else if(!mixPublicWork()&&!directPublicWork()&&mixHasReview())text='Auto-pilot · waiting for review · Turbo '+turboWorkers;
  el.textContent=text;
 }
 if(button){button.textContent=autoPilot&&!autoSuppressed?'Pause auto-pilot':'Resume auto-pilot';button.setAttribute('aria-pressed',String(autoPilot&&!autoSuppressed))}
}
async function syncWakeLock(){
 const studio=$('studioMain'),wanted=autoPilot&&!autoSuppressed&&!document.hidden&&!!studio&&!!studio.getClientRects().length&&!!navigator.wakeLock;
 if(!wanted){
  const lock=wakeLock;wakeLock=null;if(lock)await lock.release().catch(()=>{});return;
 }
 if(wakeLock||wakeLockPending)return;
 wakeLockPending=true;
 try{
  const lock=await navigator.wakeLock.request('screen');
  if(!autoPilot||autoSuppressed||document.hidden||!studio.getClientRects().length)await lock.release().catch(()=>{});
  else{wakeLock=lock;lock.addEventListener('release',()=>{if(wakeLock===lock)wakeLock=null;if(autoPilot&&!autoSuppressed&&!document.hidden)setTimeout(syncWakeLock,0)},{once:true})}
 }catch{}finally{wakeLockPending=false}
}
function installAutoPilot(){
 const anchor=$('mixLocal')||$('mixStart')||$('autoReady');if(!anchor||$('studioAutopilot'))return;
 const button=document.createElement('button');button.id='studioAutopilot';button.type='button';button.style.margin='.5rem .5rem .5rem 0';
 button.onclick=()=>{
  if(autoPilot&&!autoSuppressed){autoPilot=false;autoSuppressed=true;abortAfter=true;publishing=false;show('status','Auto-pilot paused.')}
  else{autoPilot=true;autoSuppressed=false;abortAfter=false;noteAutoProgress();show('status','Auto-pilot resumed. Keep this tab open.');setTimeout(autoResume,250)}
  saveAutoPilot();render();void syncWakeLock();if(autoPilot)setTimeout(autoResume,500);
 };
 anchor.insertAdjacentElement('afterend',button);updateAutoStatus();
}
function enableFromStart(){autoPilot=true;autoSuppressed=false;abortAfter=false;noteAutoProgress();saveAutoPilot();void syncWakeLock();updateAutoStatus()}
function allowManualResume(){autoSuppressed=false;abortAfter=false;noteAutoProgress();void syncWakeLock();updateAutoStatus()}
function restorePublicWork(){
 for(const job of jobs){
  if(job.public&&job.state==='done')extra.add(job.id);
  if(job.public&&job.state==='failed'&&transient({status:job.status,message:job.error})){job.state='pending';delete job.error;delete job.status}
 }
 paintJobs();
}
function directPublicWork(){return jobs.some(j=>j.public&&(j.state==='pending'||j.state==='failed'&&transient({status:j.status,message:j.error})||j.state==='done'&&!sent.has(j.id)&&files.has(j.id)))}
async function restoreSavedSession(){
 if(!paired||reconnecting)return false;
 reconnecting=true;updateAutoStatus();
 try{
  const session=await macRequest('connect');if(!/^[\w-]{43}$/.test(session))throw Error('Connection failed.');
  paired=session;savePaired();if($('pair'))$('pair').textContent='Mac ready · Test again';
  if(!linked()&&!await connectNative('library'))return false;
  noteAutoProgress();paintJobs();return true;
 }finally{reconnecting=false;updateAutoStatus()}
}
async function autoResume(){
 if(!autoPilot||autoSuppressed||document.hidden||!folder||!paired||autoResumeBusy||reconnecting||running||handling||mixRunning||scanning||Date.now()<nextAutoTry)return;
 if(!mixPublicWork()&&!directPublicWork()){updateAutoStatus();return}
 autoResumeBusy=true;updateAutoStatus();
 try{
  if((!canSearch||!linked())&&!await restoreSavedSession())throw Error('Reconnect Mac publishing.');
  if(!folder||!paired||!canSearch||!linked())throw Error('Connect the updated Mac companion and publishing.');
  restorePublicWork();
  if(directPublicWork()){
   if(!await startAutomatic())throw Error('Publishing is reconnecting.');
   await runJobs(true);if(!scanning&&publishing)void watch();
  }else if(mixPublicWork())await resumeMix(true);
 }catch(e){if(!abortAfter)noteAutoFailure(e)}finally{autoResumeBusy=false;updateAutoStatus()}
}
async function initializeAutoPilot(){
 if(initializing)return;initializing=true;installAutoPilot();updateAutoStatus();void syncWakeLock();
 try{
  await restore();
  if(autoPilot&&paired&&(!canSearch||!linked())){
   try{await restoreSavedSession()}catch(e){if(!abortAfter)noteAutoFailure(e);if($('pairStatus'))show('pairStatus',e.message,true)}
  }
 }catch(e){if(autoPilot&&!autoSuppressed)noteAutoFailure(e)}
 finally{initializing=false;updateAutoStatus();setTimeout(autoResume,250)}
}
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
 if(!window.showDirectoryPicker){show('folderStatus','Open Kike World in Chrome on your Mac to add or publish music. Use Music here to play and save songs.');return}
 try{
  previousFolder=await rememberFolder();
  if(!previousFolder||folder)return;
  if(await previousFolder.queryPermission({mode:'readwrite'})==='granted'){
   if(folder)return;
   folder=previousFolder;await scan();paintJobs();
   show('status','Folder restored. Connect your Mac to continue.');
  }else{$('folder').textContent='Reconnect songs folder';show('folderStatus','Reconnect songs folder: Chrome needs permission for '+previousFolder.name+'.');updateAutoStatus()}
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
 if(!running)abortAfter=false;
 $('setupMac').disabled=true;show('keyNote','Follow the prompt on your Mac. Keep your token out of chat.');
 try{await connectNative('setup')}catch(e){show('keyNote',e.message,true)}finally{render()}
};
async function nativeUpload(t,f){
 let r;
 try{
  r=await fetch('http://127.0.0.1:43188/mp3/publish',{method:'POST',mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(145000),headers:{'Content-Type':'audio/mpeg','X-My-Sounds':'1','X-Herradura-Session':paired,'X-Herradura-File':encodeURIComponent(t.file)},body:f});
 }catch{throw Error('Connection interrupted. Reconnect and check your library.')}
 const result=await r.json().catch(()=>({}));
 if(!r.ok){const e=Error(result.error||'Upload failed.');e.status=r.status;if(r.status===401){clearPaired();native=false}throw e}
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
 allowManualResume();
 const picked=parseLinks($('links').value);
 if(!picked.length){show('pairStatus',$('searchInfo')&&!$('searchInfo').hidden?'Search links cannot be converted directly. Use Mix 2 above for matching.':'Paste one or more new direct YouTube links. Duplicates and headings are skipped.');return}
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
 allowManualResume();handling=true;render();
 try{
  if(!paired||!folder||!linked()){show('pairStatus','Connect your Mac, publishing and songs folder first.',true);return}
  if(!await startAutomatic())return;
  failed.clear();
  restorePublicWork();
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
 sent=known;indexPublicTree(data.tree);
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
 $('folder').textContent=folder?'Change folder':previousFolder?'Reconnect songs folder':'Connect songs folder';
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
 updateAutoStatus();
 refreshMix();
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
  if($('mixStatus')){show('mixStatus','');delete $('mixStatus').dataset.result}
  folder=d;previousFolder=d;void rememberFolder(d).catch(()=>{});includeOriginal=false;extra.clear();failed.clear();$('consent').checked=false;await scan();paintJobs();
  show('status',linked()?'Ready for new songs.':'Connect publishing to share songs.');if(autoPilot)setTimeout(autoResume,500);
 }catch(e){
  const notice=e.name==='AbortError'?'No folder selected. Choose the songs folder inside My-Sounds-Bridge.':e.message;
  show('folderStatus',notice,true);show('mixStatus',notice,true);
 }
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
$('forget').onclick=()=>{if(publishing||scanning)return;token='';if(native){native=false;clearPaired()}sent.clear();extra.clear();includeOriginal=false;$('consent').checked=false;show('keyNote','Disconnected. Revoke access in GitHub to disable the credential.');render()};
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
   try{if(await upload(t)){noteAutoProgress();render();await new Promise(r=>setTimeout(r,400))}}
   catch(e){
    if([409,422].includes(e.status)){await refreshRemote();if(sent.has(t.id))continue}
    if(transient(e)&&autoPilot){failed.delete(t.id);throw e}
    failed.set(t.id,e.message);render();
    if(e.status===401||e.status===403||e.status===429||e.message.startsWith('Connection')){
     if(native&&e.status===401){clearPaired();native=false;show('keyNote','Reconnect publishing or renew your token.',true)}
     throw e;
    }
   }
  }
  if(publishing)show('status',failed.size?'Watching for new files · '+failed.size+' need attention.':'Watching for new MP3s · checks every 20 seconds.',!!failed.size);
 }catch(e){publishing=false;show('status',e.message,true);if(autoPilot&&!autoSuppressed)noteAutoFailure(e)}
 finally{scanning=false;render()}
}
$('start').onclick=async()=>{
 if(!linked()||!folder||!$('consent').checked||publishing||scanning)return;
 allowManualResume();includeOriginal=true;
 publishing=true;render();show('status','Checking published songs…');
 try{await refreshRemote();await watch()}catch(e){publishing=false;render();show('status',e.message,true)}
};
$('stop').onclick=()=>{autoSuppressed=true;abortAfter=true;publishing=false;show('status','Paused. Resume to check for new songs.');render();void syncWakeLock()};
$('retry').onclick=()=>{failed.clear();render();if(publishing)watch();else if(linked()&&folder)void startAutomatic();else show('status','Reconnect publishing to retry.')};
$('consent').onchange=()=>{includeOriginal=$('consent').checked;render()};setInterval(watch,20000);
window.addEventListener('beforeunload',e=>{if(running||publishing||scanning||handling){e.preventDefault();e.returnValue=''}});
window.addEventListener('pagehide',()=>{token='';native=false;publishing=false;$('key').value='';render()});
window.addEventListener('pageshow',e=>{if(e.persisted)void initializeAutoPilot()});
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
async function macRequestOnce(action,video){
 let res;
 try{res=await fetch('http://127.0.0.1:43188/mp3/v1',{method:'POST',mode:'cors',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(video?1600000:120000),headers:{'Content-Type':'application/json','X-My-Sounds':'1'},body:JSON.stringify({action,video,session:paired,approved:!!video})})}
 catch{throw Error('Open Kike World Music.command and allow local access, then reconnect.')}
 if(!res.ok){const data=await res.json().catch(()=>({}));const err=Error(data.error||'Mac connection failed.');err.status=res.status;err.retryAfter=+data.retryAfter||0;err.admission=data.admission===true;err.capacity=+data.capacity||0;if(res.status===401&&paired){clearPaired();native=false}throw err}
 if(action==='setup'||action==='library'||action==='resolve')return res.json();
 if(action==='connect'){const info=await res.json();canSearch=info.search===true;freeMiB=+info.freeMiB||0;turboWorkers=info.turbo===true?Math.max(1,Math.min(10,+info.capacity||10)):1;return info.session}
 const audio=await res.blob();if(audio.type!=='audio/mpeg'||audio.size!==Number(res.headers.get('content-length')))throw Error('Interrupted audio transfer.');
 if(video){try{audio.trackName=clean(decodeURIComponent(res.headers.get('X-Herradura-Title')||''))}catch{}}
 await checkMp3(audio);return audio;
}
async function macRequest(action,video){
 for(let attempt=0;;attempt++){
  if(abortAfter)throw Error('Paused. Resume here when ready.');
  try{const result=await macRequestOnce(action,video);retryUntil=0;return result}
  catch(e){
   if(![429,503,504].includes(e.status)||!autoPilot&&attempt>=20)throw e;
   if(abortAfter)throw Error('Paused. Resume here when ready.');
   if(e.capacity)turboWorkers=Math.max(1,Math.min(10,e.capacity));
   const seconds=e.retryAfter||(e.status===429?30:Math.min(30,3+attempt*2));
   const delay=seconds*1000+Math.random()*1200;retryUntil=Date.now()+delay;updateAutoStatus();
   if($('mixStatus'))show('mixStatus','Turbo '+turboWorkers+' · retry '+(attempt+1)+' in '+Math.round(delay/1000)+'s');
   const end=Date.now()+delay;
   while(Date.now()<end){if(abortAfter){retryUntil=0;throw Error('Paused. Resume here when ready.')}await new Promise(ok=>setTimeout(ok,Math.min(1000,end-Date.now())))}
   retryUntil=0;updateAutoStatus();
  }
 }
}
$('pair').onclick=async()=>{
 if(!running)abortAfter=false;$('pair').disabled=true;show('pairStatus',paired?'Reconnecting the saved Mac session…':'Confirm the connection on your Mac…');
 try{const session=await macRequest('connect');if(!/^[\w-]{43}$/.test(session))throw Error('Connection failed.');paired=session;savePaired();await macRequest('test');noteAutoProgress();show('pairStatus','Mac ready · zero cloud credits');if($('mixStatus')){show('mixStatus','');delete $('mixStatus').dataset.result}
 $('pair').textContent='Mac ready · Test again';
 if(!token){try{await connectNative('library')}catch(e){show('keyNote',e.message,true)}}
 }
 catch(e){native=false;show('pairStatus',e.message,true);if($('mixStatus'))show('mixStatus',e.message+' Check section 01 below.',true)}
 finally{paintJobs();if(autoPilot)setTimeout(autoResume,500)}
};
$('halt').onclick=()=>{autoSuppressed=true;abortAfter=true;show('job','Finishing the current file…');updateAutoStatus();void syncWakeLock()};
$('again').onclick=()=>{for(const j of jobs)if(j.state==='failed'){j.state='pending';delete j.error;delete j.status}paintJobs()};
$('run').onclick=async()=>{allowManualResume();if($('rights').checked)await runJobs(false)};
async function saveRecording(row){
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
     files.set(row.id,{...parseName(path),handle,batch:titleSet.has(clean(row.name))||origIds.has(row.id)});
    }

}
async function runJobs(automatic){
 if(running||handling&&!automatic||!paired||!folder)return;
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
    await saveRecording(row);
    row.state='done';if(row.public)extra.add(row.id);delete row.error;delete row.status;broken=0;noteAutoProgress();
   }catch(e){
    row.status=e.status;
    if(abortAfter)throw e;
    if([401,403,409,429,503,504,507].includes(e.status)||e.name==='NotAllowedError'||e.name==='QuotaExceededError'||e.message.startsWith('Open Kike World')){
     if(transient(e)){row.state='failed';row.error=e.message;paintJobs()}throw e;
    }
    row.state='failed';row.error=e.message;if(!autoPilot&&e.status!==422&&++broken>=3)throw Error('Three transfers failed. Check your Mac and retry.');
   }
   paintJobs();
  }
 };
 try{
  if(navigator.locks)await navigator.locks.request('herradura-mp3',{ifAvailable:true},lock=>{if(!lock)throw Error('A queue is running in another Studio tab.');return loop()});else await loop();
  show('job',abortAfter?'Paused. Your progress is saved.':'Finished checking this batch.');await scan();
 }catch(e){show('job',e.message,true);if(automatic&&autoPilot&&!autoSuppressed)noteAutoFailure(e)}
 finally{running=false;paintJobs()}
};
// A search is never passed to the video-only converter. Keep this queue apart from direct links.
if(typeof KikeMix!=='undefined'&&typeof KikeWorld!=='undefined'&&$('mix2')){
 $('readyFolder').onclick=()=>$('folder').click();
 $('readyMac').onclick=()=>$('pair').click();
 const stateKey='kw:mix2:queue:v1',pageSize=30;
 const norm=str=>String(str).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const entries=KikeMix.map(([title,artist,genre],i)=>{
  const name=title+' — '+artist;
  return {i,title,artist,genre,name,key:norm(safeLabel(name,'')),label:KikeWorld.label(genre,false),query:artist+' '+title+' official audio'};
 });
 let info={},page=0,current=null,publicIndex=new Map(),localIndex=new Map(),lastFiles,preview=new Set(),busyMix=false;
 function restoreInfo(){
  try{const saved=JSON.parse(localStorage.getItem(stateKey)||'{}');if(saved&&typeof saved==='object')info=saved}catch{}
 }
 restoreInfo();
 function persist(){localStorage.setItem(stateKey,JSON.stringify(info))}
 const column=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el};
 const stateName={live:'Published',saved:'On Mac',review:'Needs review',waiting:'Queued'};
 const counts=new Map();
 for(const r of entries)counts.set(r.label,(counts.get(r.label)||0)+1);
 for(const [name,n] of [...counts].sort((a,b)=>a[0].localeCompare(b[0]))){
  const op=column('option',name+' · '+n);op.value=name;$('mixGenre').append(op)
 }
 function indexLocal(){
  if(files===lastFiles)return;
  lastFiles=files;localIndex=new Map();
  for(const f of files.values())localIndex.set(norm(f.title),f.id)
 }
 function record(r){return info[r.i]?.key===r.key?info[r.i]:{}}
 function recording(r){
  const id=record(r).id||publicIndex.get(r.key)||localIndex.get(r.key);
  return videoRE.test(id||'')?id:'';
 }
 function state(r){
  const rec=record(r),id=recording(r);
  if(id&&(sent.has(id)||preview.has(id)))return 'live';
  if(rec.review)return 'review';
  if(id&&rec.saved&&files.has(id))return 'saved';
  return 'waiting';
 }
 mixPublicWork=()=>entries.some(row=>{const status=state(row);return status==='waiting'||status==='saved'});
 mixHasReview=()=>entries.some(row=>state(row)==='review');
 function reviewLink(row,item){
  const form=column('div','');form.className='choice';
  const a=column('a','Check on YouTube ↗');a.href='https://www.youtube.com/results?search_query='+encodeURIComponent(row.query);a.rel='noopener noreferrer';a.target='_blank';
  const input=column('input','');input.type='url';input.placeholder='Paste the correct YouTube video';input.setAttribute('aria-label','Video for '+row.title);
  const submit=column('button','Queue this version');submit.disabled=busyMix;
  submit.onclick=()=>{
   if(busyMix)return;
   const hits=parseLinks(input.value);
   if(hits.length!==1||hits[0].id===undefined||entries.some(other=>other!==row&&recording(other)===hits[0].id)){
    show('mixStatus','Choose one direct video link that is not already queued.',true);return
   }
   info[row.i]={key:row.key,id:hits[0].id,manual:true};persist();draw();
   show('mixStatus','Version selected. Resume the queue to save it.');
  };
  form.append(a,input,submit);item.append(form);
 }
 function draw(){
  indexLocal();
  const totals={waiting:0,saved:0,review:0,live:0};
  const query=norm($('mixSearch').value),filter=$('mixFilter').value,genre=$('mixGenre').value;
  const visible=entries.filter(row=>{
   row.state=state(row);totals[row.state]++;
   return (!filter||row.state===filter)&&(!genre||genre===row.label)&&(!query||norm(row.name).includes(query)||String(row.i+1)===query)
  });
  const status=totals.waiting+' queued · '+totals.saved+' on Mac only · '+totals.live+' published · '+totals.review+' need review';
  if($('mixSummary').textContent!==status)show('mixSummary',status);
  $('mixProgress').value=totals.saved+totals.live;
  $('mixPause').hidden=!busyMix;$('mixStart').hidden=$('mixLocal').hidden=busyMix;
  $('mixStart').disabled=handling||running||!(totals.waiting+totals.saved);
  $('mixLocal').disabled=handling||running||!totals.waiting;
  $('mixSetup').hidden=!!paired&&canSearch;
  $('readyMac').hidden=!!paired&&canSearch;$('readyMac').disabled=$('pair').disabled;
  $('readyFolder').hidden=!!folder;$('readyFolder').disabled=$('folder').disabled;
  $('readyPublic').hidden=linked();
  $('mixConnect').hidden=!!paired&&canSearch&&linked()&&!!folder;
  const progress=totals.live+totals.saved+totals.review;
  $('mixStart').textContent=progress?'Resume & publish':'Match, save & publish';
  $('mixLocal').textContent=progress?'Resume on Mac only':'Save on Mac only';
  if(!busyMix&&!$('mixStatus').classList.contains('warning')&&!$('mixStatus').dataset.result){
   const msg=!paired||!canSearch?'Open the Mix 2 launcher on your Mac, then choose Connect Mac converter.':!folder?'Connect your songs folder to start.':!linked()?'Ready for local downloads. Connect publishing to share.':'Ready to match and publish.';
   show('mixStatus',msg+(paired&&canSearch?' · '+(freeMiB/1024).toFixed(1)+' GB free when connected':''));
  }
  page=Math.min(page,Math.max(0,Math.ceil(visible.length/pageSize)-1));
  const start=page*pageSize;
  $('mixBack').disabled=!page;$('mixNext').disabled=start+pageSize>=visible.length;
  $('mixPage').textContent=visible.length?(start+1)+'–'+Math.min(start+pageSize,visible.length)+' of '+visible.length:'No matching songs';
  if($('mixRows').contains(document.activeElement))return;
  const frag=document.createDocumentFragment();
  for(const r of visible.slice(start,start+pageSize)){
   const item=column('li','');item.dataset.state=r.state;
   const title=column('b',r.title);title.append(column('small',r.artist));
   const note=record(r).review;
   if(note)title.append(column('small',note));
   item.append(column('span',String(r.i+1)),title,column('em',r.label),column('strong',r===current?'Working…':stateName[r.state]));
   if(r.state==='review')reviewLink(r,item);
   frag.append(item)
  }
  $('mixRows').replaceChildren(frag);updateAutoStatus();
 }
 const mixQueries=new Set(entries.map(r=>norm(r.query)));
 $('links').oninput=()=>{
  const searches=[...$('links').value.matchAll(/https?:\/\/(?:www\.|m\.)?youtube\.com\/results\?[^\s<>"]+/ig)];
  $('searchInfo').hidden=!searches.length;
  if(!searches.length)return;
  const found=new Set();
  for(const m of searches){try{const q=norm(new URL(m[0]).searchParams.get('search_query')||'');if(mixQueries.has(q))found.add(q)}catch{}}
  const note=$('searchInfo');
  note.textContent=found.size?found.size+' already in the Mix 2 queue. ':'';
  if(searches.length>found.size)note.append('For other searches, choose the recording on YouTube and paste its direct video link. ');
  const link=column('a','View Mix 2 ↑');link.href='#mix2';note.append(link);
 };
 refreshMix=draw;
 function updatePage(n){page=n;$('mixRows').scrollTop=0;draw()}
 $('mixNext').onclick=()=>updatePage(page+1);$('mixBack').onclick=()=>updatePage(Math.max(0,page-1));
 for(const id of ['mixSearch','mixGenre','mixFilter'])$(id).oninput=()=>updatePage(0);
 $('mixPause').onclick=()=>{autoSuppressed=true;abortAfter=true;show('mixStatus','Paused after the current step. Resume to continue.');updateAutoStatus();void syncWakeLock()};
 function indexTree(tree){
  for(const item of tree){
   if(!item.path?.startsWith('tracks/')||!item.size)continue;
   const parsed=parseName(item.path.slice(7));
   if(parsed){publicIndex.set(norm(parsed.title),parsed.id);preview.add(parsed.id)}
  }
 }
 async function previewPublic(){
  try{
   const r=await fetch(root+'/git/trees/'+branch+'?recursive=1',{credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
   if(!r.ok)return;
   const data=await r.json();if(!data.truncated&&Array.isArray(data.tree)){indexTree(data.tree);draw()}
  }catch{}
 }
 function hold(row,reason){info[row.i]={key:row.key,review:reason};persist()}
 async function processMix(share){
 if(running||handling||busyMix)return false;
 const message=(text,bad=false)=>show('mixStatus',text,bad);
 if(!folder||!paired||!canSearch||share&&!linked()){
  message(!canSearch||!paired?'Connect the updated Kike World Music.command for Mix 2.':!folder?'Choose Connect songs folder first.':'Connect publishing first or choose Save on Mac only.',true);return;
 }
 busyMix=true;handling=true;mixRunning=true;abortAfter=false;draw();
 const work=async()=>{
  restoreInfo();persist();await scan();indexLocal();
  if(share&&!await startAutomatic())throw Error('Publishing is paused. Check the transfer queue below.');
  running=true;paintJobs();
  const used=new Map(),activeRows=new Set();
  for(const row of entries){const id=recording(row);if(id)used.set(id,row.i)}
  const todo=entries.filter(row=>{const status=state(row);return !(status==='live'||status==='review'||status==='saved'&&!share)});
  let cursor=0,fatal=null;
  const processRow=async row=>{
   activeRows.add(row);current=row;
   const progress=(row.i+1)+' / '+entries.length+' · '+row.name;
   message((turboWorkers>1?'Turbo '+turboWorkers+' · ':'')+'Matching · '+progress);draw();
   let id=recording(row);
   try{
    if(!id){
     const result=await macRequest('resolve',{title:row.title,artist:row.artist});
     if(!result.id||!videoRE.test(result.id)){hold(row,'No unique artist-channel match.');return}
     id=result.id;
     if(used.has(id)&&used.get(id)!==row.i){hold(row,'This video matches another entry.');return}
     info[row.i]={key:row.key,id};persist();
    }
    used.set(id,row.i);
    if(abortAfter)return;
    if(sent.has(id)||preview.has(id))return;
    if(files.has(id)&&norm(files.get(id).title)!==row.key){hold(row,'Existing file has another name. Check this version.');return}
    message((turboWorkers>1?'Turbo '+turboWorkers+' · ':'')+'Saving · '+progress);
    await saveRecording({id,name:row.name});
    info[row.i]={key:row.key,id,saved:true};persist();noteAutoProgress();
    if(share){extra.add(id);failed.delete(id)}
   }catch(e){
    if(e.status===422){hold(row,'Unavailable or restricted. Choose a permitted file.');return}
    throw e;
   }finally{activeRows.delete(row);current=[...activeRows][0]||null;draw()}
  };
  const worker=async()=>{
   while(!abortAfter&&!fatal){
    const row=todo[cursor++];if(!row)return;
    try{await processRow(row)}catch(e){if(!abortAfter&&!fatal)fatal=e;return}
   }
  };
  const count=Math.max(1,Math.min(turboWorkers,todo.length));
  message(turboWorkers>1?'Turbo started · '+count+' songs at a time. It will slow down automatically if needed.':'Starting the music queue.');
  await Promise.all(Array.from({length:count},worker));
  if(fatal)throw fatal;
  await scan();
  if(share&&!scanning)void watch();
  message(abortAfter?'Paused. Resume here when ready.':share?'Matching finished. Keep this tab open for any pending uploads.':'Local queue checked. Review uncertain versions below.');
 };
 try{
  if(navigator.locks)await navigator.locks.request('herradura-mp3',{ifAvailable:true},lock=>{if(!lock)throw Error('A queue is running in another Studio tab.');return work()});else await work();
 }catch(e){message(e.message,true);if(share&&autoPilot&&!autoSuppressed)noteAutoFailure(e)}
 finally{current=null;running=handling=busyMix=mixRunning=false;$('mixStatus').dataset.result='1';paintJobs()}
 return true;
}
 resumeMix=processMix;
 $('mixStart').onclick=()=>{enableFromStart();return processMix(true)};$('mixLocal').onclick=()=>{enableFromStart();return processMix(false)};
 indexPublicTree=indexTree;
 void previewPublic();
}

function simpleStudio(){
 const main=$('studioMain'),convert=$('convert'),bulk=$('mix2');
 if(!main||!convert||!bulk)return;
 const left=convert.closest('.left');
 main.insertBefore(convert,bulk);
 if(left&&!left.children.length)left.remove();
 const grid=main.querySelector(':scope > .grid');
 if(grid){
  const details=document.createElement('details');details.id='advancedSetup';
  const summary=document.createElement('summary');summary.textContent='Advanced setup & connection details';
  grid.parentNode.insertBefore(details,grid);details.append(summary,grid);
 }
 const links=$('links'),instant=$('instant');
 const updateCount=()=>{
  const count=parseLinks(links.value).length;
  instant.textContent=count?'Download & Upload '+count+(count===1?' song':' songs'):'Download & Upload';
 };
 links.addEventListener('input',updateCount);
 links.addEventListener('keydown',event=>{if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){event.preventDefault();instant.click()}});
 const advanced=$('advancedSetup'),pairStatus=$('pairStatus');
 if(advanced&&pairStatus)new MutationObserver(()=>{if(/Connect (?:your|publishing)|Connection failed|Check section 01/i.test(pairStatus.textContent))advanced.open=true}).observe(pairStatus,{childList:true,subtree:true,characterData:true});
 updateCount();
}
setInterval(()=>{updateAutoStatus();void syncWakeLock();if(!document.hidden)void autoResume()},15000);
window.addEventListener('online',()=>{nextAutoTry=0;autoDelay=5000;updateAutoStatus();void autoResume()});
document.addEventListener('visibilitychange',()=>{void syncWakeLock();updateAutoStatus();if(!document.hidden)void autoResume()});
simpleStudio();render();paintJobs();void initializeAutoPilot();if(!document.getElementById('app')&&typeof KikeWorld!=='undefined')KikeWorld.rain();
})();
