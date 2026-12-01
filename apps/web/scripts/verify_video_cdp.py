"""Check testimonial posters, delayed video requests, and play via browser input."""
import base64
import sys
import json
import shutil
import subprocess
import time
import urllib.request
from pathlib import Path
from websocket import create_connection, WebSocketTimeoutException

ROOT=Path(__file__).resolve().parents[1]
PROFILE=ROOT/f"work/edge-video-{time.time_ns()}"
PORT=9224
EDGE=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
process=subprocess.Popen([EDGE,"--headless=new","--disable-gpu","--no-first-run",
                          "--remote-allow-origins=*",
                          f"--remote-debugging-port={PORT}",f"--user-data-dir={PROFILE}","about:blank"],
                         stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    for _ in range(50):
        try:
            tabs=json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json",timeout=1))
            tab=next(t for t in tabs if t["type"]=="page")
            break
        except Exception:
            time.sleep(.2)
    ws=create_connection(tab["webSocketDebuggerUrl"],timeout=10)
    seq=0
    video_requests=[]
    def send(method,params=None):
        global seq
        seq+=1
        ws.settimeout(10)
        ws.send(json.dumps({"id":seq,"method":method,"params":params or {}}))
        while True:
            message=json.loads(ws.recv())
            if message.get("method")=="Network.requestWillBeSent":
                url=message["params"]["request"]["url"]
                if ".mp4" in url: video_requests.append(url)
            if message.get("id")==seq:
                if "error" in message: raise RuntimeError(message["error"])
                return message.get("result",{})
    def evaluate(expression):
        return send("Runtime.evaluate",{"expression":expression,"returnByValue":True})["result"].get("value")
    send("Network.enable")
    block_hero="--block-hero" in sys.argv
    if block_hero:
        send("Network.setBlockedURLs",{"urls":["*moksha-fondo.jpg"]})
    send("Page.enable")
    send("Emulation.setDeviceMetricsOverride",{"width":390,"height":844,"deviceScaleFactor":2,"mobile":True})
    send("Page.navigate",{"url":"http://127.0.0.1:4173/"})
    time.sleep(2)
    intro=evaluate("({complete:document.documentElement.classList.contains('home-intro-complete'),overlay:!!document.querySelector('[data-home-intro]')})")
    if block_hero:
        fallback=evaluate("({fallback:document.querySelector('.moksha-hero').classList.contains('hero-fallback'),title:document.querySelector('.moksha-hero h1').textContent})")
        print(json.dumps({"intro":intro,"fallback":fallback}))
        assert intro["complete"] and not intro["overlay"] and fallback["fallback"]
        sys.exit(0)
    scroll=send("Runtime.evaluate",{"expression":"""new Promise(resolve=>{
      scrollTo(0,0);let start=0,last=0,frames=[];
      function tick(now){if(!start)start=now;if(last)frames.push(now-last);last=now;
        scrollBy(0,12);if(now-start<1800)requestAnimationFrame(tick);
        else{frames.sort((a,b)=>a-b);resolve({count:frames.length,p95:frames[Math.floor(frames.length*.95)]||0,max:frames.at(-1)||0,over50:frames.filter(v=>v>50).length})}}
      requestAnimationFrame(tick)
    })""","awaitPromise":True,"returnByValue":True})["result"]["value"]
    send("Runtime.evaluate",{"expression":"document.querySelector('#testimonios .home-video-play').scrollIntoView({block:'center'})"})
    time.sleep(1)
    before=evaluate("({src:document.querySelector('#testimonios video').currentSrc,poster:document.querySelector('#testimonios video').poster,ready:document.querySelector('#testimonios video').readyState})")
    motion=evaluate("({background:getComputedStyle(document.querySelector('#testimonios')).backgroundImage,ribbon:getComputedStyle(document.querySelector('.home-photo-track')).animationPlayState})")
    button=evaluate("(()=>{let r=document.querySelector('#testimonios .home-video-play').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()")
    send("Input.dispatchMouseEvent",{"type":"mousePressed","x":button["x"],"y":button["y"],"button":"left","clickCount":1})
    send("Input.dispatchMouseEvent",{"type":"mouseReleased","x":button["x"],"y":button["y"],"button":"left","clickCount":1})
    time.sleep(2)
    after=evaluate("({src:document.querySelector('#testimonios video').currentSrc,ready:document.querySelector('#testimonios video').readyState,paused:document.querySelector('#testimonios video').paused})")
    shot=send("Page.captureScreenshot",{"format":"png","captureBeyondViewport":False})
    (ROOT/"work/video-after-390.png").write_bytes(base64.b64decode(shot["data"]))
    print(json.dumps({"intro":intro,"scroll":scroll,"before":before,"motion":motion,"after":after,"video_requests":video_requests},indent=2))
    assert intro["complete"] and not intro["overlay"]
    assert not before["src"] and before["poster"] and before["ready"]==0
    assert ".webp" in motion["background"] and motion["ribbon"]=="paused"
    assert after["src"].endswith(".optimized.mp4") and after["ready"]>0 and not after["paused"]
    ws.close()
finally:
    process.terminate()
    try: process.wait(timeout=5)
    except subprocess.TimeoutExpired: process.kill()
    if PROFILE.resolve().is_relative_to((ROOT/"work").resolve()):
        try: shutil.rmtree(PROFILE)
        except OSError: pass
