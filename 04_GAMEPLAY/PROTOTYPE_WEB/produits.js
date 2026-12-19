// GAME GMC, produits GMC : photos officielles fournies par le responsable (2026-12-19), biscuits hors paquet et paquets.
// Biscuits : objets à ramasser dans le quartier. Paquets : interface (menu, ramassage, fin de jour).
import * as THREE from 'three';

const DOSSIER = 'assets/produits/';
// Joker n'a pas de photo hors paquet : on montre son paquet.
export const GAMMES = {
  TURBO:   { biscuit: 'biscuits/turbo.png',   paquets: ['turbo_orange', 'turbo_vanille'] },
  CROCOO:  { biscuit: 'biscuits/crocoo.png',  paquets: ['crocoo'] },
  CROUSTY: { biscuit: 'biscuits/crousty.png', paquets: ['crousty'] },
  JOKER:   { biscuit: 'paquets/joker_chocolat.png', paquets: ['joker_chocolat', 'joker_vanille', 'joker_ananas'], paquet: true },
  GOOOL:   { biscuit: 'biscuits/goool.png',   paquets: ['goool_chocolat', 'goool_vanille'] },
  'DÉLICE':{ biscuit: 'biscuits/delice.png',  paquets: ['delice'] },
  GALETTY: { biscuit: 'biscuits/galetty.png', paquets: ['galetty'], fondBlanc: true },
};
export const urlPaquet = nom => `${DOSSIER}paquets/${nom}.png`;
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

const cache = new Map();
export function textureBiscuit(gamme) {
  if (cache.has(gamme)) return cache.get(gamme);
  const info = GAMMES[gamme];
  const promesse = new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => {
      const source = info.fondBlanc ? detourerBlanc(img) : img;
      const t = info.fondBlanc ? new THREE.CanvasTexture(source) : new THREE.Texture(source);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
      t.userData.ratio = img.width / img.height;
      ok(t);
    };
    img.onerror = () => ko(new Error('photo introuvable : ' + urlBiscuit(gamme)));
    img.src = urlBiscuit(gamme);
  });
  cache.set(gamme, promesse);
  return promesse;
}
export function prechargerBiscuits(gammes) { return Promise.all(gammes.map(textureBiscuit)); }
