import asyncio, json, shutil
from playwright.async_api import async_playwright
shutil.copy('/home/claude/battle-maps/tests/host.html', '/home/claude/battle-maps/docs/host.html')
MAP = json.load(open('/home/claude/battle-maps/examples/cult-cellar.json'))
MAP['objects'].append({"asset": "Table_Round_Wooden_A1_2x2", "x": 12, "y": 14})
MAP['objects'].append({"asset": "Brazier_Iron_Lit_A1_1x1", "type": "brazier", "x": 9.5, "y": 14.5})
MAP['rooms'][1]['texture'] = "Stone_Tiles_Grey_A_Texture"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1100, 'height': 840})
        errs = []
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/host.html'); await pg.wait_for_timeout(1500)
        await pg.evaluate("indexedDB.deleteDatabase('battle-maps-assets')")
        fr = pg.frame_locator('#f')
        await fr.locator('button', has_text='Paste JSON').click()
        await fr.locator('textarea').fill(json.dumps(MAP))
        await fr.locator('.paste button', has_text='Import').click()
        await pg.wait_for_timeout(800)
        await fr.locator('button', has_text='New scene').first.click(); await pg.wait_for_timeout(1500)
        print('status:', await fr.locator('#status p').inner_text())
        print('buttons:', await fr.locator('#status .act button').all_inner_texts())
        async with pg.expect_file_chooser() as fc_info:
            await fr.locator('#status button', has_text='asset folder').click()
        await (await fc_info.value).set_files('/home/claude/fakefa')
        for i in range(60):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate('window.__uploads.length'): break
        print('status:', await fr.locator('#status p').inner_text())
        n = await pg.evaluate('window.__uploads.length')
        if n:
            data = await pg.evaluate('''async () => { const f = window.__uploads[0].scenes[0].baseMap.file; const b = await f.arrayBuffer(); let s = ""; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }''')
            import base64
            open('/tmp/asset_scene.webp', 'wb').write(base64.b64decode(data))
            print('scene image saved')
        print('\n'.join(errs) or 'no errors')
        await b.close()
asyncio.run(main())
