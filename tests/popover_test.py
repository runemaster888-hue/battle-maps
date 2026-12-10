import asyncio, json
from playwright.async_api import async_playwright
EX = open('/home/claude/battle-maps/examples/cult-cellar.json').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1100, 'height': 840})
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/host.html'); await pg.wait_for_timeout(1500)
        fr = pg.frame_locator('#f')
        await fr.locator('button', has_text='Paste JSON').click()
        await fr.locator('textarea').fill('Here is the map:\n```json\n' + EX + '\n```')
        await fr.locator('.paste button', has_text='Import').click()
        await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/pop1.png')
        await fr.locator('button', has_text='New scene').first.click()
        for i in range(60):
            await pg.wait_for_timeout(1000)
            n = await pg.evaluate('window.__uploads.length')
            if n: break
        up = await pg.evaluate('''() => { const s = window.__uploads[0].scenes[0]; return { name: s.name, grid: s.grid, fog: s.fog, nItems: s.items.length, kinds: s.items.reduce((a,i)=>{const k=i.metadata["io.github.runemaster888-hue.battle-maps/kind"]; a[k]=(a[k]||0)+1; return a;},{}), base: { type: s.baseMap.file.type, size: s.baseMap.file.size, dpi: s.baseMap.grid.dpi, name: s.baseMap.name, desc: s.baseMap.description }, thumb: s.thumbnail && s.thumbnail.size }; }''')
        print('upload:', json.dumps(up))
        await pg.wait_for_timeout(300)
        print('status:', await fr.locator('#status p').inner_text())
        # walls -> selected map
        await fr.locator('button', has_text='Walls').first.click(); await pg.wait_for_timeout(1500)
        added = await pg.evaluate('() => window.__added.map(i => ({t: i.type, layer: i.layer, pos: i.position}))')
        print('added', len(added), added[:2])
        print('status:', await fr.locator('#status p').inner_text())
        await fr.locator('button', has_text='⋯').first.click()
        async with pg.expect_download(timeout=60000) as dl:
            await fr.locator('button', has_text='Download .dd2vtt').first.click()
        d = await dl.value
        print('download:', d.suggested_filename)
        await pg.wait_for_timeout(300)
        print('status:', await fr.locator('#status p').inner_text())
        print('footer:', (await fr.locator('#foot').inner_text())[:90])
        await fr.locator('button', has_text='Edit').first.click(); await pg.wait_for_timeout(300)
        print('modal:', await pg.evaluate('JSON.stringify(window.__modal)'))
        await pg.screenshot(path='/tmp/pop2.png')
        print('\n'.join(errs) or 'no console errors')
        await b.close()
asyncio.run(main())
