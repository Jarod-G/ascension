'use strict';
/* Dessins en pixel art : trophées, héros et taverne. Tout est tracé par le code, pixel par pixel. */
const PAL = { k: '#3b2417', w: '#fff6e0', g: '#f4bf45', G: '#c98a1f', y: '#ffe58a', s: '#cfd8de', S: '#8b9aa6', r: '#d9503f', R: '#9c2f2a', b: '#4a90d9', B: '#2a5a9e',
  e: '#5cb56a', E: '#2f7d45', n: '#a4693a', N: '#6d4123', p: '#9a6fd0', P: '#6a459c', o: '#f0883a', c: '#8fd8ea', t: '#f0c795' };

function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/* Petite palette d'outils pour dessiner sans lissage. */
function crayon(c) {
  const x = c.getContext('2d');
  const o = {
    x, c,
    p(a, b, k) { x.fillStyle = PAL[k] || k; x.fillRect(a, b, 1, 1); },
    r(a, b, w, h, k) { x.fillStyle = PAL[k] || k; x.fillRect(a, b, w, h); },
    e(cx, cy, rx, ry, k) { // ellipse pleine, centrée sur cx, cy
      x.fillStyle = PAL[k] || k;
      for (let j = Math.ceil(cy - ry); j <= cy + ry; j++) { const l = rx * Math.sqrt(Math.max(0, 1 - ((j - cy) / ry) ** 2)), a = Math.round(cx - l), b = Math.round(cx + l); x.fillRect(a, j, b - a + 1, 1); }
    },
    t(y0, y1, a0, b0, a1, b1, k) { // trapèze, de [a0,b0] en haut à [a1,b1] en bas
      x.fillStyle = PAL[k] || k;
      for (let j = y0; j <= y1; j++) { const f = y1 > y0 ? (j - y0) / (y1 - y0) : 0, a = Math.round(a0 + (a1 - a0) * f), b = Math.round(b0 + (b1 - b0) * f); x.fillRect(a, j, b - a + 1, 1); }
    },
    m(l, a, b) { l.forEach((s, j) => [...s].forEach((k, i) => { if (PAL[k]) o.p(a + i, b + j, k); })); },
  };
  return o;
}
/* ---------- Trophées ---------- */
const DESSINS = {
  haltere: ['', '', '.SS......SS.', '.ss......ss.', 'SssS....SssS', 'SssSnnnnSssS', 'SssSNNNNSssS', 'SssS....SssS', '.ss......ss.', '.SS......SS.'],
  gantelet: ['..ssSssSss..', '.sssSssSsss.', '.sssSssSsss.', '.SSSSSSSSsss', '.ssssssssSss', '.sssssssSSs.', '..sssssssS..', '..gggggggg..', '..sssssssS..', '..sssssssS..', '..gggggggg..'],
  enclume: ['', '', 'sssssssssss.', 'SssssssssssS', '.SSssssssSS.', '....ssss....', '....SssS....', '...SssssS...', '..SssssssS..', '..SSSSSSSS..'],
  marteau: ['.ssssssssS..', 'sssssssssSS.', 'sggggggggSS.', 'sssssssssSS.', '.ssssssssS..', '.....nN.....', '.....nN.....', '.....nN.....', '.....nN.....', '.....nN.....', '....gggg....'],
  rocher: ['', '....sss.....', '..sswssSS...', '.sswsssSSS..', '.swssssSSSS.', 'ssssssSSSSS.', 'sssSssssSSSS', 'ssSSsssSSSSS', 'esssssSSSSSe', 'eesssSSSSSee'],
  pilier: ['.wwwwwwwwww.', '.wssssssssS.', '..wsSwsSwS..', '..wsSwsSwS..', '..wsSwsSwS..', '..wsSwsSwS..', '..wsSwsSwS..', '..wsSwsSwS..', '..wsSwsSwS..', '.wssssssssS.', 'wwwwwwwwwwSS'],
  fleche: ['.....ee.....', '....eeee....', '...eeeeee...', '..eeeeeeee..', '.eeeeeeeeeE.', '....eeeE....', '....eeeE....', '....gggG....', '....eeeE....', '....gggG....'],
  tortue: ['', '', '...EeeeE....', '..eeEeeEe...', '.eEeeeeEee..', '.eeeEEeeeett', 'EeeEeeEeetkt', 'EEEEEEEEEEtt', '.tt....tt...', '.tt....tt...'],
  roue: o => { o.e(5.5, 5, 5.6, 5.4, 'N'); o.e(5.5, 5, 4.1, 3.9, '#fff6e0'); for (let i = -3; i <= 3; i++) { o.p(5 + i, 5 + i, 'S'); o.p(6 - i, 5 + i, 'S'); } o.r(1, 5, 10, 1, 'S'); o.r(5, 1, 1, 9, 'S'); o.r(4, 4, 4, 3, 'g'); },
  fer: ['..sss..sss..', '.sssS..Ssss.', '.ssS....Sss.', '.skS....Sks.', '.ssS....Sss.', '.skS....Sks.', '.sssS..Ssss.', '..sssSSsss..', '..ssksskss..', '...ssssss...'],
  boussole: o => { o.r(4, 0, 4, 2, 'G'); o.e(5.5, 6, 5.4, 4.9, 'g'); o.e(5.5, 6, 3.9, 3.5, 'w'); o.r(5, 3, 2, 3, 'r'); o.r(5, 6, 2, 3, 'B'); o.p(4, 5, 'r'); o.p(7, 6, 'B'); },
  carte: ['', 'ttwwttwwttww', 'tetwtbbwttww', 'teetttbbttww', 'ttettttbrtrw', 'twrtrtrttrww', 'twttttttrtrw', 'ttwwttwbbtww', 'ttwwttwwbbww', 'ttwwttwwttww'],
  globe: o => { o.e(5.5, 4.5, 4.8, 4.5, 'b'); o.r(3, 1, 4, 3, 'e'); o.r(2, 3, 3, 2, 'e'); o.r(7, 5, 3, 2, 'e'); o.r(5, 7, 2, 1, 'e'); o.r(2, 2, 1, 1, 'c'); o.r(10, 1, 1, 8, 'g'); o.r(4, 9, 6, 1, 'g'); o.r(5, 10, 2, 1, 'G'); },
  montagne: ['.....ww.....', '....wwww....', '....wwsw....', '...wsswsS...', '...ssssSS...', '..sssssSSS..', '..ssssSSSSe.', '.ssssssSSSee', '.essssSSSSee', 'eeesseSSeeee', 'eeeeeeeeeeEE'],
  drapeau: ['.nrrrr......', '.nrrrrrrr...', '.nrrwwrrrrr.', '.nrrwwrrrr..', '.nRRRRRr....', '.nRR........', '.n..........', '.n..........', '.n..........', '.nn.........', 'nnnn........'],
  botte: ['...nnnnn....', '...nnnnN....', '...ggggg....', '...nnnnN....', '...nnnnN....', '...nnnnN....', '...nnnnnn...', '..nnnnnnnnn.', '..nnnnnnnnnn', '..NNNNNNNNNN', '..NN.....NNN'],
  parchemin: ['.twwwwwwwwt.', 'ttwwwwwwwwtt', '.twwwwwwwwt.', '..wnnnnnnw..', '..wwwwwwww..', '..wnnnnnww..', '..wwwwwwww..', '..wnnnwrrw..', '.twwwwwrrwt.', 'ttwwwwwwwwtt', '.tttttttttt.'],
  epee: ['.....ww.....', '.....wsS....', '.....wsS....', '.....wsS....', '.....wsS....', '.....wsS....', '.....wsS....', '..gggggggg..', '....GnNG....', '.....nN.....', '.....gG.....'],
  heaume: ['.....rr.....', '....rrrr....', '...ssrrss...', '..ssssssSS..', '..ssssssSS..', '..skkkkkkS..', '..skwkkwkS..', '..sssggsSS..', '..ssSggSsS..', '..sssggSSS..', '...ssggSS...'],
  flamme: ['.....o......', '....oo......', '....ooo..o..', '..o.oooo.oo.', '..ooooyooo..', '.oooyyyyooo.', '.ooyyyyyyoo.', '.ooyywwyyoo.', '.ooyywwyyoo.', '..ooywwyoo..', '...oooooo...'],
  bouclier: ['.gggggggggg.', '.gbbbwwbbbg.', '.gbbbwwbbbg.', '.gwwwwwwwwg.', '.gwwwwwwwwg.', '.gBBBwwBBBg.', '.gBBBwwBBBg.', '..gBBwwBBg..', '..gBBwwBBg..', '...gBwwBg...', '....gggg....'],
  etoile: ['.....yy.....', '.....yg.....', '....yygg....', '....yggg....', 'yyyyygggggGG', '.yyggggggGG.', '..ygggggGG..', '..ygggggGG..', '..ygggggGG..', '.yggG..GggG.', '.gG......GG.'],
  laurier: ['..e......e..', '.eE......Ee.', 'ee.e....e.ee', '.EeE....EeE.', 'ee.e....e.ee', '.EeE....EeE.', '.eee....eee.', '..EeE..EeE..', '...eeeeee...', '....rrrr....', '...rr..rr...'],
  lune: ['....yyy.....', '..yyyg......', '.yyyg.......', '.yyg.....w..', 'yyyg....www.', 'yyyg.....w..', 'yyyg........', '.yyyg.....y.', '.yyyyggggyy.', '..yyyyyyyy..', '....yyyy....'],
  balance: ['.....gg.....', 'gggggggggggg', '.g...gg...g.', 'g.g..gg..g.g', 'g.g..gg..g.g', 'ssss.gg.ssss', '.ss..gg..ss.', '.....gg.....', '.....gg.....', '....gggg....', '...GGGGGG...'],
  sablier: ['.gggggggggg.', '..cyyyyyyc..', '..ccyyyycc..', '...ccyycc...', '....cyyc....', '....cyyc....', '...cccycc...', '..cccyyccc..', '..ccyyyycc..', '..cyyyyyyc..', '.gggggggggg.'],
  chope: ['..wwwwwww...', '.wwwwwwwww..', '.wwwwwwwww..', '.noonoonnNN.', '.noonoonn.N.', '.noonoonn.N.', '.noonoonn.N.', '.noonoonnNN.', '.noonoonn...', '.NNNNNNNN...'],
  poulet: ['....oooo....', '..ooonnoo...', '.oonnnnnoo..', '.onnnnnnNo..', '.onnnnnNNo..', '.oonnnNNo...', '..oonNNo....', '...ooww.....', '......ww....', '.......wwww.', '........ww..'],
  cle: ['...gggg.....', '..gg..gG....', '..gg..gG....', '...gggG.....', '....gG......', '....gG......', '....gG......', '....gGgg....', '....gG......', '....gGggg...', '....gG......'],
  gemme: ['', '..cccccccc..', '.cwccbbccbb.', 'cwcccbbbbbbB', 'bbbbbbbbbBBB', '.cccbbbbBBB.', '..ccbbbbBB..', '...cbbbBB...', '....bbBB....', '.....bB.....'],
  potion: ['....nnnn....', '....cccc....', '.....cc.....', '....cccc....', '...cccccc...', '..cpppppPc..', '.cppwpppPPc.', '.cpwppppPPc.', '.cppppppPPc.', '..cpppPPPc..', '...cccccc...'],
  couronne: ['', 'g....gg....g', 'gg...rr...gg', 'gg..gggg..gg', 'ggg.gggg.ggg', 'gggggggggggG', 'gggrggbggrgG', 'ggggggggggGG', 'GGGGGGGGGGGG', 'yyyyyyyyyyyy'],
};
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const FROID = [58, 34, 74], CHAUD = [255, 246, 214];
class Calque { // grille de couleurs, sans lissage
  constructor(w, h) { this.w = w; this.h = h; this.d = Array(w * h).fill(null); }
  g(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
  p(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c && (typeof c === 'string' ? hex(c) : c); return this; }
  r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); return this; }
  rr(x, y, w, h, c, k = 1) { for (let j = 0; j < h; j++) { const e = Math.min(j, h - 1 - j), o = e < k ? k - e : 0; this.r(x + o, y + j, w - 2 * o, 1, c); } return this; }
  e(cx, cy, rx, ry, c, y0 = -99, y1 = 999) { for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) { if (y < y0 || y > y1) continue; const l = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)); for (let x = Math.round(cx - l); x <= Math.round(cx + l); x++) this.p(x, y, c); } return this; }
  cap(x0, y0, x1, y1, r, c) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2; for (let i = 0; i <= n; i++) this.e(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, r, c); return this; }
  t(y0, y1, a0, b0, a1, b1, c) { for (let y = y0; y <= y1; y++) { const f = (y - y0) / Math.max(1, y1 - y0); for (let x = Math.round(a0 + (a1 - a0) * f); x <= Math.round(b0 + (b1 - b0) * f); x++) this.p(x, y, c); } return this; }
  /* ombre à droite et en bas, lumière en haut à gauche */
  ombre(n = 2, f = .26, l = .3) {
    const s = this.d.slice(), v = (x, y) => x < 0 || y < 0 || x >= this.w || y >= this.h ? null : s[y * this.w + x];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = v(x, y); if (!c) continue;
      if (!v(x + n, y) || !v(x, y + n) || !v(x + n - 1, y + n - 1)) this.d[y * this.w + x] = mix(c, FROID, f);
      else if (!v(x - 1, y) || !v(x, y - 1)) this.d[y * this.w + x] = mix(c, CHAUD, l); }
    return this;
  }
  contour(f = .62) { // contour : la couleur voisine, assombrie
    const s = this.d.slice(), v = (x, y) => x < 0 || y < 0 || x >= this.w || y >= this.h ? null : s[y * this.w + x];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!v(x, y)) { const c = v(x, y + 1) || v(x + 1, y) || v(x, y - 1) || v(x - 1, y); if (c) this.d[y * this.w + x] = mix(c, [44, 24, 40], f); }
    return this;
  }
  sur(o, dx = 0, dy = 0, a = 1) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.d[y * o.w + x], X = x + dx, Y = y + dy; if (c && X >= 0 && Y >= 0 && X < this.w && Y < this.h) { const b = this.d[Y * this.w + X]; this.d[Y * this.w + X] = a < 1 && b ? mix(b, c, a) : c; } } return this; }
  voile(x, y, w, h, c, a) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const b = this.g(i, j); if (b) this.p(i, j, mix(b, hex(c), a)); } return this; }
  toile() { const c = toile(this.w, this.h), x = c.getContext('2d'), m = x.createImageData(this.w, this.h); this.d.forEach((v, i) => { if (v) { m.data.set(v, i * 4); m.data[i * 4 + 3] = 255; } }); x.putImageData(m, 0, 0); return c; }
}

/* Agrandit un dessin par deux en arrondissant les escaliers (Scale2x). */
function x2(l) { const h = l.length, w = l[0].length, o = Array.from({ length: h * 2 }, () => Array(w * 2).fill('.')), g = (x, y) => (l[y] || '')[x] || '.';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = g(x, y), a = g(x, y - 1), b = g(x + 1, y), c = g(x - 1, y), d = g(x, y + 1);
    o[y * 2][x * 2] = c === a && c !== d && a !== b ? a : p; o[y * 2][x * 2 + 1] = a === b && a !== c && b !== d ? b : p; o[y * 2 + 1][x * 2] = d === c && d !== b && c !== a ? c : p; o[y * 2 + 1][x * 2 + 1] = b === d && b !== a && d !== c ? d : p; }
  return o; }
const TW = 26, TH = 34;
const inv = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [v, k]));
function lignes(nom) { const d = DESSINS[nom]; let l; if (typeof d === 'function') { const c = toile(12, 11); d(crayon(c)); const m = c.getContext('2d').getImageData(0, 0, 12, 11).data; l = Array.from({ length: 11 }, (_, y) => Array.from({ length: 12 }, (_, x) => { const i = (y * 12 + x) * 4; return m[i + 3] ? inv['#' + [0, 1, 2].map(k => m[i + k].toString(16).padStart(2, '0')).join('')] || 'w' : '.'; }).join('')); } else { l = d.map(s => s.padEnd(12, '.')); while (l.length < 11) l.unshift('............'); } return l; }
const DOUX = { ...PAL, k: '#4a2b33', n: '#b57c4c', N: '#85553a', S: '#9cacba', s: '#dbe4ec', G: '#d99b36', g: '#f5c44f', r: '#e4604f', R: '#b34444', b: '#5da2dc', B: '#3f72b5', e: '#74c08a', E: '#46946a', P: '#7a55b5', w: '#fffaf0' };
function trophee(nom, or, gagne = true) {
  const T = new Calque(TW, TH), a = new Calque(TW, TH), s = ['#c98d5e', '#d3dde6', '#f5c44f'][or];
  x2(lignes(nom)).forEach((l, y) => l.forEach((k, x) => { if (DOUX[k]) a.p(x + 1, y + 1, DOUX[k]); }));
  a.ombre(2, .14, .28).contour(.6);
  const b = new Calque(TW, TH); b.r(8, 24, 10, 3, s).rr(4, 27, 18, 5, s, 1); b.ombre(2, .26, .4).contour(.6); T.sur(b).sur(a);
  if (gagne) { T.r(10, 29, 6, 1, mix(hex(s), FROID, .5)); return T; }
  T.d = T.d.map(c => c && hex('#e2c594')); return T;
}

/* ---------- Héros ---------- */
const ECH = .372; // taille du héros dans le décor
const alea2 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const AURAS = [
  null,
  { c: ['#a8e6b0', '#e8ffe0'], w: 0, h: 0 },
  { c: ['#5aa8ff', '#a9d6ff', '#eaf6ff'], w: 30, h: 58, a: .34 },
  { c: ['#ffae2e', '#ffd766', '#fff6cf'], w: 38, h: 94, a: .42 },
  { c: ['#7a3ff0', '#b48bff', '#f1e8ff'], w: 46, h: 104, a: .34, foudre: ['#8fe6ff', '#ffffff'] },
  { c: ['#ffb92e', '#ffe08a', '#ffffff'], w: 60, h: 118, a: .3, foudre: ['#ffd94f', '#ffffff'] },
];
/* x : contexte 2D, fin : pixels d'écran par unité ; cx : axe du héros ; sol : ligne du sol ; t : temps continu ; devant : couche avant ou arrière */
function aura(x, r, cx, sol, t, devant, fin) {
  const pt = (a, b, w, h, c, al = 1) => { x.globalAlpha = al; x.fillStyle = c; x.fillRect(Math.round(a * fin) / fin, Math.round(b * fin) / fin, w, h); x.globalAlpha = 1; };
  const A = AURAS[r];
  const anneau = (R, k, c, al, ep = 1) => { const n = Math.round(R * 7); for (let i = 0; i < n; i++) { const g = i / n * 6.283; if ((Math.sin(g) > 0) === devant) pt(cx + Math.cos(g) * R, sol + Math.sin(g) * R * k, ep + 1, ep, c, al); } };
  const eclair = (x0, y0, x1, y1, graine, amp, C) => { const n = 7, P = []; for (let i = 0; i <= n; i++) { const f = i / n, m = i && i < n ? amp : 0; P.push([x0 + (x1 - x0) * f + (alea2(graine + i) - .5) * m, y0 + (y1 - y0) * f + (alea2(graine + i + 50) - .5) * m * .5]); }
    for (const [w, c, al] of [[5, C[0], .35], [3, C[0], .9], [1, C[1], 1]]) for (let i = 1; i <= n; i++) { const [a, b] = P[i - 1], [c2, d] = P[i], L = Math.ceil(Math.max(Math.abs(c2 - a), Math.abs(d - b))); for (let k = 0; k <= L; k++) pt(a + (c2 - a) * k / L - (w >> 1), b + (d - b) * k / L - (w >> 1), w, w, c, al); }
    if (alea2(graine + 9) > .4) { const [a, b] = P[4], s = alea2(graine + 8) > .5 ? 1 : -1; for (let k = 0; k < 9; k++) pt(a + s * k, b + k * .8 + (k % 3), 1, 1, C[1]); } };
  if (r === 0) { if (devant) for (let i = 0; i < 4; i++) { const f = ((t + i * 17) % 60) / 60; pt(cx - 26 + i * 17 + Math.sin(f * 9 + i) * 5, sol - 8 - f * 40, 2, 1, i % 2 ? '#e8c35a' : '#fff6d8', Math.sin(f * Math.PI) * .9); } return; }
  // halo au sol
  const pu = Math.sin(t / 6);
  if (r > 0) { anneau(24 + r * 3 + pu * 1.5, .22, A.c[0], .8, r > 2 ? 2 : 1); if (r > 1) anneau(18 + r * 3 - pu, .22, A.c[1], .6); }
  if (r > 2) { const R = 27 + r * 4; for (let i = 0; i < 12; i++) { const g = i / 12 * 6.283 + t / 22; if ((Math.sin(g) > 0) === devant) { const a = cx + Math.cos(g) * R, b = sol + Math.sin(g) * R * .22; pt(a - 1, b - 1, 3, i % 3 ? 2 : 4, A.c[2], .95); } } }
  // rayons
  if (r === 5 && !devant) for (let i = 0; i < 10; i++) { const g = i / 10 * 6.283 + t / 60; for (let d = 30; d < 96; d += 2) { const w = 1 + (d >> 4); pt(cx + Math.cos(g) * d - w / 2, sol - 72 + Math.sin(g) * d - w / 2, w, w, '#fff0b0', .32 * (1 - d / 100)); } }
  // flammes
  if (A.w && !devant) for (let k = 0; k < 3; k++) { const w = A.w * (1 - k * .16), h = A.h * (1 - k * .15); for (let i = -Math.round(w); i <= w; i++) { const u = i / w, base = h * Math.pow(1 - Math.abs(u) ** 1.7, .95), fl = 1 + .16 * Math.sin(i * .55 + t * .7 + k) + .12 * Math.sin(i * .23 - t * .45), pic = ((i + 200 + k * 3 + (t >> 1) % 7) % 7) / 7 * h * .1 * (1 - Math.abs(u)), H = Math.max(0, base * fl * .9 + pic), bas = Math.round(sol + (1 - u * u) * 4);
      pt(cx + i, bas - H, 1, H, A.c[k], A.a * (k ? .55 : .8)); pt(cx + i, bas - H, 1, k ? 1 : 2, A.c[Math.min(2, k + 1)], .85); } }
  // particules qui montent
  const N = [0, 7, 8, 14, 18, 26][r]; for (let i = 0; i < N; i++) { if ((i % 2 === 0) !== devant) continue; const d = 26 + i % 5 * 5, f = ((t + i * 7.3) % d) / d, L = 18 + r * 7, a = cx + (alea2(i) - .5) * 2 * L + Math.sin(f * 7 + i) * 3, b = sol - f * (34 + r * 17), al = Math.sin(f * Math.PI); pt(a, b, r > 2 && i % 3 === 0 ? 2 : 1, r > 1 ? 3 : 2, A.c[i % A.c.length], al); if (r === 1 && i % 3 === 0 && al > .7) { pt(a - 1, b + 1, 3, 1, '#ffffff', al); } }
  // orbes en orbite
  if (r > 3) { const n = r === 4 ? 3 : 5; for (let i = 0; i < n; i++) { const g = i / n * 6.283 + t / (r === 4 ? 12 : 10), z = Math.sin(g); if ((z > 0) !== devant) continue; for (let k = 6; k >= 0; k--) { const G = g - k * .1; pt(cx + Math.cos(G) * (r === 4 ? 40 : 50) - 1, sol - 46 + Math.sin(G) * 12 - Math.cos(G * 2 + i) * 6 - 1, k ? 2 : 4, k ? 2 : 4, k ? A.c[1] : A.c[2], k ? .6 - k * .08 : 1); } } }
  // foudre
  if (A.foudre) { const per = r === 4 ? 13 : 7, m = Math.floor(t / per), f = t % per;
    if (f < 3 && devant) { const g = m * 31, s = m % 2 ? 1 : -1; eclair(cx + s * (22 + alea2(g) * 14), sol - 78 + alea2(g + 1) * 24, cx + s * (24 + alea2(g + 2) * 18), sol - 4 - alea2(g + 3) * 12, g, 20, A.foudre); if (r === 5) eclair(cx - s * 14, sol - 96, cx - s * (40 + alea2(g + 4) * 14), sol - 40 - alea2(g + 5) * 30, g + 7, 18, ['#58c8ff', '#ffffff']); }
    if (r === 5) { const M = Math.floor(t / 19), F = t % 19; if (F < 4 && !devant) { const s = M % 2 ? 1 : -1, X = cx + s * (30 + alea2(M) * 26); eclair(X + s * 10, sol - 170, X, sol, M * 13, 26, A.foudre); } if (F < 7 && devant) { const s = M % 2 ? 1 : -1, X = cx + s * (30 + alea2(M) * 26); for (let i = 0; i < 8; i++) { const g = Math.PI + i / 7 * Math.PI; pt(X + Math.cos(g) * F * 2.4, sol + Math.sin(g) * F * 1.8, 2, 2, i % 2 ? '#fff0b0' : '#ffffff', 1 - F / 8); } }
      if (devant) for (let i = 0; i < 6; i++) { const X = cx + (i - 2.5) * 19, Y = sol - 6 - i % 3 * 5 - Math.sin(t / 9 + i) * 3; pt(X, Y, 4, 3, '#8d8494'); pt(X, Y, 4, 1, '#c9c0cf'); pt(X + 3, Y + 1, 1, 2, '#5e566a'); } } }
}

const memo = {};
const garde = (cle, f) => memo[cle] || (memo[cle] = f());
const imageTrophee = (t, g = true) => garde('t' + t.id + g, () => trophee(t.img, t.or, g).toile());
const srcTrophee = (t, g = true) => garde('s' + t.id + g, () => imageTrophee(t, g).toDataURL());
/* Icône vélo : un gravel, dessiné à part pour garder des roues fines. */
function dessinVelo() {
  const F = new Calque(32, 24), trait = (l, c, r = .7) => { const k = new Calque(32, 24); l.forEach(([a, b, d, e]) => k.cap(a, b, d, e, r, c)); return k; };
  for (const x of [7, 24]) { const p = new Calque(32, 24); p.e(x, 16, 6.4, 6.4, '#4a3a44'); F.sur(p); F.e(x, 16, 4.6, 4.6, '#dbe4ec'); for (const [a, b] of [[1, 0], [0, 1], [.7, .7], [.7, -.7]]) for (let i = -4; i <= 4; i++) F.p(x + a * i, 16 + b * i, '#9cacba'); F.r(x - 1, 15, 2, 2, '#f5c44f'); }
  F.sur(trait([[7, 16, 12, 8], [12, 8, 14, 16], [7, 16, 14, 16], [14, 16, 21, 8], [12, 8, 21, 8], [21, 7, 24, 16]], '#d9483f', .5));
  F.sur(trait([[12, 8, 11, 5]], '#7c8a99', .5)); F.sur(trait([[9, 4, 14, 4]], '#4a3a44', .5)); // selle
  F.sur(trait([[21, 7, 20, 4], [20, 4, 25, 4], [25, 4, 26, 7]], '#4a3a44', .5)); // cintre
  F.sur(new Calque(32, 24).e(14, 16, 1.4, 1.4, '#f5c44f').contour(.6)); // plateau
  return F;
}
/* Petite icône : le dessin d'un trophée sans son socle. */
function pix(nom, h = 32) {
  const src = garde('i' + nom, () => { if (nom === 'velo') return dessinVelo().toile().toDataURL(); const a = new Calque(26, 24); x2(lignes(nom)).forEach((l, y) => l.forEach((k, x) => { if (DOUX[k]) a.p(x + 1, y + 1, DOUX[k]); })); return a.ombre(2, .14, .28).contour(.6).toile().toDataURL(); });
  return `<img class="px pi" src="${src}" style="height:${h}px" alt="">`;
}
const PIX_ACT = { muscu: 'haltere', velo: 'velo', marche: 'botte', repos: 'lune' };
/* Héros vivant, en trois calques : aura arrière, héros, aura avant.
   Respiration : jambes immobiles, le torse se gonfle, épaules et tête montent un peu. Calculée par la carte graphique, à la fréquence de l'écran. */
const HAW = 146, HAH = 172, BORD = 6; // BORD : marge autour de l'image, en pixels de l'image
const calquesHeros = (r, w, h, sol) => {
  const i = HEROS[r], pc = (a, b) => (a / b * 100).toFixed(3) + '%';
  return `<canvas></canvas><span class="corps${r === 5 ? ' vole' : ''}"><canvas style="left:${pc(w / 2 - (i.ax + BORD) * ECH, w)};top:${pc(sol + 1 - (i.sol + BORD) * ECH, h)};width:${pc((i.w + 2 * BORD) * ECH, w)};height:${pc((i.h + 2 * BORD) * ECH, h)}"></canvas></span><canvas></canvas>`;
};
/* Souffle entre 0 et 1 : inspiration de 1,5 s, expiration plus lente, courte pause. */
function souffle(ms) {
  const t = ms / 1000 % 4, d = u => u * u * (3 - 2 * u);
  return t < 1.5 ? d(t / 1.5) : t < 3.5 ? 1 - d((t - 1.5) / 2) : 0;
}
/* Prépare le dessin du héros r dans c et renvoie une fonction (souffle du torse, souffle de la tête) => dessin. */
function corps(c, r, k, pret) {
  const h = HEROS[r], W = h.w + 2 * BORD, H = h.h + 2 * BORD, q = Math.max(1, ECH * k), im = new Image();
  c.width = Math.round(W * q); c.height = Math.round(H * q);
  const g = c.getContext('webgl', { antialias: false, depth: false, preserveDrawingBuffer: true });
  let dessine = () => {};
  im.onload = () => {
    if (!g) { c.getContext('2d').drawImage(im, BORD * q, BORD * q, h.w * q, h.h * q); return; } // sans WebGL : héros immobile
    const nuance = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram();
    g.attachShader(p, nuance(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,-a.y)*.5+.5;gl_Position=vec4(a,0.,1.);}'));
    g.attachShader(p, nuance(g.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D i;uniform vec2 t,o,b;uniform float e;
void main(){
  vec2 p=v*(t+${2 * BORD}.)-${BORD}.;float y=(o.y-p.y)/e;            // hauteur au-dessus du sol
  float m=smoothstep(128.,186.,y),n=smoothstep(186.,204.,y);         // du bassin aux épaules, puis la tête
  p.y+=e*3.4*m*mix(b.x,b.y,n);
  float d=p.x-o.x,z=(y-166.)/24.,l=48.*e;p.x-=b.x*.034*exp(-z*z)*d/(1.+abs(d)/l);
  vec2 u=p/t;vec2 s=step(vec2(0.),u)*step(u,vec2(1.));gl_FragColor=texture2D(i,u)*s.x*s.y;
}`));
    g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(p, 'a'), 2, g.FLOAT, false, 0, 0);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im);
    for (const f of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, f, g.LINEAR); for (const f of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, f, g.CLAMP_TO_EDGE);
    const U = n => g.getUniformLocation(p, n), B = U('b'); g.uniform2f(U('t'), h.w, h.h); g.uniform2f(U('o'), h.ax, h.sol); g.uniform1f(U('e'), [1, 1, 1, 1.12, 1.14, 1.11][r]);
    g.viewport(0, 0, c.width, c.height);
    dessine = (torse, tete) => { g.uniform2f(B, torse, tete); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }; pret();
  };
  im.src = h.img;
  return { dessine: (a, b) => dessine(a, b), libere: () => { const x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
}
const canvasHeros = (r, h) => `<div class="heros" data-heros="${r}" style="height:${h}px;width:${h * HAW / HAH}px" role="img" aria-label="Ton héros, rang ${RANGS[r].nom}">${calquesHeros(r, HAW, HAH, HAH - 14)}</div>`;
const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Anime le héros et son aura tant qu'il est affiché. k : pixels d'écran par unité. */
function animeVie(el, r, w, h, sol, k) {
  const [ar, av] = [...el.querySelectorAll(':scope > canvas')].map(c => { c.width = Math.round(w * k); c.height = Math.round(h * k); return c.getContext('2d'); });
  const trace = t => {
    for (const x of [ar, av]) { x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); }
    aura(ar, r, w / 2, sol, t, false, k);
    ar.globalAlpha = .28; ar.fillStyle = '#3a224a'; for (let j = -2; j < 3; j++) { const l = Math.round(21 * Math.sqrt(1 - j * j / 9)); ar.fillRect(w / 2 - l, sol + j, l * 2, 1); } ar.globalAlpha = 1;
    aura(av, r, w / 2, sol, t, true, k);
  };
  const jeton = el.jeton = {}, moi = corps(el.querySelector('.corps canvas'), r, k, () => moi.dessine(0, 0)); trace(20);
  if (!calme()) requestAnimationFrame(function f(ms) { if (!el.isConnected || el.jeton !== jeton) { moi.libere(); return; } moi.dessine(souffle(ms), souffle(ms - 140)); trace(ms / 95); requestAnimationFrame(f); });
}
function animeHeros() {
  document.querySelectorAll('[data-heros]:not([data-actif])').forEach(e => { e.dataset.actif = 1; animeVie(e, +e.dataset.heros, HAW, HAH, HAH - 14, Math.min(3, Math.max(1, Math.round(e.offsetHeight * (devicePixelRatio || 1) / HAH)))); });
}
