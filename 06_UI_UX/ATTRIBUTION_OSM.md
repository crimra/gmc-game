# Attribution OpenStreetMap dans le jeu (T17)

Version : 2026-12-19
Sources consultées le 2026-12-19 :
- OSMF, *Attribution Guidelines* : https://osmfoundation.org/wiki/Licence/Attribution_Guidelines (adoptées le 2021-06-25, page modifiée le 10 septembre 2026), section « Computer games and simulations ».
- OpenStreetMap, page *Copyright and License* : https://www.openstreetmap.org/copyright

Non consultés (à lire avant publication du jeu) : la *Produced Work - Guideline* de l'OSMF et le texte juridique de l'ODbL 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).

## 1. Ce que les règles exigent (résumé des sources)

- Créditer **OpenStreetMap** et indiquer que les données sont sous **Open Database License (ODbL)**.
- La forme historique « © OpenStreetMap contributors » est acceptée. Un lien vers `openstreetmap.org/copyright` est une manière admise d'indiquer la licence.
- Si la mention courte ne donne pas la licence, une information détaillée doit être accessible ailleurs (crédits, menu « À propos »).
- Pour les jeux, la mention peut figurer sur un écran de démarrage, dans la vue de jeu, dans les crédits ou dans le menu. Un écran de démarrage doit rester lisible assez longtemps ; il peut disparaître après environ cinq secondes et n'a pas besoin de revenir à chaque lancement.
- Les règles demandent aussi que l'attribution soit visible sans action de l'utilisateur. Pour être prudent, on combine donc une mention visible et une mention complète dans les crédits.

Les pages consultées ne donnent **aucune règle sur la traduction** de la mention. La version française ci-dessous est un choix du projet : elle garde le mot « OpenStreetMap » et le nom de la licence, et elle est accompagnée de la forme anglaise reconnue.

## 2. Textes proposés

### A. Mention courte, visible sans action (écran de démarrage, environ 5 s, au premier lancement)

> Données cartographiques © les contributeurs d'OpenStreetMap (ODbL)

### B. Mention complète (écran Crédits et menu « À propos »)

> **Données géographiques**
> Les rues, voies ferrées et empreintes de bâtiments de Pointe-Noire proviennent d'OpenStreetMap.
> © les contributeurs d'OpenStreetMap / © OpenStreetMap contributors.
> Données disponibles sous licence Open Database License (ODbL) : openstreetmap.org/copyright
> Hauteurs, matériaux, couleurs et détails sont des interprétations artistiques du jeu.

Dans le jeu, « openstreetmap.org/copyright » doit être un lien cliquable vers https://www.openstreetmap.org/copyright.

### C. Fiche du jeu sur les stores (facultatif, non exigé par les pages consultées)

> Carte inspirée de Pointe-Noire, données © les contributeurs d'OpenStreetMap (ODbL).

## 3. Emplacements à prévoir dans l'interface (à intégrer dans Unity)

| Emplacement | Texte | Statut |
|---|---|---|
| Écran de démarrage, premier lancement | A | à concevoir |
| Écran Crédits | B | à concevoir |
| Menu « À propos » ou bouton (i) | B avec lien cliquable | à concevoir |
| Fiche Google Play / App Store | C | facultatif |

## 4. Point ouvert : partage à l'identique (share-alike)

Les sources indiquent que si l'on modifie les données ou que l'on construit dessus, le résultat ne peut être distribué que sous la même licence. Elles distinguent :

- les **œuvres produites** (*Produced Works*, par exemple une image ou un rendu) : attribution obligatoire ;
- les **bases de données dérivées** (*Derivative Databases*) : à distribuer sous ODbL. Une œuvre produite qui permet d'extraire ou de recréer une part substantielle des données OSM est considérée comme une base dérivée.

**Les pages consultées ne disent pas comment classer un jeu qui contient de la géométrie 3D dérivée d'OSM.** Lecture prudente du projet, qui n'est pas un avis juridique :

1. Les fichiers de travail (`02_ENVIRONMENTS/01_LUMUMBA/GIS/*.geojson`) sont des bases dérivées. S'ils sont un jour publiés, ce doit être sous ODbL, avec attribution.
2. Ne pas inclure de fichier GeoJSON ni de liste de coordonnées dans la version distribuée du jeu.
3. Les maillages du jeu (FBX importé dans Unity) restent extractibles d'une application. **Faire valider par un juriste, avant publication, s'ils relèvent de l'ODbL.** Si oui, la solution habituelle est de publier la base dérivée sous ODbL à côté du jeu, sans avoir à publier le jeu lui-même.

Tâche de suivi proposée : validation juridique avant publication (à ajouter au registre quand la date de sortie approchera).
