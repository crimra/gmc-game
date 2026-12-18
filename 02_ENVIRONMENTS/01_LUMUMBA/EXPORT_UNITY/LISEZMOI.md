# Export Unity du blockout Lumumba (T23)

Fichiers **générés** par `09_TOOLS/BLENDER/export_lumumba_unity.py` à partir de `02_ENVIRONMENTS/01_LUMUMBA/BLENDER/lumumba_blockout.blend` (lu sans être modifié). Ne pas les retoucher à la main.

| Fichier | Rôle |
|---|---|
| `lumumba_blockout_unity.fbx` | **À importer dans Unity** |
| `lumumba_unity_prep.blend` | Scène préparée, pour contrôle dans Blender |
| `lumumba_blockout_unity_contenu.json` | Inventaire : objets, triangles, identifiants OSM inclus dans chaque objet |

## Contenu (génération du 2026-12-19)

| Objet | Triangles | Rôle |
|---|---|---|
| `VIS_TERRAIN` | 2 | Sol plat 600 x 600 m |
| `VIS_ROUTES_PRINCIPALES` | 84 | primary et tertiary regroupées |
| `VIS_ROUTES_SECONDAIRES` | 204 | autres voies regroupées |
| `VIS_RAIL` | 86 | 8 voies ferrées regroupées |
| `VIS_BATIMENTS_GENERIQUES` | 4 944 | 298 bâtiments regroupés en un seul objet |
| `VIS_BAT_NOMME_*` (8 objets) | 276 au total | Gare, CFCO, Préfecture, Grande Poste, Chambre de Commerce, LCB BANK, MTN, Yes Club : séparés pour être remplacés par des modèles détaillés |
| `COL_SOL` | 2 | Collision du sol |
| `COL_BATIMENTS` | 5 220 | Collision de tous les bâtiments (empreintes extrudées) |
| `COL_LIMITES_EMPRISE` | 48 | 4 murs invisibles de 10 m en bord d'emprise. **Élément technique de jeu, pas géographique** |

Visuel : 5 596 triangles, 13 objets, 7 matériaux (couleurs `ARTISTIC`). Avant : 354 objets séparés.
Collisions : 5 270 triangles, 3 objets, sans matériau.
Origine de tous les objets : (0, 0, 0) = point de référence de la gare. Unités : mètres, échelle 1.

## Importer dans Unity

1. Glisser `lumumba_blockout_unity.fbx` dans le dossier `Assets` du projet Unity.
2. Dans l'inspecteur du modèle, onglet **Model** : Scale Factor 1, **Convert Units** coché, **Generate Colliders décoché** (les collisions sont fournies à part). Cliquer sur Apply.
3. Glisser le modèle dans la scène, en position (0, 0, 0), rotation (0, 0, 0).
4. Pour chaque objet `COL_*` : retirer le composant **Mesh Renderer**, ajouter un **Mesh Collider** (non convexe, statique).
5. Marquer les objets `VIS_*` comme **Static** (éclairage et regroupement).

## Vérification d'orientation

**Vérifiée le 2026-12-19 par le responsable dans Unity : CFCO à x +322, z +160. Orientation correcte (x = est, z = nord), pas de miroir.** Procédure conservée pour les futurs exports :

Sélectionner `VIS_BAT_NOMME_way_644753390_CFCO` et lire le centre de son encadrement (Bounds) :

- **Attendu** : x proche de +322, z proche de +160 (x = est, z = nord), hauteur y de 0 à 6.
- Si x est négatif (environ -322) : la scène est en miroir est-ouest. Me le signaler, je corrigerai les réglages d'axes de l'export.
- Si la CFCO est vers x ≈ -322, z ≈ -160 : rotation de 180°. Même chose, me le signaler.

Repère de contrôle : le centre de la gare doit être près de x = +29, z = -20.

## Limites connues

- Les 41 bâtiments qui débordent du carré dépassent un peu des murs invisibles (jusqu'à 62 m) : ils restent visibles mais hors d'atteinte.
- Aucune coordonnée de texture (UV) : Unity peut générer les UV d'éclairage (option **Generate Lightmap UVs** dans l'onglet Model).
- Hauteurs toutes à 6 m, largeurs de voie estimées (`APPROXIMATE`).

## Régénération

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python 09_TOOLS/BLENDER/export_lumumba_unity.py -- --force
```

Données © contributeurs OpenStreetMap, ODbL. L'attribution devra figurer dans les crédits du jeu (T17).
