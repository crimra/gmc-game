# Suivi des joueurs (T66)

- `04_GAMEPLAY/PROTOTYPE_WEB/suivi.js` : balise dans le jeu. Signaux : visite, jeu chargé, mission lancée, gagnée, perdue, partage.
- `fonctions/compter.mjs` : fonction Netlify qui les range dans l'espace « suivi » (Netlify Blobs), à l'heure du serveur, Pointe-Noire.
- `bilan.py` : tableau par jour, à lancer sur le Mac connecté à Netlify : `python3 09_TOOLS/SUIVI/bilan.py`.

Aucun nom, aucune adresse IP enregistrée. Un numéro au hasard gardé dans le téléphone sert à compter les personnes ; le pays vient de Netlify.
« Personnes » veut dire « téléphones ou navigateurs différents » : une personne sur deux appareils compte deux fois.

- Ne pas compter un appareil de l'équipe : ouvrir une fois le jeu avec `?suivi=non` (`?suivi=oui` pour revenir).
- Vérifier le compteur en ligne : ouvrir avec `?de=controle` ; le bilan écarte cet appareil.
- Savoir d'où viennent les joueurs : ajouter `?de=facebook`, `?de=affiche`... au lien partagé.

Mise en ligne : la fonction a besoin de `@netlify/blobs`. Dans un dossier temporaire : `npm install @netlify/blobs --ignore-scripts`,
copier `fonctions/` à côté, puis ajouter `--functions fonctions` à la commande `netlify deploy` habituelle.
Sans cette option, la mise en ligne retirerait le compteur (les données déjà reçues restent).
