import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page()
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/bg-host.html'); await pg.wait_for_timeout(2500)
        loc = await pg.evaluate('window.__local.map(i => ({type: i.type, effectType: i.effectType, layer: i.layer, attachedTo: i.attachedTo, blend: i.blendMode, sksl: i.sksl.length, pos: i.position}))')
        print('added effects:', loc)
        parent = await pg.evaluate('window.__items.find(i => i.metadata["io.github.runemaster888-hue.battle-maps/anim"]).id')
        print('attached to anim parent:', loc and loc[0]['attachedTo'] == parent)
        open('/tmp/bg_effect.sksl','w').write(await pg.evaluate('window.__local[0].sksl'))
        # room toggle off -> effect removed
        await pg.evaluate('window.send("OBR_ROOM_METADATA_EVENT_CHANGE", {metadata: {"io.github.runemaster888-hue.battle-maps/animations": false}})')
        await pg.wait_for_timeout(800)
        print('after toggle off, deleted:', await pg.evaluate('window.__deleted.length'))
        await pg.evaluate('window.send("OBR_ROOM_METADATA_EVENT_CHANGE", {metadata: {"io.github.runemaster888-hue.battle-maps/animations": true}})')
        await pg.wait_for_timeout(800)
        print('after toggle on, total added:', await pg.evaluate('window.__local.length'))
        # parent removed from scene -> effect removed
        await pg.evaluate('window.__items = window.__items.filter(i => !i.metadata["io.github.runemaster888-hue.battle-maps/anim"]); window.send("OBR_SCENE_ITEMS_EVENT_CHANGE", {items: window.__items})')
        await pg.wait_for_timeout(800)
        print('after parent removed, deleted:', await pg.evaluate('window.__deleted.length'))
        print('\n'.join(errs) or 'no console errors')
        await b.close()
asyncio.run(main())
