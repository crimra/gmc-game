#!/usr/bin/env python3
"""GAME GMC, T35 : convertit la réponse Overpass des points d'intérêt en fichier JSON du repère local.

Entrée  : 01_REFERENCES/OSM/2026-12-19_overpass_api_carre600_poi/overpass_reponse_brute.json (lecture seule)
Sortie  : 02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_poi_2026-12-19_local_m.json (réécrite à chaque exécution)
Repère  : origine -4.8011346, 11.8399049 ; x = est, y = nord, mètres (voir DECISIONS.md).
Filtre  : objets nommés dans le carré de 600 m, hors limites administratives et voies ;
          doublons (même nom, à moins de 60 m) fusionnés. Données © contributeurs OSM, ODbL.
"""
import json, math, sys, unicodedata
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
ENTREE = RACINE / "01_REFERENCES/OSM/2026-12-19_overpass_api_carre600_poi/overpass_reponse_brute.json"
SORTIE = RACINE / "02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_poi_2026-12-19_local_m.json"
LAT0, LON0, M_LAT, M_LON, DEMI = -4.8011346, 11.8399049, 110582.085, 110931.4615, 300.0
IGNORES = {"Gare de Pointe-Noire"}  # déjà représentée par la gare détaillée (T34)
GARE = (35.6, -22.8)                 # centre de l'empreinte OSM de la gare : les points « CFCO » dedans sont ignorés

def categorie(t):
    if t.get("shop") == "bakery": return "boulangerie"
    if t.get("shop"): return "boutique"
    a = t.get("amenity", "")
    if a in ("restaurant", "cafe", "fast_food", "bar"): return "restaurant"
    if a in ("bank", "microfinance_bank", "money_transfer"): return "banque"
    if a == "police": return "police"
    if a == "school": return "ecole"
    if a == "post_office": return "poste"
    if t.get("tourism") == "hotel": return "hotel"
    if t.get("office") == "government": return "administration"
    if t.get("office") or a == "office": return "entreprise"
    return "lieu"

def norm(s):
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower().strip()

def main():
    if not ENTREE.exists():
        sys.exit(f"ERREUR : réponse Overpass introuvable : {ENTREE}")
    d = json.loads(ENTREE.read_text(encoding="utf-8"))
    pois = []
    for e in d["elements"]:
        t = e.get("tags", {})
        nom = t.get("name")
        if not nom or e["type"] == "relation" or nom in IGNORES or "highway" in t or "railway" in t:
            continue
        c = e.get("center") or {"lat": e.get("lat"), "lon": e.get("lon")}
        x, y = (c["lon"] - LON0) * M_LON, (c["lat"] - LAT0) * M_LAT
        if abs(x) > DEMI or abs(y) > DEMI:
            continue
        if norm(nom) == "cfco" and math.hypot(x - GARE[0], y - GARE[1]) < 45:
            continue
        p = {"nom": nom, "categorie": categorie(t), "x": round(x, 1), "y": round(y, 1),
             "osm": f"{e['type']}/{e['id']}", "statut": "VERIFIED (position OSM, non relevée sur le terrain)"}
        doublon = next((q for q in pois if norm(q["nom"]) == norm(nom) and math.hypot(q["x"] - x, q["y"] - y) < 60), None)
        if doublon:
            if e["type"] == "way": doublon.update({k: p[k] for k in ("x", "y", "osm")})  # le bâtiment prime sur le point
            if doublon["categorie"] == "lieu": doublon["categorie"] = p["categorie"]   # garder la catégorie la plus précise
            continue
        pois.append(p)
    pois.sort(key=lambda p: (p["categorie"], p["nom"]))
    sortie = {"source": str(ENTREE.relative_to(RACINE)), "date_osm": d.get("osm3s", {}).get("timestamp_osm_base"),
              "licence": "Données © contributeurs OpenStreetMap, ODbL", "repere": "x = est, y = nord, mètres", "poi": pois}
    SORTIE.write_text(json.dumps(sortie, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"OK : {len(pois)} points d'intérêt écrits dans {SORTIE.relative_to(RACINE)}")
    for p in pois: print(f"  {p['categorie']:<14} {p['nom']:<40} ({p['x']}, {p['y']})")

if __name__ == "__main__":
    main()
