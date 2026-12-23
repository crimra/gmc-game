// GAME GMC, vie du quartier (T39) : passants animés, gens assis ou qui discutent, voitures qui roulent, réactions à la mascotte.
// Modèles : Quaternius, licence CC0 (assets/pnj, assets/vehicules, voir assets/LISEZMOI.md). Placement et textes : ARTISTIC.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { zonePraticable } from './niveau.js';
import { POLICE } from './icones.js';
import { fusionner, colorer, matiereColoree } from './fluidite.js';

const HUMAINS = ['homme1', 'homme2', 'homme_manches', 'femme', 'femme_casual', 'femme_debardeur', 'femme_robe'];
const VEHICULES = ['taxi', 'voiture1', 'voiture2', 'suv'];
const GEOJSON = '../../02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_local_m.geojson';
const NB_MARCHEURS = 16, NB_IMMOBILES = 10, NB_VOITURES = 12;
const TAILLE = 1.8, LONGUEUR_VOITURE = 4.3;           // mètres (ARTISTIC)
const VITESSE_PIETON = 1.25, VITESSE_VOITURE = 7.5;   // m/s
const DIST_VISIBLE = 85, DIST_REACTION = 3.2;
const VOIE = 1.7; // décalage à droite de l'axe de la route (on roule à droite au Congo)

// Teintes de peau et tissus colorés (inspirés du pagne), tirés au hasard pour chaque passant.
const PEAUX = [0x3a2316, 0x4a2c1b, 0x5b3922, 0x2f1d13, 0x6a4329, 0x41271a];
const TISSUS = [0xe2572b, 0x1e7332, 0xfbb717, 0x2b5fa8, 0x8a2f6b, 0xf2e8d5, 0xc0392b, 0x16697a, 0xf08a24, 0x5b2a86, 0xffffff, 0x2d2d2d];
const CHEVEUX = [0x120c08, 0x1b120c, 0x0d0907];

const REPLIQUES = [
  'Eh, la mascotte GMC !', 'Le 25 a disparu, c\'est grave ça !', 'Courage, retrouve le 25 !',
  'Mes habits de Noël ne servent à rien sans le 25 !', 'Après le 24, le 26 ?! Jamais !', 'Tonton a encore fait un coup…',
  'Ça sent la gaufrette ici !', 'Un petit Goool pour moi ?', 'Joyeux Noël… enfin, bientôt !', 'Vas-y, cours, le temps passe !',
];
const BRAVO = ['Bravo !', 'Il en a trouvé un !', 'Partage, hein !', 'Miam, GMC !'];
const KLAXON = ['Pin pin !', 'Attention petit !', 'Pousse-toi, je suis en retard !'];

const hasard = t => t[Math.floor(Math.random() * t.length)];

function bulle(texte) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `44px ${POLICE}`;
  const l = Math.ceil(g.measureText(texte).width) + 56; c.width = l; c.height = 110;
  g.fillStyle = '#2a1c10'; g.fillRect(0, 0, l, 86); g.beginPath(); g.moveTo(l / 2 - 16, 84); g.lineTo(l / 2, 108); g.lineTo(l / 2 + 16, 84); g.fill();
  g.fillStyle = '#fff8e6'; g.fillRect(6, 6, l - 12, 74);
  g.fillStyle = '#2a1c10'; g.font = `44px ${POLICE}`; g.textBaseline = 'middle'; g.fillText(texte, 28, 45);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  const h = 0.3; s.scale.set(h * l / 110, h, 1); s.renderOrder = 10;
  return s;
}

function oterBulle(o) { // libère aussi la mémoire de l'image, sinon le jeu ralentit au fil de la partie
  o.pivot.remove(o.bulle); o.bulle.material.map.dispose(); o.bulle.material.dispose(); o.bulle = null;
}

function charger(url) {
  return new Promise((ok, ko) => new GLTFLoader().load(url, ok, undefined, ko));
}

// T45 : les 7 morceaux d'un passant (peau, chemise, cheveux...) deviennent un seul maillage, donc un seul dessin.
const C = new THREE.Color();
const MATIERE_PNJ = matiereColoree(0.32);
function unSeulMaillage(objet, modele, couleurDe) {
  const parts = []; objet.traverse(o => { if (o.isMesh) parts.push(o); });
  const a = parts[0];
  const compatible = parts.every(o => o.isSkinnedMesh && !o.material.map && o.bindMatrix.equals(a.bindMatrix)
    && o.skeleton.bones.length === a.skeleton.bones.length
    && o.skeleton.bones.every((b, i) => b === a.skeleton.bones[i] && o.skeleton.boneInverses[i].equals(a.skeleton.boneInverses[i])));
  if (!compatible) return null;
  modele.fusion ??= fusionner(parts, ['position', 'normal', 'skinIndex', 'skinWeight']) || false;
  if (!modele.fusion) return null;
  const m = new THREE.SkinnedMesh(colorer(modele.fusion, couleurDe), MATIERE_PNJ);
  m.bind(a.skeleton, a.bindMatrix); m.castShadow = true; m.frustumCulled = false;
  a.parent.add(m);
  for (const o of parts) o.removeFromParent();
  return m;
}

// Voiture : carrosserie en un seul maillage, phares à part (ils brillent).
const MATIERE_VOITURE = matiereColoree(0, { roughness: 0.45, metalness: 0.15 });
function preparerVoiture(modele) {
  modele.scene.updateMatrixWorld(true);
  const inv = modele.scene.matrixWorld.clone().invert(), corps = [], phares = [];
  modele.scene.traverse(o => { if (o.isMesh) (/Headlights|TailLights/.test(o.material.name) ? phares : corps).push(o); });
  if (corps.some(o => o.material.map)) return;
  const cuits = corps.map(o => ({ material: o.material, geometry: o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)) }));
  const f = fusionner(cuits, ['position', 'normal']);
  if (!f) return;
  for (const o of corps) o.geometry = new THREE.BufferGeometry(), o.visible = false;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(colorer(f, m => m.couleur), MATIERE_VOITURE));
  for (const o of phares) { const p = new THREE.Mesh(o.geometry, o.material); inv.clone().multiply(o.matrixWorld).decompose(p.position, p.quaternion, p.scale); g.add(p); }
  modele.scene = g;
}

// Personnage : clone avec son propre squelette, ses couleurs et ses animations.
function fabriquer(modele, couleurs = {}) {
  const objet = SkeletonUtils.clone(modele.scene);
  const tissu = couleurs.tissu ?? hasard(TISSUS), tissu2 = couleurs.tissu2 ?? hasard(TISSUS);
  const peau = couleurs.peau ?? hasard(PEAUX), cheveux = hasard(CHEVEUX);
  const couleurDe = m => C.setHex(m.nom.startsWith('Skin') ? peau : /^(Shirt|Dress|Jacket|LightJacket)$/.test(m.nom) ? tissu
    : /^(Shirt2|Pants)$/.test(m.nom) ? tissu2 : /^Hair/.test(m.nom) ? cheveux : m.couleur.getHex());
  const corps = unSeulMaillage(objet, modele, couleurDe);
  if (!corps) objet.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.frustumCulled = false;
    o.material = o.material.clone();
    const n = o.material.name;
    if (n.startsWith('Skin')) o.material.color.setHex(peau);
    else if (/^(Shirt|Dress|Jacket|LightJacket)$/.test(n)) o.material.color.setHex(tissu);
    else if (/^(Shirt2|Pants)$/.test(n)) o.material.color.setHex(tissu2);
    else if (/^Hair/.test(n)) o.material.color.setHex(cheveux);
    o.material.roughness = 0.85;
    // un peu de lumière propre : lisibles au crépuscule et à contre-jour
    o.material.emissive = o.material.color.clone(); o.material.emissiveIntensity = n.startsWith('Skin') ? 0.35 : 0.3;
  });
  // hauteur mesurée sur le squelette (la boîte des maillages animés est fausse) : la tête est à ~88 % de la taille
  objet.updateMatrixWorld(true);
  let bas = Infinity, haut = -Infinity; const v = new THREE.Vector3();
  objet.traverse(o => { if (o.isBone) { o.getWorldPosition(v); bas = Math.min(bas, v.y); haut = Math.max(haut, v.y); } });
  const h = (haut - bas) / 0.88, e = (couleurs.taille || TAILLE) / h;
  const pivot = new THREE.Group(); objet.scale.multiplyScalar(e); objet.position.y = -(bas - 0.04 * h) * e;
  pivot.add(objet);
  const mixer = new THREE.AnimationMixer(objet);
  const clips = {};
  for (const a of modele.animations) {
    const cle = a.name.split('|').pop().replace(/^(Man|Female)_/, '');
    clips[cle] = mixer.clipAction(a);
  }
  let courante = null;
  const jouer = (nom, fondu = 0.25) => {
    const a = clips[nom] || clips.Idle; if (!a || a === courante) return;
    a.reset().fadeIn(fondu).play(); if (courante) courante.fadeOut(fondu); courante = a;
  };
  return { pivot, mixer, jouer, corps };
}

export async function creerPnj({ scene, murs, depart, surRoute, camera }) {
  const [humains, vehicules, geo] = await Promise.all([
    Promise.all(HUMAINS.map(n => charger(`assets/pnj/${n}.glb`))),
    Promise.all(VEHICULES.map(n => charger(`assets/vehicules/${n}.glb`))),
    fetch(GEOJSON).then(r => r.json()),
  ]);

  // ---------- Passants : marche de case en case dans la zone praticable (2 m), de préférence hors chaussée ----------
  const cases = zonePraticable(murs, depart).filter(c => c.dMur >= 0.9);
  const libres = new Set(cases);
  for (const c of cases) c.voisins = c.voisins.filter(v => libres.has(v));
  const trottoirs = cases.filter(c => !surRoute(c.x, c.z) && c.voisins.length >= 2);
  const loinDepart = c => Math.hypot(c.x - depart.x, c.z - depart.z) > 6;
  const gens = [];

  function nouveau(etat) {
    const pool = trottoirs.filter(loinDepart);
    const c = pool[Math.floor(Math.random() * pool.length)];
    const p = fabriquer(hasard(humains));
    p.pivot.position.set(c.x, 0, c.z);
    scene.add(p.pivot);
    const g = { ...p, etat, case: c, suivante: null, dir: [0, 0], vitesse: VITESSE_PIETON * (0.8 + Math.random() * 0.4),
      rot: Math.random() * 6.28, attente: 0, bulle: null, bulleT: 0, pause: Math.random() * 6 };
    p.pivot.rotation.y = g.rot;
    if (etat === 'marche') p.jouer('Walk', 0);
    else p.jouer(etat === 'assis' ? 'Sitting' : Math.random() < 0.5 ? 'Idle' : 'Standing', 0);
    if (etat === 'assis') { // tabouret en plastique sous la personne assise
      const tab = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.44, 12),
        new THREE.MeshStandardMaterial({ color: hasard([0x2b5fa8, 0xe2572b, 0x1e7332, 0xf2e8d5]), roughness: 0.6 }));
      tab.position.set(0, 0.22, -0.12); tab.castShadow = true; p.pivot.add(tab);
    }
    p.mixer.setTime(Math.random() * 3);
    gens.push(g);
    return g;
  }
  for (let i = 0; i < NB_MARCHEURS; i++) nouveau('marche');
  // gens qui discutent par deux devant les façades, et quelques-uns assis
  for (let i = 0; i < NB_IMMOBILES; i += 2) {
    const a = nouveau('discute');
    const v = a.case.voisins[0];
    const b = nouveau(Math.random() < 0.35 ? 'assis' : 'discute');
    b.case = v; b.pivot.position.set(v.x + 0.4, 0, v.z + 0.4);
    a.pivot.position.set(v.x - 0.6, 0, v.z - 0.6);
    a.pivot.rotation.y = Math.atan2(b.pivot.position.x - a.pivot.position.x, b.pivot.position.z - a.pivot.position.z);
    b.pivot.rotation.y = a.pivot.rotation.y + Math.PI;
  }

  function prochaineCase(g) {
    const c = g.case, v = c.voisins;
    if (!v.length) return null;
    let meilleur = null, score = -1e9;
    for (const n of v) {
      const dx = n.x - c.x, dz = n.z - c.z;
      const s = (dx * g.dir[0] + dz * g.dir[1]) * 1.5 + (surRoute(n.x, n.z) ? -2.5 : 0) + Math.random() * 1.6;
      if (s > score) { score = s; meilleur = n; }
    }
    return meilleur;
  }

  function parler(g, texte, duree = 3) {
    if (g.bulle) oterBulle(g);
    g.bulle = bulle(texte); g.bulle.position.y = TAILLE + 0.55; g.pivot.add(g.bulle); g.bulleT = duree;
  }

  // ---------- Voitures : suivent l'axe des rues OSM, sur la voie de droite, demi-tour en bout de rue ----------
  const rues = geo.features.filter(f => f.geometry.type === 'LineString' && ['primary', 'tertiary', 'residential', 'unclassified'].includes(f.properties.highway))
    .map(f => {
      const pts = f.geometry.coordinates.map(([x, y]) => new THREE.Vector3(x, 0, -y));
      let L = 0; const cumul = [0];
      for (let i = 1; i < pts.length; i++) { L += pts[i].distanceTo(pts[i - 1]); cumul.push(L); }
      const dMin = Math.min(...pts.map(p => p.distanceTo(depart)));
      return { pts, L, cumul, principale: f.properties.highway === 'primary', dMin };
    }).filter(r => r.L > 30 && r.dMin < 120).sort((a, b) => a.dMin - b.dMin); // les rues les plus proches du départ d'abord
  const surRue = (r, s) => {
    let i = 1; while (i < r.cumul.length - 1 && r.cumul[i] < s) i++;
    const a = r.pts[i - 1], b = r.pts[i], u = (s - r.cumul[i - 1]) / Math.max(1e-6, r.cumul[i] - r.cumul[i - 1]);
    const p = a.clone().lerp(b, Math.min(1, Math.max(0, u))), d = b.clone().sub(a).normalize();
    return { p, d };
  };
  vehicules.forEach(preparerVoiture);
  const voitures = [];
  for (let i = 0; i < NB_VOITURES && rues.length; i++) {
    const r = rues[i % Math.min(5, rues.length)]; // les voitures circulent autour de la mascotte, pas au bout du quartier
    const modele = vehicules[i % vehicules.length];
    const corps = modele.scene.clone(true);
    corps.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.material !== MATIERE_VOITURE) o.material = o.material.clone(); } });
    const boite = new THREE.Box3().setFromObject(corps), t = boite.getSize(new THREE.Vector3());
    const long = Math.max(t.x, t.z), e = LONGUEUR_VOITURE / long;
    corps.scale.setScalar(e);
    if (t.x > t.z) corps.rotation.y = Math.PI / 2; // le modèle doit regarder vers +z local
    corps.position.y = -boite.min.y * e;
    const pivot = new THREE.Group(); pivot.add(corps); scene.add(pivot);
    // phares allumés (crépuscule de Noël)
    corps.traverse(o => { if (o.isMesh && /Headlights|TailLights/.test(o.material.name)) { o.material.emissive = o.material.color.clone(); o.material.emissiveIntensity = 1.6; } });
    voitures.push({ pivot, rue: r, s: Math.random() * r.L, sens: Math.random() < 0.5 ? 1 : -1,
      v: VITESSE_VOITURE * (0.8 + Math.random() * 0.4), vit: 0, arret: 0, bulle: null, bulleT: 0, klaxon: 0 });
  }

  let reactionGlobale = 0, image = 0;
  const champ = new THREE.Frustum(), vue = new THREE.Matrix4(), bulleVue = new THREE.Sphere(new THREE.Vector3(), 1.8);

  function maj(dt, joueur) {
    const px = joueur.position.x, pz = joueur.position.z;
    reactionGlobale -= dt;
    image++;
    champ.setFromProjectionMatrix(vue.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const g of gens) {
      const dx = g.pivot.position.x - px, dz = g.pivot.position.z - pz, d = Math.hypot(dx, dz);
      const vis = d < DIST_VISIBLE;
      bulleVue.center.set(g.pivot.position.x, 1.1, g.pivot.position.z);
      g.pivot.visible = vis && champ.intersectsSphere(bulleVue); // hors écran : il continue sa vie, sans être dessiné
      if (!vis) continue;
      if (g.corps) g.corps.castShadow = d < 16;
      g.retard = (g.retard || 0) + dt;
      if (g.pivot.visible && (d < 25 || (image + gens.indexOf(g)) % 3 === 0)) { g.mixer.update(g.retard); g.retard = 0; } // loin : animé une image sur trois
      if (g.bulle && (g.bulleT -= dt) <= 0) oterBulle(g);
      // on ne traverse pas les passants
      if (d < 0.55 && d > 1e-3) { joueur.position.x = g.pivot.position.x - dx / d * 0.55; joueur.position.z = g.pivot.position.z - dz / d * 0.55; }
      // réaction quand la mascotte passe près
      if (d < DIST_REACTION && g.attente <= 0 && reactionGlobale <= 0 && g.etat !== 'assis') {
        g.attente = 9; reactionGlobale = 2.2; g.etatAvant = g.etat; g.etat = 'salue'; g.salueT = 2.4;
        g.pivot.rotation.y = Math.atan2(-dx, -dz); g.jouer('Clapping'); parler(g, hasard(REPLIQUES));
      }
      g.attente -= dt;
      if (g.etat === 'salue') {
        if ((g.salueT -= dt) <= 0) { g.etat = g.etatAvant; g.jouer(g.etat === 'marche' ? 'Walk' : 'Idle'); }
        continue;
      }
      if (g.etat !== 'marche') continue;
      if (!g.suivante) { g.suivante = prochaineCase(g); if (!g.suivante) continue; }
      const tx = g.suivante.x - g.pivot.position.x, tz = g.suivante.z - g.pivot.position.z, l = Math.hypot(tx, tz);
      if (l < 0.1) { g.dir = [(g.suivante.x - g.case.x) / 2, (g.suivante.z - g.case.z) / 2]; g.case = g.suivante; g.suivante = null; continue; }
      const pas = Math.min(l, g.vitesse * dt);
      g.pivot.position.x += tx / l * pas; g.pivot.position.z += tz / l * pas;
      const cible = Math.atan2(tx, tz); let diff = cible - g.pivot.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      g.pivot.rotation.y += diff * Math.min(1, 8 * dt);
    }

    for (const v of voitures) {
      const { p, d } = surRue(v.rue, v.s);
      const dir = d.multiplyScalar(v.sens), droite = new THREE.Vector3(-dir.z, 0, dir.x);
      const pos = p.addScaledVector(droite, VOIE);
      // freine si la mascotte est devant
      const rx = px - pos.x, rz = pz - pos.z, devant = rx * dir.x + rz * dir.z, cote = Math.abs(rx * droite.x + rz * droite.z);
      const bloque = devant > 0 && devant < 7 && cote < 2.2;
      v.vit += ((bloque ? 0 : v.v) - v.vit) * Math.min(1, (bloque ? 6 : 1.2) * dt);
      if (bloque && v.klaxon <= 0 && Math.hypot(rx, rz) < 6) {
        v.klaxon = 6; if (v.bulle) oterBulle(v);
        v.bulle = bulle(hasard(KLAXON)); v.bulle.position.y = 2.3; v.pivot.add(v.bulle); v.bulleT = 2.2;
      }
      v.klaxon -= dt;
      if (v.bulle && (v.bulleT -= dt) <= 0) oterBulle(v);
      v.s += v.vit * dt * v.sens;
      if (v.s > v.rue.L || v.s < 0) { v.sens *= -1; v.s = Math.min(v.rue.L, Math.max(0, v.s)); }
      v.pivot.position.copy(pos);
      const ang = Math.atan2(dir.x, dir.z); let diff = ang - v.pivot.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      v.pivot.rotation.y += diff * Math.min(1, 6 * dt);
      v.pivot.visible = Math.hypot(pos.x - px, pos.z - pz) < DIST_VISIBLE + 30;
      // la mascotte ne passe pas à travers une voiture
      const lx = px - pos.x, lz = pz - pos.z, av = lx * dir.x + lz * dir.z, co = lx * droite.x + lz * droite.z;
      if (Math.abs(av) < LONGUEUR_VOITURE / 2 + 0.3 && Math.abs(co) < 1.25) {
        const pousse = (co >= 0 ? 1 : -1) * (1.25 - Math.abs(co));
        joueur.position.x += droite.x * pousse; joueur.position.z += droite.z * pousse;
      }
    }
  }

  // Réaction des passants proches à un événement du jeu (biscuit ramassé).
  function reagir(type, ou) {
    let proche = null, dmin = 9;
    for (const g of gens) { const d = g.pivot.position.distanceTo(ou); if (d < dmin && g.etat !== 'assis') { dmin = d; proche = g; } }
    if (!proche) return;
    proche.pivot.rotation.y = Math.atan2(ou.x - proche.pivot.position.x, ou.z - proche.pivot.position.z);
    proche.etatAvant = proche.etat === 'salue' ? proche.etatAvant : proche.etat; proche.etat = 'salue'; proche.salueT = 2;
    proche.jouer('Clapping'); parler(proche, hasard(BRAVO), 2.2);
  }

  // Tonton (jour 3) : en attendant son modèle généré, un passant habillé en boubou marron et or.
  function fabriquerTonton() {
    const p = fabriquer(humains[1], { tissu: 0x7a4a24, tissu2: 0xd9a441, peau: 0x3a2316, taille: 1.85 });
    p.jouer('Walk', 0);
    let mode = 'marche';
    return { objet: p.pivot, maj(dt, m) { if (m !== mode) { mode = m; p.jouer(m === 'course' ? 'Run' : 'Walk'); } p.mixer.update(dt); } };
  }

  console.log(`[GMC] quartier vivant : ${gens.length} passants, ${voitures.length} voitures sur ${rues.length} rues`);
  return { maj, reagir, fabriquerTonton, gens, voitures };
}
