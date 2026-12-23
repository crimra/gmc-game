// GAME GMC, carte indicative (T36) : mini-carte qui tourne avec la caméra et carte complète du quartier (nord en haut).
// Fond dessiné depuis les données OSM du carré de 600 m (bâtiments, voies, rail, noms de rues) ; repères = lieux OSM (T35).
// Carte simplifiée, sans échelle garantie au mètre près : indicative pour le joueur. Données © contributeurs OSM, ODbL.

import { CATEGORIES } from './reperes.js';
import { POLICE, imageIcone } from './icones.js';

// pictogramme de lieu : carré de la couleur de la catégorie, cadre sombre, icône blanche
function badge(g, x, y, t, cat) {
  g.fillStyle = '#2a1c10'; g.fillRect(x - t / 2 - 1.5, y - t / 2 - 1.5, t + 3, t + 3);
  g.fillStyle = cat.fond; g.fillRect(x - t / 2, y - t / 2, t, t);
  const im = imageIcone(cat.icone); if (im) g.drawImage(im, x - t * 0.38, y - t * 0.38, t * 0.76, t * 0.76);
}

const GEOJSON = '../../02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_local_m.geojson';
const DEMI = 300, PX = 2;                    // fond : 2 px par mètre, 1200 x 1200 px
const LARGEUR = { primary: 11, secondary: 9, tertiary: 8, unclassified: 6, residential: 6, service: 3.5, living_street: 4 };
const COULEURS = {
  sol: '#eadcbf', bati: '#d7c3a2', batiNomme: '#f3e4c4', contour: '#b9a27f', gare: '#c0603f',
  route: '#ffffff', routeBord: '#a9a39a', principale: '#fbd77a', rail: '#6d6259', ilot: '#7fb45a', texte: '#3a3127',
};

// repère local (x est, y nord) -> pixels du fond
const px = (x, y) => [(x + DEMI) * PX, (DEMI - y) * PX];

function dessinerFond(geo) {
  const c = document.createElement('canvas'); c.width = c.height = 2 * DEMI * PX;
  const g = c.getContext('2d');
  g.fillStyle = COULEURS.sol; g.fillRect(0, 0, c.width, c.height);
  const chemin = coords => { g.beginPath(); coords.forEach(([x, y], i) => { const [u, v] = px(x, y); i ? g.lineTo(u, v) : g.moveTo(u, v); }); };

  // voies : bord sombre puis chaussée, les principales en jaune
  const voies = geo.features.filter(f => f.properties.highway && f.geometry.type === 'LineString');
  g.lineCap = g.lineJoin = 'round';
  for (const passe of ['bord', 'centre']) for (const f of voies) {
    const l = LARGEUR[f.properties.highway] || 3;
    chemin(f.geometry.coordinates);
    g.strokeStyle = passe === 'bord' ? COULEURS.routeBord : (f.properties.highway === 'primary' ? COULEURS.principale : COULEURS.route);
    g.lineWidth = (passe === 'bord' ? l + 1.6 : l) * PX;
    g.stroke();
  }
  // îlot du rond-point
  const anneau = geo.features.find(f => f.properties.junction === 'roundabout');
  if (anneau) {
    const pts = anneau.geometry.coordinates;
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const [u, v] = px(cx, cy);
    g.fillStyle = COULEURS.ilot; g.beginPath(); g.arc(u, v, 9 * PX, 0, 7); g.fill();
  }
  // rail
  for (const f of geo.features.filter(f => f.properties.railway && f.geometry.type === 'LineString')) {
    chemin(f.geometry.coordinates);
    g.strokeStyle = COULEURS.rail; g.lineWidth = 2 * PX; g.setLineDash([5 * PX, 3 * PX]); g.stroke(); g.setLineDash([]);
  }
  // bâtiments
  for (const f of geo.features.filter(f => f.properties.building && f.geometry.type === 'Polygon')) {
    chemin(f.geometry.coordinates[0]); g.closePath();
    const gare = f.properties.name === 'Gare de Pointe-Noire';
    g.fillStyle = gare ? COULEURS.gare : (f.properties.name ? COULEURS.batiNomme : COULEURS.bati);
    g.fill(); g.strokeStyle = COULEURS.contour; g.lineWidth = 1; g.stroke();
    if (gare) {
      const cs = f.geometry.coordinates[0].slice(0, -1);
      const [u, v] = px(cs.reduce((a, p) => a + p[0], 0) / cs.length, cs.reduce((a, p) => a + p[1], 0) / cs.length);
      g.fillStyle = '#fff'; g.font = `${9 * PX}px ${POLICE}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('GARE CFCO', u, v);
    }
  }
  return c;
}

// Noms de rues : sur le plus long tronçon de chaque voie nommée, texte jamais à l'envers.
function nomsDeRues(geo) {
  const parNom = new Map();
  for (const f of geo.features) {
    const n = f.properties.name; if (!n || !f.properties.highway || f.geometry.type !== 'LineString') continue;
    const cs = f.geometry.coordinates;
    for (let i = 0; i + 1 < cs.length; i++) {
      const len = Math.hypot(cs[i + 1][0] - cs[i][0], cs[i + 1][1] - cs[i][1]);
      if (!parNom.has(n) || parNom.get(n).len < len) parNom.set(n, { len, a: cs[i], b: cs[i + 1], principale: f.properties.highway === 'primary' });
    }
  }
  return [...parNom.entries()].filter(([, s]) => s.len > 40).map(([nom, s]) => {
    let ang = Math.atan2(-(s.b[1] - s.a[1]), s.b[0] - s.a[0]);
    if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
    return { nom, x: (s.a[0] + s.b[0]) / 2, y: (s.a[1] + s.b[1]) / 2, ang, principale: s.principale };
  });
}

export async function creerCarte({ joueur, cam, getJeu, reperes, visage = null }) {
  const geo = await (await fetch(GEOJSON)).json();
  const fond = dessinerFond(geo), rues = nomsDeRues(geo);
  const lieux = reperes ? reperes.reperes : [];
  const mini = document.getElementById('miniCarte'), mg = mini.getContext('2d');
  const grande = document.getElementById('grandeCarte'), gc = document.getElementById('carteCanvas'), gg = gc.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const TAILLE = 128; mini.width = mini.height = TAILLE * dpr; mini.style.width = mini.style.height = TAILLE + 'px';
  const RAYON_M = 70;                                  // la mini-carte montre 70 m autour du joueur
  let cap = 0, prec = null, ouverte = false, acc = 0;

  const objets = () => { // biscuits restants et caisses non fouillées (coordonnées locales x est, y nord)
    const e = getJeu()?.etat; if (!e || e.fini) return { b: [], c: [], t: null };
    return { t: e.cible ? [e.cible.objet.position.x, -e.cible.objet.position.z] : null,
             b: e.biscuits.filter(b => !b.pris).map(b => [b.objet.position.x, -b.objet.position.z]),
             c: e.caisses.filter(c => !c.fouillee).map(c => [c.objet.position.x, -c.objet.position.z]) };
  };
  const fleche = (g, x, y, angle, t) => {
    g.save(); g.translate(x, y); g.rotate(angle);
    g.fillStyle = '#1E7332'; g.strokeStyle = '#fff'; g.lineWidth = 2 * t / 10;
    g.beginPath(); g.moveTo(0, -t); g.lineTo(t * 0.65, t * 0.7); g.lineTo(0, t * 0.35); g.lineTo(-t * 0.65, t * 0.7); g.closePath();
    g.fill(); g.stroke(); g.restore();
  };
  const pastille = (g, x, y, r, couleur, texte) => {
    g.fillStyle = couleur; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, r / 4); g.stroke();
    if (texte) { g.fillStyle = '#fff'; g.font = `${r * 1.3}px ${POLICE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texte, x, y + 1); }
  };

  const tonton = (g, x, y, r) => { // T59 : le visage de Tonton, cerclé d'orange qui bat
    if (!visage) return pastille(g, x, y, r * 0.75, '#f08a24', '!');
    const bat = r * (1.25 + 0.3 * Math.sin(performance.now() / 220));
    g.fillStyle = 'rgba(240,80,20,.4)'; g.beginPath(); g.arc(x, y, bat, 0, 7); g.fill();
    g.drawImage(visage, x - r, y - r, 2 * r, 2 * r);
    g.strokeStyle = '#f05a14'; g.lineWidth = r / 4; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  };

  function dessinerMini() {
    const T = TAILLE * dpr, R = T / 2, ech = R / RAYON_M; // pixels écran par mètre
    const jx = joueur.position.x, jy = -joueur.position.z;
    const capRad = cam.cap * Math.PI / 180;
    mg.save(); mg.clearRect(0, 0, T, T);
    mg.beginPath(); mg.rect(3 * dpr, 3 * dpr, T - 6 * dpr, T - 6 * dpr); mg.clip();
    mg.fillStyle = COULEURS.sol; mg.fillRect(0, 0, T, T);
    mg.translate(R, R); mg.rotate(-capRad);               // la direction de la caméra est en haut
    const k = ech / PX;
    mg.drawImage(fond, -(jx + DEMI) * PX * k, -(DEMI - jy) * PX * k, fond.width * k, fond.height * k);
    const o = objets();
    const pt = (x, y) => [(x - jx) * ech, -(y - jy) * ech];
    for (const [x, y] of o.b) { const [u, v] = pt(x, y); mg.save(); mg.translate(u, v); mg.rotate(capRad); pastille(mg, 0, 0, 4 * dpr, '#FBB717'); mg.restore(); }
    for (const [x, y] of o.c) { const [u, v] = pt(x, y); mg.save(); mg.translate(u, v); mg.rotate(capRad); pastille(mg, 0, 0, 6 * dpr, '#1E7332', '?'); mg.restore(); }
    for (const l of lieux) {
      const [u, v] = pt(l.x, l.y); if (Math.abs(u) > R || Math.abs(v) > R) continue;
      mg.save(); mg.translate(u, v); mg.rotate(capRad); badge(mg, 0, 0, 13 * dpr, CATEGORIES[l.categorie] || CATEGORIES.lieu); mg.restore();
    }
    if (o.t) { // Tonton : toujours affiché, collé au bord s'il est loin
      let [u, v] = pt(o.t[0], o.t[1]); const lim = R - 17 * dpr, m = Math.max(Math.abs(u), Math.abs(v));
      if (m > lim) { u *= lim / m; v *= lim / m; }
      mg.save(); mg.translate(u, v); mg.rotate(capRad); tonton(mg, 0, 0, 12 * dpr); mg.restore();
    }
    mg.restore();
    fleche(mg, R, R, cap - capRad, 9 * dpr);                // orientation réelle de la mascotte
    // anneau et nord
    mg.strokeStyle = '#2a1c10'; mg.lineWidth = 6 * dpr; mg.strokeRect(3 * dpr, 3 * dpr, T - 6 * dpr, T - 6 * dpr);
    mg.strokeStyle = '#FBB717'; mg.lineWidth = 2 * dpr; mg.strokeRect(6 * dpr, 6 * dpr, T - 12 * dpr, T - 12 * dpr);
    const nx = R + Math.sin(-capRad) * (R - 9 * dpr), ny = R - Math.cos(-capRad) * (R - 9 * dpr);
    pastille(mg, nx, ny, 7 * dpr, '#b4472f', 'N');
  }

  function dessinerGrande() {
    const w = gc.clientWidth, h = gc.clientHeight; gc.width = w * dpr; gc.height = h * dpr;
    const ech = Math.min(w, h) * dpr / (2 * DEMI) * 0.96;  // pixels par mètre
    const ox = gc.width / 2, oy = gc.height / 2, pt = (x, y) => [ox + x * ech, oy - y * ech];
    gg.fillStyle = '#e4d6b8'; gg.fillRect(0, 0, gc.width, gc.height);
    gg.drawImage(fond, ox - DEMI * ech, oy - DEMI * ech, 2 * DEMI * ech, 2 * DEMI * ech);
    gg.textAlign = 'center'; gg.textBaseline = 'middle';
    for (const r of rues) {
      const [u, v] = pt(r.x, r.y);
      gg.save(); gg.translate(u, v); gg.rotate(r.ang);
      gg.font = `${(r.principale ? 11 : 9) * dpr}px ${POLICE}`;
      gg.lineWidth = 3 * dpr; gg.strokeStyle = 'rgba(255,255,255,0.85)'; gg.strokeText(r.nom, 0, 0);
      gg.fillStyle = '#5b5148'; gg.fillText(r.nom, 0, 0); gg.restore();
    }
    for (const l of lieux) {
      const [u, v] = pt(l.x, l.y), cat = CATEGORIES[l.categorie] || CATEGORIES.lieu;
      badge(gg, u, v, 16 * dpr, cat);
      gg.font = `${10 * dpr}px ${POLICE}`; gg.lineWidth = 3 * dpr; gg.strokeStyle = 'rgba(255,255,255,0.9)';
      gg.strokeText(l.nom, u, v + 13 * dpr); gg.fillStyle = COULEURS.texte; gg.fillText(l.nom, u, v + 13 * dpr);
    }
    const o = objets();
    for (const [x, y] of o.b) { const [u, v] = pt(x, y); pastille(gg, u, v, 5 * dpr, '#FBB717'); }
    for (const [x, y] of o.c) { const [u, v] = pt(x, y); pastille(gg, u, v, 8 * dpr, '#1E7332', '?'); }
    if (o.t) { const [u, v] = pt(o.t[0], o.t[1]); tonton(gg, u, v, 16 * dpr); }
    const [u, v] = pt(joueur.position.x, -joueur.position.z);
    gg.fillStyle = 'rgba(30,115,50,0.25)'; gg.beginPath(); gg.arc(u, v, 22 * dpr, 0, 7); gg.fill();
    fleche(gg, u, v, cap, 12 * dpr);
    pastille(gg, 24 * dpr, 24 * dpr, 13 * dpr, '#b4472f', 'N');
  }

  const basculer = etat => {
    ouverte = etat; grande.classList.toggle('cache', !ouverte);
    if (ouverte) dessinerGrande();
  };
  mini.addEventListener('pointerdown', e => { e.stopPropagation(); basculer(true); });
  document.getElementById('fermerCarte').addEventListener('click', () => basculer(false));
  window.addEventListener('keydown', e => { if (e.code === 'KeyM') basculer(!ouverte); });

  return {
    get ouverte() { return ouverte; },
    fermer() { basculer(false); },
    maj(dt) {
      // orientation de la mascotte d'après son déplacement réel (cap en radians, 0 = nord)
      const p = joueur.position;
      if (prec) { const dx = p.x - prec.x, dy = -(p.z - prec.z); if (Math.hypot(dx, dy) > 0.02) cap = Math.atan2(dx, dy); }
      prec = p.clone();
      const visible = !getJeu()?.enPause;
      mini.classList.toggle('cache', !visible);
      if (!visible && ouverte) basculer(false);
      acc += dt;
      if (visible && acc > 1 / 15) { acc = 0; dessinerMini(); if (ouverte) dessinerGrande(); }
    },
  };
}
