#!/usr/bin/env python3
"""Carte de contrôle SVG d'un export GeoJSON OSM (GAME GMC).

Usage :
    python3 render_control_map.py <entree.geojson> <sortie.svg> [--half 450]

Dessine bâtiments, voies, rail, gare, point de référence, cercle de collecte
350 m et carré hypothétique 600 x 600 m. Aucune tuile ni source externe.

Projection : équirectangulaire locale centrée sur le point de référence,
en mètres. Erreur < 0,5 % sur 1 km à cette latitude : suffisant pour un
contrôle visuel, pas pour la production (statut APPROXIMATE).

Le script ne modifie jamais l'entrée et réécrit la sortie à chaque exécution.
"""
import argparse
import json
import math
import sys
from xml.sax.saxutils import escape

REF_LAT, REF_LON = -4.8011346, 11.8399049
COLLECT_RADIUS = 350.0
SQUARE_SIDE = 600.0
KX = 111320.0 * math.cos(math.radians(REF_LAT))
KY = 110574.0

ROAD_STYLE = {
    "primary": ("#d98c2b", 7), "secondary": ("#e0b040", 6),
    "tertiary": ("#e8c860", 5), "unclassified": ("#bbbbbb", 4),
    "residential": ("#bbbbbb", 4), "service": ("#cccccc", 2.5),
}


def proj(lon, lat):
    return (lon - REF_LON) * KX, (lat - REF_LAT) * KY


def rings(geom):
    t, c = geom["type"], geom["coordinates"]
    if t == "Polygon":
        return [c]
    if t == "MultiPolygon":
        return c
    raise ValueError


def path_d(coords, half, close=False):
    pts = []
    for lon, lat in coords:
        x, y = proj(lon, lat)
        pts.append("%.1f,%.1f" % (x + half, half - y))
    return "M" + " L".join(pts) + (" Z" if close else "")


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("entree")
    ap.add_argument("sortie")
    ap.add_argument("--half", type=float, default=450.0,
                    help="demi-largeur de la vue en mètres (défaut 450)")
    ap.add_argument("--sans-cercle", action="store_true",
                    help="ne pas dessiner le cercle de collecte 350 m")
    a = ap.parse_args()

    try:
        with open(a.entree, encoding="utf-8") as fh:
            data = json.load(fh)
    except (OSError, json.JSONDecodeError) as e:
        sys.exit("Erreur : lecture de %s impossible : %s" % (a.entree, e))
    if data.get("type") != "FeatureCollection":
        sys.exit("Erreur : %s n'est pas une FeatureCollection GeoJSON" % a.entree)

    h = a.half
    size = 2 * h
    blds, roads, rails, labels, street_labels = [], [], [], [], []
    counts = {"building": 0, "highway": 0, "railway": 0, "ignored": 0}
    for f in data["features"]:
        p, g = f.get("properties", {}), f.get("geometry") or {}
        name = p.get("name")
        if "building" in p and g.get("type") in ("Polygon", "MultiPolygon"):
            counts["building"] += 1
            station = p["building"] == "station"
            for poly in rings(g):
                d = " ".join(path_d(r, h, close=True) for r in poly)
                cls = "station" if station else ("named" if name else "bld")
                blds.append('<path class="%s" fill-rule="evenodd" d="%s"/>' % (cls, d))
            if name:
                ring = rings(g)[0][0][:-1]
                cx = sum(proj(*q)[0] for q in ring) / len(ring)
                cy = sum(proj(*q)[1] for q in ring) / len(ring)
                labels.append((cx + h, h - cy, name))
        elif g.get("type") == "LineString" and "highway" in p:
            counts["highway"] += 1
            col, w = ROAD_STYLE.get(p["highway"], ("#999999", 1.5))
            dash = ' stroke-dasharray="4 3"' if p["highway"] in ("footway", "path", "track", "steps") else ""
            roads.append((w, '<path d="%s" stroke="%s" stroke-width="%s"%s/>' % (
                path_d(g["coordinates"], h), col, w, dash)))
            if name:
                vis = [proj(*q) for q in g["coordinates"]]
                vis = [q for q in vis if abs(q[0]) < h * 0.9 and abs(q[1]) < h * 0.9]
                if vis:
                    x, y = vis[len(vis) // 2]
                    street_labels.append((x + h, h - y, name))
        elif g.get("type") == "LineString" and "railway" in p:
            counts["railway"] += 1
            rails.append('<path d="%s"/>' % path_d(g["coordinates"], h))
        else:
            counts["ignored"] += 1

    # Une seule étiquette par nom de rue.
    seen, uniq = set(), []
    for s in street_labels:
        if s[2] not in seen:
            seen.add(s[2])
            uniq.append(s)

    sq = SQUARE_SIDE / 2
    meta = "%s | %s" % (data.get("generator", "générateur inconnu"),
                        data.get("timestamp", "date inconnue"))
    out = []
    out.append('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" font-family="Helvetica, Arial, sans-serif">'
               % (size, size + 90, size * 1.6, (size + 90) * 1.6))
    out.append("""<style>
.bld{fill:#c9b8a6;stroke:#7a6a5a;stroke-width:.5}
.named{fill:#e2a76f;stroke:#7a4a2a;stroke-width:.8}
.station{fill:#d9534f;stroke:#7a1f1d;stroke-width:1}
.roads path{fill:none;stroke-linecap:round;stroke-linejoin:round}
.rail path{fill:none;stroke:#333;stroke-width:2.2}
.railx path{fill:none;stroke:#fff;stroke-width:1.2;stroke-dasharray:6 6}
.lbl{font-size:7.5px;fill:#222;paint-order:stroke;stroke:#fff;stroke-width:2.2px}
.st{font-size:6.5px;fill:#555;font-style:italic;paint-order:stroke;stroke:#fff;stroke-width:2px}
.leg{font-size:8px;fill:#222}
</style>""")
    out.append('<defs><clipPath id="v"><rect width="%d" height="%d"/></clipPath></defs>' % (size, size))
    out.append('<rect width="%d" height="%d" fill="#f4f1ea"/>' % (size, size + 90))
    out.append('<g clip-path="url(#v)">')
    out.append('<g class="roads">%s</g>' % "".join(r for _, r in sorted(roads, key=lambda t: t[0])))
    out.append('<g class="rail">%s</g><g class="railx">%s</g>' % ("".join(rails), "".join(rails)))
    out.append("<g>%s</g>" % "".join(blds))
    if not a.sans_cercle:
        out.append('<circle cx="%s" cy="%s" r="%s" fill="none" stroke="#1f6fd1" stroke-width="1.5" stroke-dasharray="8 4"/>'
                   % (h, h, COLLECT_RADIUS))
    out.append('<rect x="%s" y="%s" width="%s" height="%s" fill="none" stroke="#2a9d3a" stroke-width="1.5"/>'
               % (h - sq, h - sq, SQUARE_SIDE, SQUARE_SIDE))
    out.append('<g stroke="#000" stroke-width="1.2"><line x1="%s" y1="%s" x2="%s" y2="%s"/><line x1="%s" y1="%s" x2="%s" y2="%s"/></g>'
               % (h - 6, h, h + 6, h, h, h - 6, h, h + 6))
    for x, y, n in uniq:
        out.append('<text class="st" x="%.1f" y="%.1f" text-anchor="middle">%s</text>' % (x, y, escape(n)))
    for x, y, n in labels:
        out.append('<text class="lbl" x="%.1f" y="%.1f" text-anchor="middle">%s</text>' % (x, y - 4, escape(n)))
    out.append("</g>")
    # Échelle 100 m et nord.
    out.append('<g stroke="#000" stroke-width="2"><line x1="15" y1="%d" x2="115" y2="%d"/></g><text class="leg" x="15" y="%d">100 m</text>'
               % (size - 15, size - 15, size - 20))
    out.append('<g transform="translate(%d,30)"><path d="M0,-18 L7,6 L0,1 L-7,6 Z" fill="#000"/><text class="leg" x="-4" y="18">N</text></g>'
               % (size - 25))
    # Légende.
    y0 = size + 16
    leg = [
        ('<rect x="10" y="%d" width="12" height="8" class="station"/>', "Gare (way/307300297)"),
        ('<rect x="10" y="%d" width="12" height="8" class="named"/>', "Bâtiment nommé dans OSM"),
        ('<rect x="10" y="%d" width="12" height="8" class="bld"/>', "Bâtiment OSM"),
        ('<line x1="10" y1="%d" x2="22" y2="%d" stroke="#1f6fd1" stroke-width="1.5" stroke-dasharray="4 2"/>', "Cercle de collecte 350 m"),
        ('<line x1="10" y1="%d" x2="22" y2="%d" stroke="#2a9d3a" stroke-width="1.5"/>', "Carré 600 x 600 m (emprise du niveau, centré sur la référence)"),
        ('<line x1="10" y1="%d" x2="22" y2="%d" stroke="#333" stroke-width="2.2"/>', "Voie ferrée Congo - Océan"),
    ]
    for i, (shape, txt) in enumerate(leg):
        col, row = i // 3, i % 3
        yy = y0 + row * 14
        xo = col * size / 2
        s = shape.replace("%d", str(yy + (4 if "line" in shape else 0)))
        out.append('<g transform="translate(%d,0)">%s<text class="leg" x="28" y="%d">%s</text></g>'
                   % (xo, s, yy + 8, escape(txt)))
    out.append('<text class="leg" x="10" y="%d">Croix : point de référence -4.8011346, 11.8399049. Projection locale approximative, contrôle visuel seulement.</text>'
               % (y0 + 50))
    out.append('<text class="leg" x="10" y="%d">Données © contributeurs OpenStreetMap, ODbL. %s. Vue %d x %d m.</text>'
               % (y0 + 64, escape(meta), size, size))
    out.append("</svg>")

    with open(a.sortie, "w", encoding="utf-8") as fh:
        fh.write("\n".join(out))
    print("Écrit %s | bâtiments %d, voies %d, rail %d, ignorés %d"
          % (a.sortie, counts["building"], counts["highway"], counts["railway"], counts["ignored"]))


if __name__ == "__main__":
    main()
