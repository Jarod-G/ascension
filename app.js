'use strict';
/* ---------- Pont avec Android (ou navigateur pour les tests) ---------- */
const N = window.Android || {
  load: () => localStorage.getItem('quete') || '',
  save: t => { try { localStorage.setItem('quete', t); return true; } catch (e) { return false; } },
  status: () => '{}', vibrate() {}, keepOn() {}, askNotif() {}, askBattery() {}, testNotif() {}, askHealth() {}, syncHealth() {}, rest() {},
  exportFile(nom) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([localStorage.getItem('quete')], { type: 'application/json' })); a.download = nom; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); window.exporte(true);
  },
  importFile() { choisirFichier('.json,application/json', async f => window.importe(await f.text())); },
  importRide() { choisirFichier('.fit,.gpx', async f => { const b = new Uint8Array(await f.arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); window.fichierSortie(btoa(t)); }); },
};
function choisirFichier(types, ok) { const i = document.createElement('input'); i.type = 'file'; i.accept = types; i.onchange = () => { if (i.files[0]) ok(i.files[0]); }; i.click(); }

let S = null, onglet = 'heros', jour = iso(new Date()), semaineVue = lundiDe(jour);
const avant = {}; // dernières valeurs des barres, pour les animer
const $ = q => document.querySelector(q);
const auj = () => iso(new Date());
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const kg = (x, d = 1) => x.toFixed(d).replace('.', ',');
const lire = t => parseFloat(String(t).replace(',', '.').trim());
const dateFr = (s, an) => { const d = jourDe(s); return d.getDate() + ' ' + MOIS[d.getMonth()] + (an ? ' ' + d.getFullYear() : ''); };
const duree = m => { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? pad(m % 60) : ''); };
const milliers = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '\u202f');

const ICO = {
  heros: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9.500C7.500 20 4 17 4 12V6z"/><path d="M12 8v8M8.500 11h7"/>',
  quete: '<path d="M20 3l-9.500 9.500M20 3h-4L7.500 11.500l5 5L21 8V3M5 12l7 7M8.500 15.500L4 20"/>',
  repas: '<path d="M3 11h18a9 9 0 0 1-6 8.500V21H9v-1.500A9 9 0 0 1 3 11zM9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4"/>',
  poids: '<path d="M3 20l6-9 4 5 8-12M15 4h6v6"/>',
  coupe: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.500 5.500M17 6h3c0 3-1 5-3.500 5.500M12 15v4M8 20h8"/>',
  regle: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  g: '<path d="M15 5l-7 7 7 7"/>', d: '<path d="M9 5l7 7-7 7"/>',
  muscu: '<path d="M7 7v10M4 9v6M17 7v10M20 9v6M7 12h10"/>',
  velo: '<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h6l2 8M10 8l4 8H6M9 5h3M16 8V5h2"/>',
  marche: '<circle cx="13" cy="4" r="1.800"/><path d="M9 21l3-6-2-3 1.500-5 3 3 3 1M12 15l3 2 1 4M10.500 8L8 10v3"/>',
  repos: '<path d="M19 14.500A8 8 0 1 1 10 4a6.500 6.500 0 0 0 9 10.500z"/>',
};
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;

/* ---------- Sauvegarde et récompenses ---------- */
function toast(t) {
  const e = $('#toast'); e.textContent = t; e.classList.add('vu');
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('vu'), 2600);
}
function sauver() {
  S.seen.ach.sort(); // même ordre sur tous les appareils
  if (!N.save(JSON.stringify(S))) toast('Sauvegarde impossible : vérifie l’espace libre de l’appareil');
  Sync.bientot();
}
const file = [];
function valider(msg) {
  const n = niveau(xpTotal(S)).n, r = rang(S);
  if (n > S.seen.level) { file.push({ t: 'niveau', n }); S.seen.level = n; }
  succes(S).forEach(a => {
    const deja = S.seen.ach.includes(a.id);
    if (a.ok && !deja) { S.seen.ach.push(a.id); S.seen.quand[a.id] = auj(); file.push({ t: 'succes', a }); }
    else if (!a.ok && deja) { S.seen.ach = S.seen.ach.filter(x => x !== a.id); delete S.seen.quand[a.id]; } // activité annulée
  });
  if (r > S.seen.rank) { file.push({ t: 'rang', r }); S.seen.rank = r; }
  sauver(); dessine(false);
  if (msg) toast(msg);
  if ($('#fete').hidden) fete();
}
function fete() {
  const f = file.shift(), e = $('#fete');
  if (!f) { e.hidden = true; e.innerHTML = ''; return; }
  const c = f.t === 'niveau' ? `<div class="grand">${f.n}</div><p>Niveau supérieur</p><h1>Niveau ${f.n}</h1>`
    : f.t === 'succes' ? `${vignette(f.a, true, 'gros')}<p>Nouveau trophée</p><h1>${f.a.nom}</h1><p>${f.a.txt}</p><p class="petit doux">Il t’attend sur l’étagère de la taverne.</p>`
    : `${canvasHeros(f.r, 300)}<p>Nouveau rang</p><h1>${RANGS[f.r].nom}</h1><p>${RANGS[f.r].gain}</p>`;
  const cs = ['#d9503f', '#f4bf45', '#4a90d9', '#5cb56a', '#fff6e0'];
  let ec = '<div class="rayons"></div>';
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, d = 120 + (i * 37 % 150); ec += `<i class="eclat" style="--x:${Math.cos(a) * d | 0}px;--y:${Math.sin(a) * d | 0}px;background:${cs[i % 5]};animation-delay:${i % 4 * 60}ms"></i>`; }
  e.innerHTML = `${ec}<div class="boite">${c}<div class="pile"><button class="btn" data-a="fete">Continuer</button></div></div>`;
  e.hidden = false; animeHeros(); N.vibrate(60);
}

/* ---------- Écrans ---------- */
const barre = (id, p, cl = '') => `<div class="barre ${cl}"><i data-b="${id}" data-p="${Math.max(0, Math.min(100, p * 100))}"></i></div>`;
function texteEstimation(e) {
  if (e.etat === 'atteint') return ['Objectif atteint', 'Bravo. Passe en maintien : remonte doucement les calories.'];
  if (e.etat === 'attente') {
    const m = [];
    if (e.pesees) m.push(e.pesees + ' pesée' + (e.pesees > 1 ? 's' : ''));
    if (e.jours) m.push(e.jours + ' jour' + (e.jours > 1 ? 's' : '') + ' de recul');
    return ['Pas encore', 'Il manque ' + (m.join(' et ') || 'des pesées récentes') + ' pour estimer une date.'];
  }
  if (e.etat === 'stable') return ['Pas de date', 'Ta moyenne ne baisse pas sur les 4 dernières semaines.'];
  if (e.jours > 730) return ['Plus de 2 ans', 'Au rythme des 4 dernières semaines.'];
  return [dateFr(e.date, true), `Au rythme des 4 dernières semaines. Elle bouge à chaque pesée.`];
}

function vueHeros() {
  const p = progression(S), r = rang(S), P = S.profile, nx = RANGS[r + 1], n = niveau(xpTotal(S)), e = estimation(S);
  const pl = planDu(S, auj()), d = S.days[auj()], fait = d && d.act, type = fait ? d.act.type : pl.type;
  const seuilKg = nx && P.startWeight - (P.startWeight - P.goal) * nx.seuil;
  return `<div class="decor"><canvas class="px" id="taverne" role="img" aria-label="Taverne, ton héros au rang ${RANGS[r].nom}"></canvas><div id="heros-vue" class="heros"></div><div class="zones"></div><div class="bulle" id="bulle" role="status" hidden></div>
    <div class="surdecor"><div class="plaque"><h1>${esc(P.name)}</h1><p>${RANGS[r].nom}, niveau ${n.n}</p>${barre('xp' + n.n, n.xp / n.cout, 'xp')}</div>
      <button class="pastille" data-a="onglet" data-v="succes" aria-label="Niveau et succès">${ico('coupe')}</button><button class="pastille" data-a="reglages" aria-label="Réglages">${ico('regle')}</button></div></div>
  <div class="bas"><div class="ligne"><div class="poids"><span class="nb" data-n="${poidsActuel(S)}">${kg(poidsActuel(S))}</span><span class="doux">kg</span></div><div style="text-align:right"><span class="doux petit">Objectif</span><br><strong>${kg(P.goal)} kg</strong></div></div>
    <div class="route">${barre('route', p)}${RANGS.slice(1, 5).map(x => `<b style="left:${x.seuil * 100}%"></b>`).join('')}</div>
    <div class="ligne petit"><span>${nx ? `${nx.nom} à ${kg(seuilKg)} kg` : 'Rang le plus haut atteint'}</span><span class="doux">${S.maintien ? { dans: 'Dans ta zone de maintien', dessus: 'Au-dessus de ta zone', dessous: 'Sous ta zone' }[zone(S)] : e.etat === 'ok' ? (e.jours > 730 ? 'Dans plus de 2 ans' : 'Arrivée le ' + dateFr(e.date, true)) : Math.floor(p * 100 + 1e-6) + ' % du chemin'}</span></div>
    <div class="carte ligne">${pix(PIX_ACT[type], 44)}<div class="pousse"><h3>${ACTIVITES[type].nom}</h3><p class="doux petit">${fait ? 'Quête du jour terminée' : 'Quête du jour'}</p></div><button class="btn court ${fait ? 'sec' : ''}" data-a="onglet" data-v="quete">${fait ? 'Voir' : 'Y aller'}</button></div>
    <div class="carte grand-ecran"><p class="doux petit">Ton poids, moyenne sur 7 jours</p>${datesPoids(S).length ? graphe() : ''}</div></div>`;
}

const SALLES = [['force', 'Force'], ['route', 'Route'], ['constance', 'Constance'], ['table', 'Chemin']];
function vueSucces() {
  const n = niveau(xpTotal(S)), su = succes(S), k = SALLES.findIndex(x => x[0] === seg.salle);
  return `<header class="haut"><button class="rond" style="margin-left:-12px" data-a="onglet" data-v="heros" aria-label="Retour">${ico('g')}</button><h1 class="pousse">Trophées</h1><strong>${su.filter(x => x.ok).length} sur ${su.length}</strong></header>
  <div class="ligne petit"><span>Niveau ${n.n}</span><span class="doux">${n.xp} / ${n.cout} XP</span></div>${barre('xs' + n.n, n.xp / n.cout, 'xp')}
  ${segments('salle', seg.salle, SALLES)}
  <div class="grille">${su.slice(k * 8, k * 8 + 8).map(x => `<div class="${x.ok ? 'ok' : ''}">${vignette(x, x.ok)}<h3>${x.nom}</h3><p class="petit doux">${x.txt}</p>${x.ok ? `<strong class="petit vert">${dateFr(S.seen.quand[x.id] || auj(), true)}</strong>` : `<strong class="petit">${avance(x)}</strong>`}</div>`).join('')}</div>`;
}
const avance = x => milliers2(x.val) + ' / ' + milliers2(x.cible) + (x.u || '');
const milliers2 = n => n % 1 ? kg(n) : milliers(n);

const segments = (cle, val, l) => `<div class="segs">${l.map(([k, t]) => `<button data-a="seg" data-k="${cle}" data-v="${k}" class="${val === k ? 'on' : ''}" aria-pressed="${val === k}">${t}</button>`).join('')}</div>`;
const seg = { repas: 'repas', poids: 'suivi', salle: 'force' };
let serieEd = null; // série dont on règle les répétitions
let exo = null; // exercice affiché, null = le premier non terminé

function bandeSemaine() {
  const t = auj();
  return `<header class="haut"><h1 class="pousse">${titreJour()}</h1><button class="rond" data-a="sem" data-v="-7" aria-label="Semaine précédente" ${semaineVue <= lundiDe(S.profile.startDate) ? 'disabled style="opacity:.3"' : ''}>${ico('g')}</button><button class="rond" data-a="sem" data-v="7" aria-label="Semaine suivante" ${semaineVue >= lundiDe(t) ? 'disabled style="opacity:.3"' : ''}>${ico('d')}</button></header>
  <div class="semaine" style="margin-top:0">${JOURS.map((j, i) => {
    const d = plus(semaineVue, i), x = S.days[d], ok = onglet === 'repas' ? nbRepas(x) === REPAS.length : x && x.act;
    return `<button data-a="jour" data-v="${d}" aria-label="${j} ${dateFr(d)}${ok ? ', fait' : ''}" class="${d === jour ? 'sel' : ''} ${d === t ? 'auj' : ''}" ${d > t || d < S.profile.startDate ? 'disabled' : ''}><span class="petit">${j.slice(0, 3)}</span><span class="nb">${jourDe(d).getDate()}</span><span class="point ${ok ? 'fait' : onglet === 'quete' && planDu(S, d).type === 'repos' ? 'repos' : ''}">${ok ? ico('check') : ''}</span></button>`;
  }).join('')}</div>`;
}

const titreJour = () => jour === auj() ? 'Aujourd’hui' : JOURS[idxJour(jour)] + ' ' + dateFr(jour);
const charge = e => S.loads[e.id] ?? e.charge;

const MOIS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/* Bas de la quête : la série en cours et le vélo du mois. */
function bilan() {
  const n = serie(S, auj()), m = totalVelo(S, jour.slice(0, 7)), mois = MOIS_LONG[+jour.slice(5, 7) - 1];
  return `<div class="bilan"><div class="tuile large"><span class="vacille">${pix('flamme', 46)}</span><div>${n ? `<p><strong class="nb">${n}</strong> activité${n > 1 ? 's' : ''} d’affilée</p><p class="doux petit">Un jour raté est pardonné, pas deux de suite.</p>` : '<p><strong>Ta série est à relancer</strong></p><p class="doux petit">Elle repart dès ta prochaine activité.</p>'}</div></div>
    ${m.n ? `<div class="tuile">${pix('boussole', 38)}<div><strong class="nb">${kg(m.km)} km</strong><p class="doux petit">à vélo en ${mois}</p></div></div><div class="tuile">${pix('montagne', 38)}<div><strong class="nb">${milliers(m.up)} m</strong><p class="doux petit">grimpés en ${mois}</p></div></div>` : ''}</div>`;
}
const so0 = d => (d.sorties || []).some(x => x.type === d.act.type);
function vueQuete() {
  const pl = planDu(S, jour), d = S.days[jour] || {}, type = d.act ? d.act.type : d.choix || pl.type, c = consigne(type, jour);
  let corps;
  if (d.act) {
    corps = `<div class="carte fait-carte">${canvasHeros(rang(S), 172)}<h2>${ACTIVITES[type].nom} : fait</h2><p class="doux">${d.act.min && !so0(d) ? duree(d.act.min) + ', ' : ''}+${ACTIVITES[type].xp} XP</p><button class="lien" data-a="annuler">Annuler</button></div>`;
  } else if (type === 'muscu') {
    const sets = d.sets || {};
    const finis = EXERCICES.map(e => Array.from({ length: c.series }, (_, i) => (sets[e.id] || [])[i]).every(Boolean));
    const x = exo ?? Math.max(0, finis.indexOf(false)), e = EXERCICES[x], f = sets[e.id] || [], cons = e.secondes ? null : conseilCharge(S, e.id, jour, +charge(e));
    const der = e.secondes ? -1 : f.map((v, i) => typeof v === 'number' ? i : -1).reduce((a, b) => Math.max(a, b), -1), ed = serieEd != null && typeof f[serieEd] === 'number' ? serieEd : der;
    corps = `<div class="pas">${EXERCICES.map((y, i) => `<button data-a="exo" data-v="${i}" class="${i === x ? 'ici' : ''} ${finis[i] ? 'fini' : ''}" aria-label="${y.nom}${finis[i] ? ', fini' : ''}"><i></i></button>`).join('')}</div>
      <div class="carte exo1"><div class="ligne"><div class="pousse"><h2>${e.nom}</h2><p class="doux">${c.series} × ${e.reps}</p></div>
        ${e.secondes ? (finis[x] || jour !== auj() ? '' : `<button class="jeton or" data-a="gainage">Lancer ${e.secondes} s</button>`) : `<button class="jeton" data-a="charge" data-v="${e.id}" aria-label="Changer la charge">${esc(kg(+charge(e), charge(e) % 1 ? 1 : 0))} ${e.unite}</button>`}</div>
        ${cons ? `<div class="conseil ${cons.monte ? 'monte' : ''}"><div class="ligne"><p>Dernière fois : ${cons.t}</p><button class="lien" data-a="histoExo" data-v="${e.id}">Historique</button></div>${cons.txt ? `<strong>${cons.txt}</strong>` : ''}</div>` : ''}<p style="margin-top:10px">${e.aide}</p>${cons ? '' : '<p class="doux petit">Garde 2 répétitions en réserve, arrête en cas de douleur.</p>'}
        <div class="series">${Array.from({ length: c.series }, (_, i) => `<button class="serie ${f[i] ? 'fait' : ''}" data-a="serie" data-v="${e.id}" data-i="${i}" aria-pressed="${!!f[i]}" aria-label="${e.nom}, série ${i + 1}">${typeof f[i] === 'number' ? f[i] : f[i] ? ico('check') : i + 1}</button>`).join('')}</div>
        ${ed >= 0 ? `<div class="reps"><button data-a="rep" data-v="-1" data-i="${ed}" data-e="${e.id}" aria-label="Une répétition de moins">−</button><span>Série ${ed + 1} : <strong>${f[ed]} reps</strong></span><button data-a="rep" data-v="1" data-i="${ed}" data-e="${e.id}" aria-label="Une répétition de plus">+</button></div>` : ''}
        <div class="fleches">${x ? `<button class="lien" data-a="exo" data-v="${x - 1}">${ico('g')}Précédent</button>` : '<span></span>'}${x < EXERCICES.length - 1 ? `<button class="lien" data-a="exo" data-v="${x + 1}">Suivant${ico('d')}</button>` : ''}</div></div>`;
  } else corps = '';
  const so = d.sorties || [];
  const sorties = so.length ? `<div class="carte" style="padding:4px 14px">${so.map((x, i) => `<div class="item" ${i ? '' : 'style="border:0"'}>${pix(PIX_ACT[x.type], 30)}<span class="pousse"><strong>${x.km ? kg(x.km) + ' km' : ACTIVITES[x.type].nom}</strong><span class="doux">, ${duree(x.min)}${x.up ? ', ' + Math.round(x.up) + ' m D+' : ''}</span></span><button class="rond" data-a="supSortie" data-v="${i}" aria-label="Supprimer la sortie">${ico('x')}</button></div>`).join('')}</div>` : '';
  return `${bandeSemaine()}
  <div class="ligne" style="margin-top:14px">${pix(PIX_ACT[type], 46)}<div class="pousse"><h2>${ACTIVITES[type].nom}</h2><p class="doux">${c.txt}</p></div>${d.act ? '' : '<button class="lien" data-a="autre">Changer</button>'}</div>
  ${corps}${sorties}
  ${d.act ? '' : `<div class="pile"><button class="btn" data-a="terminer" data-v="${type}">${type === 'repos' ? 'Repos respecté' : type === 'muscu' ? 'Terminer la séance' : 'C’est fait'}</button></div>`}
  ${type === 'muscu' && !d.act ? '' : bilan()}`;
}

function vueRepas() {
  const d = S.days[jour] || {}, m = d.meals || {}, f = d.foods || [];
  const k = f.reduce((a, x) => a + x.k, 0), p = f.reduce((a, x) => a + x.p, 0), T = S.targets;
  const rec = [], vus = new Set();
  Object.keys(S.days).sort().reverse().forEach(j => (S.days[j].foods || []).filter(x => !REPAS.some(r => r.options.some(o => o.n === x.n))).forEach(x => { const c = x.n + x.k + '/' + x.p; if (!vus.has(c) && rec.length < 6) { vus.add(c); rec.push(x); } }));
  dernierRec = rec;
  return `${bandeSemaine()}
  ${segments('repas', seg.repas, [['repas', 'Repas'], ['compteur', 'Compteur']])}
  ${seg.repas === 'repas' ? `  <div class="carte">${REPAS.map(r => {
    const mien = f.find(x => x.r === r.id), prog = mien && r.options.some(o => o.n === mien.n);
    const ouvert = r.id === (repasOuvert ?? (REPAS.find(y => !m[y.id]) || {}).id);
    if (!ouvert) return `<button class="bloc ferme" data-a="ouvreRepas" data-v="${r.id}" aria-expanded="false"><span class="case ${m[r.id] ? 'plein' : ''}">${ico('check')}</span><span class="titre pousse">${r.nom}</span><span class="doux">${m[r.id] ? (mien ? esc(mien.n) : 'Fait') : '≈ ' + r.options[0].k + ' kcal'}</span></button>`;
    return `<div class="bloc"><div class="ligne"><span class="titre">${r.nom}${m[r.id] && !prog ? ` <span class="vert">${ico('check')}</span>` : ''}</span><button class="lien" data-a="autreRepas" data-v="${r.id}">${m[r.id] && !prog ? (mien ? esc(mien.n) : 'Coché') : 'Autre'}</button></div>
      ${r.options.map((o, i) => { const on = m[r.id] && mien && mien.n === o.n; return `<button class="repas ${on ? 'fait' : ''}" data-a="repas" data-v="${r.id}" data-i="${i}" aria-pressed="${!!on}"><span class="case">${ico('check')}</span><span class="pousse">${o.t} <span class="doux">(≈\u00a0${o.k}\u00a0kcal)</span></span></button>`; }).join('')}</div>`;
  }).join('')}</div>` : `<div class="carte"><div class="pile" style="margin-top:0">
    <div><div class="ligne"><span>Calories</span><span><strong>${milliers(k)}</strong> <span class="doux">/ ${milliers(T.kcal)} kcal</span></span></div>${barre('k' + jour, k / T.kcal)}</div>
    <div><div class="ligne"><span>Protéines</span><span><strong>${milliers(p)}</strong> <span class="doux">/ ${T.prot} g</span></span></div>${barre('p' + jour, p / T.prot, '')}</div></div>
    <div style="margin-top:14px">${f.map((x, i) => `<div class="item"><span class="pousse">${esc(x.n)}</span><span class="doux">${milliers(x.k)} kcal, ${x.p} g</span><button class="rond" data-a="supAliment" data-v="${i}" aria-label="Supprimer ${esc(x.n)}">${ico('x')}</button></div>`).join('') || '<p class="doux">Rien de noté. Les repas cochés s’ajoutent ici tout seuls, en estimation.</p>'}</div>
    <div class="pile"><button class="btn sec" data-a="aliment">Ajouter un aliment</button></div>
    ${rec.length ? `<p class="doux petit" style="margin-top:14px">Récents</p><div class="puces">${rec.map((x, i) => `<button class="jeton" data-a="recent" data-v="${i}">${esc(x.n)}</button>`).join('')}</div>` : ''}</div>`}`;
}
let dernierRec = [], repasOuvert = null; // null = le premier repas pas encore coché

function graphe() {
  const ds = datesPoids(S), W = 360, H = 210, g = 34, dr = 8, h = 12, b = 26;
  const vals = ds.map(d => S.weights[d]).concat(S.profile.goal);
  let lo = Math.floor(Math.min(...vals) - 1), hi = Math.ceil(Math.max(...vals) + 1);
  const n = Math.max(1, ecart(ds[0], ds[ds.length - 1]));
  const x = d => ds.length === 1 ? (g + W - dr) / 2 : g + ecart(ds[0], d) / n * (W - g - dr), y = v => h + (hi - v) / (hi - lo) * (H - h - b);
  const pas = [1, 2, 5, 10, 20, 50].find(p => (hi - lo) / p <= 6) || 50;
  let gr = '';
  for (let v = Math.ceil(lo / pas) * pas; v <= hi; v += pas) if (Math.abs(y(v) - y(S.profile.goal)) > 12) gr += `<path d="M${g} ${y(v)}H${W - dr}" stroke="#eadbbd"/><text x="${g - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  const tr = ds.map((d, i) => (i ? 'L' : 'M') + x(d).toFixed(1) + ' ' + y(moyenne7(S, d)).toFixed(1)).join('');
  const yg = y(S.profile.goal);
  return `<svg class="graphe" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution du poids, de ${kg(S.weights[ds[0]])} à ${kg(S.weights[ds[ds.length - 1]])} kg">${gr}
    <path d="M${g} ${yg}H${W - dr}" stroke="#2f7d45" stroke-dasharray="5 5" stroke-width="1.500"/><text x="${g - 6}" y="${yg + 4}" text-anchor="end" style="fill:#2f7d45">${kg(S.profile.goal, S.profile.goal % 1 ? 1 : 0)}</text><text x="${W - dr}" y="${yg - 6}" text-anchor="end" style="fill:#2f7d45">Objectif</text>
    ${ds.map(d => `<circle cx="${x(d).toFixed(1)}" cy="${y(S.weights[d]).toFixed(1)}" r="${ds.length > 60 ? 1.8 : 3}" fill="#8a6a4a" opacity=".7"/>`).join('')}
    <path class="ligne-t" pathLength="1" d="${tr}" fill="none" stroke="#d9940f" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>
    ${ds.length > 1 ? `<text x="${g}" y="${H - 6}">${dateFr(ds[0])}</text><text x="${W - dr}" y="${H - 6}" text-anchor="end">${dateFr(ds[ds.length - 1])}</text>` : `<text x="${(g + W - dr) / 2}" y="${H - 6}" text-anchor="middle">${dateFr(ds[0])}</text>`}</svg>`;
}
let toutHisto = false;
function vuePoids() {
  const ds = datesPoids(S), e = estimation(S), [t, st] = texteEstimation(e), P = S.profile, a = poidsActuel(S), rn = rythmeNecessaire(S, auj());
  const suivi = ds.length ? ecart(P.startDate, ds[ds.length - 1]) : 0, l = [...ds].reverse(), delta = a - P.startWeight;
  let conseil = '';
  if (S.maintien) conseil = { dans: `Maintien : tu es dans ta zone, entre ${kg(P.goal - ZONE)} et ${kg(P.goal + ZONE)} kg. Si tu baisses encore, ajoute 200 kcal par jour.`, dessus: 'Ta moyenne est au-dessus de ta zone. Enlève 150 à 200 kcal par jour pendant 2 semaines.', dessous: 'Ta moyenne est sous ta zone. Ajoute 200 à 300 kcal par jour.' }[zone(S)];
  else if (e.semaine < -1 && suivi >= 28) conseil = 'Tu perds plus de 1 kg par semaine. Ajoute 150 à 200 kcal par jour, surtout si tu es fatigué.';
  else if (e.etat === 'stable' && suivi >= 21 && S.targets.kcal >= 1900) conseil = 'Ta moyenne stagne. Tu peux enlever 150 à 200 kcal par jour, puis attendre 2 semaines.';
  return `<header class="haut"><h1>Poids</h1><button class="btn court" data-a="peser">${S.weights[auj()] != null ? 'Corriger' : 'Me peser'}</button></header>
  ${segments('poids', seg.poids, [['suivi', 'Suivi'], ['pesees', 'Pesées']])}
  ${seg.poids === 'suivi' ? `
  <div class="carte" style="padding:10px"><p class="doux petit" style="padding:0 6px">Points : pesées. Ligne dorée : moyenne sur 7 jours.</p>${ds.length ? graphe() : '<p style="padding:24px 6px">Note ton poids pour lancer la courbe.</p>'}</div>
  ${conseil ? `<p class="carte or">${conseil}</p>` : ''}${e.etat === 'atteint' && !S.maintien ? '<div class="carte"><h3>Objectif atteint, bravo</h3><p>Le maintien ajoute 200 kcal par jour et surveille une zone de 2 kg autour de ton objectif.</p><div class="pile"><button class="btn" data-a="maintien">Passer en maintien</button></div></div>' : ''}
  <section class="stats" style="margin-top:14px;gap:8px 14px">
    <div><span class="doux">Moyenne 7 jours</span><span class="nb">${kg(a)} kg</span></div>
    <div><span class="doux">Depuis le départ</span><span class="nb">${delta > 0.049 ? '+' : delta < -0.049 ? '−' : ''}${kg(Math.abs(delta))} kg</span></div>
    <div><span class="doux">Il reste</span><span class="nb">${kg(e.reste)} kg</span></div>
    <div><span class="doux">Rythme par semaine</span><span class="nb">${e.semaine != null ? (e.semaine > 0 ? '+' : '−') + kg(Math.abs(e.semaine), 2) + ' kg' : 'Pas encore'}</span></div></section>
  ${S.maintien || e.etat === 'atteint' ? '' : `<section style="margin-top:14px"><p class="doux">Arrivée estimée à ${kg(P.goal)} kg</p><p class="nb" style="font-size:34px">${t}</p><p class="doux petit">${st}</p>
    ${e.reste && rn != null ? `<p style="margin-top:12px">Pour le ${dateFr(P.goalDate, true)}, il faut ${kg(rn, 2)} kg par semaine.${rn > 1 ? ' C’est plus que les 0,5 à 1 kg conseillés : décale plutôt la date.' : ''}</p>` : ''}</section>`}` : `<div class="carte"><div>${l.slice(0, toutHisto ? 9999 : 8).map(d => `<div class="item"><span class="pousse">${JOURS[idxJour(d)]} ${dateFr(d)}</span><strong>${kg(S.weights[d])} kg</strong><button class="rond" data-a="supPoids" data-v="${d}" aria-label="Supprimer la pesée du ${dateFr(d)}">${ico('x')}</button></div>`).join('')}</div>${l.length > 8 && !toutHisto ? '<button class="lien" data-a="histo">Tout afficher</button>' : ''}</div>`}`;
}

function etatNotif() { try { return JSON.parse(N.status()); } catch (e) { return {}; } }
function vueReglages() {
  const R = S.rem, P = S.profile, n = etatNotif(), pl = S.plans[S.plans.length - 1].week;
  const inter = (id, on, t) => `<label class="ligne" style="min-height:48px"><h3>${t}</h3><input type="checkbox" class="inter" data-c="${id}" ${on ? 'checked' : ''}></label>`;
  return `<header class="haut"><button class="rond" style="margin-left:-12px" data-a="onglet" data-v="heros" aria-label="Retour">${ico('g')}</button><h1 class="pousse">Réglages</h1></header>
  ${vueSync()}
  ${Sync.web ? '' : `<section><h2>Notifications</h2>
    ${n.notif ? '<p class="vert" style="margin-top:8px">Autorisées</p>' : `<div class="carte"><p>Les notifications sont bloquées.</p><div class="pile"><button class="btn" data-a="askNotif">Autoriser</button></div></div>`}
    ${n.battery ? '<p class="vert">Batterie sans restriction</p>' : `<div class="carte"><p>L’économie de batterie peut bloquer les rappels quand l’app est fermée.</p><div class="pile"><button class="btn" data-a="askBattery">Lever la restriction</button></div></div>`}
    ${n.notif ? '<div class="pile"><button class="btn sec" data-a="test">Tester : une notif dans 1 minute</button></div><p class="doux petit" style="margin-top:8px">Lance le test puis ferme l’app pour vérifier.</p>' : ''}</section>`}
  <section><h2>Rappels</h2>${Sync.web ? '<p class="doux" style="margin-top:6px">Ils sonnent sur ton téléphone. Un changement fait ici s’applique quand tu y ouvres l’app.</p>' : ''}<div class="carte">${inter('weigh', R.weigh.on, 'Pesée')}<input type="time" data-c="weighTime" aria-label="Heure de la pesée" value="${R.weigh.time}"><div class="jours">${JOURS.map((j, i) => `<button data-a="jourPesee" data-v="${i}" aria-label="${j}" aria-pressed="${R.weigh.days.includes(i)}" class="${R.weigh.days.includes(i) ? 'on' : ''}">${j[0]}</button>`).join('')}</div></div>
    <div class="carte">${inter('act', R.act.on, 'Activité du jour')}<p class="doux">À l’heure du planning ci-dessous. Rien les jours de repos ni si c’est déjà fait.</p></div>
    <div class="carte">${inter('food', R.food.on, 'Repas à cocher')}<input type="time" data-c="foodTime" aria-label="Heure du rappel repas" value="${R.food.time}"></div>
    <div class="carte">${inter('backup', R.backup.on, 'Sauvegarde')}<p class="doux">Le dimanche, si tu n’as rien exporté depuis 7 jours.</p><input type="time" style="margin-top:10px" data-c="backupTime" aria-label="Heure du rappel de sauvegarde" value="${R.backup.time}"></div></section>
  <section><h2>Strava et compteur</h2>${n.health === 'on' ? `<p class="vert" style="margin-top:8px">Relié à Health Connect</p><p class="doux">Tes sorties se lisent à chaque ouverture de l’app.</p><div class="pile"><button class="btn sec" data-a="synchro">Synchroniser maintenant</button></div>`
    : n.health === 'off' ? `<div class="carte"><p>1. Dans Strava : onglet profil, roue dentée, gestion des applis et appareils, puis Health Connect.<br>2. Ici, autorise la lecture de l’exercice, de la distance et du dénivelé.</p><div class="pile"><button class="btn" data-a="relier">Relier à Health Connect</button></div></div>`
    : `<p class="doux" style="margin-top:8px">${Sync.web ? 'Les sorties lues par ton téléphone arrivent ici avec la synchronisation.' : 'La lecture automatique demande Android 14 ou plus.'}</p>`}<div class="pile"><button class="btn sec" data-a="fichierSortie">Importer une sortie (.fit ou .gpx)</button></div></section>
  <section><h2>Planning</h2>${pl.map((x, i) => `<div class="planl"><span>${JOURS[i]}</span><select data-c="planType" data-i="${i}" aria-label="Activité du ${JOURS[i]}">${Object.entries(ACTIVITES).map(([k, a]) => `<option value="${k}" ${k === x.type ? 'selected' : ''}>${a.nom}</option>`).join('')}</select><input type="time" data-c="planTime" data-i="${i}" aria-label="Heure du ${JOURS[i]}" value="${x.time}" ${x.type === 'repos' ? 'disabled style="opacity:.35"' : ''}></div>`).join('')}</section>
  <section><h2>Affichage</h2><div class="carte">${inter('anims', !calme(), 'Animations')}</div></section>
  <section><h2>Profil et objectifs</h2><p style="margin-top:8px">Objectif ${kg(P.goal)} kg pour le ${dateFr(P.goalDate, true)}.<br>${milliers(S.targets.kcal)} kcal et ${S.targets.prot} g de protéines par jour.</p><div class="pile"><button class="btn sec" data-a="profil">Modifier</button></div></section>
  <section id="donnees"><h2>Mes données</h2><p style="margin-top:6px">${S.lastExport ? 'Dernier export : ' + dateFr(S.lastExport, true) : 'Jamais exporté'}</p><p class="doux" style="margin-top:6px">Le fichier JSON contient tout. Garde-le ailleurs (Drive, mail) avant de désinstaller ou de changer d’appareil.</p><div class="pile"><button class="btn sec" data-a="exporter">Exporter mes données</button><button class="btn sec" data-a="importer">Importer un fichier</button></div></section>`;
}

function vueIntro() {
  return `<div class="intro"><div class="scene">${canvasHeros(0, 200)}</div><h1>Prépare ta quête</h1>${Sync.compte() && Sync.compte().refresh ? '<p class="doux" style="margin-top:8px">Tu es connecté, mais aucune quête n’est encore en ligne. Synchronise d’abord ton téléphone, ou commence ici.</p>' : '<div class="pile"><button class="btn sec" data-a="syncConnecte">J’ai déjà une quête : me connecter</button></div>'}
    <label class="champ"><span>Prénom</span><input id="f-nom" maxlength="24" autocomplete="off"></label>
    <div class="duo"><label class="champ"><span>Poids actuel (kg)</span><input id="f-poids" inputmode="decimal"></label><label class="champ"><span>Taille (cm)</span><input id="f-taille" inputmode="numeric"></label></div>
    <div class="duo"><label class="champ"><span>Objectif (kg)</span><input id="f-but" inputmode="decimal"></label><label class="champ"><span>Pour le</span><input id="f-date" type="date"></label></div>
    <p class="erreur" id="f-err" role="alert"></p><div class="pile" style="margin-top:0"><button class="btn" data-a="commencer">Commencer</button><button class="btn sec" data-a="importer">J’ai déjà un fichier de sauvegarde</button></div></div>`;
}

let affiche = null;
function dessine(entre = true) {
  const v = $('#vue'); bulleDe = null;
  document.activeElement && document.activeElement.blur && document.activeElement.blur();
  v.innerHTML = !S ? vueIntro() : { heros: vueHeros, quete: vueQuete, repas: vueRepas, poids: vuePoids, reglages: vueReglages, succes: vueSucces }[onglet]();
  v.classList.toggle('entre', entre);
  v.classList.toggle('accueil', !!S && onglet === 'heros');
  if (S && onglet === 'heros') { const q = S.seen.quand; Taverne.monte($('#taverne'), succes(S).map(x => ({ ...x, neuf: q[x.id] === auj() })), rang(S), progression(S)); }
  animeHeros();
  $('#nav').hidden = !S;
  if (S) $('#nav').innerHTML = [['heros', 'Héros'], ['quete', 'Quête'], ['repas', 'Repas'], ['poids', 'Poids']].map(([k, t]) => `<button data-a="onglet" data-v="${k}" class="${k === onglet ? 'sel' : ''}" ${k === onglet ? 'aria-current="page"' : ''}>${pix({ heros: 'heaume', quete: 'epee', repas: 'poulet', poids: 'balance' }[k], 38)}${t}</button>`).join('');
  v.querySelectorAll('[data-b]').forEach(b => {
    b.style.width = (avant[b.dataset.b] || 0) + '%'; b.offsetWidth; b.style.width = b.dataset.p + '%'; avant[b.dataset.b] = b.dataset.p;
  });
  const nb = v.querySelector('[data-n]');
  if (nb && affiche !== null && affiche !== +nb.dataset.n && !calme()) compte(nb, affiche, +nb.dataset.n);
  if (nb) affiche = +nb.dataset.n;
  N.keepOn(!!S && onglet === 'quete' && jour === auj() && !!(S.days[jour] && S.days[jour].sets && !S.days[jour].act));
}
function compte(e, a, b) {
  const t0 = performance.now();
  (function f(t) { const p = Math.min(1, (t - t0) / 800), q = 1 - (1 - p) ** 3; e.textContent = kg(a + (b - a) * q); if (p < 1 && e.isConnected) requestAnimationFrame(f); })(t0);
}

/* ---------- Fenêtres ---------- */
const dlg = $('#dlg');
let surOk = null;
function ouvre(html, ok) { surOk = ok || null; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }
const ferme = () => { surOk = null; dlg.close(); };
const boutons = (t, cl = '') => `<p class="erreur" id="d-err" role="alert"></p><div class="pile" style="margin-top:0"><button class="btn ${cl}" data-a="ok">${t}</button><button class="btn sec" data-a="ferme">Annuler</button></div>`;
const erreur = t => { $('#d-err').textContent = t; return false; };
const confirme = (t, p, b, ok, cl) => ouvre(`<h2>${t}</h2><p class="doux" style="margin-top:8px">${p}</p>${boutons(b, cl)}`, ok);
const jourS = () => S.days[jour] || (S.days[jour] = {});

/* ---------- Chrono ---------- */
let chrono = null;
function lanceChrono(s, txt, fin) {
  arreteChrono();
  chrono = { fin: Date.now() + s * 1000, s, cb: fin };
  const e = $('#chrono');
  e.innerHTML = `<span class="nb"></span><span class="pousse">${txt}</span><button data-a="passe">Passer</button><i></i>`; e.hidden = false;
  chrono.t = setInterval(tic, 200); tic(); document.body.classList.add('repos-en-cours');
  N.rest(s, txt === 'Repos' ? 'Repos terminé, série suivante' : 'Gainage terminé');
}
function tic() {
  const r = Math.max(0, chrono.fin - Date.now()), e = $('#chrono'), s = Math.ceil(r / 1000);
  e.querySelector('.nb').textContent = s >= 60 ? Math.floor(s / 60) + ':' + pad(s % 60) : s;
  e.querySelector('i').style.transform = `scaleX(${r / chrono.s / 1000})`;
  if (!r) { const cb = chrono.cb; arreteChrono(); N.vibrate(350); if (cb) cb(); }
}
function arreteChrono() { if (chrono) { clearInterval(chrono.t); N.rest(0, ''); } chrono = null; $('#chrono').hidden = true; document.body.classList.remove('repos-en-cours'); }

const suivant = () => { exo = null; serieEd = null; if (onglet === 'quete' && !dlg.open) dessine(false); };
function cocheSerie(id, i, on) {
  const d = jourS(); d.sets = d.sets || {}; const f = d.sets[id] = d.sets[id] || [];
  for (let k = 0; k < i; k++) f[k] = !!f[k];
  // propose les répétitions de la série précédente, sinon de la dernière séance, sinon 10
  const ex = EXERCICES.find(e => e.id === id), h = historique(S, id, jour)[0];
  f[i] = !on ? false : ex.secondes ? true : (typeof f[i - 1] === 'number' && f[i - 1]) || (h && (h.reps[i] || h.reps[0])) || 10;
  if (on && !ex.secondes) { (d.kgs = d.kgs || {})[id] = +charge(ex); serieEd = i; } else serieEd = null;
  // reste sur l'exercice tant qu'il n'est pas fini, puis passe au suivant
  const x = EXERCICES.findIndex(e => e.id === id), nb = consigne('muscu', jour).series;
  const fini = on && Array.from({ length: nb }, (_, k) => f[k]).every(Boolean); exo = x;
  valider();
  const b = document.querySelector(`[data-a=serie][data-v=${id}][data-i="${i}"]`);
  if (on && b) { b.classList.add('neuf'); jaillit(); }
  if (on && jour === auj()) {
    const n = consigne('muscu', jour).series, tout = EXERCICES.every(e => Array.from({ length: n }, (_, k) => (d.sets[e.id] || [])[k]).every(Boolean));
    if (tout) { arreteChrono(); toast('Toutes les séries sont faites, termine la séance'); } else lanceChrono(REPOS_S, 'Repos', () => { toast(fini ? 'Exercice suivant' : 'Série suivante'); if (fini && exo === x) suivant(); });
  } else if (!on) arreteChrono();
}

/* ---------- Actions ---------- */
const PHRASES = [
  ['Avant, je labourais. Maintenant, je m’entraîne.', 'Cette fourche, c’est provisoire.'],
  ['Une épée ! Ça change de la fourche.', 'Tu vois la lueur ? Moi aussi.'],
  ['L’armure pèse, mais je tiens.', 'La régularité bat le talent.'],
  ['L’or de l’aura, c’est ta sueur.', 'La moitié du chemin est derrière nous.'],
  ['Mes pieds ne touchent plus le sol.', 'La foudre m’obéit, presque.'],
  ['La foudre, c’est moi.', 'Dire que j’ai commencé avec une fourche.'],
];
let bulleDe = null, iPhrase = 0;
function bulle(html, x, y, dessous) {
  const e = $('#bulle'), W = e.parentElement.clientWidth; e.innerHTML = html; e.hidden = false; e.className = 'bulle ' + (dessous ? 'dessous' : 'dessus');
  const w = e.offsetWidth, g = Math.max(10, Math.min(W - w - 10, x - w / 2));
  e.style.left = g + 'px'; e.style.top = (dessous ? y : y - e.offsetHeight) + 'px'; e.style.setProperty('--f', Math.max(16, Math.min(w - 16, x - g)) + 'px');
  e.style.animation = 'none'; e.offsetWidth; e.style.animation = '';
}
function fermeBulle() { const e = $('#bulle'); bulleDe = null; if (e && !e.hidden) { e.hidden = true; Taverne.lache(); } }
/* Petits carrés qui jaillissent là où on vient de toucher. */
let doigt = [0, 0];
function jaillit(n = 12) {
  if (calme()) return;
  const d = document.createElement('div'); d.className = 'jaillit'; d.style.left = doigt[0] + 'px'; d.style.top = doigt[1] + 'px';
  d.innerHTML = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, r = 34 + i * 17 % 30; return `<i style="--x:${Math.cos(a) * r | 0}px;--y:${Math.sin(a) * r | 0}px;background:${['#f4bf45', '#5cb56a', '#fff6e0', '#d9503f'][i % 4]}"></i>`; }).join('');
  document.body.append(d); setTimeout(() => d.remove(), 700);
}
const A = {
  trophee(id) {
    if (bulleDe === id) return fermeBulle();
    const x = succes(S).find(t => t.id === id), p = Taverne.touche(id); bulleDe = id; N.vibrate(15);
    bulle(`<h3>${x.nom}</h3><p>${x.txt}</p>` + (x.ok ? `<p class="vert"><strong>Gagné le ${dateFr(S.seen.quand[id] || auj(), true)}</strong></p>` : `<div class="barre"><i style="width:${x.val / x.cible * 100}%"></i></div><p class="petit"><strong>${avance(x)}</strong></p>`), p.x, p.dessous ? p.bas + 8 : p.haut - 8, p.dessous);
  },
  heros() {
    if (bulleDe === 'heros') return fermeBulle();
    const d = S.days[auj()], t = d && d.act ? null : planDu(S, auj()).type, p = Taverne.joie(); bulleDe = 'heros'; N.vibrate(15);
    const txt = iPhrase % 2 === 0 ? (t ? { muscu: 'Muscu aujourd’hui. On y va ?', velo: 'Le gravel nous attend !', marche: 'Une petite marche, ça te dit ?', repos: 'Repos aujourd’hui. Profite !' }[t] : 'Quête terminée. Bien joué !') : PHRASES[rang(S)][(iPhrase >> 1) % 2];
    iPhrase++; bulle(`<p>${txt}</p>`, p.x, p.haut - 6, false);
  },
  etagere(v) { fermeBulle(); Taverne.page(+v); },
  onglet(v) {
    const o = ['heros', 'quete', 'repas', 'poids'], a = o.indexOf(onglet), b = o.indexOf(v); $('#vue').dataset.sens = a < 0 || b < 0 || a === b ? '' : b > a ? 'd' : 'g';
    onglet = v; exo = null; serieEd = null; repasOuvert = null; if (v !== 'reglages') { jour = auj(); semaineVue = lundiDe(jour); } toutHisto = false; dessine(); scrollTo(0, 0); },
  reglages() { A.onglet('reglages'); }, fete, ferme, ok() { if (surOk && surOk() !== false) ferme(); },
  passe() { arreteChrono(); const d = S.days[jour] || {}, e = EXERCICES[exo]; if (e && onglet === 'quete') { const f = (d.sets || {})[e.id] || [], n = consigne('muscu', jour).series; if (Array.from({ length: n }, (_, k) => f[k]).every(Boolean)) suivant(); } }, histo() { toutHisto = true; dessine(false); },
  sem(v) { semaineVue = plus(semaineVue, +v); dessine(false); },
  seg(v, el) { seg[el.dataset.k] = v; dessine(false); scrollTo(0, 0); },
  exo(v) { exo = +v; serieEd = null; dessine(false); },
  jour(v) { jour = v; repasOuvert = null; exo = null; serieEd = null; arreteChrono(); dessine(false); },
  commencer() {
    const p = { name: $('#f-nom').value.trim(), weight: lire($('#f-poids').value), height: lire($('#f-taille').value), goal: lire($('#f-but').value), goalDate: $('#f-date').value };
    const e = controle(p, p.weight); if (e) { $('#f-err').textContent = e; return; }
    p.weight = Math.round(p.weight * 10) / 10; p.goal = Math.round(p.goal * 10) / 10;
    S = nouvelEtat(p, auj()); sauver(); onglet = 'heros'; dessine(); scrollTo(0, 0); N.askNotif();
  },
  peser() {
    const v = S.weights[auj()] ?? S.weights[datesPoids(S).pop()] ?? S.profile.startWeight;
    ouvre(`<h2>Ton poids</h2><div class="regle"><button data-a="pas" data-v="-0.1" aria-label="Moins 100 g">−</button><input id="d-kg" inputmode="decimal" aria-label="Poids en kg" value="${kg(v)}"><button data-a="pas" data-v="0.1" aria-label="Plus 100 g">+</button></div>
      <label class="champ"><span>Date</span><input id="d-date" type="date" value="${auj()}" min="${S.profile.startDate}" max="${auj()}"></label>${boutons('Enregistrer')}`, () => {
      const w = Math.round(lire($('#d-kg').value) * 10) / 10, d = $('#d-date').value;
      if (!(w >= 30 && w <= 350)) return erreur('Entre un poids entre 30 et 350 kg.');
      if (!d || d > auj() || d < S.profile.startDate) return erreur('Choisis une date entre le début de la quête et aujourd’hui.');
      const neuf = S.weights[d] == null; S.weights[d] = w; valider(neuf ? 'Pesée notée, +15 XP' : 'Pesée corrigée');
    });
  },
  pas(v) { const i = $('#d-kg'), x = lire(i.value); if (!isNaN(x)) i.value = kg(Math.round((x + +v) * 10) / 10); },
  supPoids(d) {
    if (datesPoids(S).length === 1) return toast('Garde au moins une pesée');
    confirme('Supprimer cette pesée ?', `${kg(S.weights[d])} kg, le ${dateFr(d, true)}.`, 'Supprimer', () => { delete S.weights[d]; valider('Pesée supprimée'); }, 'danger');
  },
  serie(id, el) {
    const i = +el.dataset.i, v = (((S.days[jour] || {}).sets || {})[id] || [])[i];
    // premier appui : coche ; appui sur une autre série faite : règle ses reps ; appui sur la série réglée : décoche
    if (typeof v === 'number' && serieEd !== i) { serieEd = i; dessine(false); return; }
    cocheSerie(id, i, !v);
  },
  rep(v, el) {
    const f = S.days[jour].sets[el.dataset.e], i = +el.dataset.i;
    f[i] = Math.min(50, Math.max(1, f[i] + +v)); serieEd = i; sauver(); dessine(false);
  },
  histoExo(id) {
    const e = EXERCICES.find(x => x.id === id), h = historique(S, id, plus(auj(), 1)).slice(0, 8);
    ouvre(`<h2>${e.nom}</h2><div style="margin:8px 0 14px">${h.map(x => `<div class="item"><span class="pousse">${dateFr(x.date, true)}</span><span>${x.reps.join(', ')} reps</span><strong>${kg(x.kg, x.kg % 1 ? 1 : 0)} kg</strong></div>`).join('')}</div><button class="btn sec" data-a="ferme">Fermer</button>`);
  },
  gainage() {
    exo = EXERCICES.length - 1;
    const f = ((S.days[jour] || {}).sets || {}).gainage || [], n = consigne('muscu', jour).series;
    let i = 0; while (i < n && f[i]) i++;
    if (i < n) lanceChrono(30, 'Gainage, tiens bon', () => cocheSerie('gainage', i, true));
  },
  charge(id) {
    const e = EXERCICES.find(x => x.id === id);
    ouvre(`<h2>${e.nom}</h2><label class="champ"><span>Charge ${e.unite === 'kg' ? '(kg)' : 'par haltère (kg)'}</span><input id="d-ch" inputmode="decimal" value="${kg(+charge(e))}"></label>${boutons('Enregistrer')}`, () => {
      const v = Math.round(lire($('#d-ch').value) * 10) / 10; if (!(v >= 0 && v <= 200)) return erreur('Entre une charge entre 0 et 200 kg.');
      S.loads[id] = v; const d = S.days[jour]; if (d && d.kgs && d.kgs[id] != null && !d.act) d.kgs[id] = v; valider();
    });
  },
  terminer(type) {
    const c = consigne(type, jour);
    const deja = ((S.days[jour] || {}).sorties || []).find(x => x.type === type);
    const fin = min => { const d = jourS(); d.act = { type, min }; delete d.sansAuto; delete d.choix; arreteChrono(); valider('+' + ACTIVITES[type].xp + ' XP'); jaillit(20); scrollTo({ top: 0, behavior: 'smooth' }); };
    if (type === 'repos') return fin(0);
    ouvre(`<h2>${ACTIVITES[type].nom} terminée</h2><label class="champ"><span>Durée (minutes)</span><input id="d-min" inputmode="numeric" value="${deja ? Math.round(deja.min) : c.min}"></label>${type === 'muscu' || deja ? '' : `<div class="duo"><label class="champ"><span>Distance (km)</span><input id="d-km" inputmode="decimal" placeholder="Facultatif"></label><label class="champ"><span>Dénivelé (m)</span><input id="d-up" inputmode="numeric" placeholder="Facultatif"></label></div>`}${boutons('Valider')}`.replace('Vélo terminée', 'Vélo terminé'), () => {
      const m = Math.round(lire($('#d-min').value)); if (!(m >= 1 && m <= 1440)) return erreur('Entre une durée entre 1 et 1440 minutes.');
      if ($('#d-km')) {
        const km = $('#d-km').value.trim() ? lire($('#d-km').value) : 0, up = $('#d-up').value.trim() ? lire($('#d-up').value) : 0;
        if (!(km >= 0 && km <= 2000)) return erreur('Vérifie la distance.');
        if (!(up >= 0 && up <= 30000)) return erreur('Vérifie le dénivelé.');
        const d = jourS(); (d.sorties = d.sorties || []).push({ id: 'manuel', t: 0, type, min: m, km: Math.round(km * 10) / 10, up: Math.round(up) });
      }
      fin(m);
    });
  },
  autre() {
    ouvre(`<h2>Faire autre chose</h2><div class="pile">${Object.entries(ACTIVITES).map(([k, a]) => `<button class="btn sec" style="justify-content:flex-start" data-a="choix" data-v="${k}">${ico(k)}${a.nom}</button>`).join('')}<button class="lien" data-a="ferme">Annuler</button></div>`);
  },
  choix(v) { jourS().choix = v; arreteChrono(); ferme(); sauver(); dessine(false); },
  annuler() { const d = jourS(); delete d.act; d.sansAuto = true; if (d.sorties) d.sorties = d.sorties.filter(x => x.t); valider('Activité annulée'); },
  ouvreRepas(v) { repasOuvert = v; dessine(false); },
  repas(id, el) {
    repasOuvert = null;
    const d = jourS(), o = REPAS.find(r => r.id === id).options[+el.dataset.i]; d.meals = d.meals || {};
    const f = d.foods || [], mien = f.find(x => x.r === id), on = !(d.meals[id] && mien && mien.n === o.n);
    d.foods = f.filter(x => x.r !== id); d.meals[id] = on;
    if (on) d.foods.push({ n: o.n, k: o.k, p: o.p, r: id });
    valider(on ? `+${o.k} kcal et ${o.p} g de protéines` : 'Repas décoché');
    const b = document.querySelector(`[data-a=repas][data-v=${id}][data-i="${el.dataset.i}"]`); if (on) jaillit(); if (on && b) b.classList.add('neuf');
  },
  autreRepas(id) {
    const d = S.days[jour] || {}, r = REPAS.find(x => x.id === id), prog = (d.foods || []).find(x => x.r === id && r.options.some(o => o.n === x.n));
    if (d.meals && d.meals[id] && !prog) return confirme('Décocher ce repas ?', 'Ses calories sont aussi retirées du compteur.', 'Décocher', () => { d.meals[id] = false; d.foods = (d.foods || []).filter(x => x.r !== id); valider('Repas décoché'); });
    A.aliment(id);
  },
  aliment(r) {
    ouvre(`<h2>${r ? REPAS.find(x => x.id === r).nom + ' : autre chose' : 'Ajouter un aliment'}</h2><label class="champ"><span>Nom</span><input id="d-n" maxlength="40" autocomplete="off"></label><div class="duo"><label class="champ"><span>Calories (kcal)</span><input id="d-k" inputmode="numeric"></label><label class="champ"><span>Protéines (g)</span><input id="d-p" inputmode="decimal"></label></div>${boutons('Ajouter')}`, () => {
      const n = $('#d-n').value.trim(), k = Math.round(lire($('#d-k').value)), p = $('#d-p').value.trim() ? Math.round(lire($('#d-p').value)) : 0;
      if (!n) return erreur('Donne un nom à cet aliment.');
      if (!(k >= 0 && k <= 9999)) return erreur('Entre les calories, visibles sur l’emballage.');
      if (!(p >= 0 && p <= 999)) return erreur('Vérifie les protéines.');
      if (r) { const d = jourS(); d.foods = (d.foods || []).filter(x => x.r !== r); (d.meals = d.meals || {})[r] = true; repasOuvert = null; ajoute({ n, k, p, r }); } else ajoute({ n, k, p });
    });
  },
  recent(i) { const { n, k, p } = dernierRec[+i]; ajoute({ n, k, p }); toast('Ajouté'); },
  supAliment(i) { const d = S.days[jour], [x] = d.foods.splice(+i, 1); if (x.r && d.meals) d.meals[x.r] = false; valider('Supprimé'); },
  jourPesee(i) { const l = S.rem.weigh.days, k = l.indexOf(+i); k < 0 ? l.push(+i) : l.splice(k, 1); sauver(); dessine(false); },
  profil() {
    const P = S.profile, T = S.targets;
    ouvre(`<h2>Profil et objectifs</h2><label class="champ"><span>Prénom</span><input id="d-nom" maxlength="24" value="${esc(P.name)}"></label>
      <div class="duo"><label class="champ"><span>Taille (cm)</span><input id="d-t" inputmode="numeric" value="${P.height}"></label><label class="champ"><span>Poids de départ</span><input id="d-s" inputmode="decimal" value="${kg(P.startWeight)}"></label></div>
      <div class="duo"><label class="champ"><span>Objectif (kg)</span><input id="d-g" inputmode="decimal" value="${kg(P.goal)}"></label><label class="champ"><span>Pour le</span><input id="d-gd" type="date" value="${P.goalDate}"></label></div>
      <div class="duo"><label class="champ"><span>Calories par jour</span><input id="d-kc" inputmode="numeric" value="${T.kcal}"></label><label class="champ"><span>Protéines (g)</span><input id="d-pr" inputmode="numeric" value="${T.prot}"></label></div>${boutons('Enregistrer')}`, () => {
      const p = { name: $('#d-nom').value.trim(), height: lire($('#d-t').value), goal: lire($('#d-g').value), goalDate: $('#d-gd').value }, w = lire($('#d-s').value), k = Math.round(lire($('#d-kc').value)), pr = Math.round(lire($('#d-pr').value));
      const e = controle(p, w); if (e) return erreur(e);
      if (!(k >= 1500 && k <= 6000)) return erreur('Calories entre 1500 et 6000. Plus bas, vois ça avec un médecin.');
      if (!(pr >= 30 && pr <= 400)) return erreur('Protéines entre 30 et 400 g.');
      if (Math.round(p.goal * 10) / 10 !== P.goal) delete S.maintien;
      Object.assign(P, p, { startWeight: Math.round(w * 10) / 10, goal: Math.round(p.goal * 10) / 10 }); S.targets = { kcal: k, prot: pr }; valider('Enregistré');
    });
  },
  supSortie(i) {
    const d = S.days[jour], x = d.sorties[+i];
    confirme('Supprimer cette sortie ?', 'Elle ne sera pas réimportée.', 'Supprimer', () => { d.sorties.splice(+i, 1); if (x.t) (S.ignores = S.ignores || []).push(x.id); valider('Sortie supprimée'); }, 'danger');
  },
  maintien() { S.maintien = { from: auj() }; S.targets.kcal += 200; valider('Mode maintien activé'); },
  relier() { N.askHealth(); }, synchro() { demandeSynchro = true; N.syncHealth(); }, fichierSortie() { N.importRide(); },
  askNotif() { N.askNotif(); }, askBattery() { N.askBattery(); },
  test() { N.testNotif(); toast('Notif de test dans 1 minute'); },
  syncConnecte() {
    const c = Sync.compte() || {};
    ouvre(`<h2>Se connecter</h2><p class="doux" style="margin-top:8px">Avec le compte créé dans ton projet Supabase.</p>${Sync.web ? '' : `<label class="champ"><span>Adresse du site</span><input id="d-site" type="url" autocapitalize="off" value="${esc(c.site || Sync.SITE)}"></label>`}<label class="champ"><span>E-mail</span><input id="d-mail" type="email" autocomplete="username" autocapitalize="off" value="${esc(c.email || '')}"></label><label class="champ"><span>Mot de passe</span><input id="d-mdp" type="password" autocomplete="current-password"></label>${boutons('Se connecter')}`, () => {
      const site = $('#d-site') ? $('#d-site').value.trim() : location.href, m = $('#d-mail').value.trim(), p = $('#d-mdp').value, b = dlg.querySelector('[data-a=ok]');
      if (!m || !p) return erreur('Entre ton e-mail et ton mot de passe.');
      if (b.disabled) return false;
      b.disabled = true; b.textContent = 'Connexion…'; erreur('');
      Sync.connecte(site, m, p).then(async e => {
        if (e) { if ($('#d-err')) erreur(e); b.disabled = false; b.textContent = 'Se connecter'; return; }
        ferme(); dessine(false); await Sync.lance(); if (!dlg.open) { dessine(false); if (Sync.etat() === 'ok') toast('Synchronisé'); }
      });
      return false;
    });
  },
  syncMaintenant() { Sync.lance().then(() => { if (Sync.etat() === 'ok') toast('À jour'); else toast(Sync.texte()); }); },
  syncGarde(v) { Sync.garde(v); },
  syncQuitte() {
    const reste = Sync.enAttente();
    confirme('Se déconnecter ?', Sync.web ? (reste ? 'Attention : des changements ne sont pas encore en ligne et seront perdus. ' : '') + 'Tes données sont effacées de ce navigateur, pas de ton compte.' : 'Tes données restent sur ce téléphone, mais ne se synchronisent plus.', 'Se déconnecter', () => {
      Sync.quitte(); if (Sync.web) { localStorage.removeItem('quete'); S = null; onglet = 'heros'; affiche = null; } dessine();
    }, 'danger');
  },
  exporter() { sauver(); N.exportFile('ascension-' + auj() + '.json'); },
  importer() { N.importFile(); },
};
function ajoute(x) { const d = jourS(); (d.foods = d.foods || []).push(x); valider(); }
function controle(p, w) {
  if (!p.name) return 'Entre ton prénom.';
  if (!(w >= 30 && w <= 350)) return 'Entre un poids entre 30 et 350 kg.';
  if (!(p.height >= 120 && p.height <= 230)) return 'Entre une taille entre 120 et 230 cm.';
  if (!(p.goal < w)) return 'L’objectif doit être sous le poids de départ.';
  if (p.goal < objectifMin(p.height)) return `Pour ta taille, reste au-dessus de ${objectifMin(p.height)} kg.`;
  if (!p.goalDate || p.goalDate <= auj()) return 'Choisis une date à venir.';
  return '';
}
// glisser le doigt sur les étagères change de page
let gliss = null;
document.addEventListener('touchstart', e => { gliss = e.target.closest('.zones') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
document.addEventListener('touchend', e => { if (!gliss) return; const t = e.changedTouches[0], dx = t.clientX - gliss[0]; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(t.clientY - gliss[1]) * 1.5) A.etagere(dx < 0 ? 1 : -1); gliss = null; }, { passive: true });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (e.clientX || e.clientY) doigt = [e.clientX, e.clientY];
  if (bulleDe && !(b && /^(trophee|heros)$/.test(b.dataset.a))) fermeBulle();
  if (b) A[b.dataset.a](b.dataset.v, b); else if (e.target === dlg && Sync.etat() !== 'choix') ferme();
});
dlg.addEventListener('cancel', e => { if (Sync.etat() === 'choix') e.preventDefault(); else surOk = null; });
dlg.addEventListener('keydown', e => { if (e.key === 'Enter' && surOk) { e.preventDefault(); A.ok(); } });
document.addEventListener('change', e => {
  const c = e.target.dataset.c, v = e.target.value; if (!c || !S) return;
  if (c === 'anims') { reglerAnims(e.target.checked); return; }
  const R = S.rem;
  if (c === 'weigh' || c === 'act' || c === 'food' || c === 'backup') R[c].on = e.target.checked;
  else if (!v) return dessine(false);
  else if (c === 'weighTime') R.weigh.time = v;
  else if (c === 'foodTime') R.food.time = v;
  else if (c === 'backupTime') R.backup.time = v;
  else {
    // un nouveau planning vaut à partir d'aujourd'hui, le passé ne change pas
    let p = S.plans[S.plans.length - 1];
    if (p.from !== auj()) { p = { from: auj(), week: p.week.map(x => ({ ...x })) }; S.plans.push(p); }
    p.week[+e.target.dataset.i][c === 'planType' ? 'type' : 'time'] = v;
    sauver(); if (c === 'planType') dessine(false); return;
  }
  sauver();
});

/* ---------- Appels venant d'Android ---------- */
window.retour = () => {
  if (!$('#fete').hidden) { fete(); return true; }
  if (dlg.open) { if (Sync.etat() !== 'choix') ferme(); return true; }
  if (bulleDe) { fermeBulle(); return true; }
  if (S && onglet !== 'heros') { A.onglet('heros'); return true; }
  return false;
};
window.exporte = ok => {
  if (ok && S) { S.lastExport = auj(); sauver(); if (onglet === 'reglages') dessine(false); }
  toast(ok ? 'Données exportées' : 'Export raté, réessaie');
};
window.ouvreVue = v => { if (S && v === 'donnees') { A.onglet('reglages'); $('#donnees').scrollIntoView(); } };
let demandeSynchro = false;
function recoit(l) {
  const avant0 = JSON.stringify(S.days), n = ajouteSorties(S, l, auj()), change = avant0 !== JSON.stringify(S.days);
  if (change) { if (dlg.open) sauver(); else valider(); }
  return [n, change];
}
/* Réponse de Health Connect : liste de sorties, ou { erreur } */
window.sorties = r => {
  const d = demandeSynchro; demandeSynchro = false;
  if (!S) return;
  if (!Array.isArray(r)) { if (d) toast('Lecture de Health Connect impossible, vérifie les autorisations'); return; }
  const [n, change] = recoit(r);
  if (n) toast(n > 1 ? n + ' sorties ajoutées' : 'Sortie ajoutée');
  else if (d) toast(r.length ? (change ? 'Sorties mises à jour' : 'Tout est déjà à jour') : 'Aucune sortie trouvée sur 30 jours');
};
window.fichierSortie = b64 => {
  let x = null;
  try {
    const b = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    x = lireFit(b);
    if (!x) {
      const doc = new DOMParser().parseFromString(new TextDecoder().decode(b), 'text/xml'), v = (p, t) => { const e = p.getElementsByTagName(t)[0]; return e ? e.textContent : ''; };
      const ty = (v(doc, 'type') || '').toLowerCase();
      x = resumeTrace([...doc.getElementsByTagName('trkpt')].map(p => ({ lat: +p.getAttribute('lat'), lon: +p.getAttribute('lon'), ele: v(p, 'ele') ? +v(p, 'ele') : NaN, t: Date.parse(v(p, 'time')) })), /walk|hik|marche|rando/.test(ty) ? 'marche' : 'velo');
    }
  } catch (e) { x = null; }
  if (!S) return toast('Configure d’abord ton profil');
  if (!x) return toast('Fichier non reconnu, choisis un .fit ou un .gpx');
  const date = iso(new Date(x.t));
  if (date < S.profile.startDate || date > auj()) return toast('Cette sortie date du ' + dateFr(date, true) + ', avant le début de ta quête');
  S.ignores = (S.ignores || []).filter(i => i !== x.id);
  const [n] = recoit([x]); onglet = 'quete'; jour = date; semaineVue = lundiDe(date); exo = null; if (!dlg.open) { dessine(); scrollTo(0, 0); }
  toast(n ? 'Sortie ajoutée' : 'Sortie déjà présente');
};
window.importe = t => {
  let o; try { o = JSON.parse(t); } catch (e) { o = null; }
  if (!verifier(o)) return ouvre(`<h2>Fichier non reconnu</h2><p class="doux" style="margin:8px 0 16px">Choisis un fichier JSON exporté depuis cette app. Rien n’a été modifié.</p><button class="btn" data-a="ferme">Compris</button>`);
  const faire = () => { S = migrer(o); S.lastExport = auj(); sauver(); affiche = null; onglet = 'heros'; dessine(); toast('Données importées'); };
  if (!S) { faire(); N.askNotif(); return; }
  confirme('Remplacer tes données ?', `Le fichier contient ${datesPoids(o).length} pesées et ${Object.values(o.days).filter(d => d.act).length} activités. Il remplace tout ce qui est dans l’app.`, 'Remplacer', faire, 'danger');
};
let vuJour = auj();
window.reprise = () => {
  Sync.bientot(200);
  if (S) N.syncHealth();
  if (vuJour !== auj()) { vuJour = auj(); if (S && !dlg.open) A.onglet(onglet); }
  else if (S && onglet === 'reglages' && !dlg.open) dessine(false);
};
document.addEventListener('visibilitychange', () => { if (document.hidden) Sync.lance(); else { window.reprise(); Taverne.relance(); } });

let redim = 0;
addEventListener('resize', () => { clearTimeout(redim); redim = setTimeout(() => { if (S && onglet === 'heros') { bulleDe = null; dessine(false); } }, 120); });

/* ---------- Démarrage ---------- */
(() => { const t = N.load(); if (t) { try { const o = JSON.parse(t); if (o && o.v === 1) S = migrer(o); } catch (e) { /* premier lancement */ } } })();
dessine();
Sync.lance();
