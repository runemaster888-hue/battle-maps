# Plays a fight through a fake Owlbear room. Serve the folder holding battle-maps/ on :8765 first.
import sys, json, os
from playwright.sync_api import sync_playwright
OUT = os.environ.get('SHOTS', '/tmp'); XML = os.environ.get('FCXML')
F = 'com.battle-system.forge/'; U = 'io.github.runemaster888-hue.battle-cards/unit'
fails = []
def ok(c, what, extra=''):
    print(('ok   ' if c else 'FAIL ') + what, extra if not c else ''); 
    if not c: fails.append(what)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 1440, 'height': 900}); er = []
    g.on('pageerror', lambda e: er.append(str(e))); g.on('console', lambda m: er.append(m.text) if m.type == 'error' and 'fonts' not in m.text and 'ERR_' not in m.text else None)
    g.goto('http://localhost:8765/battle-maps/cards/host.html'); g.wait_for_timeout(1500)
    T = g.frame_locator('#tracker'); C = g.frame_locator('#card'); w = lambda ms=250: g.wait_for_timeout(ms)
    it = lambda i: g.evaluate('i => window.__items.find(x => x.id === i)', i)['metadata']
    hp = lambda i: it(i).get(F + 'Z005')
    own = lambda i: it(i).get(U, {})
    ok('Nobody is in the fight' in T.locator('#fight').inner_text(), 'tracker opens empty')
    ok(g.evaluate("Object.keys(window.__menus).length") == 2, 'right-click menu entries added')
    T.locator('[data-a=addall]').click(); w()
    ok(T.locator('.u').count() == 6, 'adds the six tokens with stats, not the map or the bare token', T.locator('.u').count())
    T.locator('#i-ber').fill('18'); T.locator('#i-ber').press('Enter'); T.locator('#i-ally').fill('4'); T.locator('#i-ally').press('Enter'); w()
    T.locator('[data-a=rollinit]').click(); w()
    ok(all((it(i).get(F + 'init') or 0) > 0 for i in ['dragon', 'lich', 'gob1', 'gob2']), 'rolls initiative for monsters only'); ok(it('ber')[F + 'init'] == 18, 'typed initiative kept')
    for i, v in [('dragon', 20), ('lich', 12), ('gob1', 10), ('gob2', 9)]: T.locator(f'#i-{i}').fill(str(v)); T.locator(f'#i-{i}').press('Enter'); w(80)
    T.locator('[data-a=next]').first.click(); w()
    ok(g.evaluate("window.__scene['io.github.runemaster888-hue.battle-cards/battle'].turn") == 'dragon', 'highest initiative goes first')
    # quick damage in the tracker, with resistances
    T.locator('.who[data-id=lich]').click(); T.locator('#amt').fill('21'); T.locator('#type').select_option('cold'); T.locator('.quick [data-a=dmg]').click(); w()
    ok(hp('lich') == 305, 'lich resists cold: 21 becomes 10', hp('lich'))
    T.locator('[data-a=undo]').click(); w(); ok(hp('lich') == 315, 'undo puts HP back', hp('lich'))
    g.screenshot(path=f'{OUT}/1-tracker.png')
    # the card
    T.locator('[data-a=card][data-id=dragon]').click(); w(900)
    txt = C.locator('#right').inner_text()
    for s in ['Traits', 'Legendary Resistance', 'Actions', 'Fire Breath', 'Legendary actions', 'Pounce', 'Spells', 'Fireball']: ok(s in txt, f'card shows {s}')
    g.screenshot(path=f'{OUT}/2-card.png')
    ab = lambda n: C.locator(f'xpath=//div[contains(@class,"it")][b[starts-with(normalize-space(.),"{n}")]]').first
    # attack through Dice+, critical, prone etc.
    g.evaluate("window.__sel = ['ally']"); g.evaluate('window.__force = [20]')
    ab('Rend').locator('[data-a=open]').click(); w()
    ok(C.locator('dialog [aria-pressed=true]', has_text='Orrin').count() == 1, 'token selected on the map is the target')
    C.locator('[data-p=go]').click(); w(400)
    ok('Critical' in C.locator('.res').inner_text() and '34' in C.locator('.res').inner_text(), 'natural 20 is a critical, total 34', C.locator('.res').inner_text())
    C.locator('[data-p=dmg]').click(); w(400)
    last = g.evaluate('window.__rolls.at(-1)'); ok(last['diceNotation'] == '2d10#slashing, 4d4#firex2', 'critical doubles the dice sent to Dice+', last['diceNotation']); ok(last['rollTarget'] == 'self' and last['source'].endswith('battle-cards'), 'private roll request')
    shown = int(C.locator('.res strong').inner_text()); C.locator('[data-p=apply]').click(); w()
    ok(hp('ally') == 52 - shown, 'damage lands on the target', (hp('ally'), shown))
    # breath weapon: player rolls their own, goblin auto, half
    g.evaluate('window.__force = [1]')
    C.locator('.it', has_text='Fire Breath').locator('[data-a=open]').click(); w()
    for n in ['Tamsin', 'Goblin 1']:
        t = C.locator('dialog .chips button', has_text=n)
        if t.get_attribute('aria-pressed') != 'true': t.click()
    o = C.locator('dialog .chips button', has_text='Orrin')
    if o.get_attribute('aria-pressed') == 'true': o.click()
    C.locator('[data-p=go]').click(); w(400); g.screenshot(path=f'{OUT}/3-save.png')
    ok(C.locator('[data-p=apply]').is_disabled(), 'waits for the player’s own save'); C.locator('.res', has_text='Tamsin').locator('button', has_text='Saved').click(); w(100)
    dm = int(C.locator('.res', has_text='Tamsin').locator('strong').inner_text()); full = int(C.locator('.res', has_text='Goblin').locator('strong').inner_text()); ok(dm == full // 2, 'saved takes half', (dm, full))
    C.locator('[data-p=apply]').click(); w(); ok(hp('ber') == 71 - dm and hp('gob1') == 0, 'breath damage applied', (hp('ber'), hp('gob1')))
    ok('Needs to recharge' in C.locator('.it', has_text='Fire Breath').inner_text(), 'breath is spent')
    # legendary: once per round and 3 pips
    C.locator('.it', has_text='Commanding Presence').locator('button', has_text='Cast').click(); w(); ok('Command' in C.locator('dialog').inner_text(), 'legendary action opens the spell it casts')
    C.locator('dialog .chips button', has_text='Orrin').first.click() if C.locator('dialog .chips button', has_text='Orrin').first.get_attribute('aria-pressed') != 'true' else None
    C.locator('[data-p=go]').click(); w(400); C.locator('.res button', has_text='Saved').click(); C.locator('[data-p=apply]').click(); w()
    ok(own('dragon')['used'].get('la') == 1, 'legendary action spent', own('dragon')); ok('Used this round' in C.locator('.it', has_text='Commanding Presence').inner_text(), 'once-a-round action locked')
    # turns: card follows
    C.locator('#next').click(); w(500); ok('Tamsin' in C.locator('h1').inner_text(), 'card follows the turn'); C.locator('#next').click(); w(500); ok('Lich' in C.locator('h1').inner_text(), 'then the lich')
    # spell with upcast: concentration, conditions with a timer
    C.locator('.it.sp', has_text='Fireball').locator('[data-a=spell]').click(); w(); ok('8d6 fire' in C.locator('.sum').inner_text(), 'spell window has text and dice'); C.locator('[data-p=level][data-v="5"]').click(); ok('10d6 fire' in C.locator('.sum').inner_text(), 'casting at level 5 adds dice'); g.screenshot(path=f'{OUT}/4-spell.png'); C.locator('[data-p=close]').click()
    C.locator('#cond').fill('poisoned'); C.locator('#condr').fill('1'); C.locator('[data-a=addcond]').click(); w(); ok(own('lich')['conds'] == [{'n': 'Poisoned', 'r': 1}], 'adds a timed condition', own('lich'))
    lab = g.evaluate("window.__local.filter(i => i.type === 'LABEL').map(i => i.text.plainText)"); ok('Poisoned 1' in lab, 'condition shows on the token', lab)
    C.locator('#next').click(); w(400); ok('conds' not in own('lich'), 'condition ends after its turn', own('lich'))
    ok(g.evaluate("window.__local.filter(i => i.shapeType === 'CIRCLE').length") == 1, 'one turn ring on the map'); n = g.evaluate('window.__local.length'); ok(n < 30, 'no piled-up bars', n)
    # player spell on enemies + legendary resistance
    g.evaluate('window.__force = [2, 2]; window.__sel = ["lich"]')
    T.locator('[data-a=group]').click(); w(); T.locator('#g-dc').fill('16'); T.locator('#g-amt').fill('28'); T.locator('#g-type').select_option('fire'); w(100)
    T.locator('[data-p=go]').click(); w(400); ok('Use Legendary Resistance (4 left)' in T.locator('dialog').inner_text(), 'offers Legendary Resistance'); g.screenshot(path=f'{OUT}/5-group.png'); T.locator('[data-p=lr]').click(); w(200); T.locator('[data-p=apply]').click(); w()
    ok(hp('lich') == 301, 'player’s 28 fire halved to 14', hp('lich')); ok(own('lich')['used'].get('traits:legendary-resistance') == 1, 'resistance spent')
    # concentration on NPC
    g.evaluate("""() => { const i = window.__items.find(x => x.id === 'lich'); i.metadata['%s'].conc = 'Hold Person'; const o = window.__items.find(x => x.id === 'ally'); o.metadata['%s'].conds = [{ n: 'Paralyzed', r: 10, src: 'lich:Hold Person' }]; window.changed(); }""" % (U, U))
    T.locator('[data-a=card][data-id=lich]').click(); w(700); C.locator('#amt').fill('40'); C.locator('#type').select_option('fire'); C.locator('[data-a=dmg]').click(); w(); ok('DC 20' in C.locator('.note.hot').inner_text(), 'concentration DC is half the damage'); g.evaluate('window.__force = [1]'); C.locator('[data-a=conc]').click(); w(500); ok('conds' not in own('ally') and not own('lich').get('conc'), 'losing concentration frees the paralyzed hero', own('ally'))
    # Dice+ failing or missing
    g.evaluate('window.__diceError = true'); C.locator('[data-a=save][data-k=con]').click(); w(500); ok('built-in dice rolled' in C.locator('#toast').inner_text() or 'Con save' in C.locator('#toast').inner_text(), 'falls back if Dice+ errors'); g.evaluate('window.__diceError = false; window.__dicePlus = false')
    T.locator('[data-v=settings]').click(); w(1800); ok('isn’t answering' in T.locator('#settings').inner_text(), 'settings notice Dice+ is missing'); g.evaluate('window.__dicePlus = true'); T.locator('[data-a=dicecheck]').click(); w(400); ok('Dice+ is connected' in T.locator('#settings').inner_text(), 'and when it returns'); g.screenshot(path=f'{OUT}/6-settings.png')
    # library import and giving a bare token stats
    T.locator('[data-v=library]').click(); w(500)
    if XML:
        T.locator('#file').set_input_files(XML); w(900); ok('1 monsters, 1 spells' in T.locator('#library').inner_text(), 'Fight Club file loads', T.locator('#library').inner_text())
    g.evaluate("window.menu('io.github.runemaster888-hue.battle-cards/open', ['bare'])"); w(900); ok('no stats yet' in C.locator('#left').inner_text(), 'bare token offers a monster search')
    if XML:
        C.locator('#q').fill('bog'); w(300); g.screenshot(path=f'{OUT}/7-pick.png'); C.locator('.hit').first.click(); w(600); t = C.locator('#card').inner_text()
        for s in ['Mystery Beast', 'Lash', 'Bonus actions', 'Sink', 'Snap', 'Recharge 5–6']: ok(s in t, f'imported monster: {s}', t)
        ok(C.locator('#inib').input_value() == '+5', 'imported initiative bonus'); ok(hp('lich') and it('lich')[F + 'Z006'] == 315, 'other selected tokens keep their own stats', it('lich')[F + 'Z006'])
        C.locator('#inib').fill('12'); C.locator('#inib').press('Enter'); w(); ok(own('bare').get('initBonus') == 12, 'initiative bonus can be edited')
        ok('can take 3' not in t, 'legendary intro dropped'); ok(hp('bare') == 75, 'token has the monster’s HP', hp('bare')); g.screenshot(path=f'{OUT}/8-imported.png')
    C.locator('[data-a=size]').click(); w(400); ok(C.locator('#card').evaluate('e => e.scrollWidth <= e.clientWidth'), 'compact card has no sideways scroll'); g.screenshot(path=f'{OUT}/9-compact.png')
    ok(not er, 'no page errors', er)
    # a player's view
    q = b.new_page(viewport={'width': 1200, 'height': 800}); q.goto('http://localhost:8765/battle-maps/cards/host.html?role=PLAYER'); q.wait_for_timeout(1000)
    q.evaluate("""() => { for (const i of window.__items) if (i.id !== 'bare' && i.id !== 'map') { i.metadata['%s'] = { in: true }; i.metadata['%sinit'] = 5; } window.__items.find(i => i.id === 'gob1').metadata['%sZ005'] = 3; window.changed(); }""" % (U, F, F)); q.wait_for_timeout(300)
    t = q.frame_locator('#tracker').locator('body').inner_text(); ok('Lich' not in t, 'players don’t see hidden tokens'); ok('Bloodied' in t and '3/10' not in t and 'AC' not in t, 'players see words, not enemy numbers', t); ok('Next turn' not in t and 'Undo' not in t, 'players get no GM buttons'); q.screenshot(path=f'{OUT}/10-player.png')
    b.close()
print('\nFAILED:' if fails else '\nall passed', fails or ''); sys.exit(bool(fails))
