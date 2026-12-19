"""Réoriente la trompe de la mascotte GMC (modèle Meshy avec squelette), sans toucher au squelette ni à l'animation.

La trompe n'a pas d'os : on plie les sommets situés devant le visage autour d'un pivot placé à sa base,
avec un angle qui croît le long de la trompe (courbe naturelle). Valeurs ARTISTIC.

Usage :
  Blender -b --factory-startup --python 09_TOOLS/BLENDER/ajuster_trompe_mascotte.py -- [--angle 40] [--force]

Entrée  : 03_CHARACTERS/GMC/MODELE_3D/mascotte_gmc_meshy_rig_marche.glb (lu, jamais modifié)
Sortie  : 03_CHARACTERS/GMC/MODELE_3D/mascotte_gmc_meshy_rig_marche_trompe.glb
Repère Blender après import glTF : x = gauche/droite, y = arrière (avant du personnage = -y), z = haut, mètres.
"""
import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

RACINE = Path(__file__).resolve().parents[2]
ENTREE = RACINE / "03_CHARACTERS/GMC/MODELE_3D/mascotte_gmc_meshy_rig_marche.glb"
SORTIE = RACINE / "03_CHARACTERS/GMC/MODELE_3D/mascotte_gmc_meshy_rig_marche_trompe.glb"

# Géométrie mesurée sur le modèle (pose de repos, hauteur 1,2 m) : la trompe part du visage vers y = -0,12
# et s'étend jusqu'à y = -0,42, entre z = 0,70 et 0,86.
Y_BASE, Y_PLEIN = -0.15, -0.34   # début de la flexion (devant la bouche), puis flexion complète
Z_MIN = 0.62                     # sous cette hauteur : pas la trompe
PIVOT = Vector((0.0, -0.15, 0.78))


def lisser(a, b, x):
    t = min(max((x - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--angle", type=float, default=-35.0,
                      help="flexion verticale au bout, en degrés (positif = vers le bas, négatif = vers le haut)")
    args.add_argument("--lacet", type=float, default=55.0,
                      help="courbure sur le côté au bout, en degrés (positif = côté gauche du personnage, comme la planche)")
    args.add_argument("--longueur", type=float, default=0.85, help="facteur de longueur de la trompe (1 = inchangée)")
    args.add_argument("--force", action="store_true", help="remplacer la sortie si elle existe")
    a = args.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    if not ENTREE.exists():
        sys.exit(f"ERREUR : entrée introuvable : {ENTREE}")
    if SORTIE.exists() and not a.force:
        sys.exit(f"ERREUR : {SORTIE.name} existe déjà. Relancer avec --force pour le remplacer.")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ENTREE))
    aide = bpy.data.objects.get("Icosphere")
    if aide:
        bpy.data.objects.remove(aide, do_unlink=True)
    corps = bpy.data.objects.get("char1")
    if corps is None or corps.type != "MESH":
        sys.exit("ERREUR : maillage 'char1' absent, le modèle a changé.")

    M = corps.matrix_world
    Mi = M.inverted()
    me = corps.data
    # Normales d'origine (lissage du modèle) : gardées et tournées avec la trompe.
    normales = [Vector(c.vector) for c in me.corner_normals] if hasattr(me, "corner_normals") else None
    if normales is None:
        me.calc_normals_split()
        normales = [Vector(l.normal) for l in me.loops]
    rot_sommet = {}
    n = 0
    for v in corps.data.vertices:
        w = M @ v.co
        if w.z < Z_MIN or w.y > Y_BASE:
            continue
        poids = lisser(Y_BASE, Y_PLEIN, w.y)
        if poids <= 0:
            continue
        rot = (Matrix.Rotation(math.radians(a.lacet) * poids, 4, "Z")
               @ Matrix.Rotation(math.radians(a.angle) * poids, 4, "X"))
        d = w - PIVOT
        d.y *= 1 + (a.longueur - 1) * poids          # raccourcir vers le bout
        v.co = Mi @ (PIVOT + rot @ d)
        rot_sommet[v.index] = Mi.to_3x3() @ rot.to_3x3() @ M.to_3x3()
        n += 1
    if n == 0:
        sys.exit("ERREUR : aucun sommet de trompe trouvé.")

    for l in me.loops:
        r = rot_sommet.get(l.vertex_index)
        if r is not None:
            normales[l.index] = (r @ normales[l.index]).normalized()
    me.normals_split_custom_set(normales)
    me.update()

    bpy.ops.export_scene.gltf(filepath=str(SORTIE), export_format="GLB", export_animations=True,
                              export_skins=True, export_yup=True)
    print(f"OK : {n} sommets, flexion {a.angle:.0f}°, côté {a.lacet:.0f}°, longueur x{a.longueur}, écrit {SORTIE}")


main()
