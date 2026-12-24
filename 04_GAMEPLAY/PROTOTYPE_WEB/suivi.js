// GAME GMC, balise de suivi (T66) : compte les visites et les parties, sans nom ni donnée personnelle.
// Un numéro tiré au hasard, gardé dans le téléphone, évite de compter deux fois la même personne.
// ?suivi=non : cet appareil n'est plus compté (équipe, tests). ?suivi=oui : il l'est de nouveau. ?suivi=test : essai sur ce Mac.
const LOCAL = /^(localhost|127\.|192\.168\.|10\.|.*\.local$)|--/.test(location.hostname); // « -- » : aperçus Netlify
const q = new URLSearchParams(location.search), choix = q.get('suivi');
let joueur = null, exclu = choix === 'non';
const hasard = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), n => (n % 36).toString(36)).join('');
try {
  if (choix === 'non') localStorage.setItem('gmc25_sans_suivi', '1');
  if (choix === 'oui') localStorage.removeItem('gmc25_sans_suivi');
  exclu = !!localStorage.getItem('gmc25_sans_suivi');
  if (!exclu && (!LOCAL || choix === 'test')) {
    joueur = localStorage.getItem('gmc25_joueur') || hasard();
    localStorage.setItem('gmc25_joueur', joueur);
  }
} catch { /* navigation privée : numéro valable pour cette visite seulement */ }
joueur ??= hasard();
const UA = navigator.userAgent, ROBOT = /bot|crawl|spider|headless|google-read-aloud|facebookexternalhit/i.test(UA);
const actif = !exclu && !ROBOT && (!LOCAL || choix === 'test');

export function compter(geste, detail = '-') { // ne doit jamais gêner le jeu
  if (!actif) return;
  try { navigator.sendBeacon('/compter', JSON.stringify({ geste, detail: String(detail).toLowerCase(), joueur })); } catch { /* tant pis */ }
}

function provenance() { // ?de=affiche dans un lien, sinon le site d'où vient le joueur
  let d = q.get('de') || '';
  if (!d) try { d = new URL(document.referrer).hostname.replace(/^(www|l|lm|m)\./, ''); } catch { /* lien direct */ }
  if (d === location.hostname) d = '';
  // Les applications ouvrent le lien dans leur propre navigateur, souvent sans dire d'où il vient.
  if (!d) d = /Instagram/.test(UA) ? 'instagram' : /FBAN|FB_IAB|FBAV/.test(UA) || q.has('fbclid') ? 'facebook' : /TikTok|musical_ly|BytedanceWebview/i.test(UA) ? 'tiktok' : '';
  d = d.replace(/^(?:.*\.)?(facebook|instagram|tiktok)\.com$/, '$1');
  return d.toLowerCase().replace(/[^a-z0-9.]/g, '').slice(0, 40) || 'direct';
}
compter('visite', `${matchMedia('(pointer: coarse)').matches ? 'tel' : 'ordi'}-${provenance()}`);
