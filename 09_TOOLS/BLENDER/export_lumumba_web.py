"""Export web (glTF binaire .glb) du blockout Lumumba préparé (T28).

Source : 02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/lumumba_unity_prep.blend (lu, jamais enregistré),
la même scène préparée que pour l'export FBX : objets VIS_* (visuels) et COL_* (collisions).

Axes : l'exporteur glTF passe de Blender (z vers le haut) à glTF (y vers le haut).
Dans Three.js : x = est, y = haut, z = SUD (nord = -z). Unités : mètres.

Lancement :
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
    --python 09_TOOLS/BLENDER/export_lumumba_web.py -- [--force]
"""
import hashlib
import json
import os
import sys

import bpy

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SOURCE = os.path.join(RACINE, "02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/lumumba_unity_prep.blend")
DOSSIER = os.path.join(RACINE, "02_ENVIRONMENTS/01_LUMUMBA/EXPORT_WEB")
GLB = os.path.join(DOSSIER, "lumumba_blockout.glb")
INVENTAIRE = os.path.join(DOSSIER, "lumumba_blockout_web_contenu.json")


def erreur(msg):
    print("ERREUR: " + msg)
    sys.exit(1)


def sha256(chemin):
    h = hashlib.sha256()
    with open(chemin, "rb") as f:
        for bloc in iter(lambda: f.read(1 << 20), b""):
            h.update(bloc)
    return h.hexdigest()


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if not os.path.isfile(SOURCE):
        erreur("source introuvable : " + SOURCE + " (lancer d'abord export_lumumba_unity.py)")
    if not "--force" in argv and (os.path.exists(GLB) or os.path.exists(INVENTAIRE)):
        erreur("sorties déjà présentes dans " + DOSSIER + " : relancer avec --force pour les remplacer")
    os.makedirs(DOSSIER, exist_ok=True)

    empreinte_source = sha256(SOURCE)
    bpy.ops.wm.open_mainfile(filepath=SOURCE)

    objets = []
    for o in sorted(bpy.data.objects, key=lambda o: o.name):
        if o.type != "MESH":
            continue
        if not (o.name.startswith("VIS_") or o.name.startswith("COL_")):
            erreur("objet inattendu dans la scène préparée : " + o.name)
        o.data.calc_loop_triangles()
        objets.append({"nom": o.name, "triangles": len(o.data.loop_triangles)})

    # Les couleurs ARTISTIC du blockout sont dans diffuse_color (affichage Blender) ; l'exporteur glTF
    # lit le nœud Principled BSDF. On recopie la couleur en mémoire (la source n'est pas enregistrée).
    for m in bpy.data.materials:
        m.use_nodes = True
        bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf is None:
            erreur("matériau sans Principled BSDF : " + m.name)
        bsdf.inputs["Base Color"].default_value = tuple(m.diffuse_color)
        bsdf.inputs["Roughness"].default_value = 0.9
        bsdf.inputs["Metallic"].default_value = 0.0

    bpy.ops.export_scene.gltf(
        filepath=GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_extras=True,
    )

    if empreinte_source != sha256(SOURCE):
        erreur("la source a changé pendant l'export, ce qui ne devrait jamais arriver")

    inventaire = {
        "source": os.path.relpath(SOURCE, RACINE),
        "source_sha256": empreinte_source,
        "glb": os.path.relpath(GLB, RACINE),
        "glb_octets": os.path.getsize(GLB),
        "axes_threejs": "x = est, y = haut, z = sud (nord = -z), mètres, origine = point de référence de la gare",
        "licence": "Géométrie dérivée d'OpenStreetMap, © les contributeurs d'OpenStreetMap, ODbL 1.0",
        "objets": objets,
        "total_triangles_visuel": sum(o["triangles"] for o in objets if o["nom"].startswith("VIS_")),
        "total_triangles_collision": sum(o["triangles"] for o in objets if o["nom"].startswith("COL_")),
    }
    with open(INVENTAIRE, "w", encoding="utf-8") as f:
        json.dump(inventaire, f, ensure_ascii=False, indent=2)
    print("Écrit : %s (%d octets), %d objets" % (GLB, inventaire["glb_octets"], len(objets)))


main()
