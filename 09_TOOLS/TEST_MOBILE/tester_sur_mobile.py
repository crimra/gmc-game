#!/usr/bin/env python3
"""GAME GMC, test sur téléphone : sert le jeu depuis ce Mac, sans rien publier en ligne.

Usage : python3 09_TOOLS/TEST_MOBILE/tester_sur_mobile.py   (Ctrl+C pour arrêter)
Le téléphone doit être sur le même réseau (même Wi-Fi, ou partage de connexion de l'iPhone).
Seuls les fichiers du jeu sont accessibles : le reste du projet (dossier gh/ compris) est refusé.
Rien n'est gardé en mémoire par le téléphone : recharger la page suffit pour voir une modification.
"""
import http.server, os, socket, subprocess, sys, tempfile, urllib.parse
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
JEU = RACINE / "04_GAMEPLAY/PROTOTYPE_WEB"
PORT = 8770
EXTENSIONS = {".html", ".js", ".glb", ".png", ".jpg", ".svg", ".ttf", ".woff2", ".json", ".geojson"}
AUTRES = {RACINE / p for p in (
    "02_ENVIRONMENTS/01_LUMUMBA/EXPORT_WEB/lumumba_blockout.glb",
    "02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_local_m.geojson",
    "02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_poi_2026-12-19_local_m.json",
    "03_CHARACTERS/GMC/MODELE_3D/mascotte_gmc_meshy_rig_marche_trompe.glb",
)}


def adresse_locale():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))  # aucun paquet envoyé : donne seulement l'adresse de sortie
            return s.getsockname()[0]
        except OSError:
            sys.exit("ERREUR : ce Mac n'est connecté à aucun réseau. Active le Wi-Fi ou le partage de connexion.")


class Jeu(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".glb": "model/gltf-binary"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(RACINE), **k)

    def send_head(self):
        chemin = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        if chemin == "/":
            self.send_response(302)
            self.send_header("Location", "/04_GAMEPLAY/PROTOTYPE_WEB/index.html")
            self.end_headers()
            return None
        cible = (RACINE / chemin.lstrip("/")).resolve()
        permis = cible in AUTRES or (JEU in cible.parents and cible.suffix.lower() in EXTENSIONS)
        if not permis or not cible.is_file():
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def qr_code(url, sortie):
    """QR code avec l'outil intégré à macOS (CoreImage), sans rien installer."""
    script = """
ObjC.import('CoreImage'); ObjC.import('AppKit');
function run(a) {
  const f = $.CIFilter.filterWithName('CIQRCodeGenerator');
  f.setValueForKey($(a[0]).dataUsingEncoding($.NSUTF8StringEncoding), 'inputMessage');
  const im = f.outputImage.imageByApplyingTransform($.CGAffineTransformMakeScale(14, 14));
  const rep = $.NSBitmapImageRep.alloc.initWithCIImage(im);
  rep.representationUsingTypeProperties(4, $.NSDictionary.dictionary).writeToFileAtomically(a[1], true);
}"""
    subprocess.run(["osascript", "-l", "JavaScript", "-e", script, url, sortie], check=True, capture_output=True)
    subprocess.run(["sips", "--padToHeightWidth", "520", "520", "--padColor", "FFFFFF", sortie], check=True, capture_output=True)  # marge blanche


if __name__ == "__main__":
    manquants = [str(p) for p in AUTRES if not p.is_file()]
    if manquants:
        sys.exit("ERREUR : fichiers du jeu introuvables : " + ", ".join(manquants))
    ip = adresse_locale()
    url = f"http://{ip}:{PORT}/"
    try:
        serveur = http.server.ThreadingHTTPServer((ip, PORT), Jeu)
    except OSError as e:
        sys.exit(f"ERREUR : impossible d'ouvrir {url} ({e}). Le test est peut-être déjà lancé.")
    image = os.path.join(tempfile.gettempdir(), "gmc_qr_test_mobile.png")
    print(f"Ouvre sur ton téléphone : {url}", flush=True)
    try:
        qr_code(url, image)
        print(f"QR code : {image}", flush=True)
        if "--sans-ouvrir" not in sys.argv:
            subprocess.run(["open", image], check=False)
    except (OSError, subprocess.CalledProcessError) as e:
        print(f"QR code non créé ({e}) : tape l'adresse à la main.", flush=True)
    try:
        serveur.serve_forever()
    except KeyboardInterrupt:
        print("\nTest arrêté.")
