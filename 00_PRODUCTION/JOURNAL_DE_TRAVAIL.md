# Journal de travail

## 2026-12-18, audit complet (Claude Code)

- Lu `AGENTS.md` en entier ; vérifié qu'il est identique à la copie du zip.
- Inventorié les 24 fichiers du projet et lu tous les documents existants.
- Analysé `export.geojson` en lecture seule : provenance overpass-turbo / ODbL présente, collecte d'environ 350 m, voies longues non découpées, pas de hauteurs.
- Détecté Blender 5.3.0 dans `/Applications` ; QGIS, GDAL, osmium absents ; aucune installation.
- Créé les dossiers vides `01_REFERENCES`, `02_ENVIRONMENTS`, `03_CHARACTERS/GMC`, `04_GAMEPLAY`, `05_AUDIO`, `06_UI_UX`, `07_BUILD_EXPORTS`.
- Rédigé `00_PRODUCTION/REPORTS/AUDIT_2026-12-18.md` ; ajouté une section à `ROADMAP.md` et 6 lignes à `DECISIONS.md` (contenu existant conservé).
- Aucun fichier supprimé, déplacé ou remplacé. Aucune requête réseau. Aucune modélisation.

## 2026-12-18, actions 1 à 3 de l'audit (Claude Code)

- Archivé une copie de `export.geojson` dans `01_REFERENCES/OSM/2026-12-18_overpass_turbo_gare_350m/` (lecture seule, SHA-256 identique à l'original, original laissé en place) avec la fiche `SOURCE.md`.
- Écrit `09_TOOLS/OVERPASS_QUERIES/lumumba_350m.overpassql` : proposition non exécutée, rayon 350 m, bâtiments (ways et relations), toutes les voies, rail, sortie `out meta geom`.
- Écrit `09_TOOLS/GIS/render_control_map.py` (Python standard, relançable) et produit `00_PRODUCTION/REPORTS/carte_controle_lumumba.svg` : 308 bâtiments, 40 voies, 8 tronçons de rail, 0 ignoré. SVG validé par analyse XML et contrôlé visuellement.
- Observations sur la carte, à confirmer sur une autre source : bâti peu dense à l'ouest du rail par rapport au nord-est (possible lacune OSM) ; le carré 600 m laisse dehors la Présidence et une partie du faisceau ferroviaire au sud-est.
- Aucune requête réseau, aucune modélisation.

## 2026-12-18, emprise décidée et extraction 350 m (Claude Code)

- Décision du responsable : emprise carré 600 x 600 m ; requête 350 m validée.
- Exécuté `lumumba_350m.overpassql` sur overpass-api.de (22:41 GMT). Réponse brute, requête, en-têtes et SHA256SUMS archivés en lecture seule dans `01_REFERENCES/OSM/2026-12-18_overpass_api_ref_350m/` avec `SOURCE.md`.
- Comparaison avec l'export d'origine : 335 communs, 34 nouveaux, 21 absents, tous en bord de cercle ; aucune modification OSM entre les deux. L'export d'origine était centré environ 300 m au sud-est.
- Écrit `09_TOOLS/GIS/overpass_to_geojson.py` ; produit `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_osm_ref350_2026-12-18.geojson` (369 entités) et `carte_controle_lumumba_ref350.svg` (contrôlée visuellement).
- Constat : le cercle couvre 93,3 % du carré ; coins vides. Écrit `lumumba_carre600_bbox.overpassql`, non exécuté, à valider.
- Aucune modélisation.

## 2026-12-19, contrôle des dossiers et passation (Claude Code)

- Contrôle de l'arborescence : conforme à `AGENTS.md`. Empreintes SHA-256 de l'archive vérifiées (OK), copie de `export.geojson` identique à l'original.
- Créé `00_PRODUCTION/PLANNING/TACHES.md` (tâches T01 à T18 avec état et dépendances) et `00_PRODUCTION/PASSATION.md` (reprise sans historique de conversation, procédure T07/T09).
- Créé `LISEZMOI.md` à la racine (point d'entrée) et un `LISEZMOI.md` dans chaque dossier vide (03 à 07) pour décrire son rôle.
- Le responsable poursuit le travail dans l'application et non plus dans ce terminal.
- En attente : T07, T08, T15, T16.

## 2026-12-19, extraction du carré et données du niveau, T07 à T11 (Claude Code, application)

- Décisions du responsable : T07 validée (exécuter la requête du carré), T08 repère local en mètres centré sur la gare.
- T07 : 1re tentative refusée par Overpass (HTTP 406, pas de User-Agent), en-têtes conservés ; 2e tentative réussie (base OSM 2026-12-18T23:15:08Z, pas de remark). Procédure de `PASSATION.md` corrigée (ajout du User-Agent).
- T09 : archive `01_REFERENCES/OSM/2026-12-18_overpass_api_carre600/` (brut, requête, en-têtes, SHA256SUMS, SOURCE.md, lecture seule) ; conversion GeoJSON.
- T10 : écrit `09_TOOLS/GIS/clip_project_local.py` (découpe au carré, projection locale, statuts) ; 306 bâtiments (265 dedans, 41 chevauchent), 47 tronçons de lignes, aucune ligne hors carré. Régénération vérifiée identique au bit près. Rapport `00_PRODUCTION/REPORTS/LACUNES_LUMUMBA.md`.
- T11 : option `--sans-cercle` ajoutée à `render_control_map.py` ; carte `carte_controle_lumumba_carre600.svg` contrôlée visuellement (coins couverts).
- Nouvelles tâches : T19 (contrôle visuel des zones suspectes), T20 (hauteur provisoire et largeurs de voie). T12 (Blender) attend T20.
- Aucune modélisation.

## 2026-12-19, blockout Blender T12 (Claude Code, application)

- Décisions du responsable : T19 contrôle visuel fait par lui (en cours), T20 hauteur 6 m et largeurs 14 / 10 / 7 / 4 m.
- Écrit `09_TOOLS/BLENDER/blockout_lumumba_params.json` et `09_TOOLS/BLENDER/build_lumumba_blockout.py` (Blender 5.3.0 en ligne de commande, scène reconstruite de zéro, refus d'écraser sans `--force`, propriétés de statut sur chaque objet).
- Généré `02_ENVIRONMENTS/01_LUMUMBA/BLENDER/lumumba_blockout.blend` : 306 bâtiments, 39 voies, 8 rails, sol 600 m, 5 596 triangles, 354 objets, 9 collections (4 vides prévues). Contrôle du fichier : unités métriques, aucun doublon de nom, propriétés présentes.
- Aperçus : `00_PRODUCTION/REPORTS/blockout_lumumba_apercu_perspective.png` et `_dessus.png`. Premier rendu corrigé (rayures de profondeur, image sombre) : réglages caméra et couleur, pas de géométrie touchée.
- Blender a créé `lumumba_blockout.blend1` (sauvegarde automatique de la première génération) ; script corrigé pour ne plus en créer ; fichier laissé en place.
- Largeur de rail 3 m proposée, à valider (T21). Nouvelles tâches T21, T22, T23.

## 2026-12-19, validations du blockout (Claude Code, application)

- T21 : largeur de rail 3 m par voie validée par le responsable.
- T22 : blockout `lumumba_blockout.blend` validé par le responsable (échelle et lisibilité OK).
- Restent ouverts : T19 (retour du contrôle visuel), T13 (photos), T15 (périmètre « Lumumba »), T16 (moteur, débloque T23).

## 2026-12-19, choix du moteur et fiche de prise de vue (Claude Code, application)

- T16 : Unity choisi par le responsable. T23 (collisions, regroupement, export FBX) débloquée, en attente d'accord pour démarrer.
- T13 : rédigé `01_REFERENCES/PHOTOS/LUMUMBA/FICHE_PRISE_DE_VUE.md` (règles de droits et d'autorisation, réglages, protocole A à F, tableau des 8 bâtiments avec position, dimensions et orientation des façades calculées depuis OSM, parcours incluant le contrôle T19, nommage des fichiers) et `MODELE_SOURCE_PHOTOS.md`. Prise de vue à faire par le responsable.

## 2026-12-19, préparation mobile et export Unity T23 (Claude Code, application)

- Écrit `09_TOOLS/BLENDER/export_lumumba_unity.py` : ouvre le blockout validé sans l'enregistrer (empreinte SHA-256 vérifiée identique après exécution), regroupe le visuel par catégorie, garde les 8 bâtiments nommés séparés, crée 3 objets de collision, exporte en FBX.
- Sorties dans `02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/` : FBX, scène préparée, inventaire JSON. Visuel 5 596 triangles en 13 objets (contre 354), collisions 5 270 triangles en 3 objets.
- Contrôle par réimport du FBX dans Blender : 16 objets, 7 matériaux, échelle 1, positions conservées, propriétés présentes.
- Non vérifié : orientation dans Unity (Unity indisponible côté assistant). Nouvelle tâche T24 pour le responsable, procédure dans `EXPORT_UNITY/LISEZMOI.md`.

## 2026-12-19, vérification Unity T24 (Claude Code, application)

- Le responsable a importé `lumumba_blockout_unity.fbx` dans Unity : CFCO à x +322, z +160. Orientation correcte, pas de miroir. Réglages d'axes confirmés.
- Pipeline OSM → Blender → Unity validé de bout en bout pour le niveau Lumumba.
- Restent ouvertes : T13 (prise de vue, couvre T19), T14 (hauteurs, après T13), T15, T17, T18.

## 2026-12-19, attribution OSM et versionnage, T17 et T18 (Claude Code, application)

- T17 : consulté les *Attribution Guidelines* de l'OSMF et la page *copyright* d'OpenStreetMap (2026-12-19). Rédigé `06_UI_UX/ATTRIBUTION_OSM.md` : textes court et complet, emplacements, point ouvert sur le partage à l'identique (Produced Work Guideline et texte ODbL non lus). Nouvelles tâches T25 (validation juridique) et T26 (intégration dans Unity).
- T18 : créé `.gitignore` (exclut `gh/`, le zip doublon, `.blend1`, photos, caches Unity), initialisé un dépôt Git local sur `main`, premier commit de l'état du projet. Identité Git globale existante utilisée sans modification.

## 2026-12-19, publication GitHub (Claude Code, application)

- Dépôt distant `origin` = https://github.com/crimra/gmc-game (public). Ajout de `README.md` (attribution OSM, licence ODbL des fichiers dérivés).
- Retirés du dépôt avant publication (restent sur disque, ajoutés au `.gitignore`) : `TRACABILITE_JEU_RETROUVE_LE_25.md` et `test-jeu.html`, brief et prototype confidentiels de la campagne de Noël. Premier commit réécrit en conséquence (jamais publié auparavant).
- Push refusé (HTTP 403) : le compte GitHub enregistré dans le trousseau n'a pas les droits d'écriture sur `crimra/gmc-game`. À régler par le responsable, puis `git push -u origin main`.
- Résolu le 2026-12-19 : clé SSH dédiée `~/.ssh/id_ed25519_crimra` (alias `github-crimra` dans `~/.ssh/config`, ancienne config sauvegardée en `config.bak-2026-12-19`), ajoutée par le responsable au compte GitHub `crimra`. Remote passé en `git@github-crimra:crimra/gmc-game.git`. Push réussi : 3 commits sur `origin/main`, 59 fichiers suivis, aucun fichier de la campagne de Noël ni `gh/` sur le dépôt distant (vérifié par `git ls-tree`).

## 2026-12-19, prototype Unity jouable, T27 (Claude Code, application)

- Choix du responsable : prototype jouable sur le blockout, en Unity 6. Unity n'est pas installé sur ce Mac : le code est écrit ici et testé par le responsable sur sa machine Unity.
- Créé le paquet Unity local `04_GAMEPLAY/PROTOTYPE_LUMUMBA/com.gmc.prototype/` : menu « GMC > Construire la scène Lumumba » (copie du FBX, réglages d'import, collisions, statique, personnage, caméra, scène enregistrée), personnage temporaire (capsule 1,2 m, ARTISTIC), caméra troisième personne avec évitement des bâtiments, joystick tactile compatible nouveau et ancien Input System, affichage de test (position, lat/lon APPROXIMATE, images/s, mention OSM courte de `ATTRIBUTION_OSM.md`).
- Contrôles faits ici : JSON des paquets valides, accolades et directives `#if` équilibrées, constantes de projection identiques à `09_TOOLS/GIS/clip_project_local.py`. **Non fait : compilation et test dans Unity.**
- Mode d'emploi et liste de vérification : `04_GAMEPLAY/PROTOTYPE_LUMUMBA/LISEZMOI.md`. `.gitignore` complété pour le futur projet `04_GAMEPLAY/UNITY_GMC`.
- Aperçu sans Unity : `09_TOOLS/BLENDER/apercu_camera_prototype.py` rend dans Blender la vue de la caméra du prototype (mêmes réglages, évitement des bâtiments approché par un rayon). 7 images dans `00_PRODUCTION/REPORTS/APERCU_PROTOTYPE/` (4 vues au point de départ, 2 vues sur la route, 1 vue aérienne). `lumumba_unity_prep.blend` lu sans modification.
- Constat : le centre de la gare tombait dans le bâtiment, le personnage apparaissait contre le mur. Point de départ par défaut déplacé à (52,7 ; 3,8), milieu de la route principale la plus proche. L'inclinaison de caméra de 35° masque l'horizon : à régler pendant le test (ARTISTIC).

## 2026-12-19, passage au web : Three.js, T28 (Claude Code, application)

- Rappel du responsable : le jeu doit tourner dans le navigateur, téléphone en priorité. Choix : Three.js (Unity abandonné, T27 conservé pour l'historique). Décisions ajoutées dans `DECISIONS.md`.
- `09_TOOLS/BLENDER/export_lumumba_web.py` : export `.glb` (556 Ko) dans `02_ENVIRONMENTS/01_LUMUMBA/EXPORT_WEB/`. Correction en cours de route : les couleurs du blockout étaient seulement des couleurs d'affichage Blender, elles sont recopiées dans les matériaux à l'export (source non modifiée).
- `04_GAMEPLAY/PROTOTYPE_WEB/` : prototype Three.js (personnage temporaire, caméra 25° et 9 m réglables, joystick tactile, collisions 2D tirées des pieds de murs `COL_*`, mention OSM).
- Vérifié dans le navigateur intégré (ordinateur) : chargement, 60 images/s, marche 4 m/s et course 7 m/s mesurées, arrêt contre la gare, arrêt au mur invisible ouest (x = -299,7). Corrigé : sol surexposé (éclairage) et scintillement routes/sol. **Non fait : test sur téléphone** (il faut mettre la page en ligne).
- Note : le lanceur de serveur de l'application n'a pas le droit de lire le dossier Documents (macOS) ; serveur lancé depuis le terminal, `.claude/launch.json` s'y connecte.

## 2026-12-19, gameplay « Retrouve le 25 » et mascotte 3D : T29, T30 (Claude Code, application)

- Lecture des 3 decks de campagne (`gh/`, non publiés) et de la fiche de traçabilité. Décisions du responsable : but = retrouver le 25 ; promotion GMC ; parties de 1 à 3 min ; **3 niveaux, un par famille de biscuits (secs, gaufrettes, sandwich)** ; **Lumumba est le quartier du jeu** ; dépôt public accepté ; mascotte 3D par génération image vers 3D.
- T29 : brouillon `04_GAMEPLAY/CONCEPT/RETROUVE_LE_25_GAMEPLAY.md` (boucle de jeu, barème du deck, points à trancher).
- T30 : 3 vues (face, profil, dos) découpées dans la planche, envoyées à Higgsfield ; coût annoncé puis accepté : 30 crédits (modèle seul, sans squelette). Modèle de 12 000 triangles, contrôlé en rendu Blender (3 vues), puis intégré au prototype à la place de la capsule (1,2 m, animation par code). Vérifié dans le navigateur : chargement, orientation, marche, 60 images/s.
- Note technique : Pillow de ce Mac est en x86_64 et ne se charge pas ; découpe faite avec `sips`.
- Demande du responsable : une marche pas à pas plus naturelle. Squelette et animation de marche Meshy (8 crédits, coût accepté). Intégré avec un `AnimationMixer` : fondu marche/arrêt, cadence liée à la vitesse, avancée du bassin neutralisée, sphère d'aide `Icosphere` retirée. Vérifié dans le navigateur : marche visible, arrêt en pose de repos propre.
- Décisions complémentaires (T29) : un niveau par jour ; points cumulés dans le navigateur du joueur avec partage de chaque niveau ; gammes par famille : gaufrettes = TURBO, CROCOO, CROUSTY ; sandwich = JOCKER (ou « Joker », à confirmer), GOOOL ; secs = DÉLICE, GALETTY.
- Trompe de la mascotte abaissée à la demande du responsable : script `09_TOOLS/BLENDER/ajuster_trompe_mascotte.py` (sommets pliés de 32° au bout, normales conservées ; un premier essai avait rendu le modèle facetté, corrigé). Nouveau fichier `mascotte_gmc_meshy_rig_marche_trompe.glb`, utilisé par le jeu ; vérifié en rendu Blender et dans le navigateur, marche intacte.
- Trompe abaissée davantage (2e demande : orientée vers le bas) : script relancé à 75° au bout, valeur par défaut mise à jour. Vérifié en rendu Blender et dans le navigateur.
- Trompe : finalement alignée sur la planche et sur Mascotte.jpeg (courbée sur le côté gauche du personnage, bout relevé : côté 55°, relevée 35°, longueur x0,85). Essai à 70° écarté (trompe dans la joue). Vérifié en gros plan Blender et dans le navigateur.

## 2026-12-19, niveaux jouables « Retrouve le 25 » : T31 (Claude Code, application)

- `04_GAMEPLAY/PROTOTYPE_WEB/niveau.js` : menu des 3 niveaux, 8 biscuits et 4 caisses par niveau (1 vrai indice), barème du deck, chrono, écran de fin, meilleur score par niveau et total cumulé dans le navigateur, partage (natif ou WhatsApp sans numéro).
- Placement des objets limité à la zone réellement accessible depuis le départ (remplissage sur grille de 2 m, 5 243 cases) : pas d'objet dans un bâtiment ou une cour fermée.
- Vérifié dans le navigateur : partie complète (8 biscuits = 400, fausse piste -100, vrai indice +500, total 800, sauvegarde écrite puis effacée après le test), affichage au format téléphone simulé (375 × 812). Pas encore testé sur un vrai téléphone.
- En attente du responsable : dates d'ouverture et ordre des niveaux, packshots des biscuits, textes validés par GMC, orthographe JOCKER ou Joker.

## 2026-12-19, habillage du décor : T32 (Claude Code, application)

- Demande du responsable : améliorer l'environnement (couleurs et matières, lumière et ciel, végétation et mobilier, gare détaillée).
- `04_GAMEPLAY/PROTOTYPE_WEB/decor.js` : façades colorées par bâtiment avec fenêtres, toits en tôle, sol sableux, asphalte, ciel dégradé, soleil et ombres, 260 palmiers, 200 arbres, 141 lampadaires (instanciés, avec collisions). Aucun bâtiment ni rue ajouté ou déplacé. Vérifié dans le navigateur : 60 images/s sur ordinateur ; non testé sur téléphone.
- Gare CFCO détaillée (T33) : bloquée faute de photos de référence ; aucune photo dans `01_REFERENCES/PHOTOS/LUMUMBA/`.

## 2026-12-19, décor d'après les planches de concept : T34 (Claude Code, application)

- Le responsable fournit 3 planches de concept Lumumba (images générées). Archivées dans `01_REFERENCES/CONCEPT/LUMUMBA/` (hors dépôt public), statut ARTISTIC.
- Écart constaté : le plan des planches ne correspond pas à OSM ; OSM fait foi. Noms « Rond-point Kassaï », « Place Emery-Patrice-Lumumba », « Marché central » absents de l'extraction OSM : non utilisés.
- `details.js` : gare stylisée sur l'empreinte OSM, rond-point OSM fleuri, trottoirs et bordures, marquages, taxis, marché ; palette et toits revus dans `decor.js` ; soleil orienté vers la façade de la gare.
- Vérifié dans le navigateur : 60 images/s sur ordinateur, partie complète niveau 3 (900 points), score de test effacé. Non testé sur téléphone.

## 2026-12-19, ambiance de Noël et points de repère : T35 (Claude Code, application)

- Demande du responsable : guirlandes, lampadaires allumés, et reconnaître boutiques, entreprises, pâtisseries d'après la carte.
- Nouvelle requête Overpass (points d'intérêt, même carré de 600 m) exécutée le 2026-12-19 : 84 éléments, archivés sans modification dans `01_REFERENCES/OSM/2026-12-19_overpass_api_carre600_poi/`. Conversion reproductible `09_TOOLS/GIS/poi_vers_local.py` : 39 lieux nommés (doublons fusionnés, points CFCO situés dans la gare ignorés).
- `reperes.js` : enseignes et épingles par catégorie, sans logo. `noel.js` : crépuscule, lampadaires et fenêtres allumés, 138 guirlandes de rue, 6 716 ampoules, sapin sur le parvis.
- Vérifié dans le navigateur : 60 images/s sur ordinateur, enseigne « Grande Poste » lisible, partie complète niveau 2 (900 points), score de test effacé. Non testé sur téléphone.
- Limites : OSM ne recense qu'une boulangerie-pâtisserie (GYF) dans le carré ; liste des commerces à compléter. Afficher des noms d'enseignes réelles dans un jeu de marque : accord juridique à vérifier.

## 2026-12-19, carte indicative : T36 (Claude Code, application)

- Demande du responsable : une carte indicative.
- `carte.js` : mini-carte tournante en haut à droite et carte complète (nord en haut) dessinées depuis les données OSM du carré de 600 m, avec noms de rues, lieux OSM, joueur, biscuits et caisses. Ouverture au toucher ou touche M.
- Vérifié dans le navigateur (ordinateur et format téléphone simulé 375 × 812). Non testé sur un vrai téléphone.

## 2026-12-19, histoire simplifiée et style de l'interface : T37 (Claude Code, application)

- Logique validée à l'oral par le responsable : simple et ludique. Chaque jour : 2 ou 3 bulles d'histoire, on ramasse les biscuits, on trouve l'objet signalé par un faisceau, petite scène de fin, morceau du 25. Jour 1 affiche « À vendre » (« 2 »), jour 2 page perdue (« 5 »), jour 3 Tonton à rattraper ; il refuse si on vient sans biscuit, il cède quand on lui en offre un.
- Abandonnés : témoins à interroger, échange biscuit contre indice, recherche de lieux sur la carte (jugés trop « casse-tête »).
- Compte à rebours (2 min 30, 3 min au jour 3) apprécié par le responsable : bonus de 5 points par seconde restante ; écran « Temps écoulé » sinon. 2 caisses « fausse piste » drôles par jour.
- Style demandé : police Lilita One (Google Fonts, OFL, copie locale `assets/polices/`), icônes Phosphor version pleine (MIT, 23 SVG dans `assets/icones/`) à la place de tous les emojis (enseignes, carte, interface), plus de bulles très arrondies : cadres sombres épais, boutons en relief.
- Packs Quaternius et Kenney (passants, voitures) autorisés mais pas encore téléchargés : ils sont distribués via itch.io / Patreon, sans lien direct.
- Vérifié au navigateur : menu, scènes, ramassage, affiche, fin de jour 1, refus puis réussite avec Tonton, temps écoulé ; 61 fps ; scores de test effacés.

## 2026-12-19, mise en ligne Vercel : T38 (Claude Code, application)

- Le responsable a déployé le dépôt sur Vercel : 404 NOT_FOUND à la racine. Cause : aucun `index.html` à la racine, le jeu est dans `04_GAMEPLAY/PROTOTYPE_WEB/`.
- Ajout d'un `index.html` racine qui redirige vers le jeu. Fichiers chargés par le jeu vérifiés présents dans le dépôt.

## 2026-12-19, quartier vivant, vrais biscuits, manettes : T39 (Claude Code, application)

- Demande : passants (PNJ) et éléments qui interagissent, vrais biscuits à partir des photos fournies (paquets et biscuits hors paquet), décor plus humain, et une manette pour la caméra à la place du panneau Réglages caméra.
- Modèles : Quaternius CC0 récupérés sur Poly Pizza (liens directs ; les pages itch.io n'en ont pas). 7 personnages (2 000 à 2 800 triangles, 11 animations), 4 voitures (3 000 triangles). Sources dans `assets/LISEZMOI.md`.
- Passants : marchent de case en case dans la zone praticable en évitant la chaussée, discutent par deux, certains assis sur un tabouret ; peau et vêtements recolorés ; ils applaudissent et lancent une phrase quand la mascotte passe, applaudissent quand elle ramasse un biscuit ; on ne les traverse pas.
- Voitures : suivent l'axe des rues OSM (voie de droite), phares allumés, freinent et klaxonnent si la mascotte est devant, la repoussent.
- Biscuits : photos réelles en sprite flottant avec halo ; Joker = paquet (pas de photo hors paquet) ; JOCKER corrigé en JOKER d'après les paquets.
- Manettes fixes : verte « Marcher » à gauche, jaune « Caméra » à droite, + et - pour la distance ; souris et molette sur ordinateur.
- Corrigé pendant le test : taille des passants (boîte des maillages animés fausse, mesure par le squelette), bulles trop grandes, personne assise dans le vide, passants trop sombres au crépuscule.
- Vérifié : 60 fps, jour 3 complet (Tonton animé, image du biscuit offert), scores de test effacés.

## 2026-12-19, course après Tonton : T40 (Claude Code, application)

- Demande : changer le jeu ; il faut attraper Tonton en 5 minutes maximum, chaque jour, et le temps compte ; les biscuits ramassés en chemin donnent des boosts de vitesse ; mascotte trop grande par rapport aux passants ; on ne voit pas les voitures passer ; caméra de départ à hauteur moyenne.
- Fait : les trois jours deviennent une course après Tonton (affiche et page supprimées, caisses retirées). Tonton marche, puis fuit à moins de 14 m en évitant les culs-de-sac ; plus rapide chaque jour. Biscuit = +50 % de vitesse 5 s (cumul jusqu'à 12 s), compteur éclair dans le bandeau. Jour 3 : il faut au moins un biscuit pour le partager avec Tonton. Pastille orange « ! » de Tonton sur la mini-carte (collée au bord s'il est loin) et sur la grande carte.
- Proportions : mascotte 1,0 m (au lieu de 1,2), passants 1,80 m, Tonton 1,85 m.
- Voitures : 12, placées sur les 5 rues les plus proches du départ (la plus proche à 11 m au lancement).
- Caméra de départ : inclinaison 30°, distance 11 m.
- Vérifié au navigateur : boost actif (x1,5), Tonton rattrapé en 15 s en ligne droite sans murs (test simplifié), écran de fin « Tonton attrapé ! Morceau 2 », scores de test effacés.

## 2026-12-22, test au format téléphone : T41 (Claude Code, application)

- Méthode : fenêtre simulée 375 x 812, joueur automatique (visée imprécise, vrais murs, vraies collisions), jeu avancé image par image. Ce n'est pas un test sur un vrai téléphone.
- Constat sur la version T40 : Tonton attrapé en 11 à 33 s, même sans biscuit (bloqué contre les murs, départ au bord de la zone, course en zigzag).
- Après réglage (jour 3 à 8,5 m/s) : jour 1 de 18 à 102 s, jour 2 de 9 à 253 s, jour 3 de 9 à 274 s et une partie perdue sur 8. Jour 3 ramené à 8,2 m/s : 12 à 63 s et une partie perdue sur 6 (sans chercher les biscuits). Résultats très variables : à confirmer par de vrais joueurs.
- Bug corrigé : manette masquée pendant qu'un doigt est posé = division par zéro, caméra invalide, écran noir.
- Affichage corrigé : objectif sur les compteurs, paquets hors des cartes du menu, message de biscuit trop étroit.
- Attention pour les prochains tests : le serveur local laisse le navigateur garder les anciens modules `.js` ; `?v=` ne recharge que la page. Recharger les modules (fetch cache reload) avant de mesurer.
- Images par seconde : environ 30 pendant ce test (fenêtre en partie masquée), non concluant ; à mesurer sur téléphone.

## 2026-12-23, deuxième test : T42 (Claude Code, application)

- Avant : jour 3 avec biscuits attrapé en 9 s dans 3 parties sur 5. Corrigé par un démarrage en trombe de Tonton à la première rencontre, avec le message « Tonton t'a vu, il détale ! ».
- Après, 36 parties simulées (6 par cas). Avec biscuits : 18 gagnées sur 18 (jour 1 : 21 à 71 s, jour 2 : 13 à 19 s, jour 3 : 19 à 65 s). Sans chercher de biscuits : 14 gagnées sur 18 (4 perdues : 1 au jour 1, 3 au jour 3).
- Reste : le jour 2 avec biscuits est le plus rapide des trois.
- Vérifié : écran « Temps écoulé », refus de Tonton sans biscuit au jour 3, deux pouces à la fois, pouce posé à la capture, scène et écran de fin, 60 images par seconde sur l'ordinateur (menu).

## 2026-12-23, emballages mis en avant : T43 (Claude Code, application)

- Demande du client : voir davantage l'emballage. Accord du responsable sur trois points : paquets dans la rue, ouverture au ramassage, paquet dans les compteurs ; l'ouverture ne doit pas ralentir le jeu.
- Paquets de 2,6 m de large (ARTISTIC), en relief calculé depuis la silhouette de la photo, sans génération payante ; grossis jusqu'à 1,7 fois de loin.
- Photos d'origine fournies en haute définition (la plupart 2000 px de large) ; celles du jeu sont réduites à 480 px pour le poids.
- Vérifié (format téléphone simulé, sur l'ordinateur) : 60 images par seconde en partie, ouverture affichée puis masquée, 5 parties simulées gagnées sur 5 sur les 3 jours. Pas testé sur un vrai téléphone.
- Pas fait, proposé pour la suite : paquets sur les étals, panneaux GMC, collection des 11 paquets.

## 2026-12-23, test sur téléphone : T44 (Claude Code, application)

- Commande : `python3 09_TOOLS/TEST_MOBILE/tester_sur_mobile.py`, puis scanner le QR code avec le téléphone (même réseau que le Mac, ou iPhone qui partage sa connexion).
- Sécurité : liste limitée aux fichiers du jeu ; `gh/`, `.git/`, `AGENTS.md` et les listes de dossiers sont refusés (vérifié). Aucune mise en cache : recharger suffit.
- Vérifié depuis le Mac avec l'adresse réseau : jeu chargé en entier, QR code relu correctement. Pas encore confirmé sur le téléphone.

## 2026-12-23, retour du test sur téléphone : T45 (Claude Code, application)

- Retour du responsable : le jeu rame par moments, l'éléphant est lent, le coup de vitesse ne se voit pas, c'est un peu dur, la fuite de Tonton doit être plus aléatoire.
- Fluidité : décor découpé en carrés (seul le visible est dessiné), passants et voitures fusionnés, ombres une image sur deux, calcul de fuite réécrit, mémoire des bulles libérée, finesse d'image réduite automatiquement si le téléphone ne suit pas.
- Mesuré sur le Mac au format téléphone, avant puis après : environ 345 000 puis 120 000 triangles, 230 puis 125 dessins, 7,8 puis 4,8 ms par image, calcul de fuite 2,5 puis 0,5 ms. La finesse d'image passe aussi de 2 à 1,6, ce qui compte dans le gain.
- Manette : la course démarre à 50 % (avant 92 %). Course 8 m/s (avant 7). Biscuit : +80 % pendant 6 s (avant +50 % pendant 5 s), champ élargi, traits de vitesse, traînée dorée, barre de durée.
- Tonton : sprint, essoufflement et trébuchement tirés au hasard ; 2, 3 ou 4 démarrages surprises selon le jour ; il fatigue après une minute ; colonne verte quand il ralentit.
- Vérifié : 48 parties simulées gagnées sur 48, de 10 à 81 s (robot, plus rapide qu'un joueur). Pas encore vérifié sur le téléphone.

## 2026-12-23, tremblements et QR code permanent : T46 (Claude Code, application)

- Retour du responsable : effets des biscuits très réussis, mais l'éléphant tremble en courant ; le QR code doit rester le même.
- Causes trouvées : animation de marche sans nombre entier de pas (saut de la pose à chaque tour), jambes jouées à 4,5 fois la vitesse, ombre recalculée une image sur deux (T45), palier brutal entre marche et course sur la manette, durée d'image non lissée.
- Corrections : boucle d'une foulée complète (1,42 s) fondue sur elle-même, cadence limitée à 2,6 (3,3 avec un biscuit), ombre à chaque image et calée sur sa grille, allure progressive, caméra qui s'éloigne en douceur.
- QR code : nom du Mac sur le réseau au lieu de l'adresse. La page se recharge seule quand le jeu change, jamais pendant une partie.
- Vérifié sur le Mac : 30 parties simulées gagnées sur 30 (12 à 64 s), adresse permanente, fichiers privés refusés. Pas encore vérifié sur le téléphone.

## 2026-12-23, caméra qui se replace seule : T47 (Claude Code, application)

- Demande du responsable (appel vocal) : garder la caméra manuelle, mais qu'elle revienne d'elle-même derrière l'éléphant quand il change de direction.
- Après 1 seconde sans toucher la caméra : retour en douceur derrière la mascotte (75 degrés par seconde au plus) et à la hauteur normale. La distance choisie avec + et - est conservée.
- Limite voulue : si on court droit vers la caméra, elle attend que l'éléphant s'arrête pour faire le demi-tour, sinon il tournerait en rond.
- Corrigé aussi : l'éléphant commençait la partie tourné de côté, il est maintenant de dos.
- Vérifié sur le Mac, format téléphone : caméra tournée à la main, course en diagonale, demi-tour, arrêt.

## 2026-12-23, image de score et partage en story : T48 (Claude Code, application)

- Demande du responsable : partage en story sur Instagram, Facebook et TikTok, plus de WhatsApp ; écran de score à capturer ; mention de test retirée, 3 jours ouverts.
- Fin de partie : image de 1080 x 1920 créée sur le téléphone, avec une photo de la mascotte et de Tonton prise dans la partie, le score, son détail, la date et les paquets du jour.
- Bouton « Partager en story » : ouvre le menu de partage du téléphone avec l'image. Un site ne peut pas ouvrir directement l'éditeur de story d'une application. Il faut une adresse https : le bouton n'apparaît pas pendant le test local.
- Sans partage possible (test local, certains navigateurs intégrés) : l'image reste affichée, à capturer ou à enregistrer par appui long.
- Vérifié sur le Mac, format téléphone : image créée pour les 3 jours, fichier remis au partage (partage simulé). Pas vérifié : vraies applications Instagram, Facebook, TikTok.
- Défaut constaté : l'écusson de la mascotte affiche « OHC » (modèle 3D généré). À corriger avec le logo officiel.

## 2026-12-23, version mobile et circulation : T49 et T50 (Claude Code, application)

- Décisions du responsable : points inchangés (biscuit à 50), pas de base de données ni de classement, pas de faux scores. Chaque joueur garde son score sur son téléphone et le partage. Priorité absolue à la version mobile (environ 99 % des joueurs).
- T49, écusson : le logo officiel (`gh/Profil.png`, fourni par le responsable) remplace le texte « OHC » du modèle généré. Copie propre : `03_CHARACTERS/GMC/MODELE_3D/logo_gmc.png`. Modèle d'origine non modifié.
- T49, poids : environ 12 Mo vers 5,5 Mo à télécharger (hors Three.js), sans changement visible.
- T49, affichage : écran de chargement avec barre (avant : écran bleu vide), compteur de vitesse plus caché, attribution OpenStreetMap hors des manettes, marges pour les encoches.
- T50 : les voitures faisaient demi-tour au bout de chaque morceau de rue OSM, changeaient de voie d'un coup et se traversaient. Rues, sens uniques et rond-point : OSM (VERIFIED). Conduite, vitesses, priorités : ARTISTIC.
- Vérifié sur le Mac : 1 heure de circulation simulée (12 voitures) sans saut visible, environ 24 secondes de contact cumulées ; 24 parties simulées sur 24 gagnées en 11 à 95 s ; environ 60 images par seconde ; affichage en 320 x 568, 375 x 812 et 812 x 375.
- Pas vérifié : vrai téléphone, réseau mobile lent, encoches réelles.

## 2026-12-23, hashtag et tag : T51 (Claude Code, application)

- T48 à T50 envoyés sur GitHub avec l'accord du responsable.
- Au partage, le jeu copie maintenant le hashtag avec le lien. Le tag GMC est prêt (image et texte copié) mais vide : aucun nom de compte trouvé dans les documents, il est attendu du responsable. Vérifié sur le Mac avec un partage simulé et un nom fictif, non enregistré.
- Comptes donnés par le responsable (liens) : Instagram `@grands_moulins_du_congo_gmc`, Facebook `grandsmoulinsducongo`, TikTok `@gmc_biscuits`. Noms différents, donc un bouton de partage par réseau : le compte correspondant est écrit sur l'image et copié avec le hashtag et le lien. Le menu du téléphone s'ouvre ensuite, le joueur y choisit l'application. Vérifié sur le Mac avec un partage simulé, en 375 x 812 et 320 x 568.

## 2026-12-23, T52 : moteur dans le jeu, chargement résistant
- Three.js 0.160.0 (licence MIT, environ 800 Ko, 4 fichiers) copié dans `assets/moteur/`, accord du responsable. Le chargement ne demande plus rien hors du site du jeu (vérifié : 60 fichiers, 6 Mo, 0 extérieur).
- Défaut trouvé pendant l'essai : une seule coupure figeait l'écran de chargement. Chaque fichier passant par fetch est maintenant redemandé jusqu'à 4 fois (`reseau.js`) ; sinon, message et bouton Réessayer.
- Essais sur le Mac : 75 coupures provoquées, le jeu démarre en 16 s ; mascotte toujours coupée, le bouton Réessayer s'affiche ; 12 parties simulées sur 12 gagnées.
- Limite : les fichiers de code (.js) et les images chargées par balise ne passent pas par cette reprise.

## 2026-12-23, T53 : visuels de campagne dans le décor
- 19 visuels fournis par le responsable, gardés dans `01_REFERENCES/CAMPAGNE/` (hors dépôt public). Le jeu n'utilise qu'une planche de 247 Ko et deux maillages.
- 14 éléments posés sur les trottoirs : 2 stands avec beach flags et mascottes, 5 affiches, 2 grands panneaux, 5 mascottes seules. Emplacements ARTISTIC, ce ne sont pas les vrais emplacements d'affichage.
- Teaser repris de photos de rue, couleurs ravivées : à remplacer par les fichiers d'origine si le responsable les fournit.
- Non utilisés : affiche « avec les stars » (autocollants Bob l'éponge et Dora sur la guitare, droits à vérifier), mascotte rouge (ancien logo GMC), bracelets, t-shirt et sac (trop petits à l'écran).
- Vérifié sur le Mac : 12 parties simulées sur 12 gagnées, 59 images par seconde. Pas encore vu sur un téléphone.

## 2026-12-23, T54 et T55 : mise en ligne et missions
- Dépôt transféré par le responsable vers l'organisation `sOmedia-team/gmc-game`, laissé public ; lien mis à jour sur ce Mac.
- Règle demandée par le responsable : chaque mise à jour part sur GitHub ET sur Netlify (compte du collaborateur). L'import GitHub ne fonctionnant pas dans Netlify, l'envoi se fait depuis ce Mac.
- `preparer_site.py` : copie les seuls fichiers du jeu (84 fichiers, 6,6 Mo) dans `07_BUILD_EXPORTS/WEB/`. Vérifié sur le Mac : le jeu démarre depuis ce dossier, 0 fichier extérieur.
- Crédits Netlify, offre gratuite (documentation officielle lue le 2026-12-23) : 300 par mois, 15 par mise en ligne, 20 par Go, sites en pause à 0. Regrouper les petites corrections.
- Menu, jeu et dialogues : « Mission » au lieu de « Jour », plus de « hier » ni « demain ».

## 2026-12-23, T56 : une mission par jour
- Demande du responsable : chaque jour, un cadenas s'ouvre. Mission 1 jouable dès la mise en ligne, mission 2 le 25 décembre à 0 h, mission 3 le 26 à 0 h (heure de Pointe-Noire), puis tout reste ouvert. Date de départ choisie par défaut, à confirmer : une seule ligne à changer, `PREMIER_JOUR` dans `niveau.js`.
- Le menu affiche le temps restant et s'ouvre tout seul. Limite : l'heure vient du téléphone du joueur, un téléphone mal réglé ouvre plus tôt ou plus tard.
- Essais sur ce Mac ou au téléphone par le QR code : ajouter `?missions=toutes` à l'adresse. Sans effet sur le site en ligne.
- Vérifié sur le Mac : ouvertures simulées aux deux dates, 6 parties sur 6 gagnées.
- T54 : premier accès Netlify donné sur le compte perso du responsable (sites clients), retiré sans rien y créer. Autorisation du compte du collaborateur en attente.

## 2026-12-23, T57 : heure du serveur, mission 1 le 24
- Demandes du responsable : l'heure ne doit pas venir du téléphone du joueur ; la mission 1 est gardée pour le 24 même si le jeu est lancé le 23 au soir. Remplace ce qui est écrit pour T56.
- `heure.js` lit l'heure du serveur du site (en-tête Date). Si elle est inconnue, les missions restent fermées et le jeu redemande.
- Vérifié sur le Mac : téléphone réglé en janvier, les missions restent fermées ; heure de serveur simulée le 25 et le 26, elles s'ouvrent.
- Changement demandé juste après : la mission 1 reste ouverte dès maintenant, pour les tests des collaborateurs. Les missions 2 et 3 gardent leurs dates.
- T54 : site créé et mis en ligne, https://retrouve-le-25-gmc.netlify.app, équipe Netlify « sOmedia dev », compte confirmé par le responsable. Cette équipe héberge aussi d'autres sites, qui partagent les mêmes crédits.

## 2026-12-23, T58 : Noël à l'écran de chargement
- Demande du responsable : sentir Noël dès l'écran de chargement. Ajout : guirlandes lumineuses, neige, sapins, cadeaux et titre « Retrouve le 25 ». Les guirlandes sont aussi au menu, le décor reste sur l'écran « connexion coupée ». Dessins libres (ARTISTIC) écrits dans la page, aucun fichier à télécharger.
- Vérifié sur le Mac : 375 x 812, 320 x 568, 812 x 375 ; 6 parties sur 6 gagnées.
- Nouvelle règle du responsable : envoyer chaque modification sur GitHub, mais toujours demander son accord avant une mise en ligne sur Netlify, pour économiser les crédits. Remplace la règle « GitHub et Netlify à chaque fois ».

## 2026-12-23, T59 et T60 : trouver Tonton, suivre les crédits
- T59, demande du responsable : certains joueurs ne regardent pas la carte. Ajout d'un repère à l'écran : visage de Tonton, flèche vers lui, distance en mètres. Le même visage remplace le « ! » sur la mini-carte et la grande carte. Une bulle l'explique pendant 8 secondes au début de chaque mission. Portrait pris sur le modèle 3D du jeu, aucun fichier ajouté.
- Vérifié sur le Mac : 375 x 812, 320 x 568, 812 x 375 ; 12 parties sur 12 gagnées. Limite : pas encore vu sur un vrai téléphone.
- T60 : `00_PRODUCTION/PLANNING/SUIVI_CREDITS_NETLIFY.md` et e-mail de rappel. Correction : l'offre est à 1000 crédits par mois, pas 300. Le solde exact n'est pas lisible de façon fiable par l'outil Netlify (il affiche 0 utilisé après trois mises en ligne), donc pas d'alerte automatique à 100.
- T58 et T59 mis en ligne ensemble avec l'accord du responsable (4e mise en ligne, 15 crédits).

## 2026-12-23, T61 : toutes les dates viennent du serveur
- Règle du responsable, valable pour tout le jeu : aucune date ni heure ne vient du téléphone du joueur. Il restait la date de l'image de score, corrigée (heure de Pointe-Noire). Aucune autre horloge du téléphone dans le code.
- Bug trouvé pendant l'essai : à l'ouverture d'une mission, le menu se rafraîchissait même pendant une partie et l'arrêtait. Corrigé.
- Vérifié sur le Mac avec un téléphone réglé en mars 2027 et un serveur au 25 décembre : l'image affiche « 25 décembre 2026 », la partie continue, les cadenas s'ouvrent au menu.
- Pas encore en ligne : à joindre à la prochaine mise en ligne, avant le 25 décembre à 0 h, avec l'accord du responsable.

## 2026-12-23, T62 : adresse courte
- Remarque du responsable : l'adresse du jeu montrait les dossiers du projet (`/04_gameplay/prototype_web/`). Le script de publication place maintenant le jeu à la racine du site ; le projet lui-même ne change pas. Le lien copié au partage devient court aussi.
- L'ancienne adresse longue renvoie vers la courte (`_redirects`). À contrôler après la mise en ligne : ce renvoi ne peut pas être essayé sur le Mac.
- Vérifié sur le Mac avec le dossier publié : 79 fichiers chargés, aucun manquant, partie terminée, adresse restée courte.
- T61 et T62 mis en ligne ensemble avec l'accord du responsable (5e mise en ligne, 15 crédits). Contrôlé en ligne : l'ancienne adresse longue renvoie vers la courte.
- Score, logique confirmée par le responsable : meilleur score gardé par mission, total = somme des meilleurs scores. Pas de changement.

## 2026-12-23, T63 : biscuits indispensables
- Retour des testeurs : partie gagnée en 15 secondes sans aucun biscuit. Demande du responsable : plus dur sans être infernal, gagnable par un joueur moyen, et avec les biscuits.
- Cause : la mascotte (8 m/s) courait plus vite que Tonton (environ 7 m/s) même sans biscuit.
- Réglage : il faut manger 6, 7 ou 8 biscuits (missions 1, 2, 3) et avoir un coup de vitesse en cours pour attraper Tonton. Sinon il court à 8,6 m/s au moins et se dégage si on le touche. Coup de vitesse de 9 s au lieu de 6 (18 s au plus). Biscuits plus écartés (16 m). Un biscuit mangé ne revient qu'une fois le nombre atteint. Consignes, compteur et bulle de départ adaptés.
- Essais avec un robot qui contourne les bâtiments (`essai_difficulte.js`), réglage final : 48 parties sur 48 gagnées. Robot habile : 25 à 42 s. Robot moyen : mission 1 de 31 à 85 s, mission 2 de 34 à 286 s, mission 3 de 40 à 90 s. Robot qui ignore les biscuits, essayé juste avant d'écarter les biscuits : 4 parties sur 4 perdues.
- Limites : un robot connaît le chemin le plus court, un vrai joueur met plus de temps. Pas essayé sur un vrai téléphone. Les scores déjà enregistrés avec l'ancien réglage restent.
- Pas encore en ligne : accord du responsable à demander.

## 2026-12-23, T64 : difficulté graduelle
- Retour du responsable : 6, 7, 8 biscuits, c'est trop d'un coup. Règle retenue : 2 biscuits en mission 1, puis un de plus à chaque mission, à suivre aussi pour de futures missions.
- Pour que la mission 1 ne se gagne pas en 15 secondes : comme un boss de jeu vidéo, Tonton s'échappe 3, 3 puis 4 fois avant de se laisser prendre. Message à la dernière échappée : « la prochaine est la bonne ».
- Essais avec le robot : 56 parties sur 56 gagnées. Habile : 18 à 57 s, 37 à 69 s, 41 à 81 s (missions 1, 2, 3). Moyen : 28 à 86 s, 43 à 80 s, 72 à 160 s. En ignorant les biscuits : 6 parties sur 6 perdues.
- Limite : robot sur le Mac, pas de vrais joueurs ni de vrai téléphone. Pas encore en ligne : accord du responsable à demander.
- T63 et T64 mis en ligne avec l'accord du responsable (6e mise en ligne, 15 crédits). Contrôlé en ligne depuis le Mac : 2 biscuits demandés, Tonton impossible à attraper sans biscuit, image de fin affichée, missions 2 et 3 fermées, aucun fichier en erreur.

## 2026-12-24, T65 : vidéo de démo du jeu
- Demande du responsable : démo de 30 secondes pour donner envie de jouer, juste milieu entre plans animés et vraies images du jeu, avec une petite narration. Outil retenu : Higgsfield (rechargé par le responsable à 1000 crédits).
- Narrateur : voix de Père Noël âgé, pas européenne, créée sur mesure sur ElevenLabs. Trois versions écoutées, le responsable a choisi la voix 2, enregistrée sous « Père Noël GMC (Congo) ».
- Premier plan animé (éléphant, 4 s, 720p, 28 crédits) lancé à partir de la planche officielle de la mascotte, pour vérifier la fidélité avant les trois autres plans.
- Tonton reste le personnage du jeu : le visage de l'acteur du spot n'est pas repris.
- Corrections du responsable : l'écusson doit se lire « GMC » (le premier essai écrivait « OMC »), et toute la vidéo doit se passer dans notre Lumumba modélisé. Ce premier essai n'est pas utilisé.
- Quatre plans animés refaits avec des vues du jeu comme modèles (gare CFCO, marché, Tonton du jeu) et un écusson net. Contrôle sur 8 images par plan : « GMC » lisible, gare et marché reconnaissables. Décor ARTISTIC, inspiré du jeu.
- Le plan 1 a d'abord été refusé par le filtre automatique de Higgsfield, sans frais, puis accepté avec une description plus simple.
- Vraies images du jeu : course aux biscuits, capture de Tonton, carte de score. Parties mises en scène pour la caméra (positions et temps préparés), le score 2015 est une illustration.
- Coût : Higgsfield 28 (premier essai) + 112 (quatre plans validés) ; ElevenLabs 177 pour la narration (environ 160 annoncés). Musique originale calculée, gratuite.
- Vérifié : 30 s, 1080 x 1920, 900 images, son présent du début à la fin sans saturation. Non vérifié : écoute à l'oreille, rendu sur un téléphone.

## 2026-12-24, T66 : suivi des joueurs
- Demande du responsable : savoir combien de personnes jouent, sauver les traces Netlify (24 h seulement) et poser une balise.
- Constat : aucun suivi n'existait. Netlify garde 24 h sur cette offre, visibles seulement dans son tableau de bord, sans export. Ces traces comptent des requêtes, robots compris, pas des personnes.
- Balise : compteur anonyme sur notre propre site, sans service extérieur. Ni nom ni adresse IP enregistrés.
- Essais sur le Mac avec le vrai jeu : visite, chargement, partie perdue, partie gagnée et partage comptés (parties et partage simulés) ; faux signaux refusés ; appareil exclu et essais locaux non comptés.
- Pas encore en ligne : accord du responsable à demander. Les visites d'avant la balise ne pourront pas être comptées en personnes.
- Traces Netlify des dernières 24 h relevées dans le tableau de bord avec le Chrome du responsable : environ 50 à 60 personnes ont chargé le jeu, environ 30 ont lancé une partie, environ 90 parties. Détail et limites : `09_TOOLS/SUIVI/RELEVE_NETLIFY_2026-12-24.md`.
- Balise corrigée d'après ce relevé : l'application Facebook (2 chargements sur 3) est reconnue, les robots connus ne sont pas comptés. 7 cas essayés, tous bons.
- Balise mise en ligne avec l'accord du responsable (7e mise en ligne, 15 crédits). Contrôlé en ligne : visite, chargement et partie lancée reçus, faux signal refusé, bilan lu depuis le Mac. Victoires, défaites et partages : essayés sur le Mac seulement.
- Premières données fiables à partir du 2026-12-24 vers 23 h. Reporting à sortir quand le responsable le demande : `python3 09_TOOLS/SUIVI/bilan.py`.
- Reporting demandé par le responsable toutes les 12 heures : `bilan.py` donne maintenant les 12 dernières heures, les 12 d'avant et le parcours (ouvert, chargé, lancé, gagné, partagé). Tâche programmée sur ce Mac, vers 8 h et 20 h.
