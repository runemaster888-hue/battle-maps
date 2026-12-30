"""Renders the Dragon theme's claw: a hand modelled in 3D behind the gem, saved as two layers,
claw-back (the whole hand) and claw-front (what folds over the stone, with its shadow).
Units are those of the party frame, 104 x 136, y down, z towards the viewer, gem edge at z 0.
Run from the repo root: python3 tools/make_dragon_claw.py"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = "public/cards/themes/"; SS, S = int(sys.argv[1]) if len(sys.argv) > 1 else 8, 4
F = np.float32
v = lambda *a: np.array(a, F)
# joints: x, y, z, thickness. Palm knuckle, middle knuckle, end knuckle, fingertip
FINGERS = [
  dict(b=[(55, 66, -27, 9), (61, 34, -28, 7.2), (67.5, 9.5, -16, 6.7), (67, 7.2, 0, 6.0), (64, 12.5, 9, 4.9)], t=[(63.6, 13, 9.5), (59.8, 20, 14.5), (58.6, 27, 14.5), (61.2, 33.5, 11)], r=4.1),
  dict(b=[(60, 68, -27, 9), (84, 51, -28, 7.4), (96, 42, -15, 6.9), (95.6, 40.5, 1, 6.2), (89, 41, 10, 5.0)], t=[(88.4, 41, 10.5), (80.8, 41.2, 15.5), (74.6, 44.6, 15), (71, 51, 11)], r=4.2),
  dict(b=[(60, 78, -27, 9.5), (80, 86, -28, 7.6), (94.5, 84, -15, 6.9), (94, 81, 1, 6.2), (87, 77.6, 10, 5.0)], t=[(86.4, 77.4, 10.5), (78.6, 74.6, 15.2), (72, 75.6, 14.6), (67.6, 80.6, 11)], r=4.2),
  dict(b=[(44, 86, -26, 11), (22, 93, -26, 9.2), (9.6, 81, -14, 8.0), (9.4, 75, 2, 7.2), (16.4, 70, 10.5, 5.9)], t=[(17, 69.6, 11), (25.4, 65, 16), (32.6, 65, 15.4), (37.4, 70.5, 11)], r=4.9),
]
PALM = [(52, 68, -29, 17), (52, 77, -29, 17), (52, 85, -29, 15)]  # all hidden by the gem: no arm shows
for f, dy in zip(FINGERS, (0, 2, 7, 6)):  # spread down the length of the stone
    f["b"] = [(q[0], q[1] + dy, *q[2:]) for q in f["b"]]; f["t"] = [(q[0], q[1] + dy, q[2]) for q in f["t"]]
CURL = v(52, 58, -6)  # fingers bend round this
def spline(P, n):
    P = [P[0], *P, P[-1]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = (np.array(q, F) for q in P[i - 1:i + 3])
        for t in np.arange(0, 1, 1 / n): out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return [*out, np.array(P[-1], F)]
CHAINS = []  # (points, radii, kind, finger)
for i, f in enumerate(FINGERS):
    fine = spline(f["b"], 5); pts = [q[:3] for q in fine]; rad = []
    for k, q in enumerate(fine): u = (k % 5) / 5; rad.append(q[3] * (1 - 0.15 * np.sin(np.pi * u)))  # waisted between knuckles
    CHAINS.append((pts, rad, 0, i)); tl = spline(f["t"], 5)
    CHAINS.append((tl, [max(0.12, f["r"] * (1 - k / (len(tl) - 1)) ** 0.8) for k in range(len(tl))], 1, i))
arm = spline(PALM, 4); CHAINS.append(([q[:3] for q in arm], [q[3] for q in arm], 2, 9))
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def chain(p, pts, rad):  # distance, length along, axis point, radius there
    best = np.full(len(p), 1e9, F); s = np.zeros(len(p), F); ax = np.zeros_like(p); rr = np.zeros(len(p), F); run = 0.
    for a, b, ra, rb in zip(pts[:-1], pts[1:], rad[:-1], rad[1:]):
        d = b - a; L = float(np.sqrt(d @ d)) + 1e-6; raw = ((p - a) @ d) / (L * L); t = np.clip(raw, 0, 1); on = np.maximum(raw, 0) if b is pts[-1] else t; c = a + t[:, None] * d; r = ra + (rb - ra) * t; q = np.sqrt(((p - c) ** 2).sum(1)) - r
        m = q < best; best[m] = q[m]; s[m] = run + on[m] * L; ax[m] = c[m]; rr[m] = r[m]; run += L
    return best, s, ax, rr
def dome(u, w):  # rounded scales in a brick layout
    a = np.hypot(u - np.round(u), (w - np.round(w))); b = np.hypot(u - np.floor(u) - .5, w - np.floor(w) - .5); return np.sqrt(np.clip(1 - (np.minimum(a, b) / .56) ** 2, 0, 1))
def detail(p, kind, s, ax, r):  # height of the hide, and how much it is a back plate
    out = p - ax; out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-6
    dor = ax - CURL; dor /= np.linalg.norm(dor, axis=1, keepdims=True) + 1e-6; c = (out * dor).sum(1); th = np.arccos(np.clip(c, -1, 1))
    f = (s / 3.7 + .10 * th * th) % 1; plate = np.clip((c + .05) / .35, 0, 1); hp = .95 * f ** .75 * np.clip((1 - f) / .13, 0, 1) - .15
    hs = .55 * dome(s / 2.3, th * r / 2.3) - .2; h = hp * plate + hs * (1 - plate)
    return h, plate, f
def field(p, full):
    D = np.full(len(p), 1e9, F); info = None
    if full: kind = np.zeros(len(p), int); H = np.zeros(len(p), F); PL = np.zeros(len(p), F); FR = np.zeros(len(p), F); near = np.full(len(p), 1e9, F)
    talon = np.full(len(p), 1e9, F)
    for pts, rad, k, i in CHAINS:
        d, s, ax, r = chain(p, pts, rad)
        if k == 1:
            u = s / 25; d = d - .10 * np.sin(s * 3.1) * np.clip(1 - u * 1.6, 0, 1)
            if full: m = d < near; near[m] = d[m]; kind[m] = 1; FR[m] = np.clip(s[m] / sum(float(np.linalg.norm(q - o)) for o, q in zip(pts[:-1], pts[1:])), 0, 1); PL[m] = 0
            talon = np.minimum(talon, d); continue
        if k == 0: h, pl, f = detail(p, k, s, ax, r)
        else: h = 1.0 * dome(p[:, 0] / 6.2, p[:, 1] / 5.4 + .1 * p[:, 2]) - .4; pl = np.zeros(len(p), F); f = np.full(len(p), .5, F)
        d = d - h
        if full: m = d < near; near[m] = d[m]; kind[m] = k; H[m] = h[m]; PL[m] = pl[m]; FR[m] = f[m]
        D = smin(D, d, 3.2 if k == 2 else 1.2)
    D = np.minimum(D, talon)
    return (D, kind, H, PL, FR) if full else D
W, Ht = 104 * SS, 136 * SS
yy, xx = np.mgrid[0:Ht, 0:W].astype(F); px = np.stack([(xx.ravel() + .5) / SS, (yy.ravel() + .5) / SS], 1)
z = np.full(len(px), 26., F); act = np.arange(len(px)); hit = np.zeros(len(px), bool)
for step in range(150):
    d = field(np.column_stack([px[act], z[act]]), False); z[act] -= d * .72; h = d < .03; hit[act[h]] = True; act = act[~h & (z[act] > -52)]
    if not len(act): break
idx = np.where(hit)[0]; P = np.column_stack([px[idx], z[idx]])
D, kind, H, PL, FR = field(P, True); e = .16; N = np.stack([field(P + v(*(e * (j == k) for j in range(3))), False) - field(P - v(*(e * (j == k) for j in range(3))), False) for k in range(3)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-6
ao = np.ones(len(P), F)
for q in (1., 2.4, 5.): ao -= .34 / q ** .55 * np.clip(q - field(P + N * q, False), 0, None) / q
ao = np.clip(ao, .15, 1)
def shadowed(L):  # soft shadow of the hand on itself
    t = np.full(len(P), .8, F); k = np.ones(len(P), F)
    for _ in range(22): d = field(P + N * .3 + L * t[:, None], False); k = np.minimum(k, np.clip(7 * d / t, 0, 1)); t += np.clip(d, .5, 4)
    return k
C = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], F) / 255
def ramp(t, st): return np.stack([np.interp(t, [q[0] for q in st], [C(q[1])[c] for q in st]) for c in range(3)], 1)
key = v(-.46, -.62, .64); key /= np.linalg.norm(key); fill = v(.8, .35, .45); fill /= np.linalg.norm(fill); view = v(0, 0, 1)
sh = shadowed(key)[:, None]; kd = np.clip(N @ key, 0, 1)[:, None]; fd = np.clip(N @ fill, 0, 1)[:, None]; fres = (1 - np.clip(N[:, 2], 0, 1))[:, None]
half = (key + view) / np.linalg.norm(key + view); sp = np.clip(N @ half, 0, 1)[:, None]
rng = np.random.default_rng(4); hide = ramp(np.clip(.26 + .16 * PL + .36 * FR * PL + .34 * H, 0, 1), [(0, "2c070d"), (.35, "701619"), (.7, "a32a25"), (1, "d8623a")])
horn = ramp(FR, [(0, "4a2c1a"), (.10, "7f5a36"), (.30, "d2b783"), (.7, "f3e5bf"), (1, "fff7e0")]); isT = (kind == 1)[:, None]
alb = np.where(isT, horn, hide)
col = alb * (.20 + 1.05 * kd * (.25 + .75 * sh)) + alb * fd * C("ff8a4a") * .26 + np.where(isT, .55 * sp ** 60 + .16 * sp ** 12, .30 * sp ** 26) * (.3 + .7 * sh) * C("fff0dc") + fres ** 3 * C("ff7a3c") * .22
deep = np.clip((P[:, 2] + 30) / 30, 0, 1)[:, None]; col *= ao[:, None] * (.42 + .58 * deep)
rgba = np.zeros((len(px), 4), F); rgba[idx, :3] = np.clip(col, 0, 1) ** .92; rgba[idx, 3] = 1; front = rgba.copy(); front[idx[P[:, 2] < -3.5]] = 0
def down(a):  # premultiplied so edges stay clean
    a = a.reshape(Ht, W, 4).copy(); a[..., :3] *= a[..., 3:]; k = SS // S; a = a.reshape(Ht // k, k, W // k, k, 4).mean((1, 3)); return a
def outline(a, w):  # a thin dark line like the rest of the art
    m = Image.fromarray((a[..., 3] * 255).astype("uint8")); g = np.asarray(m.filter(ImageFilter.MaxFilter(w)).filter(ImageFilter.GaussianBlur(.8)), F) / 255
    o = np.zeros_like(a); o[..., 3] = g; o[..., :3] = C("14040a") * g[..., None]; return a + o * (1 - a[..., 3:])
GEM = [(x, 8 + (y - 4) * 1.108) for x, y in [(37, 4), (67, 4), (85, 15), (94, 36), (92, 61), (81, 83), (65, 97), (39, 97), (23, 83), (12, 61), (10, 36), (19, 15)]]
def save(a, name): a = np.clip(a, 0, 1); rgb = np.where(a[..., 3:] > 0, a[..., :3] / np.maximum(a[..., 3:], 1e-4), 0); Image.fromarray((np.dstack([rgb, a[..., 3]]) * 255 + .5).astype("uint8"), "RGBA").save(OUT + name, quality=88, alpha_quality=92, method=6)
b, f = outline(down(rgba), 5), outline(down(front), 5)
g = Image.new("L", (104 * S, 136 * S)); ImageDraw.Draw(g).polygon([(x * S, y * S) for x, y in GEM], 255); inside = np.asarray(g, F) / 255
m = Image.fromarray((f[..., 3] * 255).astype("uint8")); s1 = np.asarray(m.filter(ImageFilter.GaussianBlur(5)), F) / 255; s2 = np.asarray(m.filter(ImageFilter.GaussianBlur(2.4)), F) / 255
shade = np.clip(.55 * np.roll(s1, (13, 7), (0, 1)) + .4 * np.roll(s2, (5, 3), (0, 1)), 0, .75) * inside
f = f + np.dstack([np.zeros(shade.shape + (3,), F), shade]) * (1 - f[..., 3:])
save(b, "claw-back.webp"); save(f, "claw-front.webp")
