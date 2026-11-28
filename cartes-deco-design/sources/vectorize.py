"""Vectorise le monogramme DD du site (logo-3d-face.png) en deux tracés : violet (arrière) et noir (avant)."""
import json, numpy as np
from PIL import Image, ImageFilter
import potrace

K = 4
im = Image.open('site/logo-3d-face.png').convert('RGBA')
W, H = im.size
big = im.resize((W * K, H * K), Image.LANCZOS)
a = np.asarray(big, dtype=float)
alpha = a[..., 3]
violet = np.clip((a[..., 2] - a[..., 1]) / 110.0, 0, 1)   # bleu - vert : fort pour le violet, ~0 pour le noir

def mask(m):
    img = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6))
    return np.asarray(img) > 127

mv = mask((alpha > 128) & (violet > 0.36))
mk = mask((alpha > 128) & (violet <= 0.36))

def trace(m):
    bm = potrace.Bitmap(~m)
    pl = bm.trace(turdsize=40, alphamax=1.1, opttolerance=0.4)
    d = []
    for c in pl:
        s = c.start_point
        d.append(f'M{s.x:.1f},{s.y:.1f}')
        for seg in c.segments:
            if seg.is_corner:
                d.append(f'L{seg.c.x:.1f},{seg.c.y:.1f}L{seg.end_point.x:.1f},{seg.end_point.y:.1f}')
            else:
                d.append(f'C{seg.c1.x:.1f},{seg.c1.y:.1f} {seg.c2.x:.1f},{seg.c2.y:.1f} {seg.end_point.x:.1f},{seg.end_point.y:.1f}')
        d.append('Z')
    return ''.join(d)

out = {'w': W * K, 'h': H * K, 'violet': trace(mv), 'black': trace(mk)}
json.dump(out, open('mono_paths.json', 'w'))
print(out['w'], out['h'], len(out['violet']), len(out['black']))

# aperçu
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {out["w"]} {out["h"]}"><rect width="100%" height="100%" fill="#fff"/><path d="{out["violet"]}" fill="#5a2cc4"/><path d="{out["black"]}" fill="#111"/></svg>'
open('mono_preview.svg', 'w').write(svg)
