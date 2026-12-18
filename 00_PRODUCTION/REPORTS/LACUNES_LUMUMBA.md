# Rapport de lacunes : niveau Lumumba (carré 600 m)

Date : 2026-12-19
Données analysées : `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_local_m.geojson`
Source : extraction Overpass du 2026-12-18 (base OSM `2026-12-18T23:15:08Z`), voir `01_REFERENCES/OSM/2026-12-18_overpass_api_carre600/SOURCE.md`.
Carte : `00_PRODUCTION/REPORTS/carte_controle_lumumba_carre600.svg`

Rappel : « présent dans OSM » veut dire `VERIFIED` au sens d'AGENTS.md (source consultée), **pas** vérifié sur le terrain. Les manques ci-dessous ne doivent jamais être comblés par des géométries inventées.

## 1. Ce qui est disponible

| Élément | Quantité | Remarque |
|---|---|---|
| Bâtiments | 306 (265 entièrement dedans, 41 qui débordent du carré) | Gardés entiers, jamais coupés |
| Emprise bâtie totale | 72 900 m² environ (20 % du carré) | Médiane 109 m² par bâtiment |
| Voies routières | 39 tronçons, 5,3 km | primary 705 m, tertiary 545 m, unclassified 871 m, residential 2 785 m, service 413 m |
| Voie ferrée | 8 tronçons, 2,9 km cumulés | Faisceau Congo - Océan, plusieurs voies parallèles |
| Bâtiments nommés | 8 | Gare de Pointe-Noire, CFCO, Préfecture, Grande Poste, Chambre de Commerce, LCB BANK, MTN, Yes Club |

Hors emprise, à noter : la Présidence et Electra (présents dans l'extraction 350 m) sont **en dehors** du carré.

## 2. Lacunes de données

| # | Lacune | Impact pour le jeu | Traitement proposé | Statut futur |
|---|---|---|---|---|
| L1 | **Aucune hauteur** (`height`, `building:levels` : 0 / 306) | Volumes impossibles à extruder fidèlement | Hauteur neutre provisoire unique pour le blockout, puis relevé photo (T13, T14) | `APPROXIMATE` |
| L2 | **Aucun chemin piéton** (`footway`, `path`, `steps`) | Circulation de la mascotte hors chaussée non définie | Relevé terrain ou photos ; sinon tracés de gameplay | `APPROXIMATE` ou `ARTISTIC` |
| L3 | **Aucune largeur de voie** (`width`, `lanes` : 0 / 39) ; trottoirs absents | Largeur des rues à estimer | Largeurs par catégorie (à valider), puis contrôle visuel | `APPROXIMATE` |
| L4 | Revêtement connu sur 2 voies seulement ; sens unique sur 7 | Matériaux (asphalte, sable) à décider | Photos | `APPROXIMATE` / `ARTISTIC` |
| L5 | 7 voies sur 39 sans nom | Faible ; repérage et signalétique | Laisser sans nom ou vérifier sur place | |
| L6 | **Données bâties anciennes** : 240 bâtiments datés de 2019, 63 de 2018, 3 plus récents | Constructions ou démolitions depuis 2019 non reflétées | Comparer à une vue récente (référence visuelle manuelle uniquement) | à contrôler |
| L7 | Pas de végétation, d'eau, d'occupation du sol, de mobilier | Le sol entre les bâtiments est inconnu (cour, sable, parking, terrain vague) | Hors requête actuelle : requête complémentaire possible (`landuse`, `natural`, `amenity=parking`) | à décider |
| L8 | 20 bâtiments de moins de 15 m² | Cabanes, kiosques ou erreurs de saisie | Vérifier visuellement avant modélisation | à contrôler |
| L9 | 4 bâtiments de plus de 2 000 m² | Entrepôts ou bâtiments ferroviaires probables, à identifier | Photos | à contrôler |

## 3. Zones peu denses (possibles manques OSM)

Nombre de bâtiments par case de 100 × 100 m (centroïde) et part bâtie de la case. Haut = nord, gauche = ouest. La gare est au centre.

```
  4/ 3%    4/23%   13/46%   13/20%   18/23%   30/32%
  9/10%    2/ 5%    7/15%   21/27%   13/47%   10/18%
  9/37%    9/10%    2/13%    7/10%    4/22%    5/10%
  4/10%    8/33%    7/ 6%    5/19%    5/ 6%   12/32%
  0/ 0%    6/ 7%   15/21%    5/10%    2/ 2%    5/18%
  0/ 0%    0/ 0%   10/24%    3/ 2%    8/28%    7/25%
```

- **Coin sud-ouest (3 cases à 0 bâtiment)** : vide total dans OSM. Cela peut être réel (terrain ouvert, emprise ferroviaire) ou un manque de cartographie. **À contrôler en priorité** sur une vue aérienne ou sur le terrain.
- **Ouest du rail, au centre (2 à 4 bâtiments par case)** : densité faible par rapport au nord-est.
- Les cases traversées par le faisceau ferroviaire sont naturellement peu bâties.

Cette analyse est `APPROXIMATE` : elle compte les bâtiments par centroïde et ne prouve ni un manque ni une absence réelle.

## 4. Actions recommandées

1. Contrôle visuel manuel (Google Maps ou terrain, sans copie de données) du coin sud-ouest, de l'ouest du rail et des bâtiments de moins de 15 m² et de plus de 2 000 m². Noter les résultats ici.
2. Si des bâtiments manquent dans OSM : les ajouter **dans OSM** à partir de sources autorisées (relevé terrain, imagerie dont la licence permet la contribution OSM), puis refaire l'extraction. Ne pas les dessiner directement dans le jeu.
3. Décider des largeurs de voie par catégorie et d'une hauteur provisoire avant le blockout (T12).
4. Lancer le dossier photo des 8 bâtiments nommés (T13).
