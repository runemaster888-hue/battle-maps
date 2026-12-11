"""Battle Tokens: start a token from an SRD monster, fill a sheet, add entries from the rules,
an online (Open5e) book with a mocked API, and a pack whose tokens name monsters."""
import asyncio, json
from playwright.async_api import async_playwright

FAKE_TOB = {
    "count": 1, "next": None, "previous": None,
    "results": [{
        "key": "tob2_fake-beast", "name": "Clockwork Hound", "document": {"key": "tob2", "name": "Tome of Beasts 2"},
        "type": {"key": "construct", "name": "Construct"}, "size": {"key": "medium", "name": "Medium"}, "challenge_rating": 2,
        "alignment": "unaligned", "armor_class": 14, "armor_detail": "natural armor", "hit_points": 33, "hit_dice": "6d8+6",
        "speed_all": {"walk": 40, "fly": 0, "swim": 0, "climb": 0, "burrow": 0, "hover": False},
        "ability_scores": {"strength": 14, "dexterity": 15, "constitution": 12, "intelligence": 3, "wisdom": 12, "charisma": 1},
        "saving_throws": {"dexterity": 4}, "skill_bonuses": {"perception": 3}, "passive_perception": 13, "darkvision_range": 60,
        "languages": {"as_string": "understands Common"},
        "resistances_and_immunities": {"damage_immunities_display": "poison", "condition_immunities_display": "poisoned"},
        "traits": [{"name": "Tireless", "desc": "The hound doesn't need sleep."}],
        "actions": [{"name": "Bite", "desc": "_Melee Weapon Attack:_ +4 to hit, reach 5 ft., one target. _Hit:_ 7 (2d4 + 2) piercing damage.",
                     "action_type": "ACTION", "order_in_statblock": 0, "usage_limits": None, "legendary_action_cost": None},
                    {"name": "Steam Burst", "desc": "Each creature within 10 feet makes a DC 12 Constitution saving throw, taking 9 (2d8) fire damage on a failure.",
                     "action_type": "ACTION", "order_in_statblock": 1, "usage_limits": {"type": "RECHARGE_ON_ROLL", "param": 5}, "legendary_action_cost": None}],
    }],
}

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1500, 'height': 920})
        errs, api = [], []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        async def fake(route):
            api.append(route.request.url)
            await route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(FAKE_TOB))
        await pg.route('https://api.open5e.com/**', fake)
        await pg.goto('http://localhost:8765/tokens/editor.html')
        await pg.evaluate("() => localStorage.clear()")
        await pg.reload()
        await pg.wait_for_timeout(1200)

        # 1. New token -> From a monster -> Tiger
        await pg.click('#top >> text=New token')
        await pg.wait_for_timeout(500)
        await pg.click('text=From a monster…')
        await pg.wait_for_timeout(800)
        await pg.fill('.rules-q', 'tiger')
        await pg.wait_for_timeout(400)
        await pg.click('.rules-row:has(.rr-name:text-is("Tiger"))')
        await pg.wait_for_timeout(900)
        await pg.screenshot(path='/tmp/rules1.png')
        await pg.click('.dlg-btns >> text=New token')
        await pg.wait_for_timeout(900)
        tok = await pg.evaluate("() => { const l = JSON.parse(localStorage.getItem('battle-tokens:library:v1')); return Object.values(l).map(e => e.token).find(t => t.name === 'Tiger'); }")
        print('tiger:', tok['size'], tok['preset'], tok['look']['beastType'], tok['stats']['hp'], tok['stats']['cr'], list(tok['lists'].keys()), tok['monster'], tok['book'])
        assert tok['stats']['hp'] == 30 and tok['size'] == 'large' and tok['look']['beastType'] == 'cat'
        await pg.screenshot(path='/tmp/rules2.png')

        # 2. Add a spell and gear from the rules
        await pg.evaluate("() => document.querySelectorAll('#insp details').forEach(d => d.open = true)")
        await pg.wait_for_timeout(200)
        spells = pg.locator('.list-ed', has=pg.locator('b', has_text='Spells'))
        await spells.locator('text=+ From rules').click()
        await pg.wait_for_timeout(700)
        await pg.fill('.rules-q', 'fire')
        await pg.select_option('.rules-bar select >> nth=1', '3')
        await pg.wait_for_timeout(300)
        await pg.click('.rules-row .rr-text >> text=Fireball')
        await pg.wait_for_timeout(200)
        await pg.screenshot(path='/tmp/rules3.png')
        await pg.click('.rules-row:has-text("Fireball") input')
        await pg.click('.dlg-btns >> text=Add 1')
        await pg.wait_for_timeout(500)
        inv = pg.locator('.list-ed', has=pg.locator('b', has_text='Inventory'))
        await inv.locator('text=+ From rules').click()
        await pg.wait_for_timeout(700)
        await pg.select_option('.rules-bar select >> nth=1', 'weapon')
        await pg.fill('.rules-q', 'longsword')
        await pg.wait_for_timeout(300)
        await pg.click('.rules-row:has-text("Longsword") input >> nth=0')
        await pg.click('.dlg-btns >> text=Add 1')
        await pg.wait_for_timeout(500)
        # trait from monsters (dedupe) e.g. Pack Tactics
        tr = pg.locator('.list-ed', has=pg.locator('b', has_text='Traits'))
        await tr.locator('text=+ From rules').click()
        await pg.wait_for_timeout(700)
        await pg.fill('.rules-q', 'pack tactics')
        await pg.wait_for_timeout(300)
        rows = await pg.locator('.rules-row').count()
        await pg.click('.rules-row >> nth=0 >> input')
        await pg.click('.dlg-btns >> text=Add 1')
        await pg.wait_for_timeout(600)
        t = await pg.evaluate("() => Object.values(JSON.parse(localStorage.getItem('battle-tokens:library:v1'))).map(e => e.token).find(t => t.name === 'Tiger')")
        print('pack tactics rows:', rows)
        print('spells:', [e['name'] for e in t['lists'].get('spells', [])], t['lists']['spells'][0]['description'][:90])
        print('inventory:', t['lists'].get('inventory'))
        print('traits:', [e['name'] for e in t['lists'].get('traits', [])])

        # 3. Fill sheet from an online book (mocked Open5e), keep the look
        await pg.click('#insp >> text=Monster…')
        await pg.wait_for_timeout(500)
        await pg.select_option('.rules-book', 'tob2')
        await pg.wait_for_timeout(900)
        await pg.click('.rules-row >> text=Clockwork Hound')
        await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/rules4.png')
        await pg.click('.dlg-btns >> text=Fill this token')
        await pg.wait_for_timeout(600)
        t = await pg.evaluate("() => Object.values(JSON.parse(localStorage.getItem('battle-tokens:library:v1'))).map(e => e.token).find(t => t.monster === 'Clockwork Hound')")
        print('filled:', t['name'], t['preset'], t['look']['beastType'], t['stats'], [e['name'] for e in t['lists']['actions']], t['lists']['actions'][0]['description'])
        assert t['preset'] == 'tiger' and t['stats']['hp'] == 33
        print('api calls:', api)

        # 4. Import a pack that names monsters
        pack = {"format": "battletokens/1", "tokens": [
            {"name": "Vessa the Fanatic", "monster": "Cultist Fanatic", "stats": {"hp": 40}},
            {"monster": "Goblin", "book": "srd-2014", "count": 4},
            {"name": "Thing", "monster": "Not A Real Monster"}]}
        await pg.click('#top >> text=Import')
        await pg.wait_for_timeout(300)
        await pg.fill('.dlg textarea', json.dumps(pack))
        await pg.click('.dlg-btns >> text=Import')
        await pg.wait_for_timeout(1500)
        lib = await pg.evaluate("() => Object.values(JSON.parse(localStorage.getItem('battle-tokens:library:v1'))).map(e => e.token)")
        for t in lib:
            if t['name'] in ('Vessa the Fanatic', 'Goblin', 'Thing'):
                print('imported:', t['name'], t['preset'], t['size'], t['stats'].get('hp'), t['stats'].get('ac'), list(t['lists'].keys()), t.get('pending'), t.get('book'))
        await pg.screenshot(path='/tmp/rules5.png')
        toasts = await pg.locator('.toast').all_inner_texts()
        print('toasts:', toasts)

        # 5. Credits
        await pg.click('#insp .from-monster a')
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/rules6.png')
        print('\n'.join(errs) or 'no console errors')
        await b.close()
asyncio.run(main())
