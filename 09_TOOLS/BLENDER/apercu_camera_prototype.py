"""Aperçu de la vue de jeu du prototype Lumumba (T27), rendu dans Blender.

Reproduit les réglages de 04_GAMEPLAY/PROTOTYPE_LUMUMBA (GmcJoueur, GmcCamera) :
personnage 1,2 m x rayon 0,3 m, caméra à 9 m, inclinaison 35°, visée à 1 m,
champ vertical 60° (défaut Unity), écran de téléphone paysage 19,5:9.
Ce n'est PAS un rendu Unity : éclairage et matériaux diffèrent. L'évitement des
bâtiments par la caméra est approché par un rayon (Unity utilise une sphère de 0,3 m).

Lancement :
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
    --python 09_TOOLS/BLENDER/apercu_camera_prototype.py -- [--force]

Lit lumumba_unity_prep.blend sans l'enregistrer. Écrit les PNG dans
00_PRODUCTION/REPORTS/APERCU_PROTOTYPE/. Refuse d'écraser sans --force.
"""
import math
import os
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SOURCE = os.path.join(RACINE, "02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/lumumba_unity_prep.blend")
SORTIE = os.path.join(RACINE, "00_PRODUCTION/REPORTS/APERCU_PROTOTYPE")

HAUTEUR, RAYON = 1.2, 0.3
DISTANCE, INCLINAISON, VISEE = 9.0, 35.0, 1.0
FOV_VERTICAL = 60.0
LARGEUR, HAUTEUR_IMG = 1560, 720
APPARITION = (29.0, -20.0)  # centre de la gare, APPROXIMATE

# (nom, cap en degrés : 0 = vers le nord, 90 = vers l'est), comme GmcCamera.cap
VUES = [("nord", 0.0), ("est", 90.0), ("sud", 180.0), ("ouest", 270.0)]


def erreur(msg):
    print("ERREUR: " + msg)
    sys.exit(1)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    force = "--force" in argv
    if not os.path.isfile(SOURCE):
        erreur("fichier introuvable : " + SOURCE)
    os.makedirs(SORTIE, exist_ok=True)
    cibles = [os.path.join(SORTIE, "vue_jeu_%s.png" % n) for n, _ in VUES]
    toutes = cibles + [os.path.join(SORTIE, n) for n in ("vue_jeu_route_a.png", "vue_jeu_route_b.png", "vue_aerienne.png")]
    if not force and any(os.path.exists(c) for c in toutes):
        erreur("des aperçus existent déjà dans %s : relancer avec --force" % SORTIE)

    bpy.ops.wm.open_mainfile(filepath=SOURCE)
    scene = bpy.context.scene

    # Collision des bâtiments en arbre BVH (coordonnées monde, z vers le haut dans Blender).
    col = bpy.data.objects.get("COL_BATIMENTS")
    if col is None:
        erreur("objet COL_BATIMENTS absent de " + SOURCE)
    deps = bpy.context.evaluated_depsgraph_get()
    bvh = BVHTree.FromObject(col, deps)
    mat = col.matrix_world

    def libre(x, y):
        # Un rayon vertical qui touche un toit = dans un bâtiment. On teste aussi le rayon du personnage.
        for dx, dy in [(0, 0), (RAYON, 0), (-RAYON, 0), (0, RAYON), (0, -RAYON)]:
            o = mat.inverted() @ Vector((x + dx, y + dy, 50.0))
            d = (mat.inverted().to_3x3() @ Vector((0, 0, -1))).normalized()
            if bvh.ray_cast(o, d)[0] is not None:
                return False
        return True

    px, py = APPARITION
    trouve = False
    d = 0.0
    while d <= 150.0 and not trouve:
        pas = 1 if d < 0.5 else math.ceil(2 * math.pi * d / 2.0)
        for i in range(pas):
            a = i * 2 * math.pi / pas
            x, y = APPARITION[0] + math.cos(a) * d, APPARITION[1] + math.sin(a) * d
            if libre(x, y):
                px, py, trouve = x, y, True
                break
        d += 2.0
    if not trouve:
        erreur("aucune place libre autour du point de départ")
    print("Personnage placé en x=%.1f, y(nord)=%.1f" % (px, py))

    for o in bpy.data.objects:
        if o.name.startswith("COL_"):
            o.hide_render = True

    # Personnage temporaire : capsule orange.
    m = bpy.data.materials.new("APERCU_personnage")
    m.diffuse_color = (1.0, 0.45, 0.05, 1.0)
    pieces = []
    bpy.ops.mesh.primitive_cylinder_add(radius=RAYON, depth=HAUTEUR - 2 * RAYON, location=(0, 0, HAUTEUR / 2))
    pieces.append(bpy.context.active_object)
    for z in (RAYON, HAUTEUR - RAYON):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=RAYON, location=(0, 0, z))
        pieces.append(bpy.context.active_object)
    perso = bpy.data.objects.new("APERCU_personnage", None)
    scene.collection.objects.link(perso)
    for o in pieces:
        o.data.materials.append(m)
        o.parent = perso

    cam_data = bpy.data.cameras.new("APERCU_camera")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.angle_y = math.radians(FOV_VERTICAL)
    cam_data.clip_end = 1000.0
    cam = bpy.data.objects.new("APERCU_camera", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.display.shading.show_shadows = False
    scene.display.shading.show_cavity = True
    scene.render.resolution_x = LARGEUR
    scene.render.resolution_y = HAUTEUR_IMG
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    world = scene.world or bpy.data.worlds.new("APERCU_ciel")
    scene.world = world
    world.color = (0.55, 0.72, 0.9)

    def rendre(x, y, cap_deg, chemin, nom):
        perso.location = (x, y, 0.0)
        pivot = Vector((x, y, VISEE))
        c, i = math.radians(cap_deg), math.radians(INCLINAISON)
        avant = Vector((math.sin(c) * math.cos(i), math.cos(c) * math.cos(i), -math.sin(i)))
        # Comme GmcCamera : si un bâtiment est entre le personnage et la caméra, elle se rapproche.
        dist = DISTANCE
        inv = mat.inverted()
        hit = bvh.ray_cast(inv @ pivot, (inv.to_3x3() @ (-avant)).normalized(), DISTANCE)
        if hit[0] is not None:
            dist = max((mat @ hit[0] - pivot).length - 0.1, 0.5)
        cam.location = pivot - avant * dist
        cam.rotation_euler = avant.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = chemin
        bpy.ops.render.render(write_still=True)
        print("Vue %s : personnage x=%.1f y=%.1f, cap %.0f, caméra à %.1f m -> %s" % (nom, x, y, cap_deg, dist, chemin))

    # 1. Point de départ actuel du prototype (place libre la plus proche du centre de la gare).
    for (nom, cap), chemin in zip(VUES, cibles):
        rendre(px, py, cap, chemin, nom)

    # 2. Milieu de la route principale la plus proche de la gare, regard dans l'axe de la route.
    routes = bpy.data.objects.get("VIS_ROUTES_PRINCIPALES")
    if routes is None:
        erreur("objet VIS_ROUTES_PRINCIPALES absent")
    meilleur = None
    for f in routes.data.polygons:
        ctr = routes.matrix_world @ f.center
        if not libre(ctr.x, ctr.y):
            continue
        d2 = (ctr.x - APPARITION[0]) ** 2 + (ctr.y - APPARITION[1]) ** 2
        if meilleur is None or d2 < meilleur[0]:
            vs = [routes.matrix_world @ routes.data.vertices[v].co for v in f.vertices]
            aretes = [(vs[(a + 1) % len(vs)] - vs[a]) for a in range(len(vs))]
            longue = max(aretes, key=lambda e: e.length)
            meilleur = (d2, ctr.x, ctr.y, math.degrees(math.atan2(longue.x, longue.y)))
    if meilleur is None:
        erreur("aucune route principale libre trouvée")
    _, rx, ry, cap_route = meilleur
    rendre(rx, ry, cap_route, os.path.join(SORTIE, "vue_jeu_route_a.png"), "route A")
    rendre(rx, ry, cap_route + 180.0, os.path.join(SORTIE, "vue_jeu_route_b.png"), "route B")

    # 3. Vue aérienne d'ensemble (pas une vue de jeu), depuis le sud-ouest, centrée sur la gare.
    perso.location = (rx, ry, 0.0)
    centre = Vector((APPARITION[0], APPARITION[1], 0.0))
    cam.location = centre + Vector((-260.0, -260.0, 230.0))
    cam.rotation_euler = (centre - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(SORTIE, "vue_aerienne.png")
    bpy.ops.render.render(write_still=True)
    print("Vue aérienne -> " + scene.render.filepath)


main()
