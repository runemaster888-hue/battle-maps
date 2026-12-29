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
    b = p.chromium.launch(); b_ctx = b; g = b.new_page(viewport={'width': 1440, 'height': 900}); er = []
    g.set_default_timeout(6000); g.on('pageerror', lambda e: er.append(str(e))); g.on('console', lambda m: er.append(m.text) if m.type == 'error' and 'fonts' not in m.text and 'ERR_' not in m.text else None)
    g.goto('http://localhost:8765/battle-maps/cards/host.html'); g.wait_for_timeout(1500)
    g.evaluate('window.clickAction()'); g.wait_for_timeout(1300); T = g.frame_locator('#tracker'); C = g.frame_locator('#card'); w = lambda ms=250: g.wait_for_timeout(ms)
    it = lambda i: g.evaluate('i => window.__items.find(x => x.id === i)', i)['metadata']
    hp = lambda i: it(i).get(F + 'Z005')
    own = lambda i: it(i).get(U, {})
    ok('Nobody is in the fight' in T.locator('#fight').inner_text(), 'tracker opens empty')
    ok(g.evaluate("Object.keys(window.__menus).length") == 4, 'right-click menu entries added')
    ini = lambda i, v: (T.locator(f'#i-{i}').click(button='right'), w(120), T.locator(f'input#i-{i}').fill(str(v)), T.locator(f'input#i-{i}').press('Enter'), w(150))
    T.locator('[data-a=addparty]').click(); w(); ok(T.locator('.u').count() == 2 and T.locator('[data-a=addparty]').count() == 0, 'one button adds the party')
    T.locator('[data-a=addall]').click(); w()
    ok('Roll' in T.locator('#i-gob1').inner_text(), 'monsters start with a Roll box'); g.evaluate('window.__force = [13]'); T.locator('#i-gob1').click(); w(500); ok(it('gob1')[F + 'init'] == 15 and not it('gob2').get(F + 'init'), 'clicking rolls just that monster, through Dice+', it('gob1').get(F + 'init')); T.locator('#i-gob1').click(); w(300); ok(it('gob1')[F + 'init'] == 15 and 'again' in T.locator('#toast').inner_text(), 'one stray click doesn’t reroll')
    ok(T.locator('.u').count() == 6, 'adds the six tokens with stats, not the map or the bare token', T.locator('.u').count())
    T.locator('#i-ber').fill('18'); T.locator('#i-ber').press('Enter'); T.locator('#i-ally').fill('4'); T.locator('#i-ally').press('Enter'); w()
    T.locator('[data-a=rollinit]').click(); w()
    ok(all((it(i).get(F + 'init') or 0) > 0 for i in ['dragon', 'lich', 'gob1', 'gob2']), 'rolls initiative for monsters only'); ok(it('ber')[F + 'init'] == 18, 'typed initiative kept')
    for i, v in [('dragon', 20), ('lich', 12), ('gob1', 10), ('gob2', 9)]: ini(i, v)
    T.locator('[data-a=next]').first.click(); w()
    ok(g.evaluate("window.__scene['io.github.runemaster888-hue.battle-cards/battle'].turn") == 'dragon', 'highest initiative goes first')
    # quick damage in the tracker, with resistances
    T.locator('#a-lich').fill('21'); T.locator('#t-lich').select_option('cold'); T.locator('[data-a=dmg][data-k=lich]').click(); w()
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
    ab('Rend').locator('[data-part=hit]').click(button='right'); w()
    ok(C.locator('dialog [aria-pressed=true]', has_text='Orrin').count() == 1, 'token selected on the map is the target')
    C.locator('[data-p=go]').click(); w(400)
    ok('Critical' in C.locator('.res').inner_text() and '34' in C.locator('.res').inner_text(), 'natural 20 is a critical, total 34', C.locator('.res').inner_text())
    C.locator('[data-p=dmg]').click(); w(400)
    last = g.evaluate('window.__rolls.at(-1)'); ok(last['diceNotation'] == '2d10#slashing, 4d4#fire', 'critical doubles the dice sent to Dice+', last['diceNotation']); ok(last['rollTarget'] == 'self' and last['source'].endswith('battle-cards'), 'private roll request')
    shown = int(C.locator('.res strong').inner_text()); C.locator('[data-p=apply]').click(); w()
    ok(hp('ally') == 52 - shown, 'damage lands on the target', (hp('ally'), shown))
    # just the dice: no targets, both rolls at once, on the roll panel
    RP = g.frame_locator('#roll'); before = [hp(i) for i in ['ally', 'ber', 'gob1', 'lich']]
    ok(g.locator('#roll').count() == 1 and 'Rend' in RP.locator('header').inner_text() and 'Critical' in RP.locator('.big').inner_text(), 'roll panel shows a targeted attack too', RP.locator('body').inner_text())
    A = ab('Rend').locator('[data-part=hit]'); D1 = ab('Rend').locator('[data-part=dmg]'); big = lambda: RP.locator('.big').inner_text(); notes = lambda: g.evaluate('window.__rolls.map(r => r.diceNotation)'); reset = lambda f: g.evaluate('(f) => { window.__force = f; window.__rolls.length = 0 }', f)
    g.evaluate("window.select(['ally'])"); reset([9]); A.click(); w(900); ok('23' in big() and 'To hit' in big() and 'amage' not in big() and notes() == ['1d20#Rend'], 'Attack rolls only the attack', (big(), notes())); ok(C.locator('dialog[open]').count() == 0 and [hp(i) for i in ['ally', 'ber', 'gob1', 'lich']] == before, 'and asks for nothing'); g.screenshot(path=f'{OUT}/50-quick.png')
    reset([]); D1.click(); w(900); ok('Damage' in big() and 'To hit' not in big() and notes() == ['1d10#slashing, 2d4#fire'], 'Damage rolls only the damage', (big(), notes())); ok([hp(i) for i in ['ally', 'ber', 'gob1', 'lich']] == before and not g.evaluate('window.covered()'), 'nobody is hurt, bars clear')
    reset([20]); A.click(); w(900); ok(D1.inner_text() == 'Crit damage', 'a natural 20 arms the damage button', D1.inner_text()); g.screenshot(path=f'{OUT}/51-crit.png'); reset([5]); A.click(); w(900); ok(D1.inner_text() == 'Crit damage', 'kept through the next attack of a multiattack'); reset([]); D1.click(); w(900); ok('Critical damage' in big() and notes() == ['2d10#slashing, 4d4#fire'] and D1.inner_text() == 'Damage', 'critical doubles the dice once, then back to normal', (big(), notes())); g.screenshot(path=f'{OUT}/54-critdmg.png')
    reset([]); D1.click(modifiers=['Shift']); w(900); ok(notes() == ['2d10#slashing, 4d4#fire'], 'shift-click damage is critical', notes()); reset([20]); A.click(); w(900); reset([]); D1.click(modifiers=['Alt']); w(900); ok(notes() == ['1d10#slashing, 2d4#fire'], 'alt-click is normal damage', notes())
    reset([20]); A.click(); D1.click(); w(1500); ok(len(notes()) == 2 and notes()[1].startswith('2d10'), 'Damage pressed too soon waits for the attack', notes())
    reset([4, 17]); A.click(modifiers=['Shift']); w(900); ok('advantage' in big() and '2d20kh1' in notes()[0], 'shift-click has advantage')
    A.click(button='right'); w(300); ok(C.locator('dialog[open]').count() == 1 and C.locator('dialog [aria-pressed=true]', has_text='Orrin').count() == 1, 'right-click opens the targets'); g.evaluate('window.select([])'); C.locator('dialog .chips button', has_text='Orrin').click(); C.locator('dialog button', has_text='Disadvantage').click(); reset([4, 17]); C.locator('[data-p=loose][data-v=hit]').click(); w(900); ok('disadvantage' in big() and '18' in big() and 'amage' not in big(), 'attack alone from the window too', big()); C.locator('[data-p=loose][data-v=dmg]').click(); w(900); ok('Damage' in big() and C.locator('dialog[open]').count() == 1, 'then damage, window still open', big()); C.locator('[data-p=close]').click(); w(200)
    ok(C.locator('.it', has_text='Fire Breath').locator('[data-a=quick]').all_inner_texts() == ['Damage'], 'a breath weapon has no attack button')
    x = g.locator('#roll').bounding_box()['width']; RP.locator('[data-r=up]').click(); w(1200); ok(g.locator('#roll').bounding_box()['width'] > x * 1.2 and 'Rend' in RP.locator('#roll').inner_text(), 'plus makes it bigger, same roll'); RP.locator('[data-r=down]').click(); w(1200); RP.locator('[data-r=close]').click(); w(500); ok(g.locator('#roll').count() == 0, 'and it closes')
    C.locator('[data-a=check][data-k=str]').click(); w(1000); ok('Str check' in RP.locator('#roll').inner_text() and C.locator('#toast').is_hidden(), 'checks use the panel', RP.locator('#roll').inner_text())
    # any number of conditions
    for n in ['Prone', 'Blinded', 'Restrained']: C.locator(f'[data-a=flip][data-n={n}]').click(); w(250)
    C.locator('#cond').fill('Hexed'); C.locator('#condr').fill('3'); C.locator('[data-a=addcond]').click(); w(300); ok([c['n'] for c in own('dragon')['conds']] == ['Prone', 'Blinded', 'Restrained', 'Hexed'], 'four conditions at once', own('dragon')); g.screenshot(path=f'{OUT}/52-conds.png')
    C.locator('[data-a=flip][data-n=Blinded]').click(); w(250); C.locator('.chips.on button', has_text='Hexed').click(); w(250); ok([c['n'] for c in own('dragon')['conds']] == ['Prone', 'Restrained'], 'taken off one by one', own('dragon')); C.locator('[data-a=undo]').click(); w(300); ok(len(own('dragon')['conds']) == 3, 'undo puts one back')
    for n in ['Prone', 'Restrained']: C.locator(f'[data-a=flip][data-n={n}]').click(); w(250)
    C.locator('.chips.on button').first.click(); w(250); ok('conds' not in own('dragon'), 'all cleared')
    PANEL = lambda on: g.evaluate("(on) => { const k = 'io.github.runemaster888-hue.battle-cards:mine:GM'; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || '{}'), myRolls: on })); }", on); PANEL(False); g.locator('#roll').count() and RP.locator('[data-r=close]').click(); w(500) # out of the way of the older checks
    # breath weapon: player rolls their own, goblin auto, half
    g.evaluate('window.__force = [1]')
    C.locator('.it', has_text='Fire Breath').locator('[data-a=quick]').click(button='right'); w()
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
    ok(g.evaluate("window.__local.filter(i => i.type === 'EFFECT' && i.sksl.includes('0.935')).length") == 1, 'one turn ring on the map'); n = g.evaluate('window.__local.length'); ok(n < 30, 'no piled-up bars', n)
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
    # boss bar, party list, effects, death
    T.locator('[data-v=fight]').click(); T.locator('[data-a=card][data-id=dragon]').click(); w(600)
    ok(C.locator('#inib').input_value() == '+12', 'boss initiative bonus filled in from the stat block', C.locator('#inib').input_value())
    C.locator('[data-a=boss]').click(); w(900); B = g.frame_locator('#boss'); Q = g.frame_locator('#party')
    ok('Vharax' in B.locator('body').inner_text() and '256' in B.locator('body').inner_text(), 'boss bar on screen')
    ok(Q.locator('.shield').count() == 2 and '>19<' in Q.locator('#hud').inner_html() and '>16<' in Q.locator('#hud').inner_html(), 'party shields on screen, with AC')
    C.locator('#cond').fill('Poisoned'); C.locator('[data-a=addcond]').click(); w(400)
    ok(g.evaluate("window.__local.filter(i => i.type === 'EFFECT' && i.attachedTo === 'dragon').length") == 1, 'poisoned dragon has a moving effect')
    C.locator('[data-a=close]').click(); w(200); T.locator('[data-a=card][data-id=dragon]').click(); w(900); g.screenshot(path=f'{OUT}/11-hud.png')
    C.locator('[data-a=uncond]').first.click(); w(200)
    T.locator('#a-gob2').fill('30'); T.locator('[data-a=dmg][data-k=gob2]').click(); w(500)
    ok(g.evaluate("window.__local.some(i => i.type === 'EFFECT' && i.attachedTo === 'gob2' && i.uniforms.length)"), 'death effect plays'); w(1800)
    ok(g.evaluate("!window.__local.some(i => i.type === 'EFFECT' && i.attachedTo === 'gob2') && window.__local.filter(i => i.type === 'LINE' && i.attachedTo === 'gob2').length == 2"), 'then leaves a crossed-out token')
    C.locator('[data-a=boss]').click(); w(600); ok(g.locator('#boss').count() == 0, 'boss bar closes'); T.locator('[data-v=settings]').click(); T.locator('#s-myShields').select_option('false'); w(600); ok(g.locator('#party').count() == 0, 'party list can be turned off'); T.locator('#s-myShields').select_option('true'); w(700); T.locator('[data-v=fight]').click(); T.locator('[data-a=card][data-id=dragon]').click(); w(900)
    # nothing of ours touches Owlbear's bars, whichever side the shields are on, at any window size
    C.locator('[data-a=boss]').click(); w(700); T.locator('[data-v=settings]').click()
    for size in [(1920, 1080), (1440, 900), (1366, 650), (1100, 700)]:
        g.set_viewport_size({'width': size[0], 'height': size[1]}); w(2600)
        for side in ['TOP', 'BOTTOM', 'LEFT', 'RIGHT']:
            T.locator('#s-mySide').select_option(side); w(1300); bad = g.evaluate('window.covered()'); n = g.locator('iframe').count(); ok(not bad and n == 6, f'{size[0]}x{size[1]} shields {side.lower()}: bars clear', (bad, n))
            if size[0] == 1440: g.screenshot(path=f'{OUT}/20-{side}.png')
    g.set_viewport_size({'width': 1440, 'height': 900}); w(2600); T.locator('[data-v=settings]').click(); T.locator('#s-myShieldSize').select_option('L'); w(900); ok(not g.evaluate('window.covered()'), 'large shields still clear'); g.screenshot(path=f'{OUT}/21-large.png'); T.locator('#s-myShieldSize').select_option('S'); w(700); T.locator('#s-mySide').select_option('LEFT'); w(900)
    # fitting by dragging
    T.locator('[data-v=settings]').click(); T.locator('[data-a=fit]').click(); w(900); Z = g.frame_locator('#fit'); g.screenshot(path=f'{OUT}/22-fit.png'); bb = Z.locator('#e-l').bounding_box(); g.mouse.move(bb['x'] + 10, 300); g.mouse.down(); g.mouse.move(150, 300, steps=4); g.mouse.up(); Z.locator('#save').click(); w(1200)
    ok(g.evaluate("document.querySelector('#party').getBoundingClientRect().left") == 150, 'dragging the left edge moves our windows in'); g.evaluate("localStorage.removeItem('io.github.runemaster888-hue.battle-cards:inset'); window.changed()"); w(1800)
    rects = lambda: g.evaluate("['tracker','card'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left, r.right] })")
    ok(rects() == [[180, 584], [592, 1372]], 'windows return to their places side by side', rects())
    for side in ['TOP', 'RIGHT', 'LEFT']: T.locator('[data-v=settings]').click(); T.locator('#s-mySide').select_option(side); w(250)
    w(1800); ok(rects() == [[180, 584], [592, 1372]] and g.locator('iframe').count() == 6, 'quick changes don’t strand a window', rects())
    # save the party, take a hit, restore; then load into another scene
    T.locator('[data-v=party]').click(); w(300); before = hp('ber'); T.locator('[data-a=psave]').click(); w(600); ok('Your other computer' in T.locator('#toast').inner_text(), 'party saved and shared through the room', T.locator('#toast').inner_text()); g.screenshot(path=f'{OUT}/23-party.png')
    size = g.evaluate("JSON.stringify(window.__room).length"); ok(size < 9000, 'room data stays small', size)
    g.evaluate("(k) => { window.__items.find(i => i.id === 'ber').metadata[k] = 1; window.changed(); }", F + 'Z005'); T.locator('[data-a=pload]').click(); w(500); ok('already here' in T.locator('#toast').inner_text() and hp('ber') == 1, 'loading doesn’t duplicate or overwrite'); T.locator('[data-a=prestore]').click(); w(500); ok(hp('ber') == before, 'restore puts HP back', hp('ber'))
    g.evaluate("localStorage.removeItem('io.github.runemaster888-hue.battle-cards:parties'); window.__old = window.__items; window.__items = window.__items.filter(i => i.layer === 'MAP'); window.changed()"); w(600); T.locator('[data-v=party]').click(); w(500); T.locator('[data-a=pload]').click(); w(600)
    n = g.evaluate("window.__items.filter(i => i.type === 'IMAGE' && i.layer === 'CHARACTER').map(i => [i.text.plainText, i.createdUserId, !!i.metadata['rodeo.ddb-forge-bridge/link'], i.id, !!i.metadata['%s']?.in])" % U); ok(sorted(x[0] for x in n) == ['Orrin', 'Tamsin'] and all(x[2] and x[3] not in ('ber', 'ally') and not x[4] for x in n), 'party loads into a new scene on the other computer, links intact', n)
    g.evaluate("window.__items = window.__old; window.changed()"); w(800)
    g.evaluate("window.__theme = { mode: 'LIGHT', primary: { main: '#7a4fd0', contrastText: '#fff' }, secondary: { main: '#f8a' }, background: { default: '#eceef4', paper: '#fafbff' }, text: { primary: '#1d2030', secondary: '#565b70' } }"); g.evaluate('window.clickAction()'); w(900); ok(g.locator('#tracker').count() == 0, 'clicking the icon again closes the tracker'); g.evaluate('window.clickAction()'); w(1300); g.screenshot(path=f'{OUT}/24-light.png'); g.evaluate("window.__theme = null"); g.evaluate('window.clickAction()'); w(700); g.evaluate('window.clickAction()'); w(1300)
    g.evaluate("window.menu('io.github.runemaster888-hue.battle-cards/open', ['dragon'])"); w(900); C.locator('[data-a=boss]').click(); w(700)
    # enemy groups, reserve, reminders, Up next, bar-only boss
    metas = lambda: g.evaluate("window.__scene['io.github.runemaster888-hue.battle-cards/battle']")
    g.evaluate("([F, U]) => { for (const [n, i] of [['gob1', 0], ['gob2', 1]]) { const x = window.__items.find(y => y.id === n); x.metadata[F + 'Z005'] = 10; } const o = structuredClone(window.__items.find(y => y.id === 'gob1')); o.id = 'gob3'; o.name = o.text.plainText = 'Goblin 3'; window.__items.push(o); window.changed(); }", [F, U]); w(500)
    T.locator('[data-v=fight]').click(); T.locator('[data-a=gstart]').click(); w(200); T.locator('[data-a=galike]').click(); w(600)
    ok(own('gob1').get('grp') == 'Goblin' and T.locator('.u.grp').count() == 1 and '×3' in T.locator('.u.grp').inner_text(), 'look-alikes become one row'); ok(len({it(i)[F + 'init'] for i in ['gob1', 'gob2', 'gob3']}) == 1, 'and share an initiative')
    T.locator('#a-g_Goblin').fill('4'); T.locator('.grp [data-a=dmg]').first.click(); w(400); ok([hp(i) for i in ['gob1', 'gob2', 'gob3']] == [6, 6, 6], 'damage all hits each one'); T.locator('.grp .who').first.click(); w(200); T.locator('#a-gob2').fill('9'); T.locator('[data-a=dmg][data-k=gob2]').click(); w(400); ok(hp('gob2') == 0 and hp('gob1') == 6 and '2 of 3 up' in T.locator('.u.grp').inner_text(), 'or just one of them')
    T.locator('.who[data-id=ber]').click(); w(200); T.locator('.quick [data-a=turn]').click(); w(600); T.locator('.grp [data-a=toggle]').first.click(); w(150); T.locator('.quick [data-a=turn]').first.click(); w(700); g.screenshot(path=f'{OUT}/30-group.png')
    ok(g.evaluate("window.__local.filter(i => i.type === 'EFFECT' && i.sksl.includes('0.935')).map(i => i.attachedTo).sort().join()") == 'gob1,gob3', 'blue ring on every living member')
    ok('legendary action' in T.locator('.notes').inner_text(), 'reminds you a boss can act', T.locator('.notes').inner_text()); N = g.frame_locator('#next').locator('body'); t = N.inner_text(); ok('Goblin' in t and '×2' in N.inner_html() and 'Round' in t and 'Lich' not in t and N.locator('.flag.on .flow').count() == 1, 'Up next bar, without the hidden lich', t); g.screenshot(path=f'{OUT}/31-next.png')
    # map selection: rows light up, targets follow, right-click group save
    g.evaluate("window.select(['ber'])"); w(400); ok(T.locator('.u.sel').count() == 1 and 'Tamsin' in T.locator('.u.sel').inner_text(), 'selecting a token lights up its row'); T.locator('.grp .who').first.click(); w(150); g.evaluate("window.select(['gob3'])"); w(400); ok('Goblin 3' in T.locator('.u.sub.sel').inner_text() and T.locator('.u.sub.sel').evaluate("e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight }"), 'one inside a folded group unfolds and scrolls into view')
    g.evaluate("window.select(['gob1', 'gob3', 'dragon'])"); w(400); ok('3 selected' in T.locator('.selbar').inner_text(), 'several selected offers a group save'); g.screenshot(path=f'{OUT}/40-select.png'); T.locator('[data-a=savesel]').click(); w(400); D = T.locator('dialog'); on = lambda: sorted(D.locator('[data-p=tgt][aria-pressed=true]').all_inner_texts()); ok(on() == ['Goblin 1', 'Goblin 3', 'Vharax'], 'group save opens with them as targets', on())
    g.evaluate("window.select(['gob1', 'ally'])"); w(300); ok(on() == ['Goblin 1', 'Orrin'], 'targets follow the map while it is open', on()); g.evaluate("window.select([])"); w(200); ok(len(on()) == 2, 'clicking empty map keeps them'); g.screenshot(path=f'{OUT}/41-save.png'); D.locator('[data-p=close]').click(); w(200)
    T.locator('[data-a=shut]').click(); w(700); g.evaluate("window.menu('io.github.runemaster888-hue.battle-cards/save', ['gob1', 'gob3'])"); w(1800); ok(on() == ['Goblin 1', 'Goblin 3'], 'right-click Group save opens the tracker ready to roll', on()); D.locator('[data-p=close]').click(); w(200); g.evaluate("window.select([])"); w(200); T.locator('.grp [data-a=toggle]').first.click() if T.locator('.grp [data-a=hold]').count() == 0 else None; w(200)
    T.locator('.grp [data-a=hold]').click(); w(700); ok(not g.evaluate("window.__items.find(i => i.id === 'gob1').visible") and not own('gob1')['in'] and 'In reserve' in T.locator('#fight').inner_text() and metas()['turn'] != 'gob1', 'held in reserve: hidden, out of the order, play moves on')
    T.locator('[data-a=undo]').click(); w(500); ok(g.evaluate("window.__items.find(i => i.id === 'gob1').visible") and own('gob1')['in'], 'undo brings them straight back'); T.locator('.grp [data-a=hold]').click(); w(600)
    T.locator('[data-a=bringin]').click(); w(700); ok(g.evaluate("window.__items.find(i => i.id === 'gob3').visible") and own('gob3')['in'] and it('gob3')[F + 'init'] > 0 and it('gob3')[F + 'init'] == it('gob1')[F + 'init'], 'bring in reveals them with one shared roll')
    g.evaluate("([U]) => { window.__items.find(i => i.id === 'ber').metadata[U] = { in: true, conds: [{ n: 'Paralyzed', r: 5, sv: { ab: 'wis', dc: 16, of: 'Hold Person' } }] }; window.changed(); }", [U]); w(300); T.locator('.who[data-id=ber]').click(); w(200); T.locator('.quick [data-a=turn]').last.click(); w(500); ok('repeats the Wisdom save against Hold Person, DC 16' in T.locator('.notes').inner_text(), 'reminds you of repeat saves', T.locator('.notes').inner_text()); T.locator('.notes button', has_text='Saved').click(); w(500); ok(not own('ber').get('conds'), 'and Saved clears it')
    g.evaluate("([U]) => { window.__items.find(i => i.id === 'dragon').metadata[U].boss = true; window.changed(); }", [U]); w(1500)
    T.locator('[data-v=settings]').click(); ok('256' in g.frame_locator('#boss').locator('body').inner_text(), 'boss bar shows numbers by default'); T.locator('#s-bossNums').select_option('false'); w(400); t = g.frame_locator('#boss').locator('body').inner_text(); ok('256' not in t and 'Vharax' in t, 'boss bar can be bar only', t); g.screenshot(path=f'{OUT}/32-baronly.png')
    # themes: every window and the token ring change together, and come back after a reload
    bad = []; g.on('requestfailed', lambda r: bad.append(r.url)); g.on('response', lambda r: bad.append(r.url) if r.status >= 400 else None)
    for k in ['dragon', 'grimoire', 'elderwood', 'castle', 'scifi', 'steel']:
        T.locator(f'[data-a=skin][data-v={k}]').click(); w(900); got = [g.frame_locator(f'#{f}').locator('html').get_attribute('data-theme') for f in ['tracker', 'card', 'party', 'next'] if g.locator(f'#{f}').count()]
        ok(len(got) == 4 and set(got) == {None if k == 'steel' else k}, f'{k}: all windows', got); hue = {'dragon': 'vec3(1.0,0.26,0.02)', 'grimoire': 'vec3(0.85,0.55,0.05)', 'elderwood': 'vec3(0.20,0.62,0.10)', 'castle': 'vec3(0.38,0.10,1.0)', 'scifi': 'vec3(0.0,0.62,0.55)', 'steel': 'vec3(0.10,0.42,1.0)'}[k]
        ok(g.evaluate("(h) => window.__local.filter(i => i.type === 'EFFECT' && i.sksl.includes('0.935')).map(i => i.sksl.includes(h))", hue) == [True], f'{k}: token ring matches'); ok(not g.evaluate('window.covered()'), f'{k}: bars clear')
        if k == 'dragon': T.locator('[data-a=shut]').click(); w(700); g.evaluate('window.clickAction()'); w(1300); ok(T.locator('html').get_attribute('data-theme') == 'dragon', 'theme kept when a window reopens'); T.locator('[data-v=settings]').click(); w(200)
    ok(not bad and 'myTheme' not in json.dumps(g.evaluate('window.__room')), 'all artwork loads, and the choice stays on this computer', bad)
    T.locator('#s-myNextNames').select_option('TOP'); w(700); N = g.frame_locator('#next'); ok(N.locator('.flag').first.evaluate("e => { const n = e.querySelector('b').getBoundingClientRect(), s = e.querySelector('svg').getBoundingClientRect(); return n.top >= 0 && n.bottom <= s.top + 1 && s.bottom <= innerHeight }"), 'names can sit above the pictures'); g.screenshot(path=f'{OUT}/43-top.png')
    T.locator('#s-myRolls').select_option('false'); T.locator('#s-myRolls').select_option('true'); T.locator('#s-myRollSpot').select_option('TOP_RIGHT'); T.locator('#s-myRollTime').select_option('6'); T.locator('#s-myRollSize').select_option('2.8'); w(300); C.locator('[data-a=check][data-k=dex]').click(); w(1200); q0 = g.locator('#roll').bounding_box(); ok(q0['x'] + q0['width'] == 1372 and q0['y'] == 68 and q0['width'] > 900, 'panel spot and size are settings', q0); g.screenshot(path=f'{OUT}/53-huge.png'); g.mouse.move(5, 5); w(6000); ok(g.locator('#roll').count() == 0, 'panel leaves by itself')
    T.locator('#s-myRolls').select_option('false'); w(300); C.locator('[data-a=check][data-k=dex]').click(); w(900); ok(g.locator('#roll').count() == 0 and 'Dex check' in C.locator('#toast').inner_text(), 'panel off: a short message instead')
    T.locator('#s-myNext').select_option('false'); w(700); ok(g.locator('#next').count() == 0, 'Up next bar turns off'); T.locator('#s-reminders').select_option('false'); T.locator('#s-groupInit').select_option('false'); w(500); T.locator('[data-v=fight]').click(); w(200); T.locator('#i-gob1').click(button='right'); w(100); T.locator('input#i-gob1').press_sequentially('2'); g.evaluate('window.changed()'); w(200); T.locator('input#i-gob1').press_sequentially('7'); T.locator('input#i-gob1').press('Enter'); w(200); ok(it('gob1')[F + 'init'] == 27, 'a redraw in the middle doesn’t interrupt typing', it('gob1')[F + 'init']); ini('gob1', 27); w(300); ok(it('gob1')[F + 'init'] == 27 and it('gob3')[F + 'init'] != 27 and T.locator('.grp.noinit').count() == 1, 'shared initiative off: each rolls alone, group damage still there'); T.locator('[data-a=next]').first.click(); w(500); ok(T.locator('.notes').count() == 0, 'reminders turn off'); g.screenshot(path=f'{OUT}/33-separate.png')
    T.locator('[data-v=settings]').click(); T.locator('#s-myNext').select_option('true'); T.locator('#s-groupInit').select_option('true'); w(700)
    # library import and giving a bare token stats
    T.locator('[data-v=library]').click(); w(500)
    if XML:
        T.locator('#file').set_input_files(XML); w(900); ok('1 monsters, 1 spells, 0 items' in T.locator('#library').inner_text(), 'Fight Club file loads', T.locator('#library').inner_text())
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
    q = b.new_page(viewport={'width': 1200, 'height': 800}); q.goto('http://localhost:8765/battle-maps/cards/host.html?role=PLAYER'); q.wait_for_timeout(1000); ok(q.locator('#party').count() == 0, 'players start with no shields on screen'); q.evaluate('window.clickAction()'); q.wait_for_timeout(1200)
    q.evaluate("""() => { for (const i of window.__items) if (i.id !== 'bare' && i.id !== 'map') { i.metadata['%s'] = { in: true }; i.metadata['%sinit'] = 5; } window.__items.find(i => i.id === 'gob1').metadata['%sZ005'] = 3; window.changed(); }""" % (U, F, F)); q.wait_for_timeout(300)
    t = q.frame_locator('#tracker').locator('body').inner_text(); ok('Lich' not in t, 'players don’t see hidden tokens'); ok('Bloodied' in t and '3/10' not in t and 'AC' not in t, 'players see words, not enemy numbers', t); ok('Next turn' not in t and 'Undo' not in t, 'players get no GM buttons'); q.screenshot(path=f'{OUT}/10-player.png'); QT = q.frame_locator('#tracker'); QT.locator('[data-v=settings]').click(); q.wait_for_timeout(300); t = QT.locator('#settings').inner_text(); ok('Party shields' in t and 'Dice' not in t and 'Library' not in QT.locator('#tabs').inner_text(), 'players get My screen and nothing else', t); QT.locator('#s-myShields').select_option('true'); q.wait_for_timeout(900); ok(q.locator('#party').count() == 1 and 'myShields' not in json.dumps(q.evaluate('window.__room')), 'a player can turn shields on for themselves only'); QT.locator('#s-mySide').select_option('RIGHT'); q.evaluate("window.__scene['io.github.runemaster888-hue.battle-cards/battle'] = { on: true, round: 2, turn: 'ber' }; window.__items.find(i => i.id === 'ber').metadata['com.battle-system.forge/init'] = 9; window.changed()"); q.evaluate("window.dispatchEvent(new Event('x'))"); QT.locator('#s-myNext').select_option('true'); q.wait_for_timeout(1200); ok(q.locator('#next').count() == 1 and not q.evaluate('window.covered()'), 'and the Up next bar'); q.screenshot(path=f'{OUT}/42-player.png')
    # the real thing: FightClub5eXML's own free-rules compendium
    if os.environ.get('FCSRD'):
        r = b.new_page(viewport={'width': 760, 'height': 1000}); r.on('pageerror', lambda e: er.append(str(e))); r.goto('http://localhost:8765/battle-maps/cards/compendium.html'); r.set_input_files('#file', os.environ['FCSRD']); r.wait_for_selector('#save', timeout=20000)
        ours = json.load(open(os.path.join(os.path.dirname(__file__), '../public/content/srd-2024.json')))['monsters']; got = {m['name']: m for m in r.evaluate('window.__books()[0].monsters')}
        miss = [m['name'] for m in ours if m['name'] not in got]; ok(len(miss) <= 3, f'compendium has the free monsters ({len(got)})', miss)
        for k in ['ac', 'hp', 'cr', 'abilities']:
            bad = [(m['name'], m[k], got[m['name']][k]) for m in ours if m['name'] in got and m[k] != got[m['name']][k]]; ok(len(bad) < 5, f'{k} matches our copy', bad[:6])
        for k in ['actions', 'bonus', 'reactions', 'legendary']:
            bad = [(m['name'], [a[0] for a in m[k]], [a[0] for a in got[m['name']][k]]) for m in ours if m['name'] in got and len(m[k]) != len(got[m['name']][k])]; ok(len(bad) < 8, f'{k} counts match', bad[:5]); print('     differs:', len(bad))
        bad = [(m['name'], m['speed'], got[m['name']]['speed']) for m in ours if m['name'] in got and not m['name'].startswith('Were') and any(m['speed'][x] != got[m['name']]['speed'][x] for x in ['walk', 'fly', 'swim'])]; ok(len(bad) < 5, 'speeds match', bad[:5])
        r.fill('#q', 'lich'); r.locator('.pickrow input').first.check(); r.screenshot(path=f'{OUT}/12-compendium.png')
        with r.expect_download() as dl: r.click('#save')
        t = open(dl.value.path()).read(); open(f'{OUT}/index.md', 'w').write(t); ok('Adult Red Dragon | 17 | Huge dragon | 19 | 256 | legendary, caster, flies' in t and 'Failure' not in t, 'guide index has names and numbers, no rules text'); print('     index size', len(t))
        # through the tracker's Library, then Battle Tokens can see it
        cx = b.new_context(viewport={'width': 1440, 'height': 900}); h = cx.new_page(); h.on('pageerror', lambda e: er.append(str(e))); h.goto('http://localhost:8765/battle-maps/cards/host.html'); h.wait_for_timeout(1000); h.evaluate('window.clickAction()'); h.wait_for_timeout(1200); X = h.frame_locator('#tracker'); X.locator('[data-v=library]').click(); X.locator('#file').set_input_files(os.environ['FCSRD']); X.locator('.book').wait_for(timeout=20000)
        h.evaluate("window.menu('io.github.runemaster888-hue.battle-cards/open', ['bare'])"); h.wait_for_timeout(1500); Y = h.frame_locator('#card'); Y.locator('#q').fill('lich'); h.wait_for_timeout(300); print('     ', Y.locator('.hit').first.inner_text().replace('\n', ' ')); Y.locator('.hit').first.click(); h.wait_for_timeout(900)
        t = Y.locator('#card').inner_text(); ok('Level 5' in t and 'Eldritch Burst' in t and 'Legendary actions' in t and Y.locator('#inib').input_value() == '+17', 'lich from the compendium works on a card', t[:400]); h.screenshot(path=f'{OUT}/13-lich.png')
        k = h.evaluate("window.__items.find(i => i.id === 'bare').metadata"); print('     token size', len(json.dumps(k)))
        z = cx.new_page(); z.goto('http://localhost:8765/battle-maps/tokens/editor.html'); z.wait_for_timeout(1200)
        n = z.evaluate("async () => { const db = await new Promise(r => { const q = indexedDB.open('battle-cards', 1); q.onsuccess = () => r(q.result); }); return await new Promise(r => { const q = db.transaction('books').objectStore('books').getAll(); q.onsuccess = () => r(q.result[0].monsters.length); }); }"); ok(n > 300, 'Battle Tokens can read the same files')
        z.locator('button', has_text='New').first.click(); z.wait_for_timeout(400); z.locator('button', has_text='From a monster').click(); z.wait_for_timeout(600); z.locator('select.rules-book').select_option('fightclub'); z.wait_for_timeout(900); z.locator('.rules-q').fill('lich'); z.wait_for_timeout(300); z.locator('.rules-row').first.click(); z.wait_for_timeout(500); ok('Eldritch Burst' in z.locator('.statblock').inner_text(), 'and offers them in its monster browser'); z.screenshot(path=f'{OUT}/14-tokens.png'); ok(not er, 'still no page errors', er)
    b.close()
print('\nFAILED:' if fails else '\nall passed', fails or ''); sys.exit(bool(fails))
