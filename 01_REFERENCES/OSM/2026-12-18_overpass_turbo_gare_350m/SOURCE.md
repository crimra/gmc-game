# Fiche source : export OSM autour de la gare de Pointe-Noire

| Champ | Valeur |
|---|---|
| Fichier | `export.geojson` (copie intacte, lecture seule) |
| Original | `export.geojson` à la racine du projet, conservé en place |
| SHA-256 | `a4d173e399277370c0abbb46a51ad211d50fdb8f0ba5e0bff82a4e86f23d61f4` (identique à l'original, vérifié le 2026-12-18) |
| Taille | 289 952 octets |
| Générateur | `overpass-turbo` (champ `generator` du fichier) |
| Horodatage des données | `2026-12-18T21:59:04Z` (champ `timestamp`, état de la base OSM du serveur Overpass) |
| Archivage | 2026-12-18 |
| Source | OpenStreetMap, www.openstreetmap.org |
| Licence | Open Database License (ODbL) 1.0 |
| Attribution requise | « © les contributeurs d'OpenStreetMap », lien vers https://www.openstreetmap.org/copyright |

## Requête

Le texte exact de la requête n'a pas été conservé. D'après l'analyse des distances (`00_PRODUCTION/REPORTS/AUDIT_2026-12-18.md`), il s'agit très probablement d'une sélection `around:350` près de la gare, avec sortie géométrique complète des voies (`APPROXIMATE`, déduction).
Requête reproductible proposée : `09_TOOLS/OVERPASS_QUERIES/lumumba_350m.overpassql`.

## Contenu

356 voies (`way`) : 308 bâtiments, 40 tronçons routiers, 8 tronçons ferroviaires. Pas de `node`, pas de `relation`, pas de hauteurs de bâtiments.

## Limites

- Les données OSM sont contributives : présence dans OSM ne veut pas dire `VERIFIED` sur le terrain.
- Les voies longues ne sont pas découpées (étendue totale 3,8 × 3,9 km).
- Toute œuvre dérivée de la base (GeoJSON nettoyé, données d'import Blender) reste soumise à l'ODbL. L'attribution OSM devra figurer dans les crédits du jeu.

## Règle

Ne pas modifier ce dossier. Tout traitement produit un nouveau fichier ailleurs.
