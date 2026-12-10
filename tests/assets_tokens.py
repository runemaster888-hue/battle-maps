import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1500, 'height': 920})
        await ctx.add_init_script("delete window.showDirectoryPicker")
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        await pg.goto('http://localhost:8765/tokens/editor.html'); await pg.wait_for_timeout(800)
        await pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('battle-maps-assets')")
        await pg.reload(); await pg.wait_for_timeout(1200)
        await pg.click('#insp button:has-text("My assets")'); await pg.wait_for_timeout(400)
        async with pg.expect_file_chooser() as fc_info:
            await pg.click('.dlg button:has-text("Choose asset folder")')
        await (await fc_info.value).set_files('/home/claude/fakefa')
        await pg.wait_for_timeout(1500)
        print('results:', await pg.locator('.dlg .asset').count())
        await pg.click('.dlg .asset:has-text("Cultist")'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/assets_tok.png')
        t = await pg.evaluate("Object.values(JSON.parse(localStorage.getItem('battle-tokens:library:v1'))).map(e => [e.id, e.token.art, e.token.asset])")
        print('tokens:', t)
        print('\n'.join(errs) or 'no errors')
        await b.close()
asyncio.run(main())
