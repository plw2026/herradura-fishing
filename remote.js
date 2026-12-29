/* Control — a TV remote inside Kike World.
   Samsung (2016 and newer) and LG webOS are reached straight over the home Wi-Fi with a secure websocket.
   Samsung TVs can also be reached through SmartThings with a token kept only on this phone.
   Nothing is sent anywhere else. */
(() => {
  'use strict';
  if (window.KWRemote) return;

  /*DRIVERS*/
  const LG_PAIR = {"forcePairing":false,"pairingType":"PROMPT","manifest":{"manifestVersion":1,"appVersion":"1.1","signed":{"created":"20140509","appId":"com.lge.test","vendorId":"com.lge","localizedAppNames":{"":"LG Remote App","ko-KR":"\ub9ac\ubaa8\ucee8 \uc571","zxx-XX":"\u041b\u0413 R\u044d\u043cot\u044d A\u041f\u041f"},"localizedVendorNames":{"":"LG Electronics"},"permissions":["TEST_SECURE","CONTROL_INPUT_TEXT","CONTROL_MOUSE_AND_KEYBOARD","READ_INSTALLED_APPS","READ_LGE_SDX","READ_NOTIFICATIONS","SEARCH","WRITE_SETTINGS","WRITE_NOTIFICATION_ALERT","CONTROL_POWER","READ_CURRENT_CHANNEL","READ_RUNNING_APPS","READ_UPDATE_INFO","UPDATE_FROM_REMOTE_APP","READ_LGE_TV_INPUT_EVENTS","READ_TV_CURRENT_TIME"],"serial":"2f930e2d2cfe083771f68e4fe7bb07"},"permissions":["LAUNCH","LAUNCH_WEBAPP","APP_TO_APP","CLOSE","TEST_OPEN","TEST_PROTECTED","CONTROL_AUDIO","CONTROL_DISPLAY","CONTROL_INPUT_JOYSTICK","CONTROL_INPUT_MEDIA_RECORDING","CONTROL_INPUT_MEDIA_PLAYBACK","CONTROL_INPUT_TV","CONTROL_POWER","READ_APP_STATUS","READ_CURRENT_CHANNEL","READ_INPUT_DEVICE_LIST","READ_NETWORK_STATE","READ_RUNNING_APPS","READ_TV_CHANNEL_LIST","WRITE_NOTIFICATION_TOAST","READ_POWER_STATE","READ_COUNTRY_INFO","READ_SETTINGS","CONTROL_TV_SCREEN","CONTROL_TV_STANBY","CONTROL_FAVORITE_GROUP","CONTROL_USER_INFO","CHECK_BLUETOOTH_DEVICE","CONTROL_BLUETOOTH","CONTROL_TIMER_INFO","STB_INTERNAL_CONNECTION","CONTROL_RECORDING","READ_RECORDING_STATE","WRITE_RECORDING_LIST","READ_RECORDING_LIST","READ_RECORDING_SCHEDULE","WRITE_RECORDING_SCHEDULE","READ_STORAGE_DEVICE_LIST","READ_TV_PROGRAM_INFO","CONTROL_BOX_CHANNEL","READ_TV_ACR_AUTH_TOKEN","READ_TV_CONTENT_STATE","READ_TV_CURRENT_TIME","ADD_LAUNCHER_CHANNEL","SET_CHANNEL_SKIP","RELEASE_CHANNEL_SKIP","CONTROL_CHANNEL_BLOCK","DELETE_SELECT_CHANNEL","CONTROL_CHANNEL_GROUP","SCAN_TV_CHANNELS","CONTROL_TV_POWER","CONTROL_WOL"],"signatures":[{"signatureVersion":1,"signature":"eyJhbGdvcml0aG0iOiJSU0EtU0hBMjU2Iiwia2V5SWQiOiJ0ZXN0LXNpZ25pbmctY2VydCIsInNpZ25hdHVyZVZlcnNpb24iOjF9.hrVRgjCwXVvE2OOSpDZ58hR+59aFNwYDyjQgKk3auukd7pcegmE2CzPCa0bJ0ZsRAcKkCTJrWo5iDzNhMBWRyaMOv5zWSrthlf7G128qvIlpMT0YNY+n/FaOHE73uLrS/g7swl3/qH/BGFG2Hu4RlL48eb3lLKqTt2xKHdCs6Cd4RMfJPYnzgvI4BNrFUKsjkcu+WD4OO2A27Pq1n50cMchmcaXadJhGrOqH5YmHdOCj5NSHzJYrsW0HPlpuAx/ECMeIZYDh6RMqaFM2DXzdKX9NmmyqzJ3o/0lkk/N97gfVRLW5hA29yeAwaCViZNCP8iC9aO0q9fQojoa7NQnAtw=="}]}};
  const SS_APPS = { netflix: '3201907018807', youtube: '111299001912', prime: '3201910019365', disney: '3201901017640', spotify: '3201606009684' };
  const LG_APPS = { netflix: 'netflix', youtube: 'youtube.leanback.v4', prime: 'amazon', disney: 'com.disney.disneyplus-prod', spotify: 'spotify-beehive' };
  const SS_KEY = { power: 'KEY_POWER', source: 'KEY_SOURCE', mute: 'KEY_MUTE', up: 'KEY_UP', down: 'KEY_DOWN', left: 'KEY_LEFT', right: 'KEY_RIGHT', ok: 'KEY_ENTER', back: 'KEY_RETURN', home: 'KEY_HOME', menu: 'KEY_MENU', volUp: 'KEY_VOLUP', volDown: 'KEY_VOLDOWN', chUp: 'KEY_CHUP', chDown: 'KEY_CHDOWN', play: 'KEY_PLAY', pause: 'KEY_PAUSE', rew: 'KEY_REWIND', ff: 'KEY_FF', info: 'KEY_INFO', guide: 'KEY_GUIDE', exit: 'KEY_EXIT' };
  const LG_BTN = { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', ok: 'ENTER', back: 'BACK', home: 'HOME', menu: 'MENU', info: 'INFO', exit: 'EXIT', mute: 'MUTE', guide: 'GUIDE' };
  const LG_REQ = { volUp: 'ssap://audio/volumeUp', volDown: 'ssap://audio/volumeDown', chUp: 'ssap://tv/channelUp', chDown: 'ssap://tv/channelDown', play: 'ssap://media.controls/play', pause: 'ssap://media.controls/pause', rew: 'ssap://media.controls/rewind', ff: 'ssap://media.controls/fastForward', power: 'ssap://system/turnOff' };
  const ST_KEY = { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', ok: 'OK', back: 'BACK', home: 'HOME', menu: 'MENU' };
  const b64 = s => { try { return btoa(s); } catch (_) { return 'S2lrZSBXb3JsZA=='; } };

  // Every driver: connect(), close(), act(action, arg) -> Promise, inputs() -> Promise<[{id,label}]>, setInput(id).
  // on(state, why): state is 'connecting' | 'waiting' (accept on the TV) | 'ok' | 'error'; why says what went wrong.
  function Samsung(tv, on, save, WS) {
    let ws = null, ready = false, opened = false, q = [], gaveUp = false, timer = 0;
    const url = () => 'wss://' + tv.ip + ':8002/api/v2/channels/samsung.remote.control?name=' + b64('Kike World') + (tv.token ? '&token=' + encodeURIComponent(tv.token) : '');
    function connect() {
      close(true); gaveUp = false; opened = false; on('connecting');
      try { ws = new WS(url()); } catch (_) { on('error', 'blocked'); return; }
      const me = ws;
      timer = setTimeout(() => { if (me === ws && !opened) { gaveUp = true; try { me.close(); } catch (_) {} } }, 7000);
      me.onopen = () => { if (me !== ws) return; opened = true; clearTimeout(timer); on('waiting'); };
      me.onmessage = e => {
        if (me !== ws) return; let d; try { d = JSON.parse(e.data); } catch (_) { return; }
        if (d.event === 'ms.channel.connect') { ready = true; if (d.data && d.data.token) { tv.token = String(d.data.token); save(); } on('ok'); const o = q; q = []; o.forEach(send); }
        else if (d.event === 'ms.channel.unauthorized') { q = []; on('error', 'denied'); close(true); }
        else if (d.event === 'ms.channel.timeOut') { q = []; on('error', 'timeout'); close(true); }
      };
      me.onerror = () => {};
      me.onclose = () => { if (me !== ws) return; clearTimeout(timer); const was = ready; ws = null; ready = false; q = []; on('error', was ? 'closed' : opened ? 'denied' : 'unreachable'); };
    }
    function close(quiet) { clearTimeout(timer); const w = ws; ws = null; ready = false; if (w) { w.onclose = null; try { w.close(); } catch (_) {} } if (!quiet) q = []; }
    function send(o) { if (ready && ws) { ws.send(JSON.stringify(o)); return true; } q.push(o); if (q.length > 20) q.shift(); if (!ws) connect(); return false; }
    const key = k => send({ method: 'ms.remote.control', params: { Cmd: 'Click', DataOfCmd: k, Option: 'false', TypeOfRemote: 'SendRemoteKey' } });
    async function act(a, arg) {
      if (a === 'app') return send({ method: 'ms.channel.emit', params: { event: 'ed.apps.launch', to: 'host', data: { appId: SS_APPS[arg] || arg, action_type: 'DEEP_LINK' } } });
      if (a === 'num') return key('KEY_' + arg);
      if (!SS_KEY[a]) throw new Error('nokey');
      return key(SS_KEY[a]);
    }
    return { connect, close, act, inputs: null, get ready() { return ready; } };
  }

  function LG(tv, on, save, WS) {
    let ws = null, ready = false, opened = false, q = [], n = 0, cbs = {}, ptr = null, ptrReady = false, ptrQ = [], timer = 0, signed = true;
    const url = () => 'wss://' + tv.ip + ':3001';
    function connect() {
      close(true); opened = false; signed = true; on('connecting');
      try { ws = new WS(url()); } catch (_) { on('error', 'blocked'); return; }
      const me = ws;
      timer = setTimeout(() => { if (me === ws && !opened) { try { me.close(); } catch (_) {} } }, 7000);
      me.onopen = () => { if (me !== ws) return; opened = true; clearTimeout(timer); register(); };
      me.onmessage = e => { if (me === ws) msg(e.data); };
      me.onerror = () => {};
      me.onclose = () => { if (me !== ws) return; clearTimeout(timer); const was = ready; ws = null; ready = false; q = []; fail(); on('error', was ? 'closed' : opened ? 'denied' : 'unreachable'); };
    }
    function register() {
      const p = JSON.parse(JSON.stringify(LG_PAIR)); if (!signed) delete p.manifest.signed; if (tv.key) p['client-key'] = tv.key;
      ws.send(JSON.stringify({ type: 'register', id: 'reg' + (++n), payload: p }));
    }
    function msg(raw) {
      let d; try { d = JSON.parse(raw); } catch (_) { return; }
      if (String(d.id || '').startsWith('reg')) {
        if (d.type === 'registered' && d.payload && d.payload['client-key']) { tv.key = d.payload['client-key']; save(); ready = true; on('ok'); const o = q; q = []; o.forEach(f => f()); }
        else if (d.type === 'response' && d.payload && d.payload.pairingType === 'PROMPT') on('waiting');
        else if (d.type === 'error') { if (signed && /blacklisted/i.test(d.error || '')) { signed = false; register(); } else { q = []; on('error', 'denied'); close(true); } }
        return;
      }
      const cb = cbs[d.id]; if (!cb) return; delete cbs[d.id];
      if (d.type === 'error' || (d.payload && d.payload.returnValue === false)) cb[1](new Error(d.error || (d.payload && d.payload.errorText) || 'error')); else cb[0](d.payload || {});
    }
    function fail() { for (const k of Object.keys(cbs)) { cbs[k][1](new Error('closed')); delete cbs[k]; } if (ptr) { try { ptr.close(); } catch (_) {} } ptr = null; ptrReady = false; ptrQ = []; }
    function req(uri, payload) {
      return new Promise((res, rej) => {
        const go = () => { const id = 'q' + (++n); cbs[id] = [res, rej]; setTimeout(() => { if (cbs[id]) { delete cbs[id]; rej(new Error('timeout')); } }, 6000); ws.send(JSON.stringify({ type: 'request', id, uri, payload: payload || {} })); };
        if (ready && ws) go(); else { q.push(go); if (!ws) connect(); }
      });
    }
    async function button(name) {
      const line = 'type:button\nname:' + name + '\n\n';
      if (ptr && ptrReady) { ptr.send(line); return; }
      ptrQ.push(line); if (ptr) return;
      ptr = { close() {} };
      try {
        const r = await req('ssap://com.webos.service.networkinput/getPointerInputSocket');
        let path = String(r.socketPath || ''); if (!path) throw new Error('nosocket');
        path = path.replace(/^ws:\/\/([^/:]+):3000/, 'wss://$1:3001');
        if (!/^wss:\/\//.test(path)) throw new Error('insecure');
        const s = new WS(path); ptr = s;
        s.onopen = () => { if (ptr !== s) return; ptrReady = true; const o = ptrQ; ptrQ = []; o.forEach(l => s.send(l)); };
        s.onclose = () => { if (ptr === s) { ptr = null; ptrReady = false; } };
        s.onerror = () => {};
      } catch (e) { ptr = null; ptrQ = []; throw e; }
    }
    function close(quiet) { clearTimeout(timer); const w = ws; ws = null; ready = false; fail(); if (w) { w.onclose = null; try { w.close(); } catch (_) {} } if (!quiet) q = []; }
    async function act(a, arg) {
      if (a === 'app') return req('ssap://system.launcher/launch', { id: LG_APPS[arg] || arg });
      if (a === 'num') return button(String(arg));
      if (a === 'source') return 'sheet';
      if (a === 'volUp' || a === 'volDown' || LG_REQ[a]) return req(LG_REQ[a]);
      if (LG_BTN[a]) return button(LG_BTN[a]);
      throw new Error('nokey');
    }
    async function inputs() { const r = await req('ssap://tv/getExternalInputList'); return (r.devices || []).map(d => ({ id: d.id, label: d.label || d.id, on: !!d.connected })); }
    const setInput = id => req('ssap://tv/switchInput', { inputId: id });
    return { connect, close, act, inputs, setInput, get ready() { return ready; } };
  }

  function ST(tv, on, save, _WS, getToken, FETCH) {
    let ready = false, chan = '', chanT = 0;
    const base = 'https://api.smartthings.com/v1';
    async function api(path, body) {
      const tok = getToken(); if (!tok) { const e = new Error('token'); e.why = 'token'; throw e; }
      let r;
      try { r = await FETCH(base + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + tok }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined }); }
      catch (_) { const e = new Error('net'); e.why = 'net'; throw e; }
      if (r.status === 401) { const e = new Error('token'); e.why = 'token'; throw e; }
      if (r.status === 403) { const e = new Error('perm'); e.why = 'perm'; throw e; }
      if (r.status === 404) { const e = new Error('gone'); e.why = 'gone'; throw e; }
      if (r.status === 409 || r.status === 422) { const e = new Error('offline'); e.why = 'offline'; throw e; }
      if (!r.ok) { const e = new Error('http ' + r.status); e.why = 'http'; throw e; }
      const txt = await r.text(); try { return txt ? JSON.parse(txt) : {}; } catch (_) { return {}; }
    }
    const cmd = (capability, command, args) => api('/devices/' + tv.dev + '/commands', { commands: [{ component: 'main', capability, command, arguments: args || [] }] });
    const st = cap => api('/devices/' + tv.dev + '/components/main/capabilities/' + cap + '/status');
    async function connect() {
      on('connecting');
      try { await api('/devices/' + tv.dev + '/health'); ready = true; on('ok'); }
      catch (e) { ready = false; on('error', e.why === 'net' ? 'cloud' : e.why || 'cloud'); }
    }
    async function wrap(p) { try { const r = await p; if (!ready) { ready = true; on('ok'); } return r; } catch (e) { ready = false; on('error', e.why === 'net' ? 'cloud' : e.why || 'cloud'); throw e; } }
    async function act(a, arg) {
      if (ST_KEY[a]) return wrap(cmd('samsungvd.remoteControl', 'send', [ST_KEY[a]]));
      if (a === 'power') { let s = 'off'; try { s = ((await st('switch')).switch || {}).value || 'off'; } catch (_) {} return wrap(cmd('switch', s === 'on' ? 'off' : 'on')); }
      if (a === 'mute') { let m = 'unmuted'; try { m = ((await st('audioMute')).mute || {}).value || 'unmuted'; } catch (_) {} return wrap(cmd('audioMute', m === 'muted' ? 'unmute' : 'mute')); }
      if (a === 'volUp' || a === 'volDown') return wrap(cmd('audioVolume', a === 'volUp' ? 'volumeUp' : 'volumeDown'));
      if (a === 'chUp' || a === 'chDown') return wrap(cmd('tvChannel', a === 'chUp' ? 'channelUp' : 'channelDown'));
      if (a === 'play' || a === 'pause') return wrap(cmd('mediaPlayback', a));
      if (a === 'rew' || a === 'ff') return wrap(cmd('mediaPlayback', a === 'rew' ? 'rewind' : 'fastForward'));
      if (a === 'app') return wrap(cmd('custom.launchapp', 'launchApp', [SS_APPS[arg] || arg]));
      if (a === 'num') { chan += String(arg); clearTimeout(chanT); const c = chan; chanT = setTimeout(() => { chan = ''; wrap(cmd('tvChannel', 'setTvChannel', [c])).catch(() => {}); }, 1300); return 'typing'; }
      if (a === 'source') return 'sheet';
      throw new Error('nokey');
    }
    async function inputs() {
      let list = [];
      try { const s = await st('samsungvd.mediaInputSource'); const m = (s.supportedInputSourcesMap || {}).value || []; list = m.map(x => ({ id: x.id, label: x.name || x.id, cap: 'samsungvd.mediaInputSource' })); } catch (_) {}
      if (!list.length) { const s = await wrap(st('mediaInputSource')); list = (((s.supportedInputSources || {}).value) || []).map(x => ({ id: x, label: x, cap: 'mediaInputSource' })); }
      return list;
    }
    const setInput = (id, cap) => wrap(cmd(cap || 'mediaInputSource', 'setInputSource', [id]));
    function close() {}
    return { connect, close, act, inputs, setInput, get ready() { return ready; } };
  }
  async function stDevices(tok, FETCH) {
    let r;
    try { r = await FETCH('https://api.smartthings.com/v1/devices', { headers: { Authorization: 'Bearer ' + tok } }); }
    catch (_) { const e = new Error('net'); e.why = 'cloud'; throw e; }
    if (r.status === 401) { const e = new Error('token'); e.why = 'token'; throw e; }
    if (r.status === 403) { const e = new Error('perm'); e.why = 'perm'; throw e; }
    if (!r.ok) { const e = new Error('http'); e.why = 'http'; throw e; }
    const d = await r.json();
    return (d.items || []).filter(x => {
      const caps = ((x.components || [])[0] || {}).capabilities || [];
      const ids = caps.map(c => c.id);
      return ids.includes('samsungvd.remoteControl') || ids.includes('tvChannel') || /tv/i.test(x.ocfDeviceType || '') || ((x.ocf || {}).ocfDeviceType || '') === 'oic.d.tv';
    }).map(x => ({ id: x.deviceId, name: x.label || x.name || 'TV' }));
  }
  /*END*/
  window.KWRemoteDrivers = { Samsung, LG, ST, stDevices };

  const main = document.querySelector('main'); if (!main) return;
  let sec = document.getElementById('v-tv');
  if (!sec) { sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-tv'; main.appendChild(sec); }
  if (!document.getElementById('tvStyle')) { const l = document.createElement('link'); l.id = 'tvStyle'; l.rel = 'stylesheet'; l.href = 'remote.css?v=3'; document.head.appendChild(l); }

  const es = () => (document.documentElement.lang || 'es').startsWith('es'), t = (e, s) => es() ? s : e;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const KEY = 'kw.tv.v1';
  let S = { tvs: [], cur: '', st: '' };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.tvs)) S = Object.assign(S, s); } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };
  const curTv = () => S.tvs.find(x => x.id === S.cur) || S.tvs[0] || null;

  const BRAND = { samsung: ['Samsung', 'Samsung'], lg: ['LG', 'LG'], st: ['Samsung · SmartThings', 'Samsung · SmartThings'] };
  const I = {
    power: '<path d="M12 3v8"/><path d="M6.6 6.6a7.6 7.6 0 1 0 10.8 0"/>',
    source: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M12 9v5m-2.5-2.5L12 14l2.5-2.5M9 20h6"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5m0-5-5 5"/>',
    back: '<path d="M9 7 4.5 11.5 9 16"/><path d="M5 11.5h9.5a5 5 0 0 1 0 10H12"/>',
    home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    play: '<path d="M7 5.5v13l11-6.5z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
    rew: '<path d="M11.5 6 4 12l7.5 6zM20 6l-7.5 6 7.5 6z"/>', ff: '<path d="M12.5 6 20 12l-7.5 6zM4 6l7.5 6L4 18z"/>',
    nums: '<path d="M5 6h.01M12 6h.01M19 6h.01M5 12h.01M12 12h.01M19 12h.01M5 18h.01M12 18h.01M19 18h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    tv: '<rect x="3" y="4.5" width="18" height="12.5" rx="2.5"/><path d="M8.5 20.5h7M12 17v3.5"/>',
    wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.3a9.5 9.5 0 0 1 13 0M8.6 15.6a5 5 0 0 1 6.8 0M12 19.5h.01"/>',
    cloud: '<path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.1 4.7 4.7 0 0 0 7 18.5z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>'
  };
  const ic = (n, c) => '<svg viewBox="0 0 24 24" aria-hidden="true"' + (c ? ' class="' + c + '"' : '') + '>' + (I[n] || '') + '</svg>';
  const APPS = [['netflix', 'Netflix', '#e50914'], ['youtube', 'YouTube', '#ff0033'], ['prime', 'Prime Video', '#1aa8e0'], ['disney', 'Disney+', '#1b3cba'], ['spotify', 'Spotify', '#1db954']];

  let drv = null, drvFor = '', state = 'idle', why = '', sheet = '', showNums = false, busy = false;
  function onState(s, w) { state = s; why = w || ''; paintStatus(); }
  function driver() {
    const tv = curTv(); if (!tv) return null;
    const sig = tv.id + '|' + tv.brand + '|' + tv.ip + '|' + (tv.dev || '');
    if (drv && drvFor === sig) return drv;
    if (drv) drv.close();
    const Ctor = tv.brand === 'lg' ? LG : tv.brand === 'st' ? ST : Samsung;
    drv = Ctor(tv, onState, save, window.WebSocket, () => S.st, (u, o) => fetch(u, o)); drvFor = sig; state = 'idle'; why = '';
    return drv;
  }
  function dropDriver() { if (drv) drv.close(); drv = null; drvFor = ''; state = 'idle'; why = ''; }

  function statusText() {
    const tv = curTv(); if (!tv) return ['', ''];
    if (state === 'ok') return ['ok', t('Connected', 'Conectada')];
    if (state === 'connecting') return ['busy', t('Connecting…', 'Conectando…')];
    if (state === 'waiting') return ['wait', tv.brand === 'st' ? t('Connecting…', 'Conectando…') : t('Accept “Allow” on the TV', 'Acepta “Permitir” en la TV')];
    if (state === 'error') {
      const m = {
        unreachable: t('Can’t reach the TV', 'No encuentro la TV'), blocked: t('This phone blocked the connection', 'Este teléfono bloqueó la conexión'),
        denied: t('The TV said no', 'La TV no dio permiso'), timeout: t('Nobody answered on the TV', 'Nadie aceptó en la TV'), closed: t('Connection lost', 'Se perdió la conexión'),
        token: t('The SmartThings token is missing or expired', 'Falta el token de SmartThings o ya venció'), perm: t('The token can’t control devices', 'El token no puede controlar aparatos'),
        cloud: t('Can’t reach SmartThings', 'No se pudo llegar a SmartThings'), offline: t('The TV is off or offline in SmartThings', 'La TV está apagada o desconectada en SmartThings'), gone: t('This TV is no longer in SmartThings', 'Esta TV ya no está en SmartThings'), http: t('SmartThings answered with an error', 'SmartThings respondió con un error')
      };
      return ['bad', m[why] || t('Not connected', 'Sin conexión')];
    }
    return ['idle', t('Tap a button to connect', 'Toca un botón para conectar')];
  }
  function helpFor() {
    const tv = curTv(); if (!tv || state !== 'error') return '';
    if (tv.brand === 'st') {
      if (why === 'token' || why === 'perm') return t('Make a new token (it lasts 24 hours) and paste it in the TV settings.', 'Crea un token nuevo (dura 24 horas) y pégalo en los ajustes de la TV.');
      if (why === 'offline') return t('Turn the TV on with its own remote once, then try again.', 'Prende la TV con su control una vez y vuelve a intentar.');
      return t('Check the internet and try again.', 'Revisa el internet y vuelve a intentar.');
    }
    if (why === 'denied' || why === 'timeout') return t('Try again and choose “Allow” on the TV screen when it asks.', 'Vuelve a intentar y escoge “Permitir” en la pantalla de la TV cuando pregunte.');
    if (why === 'unreachable' || why === 'blocked') return t('Check the TV is on, on the same Wi-Fi, and the address is right. Then tap “Trust the TV” and accept the warning once. If it still fails, the iPhone is blocking the TV’s own certificate: use SmartThings for Samsung.', 'Revisa que la TV esté prendida, en el mismo Wi-Fi y que la dirección esté bien. Luego toca “Confiar en la TV” y acepta el aviso una vez. Si sigue sin conectar, el iPhone está bloqueando el certificado de la TV: usa SmartThings para Samsung.');
    return '';
  }

  function paintStatus() {
    const el = sec.querySelector('.tvState'); if (!el) return;
    const [cls, txt] = statusText(), help = helpFor(), tv = curTv();
    el.className = 'tvState ' + cls;
    el.innerHTML = '<span class="tvDot"></span><span class="tvStTxt">' + esc(txt) + '</span>' + (state === 'error' ? '<button class="tvMini" data-a="retry">' + t('Try again', 'Reintentar') + '</button>' : state === 'idle' ? '<button class="tvMini" data-a="retry">' + t('Connect', 'Conectar') + '</button>' : '');
    const h = sec.querySelector('.tvHelp');
    if (h) { h.hidden = !help; h.innerHTML = help ? '<p>' + esc(help) + '</p>' + (tv && tv.brand !== 'st' && (why === 'unreachable' || why === 'blocked') ? '<button class="tvGhost" data-a="trust">' + ic('check') + t('Trust the TV', 'Confiar en la TV') + '</button>' : '') : ''; }
  }

  function remoteHtml() {
    const tv = curTv();
    const k = (a, icon, label, cls) => '<button class="tvK ' + (cls || '') + '" data-k="' + a + '" aria-label="' + esc(label) + '">' + (icon ? ic(icon) : '') + '</button>';
    const nums = showNums ? '<div class="tvNums">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, ''].map(n => n === '' ? '<span></span>' : '<button class="tvK tvN" data-k="num" data-arg="' + n + '">' + n + '</button>').join('') + '</div>' : '';
    return '<div class="tvRemote">' +
      '<div class="tvTop">' + k('power', 'power', t('Power', 'Encender o apagar'), 'tvPower') + k('source', 'source', t('Input', 'Entrada')) + k('mute', 'mute', t('Mute', 'Silencio')) + '</div>' +
      '<div class="tvPad"><div class="tvRing">' + k('up', 'up', t('Up', 'Arriba'), 'tvU') + k('left', 'left', t('Left', 'Izquierda'), 'tvL') + '<button class="tvOk" data-k="ok" aria-label="OK">OK</button>' + k('right', 'right', t('Right', 'Derecha'), 'tvR') + k('down', 'down', t('Down', 'Abajo'), 'tvD') + '</div></div>' +
      '<div class="tvRow3">' + k('back', 'back', t('Back', 'Atrás')) + k('home', 'home', t('Home', 'Inicio')) + k('menu', 'menu', t('Menu', 'Menú')) + '</div>' +
      '<div class="tvRockers"><div class="tvRock"><button class="tvK" data-k="volUp" aria-label="' + t('Volume up', 'Subir volumen') + '">' + ic('plus') + '</button><span>VOL</span><button class="tvK" data-k="volDown" aria-label="' + t('Volume down', 'Bajar volumen') + '">' + ic('minus') + '</button></div>' +
      '<button class="tvK tvNumBtn' + (showNums ? ' tvSel' : '') + '" data-a="nums" aria-label="' + t('Numbers', 'Números') + '">' + ic('nums') + '<small>123</small></button>' +
      '<div class="tvRock"><button class="tvK" data-k="chUp" aria-label="' + t('Channel up', 'Canal arriba') + '">' + ic('up') + '</button><span>CH</span><button class="tvK" data-k="chDown" aria-label="' + t('Channel down', 'Canal abajo') + '">' + ic('down') + '</button></div></div>' +
      nums +
      '<div class="tvMedia">' + k('rew', 'rew', t('Rewind', 'Atrasar')) + k('play', 'play', t('Play', 'Reproducir')) + k('pause', 'pause', t('Pause', 'Pausa')) + k('ff', 'ff', t('Forward', 'Adelantar')) + '</div>' +
      '<div class="tvApps">' + APPS.map(([id, name, c]) => '<button class="tvApp" data-k="app" data-arg="' + id + '" style="--c:' + c + '">' + esc(name) + '</button>').join('') + '</div>' +
      '</div>';
  }

  function emptyHtml() {
    return '<div class="tvEmpty"><div class="tvGlow">' + ic('tv') + '</div><h3>' + t('Add your TV', 'Agrega tu TV') + '</h3><p>' + t('Pick how to reach it. The phone and the TV have to be on the same Wi-Fi, except with SmartThings.', 'Escoge cómo llegar a ella. El teléfono y la TV tienen que estar en el mismo Wi-Fi, menos con SmartThings.') + '</p>' + brandTiles() + '</div>';
  }
  function brandTiles() {
    return '<div class="tvBrands">' +
      '<button data-a="add" data-b="samsung">' + ic('wifi') + '<b>Samsung</b><small>' + t('Wi-Fi · 2016 and newer', 'Wi-Fi · 2016 en adelante') + '</small></button>' +
      '<button data-a="add" data-b="lg">' + ic('wifi') + '<b>LG</b><small>' + t('Wi-Fi · webOS', 'Wi-Fi · webOS') + '</small></button>' +
      '<button data-a="add" data-b="st">' + ic('cloud') + '<b>Samsung · SmartThings</b><small>' + t('By internet, with a token', 'Por internet, con un token') + '</small></button>' +
      '<button data-a="others">' + ic('info') + '<b>' + t('Panasonic, Roku, Sony…', 'Panasonic, Roku, Sony…') + '</b><small>' + t('See what works', 'Ver qué funciona') + '</small></button>' +
      '</div>';
  }

  function render() {
    const tv = curTv();
    let h = '<div class="tvWrap"><div class="tvHead"><div><small>' + t('TV remote', 'Control de TV') + '</small><h2>' + t('Remote', 'Control') + '</h2></div>';
    if (tv) h += '<button class="tvPick" data-a="tvs">' + ic('tv') + '<span>' + esc(tv.name) + '</span></button><button class="tvIcon" data-a="edit" aria-label="' + t('TV settings', 'Ajustes de la TV') + '">' + ic('gear') + '</button>';
    h += '</div>';
    if (!tv) h += emptyHtml();
    else h += '<div class="tvState"></div><div class="tvHelp" hidden></div>' + remoteHtml() + '<p class="tvNote">' + esc(noteFor(tv)) + '</p>';
    h += '</div><div class="tvSheetBg" hidden></div><div class="tvSheet" hidden></div>';
    sec.innerHTML = h; paintStatus();
    if (sheet) openSheet(sheet);
  }
  function noteFor(tv) {
    if (tv.brand === 'samsung') return t('Power only turns the TV off. To turn it on from the phone, use SmartThings.', 'El botón de encender solo apaga la TV. Para prenderla desde el teléfono usa SmartThings.');
    if (tv.brand === 'lg') return t('Power only turns the TV off; LG can’t be turned on from a web app.', 'El botón de encender solo apaga la TV; una app web no puede prender una LG.');
    return t('SmartThings goes through the internet, so each tap takes a moment.', 'SmartThings va por internet, así que cada toque tarda un momento.');
  }

  // Sheets
  function openSheet(kind, data) {
    sheet = kind;
    const bg = sec.querySelector('.tvSheetBg'), sh = sec.querySelector('.tvSheet'); if (!sh) return;
    let h = '<div class="tvGrab"></div><button class="tvX" data-a="close" aria-label="' + t('Close', 'Cerrar') + '">' + ic('close') + '</button>';
    if (kind === 'tvs') {
      h += '<h3>' + t('Your TVs', 'Tus TVs') + '</h3><div class="tvList">' + S.tvs.map(x => '<button data-a="use" data-id="' + x.id + '" class="' + (x.id === (curTv() || {}).id ? 'tvCur' : '') + '">' + ic(x.brand === 'st' ? 'cloud' : 'wifi') + '<span><b>' + esc(x.name) + '</b><small>' + esc(BRAND[x.brand][es() ? 1 : 0]) + (x.ip ? ' · ' + esc(x.ip) : '') + '</small></span>' + (x.id === (curTv() || {}).id ? ic('check', 'tvTick') : '') + '</button>').join('') + '</div><h4>' + t('Add another', 'Agregar otra') + '</h4>' + brandTiles();
    } else if (kind === 'add' || kind === 'edit') {
      const tv = kind === 'edit' ? curTv() : { brand: data, name: '', ip: '' };
      const b = tv.brand;
      h += '<h3>' + (kind === 'edit' ? esc(tv.name) : BRAND[b][es() ? 1 : 0]) + '</h3>';
      h += '<label class="tvF"><span>' + t('Name', 'Nombre') + '</span><input name="name" value="' + esc(tv.name) + '" placeholder="' + t('Living room', 'Sala') + '" autocomplete="off"></label>';
      if (b !== 'st') {
        h += '<label class="tvF"><span>' + t('TV address (IP)', 'Dirección de la TV (IP)') + '</span><input name="ip" value="' + esc(tv.ip) + '" placeholder="192.168.1.20" inputmode="decimal" autocomplete="off"></label>';
        h += '<div class="tvTip"><b>' + t('Where to find it', 'Dónde encontrarla') + '</b><p>' + (b === 'samsung' ? t('On the TV: Settings → General → Network → Network Status → IP Settings.', 'En la TV: Configuración → General → Red → Estado de red → Configuración IP.') : t('On the TV: Settings → General (or Network) → Wi-Fi → Advanced Wi-Fi settings.', 'En la TV: Configuración → General (o Red) → Wi-Fi → Configuración avanzada de Wi-Fi.')) + '</p></div>';
        h += '<div class="tvTip"><b>' + t('First time', 'La primera vez') + '</b><p>' + t('Tap “Trust the TV”, accept the warning, come back and tap Save. The TV then asks to allow Kike World: choose Allow.', 'Toca “Confiar en la TV”, acepta el aviso, regresa y toca Guardar. La TV preguntará si permite Kike World: escoge Permitir.') + '</p><button class="tvGhost" data-a="trustForm">' + ic('check') + t('Trust the TV', 'Confiar en la TV') + '</button></div>';
      } else {
        h += '<label class="tvF"><span>' + t('SmartThings token', 'Token de SmartThings') + '</span><input name="tok" value="' + esc(S.st) + '" placeholder="xxxxxxxx-xxxx-…" autocomplete="off" autocapitalize="off" spellcheck="false"></label>';
        h += '<div class="tvTip"><b>' + t('How to get it', 'Cómo sacarlo') + '</b><p>' + t('Your Samsung TV has to be in the SmartThings app. Then open account.smartthings.com/tokens, sign in with the same Samsung account, make a token with Devices allowed, and paste it here. New tokens last 24 hours, so this needs a new one each day.', 'Tu TV Samsung tiene que estar en la app SmartThings. Luego abre account.smartthings.com/tokens, entra con la misma cuenta Samsung, crea un token con permiso de Dispositivos y pégalo aquí. Los tokens nuevos duran 24 horas, así que hay que poner uno nuevo cada día.') + '</p></div>';
        h += '<button class="tvGhost" data-a="stFind">' + ic('cloud') + t('Find my TVs', 'Buscar mis TVs') + '</button><div class="tvFound"></div>';
        if (tv.dev) h += '<input type="hidden" name="dev" value="' + esc(tv.dev) + '">';
      }
      h += '<p class="tvErr" hidden></p><div class="tvBtns"><button class="tvMain" data-a="saveTv" data-mode="' + kind + '" data-b="' + b + '">' + t('Save', 'Guardar') + '</button>' + (kind === 'edit' ? '<button class="tvGhost danger" data-a="delTv">' + ic('trash') + t('Remove', 'Quitar') + '</button>' : '') + '</div>';
      h += '<p class="tvSmall">' + t('Saved only on this phone.', 'Se guarda solo en este teléfono.') + '</p>';
    } else if (kind === 'inputs') {
      h += '<h3>' + t('Input', 'Entrada') + '</h3><div class="tvList tvInputs"><p class="tvSmall">' + t('Loading…', 'Cargando…') + '</p></div>';
    } else if (kind === 'others') {
      h += '<h3>' + t('Other TVs', 'Otras TVs') + '</h3><p class="tvLead">' + t('A web app on iPhone can only talk to a TV over a secure connection. These TVs only offer a plain one on the home Wi-Fi, so iPhone blocks it. Their own free apps work today:', 'Una app web en iPhone solo puede hablar con la TV por una conexión segura. Estas TVs solo ofrecen una conexión simple en el Wi-Fi de la casa, y el iPhone la bloquea. Sus propias apps gratis funcionan hoy:') + '</p>' +
        '<div class="tvOther">' + [
          ['Panasonic', t('“Panasonic TV Remote 3” app. If it is a Fire TV or Google TV model, use that app instead.', 'App “Panasonic TV Remote 3”. Si es modelo Fire TV o Google TV, usa esa app.')],
          ['Roku · TCL · Hisense Roku', t('“The Roku App”.', 'App “The Roku App”.')],
          ['Google TV · Android TV · Sony · TCL', t('“Google TV” app (or the remote inside Google Home).', 'App “Google TV” (o el control dentro de Google Home).')],
          ['Fire TV', t('“Amazon Fire TV” app.', 'App “Amazon Fire TV”.')],
          ['Apple TV', t('Control Center on the iPhone: Apple TV Remote.', 'Centro de control del iPhone: Control de Apple TV.')],
          ['Vizio', t('“Vizio Mobile” app.', 'App “Vizio Mobile”.')]
        ].map(([n, d]) => '<div><b>' + esc(n) + '</b><p>' + esc(d) + '</p></div>').join('') + '</div>' +
        '<div class="tvTip"><b>' + t('To control all of them from Kike World', 'Para controlarlas todas desde Kike World') + '</b><p>' + t('It needs one of two things: a small helper left running on a computer at home, or Kike World as a real App Store app.', 'Se necesita una de dos cosas: un pequeño ayudante prendido en una computadora de la casa, o Kike World como app de verdad en la App Store.') + '</p></div>';
    }
    sh.innerHTML = h; sh.hidden = false; bg.hidden = false; requestAnimationFrame(() => { sh.classList.add('show'); bg.classList.add('show'); });
    if (kind === 'inputs') loadInputs();
  }
  function closeSheet() { sheet = ''; const bg = sec.querySelector('.tvSheetBg'), sh = sec.querySelector('.tvSheet'); if (sh) { sh.classList.remove('show'); bg.classList.remove('show'); setTimeout(() => { if (!sheet) { sh.hidden = true; bg.hidden = true; } }, 220); } }
  async function loadInputs() {
    const box = sec.querySelector('.tvInputs'), d = driver(); if (!box || !d) return;
    if (!d.inputs) { box.innerHTML = ''; return; }
    try {
      const list = await d.inputs();
      box.innerHTML = list.length ? list.map(x => '<button data-a="input" data-id="' + esc(x.id) + '" data-cap="' + esc(x.cap || '') + '">' + ic('source') + '<span><b>' + esc(x.label) + '</b></span></button>').join('') : '<p class="tvSmall">' + t('The TV did not list any inputs.', 'La TV no mostró entradas.') + '</p>';
    } catch (_) { box.innerHTML = '<p class="tvSmall">' + t('Could not read the inputs. Check the connection.', 'No pude leer las entradas. Revisa la conexión.') + '</p>'; }
  }

  function ipOk(ip) { return /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(ip) && ip.split('.').every(n => +n <= 255); }
  function trustUrl(brand, ip) { return brand === 'lg' ? 'https://' + ip + ':3001/' : 'https://' + ip + ':8002/api/v2/'; }
  function formErr(msg) { const e = sec.querySelector('.tvErr'); if (e) { e.hidden = !msg; e.textContent = msg || ''; } }

  async function stFind() {
    const tokEl = sec.querySelector('.tvSheet [name=tok]'), box = sec.querySelector('.tvFound'); if (!tokEl || !box) return;
    const tok = tokEl.value.trim(); if (!tok) { formErr(t('Paste the token first.', 'Primero pega el token.')); return; }
    formErr(''); box.innerHTML = '<p class="tvSmall">' + t('Looking…', 'Buscando…') + '</p>';
    try {
      const list = await stDevices(tok, (u, o) => fetch(u, o));
      const curDev = (sec.querySelector('.tvSheet [name=dev]') || {}).value || '';
      box.innerHTML = list.length ? '<div class="tvList">' + list.map((x, i) => '<label class="tvRadio"><input type="radio" name="devpick" value="' + esc(x.id) + '" data-name="' + esc(x.name) + '"' + ((curDev ? x.id === curDev : i === 0) ? ' checked' : '') + '><span>' + ic('tv') + '<b>' + esc(x.name) + '</b></span></label>').join('') + '</div>' : '<p class="tvSmall">' + t('No TVs found in this SmartThings account.', 'No encontré TVs en esta cuenta de SmartThings.') + '</p>';
    } catch (e) {
      box.innerHTML = '';
      formErr(e.why === 'token' ? t('SmartThings says the token is wrong or expired.', 'SmartThings dice que el token está mal o ya venció.') : e.why === 'perm' ? t('That token has no permission for devices.', 'Ese token no tiene permiso para dispositivos.') : t('Could not reach SmartThings from this phone.', 'No se pudo llegar a SmartThings desde este teléfono.'));
    }
  }

  function saveTv(mode, b) {
    const f = n => (sec.querySelector('.tvSheet [name=' + n + ']') || {}).value;
    const name = (f('name') || '').trim();
    let tv = mode === 'edit' ? curTv() : { id: uid(), brand: b };
    if (b === 'st') {
      const tok = (f('tok') || '').trim(), pick = sec.querySelector('.tvSheet [name=devpick]:checked');
      const dev = pick ? pick.value : f('dev');
      if (!tok) return formErr(t('Paste the token.', 'Pega el token.'));
      if (!dev) return formErr(t('Tap “Find my TVs” and pick one.', 'Toca “Buscar mis TVs” y escoge una.'));
      S.st = tok; tv.dev = dev; tv.name = name || (pick && pick.dataset.name) || tv.name || 'TV';
    } else {
      const ip = (f('ip') || '').trim();
      if (!ipOk(ip)) return formErr(t('Write the address like 192.168.1.20.', 'Escribe la dirección así: 192.168.1.20.'));
      if (tv.ip && tv.ip !== ip) { delete tv.token; delete tv.key; }
      tv.ip = ip; tv.name = name || tv.name || (b === 'lg' ? 'LG' : 'Samsung');
    }
    if (mode !== 'edit') S.tvs.push(tv);
    S.cur = tv.id; save(); dropDriver(); sheet = ''; render();
    const d = driver(); if (d) d.connect();
  }

  // Presses, with repeat while held for volume, channel and arrows
  const REPEAT = new Set(['volUp', 'volDown', 'up', 'down', 'left', 'right', 'chUp', 'chDown']);
  let holdT = 0, holdI = 0;
  async function press(btn) {
    const a = btn.dataset.k, arg = btn.dataset.arg; const d = driver(); if (!d) return;
    btn.classList.remove('tvHit'); void btn.offsetWidth; btn.classList.add('tvHit');
    try {
      const r = await d.act(a, arg);
      if (r === 'sheet') openSheet('inputs');
    } catch (e) { if (e && e.message === 'nokey') toast(t('This TV has no such button here', 'Esta TV no tiene ese botón aquí')); }
  }
  function stopHold() { clearTimeout(holdT); clearInterval(holdI); holdT = holdI = 0; }
  sec.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-k]'); if (!b || !sec.contains(b)) return;
    press(b);
    if (REPEAT.has(b.dataset.k) && (curTv() || {}).brand !== 'st') { stopHold(); holdT = setTimeout(() => { holdI = setInterval(() => press(b), 170); }, 450); }
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => sec.addEventListener(ev, stopHold));
  sec.addEventListener('contextmenu', e => { if (e.target.closest('[data-k]')) e.preventDefault(); });

  sec.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) { if (e.target.classList.contains('tvSheetBg')) closeSheet(); return; }
    const a = b.dataset.a;
    if (a === 'close') closeSheet();
    else if (a === 'tvs') openSheet('tvs');
    else if (a === 'edit') openSheet('edit');
    else if (a === 'add') openSheet('add', b.dataset.b);
    else if (a === 'others') openSheet('others');
    else if (a === 'use') { S.cur = b.dataset.id; save(); dropDriver(); sheet = ''; render(); const d = driver(); if (d) d.connect(); }
    else if (a === 'retry') { const d = driver(); if (d) d.connect(); }
    else if (a === 'nums') { showNums = !showNums; const r = sec.querySelector('.tvRemote'); if (r) { r.outerHTML = remoteHtml(); } }
    else if (a === 'saveTv') saveTv(b.dataset.mode, b.dataset.b);
    else if (a === 'delTv') { const tv = curTv(); if (tv && confirm(t('Remove this TV from the remote?', '¿Quitar esta TV del control?'))) { S.tvs = S.tvs.filter(x => x.id !== tv.id); S.cur = (S.tvs[0] || {}).id || ''; save(); dropDriver(); sheet = ''; render(); } }
    else if (a === 'stFind') stFind();
    else if (a === 'trust' || a === 'trustForm') {
      const tv = curTv(); let ip = tv && tv.ip, brand = tv && tv.brand;
      if (a === 'trustForm') { ip = ((sec.querySelector('.tvSheet [name=ip]') || {}).value || '').trim(); brand = (sec.querySelector('.tvSheet [data-a=saveTv]') || {}).dataset?.b || brand; }
      if (!ipOk(ip || '')) { formErr(t('Write the TV address first.', 'Primero escribe la dirección de la TV.')); return; }
      window.open(trustUrl(brand, ip), '_blank', 'noopener');
    }
    else if (a === 'input') { const d = driver(); if (d && d.setInput) d.setInput(b.dataset.id, b.dataset.cap).then(() => closeSheet(), () => toast(t('The TV did not change input', 'La TV no cambió de entrada'))); }
  });

  let toastT = 0;
  function toast(msg) { let el = document.getElementById('tvToast'); if (!el) { el = document.createElement('div'); el.id = 'tvToast'; document.body.appendChild(el); } el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2400); }

  let shown = false;
  new MutationObserver(() => {
    const on = sec.classList.contains('show');
    if (on && !shown) { shown = true; render(); const d = driver(); if (d && !d.ready && state !== 'connecting') d.connect(); }
    else if (!on && shown) { shown = false; stopHold(); closeSheet(); }
  }).observe(sec, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(() => { if (sec.classList.contains('show')) render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && shown) { const d = driver(); if (d && !d.ready) d.connect(); } });

  window.KWRemote = { render };
})();
