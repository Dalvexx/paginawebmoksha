"""Cold mobile network audit and screenshots against the local preview."""
import base64
import argparse
import json
import shutil
import subprocess
import time
import urllib.request
from pathlib import Path
from websocket import create_connection, WebSocketTimeoutException

ROOT = Path(__file__).resolve().parents[1]
EDGE = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
PORT = 9223
ROUTES = [("/", "inicio"), ("/experiencias/breathwork", "breathwork"),
          ("/experiencias/meditacion-presencial", "meditacion"),
          ("/experiencias/inmersion-en-hielo", "hielo"),
          ("/experiencias/procesos-para-empresas", "empresas"),
          ("/blog", "journal")]

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--width",type=int,default=390)
    parser.add_argument("--music",action="store_true")
    args=parser.parse_args()
    width=args.width
    profile = ROOT / f"work/edge-perf-{width}-{time.time_ns()}"
    process = subprocess.Popen([str(EDGE), "--headless=new", "--disable-gpu", "--no-first-run",
                                "--remote-allow-origins=*", f"--remote-debugging-port={PORT}",
                                f"--user-data-dir={profile}", "about:blank"],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                tabs = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json", timeout=1))
                tab = next(t for t in tabs if t["type"] == "page")
                break
            except Exception:
                time.sleep(.2)
        else:
            raise RuntimeError("Edge CDP did not start")
        ws = create_connection(tab["webSocketDebuggerUrl"], timeout=5)
        command_id = 0
        def send(method, params=None):
            nonlocal command_id
            ws.settimeout(10)
            command_id += 1
            ws.send(json.dumps({"id": command_id, "method": method, "params": params or {}}))
            while True:
                message = json.loads(ws.recv())
                if message.get("id") == command_id:
                    if "error" in message:
                        raise RuntimeError(message["error"])
                    return message.get("result", {})
        send("Network.enable")
        send("Page.enable")
        send("Page.addScriptToEvaluateOnNewDocument",{"source":"""
          window.__auditLongTasks=[];
          window.__auditLcp=0;
          try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__auditLongTasks.push(e.duration)}).observe({type:'longtask',buffered:true})}catch{}
          try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__auditLcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})}catch{}
        """})
        send("Emulation.setDeviceMetricsOverride", {"width":width,"height":844 if width<1000 else 900,"deviceScaleFactor":2 if width<1000 else 1,"mobile":width<1000})
        send("Emulation.setTouchEmulationEnabled", {"enabled":width<1000})
        send("Network.setCacheDisabled", {"cacheDisabled":True})
        results = []
        routes=[("/musica-medicina","musica-portada"),("/musica-medicina/acordes/apus","musica-cancion"),("/musica-medicina/artistas/oscar-valdez","musica-artista")] if args.music else ROUTES
        for route, name in routes:
            send("Network.clearBrowserCache")
            command_id += 1
            ws.send(json.dumps({"id": command_id, "method":"Page.navigate",
                                "params":{"url":"http://127.0.0.1:4173"+route}}))
            sizes = {}
            urls = {}
            loaders = {}
            loader_id = None
            errors = []
            loaded_at = None
            deadline = time.monotonic()+15
            while time.monotonic() < deadline:
                ws.settimeout(.3)
                try:
                    message = json.loads(ws.recv())
                except (TimeoutError, WebSocketTimeoutException):
                    if loaded_at and time.monotonic()-loaded_at > 2.5:
                        break
                    continue
                method = message.get("method")
                params = message.get("params", {})
                if message.get("id") == command_id:
                    loader_id = message.get("result",{}).get("loaderId")
                if method == "Network.requestWillBeSent":
                    urls[params["requestId"]] = params["request"]["url"]
                    loaders[params["requestId"]] = params.get("loaderId")
                elif method == "Network.loadingFinished":
                    sizes[params["requestId"]] = params.get("encodedDataLength", 0)
                elif method == "Network.loadingFailed":
                    errors.append(urls.get(params["requestId"], "unknown"))
                elif method == "Page.loadEventFired":
                    loaded_at = time.monotonic()
                if loaded_at and time.monotonic()-loaded_at > 2.5:
                    break
            sizes={k:v for k,v in sizes.items() if loaders.get(k)==loader_id}
            errors=[url for url in errors if url in [urls[k] for k in loaders if loaders[k]==loader_id]]
            largest = sorted([(urls.get(k, ""),v) for k,v in sizes.items()], key=lambda x:-x[1])[:8]
            shot = send("Page.captureScreenshot", {"format":"png","captureBeyondViewport":False})
            (ROOT / f"work/perf-after-{name}-{width}.png").write_bytes(base64.b64decode(shot["data"]))
            metrics=send("Runtime.evaluate",{"expression":"({longTasks:window.__auditLongTasks||[],lcp:window.__auditLcp||0})","returnByValue":True})["result"].get("value",{})
            results.append({"route":route,"bytes":sum(sizes.values()),"requests":len(sizes),
                            "largest":largest,"failed":errors,"long_task_count":len(metrics.get("longTasks",[])),
                            "long_task_ms":round(sum(metrics.get("longTasks",[])),1),"lcp_ms":round(metrics.get("lcp",0),1)})
            print(name, round(sum(sizes.values())/1048576,2), "MiB", len(sizes), "requests",
                  "errors",len(errors),"long tasks",len(metrics.get("longTasks",[])),flush=True)
        (ROOT/f"work/perf-after-{width}.json").write_text(json.dumps(results,indent=2),encoding="utf-8")
        ws.close()
    finally:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
        work=(ROOT/"work").resolve()
        if profile.resolve().is_relative_to(work):
            try:
                shutil.rmtree(profile)
            except OSError:
                pass

if __name__ == "__main__":
    main()
