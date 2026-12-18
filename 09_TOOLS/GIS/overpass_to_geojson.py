#!/usr/bin/env python3
"""Convertit une réponse Overpass JSON (sortie `out meta geom`) en GeoJSON.

Usage :
    python3 overpass_to_geojson.py <reponse_overpass.json> <sortie.geojson>

- Coordonnées WGS84 (lon, lat), sans transformation ni découpe.
- Way fermé avec tag building : Polygon. Autres ways : LineString.
- Propriétés : tous les tags OSM, plus @id, @version, @timestamp, @changeset.
- Les relations ne sont pas encore prises en charge : le script s'arrête avec
  une erreur explicite plutôt que de produire une géométrie douteuse.
- N'écrit jamais sur l'entrée ; réécrit la sortie à chaque exécution.
"""
import json
import sys


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src, dst = sys.argv[1], sys.argv[2]
    if src == dst:
        sys.exit("Erreur : la sortie doit être différente de l'entrée")
    try:
        with open(src, encoding="utf-8") as fh:
            data = json.load(fh)
    except (OSError, json.JSONDecodeError) as e:
        sys.exit("Erreur : lecture de %s impossible : %s" % (src, e))
    if "elements" not in data:
        sys.exit("Erreur : %s n'est pas une réponse Overpass JSON" % src)

    rels = [e["id"] for e in data["elements"] if e["type"] == "relation"]
    if rels:
        sys.exit("Erreur : relations non prises en charge (%s). Adapter le script." % rels[:5])

    feats = []
    for e in data["elements"]:
        if e["type"] != "way":
            continue
        if "geometry" not in e:
            sys.exit("Erreur : way/%d sans géométrie. La requête doit utiliser 'out geom'." % e["id"])
        coords = [[p["lon"], p["lat"]] for p in e["geometry"]]
        tags = e.get("tags", {})
        closed = len(coords) >= 4 and coords[0] == coords[-1]
        if "building" in tags and closed:
            geom = {"type": "Polygon", "coordinates": [coords]}
        else:
            geom = {"type": "LineString", "coordinates": coords}
        props = dict(tags)
        props["@id"] = "way/%d" % e["id"]
        for k in ("version", "timestamp", "changeset"):
            if k in e:
                props["@" + k] = e[k]
        feats.append({"type": "Feature", "id": props["@id"], "properties": props, "geometry": geom})

    osm3s = data.get("osm3s", {})
    out = {
        "type": "FeatureCollection",
        "generator": "GAME GMC overpass_to_geojson.py depuis %s" % data.get("generator", "?"),
        "copyright": osm3s.get("copyright", "Données © contributeurs OpenStreetMap, ODbL"),
        "timestamp": osm3s.get("timestamp_osm_base", "inconnu"),
        "features": feats,
    }
    with open(dst, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print("Écrit %s | %d entités" % (dst, len(feats)))


if __name__ == "__main__":
    main()
