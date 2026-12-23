// GAME GMC, produits GMC : photos officielles fournies par le responsable (2026-12-19), biscuits hors paquet et paquets.
// T43 : les paquets sont les objets à ramasser (sachet en relief) ; le biscuit sort du paquet au ramassage.
import * as THREE from 'three';

const DOSSIER = 'assets/leger/produits/';
// Joker n'a pas de photo hors paquet : on montre son paquet.
export const GAMMES = {
  TURBO:   { biscuit: 'biscuits/turbo.webp',   paquets: ['turbo_orange', 'turbo_vanille'] },
  CROCOO:  { biscuit: 'biscuits/crocoo.webp',  paquets: ['crocoo'] },
  CROUSTY: { biscuit: 'biscuits/crousty.webp', paquets: ['crousty'] },
  JOKER:   { biscuit: 'paquets/joker_chocolat.webp', paquets: ['joker_chocolat', 'joker_vanille', 'joker_ananas'], paquet: true },
  GOOOL:   { biscuit: 'biscuits/goool.webp',   paquets: ['goool_chocolat', 'goool_vanille'] },
  'DÉLICE':{ biscuit: 'biscuits/delice.webp',  paquets: ['delice'] },
  GALETTY: { biscuit: 'biscuits/galetty.webp', paquets: ['galetty'], fondBlanc: true },
};
export const urlPaquet = nom => `${DOSSIER}paquets/${nom}.webp`;
export const urlBiscuit = g => DOSSIER + GAMMES[g].biscuit;

// La photo Galetty a un fond blanc : on le rend transparent (remplissage depuis les bords).
function detourerBlanc(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, W = c.width, H = c.height;
  const blanc = i => p[i] > 228 && p[i + 1] > 228 && p[i + 2] > 228;
  const vu = new Uint8Array(W * H), pile = [];
  for (let x = 0; x < W; x++) pile.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) pile.push(y * W, y * W + W - 1);
  while (pile.length) {
    const k = pile.pop();
    if (vu[k] || !blanc(k * 4)) continue;
    vu[k] = 1; p[k * 4 + 3] = 0;
    const x = k % W;
    if (x > 0) pile.push(k - 1); if (x < W - 1) pile.push(k + 1);
    if (k >= W) pile.push(k - W); if (k < W * (H - 1)) pile.push(k + W);
  }
  g.putImageData(d, 0, 0);
  return c;
}

// ---------- Paquet en relief ----------
// La photo est plaquée sur une grille bombée : l'épaisseur vient de la distance au bord de la silhouette (ARTISTIC).
const LARGEUR_PAQUET = 2.6, EPAISSEUR = 0.26, GRILLE_X = 40, GRILLE_Y = 20; // mètres, mètres, mailles
function relief(img) {
  const W = GRILLE_X + 1, H = GRILLE_Y + 1;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H).data, bord = [];
  const plein = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 128;
  for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) if (!plein(x, y)) bord.push([x, y]);
  const h = LARGEUR_PAQUET * img.height / img.width, mx = LARGEUR_PAQUET / GRILLE_X, my = h / GRILLE_Y;
  const geo = new THREE.PlaneGeometry(LARGEUR_PAQUET, h, GRILLE_X, GRILLE_Y), pos = geo.attributes.position;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let d = 0;
    if (plein(x, y)) { d = Infinity; for (const [bx, by] of bord) d = Math.min(d, Math.hypot((bx - x) * mx, (by - y) * my)); }
    const k = Math.min(1, d / (h * 0.42));
    pos.setZ(y * W + x, EPAISSEUR * Math.sqrt(1 - (1 - k) ** 2));
  }
  geo.computeVertexNormals();
  return geo;
}
const cache = new Map();
export function modelePaquet(nom) { // { geometrie, matiere } partagés entre tous les paquets identiques
  if (!cache.has(nom)) cache.set(nom, new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => {
      const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
      ok({ nom, geometrie: relief(img), matiere: new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide,
        roughness: 0.35, metalness: 0.05, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.7 }) });
    };
    img.onerror = () => { cache.delete(nom); ko(new Error('photo introuvable : ' + urlPaquet(nom))); };
    img.src = urlPaquet(nom);
  }));
  return cache.get(nom);
}
// Paquets d'une famille, avec leur gamme : [{ gamme, nom }]
export const paquetsDeGammes = gammes => gammes.flatMap(gamme => GAMMES[gamme].paquets.map(nom => ({ gamme, nom })));

// Biscuit seul pour l'interface (fond blanc retiré si besoin) ; null si la photo hors paquet manque (Joker).
const vues = new Map();
export function vueBiscuit(gamme) {
  const info = GAMMES[gamme];
  if (info.paquet) return Promise.resolve(null);
  if (!info.fondBlanc) return Promise.resolve(urlBiscuit(gamme));
  if (!vues.has(gamme)) vues.set(gamme, new Promise(ok => {
    const img = new Image();
    img.onload = () => ok(detourerBlanc(img).toDataURL());
    img.onerror = () => ok(null);
    img.src = urlBiscuit(gamme);
  }));
  return vues.get(gamme);
}
