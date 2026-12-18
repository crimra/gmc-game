# Données géographiques du niveau Lumumba

Tous ces fichiers sont **régénérables** par les scripts de `09_TOOLS/GIS/` à partir des archives de `01_REFERENCES/OSM/`. Ne pas les retoucher à la main.

| Fichier | Contenu | Coordonnées | Usage |
|---|---|---|---|
| `lumumba_carre600_2026-12-18_local_m.geojson` | **Fichier de référence pour Blender.** Données découpées au carré 600 m | Mètres locaux (x est, y nord, origine gare) | Blockout (T12) |
| `lumumba_carre600_2026-12-18_wgs84.geojson` | Mêmes données découpées | lon / lat WGS84 | Cartes de contrôle |
| `lumumba_osm_carre600_2026-12-18.geojson` | Extraction du carré, non découpée | WGS84 | Intermédiaire |
| `lumumba_osm_ref350_2026-12-18.geojson` | Extraction cercle 350 m, non découpée | WGS84 | Historique, remplacé par le carré |

Repère local : origine -4.8011346, 11.8399049 ; 1° de latitude = 110 582,085 m ; 1° de longitude = 110 931,462 m (séries WGS84 à la latitude de la gare). Voir `08_DOCUMENTATION/DECISIONS.md`.

Régénération :

```sh
python3 -I 09_TOOLS/GIS/overpass_to_geojson.py 01_REFERENCES/OSM/2026-12-18_overpass_api_carre600/overpass_reponse_brute.json 02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_osm_carre600_2026-12-18.geojson
python3 -I 09_TOOLS/GIS/clip_project_local.py 02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_osm_carre600_2026-12-18.geojson 02_ENVIRONMENTS/01_LUMUMBA/GIS lumumba_carre600_2026-12-18
```

Données © contributeurs OpenStreetMap, ODbL.
