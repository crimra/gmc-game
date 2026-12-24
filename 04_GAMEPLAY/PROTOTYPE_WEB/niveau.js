// GAME GMC, « Retrouve le 25 » : histoire en 3 missions (le champ `jour` est le numéro de mission, sans lien avec une date), objets, compte à rebours, score, sauvegarde et partage.
// T31 (boucle de jeu), T37 (histoire simplifiée validée le 2026-12-19, style de l'interface).
// Conception : 04_GAMEPLAY/CONCEPT/RETROUVE_LE_25_GAMEPLAY.md. Textes = brouillons à valider par GMC. Jamais de tiret long.

import { compter } from './suivi.js';
import * as THREE from 'three';
import { ico, POLICE } from './icones.js';
import { maintenant, reglerHeure } from './heure.js';
import { creerStory, partagerStory, partageDirect, COMPTES } from './story.js';
import { GAMMES, urlPaquet, urlBiscuit, modelePaquet, paquetsDeGammes, vueBiscuit } from './produits.js';

// ---------- Histoire et configuration ----------
// Une mission s'ouvre chaque jour à minuit, heure de Pointe-Noire (UTC+1), puis reste ouverte (T56).
// PREMIER_JOUR : date de la mission 1, donnée par le responsable le 2026-12-23. La mission 1 est toujours ouverte (tests des collaborateurs).
const FLASH = { qui: 'Flash info', classe: 'alerte' };
const MASCOTTE = { qui: 'Mascotte GMC', classe: '' };
const TONTON = { qui: 'Tonton', classe: 'tonton' };
const VOISINE = { qui: 'Une voisine', classe: '' };
const dit = (o, texte) => ({ ...o, texte });

// T40 (2026-12-19) : chaque jour, on doit rattraper Tonton en moins de 5 minutes. Le temps fait le score.
// Les biscuits ramassés en chemin donnent un coup de vitesse. Tonton court un peu plus vite chaque jour.
const PREMIER_JOUR = '2026-12-24';
// Progression (T64) : mission après mission, un biscuit de plus à manger (`quota`), Tonton plus vif, et 3 à 4 échappées (`ruses`).
export const NIVEAUX = [
  {
    jour: 1, titre: "L'alerte", famille: 'Gaufrettes', gammes: ['TURBO', 'CROCOO', 'CROUSTY'],
    fragment: '2', graine: 251, tempsLimite: 300, vitesseTonton: 7.0, ruses: 3, quota: 2,
    intro: [
      dit(FLASH, 'Alerte ! Le 25 décembre a mystérieusement disparu des calendriers. Après le 24, c\'est directement le 26 !'),
      dit(VOISINE, 'C\'est Tonton ! Je l\'ai vu partir en courant avec la page du 25 !'),
      dit(MASCOTTE, 'Il court plus vite que moi ! Il me faut des gaufrettes GMC pour prendre de la vitesse et le rattraper.'),
    ],
    fin: [
      dit(TONTON, 'Lâche-moi ! Tiens, prends ce bout de papier et laisse-moi tranquille !'),
      dit(MASCOTTE, 'Le « 2 » ! Mais il s\'est encore échappé avec le reste… À bientôt, Tonton !'),
    ],
  },
  {
    jour: 2, titre: 'Recherché', famille: 'Biscuits sandwich', gammes: ['JOKER', 'GOOOL'],
    fragment: '5', graine: 252, tempsLimite: 300, vitesseTonton: 7.4, ruses: 3, quota: 3,
    intro: [
      dit(FLASH, 'Tonton est recherché ! On l\'a vu courir dans Lumumba, la page du 25 dans la poche.'),
      dit(MASCOTTE, 'Il est encore plus rapide… Vite, des biscuits pour prendre de l\'élan !'),
    ],
    fin: [
      dit(TONTON, 'Ah ! Mes poches sont trouées ou quoi ?!'),
      dit(MASCOTTE, 'Un morceau est tombé : le « 5 » ! Encore une mission et le 25 est sauvé.'),
    ],
  },
  {
    jour: 3, titre: 'Le coupable', famille: 'Biscuits secs', gammes: ['DÉLICE', 'GALETTY'],
    fragment: '25', graine: 253, tempsLimite: 300, vitesseTonton: 7.7, ruses: 4, quota: 4, partage: true,
    intro: [
      dit(MASCOTTE, 'Le voilà ! Tonton, avec la page du 25 décembre !'),
      dit(TONTON, 'Chaque année, chaussures, tenues, cadeaux… Vous voulez me ruiner ou quoi ?!'),
      dit(MASCOTTE, 'Je le rattrape, et je garde un biscuit pour lui. Il faut lui parler avec le cœur.'),
    ],
    fin: [
      { ...dit(MASCOTTE, 'Tonton… Noël, c\'est aussi le bonheur qu\'on partage. Tiens, goûte.'), img: 'biscuit' },
      dit(TONTON, '… Hmm. C\'est bon, ça. Bon. D\'accord, je remets le 25 à sa place.'),
      dit(FLASH, 'Dernière minute : le 25 décembre est de retour dans tous les calendriers !'),
      dit(TONTON, 'Mais celui qui me demande un iPhone, je supprime aussi le 1er janvier !'),
    ],
  },
];
const POINTS = { biscuit: 50, attrape: 1000, faussePiste: -100, parSeconde: 5 };
const NB_BISCUITS = 14, NB_FAUSSES_PISTES = 0;
const RAYON_ZONE = 90, DIST_MIN_DEPART = 16, ECART_OBJETS = 16; // mètres (ARTISTIC)
const RAYON_FUITE = 150, DEPART_TONTON = 50; // Tonton peut fuir plus loin que la zone des biscuits ; il part à environ 50 m
const DIST_RAMASSER = 1.2, DIST_FOUILLER = 2.0, DIST_TONTON = 1.8;
const TONTON_MARCHE = 2.0, TONTON_ALERTE = 16; // la mascotte court à 8 m/s (14,4 avec un biscuit), marche à 4,5 m/s
// T45 : la fuite de Tonton est irrégulière. Il enchaîne des humeurs tirées au hasard : [durée min, durée max, vitesse min, vitesse max]
// (vitesse en proportion de vitesseTonton). Plus la partie dure, plus il fatigue : on finit toujours par pouvoir l'attraper.
const HUMEURS = { sprint: [4, 8, 0.92, 1.12], souffle: [2.2, 3.6, 0.5, 0.65], trebuche: [1, 1.4, 0.15, 0.25] };
const CHANCE_TREBUCHER = 0.3;
const FATIGUE = { debut: 60, fin: 180, perte: 0.22 }; // secondes, secondes, part de vitesse perdue
const entre = (a, b) => a + Math.random() * (b - a);
const SURPRISE = { duree: 3, vitesse: 12 }; // première rencontre : Tonton détale, on ne l'attrape pas du premier coup
// Ensuite, quand on le serre de près, il redémarre d'un coup. Nombre limité par jour (`ruses`), moment et durée au hasard.
const RUSE = { distance: 6.5, duree: [2, 3.2], vitesse: 19, repit: [1.5, 3] };
const CRIS = ['Tonton accélère d\'un coup !', 'Tonton t\'a filé entre les doigts !', 'Tonton : « Pas aujourd\'hui ! »', 'Tonton repart de plus belle !'];
const BISCUIT_RETOUR = 25; // secondes : un biscuit ramassé revient (vitesse seulement, plus de points), une fois le quota de la mission atteint
const BOOST = { facteur: 1.8, duree: 9, max: 18 }; // chaque biscuit : +80 % de vitesse pendant 9 s (cumulable en durée, 18 s au plus)
// T63 : sans biscuit, Tonton est toujours un peu plus rapide que la mascotte (8 m/s) et se dégage si on le touche.
// Pour l'attraper il faut avoir mangé `quota` biscuits différents (par mission) et avoir un coup de vitesse en cours.
const SANS_BISCUIT = { vitesse: 8.6, esquive: 13, duree: 1.6 };
const CLE_SAUVEGARDE = 'gmc25_lumumba';

const FAUSSES_PISTES = [
  'Un carton de guirlandes rangées bien trop tôt… mais pas de 25. Fausse piste !',
  'Une chaussette orpheline. Elle cherche sa sœur, pas Noël. Fausse piste !',
  'Une télé qui répète « Après le 24, c\'est le 26 ». Ne l\'écoute pas. Fausse piste !',
  'Une liste de cadeaux de 3 mètres de long. On comprend Tonton… Fausse piste !',
];

// ---------- Outils ----------
function aleatoire(graine) { // mulberry32 : placements identiques pour tous les joueurs d'un même niveau
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function seCroisent(ax, az, bx, bz, cx, cz, dx, dz) {
  const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  const d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx);
  const d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  return (d1 > 0) !== (d2 > 0) && (d3 > 0) !== (d4 > 0);
}
function lireSauvegarde() {
  try { return JSON.parse(localStorage.getItem(CLE_SAUVEGARDE)) || { niveaux: {} }; }
  catch { return { niveaux: {} }; }
}
function ecrireSauvegarde(s) { try { localStorage.setItem(CLE_SAUVEGARDE, JSON.stringify(s)); } catch { /* navigation privée */ } }
const totalCumule = s => Object.values(s.niveaux).reduce((t, n) => t + (n.meilleur || 0), 0);

// ---------- Zone praticable : remplissage depuis le départ, les murs bloquent ----------
export function zonePraticable(murs, depart, rayon = RAYON_ZONE) {
  const PAS = 2, N = Math.ceil(rayon / PAS);
  const grille = new Map(), C = 8;
  for (const s of murs) {
    const i0 = Math.floor(Math.min(s.ax, s.bx) / C), i1 = Math.floor(Math.max(s.ax, s.bx) / C);
    const j0 = Math.floor(Math.min(s.az, s.bz) / C), j1 = Math.floor(Math.max(s.az, s.bz) / C);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = i + ',' + j; if (!grille.has(k)) grille.set(k, []); grille.get(k).push(s);
    }
  }
  const proches = (x, z) => {
    const i = Math.floor(x / C), j = Math.floor(z / C), r = new Set();
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (const s of grille.get((i + di) + ',' + (j + dj)) || []) r.add(s);
    return r;
  };
  const distMur = (x, z) => {
    let d = Infinity;
    for (const s of proches(x, z)) {
      const sx = s.bx - s.ax, sz = s.bz - s.az, l2 = sx * sx + sz * sz;
      const u = l2 ? Math.max(0, Math.min(1, ((x - s.ax) * sx + (z - s.az) * sz) / l2)) : 0;
      d = Math.min(d, Math.hypot(x - s.ax - u * sx, z - s.az - u * sz));
    }
    return d;
  };
  const vus = new Map(), file = [[0, 0]];
  vus.set('0,0', distMur(depart.x, depart.z));
  while (file.length) {
    const [i, j] = file.shift();
    const x = depart.x + i * PAS, z = depart.z + j * PAS;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj, k = ni + ',' + nj;
      if (vus.has(k) || Math.hypot(ni, nj) > N) continue;
      const nx = depart.x + ni * PAS, nz = depart.z + nj * PAS;
      let bloque = false;
      for (const s of proches((x + nx) / 2, (z + nz) / 2)) if (seCroisent(x, z, nx, nz, s.ax, s.az, s.bx, s.bz)) { bloque = true; break; }
      if (bloque) continue;
      const d = distMur(nx, nz);
      if (d < 0.6) continue;
      vus.set(k, d);
      file.push([ni, nj]);
    }
  }
  const cases = [];
  for (const [k, d] of vus) {
    const [i, j] = k.split(',').map(Number);
    cases.push({ i, j, x: depart.x + i * PAS, z: depart.z + j * PAS, dMur: d });
  }
  const index = new Map(cases.map(c => [c.i + ',' + c.j, c]));
  for (const c of cases) c.voisins = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => index.get((c.i + a) + ',' + (c.j + b))).filter(Boolean);
  // diagonales pour la course de Tonton, seulement si les deux cases de côté sont libres (pas de coin de mur coupé)
  const aCase = (i, j) => index.get(i + ',' + j);
  for (const c of cases) c.voisins8 = c.voisins.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]
    .map(([a, b]) => aCase(c.i + a, c.j) && aCase(c.i, c.j + b) && aCase(c.i + a, c.j + b)).filter(Boolean));
  return cases;
}
function choisirPositions(cases, depart, nombre, alea) {
  const candidats = cases.filter(c => c.dMur >= 1.5 && Math.hypot(c.x - depart.x, c.z - depart.z) <= RAYON_ZONE && Math.hypot(c.x - depart.x, c.z - depart.z) >= DIST_MIN_DEPART);
  const pris = [];
  for (let essai = 0; essai < 4000 && pris.length < nombre; essai++) {
    const c = candidats[Math.floor(alea() * candidats.length)];
    if (c && pris.every(p => Math.hypot(p.x - c.x, p.z - c.z) >= ECART_OBJETS)) pris.push(c);
  }
  return pris;
}

// ---------- Objets 3D (provisoires : remplacés par les modèles des bibliothèques libres dès qu'ils sont fournis) ----------
function faisceau(couleur) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 14, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.35, depthWrite: false }));
  m.position.y = 7;
  return m;
}
function texture(l, h, dessin) {
  const c = document.createElement('canvas'); c.width = l; c.height = h;
  dessin(c.getContext('2d'), l, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function texteSprite(texte) {
  const t = texture(128, 128, (g) => {
    g.fillStyle = '#2a1c10'; g.fillRect(8, 8, 112, 112);
    g.fillStyle = '#1e7332'; g.fillRect(16, 16, 96, 96);
    g.fillStyle = '#fbb717'; g.font = `88px ${POLICE}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(texte, 64, 70);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(0.7, 0.7, 1);
  return s;
}
// Biscuit à ramasser : la vraie photo du produit (fournie par GMC), toujours face à la caméra, qui flotte.
function creerPaquet(modele) { // T43 : sachet GMC en relief, toujours tourné vers la caméra avec un léger balancement
  const g = new THREE.Group();
  const sachet = new THREE.Mesh(modele.geometrie, modele.matiere);
  sachet.castShadow = true;
  let cap = 0, taille = 1;
  sachet.onBeforeRender = (r, s, camera) => {
    if (!camera.isPerspectiveCamera) return;
    const dx = camera.position.x - g.position.x, dz = camera.position.z - g.position.z;
    cap = Math.atan2(dx, dz);
    taille = Math.min(1.7, Math.max(1, Math.hypot(dx, dz) / 14)); // plus grand de loin : la marque reste lisible
  };
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.05, 32),
    new THREE.MeshBasicMaterial({ color: 0xfbb717, transparent: true, opacity: 0.55, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.05;
  g.add(sachet, halo, faisceau(0xfbb717));
  const phase = Math.random() * 6;
  g.userData.anime = (t) => {
    sachet.scale.setScalar(taille);
    sachet.position.y = 0.5 + 0.95 * taille + Math.sin(t * 2.2 + phase) * 0.12;
    sachet.rotation.set(-0.3, cap + Math.sin(t * 1.6 + phase) * 0.5, Math.sin(t * 1.3 + phase) * 0.1, 'YXZ');
    halo.scale.setScalar(1 + Math.sin(t * 3 + phase) * 0.12);
  };
  return g;
}
function creerCaisse() {
  const g = new THREE.Group();
  const caisse = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: 0xc8a46a, roughness: 0.9 }));
  caisse.position.y = 0.3;
  const point = texteSprite('?');
  point.position.y = 1.4;
  g.add(caisse, point, faisceau(0x1e7332));
  g.userData.point = point;
  g.userData.anime = (t) => { point.position.y = 1.4 + Math.sin(t * 3) * 0.08; };
  return g;
}
function creerTonton(modele) { // Tonton à rattraper (modèle généré à venir ; passant habillé en boubou sinon)
  const g = new THREE.Group();
  if (modele) g.add(modele);
  else {
    const boubou = new THREE.MeshStandardMaterial({ color: 0x7a4a24, roughness: 0.8 });
    const peau = new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: 0.7 });
    const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 1.3, 12), boubou); corps.position.y = 0.95;
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), peau); tete.position.y = 1.8;
    const chapeau = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.18, 12), new THREE.MeshStandardMaterial({ color: 0x1e3d24 })); chapeau.position.y = 2.0;
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.45), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfbb717, emissiveIntensity: 0.4, side: THREE.DoubleSide }));
    page.position.set(0.3, 1.2, 0.3); page.rotation.y = 0.6;
    g.add(corps, tete, chapeau, page);
  }
  const nom = texteSprite('!'); nom.position.y = 2.6; g.add(nom);
  const rayon = faisceau(0xf08a24); g.add(rayon); // visible de loin
  g.userData.reperes = [nom, rayon]; // cachés sur la photo de fin
  g.userData.signal = facile => { // vert et plus large quand il ralentit : c'est le moment de foncer
    rayon.material.color.setHex(facile ? 0x3ddc5a : 0xf08a24); rayon.material.opacity = facile ? 0.7 : 0.35;
    rayon.scale.set(facile ? 3 : 1, 1, facile ? 3 : 1);
  };
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- Interface ----------
const $ = id => document.getElementById(id);
function toast(texte, duree = 2600, image = null) {
  const t = $('toast');
  t.textContent = texte;
  if (image) t.insertAdjacentHTML('afterbegin', `<img class="vignette" src="${image}" alt="">`);
  t.classList.add('visible');
  clearTimeout(toast.minuteur);
  toast.minuteur = setTimeout(() => t.classList.remove('visible'), duree);
}
// Ouverture du paquet dans un coin de l'écran (0,9 s) : le jeu ne s'arrête pas, le coup de vitesse est déjà parti.
async function ouvrirPaquet(b) {
  const el = $('ouverture'), jeton = ouvrirPaquet.jeton = (ouvrirPaquet.jeton || 0) + 1;
  const biscuit = await vueBiscuit(b.gamme);
  if (jeton !== ouvrirPaquet.jeton) return; // un autre paquet a été ramassé entre-temps
  const u = urlPaquet(b.nom);
  el.innerHTML = `<div class="sachet"><img class="gauche" src="${u}" alt=""><img class="droite" src="${u}" alt="">
    ${biscuit ? `<img class="contenu" src="${biscuit}" alt="">` : `<span class="contenu eclair">${ico('lightning')}</span>`}</div>
    <div class="gain contour">${b.gamme} : vitesse +${Math.round((BOOST.facteur - 1) * 100)} % !</div>`;
  el.classList.remove('cache');
  clearTimeout(ouvrirPaquet.fin);
  ouvrirPaquet.fin = setTimeout(() => el.classList.add('cache'), 1300);
}
const imagePaquet = nom => `<img class="ico-paquet" src="${urlPaquet(nom)}" alt="">`;
const urlBiscuitDe = urlBiscuit;
const paquetsDe = n => n.gammes.flatMap(g => GAMMES[g].paquets).map(urlPaquet);
const formatTemps = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const DEBUT = new Date(PREMIER_JOUR + 'T00:00:00+01:00').getTime();
const LOCAL = /^(localhost|127\.|192\.168\.|10\.|.*\.local$)/.test(location.hostname); // ?missions=toutes : essais sur ce Mac seulement
const TOUTES = LOCAL && new URLSearchParams(location.search).get('missions') === 'toutes';
// Date écrite pour le joueur : heure du serveur, à Pointe-Noire. Vide si le serveur n'a pas répondu, jamais celle du téléphone.
const dateDuJour = () => maintenant() === null ? '' : new Date(maintenant()).toLocaleDateString('fr-FR',
  { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Brazzaville' });
const ouverture = n => DEBUT + (n.jour - 1) * 86400e3;
const ouvert = n => n.jour === 1 || TOUTES || (maintenant() !== null && maintenant() >= ouverture(n)); // heure du serveur
function attente(n) { // « Ouvre dans 5 h 12 min »
  if (maintenant() === null) return 'Bientôt';
  const m = Math.max(1, Math.ceil((ouverture(n) - maintenant()) / 60e3)), h = Math.floor(m / 60), j = Math.floor(h / 24);
  return 'Ouvre dans ' + (j ? `${j} j ${h % 24} h` : h ? `${h} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`);
}

// Scène : une bulle après l'autre, le joueur touche pour avancer.
function jouerScene(lignes) {
  return new Promise(resolve => {
    let i = 0;
    const el = $('scene');
    const afficher = () => {
      const l = lignes[i];
      $('sceneOrateur').textContent = l.qui;
      $('sceneOrateur').className = 'orateur contour ' + (l.classe || '');
      $('sceneTexte').textContent = l.texte;
      $('sceneImage').innerHTML = l.img ? `<img src="${l.img}" alt="">` : '';
    };
    const suivant = () => {
      i++;
      if (i < lignes.length) return afficher();
      el.classList.add('cache'); el.onclick = null; window.removeEventListener('keydown', clavier);
      resolve();
    };
    const clavier = e => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); suivant(); } };
    el.classList.remove('cache'); el.onclick = suivant; window.addEventListener('keydown', clavier);
    afficher();
  });
}

// ---------- Jeu ----------
export function creerJeu({ scene, joueur, murs, replacer, modeles = {}, pnj = null, photo3D = null }) {
  const depart = joueur.position.clone();
  const cases = zonePraticable(murs, depart, RAYON_FUITE);
  console.log(`[GMC] zone praticable : ${cases.length} cases de 2 m autour du départ`);
  $('icoChrono').innerHTML = ico('timer');
  $('icoScore').innerHTML = ico('star');
  $('icoBoost').innerHTML = ico('lightning');
  $('boutonFouiller').innerHTML = `${ico('question')} Ouvrir`;

  let etat = null;   // partie en cours
  let enPause = true;

  function vider() {
    if (!etat) return;
    for (const o of [...etat.biscuits, ...etat.caisses]) scene.remove(o.objet);
    if (etat.cible) scene.remove(etat.cible.objet);
    etat = null;
  }

  async function demarrer(index) {
    if (!ouvert(NIVEAUX[index])) return;
    compter('mission', index + 1);
    vider();
    const n = NIVEAUX[index], alea = aleatoire(n.graine);
    const paquets = paquetsDeGammes(n.gammes);
    const modelesPaquets = await Promise.all(paquets.map(q => modelePaquet(q.nom).catch(e => { console.error('[GMC]', e); return null; })));
    for (const gamme of n.gammes) vueBiscuit(gamme).then(u => { if (u) new Image().src = u; }); // prêt avant le premier ramassage
    const nb = NB_BISCUITS + NB_FAUSSES_PISTES + 1;
    const places = choisirPositions(cases, depart, nb, alea);
    if (places.length < nb) console.warn('[GMC] pas assez de places libres', places.length);
    // Tonton prend la place la plus proche de DEPART_TONTON, les biscuits prennent les autres
    const ecart = c => Math.abs(Math.hypot(c.x - depart.x, c.z - depart.z) - DEPART_TONTON);
    places.sort((a, b) => ecart(a) - ecart(b));
    const [placeCible, ...reste] = places;
    const placesCaisses = reste.slice(0, NB_FAUSSES_PISTES), placesBiscuits = reste.slice(NB_FAUSSES_PISTES);
    const textes = [...FAUSSES_PISTES].sort(() => alea() - 0.5);
    const tonton = modeles.tonton ? modeles.tonton() : null;
    const objetCible = creerTonton(tonton?.objet);
    objetCible.position.set(placeCible.x, 0, placeCible.z); scene.add(objetCible);
    etat = {
      index, n, score: 0, temps: 0, fini: false, faussesPistes: 0, ramasses: 0, boost: 0,
      cible: { objet: objetCible, caseActuelle: placeCible, suivante: null, refus: -9, humeur: 'sprint', reste: entre(4, 8), allure: 1, ruses: n.ruses, repit: 0, elan: SURPRISE.vitesse, anim: tonton },
      biscuits: placesBiscuits.map((p, i) => {
        const k = i % paquets.length, { gamme, nom } = paquets[k];
        const objet = modelesPaquets[k] ? creerPaquet(modelesPaquets[k]) : creerCaisse();
        objet.position.set(p.x, 0, p.z); scene.add(objet);
        return { objet, gamme, nom, pris: false };
      }),
      caisses: placesCaisses.map((p, i) => {
        const objet = creerCaisse(); objet.position.set(p.x, 0, p.z); scene.add(objet);
        return { objet, texte: textes[i % textes.length], fouillee: false };
      }),
    };
    replacer();
    $('icoBiscuit').innerHTML = imagePaquet(paquets[0].nom);
    $('ouverture').classList.add('cache');
    $('ecran').classList.add('cache');
    $('hud').classList.remove('cache');
    majHud();
    enPause = true;
    await jouerScene(n.intro);
    if (!etat || etat.index !== index) return;
    $('objectif').innerHTML = `${ico('map-pin')} <span id="objectifTexte"></span>`;
    majHud();
    $('indiceTexte').textContent = `Mange ${n.quota} biscuits GMC (points jaunes sur la carte), puis suis la flèche et attrape Tonton !`;
    $('objectif').classList.remove('cache');
    enPause = false;
  }

  const manque = () => Math.max(0, etat.n.quota - etat.ramasses); // biscuits encore à manger avant de pouvoir l'attraper
  const pret = () => etat.boost > 0 && manque() === 0;
  const consigne = () => manque() ? `Mange encore ${manque()} biscuit${manque() > 1 ? 's' : ''} GMC`
    : etat.boost > 0 ? 'Fonce sur Tonton !' : 'Reprends un biscuit, puis fonce sur Tonton !';
  function restant() { return Math.max(0, etat.n.tempsLimite - etat.temps); }
  const ecrire = (id, v) => { const e = $(id); v = String(v); if (e.textContent !== v) e.textContent = v; }; // n'écrit que si ça change
  function majHud() {
    if (!etat) return;
    ecrire('hudNiveau', `Mission ${etat.n.jour} · ${etat.n.titre}`);
    ecrire('hudScore', etat.score);
    ecrire('hudBiscuits', manque() ? `${etat.ramasses}/${etat.n.quota}` : etat.ramasses);
    if ($('objectifTexte')) ecrire('objectifTexte', consigne());
    ecrire('hudTemps', formatTemps(restant()));
    $('hudChrono').classList.toggle('urgent', restant() <= 20);
    $('hudBoost').classList.toggle('cache', !(etat.boost > 0));
    if (etat.boost > 0) { ecrire('hudBoostTemps', Math.ceil(etat.boost) + ' s'); $('hudBoost').style.setProperty('--reste', Math.round(etat.boost / BOOST.max * 100) + '%'); }
  }

  function ouvrirCaisse(c) {
    c.fouillee = true;
    c.objet.remove(c.objet.children[2]); // faisceau éteint
    c.objet.userData.point.material.opacity = 0.25;
    etat.score += POINTS.faussePiste;
    etat.faussesPistes++;
    majHud();
    toast(c.texte);
  }

  async function reussir() {
    etat.fini = true;
    compter('gagne', etat.index + 1);
    enPause = true;
    $('boutonFouiller').classList.add('cache');
    $('objectif').classList.add('cache');
    const bonus = Math.round(restant()) * POINTS.parSeconde;
    etat.bonus = bonus;
    etat.score += POINTS.attrape + bonus;
    etat.boost = 0;
    majHud();
    const dernier = etat.dernier;
    await jouerScene(etat.n.fin.map(l => l.img === 'biscuit' ? { ...l, img: dernier ? urlBiscuitDe(dernier.gamme) : null } : l));
    const s = lireSauvegarde();
    const precedent = s.niveaux[etat.index + 1] || {};
    const record = !precedent.meilleur || etat.score > precedent.meilleur;
    s.niveaux[etat.index + 1] = { meilleur: Math.max(etat.score, precedent.meilleur || 0), temps: record ? Math.round(etat.temps) : precedent.temps, fini: true };
    ecrireSauvegarde(s);
    afficherFin(record, s);
  }

  function echouer() {
    $('ecranContenu').classList.remove('fin');
    etat.fini = true;
    compter('perdu', etat.index + 1);
    enPause = true;
    $('boutonFouiller').classList.add('cache');
    $('objectif').classList.add('cache');
    const e = etat;
    $('ecranContenu').innerHTML = `
      <h1 class="contour">Temps écoulé !</h1>
      <p>Tonton s'est échappé avec la page du 25… Ramasse plus de biscuits pour courir plus vite, et retente ta chance !</p>
      <div class="boutons">
        <button id="bRejouer" class="btn vert">${ico('play')} Rejouer</button>
        <button id="bMenu" class="btn gris">Menu</button>
      </div>`;
    $('hud').classList.add('cache');
    $('ecran').classList.remove('cache');
    $('bRejouer').onclick = () => demarrer(e.index);
    $('bMenu').onclick = () => menu();
  }

  function morceaux(s) { // progression : 2 · 5 · page
    return NIVEAUX.map((n, i) => s.niveaux[i + 1]?.fini ? n.fragment : '?');
  }

  let urlStory = null; // image de score de la dernière partie
  function preparerStory(record) { // une image par réseau : seul le compte GMC change
    const e = etat, finale = !!e.n.partage;
    let photo = null;
    try { photo = photo3D?.(e.cible.objet, [...e.biscuits.map(b => b.objet).filter(o => o.position.distanceTo(joueur.position) < 9), ...e.cible.objet.userData.reperes]); }
    catch (x) { console.error('[GMC] photo de fin', x); }
    const infos = {
      titre: finale ? "J'ai sauvé Noël !" : "J'ai attrapé Tonton !", score: e.score, record,
      detail: [['Tonton attrapé', `+${POINTS.attrape}`], [`Temps ${formatTemps(e.temps)}`, `+${e.bonus}`],
        [`${e.ramasses} biscuit${e.ramasses > 1 ? 's' : ''}`, `+${e.ramasses * POINTS.biscuit}`]],
      date: dateDuJour(),
      paquets: paquetsDe(e.n).slice(0, 4),
    };
    return reseau => creerStory(photo, { ...infos, reseau });
  }

  async function afficherFin(record, s) {
    const e = etat;
    if (maintenant() === null) await reglerHeure();
    const RESEAUX = Object.keys(COMPTES), images = {}, dessiner = preparerStory(record);
    const essayer = r => dessiner(r).catch(x => { console.error('[GMC] image de score', x); return null; });
    const imageStory = images[RESEAUX[0]] = await essayer(RESEAUX[0]);
    if (etat !== e) return;
    if (urlStory) URL.revokeObjectURL(urlStory);
    urlStory = imageStory ? URL.createObjectURL(imageStory) : null;
    const direct = partageDirect(imageStory);
    $('ecranContenu').classList.add('fin');
    $('ecranContenu').innerHTML = `
      ${urlStory ? `<img class="story" src="${urlStory}" alt="Ton score : ${e.score} points">` : `<p class="grand contour">${e.score} points</p>`}
      ${direct ? `<div class="reseaux"><div class="titre">${ico('share-network')} Partager en story</div>
        ${RESEAUX.map(r => `<button class="btn vert" data-reseau="${r}">${r}</button>`).join('')}</div>` : ''}
      <div class="boutons">
        <button id="bRejouer" class="btn">${ico('play')} Rejouer</button>
        <button id="bMenu" class="btn gris">Menu</button>
      </div>
      <p class="petit" id="aidePartage">${direct ? 'Choisis la même application dans le menu, puis colle le texte déjà copié : hashtag, tag GMC et lien du jeu.'
        : 'Fais une capture ou appuie longuement sur l\'image pour l\'enregistrer, puis publie-la en story.'}</p>
      <p class="petit">Total : <b>${totalCumule(s)} points</b> · ${morceaux(s).join(' · ')}</p>`;
    $('hud').classList.add('cache');
    $('ecran').classList.remove('cache');
    if (direct) for (const b of document.querySelectorAll('[data-reseau]')) b.onclick = async () => {
      const n = b.dataset.reseau, r = await partagerStory(images[n] || imageStory, n, location.origin + location.pathname);
      if (r === 'partage') compter('partage', n);
      if (r === 'impossible') $('aidePartage').textContent = 'Le partage direct est bloqué ici. Appuie longuement sur l\'image pour l\'enregistrer, puis publie-la en story.';
    };
    $('bRejouer').onclick = () => demarrer(e.index);
    $('bMenu').onclick = () => menu();
    if (direct) for (const r of RESEAUX.slice(1)) images[r] = await essayer(r); // les autres images, une fois l'écran affiché
  }

  function menu() {
    $('ecranContenu').classList.remove('fin');
    vider();
    enPause = true;
    const s = lireSauvegarde();
    $('hud').classList.add('cache');
    $('objectif').classList.add('cache');
    $('boutonFouiller').classList.add('cache');
    $('ecranContenu').innerHTML = `
      <h1 class="contour">Retrouve le 25</h1>
      <p>Tonton a volé le 25 décembre pour ne plus faire de cadeaux ! Une nouvelle mission s'ouvre chaque jour : rattrape-le dans le quartier Lumumba en moins de 5 minutes. Il court plus vite que toi : mange des biscuits GMC pour l'attraper !</p>
      <p class="grand contour">${morceaux(s).join(' · ')}</p>
      <div class="niveaux">${NIVEAUX.map((n, i) => {
        const sv = s.niveaux[i + 1], ok = ouvert(n);
        const icone = !ok ? 'lock' : sv?.fini ? 'trophy' : 'play';
        return `<button class="carte" data-i="${i}" ${ok ? '' : 'disabled'}>
          <span class="pastille contour">${ico(icone)}</span>
          <b>Mission ${n.jour} · ${n.titre}</b><span>${n.famille} : ${n.gammes.join(', ')}</span>
          <span class="mini-paquets">${paquetsDe(n).slice(0, 4).map(u => `<img src="${u}" alt="">`).join('')}</span>
          <span>${ok ? (sv ? `Meilleur score : ${sv.meilleur} points` : 'À toi de jouer !') : `<b class="attente" data-attente="${i}">${attente(n)}</b>`}</span>
        </button>`;
      }).join('')}</div>
      <p>Total : <b>${totalCumule(s)} points</b></p>
      <p class="petit">Tonton attrapé +${POINTS.attrape} · +${POINTS.parSeconde} par seconde restante · biscuit +${POINTS.biscuit} et ${Math.round((BOOST.facteur - 1) * 100)} % de vitesse pendant ${BOOST.duree} s</p>`;
    $('ecran').classList.remove('cache');
    for (const b of document.querySelectorAll('.carte')) b.onclick = () => demarrer(Number(b.dataset.i));
  }

  // Le cadenas s'ouvre tout seul, même si la page est restée ouverte.
  setInterval(() => {
    if (etat || $('ecran').classList.contains('cache')) return; // jamais pendant une partie : le menu l'arrêterait
    const verrous = [...document.querySelectorAll('[data-attente]')];
    if (verrous.length && maintenant() === null) reglerHeure();
    if (verrous.some(e => ouvert(NIVEAUX[e.dataset.attente]))) return menu();
    for (const e of verrous) e.textContent = attente(NIVEAUX[e.dataset.attente]);
  }, 1000);

  let caisseProche = null;
  $('boutonFouiller').onclick = () => { if (caisseProche && !enPause) ouvrirCaisse(caisseProche); };
  window.addEventListener('keydown', e => {
    if ((e.code === 'KeyE' || e.code === 'Space') && caisseProche && !enPause && $('scene').classList.contains('cache')) ouvrirCaisse(caisseProche);
  });

  // Parcours en largeur sur des tableaux de nombres (T45) : la version avec des Map créait un à-coup à chaque fuite.
  const NB = cases.length, rang = new Map(cases.map((c, i) => [c, i])), parCase = new Map(cases.map((c, i) => [c.i + ',' + c.j, i]));
  const voisinsDe = cases.map(c => Uint16Array.from(c.voisins8, v => rang.get(v)));
  const pasJ = new Int16Array(NB), pasT = new Int16Array(NB), venu = new Uint16Array(NB), file = new Uint16Array(NB);
  const LOIN = 75, PORTEE = 45; // cases de 2 m
  function caseProche(p) {
    const k = parCase.get(Math.round((p.x - depart.x) / 2) + ',' + Math.round((p.z - depart.z) / 2));
    if (k !== undefined) return k;
    let r = 0, dm = Infinity;
    for (let i = 0; i < NB; i++) { const d = (cases[i].x - p.x) ** 2 + (cases[i].z - p.z) ** 2; if (d < dm) { dm = d; r = i; } }
    return r;
  }
  function parcourir(debut, pas, max, permis) { // renvoie le nombre de cases atteintes, rangées dans `file`
    pas.fill(-1); pas[debut] = 0; file[0] = debut;
    let fin = 1;
    for (let i = 0; i < fin; i++) {
      const c = file[i], d = pas[c] + 1; if (d > max) break;
      for (const n of voisinsDe[c]) if (pas[n] < 0 && (!permis || d < permis(n))) { pas[n] = d; venu[n] = c; file[fin++] = n; }
    }
    return fin;
  }
  const distJ = n => pasJ[n] < 0 ? LOIN + 1 : pasJ[n];
  // Itinéraire de fuite : uniquement des cases que Tonton atteint avant la mascotte, vers une case loin d'elle.
  function cheminFuite(depuis, p) {
    parcourir(caseProche(p), pasJ, LOIN);
    const d0 = rang.get(depuis), fin = parcourir(d0, pasT, PORTEE, distJ);
    let but = -1, mieux = -Infinity;
    for (let i = 0; i < fin; i++) {
      const c = file[i]; if (pasT[c] < 3) continue;
      const note = distJ(c) + Math.random() * 25; // hasard : fuite différente à chaque fois, parfois un mauvais choix
      if (note > mieux) { mieux = note; but = c; }
    }
    if (but < 0) return depuis.voisins.length ? [depuis.voisins.reduce((a, b) => distJ(rang.get(b)) > distJ(rang.get(a)) ? b : a)] : [];
    const chemin = [];
    for (let c = but; c !== d0; c = venu[c]) chemin.push(cases[c]);
    return chemin.reverse();
  }
  // la mascotte est-elle passée devant, sur la suite du chemin ?
  function cheminCoupe(chemin, p, t) {
    return chemin.slice(0, 8).some(c => Math.hypot(c.x - p.x, c.z - p.z) < Math.hypot(c.x - t.x, c.z - t.z));
  }

  // T64 : comme un boss, Tonton s'échappe `ruses` fois avant de se laisser prendre pour de bon.
  function ruser(c) {
    c.ruses--; c.surprise = entre(...RUSE.duree); c.repit = c.surprise + entre(...RUSE.repit); c.elan = RUSE.vitesse;
    c.humeur = 'sprint'; c.reste = entre(4, 8); c.allure = 1; c.chemin = null;
    toast(c.ruses ? CRIS[Math.floor(Math.random() * CRIS.length)] : 'Tonton est à bout de souffle : la prochaine est la bonne !', 1900);
  }
  // Tonton se promène de case en case ; il s'enfuit quand la mascotte approche.
  function deplacerTonton(dt) {
    const c = etat.cible, o = c.objet, p = joueur.position;
    const dJ = Math.hypot(o.position.x - p.x, o.position.z - p.z);
    const fuite = dJ < TONTON_ALERTE || c.surprise > 0;
    if (!c.suivante || Math.hypot(o.position.x - c.suivante.x, o.position.z - c.suivante.z) < 0.15) {
      if (c.suivante) c.caseActuelle = c.suivante;
      const v = c.caseActuelle.voisins;
      if (fuite) {
        if (!c.chemin?.length || cheminCoupe(c.chemin, p, o.position)) c.chemin = cheminFuite(c.caseActuelle, p);
        c.suivante = c.chemin.shift() || v[Math.floor(Math.random() * v.length)];
      } else { c.chemin = null; c.suivante = v[Math.floor(Math.random() * v.length)]; }
    }
    if (!c.suivante) return;
    const dx = c.suivante.x - o.position.x, dz = c.suivante.z - o.position.z, d = Math.hypot(dx, dz);
    if (fuite && c.surprise === undefined) { c.surprise = SURPRISE.duree; toast('Tonton t\'a vu, il détale !', 1600); }
    if (c.surprise > 0) c.surprise -= dt;
    else if (c.surprise !== undefined && (c.repit -= dt) <= 0 && pret() && c.ruses > 0 && dJ < RUSE.distance && c.humeur !== 'trebuche') {
      ruser(c);
    }
    if (fuite && !(c.surprise > 0) && (c.reste -= dt) <= 0) { // nouvelle humeur
      c.humeur = c.humeur !== 'sprint' ? 'sprint' : Math.random() < CHANCE_TREBUCHER ? 'trebuche' : 'souffle';
      const [t0, t1, v0, v1] = HUMEURS[c.humeur]; c.reste = entre(t0, t1); c.allure = entre(v0, v1);
      if (c.humeur !== 'sprint' && pret()) toast(c.humeur === 'souffle' ? 'Tonton est essoufflé, fonce !' : 'Tonton a trébuché, fonce !', 1600);
    }
    const lent = fuite && pret() && !(c.surprise > 0) && c.humeur !== 'sprint';
    if (lent !== c.lent) { c.lent = lent; o.userData.signal(lent); }
    const fatigue = 1 - FATIGUE.perte * Math.min(1, Math.max(0, (etat.temps - FATIGUE.debut) / (FATIGUE.fin - FATIGUE.debut)));
    const course = etat.n.vitesseTonton * c.allure * fatigue;
    const pas = Math.min(d, (c.surprise > 0 ? c.elan : !fuite ? TONTON_MARCHE : pret() ? course : Math.max(course, SANS_BISCUIT.vitesse)) * dt);
    if (d > 1e-3) { o.position.x += dx / d * pas; o.position.z += dz / d * pas; o.rotation.y = Math.atan2(dx, dz); }
    if (c.anim) c.anim.maj(dt, fuite && !lent ? 'course' : 'marche');
    else o.position.y = Math.abs(Math.sin(performance.now() / (fuite ? 90 : 180))) * 0.08;
  }

  let horloge = 0;
  function maj(dt) {
    horloge += dt;
    if (!etat) return;
    for (const b of etat.biscuits) if (!b.pris) b.objet.userData.anime(horloge);
    for (const c of etat.caisses) c.objet.userData.anime(horloge);
    if (enPause || etat.fini) return;
    etat.temps += dt;
    if (etat.boost > 0) etat.boost = Math.max(0, etat.boost - dt);
    if (restant() <= 0) { majHud(); echouer(); return; }
    const p = joueur.position;
    for (const b of etat.biscuits) {
      if (b.pris && !manque() && etat.temps - b.prisA > BISCUIT_RETOUR) { b.pris = false; scene.add(b.objet); }
      if (b.pris || Math.hypot(b.objet.position.x - p.x, b.objet.position.z - p.z) > DIST_RAMASSER) continue;
      b.pris = true; b.prisA = etat.temps; scene.remove(b.objet);
      etat.dernier = b;
      if (!b.compte) { b.compte = true; etat.ramasses++; etat.score += POINTS.biscuit; if (etat.ramasses === etat.n.quota) toast('Tu as assez de force : fonce sur Tonton !', 2400); }
      etat.boost = Math.min(BOOST.max, etat.boost + BOOST.duree);
      ouvrirPaquet(b);
      $('icoBiscuit').innerHTML = $('icoBoost').innerHTML = imagePaquet(b.nom);
      pnj?.reagir?.('biscuit', p);
    }
    caisseProche = null;
    for (const c of etat.caisses) if (!c.fouillee && Math.hypot(c.objet.position.x - p.x, c.objet.position.z - p.z) <= DIST_FOUILLER) caisseProche = c;
    $('boutonFouiller').classList.toggle('cache', !caisseProche);
    // objet de l'histoire
    const o = etat.cible.objet, d = Math.hypot(o.position.x - p.x, o.position.z - p.z);
    deplacerTonton(dt);
    if (d <= DIST_TONTON) {
      const c = etat.cible;
      if (pret() && !c.ruses) { reussir(); return; }
      if (pret()) { if (!(c.surprise > 0)) ruser(c); }
      else if (!(c.surprise > 0)) /* touché trop tôt : il se dégage */ { c.surprise = SANS_BISCUIT.duree; c.elan = SANS_BISCUIT.esquive; c.chemin = null; }
    }
    // rappel tant qu'on le poursuit trop tôt
    if (d < 9 && !pret() && horloge - etat.cible.refus > 7) {
      etat.cible.refus = horloge; toast('Tonton est trop rapide ! ' + consigne() + '.', 2600);
    }
    majHud();
  }

  menu();
  // multiplicateur de vitesse de la mascotte (coup de vitesse des biscuits)
  return { maj, get enPause() { return enPause; }, get etat() { return etat; },
    get vitesse() { return etat && !enPause && etat.boost > 0 ? BOOST.facteur : 1; }, demarrer, menu };
}
