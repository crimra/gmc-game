# 03_CHARACTERS/GMC

Mascotte GMC : éléphant super-héros (masque, cape, short verts, débardeur jaune). Références 2D (non publiées, dossier `gh/`) : `gh/Planche de poses du héros éléphant GMC.png`, `gh/Mascotte.jpeg`, `gh/Profil.png`.

## Modèle 3D (T30)

| Fichier | `MODELE_3D/mascotte_gmc_meshy.glb` |
|---|---|
| Origine | Généré le 2026-12-19 par Higgsfield, modèle Meshy « Multi-Image to 3D », tâche `266e608c-67a3-4c76-8843-1a2f4fcc3b0a`, 30 crédits |
| Entrées | 3 vues découpées dans la planche de poses : face, profil gauche, dos |
| Réglages | texturé, 12 000 triangles visés, symétrie forcée, sans squelette ni animation |
| Résultat | 1 maillage, 12 000 triangles, 1 texture 2048 × 2048, 3,0 Mo |
| Statut | `ARTISTIC`, **à valider par le responsable et GMC** |

Constat au contrôle visuel : fidèle à la planche (visage, masque, cape, chaussures). Le texte « GMC » de l'écusson est flou. Le dos de la cape et des oreilles est déduit de la vue de dos.

## Version avec squelette et marche (utilisée par le jeu)

| Fichier | `MODELE_3D/mascotte_gmc_meshy_rig_marche.glb` |
|---|---|
| Origine | Higgsfield, Meshy « 3D Rigging » sur le modèle ci-dessus, tâche `da3b1adc-6c06-4027-9b92-9ef7d79f1b2e`, 8 crédits, coût accepté par le responsable |
| Contenu | squelette humanoïde de 24 os, animation « Casual_Walk » (4,2 s), plus une sphère d'aide `Icosphere` (retirée par le jeu) |
| Contrôle | rendu Blender de 4 images du cycle : jambes alternées, trompe et oreilles non déformées |

Dans le jeu : 1,2 m de haut ; l'avancée du bassin de l'animation est neutralisée ; cadence des pas réglée sur la vitesse (`CADENCE` dans `jeu.js`, `ARTISTIC`), léger glissement des pieds en course.

Pistes : alléger la texture (1024 px) pour le téléphone ; refaire l'écusson avec le logo officiel.

## Trompe réorientée (version actuelle du jeu)

`MODELE_3D/mascotte_gmc_meshy_rig_marche_trompe.glb`, produit par `09_TOOLS/BLENDER/ajuster_trompe_mascotte.py` (relançable, refuse d'écraser sans `--force`) à partir de la version avec squelette, qui n'est pas modifiée. Le modèle généré avait une trompe droite tendue vers l'avant. Demande du responsable le 2026-12-19 : suivre l'orientation et la forme de la planche et de `gh/Mascotte.jpeg` (trompe courbée sur le côté gauche du personnage, bout relevé). Réglages retenus : courbure sur le côté 55°, relevée de 35°, longueur x0,85, flexion progressive depuis la base, normales d'origine conservées. Essais écartés : vers le bas (32° puis 75°), et côté 70° (la trompe rentrait dans la joue). Squelette et marche inchangés. Valeurs `ARTISTIC`.
