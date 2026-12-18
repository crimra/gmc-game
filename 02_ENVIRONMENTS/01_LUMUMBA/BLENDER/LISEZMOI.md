# Blockout Blender du niveau Lumumba

`lumumba_blockout.blend` est **généré** par `09_TOOLS/BLENDER/build_lumumba_blockout.py`. Ne pas le retoucher à la main : toute modification serait perdue à la régénération. Le travail manuel se fera plus tard dans un fichier séparé qui lie (link) celui-ci.

`lumumba_blockout.blend1` : copie de sauvegarde automatique de la toute première génération (2026-12-19), créée par Blender avant que le script ne désactive ces copies. Sans valeur, supprimable avec l'accord du responsable.

## Contenu (génération du 2026-12-19)

| Collection | Objets | Contenu |
|---|---|---|
| `LUMUMBA_TERRAIN` | 1 | Sol plat 600 x 600 m (aucune donnée d'altitude : `APPROXIMATE`) |
| `LUMUMBA_ROUTES` | 39 | Rubans à l'axe OSM, largeur par catégorie |
| `LUMUMBA_RAIL` | 8 | Rubans de 3 m par voie |
| `LUMUMBA_BATIMENTS` | 306 | Empreintes OSM extrudées à 6 m |
| `LUMUMBA_VEGETATION`, `LUMUMBA_MOBILIER`, `LUMUMBA_COLLISIONS`, `LUMUMBA_GAMEPLAY` | 0 | Prévues, volontairement vides |
| `LUMUMBA_APERCU` | 3 | Caméras et soleil pour les aperçus |

Total : 5 596 triangles, 354 objets. Unités métriques, 1 unité = 1 m. Repère : origine sur la gare (-4.8011346, 11.8399049), x est, y nord.

## Statuts

Chaque objet porte en propriétés personnalisées : `osm_id`, `nom`, `statut_geometrie` (VERIFIED, source OSM, non vérifié terrain), `hauteur_m` / `largeur_m` et leur statut `APPROXIMATE`. Les couleurs des matériaux sont `ARTISTIC`.

## Ce que ce blockout n'est pas

- Pas de hauteur réelle : tous les bâtiments font 6 m.
- Pas de trottoirs, chemins, végétation, mobilier : absents d'OSM (voir `00_PRODUCTION/REPORTS/LACUNES_LUMUMBA.md`).
- Pas encore optimisé pour mobile : 354 objets séparés ; à fusionner par catégorie avant export moteur.
- Les intersections de routes se superposent simplement (pas de raccord propre).

## Régénération

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python 09_TOOLS/BLENDER/build_lumumba_blockout.py -- 09_TOOLS/BLENDER/blockout_lumumba_params.json --force
```

Paramètres : `09_TOOLS/BLENDER/blockout_lumumba_params.json`. Aperçus : `00_PRODUCTION/REPORTS/blockout_lumumba_apercu_perspective.png` et `..._dessus.png`.

Données © contributeurs OpenStreetMap, ODbL.
