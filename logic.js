'use strict';
/* Calculs purs, sans affichage : dates, tendance, XP, série, succès. */

const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const jourDe = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const plus = (s, n) => { const d = jourDe(s); d.setDate(d.getDate() + n); return iso(d); };
const ecart = (a, b) => Math.round((jourDe(b) - jourDe(a)) / 864e5);
const idxJour = s => (jourDe(s).getDay() + 6) % 7;
const lundiDe = s => plus(s, -idxJour(s));

function nouvelEtat(p, today) {
  return {
    v: 1,
    profile: { name: p.name, height: p.height, startWeight: p.weight, startDate: today, goal: p.goal, goalDate: p.goalDate },
    weights: { [today]: p.weight },
    days: {},
    loads: {},
    plans: [{ from: today, week: SEMAINE_DEFAUT.map(x => ({ ...x })) }],
    targets: { kcal: 2100, prot: 140 },
    rem: { weigh: { on: true, time: '07:30', days: [0, 2, 5] }, act: { on: true }, food: { on: true, time: '21:00' }, backup: { on: true, time: '19:00' } },
    seen: { level: 1, rank: 0, ach: [], quand: {} },
  };
}

/* Complète les données créées par une version plus ancienne de l'app. */
function migrer(s) {
  if (!s.rem.backup) s.rem.backup = { on: true, time: '19:00' };
  // trophées : date de chacun, et ajout discret de ceux déjà mérités quand la liste s'agrandit
  const q = s.seen.quand = s.seen.quand || {}, ok = succes(s).filter(x => x.ok).map(x => x.id);
  Object.assign(q, datesSucces(s, ok.filter(id => !q[id])));
  s.seen.ach = ok.sort(); // même ordre sur tous les appareils
  return s;
}

function planDu(s, date) {
  let p = s.plans[0];
  for (const x of s.plans) if (x.from <= date) p = x;
  return p.week[idxJour(date)];
}

/* Consigne du jour, qui évolue selon les mois du programme. */
function consigne(type, date) {
  const m = date.slice(0, 7), jour = idxJour(date);
  const phase = m <= '2027-01' ? 0 : m <= '2027-03' ? 1 : 2;
  if (type === 'muscu') return { min: 40, series: phase ? 4 : 3, txt: '6 exercices, ' + (phase ? 4 : 3) + ' séries' };
  if (type === 'marche') return { min: 30, txt: '30 à 45 min' };
  if (type === 'repos') return { min: 0, txt: 'Récupère, ça compte aussi' };
  if (jour >= 5) return [
    { min: 60, txt: '1h à 1h15, à une allure où tu peux parler' },
    { min: 90, txt: '1h30 à 2h' },
    { min: 120, txt: '2h à 3h' }][phase];
  return { min: 45, txt: phase === 2 ? '45 min avec quelques côtes' : '45 min tranquille' };
}

const datesPoids = s => Object.keys(s.weights).sort();

/* Moyenne des pesées sur les 7 jours finissant à `date`. */
function moyenne7(s, date) {
  const de = plus(date, -6);
  const v = datesPoids(s).filter(d => d >= de && d <= date).map(d => s.weights[d]);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
function poidsActuel(s) {
  const d = datesPoids(s);
  return d.length ? moyenne7(s, d[d.length - 1]) : s.profile.startWeight;
}
function part(s, kg) {
  const { startWeight: a, goal: b } = s.profile;
  return a > b ? Math.min(1, Math.max(0, (a - kg) / (a - b))) : 1;
}
const progression = s => part(s, poidsActuel(s));
/* Le rang garde le meilleur niveau atteint : une remontée passagère n'enlève rien. */
function meilleurePart(s) {
  return datesPoids(s).reduce((m, d) => Math.max(m, part(s, moyenne7(s, d))), 0);
}
function rang(s) {
  const p = meilleurePart(s) + 1e-9;
  let r = 0;
  RANGS.forEach((x, i) => { if (p >= x.seuil) r = i; });
  return r;
}

/* Rythme (kg/semaine) par régression sur 28 jours, et date d'arrivée estimée. */
function estimation(s) {
  const all = datesPoids(s), last = all[all.length - 1];
  const actuel = poidsActuel(s), reste = actuel - s.profile.goal;
  if (reste <= 0.05) return { etat: 'atteint', reste: 0 };
  if (!last) return { etat: 'attente', manque: 4, reste };
  const d = all.filter(x => ecart(x, last) <= 27);
  const portee = d.length ? ecart(d[0], last) : 0;
  if (d.length < 4 || portee < 10) return { etat: 'attente', pesees: Math.max(0, 4 - d.length), jours: Math.max(0, 10 - portee), reste };
  const xs = d.map(x => ecart(d[0], x)), ys = d.map(x => s.weights[x]);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  let n = 0, q = 0;
  xs.forEach((x, i) => { n += (x - mx) * (ys[i] - my); q += (x - mx) ** 2; });
  const semaine = n / q * 7;
  if (semaine > -0.1) return { etat: 'stable', semaine, reste };
  const jours = Math.ceil(reste / -semaine * 7);
  return { etat: 'ok', semaine, reste, jours, date: plus(last, jours) };
}
function rythmeNecessaire(s, today) {
  const j = ecart(today, s.profile.goalDate);
  return j > 0 ? Math.max(0, poidsActuel(s) - s.profile.goal) / j * 7 : null;
}

const MIN_IMC = 18.5;
const objectifMin = taille => Math.ceil(MIN_IMC * (taille / 100) ** 2);

/* XP : calculée à partir du suivi, jamais du poids perdu. */
const nbRepas = d => d && d.meals ? REPAS.filter(r => d.meals[r.id]).length : 0;
function xpJour(s, date) {
  const d = s.days[date];
  let x = s.weights[date] != null ? 15 : 0;
  if (d) {
    if (d.act) x += ACTIVITES[d.act.type].xp;
    const n = nbRepas(d);
    x += n * 5 + (n === REPAS.length ? 10 : 0);
  }
  return x;
}
function xpTotal(s) {
  const dates = new Set([...Object.keys(s.days), ...Object.keys(s.weights)]);
  let t = 0; dates.forEach(d => { t += xpJour(s, d); });
  return t;
}
function niveau(xp) {
  let n = 1, cout = 100;
  while (xp >= cout) { xp -= cout; n++; cout += 50; }
  return { n, xp, cout };
}

/* Série : repos prévu neutre, un jour raté toléré, deux d'affilée la cassent. */
function serie(s, today) {
  let n = 0, rates = 0;
  for (let d = today; d >= s.profile.startDate; d = plus(d, -1)) {
    const j = s.days[d];
    if (j && j.act && j.act.type !== 'repos') { n++; rates = 0; }
    else if (d === today || planDu(s, d).type === 'repos') continue;
    else if (++rates >= 2) break;
  }
  return n;
}
function meilleureSerie(s) {
  return Object.keys(s.days).reduce((m, d) => Math.max(m, serie(s, d)), 0);
}

/* img : dessin dans pixel.js. or : socle bronze (0), argent (1) ou or (2). Une ligne d'étagère = 8 trophées. */
const SUCCES = [
  // la force
  { id: 'm1', img: 'haltere', or: 0, nom: 'Première fonte', txt: 'Terminer une séance de muscu', cible: 1, v: c => c.muscu },
  { id: 'm10', img: 'gantelet', or: 0, nom: 'Bras de fer', txt: '10 séances de muscu', cible: 10, v: c => c.muscu },
  { id: 'm25', img: 'enclume', or: 1, nom: 'Forgeron', txt: '25 séances de muscu', cible: 25, v: c => c.muscu },
  { id: 'm50', img: 'marteau', or: 2, nom: 'Titan', txt: '50 séances de muscu', cible: 50, v: c => c.muscu },
  { id: 'c1', img: 'fleche', or: 0, nom: 'Un cran au-dessus', txt: 'Augmenter la charge d’un exercice', cible: 1, v: c => c.monte },
  { id: 'g30', img: 'tortue', or: 1, nom: 'Carapace', txt: '30 gainages de 30 secondes', cible: 30, v: c => c.gainage },
  { id: 't10', img: 'rocher', or: 1, nom: 'Casseur de cailloux', txt: '10 tonnes soulevées au total', cible: 10, v: c => c.tonnes, u: ' t' },
  { id: 't50', img: 'pilier', or: 2, nom: 'Pilier du temple', txt: '50 tonnes soulevées au total', cible: 50, v: c => c.tonnes, u: ' t' },
  // la route
  { id: 'v1', img: 'roue', or: 0, nom: 'Premier tour de roue', txt: 'Terminer une sortie vélo', cible: 1, v: c => c.velo },
  { id: 'v10', img: 'fer', or: 0, nom: 'Cavalier du gravel', txt: '10 sorties vélo', cible: 10, v: c => c.velo },
  { id: 'l50', img: 'drapeau', or: 1, nom: 'Longue route', txt: 'Une sortie vélo de 50 km', cible: 50, v: c => c.longue, u: ' km' },
  { id: 'k100', img: 'boussole', or: 0, nom: 'Explorateur', txt: '100 km à vélo', cible: 100, v: c => c.km, u: ' km' },
  { id: 'k500', img: 'carte', or: 1, nom: 'Grand voyageur', txt: '500 km à vélo', cible: 500, v: c => c.km, u: ' km' },
  { id: 'k1000', img: 'globe', or: 2, nom: 'Tour du royaume', txt: '1 000 km à vélo', cible: 1000, v: c => c.km, u: ' km' },
  { id: 'd3000', img: 'montagne', or: 2, nom: 'Roi des cols', txt: '3 000 m de dénivelé à vélo', cible: 3000, v: c => c.up, u: ' m' },
  { id: 'b10', img: 'botte', or: 0, nom: 'Bottes usées', txt: '10 marches', cible: 10, v: c => c.marche },
  // la constance
  { id: 'p1', img: 'parchemin', or: 0, nom: 'Premier pas', txt: 'Terminer une première activité', cible: 1, v: c => c.act },
  { id: 'a50', img: 'epee', or: 1, nom: 'Vétéran', txt: '50 activités', cible: 50, v: c => c.act },
  { id: 'a100', img: 'heaume', or: 2, nom: 'Légende locale', txt: '100 activités', cible: 100, v: c => c.act },
  { id: 's7', img: 'flamme', or: 0, nom: 'Constance', txt: '7 activités d’affilée', cible: 7, v: c => c.serie },
  { id: 's30', img: 'bouclier', or: 2, nom: 'Inébranlable', txt: '30 activités d’affilée', cible: 30, v: c => c.serie },
  { id: 'w1', img: 'etoile', or: 1, nom: 'Semaine parfaite', txt: 'Tout le planning d’une semaine, du lundi au dimanche', cible: 1, v: c => c.semaines },
  { id: 'w4', img: 'laurier', or: 2, nom: 'Mois de gloire', txt: '4 semaines parfaites', cible: 4, v: c => c.semaines },
  { id: 'z5', img: 'lune', or: 0, nom: 'Repos du guerrier', txt: '5 jours de repos respectés', cible: 5, v: c => c.repos },
  // la table et le chemin
  { id: 'w12', img: 'balance', or: 0, nom: 'Œil juste', txt: '12 pesées notées', cible: 12, v: c => c.pesees },
  { id: 'w50', img: 'sablier', or: 1, nom: 'Gardien du temps', txt: '50 pesées notées', cible: 50, v: c => c.pesees },
  { id: 'r7', img: 'chope', or: 0, nom: 'Bonne table', txt: '7 jours avec les 4 repas cochés', cible: 7, v: c => c.tables },
  { id: 'r30', img: 'poulet', or: 1, nom: 'Festin de roi', txt: '30 jours avec les 4 repas cochés', cible: 30, v: c => c.tables },
  { id: 'q25', img: 'cle', or: 0, nom: 'La première porte', txt: 'Un quart du chemin vers l’objectif', cible: 25, v: c => c.pct, u: ' %' },
  { id: 'q50', img: 'gemme', or: 1, nom: 'Mi-chemin', txt: 'La moitié du chemin vers l’objectif', cible: 50, v: c => c.pct, u: ' %' },
  { id: 'q75', img: 'potion', or: 1, nom: 'Dernière ligne droite', txt: 'Les trois quarts du chemin', cible: 75, v: c => c.pct, u: ' %' },
  { id: 'q100', img: 'couronne', or: 2, nom: 'Quête accomplie', txt: 'Atteindre ton objectif', cible: 100, v: c => c.pct, u: ' %' },
];

/* Semaines du lundi au dimanche où chaque activité prévue a été faite (une autre activité compte aussi). */
function semainesParfaites(s) {
  const l = Object.keys(s.days).sort(), fin = l[l.length - 1]; let n = 0;
  if (!fin) return 0;
  let d = lundiDe(s.profile.startDate); if (d < s.profile.startDate) d = plus(d, 7);
  for (; d <= fin; d = plus(d, 7)) {
    let ok = true;
    for (let i = 0; i < 7 && ok; i++) { const j = plus(d, i), x = s.days[j]; ok = j <= fin && (planDu(s, j).type === 'repos' || !!(x && x.act && x.act.type !== 'repos')); }
    if (ok) n++;
  }
  return n;
}
/* Kilos soulevés, gainages, et exercices dont la charge a monté depuis la première séance. */
function force(s) {
  const r = { kg: 0, gainage: 0, monte: 0 }, debut = {};
  for (const j of Object.keys(s.days).sort()) {
    const d = s.days[j];
    for (const e of EXERCICES) {
      const f = (d.sets || {})[e.id] || [], k = (d.kgs || {})[e.id];
      if (e.secondes) { r.gainage += f.filter(Boolean).length; continue; }
      if (k == null || !f.some(Boolean)) continue;
      r.kg += f.reduce((a, x) => a + (typeof x === 'number' ? x : 0), 0) * k * (e.unite.includes('× 2') ? 2 : 1);
      if (debut[e.id] == null) debut[e.id] = k; else if (k > debut[e.id]) r.monte = 1;
    }
  }
  return r;
}
function succes(s) {
  const a = Object.values(s.days), t = totalVelo(s, ''), f = force(s);
  const nb = t => a.filter(d => d.act && d.act.type === t).length;
  const c = { km: Math.floor(t.km), up: Math.round(t.up), longue: Math.floor(Math.max(0, ...a.flatMap(d => (d.sorties || []).filter(x => x.type === 'velo').map(x => x.km || 0)))),
    muscu: nb('muscu'), velo: nb('velo'), marche: nb('marche'), repos: nb('repos'), pesees: datesPoids(s).length,
    act: a.filter(d => d.act && d.act.type !== 'repos').length,
    tonnes: Math.floor(f.kg / 100) / 10, gainage: f.gainage, monte: f.monte, semaines: semainesParfaites(s),
    tables: a.filter(d => nbRepas(d) === REPAS.length).length,
    serie: meilleureSerie(s), pct: Math.floor(meilleurePart(s) * 100 + 1e-6) };
  return SUCCES.map(x => ({ ...x, val: Math.min(x.cible, x.v(c)), ok: x.v(c) >= x.cible }));
}
/* Retrouve le jour où chaque trophée a été gagné, en rejouant l'historique. */
function datesSucces(s, ids) {
  const dates = [...new Set([...Object.keys(s.days), ...Object.keys(s.weights)])].sort(), vu = {}, r = {};
  const au = i => vu[i] || (vu[i] = (() => {
    const d = dates[i], coupe = o => Object.fromEntries(Object.entries(o).filter(([k]) => k <= d));
    return new Set(succes({ ...s, days: coupe(s.days), weights: coupe(s.weights) }).filter(x => x.ok).map(x => x.id));
  })());
  for (const id of ids) {
    let a = 0, b = dates.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (au(m).has(id)) b = m; else a = m + 1; }
    if (dates.length) r[id] = dates[a];
  }
  return r;
}

/* ---------- Sorties (Health Connect, fichier FIT ou GPX, saisie) ----------
   Une sortie : { id, t (début en ms), type, min, km?, up? }. t vaut 0 pour une saisie manuelle. */
function ajouteSorties(s, liste, today) {
  let n = 0;
  for (const x of [...liste].sort((a, b) => a.t - b.t)) {
    const date = iso(new Date(x.t));
    if (date < s.profile.startDate || date > today || !(x.min >= 1) || (s.ignores || []).includes(x.id)) continue;
    const d = s.days[date] || (s.days[date] = {}), l = d.sorties || (d.sorties = []);
    // même sortie déjà reçue par une autre source, ou saisie à la main avant l'import
    const pareil = l.find(y => y.id === x.id || (y.type === x.type && y.t && Math.abs(y.t - x.t) < 6e5)) || l.find(y => y.type === x.type && !y.t);
    if (pareil) {
      if (!pareil.t) { pareil.t = x.t; pareil.id = x.id; pareil.min = x.min; if (x.km) pareil.km = x.km; }
      if (!pareil.km && x.km) pareil.km = x.km;
      if (!pareil.up && x.up) pareil.up = x.up;
    } else { l.push({ ...x }); n++; }
  }
  // la quête se valide seule si la sortie est celle prévue, ou une fois le jour passé
  for (const [date, d] of Object.entries(s.days)) {
    if (d.act || d.sansAuto || !d.sorties || !d.sorties.length) continue;
    const prevu = planDu(s, date).type, x = d.sorties.find(y => y.type === prevu) || d.sorties[0];
    if (x.type === prevu || prevu === 'repos' || date < today) d.act = { type: x.type, min: Math.round(x.min) };
  }
  return n;
}
function totalVelo(s, mois) {
  const t = { km: 0, up: 0, n: 0 };
  for (const [date, d] of Object.entries(s.days)) if (date.startsWith(mois))
    for (const x of d.sorties || []) if (x.type === 'velo') { t.km += x.km || 0; t.up += x.up || 0; t.n++; }
  return t;
}

/* Lit le résumé d'un fichier FIT (compteurs vélo). Renvoie null s'il est illisible. */
function lireFit(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 14 || String.fromCharCode(b[8], b[9], b[10], b[11]) !== '.FIT') return null;
  let i = b[0]; const fin = Math.min(b.length, i + v.getUint32(4, true)), defs = {};
  const res = { t: 0, s: 0, m: 0, up: 0, sport: null };
  while (i < fin) {
    const h = b[i++], court = h & 0x80, loc = court ? (h >> 5) & 3 : h & 15;
    if (!court && h & 0x40) {
      const le = b[i + 1] === 0, num = v.getUint16(i + 2, le), n = b[i + 4], ch = []; i += 5;
      for (let k = 0; k < n; k++, i += 3) ch.push([b[i], b[i + 1]]);
      let dev = 0;
      if (h & 0x20) { const m = b[i++]; for (let k = 0; k < m; k++, i += 3) dev += b[i + 1]; }
      defs[loc] = { le, num, ch, dev }; continue;
    }
    const d = defs[loc]; if (!d) return null;
    for (const [id, t] of d.ch) {
      if (d.num === 18 && i + t <= b.length) {
        const x = t === 4 ? v.getUint32(i, d.le) : t === 2 ? v.getUint16(i, d.le) : b[i];
        if (x !== (t === 4 ? 0xFFFFFFFF : t === 2 ? 0xFFFF : 0xFF)) {
          if (id === 2 && !res.t) res.t = (x + 631065600) * 1000;
          if (id === 8) res.s += x / 1000;
          if (id === 9) res.m += x / 100;
          if (id === 22) res.up += x;
          if (id === 5) res.sport = x;
        }
      }
      i += t;
    }
    i += d.dev;
  }
  const type = { 0: 'velo', 2: 'velo', 21: 'velo', 11: 'marche', 17: 'marche' }[res.sport ?? 0];
  return res.t && res.s && type ? { id: 'f' + res.t, t: res.t, type, min: res.s / 60, km: res.m / 1000, up: res.up } : null;
}

/* pts : [{ lat, lon, ele, t }]. Le dénivelé ignore les variations de moins de 3 m (bruit GPS). */
function resumeTrace(pts, type) {
  const p = pts.filter(x => isFinite(x.lat) && isFinite(x.lon) && x.t);
  if (p.length < 2) return null;
  const r = Math.PI / 180; let m = 0, up = 0, bas = null;
  p.forEach((a, i) => {
    if (i) {
      const b = p[i - 1], h = Math.sin((a.lat - b.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((a.lon - b.lon) * r / 2) ** 2;
      m += 12742000 * Math.asin(Math.sqrt(h));
    }
    if (isFinite(a.ele)) {
      if (bas === null || a.ele < bas) bas = a.ele;
      else if (a.ele - bas >= 3) { up += a.ele - bas; bas = a.ele; }
    }
  });
  const t = p[0].t;
  return { id: 'f' + t, t, type, min: (p[p.length - 1].t - t) / 6e4, km: m / 1000, up: Math.round(up) };
}

/* ---------- Progression en muscu ---------- */
const CHARGE_KIT = 10; // kg par haltère, le maximum avec un kit de 20 kg
/* Séances passées d'un exercice, la plus récente d'abord : { date, kg, reps: [..] } */
function historique(s, id, avant) {
  return Object.keys(s.days).filter(d => d < avant).sort().reverse().map(date => {
    const d = s.days[date], reps = ((d.sets || {})[id] || []).filter(x => typeof x === 'number');
    return { date, kg: (d.kgs || {})[id], reps };
  }).filter(x => x.reps.length && x.kg != null);
}
function conseilCharge(s, id, date, charge) {
  const h = historique(s, id, date)[0];
  if (!h) return null;
  const t = h.reps.join(', ') + ' à ' + String(h.kg).replace('.', ',') + ' kg';
  if (h.reps.length >= 3 && h.reps.every(r => r >= 12) && charge <= h.kg)
    return { t, monte: true, txt: charge >= CHARGE_KIT ? 'Vise 15 à 20 répétitions, ou descends en 3 à 4 secondes.' : 'Objectif atteint : monte d’un cran, environ +1 kg.' };
  return { t, monte: false, txt: '' };
}

/* ---------- Maintien ---------- */
const ZONE = 2; // kg de part et d'autre de l'objectif
function zone(s) {
  const e = poidsActuel(s) - s.profile.goal;
  return Math.abs(e) <= ZONE ? 'dans' : e > 0 ? 'dessus' : 'dessous';
}

/* Vérifie un fichier importé avant de remplacer quoi que ce soit. */
function verifier(o) {
  const date = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && iso(jourDe(d)) === d;
  const heure = h => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
  const num = (x, a, b) => typeof x === 'number' && x >= a && x <= b;
  const objet = x => x && typeof x === 'object' && !Array.isArray(x);
  try {
    const p = o.profile, r = o.rem;
    return o.v === 1 && typeof p.name === 'string' && num(p.height, 120, 230) && num(p.startWeight, 30, 350) && num(p.goal, 30, 350)
      && date(p.startDate) && date(p.goalDate) && objet(o.weights) && objet(o.days) && objet(o.loads) && Object.values(o.loads).every(k => num(k, 0, 200)) && (!o.ignores || Array.isArray(o.ignores))
      && (!r.backup || heure(r.backup.time))
      && Object.entries(o.weights).every(([d, w]) => date(d) && num(w, 30, 350))
      && Object.entries(o.days).every(([d, x]) => date(d) && objet(x)
        && (!x.act || (Object.hasOwn(ACTIVITES, x.act.type) && num(x.act.min, 0, 1440)))
        && (!x.meals || objet(x.meals)) && (!x.sets || (objet(x.sets) && Object.values(x.sets).every(Array.isArray)))
        && (!x.kgs || (objet(x.kgs) && Object.values(x.kgs).every(k => num(k, 0, 200))))
        && (!x.sorties || (Array.isArray(x.sorties) && x.sorties.every(y => typeof y.id === 'string' && num(y.t, 0, 1e14) && Object.hasOwn(ACTIVITES, y.type)
          && num(y.min, 0, 1440) && (y.km == null || num(y.km, 0, 2000)) && (y.up == null || num(y.up, 0, 30000)))))
        && (!x.foods || (Array.isArray(x.foods) && x.foods.every(f => typeof f.n === 'string' && num(f.k, 0, 9999) && num(f.p, 0, 999)))))
      && Array.isArray(o.plans) && o.plans.length > 0
      && o.plans.every(x => date(x.from) && x.week.length === 7 && x.week.every(j => Object.hasOwn(ACTIVITES, j.type) && heure(j.time)))
      && num(o.targets.kcal, 1500, 6000) && num(o.targets.prot, 30, 400)
      && heure(r.weigh.time) && Array.isArray(r.weigh.days) && r.weigh.days.every(x => num(x, 0, 6)) && heure(r.food.time) && objet(r.act)
      && num(o.seen.level, 1, 9999) && num(o.seen.rank, 0, RANGS.length - 1) && Array.isArray(o.seen.ach)
      && (!o.seen.quand || (objet(o.seen.quand) && Object.values(o.seen.quand).every(date)));
  } catch (e) { return false; }
}
