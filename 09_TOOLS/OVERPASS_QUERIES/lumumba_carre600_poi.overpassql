/*
  GAME GMC - Points d'intérêt (commerces, entreprises, services) sur l'emprise Lumumba (T35, 2026-12-19)
  Même emprise que lumumba_carre600_bbox.overpassql (carré 600 x 600 m validé le 2026-12-18).
  Données © contributeurs OpenStreetMap, licence ODbL.
*/
[out:json][timeout:60][bbox:-4.8038477,11.8372005,-4.7984215,11.8426093];
(
  nwr["shop"];
  nwr["amenity"];
  nwr["office"];
  nwr["craft"];
  nwr["tourism"];
  nwr["leisure"];
  nwr["historic"];
  nwr["name"]["highway"!~"."]["railway"!~"."];
);
out meta center;
