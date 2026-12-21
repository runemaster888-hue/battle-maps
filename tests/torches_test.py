"""Light all torches: copies one hand-made torchlight to the light markers (needs `node build.mjs`,
docs/ plus tests/host.html served on :8765, Chrome and playwright)."""
import asyncio, json
from playwright.async_api import async_playwright
EX = open('/home/claude/battle-maps/examples/cult-cellar.json').read()
P, S = 'io.github.runemaster888-hue.battle-maps', 'com.battle-system.smoke'
LIGHTS = '''() => window.__added.filter(i => i.metadata["%s/kind"] === "light").map(i => ({id: i.id, name: i.name, vis: i.visible, r: i.metadata["%s/lightRadius"],
  smoke: Object.fromEntries(Object.entries(i.metadata).filter(([k]) => k.startsWith("%s/")))}))''' % (P, P, S)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1100, 'height': 840})
        errs = []
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/host.html'); await pg.wait_for_timeout(1500)
        fr = pg.frame_locator('#f')
        st = lambda: fr.locator('#status p').inner_text()
        async def click(t, wait=900):
            await fr.locator('button', has_text=t).first.click(); await pg.wait_for_timeout(wait)
        await click('Light all torches'); print('empty scene  :', await st())
        await click('Paste JSON')
        await fr.locator('textarea').fill(EX)
        await fr.locator('.paste button', has_text='Import').click(); await pg.wait_for_timeout(1500)
        await click('Walls', 1500)
        L = await pg.evaluate(LIGHTS); assert L and not any(l['smoke'] for l in L); print('markers      :', len(L), sorted({l['r'] for l in L}))
        await click('Light all torches'); print('no torch yet :', await st())
        # a character with vision must never be the pattern
        await pg.evaluate('''() => { window.__added.push({id:"pc",type:"IMAGE",layer:"CHARACTER",name:"Marb",visible:true,position:{x:0,y:0},metadata:{"%s/hasVision":true,"%s/visionRange":"60"}}); window.__sel=["pc"]; }''' % (S, S))
        await click('Light all torches'); assert 'Make one torchlight first' in await st()
        # the GM makes one by hand (range as text plus settings we know nothing about), names one decorative
        await pg.evaluate('''() => { const l = window.__added.filter(i => i.metadata["%s/kind"] === "light"); Object.assign(l[0].metadata, {"%s/hasVision":true,"%s/visionRange":"15","%s/isTorch":true,"%s/unknown":{a:[1]}}); l[1].name += " decorative"; window.__sel=[]; }''' % (P, S, S, S, S))
        await click('Light all torches', 1500); print('lit          :', await st())
        L2 = await pg.evaluate(LIGHTS)
        for l in L2:
            if 'decorative' in l['name']: assert not l['smoke']; continue
            assert l['smoke'] == {f'{S}/hasVision': True, f'{S}/visionRange': str(l['r']), f'{S}/isTorch': True, f'{S}/unknown': {'a': [1]}}, l
            assert l['vis'] is False
        pc = await pg.evaluate('window.__added.find(i=>i.id==="pc").metadata'); assert pc[f'{S}/visionRange'] == '60'
        assert await pg.evaluate('!!window.__room["%s/torch"]' % P)
        # put out only two selected
        await pg.evaluate('window.__sel = ' + json.dumps([L2[2]['id'], L2[3]['id']]))
        await click('Put out'); print('selected out :', await st())
        L3 = await pg.evaluate(LIGHTS); assert [i for i, l in enumerate(L3) if not l['smoke']] == [1, 2, 3]
        await pg.evaluate('window.__sel = []'); await click('Put out'); print('all out      :', await st())
        assert not any(l['smoke'] for l in await pg.evaluate(LIGHTS))
        await click('Light all torches'); print('relit (saved):', await st())
        # second computer: nothing in this browser, settings come from the room
        await fr.locator('body').evaluate('() => localStorage.removeItem("battle-maps:torch")')
        await click('New scene', 0)
        for _ in range(60):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate('window.__uploads.length'): break
        await pg.wait_for_timeout(500)
        up = await pg.evaluate('''() => window.__uploads[0].scenes[0].items.filter(i => i.metadata["%s/kind"] === "light").map(i => [i.name, i.metadata["%s/lightRadius"], i.metadata["%s/visionRange"], i.visible])''' % (P, P, S))
        assert up and all(str(r) == v for _, r, v, _ in up); print('new scene    :', len(up), 'lit;', await st())
        # and with the switch off they arrive as plain markers
        await fr.locator('#autoLight').uncheck(); await click('New scene', 0)
        for _ in range(60):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate('window.__uploads.length') > 1: break
        assert not await pg.evaluate('''() => window.__uploads[1].scenes[0].items.some(i => i.metadata["%s/kind"] === "light" && i.metadata["%s/hasVision"])''' % (P, S)); print('switch off   : unlit')
        await pg.screenshot(path='/tmp/torches.png')
        print('\n'.join(errs) or 'no page errors'); await b.close()
asyncio.run(main())
