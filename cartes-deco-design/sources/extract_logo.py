"""Détoure le logo 3D brillant d'une capture Google (fond bleu) et reconstitue la zone cachée par le bouton « Modifier le logo »."""
import numpy as np, cv2, json
from PIL import Image
from scipy import ndimage as ndi

SRC = '/root/.claude/uploads/7b93456c-f368-5428-b645-6725577b532d/d31bd9a1-image.jpg'
im = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
H, W, _ = im.shape

# zone de travail : carte bleue
X0, X1, Y0, Y1 = 60, 1020, 560, 1440
crop = im[Y0:Y1, X0:X1].copy()
h, w, _ = crop.shape

# fond : dégradé vertical, mesuré dans les marges gauche/droite de la carte
left = im[Y0:Y1, 40:90].reshape(h, -1, 3)
right = im[Y0:Y1, 990:1040].reshape(h, -1, 3)
bg = np.median(np.concatenate([left, right], axis=1), axis=1)          # (h,3)
bgmap = np.repeat(bg[:, None, :], w, axis=1)

r, g, b = crop[..., 0], crop[..., 1], crop[..., 2]
bgr, bgg, bgb = bgmap[..., 0], bgmap[..., 1], bgmap[..., 2]
blue_bg = bgb - np.maximum(bgr, bgg)
blueness = b - np.maximum(r, g)

# distance au fond (dégradé local) -> alpha
d = np.sqrt(((crop - bgmap) ** 2).sum(axis=2))
d = cv2.GaussianBlur(d, (0, 0), 0.7)
alpha = np.clip((d - 22) / 30.0, 0, 1)

# zone du bouton « Modifier le logo » (coordonnées de la capture)
BX0, BY0, BX1, BY1 = 40, 1262, 530, 1410
box = np.zeros((h, w), bool)
box[max(BY0 - Y0, 0):BY1 - Y0, max(BX0 - X0, 0):BX1 - X0] = True

hard = (alpha > 0.5) & ~box
n, lab, st, _ = cv2.connectedComponentsWithStats(hard.astype(np.uint8), 8)
keep = np.zeros_like(hard)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 4000:
        keep |= lab == i
hard = keep
# ne comble que les petits trous (reflets) ; garde les vrais creux des lettres
holes = ndi.binary_fill_holes(hard) & ~hard
nh, lh, sth, _ = cv2.connectedComponentsWithStats(holes.astype(np.uint8), 8)
for i in range(1, nh):
    if sth[i, cv2.CC_STAT_AREA] < 600:
        hard |= lh == i
hard = ndi.binary_opening(hard, structure=np.ones((3, 3)), iterations=2)
hard = ndi.binary_closing(hard, structure=np.ones((3, 3)), iterations=1) & ~box

inner = ndi.binary_erosion(hard, iterations=2)
dil = ndi.binary_dilation(hard, iterations=2)
alpha_f = np.zeros((h, w), np.float32)
alpha_f[inner] = 1
band = dil & ~inner
alpha_f[band] = np.clip(alpha[band] * 1.0, 0, 1)
alpha_f = cv2.GaussianBlur(alpha_f, (0, 0), 0.6)
alpha_f[box] = 0

# couleurs : bords décontaminés
valid = inner & ~box
idx = ndi.distance_transform_edt(~valid, return_distances=False, return_indices=True)
col = np.where(valid[..., None], crop, crop[idx[0], idx[1]])

# ───── reconstitution du bas du D noir (caché par le bouton) par symétrie haut/bas ─────
rr, gg, bb_ = crop[..., 0], crop[..., 1], crop[..., 2]
violet_px = ((bb_ - gg) > 35) & (bb_ > 70)
blk = ~violet_px
black_vis = hard & blk & ~box
ys_b, xs_b = np.where(black_vis)
top_y = ys_b.min()
box_top = max(BY0 - Y0, 0)
box_right = BX1 - X0
# partie droite du D (hors bouton) : sert à trouver l'axe de symétrie
right_part = np.zeros((h, w), bool); right_part[:, box_right + 4:] = True
best = None
for c2 in range(2 * (top_y + 200), 2 * (top_y + 330)):      # c2 = 2*c (demi-pas)
    src = np.round(c2 / 2.0 * 2 - np.arange(h)).astype(int) if False else (c2 - np.arange(h))
    ok = (src >= 0) & (src < h)
    mir = np.zeros((h, w), bool)
    mir[ok] = black_vis[src[ok]]
    region = right_part & (np.arange(h)[:, None] > box_top)
    inter = (mir & black_vis & region).sum()
    uni = ((mir | black_vis) & region).sum()
    sc = inter / max(uni, 1)
    if best is None or sc > best[0]:
        best = (sc, c2)
print('symetrie IoU', round(best[0], 3), 'axe y(crop)', best[1] / 2)
c2 = best[1]
src = c2 - np.arange(h)
ok = (src >= 0) & (src < h)
mir_a = np.zeros((h, w), np.float32); mir_c = np.zeros_like(crop); mir_k = np.zeros((h, w), bool)
mir_a[ok] = alpha_f[src[ok]]; mir_c[ok] = col[src[ok]]; mir_k[ok] = black_vis[src[ok]]
fill = box & mir_k & (alpha_f < 0.5)
fill = ndi.binary_closing(fill, structure=np.ones((3, 3)), iterations=1) & box
col[fill] = mir_c[fill]
# la tige : on prolonge la couleur réelle juste au-dessus du bouton (raccord sans couture)
ref_y = box_top - 4
stem_cols = np.where((alpha_f[ref_y] > 0.95) & blk[ref_y])[0]
yy_f, xx_f = np.where(fill)
for y_, x_ in zip(yy_f, xx_f):
    if y_ < box_top + 40 and x_ in set(stem_cols.tolist()):
        col[y_, x_] = col[ref_y, x_]
alpha_f[fill] = np.maximum(alpha_f[fill], np.clip(mir_a[fill], 0, 1))
# raccord : léger flou sur la couture
seam = np.zeros((h, w), bool); seam[box_top - 3:box_top + 4, :] = True
al_b = cv2.GaussianBlur(alpha_f, (0, 0), 1.0)
alpha_f = np.where(seam & (fill | hard), np.maximum(alpha_f, al_b), alpha_f)

# nettoie les petites pointes autour de la zone reconstituée
rows = slice(max(box_top - 10, 0), h)
m = alpha_f[rows] > 0.5
mo = ndi.binary_opening(m, structure=np.ones((3, 3)), iterations=2)
keep_m = ndi.binary_dilation(mo, iterations=1)
alpha_f[rows] = np.where(keep_m, alpha_f[rows], 0)

out = np.dstack([np.clip(col, 0, 255), alpha_f * 255]).astype(np.uint8)
img = Image.fromarray(out, 'RGBA')
bb = img.getbbox()
img = img.crop(bb)
img.save('logo3d.png')
print('logo3d.png', img.size)

# contrôle : sur fond clair, sur fond noir, avec zone reconstituée repérée
chk = Image.new('RGB', (img.width * 2 + 30, img.height + 20), (255, 255, 255))
bgw = Image.new('RGB', img.size, (255, 255, 255)); bgw.paste(img, (0, 0), img)
bgk = Image.new('RGB', img.size, (20, 14, 40)); bgk.paste(img, (0, 0), img)
chk.paste(bgw, (10, 10)); chk.paste(bgk, (img.width + 20, 10))
chk.save('logo3d_check.jpg', quality=90)
