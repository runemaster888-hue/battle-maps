"""Clear all, with confirm and undo, in the Battle Maps popover and editor and the Battle Tokens
popover and editor."""
import asyncio, json
from playwright.async_api import async_playwright

EX = open('/home/claude/battle-maps/examples/cult-cellar.json').read()
TOKENS = json.dumps({"format": "battletokens/1", "tokens": [{"preset": "cultist", "name": "Cultist"}, {"preset": "wolf", "name": "Wolf"}, {"preset": "mage", "name": "Mage"}]})

async def count_maps(pg):
    return await pg.evaluate("() => Object.keys(JSON.parse(localStorage.getItem('battle-maps:library:v1') || '{}')).length")
async def count_tokens(pg):
    return await pg.evaluate("() => Object.keys(JSON.parse(localStorage.getItem('battle-tokens:library:v1') || '{}')).length")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1200, 'height': 860})
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' and '404' not in m.text else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))

        # ---- Battle Maps popover
        await pg.goto('http://localhost:8765/host.html'); await pg.evaluate('() => localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(1200)
        fr = pg.frame_locator('#f')
        for t in ['Cult Cellar A', 'Cult Cellar B']:
            m = json.loads(EX); m['id'] = t.lower().replace(' ', '-'); m['title'] = t
            await fr.locator('button', has_text='Paste JSON').click()
            await fr.locator('textarea').fill(json.dumps(m))
            await fr.locator('.paste button', has_text='Import').click()
            await pg.wait_for_timeout(400)
        print('maps popover head:', await fr.locator('.libhead span').inner_text())
        await fr.locator('.libhead button', has_text='Clear all').click()
        print('confirm:', await fr.locator('.libhead.confirm span').inner_text())
        await pg.screenshot(path='/tmp/clear1.png')
        await fr.locator('.libhead.confirm button', has_text='Clear all').click(); await pg.wait_for_timeout(300)
        print('after clear:', await count_maps(pg), '|', await fr.locator('#status p').inner_text(), '|', await fr.locator('#list').inner_text())
        await pg.screenshot(path='/tmp/clear2.png')
        await fr.locator('#status .act button', has_text='Undo').click(); await pg.wait_for_timeout(300)
        print('after undo:', await count_maps(pg), '|', await fr.locator('.libhead span').inner_text())
        assert await count_maps(pg) == 2

        # ---- Battle Maps editor
        await pg.goto('http://localhost:8765/editor.html'); await pg.wait_for_timeout(1500)
        n0 = await count_maps(pg)
        await pg.locator('#top button', has_text='Open').first.click(); await pg.wait_for_timeout(300)
        await pg.locator('.dlg-btns button', has_text='Clear all').click(); await pg.wait_for_timeout(200)
        print('editor confirm:', await pg.locator('.clear-confirm p').inner_text())
        await pg.locator('.clear-confirm button', has_text='Clear all').click(); await pg.wait_for_timeout(4000)
        print('editor maps before/after:', n0, await count_maps(pg)); assert await count_maps(pg) == 0
        await pg.screenshot(path='/tmp/clear3.png')
        await pg.locator('.toast button', has_text='Undo').click(); await pg.wait_for_timeout(300)
        print('editor after undo:', await count_maps(pg), '| reopened:', await pg.evaluate("() => localStorage.getItem('battle-maps:last')"))
        assert await count_maps(pg) == n0

        # ---- Battle Tokens popover
        await pg.goto('http://localhost:8765/tokens/host.html'); await pg.wait_for_timeout(1500)
        fr = pg.frame_locator('#f')
        await fr.locator('button', has_text='Paste JSON').click()
        await fr.locator('textarea').fill(TOKENS)
        await fr.locator('.paste button', has_text='Import').click(); await pg.wait_for_timeout(800)
        nt = await count_tokens(pg)
        print('tokens popover head:', await fr.locator('.libhead span').inner_text())
        await fr.locator('.libhead button', has_text='Clear all').click()
        await fr.locator('.libhead.confirm button', has_text='Clear all').click(); await pg.wait_for_timeout(300)
        print('tokens after clear:', await count_tokens(pg), '| art links:', await pg.evaluate("() => localStorage.getItem('battle-tokens:owlbear-images:v1')"), '|', await fr.locator('#status p').inner_text())
        await pg.screenshot(path='/tmp/clear4.png')
        await fr.locator('#status .act button', has_text='Undo').click(); await pg.wait_for_timeout(300)
        print('tokens after undo:', await count_tokens(pg), 'of', nt)
        assert await count_tokens(pg) == nt

        # ---- Battle Tokens editor
        await pg.goto('http://localhost:8765/tokens/editor.html'); await pg.wait_for_timeout(1500)
        nt = await count_tokens(pg)
        await pg.locator('.lib-tools button', has_text='Clear all').click(); await pg.wait_for_timeout(200)
        await pg.screenshot(path='/tmp/clear5.png')
        await pg.locator('.dlg-btns button', has_text='Clear all').click(); await pg.wait_for_timeout(1500)
        print('token editor before/after:', nt, await count_tokens(pg), '| list:', (await pg.locator('#lib').inner_text()).strip())
        assert await count_tokens(pg) == 0
        await pg.locator('.toast button', has_text='Undo').click(); await pg.wait_for_timeout(400)
        await pg.wait_for_timeout(800)
        print('token editor after undo:', await count_tokens(pg), '| showing:', await pg.locator('#title').inner_text())
        assert await count_tokens(pg) == nt
        # clear again, then edit the blank token: it is saved only once changed
        await pg.locator('.lib-tools button', has_text='Clear all').click(); await pg.wait_for_timeout(200)
        await pg.locator('.dlg-btns button', has_text='Clear all').click(); await pg.wait_for_timeout(1000)
        print('after second clear:', await count_tokens(pg), '| showing:', await pg.locator('#title').inner_text())
        await pg.locator('#insp input:not([type])').first.fill('Bandit Captain'); await pg.locator('#insp input:not([type])').first.dispatch_event('change'); await pg.wait_for_timeout(1200)
        print('after editing the blank token:', await count_tokens(pg))
        print('\n'.join(errs) or 'no console errors')
        await b.close()
asyncio.run(main())
