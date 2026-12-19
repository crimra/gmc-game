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

Dans le jeu : mis à 1,2 m de haut, animé par code (rebond, dandinement, respiration). Pas de squelette : un vrai cycle de marche demandera un rig (Meshy rigging ou Blender).

Pistes : alléger la texture (1024 px) pour le téléphone ; refaire l'écusson avec le logo officiel.
