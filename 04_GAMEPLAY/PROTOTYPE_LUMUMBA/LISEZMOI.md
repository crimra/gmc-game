# Prototype jouable Lumumba (T27)

> **ABANDONNÉ le 2026-12-19** : le jeu doit tourner dans le navigateur, le moteur retenu est Three.js. Voir `04_GAMEPLAY/PROTOTYPE_WEB/` (T28). Ce paquet Unity est conservé pour l'historique, il n'a jamais été compilé.

But : se promener dans le blockout réel de Lumumba sur téléphone pour juger l'échelle, la lisibilité et la caméra **avant** de modéliser quoi que ce soit.

Statut : **code écrit le 2026-12-19 sans Unity disponible sur la machine de l'assistant. Jamais compilé ni testé.** Les erreurs de compilation sont possibles : les signaler avec le message exact de la console Unity.

## Contenu

Paquet Unity local `com.gmc.prototype/` (chargé depuis le disque, le code reste ici et n'est pas copié dans le projet) :

| Fichier | Rôle |
|---|---|
| `Editor/LumumbaConstructeurScene.cs` | Menu **GMC > Construire la scène Lumumba** : copie le FBX du dépôt, règle son import, construit la scène |
| `Runtime/GmcControles.cs` | Joystick virtuel (moitié gauche de l'écran), glisser pour tourner la caméra (moitié droite), clavier et souris dans l'éditeur |
| `Runtime/GmcJoueur.cs` | Personnage **temporaire** (capsule, pas la mascotte), apparition près de la gare sur une place libre |
| `Runtime/GmcCamera.cs` | Caméra à la troisième personne, se rapproche quand un bâtiment cache le personnage |
| `Runtime/GmcHudPrototype.cs` | Affichage de test : position x/z, latitude/longitude approchées, images/s, mention OSM |

## Installation (une fois, sur la machine qui a Unity 6)

1. Récupérer le dépôt à jour : `git pull`.
2. Unity Hub > **New project** > éditeur Unity 6 > modèle **Universal 3D**.
   - Project name : `UNITY_GMC`
   - Location : le dossier `04_GAMEPLAY` du dépôt
   - Résultat attendu : `04_GAMEPLAY/UNITY_GMC/`
3. Unity fermé, ouvrir `04_GAMEPLAY/UNITY_GMC/Packages/manifest.json` dans un éditeur de texte et ajouter cette ligne en tête de la liste `"dependencies"` :
   ```json
   "com.gmc.prototype": "file:../../PROTOTYPE_LUMUMBA/com.gmc.prototype",
   ```
   (chemin relatif : il marche sur toutes les machines qui ont le dépôt).
4. Rouvrir le projet. Le menu **GMC** apparaît dans la barre du haut.
5. **GMC > Construire la scène Lumumba**. Fin attendue : message « Scène construite » avec **13 objets visuels et 3 objets de collision**.
6. Appuyer sur **Play**.

Le menu se relance sans risque : il demande avant de remplacer la copie du FBX (si l'export a changé) ou la scène.

## Commandes

| | Éditeur | Téléphone |
|---|---|---|
| Avancer, tourner | ZQSD, WASD ou flèches | joystick : poser le doigt sur la moitié gauche |
| Courir | Maj | joystick poussé à fond |
| Tourner la caméra | clic droit maintenu + souris | glisser sur la moitié droite |

## À vérifier pendant le test

- [ ] La scène se construit sans erreur dans la console.
- [ ] Le personnage apparaît sur la route principale au nord-est de la gare, pas dans un bâtiment. La position affichée en haut à gauche est proche de x +52,7, z +3,8.
- [ ] Les bâtiments bloquent le passage, les routes et la voie ferrée se traversent (elles n'ont pas de collision).
- [ ] Les murs invisibles arrêtent le personnage au bord du carré de 600 m.
- [ ] La caméra ne traverse pas les bâtiments.
- [ ] Sur téléphone : le personnage reste lisible, images/s proches de 60.
- [ ] Ressenti des tailles : rues trop larges ou trop étroites ? Bâtiments de 6 m crédibles ? Temps pour traverser le niveau ?

Les réponses servent à régler les valeurs `ARTISTIC` (taille du personnage 1,2 m, vitesses 4 et 7 m/s, distance caméra 9 m) et à préparer la mascotte.

## Aperçu sans Unity

`09_TOOLS/BLENDER/apercu_camera_prototype.py` reproduit dans Blender la vue de la caméra du jeu (mêmes réglages) : images dans `00_PRODUCTION/REPORTS/APERCU_PROTOTYPE/`. Ce n'est pas un rendu Unity (éclairage, matériaux et évitement des bâtiments approchés).

Constats du 2026-12-19 sur ces images :
- Le centre de la gare (29, -20) tombe dans le bâtiment : le personnage apparaissait collé au mur, caméra plaquée contre lui. Point de départ déplacé sur la route principale la plus proche (52,7 ; 3,8).
- Avec une inclinaison de 35° et un champ de 60°, l'horizon n'est jamais visible : on voit surtout le sol et des pieds de murs. Une inclinaison plus faible (environ 20°) montrerait les façades et le lointain. Choix `ARTISTIC` à faire pendant le test.
- Les grands espaces goudronnés dominent l'image : normal pour un blockout sans trottoirs, mobilier ni végétation.

## Ce que le prototype ne fait pas

- Pas de mascotte, pas d'animation, pas d'objectif de jeu.
- Pas d'interface finale : la mention OSM affichée en bas à droite est provisoire (T26).
- Hauteurs toutes à 6 m et largeurs de voie estimées (`APPROXIMATE`) en attendant T13 et T14.

## Versionnage

Le projet `UNITY_GMC` peut être ajouté au dépôt (`Assets/`, `Packages/`, `ProjectSettings/`). Le `.gitignore` exclut les caches Unity et la copie du FBX, qui est régénérée par le menu.
