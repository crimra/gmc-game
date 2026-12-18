"""Blockout Blender du niveau Lumumba à partir des données OSM découpées (GAME GMC).

Lancement (depuis la racine du projet) :
    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
        --python 09_TOOLS/BLENDER/build_lumumba_blockout.py -- \
        09_TOOLS/BLENDER/blockout_lumumba_params.json [--force] [--sans-apercu]

- Lit le GeoJSON en mètres locaux indiqué par les paramètres (jamais modifié).
- Reconstruit une scène vide à chaque exécution : relançable sans doublons.
- Refuse d'écraser le .blend de sortie sauf avec --force.
- Aucun élément inventé : sol de l'emprise, voies, rail et empreintes OSM
  extrudées à une hauteur provisoire unique. Collections vides prévues pour
  végétation, mobilier, collisions et gameplay.

Statuts portés par chaque objet (propriétés personnalisées) :
    statut_geometrie = VERIFIED (source OSM consultée, non vérifiée sur le terrain)
    statut_hauteur / statut_largeur = APPROXIMATE (paramètres T20)
    couleurs des matériaux = ARTISTIC
"""
import json
import math
import os
import sys

import bmesh
import bpy

PREFIX = "LUMUMBA_"
COLLECTIONS = ["TERRAIN", "ROUTES", "RAIL", "BATIMENTS", "VEGETATION",
               "MOBILIER", "COLLISIONS", "GAMEPLAY", "APERCU"]
GEOM_STATUS = "VERIFIED (source OSM consultée, non vérifiée sur le terrain)"
MAJOR_ROADS = {"primary", "secondary", "tertiary"}


def fail(msg):
    print("ERREUR :", msg)
    sys.exit(1)


def args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    pos = [a for a in argv if not a.startswith("--")]
    if len(pos) != 1:
        fail("usage : ... -- <params.json> [--force] [--sans-apercu]")
    return pos[0], "--force" in argv, "--sans-apercu" in argv


def material(name, rgba):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = rgba
    mat["statut"] = "ARTISTIC"
    return mat


def new_object(name, bm, coll, mat, props):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    for k, v in props.items():
        ob[k] = v
    coll.objects.link(ob)
    return ob


def ring_area(pts):
    return sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts))) / 2


def building(coords, h):
    pts = [tuple(c) for c in coords]
    if pts[0] == pts[-1]:
        pts = pts[:-1]
    if ring_area(pts) < 0:
        pts.reverse()  # sens trigonométrique : face du bas orientée vers le haut avant extrusion
    bm = bmesh.new()
    verts = [bm.verts.new((x, y, 0.0)) for x, y in pts]
    face = bm.faces.new(verts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    top = [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, h), verts=top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return bm


def ribbon(coords, width, z):
    pts = []
    for c in coords:
        if not pts or math.dist(pts[-1], c) > 1e-3:
            pts.append((c[0], c[1]))
    if len(pts) < 2:
        return None
    half = width / 2
    left, right = [], []
    for i, p in enumerate(pts):
        normals = []
        for a, b in ((i - 1, i), (i, i + 1)):
            if 0 <= a and b < len(pts):
                dx, dy = pts[b][0] - pts[a][0], pts[b][1] - pts[a][1]
                ln = math.hypot(dx, dy)
                normals.append((-dy / ln, dx / ln))
        mx, my = sum(n[0] for n in normals), sum(n[1] for n in normals)
        ml = math.hypot(mx, my)
        if ml < 1e-6:
            mx, my, ml = normals[0][0], normals[0][1], 1.0
        mx, my = mx / ml, my / ml
        cos = mx * normals[0][0] + my * normals[0][1]
        s = half / max(cos, 0.5)  # onglet limité à 2 fois la demi-largeur
        left.append((p[0] + mx * s, p[1] + my * s, z))
        right.append((p[0] - mx * s, p[1] - my * s, z))
    bm = bmesh.new()
    lv = [bm.verts.new(v) for v in left]
    rv = [bm.verts.new(v) for v in right]
    for i in range(len(pts) - 1):
        bm.faces.new((rv[i], rv[i + 1], lv[i + 1], lv[i]))
    return bm


def render(scene, cam, path):
    scene.camera = cam
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("Aperçu :", path)


def main():
    params_path, force, no_preview = args()
    root = os.getcwd()
    try:
        with open(params_path, encoding="utf-8") as fh:
            P = json.load(fh)
    except (OSError, json.JSONDecodeError) as e:
        fail("paramètres illisibles (%s) : %s" % (params_path, e))
    src = os.path.join(root, P["source_geojson"])
    out = os.path.join(root, P["sortie_blend"])
    if os.path.exists(out) and not force:
        fail("%s existe déjà. Relancer avec --force pour le régénérer." % out)
    try:
        with open(src, encoding="utf-8") as fh:
            data = json.load(fh)
    except (OSError, json.JSONDecodeError) as e:
        fail("GeoJSON illisible (%s) : %s" % (src, e))
    if "gmc_crs" not in data:
        fail("le GeoJSON n'est pas en mètres locaux (champ gmc_crs absent)")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0  # pas de copie .blend1 : le fichier est régénérable
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene["gmc_source"] = P["source_geojson"]
    scene["gmc_crs"] = json.dumps(data["gmc_crs"], ensure_ascii=False)
    scene["gmc_osm_timestamp"] = data.get("timestamp", "")
    scene["gmc_licence"] = "Données © contributeurs OpenStreetMap, ODbL"
    scene["gmc_parametres"] = json.dumps({k: v for k, v in P.items() if not k.startswith("_")}, ensure_ascii=False)

    colls = {}
    for name in COLLECTIONS:
        c = bpy.data.collections.new(PREFIX + name)
        scene.collection.children.link(c)
        colls[name] = c

    mats = {
        "sol": material("MAT_sol", (0.80, 0.74, 0.62, 1)),
        "route": material("MAT_route", (0.45, 0.45, 0.47, 1)),
        "route_principale": material("MAT_route_principale", (0.30, 0.30, 0.32, 1)),
        "rail": material("MAT_rail", (0.25, 0.20, 0.18, 1)),
        "batiment": material("MAT_batiment", (0.85, 0.83, 0.80, 1)),
        "batiment_nomme": material("MAT_batiment_nomme", (0.90, 0.68, 0.45, 1)),
        "gare": material("MAT_gare", (0.85, 0.35, 0.30, 1)),
    }

    half = P["demi_emprise_m"]
    bm = bmesh.new()
    v = [bm.verts.new((x, y, P["z_m"]["sol"])) for x, y in ((-half, -half), (half, -half), (half, half), (-half, half))]
    bm.faces.new(v)
    new_object("TERRAIN_sol_emprise_600m", bm, colls["TERRAIN"], mats["sol"],
               {"statut_geometrie": "emprise du niveau (décision T05)", "statut_relief": "APPROXIMATE : sol plat, aucune donnée d'altitude"})

    h = P["hauteur_batiment_m"]
    widths = P["largeur_voie_m"]
    stats = {"batiments": 0, "voies": 0, "rail": 0, "ignores": 0}
    for f in data["features"]:
        p, g = f["properties"], f["geometry"]
        osm = f["id"]
        if g["type"] == "Polygon" and "building" in p:
            name = p.get("name")
            kind = "gare" if p["building"] == "station" else ("batiment_nomme" if name else "batiment")
            label = "BAT_" + osm.replace("/", "_") + ("_" + name[:30].replace(" ", "_") if name else "")
            new_object(label, building(g["coordinates"][0], h), colls["BATIMENTS"], mats[kind], {
                "osm_id": osm, "nom": name or "", "emprise": p.get("gmc:emprise", ""),
                "statut_geometrie": GEOM_STATUS,
                "hauteur_m": h, "statut_hauteur": "APPROXIMATE (hauteur provisoire unique T20)"})
            stats["batiments"] += 1
        elif g["type"] == "LineString" and "highway" in p:
            hw = p["highway"]
            w = widths.get(hw, widths["_autre"])
            z = P["z_m"]["route_principale" if hw in MAJOR_ROADS else ("route_service" if hw == "service" else "route")]
            bm = ribbon(g["coordinates"], w, z)
            if bm is None:
                stats["ignores"] += 1
                continue
            label = "ROUTE_%s_%s" % (hw, osm.replace("/", "_"))
            new_object(label, bm, colls["ROUTES"], mats["route_principale" if hw in MAJOR_ROADS else "route"], {
                "osm_id": osm, "nom": p.get("name", ""), "highway": hw,
                "statut_geometrie": GEOM_STATUS + " (axe)",
                "largeur_m": w, "statut_largeur": "APPROXIMATE (largeur par catégorie T20)"})
            stats["voies"] += 1
        elif g["type"] == "LineString" and "railway" in p:
            w = P["largeur_rail_par_voie_m"]
            bm = ribbon(g["coordinates"], w, P["z_m"]["rail"])
            if bm is None:
                stats["ignores"] += 1
                continue
            new_object("RAIL_" + osm.replace("/", "_"), bm, colls["RAIL"], mats["rail"], {
                "osm_id": osm, "nom": p.get("name", ""),
                "statut_geometrie": GEOM_STATUS + " (axe)",
                "largeur_m": w, "statut_largeur": "APPROXIMATE (à valider)"})
            stats["rail"] += 1
        else:
            stats["ignores"] += 1

    tris = sum(sum(len(poly.vertices) - 2 for poly in ob.data.polygons) for ob in scene.objects if ob.type == "MESH")
    stats["triangles"] = tris
    stats["objets"] = len(scene.objects)

    # Aperçu : caméras et lumière dans une collection séparée.
    sun = bpy.data.objects.new("APERCU_soleil", bpy.data.lights.new("APERCU_soleil", "SUN"))
    sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    colls["APERCU"].objects.link(sun)
    cam_p = bpy.data.objects.new("APERCU_cam_perspective", bpy.data.cameras.new("APERCU_cam_perspective"))
    cam_p.location = (420, -520, 380)
    cam_p.rotation_euler = (math.radians(55), 0, math.radians(39))
    cam_p.data.lens = 32
    cam_p.data.clip_start = 5.0
    cam_p.data.clip_end = 2000
    cam_t = bpy.data.objects.new("APERCU_cam_dessus", bpy.data.cameras.new("APERCU_cam_dessus"))
    cam_t.location = (0, 0, 500)
    cam_t.data.type = "ORTHO"
    cam_t.data.ortho_scale = 2 * half + 40
    cam_t.data.clip_start = 100.0
    cam_t.data.clip_end = 600
    for c in (cam_p, cam_t):
        colls["APERCU"].objects.link(c)

    os.makedirs(os.path.dirname(out), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
    print("Écrit", out)

    if not no_preview:
        scene.render.engine = "BLENDER_WORKBENCH"
        shading = scene.display.shading
        shading.light = "STUDIO"
        shading.color_type = "MATERIAL"
        shading.show_shadows = True
        shading.show_cavity = True
        shading.background_type = "VIEWPORT"
        shading.background_color = (0.92, 0.93, 0.95)
        scene.view_settings.view_transform = "Standard"
        scene.render.resolution_x, scene.render.resolution_y = 1600, 1000
        base, ext = os.path.splitext(os.path.join(root, P["apercu_png"]))
        render(scene, cam_p, base + "_perspective" + ext)
        scene.render.resolution_x = scene.render.resolution_y = 1200
        render(scene, cam_t, base + "_dessus" + ext)

    print("BILAN", json.dumps(stats, ensure_ascii=False))


main()
