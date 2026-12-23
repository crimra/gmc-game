#!/usr/bin/env python3
"""GAME GMC, versions légères des fichiers du jeu pour les données mobiles (T49).

Usage : python3 09_TOOLS/ALLEGER/alleger_assets.py     (relançable ; demande Python avec Pillow)
Les originaux ne sont jamais modifiés. Tout est écrit dans 04_GAMEPLAY/PROTOTYPE_WEB/assets/leger/.
- Modèles : animations inutilisées retirées, poids du squelette en 8 bits, texture réduite à 1024 px.
- Mascotte : l'écusson mal écrit par la génération 3D (« OHC ») est remplacé par le logo GMC officiel.
- Photos des produits : PNG vers WebP, même taille en pixels, transparence gardée.
"""
import io, json, struct, sys
from array import array
from pathlib import Path
try:
    from PIL import Image, ImageChops, ImageFilter
except ImportError:
    sys.exit("ERREUR : Pillow ne se charge pas avec ce Python. Rien n'a été écrit.\n"
             "Sur ce Mac : arch -x86_64 /usr/bin/python3 09_TOOLS/ALLEGER/alleger_assets.py")

RACINE = Path(__file__).resolve().parents[2]
WEB = RACINE / "04_GAMEPLAY/PROTOTYPE_WEB/assets"
SORTIE = WEB / "leger"
MASCOTTE = RACINE / "03_CHARACTERS/GMC/MODELE_3D/mascotte_gmc_meshy_rig_marche_trompe.glb"
LOGO = RACINE / "03_CHARACTERS/GMC/MODELE_3D/logo_gmc.png"  # logo officiel, transparent, texte en blanc
ANIMATIONS_PNJ = {"Walk", "Run", "Idle", "Standing", "Sitting", "Clapping"}
OCTETS = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
NB = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def lire(chemin):
    b = chemin.read_bytes()
    n = struct.unpack("<I", b[12:16])[0]
    return json.loads(b[20:20 + n]), b[28 + n:]


def ecusson(j, binaire):
    """Sépare l'écusson du torse et lui donne sa propre petite texture nette, avec le logo officiel."""
    BOITE, K = (640, 216, 840, 376), 4            # zone de l'écusson dans la texture de 2048 px, agrandissement
    GRAINE = (740, 290)                           # un point au milieu de l'écusson
    binaire = bytearray(binaire); acc, vues = j["accessors"], j["bufferViews"]
    p = next(p for m in j["meshes"] for p in m["primitives"] if "JOINTS_0" in p["attributes"])

    def brut(i):
        a = acc[i]; v = vues[a["bufferView"]]; t = OCTETS[a["componentType"]] * NB[a["type"]]
        o, pas = v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride", t)
        return [bytes(binaire[o + k * pas:o + k * pas + t]) for k in range(a["count"])]

    def ajouter(octets, modele=None, **champs):
        while len(binaire) % 4: binaire.append(0)
        vues.append({"buffer": 0, "byteOffset": len(binaire), "byteLength": len(octets)}); binaire.extend(octets)
        if modele is None: return len(vues) - 1
        acc.append({**{k: x for k, x in modele.items() if k not in ("byteOffset", "min", "max")}, "bufferView": len(vues) - 1, **champs})
        return len(acc) - 1

    forme = {5123: "<H", 5125: "<I"}[acc[p["indices"]]["componentType"]]
    ix = [struct.unpack(forme, x)[0] for x in brut(p["indices"])]
    uv = [struct.unpack("<2f", x) for x in brut(p["attributes"]["TEXCOORD_0"])]
    tris = [ix[k:k + 3] for k in range(0, len(ix), 3)]
    im = j["images"][0]; v = vues[im["bufferView"]]; o = v.get("byteOffset", 0)
    fond = Image.open(io.BytesIO(bytes(binaire[o:o + v["byteLength"]]))).convert("RGB")
    cote = fond.width
    if fond.size != (2048, 2048): sys.exit("ERREUR : texture de la mascotte inattendue, écusson non repéré.")

    def dedans(t, x, y):
        (ax, ay), (bx, by), (cx, cy) = [(uv[i][0] * cote, uv[i][1] * cote) for i in t]
        s = [(bx - ax) * (y - ay) - (by - ay) * (x - ax), (cx - bx) * (y - by) - (cy - by) * (x - bx), (ax - cx) * (y - cy) - (ay - cy) * (x - cx)]
        return all(k >= 0 for k in s) or all(k <= 0 for k in s)
    ilot = next((set(t) for t in tris if dedans(t, *GRAINE)), None)
    if not ilot: sys.exit("ERREUR : écusson introuvable sur la mascotte.")
    grandit = True
    while grandit:                                # triangles reliés entre eux : l'écusson entier
        n = len(ilot)
        for t in tris:
            if ilot & set(t): ilot |= set(t)
        grandit = len(ilot) > n
    x0, y0, x1, y1 = BOITE
    if any(not (x0 < uv[i][0] * cote < x1 and y0 < uv[i][1] * cote < y1) for i in ilot): sys.exit("ERREUR : l'écusson dépasse la zone prévue.")

    # peinture : ancien dessin effacé en vert, puis logo officiel
    e = fond.crop(BOITE).resize(((x1 - x0) * K, (y1 - y0) * K), Image.LANCZOS)
    r, g, b = e.split()
    motif = r.point(lambda x: 255 if x > 45 else 0)
    zone = Image.new("L", e.size, 0); zone.paste(255, (120, 64, 680, 330)); zone.paste(255, (190, 330, 610, 440))
    motif = ImageChops.multiply(motif, zone).filter(ImageFilter.MaxFilter(19)).filter(ImageFilter.GaussianBlur(4))
    haut, bas = e.getpixel((100, 160)), e.getpixel((398, 490))
    vert = Image.new("RGB", (1, e.height)); vert.putdata([tuple(round(h + (l - h) * y / e.height) for h, l in zip(haut, bas)) for y in range(e.height)])
    e.paste(vert.resize(e.size), (0, 0), motif)
    logo = Image.open(LOGO).convert("RGBA"); l = 470; h = round(l * logo.height / logo.width)
    logo = logo.resize((l, h), Image.LANCZOS); e.paste(logo, (394 - l // 2, 74), logo)
    fond.paste(e.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
    def jpeg(i):
        t = io.BytesIO(); i.save(t, "JPEG", quality=95); return t.getvalue()
    im["bufferView"], im["mimeType"] = ajouter(jpeg(fond)), "image/jpeg"
    j["images"].append({"bufferView": ajouter(jpeg(e)), "mimeType": "image/jpeg", "name": "ecusson"})
    j["textures"].append({**j["textures"][0], "source": len(j["images"]) - 1})
    mat = json.loads(json.dumps(j["materials"][p["material"]])); mat["name"] = "Ecusson"
    mat["pbrMetallicRoughness"]["baseColorTexture"]["index"] = len(j["textures"]) - 1
    j["materials"].append(mat)

    # géométrie : les mêmes sommets, avec leurs coordonnées dans la nouvelle texture
    ordre = sorted(ilot); rang = {i: k for k, i in enumerate(ordre)}; attributs = {}
    for nom, i in p["attributes"].items():
        d = brut(i); a = acc[i]
        if nom == "TEXCOORD_0":
            d = {i: struct.pack("<2f", (uv[i][0] * cote - x0) / (x1 - x0), (uv[i][1] * cote - y0) / (y1 - y0)) for i in ordre}
        extra = {}
        if nom == "POSITION":
            q = [struct.unpack("<3f", d[i]) for i in ordre]; extra = {"min": [min(c) for c in zip(*q)], "max": [max(c) for c in zip(*q)]}
        attributs[nom] = ajouter(b"".join(d[i] for i in ordre), a, count=len(ordre), **extra)
    dans = [t for t in tris if t[0] in ilot]; hors = [t for t in tris if t[0] not in ilot]
    ecrit = lambda ts, f: ajouter(b"".join(struct.pack(forme, f(i)) for t in ts for i in t), acc[p["indices"]], count=3 * len(ts))
    p2 = {**p, "attributes": attributs, "indices": ecrit(dans, rang.get), "material": len(j["materials"]) - 1}
    p["indices"] = ecrit(hors, lambda i: i)
    next(m for m in j["meshes"] if p in m["primitives"])["primitives"].append(p2)
    print(f"écusson : {len(dans)} triangles, logo officiel posé")
    return j, bytes(binaire)


def alleger(source, cible, garder=None, texture=None, avant=None, normales8=False):
    j, binaire = lire(source)
    if avant: j, binaire = avant(j, binaire)
    vues = j["bufferViews"]
    sortie, neuves, faits = bytearray(), [], {}

    def ajouter(octets):
        while len(sortie) % 4: sortie.append(0)
        neuves.append({"buffer": 0, "byteOffset": len(sortie), "byteLength": len(octets)})
        sortie.extend(octets)
        return len(neuves) - 1

    def donnees(a):
        v = vues[a["bufferView"]]
        taille = OCTETS[a["componentType"]] * NB[a["type"]]
        pas, debut = v.get("byteStride", taille), v.get("byteOffset", 0) + a.get("byteOffset", 0)
        return b"".join(binaire[debut + i * pas:debut + i * pas + taille] for i in range(a["count"]))

    def accesseur(i, role=None):
        if i in faits: return faits[i]
        a = dict(j["accessors"][i])
        if "sparse" in a or "bufferView" not in a: sys.exit(f"ERREUR : accesseur non géré dans {source.name}")
        d = donnees(a); a.pop("byteOffset", None); pas = None
        if role == "NORMAL" and normales8 and a["componentType"] == 5126:
            f = array("f", d); r = array("b")
            for k in range(0, len(f), 3): r.extend([*(max(-127, min(127, round(x * 127))) for x in f[k:k + 3]), 0])
            d, pas = r.tobytes(), 4; a.update(componentType=5120, normalized=True); a.pop("min", None); a.pop("max", None)
        elif role == "WEIGHTS_0" and a["componentType"] == 5126:
            f = array("f", d); r = array("B")
            for k in range(0, len(f), 4):
                p = [round(x * 255) for x in f[k:k + 4]]; p[p.index(max(p))] += 255 - sum(p); r.extend(p)
            d = r.tobytes(); a.update(componentType=5121, normalized=True); a.pop("min", None); a.pop("max", None)
        elif role == "JOINTS_0" and a["componentType"] == 5123 and max(array("H", d)) < 256:
            d = bytes(list(array("H", d))); a.update(componentType=5121)
        a["bufferView"] = ajouter(d)
        if pas: neuves[-1]["byteStride"] = pas
        accs.append(a); faits[i] = len(accs) - 1
        return faits[i]

    accs = []
    for m in j["meshes"]:
        for p in m["primitives"]:
            p["attributes"] = {k: accesseur(i, k) for k, i in p["attributes"].items()}
            if "indices" in p: p["indices"] = accesseur(p["indices"])
    for s in j.get("skins", []):
        if "inverseBindMatrices" in s: s["inverseBindMatrices"] = accesseur(s["inverseBindMatrices"])
    if garder:
        court = lambda n: n.split("|")[-1].split("_", 1)[-1]
        j["animations"] = [a for a in j["animations"] if court(a["name"]) in garder]
        manque = garder - {court(a["name"]) for a in j["animations"]}
        if manque: sys.exit(f"ERREUR : {source.name}, animations absentes : {manque}")
    for a in j.get("animations", []):
        for s in a["samplers"]: s["input"], s["output"] = accesseur(s["input"]), accesseur(s["output"])
    for im in j.get("images", []):
        v = vues[im["bufferView"]]; d = binaire[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]]
        if texture:
            i = Image.open(io.BytesIO(d)).convert("RGB"); i.thumbnail((texture, texture), Image.LANCZOS)
            t = io.BytesIO(); i.save(t, "JPEG", quality=86, optimize=True); d = t.getvalue(); im["mimeType"] = "image/jpeg"
        im["bufferView"] = ajouter(d)
    j["accessors"], j["bufferViews"] = accs, neuves
    for c in ("extensionsUsed", "extensionsRequired"): j[c] = sorted({*j.get(c, []), "KHR_mesh_quantization"})
    while len(sortie) % 4: sortie.append(0)
    j["buffers"] = [{"byteLength": len(sortie)}]
    t = json.dumps(j, separators=(",", ":")).encode(); t += b" " * (-len(t) % 4)
    ecrire(cible, struct.pack("<4sII", b"glTF", 2, 28 + len(t) + len(sortie)) + struct.pack("<I4s", len(t), b"JSON") + t
           + struct.pack("<I4s", len(sortie), b"BIN\0") + bytes(sortie), source)


total = [0, 0]
def ecrire(cible, octets, source):
    cible.parent.mkdir(parents=True, exist_ok=True); cible.write_bytes(octets)
    total[0] += source.stat().st_size; total[1] += len(octets)
    print(f"{cible.relative_to(SORTIE)} : {source.stat().st_size // 1024} ko vers {len(octets) // 1024} ko")


alleger(MASCOTTE, SORTIE / "mascotte.glb", texture=1024, avant=ecusson, normales8=True)
for f in sorted((WEB / "pnj").glob("*.glb")): alleger(f, SORTIE / "pnj" / f.name, garder=ANIMATIONS_PNJ)
for f in sorted((WEB / "produits").rglob("*.png")):
    t = io.BytesIO(); Image.open(f).convert("RGBA").save(t, "WEBP", quality=88, method=6)
    ecrire((SORTIE / f.relative_to(WEB)).with_suffix(".webp"), t.getvalue(), f)
t = io.BytesIO(); i = Image.open(LOGO); i.thumbnail((440, 440), Image.LANCZOS); i.save(t, "WEBP", quality=90, method=6)
ecrire(SORTIE / "logo_gmc.webp", t.getvalue(), LOGO)
print(f"Total : {total[0] / 1e6:.1f} Mo vers {total[1] / 1e6:.1f} Mo")
