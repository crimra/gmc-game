// GAME GMC, prototype web Lumumba (T28). Three.js 0.160.0.
// Héros : mascotte GMC (modèle généré, squelette et cycle de marche Meshy). Valeurs ARTISTIC : à régler au test.
// Repère Three.js du blockout : x = est, y = haut, z = sud (nord = -z), mètres.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { creerJeu } from './niveau.js';
import { qualiteAuto, masquerLoin } from './fluidite.js';
import { creerDecor } from './decor.js';
import { creerDetails } from './details.js';
import { creerReperes } from './reperes.js';
import { creerNoel, textureRonde } from './noel.js';
import { creerCarte } from './carte.js';
import { chargerIcones } from './icones.js';
import { creerPnj } from './pnj.js';

const GLB = '../../02_ENVIRONMENTS/01_LUMUMBA/EXPORT_WEB/lumumba_blockout.glb';
const GLB_MASCOTTE = '../../03_CHARACTERS/GMC/MODELE_3D/mascotte_gmc_meshy_rig_marche_trompe.glb';

// Repère local documenté (APPROXIMATE), identique à 09_TOOLS/GIS/clip_project_local.py.
const LAT0 = -4.8011346, LON0 = 11.8399049;
const M_LAT = 110582.085, M_LON = 110931.4615;

// Personnage (ARTISTIC).
const RAYON = 0.28, HAUTEUR = 1.0; // T40 : mascotte plus petite que les passants (1,80 m), à hauteur de poitrine
const VITESSE_MARCHE = 4.5, VITESSE_COURSE = 8; // T45 : plus vive
// Départ : milieu de la route principale la plus proche du centre de la gare (le centre tombe dans le bâtiment).
const DEPART = { est: 52.7, nord: 3.8, cap: 322 };

// Caméra (ARTISTIC). cap en degrés depuis le nord, sens horaire.
const cam = {
  cap: DEPART.cap,
  inclinaison: Number(new URLSearchParams(location.search).get('incl')) || 30,
  distance: Number(new URLSearchParams(location.search).get('dist')) || 11,
  visee: 1.0,
  sensibilite: 0.25,
};

// ---------- Rendu ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
const mesurerQualite = qualiteAuto(renderer);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const ciel = new THREE.Color(0x8fb8dc);
scene.background = ciel;
scene.fog = new THREE.Fog(ciel, 120, 450);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);

scene.add(new THREE.HemisphereLight(0xdfefff, 0x8a7a60, 0.9));
const soleil = new THREE.DirectionalLight(0xffffff, 1.3);
soleil.position.set(-80, 150, 60);
scene.add(soleil);

let fovBase = 60, elan = 0; // elan : 0 à 1, effet de vitesse pendant un coup de vitesse
function ajusterEcran() {
  const l = window.innerWidth, h = window.innerHeight;
  renderer.setSize(l, h);
  camera.aspect = l / h;
  fovBase = l < h ? 75 : 60; camera.fov = fovBase + elan * 14; // portrait : champ vertical plus large pour garder de la largeur
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', ajusterEcran);
ajusterEcran();

// ---------- Personnage : capsule provisoire, remplacée par la mascotte une fois chargée ----------
const joueur = new THREE.Group();
const matJoueur = new THREE.MeshStandardMaterial({ color: 0xff7a10, roughness: 0.6 });
const corps = new THREE.Mesh(new THREE.CapsuleGeometry(RAYON, HAUTEUR - 2 * RAYON, 6, 16), matJoueur);
corps.position.y = HAUTEUR / 2;
const nez = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.2), new THREE.MeshStandardMaterial({ color: 0x333333 }));
nez.position.set(0, HAUTEUR * 0.75, -RAYON); // l'avant du personnage est -z local
joueur.add(corps, nez);
joueur.position.set(DEPART.est, 0, -DEPART.nord);
scene.add(joueur);

// Mascotte : modèle avec squelette et cycle de marche (Meshy). Mise à l'échelle HAUTEUR, pieds à y = 0,
// face vers -z local (le modèle regarde +z). Le déplacement du bassin contenu dans l'animation est retiré :
// c'est le code du jeu qui avance le personnage.
const pivotMascotte = new THREE.Group();
let mascotte = null, melangeur = null, marche = null, phaseRepos = 0;
// Cadence des pas (ARTISTIC) : le cycle mesuré avance d'environ 0,6 m/s à vitesse 1. Le jouer à la vitesse
// exacte du jeu (4 à 7 m/s) donnerait des jambes floues : on accélère moins, au prix d'un léger glissement.
const CADENCE = 1.6, CADENCE_MIN = 0.8, CADENCE_MAX = 4.5;
new GLTFLoader().load(GLB_MASCOTTE, g => {
  const m = g.scene;
  m.getObjectByName('Icosphere')?.removeFromParent(); // aide technique livrée avec le rig, à ne pas afficher
  m.traverse(o => { if (o.isSkinnedMesh) o.frustumCulled = false; if (o.isMesh) o.castShadow = true; });
  const boite = new THREE.Box3().setFromObject(m);
  const taille = boite.getSize(new THREE.Vector3());
  const e = HAUTEUR / taille.y;
  m.scale.setScalar(e);
  m.position.set(-(boite.min.x + taille.x / 2) * e, -boite.min.y * e, -(boite.min.z + taille.z / 2) * e);
  pivotMascotte.rotation.y = Math.PI;
  pivotMascotte.add(m);
  joueur.remove(corps, nez);
  joueur.add(pivotMascotte);
  mascotte = m;

  const clip = g.animations[0];
  if (clip) {
    const piste = clip.tracks.find(t => /Hips\.position$/.test(t.name));
    if (piste) {
      // Avancée du bassin neutralisée (x et z constants) : c'est le jeu qui déplace le personnage.
      const v = piste.values, n = v.length / 3;
      for (let i = 0; i < n; i++) { v[i * 3] = v[0]; v[i * 3 + 2] = v[2]; }
    }
    melangeur = new THREE.AnimationMixer(m);
    marche = melangeur.clipAction(clip);
    marche.play();
    marche.setEffectiveWeight(0);
  }
  console.log(`[GMC] mascotte chargée, animation : ${clip ? clip.name : 'aucune'}`);
}, undefined, err => console.error('[GMC] mascotte non chargée, capsule conservée', err));

function animerMascotte(dt, vitesse) {
  if (!mascotte) return;
  if (marche) {
    const cible = vitesse > 0.01 ? 1 : 0;
    const poids = marche.getEffectiveWeight();
    marche.setEffectiveWeight(poids + (cible - poids) * Math.min(1, dt * 10));
    marche.timeScale = vitesse > 0.01 ? THREE.MathUtils.clamp(vitesse / CADENCE, CADENCE_MIN, CADENCE_MAX) : 1;
    melangeur.update(dt);
  }
  phaseRepos += dt * 2; // respiration légère à l'arrêt
  pivotMascotte.scale.y = vitesse > 0.01 ? 1 : 1 + Math.sin(phaseRepos) * 0.012;
}

// ---------- Collisions 2D : pieds de murs extraits des maillages COL_* ----------
const CELLULE = 8;
const grille = new Map();
const murs = [];

function cle(i, j) { return i + ',' + j; }

function indexerSegment(ax, az, bx, bz) {
  const s = { ax, az, bx, bz };
  murs.push(s);
  const i0 = Math.floor(Math.min(ax, bx) / CELLULE), i1 = Math.floor(Math.max(ax, bx) / CELLULE);
  const j0 = Math.floor(Math.min(az, bz) / CELLULE), j1 = Math.floor(Math.max(az, bz) / CELLULE);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const k = cle(i, j);
    if (!grille.has(k)) grille.set(k, []);
    grille.get(k).push(s);
  }
}

function extraireMurs(mesh) {
  mesh.updateMatrixWorld(true);
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  const idx = geo.index;
  const n = idx ? idx.count : pos.count;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3();
  for (let t = 0; t < n; t += 3) {
    const ia = idx ? idx.getX(t) : t, ib = idx ? idx.getX(t + 1) : t + 1, ic = idx ? idx.getX(t + 2) : t + 2;
    a.fromBufferAttribute(pos, ia).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(pos, ib).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(pos, ic).applyMatrix4(mesh.matrixWorld);
    ab.subVectors(b, a); ac.subVectors(c, a);
    const normale = ab.clone().cross(ac);
    const lg = normale.length();
    if (lg < 1e-9 || Math.abs(normale.y / lg) > 0.1) continue; // garder les faces verticales
    const bas = [a, b, c].filter(v => v.y < 0.05);
    if (bas.length === 2) indexerSegment(bas[0].x, bas[0].z, bas[1].x, bas[1].z);
  }
}

function resoudreCollisions(p) {
  for (let iter = 0; iter < 3; iter++) {
    const i = Math.floor(p.x / CELLULE), j = Math.floor(p.z / CELLULE);
    const vus = new Set();
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const liste = grille.get(cle(i + di, j + dj));
      if (!liste) continue;
      for (const s of liste) {
        if (vus.has(s)) continue;
        vus.add(s);
        const sx = s.bx - s.ax, sz = s.bz - s.az;
        const l2 = sx * sx + sz * sz;
        let u = l2 > 0 ? ((p.x - s.ax) * sx + (p.z - s.az) * sz) / l2 : 0;
        u = Math.max(0, Math.min(1, u));
        const qx = s.ax + u * sx, qz = s.az + u * sz;
        const dx = p.x - qx, dz = p.z - qz;
        const d = Math.hypot(dx, dz);
        if (d < RAYON && d > 1e-6) {
          p.x += dx / d * (RAYON - d);
          p.z += dz / d * (RAYON - d);
        }
      }
    }
  }
}

// ---------- Contrôles (T39) : deux manettes fixes et visibles ----------
// Gauche : déplacer la mascotte. Droite : tourner et incliner la caméra. Boutons + et - : distance.
// Ordinateur : clavier (ZQSD ou flèches) pour marcher, glisser la souris sur la scène pour la caméra.
const entree = { x: 0, y: 0, course: false };
const camStick = { x: 0, y: 0 };
const touches = new Set();
const VITESSE_CAP = 110, VITESSE_INCL = 45; // degrés par seconde, manette caméra à fond

function manette(id, sortie, avecCourse) {
  const base = document.getElementById(id), tete = base.querySelector('.tete');
  let doigt = null;
  const lire = e => {
    const r = base.getBoundingClientRect(), R = r.width / 2;
    if (!R) return relacher(); // manette masquée (dialogue, fin de partie) : ne pas diviser par zéro
    let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R;
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    sortie.x = dx; sortie.y = -dy;
    if (avecCourse) { // T45 : on court dès la moitié de la manette, à pleine vitesse (avant : 92 %, trop dur au pouce)
      sortie.course = m >= 0.5;
      if (sortie.course) { const n = Math.hypot(dx, dy); sortie.x = dx / n; sortie.y = -dy / n; }
    }
    tete.style.transform = `translate(${dx * R * 0.55}px, ${dy * R * 0.55}px)`;
  };
  base.addEventListener('pointerdown', e => { doigt = e.pointerId; base.setPointerCapture(doigt); base.classList.add('actif'); lire(e); e.preventDefault(); });
  base.addEventListener('pointermove', e => { if (e.pointerId === doigt) lire(e); });
  function relacher() {
    doigt = null; sortie.x = sortie.y = 0; if (avecCourse) sortie.course = false;
    tete.style.transform = ''; base.classList.remove('actif');
  }
  const fin = e => { if (e.pointerId === doigt) relacher(); };
  base.addEventListener('pointerup', fin); base.addEventListener('pointercancel', fin);
  base.addEventListener('lostpointercapture', fin);
  return relacher;
}
const manettes = [manette('stickMarche', entree, true), manette('stickCam', camStick, false)];
const zoom = d => { cam.distance = Math.max(4, Math.min(16, cam.distance + d)); };
document.getElementById('zoomPlus').addEventListener('click', () => zoom(-1.5));
document.getElementById('zoomMoins').addEventListener('click', () => zoom(1.5));

// souris (ordinateur uniquement) : glisser sur la scène pour tourner la caméra, molette pour la distance
const canvas = renderer.domElement;
let souris = null;
canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { souris = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', e => {
  if (!souris || e.pointerType !== 'mouse') return;
  cam.cap += (e.clientX - souris.x) * cam.sensibilite;
  cam.inclinaison = Math.max(5, Math.min(70, cam.inclinaison + (e.clientY - souris.y) * cam.sensibilite));
  souris = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointerup', () => { souris = null; });
canvas.addEventListener('wheel', e => { zoom(Math.sign(e.deltaY)); e.preventDefault(); }, { passive: false });
window.addEventListener('keydown', e => touches.add(e.code));
window.addEventListener('keyup', e => touches.delete(e.code));
window.addEventListener('blur', () => touches.clear());

function lireClavier() {
  let x = 0, y = 0;
  if (touches.has('KeyW') || touches.has('ArrowUp')) y += 1;   // KeyW = touche Z sur clavier AZERTY
  if (touches.has('KeyS') || touches.has('ArrowDown')) y -= 1;
  if (touches.has('KeyD') || touches.has('ArrowRight')) x += 1;
  if (touches.has('KeyA') || touches.has('ArrowLeft')) x -= 1; // KeyA = touche Q sur AZERTY
  return { x, y, course: touches.has('ShiftLeft') || touches.has('ShiftRight') };
}
const commandes = document.getElementById('commandes');

// ---------- Boucle ----------
const obstaclesCamera = [];
const rayon = new THREE.Raycaster();
const horloge = new THREE.Clock();
const infos = document.getElementById('infos');
let fps = 60, capJoueur = THREE.MathUtils.degToRad(DEPART.cap), jeu = null, decor = null, reperes = null, noel = null, carte = null, pnj = null;
const debug = new URLSearchParams(location.search).has('debug');
let numero = 0;
const traits = document.getElementById('vitesse');
const trainee = creerTrainee();
if (debug) document.getElementById('infos').classList.remove('cache');

function creerTrainee() { // poussière dorée laissée pendant le coup de vitesse
  const N = 36, pos = new Float32Array(N * 3).fill(-50), col = new Float32Array(N * 3), vie = new Float32Array(N);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.5, map: textureRonde(0.1), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  let k = 0, acc = 0;
  return { maj(dt, p, force) {
    if (force < 0.05 && !pts.visible) return;
    acc += dt;
    if (force > 0.3 && acc > 0.02) {
      acc = 0; vie[k] = 0.7;
      pos.set([p.x + (Math.random() - 0.5) * 0.7, 0.15 + Math.random() * 0.8, p.z + (Math.random() - 0.5) * 0.7], k * 3);
      k = (k + 1) % N;
    }
    let vivants = 0;
    for (let i = 0; i < N; i++) {
      vie[i] = Math.max(0, vie[i] - dt); if (vie[i] > 0) vivants++;
      const f = vie[i] / 0.7; col.set([f, 0.72 * f, 0.12 * f], i * 3);
    }
    pts.visible = vivants > 0 || force > 0.3;
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  } };
}

function boucle() {
  const dt = Math.min(horloge.getDelta(), 0.05);
  fps += ((dt > 0 ? 1 / dt : 60) - fps) * 0.05;

  const k = lireClavier();
  const libre = !jeu || !jeu.enPause; // pas de déplacement sur les écrans de menu et de fin
  const ix = libre ? (k.x || entree.x) : 0, iy = libre ? (k.y || entree.y) : 0;
  const course = k.course || entree.course;
  // manette caméra : vitesse proportionnelle à l'inclinaison de la manette
  cam.cap += camStick.x * VITESSE_CAP * dt;
  cam.inclinaison = Math.max(5, Math.min(70, cam.inclinaison - camStick.y * VITESSE_INCL * dt));
  if (!libre && !commandes.classList.contains('cache')) for (const relacher of manettes) relacher(); // pouce encore posé
  commandes.classList.toggle('cache', !libre);
  const c = THREE.MathUtils.degToRad(cam.cap);
  const avant = { x: Math.sin(c), z: -Math.cos(c) }, droite = { x: Math.cos(c), z: Math.sin(c) };
  let dx = avant.x * iy + droite.x * ix, dz = avant.z * iy + droite.z * ix;
  const m = Math.hypot(dx, dz);
  if (m > 1) { dx /= m; dz /= m; }

  if (m > 0.01) {
    const v = (course ? VITESSE_COURSE : VITESSE_MARCHE) * (jeu ? jeu.vitesse : 1) * dt;
    const pas = Math.max(1, Math.ceil(v * Math.min(m, 1) / 0.15)); // sous-pas : ne pas traverser un mur
    for (let s = 0; s < pas; s++) {
      joueur.position.x += dx * v / pas;
      joueur.position.z += dz * v / pas;
      resoudreCollisions(joueur.position);
    }
    const cible = Math.atan2(-dx, -dz);
    let diff = cible - capJoueur;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    capJoueur += diff * Math.min(1, 12 * dt);
    joueur.rotation.y = capJoueur;
  }
  animerMascotte(dt, m > 0.01 ? (course ? VITESSE_COURSE : VITESSE_MARCHE) * (jeu ? jeu.vitesse : 1) * Math.min(m, 1) : 0);

  if (pnj) pnj.maj(dt, joueur);
  if (jeu) jeu.maj(dt);
  if (decor) decor.maj(joueur.position);
  numero++;
  renderer.shadowMap.needsUpdate = numero % 2 === 0;
  if (numero % 15 === 0) masquerLoin(joueur.position);
  mesurerQualite(jeu && !jeu.enPause);
  // coup de vitesse : le champ s'élargit, traînée dorée derrière la mascotte, traits de vitesse à l'écran
  const cibleElan = jeu && jeu.vitesse > 1 && m > 0.01 ? 1 : 0;
  if (Math.abs(cibleElan - elan) > 0.002) {
    elan += (cibleElan - elan) * Math.min(1, dt * 6);
    camera.fov = fovBase + elan * 14; camera.updateProjectionMatrix();
    traits.style.opacity = elan.toFixed(2); traits.classList.toggle('actif', elan > 0.05);
  }
  trainee.maj(dt, joueur.position, elan);
  if (reperes) reperes.maj(dt, joueur.position);
  if (noel) noel.maj(dt);
  if (carte) carte.maj(dt);

  // Caméra troisième personne, rapprochée si un bâtiment masque le personnage.
  const i = THREE.MathUtils.degToRad(cam.inclinaison);
  const versCam = new THREE.Vector3(-Math.sin(c) * Math.cos(i), Math.sin(i), Math.cos(c) * Math.cos(i));
  const pivot = joueur.position.clone().add(new THREE.Vector3(0, cam.visee, 0));
  let d = cam.distance;
  if (obstaclesCamera.length) {
    rayon.set(pivot, versCam);
    rayon.far = cam.distance;
    const h = rayon.intersectObjects(obstaclesCamera, false)[0];
    if (h) d = Math.max(h.distance - 0.3, 0.6);
  }
  camera.position.copy(pivot).addScaledVector(versCam, d);
  camera.lookAt(pivot);

  const p = joueur.position;
  if (debug) {
  const lat = LAT0 + (-p.z) / M_LAT, lon = LON0 + p.x / M_LON;
  infos.textContent =
    'Prototype Lumumba : blockout OSM, hauteurs 6 m (APPROXIMATE)\n' +
    (mascotte ? 'Mascotte GMC (modèle généré, à valider)\n' : 'Chargement de la mascotte...\n') +
    `est ${p.x.toFixed(1)} m, nord ${(-p.z).toFixed(1)} m\n` +
    `≈ ${lat.toFixed(6)}, ${lon.toFixed(6)} (APPROXIMATE)\n` +
    `${Math.round(fps)} images/s, finesse ${renderer.getPixelRatio()}, ${renderer.info.render.calls} dessins`;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(boucle);
}

new GLTFLoader().load(GLB, async gltf => {
  await chargerIcones(); // police Lilita One et icônes Phosphor avant toute interface
  const racine = gltf.scene;
  let nbVis = 0, nbCol = 0;
  racine.traverse(o => {
    if (!o.isMesh) return;
    if (o.name.startsWith('COL_')) {
      o.visible = false;
      extraireMurs(o);
      if (o.name === 'COL_BATIMENTS') obstaclesCamera.push(o);
      nbCol++;
    } else {
      // Le sol est à y = 0 et certaines routes aussi : on recule le sol pour éviter le scintillement.
      if (o.name.startsWith('VIS_TERRAIN')) {
        o.material.polygonOffset = true;
        o.material.polygonOffsetFactor = 2;
        o.material.polygonOffsetUnits = 2;
      }
      if (o.name.startsWith('VIS_ROUTES_SECONDAIRES')) {
        o.material.polygonOffset = true;
        o.material.polygonOffsetFactor = 1;
        o.material.polygonOffsetUnits = 1;
      }
      nbVis++;
    }
  });
  scene.add(racine);
  window.GMC = { scene, renderer, camera, joueur, cam, murs, get marche() { return marche; } }; // inspection depuis la console du navigateur
  racine.updateMatrixWorld(true);
  console.log(`[GMC] blockout chargé : ${nbVis} maillages visuels, ${nbCol} collisions, ${murs.length} segments de murs`);
  document.getElementById('chargement').remove();
  decor = creerDecor({ scene, renderer, racine, ajouterMur: indexerSegment, depart: joueur.position.clone() });
  try {
    reperes = await creerReperes({ scene, murs, surRoute: decor.surRoute, surBatiment: decor.surBatiment });
  } catch (e) { console.error('[GMC] repères non chargés', e); }
  let gare = null;
  try {
    ({ gare } = await creerDetails({ scene, racine, surRoute: decor.surRoute, surBatiment: decor.surBatiment,
      ajouterMur: indexerSegment, depart: joueur.position.clone() }));
  } catch (e) { console.error('[GMC] détails du décor non chargés', e); }
  try {
    noel = creerNoel({ scene, renderer, decor, gare, ajouterMur: indexerSegment });
  } catch (e) { console.error('[GMC] ambiance de Noël non chargée', e); }
  try {
    pnj = await creerPnj({ scene, murs, depart: joueur.position.clone(), surRoute: decor.surRoute, camera });
    window.GMC.pnj = pnj;
  } catch (e) { console.error('[GMC] passants et voitures non chargés', e); }
  jeu = creerJeu({
    scene, joueur, murs, pnj, modeles: pnj ? { tonton: pnj.fabriquerTonton } : {},
    replacer: () => { // retour au départ au début de chaque niveau
      joueur.position.set(DEPART.est, 0, -DEPART.nord);
      capJoueur = THREE.MathUtils.degToRad(DEPART.cap);
      joueur.rotation.y = capJoueur;
      cam.cap = DEPART.cap;
      cam.inclinaison = 30; cam.distance = 11; // vue de départ à hauteur moyenne, ni trop près ni trop loin
    },
  });
  window.GMC.jeu = jeu;
  try {
    carte = await creerCarte({ joueur, cam, getJeu: () => jeu, reperes });
    window.GMC.carte = carte;
  } catch (e) { console.error('[GMC] carte non chargée', e); }
  boucle();
}, undefined, err => {
  document.getElementById('chargement').textContent =
    'Impossible de charger le quartier (' + GLB + '). Ouvrir la page via un serveur local, pas en double-cliquant le fichier.';
  console.error(err);
});
