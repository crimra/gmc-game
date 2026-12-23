// GAME GMC, fluidité sur téléphone (T45) : découpage du décor, fusion des maillages, qualité d'image automatique.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TACTILE = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

// Un InstancedMesh qui couvre tout le quartier est dessiné en entier à chaque image. Découpé en carrés de
// `pas` mètres, seuls les morceaux visibles sont dessinés. `portee` : au-delà, le morceau est masqué.
const morceaux = [];
export function decouper(mesh, pas = 80, portee = Infinity) {
  const m = new THREE.Matrix4(), c = new THREE.Color(), groupes = new Map();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    const k = Math.floor(m.elements[12] / pas) + ',' + Math.floor(m.elements[14] / pas);
    if (!groupes.has(k)) groupes.set(k, []);
    groupes.get(k).push(i);
  }
  return [...groupes.values()].map(indices => {
    const o = new THREE.InstancedMesh(mesh.geometry, mesh.material, indices.length);
    indices.forEach((i, n) => {
      mesh.getMatrixAt(i, m); o.setMatrixAt(n, m);
      if (mesh.instanceColor) { mesh.getColorAt(i, c); o.setColorAt(n, c); }
    });
    o.castShadow = mesh.castShadow; o.receiveShadow = mesh.receiveShadow;
    o.computeBoundingSphere();
    if (portee < Infinity) morceaux.push({ o, portee: portee + o.boundingSphere.radius });
    return o;
  });
}
export function masquerLoin(p) {
  for (const { o, portee } of morceaux) o.visible = Math.hypot(o.boundingSphere.center.x - p.x, o.boundingSphere.center.z - p.z) < portee;
}

// Fusionne des géométries de même structure ; `noms` garde le nom de matière de chaque sommet pour le recolorer.
export function fusionner(maillages, attributs) {
  const noms = [], geos = maillages.map(o => {
    const g = new THREE.BufferGeometry();
    for (const a of attributs) { if (!o.geometry.attributes[a]) return null; g.setAttribute(a, o.geometry.attributes[a]); }
    if (o.geometry.index) g.setIndex(o.geometry.index);
    noms.push({ nom: o.material.name, couleur: o.material.color, n: g.attributes.position.count });
    return g;
  });
  if (geos.some(g => !g)) return null;
  const geometrie = mergeGeometries(geos);
  return geometrie && { geometrie, noms };
}
export function colorer({ geometrie, noms }, choisir) { // même forme, couleurs propres à chaque copie
  const g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(geometrie.attributes)) g.setAttribute(k, a);
  g.setIndex(geometrie.index);
  const t = new Float32Array(geometrie.attributes.position.count * 3), c = new THREE.Color();
  let i = 0;
  for (const m of noms) { c.copy(choisir(m)); for (let k = 0; k < m.n; k++, i += 3) c.toArray(t, i); }
  g.setAttribute('color', new THREE.BufferAttribute(t, 3));
  return g;
}
export function matiereColoree(lueur, options = {}) { // couleurs par sommet, avec un peu de lumière propre
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...options });
  m.onBeforeCompile = sh => {
    sh.uniforms.uLueur = { value: lueur };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLueur;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * uLueur;');
  };
  return m;
}

// Baisse la finesse de l'image si le téléphone ne suit pas. Si cela n'aide pas (mode économie d'énergie
// limité à 30 images par seconde, par exemple), on revient en arrière et on n'y touche plus.
export function qualiteAuto(renderer) {
  const dpr = window.devicePixelRatio || 1;
  const paliers = [TACTILE ? 1.6 : 2, 1.3, 1.05, 0.85].map(r => Math.min(r, dpr));
  let k = 0, images = 0, debut = 0, avant = null, fige = false;
  const appliquer = () => renderer.setPixelRatio(paliers[k]);
  appliquer();
  return function mesurer(enJeu) {
    const t = performance.now();
    if (fige || !enJeu || document.hidden) { debut = 0; return; }
    if (!debut) { debut = t; images = 0; return; }
    images++;
    if (t - debut < 2000) return;
    const ips = images * 1000 / (t - debut); debut = 0;
    if (avant !== null && ips < avant * 1.1) { k--; appliquer(); fige = true; return; }
    if (ips < 48 && k < paliers.length - 1) { avant = ips; k++; appliquer(); } else avant = null;
  };
}
