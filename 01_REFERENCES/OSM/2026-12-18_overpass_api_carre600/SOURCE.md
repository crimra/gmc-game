# Fiche source : extraction Overpass sur l'emprise du niveau (carré 600 m)

| Champ | Valeur |
|---|---|
| Fichier brut | `overpass_reponse_brute.json` (réponse Overpass JSON non modifiée, lecture seule) |
| SHA-256 | voir `SHA256SUMS` (`47ffc2ca...8ded09`) |
| Requête | `requete_executee.overpassql`, copie exacte de `09_TOOLS/OVERPASS_QUERIES/lumumba_carre600_bbox.overpassql`, validée par le responsable du projet le 2026-12-19 |
| Emprise | bbox S -4.8038477, O 11.8372005, N -4.7984215, E 11.8426093 |
| Serveur | https://overpass-api.de/api/interpreter, `Overpass API 0.7.62.11 87bfad18` |
| Exécution | 2026-12-18 23:16:53 GMT (en-tête HTTP `date`) ; 2026-12-19 en heure locale |
| État de la base OSM | `timestamp_osm_base` = `2026-12-18T23:15:08Z` |
| Avertissement serveur (`remark`) | aucun |
| Licence | OpenStreetMap, ODbL 1.0. Attribution : « © les contributeurs d'OpenStreetMap » |

## Historique de l'exécution

- Tentative 1 refusée par le serveur (HTTP 406, requête sans identifiant client). En-têtes conservés : `tentative1_echec_406_entetes.txt`. Aucune donnée reçue.
- Tentative 2 réussie avec l'en-tête `User-Agent: GAME-GMC-research/1.0`.

## Contenu

353 `way`, 0 `relation`, 0 `node` isolé : 306 bâtiments, 39 tronçons routiers (7 primary, 20 residential, 5 service, 4 tertiary, 3 unclassified), 8 tronçons `railway=rail`. Aucun chemin piéton.

## Fichiers dérivés

- `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_osm_carre600_2026-12-18.geojson` : conversion GeoJSON, non découpée.
- `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_wgs84.geojson` et `..._local_m.geojson` : découpés au carré, le second en mètres locaux.

Ces fichiers dérivés restent soumis à l'ODbL.

## Règle

Ne pas modifier ce dossier.
