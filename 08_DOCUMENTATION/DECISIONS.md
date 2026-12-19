# Registre des décisions

Mise à jour : 2026-12-18

| Sujet | État | Décision / note |
|---|---|---|
| Priorité géographique | Décidé | Les routes, intersections, emprises bâties et voies ferrées doivent venir de sources vérifiables. |
| Statuts de provenance | Décidé | Étiqueter `VERIFIED`, `APPROXIMATE` ou `ARTISTIC`. |
| Référence gare CFCO | Référence communiquée | -4.8011346, 11.8399049, pas vérifiée indépendamment dans cet audit. |
| Rayon 350 m | À valider | Périmètre initial de collecte uniquement, pas limite définitive du niveau. |
| Emprise 600 x 600 m | À valider | Hypothèse à contrôler visuellement sur carte. |
| Moteur | À valider | Unity recommandé pour mobile dans les instructions, sans décision finale; Unreal reste possible. |
| Licence géographique | Contrainte | Privilégier OpenStreetMap pour les géométries exploitables, respecter ODbL, attribution et conditions applicables. |
| Modélisation géographique | Pas commencée | Attendre validation du périmètre et inspection des données OSM. |
| Réutilisation de Google Maps | Contrainte | Référence visuelle manuelle seulement, ne pas aspirer ni réutiliser tuiles, modèles ou images sans autorisation. |
| Provenance de `export.geojson` | Établie (fichier) | overpass-turbo, OSM, ODbL, horodatage 2026-12-18T21:59:04Z, SHA-256 a4d173e3...61f4. Requête d'origine non conservée. |
| Nature de `export.geojson` | Déduction `APPROXIMATE` | Collecte d'environ 350 m autour de la gare ; l'étendue de 3,8 km vient des voies longues non découpées. |
| Hauteurs des bâtiments | Contrainte | Absentes d'OSM dans cet export. Toute hauteur sera `APPROXIMATE` ou `ARTISTIC` jusqu'à référence documentée. |
| Outil de blockout | Disponible | Blender 5.3.0 installé dans `/Applications`. Pas d'installation SIG sans accord. |
| Système de coordonnées | À valider | Proposition : UTM 33 Sud (EPSG:32733) ou repère local en mètres centré sur la gare. |
| Rattachement « Lumumba » | À valider | Confirmer si le niveau couvre l'arrondissement 1 E. P. Lumumba ou seulement les abords de la gare CFCO. |
| Emprise du niveau Lumumba | **Décidé** (2026-12-18, responsable du projet) | Carré 600 x 600 m, côtés nord-sud / est-ouest, centré sur -4.8011346, 11.8399049. bbox approx. S -4.8038477, O 11.8372005, N -4.7984215, E 11.8426093. Remplace les lignes « Rayon 350 m » et « Emprise 600 x 600 m » ci-dessus. |
| Requête `lumumba_350m.overpassql` | **Validée et exécutée** (2026-12-18) | Archivée dans `01_REFERENCES/OSM/2026-12-18_overpass_api_ref_350m/`. Couvre 93,3 % du carré seulement. |
| Requête `lumumba_carre600_bbox.overpassql` | À valider | Complète les coins du carré. Non exécutée. |
| Chemins piétons | Constat | Aucun `footway`, `path`, `track` dans OSM sur la zone au 2026-12-18. Tout chemin ajouté sera `APPROXIMATE` (relevé) ou `ARTISTIC`. |
| Requête `lumumba_carre600_bbox.overpassql` | **Validée et exécutée** (2026-12-19) | Archivée dans `01_REFERENCES/OSM/2026-12-18_overpass_api_carre600/`. Remplace la ligne « À valider » ci-dessus. |
| Système de coordonnées | **Décidé** (2026-12-19, responsable du projet) | Repère local métrique : origine -4.8011346, 11.8399049 ; x = est, y = nord ; x = (lon - lon0) x 110 931,462 ; y = (lat - lat0) x 110 582,085 (séries WGS84 à cette latitude). `APPROXIMATE`, erreur < 0,05 % sur l'emprise. Remplace la ligne « À valider » ci-dessus. Origine Blender = ce point. |
| Découpe des bâtiments | Décidé (règle technique) | Les bâtiments ne sont jamais coupés au bord de l'emprise : gardés entiers et marqués `gmc:emprise = chevauche` (41 cas). Voies et rail coupés au bord. |
| Hauteur provisoire et largeurs de voie | À valider (T20) | Nécessaires avant le blockout ; seront `APPROXIMATE`. |
| Hauteur provisoire des bâtiments | **Décidé** (2026-12-19, responsable, T20) | 6 m pour tous (environ 2 niveaux) en attendant les photos. `APPROXIMATE`. |
| Largeurs de voie | **Décidé** (2026-12-19, responsable, T20) | primary 14 m ; secondary et tertiary 10 m ; unclassified et residential 7 m ; service 4 m. `APPROXIMATE`. Fichier : `09_TOOLS/BLENDER/blockout_lumumba_params.json`. |
| Largeur de rail | À valider (T21) | 3 m par voie, proposé par l'assistant. `APPROXIMATE`. |
| Sol | Contrainte | Sol plat à z = 0 : aucune donnée d'altitude utilisée. `APPROXIMATE`. |
| Fichier `.blend` du blockout | Décidé (règle technique) | Généré par script, régénérable, jamais retouché à la main ; le travail manuel se fera dans un fichier séparé qui le lie. |
| Largeur de rail | **Décidé** (2026-12-19, responsable, T21) | 3 m par voie. `APPROXIMATE`. Remplace la ligne « À valider » ci-dessus. |
| Blockout Lumumba v1 | **Validé** (2026-12-19, responsable, T22) | Échelle et lisibilité acceptées. Base pour la suite (collisions, optimisation, détail des bâtiments emblématiques). |
| Moteur de jeu | **Décidé** (2026-12-19, responsable, T16) | Unity, cible mobile. Remplace la ligne « Moteur : À valider » ci-dessus. Export prévu en FBX depuis Blender (T23). |
| Photos de référence | Règle (2026-12-19) | Uniquement des photos propres ou cédées par écrit, prises depuis l'espace public ou avec autorisation ; GPS conservé ; logos de marque non réutilisables sans accord. Voir `01_REFERENCES/PHOTOS/LUMUMBA/FICHE_PRISE_DE_VUE.md`. |
| Préparation mobile | Décidé (règle technique, T23) | Visuel regroupé par catégorie ; bâtiments nommés séparés (à remplacer par des modèles détaillés) ; collisions séparées préfixées `COL_`, non convexes statiques ; origines à (0, 0, 0). |
| Limites de jeu | Décidé (règle technique, T23) | 4 murs invisibles de 10 m en bord d'emprise : élément technique de gameplay, pas géographique. |
| Axes d'export FBX | À vérifier (T24) | forward -Z, up Y, unités FBX ; correspondance attendue Unity x = est, z = nord, non testée dans Unity. |
| Axes d'export FBX | **Vérifié** (2026-12-19, responsable, T24) | forward -Z, up Y : dans Unity x = est, z = nord, sans miroir (CFCO à x +322, z +160). Remplace la ligne « À vérifier » ci-dessus. |
| Attribution OSM | Proposé (T17, 2026-12-19) | Mention courte au démarrage + mention complète dans Crédits et À propos avec lien openstreetmap.org/copyright. Textes : `06_UI_UX/ATTRIBUTION_OSM.md`. Formulation française = choix du projet, non couvert par les règles OSMF consultées. |
| Partage à l'identique ODbL | Point ouvert (T25) | Ne pas livrer de GeoJSON dans le jeu ; statut des maillages du jeu à faire valider par un juriste avant publication. |
| Versionnage | **Décidé** (2026-12-19, responsable, T18) | Dépôt Git local, branche `main`. Exclus : `gh/`, zip doublon, `.blend1`, photos de terrain (Git LFS à envisager), caches Unity. Un commit par tâche terminée. |
| Plateforme cible | **Décidé** (2026-12-19, responsable) | Jeu **dans le navigateur, téléphone en priorité** (tactile, écran portrait ou paysage). Rappel du responsable, absent des documents jusque-là. |
| Moteur de jeu | **Décidé** (2026-12-19, responsable, T28) | **Three.js** (0.160.0), web natif. Remplace la ligne « Unity, cible mobile » ci-dessus. Raisons : chargement léger sur navigateur mobile, rien à installer, testable directement. Blockout exporté en glTF (`.glb`) depuis Blender. Le paquet Unity T27 est conservé mais abandonné. |
| Axes glTF / Three.js | **Vérifié** (2026-12-19, T28) | Export glTF y vers le haut : dans Three.js x = est, y = haut, z = sud (nord = -z). Contrôlé dans le navigateur : collision contre la gare et mur invisible ouest à x = -300. |
