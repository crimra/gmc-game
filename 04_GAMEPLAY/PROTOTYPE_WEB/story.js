// GAME GMC, image de score au format story (T48) : 1080 x 1920, à publier sur Instagram, Facebook ou TikTok.
// La photo de fond est prise dans la partie : la mascotte et Tonton, face à la caméra, là où il a été attrapé.
import * as THREE from 'three';
import { POLICE } from './icones.js';

// T51 : hashtag et compte GMC du réseau choisi, écrits sur l'image et copiés avec le lien au moment du partage.
export const HASHTAG = '#SauvonsLe25';
export const COMPTES = { // liens donnés par le responsable le 2026-12-23
  Instagram: '@grands_moulins_du_congo_gmc', // instagram.com/grands_moulins_du_congo_gmc
  Facebook: '@grandsmoulinsducongo',         // facebook.com/grandsmoulinsducongo
  TikTok: '@gmc_biscuits',                   // tiktok.com/@gmc_biscuits
};

const L = 1080, H = 1920;
// Les applications recouvrent environ 250 px en haut et 340 px en bas d'une story : rien d'important à ces endroits.
const HAUT = 250, BAS = H - 340;

const croise = (a, b, s) => {
  const c = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
  return (c(a.x, a.z, b.x, b.z, s.ax, s.az) > 0) !== (c(a.x, a.z, b.x, b.z, s.bx, s.bz) > 0)
    && (c(s.ax, s.az, s.bx, s.bz, a.x, a.z) > 0) !== (c(s.ax, s.az, s.bx, s.bz, b.x, b.z) > 0);
};

export function photographier({ renderer, scene, joueur, tonton, murs, gens = [], voitures = [], cacher = [] }) {
  const p = joueur.position.clone(), cam = new THREE.PerspectiveCamera(42, L / H, 0.1, 1000);
  const RECUL = 7.4, proches = murs.filter(s => Math.hypot((s.ax + s.bx) / 2 - p.x, (s.az + s.bz) / 2 - p.z) < 40);
  // direction la plus dégagée : pas de mur entre la caméra et eux, et de l'espace derrière
  let mieux = -1, dir = 0;
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, d = { x: Math.sin(a), z: Math.cos(a) }, au = r => ({ x: p.x + d.x * r, z: p.z + d.z * r });
    const libre = r => !proches.some(s => croise(p, au(r), s));
    const note = (libre(RECUL + 0.6) ? 10 : 0) + [-4, -9, -16, -28].filter(libre).length;
    if (note > mieux) { mieux = note; dir = a; }
  }
  const av = new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)), cote = new THREE.Vector3(av.z, 0, -av.x);
  const garde = [[joueur, joueur.position.clone(), joueur.rotation.y], [tonton, tonton.position.clone(), tonton.rotation.y]];
  joueur.position.copy(p).addScaledVector(cote, -0.55).addScaledVector(av, 1.0); joueur.rotation.y = dir + Math.PI + 0.12;
  tonton.position.copy(p).addScaledVector(cote, 0.62); tonton.position.y = 0; tonton.rotation.y = dir - 0.15;
  const pres = o => Math.hypot(o.position.x - p.x, o.position.z - p.z);
  const caches = [...cacher, ...gens.map(g => g.pivot).filter(o => pres(o) < 7), ...voitures.map(v => v.pivot).filter(o => pres(o) < 9)].filter(o => o.visible);
  for (const o of caches) o.visible = false;
  cam.position.copy(p).addScaledVector(av, RECUL).setY(1.0);
  cam.lookAt(p.x, 0.62, p.z);
  const taille = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio();
  const c = document.createElement('canvas'), lumiere = renderer.toneMappingExposure; c.width = L; c.height = H;
  try {
    renderer.toneMappingExposure = lumiere * 1.35; // visages lisibles au crépuscule
    renderer.setPixelRatio(1); renderer.setSize(L, H, false);
    renderer.render(scene, cam);
    c.getContext('2d').drawImage(renderer.domElement, 0, 0, L, H); // tout de suite : l'image du jeu n'est pas conservée après
  } finally {
    renderer.toneMappingExposure = lumiere;
    renderer.setPixelRatio(ratio); renderer.setSize(taille.x, taille.y);
    for (const o of caches) o.visible = true;
    for (const [o, pos, rot] of garde) { o.position.copy(pos); o.rotation.y = rot; }
  }
  return c;
}

const charger = async url => { const i = new Image(); i.src = url; await i.decode(); return i; };
function texte(g, t, x, y, taille, couleur = '#ffffff', max = 940) {
  g.font = `${taille}px ${POLICE}`;
  const l = g.measureText(t).width; if (l > max) { taille = Math.floor(taille * max / l); g.font = `${taille}px ${POLICE}`; }
  g.lineJoin = 'round'; g.strokeStyle = '#2a1c10'; g.lineWidth = Math.max(8, taille * 0.17);
  g.strokeText(t, x, y + taille * 0.05); g.strokeText(t, x, y); g.fillStyle = couleur; g.fillText(t, x, y);
}
function cadre(g, x, y, l, h, haut, bas) {
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + 14, l, h);
  g.fillStyle = '#2a1c10'; g.fillRect(x, y, l, h);
  const d = g.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, haut); d.addColorStop(1, bas);
  g.fillStyle = d; g.fillRect(x + 9, y + 9, l - 18, h - 18);
}

// infos : { reseau, titre, score, detail: [[nom, points]], date, paquets: [url], record }
export async function creerStory(photo, infos) {
  const c = document.createElement('canvas'); c.width = L; c.height = H;
  const g = c.getContext('2d'), m = L / 2;
  if (photo) g.drawImage(photo, 0, 0); else { g.fillStyle = '#1b2754'; g.fillRect(0, 0, L, H); }
  const voile = (y0, y1, a0, a1) => { const d = g.createLinearGradient(0, y0, 0, y1); d.addColorStop(0, `rgba(20,12,6,${a0})`); d.addColorStop(1, `rgba(20,12,6,${a1})`); g.fillStyle = d; g.fillRect(0, Math.min(y0, y1), L, Math.abs(y1 - y0)); };
  voile(0, 620, 0.6, 0); voile(1050, H, 0, 0.8);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  cadre(g, 190, HAUT, 700, 104, '#3fae55', '#1E7332');
  texte(g, 'RETROUVE LE 25', m, HAUT + 54, 62);
  texte(g, infos.titre, m, HAUT + 182, 92, '#FBB717');

  const y = 1050; // plaque du score, sous les personnages
  cadre(g, 110, y, 860, 236, '#ffffff', '#f4e0b0');
  texte(g, String(infos.score), m, y + 98, 164, '#FBB717', 780);
  texte(g, infos.record ? 'POINTS, NOUVEAU RECORD !' : 'POINTS', m, y + 196, 44, '#ffffff', 780);
  infos.detail.forEach(([nom, points], i) => { // d'où viennent les points
    const l = 276, x = 110 + i * (l + 16);
    cadre(g, x, y + 256, l, 118, '#3fae55', '#1E7332');
    texte(g, nom, x + l / 2, y + 292, 32, '#ffffff', l - 34);
    texte(g, points, x + l / 2, y + 340, 46, '#FBB717', l - 34);
  });
  const imgs = (await Promise.all(infos.paquets.map(u => charger(u).catch(() => null)))).filter(Boolean);
  const large = Math.min(290, 900 / Math.max(1, imgs.length));
  imgs.forEach((im, i) => {
    const e = Math.min((large - 20) / im.width, 112 / im.height), x = m + (i - (imgs.length - 1) / 2) * large;
    g.save(); g.translate(x, y + 452); g.rotate((i % 2 ? 1 : -1) * 0.05);
    g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 8;
    g.drawImage(im, -im.width * e / 2, -im.height * e / 2, im.width * e, im.height * e); g.restore();
  });
  texte(g, `${infos.date}  ·  ${HASHTAG}`, m, BAS - 2, 42, '#FBB717', 900);
  texte(g, COMPTES[infos.reseau], m, BAS + 46, 34, '#ffffff', 900);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
  if (!blob) throw new Error('image de score non créée');
  return new File([blob], `GMC_retrouve_le_25_${infos.score}.jpg`, { type: 'image/jpeg' });
}

// Le site ne peut pas ouvrir Instagram, Facebook ou TikTok lui-même : il donne l'image au menu de partage du téléphone.
export const partageDirect = f => !!(f && navigator.canShare && navigator.canShare({ files: [f] }));
export async function partagerStory(f, reseau, lien) { // 'partage' | 'annule' | 'impossible'
  if (!partageDirect(f)) return 'impossible';
  try { navigator.clipboard?.writeText(`${HASHTAG} ${COMPTES[reseau]} ${lien}`).catch(() => {}); } catch { /* copie du lien facultative */ }
  try { await navigator.share({ files: [f] }); return 'partage'; }
  catch (e) { return e.name === 'AbortError' ? 'annule' : 'impossible'; }
}
