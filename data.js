'use strict';
/* Contenu du programme : activités, exercices, repas, rangs. */
const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

const ACTIVITES = {
  muscu:  { nom: 'Muscu',  xp: 50 },
  velo:   { nom: 'Vélo',   xp: 50 },
  marche: { nom: 'Marche', xp: 30 },
  repos:  { nom: 'Repos',  xp: 10 },
};

const SEMAINE_DEFAUT = [
  { type: 'muscu', time: '18:00' },
  { type: 'velo', time: '12:00' },
  { type: 'muscu', time: '18:00' },
  { type: 'marche', time: '18:00' },
  { type: 'repos', time: '18:00' },
  { type: 'muscu', time: '10:00' },
  { type: 'velo', time: '10:00' },
];

const EXERCICES = [
  { id: 'squat', nom: 'Goblet squat', charge: '10', unite: 'kg', reps: '10-12',
    aide: 'Un haltère contre la poitrine. Descends, dos droit, talons au sol.' },
  { id: 'couche', nom: 'Développé couché au sol', charge: '8', unite: 'kg × 2', reps: '10-12',
    aide: 'Allongé, coudes à 45° du corps. Pousse sans claquer les haltères.' },
  { id: 'rowing', nom: 'Rowing un bras', charge: '10', unite: 'kg', reps: '10-12 par bras',
    aide: 'Main libre en appui, dos plat. Tire le coude vers la hanche.' },
  { id: 'sdt', nom: 'Soulevé de terre roumain', charge: '10', unite: 'kg × 2', reps: '10-12',
    aide: 'Recule les hanches, dos plat, genoux à peine fléchis.' },
  { id: 'epaules', nom: 'Développé épaules', charge: '5', unite: 'kg × 2', reps: '10-12',
    aide: 'Pousse au-dessus de la tête, ventre serré, sans cambrer.' },
  { id: 'gainage', nom: 'Gainage', secondes: 30, reps: '30 s',
    aide: 'Sur les avant-bras, corps aligné. Respire.' },
];
const REPOS_S = 90;

/* k et p : kcal et protéines estimées avec des valeurs nutritionnelles moyennes. */
const REPAS = [
  { id: 'matin', nom: 'Matin', options: [
    { t: '250 g de skyr, 1 banane, 40 g de flocons d’avoine', n: 'Skyr, banane, avoine', k: 405, p: 32 },
    { t: '3 œufs, 2 tranches de pain complet', n: 'Œufs et pain complet', k: 410, p: 26 }] },
  { id: 'midi', nom: 'Midi, à emporter', options: [
    { t: '150 g de poulet, thon ou dinde, 250 g de riz ou pâtes cuits, légumes, 1 c. à s. d’huile', n: 'Midi du programme', k: 705, p: 47 }] },
  { id: 'collation', nom: 'Collation', options: [
    { t: '1 fruit, 1 skyr, 20 g d’amandes', n: 'Fruit, skyr, amandes', k: 290, p: 20 },
    { t: '1 fruit, 1 skyr, 1 tranche de pain complet', n: 'Fruit, skyr, pain', k: 270, p: 19 }] },
  { id: 'soir', nom: 'Soir', options: [
    { t: '150 g de poisson, viande maigre ou œufs, 300 g de pommes de terre ou 200 g de féculents cuits, légumes, 1 c. à s. d’huile, 1 bifidus', n: 'Soir du programme', k: 700, p: 46 }] },
];

/* seuil = part du chemin vers l'objectif */
const RANGS = [
  { nom: 'Paysan',     seuil: 0,    gain: 'Un chapeau de paille et une fourche' },
  { nom: 'Aventurier', seuil: 0.10, gain: 'Une épée, et une première lueur' },
  { nom: 'Chevalier',  seuil: 0.25, gain: 'Une armure et une aura bleue' },
  { nom: 'Paladin',    seuil: 0.50, gain: 'Une armure sacrée et une aura d’or' },
  { nom: 'Demi-dieu',  seuil: 0.75, gain: 'Tu lévites, la foudre t’entoure' },
  { nom: 'Dieu',       seuil: 1,    gain: 'La foudre dans la main, des ailes de lumière' },
];
