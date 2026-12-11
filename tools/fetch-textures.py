#!/usr/bin/env python3
"""Download the CC0 photo ground textures listed in tools/textures.json into
public/textures/ (one seamless JPG per material + textures.json manifest +
CREDITS.md).

    python3 tools/fetch-textures.py [--px 768] [--only grass,dirt]

Sources: Poly Haven (polyhaven.com) and ambientCG (ambientcg.com), both CC0 1.0.
Needs Pillow. The renderer works without these files (it falls back to the
painted textures), so this only needs re-running to change the pack.
"""
import io, json, os, sys, urllib.request, zipfile
from PIL import Image, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "textures")
UA = {"User-Agent": "battle-maps-texture-fetch/1.0 (+https://github.com/runemaster888-hue/battle-maps)"}
SQUARE_M = 1.524  # 5 ft


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()


def polyhaven(asset_id):
    files = json.loads(get(f"https://api.polyhaven.com/files/{asset_id}"))
    diff = files.get("Diffuse") or files.get("diffuse") or files.get("Color")
    res = "2k" if "2k" in diff else "1k"
    return get(diff[res]["jpg"]["url"]), f"https://polyhaven.com/a/{asset_id}"


def ambientcg(asset_id):
    z = zipfile.ZipFile(io.BytesIO(get(f"https://ambientcg.com/get?file={asset_id}_2K-JPG.zip")))
    name = next(n for n in z.namelist() if n.endswith("_Color.jpg"))
    return z.read(name), f"https://ambientcg.com/view?id={asset_id}"


def main():
    args = sys.argv[1:]
    px = int(args[args.index("--px") + 1]) if "--px" in args else 768
    only = set(args[args.index("--only") + 1].split(",")) if "--only" in args else None
    spec = json.load(open(os.path.join(ROOT, "tools", "textures.json")))
    os.makedirs(OUT, exist_ok=True)
    man_path = os.path.join(OUT, "textures.json")
    manifest = json.load(open(man_path)) if os.path.exists(man_path) else {}
    for mat, s in spec.items():
        if mat.startswith("_") or (only and mat not in only):
            continue
        data, page = (polyhaven if s["source"] == "polyhaven" else ambientcg)(s["id"])
        im = Image.open(io.BytesIO(data)).convert("RGB").resize((px, px), Image.LANCZOS)
        b, sat, con = s.get("grade", [1, 1, 1])
        im = ImageEnhance.Brightness(im).enhance(b)
        im = ImageEnhance.Color(im).enhance(sat)
        im = ImageEnhance.Contrast(im).enhance(con)
        im.save(os.path.join(OUT, f"{mat}.jpg"), quality=84, optimize=False, progressive=True)
        cells = round(s["size"] * s.get("scale", 1) / SQUARE_M, 3)
        manifest[mat] = {"file": f"{mat}.jpg", "cells": cells, "mode": s.get("mode", "plain"), **({"slab": s["slab"]} if "slab" in s else {}), "source": s["source"], "id": s["id"], "page": page}
        print(f"{mat:10s} {s['source']:9s} {s['id']:24s} {cells:5.2f} squares")
    manifest = dict(sorted(manifest.items()))
    json.dump(manifest, open(man_path, "w"), indent=1)
    lines = ["# Photo ground textures", "",
             "All textures in this folder are CC0 1.0 (public domain): free to use, change and",
             "share with no attribution required. Credit is given here anyway.", "",
             "| Material | Source | Asset |", "|---|---|---|"]
    for mat, m in manifest.items():
        src = "Poly Haven" if m["source"] == "polyhaven" else "ambientCG"
        lines.append(f"| {mat} | {src} | [{m['id']}]({m['page']}) |")
    open(os.path.join(OUT, "CREDITS.md"), "w").write("\n".join(lines) + "\n")


if __name__ == "__main__":
    main()
