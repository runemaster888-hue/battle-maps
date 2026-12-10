import asyncio, json
from playwright.async_api import async_playwright
EX = json.load(open('/home/claude/battle-maps/examples/cult-cellar.json'))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1500, 'height': 900})
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error',) else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/editor.html')
        await pg.evaluate("""(ex) => { const lib = {}; lib['cult-cellar'] = {id:'cult-cellar', title: ex.title, width: ex.width, height: ex.height, updated: Date.now(), map: Object.assign({id:'cult-cellar'}, ex)}; localStorage.setItem('battle-maps:library:v1', JSON.stringify(lib)); localStorage.setItem('battle-maps:last','cult-cellar'); }""", EX)
        await pg.reload(); await pg.wait_for_timeout(2500)
        r = await pg.evaluate("() => { const c=document.querySelector('#view').getBoundingClientRect(); return [c.left,c.top,c.width,c.height]; }")
        W,H = 30,22
        z = min((r[2]-60)/W, (r[3]-60)/H); ox = r[0] + (r[2]-W*z)/2; oy = r[1] + (r[3]-H*z)/2
        S = lambda x,y: (ox + x*z, oy + y*z)
        async def drag(a, b2, steps=8):
            await pg.mouse.move(*S(*a)); await pg.mouse.down(); await pg.mouse.move(*S(*b2), steps=steps); await pg.mouse.up()
        async def click(pt):
            await pg.mouse.click(*S(*pt))
        # room
        await pg.keyboard.press('r'); await drag((21.2,16.9),(28.1,21.1))
        # door on its top wall at x~24.5,y=17
        await pg.keyboard.press('d'); await pg.mouse.move(*S(24.6,17.05)); await click((24.6,17.05))
        # object: barrel
        await pg.keyboard.press('o'); await pg.click('button.prop[title="Barrel"]'); await click((25.3,19.4))
        # select the barrel and drag it 2 squares right
        await pg.keyboard.press('v'); await drag((25.5,19.5),(27.5,19.5))
        # terrain brush stroke
        await pg.keyboard.press('t'); await drag((1,16),(6,19),steps=20)
        # wall polyline
        await pg.keyboard.press('w'); await click((14.2,2.1)); await click((19,2.2)); await click((19,3.9)); await pg.keyboard.press('Enter')
        # area key
        await pg.keyboard.press('k'); await click((24.6,19.5)); await pg.wait_for_timeout(50); await pg.keyboard.type('Vault'); await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path='/tmp/editor3.png')
        m = await pg.evaluate("() => JSON.parse(localStorage.getItem('battle-maps:library:v1'))['cult-cellar'].map")
        print('rooms', len(m['rooms']), m['rooms'][-1])
        print('doors', len(m['doors']), m['doors'][-1])
        print('objects', len(m['objects']), m['objects'][-1])
        print('terrain', len(m['terrain']), m['terrain'][-1]['shape'], len(m['terrain'][-1]['points']))
        print('walls', m['walls'])
        print('areas', m['areas'][-1])
        # undo twice -> area and wall gone
        await pg.keyboard.press("Escape")
        await pg.keyboard.press('Control+z'); await pg.keyboard.press('Control+z')
        await pg.wait_for_timeout(900)
        m = await pg.evaluate("() => JSON.parse(localStorage.getItem('battle-maps:library:v1'))['cult-cellar'].map")
        print('after undo: walls', len(m['walls']), 'areas', len(m['areas']))
        print('\n'.join(errs) or 'no console errors')
        await b.close()
asyncio.run(main())
