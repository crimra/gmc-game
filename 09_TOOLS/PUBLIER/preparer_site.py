#!/usr/bin/env python3
"""GAME GMC, T54 : prépare le dossier à mettre en ligne (07_BUILD_EXPORTS/WEB), avec les seuls fichiers du jeu.

Usage, depuis la racine : python3 09_TOOLS/PUBLIER/preparer_site.py
Liste fermée : rien d'autre dans le projet (gh/, références, documents) ne peut partir en ligne.
"""
import shutil, sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
SORTIE = RACINE / "07_BUILD_EXPORTS/WEB"
JEU = "04_GAMEPLAY/PROTOTYPE_WEB"
EXTENSIONS = {".html", ".js", ".glb", ".webp", ".svg", ".ttf", ".woff2", ".json", ".txt"}
ORIGINAUX = ("assets/pnj/", "assets/produits/")  # versions lourdes, remplacées par assets/leger/
SEULS = ("index.html", "02_ENVIRONMENTS/01_LUMUMBA/EXPORT_WEB/lumumba_blockout.glb",
         "02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_local_m.geojson",
         "02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_poi_2026-12-19_local_m.json")

fichiers = [RACINE / f for f in SEULS]
for f in sorted((RACINE / JEU).rglob("*")):
    r = f.relative_to(RACINE / JEU).as_posix()
    if f.is_file() and f.suffix.lower() in EXTENSIONS and not r.startswith(ORIGINAUX):
        fichiers.append(f)
manquants = [str(f) for f in fichiers if not f.is_file()]
if manquants:
    sys.exit("Fichiers manquants : " + ", ".join(manquants))
if SORTIE.exists():
    shutil.rmtree(SORTIE)  # dossier entièrement refait par ce script
for f in fichiers:
    c = SORTIE / f.relative_to(RACINE)
    c.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(f, c)
print(f"{len(fichiers)} fichiers, {sum(f.stat().st_size for f in fichiers) / 1e6:.1f} Mo dans {SORTIE.relative_to(RACINE)}")
