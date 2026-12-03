"""Bakes the 3D terrain assets from Terrarium elevation tiles (zoom 6, Web Mercator).

Outputs (public/terrain/):
  color.jpg   documentary-style colour + baked hillshade (biomes from elevation, latitude, rivers)
  height.png  16-bit height packed in R (high byte) and G (low byte), land only, sea = 0
  masks.png   R = Byzantine, G = Sasanian, B = land   (soft edges)
  meta.json   world-space bounds (same coordinates as the 2D map: d3 Mercator, scale 1200, centre 40E 28N)
"""
import json, math, os, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
TILES = os.path.join(ROOT, "raw", "tiles")
OUT = os.path.join(ROOT, "public", "terrain")
os.makedirs(OUT, exist_ok=True)

Z, X0, X1, Y0, Y1 = 6, 28, 48, 19, 32
W = (X1 - X0 + 1) * 256
H = (Y1 - Y0 + 1) * 256
WORLD = 256 * 2 ** Z

# ---- stitch elevation ----------------------------------------------------------------------------
elev = np.zeros((H, W), np.float32)
for x in range(X0, X1 + 1):
    for y in range(Y0, Y1 + 1):
        a = np.asarray(Image.open(os.path.join(TILES, f"6_{x}_{y}.png")).convert("RGB"), np.float32)
        h = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        elev[(y - Y0) * 256:(y - Y0 + 1) * 256, (x - X0) * 256:(x - X0 + 1) * 256] = h

# ---- pixel <-> d3 world coordinates --------------------------------------------------------------
S = 1200.0
M28 = math.log(math.tan(math.pi / 4 + math.radians(28) / 2))
def world_x(px):  # px: global pixel X at zoom 6
    return S * (2 * math.pi * px / WORLD - math.pi - math.radians(40))
def world_y(py):
    return -S * (math.pi - 2 * math.pi * py / WORLD - M28)
K = S * 2 * math.pi / WORLD  # world px per texture px
wx0, wy0 = world_x(X0 * 256), world_y(Y0 * 256)
wx1, wy1 = world_x((X1 + 1) * 256), world_y((Y1 + 1) * 256)
to_px = lambda p: ((p[0] - wx0) / K, (p[1] - wy0) / K)

geo = json.load(open(os.path.join(ROOT, "raw", "geo3d.json")))

def raster(polys, scale=1, holes=True):
    im = Image.new("L", (W // scale, H // scale), 0)
    d = ImageDraw.Draw(im)
    for poly in polys:
        rings = poly if isinstance(poly[0][0], list) else [poly]
        for i, ring in enumerate(rings):
            pts = [(x / scale, y / scale) for x, y in map(to_px, ring)]
            if len(pts) > 2:
                d.polygon(pts, fill=0 if (i > 0 and holes) else 255)
    return im

land_im = raster(geo["land"])
land = np.asarray(land_im, np.float32) / 255
# outside the vector clip box fall back to elevation (keeps Caspian / Dead Sea correct inside it)
_bx = Image.new("L", (W, H), 0)
ImageDraw.Draw(_bx).rectangle([to_px((-1254, -809)), to_px((1045, 651))], fill=255)
inbox = np.asarray(_bx, np.float32) / 255
land = np.maximum(land, (elev > 0).astype(np.float32) * (1 - inbox))
land_im = Image.fromarray((land * 255).astype(np.uint8))
lat = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * (np.arange(H)[:, None] + Y0 * 256) / WORLD)))) * np.ones((1, W))
lon = ((np.arange(W)[None, :] + X0 * 256) / WORLD * 360 - 180) * np.ones((H, 1))

# ---- humidity field: rivers, coasts, northern lands, highlands -----------------------------------
riv = Image.new("L", (W, H), 0)
d = ImageDraw.Draw(riv)
for r in geo["rivers"]:
    d.line([to_px(p) for p in r], fill=255, width=14)
riv = np.asarray(riv.filter(ImageFilter.GaussianBlur(9)), np.float32) / 255
coast = np.asarray(land_im.filter(ImageFilter.GaussianBlur(40)), np.float32) / 255
coastal = np.clip((1 - coast) * 2.2, 0, 1) * land
def blob(lo, la, rx, ry, a=1.0):
    return a * np.exp(-(((lon - lo) / rx) ** 2 + ((lat - la) / ry) ** 2))
north = np.clip((lat - 33) / 9, 0, 1)
hum = np.maximum.reduce([
    riv * 1.0,
    north * 0.85,
    coastal * np.clip((lat - 29) / 6, 0, 1) * 0.7,
    blob(44.0, 14.5, 2.0, 1.8, 0.6),           # Yemen highlands
    blob(50.5, 37.0, 3.5, 1.0, 0.9),           # south Caspian
    blob(35.9, 34.5, 1.2, 2.5, 0.55),          # Levant / Lebanon
    blob(46.5, 34.5, 2.5, 2.0, 0.35),          # Zagros foothills
    blob(44.9, 32.4, 1.4, 1.1, 0.55),          # Sawad of Iraq
    blob(31.0, 30.8, 0.9, 0.5, 0.8),           # Nile delta
])
hum = np.clip(hum, 0, 1)

# ---- colour ---------------------------------------------------------------------------------------
def hexc(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
sand_light, sand_red, rock, rock_dark, green, snow = map(hexc, ["#D6B37A", "#B9784A", "#8A7660", "#4F4538", "#56693A", "#D9D4C8"])
e = np.clip(elev, 0, None)
# red sand seas (Nefud, Rub' al Khali, Dahna) vs pale gravel plains
dunes = np.clip(blob(41.5, 28.2, 2.2, 1.0) + blob(50.5, 20.0, 5.0, 2.0) + blob(46.5, 24.5, 0.7, 4.0, 0.8), 0, 1)
noise = np.asarray(Image.fromarray((np.random.default_rng(3).random((H // 16, W // 16)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
desert = sand_light * (1 - dunes[..., None] * 0.75) + sand_red * (dunes[..., None] * 0.75)
desert = desert * (0.96 + 0.08 * noise[..., None])
alt = np.clip(e / 2200, 0, 1)[..., None]
col = desert * (1 - alt) + (rock * (1 - alt) + rock_dark * alt) * alt
col = col * (1 - hum[..., None] * 0.85) + green * (hum[..., None] * 0.85) * (0.93 + 0.14 * noise[..., None])
col = col * (1 - np.clip((e - 2600) / 1400, 0, 1)[..., None]) + snow * np.clip((e - 2600) / 1400, 0, 1)[..., None]

# hillshade (sun from west-north-west, low)
ex = 14.0
e_s = e.copy()
for _ in range(3):
    e_s = (np.roll(e_s, 1, 0) + 2 * e_s + np.roll(e_s, -1, 0)) / 4
    e_s = (np.roll(e_s, 1, 1) + 2 * e_s + np.roll(e_s, -1, 1)) / 4
gy, gx = np.gradient(e_s * ex / (K * 4680))  # metres per texture px ~ K * 4.68 km
az, altd = math.radians(300), math.radians(32)
slope = np.arctan(np.hypot(gx, gy))
aspect = np.arctan2(-gx, gy)
shade = np.sin(altd) * np.cos(slope) + np.cos(altd) * np.sin(slope) * np.cos(az - aspect)
shade = np.clip(shade, 0, 1)
shade = 0.82 + 0.55 * (shade - shade[land > 0.5].mean())
col = col * np.clip(shade, 0.25, 1.4)[..., None]

# sea: depth tint
depth = np.clip(-elev / 3500, 0, 1)[..., None]
sea = hexc("#1C3A50") * (1 - depth) + hexc("#0A1622") * depth
shelf = np.clip(1 - (-elev) / 150, 0, 1)[..., None] * 0.18
sea = sea + hexc("#2E6070") * shelf
m = land[..., None]
img = col * m + sea * (1 - m)
# grade: gentle desaturation + warm
lum = img.mean(-1, keepdims=True)
img = lum + (img - lum) * 0.82
img = img * np.array([1.03, 1.0, 0.95])
Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, "color.jpg"), quality=90)

# ---- height (downsampled, land only) --------------------------------------------------------------
DS = 4
hl = (np.where(land > 0.5, np.clip(elev, 2, None), 0)).astype(np.float32)
small = np.asarray(Image.fromarray(hl).resize((W // DS, H // DS), Image.BILINEAR), np.float32)
enc = np.clip(small, 0, 6000) / 6000 * 65535
enc = enc.astype(np.uint16)
rgb = np.stack([(enc >> 8).astype(np.uint8), (enc & 255).astype(np.uint8), np.zeros_like(enc, np.uint8)], -1)
Image.fromarray(rgb).save(os.path.join(OUT, "height.png"))

# ---- empire masks ----------------------------------------------------------------------------------
MS = 4
byz = np.asarray(raster(geo["byz"], MS, False).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
sas = np.asarray(raster(geo["sas"], MS, False).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
lnd = np.asarray(land_im.resize((W // MS, H // MS), Image.BILINEAR), np.float32) / 255
masks = np.stack([byz * lnd, sas * lnd, lnd], -1)
Image.fromarray((masks * 255).astype(np.uint8)).save(os.path.join(OUT, "masks.png"))

json.dump({
    "x0": wx0, "y0": wy0, "x1": wx1, "y1": wy1,
    "heightW": W // DS, "heightH": H // DS, "maxElev": 6000,
    "kmPerWorldPx": 4.68,
}, open(os.path.join(OUT, "meta.json"), "w"))
print("bounds", wx0, wy0, wx1, wy1, "tex", W, H)
