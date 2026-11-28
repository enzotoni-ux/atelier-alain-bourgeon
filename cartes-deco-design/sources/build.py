#!/usr/bin/env python3
"""Génère 10 modèles de carte de visite (recto/verso) Déco Design.
Modifier CONFIG puis relancer : python3 build.py && node render.js
"""
import json, os, segno

# ───────────── À REMPLACER ─────────────
CONFIG = {
    "nom": "Abdelwahab Abdelmalek",
    "fonction": "Gérant",
    "adresse1": "2 Rue du Grand Verger",
    "adresse2": "35740 Pacé",
    "tel": "06 14 89 65 68",
    "mail": "deco.design35@yahoo.fr",
    "site_affiche": "deco-design-rosy.vercel.app",
    "site_url": "https://deco-design-rosy.vercel.app",   # cible du QR code
}
# ───────────────────────────────────────

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)
ICONS = json.load(open(os.path.join(HERE, "icons.json")))
C = CONFIG

V = "#4b1fb0"


def qr(dark=V, light=None, size=200):
    q = segno.make(C["site_url"], error="h", micro=False)
    svg = q.svg_inline(dark=dark, light=light, scale=1, border=0, omitsize=True)
    return f'<div class="qr" style="width:{size}px;height:{size}px">{svg}</div>'


def brand(path, color="currentColor"):
    return f'<svg viewBox="0 0 24 24" fill="{color}"><path d="{path}"/></svg>'


ST = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'
I_PIN = f'<svg viewBox="0 0 24 24" {ST}><path d="M12 21s-7-6.2-7-11.2A7 7 0 0 1 19 9.8C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.6"/></svg>'
I_TEL = f'<svg viewBox="0 0 24 24" {ST}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>'
I_MAIL = f'<svg viewBox="0 0 24 24" {ST}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
I_WEB = f'<svg viewBox="0 0 24 24" {ST}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>'


_MP = json.load(open(os.path.join(HERE, "mono_paths.json")))
_mid = [0]


def mono_vector(fs, mode="light", thick=False):
    """Monogramme officiel du site (logo-3d-face.png, vectorisé) + extrusion 3D.
    thick=True : lettres épaissies (contour), extrusion plus profonde, tons plus foncés."""
    _mid[0] += 1
    u = f"m{_mid[0]}"
    W, H = _MP["w"], _MP["h"]
    pad = 56 + (60 if thick else 0)
    n, step = (26, 3.4) if thick else (16, 3.2)
    sw = 17  # épaississement des lettres (unités du tracé 1024)
    if mode == "dark":
        bx, fx = "#1d0a52", "#6e6a92"
        gv = ("#b79bff", "#7c4ae6", "#5a2cc4", "#9a72ff")
        gk = ("#4a4a56", "#17171d", "#050507", "#2c2c36")
    else:
        bx, fx = "#1d0a52", "#3b3b44"
        gv = ("#9568ff", "#5a2cc4", "#3a1590", "#6d3fe0")
        gk = ("#5a5a64", "#16161a", "#050506", "#3a3a44")
    if thick:
        bx = "#0e0430"
        gv = ("#7a4ae0", "#4a1fb0", "#260c6c", "#4b25a8") if mode == "dark" else ("#7c4ae0", "#3f17a0", "#1f0a5c", "#3c1d94")
        gk = ("#24242c", "#08080b", "#000000", "#101015")
        fx = "#4a4670" if mode == "dark" else "#121217"

    def grad(id_, c):
        return (f'<linearGradient id="{u}{id_}" x1="0" y1="0" x2="1" y2="1">'
                f'<stop offset="0" stop-color="{c[0]}"/><stop offset=".38" stop-color="{c[1]}"/>'
                f'<stop offset=".72" stop-color="{c[2]}"/><stop offset="1" stop-color="{c[3]}"/></linearGradient>')

    def sk(col):
        return f' stroke="{col}" stroke-width="{sw}" stroke-linejoin="round"' if thick else ""

    def ext(pid, col):
        return "".join(f'<use href="#{u}{pid}" x="{i*step:.1f}" y="{i*step:.1f}" fill="{col}"{sk(col)}/>' for i in range(n, 0, -1))

    if mode == "dark":
        rim = (f'<use href="#{u}k" fill="#cdbfff" fill-opacity=".7" stroke="#cdbfff" stroke-opacity=".7" stroke-width="{sw+7 if thick else 3.5}" stroke-linejoin="round"/>')
    else:
        rim = ""
    h = fs * 1.3 * ((H + pad) / (H + 56))
    w = h * (W + pad) / (H + pad)
    return (f'<div class="mono {mode}" style="font-size:{fs}px"><svg width="{w:.1f}" height="{h:.1f}" viewBox="{-(pad-56)/2:.0f} {-(pad-56)/2:.0f} {W+pad} {H+pad}" overflow="visible">'
            f'<defs><path id="{u}v" d="{_MP["violet"]}"/><path id="{u}k" d="{_MP["black"]}"/>{grad("gv", gv)}{grad("gk", gk)}</defs>'
            f'{ext("v", bx)}<use href="#{u}v" fill="url(#{u}gv)"{sk(f"url(#{u}gv)")}/>'
            f'{ext("k", fx)}{rim}<use href="#{u}k" fill="url(#{u}gk)"{sk(f"url(#{u}gk)")}/></svg></div>')


def mono(fs, mode="light", thick=False):
    """Logo 3D officiel (capture de la fiche Google, détouré : extract_logo.py)."""
    h = fs * 1.3 * (1.13 if thick else 1.0)
    w = h * 760 / 745
    return (f'<div class="mono {mode}" style="font-size:{fs}px;width:{w:.1f}px;height:{h:.1f}px">'
            f'<img src="../logo3d.png" alt="" style="width:100%;height:100%;display:block"></div>')


def wordmark(sz, mode="light", sarl=True, tag=True):
    return f'''<div class="wm {mode}" style="font-size:{sz}px">
  {'<div class="sarl"><i></i><span>SARL</span><i></i></div>' if sarl else ''}
  <div class="name"><b>DÉCO</b> <span>DESIGN</span></div>
  {'<div class="tag">RÉNOVATION D’INTÉRIEUR</div>' if tag else ''}
</div>'''


def logo(fs, mode="light", gap=0, wm=None):
    wm = wm or fs * 0.2
    return f'<div class="logo" style="gap:{gap+28}px">{mono(fs, mode)}{wordmark(wm, mode)}</div>'


def contacts(sz=19, mode="light", names=True):
    rows = [(I_PIN, f'{C["adresse1"]}<br>{C["adresse2"]}'), (I_TEL, C["tel"]), (I_MAIL, C["mail"])]
    h = ""
    if names:
        h += f'<div class="who"><b>{C["nom"]}</b><span>{C["fonction"]}</span></div>'
    h += "".join(f'<div class="row"><i>{ic}</i><span>{tx}</span></div>' for ic, tx in rows)
    return f'<div class="ct {mode}" style="font-size:{sz}px">{h}</div>'


def socials(sz=34, mode="light"):
    return ""


BASE_CSS = """
@font-face{font-family:'Playfair Display';src:url('../fonts/PlayfairDisplay.ttf');font-weight:400 900}
@font-face{font-family:'Cinzel';src:url('../fonts/Cinzel.ttf');font-weight:400 900}
@font-face{font-family:'Cormorant Garamond';src:url('../fonts/CormorantGaramond.ttf');font-weight:300 700}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#888}
.card{position:relative;overflow:hidden;width:850px;height:550px;font-family:'Cormorant Garamond',serif;color:#111;font-weight:600}
.card.portrait{width:550px;height:850px}
.layer{position:absolute;inset:0}
.logo{display:flex;flex-direction:column;align-items:center}
/* 3D monogram */
.mono{position:relative;line-height:0;filter:drop-shadow(.03em .05em .04em rgba(0,0,0,.35))}.mono svg{display:block}
.mono.dark img{filter:drop-shadow(0 0 1.1px #d9ceff) drop-shadow(0 0 1.1px #d9ceff) drop-shadow(0 0 .6px #ffffff)}
.mono .d{position:absolute;display:block;line-height:1;font-weight:400;white-space:nowrap}
.mono .back{left:0;top:0}
.mono .front{left:.40em;top:.12em}
.mono .ext{position:relative;display:block}
.mono .face{position:absolute;left:0;top:0;display:block;color:transparent;-webkit-background-clip:text;background-clip:text}
.mono.light{--bx:#1d0a52;--fx:#3b3b44}
.mono.light .back .ext{color:#1d0a52}
.mono.light .front .ext{color:#3b3b44}
.mono.light .back .face{background-image:linear-gradient(115deg,#9568ff 0%,#5a2cc4 38%,#3a1590 70%,#6d3fe0 100%)}
.mono.light .front .face{background-image:linear-gradient(115deg,#5a5a64 0%,#16161a 35%,#050506 70%,#3a3a44 100%)}
.mono.dark{--bx:#1d0a52;--fx:#60607a}
.mono.dark .back .ext{color:#1d0a52}
.mono.dark .front .ext{color:#60607a}
.mono.dark .back .face{background-image:linear-gradient(115deg,#b79bff 0%,#7c4ae6 40%,#5a2cc4 75%,#9a72ff 100%)}
.mono.dark .front .face{background-image:linear-gradient(115deg,#ffffff 0%,#dcdce8 40%,#a9a9bd 75%,#f0f0f8 100%)}
/* wordmark */
.wm{display:flex;flex-direction:column;align-items:center;text-align:center;line-height:1}
.wm .sarl{display:flex;align-items:center;gap:.7em;font-size:.38em;letter-spacing:.35em;font-weight:700;margin:.2em 0 .5em}
.wm .sarl i{display:block;width:5.5em;height:1px}
.wm .name{font-family:'Cormorant Garamond',serif;font-weight:700;letter-spacing:.1em;white-space:nowrap;font-size:1.1em}
.wm .tag{font-size:.4em;letter-spacing:.28em;font-weight:700;margin-top:.9em;white-space:nowrap}
.wm.light{color:#101014}.wm.light .name span,.wm.light .tag{color:#4b1fb0}.wm.light .sarl i{background:#4b1fb0}
.wm.violet{color:#fff}.wm.violet .name span{color:#e2d7ff}.wm.violet .tag{color:#d9ccff}.wm.violet .sarl i{background:#d9ccff}
.wm.dark{color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.7)}.wm.dark .name span,.wm.dark .tag{color:#a98aff}.wm.dark .sarl i{background:#a98aff}
/* contacts */
.ct{display:flex;flex-direction:column;gap:.62em;line-height:1.25;font-variant-numeric:lining-nums;font-feature-settings:'lnum' 1}
.ct .who{display:flex;flex-direction:column;margin-bottom:.35em}
.ct .who b{font-family:'Cormorant Garamond',serif;font-size:1.5em;letter-spacing:.05em;font-weight:700}
.ct .who span{font-size:.72em;letter-spacing:.22em;text-transform:uppercase;margin-top:.25em}
.ct .row{display:flex;align-items:center;gap:.8em;font-weight:600;font-size:1.16em}
.ct .row i{display:grid;place-items:center;flex:none;width:1.9em;height:1.9em;border-radius:50%}
.ct .row i svg{width:1.05em;height:1.05em}
.ct .row small{font-size:.82em;font-weight:600;opacity:.75;letter-spacing:.02em}
.ct.light{color:#14141a}.ct.light .who b{color:#14141a}.ct.light .who span{color:#4b1fb0}.ct.light .row i{background:#4b1fb0;color:#fff}
.ct.dark{color:#f2f0fa}.ct.dark .who span{color:#a98aff}.ct.dark .row i{background:#a98aff;color:#17093f}
.ct.violet{color:#fff}.ct.violet .who span{color:#d9ccff}.ct.violet .row i{background:#fff;color:#4b1fb0}
/* whatsapp à côté du numéro */
.ct .wa{display:inline-block;width:1.05em;height:1.05em;margin-left:.55em;vertical-align:-.12em}
.ct .wa svg{display:block;width:100%;height:100%}
.ct.light .wa{color:#4b1fb0}.ct.dark .wa{color:#a98aff}.ct.violet .wa{color:#fff}
/* socials */
.soc{display:flex;gap:calc(var(--s)*.35)}
.soc i{display:grid;place-items:center;width:var(--s);height:var(--s);border-radius:50%}
.soc i svg{width:56%;height:56%}
.soc.light i{background:#4b1fb0;color:#fff}
.soc.dark i{background:#a98aff;color:#17093f}
.soc.violet i{background:#fff;color:#4b1fb0}
/* qr */
.qr svg{display:block;width:100%;height:100%}
.plate{background:#fff;border-radius:14px;padding:14px;display:grid;place-items:center;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.cap{text-shadow:0 1px 6px rgba(0,0,0,.6);font-size:.74em;letter-spacing:.14em;white-space:nowrap;text-transform:uppercase;font-weight:700;text-align:center}
.abs{position:absolute}
.acc{margin-top:12px;font-style:italic;font-weight:700;font-size:21px;line-height:1.12;text-align:center;text-wrap:balance;padding:7px 8px 3px;border-radius:9px 9px 0 0;text-shadow:none}
.acc{border-radius:9px;padding:7px 8px 5px}
.wab{margin-top:12px;width:46px;height:46px;border-radius:50%;display:grid;place-items:center}
.wab svg{width:56%;height:56%;display:block}
.wab.light{background:#4b1fb0;color:#fff}.wab.dark{background:#a98aff;color:#17093f}
"""

MARBLE = {"b": "../marble_black.jpg", "w": "../marble_white.jpg", "v": "../marble_violet.jpg"}


def page(body, css="", portrait=False):
    cls = "card portrait" if portrait else "card"
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{BASE_CSS}{css}</style></head><body><div class="{cls}" id="card">{body}</div></body></html>'


ACCROCHE = "L’art de transformer, la maîtrise du détail."


def qrblock(size=170, caption=None, mode="light"):
    col = {"light": "#14141a", "dark": "#fff"}[mode]
    sub = {"light": V, "dark": "#d9ccff"}[mode]
    w = size + 28
    pill = {"light": "rgba(255,255,255,.82)", "dark": "rgba(12,8,24,.62)"}[mode]
    return (f'<div class="plate" style="width:{w}px;height:{w}px">{qr(V, None, size)}</div>'
            f'<div class="acc" style="color:{col};width:{w}px;background:{pill}">{ACCROCHE}</div>'
            f'<div class="wab {mode}">{brand(ICONS["wa"])}</div>')


models = {}

# ── 01 Classique blanc (reprend la bannière) ─────────────────────────────
css = f"""
.band{{position:absolute;left:0;top:0;bottom:0;width:150px;background:url({MARBLE['b']}) center/cover;clip-path:polygon(0 0,70% 0,100% 50%,70% 100%,0 100%)}}
.bandline{{position:absolute;left:0;top:0;bottom:0;width:150px;background:{V};clip-path:polygon(0 0,70% 0,100% 50%,70% 100%,0 100%,0 97%,66% 97%,94% 50%,66% 3%,0 3%)}}
.lines{{position:absolute;right:-20px;top:-10px;width:170px;height:200px;background:repeating-linear-gradient(115deg,transparent 0 14px,{V} 14px 16px);opacity:.85;clip-path:polygon(40% 0,100% 0,100% 100%)}}
.bottom{{position:absolute;left:0;right:0;bottom:0;height:7px;background:{V}}}
"""
rec = f'<div class="layer" style="background:#fff"></div><div class="band"></div><div class="bandline"></div><div class="lines"></div><div class="bottom"></div><div class="layer" style="display:flex;align-items:center;justify-content:center;padding-left:90px">{logo(230,"light",8)}</div>'
ver = f'''<div class="layer" style="background:#fff"></div><div class="band" style="width:90px"></div><div class="bandline" style="width:90px"></div><div class="bottom"></div>
<div class="abs" style="left:130px;top:0;bottom:0;display:flex;align-items:center">{contacts(19)}</div>
<div class="abs" style="right:50px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center">{qrblock(170)}</div>'''
models[1] = ("Classique blanc", page(rec, css), page(ver, css))

# ── 02 Nuit marbre ────────────────────────────────────────────────────────
css = f"""
.mb{{background:url({MARBLE['b']}) center/cover}}
.mw{{background:url({MARBLE['w']}) center/cover}}
.glow{{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(110,60,230,.35),transparent 60%)}}
.frame{{position:absolute;inset:22px;border:2px solid #7c4ae6;box-shadow:0 0 14px #7c4ae6aa, inset 0 0 14px #7c4ae655}}
"""
rec = f'<div class="layer mb"></div><div class="glow"></div><div class="layer" style="background:radial-gradient(ellipse at 50% 62%,rgba(5,5,10,.9),rgba(5,5,10,.5) 55%,transparent 78%)"></div><div class="frame"></div><div class="layer" style="display:flex;align-items:center;justify-content:center">{logo(235,"dark",6)}</div>'
ver = f'''<div class="layer mw"></div><div class="layer" style="background:linear-gradient(90deg,rgba(255,255,255,.95) 0%,rgba(255,255,255,.9) 58%,rgba(255,255,255,0) 82%)"></div><div class="abs" style="left:0;top:0;bottom:0;width:12px;background:{V}"></div>
<div class="abs" style="left:60px;top:0;bottom:0;display:flex;align-items:center">{contacts(19)}</div>
<div class="abs" style="right:55px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center">{qrblock(170)}</div>'''
models[2] = ("Nuit marbre", page(rec, css), page(ver, css))

# ── 03 Violet intense ────────────────────────────────────────────────────
css = f"""
.vg{{background:linear-gradient(135deg,#6a3fe0 0%,#3b1a96 50%,#1c0a52 100%)}}
.vm{{background:url({MARBLE['v']}) center/cover;opacity:.55;mix-blend-mode:screen}}
.sheen{{position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,.14),transparent 40%)}}
"""
rec = f'<div class="layer vg"></div><div class="layer vm"></div><div class="sheen"></div><div class="layer" style="display:flex;align-items:center;justify-content:center"><div class="logo" style="gap:6px">{mono(235,"dark")}{wordmark(47,"violet")}</div></div>'
ver = f'''<div class="layer" style="background:#fff"></div><div class="abs" style="left:0;right:0;top:0;height:14px;background:linear-gradient(90deg,#6a3fe0,#1c0a52)"></div>
<div class="abs" style="left:60px;top:0;bottom:0;display:flex;align-items:center">{contacts(19)}</div>
<div class="abs" style="right:55px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center">{qrblock(170)}</div>'''
models[3] = ("Violet intense", page(rec, css), page(ver, css))

# ── 04 Diagonale blanc / noir ────────────────────────────────────────────
css = f"""
.diag{{background:url({MARBLE['b']}) center/cover;clip-path:polygon(72% 0,100% 0,100% 100%,52% 100%)}}
.dline{{background:{V};clip-path:polygon(71.2% 0,72% 0,52.8% 100%,52% 100%);}}
.dline2{{background:{V};clip-path:polygon(73.5% 0,74% 0,54.5% 100%,54% 100%);opacity:.6}}
"""
rec = f'<div class="layer" style="background:#fff"></div><div class="layer diag"></div><div class="layer dline"></div><div class="layer dline2"></div><div class="abs" style="left:50px;top:0;bottom:0;display:flex;align-items:center">{logo(210,"light",4,wm=42)}</div><div class="abs" style="right:36px;top:50%;transform:translateY(-50%)">{mono(125,"dark")}</div>'
ver = f'''<div class="layer" style="background:url({MARBLE['b']}) center/cover"></div><div class="layer" style="background:#fff;clip-path:polygon(0 0,62% 0,42% 100%,0 100%)"></div><div class="layer" style="background:{V};clip-path:polygon(62% 0,63% 0,43% 100%,42% 100%)"></div>
<div class="abs" style="left:50px;top:0;bottom:0;display:flex;align-items:center">{contacts(18.5)}</div>
<div class="abs" style="right:48px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center">{qrblock(170,mode="dark")}</div>'''
models[4] = ("Diagonale", page(rec, css), page(ver, css))

# ── 05 Monogramme géant ──────────────────────────────────────────────────
css = f"""
.giant{{position:absolute;right:-90px;top:-70px;opacity:.12;transform:scale(1.0)}}
"""
rec = f'<div class="layer" style="background:#fff"></div><div class="giant">{mono(560,"light")}</div><div class="abs" style="left:60px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:flex-start">{mono(170,"light")}<div style="margin-top:20px;text-align:left"><div class="wm light" style="font-size:44px;align-items:flex-start;text-align:left"><div class="name"><b>DÉCO</b> <span>DESIGN</span></div><div class="tag" style="margin-top:10px">RÉNOVATION D’INTÉRIEUR</div></div></div></div><div class="abs" style="left:0;right:0;bottom:0;height:8px;background:{V}"></div>'
ver = f'''<div class="layer" style="background:#0c0c10"></div><div class="abs" style="left:0;top:0;width:8px;bottom:0;background:#7c4ae6"></div>
<div class="abs" style="left:60px;top:0;bottom:0;display:flex;align-items:center">{contacts(19,"dark")}</div>
<div class="abs" style="right:50px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center">{qrblock(170,mode="dark")}</div>'''
models[5] = ("Monogramme géant", page(rec, css), page(ver, css))

# ── 06 Lignes fines ─────────────────────────────────────────────────────
css = f"""
.ln1{{position:absolute;right:0;top:0;width:260px;height:260px;background:repeating-linear-gradient(115deg,transparent 0 16px,{V} 16px 18px);clip-path:polygon(35% 0,100% 0,100% 80%);opacity:.9}}
.ln2{{position:absolute;left:0;bottom:0;width:260px;height:260px;background:repeating-linear-gradient(115deg,transparent 0 16px,{V} 16px 18px);clip-path:polygon(0 20%,65% 100%,0 100%);opacity:.9}}
"""
rec = f'<div class="layer" style="background:#fff"></div><div class="ln1"></div><div class="ln2"></div><div class="layer" style="display:flex;align-items:center;justify-content:center">{logo(235,"light",6)}</div>'
ver = f'''<div class="layer" style="background:#fff"></div><div class="ln1"></div><div class="ln2"></div>
<div class="abs" style="left:70px;top:60px;display:flex;flex-direction:column;align-items:center">{qrblock(180)}</div>
<div class="abs" style="left:350px;top:0;bottom:0;display:flex;align-items:center">{contacts(19)}</div>
<div class="abs" style="left:350px;bottom:52px">{socials(38)}</div>'''
models[6] = ("Lignes fines", page(rec, css), page(ver, css))

# ── 07 Noir & néon violet ───────────────────────────────────────────────
css = """
.neon{position:absolute;left:0;right:0;height:3px;background:#9a72ff;box-shadow:0 0 12px 2px #7c4ae6}
"""
rec = f'<div class="layer" style="background:radial-gradient(ellipse at 50% 40%,#1b1230,#07070a 70%)"></div><div class="neon" style="top:40px"></div><div class="neon" style="bottom:40px"></div><div class="layer" style="display:flex;align-items:center;justify-content:center">{logo(225,"dark",6)}</div>'
ver = f'''<div class="layer" style="background:radial-gradient(ellipse at 20% 20%,#1b1230,#07070a 70%)"></div><div class="neon" style="top:40px"></div><div class="neon" style="bottom:40px"></div>
<div class="abs" style="left:60px;top:0;bottom:0;display:flex;align-items:center">{contacts(18.5,"dark")}</div>
<div class="abs" style="right:55px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center">{qrblock(160,mode="dark")}</div>'''
models[7] = ("Noir néon violet", page(rec, css), page(ver, css))

# ── 08 Portrait vertical ────────────────────────────────────────────────
css = f"""
.topband{{position:absolute;left:0;right:0;top:0;height:330px;background:url({MARBLE['b']}) center/cover;clip-path:polygon(0 0,100% 0,100% 72%,50% 100%,0 72%)}}
.topline{{position:absolute;left:0;right:0;top:0;height:340px;background:{V};clip-path:polygon(0 72%,50% 100%,100% 72%,100% 69.5%,50% 97.5%,0 69.5%)}}
"""
rec = f'<div class="layer" style="background:#fff"></div><div class="topband"></div><div class="topline"></div><div class="abs" style="left:0;right:0;top:58px;display:flex;justify-content:center">{mono(148,"dark")}</div><div class="abs" style="left:0;right:0;top:480px;display:flex;justify-content:center">{wordmark(46,"light")}</div><div class="abs" style="left:0;right:0;bottom:0;height:10px;background:{V}"></div>'
ver = f'''<div class="layer" style="background:#fff"></div><div class="topband" style="height:120px"></div>
<div class="abs" style="left:60px;top:150px">{contacts(19.5)}</div>
<div class="abs" style="left:60px;bottom:48px;display:flex;flex-direction:column;align-items:center">{qrblock(168)}</div>
<div class="abs" style="right:60px;bottom:64px">{socials(42)}</div>'''
models[8] = ("Portrait vertical", page(rec, css, True), page(ver, css, True))

# ── 09 Marbre blanc / verso violet ──────────────────────────────────────
css = f"""
.mw{{background:url({MARBLE['w']}) center/cover}}
.vg{{background:linear-gradient(135deg,#5a2cc4,#25095f)}}
"""
rec = f'<div class="layer mw"></div><div class="layer" style="background:radial-gradient(ellipse at 50% 55%,rgba(255,255,255,.92),rgba(255,255,255,.5) 70%)"></div><div class="abs" style="left:0;right:0;bottom:0;height:12px;background:{V}"></div><div class="layer" style="display:flex;align-items:center;justify-content:center">{logo(235,"light",6)}</div>'
ver = f'''<div class="layer vg"></div><div class="layer" style="background:url({MARBLE['v']}) center/cover;opacity:.35;mix-blend-mode:screen"></div>
<div class="abs" style="left:60px;top:0;bottom:0;display:flex;align-items:center">{contacts(19,"violet")}</div>
<div class="abs" style="right:55px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center">{qrblock(170,mode="dark")}</div>'''
models[9] = ("Marbre blanc & violet", page(rec, css), page(ver, css))

# ── 10 QR en vedette ────────────────────────────────────────────────────
css = f"""
.big{{background:linear-gradient(135deg,#0c0c10,#1c1030)}}
"""
rec = f'''<div class="layer" style="background:#fff"></div><div class="abs" style="left:0;top:0;bottom:0;width:300px;background:url({MARBLE['b']}) center/cover;clip-path:polygon(0 0,80% 0,100% 50%,80% 100%,0 100%)"></div>
<div class="abs" style="left:0;top:0;bottom:0;width:300px;display:flex;align-items:center;justify-content:center;padding-right:36px">{mono(135,"dark")}</div>
<div class="abs" style="left:325px;top:60px">{wordmark(40,"light",sarl=False,tag=False).replace('align-items:center','align-items:flex-start')}</div>
<div class="abs" style="left:325px;top:0;bottom:0;display:flex;align-items:center">{contacts(17.5)}</div><div class="abs" style="left:325px;bottom:40px">{socials(36)}</div>'''
ver = f'''<div class="layer big"></div><div class="abs" style="left:60px;top:0;bottom:0;display:flex;align-items:center">{logo(150,"dark",6,wm=34)}</div>
<div class="abs" style="right:60px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center">{qrblock(220,"Scannez · Notre site","dark")}</div>'''
models[10] = ("QR en vedette", page(rec, css), page(ver, css))


# ───────── Trompe-l'œil 3D (pistes 11 à 13) ─────────
def hexpts(cx, cy, w, h, k):
    pts = [(cx - w/2 + k, cy - h/2), (cx + w/2 - k, cy - h/2), (cx + w/2, cy), (cx + w/2 - k, cy + h/2), (cx - w/2 + k, cy + h/2), (cx - w/2, cy)]
    return " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)


# 11 · Fenêtre : le monogramme sort du cadre marbre et jette son ombre sur la carte
CH = "polygon(0 0,86% 0,100% 50%,86% 100%,0 100%)"
css = f"""
.paper{{background:linear-gradient(135deg,#ffffff,#ece8f6)}}
.win-out{{position:absolute;left:-10px;top:50px;width:520px;height:450px;background:linear-gradient(135deg,#9568ff,#4b1fb0 45%,#1d0a52);clip-path:{CH};}}
.win-wrap{{position:absolute;inset:0;filter:drop-shadow(0 10px 14px rgba(30,16,70,.35))}}
.win-in{{position:absolute;left:-10px;top:64px;width:506px;height:422px;background:url({MARBLE['b']}) center/cover;clip-path:{CH}}}
.win-sh{{position:absolute;left:-10px;top:64px;width:506px;height:422px;clip-path:{CH};
  background:linear-gradient(180deg,rgba(0,0,0,.75),transparent 28%),linear-gradient(90deg,rgba(0,0,0,.45),transparent 18%),linear-gradient(0deg,rgba(255,255,255,.10),transparent 12%)}}
.pop{{position:absolute;left:262px;top:64px;filter:drop-shadow(26px 34px 24px rgba(10,5,30,.55))}}
"""
rec = (f'<div class="layer paper"></div><div class="win-wrap"><div class="win-out"></div></div><div class="win-in"></div><div class="win-sh"></div>'
       f'<div class="pop">{mono(232,"dark",thick=True)}</div>'
       f'<div class="abs" style="right:40px;bottom:34px">{wordmark(40,"light")}</div>')
models[11] = ("Trompe-l’œil · Fenêtre", page(rec, css), models[1][2])

# 12 · Lettres debout en perspective sur un sol réfléchissant
css = f"""
.mb{{background:url({MARBLE['b']}) center/cover}}
.dark-veil{{position:absolute;inset:0;background:radial-gradient(ellipse at 62% 38%,rgba(75,31,176,.45),rgba(5,3,12,.92) 70%)}}
.floor{{position:absolute;left:0;right:0;bottom:0;height:175px;background:linear-gradient(180deg,rgba(60,30,140,0),rgba(60,30,140,.55) 40%,rgba(14,8,34,.95));border-top:1px solid rgba(190,170,255,.35)}}
.stage{{position:absolute;left:440px;top:52px;perspective:1100px}}
.lean{{position:relative;transform:rotateY(-24deg) rotateX(4deg);transform-origin:50% 100%;transform-style:preserve-3d}}
.reflect{{position:absolute;left:0;top:100%;transform:scaleY(-1);opacity:.22;-webkit-mask-image:linear-gradient(0deg,rgba(0,0,0,.9),transparent 55%);mask-image:linear-gradient(0deg,rgba(0,0,0,.9),transparent 55%)}}
.gshadow{{position:absolute;left:430px;top:372px;width:380px;height:60px;background:radial-gradient(ellipse,rgba(0,0,0,.7),transparent 70%);transform:skewX(-30deg)}}
"""
wm12 = wordmark(40, "dark").replace("align-items:center", "align-items:flex-start").replace("text-align:center", "text-align:left")
rec = (f'<div class="layer mb"></div><div class="dark-veil"></div><div class="floor"></div><div class="gshadow"></div>'
       f'<div class="stage"><div class="lean">{mono(240,"dark",thick=True)}<div class="reflect">{mono(240,"dark",thick=True)}</div></div></div>'
       f'<div class="abs" style="left:52px;top:0;bottom:0;display:flex;align-items:center">{wm12}</div>')
models[12] = ("Trompe-l’œil · Lettres debout", page(rec, css), models[2][2])

# 13 · Tunnel de chevrons : le monogramme flotte devant la profondeur
rings = ""
N = 9
for i in range(N):
    sc = 1 - i * 0.105
    w, h = 1040 * sc, 700 * sc
    cx, cy = 425, 275 + i * 7
    t = i / (N - 1)
    r = int(8 + (92 - 8) * t**1.6)
    g = int(5 + (44 - 5) * t**1.6)
    b = int(18 + (196 - 18) * t**1.4)
    rings += (f'<polygon points="{hexpts(cx, cy, w, h, 120*sc)}" fill="rgb({r},{g},{b})" stroke="#9a72ff" '
              f'stroke-opacity="{0.25+0.55*t:.2f}" stroke-width="{2.5-1.5*t:.1f}"/>')
tunnel = f'<svg viewBox="0 0 850 550" width="850" height="550" style="position:absolute;inset:0">{rings}</svg>'
css = """
.fl{position:absolute;top:70px;filter:drop-shadow(0 44px 30px rgba(0,0,0,.6))}
.bar{position:absolute;left:0;right:0;bottom:0;height:120px;background:linear-gradient(180deg,rgba(7,5,13,0),rgba(7,5,13,.92) 55%)}
"""
rec = (f'<div class="layer" style="background:#07050d"></div>{tunnel}'
       f'<div class="fl" style="left:245px">{mono(255,"dark",thick=True)}</div><div class="bar"></div>'
       f'<div class="abs" style="left:0;right:0;bottom:30px;display:flex;justify-content:center">{wordmark(36,"dark",sarl=False,tag=True)}</div>')
models[13] = ("Trompe-l’œil · Tunnel", page(rec, css), models[7][2])



# ───────── Pistes épurées (14 à 16) : pas de marbre, matière et filets fins ─────────
def ver_clean(bg, mode="light", deco=""):
    qrmode = "dark" if mode == "dark" else "light"
    cm = "dark" if mode == "dark" else "light"
    return (f'{bg}{deco}'
            f'<div class="abs" style="left:70px;top:0;bottom:0;display:flex;align-items:center">{contacts(19.5, cm)}</div>'
            f'<div class="abs" style="right:62px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center">{qrblock(170, mode=qrmode)}</div>')


FIL = lambda col, op=1: f'<div class="abs" style="inset:24px;border:1px solid {col};opacity:{op}"></div><div class="abs" style="inset:31px;border:.5px solid {col};opacity:{op*0.55}"></div>'
LINES = lambda corner: (
    f'<div class="abs" style="{corner};width:250px;height:250px;background:repeating-linear-gradient(115deg,transparent 0 13px,{V} 13px 14px);'
    + ('clip-path:polygon(40% 0,100% 0,100% 75%);' if 'right' in corner else 'clip-path:polygon(0 25%,60% 100%,0 100%);') + 'opacity:.75"></div>')

# 14 · Blanc, filigrane DD ton sur ton, filets, un seul coin de lignes fines
bg = '<div class="layer" style="background:#fff"></div>'
ghost = f'<div class="abs" style="right:-120px;top:-90px;opacity:.038;filter:grayscale(.5)">{mono(640,"light")}</div>'
rec = (bg + ghost + FIL(V, .9) + LINES("right:24px;top:24px").replace("right:24px;top:24px", "right:24px;top:24px")
       + f'<div class="layer" style="display:flex;align-items:center;justify-content:center;padding-right:0">{logo(220,"light",6,wm=46)}</div>')
models[14] = ("Épuré · Blanc et filigrane", page(rec), page(ver_clean(bg, "light", FIL(V, .9) + LINES("left:24px;bottom:24px"))))

# 15 · Noir profond uni, filets violets, filigrane très discret
bg = '<div class="layer" style="background:linear-gradient(160deg,#14111d,#09080e)"></div>'
ghost = f'<div class="abs" style="left:-150px;bottom:-190px;opacity:.07">{mono(640,"dark")}</div>'
fil = FIL("#a98aff", .75)
rec = (bg + ghost + fil + f'<div class="layer" style="display:flex;align-items:center;justify-content:center">{logo(220,"dark",6,wm=46)}</div>')
models[15] = ("Épuré · Noir uni", page(rec), page(ver_clean(bg, "dark", fil)))

# 16 · Blanc lin (grain) et chevrons fins comme la bannière
LIN = ("<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='a'><feTurbulence type='fractalNoise' baseFrequency='0.015 0.9' numOctaves='2' seed='4'/>"
       "<feColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.42 0 0 0 0 0.55 0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(#a)'/></svg>")
LIN2 = LIN.replace("0.015 0.9", "0.9 0.015").replace("seed='4'", "seed='9'")
import urllib.parse as _u
def _uri(svg): return "url(\"data:image/svg+xml;utf8," + _u.quote(svg) + "\")"
lin = (f'<div class="layer" style="background:#fbfafd"></div><div class="layer" style="background-image:{_uri(LIN)};opacity:.22"></div>'
       f'<div class="layer" style="background-image:{_uri(LIN2)};opacity:.16"></div>')
chev = "".join(f'<polyline points="{i*17:.0f},-10 {i*17+112:.0f},275 {i*17:.0f},560" fill="none" stroke="{V}" stroke-width="1.1" stroke-opacity="{0.85-i*0.11:.2f}"/>' for i in range(7))
chev_svg = f'<svg class="abs" style="left:0;top:0" width="260" height="550" viewBox="0 0 260 550">{chev}</svg>'
rec = (lin + chev_svg + f'<div class="abs" style="left:0;right:0;bottom:0;height:6px;background:{V}"></div>'
       f'<div class="layer" style="display:flex;align-items:center;justify-content:center;padding-left:90px">{logo(220,"light",6,wm=46)}</div>')
chev_v = "".join(f'<polyline points="{i*15:.0f},-10 {i*15+84:.0f},275 {i*15:.0f},560" fill="none" stroke="{V}" stroke-width="1" stroke-opacity="{0.8-i*0.17:.2f}"/>' for i in range(4))
chev_vs = f'<svg class="abs" style="left:0;top:0" width="160" height="550" viewBox="0 0 160 550">{chev_v}</svg>'
ver = ver_clean(lin, "light", chev_vs + f'<div class="abs" style="left:0;right:0;bottom:0;height:6px;background:{V}"></div>')
ver = ver.replace('style="left:70px;top:0;bottom:0;display:flex;align-items:center"', 'style="left:190px;top:0;bottom:0;display:flex;align-items:center"')
models[16] = ("Épuré · Lin et chevrons", page(rec), page(ver))


meta = []
for n, (title, r, v) in models.items():
    for side, html in (("recto", r), ("verso", v)):
        fn = f"m{n:02d}_{side}.html"
        open(os.path.join(OUT, fn), "w").write(html)
    meta.append({"n": n, "title": title, "portrait": n == 8})
json.dump(meta, open(os.path.join(HERE, "meta.json"), "w"), ensure_ascii=False)
print("ok", len(meta))
