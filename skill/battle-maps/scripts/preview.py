#!/usr/bin/env python3
"""Quick schematic preview of a battlemap/1 JSON file using only Pillow.

Use when the full renderer (battlemap.mjs + @napi-rs/canvas) isn't available.
It is for checking layout (rooms, walls, doors, objects, keys), not looks.

    python3 preview.py map.json [out.png] [--ppc 32]
"""
import json, math, sys
from PIL import Image, ImageDraw, ImageFont

COLORS = {
    "grass": "#5a7d36", "dirt": "#7a5d42", "mud": "#4f3d2b", "sand": "#d2b984", "snow": "#e6edf3",
    "gravel": "#7c766c", "ash": "#4c4843", "marsh": "#46553a", "water": "#2d6b7d", "deepwater": "#173d55",
    "ice": "#bfe1ee", "lava": "#d0480c", "cave": "#4a433c", "rock": "#26231f", "cobble": "#7a756d",
    "flagstone": "#8a8377", "stone": "#64605a", "tile": "#b18b64", "marble": "#cfcac2", "wood": "#86593a",
}
DOOR = {"door": "#e0a040", "double": "#e0a040", "gate": "#e0a040", "secret": "#c58cff",
        "archway": "#8fd18f", "window": "#8fd0ff", "portcullis": "#b0b0b0", "bars": "#b0b0b0"}


def shape_poly(el):
    s = el.get("shape") or ("path" if "points" in el and "width" in el else "poly" if "points" in el else
                            "circle" if "r" in el else "ellipse" if "rx" in el else "rect")
    if s == "rect":
        x, y, w, h = el["x"], el["y"], el.get("w", el.get("width", 1)), el.get("h", el.get("height", 1))
        return s, [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
    if s in ("circle", "ellipse"):
        rx = el.get("r", el.get("rx", 1)); ry = el.get("r", el.get("ry", 1))
        return s, [(el["x"] + math.cos(a / 24 * 2 * math.pi) * rx, el["y"] + math.sin(a / 24 * 2 * math.pi) * ry) for a in range(24)]
    return s, [tuple(p) for p in el.get("points", [])]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    ppc = 32
    if "--ppc" in sys.argv:
        ppc = int(sys.argv[sys.argv.index("--ppc") + 1])
        args = [a for a in args if a != str(ppc)]
    if not args:
        print(__doc__); sys.exit(1)
    m = json.load(open(args[0]))
    out = args[1] if len(args) > 1 else args[0].rsplit(".json", 1)[0] + "-schematic.png"
    W, H = int(m.get("width", 24)), int(m.get("height", 18))
    img = Image.new("RGB", (W * ppc, H * ppc), COLORS.get(m.get("base", "grass"), "#555"))
    d = ImageDraw.Draw(img, "RGBA")
    P = lambda p: (p[0] * ppc, p[1] * ppc)
    try:
        font = ImageFont.truetype("DejaVuSans-Bold.ttf", max(10, ppc // 3))
        small = ImageFont.truetype("DejaVuSans.ttf", max(9, ppc // 4))
    except OSError:
        font = small = ImageFont.load_default()

    for t in m.get("terrain", []):
        s, pts = shape_poly(t)
        col = COLORS.get(t.get("material"), "#888")
        if s == "path":
            d.line([P(p) for p in pts], fill=col, width=int(t.get("width", 1) * ppc), joint="curve")
        elif len(pts) >= 3:
            d.polygon([P(p) for p in pts], fill=col)
    for r in m.get("rooms", []):
        s, pts = shape_poly(r)
        if len(pts) >= 3:
            d.polygon([P(p) for p in pts], fill=COLORS.get(r.get("floor", "stone"), "#666"))
    for x in range(W + 1):
        d.line([(x * ppc, 0), (x * ppc, H * ppc)], fill=(0, 0, 0, 50))
    for y in range(H + 1):
        d.line([(0, y * ppc), (W * ppc, y * ppc)], fill=(0, 0, 0, 50))
    for r in m.get("rooms", []):
        if r.get("wall", "stone") in ("none", None, False):
            continue
        s, pts = shape_poly(r)
        if len(pts) >= 3:
            d.line([P(p) for p in pts + [pts[0]]], fill="#1b1916", width=max(3, ppc // 5))
    for w in m.get("walls", []):
        pts = [tuple(p) for p in w.get("points", [])]
        if w.get("closed") and pts:
            pts.append(pts[0])
        see = w.get("material") in ("fence", "iron", "cliff")
        d.line([P(p) for p in pts], fill="#8a6a40" if see else "#1b1916", width=max(2, ppc // (8 if see else 5)))
    for dr in m.get("doors", []):
        a = dr.get("from") or dr.get("at"); b = dr.get("to")
        if a and not b:
            wdt = dr.get("width", 1)
            b = [a[0], a[1] + wdt] if dr.get("dir") in ("v", "vertical") else [a[0] + wdt, a[1]]
        if a and b:
            d.line([P(a), P(b)], fill=DOOR.get(dr.get("type", "door"), "#e0a040"), width=max(4, ppc // 4))
    for o in m.get("objects", []):
        w = o.get("w", o.get("size", 1)); h = o.get("h", o.get("size", 1))
        rot = math.radians(o.get("rotation", 0))
        corners = []
        for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            x, y = dx * w / 2, dy * h / 2
            corners.append(P((o["x"] + x * math.cos(rot) - y * math.sin(rot), o["y"] + x * math.sin(rot) + y * math.cos(rot))))
        d.polygon(corners, fill=(240, 230, 200, 110), outline=(30, 25, 20, 220))
        d.text(P((o["x"], o["y"])), (o.get("asset") or o.get("type", "?"))[:10], fill="#111", font=small, anchor="mm")
    for hz in m.get("hazards", []):
        s, pts = shape_poly(hz)
        if s == "path":
            d.line([P(p) for p in pts], fill=(229, 72, 77, 90), width=int(hz.get("width", 1) * ppc))
        elif len(pts) >= 3:
            d.polygon([P(p) for p in pts], fill=(229, 72, 77, 50), outline=(229, 72, 77, 220))
    for mk in m.get("markers", []):
        r = mk.get("size", 1) * ppc * 0.36
        x, y = P((mk["x"], mk["y"]))
        d.ellipse([x - r, y - r, x + r, y + r], outline="#e5484d", width=3)
        if mk.get("label"):
            d.text((x, y + r + 8), mk["label"], fill="#fff", font=small, anchor="mm", stroke_width=2, stroke_fill="#000")
    for a in m.get("areas", []):
        x, y = P((a["x"], a["y"]))
        r = ppc * 0.34
        d.ellipse([x - r, y - r, x + r, y + r], fill="#1c1a17", outline="#d4a84a", width=2)
        d.text((x, y), str(a.get("key", "?")), fill="#f5e6c4", font=font, anchor="mm")
        if a.get("label"):
            d.text((x, y + r + 8), a["label"], fill="#f5e6c4", font=small, anchor="mm", stroke_width=2, stroke_fill="#000")
    img.save(out)
    print(f"wrote {out} ({img.width}x{img.height})")


if __name__ == "__main__":
    main()
