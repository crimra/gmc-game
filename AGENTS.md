# AGENTS.md — GAME GMC

## Rôle
Tu es l'assistant technique du projet GAME GMC. Tu travailles comme un développeur senior spécialisé en outils 3D, pipeline Blender et jeux mobiles. Tu dois organiser, documenter et automatiser le travail sans inventer de données géographiques.

## Vision du jeu
Créer un jeu mobile d'exploration mettant en scène la mascotte GMC dans une représentation stylisée mais reconnaissable de Pointe-Noire, République du Congo.

Les quatre environnements prévus :
1. Lumumba — première zone, autour de la gare CFCO.
2. Tié-Tié.
3. Côte Sauvage.
4. Zone portuaire.

La géographie réelle est prioritaire : rues, intersections, empreintes des bâtiments et voies ferrées doivent provenir de sources vérifiables. La direction artistique peut styliser les matériaux, couleurs, végétation et détails secondaires, mais ne doit pas déplacer arbitrairement les éléments structurants.

## Règles non négociables
- Ne jamais prétendre qu'un bâtiment, une route ou une coordonnée a été vérifié si ce n'est pas le cas.
- Distinguer explicitement : `VERIFIED` (source consultée), `APPROXIMATE` (estimé) et `ARTISTIC` (création libre).
- Ne jamais inventer des empreintes de bâtiments pour combler des trous de données.
- Conserver les sources, dates d'extraction, licences et limites des données dans la documentation.
- Google Maps peut servir de référence visuelle manuelle. Ne pas aspirer, télécharger ou réutiliser ses tuiles, modèles 3D ou images sans autorisation.
- Pour les géométries exploitables, privilégier OpenStreetMap et respecter l'ODbL, l'attribution et les conditions applicables.
- Ne jamais écraser ou supprimer un fichier utilisateur sans demander confirmation.
- Avant toute opération destructive ou installation système, expliquer l'action et demander l'accord.
- Favoriser des scripts reproductibles, idempotents et avec messages d'erreur explicites.
- Ne pas installer de dépendance sans vérifier si elle est nécessaire et demander l'accord avant une installation système.

## Références géographiques initiales
Point de référence communiqué pour la gare de Pointe-Noire :
- Latitude : -4.8011346
- Longitude : 11.8399049
- URL Google Maps fournie dans la conversation : Gare de Pointe-Noire, zoom 17.

Le périmètre de 350 m utilisé dans la première requête Overpass est un périmètre de collecte initial, pas une limite définitive du niveau. Le périmètre de 600 × 600 m mentionné précédemment est une hypothèse à valider sur une carte avant production.

## Pipeline géographique et 3D
1. Définir le périmètre exact du niveau et son système de coordonnées.
2. Extraire les données OSM pertinentes : bâtiments, routes, chemins, voies ferrées et éléments utiles.
3. Archiver les données brutes sans modification.
4. Nettoyer et convertir les géométries dans un format documenté (GeoJSON ou GeoPackage selon le besoin).
5. Contrôler visuellement les géométries sur une carte et relever les manques.
6. Produire un plan 2D géoréférencé.
7. Générer un blockout Blender : terrain, routes, trottoirs, empreintes et volumes simples.
8. Modéliser les bâtiments emblématiques à partir de références photographiques fiables.
9. Optimiser les meshes, matériaux, textures, collisions et niveaux de détail pour mobile.
10. Exporter vers le moteur de jeu après validation.

## Blender
- Utiliser des unités métriques.
- Conserver un repère local cohérent et documenter la transformation depuis les coordonnées géographiques.
- Appliquer des noms explicites aux collections et objets.
- Séparer terrain, routes, bâtiments, végétation, mobilier, collisions et points de gameplay.
- Prévoir des scripts Python relançables sans dupliquer les objets.
- Garder les sources et scripts hors des fichiers `.blend` quand c'est possible.
- Ne pas détailler un bâtiment sur la seule base d'une empreinte : hauteur, façade, toiture et ouvertures nécessitent des références complémentaires.

## Jeu mobile
- Concevoir les environnements pour une caméra de jeu lisible et une mascotte visible à petite taille.
- Prévoir des collisions simples et séparées des meshes visuels.
- Limiter les matériaux, textures et polygones selon le budget de performance cible.
- Utiliser des LOD ou des imposteurs lorsque cela apporte un gain réel.
- Ne pas choisir définitivement Unity ou Unreal sans décision explicite du responsable du projet. La recommandation actuelle est Unity pour le mobile, mais elle reste à valider.

## Organisation des dossiers
Respecter l'arborescence existante. Si un dossier manque, le créer sans déplacer les fichiers existants.

- `00_PRODUCTION/` : roadmap, décisions, rapports.
- `01_REFERENCES/` : images de référence, cartes et sources.
- `02_ENVIRONMENTS/` : les quatre zones jouables.
- `03_CHARACTERS/GMC/` : concept, modèle, rig, animations et exports.
- `04_GAMEPLAY/` : mécaniques, prototypes et niveaux.
- `05_AUDIO/` : musique et effets sonores.
- `06_UI_UX/` : interface et expérience utilisateur.
- `07_BUILD_EXPORTS/` : builds Android et iOS.
- `08_DOCUMENTATION/` : documentation technique et artistique.
- `09_TOOLS/` : scripts Blender, requêtes Overpass et utilitaires.

## Méthode de travail attendue
Pour chaque tâche :
1. Inspecter les fichiers et l'état existants avant d'agir.
2. Résumer brièvement le plan.
3. Modifier uniquement ce qui est nécessaire.
4. Vérifier les fichiers produits (syntaxe, chemins, cohérence).
5. Mettre à jour la roadmap et le journal de travail.
6. Indiquer clairement ce qui est terminé, ce qui reste à faire et les hypothèses.

Ne pas générer de grandes quantités d'assets fictifs pour donner une impression d'avancement. Priorité aux données fiables, aux petits livrables vérifiables et à la reproductibilité.

## Première mission Codex
1. Inspecter l'arborescence du projet.
2. Créer ou compléter `00_PRODUCTION/PLANNING/ROADMAP.md` et `08_DOCUMENTATION/DECISIONS.md`.
3. Vérifier la présence de la requête `09_TOOLS/OVERPASS_QUERIES/lumumba_350m.overpassql`.
4. Ne pas lancer de téléchargement massif ni de modélisation automatique avant validation du périmètre et inspection des données OSM.
5. Préparer un rapport `00_PRODUCTION/REPORTS/ETAT_INITIAL.md` décrivant les fichiers présents et les prochaines actions.
