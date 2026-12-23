// GAME GMC, détails du décor Lumumba d'après les planches de concept (T34).
// Source artistique : 01_REFERENCES/CONCEPT/LUMUMBA/ (planches générées, ARTISTIC, pas une source géographique).
// Ce qui vient d'OSM (VERIFIED) : empreinte de la gare, anneau du rond-point, axes des voies principales.
// Tout le reste (façade de la gare, hauteurs, bordures, marquages, taxis, marché, monument) est ARTISTIC ou APPROXIMATE.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NUIT } from './decor.js';
import { decouper } from './fluidite.js';

const GEOJSON = '../../02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_local_m.geojson';
const vers3 = ([x, y]) => [x, -y]; // repère local (x est, y nord) vers Three.js (x, z = -nord)

function alea(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const std = (couleur, opts = {}) => new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.8, ...opts });

// ---------- Texte peint (enseigne) ----------
function texture(texte, l, h, fond, encre, taille) {
  const c = document.createElement('canvas'); c.width = l; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = fond; g.fillRect(0, 0, l, h);
  g.strokeStyle = encre; g.lineWidth = h * 0.06; g.strokeRect(h * 0.05, h * 0.05, l - h * 0.1, h * 0.9);
  g.fillStyle = encre; g.font = `bold ${taille}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(texte, l / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function textureHorloge() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf7ec'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  g.lineWidth = 14; g.strokeStyle = '#3b3a36'; g.stroke();
  g.fillStyle = '#3b3a36';
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 92 - 4, 128 - Math.cos(a) * 92 - 4, 8, 8); }
  g.lineCap = 'round'; g.lineWidth = 10;
  g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50, 128 - 20); g.stroke();   // 2 h 30 environ, ARTISTIC
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 128 + 80); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- Toits ----------
// Toit en croupe sur un rectangle centré (longueur l selon x, largeur w selon z), hauteur h, débord d.
function toitCroupe(l, w, h, d = 0.8) {
  const L = l / 2 + d, W = w / 2 + d, r = Math.max(0, L - W);
  const p = [[-L, 0, -W], [L, 0, -W], [L, 0, W], [-L, 0, W], [-r, h, 0], [r, h, 0]];
  const f = [[0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 3], [3, 5, 4], [3, 4, 0]];
  const pos = [];
  for (const t of f) for (const i of t) pos.push(...p[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// Toit à deux pans, faîtage selon z (pignon tourné vers +z et -z).
function toitPignon(l, w, h, d = 0.6) {
  const L = l / 2 + d, W = w / 2 + d;
  const p = [[-L, 0, -W], [L, 0, -W], [L, 0, W], [-L, 0, W], [0, h, -W], [0, h, W]];
  const f = [[0, 3, 5], [0, 5, 4], [1, 4, 5], [1, 5, 2], [3, 2, 5], [0, 4, 1]];
  const pos = [];
  for (const t of f) for (const i of t) pos.push(...p[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
function materiauTuiles() {
  const m = std(0xb85a3c, { roughness: 0.75 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float rang = fract(vW.y * 3.2);
        diffuseColor.rgb *= 0.82 + 0.18 * smoothstep(0.0, 0.25, rang);
        diffuseColor.rgb *= 0.92 + 0.08 * fract(sin(floor(vW.y * 3.2) * 12.9 + floor((vW.x + vW.z) * 2.0) * 78.2) * 437.5);`);
  };
  return m;
}

// Murs de la gare : enduit crème, soubassement gris, arcades, colombages en haut. u = position le long du mur.
function materiauGare() {
  const m = std(0xf4e6c8, { roughness: 0.9 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uNuit = NUIT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = transformed; vN = objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vN; uniform float uNuit;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.7, 0.35) * gmcLum * uNuit * 1.4;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 c = diffuseColor.rgb;
        float gmcLum = 0.0;
        if (abs(vN.y) < 0.5) {
          float u = abs(vN.x) > abs(vN.z) ? vL.z : vL.x;
          float y = vL.y;
          float pas = 4.2, fu = fract(u / pas) - 0.5;
          float cx = fu * pas;                                   // distance au centre de l'arcade
          float arc = step(abs(cx), 1.1) * step(0.7, y) * step(y, 3.4) + step(length(vec2(cx, y - 3.4)), 1.1);
          float cadre = step(abs(cx), 1.35) * step(0.55, y) * step(y, 3.4) + step(length(vec2(cx, y - 3.4)), 1.35) - arc;
          c = mix(c, vec3(0.93, 0.88, 0.78), clamp(cadre, 0.0, 1.0));
          c = mix(c, vec3(0.30, 0.22, 0.17), clamp(arc, 0.0, 1.0) * 0.9);               // menuiseries bois sombre
          gmcLum = clamp(arc, 0.0, 1.0);                                                 // arcades éclairées le soir
          c = mix(c, vec3(0.55, 0.55, 0.53), step(y, 0.6));                            // soubassement
          float haut = step(5.0, y);
          float colomb = max(step(abs(fract(u / 1.4) - 0.5), 0.05), step(abs(fract(y / 1.2) - 0.5), 0.04));
          c = mix(c, vec3(0.42, 0.27, 0.18), haut * colomb);                           // colombages
          c = mix(c, vec3(0.97, 0.95, 0.9), step(4.6, y) * step(y, 5.0));             // bandeau
        }
        diffuseColor.rgb = c;`);
  };
  return m;
}

// ---------- Gare CFCO stylisée sur l'empreinte OSM ----------
function construireGare(scene, empreinte, rondPoint) {
  // empreinte : 4 sommets en coordonnées Three (x, z). Rectangle 69 x 21 m (OSM way 307300297).
  const P = empreinte.map(([x, z]) => new THREE.Vector2(x, z));
  const c = P.reduce((a, p) => a.add(p), new THREE.Vector2()).multiplyScalar(1 / P.length);
  const cotes = [0, 1, 2, 3].map(i => P[(i + 1) % 4].clone().sub(P[i]));
  const iLong = cotes[0].length() > cotes[1].length() ? 0 : 1;
  const L = cotes[iLong].length(), W = cotes[1 - iLong].length();
  const axe = cotes[iLong].clone().normalize();
  // Repère de la gare : x local le long de la façade, z local vers la façade principale (côté du rond-point).
  let nz = new THREE.Vector2(-axe.y, axe.x);
  if (nz.dot(rondPoint.clone().sub(c)) < 0) nz.negate();
  const g = new THREE.Group();
  g.position.set(c.x, 0, c.y);
  g.rotation.y = Math.atan2(nz.x, nz.y);
  const matMur = materiauGare(), matTuile = materiauTuiles(), matBlanc = std(0xfbf6ea);

  const H = 6.2;                                                    // hauteur des murs : APPROXIMATE
  // les boîtes ont leur base à y = 0 pour que le motif de façade (arcades, colombages) soit à la bonne hauteur
  const corps = new THREE.Mesh(new THREE.BoxGeometry(L, H, W).translate(0, H / 2, 0), matMur);
  const toit = new THREE.Mesh(toitCroupe(L, W, 4.2), matTuile);
  toit.position.y = H;
  g.add(corps, toit);

  // Pavillon central plus haut avec pignon, horloge et enseigne (planche de concept).
  const lp = 16, hp = 9.5;
  const pav = new THREE.Mesh(new THREE.BoxGeometry(lp, hp, W + 0.6).translate(0, hp / 2, 0), matMur);
  const toitPav = new THREE.Mesh(toitPignon(lp, W + 0.6, 5), matTuile);
  toitPav.position.y = hp;
  const zF = (W + 0.6) / 2 + 0.05;
  const pignon = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([
    new THREE.Vector2(-lp / 2, 0), new THREE.Vector2(lp / 2, 0), new THREE.Vector2(0, 5)])), matBlanc);
  pignon.position.set(0, hp, zF);
  const horloge = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), new THREE.MeshBasicMaterial({ map: textureHorloge() }));
  horloge.position.set(0, hp + 1.9, zF + 0.04);
  const enseigne = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.4),
    new THREE.MeshStandardMaterial({ map: texture('GARE CFCO', 1024, 180, '#b8553a', '#fbf3e0', 120), roughness: 0.6 }));
  enseigne.position.set(0, 7.6, zF + 0.04);
  g.add(pav, toitPav, pignon, horloge, enseigne);

  // Pavillons d'extrémité.
  for (const s of [-1, 1]) {
    const le = 9, he = 7.6;
    const p = new THREE.Mesh(new THREE.BoxGeometry(le, he, W + 0.3).translate(0, he / 2, 0), matMur);
    p.position.set(s * (L / 2 - le / 2), 0, 0);
    const t = new THREE.Mesh(toitCroupe(le, W + 0.3, 3.4), matTuile);
    t.position.set(s * (L / 2 - le / 2), he, 0);
    g.add(p, t);
  }

  // Parvis : dallage, potelets rouges et blancs, bacs à plantes, mât et drapeau (ARTISTIC).
  const prof = 9;
  const parvis = new THREE.Mesh(new THREE.PlaneGeometry(L + 6, prof), std(0xd8c3a5, { roughness: 0.95 }));
  parvis.rotation.x = -Math.PI / 2;
  parvis.position.set(0, 0.025, W / 2 + prof / 2);
  parvis.receiveShadow = true;
  g.add(parvis);
  const potelet = new THREE.CylinderGeometry(0.1, 0.12, 0.9, 8); potelet.translate(0, 0.45, 0);
  const bande = new THREE.CylinderGeometry(0.105, 0.105, 0.2, 8); bande.translate(0, 0.62, 0);
  const n = Math.floor((L + 4) / 3.2);
  const iPot = new THREE.InstancedMesh(potelet, matBlanc, n), iBande = new THREE.InstancedMesh(bande, std(0xc8402e), n);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    m4.makeTranslation(-(L + 4) / 2 + i * 3.2 + 1.6, 0, W / 2 + prof - 0.4);
    iPot.setMatrixAt(i, m4); iBande.setMatrixAt(i, m4);
  }
  g.add(iPot, iBande);
  const bac = mergeGeometries([new THREE.CylinderGeometry(0.55, 0.42, 0.7, 10).translate(0, 0.35, 0)]);
  const feuillage = new THREE.IcosahedronGeometry(0.75, 1).translate(0, 1.2, 0);
  const nb = 8, iBac = new THREE.InstancedMesh(bac, std(0xb2643f), nb), iFeu = new THREE.InstancedMesh(feuillage, std(0x3f8a3a, { flatShading: true }), nb);
  for (let i = 0; i < nb; i++) {
    const x = -L / 2 + 4 + i * (L - 8) / (nb - 1);
    if (Math.abs(x) < lp / 2 + 1) { m4.makeScale(0, 0, 0); } else m4.makeTranslation(x, 0, W / 2 + 1.6);
    iBac.setMatrixAt(i, m4); iFeu.setMatrixAt(i, m4);
  }
  g.add(iBac, iFeu);
  const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 9, 6).translate(0, 4.5, 0), std(0xdddddd, { metalness: 0.5 }));
  mat.position.set(lp / 2 + 3, 0, W / 2 + 5);
  const drapeau = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshStandardMaterial({ map: textureDrapeau(), side: THREE.DoubleSide }));
  drapeau.position.set(lp / 2 + 3 + 1.25, 8.1, W / 2 + 5);
  g.add(mat, drapeau);

  g.traverse(o => { if (o.isMesh) { o.castShadow = o !== parvis; o.receiveShadow = true; } });
  scene.add(g);
  return { groupe: g, L, W, H, lp, hp };
}
function textureDrapeau() { // drapeau de la République du Congo : diagonale vert, jaune, rouge
  const c = document.createElement('canvas'); c.width = 240; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#009543'; g.beginPath(); g.moveTo(0, 0); g.lineTo(160, 0); g.lineTo(0, 160); g.fill();
  g.fillStyle = '#fbde4a'; g.beginPath(); g.moveTo(160, 0); g.lineTo(240, 0); g.lineTo(80, 160); g.lineTo(0, 160); g.fill();
  g.fillStyle = '#dc241f'; g.beginPath(); g.moveTo(240, 0); g.lineTo(240, 160); g.lineTo(80, 160); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- Cercle ajusté (moindres carrés) ----------
function cercle(points) {
  let sx = 0, sy = 0, n = points.length;
  for (const [x, y] of points) { sx += x; sy += y; }
  let cx = sx / n, cy = sy / n;
  for (let k = 0; k < 50; k++) { // Gauss-Newton simple
    const r = points.reduce((a, [x, y]) => a + Math.hypot(x - cx, y - cy), 0) / n;
    let gx = 0, gy = 0;
    for (const [x, y] of points) { const d = Math.hypot(x - cx, y - cy) || 1e-6; gx += (d - r) * (cx - x) / d; gy += (d - r) * (cy - y) / d; }
    cx -= gx / n; cy -= gy / n;
  }
  const r = points.reduce((a, [x, y]) => a + Math.hypot(x - cx, y - cy), 0) / n;
  return { cx, cy, r };
}

// ---------- Point d'entrée ----------
export async function creerDetails({ scene, racine, surRoute, surBatiment, ajouterMur, depart }) {
  const geo = await (await fetch(GEOJSON)).json();
  const r = alea(2534);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  const rapport = {};

  // 1. Rond-point (OSM junction=roundabout) : îlot fleuri, bordure rouge et blanche, monument ARTISTIC.
  const anneau = geo.features.find(f => f.properties.junction === 'roundabout');
  let centreRP = new THREE.Vector2(84, 6);
  if (anneau) {
    const pts = anneau.geometry.coordinates.map(vers3);
    const { cx, cy, r: rA } = cercle(pts);
    centreRP.set(cx, cy);
    let ri = 0.5; // rayon intérieur : jusqu'à la première route en partant du centre
    while (ri < rA && ![0, 1, 2, 3, 4, 5, 6, 7].some(k => surRoute(cx + Math.cos(k * 0.785) * ri, cy + Math.sin(k * 0.785) * ri))) ri += 0.25;
    const R = Math.max(3, ri - 0.6);
    const ilot = new THREE.Group(); ilot.position.set(cx, 0, cy);
    const gazon = new THREE.Mesh(new THREE.CircleGeometry(R, 48), std(0x5f9a3e, { roughness: 1 }));
    gazon.rotation.x = -Math.PI / 2; gazon.position.y = 0.16; gazon.receiveShadow = true;
    const anneauDalle = new THREE.Mesh(new THREE.RingGeometry(R * 0.42, R * 0.55, 48), std(0xd9c2a2));
    anneauDalle.rotation.x = -Math.PI / 2; anneauDalle.position.y = 0.17;
    ilot.add(gazon, anneauDalle);
    // bordure : blocs alternés rouge / blanc
    const nb = Math.round(2 * Math.PI * R / 0.9);
    const bloc = new THREE.BoxGeometry(0.88, 0.22, 0.3);
    const iBord = new THREE.InstancedMesh(bloc, std(0xffffff), nb);
    for (let i = 0; i < nb; i++) {
      const a = i / nb * Math.PI * 2;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2);
      m4.compose(new THREE.Vector3(Math.cos(a) * R, 0.11, Math.sin(a) * R), q, s1);
      iBord.setMatrixAt(i, m4); iBord.setColorAt(i, col.setHex(i % 2 ? 0xf4f1ea : 0xc8402e));
    }
    ilot.add(iBord);
    // massifs de fleurs
    const fleur = new THREE.IcosahedronGeometry(0.35, 0);
    const nf = 90, iFl = new THREE.InstancedMesh(fleur, std(0xffffff, { flatShading: true }), nf);
    const teintes = [0xe8473a, 0xf4b81c, 0xf27c2c, 0xe85d8f, 0x3f8a3a, 0x4f9a40];
    for (let i = 0; i < nf; i++) {
      const a = r() * Math.PI * 2, d = R * (0.62 + r() * 0.3);
      m4.compose(new THREE.Vector3(Math.cos(a) * d, 0.3, Math.sin(a) * d), q.identity(), new THREE.Vector3(1, 0.7 + r() * 0.6, 1));
      iFl.setMatrixAt(i, m4); iFl.setColorAt(i, col.setHex(teintes[Math.floor(r() * teintes.length)]));
    }
    ilot.add(iFl);
    // monument : socle à degrés et colonne (ARTISTIC, à remplacer d'après photo)
    const pierre = std(0xcfc6b6, { roughness: 0.85 });
    const socle1 = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.4, R * 0.42, 0.5, 32), pierre); socle1.position.y = 0.4;
    const socle2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 2.2), pierre); socle2.position.y = 1.45;
    const colonne = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 5.5, 12), std(0xb08a5a, { metalness: 0.3, roughness: 0.5 }));
    colonne.position.y = 5;
    const sommet = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), std(0xd9b04a, { metalness: 0.6, roughness: 0.35 }));
    sommet.position.y = 8.3;
    ilot.add(socle1, socle2, colonne, sommet);
    ilot.traverse(o => { if (o.isMesh) { o.castShadow = o !== gazon; o.receiveShadow = true; } });
    scene.add(ilot);
    // collision : le joueur ne traverse pas le monument
    const d = 1.2; ajouterMur(cx - d, cy - d, cx + d, cy - d); ajouterMur(cx + d, cy - d, cx + d, cy + d);
    ajouterMur(cx + d, cy + d, cx - d, cy + d); ajouterMur(cx - d, cy + d, cx - d, cy - d);
    rapport.rondPoint = `centre (${cx.toFixed(1)}, ${cy.toFixed(1)}), îlot ${R.toFixed(1)} m`;
  }

  // 2. Gare CFCO stylisée sur l'empreinte OSM.
  let gare = null;
  const fGare = geo.features.find(f => f.properties.name === 'Gare de Pointe-Noire');
  if (fGare) {
    const ring = fGare.geometry.coordinates[0].slice(0, 4).map(vers3);
    const vis = racine.getObjectByProperty('name', 'VIS_BAT_NOMME_way_307300297_Gare_de_Pointe-Noire');
    if (vis) vis.visible = false;
    gare = construireGare(scene, ring, centreRP);
    rapport.gare = 'empreinte OSM 69 x 21 m, façade ARTISTIC';
  }

  // 3. Trottoirs et bordures le long des voies (bords des maillages de routes).
  const bords = [];
  racine.traverse(o => {
    if (!o.isMesh || !o.name.startsWith('VIS_ROUTES')) return;
    const principale = o.name.includes('PRINCIPALES');
    const p = o.geometry.attributes.position, idx = o.geometry.index;
    const nt = idx ? idx.count : p.count, compte = new Map(), cle = i => {
      const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      return [Math.round(v.x * 20), Math.round(v.z * 20), v];
    };
    for (let t = 0; t < nt; t += 3) {
      const ids = [0, 1, 2].map(k => cle(idx ? idx.getX(t + k) : t + k));
      for (let k = 0; k < 3; k++) {
        const a = ids[k], b = ids[(k + 1) % 3];
        const kk = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? `${a[0]},${a[1]},${b[0]},${b[1]}` : `${b[0]},${b[1]},${a[0]},${a[1]}`;
        if (compte.has(kk)) compte.get(kk).n++; else compte.set(kk, { n: 1, a: a[2], b: b[2] });
      }
    }
    for (const e of compte.values()) if (e.n === 1) bords.push({ a: e.a, b: e.b, principale });
  });
  const LARG = 2.6, PAS = 1.0;
  const dalles = [], bordures = [], places = [];
  for (const e of bords) {
    const dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, len = Math.hypot(dx, dz);
    if (len < 0.5) continue;
    const ux = dx / len, uz = dz / len;
    const n = Math.ceil(len / PAS);
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const mx = e.a.x + dx * (t0 + t1) / 2, mz = e.a.z + dz * (t0 + t1) / 2;
      // côté extérieur : celui qui n'est pas sur la route
      let nx = -uz, nz = ux;
      if (surRoute(mx + nx * 0.4, mz + nz * 0.4)) { nx = -nx; nz = -nz; }
      if (surRoute(mx + nx * 0.4, mz + nz * 0.4)) continue;           // bord intérieur d'un carrefour
      if (Math.hypot(mx - centreRP.x, mz - centreRP.y) < 9) continue; // déjà traité par l'îlot
      bordures.push({ x: mx + nx * 0.12, z: mz + nz * 0.12, a: Math.atan2(ux, uz), l: len / n, principale: e.principale, k: i });
      if (surRoute(mx + nx * (LARG + 0.3), mz + nz * (LARG + 0.3)) || surBatiment(mx + nx * LARG, mz + nz * LARG)) continue;
      const ax = e.a.x + dx * t0, az = e.a.z + dz * t0, bx = e.a.x + dx * t1, bz = e.a.z + dz * t1;
      // sens des triangles choisi pour que la face visible regarde vers le haut
      const haut = (bx - ax) * nz - (bz - az) * nx < 0;
      const A = [ax, 0.02, az], B = [bx, 0.02, bz], C = [bx + nx * LARG, 0.02, bz + nz * LARG], D = [ax + nx * LARG, 0.02, az + nz * LARG];
      if (haut) dalles.push(...A, ...B, ...C, ...A, ...C, ...D); else dalles.push(...A, ...C, ...B, ...A, ...D, ...C);
      if (e.principale && i % 7 === 3) places.push({ x: mx - nx * 1.3, z: mz - nz * 1.3, a: Math.atan2(ux, uz), ox: mx + nx * 1.5, oz: mz + nz * 1.5 });
    }
  }
  const gTrot = new THREE.BufferGeometry();
  gTrot.setAttribute('position', new THREE.Float32BufferAttribute(dalles, 3));
  gTrot.computeVertexNormals();
  const matTrot = std(0xead7c0, { roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  matTrot.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 f = abs(fract(vW.xz / 0.6) - 0.5);
        diffuseColor.rgb *= 0.9 + 0.1 * step(max(f.x, f.y), 0.46);`);
  };
  const trottoirs = new THREE.Mesh(gTrot, matTrot);
  trottoirs.receiveShadow = true;
  scene.add(trottoirs);

  const iBord = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.18, 1), std(0xffffff), bordures.length);
  bordures.forEach((b, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.a);
    m4.compose(new THREE.Vector3(b.x, 0.09, b.z), q, new THREE.Vector3(1, 1, b.l));
    iBord.setMatrixAt(i, m4);
    iBord.setColorAt(i, col.setHex(b.principale ? (b.k % 2 ? 0xf4f1ea : 0xc8402e) : 0xbdb8ae));
  });
  iBord.receiveShadow = true;
  scene.add(...decouper(iBord, 40, 110)); // bordures : invisibles à l'œil au-delà
  rapport.trottoirs = `${dalles.length / 18} dalles de 1 m, ${bordures.length} bordures`;

  // 4. Marquages : tirets blancs sur l'axe des voies principales, passages piétons autour du rond-point.
  const tirets = [], zebras = [];
  for (const f of geo.features) {
    const h = f.properties.highway;
    if (!['primary', 'secondary', 'tertiary'].includes(h) || f.properties.junction) continue;
    const pts = f.geometry.coordinates.map(vers3);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az);
      const a = Math.atan2(bx - ax, bz - az);
      for (let d = 1.5; d < len - 1.5; d += 6) {
        const x = ax + (bx - ax) * d / len, z = az + (bz - az) * d / len;
        if (!surRoute(x, z) || Math.hypot(x - centreRP.x, z - centreRP.y) < 30) continue;
        tirets.push({ x, z, a });
      }
    }
    // passage piéton à 8 m de l'anneau sur chaque voie qui y arrive
    for (const bout of [0, pts.length - 1]) {
      const [x0, z0] = pts[bout], [x1, z1] = pts[bout === 0 ? 1 : pts.length - 2];
      if (Math.abs(Math.hypot(x0 - centreRP.x, z0 - centreRP.y) - 22) > 8) continue;
      const len = Math.hypot(x1 - x0, z1 - z0); if (len < 10) continue;
      const x = x0 + (x1 - x0) * 8 / len, z = z0 + (z1 - z0) * 8 / len;
      if (surRoute(x, z)) zebras.push({ x, z, a: Math.atan2(x1 - x0, z1 - z0) });
    }
  }
  const matPeinture = std(0xf6f4ee, { roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const iTiret = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.15, 3).rotateX(-Math.PI / 2), matPeinture, tirets.length);
  tirets.forEach((t, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.a); m4.compose(new THREE.Vector3(t.x, 0.07, t.z), q, s1); iTiret.setMatrixAt(i, m4); });
  scene.add(iTiret);
  const bandes = [];
  for (let k = -4; k <= 4; k++) bandes.push(new THREE.PlaneGeometry(0.5, 3).rotateX(-Math.PI / 2).translate(k * 0.95, 0, 0));
  const gZebra = mergeGeometries(bandes); // bandes parallèles à la voie, réparties en travers
  const iZebra = new THREE.InstancedMesh(gZebra, matPeinture, Math.max(1, zebras.length));
  iZebra.count = zebras.length;
  zebras.forEach((t, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.a); m4.compose(new THREE.Vector3(t.x, 0.07, t.z), q, s1); iZebra.setMatrixAt(i, m4); });
  scene.add(iZebra);
  rapport.marquages = `${tirets.length} tirets, ${zebras.length} passages piétons`;

  // 5. Voitures garées le long des trottoirs : surtout des taxis jaunes comme sur la planche (couleur réelle à vérifier).
  const caisse = mergeGeometries([
    new THREE.BoxGeometry(1.75, 0.65, 4.2).translate(0, 0.62, 0),
    new THREE.BoxGeometry(1.55, 0.55, 2.2).translate(0, 1.2, -0.2),
  ]);
  const vitres = new THREE.BoxGeometry(1.58, 0.42, 2.0).translate(0, 1.2, -0.2);
  const roues = mergeGeometries([[-0.82, 1.35], [0.82, 1.35], [-0.82, -1.35], [0.82, -1.35]].map(([x, z]) =>
    new THREE.CylinderGeometry(0.33, 0.33, 0.25, 12).rotateZ(Math.PI / 2).translate(x, 0.33, z)));
  const choix = places.filter(p => Math.hypot(p.x - centreRP.x, p.z - centreRP.y) > 32 && Math.hypot(p.x - depart.x, p.z - depart.z) > 6 && Math.hypot(p.x - depart.x, p.z - depart.z) < 220);
  const voitures = [];
  for (const p of choix) if (r() < 0.55 && voitures.every(v => Math.hypot(v.x - p.x, v.z - p.z) > 9)) voitures.push(p);
  const nV = voitures.length;
  const iCaisse = new THREE.InstancedMesh(caisse, std(0xffffff, { roughness: 0.4, metalness: 0.2 }), nV);
  const iVitre = new THREE.InstancedMesh(vitres, std(0x2b3a44, { roughness: 0.2, metalness: 0.5 }), nV);
  const iRoue = new THREE.InstancedMesh(roues, std(0x1d1d1d), nV);
  const teintesV = [0xf2c418, 0xf2c418, 0xf2c418, 0xf2c418, 0xf4f4f2, 0x2f6fb5, 0x9aa3a8];
  voitures.forEach((v, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), v.a);
    m4.compose(new THREE.Vector3(v.x, 0.06, v.z), q, s1);
    iCaisse.setMatrixAt(i, m4); iVitre.setMatrixAt(i, m4); iRoue.setMatrixAt(i, m4);
    iCaisse.setColorAt(i, col.setHex(teintesV[Math.floor(r() * teintesV.length)]));
    const c = Math.cos(v.a), s = Math.sin(v.a), hx = 0.9, hz = 2.1; // collision rectangle orienté
    const coin = (a, b) => [v.x + a * c + b * s, v.z - a * s + b * c];
    const k = [coin(-hx, -hz), coin(hx, -hz), coin(hx, hz), coin(-hx, hz)];
    for (let j = 0; j < 4; j++) ajouterMur(k[j][0], k[j][1], k[(j + 1) % 4][0], k[(j + 1) % 4][1]);
  });
  for (const o of [iCaisse, iVitre, iRoue]) { o.castShadow = true; scene.add(o); }
  rapport.voitures = nV;

  // 6. Petit marché : parasols colorés et étals sur une zone libre proche du départ (ARTISTIC).
  const parasols = [];
  for (let essai = 0; essai < 4000 && parasols.length < 26; essai++) {
    const a = r() * Math.PI * 2, d = 18 + r() * 70;
    const x = depart.x + Math.cos(a) * d, z = depart.z + Math.sin(a) * d;
    if (surRoute(x, z) || surBatiment(x, z)) continue;
    let libre = true;
    for (let k = 0; k < 8 && libre; k++) { const b = k * Math.PI / 4;
      if (surRoute(x + Math.cos(b) * 1.8, z + Math.sin(b) * 1.8) || surBatiment(x + Math.cos(b) * 1.8, z + Math.sin(b) * 1.8)) libre = false; }
    if (!libre) continue;
    if (parasols.length && parasols.every(p => Math.hypot(p.x - x, p.z - z) > 7)) {
      if (parasols.length % 6 !== 0) continue; // on regroupe en petits marchés de 6
    }
    if (parasols.some(p => Math.hypot(p.x - x, p.z - z) < 3.4)) continue;
    parasols.push({ x, z });
  }
  const toile = new THREE.ConeGeometry(1.5, 0.7, 8).translate(0, 2.55, 0);
  const pied = new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6).translate(0, 1.25, 0);
  const etal = mergeGeometries([new THREE.BoxGeometry(1.6, 0.08, 0.9).translate(0, 0.85, 0),
    new THREE.BoxGeometry(0.08, 0.85, 0.08).translate(-0.7, 0.42, -0.38), new THREE.BoxGeometry(0.08, 0.85, 0.08).translate(0.7, 0.42, -0.38),
    new THREE.BoxGeometry(0.08, 0.85, 0.08).translate(-0.7, 0.42, 0.38), new THREE.BoxGeometry(0.08, 0.85, 0.08).translate(0.7, 0.42, 0.38)]);
  const fruits = new THREE.IcosahedronGeometry(0.16, 0);
  const nP = parasols.length;
  const iToile = new THREE.InstancedMesh(toile, std(0xffffff, { flatShading: true }), nP);
  const iPied = new THREE.InstancedMesh(pied, std(0x777777), nP);
  const iEtal = new THREE.InstancedMesh(etal, std(0x9a6b45), nP);
  const iFruit = new THREE.InstancedMesh(fruits, std(0xffffff, { flatShading: true }), nP * 6);
  const toiles = [0xe8473a, 0x2f8fd8, 0xf4c21c, 0x3fa34d, 0xf27c2c, 0x1fb5b0];
  const fr = [0xf4c21c, 0xf27c2c, 0x6fb23a, 0xd94a3a];
  parasols.forEach((p, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
    m4.compose(new THREE.Vector3(p.x, 0, p.z), q, s1);
    iToile.setMatrixAt(i, m4); iPied.setMatrixAt(i, m4); iEtal.setMatrixAt(i, m4);
    iToile.setColorAt(i, col.setHex(toiles[i % toiles.length]));
    for (let k = 0; k < 6; k++) {
      const v = new THREE.Vector3(-0.55 + (k % 3) * 0.55, 1.0, k < 3 ? -0.2 : 0.2).applyQuaternion(q).add(new THREE.Vector3(p.x, 0, p.z));
      const m = new THREE.Matrix4().makeTranslation(v.x, v.y, v.z);
      iFruit.setMatrixAt(i * 6 + k, m); iFruit.setColorAt(i * 6 + k, col.setHex(fr[Math.floor(r() * fr.length)]));
    }
    const d = 0.85; ajouterMur(p.x - d, p.z - d, p.x + d, p.z - d); ajouterMur(p.x + d, p.z - d, p.x + d, p.z + d);
    ajouterMur(p.x + d, p.z + d, p.x - d, p.z + d); ajouterMur(p.x - d, p.z + d, p.x - d, p.z - d);
  });
  for (const o of [iToile, iPied, iEtal, iFruit]) { o.castShadow = true; scene.add(o); }
  rapport.marche = `${nP} étals`;

  console.log('[GMC] détails :', JSON.stringify(rapport));
  return { rapport, gare };
}
