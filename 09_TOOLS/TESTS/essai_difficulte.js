// GAME GMC, T63 : parties jouées par un robot dans la page du jeu, pour régler la difficulté (?missions=toutes, sur ce Mac).
// Console du jeu : coller ce fichier, puis `await lot(6)`, puis lire `RES`. Recharger la page ensuite.
// Modes : direct (ignore les biscuits), moyen (réagit tard, vise mal, s'arrête parfois), bon (vise vite et anticipe).
// Chaque résultat : secondes / biscuits comptés ; « ! » = perdu. Un robot ne remplace pas de vrais joueurs.
{
  const w = ms => new Promise(r => setTimeout(r, ms)), sc = document.getElementById('scene');
  const touche = (t, c) => window.dispatchEvent(new KeyboardEvent(t, { code: c }));
  let file = [], T = performance.now();
  performance.now = () => T; window.requestAnimationFrame = cb => { file.push(cb); return 1; };
  const avance = () => { T += 1000 / 30; const f = file; file = []; for (const c of f) c(T); };
  const souffler = () => new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = () => r(); m.port2.postMessage(0); });
  // Le robot contourne les bâtiments, comme un joueur : parcours en largeur sur la zone praticable du jeu.
  let cases = null, index = null;
  const preparer = async () => {
    const { zonePraticable } = await import('/04_GAMEPLAY/PROTOTYPE_WEB/niveau.js');
    cases = zonePraticable(GMC.murs, GMC.joueur.position.clone(), 150); index = new Map(cases.map((c, i) => [c, i]));
  };
  const proche = q => { let r = 0, m = Infinity; for (let i = 0; i < cases.length; i++) { const d = (cases[i].x - q.x) ** 2 + (cases[i].z - q.z) ** 2; if (d < m) { m = d; r = i; } } return r; };
  const parcours = depart => { // distance en cases et case précédente, depuis le robot
    const pas = new Int16Array(cases.length).fill(-1), venu = new Int32Array(cases.length), f = [depart]; pas[depart] = 0;
    for (let i = 0; i < f.length; i++) for (const v of cases[f[i]].voisins8) { const k = index.get(v); if (pas[k] < 0) { pas[k] = pas[f[i]] + 1; venu[k] = f[i]; f.push(k); } }
    return { pas, venu };
  };
  const partie = async (mission, mode) => {
    GMC.jeu.menu(); GMC.jeu.demarrer(mission);
    for (let i = 0; i < 40 && sc.classList.contains('cache'); i++) await w(50);
    for (let i = 0; i < 8 && !sc.classList.contains('cache'); i++) { sc.click(); await w(30); }
    await w(50);
    const e = GMC.jeu.etat, p = GMC.joueur.position, moyen = mode === 'moyen', rythme = moyen ? 12 : 3;
    let px = p.x, pz = p.z, bloque = 0, detour = 0, sens = 1, arret = 0, vu = null;
    touche('keydown', 'ArrowUp'); touche('keydown', 'ShiftLeft');
    for (let n = 0; !e.fini && n < 9200;) {
      if (n % rythme === 0) {
        const o = e.cible.objet.position;
        let but = moyen && vu ? vu : { x: o.x, z: o.z }; vu = { x: o.x, z: o.z }; // moyen : vise là où Tonton était
        const ici = proche(p), { pas, venu } = parcours(ici), quota = e.ramasses < e.n.quota;
        if (mode !== 'direct' && (quota || !(e.boost > (moyen ? 0 : 1)))) { // suit la consigne : des biscuits, puis Tonton
          let m = 1e9;
          for (const b of e.biscuits) if (!b.pris) { const q = b.objet.position, k = pas[proche(q)], d = k < 0 ? 1e8 : k; if (d < m) { m = d; but = q; } }
        }
        let k = proche(but); // but caché par un mur : vise 3 cases plus loin sur le chemin
        if (pas[k] > 4) { while (pas[k] > 3) k = venu[k]; but = cases[k]; }
        const bouge = Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z;
        if (detour > 0) detour--; else { bloque = bouge < 0.08 * rythme && !arret ? bloque + 1 : 0; if (bloque > (moyen ? 1 : 3)) { detour = Math.ceil((30 + Math.random() * 42) / rythme); sens = Math.random() < 0.5 ? -1 : 1; bloque = 0; } }
        if (moyen) { if (arret) { arret = 0; touche('keydown', 'ArrowUp'); } else if (Math.random() < 0.07) { arret = 1; touche('keyup', 'ArrowUp'); } }
        if (moyen || detour > 0 || Math.random() < 0.25) GMC.cam.cap = (Math.random() - 0.5) * (moyen ? 40 : 24) + Math.atan2(but.x - p.x, -(but.z - p.z)) * 180 / Math.PI + (detour > 0 ? sens * 100 : 0);
      }
      avance(); if (++n % 15 === 0) await souffler();
    }
    touche('keyup', 'ArrowUp'); touche('keyup', 'ShiftLeft');
    const perdu = e.temps >= 299.9; await w(30);
    for (let i = 0; i < 8 && !sc.classList.contains('cache'); i++) { sc.click(); await w(10); }
    return `${Math.round(e.temps)}/${e.ramasses}${perdu ? '!' : ''}`;
  };
  window.lot = async (N, modes = ['direct', 'moyen', 'bon'], missions = [0, 1, 2]) => {
    const garde = localStorage.getItem('gmc25_lumumba'); // le score du joueur est remis en place
    GMC.renderer.render = () => { GMC.scene.updateMatrixWorld(); GMC.camera.matrixWorldInverse.copy(GMC.camera.matrixWorld).invert(); };
    window.RES = {}; await w(1500); await preparer(); // laisse passer la dernière image normale
    try { for (let k = 0; k < N; k++) for (const mode of modes) for (const j of missions) (RES[`${j + 1} ${mode}`] ??= []).push(await partie(j, mode)); }
    finally { if (garde === null) localStorage.removeItem('gmc25_lumumba'); else localStorage.setItem('gmc25_lumumba', garde); }
    RES.fin = true;
  };
}
