# Fiche source : extraction Overpass, rayon 350 m autour du point de référence

| Champ | Valeur |
|---|---|
| Fichier brut | `overpass_reponse_brute.json` (réponse Overpass JSON non modifiée, lecture seule) |
| SHA-256 | voir `SHA256SUMS` (`2b16102f...c81bae`) |
| Requête | `requete_executee.overpassql`, copie exacte de `09_TOOLS/OVERPASS_QUERIES/lumumba_350m.overpassql`, validée par le responsable du projet le 2026-12-18 |
| Serveur | https://overpass-api.de/api/interpreter, `Overpass API 0.7.62.11 87bfad18` |
| Exécution | 2026-12-18 22:41:28 GMT (en-tête HTTP `date`, voir `entetes_http.txt`) |
| État de la base OSM | `timestamp_osm_base` = `2026-12-18T22:39:35Z` |
| Licence | OpenStreetMap, ODbL 1.0. Attribution : « © les contributeurs d'OpenStreetMap » |

## Contenu

369 `way`, 0 `node` isolé, 0 `relation`. Chaque objet porte `version`, `timestamp`, `changeset`, `user` (sortie `out meta geom`).

- 316 bâtiments.
- 45 tronçons routiers : 25 `residential`, 7 `primary`, 6 `service`, 4 `tertiary`, 3 `unclassified`.
- 8 tronçons `railway=rail`.
- Aucun `footway`, `path`, `track` ou `steps` : la requête les demandait, ils ne sont donc pas cartographiés dans OSM sur cette zone à cette date.

## Comparaison avec `../2026-12-18_overpass_turbo_gare_350m/export.geojson`

- 335 objets communs, 34 nouveaux, 21 absents.
- Les absents sont tous entre 350 et 387 m du point de référence, côté sud-est ; les nouveaux entre 317 et 350 m, côté nord-ouest. Aucun objet commun n'a été modifié dans OSM entre les deux extractions.
- Interprétation (`APPROXIMATE`) : l'export d'origine était centré environ 300 m plus au sud-est. Les écarts sont des effets de bord du cercle, pas des changements de données.

## Limite connue

Le niveau retenu est un carré de 600 × 600 m. Ses coins sont à 424 m du centre : le cercle de 350 m ne couvre que 93,3 % du carré. Une extraction complémentaire par emprise rectangulaire est nécessaire (`09_TOOLS/OVERPASS_QUERIES/lumumba_carre600_bbox.overpassql`, à valider).

## Règle

Ne pas modifier ce dossier.
