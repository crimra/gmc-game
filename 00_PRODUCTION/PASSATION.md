# Passation : reprendre le travail

Dernière mise à jour : 2026-12-19
Écrit pour qu'une nouvelle session (application Claude, Codex ou autre) reprenne sans l'historique de la conversation.

## 1. À lire d'abord, dans cet ordre

1. `AGENTS.md` : règles du projet (non négociables).
2. Ce fichier.
3. `00_PRODUCTION/PLANNING/TACHES.md` : liste des tâches avec leur état.
4. `08_DOCUMENTATION/DECISIONS.md` : décisions prises et en attente.
5. `00_PRODUCTION/JOURNAL_DE_TRAVAIL.md` : historique daté.

## 2. Où en est le projet (2026-12-19, blockout importé dans Unity)

- Niveau 1 Lumumba : emprise **carré 600 x 600 m** centré sur la gare (-4.8011346, 11.8399049) ; repère local en mètres, origine à ce point.
- Données OSM du carré extraites, archivées, découpées, projetées : `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_local_m.geojson`.
- **Blockout Blender généré** : `02_ENVIRONMENTS/01_LUMUMBA/BLENDER/lumumba_blockout.blend` (306 bâtiments extrudés à 6 m, 39 voies, 8 rails, sol plat ; 5 596 triangles). Généré par script, ne pas retoucher à la main. Voir le `LISEZMOI.md` de ce dossier.
- **Export Unity** : `02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/lumumba_blockout_unity.fbx` (13 objets visuels, 3 collisions). Orientation vérifiée dans Unity par le responsable (T24 : CFCO à x +322, z +160).
- Aucune hauteur réelle, aucun chemin piéton, aucune largeur réelle de voie : tout cela est `APPROXIMATE`. Lacunes : `00_PRODUCTION/REPORTS/LACUNES_LUMUMBA.md`.

## 3. Décisions et travaux en attente

- **T13** : prise de vue terrain des 8 bâtiments nommés avec `01_REFERENCES/PHOTOS/LUMUMBA/FICHE_PRISE_DE_VUE.md` (le parcours inclut le contrôle du coin sud-ouest, **T19**).
- **T15** : « Lumumba » = arrondissement 1 ou abords de la gare ?
- **T25** : validation juridique ODbL avant toute publication du jeu (voir `06_UI_UX/ATTRIBUTION_OSM.md`).

## 4. Carte des fichiers

| Chemin | Contenu | Modifiable ? |
|---|---|---|
| `01_REFERENCES/OSM/2026-12-18_overpass_turbo_gare_350m/` | Export d'origine (overpass-turbo), copie de `export.geojson` | Non, archive |
| `01_REFERENCES/OSM/2026-12-18_overpass_api_ref_350m/` | Réponse Overpass brute + requête + SHA256SUMS | Non, archive |
| `02_ENVIRONMENTS/01_LUMUMBA/GIS/` | GeoJSON converti (WGS84, non découpé) | Régénérable par script |
| `09_TOOLS/OVERPASS_QUERIES/` | Requêtes Overpass | Oui, avec validation |
| `09_TOOLS/GIS/overpass_to_geojson.py` | Réponse Overpass vers GeoJSON | Oui |
| `09_TOOLS/GIS/render_control_map.py` | Carte de contrôle SVG (`--sans-cercle`, `--half`) | Oui |
| `09_TOOLS/GIS/clip_project_local.py` | Découpe au carré + projection en mètres locaux | Oui |
| `09_TOOLS/BLENDER/build_lumumba_blockout.py` + `blockout_lumumba_params.json` | Génération du blockout Blender (`--force` pour régénérer) | Oui |
| `02_ENVIRONMENTS/01_LUMUMBA/BLENDER/` | Blockout généré | Régénérable, ne pas éditer |
| `09_TOOLS/BLENDER/export_lumumba_unity.py` | Préparation mobile et export FBX Unity (`--force`) | Oui |
| `02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/` | FBX Unity, scène préparée, inventaire JSON | Régénérable, ne pas éditer |
| `00_PRODUCTION/REPORTS/` | Audits et cartes de contrôle | Ajouter, ne pas réécrire l'historique |
| `export.geojson` (racine) | Original de l'utilisateur | Ne pas toucher |
| `gh/`, `test-jeu.html`, `TRACABILITE_JEU_RETROUVE_LE_25.md` | Campagne Noël « Retrouve le 25 », projet distinct | Ne pas toucher |

## 5. Procédure de nouvelle extraction (modèle utilisé pour T07 / T09)

Depuis la racine du projet, dans un terminal macOS :

```sh
D="01_REFERENCES/OSM/$(date -u +%Y-%m-%d)_overpass_api_carre600"
mkdir "$D"   # si cette ligne affiche une erreur (dossier existant), S'ARRÊTER : ne rien écraser
curl -sS --fail --max-time 120 -A "GAME-GMC-research/1.0" \
  --data-urlencode data@09_TOOLS/OVERPASS_QUERIES/lumumba_carre600_bbox.overpassql \
  -D "$D/entetes_http.txt" -o "$D/overpass_reponse_brute.json" \
  https://overpass-api.de/api/interpreter
cp 09_TOOLS/OVERPASS_QUERIES/lumumba_carre600_bbox.overpassql "$D/requete_executee.overpassql"
(cd "$D" && shasum -a 256 overpass_reponse_brute.json requete_executee.overpassql > SHA256SUMS)
chmod a-w "$D"/overpass_reponse_brute.json "$D"/requete_executee.overpassql "$D"/entetes_http.txt
python3 -I 09_TOOLS/GIS/overpass_to_geojson.py "$D/overpass_reponse_brute.json" \
  "02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_osm_carre600_$(date -u +%Y-%m-%d).geojson"
python3 -I 09_TOOLS/GIS/render_control_map.py \
  "02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_osm_carre600_$(date -u +%Y-%m-%d).geojson" \
  "00_PRODUCTION/REPORTS/carte_controle_lumumba_carre600.svg"
```

Ensuite :
- Vérifier que le JSON n'a pas de champ `remark` (sinon erreur ou dépassement de délai côté serveur).
- Rédiger `SOURCE.md` dans `$D` sur le modèle de `2026-12-18_overpass_api_ref_350m/SOURCE.md`.
- Vérifier sur la carte que les 4 coins du carré contiennent des données.

## 6. Outils sur l'ordinateur

- Blender 5.3.0 : `/Applications/Blender.app/Contents/MacOS/Blender`, pas accessible par son seul nom dans le terminal.
- Python 3.9.6 système, sans shapely, pyproj ni geopandas. Les scripts n'utilisent que la bibliothèque standard.
- `curl`, `jq`, `git`, Node.js 24.
- Absents : QGIS, GDAL, osmium, Homebrew. Ne rien installer sans accord.

## 7. Règles de traçabilité à respecter

- Toute tâche commencée ou terminée : mettre à jour `TACHES.md` (état, date) **et** ajouter une entrée datée dans `JOURNAL_DE_TRAVAIL.md`.
- Le projet est sous **Git** (dépôt local, branche `main`, depuis le 2026-12-19). Après chaque tâche terminée : `git add -A` puis un commit dont le message cite l'identifiant de tâche (ex. « T14 : hauteurs réelles »). `gh/` et les photos `.jpg/.heic/.png` de `01_REFERENCES/PHOTOS/` sont exclus (voir `.gitignore`). Dépôt distant public : https://github.com/crimra/gmc-game, envoi par `git push` (SSH, compte `crimra`, alias `github-crimra`). Ne jamais y publier les fichiers de la campagne de Noël (`TRACABILITE_JEU_RETROUVE_LE_25.md`, `test-jeu.html`), exclus par `.gitignore`.
- Toute décision : nouvelle ligne dans `DECISIONS.md`, sans effacer les anciennes (on écrit qu'une ligne en remplace une autre).
- Toute donnée externe : dossier daté dans `01_REFERENCES/`, fichier brut non modifié en lecture seule, SHA-256, `SOURCE.md` (source, date, licence, limites).
- Statuts `VERIFIED` / `APPROXIMATE` / `ARTISTIC` sur toute géométrie ou mesure.
- Ne jamais supprimer, déplacer ou écraser un fichier existant sans accord.

## 8. Préférences du responsable

- Réponses en français, sans tirets longs.
- Questions sous forme de choix courts à cocher.
- Annoncer le coût avant toute génération payante.
