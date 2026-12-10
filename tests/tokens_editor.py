import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1500, 'height': 920})
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/tokens/editor.html')
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/tok_ed1.png')
        # switch to portrait, change preset to orc, randomise
        await pg.click('text=Portrait')
        await pg.wait_for_timeout(300)
        await pg.select_option('#insp select >> nth=0', 'orc')
        await pg.wait_for_timeout(400)
        await pg.fill('#insp input[type=number] >> nth=0', '4')
        await pg.press('#insp input[type=number] >> nth=0', 'Enter')
        await pg.wait_for_timeout(800)
        await pg.screenshot(path='/tmp/tok_ed2.png')
        await pg.click('text=New token')
        await pg.wait_for_timeout(1200)
        await pg.screenshot(path='/tmp/tok_ed3.png')
        await pg.click('.preset >> text=Young dragon')
        await pg.wait_for_timeout(800)
        await pg.screenshot(path='/tmp/tok_ed4.png')
        lib = await pg.evaluate("() => Object.keys(JSON.parse(localStorage.getItem('battle-tokens:library:v1')||'{}'))")
        print('library', lib)
        print('\n'.join(errs) or 'no console errors')
        await b.close()
asyncio.run(main())
