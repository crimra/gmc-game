"""Préparation mobile et export Unity du blockout Lumumba (GAME GMC, tâche T23).

Lancement (depuis la racine du projet) :
    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
        --python 09_TOOLS/BLENDER/export_lumumba_unity.py -- [--force]

Entrée (lecture seule, jamais réenregistrée) :
    02_ENVIRONMENTS/01_LUMUMBA/BLENDER/lumumba_blockout.blend
Sorties dans 02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/ :
    lumumba_unity_prep.blend    scène préparée (contrôle)
    lumumba_blockout_unity.fbx  à importer dans Unity
    lumumba_blockout_unity_contenu.json  inventaire : objets, triangles, identifiants OSM

Préparation :
    - Visuel regroupé par catégorie (moins d'objets = moins d'appels de rendu sur mobile).
    - Les 8 bâtiments nommés restent séparés : ils seront remplacés par des modèles détaillés.
    - Collisions séparées du visuel (préfixe COL_) : sol, bâtiments (empreinte extrudée,
      non convexe), 4 murs invisibles en limite d'emprise (technique, pas géographique).
    - Toutes les origines à (0, 0, 0) : le repère local du niveau est conservé.

Axes : Blender x = est, y = nord, z = haut. Export FBX forward -Z, up Y, unités en mètres.
Correspondance attendue dans Unity (À VÉRIFIER à la première importation) : la CFCO doit
se trouver vers x = +324, z = +154 ; la gare près de x = +29, z = -20.
"""
import json
import os
import sys

import bmesh
import bpy

SRC = "02_ENVIRONMENTS/01_LUMUMBA/BLENDER/lumumba_blockout.blend"
OUTDIR = "02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY"
BLEND_OUT = "lumumba_unity_prep.blend"
FBX_OUT = "lumumba_blockout_unity.fbx"
JSON_OUT = "lumumba_blockout_unity_contenu.json"
HALF = 300.0
WALL_H, WALL_T = 10.0, 1.0


def fail(msg):
    print("ERREUR :", msg)
    sys.exit(1)


def merged(name, objs, coll):
    """Fusionne la géométrie de plusieurs objets (coordonnées monde) en un seul mesh."""
    bm = bmesh.new()
    mats = []
    for ob in objs:
        tmp = ob.data.copy()
        tmp.transform(ob.matrix_world)
        for m in tmp.materials:
            if m and m not in mats:
                mats.append(m)
        # réindexer les matériaux selon la liste fusionnée
        remap = [mats.index(m) if m else 0 for m in tmp.materials] or [0]
        for poly in tmp.polygons:
            poly.material_index = remap[poly.material_index] if poly.material_index < len(remap) else 0
        bm.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    return ob


def box(name, cx, cy, sx, sy, h, coll):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x = cx + v.co.x * sx
        v.co.y = cy + v.co.y * sy
        v.co.z = (v.co.z + 0.5) * h
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    return ob


def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    force = "--force" in argv
    root = os.getcwd()
    src = os.path.join(root, SRC)
    outdir = os.path.join(root, OUTDIR)
    if not os.path.isfile(src):
        fail("blockout introuvable : %s" % src)
    outs = [os.path.join(outdir, n) for n in (BLEND_OUT, FBX_OUT, JSON_OUT)]
    if any(os.path.exists(p) for p in outs) and not force:
        fail("des sorties existent déjà dans %s. Relancer avec --force pour les régénérer." % outdir)

    bpy.ops.wm.open_mainfile(filepath=src)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    src_objs = {c.name: list(c.objects) for c in scene.collection.children}
    needed = ["LUMUMBA_TERRAIN", "LUMUMBA_ROUTES", "LUMUMBA_RAIL", "LUMUMBA_BATIMENTS"]
    for n in needed:
        if n not in src_objs:
            fail("collection %s absente du blockout" % n)

    vis = bpy.data.collections.new("UNITY_VISUEL")
    col = bpy.data.collections.new("UNITY_COLLISIONS")
    scene.collection.children.link(vis)
    scene.collection.children.link(col)

    bats = src_objs["LUMUMBA_BATIMENTS"]
    named = [o for o in bats if o.get("nom")]
    generic = [o for o in bats if not o.get("nom")]
    routes = src_objs["LUMUMBA_ROUTES"]
    major = [o for o in routes if o.get("highway") in ("primary", "secondary", "tertiary")]
    minor = [o for o in routes if o not in major]

    inventaire = {"source": SRC, "osm_timestamp": scene.get("gmc_osm_timestamp", ""),
                  "licence": "Données © contributeurs OpenStreetMap, ODbL", "objets": []}

    def record(ob, members, role):
        ob["role"] = role
        ob["osm_ids"] = ",".join(m.get("osm_id", "") for m in members)
        inventaire["objets"].append({"nom": ob.name, "role": role, "triangles": tris(ob),
                                     "osm_ids": [m.get("osm_id", "") for m in members if m.get("osm_id")]})

    record(merged("VIS_TERRAIN", src_objs["LUMUMBA_TERRAIN"], vis), src_objs["LUMUMBA_TERRAIN"], "visuel")
    record(merged("VIS_ROUTES_PRINCIPALES", major, vis), major, "visuel")
    record(merged("VIS_ROUTES_SECONDAIRES", minor, vis), minor, "visuel")
    record(merged("VIS_RAIL", src_objs["LUMUMBA_RAIL"], vis), src_objs["LUMUMBA_RAIL"], "visuel")
    record(merged("VIS_BATIMENTS_GENERIQUES", generic, vis), generic, "visuel")
    for o in named:
        code = o.name.replace("BAT_", "VIS_BAT_NOMME_", 1)
        ob = merged(code, [o], vis)
        for k in o.keys():
            ob[k] = o[k]
        record(ob, [o], "visuel, à remplacer par un modèle détaillé")

    # Collisions : géométrie simple, sans matériau, séparée du visuel.
    c_sol = merged("COL_SOL", src_objs["LUMUMBA_TERRAIN"], col)
    record(c_sol, src_objs["LUMUMBA_TERRAIN"], "collision")
    c_bat = merged("COL_BATIMENTS", bats, col)
    record(c_bat, bats, "collision (empreintes extrudées, collider non convexe statique)")
    walls = []
    for name, cx, cy, sx, sy in (("N", 0, HALF + WALL_T / 2, 2 * HALF + 2 * WALL_T, WALL_T),
                                 ("S", 0, -HALF - WALL_T / 2, 2 * HALF + 2 * WALL_T, WALL_T),
                                 ("E", HALF + WALL_T / 2, 0, WALL_T, 2 * HALF),
                                 ("O", -HALF - WALL_T / 2, 0, WALL_T, 2 * HALF)):
        walls.append(box("COL_LIMITE_" + name, cx, cy, sx, sy, WALL_H, col))
    c_lim = merged("COL_LIMITES_EMPRISE", walls, col)
    for w in walls:
        bpy.data.objects.remove(w)
    record(c_lim, [], "collision technique (limite de jeu, pas un élément géographique)")
    for ob in (c_sol, c_bat, c_lim):
        ob.data.materials.clear()

    # Retirer de la scène préparée tout ce qui ne part pas vers Unity.
    keep = set(vis.objects) | set(col.objects)
    for ob in list(scene.objects):
        if ob not in keep:
            bpy.data.objects.remove(ob)
    for c in list(scene.collection.children):
        if c not in (vis, col):
            bpy.data.collections.remove(c)
    bpy.ops.outliner.orphans_purge(do_recursive=True)

    os.makedirs(outdir, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=outs[0], compress=True, copy=True)
    bpy.ops.export_scene.fbx(
        filepath=outs[1], use_selection=False, object_types={"MESH"},
        apply_unit_scale=True, apply_scale_options="FBX_SCALE_UNITS",
        axis_forward="-Z", axis_up="Y", bake_space_transform=True,
        mesh_smooth_type="FACE", use_mesh_modifiers=True, use_custom_props=True,
        add_leaf_bones=False, bake_anim=False, path_mode="AUTO")

    inventaire["total_triangles_visuel"] = sum(o["triangles"] for o in inventaire["objets"] if o["role"].startswith("visuel"))
    inventaire["total_triangles_collision"] = sum(o["triangles"] for o in inventaire["objets"] if o["role"].startswith("collision"))
    inventaire["nb_objets_visuel"] = len(vis.objects)
    inventaire["nb_objets_collision"] = len(col.objects)
    inventaire["verification_unity"] = "CFCO attendue vers x=+324, z=+154 ; gare vers x=+29, z=-20 (à vérifier à l'import)"
    with open(outs[2], "w", encoding="utf-8") as fh:
        json.dump(inventaire, fh, ensure_ascii=False, indent=1)
    for p in outs:
        print("Écrit", p)
    print("BILAN", json.dumps({k: v for k, v in inventaire.items() if k.startswith(("total", "nb"))}))


main()
