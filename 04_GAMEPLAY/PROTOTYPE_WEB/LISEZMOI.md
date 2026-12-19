# Prototype web jouable Lumumba (T28)

But : se promener dans le blockout réel de Lumumba **dans un navigateur de téléphone** pour juger l'échelle, la lisibilité et la caméra avant de modéliser.

Technologie : Three.js 0.160.0 chargé depuis le CDN jsdelivr (connexion internet nécessaire). Aucune installation.

Statut au 2026-12-19 : **testé dans le navigateur de l'ordinateur** (60 images/s, marche 4 m/s, course 7 m/s, collision contre la gare, mur invisible ouest à x = -300). **Pas encore testé sur téléphone.**

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page du jeu : affichage de test, réglages caméra, mention OSM |
| `niveau.js` | Jeu « Retrouve le 25 » (T31) : menu, placement des objets, score, sauvegarde, partage |
| `decor.js` | Habillage du décor (T32) : matières, lumière, ciel, végétation, mobilier |
| `details.js` | Détails d'après les planches de concept (T34) : gare, rond-point, trottoirs, marquages, voitures, marché |
| `noel.js` | Ambiance de Noël au crépuscule (T35), désactivable avec `?jour` |
| `reperes.js` | Enseignes et épingles des lieux nommés d'OSM (T35) |
| `carte.js` | Carte indicative (T36) : mini-carte et carte complète |
| `icones.js` | Icônes Phosphor et police Lilita One (T37) |
| `pnj.js` | Passants, voitures, Tonton animé (T39) |
| `produits.js` | Photos des biscuits et paquets GMC (T39) |
| `assets/` | `polices/` Lilita One (licence OFL) et `icones/` Phosphor pleines (licence MIT) |
| `jeu.js` | Chargement du quartier et de la mascotte, caméra, joystick, collisions |
| `../../02_ENVIRONMENTS/01_LUMUMBA/EXPORT_WEB/lumumba_blockout.glb` | Quartier (556 Ko), généré par `09_TOOLS/BLENDER/export_lumumba_web.py` |

## Lancer sur l'ordinateur

La page doit être servie par un serveur local (un double-clic sur `index.html` ne charge pas le quartier).

```bash
cd "/Users/smithmounkassa/Documents/GAME GMC" && python3 -m http.server 8765 --bind 127.0.0.1
```

Puis ouvrir http://127.0.0.1:8765/04_GAMEPLAY/PROTOTYPE_WEB/index.html

Réglages par l'adresse : `?incl=20&dist=7` (inclinaison en degrés, distance en mètres).

## Commandes

| | Ordinateur | Téléphone |
|---|---|---|
| Avancer, tourner | ZQSD (AZERTY), WASD ou flèches ; ou glisser sur la moitié gauche | joystick : poser le doigt sur la moitié gauche |
| Courir | Maj | joystick poussé à fond |
| Tourner la caméra | glisser sur la moitié droite | glisser sur la moitié droite |

## Fonctionnement

- **Collisions** : à partir des maillages `COL_*` du blockout, le jeu extrait le pied de chaque mur (segments 2D) et repousse le personnage (cercle de 0,3 m). Sol plat : pas de gravité.
- **Caméra** : troisième personne, se rapproche quand un bâtiment cache le personnage (rayon contre `COL_BATIMENTS`).
- **Départ** : milieu de la route principale la plus proche du centre de la gare (est 52,7 m, nord 3,8 m). Le centre de la gare tombe dans le bâtiment.
- **Valeurs `ARTISTIC`** : personnage 1,2 m, vitesses 4 et 7 m/s, caméra 25° et 9 m (réglables dans le panneau « Réglages caméra »), champ 60° en paysage et 75° en portrait.

## À vérifier sur téléphone

- [ ] Le quartier se charge (temps de chargement ?).
- [ ] Joystick et rotation de caméra au doigt confortables.
- [ ] Images/s affichées proches de 60.
- [ ] Personnage lisible, inclinaison et distance de caméra préférées (noter les valeurs du panneau).
- [ ] Portrait ou paysage ?

Pour l'ouvrir sur un téléphone, la page doit être en ligne (par exemple GitHub Pages) : à décider, car cela publie le prototype.

## Limites

- Mascotte 3D générée (T30), animée par code sans squelette. Pas encore d'objectif de jeu (voir `04_GAMEPLAY/CONCEPT/`).
- Hauteurs toutes à 6 m et largeurs de voie estimées (`APPROXIMATE`) en attendant T13 et T14.
- Mention OSM provisoire en bas à droite (l'interface finale est T26).
- Le quartier `.glb` est une géométrie dérivée d'OSM : question du partage à l'identique ouverte (T25).

## Jeu « Retrouve le 25 » (T31)

- Menu : 3 niveaux (Gaufrettes, Biscuits sandwich, Biscuits secs). Ordre et dates d'ouverture **à confirmer** : réglés dans `NIVEAUX` en haut de `niveau.js` (`ouverture: '2026-12-21'` verrouille le niveau avant cette date ; `null` = ouvert).
- Dans un niveau : 8 biscuits (+50, ramassés en passant dessus), 4 caisses « ? » à fouiller (bouton Fouiller, ou E / Espace) : 3 fausses pistes (-100) et 1 vrai indice (+300 et +200 mission). Le vrai indice termine le niveau. Score maximal : 900.
- Placement : tiré au hasard mais identique pour tous les joueurs (graine par niveau), seulement dans la zone accessible à pied depuis le départ (remplissage sur une grille de 2 m, les murs bloquent), dans un rayon de 90 m. Les caisses prennent les places les plus éloignées.
- Sauvegarde : `localStorage` clé `gmc25_lumumba`, meilleur score par niveau ; le total cumulé est la somme des meilleurs scores (rejouer ne fait pas gonfler le total). Un joueur averti peut modifier ces valeurs : pas de lot sans contrôle.
- Partage : partage natif du téléphone, sinon WhatsApp (sans numéro), avec le score et le lien du jeu.
- Provisoire : biscuits en disques de couleur (packshots officiels attendus), textes d'humour non validés par GMC, morceaux du 25 par niveau « 2 », « 5 », « 25 » (à valider).
- `?debug` dans l'adresse affiche le panneau technique (coordonnées, images/s).

## Habillage du décor (T32)

Tout est `ARTISTIC` et calculé dans le navigateur ; la géométrie OSM n'est ni déplacée ni complétée.
- Bâtiments : une couleur pastel par bâtiment (composantes connexes du maillage), motif de fenêtres et volets tous les 3,2 m, deux niveaux de 3 m, soubassement, corniche, toit en tôle. Les façades réelles restent à documenter (T13, T14).
- Sol sableux, asphalte pour les voies principales, revêtement plus clair pour les secondaires, ballast pour le rail (qui est payé ou non n'est pas vérifié).
- Ciel dégradé, soleil chaud et haut, ombres dans un carré de 90 m autour du joueur (le soleil suit le joueur).
- 260 palmiers, 200 arbres, 141 lampadaires : positions tirées au sort (graine fixe) hors routes, rail et bâtiments ; lampadaires en bord de voie, bras tourné vers la route ; petit carré de collision autour de chaque tronc et mât.

## Détails d'après les planches de concept (T34)

Direction artistique : `01_REFERENCES/CONCEPT/LUMUMBA/` (images générées, ARTISTIC). Lit `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_local_m.geojson` au chargement.
- Gare CFCO : posée sur l'empreinte OSM (way 307300297, 69 × 21 m, VERIFIED) ; murs 6,2 m, pavillon central 9,5 m avec pignon, horloge et enseigne, pavillons d'extrémité, toits en tuiles (hauteurs APPROXIMATE, façade ARTISTIC). Parvis, potelets, bacs, drapeau du Congo. Le bloc gris du blockout est masqué, sa collision est conservée.
- Rond-point : centre et rayon ajustés sur l'anneau OSM `junction=roundabout` (VERIFIED) ; îlot gazonné, bordure rouge et blanche, fleurs, monument générique (ARTISTIC, aucun personnage représenté, à remplacer d'après photo).
- Trottoirs de 2,6 m et bordures (rouges et blanches sur les voies principales, grises ailleurs) calculés depuis les bords des maillages de routes ; rien n'est posé sur une route ou un bâtiment.
- Tirets d'axe sur les voies principales, passages piétons à 8 m de l'anneau.
- Voitures garées (surtout taxis jaunes comme sur la planche ; couleur réelle des taxis de Pointe-Noire non vérifiée), marché de 26 étals ; collisions simples.
- Façades : palette des planches, un bâtiment sur deux avec vitrines et bandeau de store coloré au rez-de-chaussée, 40 % de toits en tuiles.

## Noël et points de repère (T35)

- Ambiance par défaut : soir de Noël (ciel orangé, soleil bas, lampadaires allumés avec halo et flaque de lumière, une fenêtre sur deux allumée, arcades de la gare éclairées). `?jour` dans l'adresse rend l'ambiance de jour.
- Guirlandes clignotantes entre lampadaires voisins (18 à 42 m), festons sur l'avant-toit et le pignon de la gare, sapin lumineux avec étoile dorée GMC sur le parvis (collision). Tout est ARTISTIC.
- Repères : `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_poi_2026-12-19_local_m.json` (39 lieux OSM). Chaque lieu reçoit une enseigne avec pictogramme et nom, posée sur le mur le plus proche à moins de 16 m, sinon un totem ; une épingle flottante de taille constante le signale à moins de 140 m. Couleurs par catégorie, aucun logo de marque.
- Pour ajouter une pâtisserie ou une boutique absente d'OSM : l'idéal est de la cartographier dans OpenStreetMap puis de relancer la requête et `poi_vers_local.py` ; sinon l'ajouter à la main dans le JSON avec `"statut": "APPROXIMATE (fourni par le responsable)"`.

## Carte indicative (T36)

- Mini-carte ronde en haut à droite pendant un niveau : 70 m autour de la mascotte, tournée dans le sens de la caméra (pastille N pour le nord), biscuits restants en jaune, caisses « ? » en vert, pictogrammes des lieux.
- Toucher la mini-carte (ou touche M) ouvre la carte complète du carré de 600 m, nord en haut : bâtiments, voies (principales en jaune), rail, gare, îlot du rond-point, noms des rues et des lieux OSM, position et orientation de la mascotte. Bouton « Fermer la carte ».
- Fond dessiné dans le navigateur depuis `lumumba_carre600_2026-12-18_local_m.geojson` (OSM, ODbL, attribution sous la carte). Carte simplifiée, indicative.
- Le chrono continue pendant que la carte est ouverte.

## Histoire et style (T37)

- Jour 1 « L'alerte » : trouver l'affiche « À vendre : le 25 décembre », morceau « 2 ».
- Jour 2 « Recherché » : trouver la page perdue par Tonton, morceau « 5 ».
- Jour 3 « Le coupable » : rattraper Tonton (il fuit quand on approche) avec au moins un biscuit ; il rend la page.
- Compte à rebours, bonus de 5 points par seconde restante. Textes dans `NIVEAUX` (niveau.js), brouillons à valider par GMC.
- Pas d'emoji : icônes Phosphor (MIT) et police Lilita One (OFL), copies locales dans `assets/`.

## Mise en ligne (Vercel)

- Le dépôt est publié tel quel (site statique, sans compilation). Le `index.html` à la racine du dépôt redirige vers `04_GAMEPLAY/PROTOTYPE_WEB/index.html`.
- Les fichiers chargés par le jeu (`02_ENVIRONMENTS/.../*.glb`, GeoJSON, POI, mascotte) sont dans le dépôt ; Three.js vient du CDN jsDelivr.

## Quartier vivant et commandes (T39)

- Manette verte à gauche : marcher (à fond = courir). Manette jaune à droite : tourner et incliner la caméra. Boutons + et - : distance. Ordinateur : ZQSD ou flèches, souris pour la caméra, molette pour la distance.
- Passants et voitures : `pnj.js` (nombres en tête de fichier). Ressources et licences : `assets/LISEZMOI.md`.

