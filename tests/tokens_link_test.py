# Battle Tokens: linking Owlbear art (pick existing or upload+pick), then placing
import asyncio, json, shutil
from playwright.async_api import async_playwright
shutil.copy('/home/claude/battle-maps/tests/tokens-host.html', '/home/claude/battle-maps/docs/tokens/host.html')
PACK = {"format": "battletokens/1", "tokens": [
  {"id": "cultist", "preset": "cultist", "name": "Cultist", "stats": {"hp": 9, "ac": 12}},
  {"id": "young-dragon", "preset": "young_dragon", "name": "Young red dragon", "stats": {"hp": 178, "ac": 18}}]}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1100, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/tokens/host.html'); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()")
        await pg.reload(); await pg.wait_for_timeout(1500)
        fr = pg.frame_locator('#f')
        await fr.locator('button', has_text='Paste JSON').click()
        await fr.locator('textarea').fill(json.dumps(PACK))
        await fr.locator('.paste button', has_text='Import').click()
        await pg.wait_for_timeout(800)
        await fr.locator('#enc button').click(); await pg.wait_for_timeout(600)
        print('A link panel:', (await fr.locator('#link').inner_text()).replace('\n', ' | '))
        print('  uploads so far:', await pg.evaluate('window.__uploads.length'), 'picks:', await pg.evaluate('window.__picks'))
        # cultist: pick existing FA art from the Owlbear library (no upload)
        await pg.evaluate("window.__pickChoice = 'Cultist_Bully_A2_Sword_01'")
        await fr.locator('.link-row', has_text='Cultist').locator('button', has_text='Pick from Owlbear').click(); await pg.wait_for_timeout(600)
        print('  picker search was:', await pg.evaluate('window.__pickArgs'))
        # dragon: upload, then pick uploaded
        await fr.locator('.link-row', has_text='dragon').locator('button', has_text='Upload').click(); await pg.wait_for_timeout(1500)
        print('B after upload:', (await fr.locator('#link').inner_text()).replace('\n', ' | '))
        await fr.locator('.link-row', has_text='dragon').locator('button', has_text='Pick uploaded').click(); await pg.wait_for_timeout(1500)
        print('C placed:', await pg.evaluate('window.__added.map(i => [i.name, i.image.url.split("/").pop(), i.grid.dpi, i.scale.x])'))
        print('  status:', await fr.locator('#status p').inner_text())
        print('  link panel hidden:', await fr.locator('#link').is_hidden())
        # place again: no upload, no picker
        u, k = await pg.evaluate('window.__uploads.length'), await pg.evaluate('window.__picks')
        await fr.locator('#enc button').click(); await pg.wait_for_timeout(1000)
        print('D again: added', await pg.evaluate('window.__added.length'), 'new uploads', await pg.evaluate('window.__uploads.length') - u, 'new picks', await pg.evaluate('window.__picks') - k)
        print('  card art lines:', await fr.locator('.card small.art').all_inner_texts())
        # survives the popover reloading mid-way: start an add for a new token, reload, panel still there
        await fr.locator('button', has_text='Paste JSON').click()
        await fr.locator('textarea').fill(json.dumps({"tokens": [{"id": "wolf", "preset": "wolf", "name": "Wolf"}]}))
        await fr.locator('.paste button', has_text='Import').click(); await pg.wait_for_timeout(500)
        await fr.locator('.card', has_text='Wolf').locator('button', has_text='Add').click(); await pg.wait_for_timeout(400)
        await fr.locator('.link-row', has_text='Wolf').locator('button', has_text='Upload').click(); await pg.wait_for_timeout(1200)
        await pg.evaluate("document.getElementById('f').src = document.getElementById('f').src"); await pg.wait_for_timeout(2500)
        print('E after reopen:', (await fr.locator('#link').inner_text()).replace('\n', ' | '))
        print('\n'.join(errs) or 'no errors')
        await b.close()
asyncio.run(main())
