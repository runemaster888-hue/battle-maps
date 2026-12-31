"""Forges the Steel theme's artwork: every piece is a height map with materials, lit as real metal.
Run from the repo root: python3 tools/make_steel.py   (needs numpy, scipy, pillow)"""
import re, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur, shift
OUT, Q, S = "public/cards/themes/", 8, 4  # working and saved pixels per unit
rng = np.random.default_rng(11)
N3 = lambda *v: np.array(v, float) / np.linalg.norm(v)
def noise(h, w, fy, fx=None, seed=0):  # seamless
    r = np.random.default_rng(seed); f = np.fft.fft2(r.standard_normal((h, w))); y, x = np.fft.fftfreq(h)[:, None] * h, np.fft.fftfreq(w)[None] * w
    n = np.real(np.fft.ifft2(f * np.exp(-((y / fy) ** 2 + (x / (fx or fy)) ** 2)))); return (n - n.mean()) / n.std()
def path(d, n=24):  # M L H V Q C Z, absolute, to one polygon
    t = re.findall(r"[MLHVQCZ]|-?\d*\.?\d+", d); out, i, c, cmd = [], 0, (0, 0), ""
    while i < len(t):
        if t[i].isalpha(): cmd = t[i]; i += 1
        if cmd == "Z": continue
        k = dict(M=2, L=2, H=1, V=1, Q=4, C=6)[cmd]; a = [float(v) for v in t[i:i + k]]; i += k
        if cmd == "H": a = [a[0], c[1]]
        if cmd == "V": a = [c[0], a[0]]
        pts = [np.array(c)] + [np.array(a[j:j + 2]) for j in range(0, len(a), 2)]
        if cmd in "QC":
            for u in np.linspace(0, 1, n + 1)[1:]:
                p = pts
                while len(p) > 1: p = [x * (1 - u) + y * u for x, y in zip(p, p[1:])]
                out.append(tuple(p[0]))
        else: out.append(tuple(pts[-1]))
        c = out[-1]
    return out
def mask(poly, w, h, q=Q):
    from PIL import ImageDraw
    m = Image.new("L", (int(w * q * 2), int(h * q * 2))); ImageDraw.Draw(m).polygon([(x * q * 2, y * q * 2) for x, y in poly], 255)
    return np.asarray(m.resize((int(w * q), int(h * q)), Image.BOX), float) / 255 > .5
ins = lambda m: edt(m) / Q; outs = lambda m: edt(~m) / Q
arc = lambda t: np.sqrt(np.clip(1 - t * t, 0, 1))  # a round profile for t in -1..1
def grid(w, h): y, x = np.mgrid[0:int(h * Q), 0:int(w * Q)]; return (x + .5) / Q, (y + .5) / Q
STEEL, IRON, BRASS = np.array([.60, .655, .72]), np.array([.235, .25, .285]), np.array([.80, .575, .27])
L1, L2 = N3(-.48, -.66, .60), N3(.75, .25, .55)
def forge(h, mat, wear=1., hammer=.10, tint=1., seed=1, dirt=1., bright=1., mark=5.2, grainy=.010):
    """h in units; mat (H, W, 3) weights of steel, iron, brass"""
    H, W = h.shape; steel = mat[..., 0]; soft = 1 - .75 * mat[..., 2]
    dent = noise(H, W, H / Q / mark, W / Q / mark, seed) ; dent = -np.abs(dent) ** 1.4  # overlapping hammer marks
    grain = noise(H, W, H / 2.6, W / 60, seed + 1); micro = hammer * soft * (dent * .9) + grainy * grain * soft
    r = np.random.default_rng(seed + 2); cut = np.zeros((H, W)); n = int(H * W / Q / Q / 42 * wear)
    for _ in range(n):  # scratches, wrapping round so tiles stay seamless
        a = r.uniform(-.9, .5) + (np.pi / 2 if r.random() < .25 else 0); l = r.uniform(3, 17) * Q; x0, y0 = r.uniform(0, W), r.uniform(0, H); t = np.arange(0, l, .5); b = r.uniform(-.004, .004)
        xs, ys = (x0 + t * np.cos(a) - b * t * t / Q).astype(int) % W, (y0 + t * np.sin(a) + b * t * t / Q).astype(int) % H; cut[ys, xs] = np.maximum(cut[ys, xs], r.uniform(.25, 1) * np.sin(np.pi * t / l))
    cut = blur(cut, .55, mode="wrap") * 1.8
    f = h + micro - .10 * cut * soft; gy, gx = (np.roll(f, -1, 0) - np.roll(f, 1, 0)) * Q / 2, (np.roll(f, -1, 1) - np.roll(f, 1, 1)) * Q / 2
    if not np.allclose(h[0], h[-1], atol=.4): gy[0] = gy[-1] = 0
    n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); rf = 2 * n[..., 2:] * n; rf[..., 2] -= 1
    up = -rf[..., 1]; s = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
    env = .16 + .46 * s(up - .45 * rf[..., 0], -.35, 1.1) - .10 * np.exp(-((up + .12) * 5) ** 2) + .95 * np.exp((rf @ L1 - 1) * 13) + .22 * np.exp((rf @ L2 - 1) * 9) + .10 * s(-up, .2, 1)
    dif = np.clip(n @ L1, 0, 1); big = blur(h, 2.2 * Q, mode="wrap"); small = blur(h, .55 * Q, mode="wrap")
    ao = np.clip(1 - dirt * (.55 * np.clip(big - h, 0, None) + .9 * np.clip(small - h, 0, None)), .18, 1); edge = np.clip((h - small) * 3.2, 0, 1) * (.45 + .55 * s(noise(H, W, H / 22, W / 22, seed + 3), -.6, .9))
    base = mat @ np.stack([STEEL, IRON, BRASS]); hz = noise(H, W, H / Q / 38 + 1, W / Q / 38 + 1, seed + 4); hz2 = noise(H, W, H / Q / 24 + 1, W / Q / 24 + 1, seed + 5)
    k = (tint * steel * .30 * s(hz, .5, 1.9))[..., None]; base = base * (1 - k) + np.array([.36, .46, .86]) * k; k = (tint * steel * .20 * s(hz2, .7, 2))[..., None]; base = base * (1 - k) + np.array([.80, .58, .34]) * k
    grime = (1 - .20 * s(noise(H, W, H / Q / 12 + 1, W / Q / 12 + 1, seed + 6), 0, 2))[..., None]
    tarnish = (mat[..., 2] * .55 * s(noise(H, W, H / Q / 7 + 1, W / Q / 7 + 1, seed + 7), -.4, 1.5))[..., None]; base = base * (1 - tarnish) + np.array([.30, .25, .17]) * tarnish
    worn = np.clip(wear * edge * (.8 * steel + 1.0 * mat[..., 1]) + .30 * cut * soft, 0, 1)[..., None]; base = base * (1 - worn) + np.array([.78, .82, .88]) * worn
    col = base * (.92 * env + .42 * dif)[..., None] * grime; col += (np.exp((rf @ L1 - 1) * 42) * .42)[..., None] * (.5 + .5 * base); col *= ao[..., None] * bright
    return np.clip(col, 0, 1) ** .88
def mats(shape): m = np.zeros(shape + (3,)); return m
def dome(h, m, x, y, cx, cy, r, tall, kind, seat=True):  # a domed rivet, with the dent it sits in
    d = np.hypot(x - cx, y - cy); i = d < r; base = h[int(min(cy * Q, h.shape[0] - 1)), int(min(cx * Q, h.shape[1] - 1))]
    if seat: h[...] = h - .55 * np.exp(-((d - r * 1.12) / (r * .16)) ** 2)
    h[i] = base + tall * arc(d[i] / r) ** .9; m[i] = 0; m[i, kind] = 1
def save(rgb, a, name, w, h, shadow=0, sh=(.9, 1.6), quality=90, size=S):
    al = a.astype(float); W, H = int(w * size), int(h * size); k = Q // size
    if shadow: s = shift(blur(al, 1.1 * Q, mode="constant"), (sh[1] * Q, sh[0] * Q), order=0) * shadow; ring = np.clip(blur(al, .30 * Q) * 2.2, 0, 1) * .9; under = np.maximum(s, ring)
    else: under = np.zeros_like(al)
    pm = rgb * al[..., None] + 0; pa = al + under * (1 - al); down = lambda z: z.reshape(H, k, W, k, -1).mean((1, 3)); pm, pa = down(pm), down(pa[..., None]); out = np.where(pa > 0, pm / np.maximum(pa, 1e-4), 0)
    Image.fromarray((np.clip(np.dstack([out, pa]), 0, 1) * 255 + .5).astype("uint8"), "RGBA").save(OUT + name, quality=quality, alpha_quality=92, method=6)

# ---- the party shield: curved face, thick rolled rim, a channel of rivets, a brass bead round the portrait
W, H = 104, 136; x, y = grid(W, H); OUTER, INNER = "M10 12Q52 -1 94 12V56C94 84 72 99 52 110C32 99 10 84 10 56Z", "M22 22Q52 13 82 22V56C82 75.5 66 87 52 95.5C38 87 22 75.5 22 56Z"
o, i = mask(path(OUTER), W, H), mask(path(INNER), W, H); do, di = ins(o), np.clip(outs(i) - 3.6, 0, None); band = o & (outs(i) > 3.6); w = do + di + 1e-6; u = do / w
def rim(u, w, a, b):  # roll | channel | bead
    h = np.where(u < a, .30 + w * .36 * arc((u - a / 2) / (a / 2)), np.where(u < b, .55, .55 + w * .17 * arc((u - (1 + b) / 2) / ((1 - b) / 2)))); m = mats(u.shape); m[..., 0] = u < a; m[..., 1] = (u >= a) & (u < b); m[..., 2] = u >= b; return blur(h, .16 * Q), blur(m, (.10 * Q, .10 * Q, 0))
h, m = rim(u, w, .46, .77); body = 9 * (1 - ((x - 52) / 46) ** 2) - 2.2 * ((y - 56) / 54) ** 2
def snap(cx, cy, t=.615): d = np.hypot(x - cx, y - cy) + 60 * np.abs(u - t) + 1e3 * ~band; j = np.unravel_index(d.argmin(), d.shape); return x[j], y[j]
for p in [(15, 18), (52, 11), (89, 18), (14, 52), (90, 52), (26, 85), (78, 85), (52, 102)]: dome(h, m, x, y, *snap(*p), 2.25, 1.7, 2)
for cx, cy, a, l in [(13, 35, .9, 5), (91, 30, 2.2, 4), (86, 74, .5, 5), (35, 97, 1.2, 4)]:  # blows it has taken
    q, s2 = (x - cx) * np.cos(a) + (y - cy) * np.sin(a), -(x - cx) * np.sin(a) + (y - cy) * np.cos(a); h -= 1.25 * np.exp(-(s2 / .55) ** 2) * np.clip(1 - (q / l) ** 2, 0, 1)
save(forge(h + body * .8, m, 1.25, .12, seed=21), band, "steel-shield.webp", W, H, .5)

# ---- its fittings: the armour badge and the name plate
h, m, a = np.zeros(x.shape), mats(x.shape), np.zeros(x.shape, bool)
b = mask(path("M1.5 5Q17 -1 32.5 5V20C32.5 30 25 35 17 39.5C9 35 1.5 30 1.5 20Z"), W, H); d = ins(b); t = d / 4.2; hb = np.where(t < 1, .2 + 1.7 * arc(t * 2 - 1), .25 - .035 * np.hypot(x - 17, y - 19) ** 1.1 + .35); h[b] = hb[b]; m[b & (t < 1), 2] = 1; m[b & (t >= 1), 1] = 1; a |= b
p = mask(path("M7 110.5H97L101.5 115V129.5L97 134H7L2.5 129.5V115Z"), W, H); d = ins(p); t = d / 3; hp = np.where(t < 1, .2 + 1.35 * arc(t * 2 - 1), .35); h[p] = hp[p]; m[p & (t < 1), 2] = 1; m[p & (t >= 1), 1] = 1; a |= p
h, m = blur(h, .14 * Q), blur(m, (.08 * Q, .08 * Q, 0)); [dome(h, m, x, y, cx, 122.2, 2.1, 1.5, 0) for cx in (9.6, 94.4)]
save(forge(h, m, .8, .07, seed=31), a, "steel-fittings.webp", W, H, .5)

# ---- a turn-order frame on two chains
W, H = 80, 84; x, y = grid(W, H); o, i = mask(path("M3 12H77V69L40 83L3 69Z"), W, H), mask(path("M9.5 18.5H70.5V65L40 76.3L9.5 65Z"), W, H); do, di = ins(o), outs(i); band = o & ~i; w = do + di + 1e-6; h, m = rim(do / w, w, .60, .72); h *= band; a = band.copy()
for c in [(6.4, 15.4), (73.6, 15.4), (6.4, 66.6), (73.6, 66.6)]: dome(h, m, x, y, *c, 2.5, 1.6, 2)
def link(cx, cy, rx, ry, t, z, kind=0):
    e = np.abs(np.hypot((x - cx) / rx, (y - cy) / ry) - 1) * (rx + ry) / 2; q = e < t; new = z + t * arc(e / t); r = q & (new > h * a); h[r] = new[r]; m[r] = 0; m[r, kind] = 1; a[q] = True
for cx in (17, 63):
    link(cx, 13.4, 2.6, 3, 1.05, 1.2, 0); link(cx, 8.8, 1.0, 3.6, .95, 1.6, 0); link(cx, 4.2, 2.6, 3.4, 1.05, 1.2, 0)
save(forge(h, m, 1., .10, seed=41), a, "steel-flag.webp", W, H, .55)

# ---- the beam they hang from (seamless along its length), its end caps and the round plate
W, H = 96, 15; x, y = grid(W, H); yy = y / H; h = np.where(yy < .27, .4 + 1.5 * arc((yy - .135) / .135), np.where(yy > .73, .4 + 1.5 * arc((yy - .865) / .135), .25)); m = mats(x.shape); m[..., 0] = (yy < .27) | (yy > .73); m[..., 1] = 1 - m[..., 0]; h, m = blur(h, (.12 * Q, 0)), blur(m, (.08 * Q, 0, 0))
for cx in (12, 36, 60, 84): dome(h, m, x, y, cx, 7.5, 2.5, 1.7, 0)
save(forge(h, m, 1., .10, seed=51), np.ones(x.shape, bool), "steel-beam.webp", W, H)
W, H = 14, 20; x, y = grid(W, H); b = mask(path("M3 1H11L13 3V17L11 19H3L1 17V3Z"), W, H); d = ins(b); h = np.minimum(d, 1.6) * 1.0; m = mats(x.shape); m[..., 1] = 1; h = blur(h, .12 * Q); dome(h, m, x, y, 7, 10, 3.4, 2.1, 2); save(forge(h, m, 1.4, .10, seed=61), b, "steel-cap.webp", W, H, .5)
W, H = 74, 62; x, y = grid(W, H); b = mask(path("M1 0H73V56L68 61H6L1 56Z"), W, H); d = ins(b); d = np.where(y < 8, np.minimum(np.minimum(x - 1, 73 - x), 9), d); r = mask(path("M13 11H61V46L56 51H18L13 46Z"), W, H); dr = ins(r) - outs(r)
h = np.minimum(np.clip(d, 0, 2.2), 2.2) * .9 - 1.1 * np.clip(dr / 1.6 + .5, 0, 1); bead = np.abs(dr + 1.2) / 1.15; h = np.where(bead < 1, h + .95 * arc(bead), h); m = mats(x.shape); m[..., 0] = dr < -2.3; m[..., 2] = bead < 1; m[..., 1] = (dr >= 0) ; m[..., 0] = np.clip(1 - m[..., 1] - m[..., 2], 0, 1); h, m = blur(h, .14 * Q), blur(m, (.08 * Q, .08 * Q, 0))
for c in [(6.8, 9), (67.2, 9), (8, 53), (66, 53)]: dome(h, m, x, y, *c, 2.7, 1.8, 0)
save(forge(h, m, 1.1, .10, seed=71), b, "steel-round.webp", W, H, .5)

# ---- brackets for the corners, each lit from the same side
W = H = 72; x, y = grid(W, H)
for name, fx, fy in (("tl", 0, 0), ("tr", 1, 0), ("bl", 0, 1), ("br", 1, 1)):
    f = lambda px, py: (W - px if fx else px, H - py if fy else py); pl = [f(*q) for q in path("M1.5 7L7 1.5H54L58 4.5L68 9.5L58 14.5L54 17.5H29Q17.5 17.5 17.5 29V54L14.5 58L9.5 68L4.5 58L1.5 54Z")]
    b = mask(pl, W, H); d = ins(b); h = blur(np.minimum(d, 2) * 1.05, .14 * Q); m = mats(x.shape); m[..., 1] = 1
    dome(h, m, x, y, *f(10.4, 10.4), 5, 3, 2)
    for c in ((31, 9.5), (9.5, 31), (50, 9.5), (9.5, 50)): dome(h, m, x, y, *f(*c), 2.9, 1.9, 0)
    save(forge(h, m, 1.5, .13, seed=81 + fx + 2 * fy), b, f"steel-{name}.webp", W, H, .6)

# ---- rivets for the edges and headings
for name, W, H in (("rivet-h", 150, 14), ("rivet-v", 14, 150), ("stud", 16, 16)):
    x, y = grid(W, H); h, m = np.zeros(x.shape), mats(x.shape); m[..., 0] = 1; dome(h, m, x, y, W / 2, H / 2, 4.3 if name != "stud" else 5.6, 2.8, 2 if name == "stud" else 0, False); a = np.hypot(x - W / 2, y - H / 2) < (4.3 if name != "stud" else 5.6); save(forge(h, m, .3, .02, 0, seed=91), a, f"steel-{name}.webp", W, H, .6, (.5, .9), size=2 if name != "stud" else 4)

# ---- the steel itself, and mail for behind the text
Q0, Q = Q, 3; n = 192; x, y = grid(n, n); m = mats(x.shape); m[..., 0] = .72; m[..., 1] = .28; t = forge(np.zeros(x.shape), m, 1.5, .05, .55, seed=101, bright=1.22, mark=11, grainy=.014); Image.fromarray((np.clip(t, 0, 1) * 255).astype("uint8")).save(OUT + "steel.webp", quality=88, method=6); Q = Q0
W, H = 24, 24; x, y = grid(W, H); h = np.zeros(x.shape) - 1
for r in range(-2, 7):  # four-in-one mail: rows lean left and right in turn, each ring over two and under two
    for c in range(-2, 4):
        lean = 1 if r % 2 else -1; cx, cy = c * 12 + (r % 2) * 6, r * 6.; dx, dy = x - cx, y - cy; e = np.abs(np.hypot(dx / 5.3, dy / 4.7) - 1) * 5; q = e < .95; z = .95 * arc(e / .95) + lean * .24 * dx + .05 * dy + .3; k = q & (z > h); h[k] = z[k]
a = h > -1; h[~a] = -.4; m = mats(x.shape); m[..., 0] = 1; c = forge(h, m, .2, .02, 0, seed=111); g = c.mean(2); al = np.where(a, .035 + .105 * np.clip(g, 0, 1) ** 1.3, .0); rgb = np.where(a[..., None], np.array([.80, .86, .95]), 0.)
hole = np.where(a, 0, .07); k = Q // S; dn = lambda z: z.reshape(H * S, k, W * S, k, -1).mean((1, 3)); pa = dn((al + hole)[..., None]); pm = dn(rgb * al[..., None]); Image.fromarray((np.clip(np.dstack([pm / np.maximum(pa, 1e-4), pa]), 0, 1) * 255 + .5).astype("uint8"), "RGBA").save(OUT + "steel-mail.webp", quality=90, alpha_quality=95, method=6)
