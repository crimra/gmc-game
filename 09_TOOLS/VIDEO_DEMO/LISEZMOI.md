# Vidéo de démo, 30 s (T65)

Outils du montage du 2026-12-24. Les médias (plans animés, narration, captures) sont hors dépôt : `07_BUILD_EXPORTS/VIDEO/`, sur le Mac du responsable.

1. `recevoir.py <dossier>` : reçoit les images du jeu envoyées par la page locale (port 8771, ce Mac seulement).
2. Captures : le jeu local est avancé image par image (1/30 s) depuis la console, 720 x 1280 (1080 x 1920 pour l'écran final).
3. `images.swift` : découpe un plan animé en images. `musique.py <sortie.wav>` : musique originale calculée, sans droits tiers.
4. `mixer.py <montage>` : narration placée phrase par phrase, musique baissée sous la voix, bruitages.
5. `monter.py <travail>` : 900 images avec textes et écran final. `coder.swift <images> <son.wav> <sortie.mp4>` : fichier final.

Dossier de travail attendu : `montage/` (p1 à p4, s1 à s4.wav, voix.wav) et `capture/` (prise_a, prise_b, prise_c, fin2, carte/c1.jpg).
