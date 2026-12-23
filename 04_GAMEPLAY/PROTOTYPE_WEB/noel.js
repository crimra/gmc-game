// GAME GMC, ambiance de Noël au crépuscule (T35) : ciel du soir, lampadaires allumés, fenêtres éclairées,
// guirlandes clignotantes entre les lampadaires et sur la gare, sapin sur le parvis. Tout est ARTISTIC.
// Désactivable avec ?jour dans l'adresse.

import * as THREE from 'three';
import { NUIT } from './decor.js';

const TEINTES = [0xff3b30, 0xffcc00, 0x34c759, 0x0a84ff, 0xff9f0a, 0xffffff];

export function textureRonde(dur = 0.0) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(dur, 'rgba(255,255,255,0.9)');
  d.addColorStop(0.45, 'rgba(255,255,255,0.35)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Ampoules : un nuage de points additif ; chaque ampoule scintille avec sa propre phase.
function ampoules(points, couleurs, taille, temps) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(couleurs, 3));
  const m = new THREE.PointsMaterial({ size: taille, map: textureRonde(0.15), vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = temps;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <color_vertex>', `#include <color_vertex>
        float ph = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.283;
        vColor *= 0.45 + 0.75 * (0.5 + 0.5 * sin(uT * 2.2 + ph));`);
  };
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return p;
}

export function creerNoel({ scene, renderer, decor, gare, ajouterMur }) {
  if (new URLSearchParams(location.search).has('jour')) return { maj() {} };
  const temps = { value: 0 };
  const col = new THREE.Color();
  NUIT.value = 1;

  // Ciel et lumière de fin de journée.
  decor.ciel.material.uniforms.haut.value.setHex(0x1b2754);
  decor.ciel.material.uniforms.horizon.value.setHex(0xf2925e);
  scene.fog.color.setHex(0x8a6f86); scene.fog.near = 90; scene.fog.far = 420;
  decor.hemi.color.setHex(0x9aa6dc); decor.hemi.groundColor.setHex(0x8a6a60); decor.hemi.intensity = 1.25;
  decor.soleil.color.setHex(0xffa066); decor.soleil.intensity = 1.4;
  decor.DIR_SOLEIL.set(0.65, 0.42, -0.45).normalize();
  renderer.toneMappingExposure = 1.15;
  decor.matLampe.emissive.setHex(0xffd890); decor.matLampe.emissiveIntensity = 4;

  // Lampadaires : halo autour de la tête et flaque de lumière au sol.
  const tetes = decor.lampes.map(l => new THREE.Vector3(l.x + Math.cos(-l.rot) * 0.9, 5.25, l.z + Math.sin(-l.rot) * 0.9));
  const halo = new THREE.Points(new THREE.BufferGeometry().setFromPoints(tetes),
    new THREE.PointsMaterial({ size: 3.2, map: textureRonde(), color: 0xffd28a, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.frustumCulled = false;
  const flaque = new THREE.InstancedMesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: textureRonde(), color: 0xffb860, transparent: true, opacity: 0.32, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), tetes.length);
  tetes.forEach((t, i) => flaque.setMatrixAt(i, new THREE.Matrix4().makeTranslation(t.x, 0.09, t.z)));
  scene.add(halo, flaque);

  // Guirlandes : arcs de lumières entre lampadaires voisins (18 à 42 m), au plus deux par lampadaire.
  const pts = [], cols = [], fils = [];
  const liens = new Map();
  const ajouterArc = (a, b, fleche, pas) => {
    const n = Math.max(2, Math.round(a.distanceTo(b) / pas));
    let prec = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = a.clone().lerp(b, t);
      p.y -= fleche * 4 * t * (1 - t);
      pts.push(p.x, p.y, p.z);
      col.setHex(TEINTES[(i + Math.round(a.x)) % TEINTES.length]); cols.push(col.r, col.g, col.b);
      if (prec) fils.push(prec, p.clone());
      prec = p;
    }
  };
  let nbArcs = 0;
  tetes.forEach((a, i) => {
    const voisins = tetes.map((b, j) => ({ j, d: a.distanceTo(b) })).filter(v => v.j !== i && v.d > 18 && v.d < 42).sort((u, v) => u.d - v.d);
    for (const v of voisins.slice(0, 2)) {
      const k = Math.min(i, v.j) + '-' + Math.max(i, v.j);
      if (liens.has(k)) continue;
      liens.set(k, true);
      ajouterArc(a.clone().setY(5.0), tetes[v.j].clone().setY(5.0), 1.6, 0.75);
      nbArcs++;
    }
  });

  // Guirlandes de la gare : festons le long de l'avant-toit et sur le pignon.
  if (gare) {
    const { groupe, L, W, H, lp, hp } = gare;
    groupe.updateMatrixWorld(true);
    const w = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(groupe.matrixWorld);
    const zf = W / 2 + 0.9;
    for (let x = -L / 2; x < L / 2 - 0.1; x += 3) {
      if (Math.abs(x + 1.5) < lp / 2) continue;
      ajouterArc(w(x, H - 0.1, zf), w(Math.min(x + 3, L / 2), H - 0.1, zf), 0.45, 0.45);
    }
    const zp = (W + 0.6) / 2 + 0.7;
    ajouterArc(w(-lp / 2 - 0.6, hp, zp), w(0, hp + 5.1, zp), 0, 0.45);
    ajouterArc(w(0, hp + 5.1, zp), w(lp / 2 + 0.6, hp, zp), 0, 0.45);

    // Sapin de Noël sur le parvis, à gauche de l'entrée.
    const pos = w(-(lp / 2 + 6), 0, W / 2 + 4.6);
    const sapin = new THREE.Group(); sapin.position.copy(pos);
    const vert = new THREE.MeshStandardMaterial({ color: 0x1f5e33, roughness: 0.9, flatShading: true });
    [[3.0, 3.2, 1.6], [2.4, 2.8, 3.4], [1.7, 2.4, 5.0], [1.0, 2.0, 6.4]].forEach(([r, h, y]) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), vert); c.position.y = y; c.castShadow = true; sapin.add(c);
    });
    const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 1, 8), new THREE.MeshStandardMaterial({ color: 0x6b4a2f }));
    tronc.position.y = 0.5; sapin.add(tronc);
    const etoile = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: 0xfbb717, emissive: 0xfbb717, emissiveIntensity: 2.5 }));
    etoile.position.y = 7.9; sapin.add(etoile);
    scene.add(sapin);
    for (let i = 0; i < 160; i++) { // spirale de lumières autour du sapin
      const t = i / 160, a = t * Math.PI * 2 * 7, y = 0.6 + t * 6.6, r = 3.0 * (1 - t) + 0.25;
      pts.push(pos.x + Math.cos(a) * r, y, pos.z + Math.sin(a) * r);
      col.setHex(TEINTES[i % TEINTES.length]); cols.push(col.r, col.g, col.b);
    }
    const d = 1.4; // collision carrée autour du sapin
    ajouterMur(pos.x - d, pos.z - d, pos.x + d, pos.z - d); ajouterMur(pos.x + d, pos.z - d, pos.x + d, pos.z + d);
    ajouterMur(pos.x + d, pos.z + d, pos.x - d, pos.z + d); ajouterMur(pos.x - d, pos.z + d, pos.x - d, pos.z - d);
  }

  scene.add(ampoules(pts, cols, 0.5, temps));
  const fil = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(fils), new THREE.LineBasicMaterial({ color: 0x222222 }));
  scene.add(fil);
  console.log(`[GMC] Noël : ${tetes.length} lampadaires allumés, ${nbArcs} guirlandes de rue, ${pts.length / 3} ampoules`);

  return { maj(dt) { temps.value += dt; } };
}
