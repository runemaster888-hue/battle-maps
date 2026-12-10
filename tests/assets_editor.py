import asyncio, json
from playwright.async_api import async_playwright
EX = json.load(open('/home/claude/battle-maps/examples/cult-cellar.json'))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1500, 'height': 920}, accept_downloads=True)
        await ctx.add_init_script("delete window.showDirectoryPicker")  # use the folder <input> path
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        await pg.goto('http://localhost:8765/editor.html'); await pg.wait_for_timeout(800)
        await pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('battle-maps-assets')")
        await pg.evaluate("(ex) => { localStorage.setItem('battle-maps:library:v1', JSON.stringify({'cult-cellar': {id:'cult-cellar', title: ex.title, width: ex.width, height: ex.height, updated: Date.now(), map: Object.assign({id:'cult-cellar'}, ex)}})); localStorage.setItem('battle-maps:last','cult-cellar'); }", EX)
        await pg.reload(); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('o'); await pg.wait_for_timeout(300)
        await pg.click('#toolopts button:has-text("My assets")'); await pg.wait_for_timeout(300)
        async with pg.expect_file_chooser() as fc_info:
            await pg.click('#toolopts button:has-text("Choose asset folder")')
        fc = await fc_info.value
        await fc.set_files('/home/claude/fakefa')
        await pg.wait_for_timeout(1500)
        print('status:', await pg.evaluate("[...document.querySelectorAll('#toolopts .help')].map(e => e.textContent).join(' | ')"))
        print('tiles:', await pg.locator('#toolopts .asset').count())
        await pg.fill('#toolopts .row-search input', 'table')
        await pg.wait_for_timeout(500)
        await pg.click('#toolopts .asset >> nth=0'); await pg.wait_for_timeout(500)
        # place the table on the map in room A2 area
        box = await pg.locator('#view').bounding_box()
        z = await pg.evaluate("(() => { const s = document.querySelector('#view'); return null })()")
        await pg.mouse.move(box['x'] + box['width'] * 0.45, box['y'] + box['height'] * 0.5)
        await pg.mouse.click(box['x'] + box['width'] * 0.45, box['y'] + box['height'] * 0.5)
        await pg.wait_for_timeout(400)
        # texture the first room via the outline
        await pg.keyboard.press('v')
        await pg.click('#outline summary:has-text("Rooms")'); await pg.wait_for_timeout(200)
        await pg.click('.ol:has-text("room") >> nth=0'); await pg.wait_for_timeout(300)
        await pg.click('#insp button:has-text("Use a picture from my assets")'); await pg.wait_for_timeout(500)
        await pg.click('.dlg .asset:has-text("Stone_Tiles")'); await pg.wait_for_timeout(3500)
        await pg.screenshot(path='/tmp/assets_ed1.png')
        m = await pg.evaluate("JSON.parse(localStorage.getItem('battle-maps:library:v1'))['cult-cellar'].map")
        print('objects with assets:', [ (o['asset'], o['w'], o['h']) for o in m['objects'] if o.get('asset')])
        print('room textures:', [r.get('texture') for r in m['rooms']])
        # name list export
        await pg.click('#toolopts button:has-text("Built-in")') if False else None
        await pg.keyboard.press('Escape')
        await pg.click('.ol.on') if False else None
        await pg.wait_for_timeout(200)
        print('\n'.join(errs) or 'no errors')
        await b.close()
asyncio.run(main())
