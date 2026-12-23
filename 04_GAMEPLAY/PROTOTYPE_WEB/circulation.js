// GAME GMC, circulation des voitures (T50). Rues, sens uniques et rond-point : OpenStreetMap (ODbL). Conduite : ARTISTIC.
// Les morceaux de rue sont reliés aux carrefours : une voiture suit sa voie de droite, tourne en courbe, respecte les sens
// uniques, cède le passage au rond-point, garde ses distances. Demi-tour seulement au fond d'une vraie impasse.
// Repère : x = est, z = sud. Aucune dépendance : testable avec Node.

export const VOIE = 1.7;                 // décalage à droite de l'axe (on roule à droite au Congo)
const VOIE_ETROITE = 1.35;               // petites rues : on laisse de la place aux voitures garées
const LONGUEUR = 4.3, ECART = 1.6;       // mètres
const ACCEL = 2.6, FREIN = 4.5, V_VIRAGE = 3.4, V_DEMI_TOUR = 1.8;
const LIEU_VISIBLE = 118;                // au-delà, une voiture n'est pas dessinée : on peut la replacer
const BORD = 298;                        // limite du quartier modélisé (carré de 600 m)
const CLASSES = { primary: 3, tertiary: 2, residential: 1, unclassified: 1 };

export function creerReseau(geo) {
  const noeuds = new Map(), segments = [];
  const noeud = ([x, y]) => {
    const cle = `${x.toFixed(1)},${y.toFixed(1)}`;
    if (!noeuds.has(cle)) noeuds.set(cle, { x, z: -y, sorties: [], voisins: new Set(), occupants: new Set() });
    return noeuds.get(cle);
  };
  for (const f of geo.features) {
    const p = f.properties, rang = CLASSES[p.highway];
    if (f.geometry.type !== 'LineString' || !rang) continue;
    const rond = p.junction === 'roundabout', unique = rond || p.oneway === 'yes';
    const pts = f.geometry.coordinates.map(noeud);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], long = Math.hypot(b.x - a.x, b.z - a.z);
      if (long < 0.2) continue;
      a.voisins.add(b); b.voisins.add(a);
      for (const [u, v] of unique ? [[a, b]] : [[a, b], [b, a]]) {
        const s = { a: u, b: v, long, dx: (v.x - u.x) / long, dz: (v.z - u.z) / long, rang, rond, unique, voie: unique ? 0 : rang > 2 ? VOIE : VOIE_ETROITE };
        u.sorties.push(s); segments.push(s);
      }
    }
  }
  for (const n of noeuds.values()) { n.carrefour = n.voisins.size > 2; n.bord = Math.max(Math.abs(n.x), Math.abs(n.z)) > BORD; }
  return { noeuds: [...noeuds.values()], segments };
}

const surVoie = (s, t) => ({ x: s.a.x + s.dx * t - s.dz * s.voie, z: s.a.z + s.dz * t + s.dx * s.voie });
const cosinus = (s, t) => s.dx * t.dx + s.dz * t.dz;

const vMax = s => Math.max(2.6, s.long * (s.rond ? 0.42 : 0.5)); // rue courte : on ralentit, pour pouvoir s'arrêter avant le carrefour

function choisirSuite(s, alea) {
  let choix = s.b.sorties.filter(t => t.b !== s.a);
  const francs = choix.filter(t => cosinus(s, t) > -0.75); if (francs.length) choix = francs; // pas de virage en épingle
  if (!choix.length) return s.b.bord ? null : s.b.sorties.find(t => t.b === s.a) || null;      // bord du quartier, ou impasse
  const poids = choix.map(t => (0.25 + Math.max(0, cosinus(s, t))) * t.rang * (s.rond && !t.rond ? 1.6 : 1));
  let r = alea() * poids.reduce((x, y) => x + y, 0);
  for (let i = 0; i < choix.length; i++) if ((r -= poids[i]) <= 0) return choix[i];
  return choix[choix.length - 1];
}

// Étape = ligne droite sur la voie, puis courbe vers le segment suivant. Points rapprochés, avec distance cumulée.
function tracer(v, alea) {
  const s = v.seg, t = v.suite = choisirSuite(s, alea);
  const cos = t ? cosinus(s, t) : 1, demi = t && t.b === s.a;
  const r = t ? Math.min(cos > 0.97 ? 2 : 6, 0.45 * s.long, 0.45 * t.long) : 0;
  const pts = [surVoie(s, Math.min(v.debut, s.long - r)), surVoie(s, s.long - r)];
  v.finDroite = Math.hypot(pts[1].x - pts[0].x, pts[1].z - pts[0].z);
  v.vCourbe = demi ? V_DEMI_TOUR : cos > 0.9 ? 99 : cos > 0.6 ? 5 : V_VIRAGE;
  if (t) v.vCourbe = Math.min(v.vCourbe, vMax(t));
  if (t) {
    const p0 = pts[1], p3 = surVoie(t, demi ? 0.1 : r), angle = Math.max(0.05, Math.acos(Math.max(-1, Math.min(1, cos))));
    const k = Math.hypot(p3.x - p0.x, p3.z - p0.z) * (4 / 3) * Math.tan(angle / 4) / (2 * Math.sin(angle / 2));
    const N = 6 + Math.ceil(angle * 10);
    for (let i = 1; i <= N; i++) {
      const u = i / N, w = 1 - u, a = w * w * w, b = 3 * w * w * u, c = 3 * w * u * u, d = u * u * u;
      pts.push({ x: a * p0.x + b * (p0.x + s.dx * k) + c * (p3.x - t.dx * k) + d * p3.x, z: a * p0.z + b * (p0.z + s.dz * k) + c * (p3.z - t.dz * k) + d * p3.z });
    }
    v.debutSuivant = demi ? 0.1 : r;
  }
  v.pts = pts; v.cumul = [0];
  for (let i = 1; i < pts.length; i++) v.cumul.push(v.cumul[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  v.total = v.cumul[v.cumul.length - 1];
}

function placer(v) {
  let i = 1; while (i < v.cumul.length - 1 && v.cumul[i] < v.s) i++;
  const a = v.pts[i - 1], b = v.pts[i], l = v.cumul[i] - v.cumul[i - 1], u = l > 1e-6 ? Math.min(1, (v.s - v.cumul[i - 1]) / l) : 1;
  v.x = a.x + (b.x - a.x) * u; v.z = a.z + (b.z - a.z) * u;
  if (l > 1e-4) { v.dx = (b.x - a.x) / l; v.dz = (b.z - a.z) / l; }
}

export function creerCirculation(geo, nombre, depart, { vitesse = 7.5, alea = Math.random } = {}) {
  const { segments, noeuds } = creerReseau(geo), voitures = [];
  const liberer = v => { for (const n of v.tenus) n.occupants.delete(v); v.tenus.clear(); };

  function poser(v, px, pz, dMin, dMax) { // place une voiture sur une rue, loin des autres
    for (let essai = 0; essai < 80; essai++) {
      const s = segments[Math.floor(alea() * segments.length)]; if (s.long < 9 || s.rond) continue;
      const t = 1 + alea() * (s.long - 8), p = surVoie(s, t), d = Math.hypot(p.x - px, p.z - pz);
      if (d < dMin || d > dMax || Math.max(Math.abs(p.x), Math.abs(p.z)) > BORD) continue;
      if (dMin > 50 && (px - p.x) * s.dx + (pz - p.z) * s.dz < 0) continue; // arrive vers le joueur, ne s'éloigne pas
      if (voitures.some(o => o !== v && Math.hypot(o.x - p.x, o.z - p.z) < 14)) continue;
      liberer(v); Object.assign(v, { seg: s, debut: t, s: 0, vit: v.v * 0.6, attente: 0, force: 0, dx: s.dx, dz: s.dz });
      tracer(v, alea); placer(v); return true;
    }
    return false;
  }
  for (let i = 0; i < nombre; i++) {
    const v = { v: vitesse * (0.8 + alea() * 0.35), tenus: new Set(), x: 1e6, z: 1e6, vit: 0 };
    if (poser(v, depart.x, depart.z, 14, 150)) voitures.push(v);
  }

  // Carrefour : une voiture à la fois, sauf celles qui viennent de la même rue ou se croisent tout droit.
  function passe(v) {
    const n = v.seg.b;
    if (!n.carrefour || v.tenus.has(n)) return true;
    for (const o of n.occupants) {
      if (o.vientDe === v.seg) continue;
      const deFace = cosinus(o.vientDe, v.seg) < -0.85, droit = t => t.suite && cosinus(t.seg, t.suite) > 0.85;
      if (!(deFace && droit(v) && o.toutDroit)) return false;
    }
    if (!v.seg.rond && v.suite?.rond) for (const o of voitures) { // priorité à l'anneau
      if (o === v || !o.seg.rond) continue;
      const rx = n.x - o.x, rz = n.z - o.z;
      if (Math.hypot(rx, rz) < 13 && rx * o.dx + rz * o.dz > -2) return false;
    }
    n.occupants.add(v); v.tenus.add(n); v.vientDe = v.seg; v.toutDroit = !!v.suite && cosinus(v.seg, v.suite) > 0.85;
    return true;
  }

  function maj(dt, px, pz) {
    for (const v of voitures) {
      for (const n of v.tenus) if (n !== v.seg.b && Math.hypot(v.x - n.x, v.z - n.z) > 6.5) { n.occupants.delete(v); v.tenus.delete(n); }
      let cible = Math.min(v.v, vMax(v.seg));
      const reste = v.finDroite - v.s;                          // distance avant la courbe
      cible = Math.min(cible, reste > 0 ? Math.sqrt(v.vCourbe ** 2 + 2 * 2.5 * reste) : v.vCourbe);
      let retenue = false;                                       // arrêtée à un carrefour (pas derrière une autre voiture)
      v.force -= dt;
      const force = v.force > 0;
      if (!force && reste > -0.5 && reste < 9 && !passe(v)) { cible = Math.min(cible, Math.max(0, reste - 2.2) * 0.9); retenue = true; }
      for (const o of voitures) {
        if (o === v) continue;
        const rx = o.x - v.x, rz = o.z - v.z; if (rx * rx + rz * rz > 260) continue;
        const f = rx * v.dx + rz * v.dz, c = Math.abs(-rx * v.dz + rz * v.dx), sens = o.dx * v.dx + o.dz * v.dz;
        if (sens > 0.5) {                                        // même direction : on garde ses distances, toujours
          if (c > (sens > 0.92 ? 1.8 : 2.7) || f <= 0 || (f < 0.8 && voitures.indexOf(v) < voitures.indexOf(o))) continue;
          cible = Math.min(cible, Math.max(0, f - LONGUEUR - ECART) * 0.9 + (f > LONGUEUR + 0.5 ? o.vit * 0.5 : 0));
        } else if (!force && f > 0 && f < 9 && c < (sens < -0.6 ? 1.8 : 2.6)) { // elle coupe la route : on attend
          cible = Math.min(cible, Math.max(0, f - LONGUEUR - ECART) * 0.9); retenue = true;
        }
      }
      // la mascotte est devant : la voiture s'arrête
      const mx = px - v.x, mz = pz - v.z, devant = mx * v.dx + mz * v.dz, cote = Math.abs(-mx * v.dz + mz * v.dx);
      v.bloque = devant > 0 && devant < 8 && cote < 2;
      if (v.bloque) cible = Math.min(cible, Math.max(0, devant - 3.4) * 0.9);
      v.vit += Math.max(-FREIN * (v.bloque ? 3 : 1.6) * dt, Math.min(ACCEL * dt, cible - v.vit)); v.vit = Math.max(0, v.vit);
      v.attente = retenue && !v.bloque && v.vit < 0.15 ? v.attente + dt : 0;
      if (v.attente > 9 + 3 * (voitures.indexOf(v) % 4)) { v.force = 2; v.attente = 0; }       // sécurité : aucun carrefour ne reste bloqué
      v.s += v.vit * dt;
      let sortie = false;
      while (v.s >= v.total) {
        if (!v.suite) { sortie = true; break; }
        v.s -= v.total; v.seg = v.suite; v.debut = v.debutSuivant; tracer(v, alea);
      }
      if (sortie) v.s = v.total;
      placer(v);
      const loin = Math.hypot(v.x - px, v.z - pz);
      if (sortie || loin > 165) poser(v, px, pz, LIEU_VISIBLE + 2, 160) || (sortie && poser(v, px, pz, LIEU_VISIBLE + 2, 400));
    }
  }
  return { voitures, maj, segments, noeuds };
}
