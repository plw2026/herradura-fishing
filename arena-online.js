/* Authorized, approved-family Arena presence. No service-role keys, photos, or location data. */
const STATUSES=['Available','Invited','Choosing weapons','Ready','In match','Reconnecting'];
const cleanStatus=value=>STATUSES.includes(value)?value:'Available';
const randomCode=()=>{const a=new Uint32Array(2);crypto.getRandomValues(a);return Array.from(a,n=>n.toString(36).toUpperCase().padStart(6,'0')).join('').slice(0,6);};
const matchId=()=>crypto.randomUUID?crypto.randomUUID():'match-'+Date.now()+'-'+Math.random().toString(36).slice(2);

export function createArenaPresence(hooks={}){
  const config=window.KIKE_ARENA_CONFIG||{};
  let client=null,user=null,family=null,members=[],channel=null,readyPromise=null,joined=new Set(),previousOnline=new Set(),pairMessage='',status='Available',lastSent=0,refreshing=false;
  const state={status:'loading',user:null,friends:[],invites:[],message:'Checking private presence configuration…',pairMessage:''};
  const emit=()=>{try{hooks.onState?.({...state,user:state.user?{id:state.user.id}:null,friends:[...state.friends],invites:[...state.invites],pairMessage});}catch(_){}};
  const alert=text=>{try{hooks.onAlert?.(text);}catch(_){}};
  const api={refresh:()=>refresh(),setStatus,signIn,invite,respondInvite,createPairingCode,redeemPairingCode,dispose};
  if(!config.supabaseUrl||!config.supabaseAnonKey){state.status='unconfigured';state.message='Private presence not connected · authorized Supabase URL and public anon key required';queueMicrotask(emit);return api;}
  readyPromise=initialize().catch(error=>{state.status='error';state.message='Private presence not connected · '+error.message;emit();});
  async function initialize(){
    const {createClient}=await import('https://esm.run/@supabase/supabase-js@2.45.4');
    client=createClient(config.supabaseUrl,config.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},realtime:{params:{eventsPerSecond:4}}});
    const {data}=await client.auth.getSession();
    client.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;if(user)loadFamily();else{family=null;state.status='signed-out';state.friends=[];state.invites=[];emit();}});
    user=data.session?.user||null;
    if(!user){state.status='signed-out';state.message='Parent sign-in required';emit();return;}
    await loadFamily();
  }
  async function requireReady(){await readyPromise;if(!client)throw new Error('Private presence is not configured');const {data,error}=await client.auth.getUser();if(error||!data.user)throw new Error('Parent sign-in required');user=data.user;return user;}
  async function loadFamily(){
    const {data:membership,error}=await client.from('arena_family_members').select('family_id,role,nickname,avatar').eq('user_id',user.id).maybeSingle();
    if(error)throw error;family=membership||null;state.user={id:user.id};state.status='authenticated';
    if(!family){state.friends=[];state.invites=[];state.message='Approved family pairing required';emit();return;}
    subscribe();await setStatus(status);await refresh();
  }
  function subscribe(){
    if(channel)client.removeChannel(channel);previousOnline=new Set();
    channel=client.channel('arena-family-'+family.family_id+'-'+user.id,{config:{broadcast:{self:false}}})
      .on('postgres_changes',{event:'*',schema:'public',table:'arena_presence',filter:'family_id=eq.'+family.family_id},()=>refresh())
      .on('postgres_changes',{event:'*',schema:'public',table:'arena_invites',filter:'family_id=eq.'+family.family_id},payload=>{const row=payload.new;if(row?.status==='accepted')joinAccepted(row);refresh();})
      .subscribe(status=>{if(status==='CHANNEL_ERROR')alert('Private presence realtime unavailable; retrying on refresh');});
  }
  async function refresh(){
    if(!client||!user||!family||refreshing)return;refreshing=true;
    try{
      const {data:rows,error}=await client.from('arena_family_members').select('user_id,nickname,avatar,role').eq('family_id',family.family_id);if(error)throw error;members=rows||[];
      const ids=members.map(m=>m.user_id),since=new Date(Date.now()-45000).toISOString();
      const [{data:presence,error:pError},{data:invites,error:iError}]=await Promise.all([
        client.from('arena_presence').select('user_id,status,updated_at').in('user_id',ids.length?ids:['00000000-0000-0000-0000-000000000000']).gte('updated_at',since),
        client.from('arena_invites').select('*').eq('family_id',family.family_id).eq('status','pending').or('from_user.eq.'+user.id+',to_user.eq.'+user.id).order('created_at',{ascending:false}).limit(20)
      ]);if(pError)throw pError;if(iError)throw iError;
      const now=Date.now(),live=new Map((presence||[]).filter(p=>now-new Date(p.updated_at).getTime()<45000).map(p=>[p.user_id,cleanStatus(p.status)]));
      const pending=(invites||[]).filter(i=>new Date(i.expires_at).getTime()>now);
      const expired=(invites||[]).filter(i=>new Date(i.expires_at).getTime()<=now);for(const i of expired)client.rpc('arena_respond_invite',{invite_id:i.id,response:'expired'}).then(()=>{});
      const invitedIds=new Set(pending.flatMap(i=>[i.from_user,i.to_user]));
      state.friends=members.filter(m=>m.user_id!==user.id&&live.has(m.user_id)).map(m=>({id:m.user_id,nickname:String(m.nickname||'Family member').slice(0,24),avatar:m.avatar==='Mathias'?'Mathias':'Enzo',status:invitedIds.has(m.user_id)?'Invited':live.get(m.user_id)}));
      const names=new Map(members.map(m=>[m.user_id,m.nickname||'Family member']));state.invites=pending.map(i=>({id:i.id,direction:i.to_user===user.id?'incoming':'outgoing',fromNickname:names.get(i.from_user),toNickname:names.get(i.to_user),expiresAt:i.expires_at,roomCode:i.room_code,matchId:i.match_id}));
      const online=new Set(state.friends.map(f=>f.id));for(const f of state.friends)if(!previousOnline.has(f.id))alert(f.nickname+' is online');previousOnline=online;state.status='authenticated';state.message=family.role==='parent'?'Parent-approved family connected':'Approved family connected';emit();
    }catch(error){state.message='Presence refresh failed · '+error.message;emit();}finally{refreshing=false;}
  }
  async function setStatus(next){status=cleanStatus(next);if(!client||!user||!family)return;lastSent=Date.now();const {error}=await client.from('arena_presence').upsert({user_id:user.id,family_id:family.family_id,status,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)state.message='Presence update failed · '+error.message;}
  async function signIn(email){await requireReady().catch(()=>{});if(!client)throw new Error('Private presence is not configured');const {error}=await client.auth.signInWithOtp({email,options:{emailRedirectTo:config.redirectUrl||location.origin+location.pathname+'#arena'}});if(error){alert(error.message);return;}state.message='Secure sign-in link sent to the parent email';emit();}
  async function invite(toUser){await requireReady();if(!family)throw new Error('Approved family pairing required');const target=members.find(m=>m.user_id===toUser);if(!target)throw new Error('Only approved family members can be invited');const row={family_id:family.family_id,from_user:user.id,to_user:toUser,room_code:randomCode(),match_id:matchId(),status:'pending',expires_at:new Date(Date.now()+30000).toISOString()};const {error}=await client.from('arena_invites').insert(row);if(error){alert(error.message);return;}alert('Invite sent · expires in 30 seconds');await setStatus('Invited');await refresh();}
  async function respondInvite(id,response){await requireReady();const {data,error}=await client.rpc('arena_respond_invite',{invite_id:id,response});if(error){alert(error.message);return;}if(response==='accepted'&&data)joinAccepted(data);await refresh();}
  function joinAccepted(row){if(!row||!row.room_code||joined.has(row.match_id)||![row.from_user,row.to_user].includes(user.id))return;joined.add(row.match_id);setStatus('Choosing weapons');hooks.onInviteAccepted?.({roomCode:row.room_code,matchId:row.match_id,host:row.from_user===user.id});}
  async function createPairingCode(){await requireReady();if(!family){const {data,error}=await client.rpc('arena_bootstrap_family',{parent_nickname:'Parent'});if(error){alert(error.message);return;}family={family_id:data,role:'parent',nickname:'Parent',avatar:'Enzo'};subscribe();}const {data,error}=await client.rpc('arena_create_pairing_code');if(error){alert(error.message);return;}pairMessage='Pairing code '+data.code+' · expires '+new Date(data.expires_at).toLocaleTimeString()+' · share only with the approved family member';emit();await refresh();}
  async function redeemPairingCode(code){await requireReady();const {data,error}=await client.rpc('arena_redeem_pairing_code',{pairing_code:String(code||'').trim().toUpperCase()});if(error){pairMessage=error.message;alert(error.message);emit();return;}pairMessage='Family pairing approved';joined=new Set();await loadFamily();}
  function dispose(){clearInterval(api._heartbeat);clearInterval(api._prune);if(channel&&client)client.removeChannel(channel);channel=null;}
  api._heartbeat=setInterval(()=>{if(user&&family&&!document.hidden)setStatus(status);},15000);
  api._prune=setInterval(()=>{if(user&&family)refresh();},20000);
  return api;
}
