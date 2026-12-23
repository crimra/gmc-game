#!/usr/bin/env python3
"""GAME GMC, T53 : réunit les visuels de campagne utilisés dans le décor en une seule image légère.

Lancer depuis la racine : arch -x86_64 /usr/bin/python3 09_TOOLS/ALLEGER/planche_campagne.py
Sources : 01_REFERENCES/CAMPAGNE/ (fournies par le responsable le 2026-12-23, non publiées, non modifiées).
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

RACINE = Path(__file__).resolve().parents[2]
SRC = RACINE / "01_REFERENCES/CAMPAGNE"
CIBLE = RACINE / "04_GAMEPLAY/PROTOTYPE_WEB/assets/leger/campagne.webp"
planche = Image.new("RGBA", (2048, 1024), (120, 110, 60, 0))


def lire(nom):
    f = SRC / f"{nom}.jpg"
    if not f.exists():
        sys.exit(f"Source manquante : {f}")
    return Image.open(f).convert("RGB")


def redresser(nom, coins, x, y, l, h, terne=False):
    """coins : haut gauche, bas gauche, bas droit, haut droit, dans l'image source."""
    i = lire(nom).transform((l * 2, h * 2), Image.QUAD, [v for c in coins for v in c], Image.BICUBIC)
    if terne:  # photo prise à travers la vitre : on ravive les couleurs
        i = ImageEnhance.Contrast(ImageEnhance.Color(ImageEnhance.Brightness(i).enhance(1.15)).enhance(1.35)).enhance(1.2)
    planche.paste(i.resize((l, h), Image.LANCZOS), (x, y))


def silhouette(nom, x, y, l, h):
    """Retire le fond clair relié aux bords, puis cale l'image en bas de sa case."""
    i = lire(nom)
    m = i.copy()
    for p in [(0, 0), (i.width - 1, 0), (0, i.height - 1), (i.width - 1, i.height - 1), (i.width // 2, i.height - 1)]:
        ImageDraw.floodfill(m, p, (255, 0, 255), thresh=36)
    a = Image.new("L", i.size, 255)
    a.putdata([0 if p == (255, 0, 255) else 255 for p in m.getdata()])
    a = a.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3))
    b = a.getbbox()
    i, a = i.crop(b), a.crop(b)
    k = min(l / i.width, h / i.height)
    t = (round(i.width * k), round(i.height * k))
    i, a = i.resize(t, Image.LANCZOS), a.resize(t, Image.LANCZOS)
    planche.paste(i, (x + (l - t[0]) // 2, y + h - t[1]), a)


redresser("affiche_famille", [(0, 0), (0, 1080), (712, 1080), (712, 0)], 0, 0, 370, 560)
redresser("photo_sucette_teaser_2", [(313, 377), (313, 650), (491, 650), (492, 377)], 374, 0, 370, 560, True)
redresser("photo_panneau_teaser_1", [(248, 143), (241, 424), (633, 415), (618, 153)], 748, 0, 640, 480, True)
redresser("stands", [(188, 69), (188, 140), (360, 122), (360, 56)], 748, 484, 230, 76)
redresser("stands", [(199, 491), (199, 733), (419, 690), (419, 466)], 1392, 0, 330, 372)
drapeaux = lire("beach_flags")
for n, dx in enumerate((0, 382)):
    forme = Image.new("L", drapeaux.size, 0)
    ImageDraw.Draw(forme).polygon([(x + dx, y) for x, y in [(109, 846), (109, 300), (114, 252), (131, 200), (166, 154),
                                                           (211, 123), (260, 103), (307, 92), (307, 846)]], fill=255)
    b = (107 + dx, 90, 310 + dx, 848)
    t = (145, 541)
    planche.paste(drapeaux.crop(b).resize(t, Image.LANCZOS), (1728 + n * 150, 0), forme.crop(b).resize(t, Image.LANCZOS))
for n, nom in enumerate(["mascotte_crousty", "mascotte_crocoo", "mascotte_joker", "mascotte_delice", "mascotte_galetty_verte"]):
    silhouette(nom, 4 + n * 408, 584, 400, 436)
planche.save(CIBLE, "WEBP", quality=82, method=6, exact=True)
print(f"{CIBLE.relative_to(RACINE)} : {CIBLE.stat().st_size // 1024} Ko")
