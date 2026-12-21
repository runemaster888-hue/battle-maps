"""The token library follows the GM between two computers through the open scene.
Serve docs/ on :8765 first (python3 -m http.server 8765 -d docs)."""
import asyncio, json, shutil, sys
from playwright.async_api import async_playwright
shutil.copy('tests/sync-host.html', 'docs/tokens/host.html')
srd = json.load(open('docs/content/srd-2024.json'))
names = [m['name'] for m in (srd.get('monsters') or srd.get('creatures'))][:60]
PACK = {"format": "battletokens/1", "tokens": [{"name": "Karst", "preset": "cultist", "asset": "Karst_Asset_01", "art": "asset", "stats": {"hp": 44, "ac": 15}}, {"name": "Anslem", "preset": "mage"},
    {"name": "Portrait", "preset": "guard", "art": "image", "image": {"data": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="}}] + [{"name": n, "monster": n} for n in names]}
KEY = 'io.github.runemaster888-hue.battle-tokens/library'
scenes = {'A': [], 'B': []}
FAIL = {'add': False}

class PC:
    def __init__(s, name, role='GM'): s.name, s.role, s.scene, s.errs, s.writes = name, role, None, [], 0
    async def open(s, browser, scene, pcs, args=''):
        if not hasattr(s, 'ctx'):
            s.ctx = await browser.new_context(viewport={'width': 420, 'height': 880}); s.pg = await s.ctx.new_page()
            s.pg.on('console', lambda m: s.errs.append(m.text) if m.type == 'error' and '404' not in m.text and 'Failed to load' not in m.text else None)
            s.pg.on('pageerror', lambda e: s.errs.append(f'pageerror {e}'))
            await s.pg.expose_function('srv', lambda i, d: s.srv(i, json.loads(d), pcs))
        s.scene = scene
        await s.pg.goto('http://localhost:8765/tokens/host.html' + args)
        s.fr = s.pg.frame_locator('#f')
    async def srv(s, i, d, pcs):
        items = scenes.get(s.scene, [])
        if i == 'OBR_PLAYER_GET_ROLE': return {'role': s.role}
        if i == 'OBR_SCENE_IS_READY': return {'ready': s.scene is not None}
        if i == 'OBR_SCENE_ITEMS_GET_ALL_ITEMS': return {'items': items}
        if i == 'OBR_SCENE_GRID_GET_DPI': return {'dpi': 150}
        if i == 'OBR_VIEWPORT_GET_WIDTH': return {'width': 1200}
        if i == 'OBR_VIEWPORT_GET_HEIGHT': return {'height': 800}
        if i == 'OBR_VIEWPORT_INVERSE_TRANSFORM_POINT': return {'point': {'x': 1, 'y': 1}}
        if i == 'OBR_SCENE_GRID_SNAP_POSITION': return {'position': {'x': 75, 'y': 75}}
        if i == 'OBR_SCENE_ITEMS_ADD_ITEMS':
            if FAIL['add']: return {'error': 'scene is full'}
            assert all(len(json.dumps(x['metadata']).encode()) < 16000 for x in d['items']), 'item over 16 kB'
            s.writes += len(d['items']); items.extend(d['items'])
        if i == 'OBR_SCENE_ITEMS_DELETE_ITEMS': items[:] = [x for x in items if x['id'] not in d['ids']]
        if i in ('OBR_SCENE_ITEMS_ADD_ITEMS', 'OBR_SCENE_ITEMS_DELETE_ITEMS'):
            for p in pcs:
                if p.scene == s.scene: asyncio.ensure_future(p.pg.evaluate('(x) => emit("OBR_SCENE_ITEMS_EVENT_CHANGE", {items: x})', list(items)))
        return {}
    async def ls(s, k): return json.loads(await s.pg.evaluate('(k) => localStorage.getItem(k) || "{}"', k))
    async def lib(s): return await s.ls('battle-tokens:library:v1')
    async def imgs(s): return await s.ls('battle-tokens:owlbear-images:v1')
    async def wait(s, ms=4500): await s.pg.wait_for_timeout(ms)
def parts(sc): return [x['metadata'][KEY] for x in scenes[sc] if KEY in x['metadata']]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        desk, lap, tv = PC('desktop'), PC('laptop'), PC('tv', 'PLAYER'); pcs = [desk, lap]
        # a library saved by the version before syncing (no rev), Karst linked to Owlbear art
        await desk.open(b, None, pcs); await desk.wait(1000)
        await desk.fr.locator('button', has_text='Paste JSON').click(); await desk.fr.locator('textarea').fill(json.dumps(PACK)); await desk.fr.locator('.paste button', has_text='Import').click(); await desk.wait(4000)
        await desk.pg.evaluate('''() => { const k = "battle-tokens:library:v1", l = JSON.parse(localStorage.getItem(k)); for (const e of Object.values(l)) delete e.rev; localStorage.setItem(k, JSON.stringify(l));
          localStorage.setItem("battle-tokens:owlbear-images:v1", JSON.stringify({"karst:abc": {image: {url: "http://localhost:8765/icon.svg", mime: "image/svg", width: 300, height: 300}, grid: {dpi: 300, offset: {x: 150, y: 150}}, name: "Karst"}, portrait: {image: {url: "http://localhost:8765/tokens/icon.svg", mime: "image/svg", width: 300, height: 300}, grid: {dpi: 300, offset: {x: 150, y: 150}}, name: "P", hash: "x", at: 5}})); }''')
        n = len(await desk.lib()); raw = len(json.dumps(await desk.lib()))
        # opening a scene is enough: background only, no popover
        await desk.open(b, 'A', pcs, '?popover=0'); await desk.wait()
        ps = parts('A'); print(f'{n} tokens ({raw//1024} kB with thumbs) -> {len(ps)} hidden items, {sum(len(x["data"]) for x in ps)//1024} kB, writes {desk.writes}')
        assert ps and len({x['set'] for x in ps}) == 1 and desk.writes == len(ps)
        # laptop: empty library, opens the same scene
        await lap.open(b, 'A', pcs, '?popover=0'); await lap.wait()
        L = await lap.lib(); assert len(L) == n, len(L); assert lap.writes == 0, 'laptop should agree, not rewrite'
        assert 'karst' in await lap.imgs()
        await lap.open(b, 'A', pcs); await lap.wait(3000)
        print('laptop status:', await lap.fr.locator('#sync').inner_text()); await lap.pg.screenshot(path='/tmp/sync-lap.png')
        await lap.fr.locator('#search').fill('Karst'); await lap.wait(300)
        await lap.fr.locator('.card button', has_text='Add').first.click(); await lap.wait(800)
        k = [x for x in scenes['A'] if x['name'] == 'Karst']; assert len(k) == 1, 'Karst not placed'
        print('Karst placed from laptop: hp', k[0]['metadata']['com.battle-system.forge/Z005'], k[0]['image']['url'], 'visible', k[0]['visible'])
        w0 = desk.writes + lap.writes; await lap.wait(5000); assert desk.writes + lap.writes == w0, 'rewriting loop'
        # both open: an edit on the laptop reaches the desktop, and the desktop keeps its picture
        await desk.open(b, 'A', pcs); await desk.wait(2500)
        ed = await lap.ctx.new_page(); await ed.goto('http://localhost:8765/tokens/editor.html?token=portrait'); await ed.wait_for_timeout(1500)
        before = (await lap.lib())['portrait']; assert before['pic'] and before['token']['art'] == 'image', 'opening it in the editor must not change it'
        name = ed.locator('#insp input').first; await name.fill('Portrait Two'); await name.dispatch_event('change'); await ed.wait_for_timeout(1500); await ed.close()
        await lap.wait(6000)
        D = await desk.lib(); got = [e for e in D.values() if e['name'].startswith('Portrait')]
        print('rename on laptop -> desktop:', [(e['id'], e['name'], e['token']['art'], bool((e['token']['image'] or {}).get('data'))) for e in got])
        assert [(e['name'], e['token']['art'], bool(e['token']['image'].get('data'))) for e in got] == [('Portrait Two', 'image', False)]
        assert 'portrait-two' in await desk.imgs()
        a, c = await desk.lib(), await lap.lib(); assert sorted(a) == sorted(c)
        assert len({x['set'] for x in parts('A')}) == 1
        # delete on desktop, clear + undo on laptop
        await desk.fr.locator('#search').fill('Anslem'); await desk.wait(300)
        desk.pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await desk.fr.locator('.card button', has_text='⋯').first.click(); await desk.fr.locator('.more:not([hidden]) button', has_text='Delete').click(); await desk.wait(6000)
        assert 'anslem' not in await desk.lib() and 'anslem' not in await lap.lib(); print('delete travels')
        m = len(await lap.lib()); await lap.fr.locator('#search').fill('')
        await lap.fr.locator('.libhead button', has_text='Clear all').click(); await lap.fr.locator('.libhead.confirm button', has_text='Clear all').click(); await lap.wait(6000)
        assert len(await desk.lib()) == 0, len(await desk.lib())
        await lap.fr.locator('#status .act button', has_text='Undo').click(); await lap.wait(7000)
        assert len(await desk.lib()) == m == len(await lap.lib()), (len(await desk.lib()), m); assert 'karst' in await desk.imgs(); print('clear + undo travel,', m, 'tokens')
        # re-import of a deleted token comes back, on both
        await lap.fr.locator('button', has_text='Paste JSON').click(); await lap.fr.locator('textarea').fill(json.dumps({"tokens": [{"name": "Anslem", "preset": "mage"}, {"name": "Karst", "preset": "wolf"}]})); await lap.fr.locator('.paste button', has_text='Import').click(); await lap.wait(6000)
        assert 'anslem' in await desk.lib() and (await desk.lib())['karst']['token']['preset'] == 'cultist'; print('re-import ok')
        # failure is reported, nothing lost; a player window does nothing
        FAIL['add'] = True; await desk.open(b, 'B', pcs); await desk.wait(2500); print('failure:', await desk.fr.locator('#sync').inner_text()); await desk.pg.screenshot(path='/tmp/sync-fail.png'); FAIL['add'] = False
        real = [e for e in lap.errs]; print('laptop console errors:', real)
        await tv.open(b, 'A', pcs, '?popover=0'); await tv.wait(2000); assert tv.writes == 0 and not await tv.lib(); print('player window untouched')
        # file round trip carries the art links
        async with lap.pg.expect_download() as dl: await lap.fr.locator('.libhead button', has_text='Save file').click()
        f = json.load(open(await (await dl.value).path())); assert f['owlbearImages']['karst']['image']['url']; print('Save file ok')
        await b.close()
asyncio.run(main())
