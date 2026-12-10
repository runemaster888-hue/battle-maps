import asyncio, json, sys
from playwright.async_api import async_playwright
EX = json.load(open('/home/claude/battle-maps/examples/cult-cellar.json'))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1500, 'height': 900})
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/editor.html')
        await pg.wait_for_timeout(1500)
        await pg.evaluate("""(ex) => { const lib = {}; lib[ex.id||'cult-cellar'] = {id:'cult-cellar', title: ex.title, width: ex.width, height: ex.height, updated: Date.now(), map: Object.assign({id:'cult-cellar'}, ex)}; localStorage.setItem('battle-maps:library:v1', JSON.stringify(lib)); localStorage.setItem('battle-maps:last','cult-cellar'); }""", EX)
        await pg.reload()
        await pg.wait_for_timeout(5000)
        await pg.screenshot(path='/tmp/editor1.png')
        # select tool: click on a pillar in A2 (world 11.5,7.5)
        info = await pg.evaluate("() => { const c=document.querySelector('#view').getBoundingClientRect(); return [c.left,c.top,c.width,c.height]; }")
        print('view', info)
        # switch to object tool and place a barrel
        await pg.keyboard.press('o')
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/editor2.png')
        print('\n'.join(errs) or 'no console errors')
        await b.close()
asyncio.run(main())
