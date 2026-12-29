"""Optional browser regression test. Run after build.py with Python Playwright."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

bundle = Path(__file__).with_name('Luma.html')
assert bundle.exists(), 'Build Luma.html first'
origin = 'http://localhost/'
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
    page.set_default_timeout(90000)
    page.on('pageerror', lambda ex: errors.append(str(ex)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    # Isolate the offline build. Advance the game clock and render frames explicitly.
    page.route('**/*', lambda route: route.fulfill(path=bundle, content_type='text/html')
               if route.request.url == origin else route.abort())
    page.add_init_script("""
    window.tick = 1700000000000
    Date.now = () => tick
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = fn => fn.name === 'frame' ? 0 : raf(fn)
    if (!localStorage.getItem('luma-look-a')) localStorage.setItem('luma-look-a',JSON.stringify({
      start:tick/1000, planted:tick/1000-65, harvest:0, notes:['prior note'], log:[], plan:null
    }))
    """)

    def load():
        page.goto(origin)
        page.wait_for_function('!!materials.grass.map && !!materials.leaves.map && !!horizon.image && !!faceArt.image')
        page.evaluate('frame(prev+100)')

    def tap(selector):
        if selector.startswith("text="):
            page.get_by_role("button", name=selector[5:], exact=True).tap()
        else:
            page.locator(selector).tap()

    load()
    assert page.evaluate("state.notes[0]==='prior note' && renderer.info.render.triangles>1000")
    for width, height in [(320,640), (390,844), (844,390), (1200,730)]:
        page.set_viewport_size({'width':width,'height':height})
        assert page.evaluate("""() => {
            resize()
            return [...document.querySelectorAll('footer button, nav button, aside button')]
              .every(el=>{const r=el.getBoundingClientRect()
                return r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight})
        }""")
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate("resize();frame(prev+100)")
    assert page.evaluate("study==='figure' && portrait && resident.rig.bones.length===15")
    assert page.evaluate("localStorage.getItem('luma-v1')===null")
    assert page.evaluate('''() => {
        const meshes=resident.g.children.filter(m=>m.isSkinnedMesh)
        return meshes.length === 7 && meshes.every(m=>{
            const {skinWeight,skinIndex}=m.geometry.attributes
            for(let i=0;i<skinWeight.count;i++){
                if(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)>.0001)return false
                if(skinIndex.getX(i)>=15 || skinIndex.getY(i)>=15)return false
            }
            return true
        })
    }''')
    tap('#bust')
    page.evaluate('frame(prev+100)')
    assert page.evaluate("study==='bust' && cam.position.distanceTo(focus)<1.6")
    page.mouse.move(90,310)
    page.mouse.down()
    page.mouse.move(260,305)
    page.mouse.up()
    assert page.evaluate('yaw<-1')
    tap('#stride')
    page.evaluate('frame(prev+100);tick+=2000;frame(prev+100)')
    assert page.evaluate("study==='stride' && resident.pace>0.5 && resident.g.position.z>2.8")
    page.evaluate('tick+=2200;frame(prev+100)')
    assert page.evaluate("walkLabel.textContent==='Replay'")
    tap('#stride')
    assert page.evaluate('now()===started')
    tap('#isle')
    assert page.evaluate("!study && mode==='orbit' && !portrait")
    tap('#return')
    assert page.evaluate("study==='figure'")
    tap('#isle')
    tap('#follow')
    assert page.evaluate("mode==='follow'")
    tap('#walk')
    assert page.evaluate("visitor.g.visible && mode==='walk'")
    page.evaluate("resize();frame(prev+100)")
    page.touchscreen.tap(110, 609)
    assert page.evaluate('dest!==null')
    page.evaluate("tick+=12000;frame(prev+100)")
    assert page.evaluate("visitor.g.position.z!==1 && resident.g.position.x!==.1")
    tap('#orbit')
    tap('#plus')
    assert page.evaluate("zoom<1 && mode==='orbit'")
    tap('#photo')
    page.touchscreen.tap(160,420)
    assert page.evaluate("!document.body.classList.contains('photo')")
    tap('#book')
    tap('text=Inhabitant')
    tap('text=Portrait')
    page.evaluate("frame(prev+100)")
    assert page.evaluate("portrait && mode==='follow' && cam.position.distanceTo(focus)<1.5")
    tap('#follow')
    assert page.evaluate("!portrait && zoom===1")
    tap('#book')
    tap('text=Garden')
    while page.locator('#choices button').first.inner_text()=='Water':
        tap('text=Water')
    tap('text=Pick & replant')
    assert page.evaluate('state.harvest===6')
    tap('#book')
    tap('text=Shrine')
    tap('text=Offer flowers')
    assert page.evaluate("state.dusk && state.harvest===0")
    page.evaluate('frame(prev+100)')
    assert page.evaluate('daylight.value===0')
    tap('#book')
    tap('text=Cottage')
    tap('text=Enter')
    assert page.evaluate('inside && room.visible && !land.visible')
    page.evaluate("frame(prev+100);inspect('Writing desk')")
    assert 'prior note' in page.inner_text('#info')
    tap('#close')
    tap('#orbit')
    assert page.evaluate("!inside && land.visible")
    page.evaluate("""() => {
      window.prompt = () => '{"visit":"unknown"}'
      importPlan()
      if (state.plan) throw Error('Invalid visit accepted')
      window.prompt = () => '{"visit":"garden"}'
      importPlan()
    }""")
    load()
    tap('#isle')
    assert page.evaluate("state.plan.k==='garden' && state.dusk && state.harvest===0")
    page.evaluate("tick+=150000;frame(prev+100)")
    assert page.evaluate("growth()===1 && !action.innerText.includes('Imported')")
    assert not errors, errors
    print('PASS study, skeleton weights, replay, storage isolation, bundle, layouts, portrait, touch, camera modes, clock, harvest, shrine, cottage, imports, reload')
    browser.close()
