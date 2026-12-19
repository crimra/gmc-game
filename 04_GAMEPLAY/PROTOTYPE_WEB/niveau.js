// GAME GMC, « Retrouve le 25 » : histoire en 3 jours, objets, compte à rebours, score, sauvegarde et partage.
// T31 (boucle de jeu), T37 (histoire simplifiée validée le 2026-12-19, style de l'interface).
// Conception : 04_GAMEPLAY/CONCEPT/RETROUVE_LE_25_GAMEPLAY.md. Textes = brouillons à valider par GMC. Jamais de tiret long.

import * as THREE from 'three';
import { ico, POLICE } from './icones.js';
import { GAMMES, urlPaquet, textureBiscuit, prechargerBiscuits } from './produits.js';

// ---------- Histoire et configuration ----------
// Ordre et dates d'ouverture : À CONFIRMER. ouverture null = ouvert (test).
const FLASH = { qui: 'Flash info', classe: 'alerte' };
const MASCOTTE = { qui: 'Mascotte GMC', classe: '' };
const TONTON = { qui: 'Tonton', classe: 'tonton' };
const VOISINE = { qui: 'Une voisine', classe: '' };
const dit = (o, texte) => ({ ...o, texte });

export const NIVEAUX = [
  {
    jour: 1, titre: "L'alerte", famille: 'Gaufrettes', gammes: ['TURBO', 'CROCOO', 'CROUSTY'], couleur: 0xe9c46a,
    fragment: '2', graine: 251, ouverture: null, tempsLimite: 150, objet: 'affiche',
    objectif: "Trouve l'affiche de Tonton",
    intro: [
      dit(FLASH, 'Alerte ! Le 25 décembre a mystérieusement disparu des calendriers. Après le 24, c\'est directement le 26 !'),
      dit(VOISINE, 'Mais mes habits de Noël ?!'),
      dit(MASCOTTE, 'Pas de panique, je vais retrouver Noël ! Je ramasse des gaufrettes GMC en route, elles serviront.'),
    ],
    fin: [dit(MASCOTTE, '« À VENDRE : le 25 décembre. Contacter Tonton. » Tonton a vendu Noël ?! Voilà déjà le « 2 ».')],
  },
  {
    jour: 2, titre: 'Recherché', famille: 'Biscuits sandwich', gammes: ['JOKER', 'GOOOL'], couleur: 0x8a5a2b,
    fragment: '5', graine: 252, ouverture: null, tempsLimite: 150, objet: 'page',
    objectif: 'Trouve ce que Tonton a perdu',
    intro: [
      dit(FLASH, 'Tonton est recherché ! On l\'a vu courir dans Lumumba, une grande page de calendrier dans la poche.'),
      dit(MASCOTTE, 'S\'il court aussi vite, il a forcément perdu quelque chose. Cherchons !'),
    ],
    fin: [dit(MASCOTTE, 'Un morceau de la page du 25 : c\'est le « 5 » ! Tonton ne doit pas être loin.')],
  },
  {
    jour: 3, titre: 'Le coupable', famille: 'Biscuits secs', gammes: ['DÉLICE', 'GALETTY'], couleur: 0xf4a259,
    fragment: '25', graine: 253, ouverture: null, tempsLimite: 180, objet: 'tonton',
    objectif: 'Rattrape Tonton (cours !) et partage avec lui',
    intro: [
      dit(MASCOTTE, 'Le voilà ! Tonton, avec la page du 25 décembre !'),
      dit(TONTON, 'Chaque année, chaussures, tenues, cadeaux… Vous voulez me ruiner ou quoi ?!'),
      dit(MASCOTTE, 'Je ramasse des biscuits secs et je le rattrape. Il faut lui parler avec le cœur… et un biscuit.'),
    ],
    fin: [
      { ...dit(MASCOTTE, 'Tonton… Noël, c\'est aussi le bonheur qu\'on partage. Tiens, goûte.'), img: 'biscuit' },
      dit(TONTON, '… Hmm. C\'est bon, ça. Bon. D\'accord, je remets le 25 à sa place.'),
      dit(FLASH, 'Dernière minute : le 25 décembre est de retour dans tous les calendriers !'),
      dit(TONTON, 'Mais celui qui me demande un iPhone, je supprime aussi le 1er janvier !'),
    ],
  },
];
const POINTS = { biscuit: 50, objet: 300, mission: 200, faussePiste: -100, parSeconde: 5 };
const NB_BISCUITS = 8, NB_FAUSSES_PISTES = 2;
const RAYON_ZONE = 90, DIST_MIN_DEPART = 12, ECART_OBJETS = 14; // mètres (ARTISTIC)
const DIST_RAMASSER = 1.1, DIST_FOUILLER = 2.0, DIST_OBJET = 1.6, DIST_TONTON = 1.7;
const TONTON_MARCHE = 2.0, TONTON_FUITE = 5.2, TONTON_ALERTE = 11; // la mascotte court à 7 m/s, marche à 4 m/s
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
export function zonePraticable(murs, depart) {
  const PAS = 2, N = Math.ceil(RAYON_ZONE / PAS);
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
  return cases;
}
function choisirPositions(cases, depart, nombre, alea) {
  const candidats = cases.filter(c => c.dMur >= 1.5 && Math.hypot(c.x - depart.x, c.z - depart.z) >= DIST_MIN_DEPART);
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
function creerBiscuit(texture, paquet) {
  const g = new THREE.Group();
  const largeur = paquet ? 1.4 : 1.1, r = texture.userData.ratio || 1;
  const photo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, alphaTest: 0.05 }));
  photo.scale.set(largeur, largeur / r, 1);
  photo.position.y = 1.0;
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.55, 32),
    new THREE.MeshBasicMaterial({ color: 0xfbb717, transparent: true, opacity: 0.55, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.05;
  g.add(photo, halo, faisceau(0xfbb717));
  const phase = Math.random() * 6;
  g.userData.anime = (t) => {
    photo.position.y = 1.0 + Math.sin(t * 2.2 + phase) * 0.12;
    photo.material.rotation = Math.sin(t * 1.3 + phase) * 0.18;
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
function creerAffiche() { // jour 1 : l'affiche « À vendre » de Tonton
  const t = texture(512, 640, (g, l, h) => {
    g.fillStyle = '#f6ecd2'; g.fillRect(0, 0, l, h);
    g.fillStyle = '#2a1c10'; g.textAlign = 'center';
    g.font = `110px ${POLICE}`; g.fillText('À VENDRE', l / 2, 140);
    g.fillStyle = '#1e7332'; g.fillRect(60, 190, l - 120, 250);
    g.fillStyle = '#fbb717'; g.font = `190px ${POLICE}`; g.fillText('25', l / 2, 380);
    g.fillStyle = '#2a1c10'; g.font = `62px ${POLICE}`; g.fillText('DÉCEMBRE', l / 2, 510);
    g.font = `40px ${POLICE}`; g.fillText('Contacter Tonton', l / 2, 590);
  });
  const g = new THREE.Group();
  const bois = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.9 });
  for (const s of [-0.75, 0.75]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 0.1), bois); p.position.set(s, 1.3, 0); g.add(p); }
  const panneau = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.75), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35 }));
  panneau.position.y = 1.8;
  g.add(panneau, faisceau(0xfbb717));
  g.userData.anime = (t2) => { g.rotation.y = Math.sin(t2 * 0.6) * 0.5; };
  return g;
}
function creerPage() { // jour 2 : le morceau de page perdu par Tonton
  const t = texture(512, 640, (g, l, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, l, h);
    g.fillStyle = '#1e7332'; g.fillRect(0, 0, l, 150);
    g.fillStyle = '#ffffff'; g.font = `80px ${POLICE}`; g.textAlign = 'center'; g.fillText('DÉCEMBRE', l / 2, 105);
    g.fillStyle = '#2a1c10'; g.font = `400px ${POLICE}`; g.fillText('5', l / 2 + 40, 560);
    g.strokeStyle = '#2a1c10'; g.lineWidth = 6; g.setLineDash([18, 12]);
    g.beginPath(); g.moveTo(40, 150); g.lineTo(110, 300); g.lineTo(50, 450); g.lineTo(120, 640); g.stroke(); // bord déchiré
  });
  const g = new THREE.Group();
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.12), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.45 }));
  page.position.y = 1.3;
  g.add(page, faisceau(0xfbb717));
  g.userData.anime = (t2) => { page.rotation.y = t2 * 1.2; page.position.y = 1.3 + Math.sin(t2 * 2) * 0.12; };
  return g;
}
function creerTonton(modele) { // jour 3 : Tonton (modèle généré à venir ; silhouette provisoire sinon)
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
const urlBiscuitDe = g => 'assets/produits/' + GAMMES[g].biscuit;
const paquetsDe = n => n.gammes.flatMap(g => GAMMES[g].paquets).map(urlPaquet);
const formatTemps = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function ouvert(n) { return !n.ouverture || new Date() >= new Date(n.ouverture); }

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
export function creerJeu({ scene, joueur, murs, replacer, modeles = {}, pnj = null }) {
  const depart = joueur.position.clone();
  const cases = zonePraticable(murs, depart);
  console.log(`[GMC] zone praticable : ${cases.length} cases de 2 m autour du départ`);
  $('icoChrono').innerHTML = ico('timer');
  $('icoBiscuit').innerHTML = ico('cookie');
  $('icoScore').innerHTML = ico('star');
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
    vider();
    const n = NIVEAUX[index], alea = aleatoire(n.graine);
    let textures = [];
    try { textures = await prechargerBiscuits(n.gammes); } catch (e) { console.error('[GMC]', e); }
    const nb = NB_BISCUITS + NB_FAUSSES_PISTES + 1;
    const places = choisirPositions(cases, depart, nb, alea);
    if (places.length < nb) console.warn('[GMC] pas assez de places libres', places.length);
    // l'objet de l'histoire prend la place la plus éloignée, puis les caisses : il faut explorer
    places.sort((a, b) => Math.hypot(b.x - depart.x, b.z - depart.z) - Math.hypot(a.x - depart.x, a.z - depart.z));
    const [placeCible, ...reste] = places;
    const placesCaisses = reste.slice(0, NB_FAUSSES_PISTES), placesBiscuits = reste.slice(NB_FAUSSES_PISTES);
    const textes = [...FAUSSES_PISTES].sort(() => alea() - 0.5);
    const tonton = n.objet === 'tonton' && modeles.tonton ? modeles.tonton() : null;
    const objetCible = n.objet === 'affiche' ? creerAffiche() : n.objet === 'page' ? creerPage() : creerTonton(tonton?.objet);
    objetCible.position.set(placeCible.x, 0, placeCible.z); scene.add(objetCible);
    etat = {
      index, n, score: 0, temps: 0, fini: false, faussesPistes: 0, ramasses: 0,
      cible: { objet: objetCible, caseActuelle: placeCible, suivante: null, refus: 0, anim: tonton },
      biscuits: placesBiscuits.map((p, i) => {
        const k = i % n.gammes.length, gamme = n.gammes[k];
        const objet = textures[k] ? creerBiscuit(textures[k], GAMMES[gamme].paquet) : creerCaisse();
        objet.position.set(p.x, 0, p.z); scene.add(objet);
        return { objet, gamme, pris: false };
      }),
      caisses: placesCaisses.map((p, i) => {
        const objet = creerCaisse(); objet.position.set(p.x, 0, p.z); scene.add(objet);
        return { objet, texte: textes[i % textes.length], fouillee: false };
      }),
    };
    replacer();
    $('ecran').classList.add('cache');
    $('hud').classList.remove('cache');
    majHud();
    enPause = true;
    await jouerScene(n.intro);
    if (!etat || etat.index !== index) return;
    $('objectif').innerHTML = `${ico('map-pin')} ${n.objectif}`;
    $('objectif').classList.remove('cache');
    enPause = false;
  }

  function restant() { return Math.max(0, etat.n.tempsLimite - etat.temps); }
  function majHud() {
    if (!etat) return;
    $('hudNiveau').textContent = `Jour ${etat.n.jour} · ${etat.n.titre}`;
    $('hudScore').textContent = etat.score;
    $('hudBiscuits').textContent = `${etat.ramasses}/${etat.biscuits.length}`;
    $('hudTemps').textContent = formatTemps(restant());
    $('hudChrono').classList.toggle('urgent', restant() <= 20);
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
    enPause = true;
    $('boutonFouiller').classList.add('cache');
    $('objectif').classList.add('cache');
    const bonus = Math.round(restant()) * POINTS.parSeconde;
    etat.bonus = bonus;
    etat.score += POINTS.objet + POINTS.mission + bonus;
    majHud();
    const dernier = etat.biscuits.filter(b => b.pris).pop();
    await jouerScene(etat.n.fin.map(l => l.img === 'biscuit' ? { ...l, img: dernier ? urlBiscuitDe(dernier.gamme) : null } : l));
    const s = lireSauvegarde();
    const precedent = s.niveaux[etat.index + 1] || {};
    const record = !precedent.meilleur || etat.score > precedent.meilleur;
    s.niveaux[etat.index + 1] = { meilleur: Math.max(etat.score, precedent.meilleur || 0), temps: record ? Math.round(etat.temps) : precedent.temps, fini: true };
    ecrireSauvegarde(s);
    afficherFin(record, s);
  }

  function echouer() {
    etat.fini = true;
    enPause = true;
    $('boutonFouiller').classList.add('cache');
    $('objectif').classList.add('cache');
    const e = etat;
    $('ecranContenu').innerHTML = `
      <h1 class="contour">Temps écoulé !</h1>
      <p>${e.n.objet === 'tonton' ? 'Tonton s\'est échappé avec la page du 25…' : 'La piste de Tonton a refroidi…'} Retente ta chance, le 25 compte sur toi.</p>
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

  function afficherFin(record, s) {
    const e = etat, total = totalCumule(s), finale = e.n.objet === 'tonton';
    $('ecranContenu').innerHTML = `
      <h1 class="contour">${finale ? 'Noël est sauvé !' : `Morceau retrouvé : « ${e.n.fragment} »`}</h1>
      ${finale ? '<div class="grand25 contour">25</div><p class="grand contour">DÉCEMBRE</p>' : `<p class="grand contour">${morceaux(s).join(' · ')}</p>`}
      <div class="paquets">${paquetsDe(e.n).map(u => `<img src="${u}" alt="">`).join('')}</div>
      <p class="grand contour">${e.score} points${record ? ' · record !' : ''}</p>
      <p>Temps ${formatTemps(e.temps)} · bonus de vitesse ${e.bonus} · biscuits ${e.ramasses}/${e.biscuits.length} · fausses pistes ${e.faussesPistes}</p>
      <p>Total sur ce téléphone : <b>${total} points</b></p>
      <div class="boutons">
        <button id="bPartager" class="btn vert">${ico('share-network')} Partager ma trouvaille</button>
        <button id="bRejouer" class="btn">${ico('play')} Rejouer</button>
        <button id="bMenu" class="btn gris">Menu</button>
      </div>
      <p class="petit">Le bonheur se croque avec les biscuits GMC. #SauvonsLe25</p>`;
    $('hud').classList.add('cache');
    $('ecran').classList.remove('cache');
    $('bPartager').onclick = () => partager(e);
    $('bRejouer').onclick = () => demarrer(e.index);
    $('bMenu').onclick = () => menu();
  }

  async function partager(e) {
    const url = location.origin + location.pathname;
    const quoi = e.n.objet === 'tonton' ? 'J\'ai sauvé Noël : le 25 décembre est de retour' : `J'ai retrouvé le « ${e.n.fragment} » du 25 décembre (jour ${e.n.jour})`;
    const texte = `${quoi} avec ${e.score} points ! Aide-nous à retrouver le 25 : ${url} Le bonheur se croque avec les biscuits GMC #SauvonsLe25`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Retrouve le 25', text: texte }); return; } catch { /* annulé */ }
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(texte), '_blank', 'noopener');
  }

  function menu() {
    vider();
    enPause = true;
    const s = lireSauvegarde();
    $('hud').classList.add('cache');
    $('objectif').classList.add('cache');
    $('boutonFouiller').classList.add('cache');
    $('ecranContenu').innerHTML = `
      <h1 class="contour">Retrouve le 25</h1>
      <p>Tonton a volé le 25 décembre pour ne plus faire de cadeaux ! Aide la mascotte GMC à le retrouver dans le quartier Lumumba, un jour à la fois.</p>
      <p class="grand contour">${morceaux(s).join(' · ')}</p>
      <div class="niveaux">${NIVEAUX.map((n, i) => {
        const sv = s.niveaux[i + 1], ok = ouvert(n);
        const icone = !ok ? 'lock' : sv?.fini ? 'trophy' : 'play';
        return `<button class="carte" data-i="${i}" ${ok ? '' : 'disabled'}>
          <span class="pastille contour">${ico(icone)}</span>
          <b>Jour ${n.jour} · ${n.titre}</b><span>${n.famille} : ${n.gammes.join(', ')}</span>
          <span class="mini-paquets">${paquetsDe(n).slice(0, 4).map(u => `<img src="${u}" alt="">`).join('')}</span>
          <span>${ok ? (sv ? `Meilleur score : ${sv.meilleur} points` : (n.ouverture ? 'Ouvert' : 'Date à fixer (ouvert pour le test)')) : `Ouvre le ${new Date(n.ouverture).toLocaleDateString('fr-FR')}`}</span>
        </button>`;
      }).join('')}</div>
      <p>Total : <b>${totalCumule(s)} points</b></p>
      <p class="petit">Biscuit +${POINTS.biscuit} · objet trouvé +${POINTS.objet + POINTS.mission} · fausse piste ${POINTS.faussePiste} · +${POINTS.parSeconde} par seconde restante</p>`;
    $('ecran').classList.remove('cache');
    for (const b of document.querySelectorAll('.carte')) b.onclick = () => demarrer(Number(b.dataset.i));
  }

  let caisseProche = null;
  $('boutonFouiller').onclick = () => { if (caisseProche && !enPause) ouvrirCaisse(caisseProche); };
  window.addEventListener('keydown', e => {
    if ((e.code === 'KeyE' || e.code === 'Space') && caisseProche && !enPause && $('scene').classList.contains('cache')) ouvrirCaisse(caisseProche);
  });

  // Tonton se promène de case en case ; il s'enfuit quand la mascotte approche.
  function deplacerTonton(dt) {
    const c = etat.cible, o = c.objet, p = joueur.position;
    const dJ = Math.hypot(o.position.x - p.x, o.position.z - p.z);
    const fuite = dJ < TONTON_ALERTE;
    if (!c.suivante || Math.hypot(o.position.x - c.suivante.x, o.position.z - c.suivante.z) < 0.15) {
      if (c.suivante) c.caseActuelle = c.suivante;
      const v = c.caseActuelle.voisins;
      c.suivante = fuite
        ? v.reduce((a, b) => Math.hypot(b.x - p.x, b.z - p.z) > Math.hypot(a.x - p.x, a.z - p.z) ? b : a, v[0])
        : v[Math.floor(Math.random() * v.length)];
    }
    if (!c.suivante) return;
    const dx = c.suivante.x - o.position.x, dz = c.suivante.z - o.position.z, d = Math.hypot(dx, dz);
    const pas = Math.min(d, (fuite ? TONTON_FUITE : TONTON_MARCHE) * dt);
    if (d > 1e-3) { o.position.x += dx / d * pas; o.position.z += dz / d * pas; o.rotation.y = Math.atan2(dx, dz); }
    if (c.anim) c.anim.maj(dt, fuite ? 'course' : 'marche');
    else o.position.y = Math.abs(Math.sin(performance.now() / (fuite ? 90 : 180))) * 0.08;
  }

  let horloge = 0;
  function maj(dt) {
    horloge += dt;
    if (!etat) return;
    for (const b of etat.biscuits) if (!b.pris) b.objet.userData.anime(horloge);
    for (const c of etat.caisses) c.objet.userData.anime(horloge);
    if (etat.n.objet !== 'tonton') etat.cible.objet.userData.anime?.(horloge);
    if (enPause || etat.fini) return;
    etat.temps += dt;
    if (restant() <= 0) { majHud(); echouer(); return; }
    const p = joueur.position;
    for (const b of etat.biscuits) {
      if (b.pris || Math.hypot(b.objet.position.x - p.x, b.objet.position.z - p.z) > DIST_RAMASSER) continue;
      b.pris = true; scene.remove(b.objet);
      etat.ramasses++; etat.score += POINTS.biscuit;
      const paquets = GAMMES[b.gamme].paquets;
      toast(`+${POINTS.biscuit} · ${b.gamme}`, 1400, urlPaquet(paquets[etat.ramasses % paquets.length]));
      pnj?.reagir?.('biscuit', p);
    }
    caisseProche = null;
    for (const c of etat.caisses) if (!c.fouillee && Math.hypot(c.objet.position.x - p.x, c.objet.position.z - p.z) <= DIST_FOUILLER) caisseProche = c;
    $('boutonFouiller').classList.toggle('cache', !caisseProche);
    // objet de l'histoire
    const o = etat.cible.objet, d = Math.hypot(o.position.x - p.x, o.position.z - p.z);
    if (etat.n.objet === 'tonton') {
      deplacerTonton(dt);
      if (d <= DIST_TONTON) {
        if (etat.ramasses > 0) { reussir(); return; }
        if (horloge - etat.cible.refus > 3) { etat.cible.refus = horloge; toast('Tonton : « Tu viens les mains vides ?! » Ramasse d\'abord des biscuits à partager.', 3000); }
      }
    } else if (d <= DIST_OBJET) { reussir(); return; }
    majHud();
  }

  menu();
  return { maj, get enPause() { return enPause; }, get etat() { return etat; }, demarrer, menu };
}
