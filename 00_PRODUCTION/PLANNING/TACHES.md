# Registre des tâches, GAME GMC

Mise à jour : 2026-12-19 (T07 à T12, T16 à T18, T20 à T24 terminées)
Règle : chaque tâche garde son identifiant. On change l'état, on ne supprime pas la ligne. Chaque changement est aussi noté dans `00_PRODUCTION/JOURNAL_DE_TRAVAIL.md`.

États : `FAIT`, `EN COURS`, `PRÊT` (peut démarrer), `À VALIDER` (attend le responsable), `BLOQUÉ` (attend une autre tâche), `ABANDONNÉ` (remplacé, ligne gardée pour l'historique).

## Niveau 1 : Lumumba (gare CFCO)

| ID | Tâche | État | Dépend de | Sortie | Date |
|---|---|---|---|---|---|
| T01 | Audit arborescence, outils, données | FAIT | | `00_PRODUCTION/REPORTS/AUDIT_2026-12-18.md` | 2026-12-18 |
| T02 | Archiver `export.geojson` d'origine | FAIT | | `01_REFERENCES/OSM/2026-12-18_overpass_turbo_gare_350m/` | 2026-12-18 |
| T03 | Requête Overpass 350 m | FAIT (validée, exécutée) | | `09_TOOLS/OVERPASS_QUERIES/lumumba_350m.overpassql` | 2026-12-18 |
| T04 | Carte de contrôle de l'export d'origine | FAIT | T02 | `00_PRODUCTION/REPORTS/carte_controle_lumumba.svg` | 2026-12-18 |
| T05 | Décider l'emprise du niveau | FAIT : carré 600 x 600 m centré sur la référence | T04 | `08_DOCUMENTATION/DECISIONS.md` | 2026-12-18 |
| T06 | Extraction 350 m, archive, conversion GeoJSON, carte | FAIT | T03 | `01_REFERENCES/OSM/2026-12-18_overpass_api_ref_350m/`, `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_osm_ref350_2026-12-18.geojson`, `carte_controle_lumumba_ref350.svg` | 2026-12-18 |
| T07 | Valider puis exécuter la requête du carré (coins manquants) | FAIT (validée et exécutée ; 1re tentative refusée HTTP 406, relancée avec User-Agent) | T05 | `01_REFERENCES/OSM/2026-12-18_overpass_api_carre600/` | 2026-12-19 |
| T08 | Choisir le système de coordonnées | FAIT : repère local en mètres, origine au point de référence | T05 | `DECISIONS.md` | 2026-12-19 |
| T09 | Archiver et convertir l'extraction du carré | FAIT | T07 | `01_REFERENCES/OSM/2026-12-18_overpass_api_carre600/`, `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_osm_carre600_2026-12-18.geojson` | 2026-12-19 |
| T10 | Découper au carré, projeter en mètres, rapport de lacunes | FAIT | T08, T09 | `lumumba_carre600_2026-12-18_local_m.geojson`, script `09_TOOLS/GIS/clip_project_local.py`, `00_PRODUCTION/REPORTS/LACUNES_LUMUMBA.md` | 2026-12-19 |
| T11 | Carte de contrôle finale du carré | FAIT (contrôlée visuellement) | T10 | `00_PRODUCTION/REPORTS/carte_controle_lumumba_carre600.svg` | 2026-12-19 |
| T12 | Script Blender idempotent : sol, routes, rail, empreintes extrudées à hauteur provisoire `APPROXIMATE` | FAIT (306 bâtiments, 39 voies, 8 rails, 5 596 triangles) | T10, T20 | `09_TOOLS/BLENDER/build_lumumba_blockout.py`, `02_ENVIRONMENTS/01_LUMUMBA/BLENDER/lumumba_blockout.blend`, aperçus dans `00_PRODUCTION/REPORTS/` | 2026-12-19 |
| T13 | Références photo des 8 bâtiments nommés dans l'emprise (Gare, CFCO, Préfecture, Grande Poste, Chambre de Commerce, LCB BANK, MTN, Yes Club ; Présidence et Electra sont hors du carré) | EN COURS : fiche de prise de vue prête ; prise de vue par le responsable | | `01_REFERENCES/PHOTOS/LUMUMBA/` + fiche source par photo | `01_REFERENCES/PHOTOS/LUMUMBA/FICHE_PRISE_DE_VUE.md`, `MODELE_SOURCE_PHOTOS.md`, photos dans `01_REFERENCES/PHOTOS/LUMUMBA/<CODE>/`
| T14 | Sources des hauteurs de bâtiments (OSM n'en a aucune) | BLOQUÉ | T13 | tableau hauteur + statut par bâtiment | |
| T15 | Confirmer ce que recouvre « Lumumba » (arrondissement 1 ou abords de la gare) | À VALIDER | | ligne dans `DECISIONS.md` | |
| T19 | Contrôle visuel des zones suspectes (coin sud-ouest vide, ouest du rail, bâtiments < 15 m² et > 2 000 m²) | EN COURS (le responsable fait le contrôle et rapporte) | T11 | résultats notés dans `LACUNES_LUMUMBA.md` | |
| T20 | Décider hauteur provisoire unique et largeurs de voie par catégorie pour le blockout | FAIT : 6 m ; 14 / 10 / 7 / 4 m | T10 | `DECISIONS.md`, `09_TOOLS/BLENDER/blockout_lumumba_params.json` | 2026-12-19 |
| T21 | Valider la largeur de rail (3 m par voie, proposée par l'assistant) | FAIT : 3 m par voie validé par le responsable | T12 | `DECISIONS.md` | 2026-12-19 |
| T22 | Contrôler le blockout dans Blender (échelle, lisibilité caméra, vue mascotte) | FAIT : blockout validé par le responsable (échelle et lisibilité OK) | T12 | retours notés dans le journal | 2026-12-19 |
| T23 | Préparer collisions simples et fusion par catégorie pour mobile | FAIT : 13 objets visuels (5 596 tris), 3 collisions, FBX vérifié par réimport Blender ; orientation Unity à vérifier (T24) | T16, T22 | `09_TOOLS/BLENDER/export_lumumba_unity.py`, `02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/` | 2026-12-19 |
| T24 | Importer le FBX dans Unity et vérifier l'orientation (CFCO attendue vers x=+322, z=+160) | FAIT : orientation correcte, CFCO à x +322, z +160 (vérifié par le responsable dans Unity) | T23 | retour noté dans le journal | 2026-12-19 |

## Transversal

| ID | Tâche | État | Dépend de | Sortie | Date |
|---|---|---|---|---|---|
| T16 | Choisir le moteur (Unity recommandé, non décidé) | FAIT : Unity (décision du responsable), puis **remplacé par Three.js le 2026-12-19** (jeu dans le navigateur, voir T28) | | `DECISIONS.md` | 2026-12-19 |
| T17 | Prévoir l'attribution OSM / ODbL dans les crédits du jeu | FAIT : textes proposés (démarrage, crédits, store) d'après les règles OSMF consultées le 2026-12-19 | | note dans `06_UI_UX/` | `06_UI_UX/ATTRIBUTION_OSM.md`
| T18 | Mettre le projet sous Git (versionnage des scripts et documents) | FAIT : dépôt Git local, branche main, `gh/` exclu ; publié sur GitHub `crimra/gmc-game` (public, SSH via alias `github-crimra`) le 2026-12-19 | | dépôt local | `.gitignore`, dépôt `.git`
| T25 | Validation juridique ODbL avant publication (géométrie du jeu : œuvre produite ou base dérivée ?) | À FAIRE avant sortie | T17 | avis dans `06_UI_UX/ATTRIBUTION_OSM.md` | |
| T26 | Intégrer les mentions OSM dans l'interface Unity (démarrage, crédits, À propos) | BLOQUÉ (interface non commencée) | T17 | écrans Unity | |
| T27 | Prototype Unity jouable sur le blockout (personnage temporaire, caméra, contrôles tactiles, construction de scène automatique) | ABANDONNÉ : remplacé par T28 (cible navigateur). Code conservé, jamais compilé | T23, T24 | `04_GAMEPLAY/PROTOTYPE_LUMUMBA/` | 2026-12-19 |
| T28 | Prototype web jouable Three.js sur le blockout (export glTF, personnage temporaire, caméra, joystick tactile, collisions) | À VALIDER : tourne dans le navigateur de l'ordinateur (60 images/s, déplacements et collisions vérifiés). Reste le test sur téléphone | T23 | `04_GAMEPLAY/PROTOTYPE_WEB/`, `02_ENVIRONMENTS/01_LUMUMBA/EXPORT_WEB/` | 2026-12-19 |
| T29 | Conception du jeu « Retrouve le 25 » : 3 niveaux (biscuits secs, gaufrettes, sandwich) dans Lumumba, parties de 1 à 3 min, mascotte héros | À VALIDER : brouillon de boucle de jeu et liste des points à trancher | T28 | `04_GAMEPLAY/CONCEPT/RETROUVE_LE_25_GAMEPLAY.md` | 2026-12-19 |
| T30 | Mascotte 3D : génération image vers 3D (Higgsfield Meshy, 30 crédits) et intégration dans le prototype web | À VALIDER : modèle généré (30 crédits) puis squelette et marche (8 crédits), visible et animé dans le jeu, vérifié dans le navigateur | T28 | `03_CHARACTERS/GMC/MODELE_3D/`, `04_GAMEPLAY/PROTOTYPE_WEB/jeu.js` | 2026-12-19 |
| T31 | Niveaux jouables « Retrouve le 25 » : menu des 3 niveaux, biscuits à ramasser, caisses à fouiller (3 fausses pistes, 1 vrai indice), score, chrono, points cumulés dans le navigateur, partage | À VALIDER : boucle complète vérifiée dans le navigateur (ordinateur et format téléphone simulé). Dates d'ouverture, ordre des niveaux, textes et visuels des biscuits à fournir | T29, T30 | `04_GAMEPLAY/PROTOTYPE_WEB/niveau.js` | 2026-12-19 |
| T32 | Habillage du décor (ARTISTIC) : couleurs de façades par bâtiment, fenêtres, toits en tôle, sol sableux, asphalte, ciel, soleil et ombres, palmiers, arbres, lampadaires avec collisions | À VALIDER : 60 images/s sur ordinateur ; à tester sur téléphone (ombres) | T28 | `04_GAMEPLAY/PROTOTYPE_WEB/decor.js` | 2026-12-19 |
| T33 | Gare CFCO détaillée | EN PARTIE : version stylisée d'après les planches (T34) ; photos réelles toujours nécessaires (fiche T13) pour valider la façade | T13 | `01_REFERENCES/PHOTOS/LUMUMBA/` | 2026-12-19 |
| T34 | Décor d'après les planches de concept : gare CFCO stylisée sur l'empreinte OSM, rond-point OSM fleuri avec monument, trottoirs, bordures rouges et blanches, marquages, passages piétons, taxis garés, marché, palette des façades, toits en tuiles, boutiques | À VALIDER : 60 images/s sur ordinateur ; taxis jaunes et monument à vérifier sur photo | T32 | `04_GAMEPLAY/PROTOTYPE_WEB/details.js`, `01_REFERENCES/CONCEPT/LUMUMBA/` | 2026-12-19 |
| T35 | Ambiance de Noël au crépuscule (ciel du soir, lampadaires et fenêtres allumés, 138 guirlandes, sapin sur le parvis) et points de repère : enseignes et épingles des 39 lieux nommés d'OSM (commerces, banques, restaurants, hôtels, services) | À VALIDER : 60 images/s sur ordinateur ; liste des commerces à compléter par le responsable (OSM partiel, 1 seule pâtisserie) ; droit d'afficher les noms d'enseignes réelles à vérifier (comme T25) | T34 | `04_GAMEPLAY/PROTOTYPE_WEB/noel.js`, `reperes.js`, `09_TOOLS/GIS/poi_vers_local.py` | 2026-12-19 |
| T36 | Carte indicative : mini-carte ronde (tourne avec la caméra, nord indiqué) et carte complète du quartier (nord en haut, noms de rues et des 39 lieux OSM, joueur, biscuits restants, caisses) | À VALIDER : vérifiée au format téléphone simulé ; le chrono continue quand la carte est ouverte (choix à confirmer) | T35 | `04_GAMEPLAY/PROTOTYPE_WEB/carte.js` | 2026-12-19 |
| T37 | Histoire simplifiée en 3 jours (validée le 2026-12-19) : bulles d'histoire au début et à la fin, compte à rebours avec bonus de vitesse, objet à trouver (affiche « À vendre » puis page « 5 »), Tonton à rattraper au jour 3 et à qui on offre un biscuit. Interface style jeu mobile : police Lilita One (OFL), icônes Phosphor pleines (MIT) à la place de tous les emojis, cadres épais, boutons en relief, mini-carte carrée | À VALIDER : textes = brouillons à faire valider par GMC ; Tonton = silhouette provisoire en attendant son modèle ; 3 jours testés au navigateur (61 fps) | T31, T36 | `04_GAMEPLAY/PROTOTYPE_WEB/niveau.js`, `icones.js`, `index.html`, `assets/` | 2026-12-19 |
| T38 | Mise en ligne Vercel : `index.html` à la racine qui redirige vers le jeu (le déploiement renvoyait 404 NOT_FOUND faute de page à la racine) | À VÉRIFIER sur l'adresse Vercel après redéploiement | T37 | `index.html` | 2026-12-19 |
| T39 | Quartier vivant et vrais produits : 26 passants animés (marche, discussions, personnes assises sur tabouret) qui réagissent à la mascotte par une bulle, 9 voitures qui roulent sur les rues OSM et freinent ou klaxonnent devant la mascotte, Tonton animé au jour 3 ; biscuits à ramasser = vraies photos GMC, paquets dans le menu, au ramassage et en fin de jour ; deux manettes fixes (Marcher à gauche, Caméra à droite) et boutons + et - à la place du panneau Réglages caméra | À VALIDER : testé au navigateur (60 fps), pas encore sur téléphone ; textes des passants = brouillons ; couleur des taxis de Pointe-Noire à confirmer | T37 | `pnj.js`, `produits.js`, `jeu.js`, `niveau.js`, `assets/` | 2026-12-19 |

## Prochaine tâche à lancer

T13 (prise de vue avec la fiche, couvre T19), puis T14 (hauteurs réelles). T15 et T17 restent ouvertes. Mode d'emploi : `00_PRODUCTION/PASSATION.md`.
