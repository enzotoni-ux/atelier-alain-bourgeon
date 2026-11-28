import numpy as np
from PIL import Image, ImageFilter

rng = np.random.default_rng(7)

def noise(w, h, scale, seed):
    r = np.random.default_rng(seed)
    g = r.random((h // scale + 3, w // scale + 3))
    im = Image.fromarray((g * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
    return np.asarray(im, dtype=float) / 255

def fbm(w, h, seed):
    out = np.zeros((h, w))
    amp, tot = 1.0, 0
    for i, sc in enumerate([420, 210, 105, 40]):
        out += amp * noise(w, h, sc, seed + i)
        tot += amp
        amp *= 0.55
    return out / tot

def marble(w, h, dark, veins, seed, name, vein_col2=None):
    n = fbm(w, h, seed)
    n2 = fbm(w, h, seed + 50)
    x = np.linspace(0, 1, w)[None, :]
    y = np.linspace(0, 1, h)[:, None]
    t = np.sin((x * 1.1 + y * 0.8 + (n-0.5) * 1.5) * np.pi * 2)
    v = np.exp(-(t ** 2) * 220)            # thin main veins
    t2 = np.sin((x * 1.7 - y * 1.2 + (n2-0.5) * 2.2) * np.pi * 2)
    v2 = np.exp(-(t2 ** 2) * 700) * 0.8    # finer veins
    cloud = (n - 0.5) * 0.18
    base = np.array(dark, float)[None, None, :] * (1 + cloud[..., None])
    vc = np.array(veins, float)[None, None, :]
    vc2 = np.array(vein_col2 or veins, float)[None, None, :]
    img = base * (1 - v[..., None]) + vc * v[..., None]
    img = img * (1 - v2[..., None]) + vc2 * v2[..., None]
    img = np.clip(img, 0, 255).astype('uint8')
    im = Image.fromarray(img).filter(ImageFilter.GaussianBlur(0.6))
    im.save(name, quality=90)

marble(1700, 1100, (14, 14, 18), (235, 235, 240), 3, 'marble_black.jpg', (130, 90, 220))
marble(1700, 1100, (246, 246, 249), (150, 150, 165), 11, 'marble_white.jpg', (176, 150, 225))
marble(1700, 1100, (36, 12, 92), (190, 160, 255), 21, 'marble_violet.jpg', (240, 235, 255))
print('ok')
