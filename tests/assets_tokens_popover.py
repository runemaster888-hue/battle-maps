import asyncio, json, shutil
from playwright.async_api import async_playwright
shutil.copy('/home/claude/battle-maps/tests/tokens-host.html', '/home/claude/battle-maps/docs/tokens/host.html')
PACK = {"format": "battletokens/1", "tokens": [
  {"id": "cultist", "preset": "cultist", "name": "Cultist", "art": "asset", "asset": "Cultist_Red_Robe_A1", "stats": {"hp": 9, "ac": 12}},
  {"id": "young-dragon", "preset": "young_dragon", "name": "Young red dragon", "stats": {"hp": 178, "ac": 18}}]}
async def link_all(pg, fr):
    # new flow: upload everything unlinked in one go, then pick each uploaded picture
    if await fr.locator('#link button', has_text='Upload all').count():
        await fr.locator('#link button', has_text='Upload all').click()
    elif await fr.locator('#link button', has_text='Upload').count():
        await fr.locator('#link button', has_text='Upload').first.click()
    for i in range(10):
        await pg.wait_for_timeout(700)
        btn = fr.locator('#link button', has_text='Pick uploaded')
        if await btn.count():
            await btn.first.click(); await pg.wait_for_timeout(500)
        elif await fr.locator('#link').is_hidden():
            break

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1100, 'height': 880})
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/tokens/host.html'); await pg.wait_for_timeout(1500)
        fr = pg.frame_locator('#f')
        await fr.locator('button', has_text='Paste JSON').click()
        await fr.locator('textarea').fill(json.dumps(PACK))
        await fr.locator('.paste button', has_text='Import').click()
        await pg.wait_for_timeout(800)
        await fr.locator('#enc button').click(); await pg.wait_for_timeout(800)
        await fr.locator('#link button', has_text='Upload all').click(); await pg.wait_for_timeout(1500)
        print('status:', await fr.locator('#status p').inner_text())
        async with pg.expect_file_chooser() as fc_info:
            await fr.locator('#status button', has_text='asset folder').click()
        await (await fc_info.value).set_files('/home/claude/fakefa')
        await pg.wait_for_timeout(1000)
        await link_all(pg, fr)
        for i in range(20):
            await pg.wait_for_timeout(500)
            if await pg.evaluate('window.__added.length'): break
        print('uploads:', await pg.evaluate('window.__uploads.map(u => [u.name, u.file.size])'))
        print('added:', await pg.evaluate('window.__added.map(i => i.name)'))
        print('status:', await fr.locator('#status p').inner_text())
        print('\n'.join(errs) or 'no errors')
        await b.close()
asyncio.run(main())
