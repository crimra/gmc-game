// GAME GMC, visuels de la campagne dans le quartier (T53) : affiches, panneaux, stands, beach flags, silhouettes.
// Visuels fournis par le responsable ; emplacements ARTISTIC (ce ne sont pas les vrais emplacements d'affichage).
// Léger : une seule image (assets/leger/campagne.webp) et deux maillages pour l'ensemble.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { matiereColoree } from './fluidite.js';

const L = 2048, H = 1024; // planche faite par 09_TOOLS/ALLEGER/planche_campagne.py : [x, y, largeur, hauteur]
const CASES = {
  famille: [0, 0, 370, 560], teaser: [374, 0, 370, 560], teaserLarge: [748, 0, 640, 480],
  fronton: [748, 484, 230, 76], stand: [1392, 0, 330, 372], flagOr: [1728, 0, 145, 541], flagVert: [1878, 0, 145, 541],
  crousty: [4, 584, 400, 436], crocoo: [412, 584, 400, 436], joker: [820, 584, 400, 436], delice: [1228, 584, 400, 436], galetty: [1636, 584, 400, 436],
};
const VERT = 0x1e7332, OR = 0xe0a526, GRIS = 0x8a8f92;

function visuel(nom, l, h, x, y, z, demiTour = false) {
  const [cx, cy, cl, ch] = CASES[nom], g = new THREE.PlaneGeometry(l, h), uv = g.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, (cx + 1 + uv.getX(i) * (cl - 2)) / L, 1 - (cy + 1 + (1 - uv.getY(i)) * (ch - 2)) / H);
  if (demiTour) g.rotateY(Math.PI);
  return g.translate(x, y, z);
}
function bloc(couleur, l, h, p, x, y, z) {
  const g = new THREE.BoxGeometry(l, h, p).translate(x, y, z), c = new THREE.Color(couleur), t = new Float32Array(72);
  for (let i = 0; i < 24; i++) c.toArray(t, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(t, 3));
  return g;
}

// Chaque modèle : visuels imprimés, volumes, emprise au sol [demi-largeur, demi-profondeur]. Face avant vers +z.
const sucette = nom => ({
  sol: [0.85, 0.2],
  images: [visuel(nom, 1.5, 2.27, 0, 1.95, 0.11), visuel(nom, 1.5, 2.27, 0, 1.95, -0.11, true)],
  volumes: [bloc(VERT, 1.68, 2.45, 0.2, 0, 1.95, 0), bloc(VERT, 0.6, 0.75, 0.18, 0, 0.37, 0)],
});
const panneau = () => ({
  sol: [0.4, 0.3],
  images: [visuel('teaserLarge', 4, 3, 0, 4.4, 0.14), visuel('teaserLarge', 4, 3, 0, 4.4, -0.14, true)],
  volumes: [bloc(0xd9dcdc, 4.2, 3.2, 0.26, 0, 4.4, 0), bloc(0xc4c7c6, 0.5, 2.8, 0.3, 0, 1.4, 0)],
});
const flag = (nom, x, z) => ({ // toile vue des deux côtés, sans texte à l'envers
  images: [visuel(nom, 0.8, 2.98, x, 2.1, z + 0.01), visuel(nom, 0.8, 2.98, x, 2.1, z - 0.01, true)],
  volumes: [bloc(0x222222, 0.05, 0.62, 0.05, x - 0.37, 0.31, z), bloc(0x222222, 0.6, 0.05, 0.4, x - 0.37, 0.03, z)],
});
const silhouette = (nom, x, z) => ({
  images: [visuel(nom, 1.75, 1.9, x, 0.98, z), visuel(nom, 1.75, 1.9, x, 0.98, z - 0.03, true)], // imprimée des deux côtés
  volumes: [bloc(VERT, 1.0, 0.06, 0.45, x, 0.03, z - 0.05)],
});
function stand(mascottes) {
  const m = { sol: [2.9, 0.7], images: [], volumes: [] };
  for (const e of [flag('flagOr', -1.35, -0.3), flag('flagVert', 1.45, -0.3), silhouette(mascottes[0], -2.0, 0.35), silhouette(mascottes[1], 2.0, 0.35)]) {
    m.images.push(...e.images); m.volumes.push(...e.volumes);
  }
  m.images.push(visuel('stand', 1.24, 1.0, 0, 0.55, 0.36), visuel('fronton', 1.3, 0.43, 0, 2.3, 0.33), visuel('fronton', 1.3, 0.43, 0, 2.3, 0.25, true));
  m.volumes.push(bloc(VERT, 1.26, 1.0, 0.68, 0, 0.55, 0), bloc(OR, 1.36, 0.08, 0.8, 0, 1.09, 0), bloc(OR, 1.36, 0.07, 0.8, 0, 0.035, 0),
    bloc(OR, 1.34, 0.47, 0.05, 0, 2.3, 0.29), bloc(GRIS, 0.04, 1.1, 0.04, -0.55, 1.6, 0.29), bloc(GRIS, 0.04, 1.1, 0.04, 0.55, 1.6, 0.29));
  return m;
}
const seule = nom => ({ sol: [0.55, 0.25], ...silhouette(nom, 0, 0) });

export async function creerCampagne({ scene, murs, surRoute, surBatiment, ajouterMur, depart, reperes }) {
  const carte = await new THREE.TextureLoader().loadAsync('assets/leger/campagne.webp');
  carte.colorSpace = THREE.SRGBColorSpace; carte.anisotropy = 4;

  // Trottoirs autour du départ, du plus proche au plus loin, toujours dans le même ordre (aucun hasard).
  const obstacles = [...murs], poses = [];
  const dMur = (x, z) => {
    let d = Infinity;
    for (const s of obstacles) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
      d = Math.min(d, Math.hypot(x - s.ax - t * dx, z - s.az - t * dz));
      if (d < 0.5) break;
    }
    return d;
  };
  const candidats = [];
  for (let d = 9; d < 120; d += 3) for (let k = 0, n = Math.round(d * 2); k < n; k++) {
    const a = k / n * Math.PI * 2, x = depart.x + Math.cos(a) * d, z = depart.z + Math.sin(a) * d;
    if (surRoute(x, z) || surBatiment(x, z)) continue;
    let route = null; // direction de la chaussée la plus proche
    for (let r = 1; r <= 5 && route === null; r += 0.5) for (let j = 0; j < 16; j++) {
      const b = j * Math.PI / 8;
      if (surRoute(x + Math.sin(b) * r, z + Math.cos(b) * r)) { route = { cap: b, r }; break; }
    }
    if (route) candidats.push({ x, z, d, ...route });
  }
  function placer(modele, { ecart, versRoute = false, dMin = 9 }) {
    const [l, p] = modele.sol, rayon = Math.hypot(l, p);
    for (const c of candidats) {
      if (c.d < dMin || c.r < (versRoute ? p : 0) + 0.8) continue;
      if (poses.some(o => Math.hypot(o.x - c.x, o.z - c.z) < ecart)) continue;
      if (reperes?.reperes.some(o => Math.hypot(o.groupe.position.x - c.x, o.groupe.position.z - c.z) < 5)) continue;
      const cap = versRoute ? c.cap : c.cap + Math.PI / 2, cs = Math.cos(cap), sn = Math.sin(cap);
      const coin = (a, b) => [c.x + a * cs + b * sn, c.z - a * sn + b * cs];
      const tour = [coin(-l, -p), coin(l, -p), coin(l, p), coin(-l, p), coin(0, p), coin(0, -p)];
      if (tour.some(([x, z]) => surRoute(x, z) || surBatiment(x, z)) || dMur(c.x, c.z) < rayon + 1.3) continue; // on doit pouvoir passer autour
      for (let i = 0; i < 4; i++) { ajouterMur(...tour[i], ...tour[(i + 1) % 4]); obstacles.push(murs[murs.length - 1]); }
      const m = new THREE.Matrix4().makeRotationY(cap).setPosition(c.x, 0.03, c.z);
      images.push(...modele.images.map(g => g.applyMatrix4(m))); volumes.push(...modele.volumes.map(g => g.applyMatrix4(m)));
      poses.push({ x: c.x, z: c.z, cap });
      return true;
    }
    return false;
  }
  const images = [], volumes = [], voulu = [
    [stand(['joker', 'galetty']), { ecart: 14, versRoute: true }],
    [sucette('famille'), { ecart: 12 }], [seule('crocoo'), { ecart: 10, versRoute: true }], [panneau(), { ecart: 16, dMin: 22 }],
    [stand(['crousty', 'delice']), { ecart: 24, versRoute: true, dMin: 35 }],
    [sucette('teaser'), { ecart: 18 }], [seule('delice'), { ecart: 16, versRoute: true, dMin: 25 }], [sucette('famille'), { ecart: 24, dMin: 40 }],
    [panneau(), { ecart: 26, dMin: 55 }], [seule('crousty'), { ecart: 18, versRoute: true, dMin: 45 }], [sucette('teaser'), { ecart: 26, dMin: 60 }],
    [seule('joker'), { ecart: 18, versRoute: true, dMin: 60 }], [sucette('famille'), { ecart: 28, dMin: 75 }], [seule('galetty'), { ecart: 18, versRoute: true, dMin: 70 }],
  ];
  const places = voulu.map(([m, o]) => placer(m, o)), nb = places.filter(Boolean).length;
  if (nb) {
    const imprime = new THREE.Mesh(mergeGeometries(images), new THREE.MeshStandardMaterial({ map: carte, alphaTest: 0.5, roughness: 0.7,
      emissive: 0xffffff, emissiveMap: carte, emissiveIntensity: 0.35 })); // lisible à la tombée du jour
    const corps = new THREE.Mesh(mergeGeometries(volumes), matiereColoree(0.12));
    corps.castShadow = true; corps.receiveShadow = true;
    scene.add(imprime, corps);
  }
  console.log(`[GMC] campagne : ${nb} éléments posés sur ${voulu.length}`);
  return { poses, places };
}
