// Photo ground textures: a pack of seamless CC0 photos (public/textures/, from
// Poly Haven and ambientCG, see tools/fetch-textures.py) that getTexture uses in
// place of the painted textures for the materials it covers. Maps can opt out
// with "textures": "painted". Without the pack (offline, missing files) every
// material falls back to its painted texture, so nothing depends on it.
//
// Each environment says how to read the pack: env.loadTexturePack() resolves to
// a Map of material -> { img, cells, mode, slab } (cells = squares the photo
// spans; mode plain | scatter | slabs, see textures.js).

export const PHOTOS = new Map();
let loading = null;

export function loadPhotos(env) {
  if (!env?.loadTexturePack) return Promise.resolve(PHOTOS);
  if (!loading) {
    loading = Promise.resolve()
      .then(() => env.loadTexturePack())
      .then((m) => { for (const [k, v] of m || []) PHOTOS.set(k, v); return PHOTOS; })
      .catch(() => PHOTOS);
  }
  return loading;
}

// Read a pack from a folder URL with textures.json in it (browser: fetch + Image)
export async function loadPackFromUrl(base, loadImage) {
  const man = await (await fetch(new URL("textures.json", base))).json();
  const out = new Map();
  await Promise.all(Object.entries(man).map(async ([mat, e]) => {
    try { out.set(mat, { ...e, img: await loadImage(new URL(e.file, base).href), cells: +e.cells || 2 }); } catch {}
  }));
  return out;
}

export function browserImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

// The textures folder next to the built pages (docs/textures/)
export function browserTexturePack() {
  let base = new URL("./", import.meta.url);
  if (/\/tokens\/$/.test(base.pathname)) base = new URL("../", base);
  return loadPackFromUrl(new URL("textures/", base), browserImage);
}
