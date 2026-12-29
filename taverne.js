'use strict';
/* La taverne de l'accueil : décor fixe dessiné une fois, puis petites animations à la fréquence de l'écran. Le temps se compte en battements de 95 ms. */
const Taverne = (() => {
  const PAS_Y = 40, HAUT_ETAGERE = 47, BAS = 100;
  let COLS = 6, PAS_X = 32, cv, cx, fond, L, H, E, rangees, page = 0, liste = [], rg = 0, prog = 0, tour = 0, dernier = 0, saut = {}, boule = null, particules = [], cleFond = '';
  const alea = (a, b) => a + Math.random() * (b - a);

  let hv, kd = 1;
  function mesure() {
    const b = cv.parentElement.getBoundingClientRect(), dpr = devicePixelRatio || 1;
// taille d'un pixel, en pixels écran entiers pour rester net ; sur grand écran, c'est la hauteur qui limite
    const k = Math.max(1, Math.min(Math.round(b.width * dpr / 208), b.width > 620 ? Math.floor(b.height * dpr / 262) : 99));
    E = k / dpr; L = Math.ceil(b.width / E); H = Math.ceil(b.height / E);
    COLS = Math.max(6, Math.min(11, Math.floor((L - 15) / 32))); PAS_X = Math.min(38, Math.floor((L - 15) / COLS)); cv.width = L * k; cv.height = H * k; kd = k; cv.style.width = L * E + 'px'; cv.style.height = H * E + 'px';
    // le héros a son propre calque, au grain de l'écran : il reste détaillé dans un décor en gros pixels
const w = 176, h = Math.min(H, 190); hv = cv.parentElement.querySelector('#heros-vue');
    hv.style.cssText = `left:${((L >> 1) - w / 2) * E}px;top:${(H - h) * E}px;width:${w * E}px;height:${h * E}px`; hv.innerHTML = calquesHeros(rg, w, h, h - 11); animeVie(hv, rg, w, h, h - 11, k);
    rangees = Math.max(1, Math.min(4, Math.floor((H - HAUT_ETAGERE - BAS) / PAS_Y)));
  }
  const pages = () => Math.ceil(liste.length / (rangees * COLS));
  const parPage = () => rangees * COLS;
  const gauche = () => Math.round((L - COLS * PAS_X) / 2);
  const place = i => ({ x: gauche() + (i % COLS) * PAS_X + ((PAS_X - 26) >> 1), y: HAUT_ETAGERE + Math.floor(i / COLS) * PAS_Y });

  /* Décor fixe. La fenêtre montre le château, qui grandit avec la progression. */
  function decor(W, H, prog) {
    const F = new Calque(W, H), sol = H - 30, lam = sol - 46;
    F.r(0, 0, W, H, '#f8e6c2');
    // plafond et poutres
    F.r(0, 0, W, 8, '#9a673f').r(0, 0, W, 1, '#c08a58').r(0, 8, W, 2, '#6f4630').r(0, 10, W, 2, '#ecd2a2');
    for (const x of [0, W - 7]) { F.r(x, 8, 7, sol - 8, '#9a673f').r(x, 8, 1, sol - 8, '#c08a58').r(x + 6, 8, 1, sol - 8, '#6f4630'); }
    F.r(7, 12, 2, lam - 12, '#ecd2a2');
    // boiserie basse
    F.r(7, lam, W - 14, sol - lam, '#d59c62').r(7, lam, W - 14, 3, '#b87c48').r(7, lam, W - 14, 1, '#e8b57c').r(7, lam + 3, W - 14, 1, '#a8703f');
    for (let x = 7; x < W - 7; x += 28) { F.r(x, lam + 4, 1, sol - lam - 4, '#b87c48').r(x + 1, lam + 4, 1, sol - lam - 4, '#e8b57c'); }
    // sol
    F.r(0, sol, W, 30, '#bd8250').r(0, sol, W, 2, '#6f4630').r(0, sol + 2, W, 1, '#d79f6b'); for (const y of [9, 19]) F.r(0, sol + y, W, 1, '#9f6a3e').r(0, sol + y + 1, W, 1, '#cd925e'); for (const [x, y] of [[40, 3], [130, 3], [80, 11], [178, 11], [22, 21], [150, 21]]) F.r(x, sol + y, 1, 7, '#9f6a3e');
    // fanions
    const cs = ['#e4604f', '#fffaf0', '#5da2dc', '#f5c44f', '#74c08a'], fy = x => 12 + 6 * Math.sin(Math.PI * ((x - 7) % 98) / 98);
    for (let x = 7; x < W - 7; x++) F.p(x, fy(x), '#8a5a3c'); for (let i = 0, x = 12; x < W - 14; x += 14, i++) { const c = new Calque(W, 34), y = Math.round(fy(x + 4)); c.t(y + 1, y + 8, x, x + 8, x + 4, x + 4, cs[i % 5]); c.ombre(1, .16, .2); F.sur(c); }
    // étagères
      for (let l = 0; l < rangees; l++) { const y = HAUT_ETAGERE + l * PAS_Y + 33;
      F.r(9, y, W - 18, 4, '#b87c48').r(9, y, W - 18, 1, '#e8b57c').r(9, y + 3, W - 18, 1, '#8a5a3c').r(9, y + 4, W - 18, 2, '#ecd2a2'); for (const x of [26, W - 32]) F.r(x, y + 4, 6, 2, '#8a5a3c').r(x + 1, y + 6, 4, 1, '#8a5a3c'); }
    // fenêtre à droite, avec le château au loin
    if (H - 118 >= HAUT_ETAGERE + rangees * PAS_Y - 4) {
    const fx = W - 40, fy2 = H - 85, w1 = new Calque(W, H); w1.e(fx, fy2 - 16, 24, 17, '#b87c48', 0, fy2 - 16).r(fx - 24, fy2 - 16, 49, 26, '#b87c48').ombre(2, .24, .35).contour(.55); F.sur(w1);
    const v = new Calque(W, H); v.e(fx, fy2 - 15, 20, 14, '#a9dcf2', 0, fy2 - 15).r(fx - 20, fy2 - 15, 41, 22, '#a9dcf2'); const masque = v.d.map(Boolean);
    v.r(fx - 20, fy2 - 6, 41, 13, '#c9ecf7').e(fx - 10, fy2 - 17, 5, 2.500, '#ffffff').e(fx - 6, fy2 - 19, 4, 2.500, '#ffffff').e(fx + 13, fy2 - 11, 4, 2, '#ffffff').e(fx - 10, fy2 + 9, 18, 8, '#8fcf96').e(fx + 14, fy2 + 9, 16, 9, '#74c08a');
    const k = .7 + .5 * prog, q = (a, b, w, h, c) => v.r(fx + 9 + a * k, fy2 + 1 - b * k, Math.max(1, Math.round(w * k)), Math.round(h * k), c); q(-8, 9, 16, 9, '#fff3d8'); q(-10, 14, 4, 14, '#fffaf0'); q(6, 14, 4, 14, '#fffaf0'); q(-2, 18, 4, 18, '#fffaf0'); q(-10, 16, 4, 3, '#5d86c9'); q(6, 16, 4, 3, '#5d86c9'); q(-2, 21, 4, 4, '#5d86c9'); q(-1, 4, 3, 4, '#a8693a');
    v.d = v.d.map((c, i) => masque[i] ? c : null); F.sur(v); F.r(fx, fy2 - 29, 1, 36, '#b87c48').r(fx - 20, fy2 - 10, 41, 1, '#b87c48'); const rb = new Calque(W, H); rb.rr(fx - 27, fy2 + 8, 55, 4, '#d59c62', 1).ombre(1, .24, .4).contour(.55); F.sur(rb);
    }
    // cheminée
    const o = new Calque(W, H), s = sol + 3; const pierre = ['#d9d0c4', '#cbc1b5', '#e2dace'];
    o.r(12, s - 66, 52, 66, '#b5a99c'); for (let y = 0, i = 0; y < 66; y += 9, i++) for (let x = i % 2 ? -7 : 0; x < 52; x += 14) { const a = Math.max(0, x), w = Math.min(52, x + 13) - a; if (w > 1) o.r(12 + a, s - 66 + y, w, 8, pierre[(i * 2 + x) % 3 < 0 ? 0 : (i * 2 + Math.abs(x)) % 3]).r(12 + a, s - 66 + y, w, 1, '#efe9df'); }
    o.contour(.5); F.sur(o);
    const m = new Calque(W, H); m.rr(8, s - 73, 60, 8, '#b87c48', 1).ombre(2, .24, .4).contour(.55); F.sur(m);
    const f = new Calque(W, H); f.e(38, s - 34, 18, 14, '#4a2b33', 0, s - 34).r(20, s - 34, 37, 34, '#4a2b33'); const f2 = new Calque(W, H); f2.e(38, s - 32, 15, 12, '#6b3530', 0, s - 32).r(23, s - 32, 31, 32, '#6b3530'); F.sur(f).sur(f2);
    F.r(20, s - 1, 37, 1, '#4a2b33');
    const bu = new Calque(W, H); bu.cap(28, s - 5, 48, s - 5, 2.6, '#a8693a').cap(31, s - 9, 45, s - 9, 2, '#a8693a').ombre(1).contour(.5); F.sur(bu);
    // table
    const tb = new Calque(W, H), X = W - 66; tb.r(X + 6, s - 26, 6, 28, '#a8703f').r(X + 42, s - 26, 6, 28, '#a8703f').r(X + 10, s - 10, 34, 3, '#a8703f').ombre(2).contour(.55); F.sur(tb); const tp = new Calque(W, H); tp.rr(X, s - 32, 54, 7, '#d59c62', 1).ombre(2, .24, .4).contour(.55); F.sur(tp);
    const bo = new Calque(W, H); bo.e(X + 16, s - 40, 10, 8, '#5da2dc', s - 40).ombre(2).contour(.5); F.sur(bo); const bs = new Calque(W, H); bs.e(X + 16, s - 41, 9.500, 2.4, '#f9b248').contour(.4); F.sur(bs); F.r(X + 11, s - 42, 3, 1, '#74c08a').r(X + 18, s - 41, 3, 1, '#e4604f');
    const po = new Calque(W, H); po.e(X + 39, s - 37, 5, 4.6, '#e4604f').ombre(2, .24, .35).contour(.5); F.sur(po); F.r(X + 39, s - 43, 1, 3, '#8a5a3c').r(X + 40, s - 43, 3, 1, '#74c08a');
    // tapis
    const M = W >> 1, ta = new Calque(W, H); ta.e(M, H - 12, 50, 9.500, '#c4504a').contour(.45); F.sur(ta); F.e(M, H - 12, 46, 7.800, '#f5c44f').e(M, H - 12, 44, 6.800, '#dc6a5c');
    return F.toile();
  }
  const imageChat = k => garde('chat' + k, () => {
    // chat sur son coussin
    const F = new Calque(48, 30), W = 48, H = 30, cx = 21, cy = 21, co = new Calque(W, H); co.e(cx, cy, 19, 6, '#5da2dc').ombre(2).contour(.5); F.sur(co);
    const ch = new Calque(W, H); ch.e(cx + 2, cy - 5 - k * .5, 13, 6.5 + k * .5, '#f2934a').ombre(2, .2, .2).contour(.55); F.sur(ch); for (const x of [2, 6, 10]) F.r(cx + x, cy - 11 + (x > 8 ? 1 : 0), 2, 4, '#cf6f34');
    const te = new Calque(W, H); te.e(cx - 9, cy - 5, 6, 5, '#f2934a').t(cy - 12, cy - 8, cx - 13, cx - 13, cx - 14, cx - 10, '#f2934a').t(cy - 12, cy - 8, cx - 5, cx - 5, cx - 8, cx - 4, '#f2934a').ombre(1, .16, .2).contour(.55); F.sur(te); F.r(cx - 13, cy - 5, 3, 1, '#5a2f2a').r(cx - 8, cy - 5, 3, 1, '#5a2f2a').r(cx - 10, cy - 3, 2, 1, '#e4604f');
    const qu = new Calque(W, H); qu.cap(cx + 13, cy - 2, cx + 2, cy + 1, 2, '#f2934a').ombre(1, .16, .2).contour(.55); F.sur(qu); F.r(cx, cy, 3, 2, '#fffaf0');
    return F.toile();
  });
  function feu(o, t) {
    const s = H - 27, cs = [['#f07a43', 11, 25], ['#f9b248', 8, 18], ['#ffe9a0', 4.5, 11]];
    for (const [c, w, h0] of cs) { const h = h0 + Math.sin(t * .8 + w) * 2; for (let y = 0; y < h; y++) { const f = y / h, l = w * Math.sqrt(1 - f) * (f < .25 ? .82 + f * .72 : 1), dx = Math.sin(y * .4 - t * .7 + w) * f * 3.4; o.r(Math.round(38 - l + dx), s - 8 - y, Math.max(1, Math.round(l * 2)), 1, c); } }
    const g = o.x.createRadialGradient(38, s - 14, 6, 38, s - 14, 80); g.addColorStop(0, `rgba(255,190,90,${.26 + .05 * Math.sin(t * 1.3)})`); g.addColorStop(1, 'rgba(255,190,90,0)');
    o.x.fillStyle = g; o.x.fillRect(0, 0, L, H);
  }

  let braise = 0, vit = null, cleVit = '';
  function pose(x, t, a, y) { const i = imageTrophee(t, t.ok); if (i) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(i, a, y, TW, TH); x.imageSmoothingEnabled = false; } return !!i; }
  function vitrine(vus) {
    const c = [cleFond, kd, page, vus.map(x => x.id + x.ok + (saut[x.id] != null))].join(); if (c === cleVit) return;
    vit = toile(cv.width, cv.height); const x = vit.getContext('2d'); x.setTransform(kd, 0, 0, kd, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(fond, 0, 0);
    let pret = true; vus.forEach((t, i) => { const { x: a, y } = place(i); if (saut[t.id] == null && !pose(x, t, a, y)) pret = false; }); cleVit = pret ? c : '';
  }
  function image(t, dt = 0) { // dt : battements écoulés depuis l'image précédente
    const o = crayon(cv); cx.setTransform(kd, 0, 0, kd, 0, 0); cx.imageSmoothingEnabled = false;
    // trophées : ceux qui ne bougent pas sont dessinés une seule fois, avec le décor
    const de = page * parPage(), vus = liste.slice(de, de + parPage());
    for (const x of vus) if (saut[x.id] != null && t - saut[x.id] > 9) delete saut[x.id];
    vitrine(vus); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(vit, 0, 0); cx.setTransform(kd, 0, 0, kd, 0, 0);
    vus.forEach((x, i) => {
      const { x: a, y } = place(i), n = saut[x.id];
      if (n != null) { const f = t - n; if (x.ok) pose(cx, x, a, y - 8 * Math.abs(Math.sin(f / 9 * Math.PI * 2)) * (1 - f / 12)); else pose(cx, x, a + (f < 6 ? 2 * Math.sin(f * 3) : 0), y); }
      if (boule === x.id) { o.r(a, y + 33, TW, 1, '#fff3b0'); }
      // reflet qui passe de temps en temps, plus souvent sur ceux du jour
      if (x.ok && (t + i * 13) % (x.neuf ? 18 : 90) < 5) { const f = Math.floor((t + i * 13) % (x.neuf ? 18 : 90)), sx = a + 19, sy = y + 6; o.p(sx, sy, '#fff'); if (f > 0 && f < 4) { o.r(sx - 1, sy, 3, 1, '#fff'); o.r(sx, sy - 1, 1, 3, '#fff'); } if (f === 2) { o.r(sx - 2, sy, 5, 1, '#fff'); o.r(sx, sy - 2, 1, 5, '#fff'); } }
    });
    feu(o, t);
    // vapeur du bol
    for (let i = 0; i < 3; i++) { const f = (t + i * 9) % 27; cx.globalAlpha = .75 * (1 - f / 27); o.r(L - 55 + i * 4 + Math.round(Math.sin((t + i * 5) / 4) * 1.5), H - 73 - (f >> 1), 2, 3, '#fff'); } cx.globalAlpha = 1;
    cx.drawImage(imageChat(t % 18 < 9 ? 0 : 1), 5, H - 32);
    { const z = t % 44; if (z < 27) { const a = 24 + (z >> 3), b = H - 36 - (z >> 1); cx.globalAlpha = 1 - z / 30; o.r(a, b, 4, 1, '#fff'); o.p(a + 2, b + 1, '#fff'); o.p(a + 1, b + 2, '#fff'); o.r(a, b + 3, 4, 1, '#fff'); cx.globalAlpha = 1; } }
    // poussière dans la lumière, braises et étincelles
    for (let i = 0; i < 10; i++) { cx.globalAlpha = .35 + .35 * Math.sin(t / 9 + i * 2); o.p(((i * 47 + t / 5) % L) | 0, (30 + (i * 53 + Math.sin(t / 15 + i) * 6 + t / 11) % (H - 70)) | 0, '#fff'); } cx.globalAlpha = 1;
    braise += dt; if (braise > 5) { braise = 0; particules.push({ x: alea(30, 46), y: H - 52, a: alea(-.4, .4), b: -alea(.9, 1.6), n: 14, c: '#f9b248' }); }
    particules = particules.filter(p => (p.n -= dt) > 0); for (const p of particules) { p.x += p.a * dt; p.y += p.b * dt; if (p.g) p.b += p.g * dt; o.r(p.x | 0, p.y | 0, p.t || 1, p.t || 1, p.c); }
  }
  function etincelles(x, y) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; particules.push({ x, y, a: Math.cos(a) * alea(1.2, 2.8), b: Math.sin(a) * alea(1.2, 2.8) - .7, g: .2, n: 10 + i % 4, t: 1 + i % 3, c: ['#fff', '#ffe58a', '#f4bf45', '#f0883a'][i % 4] }); } }

  /* Une seule boucle à la fois : chaque montage du décor remplace la précédente. */
  let actif = 0;
  function lance() {
    const moi = ++actif; dernier = 0;
    requestAnimationFrame(function f(ms) {
      if (moi !== actif || !cv.isConnected || document.hidden) return;
      const dt = dernier ? Math.min(3, (ms - dernier) / 95) : 0; dernier = ms; tour += dt; image(tour, dt);
      requestAnimationFrame(f);
    });
  }
  /* Zones à toucher, par-dessus le dessin. */
  function zones() {
    const z = cv.parentElement.querySelector('.zones'), de = page * parPage();
    z.innerHTML = liste.slice(de, de + parPage()).map((x, i) => { const { x: a, y } = place(i); return `<button data-a="trophee" data-v="${x.id}" aria-label="${x.nom}${x.ok ? '' : ', pas encore gagné'}" style="left:${(a - 3) * E}px;top:${(y - 2) * E}px;width:${PAS_X * E}px;height:${PAS_Y * E}px"></button>`; }).join('')
      + `<button data-a="heros" aria-label="Parler à ton héros" style="left:${(L / 2 - 24) * E}px;top:${(H - 98) * E}px;width:${48 * E}px;height:${90 * E}px"></button>`
      + (pages() > 1 ? `<div class="pages" style="top:${(HAUT_ETAGERE + rangees * PAS_Y) * E}px"><button data-a="etagere" data-v="-1" aria-label="Étagères précédentes" ${page ? '' : 'disabled'}>${ico('g')}</button><span>${page + 1}/${pages()}</span><button data-a="etagere" data-v="1" aria-label="Étagères suivantes" ${page < pages() - 1 ? '' : 'disabled'}>${ico('d')}</button></div>` : '');
  }
  return {
    monte(canvas, trophees, rangHeros, progres) {
      cv = canvas; cx = cv.getContext('2d'); liste = trophees; rg = rangHeros; prog = progres; boule = null; particules = [];
      mesure(); page = Math.min(page, pages() - 1); const k = [L, H, prog.toFixed(2)].join(); if (k !== cleFond) { cleFond = k; fond = decor(L, H, prog); } zones(); image(tour);
      if (!calme()) lance(); else Promise.all([...Object.values(imIcones), ...imSocles].map(i => i.decode())).then(() => image(tour), () => {}); // animations coupées : on redessine quand les images sont prêtes
    },
    relance() { if (cv && cv.isConnected && !calme()) lance(); },
    page(d) { page = Math.max(0, Math.min(pages() - 1, page + d)); boule = null; zones(); image(tour); },
    /* Anime le trophée et renvoie sa position en pixels CSS dans le décor. */
    touche(id) {
      const i = liste.findIndex(x => x.id === id) - page * parPage(), { x, y } = place(i), t = liste[i + page * parPage()];
      saut[id] = tour; boule = id; if (t.ok) etincelles(x + 7, y + 7);
      if (calme()) image(tour);
      return { x: (x + TW / 2) * E, haut: y * E, bas: (y + 38) * E, dessous: Math.floor(i / COLS) < rangees / 2 };
    },
    lache() { boule = null; if (cv && calme()) image(tour); },
    joie() { etincelles(L / 2, H - 60); return { x: L / 2 * E, haut: (H - 100) * E }; },
  };
})();
