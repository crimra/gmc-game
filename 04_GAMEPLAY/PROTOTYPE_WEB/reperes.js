// GAME GMC, points de repère (T35) : enseignes des lieux nommés d'OpenStreetMap.
// Source : 02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_poi_2026-12-19_local_m.json (09_TOOLS/GIS/poi_vers_local.py).
// Position et nom : VERIFIED (OSM, non relevés sur le terrain). Apparence des enseignes : ARTISTIC, sans logo de marque.

import * as THREE from 'three';

const FICHIER = '../../02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_poi_2026-12-19_local_m.json';

// Catégorie : pictogramme, libellé, couleur du panneau (couleurs neutres, pas celles des marques).
export const CATEGORIES = {
  boulangerie:    { icone: '🥐', libelle: 'Boulangerie', fond: '#c8742c' },
  restaurant:     { icone: '🍽️', libelle: 'Restaurant', fond: '#b4472f' },
  hotel:          { icone: '🏨', libelle: 'Hôtel', fond: '#1f7a78' },
  banque:         { icone: '🏦', libelle: 'Banque', fond: '#24508f' },
  police:         { icone: '🚓', libelle: 'Police', fond: '#2b3f73' },
  ecole:          { icone: '🏫', libelle: 'École', fond: '#6b4fa0' },
  poste:          { icone: '✉️', libelle: 'Poste', fond: '#3c6e8f' },
  administration: { icone: '🏛️', libelle: 'Administration', fond: '#1e6b3a' },
  entreprise:     { icone: '🏢', libelle: 'Entreprise', fond: '#4b5560' },
  boutique:       { icone: '🛍️', libelle: 'Boutique', fond: '#a03d75' },
  lieu:           { icone: '📍', libelle: '', fond: '#5a4a3a' },
};

function texteEnseigne(p) {
  const cat = CATEGORIES[p.categorie] || CATEGORIES.lieu;
  const nom = p.nom.length > 34 ? p.nom.slice(0, 32) + '…' : p.nom;
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const H = 128;
  g.font = 'bold 64px "Helvetica Neue", Arial, sans-serif';
  const l = Math.ceil(Math.max(320, g.measureText(nom.toUpperCase()).width + 150));
  c.width = l; c.height = H;
  g.fillStyle = cat.fond; g.fillRect(0, 0, l, H);
  g.strokeStyle = '#fbf3e0'; g.lineWidth = 6; g.strokeRect(6, 6, l - 12, H - 12);
  g.font = '64px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  g.textBaseline = 'middle'; g.fillText(cat.icone, 22, H / 2 + 4);
  g.fillStyle = '#fbf3e0'; g.font = 'bold 64px "Helvetica Neue", Arial, sans-serif';
  g.fillText(nom.toUpperCase(), 112, H / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, ratio: l / H };
}

function textureEpingle(p) { // pastille ronde vue de loin, au-dessus du lieu
  const cat = CATEGORIES[p.categorie] || CATEGORIES.lieu;
  const c = document.createElement('canvas'); c.width = 128; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = cat.fond; g.beginPath(); g.arc(64, 60, 54, 0, 7); g.fill();
  g.beginPath(); g.moveTo(30, 100); g.lineTo(98, 100); g.lineTo(64, 156); g.fill();
  g.strokeStyle = '#fbf3e0'; g.lineWidth = 6; g.beginPath(); g.arc(64, 60, 50, 0, 7); g.stroke();
  g.font = '58px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cat.icone, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function creerReperes({ scene, murs, surRoute, surBatiment }) {
  const donnees = await (await fetch(FICHIER)).json();
  const reperes = [], P = new THREE.Vector2(), A = new THREE.Vector2(), B = new THREE.Vector2();
  let surFacade = 0, totems = 0;
  for (const p of donnees.poi) {
    const x = p.x, z = -p.y;
    P.set(x, z);
    // mur de bâtiment le plus proche (on ignore les petits obstacles : troncs, mâts)
    let best = null, dmin = 16;
    for (const m of murs) {
      A.set(m.ax, m.az); B.set(m.bx, m.bz);
      const AB = B.clone().sub(A), len = AB.length();
      if (len < 2.5) continue;
      const t = THREE.MathUtils.clamp(P.clone().sub(A).dot(AB) / (len * len), 0.08, 0.92);
      const Q = A.clone().addScaledVector(AB, t), d = Q.distanceTo(P);
      if (d < dmin) { dmin = d; best = { Q, AB, len }; }
    }
    const { t: tex, ratio } = texteEnseigne(p);
    const groupe = new THREE.Group();
    const matEns = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55 });
    let haut;
    if (best) {
      // enseigne plaquée sur la façade, côté rue
      const u = best.AB.clone().normalize();
      let n = new THREE.Vector2(-u.y, u.x);
      if (surBatiment(best.Q.x + n.x * 0.8, best.Q.y + n.y * 0.8)) n.negate();
      const larg = Math.min(best.len * 0.9, 1.1 * ratio, 9), haute = larg / ratio;
      const pan = new THREE.Mesh(new THREE.PlaneGeometry(larg, haute), matEns);
      groupe.position.set(best.Q.x + n.x * 0.12, 0, best.Q.y + n.y * 0.12);
      groupe.rotation.y = Math.atan2(n.x, n.y);
      pan.position.y = 3.35 + haute / 2;
      groupe.add(pan);
      haut = 9.5; surFacade++;
    } else {
      // totem sur pied : le lieu n'est pas sur un bâtiment du blockout
      let px = x, pz = z;
      for (let r = 0; r < 12 && (surRoute(px, pz) || surBatiment(px, pz)); r += 1)
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (!surRoute(x + Math.cos(a) * r, z + Math.sin(a) * r) && !surBatiment(x + Math.cos(a) * r, z + Math.sin(a) * r)) { px = x + Math.cos(a) * r; pz = z + Math.sin(a) * r; break; } }
      let cap = 0; // face vers la route la plus proche
      search: for (let r = 2; r < 30; r += 2) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; if (surRoute(px + Math.sin(a) * r, pz + Math.cos(a) * r)) { cap = a; break search; } }
      const larg = Math.min(1.0 * ratio, 6), haute = larg / ratio;
      const mat = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, metalness: 0.4, roughness: 0.5 });
      for (const s of [-1, 1]) { const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4 + haute), mat); pied.position.set(s * (larg / 2 - 0.1), (2.4 + haute) / 2, 0); groupe.add(pied); }
      const pan = new THREE.Mesh(new THREE.PlaneGeometry(larg, haute), matEns); pan.position.y = 2.4 + haute / 2; pan.position.z = 0.07;
      const dos = new THREE.Mesh(new THREE.PlaneGeometry(larg, haute), matEns); dos.position.y = 2.4 + haute / 2; dos.position.z = -0.07; dos.rotation.y = Math.PI;
      groupe.add(pan, dos);
      groupe.position.set(px, 0, pz); groupe.rotation.y = cap;
      haut = 6; totems++;
    }
    // épingle visible de loin
    const epingle = new THREE.Sprite(new THREE.SpriteMaterial({ map: textureEpingle(p), depthTest: true, toneMapped: false, sizeAttenuation: false }));
    epingle.scale.set(0.045, 0.056, 1); // taille constante à l'écran
    epingle.position.set(0, haut, 0);
    groupe.add(epingle);
    groupe.traverse(o => { if (o.isMesh) o.castShadow = false; });
    scene.add(groupe);
    reperes.push({ ...p, groupe, epingle, base: haut });
  }
  console.log(`[GMC] repères : ${reperes.length} lieux OSM (${surFacade} enseignes sur façade, ${totems} totems)`);
  let t = 0;
  return {
    reperes,
    maj(dt, cible) { // les épingles flottent et ne s'affichent qu'à moins de 140 m
      t += dt;
      for (const r of reperes) {
        const d = Math.hypot(r.groupe.position.x - cible.x, r.groupe.position.z - cible.z);
        r.epingle.visible = d < 140;
        r.epingle.position.y = r.base + Math.sin(t * 2 + r.groupe.position.x) * 0.25;
      }
    },
  };
}
