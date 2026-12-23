// GAME GMC, réseau mobile faible (T52) : un fichier perdu est redemandé jusqu'à 4 fois avant d'abandonner.
// À importer en premier : le moteur 3D passe aussi par fetch pour les modèles.
const ESSAIS = 4, ATTENTE = [400, 1200, 3000];
const origine = window.fetch.bind(window);
window.fetch = async (demande, options) => {
  const lecture = (options?.method || demande?.method || 'GET') === 'GET';
  for (let k = 1; ; k++) {
    try {
      const r = await origine(demande instanceof Request ? demande.clone() : demande, options);
      if (!lecture || r.status < 500 || k >= ESSAIS) return r;
    } catch (e) {
      if (!lecture || k >= ESSAIS || e.name === 'AbortError') throw e;
    }
    await new Promise(ok => setTimeout(ok, ATTENTE[k - 1]));
  }
};

// Le chargement a vraiment échoué : message clair et bouton, au lieu d'un écran figé.
export function chargementRate(erreur) {
  console.error('[GMC] chargement interrompu', erreur);
  const e = document.getElementById('chargement'); if (!e) return;
  e.innerHTML = (e.querySelector('.noel')?.outerHTML ?? '') + '<div>La connexion a coupé pendant le chargement.</div><button class="btn">Réessayer</button>';
  e.querySelector('button').onclick = () => location.reload();
}
