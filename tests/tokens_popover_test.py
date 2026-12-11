import asyncio, json, shutil
from playwright.async_api import async_playwright
shutil.copy('/home/claude/battle-maps/tests/tokens-host.html', '/home/claude/battle-maps/docs/tokens/host.html')
MAP = json.load(open('/home/claude/battle-maps/examples/cult-cellar.json'))
MAP['tokens'] = [
  {"id": "cultist", "preset": "cultist", "name": "Cultist", "stats": {"hp": 9, "ac": 12, "speed": 30, "cr": "1/8", "str": 11, "dex": 12, "con": 10, "int": 10, "wis": 11, "cha": 10}, "info": {"species": "Humanoid", "senses": "Passive Perception 10", "languages": "Common"}, "lists": {"actions": [{"name": "Ritual Sickle", "description": "Melee Attack: [1d20+3] to hit. Hit: [1d4+1] slashing."}]}},
  {"id": "young-dragon", "preset": "young_dragon", "name": "Young red dragon", "style": "portrait", "stats": {"hp": 178, "ac": 18, "speed": 40}},
]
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
        pg = await b.new_page(viewport={'width': 1100, 'height': 880})
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/tokens/host.html'); await pg.wait_for_timeout(1500)
        fr = pg.frame_locator('#f')
        await fr.locator('button', has_text='Paste JSON').click()
        await fr.locator('textarea').fill('```json\n' + json.dumps(MAP) + '\n```')
        await fr.locator('.paste button', has_text='Import').click()
        await pg.wait_for_timeout(1500)
        print('status:', await fr.locator('#status p').inner_text())
        print('encounter:', await fr.locator('#enc').inner_text())
        await pg.screenshot(path='/tmp/tpop1.png')
        await fr.locator('#enc button').click(); await pg.wait_for_timeout(500)
        await link_all(pg, fr)
        for i in range(20):
            await pg.wait_for_timeout(500)
            if await pg.evaluate('window.__added.length'): break
        print('uploads:', await pg.evaluate('window.__uploads.map(u => [u.name, u.description, u.grid, u.file && u.file.size])'))
        print('picks:', await pg.evaluate('window.__picks'))
        added = await pg.evaluate('''() => window.__added.map(i => ({name: i.name, text: i.text && i.text.plainText, layer: i.layer, pos: i.position, scale: i.scale, vis: i.visible, url: i.image.url, grid: i.grid, hp: i.metadata["com.battle-system.forge/Z005"], ac: i.metadata["com.battle-system.forge/Z007"], str: i.metadata["com.battle-system.forge/Z017"], fname: i.metadata["com.battle-system.forge/name"], cr: i.metadata["com.battle-system.forge/Z016"], size: i.metadata["com.battle-system.forge/Z002"], acts: i.metadata["com.battle-system.forge/Z035"], nkeys: Object.keys(i.metadata).length, tok: i.metadata["io.github.runemaster888-hue.battle-tokens/token"]}))''')
        for a in added: print(' ', json.dumps(a))
        print('status:', await fr.locator('#status p').inner_text())
        await pg.screenshot(path='/tmp/tpop2.png')
        # add 2 more cultists at view: numbering continues; no new upload or pick
        card = fr.locator('.card', has_text='Cultist')
        await card.locator('input.count').fill('2')
        await card.locator('button', has_text='Add').click()
        await pg.wait_for_timeout(1200)
        print('after add:', await pg.evaluate('window.__added.slice(-2).map(i => [i.name, i.position])'), 'uploads', await pg.evaluate('window.__uploads.length'), 'picks', await pg.evaluate('window.__picks'))
        print('status:', await fr.locator('#status p').inner_text())
        await card.locator('button', has_text='Edit').click(); await pg.wait_for_timeout(300)
        print('modal:', await pg.evaluate('window.__modal && window.__modal.url'))
        print('\n'.join(errs) or 'no console errors')
        await b.close()
asyncio.run(main())
