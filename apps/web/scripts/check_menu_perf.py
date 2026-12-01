"""Measure menu interaction and animation work in a throttled Edge browser."""
import json
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

EDGE=Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
BASE="http://127.0.0.1:4173"
ROOT=Path(__file__).resolve().parents[1]

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=str(EDGE),headless=True)
    for width in (1440,390):
        page=browser.new_page(viewport={"width":width,"height":900},device_scale_factor=1)
        cdp=page.context.new_cdp_session(page)
        cdp.send("Performance.enable")
        cdp.send("Emulation.setCPUThrottlingRate",{"rate":4})
        page.goto(BASE,wait_until="networkidle")
        page.evaluate("""() => {
          window.menuLongTasks=[];
          new PerformanceObserver(list=>{for(const entry of list.getEntries())menuLongTasks.push({start:entry.startTime,duration:entry.duration})}).observe({type:'longtask',buffered:true});
        }""")
        def metrics():
            return {item["name"]:item["value"] for item in cdp.send("Performance.getMetrics")["metrics"]}
        a=metrics()
        page.wait_for_timeout(1200)
        b=metrics()
        click_at=page.evaluate('performance.now()')
        start=time.perf_counter()
        page.locator('.menu').click()
        click_ms=round((time.perf_counter()-start)*1000)
        assert page.locator('#site-menu').evaluate('(el)=>el.open')
        page.wait_for_timeout(1200)
        c=metrics()
        page.wait_for_timeout(1200)
        d=metrics()
        page.screenshot(path=str(ROOT/f"work/menu-open-{width}.png"))
        page.mouse.move(width*.8,500)
        before_scroll=page.evaluate('scrollY')
        page.mouse.wheel(0,500)
        page.wait_for_timeout(150)
        assert page.evaluate('scrollY')==before_scroll
        page.locator('.drawer-group summary').first.click()
        assert page.locator('.drawer-group').first.evaluate('(el)=>el.open')
        page.locator('.drawer-close').click()
        page.wait_for_timeout(300)
        tasks=[task for task in page.evaluate('menuLongTasks') if task['start']>=click_at]
        print(json.dumps({"width":width,"click_ms":click_ms,"idle_task_ms":round((b.get('TaskDuration',0)-a.get('TaskDuration',0))*1000),"opening_task_ms":round((c.get('TaskDuration',0)-b.get('TaskDuration',0))*1000),"open_steady_task_ms":round((d.get('TaskDuration',0)-c.get('TaskDuration',0))*1000),"menu_script_ms":round((c.get('ScriptDuration',0)-b.get('ScriptDuration',0))*1000),"long_tasks_ms":[round(task['duration']) for task in tasks]},ensure_ascii=False))
        page.close()
    browser.close()
