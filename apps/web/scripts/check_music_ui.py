"""Smoke check for the cancionero's browser interactions on desktop and mobile."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
EDGE=Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
BASE="http://127.0.0.1:4173"

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=str(EDGE),headless=True)
    for width in (1440,390):
        page=browser.new_page(viewport={"width":width,"height":900},device_scale_factor=1)
        page.add_init_script("window.__plucks=0;const original=AudioContext.prototype.createBufferSource;AudioContext.prototype.createBufferSource=function(){window.__plucks++;return original.call(this)}")
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(BASE+"/acordes-musica-medicina",wait_until="networkidle")
        assert page.locator('.music-free-note').is_visible()
        assert page.locator('.music-trend:first-child .music-mini-art img').count()==1
        page.screenshot(path=str(ROOT/f"work/music-banner-{width}.png"))
        page.screenshot(path=str(ROOT/f"work/music-home-new-{width}.png"),full_page=True)
        assert page.locator(".music-row").count()==20
        page.locator('[data-music-more]').click()
        assert page.locator(".music-row").count()==40
        page.locator("#music-search").fill("Apus")
        assert page.locator(".music-row:visible").count()==1
        page.locator(".music-row:visible .music-row-title").click()
        assert page.locator("h1").inner_text()=="Apus"
        page.locator('.music-song-page[data-ready="true"]').wait_for()
        page.locator('[data-save]').click()
        assert page.locator('[data-save]').get_attribute('aria-pressed')=='true'
        page.locator('[data-save]').click()
        assert page.locator('[data-save]').get_attribute('aria-pressed')=='false'
        page.locator('[data-print]').click()
        assert page.locator('[data-export-dialog]').is_visible()
        page.locator('[data-export-theme]').select_option('dark')
        assert 'is-dark' in page.locator('[data-export-paper]').get_attribute('class')
        page.locator('[data-export-theme]').select_option('light')
        page.screenshot(path=str(ROOT/f"work/music-export-{width}.png"))
        page.locator('[data-export-close]').click()
        if width<750:
            assert not page.locator(".music-tools-collapse").get_attribute("open")
            page.screenshot(path=str(ROOT/"work/music-mobile-final.png"))
            page.locator(".music-tools-collapse summary").click()
        else:
            assert page.locator(".music-tools-collapse").get_attribute("open") is not None
        page.locator('[data-transpose="1"]').click()
        assert page.locator('[data-key]').inner_text()=="F#"
        assert "forma de D#" in page.locator('[data-key-display]').inner_text()
        original_size=page.locator('[data-chord-sheet]').evaluate('el => parseFloat(getComputedStyle(el).fontSize)')
        page.locator('[data-text-size="1"]').click()
        assert page.locator('[data-text-label]').inner_text()=="110%"
        assert page.locator('[data-chord-sheet]').evaluate('el => parseFloat(getComputedStyle(el).fontSize)')>original_size
        page.locator('[data-capo]').select_option("4")
        assert "4" in page.locator('[data-capo-display]').inner_text()
        assert page.locator('[data-key]').inner_text()=="G"
        first_diagram=page.locator('[data-diagram-chord]').first
        original_diagram=first_diagram.locator('svg').inner_html()
        first_diagram.click()
        assert page.locator('.music-chord-popover').is_visible()
        page.locator('[data-change-position]').click()
        assert page.locator('[data-position-choice]').count()>=2
        page.locator('[data-position-choice="1"]').click()
        page.locator('[data-apply-position]').click()
        assert page.locator('[data-diagram-chord]').first.locator('svg').inner_html()!=original_diagram
        chord=page.locator('.music-score-line--chords .music-chord').first
        chord.click()
        assert page.locator('.music-chord-popover').is_visible()
        page.wait_for_function('window.__plucks>0')
        page.locator('[data-change-position]').click()
        assert page.locator('[data-position-choice]').count()>=2
        page.locator('[data-position-choice="1"]').click()
        page.locator('[data-apply-position]').click()
        assert page.locator('.music-chord-popover').is_visible()
        page.screenshot(path=str(ROOT/f"work/music-chord-popover-{width}.png"))
        page.locator('.music-tone-menu-button').click()
        page.locator('[data-target-note="A"]').click()
        assert page.locator('[data-key]').inner_text()=="A"
        page.locator('[data-capo]').select_option("0")
        assert "con forma" not in page.locator('[data-key-display]').inner_text()
        assert page.locator('[data-key-display]').inner_text()==page.locator('[data-key]').inner_text()
        if width>=750:
            page.locator('[data-columns]').click()
            assert "is-columns" in page.locator('[data-chord-sheet]').get_attribute("class")
        page.locator('[data-download]').click()
        assert page.locator('[data-export-dialog]').is_visible()
        with page.expect_download() as download_info:
            page.locator('[data-export-pdf]').click()
        assert download_info.value.suggested_filename=="apus-moksha.pdf"
        page.locator('[data-export-close]').click()
        page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
        page.locator('[data-scroll-toggle]').click()
        assert page.locator('[data-scroll-controller]').is_visible()
        page.screenshot(path=str(ROOT/f"work/music-scroll-controller-{width}.png"))
        before_scroll=page.evaluate('window.scrollY')
        page.wait_for_timeout(600)
        assert page.evaluate('window.scrollY')>before_scroll+5
        page.locator('[data-scroll-play]').click()
        assert page.locator('[data-scroll-play]').get_attribute('aria-label')=='Reanudar desplazamiento'
        paused_at=page.evaluate('window.scrollY')
        page.wait_for_timeout(250)
        assert abs(page.evaluate('window.scrollY')-paused_at)<=1
        page.locator('[data-scroll-speed]').evaluate('el => {el.value="120";el.dispatchEvent(new Event("input",{bubbles:true}))}')
        assert '120' in page.locator('[data-speed-label]').inner_text()
        page.locator('[data-scroll-play]').click()
        assert page.locator('[data-scroll-play]').get_attribute('aria-label')=='Pausar desplazamiento'
        page.locator('[data-scroll-close]').click()
        assert not page.locator('[data-scroll-controller]').is_visible()
        page.locator('[data-open-metronome]').click()
        assert page.locator('[data-metronome-dialog]').is_visible()
        page.locator('[data-metronome-dialog] [data-close-dialog]').click()
        page.goto(BASE+"/musica-medicina/acordes/cuatro-vientos",wait_until="networkidle")
        assert page.locator("h1").inner_text()=="Cuatro vientos"
        assert page.locator(".music-paper").evaluate("el => getComputedStyle(el).backgroundColor")=="rgb(32, 32, 32)"
        assert page.locator(".music-score").evaluate("el => getComputedStyle(el).color")=="rgb(243, 243, 243)"
        assert page.locator(".music-quick-actions > *").count()==5
        assert page.locator(".music-song-head h1").is_visible()
        page.screenshot(path=str(ROOT/f"work/music-song-dark-{width}.png"),full_page=True)
        rating_state={'average':0,'count':0,'voted':False}
        def rating_handler(route):
            if route.request.method=='POST':
                rating_state.update(average=json.loads(route.request.post_data)['score'],count=1,voted=True)
            route.fulfill(status=200,content_type='application/json',body=json.dumps(rating_state))
        page.route('**/api/local/music-rating?slug=colibri-dorado',rating_handler)
        page.goto(BASE+"/musica-medicina/acordes/colibri-dorado",wait_until="networkidle")
        page.locator('.music-listen-cta').click()
        assert page.evaluate('location.hash')=='#escuchar-cancion'
        assert page.locator('#escuchar-cancion').is_visible()
        assert page.locator('.music-chord[data-original="Fmaj7"]').count()==1
        page.locator('.music-chord[data-original="Fmaj7"]').hover()
        assert page.locator('.music-chord-popover .music-chord-card-head strong').inner_text()=="Fmaj7"
        assert page.locator('.music-chord-popover .music-barre').count()==0
        assert page.locator('[data-version-title]').inner_text()=="Colibri Dorado"
        assert page.locator('[data-version-cover] img').is_visible()
        assert page.locator('[data-version-performers]').inner_text().startswith('Puentes, Danit')
        assert page.locator('[data-song-cover] img').is_visible()
        assert 'Puentes, Danit' in page.locator('[data-song-credit]').inner_text()
        assert page.locator('[data-rating] [data-rate].is-fill').count()==0
        page.locator('[data-rate="3"]').hover()
        assert page.locator('[data-rating] [data-rate].is-fill').count()==3
        page.locator('[data-rate="7"]').hover()
        assert page.locator('[data-rating] [data-rate].is-fill').count()==7
        page.locator('[data-rate="7"]').click()
        page.wait_for_function("document.querySelector('[data-rating-score]')?.textContent==='7.0/10'")
        assert page.locator('[data-rating-score]').inner_text()=='7.0/10'
        assert page.locator('[data-rate="7"]').is_disabled()
        assert not errors,errors
        print(width,"catalog, search, song, transpose, size, capo, metronome dialog: OK")
        page.close()
    browser.close()
