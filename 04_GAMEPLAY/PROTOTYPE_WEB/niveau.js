// GAME GMC, « Retrouve le 25 » : niveaux, objets, score, sauvegarde et partage (T31).
// Conception : 04_GAMEPLAY/CONCEPT/RETROUVE_LE_25_GAMEPLAY.md. Textes et positions ARTISTIC, à valider par GMC.

import * as THREE from 'three';

// ---------- Configuration ----------
// Ordre des niveaux et dates d'ouverture : À CONFIRMER par le responsable. ouverture null = ouvert (test).
export const NIVEAUX = [
  { famille: 'Gaufrettes', gammes: ['TURBO', 'CROCOO', 'CROUSTY'], couleur: 0xe9c46a, fragment: '2', graine: 251, ouverture: null },
  { famille: 'Biscuits sandwich', gammes: ['JOCKER', 'GOOOL'], couleur: 0x8a5a2b, fragment: '5', graine: 252, ouverture: null },
  { famille: 'Biscuits secs', gammes: ['DÉLICE', 'GALETTY'], couleur: 0xf4a259, fragment: '25', graine: 253, ouverture: null },
];
const POINTS = { biscuit: 50, indice: 300, mission: 200, faussePiste: -100 }; // barème du deck de concept
const NB_BISCUITS = 8, NB_FAUSSES_PISTES = 3;
const RAYON_ZONE = 90, DIST_MIN_DEPART = 12, ECART_OBJETS = 14; // mètres (ARTISTIC)
const DIST_RAMASSER = 1.1, DIST_FOUILLER = 2.0;
const CLE_SAUVEGARDE = 'gmc25_lumumba';

// Textes provisoires, à faire valider par GMC. Jamais de tiret long.
const FAUSSES_PISTES = [
  'Un carton de guirlandes, rangées bien trop tôt. Tonton 24 n\'est pas passé par ici. Fausse piste !',
  'Un calendrier : 23, 24, 26... Le 25 n\'y est pas non plus. Fausse piste !',
  'Une valise vide, à part une chaussette orpheline. Fausse piste !',
  'Une télé qui répète « Après le 24, c\'est le 26 ». Ne l\'écoute pas. Fausse piste !',
];
const texteIndice = f => f === '25'
  ? 'La dernière page ! Avec le 2 et le 5, le 25 décembre est de retour. Noël est sauvé !'
  : `Une page de calendrier froissée dépasse de la caisse : c'est le « ${f} » du 25 !`;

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
function zonePraticable(murs, depart) {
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
    cases.push({ x: depart.x + i * PAS, z: depart.z + j * PAS, dMur: d });
  }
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

// ---------- Objets 3D (formes provisoires, en attendant les packshots officiels) ----------
function faisceau(couleur) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 14, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.35, depthWrite: false }));
  m.position.y = 7;
  return m;
}
function texteSprite(texte, fond, couleur) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = fond; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
  g.fillStyle = couleur; g.font = 'bold 84px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(texte, 64, 70);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(0.7, 0.7, 1);
  return s;
}
function creerBiscuit(couleur) {
  const g = new THREE.Group();
  const disque = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 24),
    new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.8, emissive: couleur, emissiveIntensity: 0.25 }));
  disque.rotation.x = Math.PI / 2;
  disque.position.y = 0.9;
  g.add(disque, faisceau(0xfbb717));
  g.userData.disque = disque;
  return g;
}
function creerCaisse() {
  const g = new THREE.Group();
  const caisse = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xc8a46a, roughness: 0.9 }));
  caisse.position.y = 0.3;
  const point = texteSprite('?', '#1e7332', '#fbb717');
  point.position.y = 1.4;
  g.add(caisse, point, faisceau(0x1e7332));
  g.userData.point = point;
  return g;
}

// ---------- Interface ----------
const $ = id => document.getElementById(id);
function toast(texte, duree = 2600) {
  const t = $('toast');
  t.textContent = texte; t.classList.add('visible');
  clearTimeout(toast.minuteur);
  toast.minuteur = setTimeout(() => t.classList.remove('visible'), duree);
}
const formatTemps = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function ouvert(n) { return !n.ouverture || new Date() >= new Date(n.ouverture); }

// ---------- Jeu ----------
export function creerJeu({ scene, joueur, murs, replacer }) {
  const depart = joueur.position.clone();
  const cases = zonePraticable(murs, depart);
  console.log(`[GMC] zone praticable : ${cases.length} cases de 2 m autour du départ`);

  let etat = null; // partie en cours
  let enPause = true;

  function vider() {
    if (!etat) return;
    for (const o of [...etat.biscuits, ...etat.caisses]) scene.remove(o.objet);
    etat = null;
  }

  function demarrer(index) {
    vider();
    const n = NIVEAUX[index], alea = aleatoire(n.graine);
    const places = choisirPositions(cases, depart, NB_BISCUITS + NB_FAUSSES_PISTES + 1, alea);
    if (places.length < NB_BISCUITS + NB_FAUSSES_PISTES + 1) console.warn('[GMC] pas assez de places libres', places.length);
    // Les caisses prennent les places les plus éloignées du départ : il faut explorer pour trouver l'indice.
    places.sort((a, b) => Math.hypot(b.x - depart.x, b.z - depart.z) - Math.hypot(a.x - depart.x, a.z - depart.z));
    const nbCaisses = NB_FAUSSES_PISTES + 1;
    const placesCaisses = places.slice(0, nbCaisses), placesBiscuits = places.slice(nbCaisses);
    const vrai = Math.floor(alea() * nbCaisses);
    const textes = [...FAUSSES_PISTES].sort(() => alea() - 0.5);
    etat = {
      index, n, score: 0, temps: 0, fini: false, faussesPistes: 0, ramasses: 0,
      biscuits: placesBiscuits.map((p, i) => {
        const objet = creerBiscuit(n.couleur); objet.position.set(p.x, 0, p.z); scene.add(objet);
        return { objet, gamme: n.gammes[i % n.gammes.length], pris: false };
      }),
      caisses: placesCaisses.map((p, i) => {
        const objet = creerCaisse(); objet.position.set(p.x, 0, p.z); scene.add(objet);
        return { objet, vrai: i === vrai, texte: i === vrai ? texteIndice(n.fragment) : textes[i % textes.length], fouillee: false };
      }),
    };
    replacer();
    $('ecran').classList.add('cache');
    $('hud').classList.remove('cache');
    enPause = false;
    majHud();
    toast(`Niveau ${index + 1} : ${n.famille}. Ramasse les biscuits et fouille les caisses « ? » pour retrouver un morceau du 25.`, 4500);
  }

  function majHud() {
    if (!etat) return;
    $('hudNiveau').textContent = `Niveau ${etat.index + 1} · ${etat.n.famille}`;
    $('hudScore').textContent = `${etat.score} pts`;
    $('hudBiscuits').textContent = `🍪 ${etat.ramasses}/${etat.biscuits.length}`;
    $('hudTemps').textContent = formatTemps(etat.temps);
    $('jauge').style.width = `${Math.round(100 * etat.ramasses / Math.max(1, etat.biscuits.length))}%`;
  }

  function fouiller(c) {
    c.fouillee = true;
    c.objet.remove(c.objet.children[2]); // faisceau éteint
    c.objet.userData.point.material.opacity = 0.25;
    if (c.vrai) {
      etat.score += POINTS.indice + POINTS.mission;
      majHud();
      toast(c.texte, 3500);
      terminer();
    } else {
      etat.score += POINTS.faussePiste;
      etat.faussesPistes++;
      majHud();
      toast(c.texte);
    }
  }

  function terminer() {
    etat.fini = true;
    enPause = true;
    $('boutonFouiller').classList.add('cache');
    const s = lireSauvegarde();
    const precedent = s.niveaux[etat.index + 1] || {};
    const record = !precedent.meilleur || etat.score > precedent.meilleur;
    s.niveaux[etat.index + 1] = {
      meilleur: Math.max(etat.score, precedent.meilleur || 0),
      temps: record ? Math.round(etat.temps) : precedent.temps,
      fini: true,
    };
    ecrireSauvegarde(s);
    setTimeout(() => afficherFin(record, totalCumule(s)), 1800);
  }

  function afficherFin(record, total) {
    const e = etat;
    $('ecranContenu').innerHTML = `
      <h1>Morceau retrouvé : « ${e.n.fragment} »</h1>
      <p class="grand">${e.score} points${record ? ' · nouveau record' : ''}</p>
      <p>Temps ${formatTemps(e.temps)} · biscuits ${e.ramasses}/${e.biscuits.length} · fausses pistes ${e.faussesPistes}</p>
      <p>Total cumulé sur ce téléphone : <b>${total} points</b></p>
      <div class="boutons">
        <button id="bPartager" class="principal">Partager mon niveau</button>
        <button id="bRejouer">Rejouer</button>
        <button id="bMenu">Menu</button>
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
    const texte = `J'ai retrouvé le morceau « ${e.n.fragment} » du 25 décembre (niveau ${e.index + 1}, ${e.n.famille}) avec ${e.score} points ! ` +
      `Aide-nous à retrouver le 25 : ${url} Le bonheur se croque avec les biscuits GMC #SauvonsLe25`;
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
    $('boutonFouiller').classList.add('cache');
    $('ecranContenu').innerHTML = `
      <h1>Retrouve le 25</h1>
      <p>Le 25 décembre a disparu ! Aide la mascotte GMC à retrouver ses morceaux dans le quartier Lumumba.</p>
      <div class="niveaux">${NIVEAUX.map((n, i) => {
        const sv = s.niveaux[i + 1], ok = ouvert(n);
        return `<button class="carte" data-i="${i}" ${ok ? '' : 'disabled'}>
          <b>Niveau ${i + 1} · ${n.famille}</b><span>${n.gammes.join(', ')}</span>
          <span>${ok ? (sv ? `Meilleur score : ${sv.meilleur} pts` : (n.ouverture ? 'Ouvert' : 'Date à fixer (ouvert pour le test)')) : `Ouvre le ${new Date(n.ouverture).toLocaleDateString('fr-FR')}`}</span>
        </button>`;
      }).join('')}</div>
      <p>Total cumulé : <b>${totalCumule(s)} points</b></p>
      <p class="petit">Biscuit +${POINTS.biscuit} · vrai indice +${POINTS.indice} · mission +${POINTS.mission} · fausse piste ${POINTS.faussePiste}</p>`;
    $('ecran').classList.remove('cache');
    for (const b of document.querySelectorAll('.carte')) b.onclick = () => demarrer(Number(b.dataset.i));
  }

  let caisseProche = null;
  $('boutonFouiller').onclick = () => { if (caisseProche && !enPause) fouiller(caisseProche); };
  window.addEventListener('keydown', e => {
    if ((e.code === 'KeyE' || e.code === 'Space') && caisseProche && !enPause) fouiller(caisseProche);
  });

  let horloge = 0;
  function maj(dt) {
    horloge += dt;
    if (!etat) return;
    for (const b of etat.biscuits) if (!b.pris) b.objet.userData.disque.rotation.z = horloge * 2;
    for (const c of etat.caisses) c.objet.userData.point.position.y = 1.4 + Math.sin(horloge * 3) * 0.08;
    if (enPause || etat.fini) return;
    etat.temps += dt;
    const p = joueur.position;
    for (const b of etat.biscuits) {
      if (b.pris || Math.hypot(b.objet.position.x - p.x, b.objet.position.z - p.z) > DIST_RAMASSER) continue;
      b.pris = true; scene.remove(b.objet);
      etat.ramasses++; etat.score += POINTS.biscuit;
      toast(`+${POINTS.biscuit} · biscuit ${b.gamme}`, 1400);
    }
    caisseProche = null;
    for (const c of etat.caisses) {
      if (!c.fouillee && Math.hypot(c.objet.position.x - p.x, c.objet.position.z - p.z) <= DIST_FOUILLER) caisseProche = c;
    }
    $('boutonFouiller').classList.toggle('cache', !caisseProche);
    majHud();
  }

  menu();
  return { maj, get enPause() { return enPause; }, get etat() { return etat; }, demarrer, menu };
}
