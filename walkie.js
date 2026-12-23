/* Kike World internet walkie: real microphone audio over encrypted WebRTC.
   Trystero's public Nostr relays only introduce peers; voice travels peer-to-peer. */
(function () {
  'use strict';
  if (window.__wkInternetInit) return;
  window.__wkInternetInit = 1;

  var $ = function (id) { return document.getElementById(id); };
  var status = $('wkStatus'), conn = $('wkConn'), connTxt = $('wkConnTxt');
  var fleet = $('wkFleet'), ptt = $('wkPtt'), chans = $('wkChans');
  if (!status || !conn || !connTxt || !fleet || !ptt || !chans) return;

  var channel = 1, room = null, profile = null, trystero = null;
  var connected = false, connecting = false, audioCtx = null;
  var peers = {}, remote = {}, mic = null;
  var txWanted = false, txActive = false, txSerial = 0, micIdleTimer = null;
  var name = (function () {
    try { return localStorage.getItem('wk.name') || ''; } catch (e) { return ''; }
  })();
  if (!name) {
    name = 'Boat ' + Math.floor(100 + Math.random() * 900);
    try { localStorage.setItem('wk.name', name); } catch (e) {}
  }
  var channelNames = {1: 'Herradura 1', 2: 'Herradura 2', 3: 'Los Sueños', 4: 'Tárcoles'};

  var enable = $('wkEnable');
  if (!enable) {
    enable = document.createElement('button');
    enable.id = 'wkEnable';
    enable.type = 'button';
    enable.className = 'primary';
    enable.style.cssText = 'display:block;width:100%;margin:0 auto 12px;';
    enable.textContent = 'Enable walkie audio';
    ptt.parentNode.insertBefore(enable, ptt);
  }
  ptt.disabled = true;
  ptt.setAttribute('aria-pressed', 'false');
  chans.querySelectorAll('.wk-ch').forEach(function (b) { b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false'); });

  function setStatus(text) { status.textContent = text; }
  function setConn(text, off) {
    conn.classList.toggle('off', !!off);
    connTxt.textContent = text;
  }
  function standby() {
    return connected ? 'Standby — hold Transmit to talk' : 'Tap Enable walkie audio to join this channel';
  }
  function duck(on) {
    var a = $('audio');
    if (!a) return;
    if (on) {
      if (a.__vol == null) a.__vol = a.volume;
      a.volume = Math.min(a.__vol, 0.12);
    } else if (a.__vol != null) {
      a.volume = a.__vol;
      a.__vol = null;
    }
  }
  function peerName(id) {
    return (peers[id] && peers[id].name) || 'Boat ' + String(id).slice(0, 4);
  }
  function makeBoat(label, sub, receiving) {
    var d = document.createElement('div');
    d.className = 'wk-boat' + (receiving ? ' rx' : '');
    var dot = document.createElement('span');
    dot.className = 'dot';
    var body = document.createElement('div');
    body.textContent = label;
    var small = document.createElement('small');
    small.textContent = sub;
    body.appendChild(small);
    d.appendChild(dot);
    d.appendChild(body);
    return d;
  }
  function renderFleet() {
    fleet.innerHTML = '';
    fleet.appendChild(makeBoat(name, connected ? 'you — online' : 'you', false));
    Object.keys(peers).forEach(function (id) {
      fleet.appendChild(makeBoat(peerName(id), remote[id] ? 'transmitting' : 'online', !!remote[id]));
    });
  }
  function updateConn() {
    var n = Object.keys(peers).length;
    setConn(connected ? 'Online — ' + n + ' other boat' + (n === 1 ? '' : 's') + ' on this channel' : 'Walkie offline', !connected);
    renderFleet();
  }
  function updateReceiving() {
    var ids = Object.keys(remote);
    if (ids.length) {
      duck(true);
      setStatus('Receiving from ' + ids.map(peerName).join(', ') + '…');
    } else {
      duck(txActive);
      if (!txActive) setStatus(standby());
    }
    renderFleet();
  }

  function unlockAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx.resume();
  }
  function clearRemote(id, onlyStream) {
    var r = remote[id];
    if (!r || (onlyStream && r.stream !== onlyStream)) return;
    try { r.source.disconnect(); } catch (e) {}
    try { r.gain.disconnect(); } catch (e) {}
    delete remote[id];
    updateReceiving();
  }
  function clearAllRemote() {
    Object.keys(remote).forEach(function (id) { clearRemote(id); });
  }
  function attachRemote(stream, id) {
    clearRemote(id);
    if (!audioCtx) return;
    var source = audioCtx.createMediaStreamSource(stream);
    var gain = audioCtx.createGain();
    gain.gain.value = 1;
    source.connect(gain);
    gain.connect(audioCtx.destination);
    remote[id] = {stream: stream, source: source, gain: gain};
    stream.addEventListener('inactive', function () { clearRemote(id, stream); });
    stream.getTracks().forEach(function (track) {
      track.addEventListener('ended', function () {
        if (stream.getTracks().every(function (t) { return t.readyState === 'ended'; })) clearRemote(id, stream);
      });
    });
    updateReceiving();
  }

  function bindRoom(r) {
    r.onUserJoin(function (info) {
      var id = info.userId;
      peers[id] = peers[id] || {};
      updateConn();
      if (txActive && mic) {
        r.addStream(mic, {target: id, metadata: {kind: 'walkie', name: name}}).catch(function () {});
      }
    });
    r.onUserLeave(function (info) {
      delete peers[info.userId];
      clearRemote(info.userId);
      updateConn();
      updateReceiving();
    });
    r.onPeerStream(function (stream, info) {
      if (info.metadata && info.metadata.kind !== 'walkie') return;
      attachRemote(stream, info.userId);
    });
    profile = r.makeUserState('profile', {name: name});
    profile.onChange(function (value, info) {
      if (info.self) return;
      if (info.removed) delete peers[info.userId];
      else peers[info.userId] = Object.assign({}, peers[info.userId], {name: value.name});
      updateConn();
    });
    profile.set({name: name}).catch(function () {});
  }

  async function joinChannel() {
    var old = room;
    room = null;
    profile = null;
    peers = {};
    clearAllRemote();
    if (old) { try { await old.leave(); } catch (e) {} }
    room = trystero.joinRoom({
      appId: 'plw2026.github.io/kike-world',
      identity: 'none',
      relayConfig: {redundancy: 5, warnOnRelayFailure: false}
    }, 'fleet-channel-' + channel);
    connected = true;
    bindRoom(room);
    updateConn();
    setStatus(channelNames[channel] + ' — ready. Hold Transmit to talk.');
  }

  async function init() {
    if (connecting) return;
    if (connected) { await unlockAudio(); return; }
    connecting = true;
    enable.disabled = true;
    enable.textContent = 'Connecting…';
    setConn('Connecting to internet walkie…', false);
    setStatus('Opening a secure audio connection…');
    try {
      await unlockAudio();
      if (!trystero) trystero = await import('https://esm.run/trystero@0.27.0');
      await joinChannel();
      enable.hidden = true;
      ptt.disabled = false;
    } catch (e) {
      connected = false;
      setConn('Walkie offline', true);
      setStatus('Could not connect. Check the internet connection and try again.');
      enable.disabled = false;
      enable.textContent = 'Retry walkie connection';
      ptt.disabled = true;
    } finally {
      connecting = false;
    }
  }
  enable.addEventListener('click', init);

  function scheduleMicStop() {
    clearTimeout(micIdleTimer);
    micIdleTimer = setTimeout(function () {
      if (!txWanted && mic) {
        mic.getTracks().forEach(function (t) { t.stop(); });
        mic = null;
      }
    }, 60000);
  }
  async function ensureMic() {
    clearTimeout(micIdleTimer);
    if (mic && mic.getAudioTracks().some(function (t) { return t.readyState === 'live'; })) return mic;
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) {} // the music player asks for playback only
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Microphone is not supported by this browser');
    mic = await navigator.mediaDevices.getUserMedia({
      audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1},
      video: false
    });
    return mic;
  }
  async function startTx(serial) {
    var r = room;
    if (!connected || !r) return;
    ptt.classList.add('tx');
    setStatus('Preparing microphone…');
    try {
      await unlockAudio();
      var stream = await ensureMic();
      if (!txWanted || serial !== txSerial || r !== room) {
        stream.getAudioTracks().forEach(function (t) { t.enabled = false; });
        scheduleMicStop();
        return;
      }
      stream.getAudioTracks().forEach(function (t) { t.enabled = true; });
      await r.addStream(stream, {metadata: {kind: 'walkie', name: name}});
      if (!txWanted || serial !== txSerial || r !== room) {
        await r.removeStream(stream);
        stream.getAudioTracks().forEach(function (t) { t.enabled = false; });
        return;
      }
      txActive = true;
      duck(true);
      setStatus('Transmitting on ' + channelNames[channel] + '…');
      if (navigator.vibrate) navigator.vibrate(30);
    } catch (e) {
      if (serial === txSerial) {
        txWanted = false;
        txActive = false;
        ptt.classList.remove('tx');
        duck(false);
        var denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
        setStatus(denied ? 'Microphone access is blocked. Allow it in browser settings, then try again.' : 'Microphone could not start: ' + (e.message || e.name || 'unknown error'));
      }
    }
  }
  async function stopTx() {
    txWanted = false;
    txSerial++;
    txActive = false;
    ptt.setAttribute('aria-pressed', 'false');
    ptt.classList.remove('tx');
    duck(Object.keys(remote).length > 0);
    var r = room, stream = mic;
    if (stream) stream.getAudioTracks().forEach(function (t) { t.enabled = false; });
    if (r && stream) { try { await r.removeStream(stream); } catch (e) {} }
    scheduleMicStop();
    if (!Object.keys(remote).length) setStatus(standby());
    renderFleet();
  }

  ptt.addEventListener('pointerdown', function (e) {
    if (!connected || txWanted) return;
    e.preventDefault();
    try { ptt.setPointerCapture(e.pointerId); } catch (err) {}
    txWanted = true;
    ptt.setAttribute('aria-pressed', 'true');
    startTx(++txSerial);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (eventName) {
    ptt.addEventListener(eventName, function () { if (txWanted || txActive) stopTx(); });
  });
  ptt.addEventListener('keydown', function (e) {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      if (connected && !txWanted) { txWanted = true; ptt.setAttribute('aria-pressed', 'true'); startTx(++txSerial); }
    }
  });
  ptt.addEventListener('keyup', function (e) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (txWanted || txActive) stopTx(); }
  });
  ptt.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('blur', function () { if (txWanted || txActive) stopTx(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && (txWanted || txActive)) stopTx(); });
  window.addEventListener('beforeunload', function () {
    if (mic) mic.getTracks().forEach(function (t) { t.stop(); });
  });

  chans.addEventListener('click', async function (e) {
    var b = e.target.closest('.wk-ch');
    if (!b) return;
    var buttons = chans.querySelectorAll('.wk-ch');
    for (var i = 0; i < buttons.length; i++) { buttons[i].classList.remove('on'); buttons[i].setAttribute('aria-pressed', 'false'); }
    b.classList.add('on');
    b.setAttribute('aria-pressed', 'true');
    channel = +b.dataset.ch;
    if (!connected) {
      setStatus(channelNames[channel] + ' — tap Enable walkie audio to connect');
      return;
    }
    ptt.disabled = true;
    await stopTx();
    setStatus('Switching to ' + channelNames[channel] + '…');
    try { await joinChannel(); } catch (err) { setStatus('Channel connection failed. Check the internet and try again.'); }
    ptt.disabled = !connected;
  });

  setConn('Walkie offline — enable audio to connect', true);
  setStatus('Internet required. Tap Enable walkie audio to join this channel.');
  renderFleet();
  window.__walkie = {
    state: function () {
      return {
        channel: channel, connected: connected, peers: Object.keys(peers).map(function (id) { return {id: id, name: peerName(id)}; }),
        txActive: txActive, receiving: Object.keys(remote), audioState: audioCtx ? audioCtx.state : 'not-created',
        microphone: mic ? mic.getAudioTracks().map(function (t) { return {readyState: t.readyState, enabled: t.enabled, muted: t.muted}; }) : []
      };
    }
  };
})();
