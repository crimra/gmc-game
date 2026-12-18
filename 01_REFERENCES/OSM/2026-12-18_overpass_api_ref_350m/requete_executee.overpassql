/*
  GAME GMC - Collecte OSM initiale autour de la gare CFCO de Pointe-Noire
  Statut : PROPOSITION, NON EXÉCUTÉE. À relire avant toute exécution.

  Centre : -4.8011346, 11.8399049 (point de référence de AGENTS.md)
  Rayon  : 350 m. Périmètre de COLLECTE, pas limite du niveau.

  Différences possibles avec export.geojson du 2026-12-18 (requête d'origine
  non conservée) :
  - ajoute les relations de bâtiments (multipolygones) ;
  - ajoute toutes les valeurs de highway, dont chemins piétons ;
  - sortie "out meta geom" : version, date et auteur de chaque objet, pour la
    traçabilité.
  Les voies longues sortent en entier : les découper ensuite sur l'emprise.

  Exécution : overpass-turbo.eu (export GeoJSON), ou
    curl -sS --data-urlencode data@lumumba_350m.overpassql \
      https://overpass-api.de/api/interpreter -o <sortie>.json
  Archiver la réponse brute avec date et SHA-256 dans 01_REFERENCES/OSM/.

  Données © contributeurs OpenStreetMap, licence ODbL.
*/
[out:json][timeout:90];
(
  way(around:350,-4.8011346,11.8399049)["building"];
  relation(around:350,-4.8011346,11.8399049)["building"];
  way(around:350,-4.8011346,11.8399049)["highway"];
  way(around:350,-4.8011346,11.8399049)["railway"];
);
out meta geom;
