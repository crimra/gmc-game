/*
  GAME GMC - Collecte OSM sur l'emprise du niveau Lumumba
  Statut : PROPOSITION, NON EXÉCUTÉE. À valider avant exécution.

  Emprise : carré 600 x 600 m, côtés orientés nord-sud / est-ouest, centré sur
  le point de référence -4.8011346, 11.8399049 (décision du 2026-12-18).
  Conversion mètres -> degrés : 300 m / 110 574 m par degré de latitude,
  300 m / (111 320 x cos 4.8011°) m par degré de longitude (APPROXIMATE,
  erreur négligeable à cette échelle).
  bbox (sud, ouest, nord, est) : -4.8038477, 11.8372005, -4.7984215, 11.8426093

  Mêmes filtres que lumumba_350m.overpassql. Overpass renvoie en entier tout
  objet qui touche l'emprise : la découpe se fait ensuite.

  Données © contributeurs OpenStreetMap, licence ODbL.
*/
[out:json][timeout:90][bbox:-4.8038477,11.8372005,-4.7984215,11.8426093];
(
  way["building"];
  relation["building"];
  way["highway"];
  way["railway"];
);
out meta geom;
