#!/usr/bin/env python3
"""Découpe un GeoJSON OSM (WGS84) à l'emprise du niveau et le projette en mètres locaux.

Usage :
    python3 clip_project_local.py <entree_wgs84.geojson> <sortie_dir> <prefixe>

Produit dans <sortie_dir> :
    <prefixe>_wgs84.geojson   données découpées, coordonnées lon/lat (contrôle carte)
    <prefixe>_local_m.geojson mêmes données en mètres, repère local du niveau

Repère local (décision T08, 2026-12-19) :
    origine = point de référence de la gare (-4.8011346, 11.8399049)
    x = est, y = nord, en mètres
    x = (lon - lon0) * m_par_deg_lon(lat0)
    y = (lat - lat0) * m_par_deg_lat(lat0)
    séries WGS84 standard pour m_par_deg. Erreur < 0,05 % sur l'emprise :
    projection APPROXIMATE, largement suffisante pour un niveau de jeu.

Règles de découpe :
    - Emprise : carré |x| <= 300 m, |y| <= 300 m.
    - Bâtiments : jamais coupés (on n'invente ni ne tronque d'empreinte).
      Gardés entiers s'ils touchent l'emprise, avec gmc:emprise = "dedans"
      ou "chevauche".
    - Voies et rail : coupés au bord du carré. Un way peut donner plusieurs
      tronçons (gmc:troncon = 0, 1, ...).

Statut ajouté à chaque entité : gmc:statut = VERIFIED au sens d'AGENTS.md
(source consultée : OSM), gmc:verification précise « non vérifié sur le terrain ».
Le script ne modifie jamais l'entrée ; il réécrit les sorties à chaque exécution.
"""
import json
import math
import os
import sys

LAT0, LON0 = -4.8011346, 11.8399049
HALF = 300.0
PHI = math.radians(LAT0)
M_LAT = 111132.954 - 559.822 * math.cos(2 * PHI) + 1.175 * math.cos(4 * PHI)
M_LON = 111412.84 * math.cos(PHI) - 93.5 * math.cos(3 * PHI) + 0.118 * math.cos(5 * PHI)


def to_local(lon, lat):
    return ((lon - LON0) * M_LON, (lat - LAT0) * M_LAT)


def to_wgs(x, y):
    return (LON0 + x / M_LON, LAT0 + y / M_LAT)


def inside(p):
    return abs(p[0]) <= HALF and abs(p[1]) <= HALF


def clip_polygon_area(ring):
    """Sutherland-Hodgman : renvoie l'aire de l'intersection anneau / carré."""
    pts = ring[:-1] if ring[0] == ring[-1] else ring
    edges = [(0, -HALF, 1), (0, HALF, -1), (1, -HALF, 1), (1, HALF, -1)]
    for axis, val, sgn in edges:
        out = []
        n = len(pts)
        for i in range(n):
            a, b = pts[i], pts[(i + 1) % n]
            ina = sgn * (a[axis] - val) >= 0
            inb = sgn * (b[axis] - val) >= 0
            if ina:
                out.append(a)
            if ina != inb:
                t = (val - a[axis]) / (b[axis] - a[axis])
                out.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
        pts = out
        if not pts:
            return 0.0
    return abs(sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts)))) / 2


def clip_segment(a, b):
    """Liang-Barsky : (début, fin, sort_du_carré) du segment découpé, ou None."""
    x0, y0 = a
    dx, dy = b[0] - x0, b[1] - y0
    t0, t1 = 0.0, 1.0
    for p, q in ((-dx, x0 + HALF), (dx, HALF - x0), (-dy, y0 + HALF), (dy, HALF - y0)):
        if p == 0:
            if q < 0:
                return None
        else:
            r = q / p
            if p < 0:
                t0 = max(t0, r)
            else:
                t1 = min(t1, r)
            if t0 > t1:
                return None
    return ((x0 + t0 * dx, y0 + t0 * dy), (x0 + t1 * dx, y0 + t1 * dy), t1 < 1.0)


def clip_line(pts):
    pieces, cur = [], []
    for a, b in zip(pts, pts[1:]):
        s = clip_segment(a, b)
        if s is None:
            if len(cur) > 1:
                pieces.append(cur)
            cur = []
            continue
        if cur and math.dist(cur[-1], s[0]) < 1e-6:
            cur.append(s[1])
        else:
            if len(cur) > 1:
                pieces.append(cur)
            cur = [s[0], s[1]]
        if s[2]:  # le segment sort du carré
            pieces.append(cur)
            cur = []
    if len(cur) > 1:
        pieces.append(cur)
    return pieces


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    src, outdir, prefix = sys.argv[1:]
    try:
        with open(src, encoding="utf-8") as fh:
            data = json.load(fh)
    except (OSError, json.JSONDecodeError) as e:
        sys.exit("Erreur : lecture de %s impossible : %s" % (src, e))
    if not os.path.isdir(outdir):
        sys.exit("Erreur : dossier de sortie absent : %s" % outdir)

    status = {"gmc:statut": "VERIFIED",
              "gmc:verification": "géométrie issue d'OSM (source consultée), non vérifiée sur le terrain"}
    loc_feats, wgs_feats = [], []
    stats = {"bat_dedans": 0, "bat_chevauche": 0, "bat_hors": 0,
             "lignes_gardees": 0, "troncons": 0, "lignes_hors": 0}

    for f in data["features"]:
        g, p = f["geometry"], f["properties"]
        if g["type"] == "Polygon":
            rings = [[to_local(*c) for c in r] for r in g["coordinates"]]
            area = clip_polygon_area(rings[0])
            if area <= 0:
                stats["bat_hors"] += 1
                continue
            full = all(inside(q) for q in rings[0])
            tag = "dedans" if full else "chevauche"
            stats["bat_" + tag] += 1
            props = dict(p, **status)
            props["gmc:emprise"] = tag
            loc_feats.append({"type": "Feature", "id": f["id"], "properties": props,
                              "geometry": {"type": "Polygon", "coordinates": [[[round(x, 3), round(y, 3)] for x, y in r] for r in rings]}})
            wgs_feats.append({"type": "Feature", "id": f["id"], "properties": props, "geometry": g})
        elif g["type"] == "LineString":
            pieces = clip_line([to_local(*c) for c in g["coordinates"]])
            if not pieces:
                stats["lignes_hors"] += 1
                continue
            stats["lignes_gardees"] += 1
            for i, piece in enumerate(pieces):
                stats["troncons"] += 1
                props = dict(p, **status)
                props["gmc:troncon"] = i
                fid = "%s#%d" % (f["id"], i)
                loc_feats.append({"type": "Feature", "id": fid, "properties": props,
                                  "geometry": {"type": "LineString", "coordinates": [[round(x, 3), round(y, 3)] for x, y in piece]}})
                wgs_feats.append({"type": "Feature", "id": fid, "properties": props,
                                  "geometry": {"type": "LineString", "coordinates": [[round(v, 8) for v in to_wgs(x, y)] for x, y in piece]}})
        else:
            sys.exit("Erreur : géométrie non prise en charge (%s) pour %s" % (g["type"], f.get("id")))

    meta = {"generator": "GAME GMC clip_project_local.py",
            "source": os.path.basename(src),
            "copyright": data.get("copyright", "Données © contributeurs OpenStreetMap, ODbL"),
            "timestamp": data.get("timestamp", "inconnu"),
            "gmc_emprise": "carré 600 x 600 m centré sur -4.8011346, 11.8399049"}
    local = dict(meta, type="FeatureCollection",
                 gmc_crs={"type": "repère local métrique", "origine_lat": LAT0, "origine_lon": LON0,
                          "axes": "x = est, y = nord, mètres",
                          "m_par_deg_lat": round(M_LAT, 4), "m_par_deg_lon": round(M_LON, 4),
                          "note": "Ce fichier n'est PAS en WGS84 malgré l'extension GeoJSON."},
                 features=loc_feats)
    wgs = dict(meta, type="FeatureCollection", features=wgs_feats)
    for name, obj in (("_local_m", local), ("_wgs84", wgs)):
        path = os.path.join(outdir, prefix + name + ".geojson")
        with open(path, "w", encoding="utf-8") as fh:
            json.dump(obj, fh, ensure_ascii=False, indent=1)
        print("Écrit", path)
    print("Bilan :", json.dumps(stats, ensure_ascii=False))
    print("m/deg lat %.4f, m/deg lon %.4f" % (M_LAT, M_LON))


if __name__ == "__main__":
    main()
