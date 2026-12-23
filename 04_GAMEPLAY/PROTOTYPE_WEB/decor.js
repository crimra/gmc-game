// GAME GMC, habillage du décor Lumumba (T32) : couleurs, matières, lumière, ciel, végétation, mobilier.
// Règle AGENTS.md : la géométrie OSM (rues, empreintes, rail) n'est ni déplacée ni complétée.
// Tout ce qui est ajouté ici est ARTISTIC : couleurs, motifs de fenêtres, arbres, lampadaires et leurs positions.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { decouper, TACTILE } from './fluidite.js';

// ---------- Palettes (ARTISTIC) ----------
// Façades : tons chauds et pastel, courants dans les villes côtières d'Afrique centrale. Pas de rouge vif.
// Palette reprise des planches de concept Lumumba (01_REFERENCES/CONCEPT/LUMUMBA) : beiges, crèmes, jaune pâle, pêche, bleu ciel.
const FACADES = [0xf1d9a8, 0xf6ead0, 0xf0d37a, 0xefc29a, 0xbcd6e6, 0xf4f1ea, 0xe9cf9b, 0xf2e2b6, 0xf3c9a0, 0xd8e6cf];
const FACADES_NOMMES = 0xf5ecd7;
const SABLE = [0xd9c49b, 0xc7ae82], ASPHALTE = [0x55585c, 0x47494d], VOIE_SECONDAIRE = [0x77706a, 0x66605a];
const BALLAST = [0x7a6e62, 0x5f554c];

function alea(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Ambiance du soir (T35) : 0 = jour, 1 = soir de Noël. Partagé par les matières qui allument leurs fenêtres.
export const NUIT = { value: 0 };

// ---------- Morceaux de shader communs ----------
const BRUIT = `
  varying vec3 vWPos; varying vec3 vWNor;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
`;
function avecMonde(shader, extraVertex = '') {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWNor;' + extraVertex)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vWNor = normalize(mat3(modelMatrix) * objectNormal);`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + BRUIT);
}

// Sol, routes, rail : couleur de base modulée par un bruit à grande et petite échelle.
function materiauSol(c1, c2, echelle, grain) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  m.onBeforeCompile = sh => {
    avecMonde(sh);
    sh.uniforms.c1 = { value: new THREE.Color(c1) };
    sh.uniforms.c2 = { value: new THREE.Color(c2) };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 c1; uniform vec3 c2;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float n = bruit(vWPos.xz * ${echelle.toFixed(3)}) * 0.7 + bruit(vWPos.xz * ${(echelle * 7).toFixed(3)}) * 0.3;
        float g = bruit(vWPos.xz * ${grain.toFixed(2)});
        diffuseColor.rgb = mix(c1, c2, n) * (0.93 + 0.14 * g);`);
  };
  return m;
}

// Bâtiments : couleur par bâtiment (attribut color), toit en tôle, fenêtres, soubassement, corniche.
function materiauBatiment() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uNuit = NUIT;
    avecMonde(sh, '\nattribute float aToit; varying float vToit;');
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvToit = aToit;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vToit; uniform float uNuit;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.68, 0.32) * gmcLum * uNuit * 0.55;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gmcLum = 0.0;
        vec3 c = diffuseColor.rgb;
        if (vWNor.y > 0.5) {
          if (vToit < 0.4) {                                                     // tuiles terre cuite (planche)
            c = vec3(0.72, 0.36, 0.24) * (0.85 + 0.15 * step(0.3, fract(vWPos.z * 3.0)));
          } else {                                                               // toit terrasse ou tôle claire
            c = mix(vec3(0.86, 0.84, 0.80), vec3(0.62, 0.64, 0.64), step(0.75, vToit));
          }
          c *= 0.85 + 0.15 * bruit(vWPos.xz * 0.4);
        } else {
          float u = abs(vWNor.x) > abs(vWNor.z) ? vWPos.z : vWPos.x;
          float y = vWPos.y, fu = fract(u / 3.2), fy = fract(y / 3.0);
          float fen = step(0.32, fu) * step(fu, 0.68) * step(0.30, fy) * step(fy, 0.80);
          float cad = step(0.27, fu) * step(fu, 0.73) * step(0.26, fy) * step(fy, 0.84) - fen;
          float rez = step(y, 3.0);
          vec3 vitre = mix(vec3(0.22, 0.30, 0.34), vec3(0.32, 0.40, 0.36), vToit);  // vitre ou volet
          c = mix(c, c * 0.72, cad);
          float boutique = step(0.5, fract(vToit * 7.0));                        // un bâtiment sur deux a des boutiques
          c = mix(c, vitre, fen * (1.0 - rez) + fen * rez * (1.0 - boutique) * (1.0 - step(0.5, fract(u / 9.6))));
          float vitrine = rez * boutique * step(0.12, fract(u / 4.0)) * step(fract(u / 4.0), 0.88) * step(0.25, y) * step(y, 2.4);
          c = mix(c, vec3(0.20, 0.24, 0.27), vitrine);
          float allume = step(0.5, h21(vec2(floor(u / 3.2), floor(y / 3.0)) + vToit * 17.0));   // le soir, une fenêtre sur deux est allumée
          gmcLum = max(fen * allume * (1.0 - rez), vitrine * 0.8);
          vec3 store = fract(vToit * 13.0) < 0.33 ? vec3(0.80, 0.25, 0.20) : (fract(vToit * 13.0) < 0.66 ? vec3(0.17, 0.45, 0.75) : vec3(0.18, 0.50, 0.25));
          c = mix(c, store, rez * boutique * step(2.45, y) * step(y, 2.95));      // bandeau de store coloré
          c *= mix(1.0, 0.78, step(y, 0.45));                                      // soubassement
          c = mix(c, vec3(0.97, 0.96, 0.93), step(5.6, y) * 0.7);                 // corniche
          c *= 0.94 + 0.06 * bruit(vec2(u, y) * 1.3);                              // usure
        }
        diffuseColor.rgb = c;`);
  };
  return m;
}

// Composantes connexes d'un maillage fusionné : un bâtiment = une couleur.
function colorerParBatiment(mesh, palette, graine) {
  let geo = mesh.geometry;
  const pos = geo.attributes.position, n = pos.count;
  const parent = new Int32Array(n).map((_, i) => i);
  const trouver = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const unir = (a, b) => { a = trouver(a); b = trouver(b); if (a !== b) parent[a] = b; };
  const cles = new Map();
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(pos.getX(i) * 50)},${Math.round(pos.getY(i) * 50)},${Math.round(pos.getZ(i) * 50)}`;
    if (cles.has(k)) unir(i, cles.get(k)); else cles.set(k, i);
  }
  const idx = geo.index;
  const nt = idx ? idx.count : n;
  for (let t = 0; t < nt; t += 3) {
    const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, c = idx ? idx.getX(t + 2) : t + 2;
    unir(a, b); unir(b, c);
  }
  const r = alea(graine), choix = new Map();
  const couleurs = new Float32Array(n * 3), toits = new Float32Array(n);
  const coul = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const racine = trouver(i);
    if (!choix.has(racine)) choix.set(racine, { c: Array.isArray(palette) ? palette[Math.floor(r() * palette.length)] : palette, t: r() });
    const ch = choix.get(racine);
    coul.setHex(ch.c).convertSRGBToLinear();
    couleurs.set([coul.r, coul.g, coul.b], i * 3);
    toits[i] = ch.t;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
  geo.setAttribute('aToit', new THREE.BufferAttribute(toits, 1));
  return choix.size;
}

// ---------- Ciel ----------
function creerCiel() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { haut: { value: new THREE.Color(0x3d86d1) }, horizon: { value: new THREE.Color(0xd6ebf5) } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 haut; uniform vec3 horizon; varying vec3 vD;
      void main(){ float h = clamp(vD.y, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, haut, pow(h, 0.55)), 1.0);
      #include <colorspace_fragment>
      }`,
  });
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12), m);
  ciel.frustumCulled = false;
  ciel.renderOrder = -1;
  return ciel;
}

// ---------- Modèles de végétation et de mobilier (low poly, instanciés) ----------
function geoPalmier() {
  const tronc = new THREE.CylinderGeometry(0.12, 0.2, 6.5, 6, 4);
  tronc.translate(0, 3.25, 0);
  const p = tronc.attributes.position; // légère courbure du tronc
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.pow(p.getY(i) / 6.5, 2) * 0.6);
  tronc.computeVertexNormals();
  const palmes = [];
  for (let k = 0; k < 8; k++) {
    const f = new THREE.ConeGeometry(0.35, 3.2, 4, 1);
    f.scale(0.15, 1, 1);                     // palme plate, largeur horizontale
    f.translate(0, 1.6, 0);
    f.rotateZ(-Math.PI / 2 - 0.15 - (k % 2) * 0.3); // vers l'extérieur, qui retombe
    f.rotateY((k / 8) * Math.PI * 2);
    f.translate(0.6, 6.4, 0);
    palmes.push(f);
  }
  return { tronc, feuilles: mergeGeometries(palmes) };
}
function geoArbre() {
  const tronc = new THREE.CylinderGeometry(0.18, 0.28, 2.6, 6);
  tronc.translate(0, 1.3, 0);
  const boules = [[0, 3.6, 0, 1.9], [1.1, 3.2, 0.4, 1.3], [-1.0, 3.3, -0.3, 1.4], [0.2, 4.4, -0.6, 1.2]].map(([x, y, z, r]) => {
    const g = new THREE.IcosahedronGeometry(r, 1); g.translate(x, y, z); return g;
  });
  return { tronc, feuilles: mergeGeometries(boules) };
}
function geoLampadaire() {
  const mat = new THREE.CylinderGeometry(0.06, 0.09, 5.5, 6); mat.translate(0, 2.75, 0);
  const bras = new THREE.BoxGeometry(1.0, 0.07, 0.07); bras.translate(0.45, 5.4, 0);
  const tete = new THREE.BoxGeometry(0.45, 0.12, 0.22); tete.translate(0.9, 5.33, 0);
  return { tronc: mergeGeometries([mat, bras]), feuilles: tete };
}

function instancier(scene, geos, matTronc, matFeuilles, places, couleursFeuilles, r) {
  const n = places.length;
  const a = new THREE.InstancedMesh(geos.tronc, matTronc, n);
  const b = new THREE.InstancedMesh(geos.feuilles, matFeuilles, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), c = new THREE.Color();
  places.forEach((p, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rot ?? r() * Math.PI * 2);
    const e = p.echelle ?? 0.85 + r() * 0.35;
    s.set(e, e, e);
    m.compose(new THREE.Vector3(p.x, 0, p.z), q, s);
    a.setMatrixAt(i, m); b.setMatrixAt(i, m);
    if (couleursFeuilles) b.setColorAt(i, c.setHex(couleursFeuilles[Math.floor(r() * couleursFeuilles.length)]));
  });
  for (const o of [a, b]) { o.castShadow = true; o.receiveShadow = true; scene.add(...decouper(o, 90)); }
}

// ---------- Classement 2D du sol : bâtiment, route, rail, libre ----------
function grilleTriangles(meshes, filtreHaut) {
  const C = 10, g = new Map(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const mesh of meshes) {
    mesh.updateMatrixWorld(true);
    const pos = mesh.geometry.attributes.position, idx = mesh.geometry.index;
    const nt = idx ? idx.count : pos.count;
    for (let t = 0; t < nt; t += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, idx ? idx.getX(t + k) : t + k).applyMatrix4(mesh.matrixWorld);
      if (filtreHaut && Math.min(v[0].y, v[1].y, v[2].y) < 1) continue; // toits seulement (empreintes)
      const tri = [v[0].x, v[0].z, v[1].x, v[1].z, v[2].x, v[2].z];
      const ny = (v[1].x - v[0].x) * (v[2].z - v[0].z) - (v[1].z - v[0].z) * (v[2].x - v[0].x);
      if (Math.abs(ny) < 1e-6) continue;
      const i0 = Math.floor(Math.min(tri[0], tri[2], tri[4]) / C), i1 = Math.floor(Math.max(tri[0], tri[2], tri[4]) / C);
      const j0 = Math.floor(Math.min(tri[1], tri[3], tri[5]) / C), j1 = Math.floor(Math.max(tri[1], tri[3], tri[5]) / C);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const k = i + ',' + j; if (!g.has(k)) g.set(k, []); g.get(k).push(tri);
      }
    }
  }
  return (x, z) => {
    for (const t of g.get(Math.floor(x / C) + ',' + Math.floor(z / C)) || []) {
      const d1 = (x - t[2]) * (t[1] - t[3]) - (t[0] - t[2]) * (z - t[3]);
      const d2 = (x - t[4]) * (t[3] - t[5]) - (t[2] - t[4]) * (z - t[5]);
      const d3 = (x - t[0]) * (t[5] - t[1]) - (t[4] - t[0]) * (z - t[1]);
      if (!(((d1 < 0) || (d2 < 0) || (d3 < 0)) && ((d1 > 0) || (d2 > 0) || (d3 > 0)))) return true;
    }
    return false;
  };
}

// ---------- Point d'entrée ----------
export function creerDecor({ scene, renderer, racine, ajouterMur, depart }) {
  // Rendu
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = TACTILE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

  // Lumière : soleil chaud et haut (Pointe-Noire, 4° sud), ombres autour du joueur seulement.
  let soleil = null, hemi = null;
  scene.traverse(o => { if (o.isDirectionalLight) soleil = o; if (o.isHemisphereLight) hemi = o; });
  hemi.color.setHex(0xcfe6ff); hemi.groundColor.setHex(0xb89a70); hemi.intensity = 1.1;
  soleil.color.setHex(0xfff0d8); soleil.intensity = 2.6;
  const DIR_SOLEIL = new THREE.Vector3(0.5, 1, -0.3).normalize(); // soleil côté façade de la gare (ARTISTIC)
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(1024, 1024);
  Object.assign(soleil.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 260 });
  soleil.shadow.bias = -0.0006;
  soleil.shadow.normalBias = 0.03;
  scene.add(soleil.target);

  scene.background = null;
  const ciel = creerCiel();
  scene.add(ciel);
  scene.fog.color.setHex(0xd6ebf5);
  scene.fog.near = 140; scene.fog.far = 520;

  // Matières
  const batiments = [], routes = [];
  let terrain = null, rail = null, nbBat = 0;
  const matBat = materiauBatiment();
  racine.traverse(o => {
    if (!o.isMesh || o.name.startsWith('COL_')) return;
    const offset = o.material.polygonOffset ? { f: o.material.polygonOffsetFactor, u: o.material.polygonOffsetUnits } : null;
    if (o.name.startsWith('VIS_BATIMENTS') || o.name.startsWith('VIS_BAT_NOMME')) {
      nbBat += colorerParBatiment(o, o.name.startsWith('VIS_BAT_NOMME') ? FACADES_NOMMES : FACADES, 25);
      o.material = matBat;
      o.castShadow = o.receiveShadow = true;
      batiments.push(o);
    } else if (o.name.startsWith('VIS_TERRAIN')) {
      o.material = materiauSol(SABLE[0], SABLE[1], 0.035, 1.7); terrain = o;
    } else if (o.name.startsWith('VIS_ROUTES_PRINCIPALES')) {
      o.material = materiauSol(ASPHALTE[0], ASPHALTE[1], 0.08, 3.0); routes.push(o);
    } else if (o.name.startsWith('VIS_ROUTES_SECONDAIRES')) {
      o.material = materiauSol(VOIE_SECONDAIRE[0], VOIE_SECONDAIRE[1], 0.08, 3.0); routes.push(o);
    } else if (o.name.startsWith('VIS_RAIL')) {
      o.material = materiauSol(BALLAST[0], BALLAST[1], 0.3, 6.0); rail = o;
    } else return;
    if (offset) Object.assign(o.material, { polygonOffset: true, polygonOffsetFactor: offset.f, polygonOffsetUnits: offset.u });
    if (!batiments.includes(o)) o.receiveShadow = true;
  });

  // Végétation et mobilier : positions tirées au sort (graine fixe), jamais sur une route, un rail ou un bâtiment.
  const colBat = racine.getObjectByName('COL_BATIMENTS');
  const surBatiment = grilleTriangles([colBat], true);
  const surRoute = grilleTriangles([...routes, ...(rail ? [rail] : [])], false);
  const autour = (x, z, r, test) => {
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (test(x + Math.cos(a) * r, z + Math.sin(a) * r)) return true; }
    return false;
  };
  const r = alea(2512);
  const arbres = [], palmiers = [], lampes = [];
  const loinDe = (liste, x, z, d) => liste.every(p => Math.hypot(p.x - x, p.z - z) >= d);
  const LIMITE = 280;
  for (let essai = 0; essai < 60000; essai++) {
    const x = (r() * 2 - 1) * LIMITE, z = (r() * 2 - 1) * LIMITE;
    if (Math.hypot(x - depart.x, z - depart.z) < 6) continue;
    if (surBatiment(x, z) || surRoute(x, z)) continue;
    const presRoute = autour(x, z, 1.3, surRoute);
    if (presRoute) {
      if (!autour(x, z, 0.6, surRoute) && !autour(x, z, 1.0, surBatiment) && lampes.length < 160 && loinDe(lampes, x, z, 28)) {
        // bras du lampadaire tourné vers la route
        let rot = 0;
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (surRoute(x + Math.cos(a) * 1.3, z + Math.sin(a) * 1.3)) { rot = -a; break; } }
        lampes.push({ x, z, rot, echelle: 1 });
      }
      continue;
    }
    if (autour(x, z, 2.2, surRoute) || autour(x, z, 2.0, surBatiment)) continue;
    if (r() < 0.55) { if (palmiers.length < 260 && loinDe(palmiers, x, z, 7) && loinDe(arbres, x, z, 6)) palmiers.push({ x, z }); }
    else if (arbres.length < 200 && loinDe(arbres, x, z, 10) && loinDe(palmiers, x, z, 6)) arbres.push({ x, z });
  }

  const matTronc = new THREE.MeshStandardMaterial({ color: 0x8b6f52, roughness: 1 });
  const matFeuilles = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
  const matMetal = new THREE.MeshStandardMaterial({ color: 0x5b6266, roughness: 0.6, metalness: 0.4 });
  const matLampe = new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff1c8, emissiveIntensity: 0.6 });
  instancier(scene, geoPalmier(), matTronc, matFeuilles, palmiers, [0x3f8a3a, 0x4e9a3f, 0x5a9e45], r);
  instancier(scene, geoArbre(), matTronc, matFeuilles, arbres, [0x2f6b34, 0x3b7a3a, 0x4d8640], r);
  instancier(scene, geoLampadaire(), matMetal, matLampe, lampes, null, r);

  // Collisions simples : un petit carré autour de chaque tronc ou mât.
  const carre = (x, z, d) => {
    ajouterMur(x - d, z - d, x + d, z - d); ajouterMur(x + d, z - d, x + d, z + d);
    ajouterMur(x + d, z + d, x - d, z + d); ajouterMur(x - d, z + d, x - d, z - d);
  };
  for (const p of palmiers) carre(p.x, p.z, 0.22);
  for (const p of arbres) carre(p.x, p.z, 0.3);
  for (const p of lampes) carre(p.x, p.z, 0.1);

  console.log(`[GMC] décor : ${nbBat} bâtiments colorés, ${palmiers.length} palmiers, ${arbres.length} arbres, ${lampes.length} lampadaires`);

  const versSoleil = new THREE.Vector3(), axeX = new THREE.Vector3(), axeY = new THREE.Vector3();
  return {
    surRoute, surBatiment, lampes, ciel, soleil, hemi, matLampe, DIR_SOLEIL,
    maj(cible) { // le soleil suit le joueur, par pas d'un point entier de la carte d'ombre : les bords ne tremblent pas (T46)
      const pas = 72 / soleil.shadow.mapSize.x;
      versSoleil.copy(DIR_SOLEIL);
      axeX.set(0, 1, 0).cross(versSoleil).normalize(); axeY.crossVectors(versSoleil, axeX);
      const u = Math.round(cible.dot(axeX) / pas) * pas, v = Math.round(cible.dot(axeY) / pas) * pas;
      soleil.target.position.copy(versSoleil).multiplyScalar(cible.dot(versSoleil)).addScaledVector(axeX, u).addScaledVector(axeY, v);
      soleil.position.copy(soleil.target.position).addScaledVector(DIR_SOLEIL, 120);
    },
  };
}
