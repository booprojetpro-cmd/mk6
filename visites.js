// Comptage anonyme des visites pour le tunnel de vente (administration > Tunnel de vente).
// Aucun identifiant, aucune adresse, aucun cookie tiers : le navigateur ajoute seulement +1 à un compteur du jour.
// Une personne compte une seule fois par mois à chaque étape. Le refus se règle sur cookies.html.
(() => {
  const BASE = 'https://firestore.googleapis.com/v1/projects/editions-promet/databases/(default)/documents';
  const DOCS = 'projects/editions-promet/databases/(default)/documents';
  const CLE_API = 'AIzaSyAKXxCP21rCYlYASjREf9_XmNkeRUrht4o';
  const CLE = 'promet.visites.v1', PAUSE = 30 * 60000, ETAPES = ['visiteurs', 'app', 'compte', 'paiement'];
  const lire = k => {try {return JSON.parse(localStorage.getItem(k) || 'null')} catch {return null}};
  const ecrire = (k, v) => {try {localStorage.setItem(k, JSON.stringify(v))} catch {}};
  const refuse = () => {const p = lire('promet-cookie-prefs'); return !!p?.savedAt && p.analytics === false && (!p.expiresAt || p.expiresAt > Date.now())};
  const exclu = () => !/^(www\.)?editionspromet\.fr$/.test(location.hostname) || navigator.webdriver || /bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(navigator.userAgent) || lire('promet.visites.admin') || refuse();
  const jourLocal = () => {const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`};

  let file = Promise.resolve();
  const compter = etape => {file = file.then(() => envoyer(etape)).catch(() => {}); return file};
  async function envoyer(etape) {
    if (exclu()) return;
    const jour = jourLocal(), mois = jour.slice(0, 7), vu = lire(CLE) || {}, faites = vu.mois === mois ? vu.faites || [] : [];
    // Une étape entraîne celles d'avant : on ne peut pas payer sans être venu.
    const plus = ETAPES.slice(0, ETAPES.indexOf(etape) + 1).filter(e => !faites.includes(e));
    if (Date.now() - (vu.vuLe || 0) > PAUSE) plus.push('visites');
    if (!plus.length) {ecrire(CLE, {...vu, vuLe: Date.now()}); return}
    // Le compteur du jour est réparti sur 5 fiches pour supporter une vidéo qui explose.
    const nom = `${DOCS}/siteStats/${jour}_${Math.floor(Math.random() * 5)}`;
    const r = await fetch(`${BASE}:commit?key=${CLE_API}`, {
      method: 'POST', headers: {'Content-Type': 'application/json'}, keepalive: true,
      body: JSON.stringify({writes: [{
        update: {name: nom, fields: {jour: {stringValue: jour}, mois: {stringValue: mois}}},
        updateMask: {fieldPaths: ['jour', 'mois']},
        updateTransforms: plus.map(c => ({fieldPath: c, increment: {integerValue: '1'}}))
      }]})
    });
    if (r.ok) ecrire(CLE, {mois, faites: [...faites, ...plus.filter(e => e !== 'visites')], vuLe: Date.now()});
  }

  const attente = window.prometEtapes || [];
  window.prometEtapes = {push: compter};
  // La page doit être réellement affichée : les pages préchargées ou fermées aussitôt ne comptent pas.
  const demarrer = () => setTimeout(() => {
    if (document.hidden) return attendre();
    compter(/\/app(\.html)?$/.test(location.pathname) ? 'app' : 'visiteurs');
    attente.forEach(compter);
  }, 800);
  const attendre = () => document.addEventListener('visibilitychange', demarrer, {once: true});
  document.hidden ? attendre() : demarrer();
  // Tant que la page reste ouverte, la visite continue ; un retour après 30 minutes en compte une nouvelle.
  document.addEventListener('visibilitychange', () => {const v = lire(CLE); if (!v?.vuLe) return; document.hidden ? ecrire(CLE, {...v, vuLe: Date.now()}) : compter('visiteurs')});
})();
