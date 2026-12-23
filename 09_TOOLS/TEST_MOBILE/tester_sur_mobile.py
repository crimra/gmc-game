#!/usr/bin/env python3
"""GAME GMC, test sur téléphone : sert le jeu depuis ce Mac, sans rien publier en ligne.

Usage : python3 09_TOOLS/TEST_MOBILE/tester_sur_mobile.py   (Ctrl+C pour arrêter)
Le téléphone doit être sur le même réseau (même Wi-Fi, ou partage de connexion de l'iPhone).
Seuls les fichiers du jeu sont accessibles : le reste du projet (dossier gh/ compris) est refusé.
Le QR code ne change jamais : il contient le nom du Mac sur le réseau (xxx.local), pas son adresse, qui varie.
La page se recharge toute seule quand le jeu est modifié, mais jamais pendant une partie (seulement au menu ou à la fin).
"""
import http.server, io, socket, subprocess, sys, urllib.parse
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
JEU = RACINE / "04_GAMEPLAY/PROTOTYPE_WEB"
PORT = 8770
EXTENSIONS = {".html", ".js", ".glb", ".png", ".webp", ".jpg", ".svg", ".ttf", ".woff2", ".json", ".geojson"}
AUTRES = {RACINE / p for p in (
    "02_ENVIRONMENTS/01_LUMUMBA/EXPORT_WEB/lumumba_blockout.glb",
    "02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_local_m.geojson",
    "02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_poi_2026-12-19_local_m.json",
)}


IMAGE = Path(__file__).resolve().parent / "qr_test_mobile.png"
RECHARGE = b"""<script>/* ajout du serveur de test, absent du jeu publie */
(() => { let v = null; setInterval(async () => { try {
  const n = await (await fetch('/version', { cache: 'no-store' })).text();
  if (v === null) v = n;
  if (n !== v && !document.getElementById('ecran').classList.contains('cache')) location.reload();
} catch {} }, 3000); })();</script></body>"""


def version():
    return str(max(f.stat().st_mtime_ns for f in [*JEU.rglob("*"), *AUTRES] if f.is_file()))


def nom_du_mac():
    r = subprocess.run(["scutil", "--get", "LocalHostName"], capture_output=True, text=True)
    return r.stdout.strip() + ".local" if r.returncode == 0 and r.stdout.strip() else None


class Serveur(http.server.ThreadingHTTPServer):
    """Écoute sur toutes les connexions (IPv4 et IPv6) : le test continue si le Mac change de réseau."""
    address_family = socket.AF_INET6
    daemon_threads = True
    request_queue_size = 128  # le jeu demande une quarantaine de fichiers d'un coup

    def server_bind(self):
        self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        super().server_bind()


def adresse_locale():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))  # aucun paquet envoyé : donne seulement l'adresse de sortie
            return s.getsockname()[0]
        except OSError:
            return None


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
        if chemin == "/version":
            return self.envoyer(version().encode(), "text/plain")
        cible = (RACINE / chemin.lstrip("/")).resolve()
        permis = cible in AUTRES or (JEU in cible.parents and cible.suffix.lower() in EXTENSIONS)
        if not permis or not cible.is_file():
            self.send_error(404)
            return None
        if cible == JEU / "index.html":
            return self.envoyer(cible.read_bytes().replace(b"</body>", RECHARGE), "text/html; charset=utf-8")
        return super().send_head()

    def envoyer(self, contenu, genre):
        self.send_response(200)
        self.send_header("Content-Type", genre)
        self.send_header("Content-Length", str(len(contenu)))
        self.end_headers()
        return io.BytesIO(contenu)

    def log_request(self, code="-", size="-"):
        if self.path != "/version":
            super().log_request(code, size)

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
    nom, ip = nom_du_mac(), adresse_locale()
    url = f"http://{nom or ip}:{PORT}/"
    try:
        serveur = Serveur(("::", PORT), Jeu)
    except OSError as e:
        sys.exit(f"ERREUR : impossible d'ouvrir le port {PORT} ({e}). Le test est peut-être déjà lancé.")
    print(f"Adresse permanente : {url}", flush=True)
    print(f"Secours si elle ne s'ouvre pas : http://{ip}:{PORT}/" if ip else "Attention : ce Mac n'est connecté à aucun réseau.", flush=True)
    try:
        qr_code(url, str(IMAGE))
        print(f"QR code : {IMAGE}", flush=True)
        if "--sans-ouvrir" not in sys.argv:
            subprocess.run(["open", str(IMAGE)], check=False)
    except (OSError, subprocess.CalledProcessError) as e:
        print(f"QR code non créé ({e}) : tape l'adresse à la main.", flush=True)
    try:
        serveur.serve_forever()
    except KeyboardInterrupt:
        print("\nTest arrêté.")
