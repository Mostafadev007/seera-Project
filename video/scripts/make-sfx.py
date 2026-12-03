"""Synthesises the ambient sound bed and sound effects (no external samples needed)."""
import numpy as np, wave, os

SR = 48000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "sfx")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


def save(name, x, stereo=None):
    if stereo is None:
        stereo = np.stack([x, x], axis=1)
    peak = np.max(np.abs(stereo)) or 1
    y = (stereo / peak * 0.89 * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(y.tobytes())


def shaped_noise(n, lo, hi, tilt=0.0):
    spec = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    band = np.exp(-((np.log(f + 1) - np.log((lo * hi) ** 0.5)) ** 2) / (2 * (np.log(hi / lo) / 2.5) ** 2))
    band *= (f + 1) ** tilt
    return np.fft.irfft(spec * band, n)


def fade(x, a=0.5, b=0.5):
    n = len(x)
    e = np.ones(n)
    na, nb = int(a * SR), int(b * SR)
    if na: e[:na] = np.linspace(0, 1, na) ** 2
    if nb: e[-nb:] = np.linspace(1, 0, nb) ** 2
    return x * e


def loopable(x, xf=2.0):
    n = int(xf * SR)
    head, tail = x[:n], x[-n:]
    t = np.linspace(0, 1, n)
    body = x[n:-n].copy() if len(x) > 2 * n else x
    mixed = tail * np.cos(t * np.pi / 2) + head * np.sin(t * np.pi / 2)
    return np.concatenate([body, mixed])


t60 = np.arange(int(62 * SR)) / SR

# ---- wind: two bands with slow gusts, stereo decorrelated --------------------------------------
def wind_layer():
    low = shaped_noise(len(t60), 180, 900, -0.2)
    high = shaped_noise(len(t60), 700, 3200, 0.0)
    g1 = 0.55 + 0.45 * np.sin(2 * np.pi * t60 / 9.3 + rng.random() * 6) * np.sin(2 * np.pi * t60 / 23.0 + 1)
    g2 = 0.5 + 0.5 * np.sin(2 * np.pi * t60 / 6.1 + rng.random() * 6) ** 2
    return low / np.std(low) * g1 + 0.35 * high / np.std(high) * g2 * g1
wl, wr = wind_layer(), wind_layer()
save("wind.wav", None, np.stack([loopable(wl), loopable(wr)], 1))

# ---- drone pad: low fifths with slow beating, a dark cinematic bed ------------------------------
def pad(freqs, dur=62):
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for i, f in enumerate(freqs):
        for d in (-0.6, 0, 0.55):
            ph = rng.random() * 6.28
            out += np.sin(2 * np.pi * (f + d) * t + ph) * (1 / (i + 1.4))
            out += 0.25 * np.sin(2 * np.pi * 2 * (f + d) * t + ph) * (1 / (i + 2))
    amp = 0.75 + 0.25 * np.sin(2 * np.pi * t / 17)
    air = shaped_noise(len(t), 300, 2000) * 0.04 / 1e-9
    air = air / np.std(air) * 0.08
    return out * amp + air
dl = pad([55.0, 82.41, 110.0, 164.8])
dr = pad([55.0, 82.41, 110.0, 164.8])
save("drone.wav", None, np.stack([loopable(dl, 4), loopable(dr, 4)], 1))

# darker, tenser drone for conflict moments
tl = pad([46.25, 69.3, 92.5, 98.0])
tr = pad([46.25, 69.3, 92.5, 98.0])
save("tension.wav", None, np.stack([loopable(tl, 4), loopable(tr, 4)], 1))

# warm, hopeful pad for the dawn moment
hl = pad([65.4, 98.0, 130.8, 196.0, 246.9], 30)
hr = pad([65.4, 98.0, 130.8, 196.0, 246.9], 30)
save("dawn.wav", None, np.stack([fade(hl, 4, 6), fade(hr, 4, 6)], 1))

# ---- fire crackle ------------------------------------------------------------------------------
n = int(20 * SR)
t = np.arange(n) / SR
fire = shaped_noise(n, 300, 1500)
fire = fire / np.std(fire) * 0.18 * (0.7 + 0.3 * np.sin(2 * np.pi * t * 0.4))
for _ in range(420):
    p = rng.integers(0, n - 4000)
    ln = rng.integers(80, 900)
    click = shaped_noise(ln, 1500, 7000) * np.exp(-np.linspace(0, 8, ln))
    fire[p:p + ln] += click / (np.max(np.abs(click)) + 1e-9) * rng.uniform(0.2, 1.0)
save("fire.wav", fade(fire, 1.5, 1.5))

# ---- heavy distant footsteps --------------------------------------------------------------------
n = int(16 * SR)
fs = np.zeros(n)
pos = 0.4
while pos < 15.5:
    i = int(pos * SR)
    ln = int(0.9 * SR)
    tt = np.arange(ln) / SR
    f0 = 48 + rng.uniform(-4, 4)
    thump = np.sin(2 * np.pi * (f0 * tt + 18 * (1 - np.exp(-tt * 12)) / 12)) * np.exp(-tt * 6.5)
    dust = shaped_noise(ln, 120, 600) * np.exp(-tt * 9)
    thump = thump + 0.25 * dust / (np.std(dust) + 1e-9) * 0.3
    fs[i:i + ln] += thump[: n - i] * rng.uniform(0.75, 1.0)
    pos += rng.uniform(1.05, 1.35)
save("footsteps.wav", fade(fs, 0.1, 1.0))

# ---- low impact / boom -------------------------------------------------------------------------
ln = int(4 * SR)
tt = np.arange(ln) / SR
boom = np.sin(2 * np.pi * (38 * tt + 30 * (1 - np.exp(-tt * 4)) / 4)) * np.exp(-tt * 1.6)
boom += 0.3 * shaped_noise(ln, 80, 400) / 1 * np.exp(-tt * 3) / 30
save("boom.wav", boom)

# ---- shimmer (gold line drawing) ---------------------------------------------------------------
ln = int(3.5 * SR)
tt = np.arange(ln) / SR
sh = np.zeros(ln)
for k, f in enumerate([1568, 2093, 2637, 3136, 3951]):
    start = k * 0.08
    env = np.clip((tt - start) / 0.05, 0, 1) * np.exp(-np.clip(tt - start, 0, None) * 1.8)
    sh += np.sin(2 * np.pi * f * tt) * env * 0.5 + np.sin(2 * np.pi * f * 1.003 * tt) * env * 0.3
save("shimmer.wav", fade(sh, 0.01, 0.6))

# ---- soft riser (scene transitions) -------------------------------------------------------------
ln = int(2.5 * SR)
tt = np.arange(ln) / SR
rs = shaped_noise(ln, 400, 4000)
rs = rs / np.std(rs) * (tt / tt[-1]) ** 2.2
save("riser.wav", fade(rs, 0.05, 0.08))

# ---- tick (counter) -----------------------------------------------------------------------------
ln = int(0.08 * SR)
tt = np.arange(ln) / SR
tick = np.sin(2 * np.pi * 2200 * tt) * np.exp(-tt * 90) + 0.4 * shaped_noise(ln, 2000, 8000) * np.exp(-tt * 120) / 3
save("tick.wav", tick)
print("ok")
