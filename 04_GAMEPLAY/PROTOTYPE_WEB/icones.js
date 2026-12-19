// GAME GMC, icônes Phosphor (version pleine, licence MIT, assets/icones/LICENSE.txt) et police Lilita One (OFL).
// Remplacent tous les emojis : HTML (svg en ligne) et canvas (images prêtes, une par couleur).

const NOMS = ['bread', 'fork-knife', 'bed', 'bank', 'police-car', 'graduation-cap', 'envelope-simple', 'flag-banner',
  'buildings', 'shopping-bag', 'map-pin', 'cookie', 'timer', 'star', 'question', 'share-network', 'whatsapp-logo',
  'map-trifold', 'x', 'play', 'lock', 'trophy', 'navigation-arrow', 'lightning', 'person-simple-run'];
const SVG = {};
const IMAGES = new Map();

export const POLICE = '"Lilita One", "Arial Black", sans-serif';

export async function chargerIcones() {
  await Promise.all(NOMS.map(async n => {
    const r = await fetch(`assets/icones/${n}.svg`);
    if (!r.ok) throw new Error(`icône introuvable : ${n}`);
    SVG[n] = await r.text();
  }));
  try { await document.fonts.load(`64px ${POLICE}`); } catch { /* police de secours */ }
}

// Icône en ligne pour le HTML : prend la couleur du texte (currentColor).
export function ico(nom, classe = '') {
  return `<span class="ico ${classe}" aria-hidden="true">${SVG[nom] || ''}</span>`;
}

// Image décodée pour dessiner sur un canvas, dans la couleur voulue.
export async function preparerImage(nom, couleur = '#ffffff') {
  const cle = nom + couleur;
  if (IMAGES.has(cle)) return IMAGES.get(cle);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG[nom].replace('currentColor', couleur));
  await img.decode();
  IMAGES.set(cle, img);
  return img;
}
export function imageIcone(nom, couleur = '#ffffff') { return IMAGES.get(nom + couleur) || null; }
