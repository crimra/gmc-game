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

## Histoire du jeu (décisions du 2026-12-19, d'après le film du deck)

Le film : les calendriers passent du 24 au 26 ; Tonton a volé la page du 25 pour échapper aux cadeaux ; des héros suivent les indices (affiche « 24, 26 », guirlandes rangées, page qui dépasse d'une poche) ; le plus jeune offre un biscuit GMC, Tonton remet la page. Règle du deck : le produit fait avancer l'histoire, le partage (pas la magie) change Tonton.

| Niveau | Acte | Famille | Ce qu'on trouve |
|---|---|---|---|
| 1 | L'alerte : flash TV « 24 → 26 », voisins paniqués, témoignages | Gaufrettes | l'affiche « À vendre : le 25 décembre », morceau « 2 » |
| 2 | Recherché : filature, guirlandes rangées, témoins, fausses pistes | Biscuits sandwich | la page qui dépassait de la poche de Tonton, morceau « 5 » |
| 3 | Le coupable : Tonton coincé, il refuse, on lui offre un biscuit GMC | Biscuits secs | la page entière, le coffre de Tonton s'ouvre, le 25 revient partout |

- **Version simplifiée retenue (oral, 2026-12-19)** : même règle chaque jour. Bulles d'histoire, on ramasse les biscuits, on trouve l'objet signalé par un faisceau (affiche, puis page), scène de fin. Au jour 3, on rattrape Tonton qui fuit ; sans biscuit il refuse, avec un biscuit il cède.
- Abandonné car trop « casse-tête » : témoins à interroger, biscuit échangé contre un indice, lieux à chercher sur la carte. La carte reste une aide.
- Compte à rebours (2 min 30, 3 min au jour 3), bonus de 5 points par seconde restante, 2 caisses « fausse piste » drôles par jour.
- Tonton : modèle 3D à générer à partir d'une image fournie par le responsable (coût annoncé avant génération) ; silhouette provisoire en attendant.
- Passants, voitures : packs libres CC0 (Quaternius, Kenney) autorisés, à intégrer.
- Style : police Lilita One, icônes Phosphor pleines, aucun emoji, cadres épais et boutons en relief.
- Textes (dialogues, humour) : brouillons à faire valider par GMC.
