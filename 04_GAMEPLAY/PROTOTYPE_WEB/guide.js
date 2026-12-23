// GAME GMC, repère de Tonton à l'écran (T59) : son visage, une flèche et la distance, pour ceux qui ne regardent pas la carte.
// Le même visage est dessiné sur la mini-carte et la grande carte. Portrait pris sur le modèle 3D du jeu, au chargement.
import * as THREE from 'three';

const $ = id => document.getElementById(id);
const DUREE_INDICE = 8; // secondes d'explication sous la mini-carte au début d'une mission

// Portrait rond : le modèle est rendu seul dans un coin de l'image du jeu, puis copié (l'écran de chargement le cache).
export function portraitTonton(renderer, fabriquer) {
  const modele = fabriquer(), objet = modele.objet, s = new THREE.Scene(), T = 128;
  s.background = new THREE.Color(0xffc766);
  s.add(objet, new THREE.HemisphereLight(0xffffff, 0xb08a60, 2.4));
  const soleil = new THREE.DirectionalLight(0xffffff, 1.8); soleil.position.set(1, 2, 3); s.add(soleil);
  modele.maj(0.3, 'marche'); objet.updateMatrixWorld(true); // bras le long du corps
  const b = new THREE.Box3().setFromObject(objet), h = b.max.y - b.min.y, m = b.getCenter(new THREE.Vector3());
  const c = new THREE.PerspectiveCamera(13.5, 1, 0.05, 50), y = b.max.y - h * 0.1;
  c.position.set(m.x + h * 0.12, y + h * 0.03, m.z + h * 1.05); c.lookAt(m.x, y, m.z);
  const taille = renderer.getSize(new THREE.Vector2()), dpr = renderer.getPixelRatio(), cote = Math.min(256 / dpr, taille.x, taille.y);
  renderer.setViewport(0, 0, cote, cote); renderer.setScissor(0, 0, cote, cote); renderer.setScissorTest(true);
  renderer.render(s, c);
  const v = document.createElement('canvas'); v.width = v.height = T; const g = v.getContext('2d'), px = Math.floor(cote * dpr);
  g.beginPath(); g.arc(T / 2, T / 2, T / 2, 0, 7); g.clip();
  g.drawImage(renderer.domElement, 0, renderer.domElement.height - px, px, px, 0, 0, T, T);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, taille.x, taille.y);
  return v;
}

export function creerGuide({ camera, joueur, getJeu, visage }) {
  const el = $('guide'), fl = $('guideFleche'), txt = $('guideTexte'), indice = $('indice');
  if (visage) { const u = visage.toDataURL('image/png'); for (const i of document.querySelectorAll('img.visage')) i.src = u; }
  const v = new THREE.Vector3(); let x = null, y = null, a = 0, texte = '', partie = null;
  const cacher = () => { el.classList.add('cache'); indice.classList.add('cache'); x = null; };

  return { maj(dt) {
    const jeu = getJeu(), e = jeu?.etat;
    if (!e || e.fini || jeu.enPause || !e.cible) return cacher();
    if (partie !== e) { partie = e; x = null; }
    indice.classList.toggle('cache', e.temps > DUREE_INDICE);
    const o = e.cible.objet.position, d = Math.hypot(o.x - joueur.position.x, o.z - joueur.position.z);
    el.classList.toggle('cache', d < 3.5); // tout près : on ne cache pas Tonton
    // zone libre : ni compteurs, ni mini-carte, ni manettes
    const L = innerWidth, H = innerHeight, couche = H < 480, etroit = L <= 640;
    const g = couche ? 200 : 46, r = L - (couche ? 220 : 46), haut = couche ? 96 : etroit ? 250 : 190, bas = H - (couche ? 60 : H < 640 ? 200 : 250);
    camera.updateMatrixWorld();
    v.set(o.x, 2.7, o.z).applyMatrix4(camera.matrixWorldInverse);
    const cote = Math.atan2(v.x, -v.z), demi = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), abs = Math.abs(cote);
    let cx, cy, but = cote;
    if (abs < demi) {
      v.applyMatrix4(camera.projectionMatrix);
      const px = (v.x + 1) / 2 * L, tete = (1 - v.y) / 2 * H - 50;
      const pieds = (1 - v.set(o.x, 0, o.z).project(camera).y) / 2 * H + 62;
      cx = Math.min(r, Math.max(g, px));
      if (tete >= haut) { cy = Math.min(bas, tete); if (Math.abs(cx - px) < 30) but = Math.PI; } // au-dessus de sa tête
      else { cy = Math.min(bas, Math.max(haut, pieds)); if (Math.abs(cx - px) < 30) but = 0; }   // pas la place : sous ses pieds
    } else { // hors champ : il descend le long du bord, puis revient au milieu en bas quand Tonton est derrière
      const t = (abs - demi) / (Math.PI - demi), bord = cote > 0 ? r : g, mi = (haut + bas) / 2;
      cx = t < 0.5 ? bord : bord + (L / 2 - bord) * (t - 0.5) * 2;
      cy = t < 0.5 ? mi + (bas - mi) * t * 2 : bas;
    }
    const k = x === null ? 1 : Math.min(1, dt * 14);
    x = (x ?? cx) + (cx - (x ?? cx)) * k; y = (y ?? cy) + (cy - (y ?? cy)) * k;
    a += Math.atan2(Math.sin(but - a), Math.cos(but - a)) * k;
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    fl.style.transform = `rotate(${a.toFixed(3)}rad)`;
    el.classList.toggle('haut', Math.cos(a) > 0.2); // flèche vers le haut : le texte passe dessous
    const t = `Tonton ${Math.round(d)} m`; if (t !== texte) txt.textContent = texte = t;
  } };
}
