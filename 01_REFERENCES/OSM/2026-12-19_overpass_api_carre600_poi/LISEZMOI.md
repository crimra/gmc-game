# Extraction OSM des points d'intérêt, carré 600 m (T35)

- Date d'exécution : 2026-12-19 ; base OSM du 2026-12-19T01:46:48Z (champ `osm3s.timestamp_osm_base`).
- Requête : `09_TOOLS/OVERPASS_QUERIES/lumumba_carre600_poi.overpassql` (shop, amenity, office, craft, tourism, leisure, historic, objets nommés) sur l'emprise validée le 2026-12-18.
- Serveur : https://overpass-api.de/api/interpreter ; 84 éléments ; fichier brut non modifié : `overpass_reponse_brute.json`.
- Licence : © contributeurs OpenStreetMap, ODbL. Attribution affichée dans le jeu.
- Limites : la couverture OSM des commerces à Pointe-Noire est partielle (1 seule boulangerie-pâtisserie cartographiée, GYF). Les noms et positions sont ceux d'OSM, non relevés sur le terrain ; certains peuvent être fermés, mal orthographiés ou en double (ex. « Wladimir » et « Viladmir »).
- Conversion : `09_TOOLS/GIS/poi_vers_local.py` produit `02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_poi_2026-12-19_local_m.json` (39 lieux).
