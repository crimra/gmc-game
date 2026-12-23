# Ressources du prototype web

| Dossier | Contenu | Source | Licence | Date |
|---|---|---|---|---|
| `polices/` | Lilita One | Google Fonts (dépôt google/fonts) | SIL OFL 1.1 (`OFL.txt`) | 2026-12-19 |
| `icones/` | 23 icônes Phosphor, version pleine | paquet npm `@phosphor-icons/core` 2.1.1 | MIT (`icones/LICENSE.txt`) | 2026-12-19 |
| `pnj/` | 7 personnages animés (homme1, homme2, homme_manches, femme, femme_casual, femme_debardeur, femme_robe) | Quaternius, via Poly Pizza (poly.pizza/m/HMnuH5geEG, fjHyMd5Wxw, DLptRuewTn, AQsd9ngvKU, jpKRgGDxhk, XqzeZGB7iU, zMyPlQXBzq) | CC0 1.0 | 2026-12-19 |
| `vehicules/` | taxi, voiture1, voiture2, suv | Quaternius, via Poly Pizza (poly.pizza/m/x43lOScTpN, unqqkULtRU, Cz6yDaUcM9, xsMtZhBkxL) | CC0 1.0 | 2026-12-19 |
| `produits/` | photos des biscuits hors paquet et des paquets GMC | fournies par le responsable du projet (2026-12-19), redimensionnées (512 et 480 px) | propriété de GMC, usage réservé à la campagne | 2026-12-19 |

Notes :
- Personnages : couleurs de peau et de vêtements changées dans le code (`pnj.js`) pour coller au quartier (ARTISTIC).
- Depuis T43, on ramasse des paquets et le biscuit en sort. Joker n'a pas de photo hors paquet : un éclair sort du paquet en attendant. Galetty : fond blanc rendu transparent dans le code.
- Le dépôt est public : les photos produits y sont visibles, comme dans le jeu en ligne.
- `leger/` (T49) : copies allégées utilisées par le jeu (mascotte, personnages, photos en WebP, logo). Créées par `09_TOOLS/ALLEGER/alleger_assets.py`, à relancer si un original change. Mêmes licences que les originaux.
- `moteur/` : Three.js 0.160.0 (moteur 3D et 3 modules), licence MIT, téléchargé de cdn.jsdelivr.net le 2026-12-23, non modifié (`SHA256SUMS`). Placé dans le jeu pour ne dépendre d’aucun site extérieur.
- `leger/campagne.webp` : visuels de campagne GMC fournis par le responsable, réunis par `09_TOOLS/ALLEGER/planche_campagne.py`. Propriété de GMC, hors licence libre.
