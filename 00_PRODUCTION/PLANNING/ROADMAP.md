# Roadmap GAME GMC

Mise à jour : 2026-12-18

## Principes

La reconstruction de Pointe-Noire doit suivre des données géographiques vérifiables. Ne pas inventer les routes, intersections, voies ferrées ou empreintes de bâtiments. Documenter sources, dates, licences, limites et statuts `VERIFIED`, `APPROXIMATE`, `ARTISTIC`. Aucune modélisation fictive ou automatique avant validation du périmètre et inspection des données.

## Étapes

| État | Étape | Sortie / critère |
|---|---|---|
| En cours | Définir le périmètre Lumumba autour de la gare CFCO | Limite approuvée sur carte, emprise et système de coordonnées décidés |
| À faire | Préparer la requête Overpass de collecte initiale | `09_TOOLS/OVERPASS_QUERIES/lumumba_350m.overpassql`, revue avant exécution |
| Bloqué par périmètre | Extraire et archiver OSM | Réponse brute inchangée, date, source, licence et paramètres consignés |
| À faire | Convertir et contrôler les géométries | GeoJSON ou GeoPackage, contrôle visuel, lacunes et statuts renseignés |
| À faire | Produire le plan géoréférencé 2D | Réseau viaire, empreintes et rail issus des données contrôlées |
| À faire | Réaliser le blockout Blender | Unités métriques, repère local documenté, collections séparées, aucune empreinte inventée |
| À faire | Documenter les bâtiments emblématiques | Références photographiques fiables avant détail architectural |
| À valider | Choisir le moteur de jeu | Décision explicite Unity ou Unreal, cible mobile et budgets fixés |
| À faire | Optimiser puis exporter | Collisions distinctes, matériaux et performances mobiles évalués |

## État initial

Audit initial consigné dans `00_PRODUCTION/REPORTS/ETAT_INITIAL.md`. La requête `lumumba_350m.overpassql` est absente. Aucun téléchargement, contrôle cartographique ou modèle géographique n'a encore été effectué dans cette tâche.

## Prochaine action immédiate

Valider le périmètre géographique de Lumumba sur carte, notamment la relation entre le rayon initial de collecte de 350 m et l'hypothèse de niveau de 600 x 600 m. Ensuite seulement, écrire et relire la requête Overpass avant toute extraction.

## Mise à jour après arrivée de `export.geojson`

Le contrôle structurel est consigné dans `00_PRODUCTION/REPORTS/CONTROLE_EXPORT_GEOJSON.md`. L'export contient 356 entités (308 polygones, 48 lignes) et couvre environ 3.83 x 3.90 km selon un calcul approximatif à latitude moyenne. Cette couverture dépasse le rayon initial de 350 m et l'hypothèse 600 x 600 m. Le GeoJSON ne donne pas de métadonnées globales de provenance, date ou licence; le CRS est seulement inféré depuis l'allure des coordonnées. Étape immédiate : établir la source et la date d'export, puis rendre une carte de contrôle et valider l'emprise. Aucune géométrie n'a été modélisée.

## Actualisation après audit complet (2026-12-18, Claude Code)

Rapport : `00_PRODUCTION/REPORTS/AUDIT_2026-12-18.md`.

Constats nouveaux :
- `export.geojson` porte bien sa provenance : overpass-turbo, données OSM sous ODbL, horodatage `2026-12-18T21:59:04Z`. La requête utilisée n'a pas été conservée.
- L'étendue de 3,8 km vient des voies longues renvoyées en entier (rail, grandes avenues). Les bâtiments sont tous à 387 m ou moins de la gare : il s'agit d'une collecte d'environ 350 m.
- L'empreinte OSM de la gare est à environ 35 m du point de référence.
- Aucun bâtiment n'a de hauteur ni de nombre de niveaux dans OSM.
- Blender 5.3.0 est installé (`/Applications/Blender.app`), hors PATH. QGIS et GDAL sont absents.
- Dossiers `01` à `07` créés, vides.

| État | Étape | Sortie / critère |
|---|---|---|
| Fait | Audit de l'arborescence, des outils et de `export.geojson` | `AUDIT_2026-12-18.md` |
| Fait | Archiver `export.geojson` (copie intacte, SHA-256, fiche source) | `01_REFERENCES/OSM/2026-12-18_overpass_turbo_gare_350m/` |
| Fait, à relire | Écrire la requête Overpass reproductible (non exécutée) | `09_TOOLS/OVERPASS_QUERIES/lumumba_350m.overpassql` |
| Fait | Carte de contrôle locale (cercle 350 m, carré 600 m, gare) | `00_PRODUCTION/REPORTS/carte_controle_lumumba.svg`, script `09_TOOLS/GIS/render_control_map.py` |
| Bloquant | Valider l'emprise du niveau et le rattachement exact à « Lumumba » | Décision dans `DECISIONS.md` |
| À décider | Système de coordonnées (proposition : EPSG:32733 ou repère local centré gare) | Décision dans `DECISIONS.md` |
| Bloqué par emprise | Extraction définitive, découpe, rapport de lacunes | Données brutes archivées, GeoJSON local en mètres |
| Bloqué par données | Script Blender idempotent d'import | `09_TOOLS/BLENDER/` |
| Indépendant | Références photo des 10 bâtiments nommés dans OSM | `01_REFERENCES/PHOTOS/LUMUMBA/` |

Prochaine action immédiate : produire la carte de contrôle et la requête Overpass, puis faire valider l'emprise par le responsable du projet.

Prochaine action immédiate (mise à jour) : le responsable du projet compare `carte_controle_lumumba.svg` avec Google Maps ou le terrain, puis valide l'emprise du niveau et relit la requête Overpass.

## Actualisation : emprise décidée et première extraction (2026-12-18)

- Emprise du niveau : **carré 600 x 600 m centré sur le point de référence** (décision du responsable du projet).
- Requête 350 m validée, exécutée sur overpass-api.de (base OSM du 2026-12-18T22:39:35Z), réponse brute archivée avec SHA-256 : 369 ways, 316 bâtiments, 45 voies, 8 rails, aucun chemin piéton.
- Converti en GeoJSON non découpé : `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_osm_ref350_2026-12-18.geojson`. Carte : `00_PRODUCTION/REPORTS/carte_controle_lumumba_ref350.svg`.
- Limite : le cercle de 350 m ne couvre que 93,3 % du carré, les 4 coins manquent.

| État | Étape | Sortie / critère |
|---|---|---|
| Fait | Emprise du niveau | Carré 600 m, consigné dans `DECISIONS.md` |
| Fait | Extraction 350 m archivée et convertie | `01_REFERENCES/OSM/2026-12-18_overpass_api_ref_350m/` |
| À valider | Extraction complémentaire sur le carré | `09_TOOLS/OVERPASS_QUERIES/lumumba_carre600_bbox.overpassql` |
| À décider | Système de coordonnées et origine locale | Proposition : repère local en mètres, origine au point de référence |
| Bloqué par extraction carré | Découpe au carré, rapport de lacunes | GeoJSON local en mètres + liste des manques |
| Bloqué par données | Script Blender idempotent d'import | `09_TOOLS/BLENDER/` |
| Indépendant | Références photo des bâtiments nommés | `01_REFERENCES/PHOTOS/LUMUMBA/` |

Prochaine action immédiate : valider puis exécuter `lumumba_carre600_bbox.overpassql`, et choisir le système de coordonnées.

Suivi détaillé des tâches : `00_PRODUCTION/PLANNING/TACHES.md`. Reprise : `00_PRODUCTION/PASSATION.md`.

## Actualisation 2026-12-19 : données du niveau prêtes

T07 à T11 terminées : carré 600 m extrait, découpé, projeté en mètres locaux, rapport de lacunes rédigé. Prochaines étapes : T19 (contrôle visuel), T20 (paramètres du blockout), puis T12 (script Blender). Détail : `00_PRODUCTION/PLANNING/TACHES.md`.

## Actualisation 2026-12-19 : blockout Blender

T12 terminée : `02_ENVIRONMENTS/01_LUMUMBA/BLENDER/lumumba_blockout.blend`, généré par script depuis les données OSM (hauteur provisoire 6 m). Prochaines étapes : T19, T21, T22 (validations du responsable), puis T13 (photos) et T16 (moteur).

## Actualisation 2026-12-19 : export Unity

T23 terminée : `02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/lumumba_blockout_unity.fbx` (13 objets visuels, 3 collisions). Prochaines étapes : T24 (import et vérification dans Unity), T13 (prise de vue), T15.

## Actualisation 2026-12-19 : pipeline validé jusqu'à Unity

T24 terminée : orientation vérifiée dans Unity. Prochaine étape : T13 (prise de vue), puis T14 (hauteurs réelles et mise à jour du blockout).

## Actualisation 2026-12-19 : attribution et versionnage

T17 (mentions OSM rédigées) et T18 (dépôt Git) terminées. Avant publication : T25 (validation juridique ODbL) et T26 (mentions dans l'interface).
