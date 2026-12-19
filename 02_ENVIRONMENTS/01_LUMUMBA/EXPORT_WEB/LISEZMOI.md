# Export web du blockout Lumumba (T28)

Fichiers **générés** par `09_TOOLS/BLENDER/export_lumumba_web.py` depuis `../EXPORT_UNITY/lumumba_unity_prep.blend` (lu sans être modifié). Ne pas les retoucher à la main.

| Fichier | Rôle |
|---|---|
| `lumumba_blockout.glb` | Quartier au format glTF binaire, chargé par `04_GAMEPLAY/PROTOTYPE_WEB/` |
| `lumumba_blockout_web_contenu.json` | Inventaire : objets, triangles, empreinte SHA-256 de la source |

Contenu : mêmes 16 objets que l'export Unity (13 `VIS_*` visuels, 3 `COL_*` collisions, cachés dans le jeu). Couleurs `ARTISTIC` recopiées dans les matériaux au moment de l'export.

Axes dans Three.js : **x = est, y = haut, z = sud (nord = -z)**, mètres, origine = point de référence de la gare. Vérifié dans le navigateur le 2026-12-19.

Licence : géométrie dérivée d'OpenStreetMap, © les contributeurs d'OpenStreetMap, ODbL 1.0.

## Régénération

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python 09_TOOLS/BLENDER/export_lumumba_web.py -- --force
```
