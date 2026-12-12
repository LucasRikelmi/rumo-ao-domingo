/* ==========================================================================
   Rumo ao Domingo · pixel.js
   --------------------------------------------------------------------------
   Pixel art 100% gerada por código: ruído, paletas, tiles, objetos e sprites.
   Nenhum asset externo. Tudo é desenhado num buffer Uint32 (ABGR) e vira
   canvas uma única vez, com cache.
   ========================================================================== */
(function () {
  'use strict';
  const CT = window.CT;
  const px = (CT.px = {});
  const T = 16;

  /* ------------------------------------------------------------ números */
  px.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  px.hash = function (x, y, s) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  px.noise = function (x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = px.hash(xi, yi, s), b = px.hash(xi + 1, yi, s), c = px.hash(xi, yi + 1, s), d = px.hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  px.fbm = (x, y, s) => px.noise(x, y, s) * 0.6 + px.noise(x * 2.03, y * 2.03, s + 7) * 0.28 + px.noise(x * 4.1, y * 4.1, s + 13) * 0.12;
  const memo = (fn) => { const m = new Map(); return (k) => { if (!m.has(k)) m.set(k, fn(k)); return m.get(k); }; };

  /* ------------------------------------------------------------ cores */
  const cc = new Map();
  function C(hex) {
    let c = cc.get(hex);
    if (c === undefined) {
      const n = parseInt(hex.slice(1, 7), 16);
      c = ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | ((n >> 16) & 255)) >>> 0;
      cc.set(hex, c);
    }
    return c;
  }
  px.C = C;
  const toRgb = (h) => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const toHex = (r, g, b) => '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  px.mix = (a, b, t) => { const A = toRgb(a), B = toRgb(b); return toHex(Math.round(A[0] + (B[0] - A[0]) * t), Math.round(A[1] + (B[1] - A[1]) * t), Math.round(A[2] + (B[2] - A[2]) * t)); };
  px.dk = (h, t) => px.mix(h, '#000000', t);
  px.lt = (h, t) => px.mix(h, '#ffffff', t);

  /* ------------------------------------------------------------ buffer de pixels */
  class Buf {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
    set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
    get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
    rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); }
    outline(c) {
      const s = this.d.slice(), w = this.w, h = this.h;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (s[i]) continue;
        if ((x > 0 && s[i - 1]) || (x < w - 1 && s[i + 1]) || (y > 0 && s[i - w]) || (y < h - 1 && s[i + w])) this.d[i] = c;
      }
      return this;
    }
    blit(src, ox, oy) {
      for (let y = 0; y < src.h; y++) {
        const yy = oy + y; if (yy < 0 || yy >= this.h) continue;
        for (let x = 0; x < src.w; x++) {
          const c = src.d[y * src.w + x]; if (!c) continue;
          const xx = ox + x; if (xx < 0 || xx >= this.w) continue;
          this.d[yy * this.w + xx] = c;
        }
      }
    }
    shade(x, y, f) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const i = y * this.w + x, c = this.d[i];
      const r = (c & 255) * f, g = ((c >>> 8) & 255) * f, b = ((c >>> 16) & 255) * f;
      this.d[i] = ((255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
    }
    mirror() {
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w >> 1; x++) {
        const a = y * this.w + x, b = y * this.w + this.w - 1 - x, t = this.d[a];
        this.d[a] = this.d[b]; this.d[b] = t;
      }
      return this;
    }
    canvas() {
      const cv = document.createElement('canvas');
      cv.width = this.w; cv.height = this.h;
      cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0);
      return cv;
    }
  }
  px.Buf = Buf;

  function ell(cx, cy, rx, ry, fn) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) fn(x, y, nx, ny);
      }
  }
  function line(b, x0, y0, x1, y1, c) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      b.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  px.ell = ell;

  /* ------------------------------------------------------------ chão */
  const GT = (px.GT = { BASE: 0, PATH: 1, STONE: 2, SAND: 3, WATER: 4, BRIDGE: 5, DOCK: 6, ROCK: 7, PIT: 8, FLOOR: 9, ICE: 10, WALL: 11, HEDGE: 12 });

  // g = chão, g2 = sombra, g3 = luz, p* = trilha
  const PAL = (px.PAL = {
    mosteiro: { g: '#6cb544', g2: '#4f9636', g3: '#8fd162', p: '#d6bf91', p2: '#b9a06f', p3: '#e9d8b0' },
    longoagora: { g: '#3f8a3e', g2: '#2f6e33', g3: '#5aa552', p: '#a07b4c', p2: '#7f5f39', p3: '#bb965f' },
    belgrado: { g: '#7f9a5c', g2: '#68824a', g3: '#99b273', p: '#a8a399', p2: '#8d887e', p3: '#c0bbb1' },
    helsinki: { g: '#e8f0f8', g2: '#c9d8e8', g3: '#ffffff', p: '#c5d4e4', p2: '#a9bdd3', p3: '#dce7f2' },
    berkeley: { g: '#c9b05e', g2: '#ad944a', g3: '#dcc77e', p: '#b59a72', p2: '#987e5a', p3: '#cbb38c' },
    jardins: { g: '#78c556', g2: '#62ad45', g3: '#93d873', p: '#e8dfc8', p2: '#cfc3a6', p3: '#f6f0e0' },
    mit: { g: '#8ac442', g2: '#72a934', g3: '#a5d95f', p: '#d9b56b', p2: '#bf9b52', p3: '#ebcd8f' },
    vale: { g: '#6aae57', g2: '#579448', g3: '#85c46e', p: '#cdad7c', p2: '#b08f61', p3: '#dfc497' },
    homebrew: { g: '#536b55', g2: '#425745', g3: '#678268', p: '#7d776a', p2: '#666155', p3: '#958e7f' },
    academia: { g: '#7ea75c', g2: '#688d4c', g3: '#96bd73', p: '#cbb68e', p2: '#ae9b74', p3: '#dfcda8' },
    santuario: { g: '#3c6b78', g2: '#2f5764', g3: '#4f8594', p: '#8d97ab', p2: '#747f93', p3: '#a7b0c2' }
  });
  const WAT = { a: '#3f86d6', b: '#3373c0', c: '#78b2f2', f: '#e4f4ff', d: '#2d64ab' };
  const ROCKW = {
    def:   { a: '#8a7f72', b: '#655c52', c: '#aa9e8f' },
    helsinki: { a: '#7f8b99', b: '#5f6a78', c: '#a3aebb', top: '#eef4fb' },
    berkeley: { a: '#a08060', b: '#7c624a', c: '#bea07c' },
    santuario: { a: '#58697f', b: '#44536a', c: '#7889a1' }
  };
  const FLOWERS = ['#f48fb1', '#ffe066', '#ffffff', '#9ec9ff', '#ff9f68'];
  const PATHY = new Set([GT.PATH, GT.STONE, GT.BRIDGE, GT.DOCK, GT.FLOOR]);

  px.drawGround = function (B, tx, ty, g, bio, at, meta, atm) {
    const ox = tx * T, oy = ty * T, P = PAL[bio] || PAL.mosteiro;
    switch (g) {
      case GT.BASE: base(B, ox, oy, bio, P); break;
      case GT.PATH: path(B, ox, oy, P, at); break;
      case GT.STONE: stone(B, ox, oy); break;
      case GT.SAND: sand(B, ox, oy); break;
      case GT.WATER: water(B, ox, oy, at); break;
      case GT.BRIDGE: planks(B, ox, oy, at, false); break;
      case GT.DOCK: planks(B, ox, oy, at, true); break;
      case GT.ROCK: rockwall(B, ox, oy, at, bio); break;
      case GT.PIT: pit(B, ox, oy, at, meta, atm); break;
      case GT.FLOOR: floor(B, ox, oy); break;
      case GT.ICE: ice(B, ox, oy, at); break;
      case GT.WALL: wall(B, ox, oy, at, bio); break;
      case GT.HEDGE: hedge(B, ox, oy, at, bio, P); break;
      default: base(B, ox, oy, bio, P);
    }
  };

  function flower(B, x, y, h) {
    const p = C(FLOWERS[(h * FLOWERS.length) | 0]), m = C('#ffd23f');
    B.set(x - 1, y, p); B.set(x + 1, y, p); B.set(x, y - 1, p); B.set(x, y + 1, p); B.set(x, y, m);
  }

  function base(B, ox, oy, bio, P) {
    const g = C(P.g), g2 = C(P.g2), g3 = C(P.g3), mid = C(px.mix(P.g, P.g2, 0.45)), alt = C(px.mix(P.g, P.g3, 0.3));
    const W = B.w;
    const patchy = bio === 'helsinki' || bio === 'berkeley' || bio === 'homebrew' || bio === 'santuario';
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const X = ox + x, Y = oy + y, h = px.hash(X, Y, 11);
      let c = g;
      if (bio === 'jardins') { if ((X >> 3) & 1) c = alt; }
      else if (patchy && px.noise(X * 0.08, Y * 0.08, 3) < 0.38) c = mid;
      if (bio === 'berkeley') {
        const w = Math.sin(X * 0.42 + Y * 1.1 + px.noise(X * 0.05, Y * 0.05, 5) * 6);
        if (w > 0.95) c = g3; else if (w < -0.96) c = g2;
      }
      if (h < 0.05) c = g2; else if (h > 0.97) c = g3;
      B.d[Y * W + X] = c;
    }
    const r = (k) => px.hash(ox, oy, k);
    if (bio === 'helsinki') {
      for (let k = 0; k < 2; k++) if (r(20 + k) < 0.5) B.set(ox + ((r(30 + k) * 15) | 0), oy + ((r(40 + k) * 15) | 0), C('#ffffff'));
      return;
    }
    if (bio === 'berkeley') {
      if (r(1) < 0.45) {
        const x = ox + 2 + ((r(2) * 11) | 0), y = oy + 2 + ((r(3) * 11) | 0);
        B.set(x, y, g3); B.set(x + 1, y, g3); B.set(x, y + 1, g2); B.set(x + 1, y + 1, g2);
      }
      return;
    }
    if (bio === 'santuario') {
      if (r(4) < 0.2) B.set(ox + ((r(5) * 15) | 0), oy + ((r(6) * 15) | 0), C('#9ff6ff'));
      if (r(7) < 0.25) { const x = ox + 3 + ((r(8) * 10) | 0), y = oy + 4 + ((r(9) * 9) | 0); B.set(x, y, g2); B.set(x + 1, y - 1, g3); B.set(x + 2, y, g2); }
      return;
    }
    const n = (r(1) * 3.2) | 0;
    for (let k = 0; k < n; k++) {
      const x = ox + 2 + ((r(2 + k) * 11) | 0), y = oy + 4 + ((r(6 + k) * 10) | 0);
      B.set(x, y, g2); B.set(x + 2, y, g2); B.set(x + 1, y - 1, g2); B.set(x + 1, y - 2, g3);
    }
    const fl = bio === 'mit' ? 0.22 : bio === 'mosteiro' || bio === 'vale' ? 0.18 : bio === 'jardins' ? 0.12 : bio === 'academia' || bio === 'belgrado' ? 0.1 : 0;
    if (r(10) < fl) flower(B, ox + 3 + ((r(11) * 10) | 0), oy + 3 + ((r(12) * 10) | 0), r(13));
    if (bio === 'longoagora' && r(18) < 0.4) { const x = ox + 2 + ((r(19) * 12) | 0), y = oy + 2 + ((r(21) * 12) | 0); B.set(x, y, C('#b5762e')); B.set(x + 1, y, C('#8a5a22')); }
    if (bio === 'homebrew' && r(18) < 0.25) { const x = ox + 3 + ((r(19) * 9) | 0), y = oy + 3 + ((r(21) * 9) | 0), m = C('#3a4a3c'); B.set(x, y, m); B.set(x + 1, y, m); B.set(x + 2, y + 1, m); }
  }

  function path(B, ox, oy, P, at) {
    const a = C(P.p), b = C(P.p2), l = C(P.p3), gr = C(P.g), gr2 = C(P.g2);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const h = px.hash(ox + x, oy + y, 21);
      B.set(ox + x, oy + y, h < 0.09 ? b : h > 0.94 ? l : a);
    }
    if (px.hash(ox, oy, 3) < 0.5) {
      const x = ox + 3 + ((px.hash(ox, oy, 4) * 9) | 0), y = oy + 3 + ((px.hash(ox, oy, 5) * 9) | 0);
      B.set(x, y, l); B.set(x + 1, y, l); B.set(x, y + 1, b); B.set(x + 1, y + 1, b);
    }
    const edge = (dx, dy) => { const n = at(dx, dy); return n !== -1 && !PATHY.has(n); };
    const U = edge(0, -1), D = edge(0, 1), L = edge(-1, 0), R = edge(1, 0);
    for (let k = 0; k < T; k++) {
      if (U) { const d = (px.hash(ox + k, oy, 7) * 2.6) | 0; for (let j = 0; j < d; j++) B.set(ox + k, oy + j, j === d - 1 ? gr2 : gr); B.set(ox + k, oy + d, b); }
      if (D) { const d = (px.hash(ox + k, oy + 15, 8) * 2.6) | 0; for (let j = 0; j < d; j++) B.set(ox + k, oy + 15 - j, j === d - 1 ? gr2 : gr); B.set(ox + k, oy + 15 - d, b); }
      if (L) { const d = (px.hash(ox, oy + k, 9) * 2.6) | 0; for (let j = 0; j < d; j++) B.set(ox + j, oy + k, j === d - 1 ? gr2 : gr); B.set(ox + d, oy + k, b); }
      if (R) { const d = (px.hash(ox + 15, oy + k, 10) * 2.6) | 0; for (let j = 0; j < d; j++) B.set(ox + 15 - j, oy + k, j === d - 1 ? gr2 : gr); B.set(ox + 15 - d, oy + k, b); }
    }
  }

  function stone(B, ox, oy) {
    const a = C('#bdb5a4'), g = C('#9a9282'), l = C('#d8d1c1'), sh = C('#aea694'), t1 = C('#b3ab99'), t2 = C('#c6bfae');
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const X = ox + x, Y = oy + y, row = Y >> 2, off = (row & 1) * 4, bx = (X + off) & 7, by = Y & 3;
      let c = a;
      if (bx === 0 || by === 0) c = g;
      else if (bx === 1 && by === 1) c = l;
      else if (by === 3) c = sh;
      else { const tone = px.hash((X + off) >> 3, row, 9); if (tone < 0.3) c = t1; else if (tone > 0.8) c = t2; }
      B.set(X, Y, c);
    }
  }

  function sand(B, ox, oy) {
    const a = C('#e6d3a0'), b = C('#d2bc86'), l = C('#f3e6c2');
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const X = ox + x, Y = oy + y, h = px.hash(X, Y, 23);
      let c = h < 0.08 ? b : h > 0.95 ? l : a;
      if ((X + Y * 2) % 13 === 0 && px.hash(X >> 2, Y, 24) > 0.5) c = b;
      B.set(X, Y, c);
    }
  }

  function water(B, ox, oy, at) {
    const a = C(WAT.a), b = C(WAT.b), l = C(WAT.c), f = C(WAT.f), dd = C(WAT.d);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const X = ox + x, Y = oy + y, n = px.noise(X * 0.07, Y * 0.07, 8);
      let c = n < 0.3 ? dd : n < 0.42 ? b : a;
      if ((Y + Math.floor(X / 6) * 3) % 9 === 0 && px.hash(X >> 2, Y, 4) > 0.55) c = l;
      B.set(X, Y, c);
    }
    const land = (dx, dy) => { const n = at(dx, dy); return n !== -1 && n !== GT.WATER && n !== GT.BRIDGE && n !== GT.DOCK; };
    const U = land(0, -1), D = land(0, 1), L = land(-1, 0), R = land(1, 0);
    for (let k = 0; k < T; k++) {
      if (U) { B.set(ox + k, oy, f); B.set(ox + k, oy + 1, l); }
      if (D) { B.set(ox + k, oy + 15, f); B.set(ox + k, oy + 14, l); }
      if (L) { B.set(ox, oy + k, f); B.set(ox + 1, oy + k, l); }
      if (R) { B.set(ox + 15, oy + k, f); B.set(ox + 14, oy + k, l); }
    }
    if (!U && !L && land(-1, -1)) { B.set(ox, oy, f); B.set(ox + 1, oy, l); B.set(ox, oy + 1, l); }
    if (!U && !R && land(1, -1)) { B.set(ox + 15, oy, f); B.set(ox + 14, oy, l); B.set(ox + 15, oy + 1, l); }
    if (!D && !L && land(-1, 1)) { B.set(ox, oy + 15, f); B.set(ox + 1, oy + 15, l); B.set(ox, oy + 14, l); }
    if (!D && !R && land(1, 1)) { B.set(ox + 15, oy + 15, f); B.set(ox + 14, oy + 15, l); B.set(ox + 15, oy + 14, l); }
  }

  function planks(B, ox, oy, at, dock) {
    const a = C('#a8743e'), b = C('#7f5427'), l = C('#c99a5e'), d = C('#5a3a1c');
    const wet = (dx, dy) => at(dx, dy) === GT.WATER;
    const vS = (wet(0, -1) || wet(0, -2) ? 1 : 0) + (wet(0, 1) || wet(0, 2) ? 1 : 0);
    const hS = (wet(-1, 0) || wet(-2, 0) ? 1 : 0) + (wet(1, 0) || wet(2, 0) ? 1 : 0);
    const horiz = dock ? vS < hS : vS >= hS; // caminho corre na horizontal: tábuas verticais
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const X = ox + x, Y = oy + y, k = horiz ? x : y;
      let c = k % 4 === 0 ? b : k % 4 === 1 ? l : a;
      if (px.hash(horiz ? X >> 2 : X, horiz ? Y : Y >> 2, 33) < 0.04) c = b;
      B.set(X, Y, c);
    }
    if (horiz) {
      if (wet(0, -1)) { B.rect(ox, oy, T, 2, d); B.rect(ox, oy, T, 1, l); }
      if (wet(0, 1)) { B.rect(ox, oy + 14, T, 2, d); }
    } else {
      if (wet(-1, 0)) { B.rect(ox, oy, 2, T, d); B.rect(ox, oy, 1, T, l); }
      if (wet(1, 0)) { B.rect(ox + 14, oy, 2, T, d); }
    }
    if (dock) {
      if (wet(-1, 0) && wet(0, 1)) B.rect(ox, oy + 13, 3, 3, d);
      if (wet(1, 0) && wet(0, 1)) B.rect(ox + 13, oy + 13, 3, 3, d);
    }
  }

  function rockwall(B, ox, oy, at, bio) {
    const R = ROCKW[bio] || ROCKW.def;
    const a = C(R.a), b = C(R.b), l = C(R.c), dd = C(px.dk(R.b, 0.35));
    const isR = (dx, dy) => { const n = at(dx, dy); return n === GT.ROCK || n === -1; };
    const face = !isR(0, 1), top = !isR(0, -1), lft = !isR(-1, 0), rgt = !isR(1, 0);
    const fy = face ? 7 : 16;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const X = ox + x, Y = oy + y, h = px.hash(X, Y, 41);
      let c;
      if (y < fy) {
        const n = px.noise(X * 0.25, Y * 0.25, 12);
        c = n > 0.62 ? l : n < 0.33 ? b : a;
        if (h < 0.05) c = dd;
        if (R.top) c = n > 0.45 ? C(R.top) : C(px.mix(R.top, '#b9c9db', 0.7));
      } else {
        const s = (X + ((px.hash(X, 0, 3) * 3) | 0)) % 4;
        c = s === 0 ? b : s === 1 ? l : a;
        if (y === fy) c = l;
        if (y >= 14) c = dd;
        if (h < 0.06) c = b;
      }
      B.set(X, Y, c);
    }
    if (top && !R.top) B.rect(ox, oy, T, 1, l);
    if (lft) { B.rect(ox, oy, 1, fy, b); if (face) B.rect(ox, oy + fy, 1, T - fy, dd); }
    if (rgt) { B.rect(ox + 15, oy, 1, fy, b); if (face) B.rect(ox + 15, oy + fy, 1, T - fy, dd); }
  }

  function pit(B, ox, oy, at, m, atm) {
    const depth = ['#3b2f2a', '#2a211d', '#1a1412', '#0d0a09'];
    const c0 = C(depth[Math.min(3, m | 0)]), sp = C(px.dk(depth[Math.min(3, m | 0)], 0.35));
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) B.set(ox + x, oy + y, px.hash(ox + x, oy + y, 51) < 0.06 ? sp : c0);
    const shallower = (dx, dy) => at(dx, dy) !== GT.PIT || atm(dx, dy) < m;
    if (shallower(0, -1)) {
      const t = Math.min(1, m * 0.2), fc = C(px.mix('#6b5446', '#000000', t)), fl = C(px.mix('#9a7d68', '#000000', t)), ln = C(px.mix('#4a3a30', '#000000', t));
      for (let y = 0; y < 5; y++) for (let x = 0; x < T; x++) B.set(ox + x, oy + y, y === 0 ? fl : (x + y * 3) % 7 === 0 ? ln : fc);
    }
    if (shallower(-1, 0)) B.rect(ox, oy, 2, T, C(px.mix('#4a3a30', '#000000', Math.min(1, m * 0.2))));
    if (shallower(1, 0)) B.rect(ox + 14, oy, 2, T, C(px.mix('#2e241e', '#000000', Math.min(1, m * 0.2))));
  }

  function floor(B, ox, oy) {
    const a = C('#cdb48a'), b = C('#b89c70'), g = C('#9c8460'), l = C('#dcc6a0');
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const X = ox + x, Y = oy + y;
      let c = ((X >> 3) + (Y >> 3)) & 1 ? a : b;
      if ((X & 7) === 0 || (Y & 7) === 0) c = g; else if ((X & 7) === 1 && (Y & 7) === 1) c = l;
      if (px.hash(X, Y, 31) < 0.02) c = g;
      B.set(X, Y, c);
    }
  }

  function ice(B, ox, oy, at) {
    const a = C('#bfe6f7'), b = C('#a3d6ee'), l = C('#effaff'), e = C('#9cc6dc');
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const X = ox + x, Y = oy + y;
      let c = px.noise(X * 0.15, Y * 0.15, 41) < 0.4 ? b : a;
      if ((X - Y + 99) % 11 === 0 && px.hash(X >> 3, Y >> 3, 42) > 0.4) c = l;
      B.set(X, Y, c);
    }
    if (at(0, -1) !== GT.ICE) B.rect(ox, oy, T, 1, e);
    if (at(0, 1) !== GT.ICE) B.rect(ox, oy + 15, T, 1, e);
    if (at(-1, 0) !== GT.ICE) B.rect(ox, oy, 1, T, e);
    if (at(1, 0) !== GT.ICE) B.rect(ox + 15, oy, 1, T, e);
  }

  function wall(B, ox, oy, at, bio) {
    const ruin = bio === 'academia';
    const a = C(ruin ? '#a9a08c' : '#b3ab9a'), m = C(ruin ? '#7d7563' : '#857d6d'), l = C(ruin ? '#c7bfaa' : '#d3ccbc'), d = C('#6a6355'), moss = C('#6d8f4a'), rim = C('#e6e0d2');
    const isW = (dx, dy) => { const n = at(dx, dy); return n === GT.WALL || n === -1; };
    const face = !isW(0, 1), top = !isW(0, -1);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const X = ox + x, Y = oy + y;
      let c;
      if (face && y >= 9) {
        const off = ((Y >> 2) & 1) * 4;
        c = ((X + off) & 7) === 0 || (Y & 3) === 0 ? m : a;
        if (y >= 14) c = d;
      } else {
        c = px.hash(X, Y, 51) < 0.08 ? m : l;
        if (top && y < 2) c = rim;
      }
      if (ruin && px.hash(X, Y, 52) < 0.06) c = moss;
      B.set(X, Y, c);
    }
    if (!isW(-1, 0)) B.rect(ox, oy, 1, T, m);
    if (!isW(1, 0)) B.rect(ox + 15, oy, 1, T, m);
  }

  function hedge(B, ox, oy, at, bio, P) {
    base(B, ox, oy, bio, P);
    const a = C('#2f7d4a'), b = C('#1f5c36'), l = C('#4c9c63'), d = C('#164428');
    const isH = (dx, dy) => { const n = at(dx, dy); return n === GT.HEDGE || n === -1; };
    const U = isH(0, -1), D = isH(0, 1), L = isH(-1, 0), R = isH(1, 0);
    const x0 = L ? 0 : 1, x1 = R ? 15 : 14, y0 = U ? 0 : 1, y1 = D ? 15 : 14;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if ((!U && !L && x === x0 && y === y0) || (!U && !R && x === x1 && y === y0) || (!D && !L && x === x0 && y === y1) || (!D && !R && x === x1 && y === y1)) continue;
      const X = ox + x, Y = oy + y, n = px.noise(X * 0.5, Y * 0.5, 62);
      let c = n > 0.6 ? l : n < 0.3 ? b : a;
      if (!D && y >= y1 - 3) c = y >= y1 - 1 ? d : b;
      if (!U && y === y0) c = l;
      B.set(X, Y, c);
    }
  }

  /* ------------------------------------------------------------ objetos do cenário */
  const OBJ = (px.OBJ = {});
  const ocache = new Map();
  function def(type, w, h, draw, opt) { OBJ[type] = Object.assign({ w, h, draw, vars: 1 }, opt || {}); }
  px.objBuf = function (type, v, bio) {
    const d = OBJ[type], vv = (v | 0) % d.vars, key = type + '|' + vv + '|' + bio;
    let b = ocache.get(key);
    if (!b) { b = new Buf(d.w * T, d.h * T); const oc = d.draw(b, vv, bio); if (oc) b.outline(C(oc)); ocache.set(key, b); }
    return b;
  };
  px.drawObj = function (B, o, bio) {
    const d = OBJ[o.type], ox = o.x * T, oy = o.y * T;
    if (d.shadow) { const s = d.shadow; ell(ox + s[0], oy + s[1], s[2], s[3], (x, y) => B.shade(x, y, 0.72)); }
    B.blit(px.objBuf(o.type, o.v, bio), ox, oy);
  };

  const TP = {
    def:    { a: '#3e8e3a', b: '#2c6c2e', c: '#62b24f', o: '#173a1d', t: '#6b4a2b' },
    longoagora: { a: '#2f7d35', b: '#215f2a', c: '#4b9e44', o: '#10301a', t: '#5e3f25' },
    mit: { a: '#5fa83a', b: '#47892d', c: '#86c95a', o: '#1f3d14', t: '#6b4a2b' },
    sakura: { a: '#f2a7c3', b: '#d27fa3', c: '#ffd3e3', o: '#6a2d48', t: '#5e3f25' },
    academia: { a: '#7d9468', b: '#5e7250', c: '#a4b78c', o: '#25301f', t: '#6e5b46' }, // oliveiras
    berkeley: { a: '#4f7a3a', b: '#3a5e2c', c: '#6e9a52', o: '#18280f', t: '#5e4630' }  // carvalhos
  };
  function clump(b, cx, cy, rx, ry, P, s) {
    const A = C(P.a), Bd = C(P.b), L = C(P.c);
    ell(cx, cy, rx, ry, (x, y, nx, ny) => {
      const l = -(nx * 0.75 + ny * 0.85), h = px.hash(x + s * 31, y + s * 17, 77);
      let c = A;
      if (l > 0.48 - h * 0.3) c = L; else if (l < -0.28 + h * 0.25) c = Bd;
      if (h > 0.94) c = L; else if (h < 0.05) c = Bd;
      b.set(x, y, c);
    });
  }

  def('tree', 1, 1, (b, v, bio) => {
    const P = bio === 'jardins' ? (v % 2 ? TP.sakura : TP.def) : TP[bio] || TP.def, t = C(P.t);
    b.rect(7, 11, 2, 4, t); b.set(6, 14, t); b.set(9, 14, t);
    clump(b, 8, 7.2, 6.6, 6.3, P, v);
    return P.o;
  }, { vars: 4, shadow: [8, 14, 6, 2.2] });

  def('bigtree', 2, 2, (b, v, bio) => {
    const P = TP[bio] || TP.def, t = C(P.t), td = C(px.dk(P.t, 0.3));
    b.rect(14, 23, 4, 8, t); b.rect(16, 23, 2, 8, td); b.rect(12, 29, 2, 2, t); b.rect(18, 29, 2, 2, td);
    clump(b, 16, 14, 13, 10.5, P, v);
    clump(b, 9, 12, 6, 5.5, P, v + 1); clump(b, 22, 10, 6.5, 5.5, P, v + 2);
    clump(b, 16, 19, 8.5, 5, P, v + 3); clump(b, 15, 7, 6, 4.5, P, v + 4);
    return P.o;
  }, { vars: 3, shadow: [16, 29, 12, 3] });

  def('pine', 1, 1, (b, v, bio) => {
    const snow = bio === 'helsinki';
    const A = C('#2f6e4a'), Bd = C('#1f5238'), L = C('#4a8f63'), S = C('#f4f8fc'), S2 = C('#cddbeb');
    b.rect(7, 13, 2, 2, C('#5a3d26'));
    [[1, 5, 1, 4], [4, 9, 2, 6], [7, 13, 3, 7]].forEach(([y0, y1, h0, h1]) => {
      for (let y = y0; y <= y1; y++) {
        const hw = Math.round(h0 + (h1 - h0) * ((y - y0) / (y1 - y0)));
        for (let x = 8 - hw; x < 8 + hw; x++) {
          let c = x >= 8 ? Bd : A;
          if (x === 8 - hw) c = L;
          if (snow && (y === y0 || (y === y0 + 1 && px.hash(x, y, v) > 0.45) || (y === y1 && px.hash(x, y, v + 9) > 0.7))) c = x >= 8 ? S2 : S;
          b.set(x, y, c);
        }
      }
    });
    return '#0f2a1c';
  }, { vars: 3, shadow: [8, 14, 6, 2] });

  def('deadtree', 1, 1, (b, v) => {
    const A = C('#6d6058'), Bd = C('#4d433d'), L = C('#8a7d74');
    b.rect(7, 6, 2, 9, A); b.rect(8, 6, 1, 9, Bd); b.rect(6, 14, 4, 1, A);
    line(b, 7, 10, 3, 6, A); line(b, 8, 9, 12, 5, Bd); line(b, 7, 6, 5, 2, A); line(b, 8, 6, 10, 2, Bd);
    line(b, 4, 7, 2, 7, A); line(b, 12, 5, 13, 7, Bd); b.set(7, 8, L); b.set(7, 12, L);
    if (v % 2) line(b, 3, 6, 2, 4, A);
    return '#211b18';
  }, { vars: 2, shadow: [8, 14, 5, 1.8] });

  def('bush', 1, 1, (b, v, bio) => {
    const P = bio === 'homebrew' ? { a: '#4f5f4a', b: '#3a4737', c: '#687a62', o: '#1b2219' }
      : bio === 'helsinki' ? { a: '#3f6e55', b: '#2c5240', c: '#5a8a70', o: '#152a20' }
        : { a: '#3f8f3a', b: '#2b6b2c', c: '#64b553', o: '#183319' };
    clump(b, 8, 9.5, 6.4, 5.2, P, v + 5);
    if (v % 3 === 0 && bio !== 'homebrew') { const r = C('#d84a4a'); b.set(5, 8, r); b.set(10, 10, r); b.set(8, 7, r); }
    return P.o;
  }, { vars: 3, shadow: [8, 14, 6, 1.8] });

  const RP = {
    def: { a: '#8f8a84', b: '#6a6560', c: '#b3aea7' },
    helsinki: { a: '#7f8b99', b: '#5f6a78', c: '#a3aebb' }, berkeley: { a: '#a08060', b: '#7c624a', c: '#bea07c' },
    santuario: { a: '#5f7088', b: '#495a72', c: '#8193ab' }
  };
  def('rock', 1, 1, (b, v, bio) => {
    const R = RP[bio] || RP.def, A = C(R.a), Bd = C(R.b), L = C(R.c);
    const rx = v === 1 ? 5.2 : 6.4, ry = v === 1 ? 4.2 : 5.2;
    ell(8, 15 - ry - 0.5, rx, ry, (x, y, nx, ny) => { const l = -(nx * 0.7 + ny * 0.9); b.set(x, y, l > 0.45 ? L : l < -0.3 ? Bd : A); });
    b.set(8, 10, Bd); b.set(9, 11, Bd);
    if (bio === 'helsinki') {
      for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) if (b.get(x, y)) { b.set(x, y, C('#f4f8fc')); if (px.hash(x, y, v) > 0.5) b.set(x, y + 1, C('#dbe6f2')); break; }
    }
    return px.dk(R.b, 0.45);
  }, { vars: 3, shadow: [8, 14.5, 6, 1.6] });

  def('palm', 1, 1, (b, v) => {
    const T1 = C('#9a6a3e'), T2 = C('#6e4a2a');
    for (let y = 5; y <= 14; y++) { const x = 8 + Math.round(Math.sin((y - 5) * 0.32) * 1.5) * (v ? -1 : 1); b.set(x, y, y % 2 ? T1 : T2); b.set(x + 1, y, T2); }
    const G1 = C('#4f9a45'), G2 = C('#2f6e33'), G3 = C('#6fbb5a');
    [[-6, 0], [-5, -3], [-1, -4], [3, -4], [6, -1], [-4, 3], [5, 3]].forEach(([dx, dy], i) => {
      line(b, 8, 5, 8 + dx, 5 + dy, i % 2 ? G1 : G2); line(b, 8, 4, 8 + dx, 4 + dy, i % 3 ? G2 : G3);
    });
    b.set(8, 5, C('#7a4a2a')); b.set(9, 6, C('#7a4a2a'));
    return '#1e3a1c';
  }, { vars: 2, shadow: [8, 14.5, 5, 1.6] });

  def('tomb', 1, 1, (b, v) => {
    const A = C('#a3a8ad'), Bd = C('#737a80'), L = C('#c9ced2'), M = C('#5f7a4f');
    if (v === 1) { b.rect(7, 2, 2, 12, A); b.rect(4, 5, 8, 2, A); b.rect(8, 2, 1, 12, Bd); b.rect(4, 6, 8, 1, Bd); b.set(7, 2, L); }
    else if (v === 2) { b.rect(2, 8, 12, 6, A); b.rect(2, 8, 12, 1, L); b.rect(13, 8, 1, 6, Bd); b.rect(4, 10, 8, 1, Bd); }
    else { b.rect(4, 5, 8, 9, A); b.rect(5, 4, 6, 1, A); b.rect(6, 3, 4, 1, A); b.rect(4, 5, 1, 9, L); b.rect(11, 5, 1, 9, Bd); b.rect(6, 7, 4, 1, Bd); b.rect(6, 9, 4, 1, Bd); b.rect(6, 11, 3, 1, Bd); }
    b.rect(3, 14, 10, 1, Bd); b.set(4, 13, M); b.set(11, 13, M);
    return '#2c3033';
  }, { vars: 3, shadow: [8, 14.5, 6, 1.4] });

  def('lantern', 1, 1, (b) => {
    const S = C('#9aa1a6'), D = C('#6f777d'), L = C('#c4cacd'), Y = C('#ffd86b'), Y2 = C('#fff3c4');
    b.rect(5, 13, 6, 2, D); b.rect(7, 9, 2, 4, S); b.rect(5, 6, 6, 3, S); b.rect(6, 7, 4, 1, Y); b.set(7, 7, Y2);
    b.rect(3, 4, 10, 2, D); b.rect(4, 4, 8, 1, L); b.rect(7, 2, 2, 2, S);
    return '#2c3236';
  }, { glow: [8, 7, 20, '255,214,120'], shadow: [8, 14.5, 5, 1.4] });

  def('bollard', 1, 1, (b) => {
    b.rect(6, 7, 4, 7, C('#3a3a40')); b.rect(5, 6, 6, 2, C('#5a5a62')); b.rect(6, 8, 1, 6, C('#55555c'));
    return '#141418';
  });

  const BOOKS = ['#b8453a', '#3a62b8', '#3f8f4f', '#d9a441', '#7a4fa0', '#2a9c9c', '#c9663a', '#eae0c8'];
  def('shelf', 1, 1, (b, v) => {
    const W1 = C('#6b4426'), W2 = C('#3e2513'), W3 = C('#8a5a33');
    b.rect(1, 1, 14, 14, W1); b.rect(1, 1, 14, 1, W3);
    [[2, 2], [2, 8]].forEach(([x0, y0], k) => {
      b.rect(x0, y0, 12, 5, W2);
      let x = x0;
      while (x < x0 + 12) {
        const h = px.hash(x, y0, v * 7 + k), w = h < 0.3 ? 2 : 1, ht = 3 + ((h * 3) | 0);
        if (x + w > x0 + 12) break;
        b.rect(x, y0 + 5 - ht, w, ht, C(BOOKS[((h * 97) | 0) % BOOKS.length]));
        x += w + (h > 0.85 ? 1 : 0);
      }
    });
    b.rect(1, 7, 14, 1, W3); b.rect(1, 13, 14, 1, W3); b.rect(1, 14, 14, 1, W2);
    return '#24150a';
  }, { vars: 8 });

  def('table', 2, 1, (b) => {
    const A = C('#8a5a33'), Bd = C('#5e3a1e'), L = C('#a8744a');
    b.rect(2, 5, 28, 6, A); b.rect(2, 5, 28, 1, L); b.rect(2, 10, 28, 1, Bd); b.rect(3, 11, 2, 4, Bd); b.rect(27, 11, 2, 4, Bd);
    b.rect(12, 6, 8, 3, C('#f2ead8')); b.rect(15, 6, 1, 3, C('#c9bfa6'));
    b.rect(24, 3, 2, 3, C('#efe6cf')); b.set(24, 2, C('#ffd86b'));
    return '#2a160a';
  }, { glow: [24, 2, 14, '255,210,120'] });

  const ROOF = ['#b8453a', '#3a62b8', '#3f8f4f', '#7a4fa0'];
  def('house', 4, 3, (b, v) => {
    const R = ROOF[v], RA = C(R), RB = C(px.dk(R, 0.3)), RL = C(px.lt(R, 0.22));
    const WA = C('#efe3c6'), WB = C('#cdbd98'), TB = C('#6b4a2b'), D = C('#5a3a20'), D2 = C('#7a4f2b'), G = C('#8fd3ff'), G2 = C('#d4f0ff');
    b.rect(3, 26, 58, 21, WA); b.rect(3, 26, 58, 2, WB);
    b.rect(3, 26, 2, 21, TB); b.rect(59, 26, 2, 21, TB); b.rect(3, 36, 58, 1, TB); b.rect(3, 46, 58, 1, TB);
    b.rect(27, 32, 10, 15, D); b.rect(28, 33, 8, 14, D2); b.set(34, 40, C('#e8c547'));
    [9, 45].forEach((wx) => { b.rect(wx, 30, 10, 8, TB); b.rect(wx + 1, 31, 8, 6, G); b.rect(wx + 1, 31, 8, 2, G2); b.rect(wx + 4, 31, 1, 6, TB); b.rect(wx + 1, 34, 8, 1, TB); });
    for (let y = 1; y < 27; y++) {
      const ins = Math.max(0, 9 - y);
      for (let x = 1 + ins; x < 63 - ins; x++) {
        let c = RA;
        if (y % 5 === 4) c = RB; else if ((x + ((y / 5) | 0) * 4) % 8 === 0) c = RB;
        if (y < 3) c = RL;
        b.set(x, y, c);
      }
    }
    b.rect(1, 26, 62, 1, RB);
    b.rect(46, 1, 6, 6, C('#8a5a3a')); b.rect(46, 1, 6, 1, C('#a8744a'));
    return '#2a1a10';
  }, { vars: 4 });

  def('castle', 12, 6, (b) => {
    const S = C('#bdb6a6'), SD = C('#8f8878'), SL = C('#dcd5c6'), DK = C('#2e2925'), R = C('#b8453a');
    const brick = (x0, y0, w, h) => {
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
        const ry = (y - y0) % 8, row = ((y - y0) >> 3) & 1;
        let c = S;
        if (ry === 7) c = SD; else if ((x - x0 + row * 8) % 16 === 15) c = SD; else if (ry === 0) c = SL;
        b.set(x, y, c);
      }
    };
    const crenel = (x0, y0, w) => { for (let x = x0; x + 8 <= x0 + w; x += 12) { b.rect(x, y0, 8, 6, S); b.rect(x, y0, 8, 1, SL); b.rect(x + 7, y0, 1, 6, SD); } };
    brick(8, 42, 176, 54); crenel(8, 36, 176);
    brick(1, 16, 32, 80); crenel(1, 10, 32);
    brick(159, 16, 32, 80); crenel(159, 10, 32);
    brick(66, 18, 60, 78); crenel(66, 12, 60);
    b.rect(84, 64, 24, 32, DK); b.rect(86, 60, 20, 4, DK); b.rect(90, 58, 12, 2, DK);
    for (let x = 86; x < 106; x += 4) b.rect(x, 62, 1, 34, SD);
    for (let y = 66; y < 96; y += 6) b.rect(84, y, 24, 1, SD);
    [[12, 30], [22, 30], [168, 30], [178, 30], [86, 30], [104, 30], [44, 60], [146, 60]].forEach(([x, y]) => { b.rect(x, y, 3, 8, DK); b.set(x, y, SD); });
    const flag = (x, y) => {
      b.rect(x, y, 1, 13, C('#4a3a2a')); b.rect(x + 1, y + 1, 13, 7, R); b.rect(x + 1, y + 7, 13, 1, C('#8a2f27'));
      const W = C('#fff3e0');
      [[4, 2], [3, 3], [2, 4], [3, 5], [4, 6], [7, 2], [7, 3], [6, 4], [6, 5], [5, 6], [9, 2], [10, 3], [11, 4], [10, 5], [9, 6]].forEach(([dx, dy]) => b.set(x + 1 + dx, y + dy, W));
    };
    flag(16, 0); flag(174, 0); flag(95, 1);
    return '#2b2622';
  });

  /* ---------------- marcos próprios de Rumo ao Domingo ---------------- */
  // torre do relógio do Mosteiro: o relógio que, para Himanen, saiu do mosteiro para o mundo
  def('clocktower', 3, 5, (b) => {
    const S = C('#a9a396'), SD = C('#7f7a6e'), SL = C('#cfc9bb'), R1 = C('#4a4f5c'), R2 = C('#6a7080'), R3 = C('#353943'), DK = C('#1e1b18');
    const F = C('#f1ead6'), FR = C('#2e2925'), BR = C('#c9a15a'), BR2 = C('#8f6f34');
    for (let y = 22; y < 80; y++) for (let x = 8; x < 40; x++) {
      const ry = (y - 22) % 6, row = ((y - 22) / 6 | 0) & 1;
      let c = S;
      if (ry === 5) c = SD; else if ((x + row * 6) % 12 === 11) c = SD; else if (ry === 0) c = SL;
      if (x < 10) c = SL; if (x > 37) c = SD;
      b.set(x, y, c);
    }
    for (let y = 0; y < 23; y++) { const half = Math.round((y / 22) * 21); for (let x = 24 - half; x < 24 + half; x++) b.set(x, y, x < 24 ? (y % 4 === 0 ? R3 : R2) : (y % 4 === 0 ? R3 : R1)); }
    b.rect(5, 21, 38, 2, SD);
    b.rect(23, 0, 2, 2, BR);
    ell(24, 36, 9.5, 9.5, (x, y, nx, ny) => b.set(x, y, nx * nx + ny * ny > 0.72 ? FR : F));
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; b.set(Math.round(24 + Math.sin(a) * 6.5), Math.round(36 - Math.cos(a) * 6.5), FR); }
    line(b, 24, 36, 24, 30, FR);                  // ponteiro dos minutos no 12
    line(b, 24, 36, 27, 39, C('#b5332a'));        // ponteiro das horas no 5: fim da tarde de sexta
    b.set(24, 36, BR2);
    b.rect(18, 50, 12, 13, DK); b.rect(19, 49, 10, 1, DK); b.rect(21, 48, 6, 1, DK);
    ell(24, 57, 4, 4.5, (x, y, nx, ny) => { if (ny > -0.2) b.set(x, y, ny < 0.2 ? BR : BR2); else b.set(x, y, BR); });
    b.rect(19, 68, 10, 12, DK); b.rect(20, 67, 8, 1, DK); b.rect(21, 66, 6, 1, DK); b.set(26, 74, BR);
    return '#1c1a17';
  }, { shadow: [24, 79, 18, 3] });

  // PDP-1 do MIT: gabinete com painel de luzes e a tela redonda onde rodava Spacewar!
  def('pdp1', 2, 2, (b) => {
    const G1 = C('#9aa7b4'), G2 = C('#6f7b88'), GL = C('#c6d0da'), PN = C('#2b3340'), Y = C('#ffd86b'), RD = C('#ff6b5a'), SC = C('#0b1a10'), PH = C('#7dff9a');
    b.rect(1, 3, 17, 29, G1); b.rect(1, 3, 17, 1, GL); b.rect(17, 3, 1, 29, G2);
    b.rect(3, 7, 13, 10, PN);
    for (let y = 8; y < 16; y += 2) for (let x = 4; x < 15; x += 2) b.set(x, y, px.hash(x, y, 61) > 0.5 ? Y : px.hash(x, y, 62) > 0.7 ? RD : C('#4a5566'));
    for (let x = 4; x < 15; x += 2) b.rect(x, 20, 1, 3, C('#e9edf2'));
    b.rect(3, 25, 13, 1, G2);
    b.rect(20, 10, 11, 22, G2); b.rect(20, 10, 11, 1, GL);
    ell(25.5, 16, 5, 5, (x, y, nx, ny) => b.set(x, y, nx * nx + ny * ny > 0.75 ? C('#20262e') : SC));
    b.set(24, 15, PH); b.set(25, 15, PH); b.set(26, 16, PH); b.set(27, 17, C('#3fbf5f')); b.set(23, 18, C('#3fbf5f'));
    return '#161b22';
  }, { glow: [25, 16, 20, '125,255,154'], shadow: [16, 31, 15, 2] });

  // antena da rádio livre: treliça com luz vermelha no topo
  def('antenna', 1, 3, (b) => {
    const M = C('#9aa2aa'), MD = C('#6c747c'), RD = C('#ff4a3a');
    line(b, 2, 47, 7, 3, MD); line(b, 13, 47, 8, 3, M);
    for (let y = 44, k = 0; y > 6; y -= 5, k++) {
      const half = Math.round(((y - 3) / 44) * 5.5);
      if (k % 2) line(b, 8 - half, y, 7 + half, y - 5, M); else line(b, 7 + half, y, 8 - half, y - 5, MD);
      b.rect(8 - half, y, half * 2, 1, MD);
    }
    b.rect(7, 0, 2, 3, RD); b.set(7, 0, C('#ffd0c8'));
    return '#202428';
  }, { glow: [8, 1, 14, '255,80,60'], shadow: [8, 47, 6, 1.4] });

  // relógio do Longo Agora: pedestal de pedra, mostrador de bronze com mapa do céu
  def('longclock', 2, 3, (b) => {
    const S = C('#8d8a80'), SD = C('#66635b'), SL = C('#b2afa4'), BZ = C('#c9a15a'), BZ2 = C('#8f6f34'), BZL = C('#ead08f'), SKY = C('#16224a'), ST = C('#e8eeff');
    b.rect(2, 36, 28, 12, S); b.rect(2, 36, 28, 1, SL); b.rect(29, 36, 1, 12, SD); b.rect(2, 47, 28, 1, SD);
    b.rect(8, 8, 16, 28, BZ2); b.rect(8, 8, 2, 28, BZ); b.rect(23, 8, 1, 28, C('#6e5326'));
    ell(16, 18, 10, 10, (x, y, nx, ny) => { const d = nx * nx + ny * ny; b.set(x, y, d > 0.8 ? BZ : d > 0.62 ? BZL : d > 0.5 ? BZ2 : SKY); });
    [[13, 14], [18, 13], [20, 19], [12, 21], [16, 17], [15, 22], [19, 16]].forEach(([x, y]) => b.set(x, y, ST));
    line(b, 16, 18, 16, 11, BZL);
    b.rect(15, 1, 2, 7, BZ2); ell(16, 3, 2.5, 2.5, (x, y) => b.set(x, y, BZL));
    for (let y = 29; y < 35; y++) b.set(16, y, BZL);
    ell(16, 33, 2, 2, (x, y) => b.set(x, y, BZ));
    return '#1e1a12';
  }, { glow: [16, 18, 18, '255,210,120'], shadow: [16, 47, 15, 2] });

  /* ---------------- lugares do livro ---------------- */
  // Universidade de Helsinki: prédio neoclássico com pórtico, telhado com neve e janelas acesas
  def('univ', 7, 4, (b) => {
    const W = C('#e6d39a'), WS = C('#c9b57a'), WL = C('#f3e6bb'), CO = C('#f4f1e8'), CS = C('#cfc9b8'), PL = C('#9aa0a6'), PL2 = C('#7c8288');
    const RF = C('#5f6b70'), SN = C('#f4f8fc'), SN2 = C('#d6e2ee'), GL = C('#2b3a55'), GL2 = C('#4c6a94'), LT = C('#ffd86b'), DR = C('#4a3424');
    b.rect(2, 22, 108, 36, W); b.rect(2, 22, 108, 1, WL); b.rect(2, 22, 2, 36, WL); b.rect(108, 22, 2, 36, WS);
    b.rect(2, 38, 108, 1, WS);
    // telhado das alas, coberto de neve
    for (let y = 13; y < 22; y++) { const ins = 21 - y; b.rect(2 + ins, y, 108 - ins * 2, 1, y < 17 ? SN : y < 19 ? SN2 : RF); }
    // janelas das alas, duas fileiras; algumas acesas (gente estudando à noite)
    for (const wy of [26, 42]) for (let wx = 7; wx < 106; wx += 9) {
      if (wx > 32 && wx < 78) continue;
      const lit = px.hash(wx, wy, 7) > 0.62;
      b.rect(wx, wy, 5, 9, GL); b.rect(wx, wy, 5, 2, lit ? LT : GL2); if (lit) b.rect(wx, wy + 2, 5, 7, C('#e8b84a'));
      b.rect(wx - 1, wy + 9, 7, 1, WL);
    }
    // pórtico central: frontão, entablamento e seis colunas
    for (let y = 3; y < 17; y++) { const half = Math.round(((y - 3) / 13) * 22); b.rect(56 - half, y, half * 2, 1, y === 3 ? SN : CO); }
    for (let y = 5; y < 16; y++) { const half = Math.max(0, Math.round(((y - 5) / 10) * 16)); for (let x = 56 - half; x < 56 + half; x++) if (y > 7) b.set(x, y, CS); }
    b.rect(33, 16, 46, 2, SN); b.rect(33, 18, 46, 5, CO); b.rect(33, 22, 46, 1, CS);
    b.rect(34, 23, 44, 33, WS);
    for (let k = 0; k < 6; k++) { const x = 36 + k * 8; b.rect(x, 23, 4, 33, CO); b.rect(x + 3, 23, 1, 33, CS); b.rect(x - 1, 23, 6, 2, CO); b.rect(x - 1, 54, 6, 2, CS); }
    b.rect(52, 40, 8, 16, DR); b.rect(53, 41, 6, 15, C('#5e4430')); b.set(57, 48, LT);
    // escadaria e embasamento
    b.rect(2, 56, 108, 2, PL); b.rect(30, 58, 52, 3, PL); b.rect(26, 61, 60, 3, PL2); b.rect(30, 58, 52, 1, C('#c3c8cc'));
    return '#26221a';
  }, { glow: [56, 48, 22, '255,214,130'], shadow: [56, 63, 52, 3] });

  // Grande Cúpula do MIT: colunata neoclássica e cúpula cinzenta
  def('dome', 6, 5, (b) => {
    const L = C('#d8d2c2'), LS = C('#b4ad9b'), LL = C('#ece7da'), DM = C('#b9bdc0'), DM2 = C('#9a9fa4'), DM3 = C('#dfe3e6'), DK = C('#2e3138');
    // cúpula e lanterna
    ell(48, 30, 25, 22, (x, y, nx, ny) => { if (y > 30) return; const l = -(nx * 0.8 + ny * 0.4); b.set(x, y, l > 0.5 ? DM3 : l < -0.2 ? DM2 : DM); });
    for (let k = -3; k <= 3; k++) line(b, 48 + k * 6, 30, 48 + k * 2, 10, DM2);
    b.rect(44, 3, 8, 7, L); b.rect(44, 3, 8, 1, LL); b.rect(45, 5, 2, 4, DK); b.rect(49, 5, 2, 4, DK); b.rect(47, 0, 2, 3, DM2);
    // tambor
    b.rect(20, 28, 56, 10, L); b.rect(20, 28, 56, 1, LL); b.rect(20, 37, 56, 1, LS);
    for (let x = 24; x < 74; x += 6) b.rect(x, 31, 3, 4, DK);
    // corpo, entablamento e colunata
    b.rect(2, 38, 92, 38, L); b.rect(2, 38, 2, 38, LL); b.rect(92, 38, 2, 38, LS);
    b.rect(10, 38, 76, 7, LL); b.rect(10, 44, 76, 1, LS);
    for (let x = 16; x < 80; x += 4) if (px.hash(x, 41, 3) > 0.35) b.rect(x, 41, 2, 1, DK); // inscrição no friso
    b.rect(12, 45, 72, 29, C('#6d6a62'));
    for (let k = 0; k < 10; k++) { const x = 13 + k * 7.2 | 0; b.rect(x, 45, 4, 29, LL); b.rect(x + 3, 45, 1, 29, LS); }
    [[4, 48], [4, 60], [86, 48], [86, 60]].forEach(([x, y]) => { b.rect(x, y, 5, 8, DK); b.rect(x, y, 5, 1, C('#4c6a94')); });
    b.rect(6, 74, 84, 2, LS); b.rect(10, 76, 76, 3, C('#a8a296')); b.rect(10, 76, 76, 1, LL);
    return '#2a2722';
  }, { shadow: [48, 79, 44, 3] });

  // maquete do clube de ferromodelismo do MIT: locomotiva e vagão nos trilhos
  def('train', 2, 1, (b) => {
    const R = C('#8f9aa6'), TI = C('#6b4a2b'), K = C('#24262c'), KL = C('#4a4e58'), RD = C('#b8453a'), GR = C('#3f8f4f'), GRL = C('#62b36f'), Y = C('#ffd86b');
    for (let x = 0; x < 32; x += 4) b.rect(x + 1, 12, 2, 3, TI);
    b.rect(0, 12, 32, 1, R); b.rect(0, 14, 32, 1, R);
    b.rect(2, 6, 9, 5, K); b.rect(2, 6, 9, 1, KL); b.rect(9, 3, 5, 8, RD); b.rect(10, 4, 3, 2, Y); b.rect(4, 3, 2, 3, K); b.rect(1, 9, 1, 2, KL);
    [[4, 11], [8, 11], [12, 11]].forEach(([x, y]) => { b.rect(x - 1, y, 3, 2, KL); b.set(x, y, K); });
    b.rect(17, 5, 13, 6, GR); b.rect(17, 5, 13, 1, GRL); b.rect(19, 7, 3, 2, C('#cfe8ff')); b.rect(24, 7, 3, 2, C('#cfe8ff'));
    [[19, 11], [27, 11]].forEach(([x, y]) => { b.rect(x - 1, y, 3, 2, KL); b.set(x, y, K); });
    b.rect(15, 9, 2, 1, KL);
    return '#15161a';
  }, { shadow: [16, 15, 15, 1.2] });

  // escritório do Vale do Silício, anos 1990: concreto claro e faixas de vidro
  def('office', 5, 3, (b, v) => {
    const CN = C('#d9d6cf'), CS = C('#b3afa6'), CL = C('#efede8'), G1 = C(v ? '#a8865a' : '#5f9bbf'), G2 = C(v ? '#7f6440' : '#3f7aa0'), GL = C(v ? '#e7cf9f' : '#bfe3f5'), DK = C('#2b2f36');
    b.rect(2, 10, 76, 36, CN); b.rect(2, 10, 76, 2, CL); b.rect(76, 10, 2, 36, CS);
    for (const y of [15, 29]) {
      b.rect(5, y, 70, 10, G2); b.rect(5, y, 70, 3, G1);
      for (let x = 6; x < 74; x += 10) { b.rect(x + 2, y + 1, 2, 2, GL); b.rect(x, y, 1, 10, CS); }
    }
    b.rect(10, 4, 14, 6, CS); b.rect(10, 4, 14, 1, CL); b.rect(13, 6, 8, 2, DK); // casa de máquinas
    b.rect(52, 6, 6, 4, CS);
    b.rect(34, 34, 12, 12, DK); b.rect(35, 35, 10, 11, G2); b.rect(39, 35, 1, 11, DK);
    b.rect(30, 32, 20, 2, CL);
    b.rect(2, 45, 76, 2, CS);
    return '#22252a';
  }, { vars: 2, shadow: [40, 47, 38, 2.5] });

  // estúdio da rádio: prédio de concreto com a luz vermelha de "no ar" e uma antena parabólica
  def('studio', 4, 3, (b) => {
    const CN = C('#9a9a94'), CS = C('#7b7b75'), CL = C('#b9b9b2'), GL = C('#2b3a55'), GL2 = C('#4c6a94'), RD = C('#ff4a3a'), DK = C('#22252a'), LT = C('#ffd86b');
    b.rect(2, 14, 60, 32, CN); b.rect(2, 14, 60, 2, CL); b.rect(60, 14, 2, 32, CS);
    for (let y = 18; y < 46; y += 7) b.rect(2, y, 58, 1, CS);
    b.rect(6, 20, 26, 9, GL); b.rect(6, 20, 26, 2, GL2); b.rect(9, 23, 6, 5, LT); b.rect(20, 23, 3, 5, C('#e8b84a'));
    b.rect(38, 20, 18, 9, GL); b.rect(38, 20, 18, 2, GL2);
    b.rect(40, 33, 10, 13, DK); b.rect(41, 34, 8, 12, C('#3a3f48'));
    b.rect(39, 30, 12, 3, C('#3a0f0c')); b.rect(40, 31, 10, 1, RD); // luz "no ar"
    ell(16, 8, 9, 5, (x, y, nx, ny) => { if (ny < 0.3) b.set(x, y, ny < -0.4 ? CL : CN); });
    line(b, 16, 9, 20, 4, CS); b.rect(15, 10, 3, 4, CS);
    return '#1c1d20';
  }, { glow: [45, 31, 18, '255,80,60'], shadow: [32, 46, 30, 2.5] });

  // bloco de apartamentos de Belgrado: painéis de concreto, varandas e janelas
  def('block', 3, 4, (b, v) => {
    const CN = C(v ? '#c4bba8' : '#b9b4a8'), CS = C(v ? '#a29a88' : '#98938a'), CL = C(v ? '#dcd4c2' : '#d2cdc2'), GL = C('#2f3d52'), LT = C('#ffd86b'), BAL = C('#7d786f');
    b.rect(2, 4, 44, 58, CN); b.rect(2, 4, 44, 2, CL); b.rect(44, 4, 2, 58, CS);
    for (let y = 10; y < 58; y += 8) {
      b.rect(2, y + 7, 44, 1, CS);
      for (let x = 5; x < 42; x += 9) {
        const lit = px.hash(x + v * 13, y, 11) > 0.66;
        b.rect(x, y, 6, 5, lit ? LT : GL); if (!lit) b.rect(x, y, 6, 1, C('#4c6a94'));
        if ((x / 9 | 0) % 2 === 0) b.rect(x - 1, y + 5, 8, 2, BAL);
      }
    }
    b.rect(19, 54, 10, 8, C('#3a3f48')); b.rect(18, 52, 12, 2, CL);
    b.rect(30, 1, 6, 3, CS); b.rect(8, 2, 4, 2, CS);
    return '#25231f';
  }, { vars: 2, shadow: [24, 62, 22, 2.5] });

  // Campanile de Berkeley (Sather Tower): torre de granito com relógio e campanário
  def('campanile', 2, 6, (b) => {
    const G = C('#e3dfd3'), GS = C('#bdb8aa'), GL = C('#f4f1ea'), DK = C('#2a2c33'), SP = C('#9aa39a'), SP2 = C('#7a837b'), F = C('#f8f5ea'), FR = C('#3a3630'), BZ = C('#c9a15a');
    for (let y = 2; y < 21; y++) { const half = Math.round(((y - 2) / 18) * 10); b.rect(16 - half, y, half * 2, 1, (y & 3) === 0 ? SP2 : SP); }
    b.rect(15, 0, 2, 3, BZ);
    b.rect(5, 20, 22, 2, GL); b.rect(6, 22, 20, 16, G); b.rect(6, 22, 1, 16, GL); b.rect(25, 22, 1, 16, GS);
    [8, 14, 20].forEach((x) => { b.rect(x, 24, 4, 11, DK); b.rect(x + 1, 23, 2, 1, DK); });
    b.rect(14, 30, 4, 4, BZ); // o sino
    b.rect(5, 38, 22, 2, GL);
    b.rect(7, 40, 18, 50, G); b.rect(7, 40, 2, 50, GL); b.rect(23, 40, 2, 50, GS);
    ell(16, 46, 5, 5, (x, y, nx, ny) => b.set(x, y, nx * nx + ny * ny > 0.7 ? FR : F));
    line(b, 16, 46, 16, 43, FR); line(b, 16, 46, 18, 47, FR);
    for (let y = 56; y < 86; y += 6) { b.rect(11, y, 2, 3, DK); b.rect(19, y, 2, 3, DK); }
    b.rect(4, 88, 24, 7, GS); b.rect(4, 88, 24, 1, GL); b.rect(13, 89, 6, 6, DK);
    return '#26241f';
  }, { shadow: [16, 95, 14, 2] });

  // garagem do Homebrew, 1975: porta aberta, bancada e um computador de chaves e luzinhas
  def('garage', 3, 3, (b) => {
    const WD = C('#cdb58a'), WDS = C('#a8915f'), WDL = C('#e2cfa6'), RF = C('#6b4a3a'), RF2 = C('#4f3428'), RFL = C('#8a6450'), IN = C('#1d1712'), BEN = C('#7a5230');
    const AL = C('#4f5a6b'), ALL = C('#7c889a'), RD = C('#ff4a3a'), Y = C('#ffd86b');
    for (let y = 20; y < 46; y++) b.rect(3, y, 42, 1, (y & 3) === 0 ? WDS : WD);
    b.rect(3, 20, 2, 26, WDL); b.rect(43, 20, 2, 26, WDS);
    for (let y = 2; y < 21; y++) { const half = Math.round(((y - 2) / 18) * 23); b.rect(24 - half, y, half * 2, 1, (y % 4 === 0) ? RF2 : (y < 5 ? RFL : RF)); }
    b.rect(1, 19, 46, 2, RF2);
    b.rect(9, 25, 30, 21, IN); b.rect(9, 25, 30, 3, C('#8a7d68')); b.rect(9, 27, 30, 1, C('#5a503f'));
    b.rect(12, 37, 24, 3, BEN); b.rect(13, 40, 2, 6, BEN); b.rect(33, 40, 2, 6, BEN);
    b.rect(16, 31, 14, 6, AL); b.rect(16, 31, 14, 1, ALL);
    for (let x = 17; x < 29; x += 2) b.set(x, 33, px.hash(x, 33, 5) > 0.5 ? RD : C('#5a1a16'));
    for (let x = 17; x < 29; x += 2) b.rect(x, 35, 1, 1, C('#e9edf2'));
    b.rect(30, 32, 3, 3, Y); // lâmpada de trabalho
    b.rect(20, 10, 8, 5, C('#2b1f18')); b.rect(21, 11, 6, 3, C('#ffcf6e'));
    return '#201710';
  }, { glow: [24, 33, 22, '255,120,80'], shadow: [24, 46, 22, 2.5] });

  def('lamp', 1, 1, (b) => {
    const I = C('#2f3138'), IL = C('#5a5d66'), Y = C('#ffe08a'), Y2 = C('#fff6d6');
    b.rect(7, 5, 2, 9, I); b.rect(6, 13, 4, 2, I); b.rect(5, 1, 6, 4, I); b.rect(6, 2, 4, 2, Y); b.set(6, 2, Y2); b.rect(4, 1, 8, 1, IL); b.set(7, 6, IL);
    return '#14151a';
  }, { glow: [8, 3, 22, '255,214,130'], shadow: [8, 14.5, 4, 1.4] });

  def('observatory', 4, 4, (b) => {
    const S = C('#8d97ab'), SD = C('#6a7488'), SL = C('#b3bccd'), DM = C('#c9d3e0'), DM2 = C('#97a5ba'), DM3 = C('#eef3f9'), DK = C('#121828'), BR = C('#c9a15a'), BR2 = C('#8f6f34');
    for (let y = 36; y < 62; y++) for (let x = 6; x < 58; x++) { let c = x < 16 ? SL : x > 48 ? SD : S; if ((y - 36) % 6 === 5) c = SD; b.set(x, y, c); }
    ell(32, 38, 27, 31, (x, y, nx, ny) => {
      if (y > 37) return;
      const l = -(nx * 0.8 + ny * 0.5);
      let c = l > 0.55 ? DM3 : l < -0.15 ? DM2 : DM;
      if (x === 18 || x === 46) c = DM2;
      b.set(x, y, c);
    });
    b.rect(29, 8, 6, 30, DK);
    for (let i = 0; i < 16; i++) b.rect(33 + i, 20 - i, 3, 3, i % 3 ? BR : BR2);
    b.rect(48, 3, 4, 4, C('#e8d6a0'));
    b.rect(27, 48, 10, 14, DK); b.rect(28, 47, 8, 1, DK);
    b.rect(4, 61, 56, 2, SD);
    return '#1a2030';
  }, { glow: [33, 16, 26, '140,230,255'] });

  def('pillar', 1, 1, (b, v, bio) => {
    const gr = bio === 'berkeley' || bio === 'academia';
    const A = C(gr ? '#d6d2c6' : '#c98a52'), Bd = C(gr ? '#a9a497' : '#9e6538'), L = C(gr ? '#f1eee6' : '#e3ab74'), K = C(gr ? '#bdb8ab' : '#7a4626');
    b.rect(4, 3, 8, 11, A); b.rect(3, 1, 10, 2, L); b.rect(3, 14, 10, 1, Bd); b.rect(11, 3, 1, 11, Bd); b.rect(4, 3, 1, 11, L);
    [[7, 5], [8, 5], [6, 6], [9, 6], [7, 7], [8, 7], [6, 8], [8, 8], [10, 8], [6, 9], [9, 9], [7, 10], [8, 10], [10, 10]].forEach(([x, y]) => b.set(x, y, K));
    return gr ? '#34302a' : '#3a1f0c';
  }, { shadow: [8, 14.5, 5, 1.4] });

  def('stone', 1, 1, (b, v) => {
    const A = C('#6f7f95'), Bd = C('#55637a'), L = C('#93a3b8'), R = C('#8ff6ff');
    b.rect(5, 2, 6, 13, A); b.rect(6, 1, 4, 1, A); b.rect(5, 2, 1, 13, L); b.rect(10, 2, 1, 13, Bd); b.rect(4, 14, 8, 1, Bd);
    if (v === 0) { b.rect(7, 5, 2, 1, R); b.rect(7, 7, 2, 1, R); b.rect(7, 9, 2, 1, R); }
    else if (v === 1) { b.set(7, 5, R); b.set(8, 6, R); b.set(7, 7, R); b.set(8, 8, R); }
    else if (v === 2) { b.rect(7, 5, 1, 5, R); b.set(8, 7, R); }
    else { b.rect(6, 6, 4, 1, R); b.rect(7, 5, 2, 3, R); }
    return '#1e2633';
  }, { vars: 4, glow: [8, 7, 12, '120,240,255'], shadow: [8, 14.5, 4, 1.4] });

  def('flowerbed', 1, 1, (b, v) => {
    const W = C('#8a5a33'), Wd = C('#6b4426'), G = C('#3f8f3a');
    b.rect(2, 8, 12, 6, G); b.rect(1, 13, 14, 2, W); b.rect(1, 13, 14, 1, C('#a8744a')); b.rect(1, 8, 1, 6, Wd); b.rect(14, 8, 1, 6, Wd);
    for (let i = 0; i < 5; i++) {
      const x = 3 + i * 2 + (i % 2), y = 7 + (i % 2) * 2, c = C(FLOWERS[(i + v) % FLOWERS.length]);
      b.set(x, y, c); b.set(x - 1, y + 1, c); b.set(x + 1, y + 1, c); b.set(x, y + 1, C('#ffd23f'));
    }
    return '#1f2a12';
  }, { vars: 3 });

  def('stump', 1, 1, (b) => {
    const A = C('#7a5230'), Bd = C('#5a3a20'), T1 = C('#c99a5e'), T2 = C('#a8744a');
    b.rect(4, 8, 8, 6, A); b.rect(10, 8, 2, 6, Bd);
    ell(8, 8, 4.5, 2.2, (x, y, nx, ny) => b.set(x, y, nx * nx + ny * ny < 0.35 ? T2 : T1));
    b.set(8, 8, Bd);
    return '#2a1a0c';
  }, { shadow: [8, 14.5, 5, 1.4] });

  def('sign', 1, 1, (b) => {
    const W1 = C('#b8854a'), W2 = C('#7f5427'), W3 = C('#d9a86a');
    b.rect(7, 9, 2, 6, W2); b.rect(2, 3, 12, 7, W1); b.rect(2, 3, 12, 1, W3); b.rect(2, 9, 12, 1, W2); b.rect(4, 5, 7, 1, W2); b.rect(4, 7, 5, 1, W2);
    return '#2e1c0c';
  }, { shadow: [8, 14.5, 4, 1.2] });

  /* ------------------------------------------------------------ personagens (16x20) */
  const pcache = new Map(), okey = new WeakMap();
  px.person = function (o, dir, frame, blink) {
    let k = okey.get(o);
    if (!k) { k = JSON.stringify(o); okey.set(o, k); }
    const key = k + '|' + dir + frame + (blink ? 1 : 0);
    let cv = pcache.get(key);
    if (cv) return cv;
    const b = new Buf(16, 20);
    if (dir === 'up') back(b, o, frame);
    else if (dir === 'left' || dir === 'right') profile(b, o, frame);
    else front(b, o, frame, blink);
    b.outline(C('#1c1626'));
    if (dir === 'right') b.mirror();
    cv = b.canvas();
    pcache.set(key, cv);
    return cv;
  };

  function pal(o) {
    const pele = o.pele || '#d9a27a', cab = o.cabelo || '#3b2417', roupa = o.roupa || '#3466b8', calca = o.calca || px.dk(roupa, 0.35);
    return {
      sk: C(pele), skS: C(px.dk(pele, 0.16)), hr: C(cab), hrL: C(px.lt(cab, 0.18)),
      top: C(roupa), topS: C(px.dk(roupa, 0.25)), topL: C(px.lt(roupa, 0.15)),
      bot: C(calca), botS: C(px.dk(calca, 0.3)), boot: C('#3a2618'), eye: C('#1d1a2e'), blush: C('#e8957d')
    };
  }

  function front(b, o, f, blink) {
    const p = pal(o), st = f === 1 ? -1 : f === 2 ? 1 : 0, hood = o.chapeu === 'capuz';
    if (hood) { const h = C(o.corChapeu); b.rect(5, 1, 6, 1, h); b.rect(3, 2, 10, 9, h); b.rect(4, 2, 8, 1, C(px.lt(o.corChapeu, 0.15))); }
    if (o.manto) {
      b.rect(4, 15, 8, 3, p.bot); b.rect(4, 17, 8, 1, p.botS); b.rect(11, 15, 1, 3, p.botS);
      if (st >= 0) b.rect(5, 18, 2, 1, p.boot);
      if (st <= 0) b.rect(9, 18, 2, 1, p.boot);
    } else {
      const lu = st < 0 ? 1 : 0, ru = st > 0 ? 1 : 0;
      b.rect(5, 15, 2, 3 - lu, p.bot); b.rect(9, 15, 2, 3 - ru, p.bot); b.rect(10, 15, 1, 3 - ru, p.botS);
      b.rect(4, 18 - lu, 3, 1, p.boot); b.rect(9, 18 - ru, 3, 1, p.boot);
    }
    b.rect(4, 10, 8, 5, p.top); b.rect(11, 10, 1, 5, p.topS); b.rect(4, 14, 8, 1, p.topS); b.rect(5, 10, 1, 4, p.topL);
    if (o.avental) { b.rect(5, 11, 6, 5, C(o.avental)); b.rect(5, 11, 6, 1, C(px.dk(o.avental, 0.1))); }
    if (o.xale) { b.rect(4, 10, 8, 2, C(o.xale)); b.rect(6, 12, 4, 1, C(px.dk(o.xale, 0.2))); }
    if (o.cachecol) { b.rect(4, 10, 8, 1, C(o.cachecol)); b.rect(5, 11, 2, 2, C(px.dk(o.cachecol, 0.2))); }
    if (!o.manto && !o.avental) { b.rect(4, 14, 8, 1, C('#5b3a1e')); b.rect(7, 14, 2, 1, C('#e8c547')); }
    const al = st < 0 ? 1 : 0, ar = st > 0 ? 1 : 0;
    b.rect(3, 10 + al, 1, 3, p.top); b.set(3, 13 + al, p.sk);
    b.rect(12, 10 + ar, 1, 3, p.topS); b.set(12, 13 + ar, p.sk);
    if (hood) { b.rect(5, 4, 6, 6, p.sk); b.rect(5, 9, 6, 1, p.skS); }
    else { b.rect(4, 3, 8, 7, p.sk); b.set(4, 3, 0); b.set(11, 3, 0); b.set(4, 9, 0); b.set(11, 9, 0); b.rect(5, 9, 6, 1, p.skS); }
    if (blink) { b.set(6, 7, p.eye); b.set(9, 7, p.eye); } else { b.rect(6, 6, 1, 2, p.eye); b.rect(9, 6, 1, 2, p.eye); }
    if (!hood) { b.set(5, 8, p.blush); b.set(10, 8, p.blush); }
    if (o.oculos) { const g = C('#dfe7ef'); b.rect(5, 5, 6, 1, g); b.set(5, 6, g); b.set(7, 6, g); b.set(8, 6, g); b.set(10, 6, g); }
    if (o.barba) { const bd = C(o.barba); b.rect(5, 8, 6, 2, bd); b.rect(6, 10, 4, 1, bd); b.set(4, 8, bd); b.set(11, 8, bd); b.rect(6, 8, 4, 1, C(px.dk(o.barba, 0.15))); }
    if (!hood) hairFront(b, o, p);
    hat(b, o);
    item(b, o);
  }

  function hairFront(b, o, p) {
    const s = o.penteado || 'curto';
    if (s === 'careca') { b.rect(4, 5, 1, 2, p.hr); b.rect(11, 5, 1, 2, p.hr); return; }
    b.rect(5, 2, 6, 1, p.hr); b.rect(4, 3, 8, 2, p.hr); b.rect(4, 5, 1, 2, p.hr); b.rect(11, 5, 1, 2, p.hr); b.rect(6, 2, 2, 1, p.hrL);
    if (s === 'coque') { b.rect(6, 1, 4, 1, p.hr); b.set(7, 1, p.hrL); }
    if (s === 'longo') { b.rect(3, 4, 1, 7, p.hr); b.rect(12, 4, 1, 7, p.hr); b.rect(4, 7, 1, 3, p.hr); b.rect(11, 7, 1, 3, p.hr); }
  }

  function hat(b, o) {
    if (!o.chapeu || o.chapeu === 'capuz') return;
    const c1 = o.corChapeu || '#888888', h = C(c1), h2 = C(px.dk(c1, 0.22)), hl = C(px.lt(c1, 0.3));
    switch (o.chapeu) {
      case 'explorador': b.rect(5, 1, 6, 1, h); b.rect(4, 2, 8, 2, h); b.set(6, 2, hl); b.rect(4, 3, 8, 1, C('#7a4a26')); b.rect(2, 4, 12, 1, h2); break;
      case 'pena': b.rect(5, 2, 6, 1, h); b.rect(4, 3, 8, 2, h); b.rect(4, 4, 8, 1, h2); b.set(6, 3, hl); b.set(12, 3, C('#f2d27a')); b.set(12, 2, C('#f2d27a')); b.set(13, 1, C('#f2d27a')); b.set(13, 2, C('#d9a441')); break;
      case 'mineiro': b.rect(5, 1, 6, 1, h); b.rect(4, 2, 8, 2, h); b.rect(3, 4, 10, 1, h2); b.rect(7, 2, 2, 2, C('#fff6c2')); b.set(5, 2, hl); break;
      case 'elmo': b.rect(5, 1, 6, 1, h); b.rect(4, 2, 8, 3, h); b.rect(4, 4, 8, 1, h2); b.rect(7, 5, 2, 2, h2); b.rect(4, 5, 1, 3, h); b.rect(11, 5, 1, 3, h); b.set(6, 2, hl); b.set(7, 1, hl); break;
      case 'palha': b.rect(7, 1, 2, 1, h); b.rect(5, 2, 6, 1, h); b.rect(3, 3, 10, 1, h); b.rect(1, 4, 14, 1, h2); b.set(6, 3, h2); b.set(9, 3, h2); b.set(8, 2, hl); break;
      case 'bobo': { const k = C(o.corChapeu2 || '#e8c547'), bell = C('#ffe680'); b.rect(4, 2, 4, 3, h); b.rect(8, 2, 4, 3, k); b.rect(2, 2, 2, 2, h); b.rect(12, 2, 2, 2, k); b.set(2, 4, bell); b.set(13, 4, bell); break; }
      case 'capitao': b.rect(5, 1, 6, 1, h); b.rect(4, 2, 8, 2, h); b.rect(4, 4, 8, 1, C('#1d2f4f')); b.rect(7, 2, 2, 1, C('#e8c547')); b.rect(5, 5, 6, 1, C('#1b1b1b')); break;
      case 'cartola': b.rect(5, 1, 6, 3, h); b.rect(5, 3, 6, 1, C('#7a2a33')); b.rect(3, 4, 10, 1, h2); b.set(6, 1, hl); break;
      case 'boina': b.rect(4, 2, 8, 2, h); b.rect(3, 3, 10, 1, h); b.set(7, 1, h); b.rect(4, 4, 8, 1, h2); b.set(5, 2, hl); break;
      case 'bone': b.rect(5, 1, 6, 1, h); b.rect(4, 2, 8, 2, h); b.rect(4, 4, 8, 1, h2); b.rect(2, 4, 4, 1, h2); b.set(6, 2, hl); break;
    }
  }

  function item(b, o) {
    const wd = C('#8a5a2b'), wd2 = C('#6a4220'), mt = C('#b9c1c9'), mt2 = C('#7c848c');
    switch (o.item) {
      case 'bengala': b.rect(13, 10, 1, 9, wd); b.set(12, 9, wd); b.set(13, 9, wd); b.set(12, 10, wd2); break;
      case 'picareta': b.rect(13, 8, 1, 11, wd); b.rect(11, 7, 5, 1, mt); b.set(11, 8, mt2); b.set(15, 8, mt2); break;
      case 'lanca': b.rect(13, 3, 1, 16, wd); b.rect(13, 1, 1, 2, mt); b.set(12, 2, mt2); b.set(14, 2, mt2); break;
      case 'ancinho': b.rect(13, 5, 1, 14, wd); b.rect(11, 4, 5, 1, mt); b.set(11, 5, mt2); b.set(13, 5, mt2); b.set(15, 5, mt2); break;
      case 'pergaminho': b.rect(12, 11, 3, 4, C('#efe3c2')); b.rect(12, 11, 3, 1, C('#c9b48a')); b.rect(12, 14, 3, 1, C('#c9b48a')); break;
      case 'livro': b.rect(5, 11, 6, 4, C('#2f5d8a')); b.rect(5, 11, 6, 1, C('#f2ead8')); b.rect(10, 11, 1, 4, C('#244a6e')); break;
      case 'pa': b.rect(13, 6, 1, 9, wd); b.rect(12, 5, 3, 1, wd2); b.rect(12, 15, 3, 3, mt); b.set(13, 18, mt2); break;
      case 'luneta': for (let i = 0; i < 5; i++) { b.set(10 + i, 12 - i, C('#c9a15a')); b.set(10 + i, 13 - i, C('#9a7a3a')); } b.set(15, 7, C('#e8d6a0')); break;
      case 'lanterna': b.set(13, 11, mt2); b.rect(12, 12, 3, 4, C('#ffd76a')); b.rect(12, 12, 3, 1, mt2); b.rect(12, 15, 3, 1, mt2); break;
    }
  }

  function back(b, o, f) {
    const p = pal(o), st = f === 1 ? -1 : f === 2 ? 1 : 0;
    const lu = st < 0 ? 1 : 0, ru = st > 0 ? 1 : 0;
    b.rect(5, 15, 2, 3 - lu, p.bot); b.rect(9, 15, 2, 3 - ru, p.bot); b.rect(4, 18 - lu, 3, 1, p.boot); b.rect(9, 18 - ru, 3, 1, p.boot);
    b.rect(4, 10, 8, 5, p.top); b.rect(4, 10, 1, 5, p.topS); b.rect(4, 14, 8, 1, p.topS);
    const al = st > 0 ? 1 : 0, ar = st < 0 ? 1 : 0;
    b.rect(3, 10 + al, 1, 3, p.topS); b.set(3, 13 + al, p.sk); b.rect(12, 10 + ar, 1, 3, p.top); b.set(12, 13 + ar, p.sk);
    b.rect(4, 3, 8, 7, p.hr); b.set(4, 3, 0); b.set(11, 3, 0); b.set(4, 9, 0); b.set(11, 9, 0); b.rect(6, 9, 4, 1, p.sk); b.rect(5, 4, 2, 2, p.hrL);
    if (o.cachecol) { b.rect(4, 10, 8, 1, C(o.cachecol)); b.rect(9, 11, 2, 2, C(px.dk(o.cachecol, 0.2))); }
    if (o.mochila) {
      b.rect(5, 11, 6, 5, C('#8b5a2b')); b.rect(5, 11, 6, 2, C('#6e4520')); b.rect(5, 11, 6, 1, C('#a8744a')); b.rect(7, 13, 2, 1, C('#e8c547'));
      b.rect(12, 4, 1, 8, C('#a8744a')); b.rect(11, 3, 3, 1, C('#8a5a2b'));
    }
    hat(b, o);
  }

  function profile(b, o, f) {
    const p = pal(o), st = f === 1 ? 1 : f === 2 ? -1 : 0;
    if (st === 0) { b.rect(8, 15, 2, 3, p.botS); b.rect(6, 15, 2, 3, p.bot); b.rect(8, 18, 2, 1, p.boot); b.rect(5, 18, 3, 1, p.boot); }
    else if (st === 1) { b.rect(9, 15, 2, 2, p.botS); b.rect(9, 17, 3, 1, p.boot); b.rect(4, 15, 2, 3, p.bot); b.rect(3, 18, 3, 1, p.boot); }
    else { b.rect(5, 15, 2, 3, p.botS); b.rect(4, 18, 3, 1, p.boot); b.rect(8, 15, 2, 2, p.bot); b.rect(8, 17, 3, 1, p.boot); }
    if (o.mochila) { b.rect(10, 10, 3, 5, C('#8b5a2b')); b.rect(10, 10, 3, 1, C('#6e4520')); b.rect(12, 4, 1, 7, C('#a8744a')); b.rect(11, 3, 3, 1, C('#8a5a2b')); }
    b.rect(5, 10, 6, 5, p.top); b.rect(10, 10, 1, 5, p.topS); b.rect(5, 14, 6, 1, C('#5b3a1e'));
    if (o.cachecol) { const s = C(o.cachecol), s2 = C(px.dk(o.cachecol, 0.2)); b.rect(5, 10, 6, 1, s); b.rect(11, 10, 2, 1, s2); b.set(13, st ? 10 : 11, s2); }
    const ax = st === 1 ? 5 : st === -1 ? 9 : 7;
    b.rect(ax, 10, 2, 3, p.topS); b.rect(ax, 13, 2, 1, p.sk);
    b.rect(4, 3, 7, 7, p.sk); b.set(4, 3, 0); b.set(10, 3, 0); b.set(10, 9, 0); b.set(3, 7, p.sk); b.rect(5, 9, 4, 1, p.skS);
    b.rect(5, 6, 1, 2, p.eye); b.set(5, 8, p.blush);
    b.rect(5, 2, 5, 1, p.hr); b.rect(4, 3, 7, 2, p.hr); b.rect(8, 5, 3, 4, p.hr); b.set(7, 5, p.hr); b.rect(5, 2, 2, 1, p.hrL);
    b.set(8, 6, p.sk); b.set(8, 7, p.skS);
    if (o.chapeu === 'explorador') {
      const c1 = o.corChapeu, h = C(c1);
      b.rect(6, 1, 4, 1, h); b.rect(5, 2, 6, 2, h); b.set(6, 2, C(px.lt(c1, 0.3))); b.rect(5, 3, 6, 1, C('#7a4a26')); b.rect(2, 4, 10, 1, C(px.dk(c1, 0.22)));
    } else hat(b, o);
  }

  /* ------------------------------------------------------------ sprites avulsos */
  px.capsule = memo((open) => {
    const b = new Buf(16, 20);
    const dirt = C('#7a5434'), dirt2 = C('#5a3c24'), dl = C('#96704a');
    ell(8, 17, 7.5, 2.6, (x, y, nx, ny) => b.set(x, y, ny > 0.2 ? dirt2 : nx < -0.3 && ny < 0 ? dl : dirt));
    const M1 = C('#eef3f6'), M2 = C('#bcc8d0'), M3 = C('#8794a0'), M4 = C('#5c6873'), riv = C('#55606a');
    const top = open ? 6 : 3;
    for (let y = top; y <= 16; y++) for (let x = 4; x <= 11; x++) b.set(x, y, x === 4 ? M2 : x <= 6 ? M1 : x <= 8 ? M2 : x <= 10 ? M3 : M4);
    if (!open) { b.rect(5, 2, 6, 1, M2); b.rect(6, 1, 4, 1, M3); b.set(6, 2, M1); b.set(7, 2, M1); }
    b.rect(4, 9, 8, 2, C(open ? '#3a4a52' : '#5ef0e0'));
    if (!open) b.set(5, 9, C('#c8fff9'));
    b.set(5, 5, riv); b.set(10, 5, riv); b.set(5, 14, riv); b.set(10, 14, riv);
    if (open) { b.rect(5, 6, 6, 2, C('#1b2026')); b.rect(4, 5, 8, 1, M3); b.rect(10, 15, 5, 2, M2); b.rect(10, 15, 5, 1, M1); b.set(14, 16, M4); }
    b.outline(C('#1c1626'));
    return b.canvas();
  });

  px.frag = memo(() => {
    const b = new Buf(12, 12);
    const N = C('#2b3f7a'), N2 = C('#1e2d5a'), S = C('#c9d1d9'), S2 = C('#8f99a3'), L = C('#f4efe2');
    b.rect(1, 1, 10, 10, N); b.rect(10, 1, 1, 10, N2); b.rect(1, 10, 10, 1, N2); b.set(10, 1, 0);
    b.rect(3, 1, 5, 3, S); b.rect(6, 1, 1, 3, S2); b.set(4, 2, N2);
    b.rect(2, 6, 8, 4, L); b.rect(3, 7, 5, 1, C('#c94a3a')); b.rect(3, 8, 4, 1, C('#9aa0a8'));
    b.outline(C('#0e1430'));
    return b.canvas();
  });

  px.altar = memo((lit) => {
    const b = new Buf(16, 20);
    const S = C('#7d879a'), S2 = C('#5d667a'), L = C('#a8b2c4'), R = C(lit ? '#ffe08a' : '#7ff3ff');
    b.rect(3, 12, 10, 6, S); b.rect(3, 12, 10, 1, L); b.rect(12, 12, 1, 6, S2); b.rect(2, 17, 12, 2, S2);
    b.rect(4, 9, 8, 3, S); b.rect(4, 9, 8, 1, L);
    b.rect(6, 2, 4, 1, R); b.set(5, 3, R); b.set(10, 3, R); b.rect(5, 4, 1, 4, R); b.rect(10, 4, 1, 4, R); b.rect(6, 5, 4, 1, R);
    b.set(6, 14, R); b.set(8, 15, R); b.set(10, 14, R);
    b.outline(C('#1c1626'));
    return b.canvas();
  });

  px.bubble = memo((ch) => {
    const b = new Buf(11, 12), W = C('#fffaf0'), I = C(ch === '!' ? '#c94a3a' : '#2b3f7a');
    b.rect(1, 1, 9, 8, W); b.set(1, 1, 0); b.set(9, 1, 0); b.set(1, 8, 0); b.set(9, 8, 0); b.rect(4, 9, 2, 1, W); b.set(4, 10, W);
    if (ch === '!') { b.rect(5, 2, 1, 4, I); b.set(5, 7, I); }
    else { b.rect(4, 2, 3, 1, I); b.set(7, 3, I); b.set(6, 4, I); b.set(5, 5, I); b.set(5, 7, I); }
    b.outline(C('#1c1626'));
    return b.canvas();
  });

  px.shadow = memo(() => {
    const b = new Buf(14, 6), s = 0x50000000 >>> 0;
    ell(7, 3, 6.5, 2.4, (x, y) => b.set(x, y, s));
    return b.canvas();
  });

  px.glow = memo((rgb) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(' + rgb + ',0.9)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',0.35)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return cv;
  });

  px.puff = memo(() => {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 32;
    const g = cv.getContext('2d');
    g.scale(1, 0.5);
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(214,222,232,0.6)'); gr.addColorStop(1, 'rgba(214,222,232,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return cv;
  });

  /* ------------------------------------------------------------ ícones da interface (12x12) */
  px.icon = function (name) {
    const b = new Buf(12, 12), K = C('#2a1a0f'), L = C('#c8f7b4');
    switch (name) {
      case 'capsula': b.rect(4, 2, 4, 9, C('#eef3f6')); b.rect(6, 2, 2, 9, C('#8794a0')); b.rect(5, 1, 2, 1, C('#eef3f6')); b.rect(4, 6, 4, 2, C('#2f9c90')); break;
      case 'disquete': b.rect(1, 1, 10, 10, C('#2b3f7a')); b.rect(3, 1, 5, 3, C('#c9d1d9')); b.rect(2, 6, 8, 4, C('#f4efe2')); b.set(10, 1, 0); break;
      case 'mapa': b.rect(1, 2, 3, 8, C('#e9d6a0')); b.rect(4, 2, 4, 8, C('#d4bd82')); b.rect(8, 2, 3, 8, C('#e9d6a0')); b.rect(2, 4, 1, 3, C('#6aa84f')); [[5, 4], [6, 5], [5, 6], [6, 7]].forEach(([x, y]) => b.set(x, y, C('#c0392b'))); break;
      case 'album': b.rect(2, 1, 8, 10, C('#b5332a')); b.rect(9, 2, 1, 9, C('#f2ead8')); b.rect(3, 1, 1, 10, C('#7e1f19')); b.rect(5, 4, 3, 2, C('#e8c547')); break;
      // traço em fósforo: o marrom antigo sumia no fundo escuro do HUD
      case 'som2': case 'som1': case 'som0':
        b.rect(1, 4, 2, 4, L); b.rect(3, 3, 1, 6, L); b.rect(4, 2, 1, 8, L);
        if (name === 'som0') { const r = C('#b5332a'); for (let i = 0; i < 4; i++) { b.set(7 + i, 4 + i, r); b.set(10 - i, 4 + i, r); } }
        else {
          b.set(6, 4, L); b.rect(7, 5, 1, 2, L); b.set(6, 7, L);
          if (name === 'som2') { b.set(8, 2, L); b.set(9, 3, L); b.rect(10, 4, 1, 4, L); b.set(9, 8, L); b.set(8, 9, L); }
        }
        return b.canvas();
      case 'ajuda': b.rect(4, 2, 4, 1, L); b.set(3, 3, L); b.set(8, 3, L); b.set(8, 4, L); b.set(7, 5, L); b.set(6, 6, L); b.set(6, 7, L); b.set(6, 9, L); return b.canvas();
    }
    b.outline(K);
    return b.canvas();
  };
})();
