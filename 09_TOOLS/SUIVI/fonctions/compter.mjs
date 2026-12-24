// GAME GMC, T66 : compteur anonyme du jeu (fonction Netlify). Reçoit les signaux de suivi.js.
// Chaque signal devient une clé vide dans l'espace « suivi » : rien à additionner, donc aucun compte perdu
// si deux joueurs arrivent en même temps. Ni nom, ni adresse IP, ni position : seulement le pays donné par Netlify.
import { getStore } from '@netlify/blobs';

const GESTES = { visite: /^(tel|ordi)-[a-z0-9.]{1,40}$/, pret: /^-$/, mission: /^[1-9]\d?$/, gagne: /^[1-9]\d?$/, perdu: /^[1-9]\d?$/,
  partage: /^(instagram|facebook|tiktok)$/ };
const non = code => new Response(null, { status: code });

export default async (req, context) => {
  if (req.method !== 'POST') return non(405);
  if (req.headers.get('origin') !== new URL(req.url).origin) return non(403); // seulement depuis le jeu
  const t = await req.text();
  if (t.length > 200) return non(413);
  let s; try { s = JSON.parse(t); } catch { return non(400); }
  const { geste, detail = '-', joueur } = s ?? {};
  if (!Object.hasOwn(GESTES, geste) || !GESTES[geste].test(detail) || !/^[a-z0-9]{12}$/.test(joueur)) return non(400);
  const [jour, heure] = new Date(Date.now() + 3600e3).toISOString().split('T'); // heure du serveur, Pointe-Noire (UTC+1)
  const pays = /^[A-Z]{2}$/.test(context.geo?.country?.code) ? context.geo.country.code : 'XX';
  await getStore('suivi').set([jour, heure.slice(0, 2), geste, detail, pays, joueur, crypto.randomUUID().slice(0, 8)].join('/'), '1');
  return non(204);
};
// Limite large : chez les opérateurs mobiles, beaucoup de joueurs partagent la même adresse.
export const config = { path: '/compter', rateLimit: { windowLimit: 300, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
