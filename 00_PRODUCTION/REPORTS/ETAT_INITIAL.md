# Rapport d'audit initial

Date de l'audit : 2026-12-18
Périmètre : racine du projet GAME GMC dans Documents.

## Instructions examinées

Le fichier `AGENTS.md` a été lu intégralement. Il établit que la géographie réelle de Pointe-Noire est prioritaire, que les géométries doivent provenir de sources vérifiables et que les états `VERIFIED`, `APPROXIMATE` et `ARTISTIC` doivent être distingués. Aucune empreinte bâtie ne doit être inventée. Il prescrit l'archivage des données brutes, la traçabilité des sources/licences/dates, le respect de l'ODbL pour OSM, ainsi qu'une validation visuelle avant blockout Blender. Le périmètre de collecte initial de 350 m autour de la gare n'est pas une limite de niveau validée. Le périmètre 600 x 600 m reste une hypothèse. Le choix Unity ou Unreal n'est pas arrêté.

## Fichiers présents

- `AGENTS.md` : instructions et pipeline du projet.
- `TRACABILITE_JEU_RETROUVE_LE_25.md` : concept de campagne et historique de production.
- `GAME_GMC_Codex_instructions.zip` : archive d'instructions, contenu non extrait dans le cadre de cet audit.
- `test-jeu.html` : prototype de jeu existant, à traiter comme prototype visuel, pas comme reconstruction géographique validée.
- `gh/` : présentations de campagne, visuels de produits et mascotte, logo et planche de poses `Planche de poses du héros éléphant GMC.png`.
- `.DS_Store` : métadonnées système.

Aucun dossier de production `00_PRODUCTION`, `01_REFERENCES`, `02_ENVIRONMENTS`, `03_CHARACTERS`, `04_GAMEPLAY`, `05_AUDIO`, `06_UI_UX`, `07_BUILD_EXPORTS`, `08_DOCUMENTATION` ou `09_TOOLS` n'était présent au début de l'audit. L'arborescence conforme aux instructions vient d'être initialisée.

## Requête géographique

La requête attendue `09_TOOLS/OVERPASS_QUERIES/lumumba_350m.overpassql` est absente. Aucune extraction OSM n'a été lancée et aucun modèle géographique n'a été créé.

## Outils détectés

Disponibles dans l'environnement : Git, Node.js v24.16.0, npm, npx, pnpm (outil de repli), Python 3 et pip3.

Non détectés dans le PATH : Blender, Godot, Unity, Yarn et Bun. Cette détection PATH ne prouve pas l'absence de ces logiciels de l'ordinateur. Aucun outil SIG (QGIS, ogr2ogr, GDAL) n'a été détecté dans cette vérification ciblée.

## État géographique

Point de référence de gare fourni par `AGENTS.md` : latitude -4.8011346, longitude 11.8399049. Cela demeure une référence communiquée, pas une vérification indépendante effectuée pendant cet audit. La zone précise à reconstruire, ses limites, le système local et les données OSM archivées restent à établir.

## Prochaines actions

1. Confirmer le périmètre du niveau Lumumba sur une carte et décider si 350 m reste seulement une collecte initiale ou si un autre contour est retenu.
2. Créer et relire la requête Overpass dédiée, vérifier bâtiments, voies routières, chemins et chemin de fer, puis documenter la date, la source et les limites.
3. Une fois le périmètre approuvé, extraire les seules données nécessaires et archiver la réponse brute sans modification.
4. Convertir les données en GeoJSON ou GeoPackage avec un système de coordonnées et une transformation locale documentés.
5. Contrôler les géométries sur carte, relever les lacunes et consigner chaque élément comme `VERIFIED`, `APPROXIMATE` ou `ARTISTIC`.
6. Après contrôle géographique, préparer le plan 2D géoréférencé puis le blockout Blender. Les détails de bâtiments emblématiques nécessitent des références photographiques.
7. Valider le moteur mobile et le budget technique avant le pipeline d'export.

## Limites de l'audit

Aucune source géographique externe n'a été consultée pendant cet audit. Les routes, bâtiments, voies ferrées et coordonnées n'ont donc pas été vérifiés. Aucun fichier existant n'a été supprimé ni remplacé.
