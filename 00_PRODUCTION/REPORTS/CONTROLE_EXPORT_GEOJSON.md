# Contrôle initial de export.geojson

Date : 2026-12-18
Fichier contrôlé : `export.geojson` (lecture seule)

## Résultats structurels

- FeatureCollection JSON valide, 356 entités.
- 308 géométries Polygon et 48 géométries LineString.
- 2 443 positions coordonnées parcourues.
- Coordonnées longitude : 11.8239378 à 11.8584511.
- Coordonnées latitude : -4.8098167 à -4.7744988.
- Étendue approximative calculée à la latitude moyenne : 3,829 m est-ouest par 3,904 m nord-sud.
- La gare est présente comme `way/307300297`, nom `Gare de Pointe-Noire`, tag `building=station`.
- Les routes nommées sont présentes, ainsi que la voie ferrée nommée Congo - Océan (tag `railway=rail`).
- 308 objets portent un tag `building`, principalement `building=yes`.
- Tags `source` présents sur 7 éléments et `source:date` sur 3 éléments seulement.

## Interprétation et limites

L'étendue calculée est bien supérieure à la collecte initiale de rayon 350 m et à l'hypothèse de niveau 600 x 600 m. Le fichier est donc probablement un export de périmètre plus large. Les limites géométriques exactes doivent être visualisées avant sélection de l'emprise jouable.

Les coordonnées ressemblent à des degrés longitude/latitude WGS84, mais le fichier ne fournit pas de déclaration CRS ni de métadonnées globales permettant de le confirmer. L'origine du fichier, la date d'extraction, la requête, la version des données, le serveur et les conditions de licence ne sont pas établis par le seul GeoJSON. Les propriétés `source` et `source:date` par entité ne suffisent pas à établir la provenance complète.

Le rapport ne certifie pas l'exactitude terrain des routes, bâtiments ni du rail. Aucune comparaison à une carte ou source externe n'a été effectuée. Statut des géométries : présentes dans le fichier, mais non auditées visuellement et provenance à documenter.

## Suite recommandée

1. Demander ou retrouver la source d'export, la date, la requête, les paramètres de collecte et la licence applicable.
2. Produire une carte de contrôle locale du GeoJSON avec la gare et l'emprise, puis comparer avec une source géographique autorisée.
3. Définir et approuver le périmètre Lumumba à partir de cette vue, en gardant séparés périmètre de collecte et limites de gameplay.
4. Valider le contenu et les tags des routes, bâtiments et rails avant toute conversion pour Blender.
