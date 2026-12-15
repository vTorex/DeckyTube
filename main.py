import asyncio
import json
import os
import random
import shutil
import subprocess
import pwd
import re
import secrets
import socket
import time
import threading
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import decky

SETTINGS_PATH = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "settings.json")
DEFAULT_SETTINGS = {
    "mode": "video",
    "volume": 0.8,
    "quality": "480",
    "history": [],
    "floating": True,
    "pip_size": 0.38,
    "pip_position": "bottom-right",
    "seek_step": 10,
    "rear_seek": "L4/R4",
}
PLAYER_PORT = 28765

# State for the floating player page. It lives in the backend (not in the
# Quick Access panel), so playback keeps going after the panel closes.
PLAYER_STATE = {
    "seq": 0,
    "mode": "video",
    "video_url": "",
    "audio_url": "",
    "thumbnail": "",
    "title": "",
    "volume": 0.8,
    "paused": False,
    "stopped": True,
    "seek_seq": 0,
    "seek_delta": 0,
    "seek_to": -1,
    "seek_step": 10,
}

# Cumulative drag/resize deltas sent by the player page (touch), applied
# by the frontend to the floating window bounds.
PIP_TRANSFORM = {"seq": 0, "cx": 0.0, "cy": 0.0, "cw": 0.0, "iw": 0}

PLAYER_HTML = """<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  html,body{margin:0;padding:0;background:#000;height:100%;overflow:hidden;
    font-family:sans-serif;color:#fff;-webkit-user-select:none;user-select:none}
  #wrap{position:relative;width:100%;height:100%}
  video{width:100%;height:100%;display:block;object-fit:contain;background:#000}
  #audio-ui{display:none;width:100%;height:100%;align-items:center;gap:10px;
    padding:8px;box-sizing:border-box;background:#111}
  #audio-ui img{height:100%;border-radius:6px}
  #audio-ui .t{font-size:13px;line-height:1.35;overflow:hidden}
  #controls{position:absolute;left:0;right:0;bottom:0;padding:6px 10px 8px;
    background:linear-gradient(transparent,rgba(0,0,0,.85));
    transition:opacity .3s}
  #controls.hidden{opacity:0;pointer-events:none}
  #bar-row{display:flex;align-items:center;gap:8px}
  #time{font-size:12px;min-width:86px;text-align:center;
    text-shadow:0 1px 2px #000}
  input[type=range]{flex:1;-webkit-appearance:none;appearance:none;height:8px;
    border-radius:4px;background:rgba(255,255,255,.35);outline:none}
  input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;
    height:20px;border-radius:50%;background:#f00;border:2px solid #fff}
  #btn-row{display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:nowrap}
  .btn{background:rgba(255,255,255,.18);border:none;color:#fff;font-size:14px;
    padding:6px 10px;border-radius:8px;cursor:pointer;flex:0 1 auto;min-width:0;
    white-space:nowrap}
  @media (max-width:420px){
    .btn{font-size:12px;padding:5px 7px}
    #title{display:none}
    #time{font-size:11px;min-width:70px}
    #controls{padding:4px 6px 6px}
  }
  .btn:active{background:rgba(255,255,255,.4)}
  #drag{position:absolute;top:0;left:0;right:0;height:26px;cursor:move;
    background:linear-gradient(rgba(0,0,0,.55),transparent);
    display:flex;align-items:center;justify-content:center;
    font-size:13px;letter-spacing:3px;touch-action:none;z-index:5}
  #resize{position:absolute;right:0;bottom:0;width:34px;height:34px;
    cursor:nwse-resize;touch-action:none;z-index:6;
    background:linear-gradient(315deg,rgba(255,255,255,.65) 0 8px,transparent 9px)}
  #title{flex:1;font-size:12px;white-space:nowrap;overflow:hidden;
    text-overflow:ellipsis;text-shadow:0 1px 2px #000}
</style></head><body>
<div id="wrap">
  <video id="v" autoplay playsinline preload="auto"></video>
  <div id="audio-ui"><img id="thumb"><div class="t" id="atitle"></div></div>
  <div id="drag">&#8942;&#8942;&#8942;</div>
  <div id="msg" style="position:absolute;inset:0;display:flex;align-items:center;
    justify-content:center;font-size:15px;text-shadow:0 1px 3px #000;
    pointer-events:none;text-align:center;padding:20px"></div>
  <div id="resize"></div>
  <div id="controls">
    <div id="bar-row">
      <span id="time">0:00 / 0:00</span>
      <input id="seek" type="range" min="0" max="1000" value="0">
    </div>
    <div id="btn-row">
      <button class="btn" id="back">-10s</button>
      <button class="btn" id="playpause">Pause</button>
      <button class="btn" id="fwd">+10s</button>
      <button class="btn" id="fullscreen">⛶</button>
      <button class="btn" id="close">✖</button>
      <span id="title"></span>
    </div>
  </div>
</div>
<audio id="a" autoplay preload="auto"></audio>
<script>
const v=document.getElementById('v'), a=document.getElementById('a');
const audioUi=document.getElementById('audio-ui');
const controls=document.getElementById('controls');
const seek=document.getElementById('seek');
const timeEl=document.getElementById('time');
const ppBtn=document.getElementById('playpause');
let curSeq=-1, curMode='video', curSeekSeq=-1, seeking=false, hideTimer=null;
let userPaused=false, seekStep=10, lastState=null, triedDirect=false;
const msg=document.getElementById('msg');
function setMsg(t){msg.textContent=t||'';}
v.addEventListener('waiting',()=>setMsg('Buffering...'));
v.addEventListener('playing',()=>setMsg(''));
v.addEventListener('error',()=>{
  if(!triedDirect && lastState && lastState.video_url){
    triedDirect=true; setMsg('Retrying direct stream...');
    v.src=lastState.video_url; v.play().catch(()=>{});
    if(lastState.audio_url){a.src=lastState.audio_url;a.play().catch(()=>{});}
  }else{
    setMsg('Video error '+(v.error?v.error.code:'')+' mp4:'+v.canPlayType('video/mp4; codecs="avc1.4D401E"')+' webm:'+v.canPlayType('video/webm; codecs="vp9"'));
  }
},true);

function fmt(t){ if(!isFinite(t)||t<0)t=0; const m=Math.floor(t/60),
  s=Math.floor(t%60); return m+':'+String(s).padStart(2,'0'); }
function media(){ return curMode==='audio'?a:v; }
function showControls(){
  controls.classList.remove('hidden');
  clearTimeout(hideTimer);
  hideTimer=setTimeout(()=>controls.classList.add('hidden'),3500);
}
document.getElementById('wrap').addEventListener('pointerdown',showControls);
showControls();

function doSeek(t){
  const m=media(); if(!isFinite(m.duration))return;
  t=Math.max(0,Math.min(m.duration,t));
  v.currentTime=t; if(a.src)a.currentTime=t;
}
document.getElementById('back').onclick=(e)=>{e.stopPropagation();
  doSeek(media().currentTime-seekStep); showControls();};
document.getElementById('fwd').onclick=(e)=>{e.stopPropagation();
  doSeek(media().currentTime+seekStep); showControls();};
ppBtn.onclick=(e)=>{e.stopPropagation();
  userPaused=!userPaused;
  if(userPaused){v.pause();a.pause();}else{v.play().catch(()=>{});a.play().catch(()=>{});}
  ppBtn.textContent=userPaused?'Play':'Pause'; showControls();};
function sendAction(action){
  try{
    const w=new WebSocket('ws://127.0.0.1:28766');
    w.onopen=()=>{w.send(JSON.stringify({action})); setTimeout(()=>w.close(),200);};
  }catch(e){}
}
document.getElementById('close').onclick=(e)=>{e.stopPropagation();
  v.pause();a.pause();sendAction('close');};
document.getElementById('fullscreen').onclick=(e)=>{e.stopPropagation();
  sendAction('fullscreen');showControls();};
let endedSent=false;
function onEnded(){ if(!endedSent){endedSent=true;sendAction('ended');} }
v.addEventListener('ended',onEnded);
a.addEventListener('ended',onEnded);
seek.addEventListener('pointerdown',()=>{seeking=true;});
seek.addEventListener('input',()=>{
  const m=media(); if(isFinite(m.duration))
    timeEl.textContent=fmt(seek.value/1000*m.duration)+' / '+fmt(m.duration);
});
seek.addEventListener('change',()=>{
  const m=media(); if(isFinite(m.duration)) doSeek(seek.value/1000*m.duration);
  seeking=false; showControls();
});

setInterval(()=>{
  const m=media();
  if(!seeking && isFinite(m.duration) && m.duration>0){
    seek.value=Math.round(m.currentTime/m.duration*1000);
    timeEl.textContent=fmt(m.currentTime)+' / '+fmt(m.duration);
  }
  if(!userPaused) ppBtn.textContent=m.paused?'Play':'Pause';
  fetch('/progress?t='+m.currentTime+'&d='+(m.duration||0)).catch(()=>{});
},1000);

async function poll(){
  try{
    const s=await (await fetch('/state.json',{cache:'no-store'})).json();
    if(s.seq!==curSeq){
      curSeq=s.seq; curMode=s.mode; userPaused=false;
      lastState=s; triedDirect=false; setMsg('Loading...');
      seekStep=s.seek_step||10;
      document.getElementById('back').textContent='-'+seekStep+'s';
      document.getElementById('fwd').textContent='+'+seekStep+'s';
      document.getElementById('thumb').src=s.thumbnail||'';
      document.getElementById('atitle').textContent=s.title||'';
      document.getElementById('title').textContent=s.title||'';
      if(s.mode==='audio'){
        v.style.display='none'; audioUi.style.display='flex';
        v.removeAttribute('src'); v.load();
        a.src='/proxy/audio?seq='+s.seq; a.play().catch(()=>{});
      }else{
        audioUi.style.display='none'; v.style.display='block';
        v.src='/proxy/video?seq='+s.seq;
        v.muted=!!s.audio_url;
        if(s.audio_url){ a.src='/proxy/audio?seq='+s.seq; a.play().catch(()=>{}); }
        else { a.removeAttribute('src'); a.load(); }
        v.play().catch(()=>{});
      }
      showControls();
    }
    if(s.seek_seq!==curSeekSeq){
      if(curSeekSeq!==-1){
        if(s.seek_to>=0) doSeek(s.seek_to);
        else if(s.seek_delta) doSeek(media().currentTime+s.seek_delta);
      }
      curSeekSeq=s.seek_seq;
    }
    const vol=(typeof s.volume==='number')?s.volume:0.8;
    a.volume=vol; if(!v.muted) v.volume=vol;
    if(s.stopped){ v.pause(); a.pause(); }
    else if(s.paused){ if(!v.paused)v.pause(); if(!a.paused)a.pause(); }
    else if(!userPaused){
      if(curMode!=='audio' && v.paused && v.src) v.play().catch(()=>{});
      if(a.src && a.paused) a.play().catch(()=>{});
    }
    // Gentle sync only: frequent corrections cause stutter.
    if(curMode!=='audio' && a.src && !v.paused && !seeking &&
       a.readyState>=3 && Math.abs(v.currentTime-a.currentTime)>1.2){
      a.currentTime=v.currentTime;
    }
  }catch(e){}
  setTimeout(poll,1000);
}
// Touch drag to move, corner drag to resize: deltas go to the backend,
// the plugin frontend applies them to the floating window bounds.
function makeDraggable(el, mode){
  let last=null, acc={dx:0,dy:0,dw:0}, timer=null, ws=null;
  try{ws=new WebSocket('ws://127.0.0.1:28766');}catch(e){}
  const flush=()=>{
    if(acc.dx||acc.dy||acc.dw){
      if(ws&&ws.readyState===1){
        ws.send(JSON.stringify({dx:acc.dx,dy:acc.dy,dw:acc.dw,iw:window.innerWidth}));
        fetch('/transform?dx='+acc.dx+'&dy='+acc.dy+'&dw='+acc.dw+'&iw='+window.innerWidth).catch(()=>{});
      }else{
        fetch('/transform?dx='+acc.dx+'&dy='+acc.dy+'&dw='+acc.dw+'&iw='+window.innerWidth).catch(()=>{});
        try{ws=new WebSocket('ws://127.0.0.1:28766');}catch(e){}
      }
    }
    acc={dx:0,dy:0,dw:0};
  };
  el.addEventListener('pointerdown',e=>{
    last={x:e.clientX,y:e.clientY}; el.setPointerCapture(e.pointerId);
    e.stopPropagation();
  });
  el.addEventListener('pointermove',e=>{
    if(!last)return;
    const dx=e.clientX-last.x, dy=e.clientY-last.y;
    last={x:e.clientX,y:e.clientY};
    if(mode==='move'){acc.dx+=dx;acc.dy+=dy;}else{acc.dw+=dx;}
    if(!timer)timer=setTimeout(()=>{timer=null;flush();},16);
  });
  const end=()=>{last=null;flush();};
  el.addEventListener('pointerup',end);
  el.addEventListener('pointercancel',end);
}
makeDraggable(document.getElementById('drag'),'move');
makeDraggable(document.getElementById('resize'),'resize');
poll();
</script></body></html>"""


class _PlayerHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/proxy/"):
            self._proxy()
            return
        if self.path.startswith("/progress"):
            from urllib.parse import parse_qs, urlparse

            q = parse_qs(urlparse(self.path).query)
            try:
                PROGRESS["t"] = float(q.get("t", [0])[0])
                PROGRESS["d"] = float(q.get("d", [0])[0])
            except (TypeError, ValueError):
                pass
            body = b"{}"
            self.send_response(200)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path.startswith("/transform.json"):
            body = json.dumps(PIP_TRANSFORM).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path.startswith("/transform"):
            from urllib.parse import parse_qs, urlparse

            q = parse_qs(urlparse(self.path).query)
            for key, field in (("dx", "cx"), ("dy", "cy"), ("dw", "cw")):
                try:
                    PIP_TRANSFORM[field] += float(q.get(key, [0])[0])
                except Exception:
                    pass
            try:
                PIP_TRANSFORM["iw"] = float(q.get("iw", [0])[0])
            except (TypeError, ValueError):
                pass
            PIP_TRANSFORM["seq"] += 1
            body = b"{}"
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path.startswith("/state.json"):
            body = json.dumps(PLAYER_STATE).encode()
            ctype = "application/json"
        else:
            body = PLAYER_HTML.encode()
            ctype = "text/html; charset=utf-8"
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _proxy(self):
        """Stream the googlevideo URL through the backend in 1 MiB range
        chunks. A single browser connection to googlevideo gets throttled
        hard enough to stutter even at 360p; chunked range requests are
        the standard way around that throttle (yt-dlp does the same)."""
        kind = "audio" if "/proxy/audio" in self.path else "video"
        url = PLAYER_STATE.get("audio_url" if kind == "audio" else "video_url")
        if not url:
            self.send_error(404)
            return
        start = 0
        range_header = self.headers.get("Range", "")
        m = re.match(r"bytes=(\d+)-", range_header or "")
        if m:
            start = int(m.group(1))
        chunk = 1024 * 1024
        total = None
        sent_header = False
        pos = start
        try:
            while True:
                req = urllib.request.Request(
                    url,
                    headers={
                        "User-Agent": "Mozilla/5.0",
                        "Range": f"bytes={pos}-{pos + chunk - 1}",
                    },
                )
                got = 0
                with urllib.request.urlopen(req, timeout=30) as resp:
                    cr = resp.headers.get("Content-Range", "")
                    mm = re.search(r"/(\d+)$", cr or "")
                    if mm:
                        total = int(mm.group(1))
                    ctype = resp.headers.get("Content-Type", "video/mp4")
                    if not sent_header:
                        self.send_response(206 if start else 200)
                        self.send_header("Content-Type", ctype)
                        self.send_header("Accept-Ranges", "bytes")
                        if total:
                            self.send_header(
                                "Content-Length", str(total - start)
                            )
                            if start:
                                self.send_header(
                                    "Content-Range",
                                    f"bytes {start}-{total - 1}/{total}",
                                )
                        self.end_headers()
                        sent_header = True
                    # Stream sub-chunks as they arrive so seeking starts
                    # playing immediately instead of waiting for 4 MiB.
                    while True:
                        data = resp.read(256 * 1024)
                        if not data:
                            break
                        self.wfile.write(data)
                        self.wfile.flush()
                        got += len(data)
                if not got:
                    break
                pos += got
                if total and pos >= total:
                    break
                if got < chunk and not total:
                    break
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            decky.logger.warning(f"YouTube Overlay proxy: {e}")
            if not sent_header:
                try:
                    self.send_error(502)
                except Exception:
                    pass

    def log_message(self, *args):
        pass


def _start_player_server():
    try:
        server = ThreadingHTTPServer(("0.0.0.0", PLAYER_PORT), _PlayerHandler)
    except OSError as e:
        decky.logger.warning(f"YouTube Overlay player server: {e}")
        return
    threading.Thread(target=server.serve_forever, daemon=True).start()
    decky.logger.info("YouTube Overlay player server started")


def _yt_dlp_cmd():
    """Find yt-dlp: bundled binary first, then PATH."""
    bundled = os.path.join(decky.DECKY_PLUGIN_DIR, "bin", "yt-dlp")
    if os.path.isfile(bundled) and os.access(bundled, os.X_OK):
        return [bundled]
    found = shutil.which("yt-dlp")
    if found:
        return [found]
    return None


def _deck_home():
    # The plugin backend may run as root; browser profiles live in deck's home.
    if os.path.isdir("/home/deck"):
        return "/home/deck"
    return os.path.expanduser("~")


# Firefox profile locations on SteamOS (normal + Flatpak installs).
# DeckyTube supports one sign-in method only: Login by Firefox.
BROWSER_PROFILE_DIRS = {
    "firefox": [
        ".mozilla/firefox",
        ".var/app/org.mozilla.firefox/.mozilla/firefox",
    ],
}


_WS_CLIENTS = set()
_WS_LOCK = threading.Lock()


def _ws_send(conn, payload: bytes):
    header = bytearray([0x81])
    if len(payload) < 126:
        header.append(len(payload))
    elif len(payload) < 65536:
        header.append(126)
        header += len(payload).to_bytes(2, "big")
    else:
        header.append(127)
        header += len(payload).to_bytes(8, "big")
    conn.sendall(bytes(header) + payload)


def _ws_server():
    """Relay drag deltas from the player page to the plugin frontend
    instantly, instead of polling (which made dragging choppy)."""
    import base64
    import hashlib
    import socket

    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    try:
        srv.bind(("127.0.0.1", 28766))
        srv.listen(8)
    except Exception as e:
        decky.logger.warning(f"ws server: {e}")
        return
    while True:
        try:
            conn, _ = srv.accept()
        except Exception:
            continue
        threading.Thread(target=_ws_client, args=(conn,), daemon=True).start()


def _ws_client(conn):
    import base64
    import hashlib

    try:
        data = b""
        while b"\r\n\r\n" not in data:
            chunk = conn.recv(4096)
            if not chunk:
                conn.close()
                return
            data += chunk
        key = ""
        for line in data.decode("latin1").split("\r\n"):
            if line.lower().startswith("sec-websocket-key:"):
                key = line.split(":", 1)[1].strip()
        accept = base64.b64encode(
            hashlib.sha1(
                (key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()
            ).digest()
        ).decode()
        conn.sendall(
            (
                "HTTP/1.1 101 Switching Protocols\r\n"
                "Upgrade: websocket\r\n"
                "Connection: Upgrade\r\n"
                f"Sec-WebSocket-Accept: {accept}\r\n\r\n"
            ).encode()
        )
        with _WS_LOCK:
            _WS_CLIENTS.add(conn)
        buf = b""
        while True:
            chunk = conn.recv(65536)
            if not chunk:
                break
            buf += chunk
            while len(buf) >= 2:
                b0, b1 = buf[0], buf[1]
                length = b1 & 0x7F
                offset = 2
                if length == 126:
                    if len(buf) < 4:
                        break
                    length = int.from_bytes(buf[2:4], "big")
                    offset = 4
                elif length == 127:
                    if len(buf) < 10:
                        break
                    length = int.from_bytes(buf[2:10], "big")
                    offset = 10
                masked = b1 & 0x80
                mask = b""
                if masked:
                    if len(buf) < offset + 4:
                        break
                    mask = buf[offset:offset + 4]
                    offset += 4
                if len(buf) < offset + length:
                    break
                payload = bytearray(buf[offset:offset + length])
                buf = buf[offset + length:]
                if masked:
                    for i in range(len(payload)):
                        payload[i] ^= mask[i % 4]
                opcode = b0 & 0x0F
                if opcode == 8:
                    raise ConnectionError("close")
                if opcode == 9:
                    continue
                if opcode in (1, 2):
                    with _WS_LOCK:
                        targets = [c for c in _WS_CLIENTS if c is not conn]
                    for target in targets:
                        try:
                            _ws_send(target, bytes(payload))
                        except Exception:
                            with _WS_LOCK:
                                _WS_CLIENTS.discard(target)
    except Exception:
        pass
    finally:
        with _WS_LOCK:
            _WS_CLIENTS.discard(conn)
        try:
            conn.close()
        except Exception:
            pass


def _touch_drag_loop():
    """Read the touchscreen directly so the floating window can be
    dragged while a game has focus (Steam only routes touch to the
    game then). Emits fractional deltas over the websocket relay."""
    import fcntl
    import glob
    import select
    import struct

    def abs_max(fd, code):
        # EVIOCGABS: _IOR('E', 0x40 + code, struct input_absinfo[24])
        buf = bytearray(24)
        try:
            fcntl.ioctl(fd, 0x80184540 + code, buf, True)
            _value, _min, maximum = struct.unpack("iii", buf[:12])
            return maximum or 32767
        except Exception:
            return 32767

    fds = {}
    last_scan = 0.0
    dragging = False
    last_pos = None
    cur = {"x": None, "y": None}
    while True:
        try:
            if time.time() - last_scan > 10:
                last_scan = time.time()
                known = set(fds.values())
                for name_file in glob.glob(
                    "/sys/class/input/event*/device/name"
                ):
                    try:
                        with open(name_file) as f:
                            name = f.read().lower()
                    except Exception:
                        continue
                    has_mt = False
                    try:
                        cap_file = name_file.replace(
                            "/name", "/capabilities/abs"
                        )
                        with open(cap_file) as f:
                            words = [int(w, 16) for w in f.read().split()]
                        # ABS_MT_POSITION_X = 0x35 = 53
                        word = words[-(53 // 64) - 1] if len(words) > 53 // 64 else 0
                        has_mt = bool(word & (1 << (53 % 64)))
                    except Exception:
                        pass
                    if "touch" not in name and not has_mt:
                        continue
                    node = "/dev/input/" + name_file.split("/")[4]
                    if node in known:
                        continue
                    try:
                        fd = os.open(node, os.O_RDONLY | os.O_NONBLOCK)
                        fds[fd] = node
                        decky.logger.info(f"touch drag device: {node} {name.strip()}")
                        if node not in TOUCH_DIAG["devices"]:
                            TOUCH_DIAG["devices"].append(
                                f"{node} {name.strip()}"
                            )
                    except Exception:
                        pass
            if not fds:
                time.sleep(3)
                continue
            readable, _, _ = select.select(list(fds), [], [], 2.0)
            for fd in readable:
                try:
                    data = os.read(fd, 24 * 64)
                except Exception:
                    try:
                        os.close(fd)
                    except Exception:
                        pass
                    fds.pop(fd, None)
                    continue
                max_x = abs_max(fd, 0x35)
                max_y = abs_max(fd, 0x36)
                for off in range(0, len(data) - 23, 24):
                    _sec, _usec, ev_type, code, value = struct.unpack(
                        "qqHHi", data[off:off + 24]
                    )
                    if ev_type == 3 and code == 0x35:
                        cur["x"] = value / max_x
                    elif ev_type == 3 and code == 0x36:
                        cur["y"] = value / max_y
                    elif ev_type == 1 and code == 330:  # BTN_TOUCH
                        TOUCH_DIAG["events"] += 1
                        TOUCH_DIAG["last"] = (
                            f"touch={value} x={cur['x']} y={cur['y']} "
                            f"bounds={WINDOW_BOUNDS}"
                        )
                        if value == 1 and cur["x"] is not None:
                            b = WINDOW_BOUNDS
                            if (
                                b["visible"]
                                and b["x"] <= cur["x"] <= b["x"] + b["w"]
                                and b["y"] <= cur["y"] <= b["y"] + b["h"]
                            ):
                                dragging = True
                                last_pos = (cur["x"], cur["y"])
                        else:
                            dragging = False
                            last_pos = None
                    elif ev_type == 0 and code == 0:  # SYN_REPORT
                        if dragging and last_pos and cur["x"] is not None:
                            fx = cur["x"] - last_pos[0]
                            fy = cur["y"] - last_pos[1]
                            if fx or fy:
                                last_pos = (cur["x"], cur["y"])
                                WINDOW_BOUNDS["x"] = max(
                                    0.0, min(0.95, WINDOW_BOUNDS["x"] + fx)
                                )
                                WINDOW_BOUNDS["y"] = max(
                                    0.0, min(0.95, WINDOW_BOUNDS["y"] + fy)
                                )
                                payload = json.dumps(
                                    {"fx": fx, "fy": fy}
                                ).encode()
                                with _WS_LOCK:
                                    targets = list(_WS_CLIENTS)
                                for target in targets:
                                    try:
                                        _ws_send(target, payload)
                                    except Exception:
                                        with _WS_LOCK:
                                            _WS_CLIENTS.discard(target)
        except Exception as e:
            decky.logger.warning(f"touch drag loop: {e}")
            time.sleep(2)


class Plugin:
    settings = dict(DEFAULT_SETTINGS)

    async def _main(self):
        self._load_settings()
        _start_player_server()
        threading.Thread(target=_ws_server, daemon=True).start()
        threading.Thread(target=_touch_drag_loop, daemon=True).start()
        decky.logger.info("YouTube Overlay loaded")

    async def _unload(self):
        decky.logger.info("YouTube Overlay unloaded")

    async def _uninstall(self):
        pass

    def _load_settings(self):
        try:
            with open(SETTINGS_PATH, "r", encoding="utf-8") as f:
                self.settings = {**DEFAULT_SETTINGS, **json.load(f)}
        except Exception:
            self.settings = dict(DEFAULT_SETTINGS)
        # Quality was not user-selectable before v0.5; 720p stutters in
        # the floating window, so migrate the old default to 480p.
        if self.settings.get("quality") == "720" and not self.settings.get(
            "quality_chosen"
        ):
            self.settings["quality"] = "480"

    def _save_settings(self):
        os.makedirs(os.path.dirname(SETTINGS_PATH), exist_ok=True)
        with open(SETTINGS_PATH, "w", encoding="utf-8") as f:
            json.dump(self.settings, f, ensure_ascii=False)

    async def get_settings(self):
        return self.settings

    async def set_setting(self, key, value):
        self.settings[key] = value
        self._save_settings()
        return self.settings

    def _cookie_args(self):
        b = self.settings.get("cookies_browser") or ""
        if b == "firefox" or b.startswith("firefox:"):
            return ["--cookies-from-browser", b]
        return []

    def _authuser_args(self, authuser="settings"):
        """Select which signed-in Google account YouTube should use.

        Accounts signed in to the same browser profile are numbered by
        sign-in order (0 = first). X-Goog-AuthUser picks one of them.
        """
        n = None if authuser == "settings" else authuser
        if n is None:
            return []
        return ["--add-header", f"X-Goog-AuthUser:{int(n)}"]

    def _deck_subprocess_kwargs(self):
        """Run yt-dlp as the deck user (when backend is root) so it can
        read the browser profile and unlock cookies via the desktop
        session keyring (kwallet/gnome), which root cannot access."""
        env = dict(os.environ)
        env["HOME"] = _deck_home()
        kwargs = {"env": env}
        try:
            deck = pwd.getpwnam("deck")
        except Exception:
            return kwargs
        runtime = f"/run/user/{deck.pw_uid}"
        env["XDG_RUNTIME_DIR"] = runtime
        env["DBUS_SESSION_BUS_ADDRESS"] = f"unix:path={runtime}/bus"
        if os.geteuid() == 0 and deck.pw_uid != 0:
            kwargs["user"] = deck.pw_uid
            kwargs["group"] = deck.pw_gid
            env["USER"] = "deck"
            env["LOGNAME"] = "deck"
        return kwargs

    async def _run_yt_dlp(self, args, timeout=60, extra_cookie_args=None,
                          authuser="settings", use_cookies=True):
        cmd = _yt_dlp_cmd()
        if not cmd:
            return {"error": "yt-dlp not found"}
        if not use_cookies:
            cookie_args = []
        else:
            cookie_args = (
                extra_cookie_args
                if extra_cookie_args is not None
                else self._cookie_args()
            )
        proc = await asyncio.create_subprocess_exec(
            *cmd, *cookie_args, *self._authuser_args(authuser), *args,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            **self._deck_subprocess_kwargs(),
        )
        try:
            out, err = await asyncio.wait_for(proc.communicate(), timeout=timeout)
        except asyncio.TimeoutError:
            proc.kill()
            return {"error": "yt-dlp timed out"}
        if proc.returncode != 0:
            return {"error": err.decode(errors="replace")[-500:]}
        return {"stdout": out.decode(errors="replace")}

    async def install_yt_dlp(self):
        bin_dir = os.path.join(decky.DECKY_PLUGIN_DIR, "bin")
        os.makedirs(bin_dir, exist_ok=True)
        dest = os.path.join(bin_dir, "yt-dlp")
        url = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp"
        proc = await asyncio.create_subprocess_exec(
            "curl", "-L", "-o", dest, url,
            stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
        )
        await proc.communicate()
        if proc.returncode != 0 or not os.path.isfile(dest):
            return {"ok": False, "error": "download failed"}
        os.chmod(dest, 0o755)
        return {"ok": True}

    def _parse_results(self, stdout):
        results = []
        for line in stdout.splitlines():
            try:
                d = json.loads(line)
            except Exception:
                continue
            if not d.get("id"):
                continue
            results.append({
                "id": d.get("id"),
                "title": d.get("title"),
                "channel": d.get("channel") or d.get("uploader"),
                "duration": d.get("duration"),
                "thumbnail": f"https://i.ytimg.com/vi/{d.get('id')}/mqdefault.jpg",
            })
        return results

    async def search(self, query, count=12):
        res = await self._run_yt_dlp([
            "--flat-playlist", "--dump-json", "--no-warnings",
            f"ytsearch{count}:{query}",
        ])
        if "error" in res:
            return res
        return {"results": self._parse_results(res["stdout"])}

    async def get_stream(self, video_id, mode="video"):
        """Resolve a direct media stream URL. Direct streams carry no ads."""
        if mode == "audio":
            fmt = "bestaudio[ext=m4a][protocol=https]/bestaudio[protocol=https]/bestaudio/best"
        else:
            q = self.settings.get("quality", "480")
            # Direct https DASH only: VP9 is served as HLS here, which
            # Steam's browser cannot play (MEDIA_ERR_SRC_NOT_SUPPORTED).
            # vp9 (not vp09, which is HLS) webm DASH plays in Steam's
            # browser; avc1 mp4 gives MEDIA_ERR_SRC_NOT_SUPPORTED there.
            fmt = (
                f"bestvideo[height<={q}][vcodec^=vp9][protocol=https]"
                f"+bestaudio[ext=webm][protocol=https]/"
                f"bestvideo[height<={q}][vcodec^=av01][protocol=https]"
                f"+bestaudio[protocol=https]/"
                f"bestvideo[height<={q}][vcodec^=avc1][protocol=https]"
                f"+bestaudio[ext=m4a][protocol=https]/"
                f"best[height<={q}][protocol=https]/best"
            )
        # Logged-in sessions often get SABR-only formats (no direct URLs),
        # so fetch streams anonymously first; cookies only as fallback
        # (e.g. age-restricted videos).
        args = [
            "-f", fmt, "-g", "--no-warnings",
            f"https://www.youtube.com/watch?v={video_id}",
        ]
        res = await self._run_yt_dlp(args, use_cookies=False, authuser=None)
        if "error" in res:
            res = await self._run_yt_dlp(args)
        if "error" in res:
            return res
        urls = [u for u in res["stdout"].splitlines() if u.startswith("http")]
        if not urls:
            return {"error": "no stream found"}
        if mode == "audio" or len(urls) == 1:
            return {"url": urls[0], "mode": mode}
        return {"video_url": urls[0], "audio_url": urls[1], "mode": mode}

    async def import_cookies(self, browser="firefox"):
        """Use the login session from a browser on the Deck (log in there first).

        Tries the plain browser name, then the known profile folders
        (normal and Flatpak installs) under deck's home directory.
        """
        browser = "firefox"
        yt_name = "firefox"
        home = _deck_home()
        profile_paths = [
            os.path.join(home, rel)
            for rel in BROWSER_PROFILE_DIRS.get(browser, [])
            if os.path.isdir(os.path.join(home, rel))
        ]
        candidates = [yt_name]
        candidates += [f"{yt_name}:{path}" for path in profile_paths]
        last_error = "browser profile not found"
        for spec in candidates:
            res = await self._run_yt_dlp(
                [
                    "--flat-playlist", "--dump-json", "--no-warnings",
                    "--playlist-items", "1",
                    ":ytsubs",
                ],
                timeout=90,
                extra_cookie_args=["--cookies-from-browser", spec],
            )
            if "error" not in res:
                self.settings["cookies_browser"] = spec
                self.settings.pop("cookies_file", None)
                self._save_settings()
                return {"ok": True, "browser": browser}
            last_error = res["error"]
        return {"ok": False, "error": last_error}

    async def account_status(self):
        spec = self.settings.get("cookies_browser") or ""
        logged_in = spec == "firefox" or spec.startswith("firefox:")
        return {
            "logged_in": logged_in,
            "browser": "firefox" if logged_in else None,
        }

    async def feed(self, kind="recommended", count=20):
        # yt-dlp feed extractors only match these keywords (and youtube.com/
        # for recommended); /feed/... URLs return nothing.
        urls = {
            "recommended": ":ytrec",
            "subscriptions": ":ytsubs",
            "history": ":ythis",
            "trending": "https://www.youtube.com/feed/trending",
        }
        url = urls.get(kind, urls["recommended"])
        if kind != "recommended":
            res = await self._run_yt_dlp([
                "--flat-playlist", "--dump-json", "--no-warnings",
                "--playlist-items", f"1-{count}", url,
            ], timeout=90)
            if "error" in res:
                return res
            return {"results": self._parse_results(res["stdout"])}
        # YouTube returns the same first page every time, so fetch a
        # larger pool from recommendations + subscriptions, drop what
        # was shown last time, shuffle, and serve a fresh selection.
        async def fetch(u, n):
            r = await self._run_yt_dlp([
                "--flat-playlist", "--dump-json", "--no-warnings",
                "--playlist-items", f"1-{n}", u,
            ], timeout=90)
            if "error" in r:
                return r
            return self._parse_results(r["stdout"])

        rec, subs = await asyncio.gather(
            fetch(":ytrec", 60), fetch(":ytsubs", 30)
        )
        if isinstance(rec, dict) and "error" in rec:
            return rec
        pool = {}
        for item in (rec if isinstance(rec, list) else []) + (
            subs if isinstance(subs, list) else []
        ):
            pool[item["id"]] = item
        items = list(pool.values())
        last_shown = getattr(self, "_last_shown_ids", set())
        fresh = [i for i in items if i["id"] not in last_shown]
        seen = [i for i in items if i["id"] in last_shown]
        random.shuffle(fresh)
        random.shuffle(seen)
        chosen = (fresh + seen)[:24]
        self._last_shown_ids = {i["id"] for i in chosen}
        return {"results": chosen}

    async def _account_identity(self, index, cookie_header):
        """Name/handle/avatar for one signed-in account, from the account
        page HTML. Uses the exported session cookies + authuser index."""
        info = {"name": "", "handle": "", "avatar": ""}
        if not cookie_header:
            return info
        try:
            req = urllib.request.Request(
                f"https://www.youtube.com/account?authuser={index}",
                headers={
                    "Cookie": cookie_header,
                    "X-Goog-AuthUser": str(index),
                    "User-Agent": (
                        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                        "(KHTML, like Gecko) Chrome/120 Safari/537.36"
                    ),
                    "Accept-Language": "en-US,en;q=0.9",
                },
            )
            html = await asyncio.to_thread(
                lambda: urllib.request.urlopen(req, timeout=20)
                .read()
                .decode(errors="replace")
            )
        except Exception as e:
            decky.logger.warning(f"account identity {index}: {e}")
            return info
        m = re.search(r'"channelHandle"\s*:\s*"(@[^"]+)"', html) or re.search(
            r'"handle"\s*:\s*\{"simpleText"\s*:\s*"(@[^"]+)"\}', html
        )
        if m:
            info["handle"] = m.group(1)
        m = (
            re.search(r'"accountName"\s*:\s*\{"simpleText"\s*:\s*"([^"]+)"', html)
            or re.search(r'"accountName"\s*:\s*"([^"]+)"', html)
            or re.search(r'"channelName"\s*:\s*"([^"]+)"', html)
            or re.search(r'"name"\s*:\s*\{"simpleText"\s*:\s*"([^"]+)"', html)
        )
        if m:
            info["name"] = m.group(1)
        m = re.search(
            r'"(?:avatar|channelAvatar|accountPhoto)"\s*:\s*\{"thumbnails"\s*:\s*\[\{"url"\s*:\s*"(https://yt3[^"]+)"',
            html,
        )
        if m:
            info["avatar"] = m.group(1).replace("\\u0026", "&")
        return info

    async def _export_cookie_header(self):
        """Export browser cookies via yt-dlp to a temp file, return a
        Cookie header for youtube/google domains, then delete the file."""
        cmd = _yt_dlp_cmd()
        if not cmd or not self._cookie_args():
            return ""
        path = "/tmp/.youtube-overlay-cookies.tmp"
        try:
            proc = await asyncio.create_subprocess_exec(
                *cmd, *self._cookie_args(), "--cookies", path,
                "--skip-download", "--no-warnings", ":ytrec",
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                **self._deck_subprocess_kwargs(),
            )
            await asyncio.wait_for(proc.communicate(), timeout=60)
            pairs = []
            with open(path, encoding="utf-8", errors="replace") as f:
                for line in f:
                    parts = line.rstrip("\n").split("\t")
                    if len(parts) == 7 and (
                        "youtube" in parts[0] or "google" in parts[0]
                    ):
                        pairs.append(f"{parts[5]}={parts[6]}")
            return "; ".join(pairs)
        except Exception as e:
            decky.logger.warning(f"cookie export: {e}")
            return ""
        finally:
            try:
                os.remove(path)
            except Exception:
                pass

    def _firefox_cookie_header(self):
        """Fast path: read YouTube/Google cookies straight from Firefox's
        cookies.sqlite (unencrypted) instead of running yt-dlp on the
        recommendations page just to export them, which could take a
        minute and made the account name look like it never loads."""
        import glob
        import sqlite3
        import tempfile

        home = _deck_home()
        spec = self.settings.get("cookies_browser") or ""
        roots = []
        if spec.startswith("firefox:"):
            roots.append(spec.split(":", 1)[1])
        roots += [
            os.path.join(home, rel)
            for rel in BROWSER_PROFILE_DIRS.get("firefox", [])
        ]
        dbs = []
        for root in roots:
            dbs += glob.glob(os.path.join(root, "*", "cookies.sqlite"))
            dbs += glob.glob(os.path.join(root, "cookies.sqlite"))
        # Newest profile first.
        dbs = sorted(set(dbs), key=lambda d: os.path.getmtime(d), reverse=True)
        for db in dbs:
            tmp = ""
            try:
                fd, tmp = tempfile.mkstemp(suffix=".sqlite")
                os.close(fd)
                shutil.copyfile(db, tmp)
                con = sqlite3.connect(f"file:{tmp}?mode=ro", uri=True)
                rows = con.execute(
                    "SELECT name, value FROM moz_cookies "
                    "WHERE host LIKE '%youtube.com' OR host LIKE '%google.com'"
                ).fetchall()
                con.close()
                pairs = {}
                for name, value in rows:
                    if name and value:
                        pairs[name] = value
                if "SAPISID" in pairs or "__Secure-3PAPISID" in pairs:
                    return "; ".join(f"{k}={v}" for k, v in pairs.items())
            except Exception as e:
                decky.logger.warning(f"firefox cookies.sqlite: {e}")
            finally:
                if tmp:
                    try:
                        os.remove(tmp)
                    except Exception:
                        pass
        return ""

    async def get_account_info(self):
        cached = self.settings.get("account_info") or {}
        cookie_header = self._firefox_cookie_header()
        source = "firefox-db"
        if not cookie_header:
            cookie_header = await self._export_cookie_header()
            source = "yt-dlp"
        info = await self._account_identity(0, cookie_header)
        if not (info["name"] or info["avatar"]):
            info = await self._account_menu_identity(cookie_header)
        if info["name"] or info["avatar"]:
            self.settings["account_info"] = {
                "name": info["name"],
                "handle": info["handle"],
                "avatar": info["avatar"],
            }
            self._save_settings()
        elif cached.get("name"):
            # Keep showing the last known name instead of going blank.
            info = {**cached}
        info["debug"] = (
            f"cookies {len(cookie_header)} chars ({source}), "
            f"name {'yes' if info.get('name') else 'no'}"
        )
        return info

    async def _account_menu_identity(self, cookie_header):
        """Fallback: Innertube account_menu API with SAPISIDHASH auth."""
        info = {"name": "", "handle": "", "avatar": ""}
        if not cookie_header:
            return info
        try:
            import hashlib, json, time
            sapisid = ""
            for part in cookie_header.split("; "):
                if part.startswith("SAPISID="):
                    sapisid = part[8:]
                elif part.startswith("__Secure-3PAPISID=") and not sapisid:
                    sapisid = part[len("__Secure-3PAPISID="):]
            ts = int(time.time())
            digest = hashlib.sha1(
                f"{ts} {sapisid} https://www.youtube.com".encode()
            ).hexdigest()
            body = json.dumps({"context": {"client": {
                "clientName": "WEB", "clientVersion": "2.20240101.00.00"}}}).encode()
            req = urllib.request.Request(
                "https://www.youtube.com/youtubei/v1/account/account_menu",
                data=body,
                headers={
                    "Cookie": cookie_header,
                    "Authorization": f"SAPISIDHASH {ts}_{digest}",
                    "X-Origin": "https://www.youtube.com",
                    "Content-Type": "application/json",
                    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
                },
            )
            text = await asyncio.to_thread(
                lambda: urllib.request.urlopen(req, timeout=20).read().decode(errors="replace"))
            m = re.search(r'"accountName"\s*:\s*\{"simpleText"\s*:\s*"([^"]+)"', text)
            if m: info["name"] = m.group(1)
            m = re.search(r'"channelHandle"\s*:\s*\{"simpleText"\s*:\s*"(@[^"]+)"', text)
            if m: info["handle"] = m.group(1)
            m = re.search(r'"accountPhoto"\s*:\s*\{"thumbnails"\s*:\s*\[\{"url"\s*:\s*"(https://yt3[^"]+)"', text)
            if m: info["avatar"] = m.group(1).replace("\\u0026", "&")
        except Exception as e:
            decky.logger.warning(f"account menu identity: {e}")
        return info

    # --- Floating player control -------------------------------------------
    async def set_player(self, state):
        PLAYER_STATE.update({
            "mode": state.get("mode", "video"),
            "video_url": state.get("video_url", ""),
            "audio_url": state.get("audio_url", ""),
            "thumbnail": state.get("thumbnail", ""),
            "title": state.get("title", ""),
            "volume": state.get("volume", self.settings.get("volume", 0.8)),
            "seek_step": int(self.settings.get("seek_step", 10)),
            "paused": False,
            "stopped": False,
        })
        PLAYER_STATE["seq"] += 1
        return {"ok": True, "url": f"http://127.0.0.1:{PLAYER_PORT}/player"}

    # Rear buttons (L4/R4/L5/R5) read directly from the Deck controller
    # HID report 0x09, so seek works while the game has focus.
    # Bit positions from community Deck paddle-input plugins.
    _PADDLES = {"L4": (13, 1), "R4": (13, 2), "L5": (9, 7), "R5": (10, 0)}

    def _paddle_loop(self):
        import glob
        import select

        fds = {}
        prev = {}
        last_fire = 0.0
        while True:
            try:
                if not fds:
                    for uevent in glob.glob("/sys/class/hidraw/hidraw*/device/uevent"):
                        try:
                            with open(uevent) as f:
                                content = f.read().upper()
                        except Exception:
                            continue
                        if "28DE" in content and "1205" in content:
                            node = "/dev/" + uevent.split("/")[4]
                            try:
                                fd = os.open(node, os.O_RDONLY | os.O_NONBLOCK)
                                fds[fd] = node
                            except Exception:
                                pass
                    if not fds:
                        time.sleep(5)
                        continue
                readable, _, _ = select.select(list(fds), [], [], 1.0)
                for fd in readable:
                    try:
                        data = os.read(fd, 64)
                    except Exception:
                        try:
                            os.close(fd)
                        except Exception:
                            pass
                        fds.pop(fd, None)
                        continue
                    if len(data) < 16:
                        continue
                    mapping = self.settings.get("rear_seek", "L4/R4")
                    if mapping == "off" or PLAYER_STATE.get("stopped"):
                        continue
                    back_btn, fwd_btn = (mapping.split("/") + ["", ""])[:2]
                    for btn, delta_sign in ((back_btn, -1), (fwd_btn, 1)):
                        if btn not in self._PADDLES:
                            continue
                        byte_i, bit = self._PADDLES[btn]
                        pressed = bool(data[byte_i] & (1 << bit))
                        was = prev.get(btn, False)
                        prev[btn] = pressed
                        if pressed and not was and time.time() - last_fire > 0.25:
                            last_fire = time.time()
                            step = int(self.settings.get("seek_step", 10))
                            PLAYER_STATE["seek_delta"] = delta_sign * step
                            PLAYER_STATE["seek_seq"] += 1
            except Exception as e:
                decky.logger.warning(f"paddle loop: {e}")
                time.sleep(2)

    def _evdev_loop(self):
        """Rear buttons on non-Deck handhelds (e.g. Legion Go) arrive as
        evdev BTN_TRIGGER_HAPPY1..4 (L4/R4/L5/R5)."""
        import glob
        import select
        import struct

        codes = {0x2C0: "L4", 0x2C1: "R4", 0x2C2: "L5", 0x2C3: "R5"}
        fds = {}
        last_fire = 0.0
        last_scan = 0.0
        while True:
            try:
                if time.time() - last_scan > 5:
                    last_scan = time.time()
                    known = set(fds.values())
                    for node in glob.glob("/dev/input/event*"):
                        if node in known:
                            continue
                        try:
                            fd = os.open(node, os.O_RDONLY | os.O_NONBLOCK)
                            fds[fd] = node
                        except Exception:
                            pass
                if not fds:
                    time.sleep(2)
                    continue
                readable, _, _ = select.select(list(fds), [], [], 2.0)
                for fd in readable:
                    try:
                        data = os.read(fd, 24 * 32)
                    except Exception:
                        try:
                            os.close(fd)
                        except Exception:
                            pass
                        fds.pop(fd, None)
                        continue
                    for off in range(0, len(data) - 23, 24):
                        _sec, _usec, ev_type, code, value = struct.unpack(
                            "qqHHi", data[off:off + 24]
                        )
                        if ev_type != 1 or value != 1:
                            continue
                        if time.time() < CAPTURE["until"]:
                            CAPTURE["events"].append(
                                f"{fds.get(fd, '?')} code={code} (0x{code:x})"
                            )
                        if code not in codes:
                            continue
                        mapping = self.settings.get("rear_seek", "L4/R4")
                        if mapping == "off" or PLAYER_STATE.get("stopped"):
                            continue
                        back_btn, fwd_btn = (mapping.split("/") + ["", ""])[:2]
                        btn = codes[code]
                        if btn not in (back_btn, fwd_btn):
                            continue
                        if time.time() - last_fire < 0.25:
                            continue
                        last_fire = time.time()
                        step = int(self.settings.get("seek_step", 10))
                        PLAYER_STATE["seek_delta"] = (
                            -step if btn == back_btn else step
                        )
                        PLAYER_STATE["seek_seq"] += 1
            except Exception as e:
                decky.logger.warning(f"evdev loop: {e}")
                time.sleep(2)

    async def set_window_bounds(self, x, y, w, h, visible):
        WINDOW_BOUNDS.update(
            {"x": x, "y": y, "w": w, "h": h, "visible": bool(visible)}
        )
        return {"ok": True}

    async def touch_diagnostic(self):
        return {
            "report": "Devices: "
            + (", ".join(TOUCH_DIAG["devices"]) or "none found")
            + f"\nTouch events: {TOUCH_DIAG['events']}"
            + f"\nLast: {TOUCH_DIAG['last'] or '-'}"
        }

    async def get_progress(self):
        return dict(PROGRESS)

    async def get_transform(self):
        return dict(PIP_TRANSFORM)

    async def player_control(self, action, value=None):
        if action == "pause":
            PLAYER_STATE["paused"] = True
        elif action == "resume":
            PLAYER_STATE["paused"] = False
            PLAYER_STATE["stopped"] = False
        elif action == "stop":
            PLAYER_STATE["stopped"] = True
            PLAYER_STATE["paused"] = True
        elif action in ("seek_back", "seek_forward"):
            step = int(self.settings.get("seek_step", 10))
            PLAYER_STATE["seek_to"] = -1
            PLAYER_STATE["seek_delta"] = -step if action == "seek_back" else step
            PLAYER_STATE["seek_seq"] += 1
        elif action == "seek_to" and value is not None:
            PLAYER_STATE["seek_to"] = float(value)
            PLAYER_STATE["seek_delta"] = 0
            PLAYER_STATE["seek_seq"] += 1
        elif action == "volume" and value is not None:
            PLAYER_STATE["volume"] = float(value)
        return {"ok": True, "paused": PLAYER_STATE["paused"]}
