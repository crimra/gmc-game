# Retrouve le 25 : conception du jeu (T29)

Statut : **BROUILLON à valider** (2026-12-19). Sources : decks de campagne sOmedia (dossier `gh/`, non publié), `TRACABILITE_JEU_RETROUVE_LE_25.md` (non publié), réponses du responsable dans la conversation du 2026-12-19.

## Décisions du responsable (2026-12-19)

| Sujet | Décision |
|---|---|
| But du jeu | Retrouver le 25 décembre, comme dans la stratégie de campagne |
| Usage | Promotion de la marque GMC (campagne de Noël) |
| Durée d'une partie | 1 à 3 minutes |
| Niveaux | **3 niveaux, un par famille de biscuits** : biscuits secs, gaufrettes, biscuits sandwich |
| Décor | **Lumumba** (quartier réel de la gare CFCO) est le quartier du jeu |
| Héros | La mascotte éléphant GMC (planche de personnage existante en 2D) |
| Modèle 3D de la mascotte | Génération image vers 3D (Higgsfield, Meshy), modèle seul sans squelette |
| Dépôt public | Accepté : le code du jeu peut être public |
| Ouverture des niveaux | **Un niveau par jour** (dates à fournir) |
| Score | **Points cumulés dans le navigateur du joueur** (pas de serveur), avec **partage de chaque niveau** |
| Gaufrettes | TURBO, CROCOO, CROUSTY |
| Biscuits sandwich | JOCKER, GOOOL |
| Biscuits secs | DÉLICE, GALETTY |

Écarts avec les decks, désormais tranchés : le deck « LIGNE » prévoyait 7 niveaux (un par gamme), le deck de concept 5 niveaux (un par jour), avec un garçon comme héros. Le responsable retient 3 niveaux et la mascotte.

## Proposition de boucle de jeu (à valider)

Une partie = un niveau, 1 à 3 minutes, dans Lumumba.

1. **Arrivée** : courte scène, le calendrier passe de 24 à 26. Objectif affiché.
2. **Explorer** : la mascotte se déplace (joystick) dans le quartier. Des repères lumineux guident.
3. **Ramasser** les biscuits de la famille du niveau : +50 points chacun, ils remplissent la jauge de vitalité.
4. **Fouiller** des objets suspects : un seul est le **vrai indice** (+300), les autres sont des **fausses pistes** (-100, message drôle).
5. **Trouver** le vrai indice : un **fragment du 25** apparaît (+200, mission terminée).
6. **Partager** : écran de fin avec score, temps et bouton de partage.

Après les 3 niveaux, les 3 fragments reforment le 25 : animation finale, « Le bonheur se croque avec les biscuits GMC ».

Barème repris du deck de concept : biscuit +50, vrai indice +300, mission +200, fausse piste -100.

## Points à trancher

- [x] Gammes par famille : fournies le 2026-12-19 (orthographe à confirmer : « Joker » écrit par le responsable, « JOCKER » dans les documents).
- [ ] Dates d'ouverture des 3 niveaux, et ordre des familles.
- [ ] Vérification des scores : un score gardé dans le navigateur peut être modifié par un joueur averti ; à prévoir si des lots en dépendent.
- [ ] Partage : WhatsApp (numéro officiel GMC inconnu), Facebook, ou lien simple ?
- [ ] Où se trouvent les objets dans Lumumba : lieux réels à choisir (gare, rues), positions `ARTISTIC`.
- [ ] Packshots officiels des biscuits pour les objets à ramasser.
- [ ] Textes d'humour : à rédiger, puis valider par GMC.

## Règle de charte

Pas de rouge (ancienne charte GMC). Palette : vert, jaune, beige, blanc. Les paquets et biscuits passent avant la mascotte. Jamais de tiret long dans les textes visibles.

## Mise en œuvre

Première version jouable le 2026-12-19 : T31, `04_GAMEPLAY/PROTOTYPE_WEB/niveau.js` (détails dans le LISEZMOI du prototype).
