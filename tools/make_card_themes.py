"""Draws the Battle Cards theme materials: seamless tiles and corner pieces.
Run from the repo root: python3 tools/make_card_themes.py"""
import numpy as np
from pathlib import Path
from PIL import Image
OUT = Path("public/cards/themes")
rng = np.random.default_rng(7)

def noise(h, w, fy, fx, p=1.0):  # seamless: filtered in frequency space
    f = np.fft.fft2(rng.standard_normal((h, w)))
    y, x = np.fft.fftfreq(h)[:, None] * h, np.fft.fftfreq(w)[None] * w
    r = np.sqrt((y / fy) ** 2 + (x / fx) ** 2)
    n = np.real(np.fft.ifft2(f * np.exp(-r ** (2 * p))))
    return (n - n.mean()) / n.std()
def lit(b, k):  # light from the top left
    return k * ((b - np.roll(b, 1, 0)) + (b - np.roll(b, 1, 1)))
def save(name, rgb, q=86):
    Image.fromarray(np.clip(rgb, 0, 255).astype("uint8")).save(OUT / name, quality=q, method=6)
C = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
def ramp(t, stops):
    t = np.clip(t, 0, 1)[..., None]; out = np.zeros(t.shape[:-1] + (3,)); xs = [s[0] for s in stops]
    for c in range(3): out[..., c] = np.interp(t[..., 0], xs, [C(s[1])[c] for s in stops])
    return out

def scales(cols, rows, w, h, stops, vary, gap):
    W, H = cols * w, rows * h; img = np.tile(C(gap), (H, W, 1)); L = h * 2.05
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    for wrap in (0,):
        for r in range(rows + 1, -4, -1):  # upper rows lie over lower ones
            for c in range(-1, cols + 1):
                cx, y0 = (c + 0.5 + (r % 2) / 2) * w, r * h
                u, v = (xx + 0.5 - cx) / (w * 0.5), (yy + 0.5 - y0) / L
                half = np.where(v < 0.45, 1.0, np.sqrt(np.clip(1 - (np.maximum(v - 0.45, 0) / 0.55) ** 2.1, 0, 1)))
                inside = (v >= 0) & (v <= 1) & (np.abs(u) < half)
                if not inside.any(): continue
                seed = np.random.default_rng((r % rows) * 97 + (c % cols) * 13 + (r % rows % 2)); j = seed.uniform(-vary, vary)
                edge = half - np.abs(u); rim = np.clip(1 - edge / 0.24, 0, 1)
                t = 0.05 + 0.62 * v + j + 0.20 * np.exp(-(u / 0.13) ** 2) * (v > 0.3) - 0.22 * u * 0.6 + 0.34 * rim * (v > 0.5) - 0.12 * np.abs(u) ** 2
                col = ramp(t, stops); sh = np.clip((0.13 - edge) / 0.13, 0, 1)[..., None] * (v < 0.55)[..., None]
                col = col * (1 - 0.5 * sh)
                # shadow this scale throws on whatever is below
                v2 = (yy + 0.5 - y0 - h * 0.16) / L; half2 = np.where(v2 < 0.45, 1.04, np.sqrt(np.clip(1 - (np.maximum(v2 - 0.45, 0) / 0.55) ** 2.1, 0, 1)) * 1.04)
                shade = (v2 >= 0) & (v2 <= 1) & (np.abs(u) < half2) & ~inside
                img[shade] *= 0.55; img[inside] = col[inside]
    return img
def seamless_scales(cols, rows, w, h, *a):  # draw three tiles' worth, keep the middle
    big = scales(cols * 3, rows * 3, w, h, *a); return big[rows * h:rows * 2 * h, cols * w:cols * 2 * w]

hide = [(0, "1c0509"), (0.3, "4d0d14"), (0.6, "8b1d1f"), (0.82, "c23c26"), (1, "f08a3c")]
save("dragon.webp", seamless_scales(6, 8, 36, 20, hide, 0.10, "120306"))
dark = [(0, "170d0f"), (0.5, "1f1214"), (1, "2f1a1b")]
save("dragon-in.webp", seamless_scales(4, 4, 96, 56, dark, 0.05, "190f11"), 80)

b = np.maximum(noise(384, 384, 46, 46), -0.8) + 0.5 * noise(384, 384, 90, 90)
base = noise(384, 384, 3, 3)[..., None] * 5
save("grimoire.webp", C("23433f") + base + lit(b, 13)[..., None] + (b[..., None] * 4))
f = noise(384, 384, 5, 5)[..., None]; fib = noise(384, 384, 100, 14)[..., None]; sp = (noise(384, 384, 60, 60) > 2.9)[..., None]
save("grimoire-in.webp", C("dfd3b0") + f * np.array([3.4, 4, 6]) + fib * 1.6 - sp * np.array([26, 30, 34]), 82)

g = noise(384, 384, 34, 2.2) + 0.7 * noise(384, 384, 80, 3) ; warp = noise(384, 384, 3, 3)
t = 0.46 + 0.15 * g + 0.05 * warp; crack = np.clip((noise(384, 384, 30, 1.6) - 1.35) * 1.6, 0, 1)[..., None]
bark = ramp(t, [(0, "1d120b"), (0.35, "3d2817"), (0.65, "684629"), (1, "a37a4b")]) + lit(g, 9)[..., None]
moss = np.clip((noise(384, 384, 5, 6) - 0.75) * 0.9, 0, 0.62)[..., None] * (0.75 + 0.25 * noise(384, 384, 80, 80)[..., None])
save("elderwood.webp", (bark * (1 - 0.7 * crack)) * (1 - np.clip(moss, 0, 0.8)) + (C("5f7d35") + 9 * noise(384, 384, 90, 90)[..., None]) * np.clip(moss, 0, 0.8))
g2 = noise(384, 384, 22, 1.5)[..., None]
save("elderwood-in.webp", C("231b14") + g2 * np.array([2.3, 1.8, 1.3]) + noise(384, 384, 2, 2)[..., None] * 1.5, 82)

# Castle: ashlar blocks in a running bond, and a purple damask for the inside
rng = np.random.default_rng(21)
def ashlar(cols, rows, w, h, joint):
    H, W = rows * h, cols * w; yy, xx = np.mgrid[0:H, 0:W]; r = yy // h; x = (xx + (r % 2) * w // 2) % W; c = x // w
    pick = np.random.default_rng(5); tone = pick.uniform(-1, 1, (rows, cols)); warm = pick.uniform(-1, 1, (rows, cols))
    wob = noise(H, W, 26, 26) * 0.7; fx, fy = x % w, yy % h
    d = np.minimum(np.minimum(fx, w - 1 - fx), np.minimum(fy, h - 1 - fy)) + wob
    img = C("8f897c") + 15 * tone[r, c][..., None] + np.array([5, 1, -5]) * warm[r, c][..., None] + 5 * noise(H, W, 9, 9)[..., None] + 6 * lit(noise(H, W, 60, 60), 0.7)[..., None]
    top = (np.minimum(fx, fy) + wob < joint + 2.2) & (np.minimum(w - 1 - fx, h - 1 - fy) > joint + 2); low = (np.minimum(w - 1 - fx, h - 1 - fy) + wob < joint + 2.4)
    img = img + 30 * top[..., None] - 34 * low[..., None]
    pits = np.clip(noise(H, W, 44, 44) - 2.1, 0, 1)[..., None]; img = img * (1 - 0.45 * pits)
    return np.where((d < joint)[..., None], C("39352f") + 4 * noise(H, W, 50, 50)[..., None], img)
save("castle.webp", ashlar(4, 8, 64, 32, 1.6))
from PIL import ImageDraw, ImageFilter
def lily(d, x, y, s):  # a small fleur-de-lis
    q = lambda l: [(x + a * s, y + b * s) for a, b in l]
    d.polygon(q([(0, -10), (3.2, -5), (2.2, 2), (-2.2, 2), (-3.2, -5)]), 255)
    for k in (1, -1): d.polygon(q([(k * 2, 1.6), (k * 3.4, -4), (k * 7, -5.4), (k * 8.6, -2), (k * 6.6, .6), (k * 6.2, -2.2), (k * 5, -2), (k * 4.4, 2)]), 255)
    d.rectangle([x - 5 * s, y + 2.2 * s, x + 5 * s, y + 3.9 * s], 255); d.polygon(q([(-1.6, 4), (1.6, 4), (3, 8), (0, 10), (-3, 8)]), 255)
n = 128; m = Image.new("L", (n * 4, n * 4)); d = ImageDraw.Draw(m)
for a in range(-1, 3):
    for b in range(-1, 3): d.line([(a * n * 4, b * n * 4), ((a + 1) * n * 4, (b + 1) * n * 4)], 120, 5); d.line([(a * n * 4, (b + 1) * n * 4), ((a + 1) * n * 4, b * n * 4)], 120, 5)
for x, y in [(2, 0), (2, 4), (0, 2), (4, 2)]: lily(d, x * n, y * n, 8)
m = np.asarray(m.resize((n, n), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.4)), float)[..., None] / 255
weave = (np.indices((n, n)).sum(0) % 2)[..., None] * 1.5
save("castle-in.webp", C("231a35") + weave + 2 * noise(n, n, 40, 40)[..., None] * 0.6 + m * np.array([13, 11, 17]), 84)

# Sci-fi: white hull plating in panels of different sizes, and dark glass with a hex grid
rng = np.random.default_rng(31); n = 256
hull = np.tile(C("cfd5d8"), (n, n, 1)) + 2.2 * noise(n, n, 4, 4)[..., None] + 1.2 * noise(n, n, 90, 90)[..., None]
PLATES = [(0, 0, 96, 64), (96, 0, 64, 32), (160, 0, 96, 64), (96, 32, 64, 64), (0, 64, 48, 64), (48, 64, 48, 64), (160, 64, 64, 32), (224, 64, 32, 64), (96, 96, 128, 32), (0, 128, 128, 32), (128, 128, 64, 64), (192, 128, 64, 64), (0, 160, 64, 64), (64, 160, 64, 32), (64, 192, 96, 64), (160, 192, 96, 32), (0, 224, 64, 32), (160, 224, 48, 32), (208, 224, 48, 32)]
tones = {3: "aab4ba", 8: "b9c2c6", 11: "e0e4e5", 13: "66727b", 17: "e08a35", 5: "dfe3e4"}
for i, (x, y, w, h) in enumerate(PLATES):
    s = hull[y:y + h, x:x + w]
    if i in tones: s += C(tones[i]) - C("cfd5d8")
    s[1:3] += 16; s[:, 1:3] += 12; s[-2:] -= 20; s[:, -2:] -= 16; s[0] = s[0] * 0 + C("4b565e"); s[:, 0] = s[:, 0] * 0 + C("4b565e")
    if w >= 64 and h >= 32 and i % 3 == 0:
        for k in range(4): s[h // 2 - 6:h // 2 + 6, w // 2 - 14 + k * 8:w // 2 - 11 + k * 8] = C("5a666e")
    for px, py in ((6, 6), (w - 8, 6), (6, h - 8), (w - 8, h - 8)): s[py:py + 2, px:px + 2] = C("7d8a92")
save("scifi.webp", hull, 90)
hw, hh = 48, 84; m = Image.new("L", (hw * 4, hh * 4)); d = ImageDraw.Draw(m); R = hw * 4 / 3 ** 0.5
for cx, cy in [(0, 0), (1, 0), (0.5, 0.5), (0, 1), (1, 1)]:
    p = [(cx * hw * 4 + R * np.sin(k * np.pi / 3), cy * hh * 4 + R * np.cos(k * np.pi / 3)) for k in range(7)]; d.line(p, 255, 5)
m = np.asarray(m.resize((hw, hh), Image.LANCZOS), float)[..., None] / 255
save("scifi-in.webp", C("0d161d") + m * np.array([5, 14, 17]), 88)

# ------------------------------------------------------------ corners, drawn for the top left and turned
leaf = "M0 0C3 -7 12 -9 19 -3C14 5 5 6 0 0Z"
def leaves(l): return "".join(f'<g transform="translate({x} {y}) rotate({r}) scale({s})"><path d="{leaf}" fill="url(#{c})" stroke="#17240d" stroke-width=".8"/><path d="M1 0Q9 -3 17 -3" fill="none" stroke="#17240d" stroke-opacity=".55" stroke-width=".7"/></g>' for x, y, r, s, c in l)
def bell(x, y, r): return f'<g transform="translate({x} {y}) rotate({r})"><path d="M0 0C-4 2 -4 8 -5.5 11Q-3 9.5 -1.7 11.500Q0 9.5 1.7 11.500Q3 9.5 5.5 11C4 8 4 2 0 0Z" fill="url(#f)" stroke="#4c1f45" stroke-width=".7"/></g>'
horn = '<path d="M9 6C26 0 50 2 71 11C52 13 32 19 13 18Z" fill="url(#h)" stroke="#2a1510" stroke-width="1.1" stroke-linejoin="round"/><path d="M20 4.500Q24 10 21 17M29 3.500Q33 9 30 16M38 3.500Q41 8.5 39 14.500M47 4.500Q50 8.5 48 13" fill="none" stroke="#5a3a20" stroke-opacity=".65" stroke-width="1.1"/><path d="M14 7C30 2.5 48 4.5 62 9" fill="none" stroke="#fffbe8" stroke-opacity=".75" stroke-width="1"/>'
CORNERS = {
 "dragon": (76, '<defs><linearGradient id="h" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="#8d6a3f"/><stop offset=".35" stop-color="#d9c08c"/><stop offset="1" stop-color="#fdf4d6"/></linearGradient><radialGradient id="g" cx=".38" cy=".32"><stop offset="0" stop-color="#ffd98a"/><stop offset=".45" stop-color="#d98a24"/><stop offset="1" stop-color="#5f2a0c"/></radialGradient></defs>'
   + f'<g transform="matrix(0 1 1 0 0 0)">{horn}</g>{horn}<path d="M3 3H18Q24 12 12 24Q2 20 3 3Z" fill="url(#g)" stroke="#2a1510" stroke-width="1.2" transform="rotate(-4 12 12)"/><ellipse cx="11.5" cy="12" rx="1.7" ry="6" fill="#1a0705" transform="rotate(-45 11.5 12)"/>'),
 "grimoire": (64, '<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc97"/><stop offset=".3" stop-color="#b98f3f"/><stop offset=".5" stop-color="#e6c878"/><stop offset="1" stop-color="#7a5a20"/></linearGradient><radialGradient id="s" cx=".35" cy=".3"><stop offset="0" stop-color="#fff3c8"/><stop offset=".5" stop-color="#c79a45"/><stop offset="1" stop-color="#5a4015"/></radialGradient></defs>'
   '<path d="M2 2H60Q59 9 51 9.500Q45 10 43 15Q38 13 33 14.500Q25 17 22 22Q17 25 14.5 33Q13 38 15 43Q10 45 9.5 51Q9 59 2 60Z" fill="url(#b)" stroke="#2c2110" stroke-width="1.2" stroke-linejoin="round"/><path d="M5 5H50Q43 7 40 10.500Q30 9.5 23.5 15Q18 18 15 23.500Q9.5 30 10.5 40Q7 43 5 50Z" fill="none" stroke="#5a4015" stroke-opacity=".7" stroke-width="1"/><circle cx="11.5" cy="11.5" r="4" fill="url(#s)" stroke="#2c2110" stroke-width=".9"/><circle cx="40" cy="6.5" r="1.7" fill="#5a4015"/><circle cx="6.5" cy="40" r="1.7" fill="#5a4015"/>'),
 "elderwood": (96, '<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9d06a"/><stop offset="1" stop-color="#4e7a2c"/></linearGradient><linearGradient id="d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fa845"/><stop offset="1" stop-color="#2f5523"/></linearGradient><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b65aa2"/><stop offset="1" stop-color="#f3bfe4"/></linearGradient></defs>'
   '<path d="M92 6C74 14 60 3 44 8C28 12 14 6 8 14C4 24 13 30 8 46C4 60 14 72 7 90" fill="none" stroke="#1d150c" stroke-width="4.6" stroke-linecap="round"/><path d="M92 6C74 14 60 3 44 8C28 12 14 6 8 14C4 24 13 30 8 46C4 60 14 72 7 90" fill="none" stroke="#7d8f3f" stroke-width="2.8" stroke-linecap="round"/>'
   + leaves([(78, 9, -14, .72, "a"), (66, 8, 28, .72, "d"), (50, 7, -20, .85, "d"), (38, 9, 22, .8, "a"), (9, 30, 62, .8, "d"), (8, 46, 118, .8, "a"), (9, 60, 60, .78, "d"), (9, 76, 112, .7, "a"), (12, 11, 38, 1.15, "a"), (12, 12, -12, 1.05, "d"), (11, 13, 88, 1.05, "d")]) + bell(27, 10, -8) + bell(10, 24, -24)),
 "castle": (72, '<defs><linearGradient id="i" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d6a72"/><stop offset=".5" stop-color="#34323a"/><stop offset="1" stop-color="#1d1b22"/></linearGradient><radialGradient id="n" cx=".35" cy=".3"><stop offset="0" stop-color="#fff0b8"/><stop offset=".5" stop-color="#d0a23c"/><stop offset="1" stop-color="#6b4a12"/></radialGradient></defs>'
   '<path d="M3 3H50C52 3 53 1.5 56 1.5C60 1.5 61 5 66 9.5C61 14 60 17.5 56 17.500C53 17.5 52 16 50 16H24Q16 16 16 24V50C16 52 17.5 53 17.5 56C17.5 60 14 61 9.5 66C5 61 1.5 60 1.5 56C1.5 53 3 52 3 50Z" fill="url(#i)" stroke="#0f0e13" stroke-width="1.3" stroke-linejoin="round"/><path d="M5.5 5.5H49M5.5 5.5V49" fill="none" stroke="#a5a2ad" stroke-opacity=".6" stroke-width="1"/><circle cx="11" cy="11" r="4.4" fill="url(#n)" stroke="#0f0e13"/><circle cx="33" cy="9.5" r="2.7" fill="url(#n)" stroke="#0f0e13" stroke-width=".8"/><circle cx="9.5" cy="33" r="2.7" fill="url(#n)" stroke="#0f0e13" stroke-width=".8"/><circle cx="56" cy="9.5" r="2.2" fill="url(#n)" stroke="#0f0e13" stroke-width=".8"/><circle cx="9.5" cy="56" r="2.2" fill="url(#n)" stroke="#0f0e13" stroke-width=".8"/>'),
 "scifi": (72, '<defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#56636c"/><stop offset="1" stop-color="#1f2a32"/></linearGradient></defs>'
   '<path d="M2 14L14 2H68L62 13H24L13 24V62L2 68Z" fill="url(#m)" stroke="#0a1116" stroke-width="1.4" stroke-linejoin="round"/><path d="M5 15.5L15.5 5H63" fill="none" stroke="#a9b8c0" stroke-opacity=".7"/><path d="M28 7.500h7l-3 5h-7zM39 7.500h7l-3 5h-7zM50 7.500h7l-3 5h-7z" fill="#ff9a2e"/><path d="M7.5 30v24" stroke="#4ff0dc" stroke-width="2.6"/><circle cx="13" cy="13" r="3.2" fill="#4ff0dc" stroke="#0a1116"/>'),
}
for name, (n, body) in CORNERS.items():
    for k, tr in {"tl": "", "tr": f"translate({n} 0) scale(-1 1)", "bl": f"translate(0 {n}) scale(1 -1)", "br": f"translate({n} {n}) scale(-1 -1)"}.items():
        (OUT / f"{name}-{k}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" width="{n}" height="{n}"><g transform="{tr}">{body}</g></svg>\n')
(OUT / "dragon-ridge.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 12" width="22" height="12"><defs><linearGradient id="h" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#a27c4a"/><stop offset="1" stop-color="#fdf4d6"/></linearGradient></defs><path d="M0 12Q8 9 13 0Q15 8 22 12Z" fill="url(#h)" stroke="#2a1510"/></svg>\n')
STUD = {
 "dragon": '<defs><radialGradient id="g" cx=".38" cy=".3"><stop offset="0" stop-color="#ffe3a0"/><stop offset=".5" stop-color="#d98a24"/><stop offset="1" stop-color="#5f2a0c"/></radialGradient></defs><path d="M12 2Q21 9 17 17L12 23L7 17Q3 9 12 2Z" fill="url(#g)" stroke="#1f0a08" stroke-width="1.6"/><path d="M12 6V19" stroke="#1a0705" stroke-width="2.4" stroke-linecap="round"/>',
 "grimoire": '<defs><radialGradient id="s" cx=".35" cy=".3"><stop offset="0" stop-color="#fff3c8"/><stop offset=".5" stop-color="#c79a45"/><stop offset="1" stop-color="#5a4015"/></radialGradient></defs><path d="M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z" fill="url(#s)" stroke="#2c2110" stroke-width="1.4" stroke-linejoin="round"/>',
 "castle": '<path d="M12 1C16 5 17 9 14.5 14H16.500C15.5 9 17 6.5 20 6.500C23 6.5 23.5 10 21 12.500C21.5 10.5 19.5 10 19 12C18.7 13.3 18.5 14 18 15H6C5.5 14 5.3 13.3 5 12C4.5 10 2.5 10.5 3 12.500C.5 10 1 6.5 4 6.500C7 6.5 8.5 9 7.5 14H9.500C7 9 8 5 12 1ZM6 16.200H18V18.500H14L15 21.500L12 23.500L9 21.500L10 18.500H6Z" fill="#e6bd55" stroke="#2a1c06" stroke-width=".9" stroke-linejoin="round"/>',
 "scifi": '<path d="M12 2L21 7V17L12 22L3 17V7Z" fill="#14202a" stroke="#4ff0dc" stroke-width="2"/><circle cx="12" cy="12" r="3.6" fill="#ff9a2e"/>',
 "elderwood": f'<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9d06a"/><stop offset="1" stop-color="#4e7a2c"/></linearGradient></defs><g transform="translate(2 15) rotate(-14) scale(1.1)"><path d="{leaf}" fill="url(#a)" stroke="#17240d" stroke-width="1.2"/><path d="M1 0Q9 -3 17 -3" fill="none" stroke="#17240d" stroke-width="1"/></g>',
}
for name, body in STUD.items(): (OUT / f"{name}-stud.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">{body}</svg>\n')
