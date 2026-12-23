// GAME GMC, heure officielle du jeu (T57) : celle du serveur qui héberge le site, jamais celle du téléphone.
// Le serveur la donne dans l'en-tête Date de chaque réponse. performance.now() compte ensuite le temps écoulé :
// changer l'heure du téléphone n'a aucun effet.
let base = null, enCours = null;

export const maintenant = () => base === null ? null : base + performance.now(); // null : heure pas encore connue

export function reglerHeure() {
  return enCours ??= (async () => {
    try {
      const t0 = performance.now();
      const r = await fetch(`index.html?heure=${Math.random().toString(36).slice(2)}`, { method: 'HEAD', cache: 'no-store' });
      const t1 = performance.now(), d = Date.parse(r.headers.get('date'));
      if (r.ok && d) base = d - (t0 + t1) / 2;
    } catch { /* pas de réseau : nouvel essai plus tard, les missions suivantes restent fermées */ }
    enCours = null;
  })();
}
// Au réveil du téléphone et toutes les 10 minutes, on redemande l'heure.
document.addEventListener('visibilitychange', () => { if (!document.hidden) reglerHeure(); });
setInterval(() => { if (!document.hidden) reglerHeure(); }, 600e3);
reglerHeure();
