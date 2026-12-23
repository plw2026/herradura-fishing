#!/bin/zsh -f
# Kike World Music for macOS. Optional per-user LaunchAgent; no sudo or LaunchDaemon.
# Automatic work requires a logged-in Mac user, an awake Mac, Chrome Studio available,
# and folder permission previously granted. Chrome owns the queue and folder; this
# companion cannot download with Chrome Studio closed. Sleep/network work can resume.
set -eu
umask 077
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
script_path="${0:A}"
appdir="$HOME/Library/Application Support/KikeWorld"
installed="$appdir/Kike World Music.command"
agent="$HOME/Library/LaunchAgents/com.kikeworld.music.companion.plist"
label="com.kikeworld.music.companion"
background=0
if [[ "${1-}" == "--background" ]]; then
  background=1
fi
cd "$HOME"
printf '\n  KIKE WORLD MUSIC   /   On this Mac\n\n'
if [[ "$(uname -s)" != Darwin ]]; then
  echo 'Please launch on macOS.'
  exit 1
fi
if ! command -v brew >/dev/null; then
  echo "Kike World Music uses Homebrew to install its free audio tools."
  echo "On brew.sh, use the official .pkg installer. When it finishes, reopen Kike World Music.command."
  if (( background )); then
    echo 'Background setup is waiting for Homebrew. No dialog will be shown; LaunchAgent will retry.'
    exit 1
  fi
  if /usr/bin/osascript -e 'display dialog "Homebrew is needed once. Get the official .pkg installer from brew.sh, install it, then reopen Kike World Music.command." buttons {"Cancel","Open brew.sh"} default button "Open brew.sh" cancel button "Cancel" with title "Kike World Music"' >/dev/null; then
    /usr/bin/open 'https://brew.sh/'
  fi
  exit 0
fi
brewdir="$(brew --prefix)"
export PATH="$brewdir/bin:$PATH"
packages=()
[[ -x "$brewdir/bin/yt-dlp" ]] || packages+=(yt-dlp)
[[ -x "$brewdir/bin/ffmpeg" && -x "$brewdir/bin/ffprobe" ]] || packages+=(ffmpeg)
[[ -x "$brewdir/bin/deno" ]] || packages+=(deno)
[[ -x "$brewdir/bin/python3" ]] || packages+=(python)
if (( $#packages )); then
  echo "Missing Homebrew tools — $packages"
  if (( background )); then
    echo 'Background setup is waiting for the audio tools. No dialog will be shown; LaunchAgent will retry.'
    exit 1
  fi
  if ! /usr/bin/osascript -e 'display dialog "Install the missing audio tools with Homebrew? Kike World Music uses yt-dlp, FFmpeg, Deno and Python. This can take a few minutes and requires internet access." buttons {"Cancel","Install"} default button "Install" cancel button "Cancel" with title "Kike World Music"' >/dev/null; then
    exit 0
  fi
  if ! brew install "${packages[@]}"; then
    printf '\nSetup paused. Check the Homebrew message above, then reopen Kike World Music.command.\n'
    exit 1
  fi
fi
if [[ ! -x "$brewdir/bin/python3" ]]; then
  echo 'Homebrew Python was not found. Please check your Homebrew installation.'
  exit 1
fi

xml_escape() {
  local value="$1"
  value="${value//&/&amp;}"
  value="${value//</&lt;}"
  value="${value//>/&gt;}"
  print -r -- "$value"
}

install_agent() {
  # One fixed label replaces and bootstraps only this companion's own agent.
  /bin/mkdir -p "$appdir" "$HOME/Library/LaunchAgents" || return 1
  /bin/chmod 700 "$appdir" || return 1
  local staged="$appdir/.companion.$$.command"
  /bin/cp -f "$script_path" "$staged" || return 1
  /bin/chmod 700 "$staged" || return 1
  /bin/mv -f "$staged" "$installed" || return 1
  local installed_xml out_xml err_xml
  installed_xml="$(xml_escape "$installed")"
  out_xml="$(xml_escape "$appdir/companion.log")"
  err_xml="$(xml_escape "$appdir/companion-error.log")"
  local plist="$agent.tmp.$$"
  /bin/cat > "$plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>com.kikeworld.music.companion</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/zsh</string><string>-f</string>
    <string>$installed_xml</string><string>--background</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>StandardOutPath</key><string>$out_xml</string>
  <key>StandardErrorPath</key><string>$err_xml</string>
</dict>
</plist>
PLIST
  /usr/bin/plutil -lint "$plist" >/dev/null || return 1
  /bin/mv -f "$plist" "$agent" || return 1
  local uid
  uid="$(/usr/bin/id -u)"
  /bin/launchctl bootout "gui/$uid/$label" >/dev/null 2>&1 || true
  if ! /bin/launchctl bootstrap "gui/$uid" "$agent"; then
    echo 'Could not start the background agent. Continuing in this window.'
    return 1
  fi
  /bin/launchctl kickstart -k "gui/$uid/$label"
}

if (( ! background )); then
  enable=0
  if [[ -f "$agent" ]]; then
    # An explicitly opened update replaces the existing agent without another prompt.
    enable=1
  elif /usr/bin/osascript -e 'display dialog "Enable Kike World Music to start at login and restart in the background? Automatic downloading and publishing needs your Mac user logged in, the Mac awake, Chrome Studio available, and folder permission previously granted. Chrome owns the song queue and folder. Sleep and network interruptions resume after Studio reconnects." buttons {"Not Now","Enable Auto-Start"} default button "Enable Auto-Start" cancel button "Not Now" with title "Kike World Music"' >/dev/null; then
    enable=1
  fi
  if (( enable )); then
    if install_agent; then
      printf 'Kike World Music auto-start is enabled. LaunchAgent will restart the companion after interruptions.\n'
      printf 'Logs: %s\n' "$appdir/companion.log"
      printf 'Keep Chrome Studio available with its folder permission. The companion cannot download with Studio closed.\n'
      /usr/bin/open -a 'Google Chrome' 'https://plw2026.github.io/herradura-fishing/studio.html#mix2'
      exit 0
    fi
  fi
fi

if (( background )); then
  export KIKE_WORLD_BACKGROUND=1
  printf 'Kike World Music background process starting; LaunchAgent will restart ordinary failures.\n'
else
  printf 'Kike World Music is running in this window. Agent mode never reopens Chrome and rate-limits pairing prompts.\n'
fi
exec "$brewdir/bin/python3" -I -u - <<'MY_SOUNDS_PYTHON'
"""Local companion for Kike World Music. Converts locally, optionally publishes selected MP3s to the configured public GitHub library."""
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import signal
import subprocess as sp
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ORIGIN = "https://plw2026.github.io"
HOST, PORT = "127.0.0.1", 43188
BACKGROUND = os.environ.get('KIKE_WORLD_BACKGROUND') == '1'
STATE_DIR = Path.home() / 'Library' / 'Application Support' / 'KikeWorld'
PAIRING_FILE = STATE_DIR / 'pairing.json'


def write_pairing(pairing):
    # Atomic, user-only state preserves the random local token across restarts.
    fd, temporary = tempfile.mkstemp(prefix='.pairing-', dir=STATE_DIR)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as state:
            json.dump(pairing, state, separators=(',', ':'))
            state.flush()
            os.fsync(state.fileno())
        os.chmod(temporary, 0o600)
        os.replace(temporary, PAIRING_FILE)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def load_pairing():
    STATE_DIR.mkdir(parents=True, mode=0o700, exist_ok=True)
    if STATE_DIR.is_symlink() or STATE_DIR.stat().st_uid != os.getuid():
        raise SystemExit('Kike World Music state folder must be owned by this Mac user.')
    STATE_DIR.chmod(0o700)
    data = {}
    try:
        if PAIRING_FILE.is_symlink() or PAIRING_FILE.stat().st_uid != os.getuid():
            raise SystemExit('Kike World Music pairing state must be a user-owned regular file.')
        if PAIRING_FILE.exists():
            data = json.loads(PAIRING_FILE.read_text(encoding='utf-8'))
            PAIRING_FILE.chmod(0o600)
    except FileNotFoundError:
        pass
    except json.JSONDecodeError:
        print('Invalid local pairing state; creating a new confirmed-session token.', flush=True)
    if not isinstance(data, dict):
        data = {}
    token = data.get('token')
    if not isinstance(token, str) or not re.fullmatch(r'[A-Za-z0-9_-]{43}', token):
        token = secrets.token_urlsafe(32)
    pairing = {'token': token, 'confirmed': data.get('confirmed') is True,
               'prompted': data.get('prompted') is True}
    if pairing != data or not PAIRING_FILE.exists():
        write_pairing(pairing)
    return pairing


PAIRING = load_pairing()
AUTH = PAIRING['token']
CONNECT = threading.Lock()
LAST_CONFIRM_ATTEMPT = -1e9

class AdaptiveTurbo:
    def __init__(self):
        self.lock = threading.Lock()
        self.limit = 10
        self.active = 0
        self.cooldown_until = 0.0
        self.successes = 0

    def acquire(self):
        with self.lock:
            now = time.monotonic()
            free_mib = shutil.disk_usage(tempfile.gettempdir()).free // 1048576
            disk_limit = max(0, (free_mib - 1024) // 900)
            allowed = min(self.limit, disk_limit)
            if now < self.cooldown_until or self.active >= allowed:
                retry = max(1, int(self.cooldown_until - now + 0.5)) if now < self.cooldown_until else (30 if disk_limit < 1 else 2)
                return False, retry
            self.active += 1
            return True, 0

    def release(self, status):
        with self.lock:
            self.active = max(0, self.active - 1)
            now = time.monotonic()
            if status == 429:
                self.limit = max(1, self.limit // 2)
                self.cooldown_until = now + 30
                self.successes = 0
            elif status in (503, 504):
                self.limit = max(1, self.limit - 1)
                self.cooldown_until = now + 8
                self.successes = 0
            elif status == 507:
                self.limit = 1
                self.cooldown_until = now + 30
                self.successes = 0
            elif status == 200:
                self.successes += 1
                if self.successes >= 20 and self.limit < 10:
                    self.limit += 1
                    self.successes = 0

TURBO = AdaptiveTurbo()
MAX = 432 * 1024 * 1024


class Failure(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


def confirm():
    text = ('display dialog "Allow Kike World (plw2026.github.io) to use this Mac to search for song titles on YouTube and convert public videos to MP3? '
            'Connect only from Kike World Music Studio. If you set up publishing, this also allows new MP3 uploads to your public library." '
            'with title "Kike World Music" buttons {"Cancel", "Connect"} default button "Connect" '
            'cancel button "Cancel" giving up after 90')
    result = sp.run(['/usr/bin/osascript', '-e', text], capture_output=True, timeout=100)
    return result.returncode == 0 and b'button returned:Connect' in result.stdout


def run(args, folder, timeout):
    with tempfile.TemporaryFile() as errors:
        with sp.Popen(args, cwd=folder, stdin=sp.DEVNULL, stdout=sp.DEVNULL, stderr=errors,
                      start_new_session=True) as proc:
            try:
                proc.wait(timeout=timeout)
            except BaseException:
                try:
                    os.killpg(proc.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
                proc.wait()
                raise
            if proc.returncode:
                errors.seek(0)
                detail = errors.read(8192).lower()
                if b'no space left' in detail:
                    raise Failure(507, 'Free up storage on your Mac and retry.')
                if args[0] == 'yt-dlp':
                    if any(s in detail for s in (b'429', b'too many requests', b'rate limit', b'not a bot', b'sign in to confirm')):
                        raise Failure(429, 'YouTube paused access. The queue is safe. Try again later.')
                    if any(s in detail for s in (b'timed out', b'network is unreachable', b'connection refused', b'name resolution')):
                        raise Failure(503, 'Your Mac could not reach YouTube. Check the connection.')
                    raise Failure(422, 'This video is unavailable or restricted. Try a permitted source file.')
                raise Failure(503, 'The Mac audio tools could not finish. Check FFmpeg and available storage.')


import unicodedata

def normalized(value):
    return ' '.join(re.findall('[a-z0-9]+', ''.join(ch for ch in unicodedata.normalize('NFKD',value.lower()) if not unicodedata.combining(ch))))

def match_recording(title, artist, entries):
    """Require an artist channel, an exact title and all credited artists. Decline ambiguous versions."""
    credits = re.split(r'(?i),\s+| & | featuring | feat\.? | x | with ',artist)
    lead=normalized(credits[0])
    if not lead:
        return {}
    def compact(s):
        return normalized(s).replace(' ','')
    def has(txt, phrase):
        return ' '+normalized(phrase)+' ' in ' '+normalized(txt)+' '
    requested = normalized(title)
    core = normalized(re.split(r'(?i)\s*[(\[]\s*(?:feat\.?|ft\.?|featuring|with)\s+', title)[0])
    guests = re.findall(r'(?i)[(\[]\s*(?:feat\.?|ft\.?|featuring|with)\s+([^)\]]+)',title)
    for group in guests:
        credits.extend(re.split(r',\s+| & | and ',group))
    if not core:
        return {}
    matches={}
    for row in entries[:6]:
        if not isinstance(row,dict):continue
        v=row.get('id') or ''
        name=row.get('title') or ''
        artist_channel=row.get('channel') or row.get('uploader') or ''
        if not all(isinstance(x,str) for x in (v,name,artist_channel)) or not re.fullmatch(r'[\w-]{11}', v,re.ASCII):continue
        if row.get('availability') not in (None,'public') or row.get('live_status') not in (None,'not_live') or row.get('is_live'):continue
        if not isinstance(row.get('duration'),(float,int)) or not 30<=row['duration']<=900:continue
        topic=bool(re.search(r' - Topic$',artist_channel,re.I))
        vevo=bool(re.search(r'VEVO$',artist_channel,re.I))
        channel=re.sub(r'(?i)(?: - topic|vevo| official| oficial)$','',artist_channel)
        if compact(channel) not in {compact(lead),compact(artist)}:continue
        if not (topic or vevo or row.get('channel_is_verified') is True):continue
        if any(has(name,x) and not has(title+' '+artist,x) for x in
               ('live','en vivo','concert','cover','tribute','karaoke','instrumental','remix','mashup','sped up','slowed','reverb','acoustic','acustico','version','clean','edit','nightcore','shorts','reaccion','reaction','tutorial','8d','remaster','remastered','unplugged','freestyle','extended','medley')):continue
        if any(not has(name+' '+channel,c) and compact(c)!=compact(channel) for c in credits[1:]):continue
        text=re.sub(r'(?i)(?:[\s\-|()\[\]•]*\b(?:official (?:music |lyric )?(?:video|audio|visualizer)|(?:video|audio) (?:musical )?(?:oficial|official)|letra|lyrics?|visuali[zs]er|lyric video|audio|video musical|vídeo oficial|official video|4k|hd)\b[)\]\s]*)+$','',name).strip()
        pieces=re.split(r'\s+[-–—|]\s+',text)
        if len(pieces)>1 and (has(pieces[0],lead) or compact(pieces[0])==compact(lead)):
            text=' - '.join(pieces[1:])
        elif len(pieces)>1 and (has(pieces[-1],lead) or compact(pieces[-1])==compact(lead)):
            text=' - '.join(pieces[:-1])
        if normalized(text)!=requested:
            if not guests or normalized(re.split(r'(?i)\s+[\[(]?(?:feat\.?|ft\.?|featuring|with)\s+',text)[0])!=core:continue
        # Do not accept an unrequested remix or a guest version of a different song.
        if len(core.replace(' ',''))<3 and not topic:continue
        matches[v]=(2 if topic else 1,{'id':v,'title':name[:240],'channel':artist_channel[:160]})
    if not matches:return {}
    top=max(r[0] for r in matches.values())
    best=[r[1] for r in matches.values() if r[0]==top]
    return best[0] if len(best)==1 else {}

def resolve_search(spec):
    if not isinstance(spec,dict):raise Failure(400,'Invalid search.')
    title,artist=spec.get('title'),spec.get('artist')
    if not all(isinstance(v,str) and v.strip() and len(v)<=180 and not re.search(r'[\x00-\x1f]|://',v) for v in (title,artist)):
        raise Failure(400,'Use a song title and artist.')
    if shutil.disk_usage(tempfile.gettempdir()).free<1024**3:
        raise Failure(507,'Keep at least 1 GB free on your Mac.')
    query='ytsearch6:'+artist+' '+title+' official audio'
    p=sp.run(['yt-dlp','--ignore-config','--no-plugin-dirs','--no-cache-dir','--no-cookies','--no-cookies-from-browser',
              '--flat-playlist','--dump-single-json','--skip-download','--no-progress','--socket-timeout','20','--retries','1','--',query],
             capture_output=True,stdin=sp.DEVNULL,timeout=80)
    if any(t in p.stderr.lower() for t in (b'429',b'too many requests',b'rate limit',b'sign in to confirm',b'not a bot',b'captcha')):
        raise Failure(429,'YouTube paused search access. Try again later.')
    if p.returncode or not p.stdout or len(p.stdout)>6*1024*1024:
        raise Failure(503,'Could not search YouTube. Check the connection and resume.')
    data=json.loads(p.stdout)
    if not isinstance(data,dict) or not isinstance(data.get('entries'),list):
        raise Failure(503,'YouTube did not return a search list. Resume later.')
    return match_recording(title,artist,data['entries'])


def source(video, folder):
    if not isinstance(video, str) or not re.fullmatch(r'[A-Za-z0-9_-]{11}', video):
        raise Failure(400, 'Select one valid video.')
    if shutil.disk_usage(folder).free < 1024**3:
        raise Failure(507, 'Keep at least 1 GB free on your Mac.')
    # Only an individual public YouTube ID is accepted. Never accept caller-supplied commands or paths.
    run(['yt-dlp', '--ignore-config', '--no-plugin-dirs', '--no-playlist', '--no-cache-dir',
         '--no-cookies', '--no-cookies-from-browser', '--no-progress', '--quiet',
         '--print-to-file', '%(title)s', 'track-title.txt', '--no-simulate',
         '--socket-timeout', '20', '--retries', '1', '--fragment-retries', '1',
         '--abort-on-unavailable-fragments', '--max-filesize', '400M',
         '--match-filters', 'duration <= 10800 & !is_live & availability=public',
         '-f', 'bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio',
         '-o', 'source.%(ext)s', '--', 'https://www.youtube.com/watch?v=' + video], folder, 900)
    files = [p for p in folder.glob('source.*') if p.is_file() and not p.is_symlink()
             and p.suffix.lower() in {'.m4a', '.webm', '.opus', '.mp3', '.ogg', '.mp4', '.aac'}]
    if len(files) != 1 or not (0 < files[0].stat().st_size <= 400*1024**2):
        raise Failure(422, 'No supported public audio found. Live, private and oversized videos are skipped.')
    return files[0]


def encode(folder, media):
    output = folder / 'result.mp3'
    inputs = ['-protocol_whitelist', 'file,pipe', '-i', str(media)] if media else [
        '-f', 'lavfi', '-i', 'sine=frequency=523:sample_rate=44100:duration=1']
    run(['ffmpeg', '-nostdin', '-v', 'error', '-xerror', *inputs, '-map', '0:a:0', '-vn', '-sn', '-dn',
         '-map_metadata', '-1', '-ac', '2', '-ar', '44100', '-codec:a', 'libmp3lame',
         '-b:a', '192k', '-f', 'mp3', str(output)], folder, 600)
    if not (1024 <= output.stat().st_size <= MAX):
        raise Failure(422, 'The converted MP3 has an unsupported size.')
    probe = sp.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name:format=duration',
                    '-of', 'json', str(output)], timeout=25, capture_output=True, check=True)
    info = json.loads(probe.stdout)
    if info['streams'][0]['codec_name'] != 'mp3' or not (0.25 < float(info['format']['duration']) <= 10802):
        raise Failure(422, 'The recording did not pass its MP3 check.')
    return output


# Optional, native publishing. The secret stays out of the page, files,
# environment, arguments, command history, HTTP responses and logs.
import ctypes as ct
import base64
import hashlib
import http.client as http
import urllib.parse as urlparse
import unicodedata
from contextlib import closing

REPOSITORY = 'plw2026/herradura-fishing'
BRANCH = 'music-library'
SERVICE = b'Kike World - Music Studio'
ACCOUNT = REPOSITORY.encode('ascii')
MAX_PUBLISH = 92 * 1024**2
PUBLISH = threading.Lock()
PUBLISH_KEY = None
KEY_LOCK = threading.Lock()


def keychain(save=None):
    # Use the Mac login keychain rather than web storage. Do not overwrite
    # any other app's GitHub entry.
    sec = ct.CDLL('/System/Library/Frameworks/Security.framework/Security')
    cf = ct.CDLL('/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation')
    size, data, item = ct.c_uint32(), ct.c_void_p(), ct.c_void_p()
    args = [None, len(SERVICE), SERVICE, len(ACCOUNT), ACCOUNT]
    status = sec.SecKeychainFindGenericPassword(*args, ct.byref(size), ct.byref(data), ct.byref(item))
    try:
        if status == -25300:
            if save is None:
                return None
            status = sec.SecKeychainAddGenericPassword(*args, len(save), save, None)
        elif not status:
            if save is None:
                return ct.string_at(data, size.value).decode('ascii')
            status = sec.SecKeychainItemModifyAttributesAndData(item, None, len(save), save)
        if status:
            raise Failure(403, 'Keychain unavailable. Open Keychain Access on the Mac and retry.')
    finally:
        if data.value:
            sec.SecKeychainItemFreeContent(None, data)
        if item.value:
            cf.CFRelease(item)


def github(key, endpoint='', payload=None):
    if not isinstance(key, str) or not re.fullmatch(r'github_pat_[a-zA-Z0-9_]{35,250}', key):
        raise Failure(401, 'Connect publishing on your Mac first.')
    headers = {'Authorization': 'Bearer ' + key, 'Accept': 'application/vnd.github+json',
               'User-Agent': 'Kike-World-Mac/2'}
    if payload:
        headers['Content-Type'] = 'application/json'
    with closing(http.HTTPSConnection('api.github.com', timeout=105)) as client:
        client.request('PUT' if payload else 'GET', '/repos/' + REPOSITORY + endpoint,
                       json.dumps(payload).encode() if payload else None, headers)
        response = client.getresponse()
        if response.status in (401, 403, 429):
            raise Failure(response.status, 'GitHub paused transfers or permission expired. Check your Mac connection.')
        if response.status not in (200, 201):
            raise Failure(response.status if response.status in (409, 422) else 502, 'Could not confirm this transfer with GitHub.')
        return json.loads(response.read(8*1024*1024))


def connect_publishing(setup):
    global PUBLISH_KEY
    with KEY_LOCK:
        if setup:
            dialog = ('text returned of (display dialog "Enter a NEW fine-grained token limited to '
                      'plw2026/herradura-fishing with Contents read and write. Save it in your login Keychain '
                      'for automatic public uploads from Add & publish. Only proceed if you chose this in Music Studio." '
                      'default answer "" with hidden answer with title "Kike World Music" buttons {"Cancel", "Save in Keychain"} '
                      'default button "Save in Keychain" cancel button "Cancel" giving up after 100)')
            result = sp.run(['/usr/bin/osascript', '-e', dialog], capture_output=True, timeout=105)
            if result.returncode or not result.stdout.strip():
                raise Failure(403, 'Keychain setup canceled.')
            new = result.stdout.strip().decode('ascii')
            info = github(new)
            if info.get('full_name', '').lower() != REPOSITORY or not info.get('permissions', {}).get('push'):
                raise Failure(403, 'Check repository and Contents write permission.')
            keychain(new.encode('ascii'))
            PUBLISH_KEY = new
        elif not PUBLISH_KEY:
            PUBLISH_KEY = keychain()
        if not PUBLISH_KEY:
            return {'linked': False}
        tree = github(PUBLISH_KEY, '/git/trees/' + BRANCH + '?recursive=1')
        if tree.get('truncated') or 'tree' not in tree:
            raise Failure(502, 'Incomplete music library. Try again.')
        return {'linked': True, 'tree': [{'path': v['path'], 'size': v['size'], 'sha': v['sha']}
                                        for v in tree['tree'] if v.get('size') and v['path'].startswith('tracks/')]}


def publish_bytes(name, raw):
    if not PUBLISH_KEY:
        raise Failure(401, 'Connect publishing first.')
    filename = unicodedata.normalize('NFC', urlparse.unquote(name, errors='strict'))
    match = re.fullmatch(r'([^/\\\x00-\x1f\x7f]{1,170}) \[([a-zA-Z0-9_-]{11})\]\.mp3', filename)
    if not match or filename.startswith('.') or len(filename.encode()) > 250:
        raise Failure(400, 'Invalid song filename.')
    if not (1024 <= len(raw) <= MAX_PUBLISH and
            (raw.startswith(b'ID3') or (raw[0] == 255 and raw[1] & 224 == 224))):
        raise Failure(400, 'Only complete MP3 files are accepted.')
    body = {'message': 'Publish Herradura music · ' + match[2], 'branch': BRANCH,
            'content': base64.b64encode(raw).decode('ascii')}
    remote = github(PUBLISH_KEY, '/contents/tracks/' + urlparse.quote(filename, safe=''), body)['content']
    digest = hashlib.sha1(b'blob %d\0' % len(raw) + raw).hexdigest()
    if remote.get('sha') != digest or remote.get('size') != len(raw):
        raise Failure(502, 'The published song failed verification.')
    return {'content': {'sha': digest, 'size': len(raw)}}


def music_transfer(handler):
    if (handler.headers.get_all('X-Herradura-Session') != [AUTH] or
            handler.headers.get_all('Content-Type') != ['audio/mpeg'] or
            handler.headers.get('Transfer-Encoding') or len(handler.headers.get_all('Content-Length', [])) != 1):
        return handler.answer(403, error='Reconnect first.')
    if not PUBLISH.acquire(blocking=False):
        return handler.answer(409, error='Finish the current upload first.')
    try:
        n = int(handler.headers['Content-Length'])
        if not 1024 <= n <= MAX_PUBLISH:
            return handler.answer(400, error='Unsupported file size.')
        raw = handler.rfile.read(n)
        if len(raw) != n:
            return handler.answer(400, error='Incomplete file.')
        return handler.answer(200, **publish_bytes(handler.headers.get('X-Herradura-File', ''), raw))
    except Failure as e:
        return handler.answer(e.code, error=str(e))
    except (OSError, ValueError, KeyError, http.HTTPException, TypeError):
        return handler.answer(502, error='GitHub did not confirm this upload. Retry when connected.')
    finally:
        PUBLISH.release()


class Handler(BaseHTTPRequestHandler):
    server_version = 'MySounds/1'
    sys_version = ''
    timeout = 12

    def log_message(self, *_):
        pass

    def valid(self):
        return (self.headers.get_all('Host') == [f'{HOST}:{self.server.server_port}']
                and self.headers.get_all('Origin') == [ORIGIN] and self.path in ('/mp3/v1', '/mp3/publish'))

    def headers_for(self, status, kind, length):
        self._response_started = True
        self.send_response(status)
        if self.valid():
            self.send_header('Access-Control-Allow-Origin', ORIGIN)
            self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type, X-My-Sounds, X-Herradura-Session, X-Herradura-File')
            self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Vary', 'Origin')
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(length))
        if kind == 'audio/mpeg' and getattr(self, 'display_title', ''):
            self.send_header('Access-Control-Expose-Headers', 'X-Herradura-Title')
            self.send_header('X-Herradura-Title', urlparse.quote(self.display_title, safe=''))
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()

    def answer(self, status, **fields):
        payload = json.dumps(fields).encode()
        self.headers_for(status, 'application/json', len(payload))
        self.wfile.write(payload)

    def do_OPTIONS(self):
        self.headers_for(204 if self.valid() else 403, 'text/plain', 0)

    def do_POST(self):
        # Ordinary request failures are isolated so the persistent server stays alive.
        try:
            self._do_POST()
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True
        except Exception as problem:
            print('Recovered from request error: ' + type(problem).__name__, flush=True)
            self.close_connection = True
            if not getattr(self, '_response_started', False):
                try:
                    self.answer(503, error='The Mac companion recovered from a request error. Resume when ready.')
                except OSError:
                    pass

    def _do_POST(self):
        if not self.valid() or self.headers.get('X-My-Sounds') != '1':
            return self.answer(403, error='Open Kike World Music in Chrome.')
        if self.path == '/mp3/publish':
            return music_transfer(self)
        if self.headers.get_content_type() != 'application/json' or self.headers.get('Transfer-Encoding'):
            return self.answer(415, error='Unsupported request type.')
        try:
            n = int(self.headers.get('Content-Length', '0'))
            if not 0 < n <= 3072:
                raise ValueError()
            body = json.loads(self.rfile.read(n))
            if not isinstance(body, dict):
                raise ValueError()
        except (ValueError, OSError):
            return self.answer(400, error='Invalid request.')
        action = body.get('action')
        if action not in ('connect', 'test', 'convert', 'resolve', 'setup', 'library'):
            return self.answer(400, error='Unknown mode.')
        received = body.get('session')
        authorized = (isinstance(received, str) and received.isascii()
                      and secrets.compare_digest(received, AUTH))
        if action != 'connect' and not authorized:
            return self.answer(401, error='Reconnect to the Mac converter.')
        if action in ('resolve','convert') and body.get('approved') is not True:
            return self.answer(403, error='Confirm permission before converting.')
        if action in ('setup','library'):
            try:
                return self.answer(200, **connect_publishing(action == 'setup'))
            except Failure as problem:
                return self.answer(problem.code, error=str(problem))
            except (OSError, ValueError, TypeError, KeyError, AttributeError, sp.SubprocessError, http.HTTPException):
                return self.answer(503, error='Cannot connect publishing. Check Keychain and internet access.')
        if action == 'connect':
            if not CONNECT.acquire(blocking=False):
                return self.answer(409, error='Another Mac connection is being confirmed.')
            try:
                if not authorized:
                    # A missing/old browser token needs explicit confirmation. In background
                    # mode a 15-minute cooldown prevents automatic retries from creating dialogs.
                    global LAST_CONFIRM_ATTEMPT
                    now = time.monotonic()
                    if BACKGROUND and now - LAST_CONFIRM_ATTEMPT < 900:
                        return self.answer(409, error='Mac confirmation is cooling down. Resume shortly.',
                                           retryAfter=max(1, int(900 - (now - LAST_CONFIRM_ATTEMPT))))
                    LAST_CONFIRM_ATTEMPT = now
                    PAIRING['prompted'] = True
                    write_pairing(PAIRING)
                    if not confirm():
                        return self.answer(403, error='Connection canceled on your Mac.')
                    PAIRING['confirmed'] = True
                    PAIRING['prompted'] = True
                    write_pairing(PAIRING)
                return self.answer(200, session=AUTH, search=True, protocol=2, turbo=True,
                                   capacity=TURBO.limit,
                                   freeMiB=shutil.disk_usage(tempfile.gettempdir()).free//1048576)
            finally:
                CONNECT.release()
        admitted, retry_after = TURBO.acquire()
        if not admitted:
            return self.answer(503, error='Turbo is protecting the Mac. Retrying automatically.',
                               admission=True, retryAfter=retry_after, capacity=TURBO.limit)
        outcome = 0
        try:
            if action == 'resolve':
                result = resolve_search(body.get('video'))
                self.answer(200, **result)
                outcome = 200
                return
            with tempfile.TemporaryDirectory(prefix='mysounds-') as tmp:
                folder = Path(tmp)
                recording = source(body.get('video'), folder) if action == 'convert' else None
                output = encode(folder, recording)
                title = folder/'track-title.txt'
                self.display_title = title.read_text(encoding='utf-8',errors='replace').strip()[:120] if title.exists() else ''
                with output.open('rb') as audio:
                    self.headers_for(200, 'audio/mpeg', output.stat().st_size)
                    shutil.copyfileobj(audio, self.wfile, 256 * 1024)
                outcome = 200
        except (BrokenPipeError, ConnectionResetError):
            return
        except Failure as problem:
            outcome = problem.code
            self.answer(problem.code, error=str(problem), capacity=TURBO.limit)
        except sp.TimeoutExpired:
            outcome = 504
            self.answer(504, error='The Mac conversion timed out. Turbo will adjust automatically.', capacity=TURBO.limit)
        except (OSError, ValueError, IndexError, KeyError, sp.SubprocessError):
            outcome = 503
            self.answer(503, error='Turbo is adjusting to the Mac tools, network and free space.', capacity=TURBO.limit)
        finally:
            TURBO.release(outcome)


def main():
    os.umask(0o077)
    for program in ('yt-dlp', 'ffmpeg', 'ffprobe', 'deno'):
        if not shutil.which(program):
            raise SystemExit(f'{program} is missing. Reopen Kike World Music.command.')
    try:
        sp.run(['yt-dlp', '--ignore-config', '--no-plugin-dirs', '--version'], check=True, timeout=25)
    except (sp.SubprocessError, OSError):
        raise SystemExit('The downloader did not start. Check your Homebrew installation.')
    try:
        server = ThreadingHTTPServer((HOST, PORT), Handler)
    except OSError:
        raise SystemExit('The Mac port is in use. If Kike World Music is already running, use its existing window.')
    with server:
        print('\nKike World Music is ready. Persistent pairing is active.', flush=True)
        print('Automatic work requires a logged-in Mac user, an awake Mac, Chrome Studio available, and folder permission previously granted.', flush=True)
        print('Chrome Studio owns the song queue and File System Access folder. The companion cannot download with Studio closed.', flush=True)
        print('Sleep and network interruptions can resume when Chrome Studio reconnects. No macOS or Chrome permission is bypassed.', flush=True)
        if BACKGROUND:
            print('Background mode is ready. LaunchAgent keeps this server alive; Chrome is not reopened and pairing prompts are cooldown-limited.', flush=True)
        else:
            print('In Kike World Music Studio click Connect Mac converter. Press Control-C here to quit.', flush=True)
            print(ORIGIN + '/herradura-fishing/studio.html#mix2', flush=True)
            sp.run(['/usr/bin/open', '-a', 'Google Chrome', ORIGIN + '/herradura-fishing/studio.html#mix2'], check=False)

        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print('Kike World Music stopped.')


if __name__ == '__main__':
    try:
        main()
    except Exception as problem:
        mode = 'LaunchAgent will restart it' if BACKGROUND else 'reopen the companion to restart it'
        print('Kike World Music stopped unexpectedly (' + type(problem).__name__ + '); ' + mode + '.', flush=True)
        raise
MY_SOUNDS_PYTHON
