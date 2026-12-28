'use strict';
/* Synchronisation facultative entre appareils, via un projet Supabase personnel.
   L'app marche toujours en local ; on compare ensuite trois versions : la dernière commune (base), la locale et celle en ligne. */

/* ---------- Fusion : calculs purs ---------- */
const canon = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
const pareil = (a, b) => canon(a) === canon(b);
const estObjet = x => !!x && typeof x === 'object' && !Array.isArray(x);

/* Listes : garde les ajouts des deux côtés et applique les suppressions des deux côtés. */
function fusionListe(b = [], l = [], r = [], cle = canon, max = Infinity) {
  const compte = a => { const m = new Map(); a.forEach(x => { const k = cle(x); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); }); return m; };
  const B = compte(b), L = compte(l), R = compte(r), out = [];
  for (const k of new Set([...R.keys(), ...L.keys()])) {
    const x = B.get(k) || [], y = L.get(k) || [], z = R.get(k) || [], n = Math.min(max, Math.max(0, z.length + y.length - x.length));
    for (let i = 0; i < n; i++) { const a = y[i] ?? z[i] ?? y[0] ?? z[0]; out.push(z[i] && x[i] && pareil(y[i], x[i]) ? z[i] : a); }
  }
  return out;
}
/* Fusion à trois. Si les deux côtés ont changé la même valeur, l'appareil en cours d'utilisation gagne. */
function fusion(b, l, r, chemin = '') {
  if (pareil(l, r)) return l;
  if (chemin.endsWith('/foods')) return fusionListe(b, l, r);
  if (chemin.endsWith('/sorties')) return fusionListe(b, l, r, x => x.id === 'manuel' ? canon(x) : x.id, 1);
  if (chemin === '/ignores') return [...new Set([...(l || []), ...(r || [])])];
  if (estObjet(l) && estObjet(r)) {
    const o = {}, c = estObjet(b) ? b : {};
    for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) { const v = fusion(c[k], l[k], r[k], chemin + '/' + k); if (v !== undefined) o[k] = v; }
    return o;
  }
  return pareil(l, b) ? r : l;
}
function fusionEtats(base, local, distant) {
  const q = {}, a = local.seen.quand || {}, c = distant.seen.quand || {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(c)])) q[k] = !a[k] ? c[k] : !c[k] || a[k] < c[k] ? a[k] : c[k];
  const s = JSON.parse(JSON.stringify(fusion(base || {}, local, distant)));
  for (const d of Object.values(s.days)) {
    if (!d.foods) continue;
    // un seul plat par repas coché, et rien pour un repas décoché
    const vus = new Set();
    d.foods = d.foods.slice().reverse().filter(x => { if (!x.r) return true; if (!d.meals || !d.meals[x.r] || vus.has(x.r)) return false; vus.add(x.r); return true; }).reverse();
  }
  const exp = [local.lastExport, distant.lastExport].filter(Boolean).sort().pop(); if (exp) s.lastExport = exp;
  // niveaux et trophées se recalculent : pas de fête en double sur l'autre appareil
  s.seen = { level: Math.max(local.seen.level, distant.seen.level), rank: Math.max(local.seen.rank, distant.seen.rank), ach: [], quand: q };
  migrer(s);
  s.seen.ach.sort();
  s.seen.quand = Object.fromEntries(s.seen.ach.map(k => [k, s.seen.quand[k]]));
  s.seen.level = Math.max(s.seen.level, niveau(xpTotal(s)).n); s.seen.rank = Math.max(s.seen.rank, rang(s));
  return s;
}

/* ---------- Connexion et échanges ---------- */
const Sync = (() => {
  const SITE = 'https://jarod-g.github.io/ascension/', CLE = 'quete-sync', web = !window.Android;
  let c = null, etat = 'off', heure = null, enCours = null, encore = false, minuteur = 0;
  try { c = JSON.parse(localStorage.getItem(CLE)); } catch (e) { c = null; }
  if (c) etat = c.refresh ? 'attente' : 'session';
  const garde = () => { try { c ? localStorage.setItem(CLE, JSON.stringify(c)) : localStorage.removeItem(CLE); } catch (e) { /* stockage plein : la prochaine synchro repartira de la version en ligne */ } };
  const dit = e => { if (etat === e && e !== 'ok') return; etat = e; if (e === 'ok') heure = new Date(); const z = document.querySelector('#sync-etat'); if (z) z.textContent = texte(); };
  const texte = () => ({ ok: 'À jour, vérifié à ' + (heure ? pad(heure.getHours()) + 'h' + pad(heure.getMinutes()) : ''), attente: 'Synchronisation en cours', horsligne: 'Hors ligne. Tes changements partiront au retour d’Internet.',
    session: 'Session expirée. Reconnecte-toi, tes données sont gardées ici.', serveur: 'Le serveur ne répond pas bien. Nouvel essai bientôt.', illisible: 'Les données en ligne sont illisibles. Rien n’a été modifié.', choix: 'Choisis quelles données garder.' }[etat] || '');

  class Reseau extends Error {} class Session extends Error {} class Serveur extends Error {}
  async function appel(chemin, o = {}, jeton) {
    let r;
    try { r = await fetch(c.url + chemin, { ...o, cache: 'no-store', headers: { apikey: c.key, 'Content-Type': 'application/json', ...(jeton ? { Authorization: 'Bearer ' + jeton } : {}), ...o.headers } }); }
    catch (e) { throw new Reseau(); }
    return r;
  }
  function pose(j) { c.access = j.access_token; c.refresh = j.refresh_token; c.exp = Date.now() + (j.expires_in || 3600) * 1000; garde(); }
  async function jeton(force) {
    if (!force && c.access && Date.now() < c.exp - 60000) return c.access;
    const renouvelle = async () => {
      // un autre onglet a pu le faire entre-temps
      try { const d = JSON.parse(localStorage.getItem(CLE)); if (d && d.refresh !== c.refresh && d.exp > Date.now() + 60000) { c.access = d.access; c.refresh = d.refresh; c.exp = d.exp; return; } } catch (e) { /* rien */ }
      const r = await appel('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: c.refresh }) });
      if (r.status === 400 || r.status === 401 || r.status === 403) throw new Session();
      if (!r.ok) throw new Serveur();
      pose(await r.json());
    };
    if (navigator.locks) await navigator.locks.request('quete-jeton', renouvelle); else await renouvelle();
    return c.access;
  }
  async function base(chemin, o) {
    let r = await appel('/rest/v1/quete' + chemin, o, await jeton());
    if (r.status === 401) r = await appel('/rest/v1/quete' + chemin, o, await jeton(true));
    if (r.status === 409) return null; // créée entre-temps par un autre appareil
    if (!r.ok) throw r.status === 401 ? new Session() : new Serveur();
    return r.json();
  }
  // ne rien changer sous les doigts : on attend la fin d'une saisie
  const occupe = () => dlg.open || /^(INPUT|SELECT)$/.test((document.activeElement || {}).tagName || '');

  async function tour() {
    for (let i = 0; i < 4; i++) {
      const [v] = await base('?select=rev');
      if (v && v.rev === c.rev && c.base) { // rien de neuf en ligne
        if (!S || pareil(S, c.base)) return true;
      } else if (v) {
        const [d] = await base('?select=rev,data');
        if (!verifier(d.data)) { dit('illisible'); return false; }
        if (occupe()) return null;
        if (S && !c.base && !pareil(S, d.data)) { demande(d); return false; }
        const neuf = S ? fusionEtats(c.base, S, d.data) : migrer(JSON.parse(JSON.stringify(d.data))), change = !S || !pareil(neuf, S);
        c.base = d.data; c.rev = d.rev; garde();
        if (change) { S = neuf; N.save(JSON.stringify(S)); affiche = null; dessine(false); }
        if (pareil(S, c.base)) return true;
      } else if (!S) return true;
      // envoi, seulement si personne n'a écrit depuis notre lecture
      const envoi = JSON.parse(JSON.stringify(S)), rev = v ? c.rev + 1 : 1;
      const r = await base(v ? '?rev=eq.' + c.rev : '', { method: v ? 'PATCH' : 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ data: envoi, rev }) });
      if (r && r.length) { c.base = envoi; c.rev = rev; garde(); if (pareil(S, envoi)) return true; }
    }
    return null;
  }
  function demande(d) {
    dit('choix');
    const n = o => `${datesPoids(o).length} pesées, ${Object.values(o.days).filter(x => x.act).length} activités`;
    ouvre(`<h2>Quelles données garder ?</h2><p style="margin-top:8px">Cet appareil : ${n(S)}.<br>En ligne : ${n(d.data)}.</p><p class="doux" style="margin-top:8px">L’autre version sera remplacée.</p><div class="pile"><button class="btn" data-a="syncGarde" data-v="ligne">Garder celles en ligne</button><button class="btn sec" data-a="syncGarde" data-v="ici">Garder celles d’ici</button></div>`);
    choix = d;
  }
  let choix = null;
  function lance() {
    clearTimeout(minuteur);
    if (!c || !c.refresh) return Promise.resolve();
    if (enCours) { encore = true; return enCours; }
    if (occupe()) { minuteur = setTimeout(lance, 3000); return Promise.resolve(); }
    return enCours = tour().then(ok => { if (ok) dit('ok'); else if (ok === null) minuteur = setTimeout(lance, 3000); }, e => {
      if (e instanceof Session) { delete c.access; delete c.refresh; garde(); dit('session'); if (onglet === 'reglages' && !occupe()) dessine(false); }
      else dit(e instanceof Reseau ? 'horsligne' : 'serveur');
    }).finally(() => { enCours = null; if (encore) { encore = false; bientot(300); } });
  }
  const bientot = (ms = 1500) => { if (!c) return; clearTimeout(minuteur); minuteur = setTimeout(lance, ms); };

  async function connecte(site, email, mdp) {
    let conf;
    try {
      const u = web ? 'config.json' : new URL('config.json', site.replace(/\/?$/, '/')).href;
      if (!web && !/^https:|^http:\/\/localhost/.test(u)) return 'L’adresse du site doit commencer par https://';
      const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) return 'Site introuvable à cette adresse.';
      conf = await r.json();
    } catch (e) { return e instanceof TypeError ? 'Pas de connexion, ou adresse du site incorrecte.' : 'Réglages du site illisibles.'; }
    conf.url = String(conf.url || '').trim().replace(/\/+$/, ''); conf.key = String(conf.key || '').trim();
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$|^http:\/\/localhost:\d+$/.test(conf.url) || !conf.key) return 'Le site n’est pas encore relié à Supabase : complète config.json.';
    if (/^sb_secret_/.test(conf.key)) return 'config.json contient une clé secrète. Remplace-la par la clé « publishable », et révoque l’ancienne.';
    const avant = c; c = { ...(avant && avant.email === email && avant.url === conf.url ? { base: avant.base, rev: avant.rev } : {}), site, email, url: conf.url, key: conf.key };
    try {
      const r = await appel('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password: mdp }) });
      if (!r.ok) { c = avant; return r.status === 429 ? 'Trop d’essais. Attends quelques minutes.' : r.status < 500 ? 'E-mail ou mot de passe incorrect.' : 'Le serveur ne répond pas bien. Réessaie.'; }
      pose(await r.json());
    } catch (e) { c = avant; return 'Pas de connexion à Supabase.'; }
    dit('attente'); return '';
  }
  async function quitte() {
    const j = c && c.access; if (j) appel('/auth/v1/logout?scope=local', { method: 'POST' }, j).catch(() => {});
    clearTimeout(minuteur); c = null; etat = 'off'; garde();
  }
  setInterval(() => { if (!document.hidden && c) lance(); }, 20000);
  addEventListener('online', () => bientot(500));
  return {
    web, SITE, lance, bientot, connecte, quitte, texte, etat: () => etat, compte: () => c, enAttente: () => !!(c && S && !pareil(S, c.base)),
    garde(v) { const d = choix; choix = null; ferme(); c.base = d.data; c.rev = d.rev; if (v === 'ligne') { S = migrer(JSON.parse(JSON.stringify(d.data))); N.save(JSON.stringify(S)); affiche = null; } garde(); dessine(false); lance(); },
  };
})();

function vueSync() {
  const c = Sync.compte(), e = Sync.etat();
  return `<section style="margin-top:12px"><h2>Synchronisation</h2>${c && c.refresh ? `<p style="margin-top:8px">Connecté : ${esc(c.email)}</p><p class="${e === 'ok' ? 'vert' : 'doux'}" id="sync-etat" role="status">${Sync.texte()}</p><div class="pile"><button class="btn sec" data-a="syncMaintenant">Synchroniser maintenant</button><button class="btn sec" data-a="syncQuitte">Se déconnecter</button></div>`
    : `<p class="doux" style="margin-top:8px">${e === 'session' ? Sync.texte() : 'Retrouve ta quête sur ton téléphone et ton ordinateur.'}</p><div class="pile"><button class="btn" data-a="syncConnecte">Se connecter</button></div>`}</section>`;
}
