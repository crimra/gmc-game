#!/usr/bin/env python3
"""GAME GMC, T66 : bilan des joueurs, lu dans l'espace « suivi » du site Netlify (réservé au compte connecté sur ce Mac).

Usage : python3 09_TOOLS/SUIVI/bilan.py            (lit Netlify)
        python3 09_TOOLS/SUIVI/bilan.py cles.json  (lit une liste déjà enregistrée)
"""
import json, os, subprocess, sys, tempfile
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone

SITE = "7d1d0232-807a-4389-911f-be374bc03823"
if len(sys.argv) > 1:
    texte = open(sys.argv[1], encoding="utf-8").read()
else:
    r = subprocess.run(["npx", "-y", "netlify-cli@27.33.0", "blobs:list", "suivi", "--json"], capture_output=True, text=True,
                       cwd=tempfile.gettempdir(), env={**os.environ, "NETLIFY_SITE_ID": SITE})
    if r.returncode:
        sys.exit("Netlify n'a pas répondu : " + (r.stderr or r.stdout)[-400:])
    texte = r.stdout
signaux = [b["key"].split("/") for b in json.loads(texte[texte.index("{"):])["blobs"]]
signaux = [s for s in signaux if len(s) == 7]
controles = {s[5] for s in signaux if s[3].endswith('-controle')}  # nos vérifications, ouvertes avec ?de=controle
signaux = [s for s in signaux if s[5] not in controles]
if not signaux:
    sys.exit("Aucun signal pour l'instant.")

# Les 12 dernières heures complètes, et les 12 d'avant pour comparer (Pointe-Noire, UTC+1)
fin = datetime.now(timezone(timedelta(hours=1))).replace(minute=0, second=0, microsecond=0, tzinfo=None)
def periode(debut, stop):
    return [s for s in signaux if debut <= datetime.strptime(s[0] + s[1], "%Y-%m-%d%H") < stop]
def parcours(titre, L):
    qui = {g: len({s[5] for s in L if s[2] == g}) for g in ("visite", "pret", "mission", "gagne", "partage")}
    n = Counter(s[2] for s in L)
    print(f"{titre} : {qui['visite']} personnes ont ouvert, {qui['pret']} ont fini le chargement, {qui['mission']} ont lancé une mission, "
          f"{qui['gagne']} ont gagné, {qui['partage']} ont partagé | {n['mission']} parties, {n['gagne']} gagnées, {n['perdu']} perdues, "
          f"{n['mission'] - n['gagne'] - n['perdu']} non terminées")
h12 = timedelta(hours=12)
parcours(f"12 dernières heures ({fin - h12:%d/%m %H h} à {fin:%d/%m %H h})", periode(fin - h12, fin))
parcours(f"12 heures d'avant ({fin - 2 * h12:%d/%m %H h} à {fin - h12:%d/%m %H h})", periode(fin - 2 * h12, fin - h12))
parcours("Depuis le début", signaux)
print()

def ligne(titre, L):
    n = Counter(s[2] for s in L)
    qui = lambda g: len({s[5] for s in L if s[2] == g})
    print(f"{titre:<12}{len({s[5] for s in L}):>10}{n['visite']:>9}{qui('pret'):>9}{qui('mission'):>9}{n['mission']:>9}{n['gagne']:>9}{n['perdu']:>8}{n['partage']:>10}")

print(f"{'Jour':<12}{'Personnes':>10}{'Visites':>9}{'Chargé':>9}{'Ont joué':>9}{'Parties':>9}{'Gagnées':>9}{'Perdues':>8}{'Partages':>10}")
jours = defaultdict(list)
for s in signaux:
    jours[s[0]].append(s)
for j in sorted(jours):
    ligne(j, jours[j])
ligne("TOTAL", signaux)
visites = [s for s in signaux if s[2] == "visite"]
def top(titre, c):
    print(f"\n{titre} : " + ", ".join(f"{k} {v}" for k, v in c.most_common(10)))
top("Appareils", Counter(s[3].split("-", 1)[0] for s in visites))
top("Provenance", Counter(s[3].split("-", 1)[1] for s in visites))
top("Pays", Counter(s[4] for s in visites))
top("Heures (Pointe-Noire)", Counter(s[1] + " h" for s in visites))
for m in sorted({s[3] for s in signaux if s[2] == "mission"}, key=int):
    c = Counter(s[2] for s in signaux if s[3] == m)
    print(f"Mission {m} : {c['mission']} lancées, {c['gagne']} gagnées, {c['perdu']} perdues")
