# Prototype web jouable Lumumba (T28)

But : se promener dans le blockout réel de Lumumba **dans un navigateur de téléphone** pour juger l'échelle, la lisibilité et la caméra avant de modéliser.

Technologie : Three.js 0.160.0 chargé depuis le CDN jsdelivr (connexion internet nécessaire). Aucune installation.

Statut au 2026-12-19 : **testé dans le navigateur de l'ordinateur** (60 images/s, marche 4 m/s, course 7 m/s, collision contre la gare, mur invisible ouest à x = -300). **Pas encore testé sur téléphone.**

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page du jeu : affichage de test, réglages caméra, mention OSM |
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
