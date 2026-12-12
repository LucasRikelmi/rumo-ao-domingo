/* ==========================================================================
   Rumo ao Domingo · world.js
   --------------------------------------------------------------------------
   Gera o mundo de forma determinística (mesma semente = mesmo mapa):
   1. regiões por Voronoi ponderado com distorção de ruído
   2. marcos de cada região (construções, lagos, sebes...)
   3. bordas naturais entre regiões + decoração por bioma
   4. trilhas entre regiões com A* (custo por terreno; reaproveita trilhas)
   5. entidades (guardiões, cápsulas, placas) e fragmentos
   6. validação: BFS a partir do spawn garante que tudo é alcançável
   7. pré-renderização do mapa inteiro num único canvas
   ========================================================================== */
(function () {
  'use strict';
  const CT = window.CT, px = CT.px, D = CT.data, GT = px.GT;
  const W = D.mundo.w, H = D.mundo.h, N = W * H, T = 16;
  const SOLID = new Uint8Array(16);
  [GT.WATER, GT.ROCK, GT.PIT, GT.WALL, GT.HEDGE].forEach((t) => (SOLID[t] = 1));

  const world = (CT.world = { W, H, T, GT, SOLID });

  // fila de prioridade (heap binário) para o A*
  class Heap {
    constructor() { this.i = []; this.p = []; }
    get size() { return this.i.length; }
    push(i, p) {
      const a = this.i, q = this.p;
      a.push(i); q.push(p);
      let k = a.length - 1;
      while (k > 0) {
        const u = (k - 1) >> 1;
        if (q[u] <= q[k]) break;
        const ti = a[u]; a[u] = a[k]; a[k] = ti;
        const tp = q[u]; q[u] = q[k]; q[k] = tp;
        k = u;
      }
    }
    pop() {
      const a = this.i, q = this.p, top = a[0], li = a.pop(), lp = q.pop();
      if (a.length) {
        a[0] = li; q[0] = lp;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1;
          let m = k;
          if (l < a.length && q[l] < q[m]) m = l;
          if (r < a.length && q[r] < q[m]) m = r;
          if (m === k) break;
          const ti = a[m]; a[m] = a[k]; a[k] = ti;
          const tp = q[m]; q[m] = q[k]; q[k] = tp;
          k = m;
        }
      }
      return top;
    }
  }

  world.build = function () {
    const t0 = performance.now();
    const S = D.mundo.semente, regs = D.regioes;
    const ground = new Uint8Array(N), meta = new Uint8Array(N), region = new Uint8Array(N);
    const prot = new Uint8Array(N), resv = new Uint8Array(N), border = new Uint8Array(N), lake = new Uint8Array(N);
    const objAt = new Int32Array(N).fill(-1), entAt = new Int32Array(N).fill(-1);
    const objs = [], ents = [], notes = [];
    const I = (x, y) => y * W + x;
    const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const idOf = {};
    regs.forEach((r, k) => (idOf[r.id] = k));
    const bioOf = (r) => r.bioma || r.id; // visual do bioma, desacoplado do id de conteúdo
    const bioAt = (i) => bioOf(regs[region[i]]);

    /* 1. regiões --------------------------------------------------------- */
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wx = x + (px.fbm(x * 0.05, y * 0.05, S + 1) - 0.5) * 16;
      const wy = y + (px.fbm(x * 0.05, y * 0.05, S + 2) - 0.5) * 16;
      let best = 0, bd = Infinity;
      for (let k = 0; k < regs.length; k++) {
        const c = regs[k].centro, d = Math.hypot(wx - c[0], wy - c[1]) - (regs[k].peso || 0);
        if (d < bd) { bd = d; best = k; }
      }
      region[I(x, y)] = best;
    }

    /* utilitários de desenho no grid ------------------------------------ */
    const ellipse = (cx, cy, rx, ry, fn) => {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (!inb(x, y)) continue;
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny;
        if (d <= 1) fn(x, y, d);
      }
    };
    const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
    const brush = (pts, r, fn) => {
      for (let k = 0; k < pts.length - 1; k++) {
        const [ax, ay] = pts[k], [bx, by] = pts[k + 1], steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
        for (let s = 0; s <= steps; s++) { const t = s / steps; ellipse(ax + (bx - ax) * t + 0.5, ay + (by - ay) * t + 0.5, r, r, fn); }
      }
    };
    // flags: 1 = protegido (trilha não corta), 2 = lago (sem ponte)
    const setG = (x, y, g, flags) => {
      if (!inb(x, y)) return;
      const i = I(x, y);
      ground[i] = g; resv[i] = 1;
      if (flags & 1) prot[i] = 1;
      if (flags & 2) lake[i] = 1;
    };
    function addObj(type, x, y, v, p) {
      const d = px.OBJ[type];
      if (!d) return -1;
      for (let yy = y; yy < y + d.h; yy++) for (let xx = x; xx < x + d.w; xx++) if (!inb(xx, yy) || objAt[I(xx, yy)] >= 0 || entAt[I(xx, yy)] >= 0) return -1;
      const id = objs.length;
      objs.push({ type, x, y, w: d.w, h: d.h, v: v | 0, prot: !!p, alive: true });
      for (let yy = y; yy < y + d.h; yy++) for (let xx = x; xx < x + d.w; xx++) {
        const i = I(xx, yy);
        objAt[i] = id; resv[i] = 1;
        if (p) prot[i] = 1;
      }
      return id;
    }
    function killObj(i) {
      const id = objAt[i];
      if (id < 0) return true;
      const o = objs[id];
      if (o.prot) return false;
      o.alive = false;
      for (let yy = o.y; yy < o.y + o.h; yy++) for (let xx = o.x; xx < o.x + o.w; xx++) objAt[I(xx, yy)] = -1;
      return true;
    }

    /* 2. rio e marcos de cada região ------------------------------------ */
    brush(D.mundo.rio, 1.25, (x, y) => setG(x, y, GT.WATER));

    const STAMP = {
      mosteiro(cx, cy) {
        ellipse(cx + 0.5, cy + 0.5, 9, 8.5, (x, y) => setG(x, y, GT.STONE));
        addObj('clocktower', cx - 1, cy - 4, 0, true); // no lugar da fonte: o relógio do Mosteiro
        addObj('castle', cx - 6, cy - 19, 0, true);
        rect(cx - 3, cy - 13, cx + 2, cy - 9, (x, y) => setG(x, y, GT.STONE));
        [[-14, -6, 0], [10, -6, 1], [-14, 4, 2], [10, 4, 3]].forEach(([dx, dy, v]) => addObj('house', cx + dx, cy + dy, v, true));
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
          addObj('lamp', Math.round(cx + Math.cos(a) * 9.6), Math.round(cy + Math.sin(a) * 9.2), 0);
        }
      },
      longoagora(cx, cy) {
        // Bosque do Longo Agora: o riacho se divide e volta a se juntar em volta da ilha do relógio
        ellipse(cx + 0.5, cy + 0.5, 7.2, 8.4, (x, y, d) => { if (d >= 0.5) setG(x, y, GT.WATER); else resv[I(x, y)] = 1; });
        brush([[cx, cy - 8], [cx + 1, cy - 14], [cx + 3, cy - 20]], 1.0, (x, y) => setG(x, y, GT.WATER));
        brush([[cx, cy + 8], [cx - 3, cy + 12], [cx - 8, cy + 15]], 1.0, (x, y) => setG(x, y, GT.WATER));
        addObj('longclock', cx - 3, cy - 4, 0, true); // o relógio do Longo Agora, na ilha
      },
      // Belgrado, 1999: praça, estúdio da Rádio B92 com a antena e blocos de apartamentos
      belgrado(cx, cy) {
        rect(cx - 6, cy - 3, cx + 6, cy + 4, (x, y) => setG(x, y, GT.STONE));
        addObj('studio', cx - 9, cy - 7, 0, true);
        addObj('antenna', cx - 4, cy - 8, 0, true);
        addObj('block', cx + 2, cy - 9, 0, true);
        addObj('block', cx + 6, cy - 8, 1, true);
        [[-6, -3], [6, -3], [-6, 4], [6, 4]].forEach(([dx, dy]) => addObj('lamp', cx + dx, cy + dy, 0));
      },
      // Universidade de Helsinki, 1991: praça com neve diante do prédio principal e a baía congelada
      helsinki(cx, cy) {
        ellipse(cx + 0.5, cy + 1, 7.5, 4.5, (x, y) => setG(x, y, GT.STONE));
        addObj('univ', cx - 3, cy - 8, 0, true);
        ellipse(cx + 11.5, cy + 6.5, 4.6, 3.1, (x, y) => setG(x, y, GT.ICE));
        [[-7, -1], [7, -1], [-6, 4], [7, 3]].forEach(([dx, dy]) => addObj('lamp', cx + dx, cy + dy, 0));
      },
      // Campus de Berkeley: o Campanile, dois pilares de granito, o riacho e carvalhos
      berkeley(cx, cy) {
        addObj('campanile', cx + 5, cy - 8, 0, true); // Sather Tower
        addObj('pillar', cx - 2, cy + 3, 0, true);
        addObj('pillar', cx + 2, cy + 3, 0, true);
        ellipse(cx - 7.5, cy + 9.5, 3.6, 2.6, (x, y) => setG(x, y, GT.WATER, 3));
        [[-12, 7], [-4, 8], [-11, 12], [-5, 12]].forEach(([dx, dy], k) => addObj(k % 2 ? 'tree' : 'palm', cx + dx, cy + dy, k));
      },
      jardins(cx, cy) {
        // Jardins do Tempo Livre: fileiras de sebes em degraus, um lago e duas lanternas
        [[-11, -6], [-9, -2], [-7, 2], [-5, -2]].forEach(([dy, x0]) => { for (let x = cx + x0; x <= cx + 9; x++) setG(x, cy + dy, GT.HEDGE); });
        ellipse(cx - 6.5, cy + 6.5, 4.2, 2.7, (x, y) => setG(x, y, GT.WATER, 3));
        addObj('lantern', cx - 3, cy + 3, 0, true);
        addObj('lantern', cx + 3, cy + 3, 0, true);
      },
      // MIT: o PDP-1, o circuito da maquete de trem (o clube de ferromodelismo) e a Grande Cúpula
      mit(cx, cy) {
        addObj('pdp1', cx - 12, cy - 4, 0, true);
        ellipse(cx + 0.5, cy + 0.5, 7.4, 7.4, (x, y, d) => { if (d > 0.55) setG(x, y, GT.PATH); else resv[I(x, y)] = 1; });
        addObj('train', cx - 1, cy - 7, 0);
        addObj('dome', cx + 5, cy + 6, 0, true);
      },
      // Vale do Silício: a baía, o píer e escritórios dos anos 1990
      vale(cx, cy) {
        const L = D.mundo.lago;
        ellipse(L.c[0], L.c[1], L.r[0] + 1.8, L.r[1] + 1.8, (x, y) => { const i = I(x, y); if (ground[i] !== GT.WATER) { ground[i] = GT.SAND; resv[i] = 1; } });
        ellipse(L.c[0], L.c[1], L.r[0], L.r[1], (x, y) => setG(x, y, GT.WATER, 3));
        const dock = (x, y) => { const i = I(x, y); ground[i] = GT.DOCK; lake[i] = 0; prot[i] = 1; resv[i] = 1; };
        rect(cx + 2, cy + 2, cx + 3, cy + 14, dock);
        rect(cx + 2, cy + 13, cx + 12, cy + 14, dock);
        addObj('bollard', cx + 5, cy + 14, 0, true);
        addObj('bollard', cx + 8, cy + 14, 0, true);
        addObj('office', cx - 8, cy - 6, 0, true);
        addObj('office', cx + 3, cy - 4, 1, true);
        addObj('palm', cx - 2, cy + 1, 0); addObj('palm', cx + 7, cy + 1, 1);
      },
      // Garagem do Homebrew: a garagem de 1975 e, em volta, as lápides de máquinas e ideias
      homebrew(cx, cy) {
        addObj('garage', cx - 1, cy - 9, 0, true);
        for (let x = cx - 9; x <= cx + 9; x += 3) {
          if (Math.abs(x - cx) < 2) continue;
          addObj('tomb', x, cy - 6, (x * 7) % 3);
          addObj('tomb', x, cy + 7, (x * 5) % 3);
        }
      },
      // Academia de Platão: biblioteca sem cadeado, colunata e oliveiras em volta
      academia(cx, cy) {
        rect(cx - 8, cy - 7, cx + 8, cy + 7, (x, y) => setG(x, y, GT.FLOOR));
        const wall = (x, y) => { if (px.hash(x, y, 21) < 0.3) { resv[I(x, y)] = 1; return; } setG(x, y, GT.WALL); };
        for (let x = cx - 9; x <= cx + 9; x++) { wall(x, cy - 8); wall(x, cy + 8); }
        for (let y = cy - 7; y <= cy + 7; y++) { wall(cx - 9, y); wall(cx + 9, y); }
        for (const dy of [-5, -2, 2, 5]) for (let k = 3; k <= 7; k++) {
          addObj('shelf', cx - k, cy + dy, k + dy + 9, true);
          addObj('shelf', cx + k, cy + dy, k * 3 + dy + 9, true);
        }
        addObj('table', cx + 3, cy - 7, 0);
        [-7, -4, 4, 7].forEach((dx) => addObj('pillar', cx + dx, cy - 10, 0)); // colunata
        addObj('table', cx - 5, cy + 7, 0);
      },
      santuario(cx, cy) {
        addObj('observatory', cx + 4, cy - 9, 0, true);
        ellipse(cx + 0.5, cy + 0.5, 6, 6, (x, y) => (resv[I(x, y)] = 1));
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          addObj('stone', Math.round(cx + Math.cos(a) * 6.5), Math.round(cy + Math.sin(a) * 6.5), k, true);
        }
      }
    };
    regs.forEach((r) => STAMP[bioOf(r)] && STAMP[bioOf(r)](r.centro[0], r.centro[1], r));

    /* 3. bordas e barreiras --------------------------------------------- */
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = I(x, y);
      if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) { border[i] = 2; continue; }
      const r0 = region[i];
      let near = false, far = false;
      for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (region[I(x + dx, y + dy)] === r0) continue;
        if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) { near = true; break; }
        far = true;
      }
      if (near || (far && px.noise(x * 0.3, y * 0.3, S + 9) > 0.55)) border[i] = 1;
    }
    for (let i = 0; i < N; i++) {
      if (!border[i] || resv[i] || ground[i] !== GT.BASE) continue;
      const x = i % W, y = (i / W) | 0, h = px.hash(x, y, S + 3), v = (h * 1000) | 0;
      switch (bioAt(i)) {
        case 'mosteiro': ground[i] = GT.WALL; break;
        case 'academia': if (h < 0.72) ground[i] = GT.WALL; else addObj('bush', x, y, v); break;
        case 'berkeley': case 'santuario': ground[i] = GT.ROCK; break;
        case 'helsinki': if (h < 0.45 && addObj('pine', x, y, v) >= 0) break; ground[i] = GT.ROCK; break;
        case 'jardins': ground[i] = GT.HEDGE; break;
        case 'homebrew': if (addObj(h < 0.6 ? 'deadtree' : h < 0.85 ? 'bush' : 'tomb', x, y, v) < 0) ground[i] = GT.ROCK; break;
        default: if (addObj(h < 0.72 ? 'tree' : 'bush', x, y, v) < 0) ground[i] = GT.ROCK;
      }
    }

    /* 4. decoração por bioma -------------------------------------------- */
    const free2 = (x, y, k) => {
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (!inb(xx, yy)) return false;
        const j = I(xx, yy);
        if (region[j] !== k || resv[j] || border[j] || ground[j] !== GT.BASE || objAt[j] >= 0) return false;
      }
      return true;
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = I(x, y);
      if (resv[i] || border[i] || ground[i] !== GT.BASE || objAt[i] >= 0) continue;
      const k = region[i], h = px.hash(x, y, S + 4), n = px.fbm(x * 0.11, y * 0.11, S + 10 + k), v = (h * 1000) | 0;
      switch (bioOf(regs[k])) {
        case 'longoagora':
          if (n > 0.5 && h < 0.8) { if (h < 0.22 && free2(x, y, k)) addObj('bigtree', x, y, v); else addObj('tree', x, y, v); }
          else if (h < 0.035) addObj('bush', x, y, v);
          else if (h < 0.045) addObj('stump', x, y, v);
          break;
        case 'belgrado': // parque urbano: árvores, arbustos e postes
          if (n > 0.62 && h < 0.4) addObj(h < 0.18 ? 'tree' : 'bush', x, y, v);
          else if (h < 0.01) addObj('lamp', x, y, v);
          else if (h < 0.018) addObj('tree', x, y, v);
          break;
        case 'helsinki':
          if (n > 0.55 && h < 0.55) addObj('pine', x, y, v);
          else if (h < 0.025) addObj('rock', x, y, v);
          else if (h < 0.035) addObj('bush', x, y, v);
          break;
        case 'berkeley': // colinas douradas com carvalhos e algumas palmeiras
          if (n > 0.7) ground[i] = GT.ROCK;
          else if (h < 0.02) addObj('tree', x, y, v);
          else if (h < 0.025) addObj('palm', x, y, v);
          else if (h < 0.036) addObj('rock', x, y, v);
          break;
        case 'jardins':
          if (h < 0.02) addObj('tree', x, y, v);
          else if (h < 0.028) addObj('flowerbed', x, y, v);
          else if (h < 0.031) addObj('lantern', x, y, v);
          break;
        case 'mit':
          if (n > 0.62 && h < 0.45) addObj(h < 0.15 ? 'tree' : 'bush', x, y, v);
          else if (h < 0.012) addObj('tree', x, y, v);
          break;
        case 'vale':
          if (n > 0.64 && h < 0.4) addObj(h < 0.15 ? 'tree' : 'bush', x, y, v);
          else if (h < 0.01) addObj('tree', x, y, v);
          else if (h < 0.014) addObj('palm', x, y, v);
          break;
        case 'homebrew':
          if (h < 0.035) addObj('deadtree', x, y, v);
          else if (h < 0.05) addObj('tomb', x, y, v);
          else if (h < 0.06) addObj('bush', x, y, v);
          break;
        case 'academia':
          if (n > 0.64 && h < 0.4) addObj('tree', x, y, v);
          else if (h < 0.015) addObj('rock', x, y, v);
          break;
        case 'santuario':
          if (n > 0.66 && h < 0.35) ground[i] = GT.ROCK;
          else if (h < 0.025) addObj('rock', x, y, v);
          break;
        case 'mosteiro':
          if (h < 0.02) addObj('tree', x, y, v);
          else if (h < 0.026) addObj('flowerbed', x, y, v);
          break;
      }
    }

    /* 5. trilhas (A*) ---------------------------------------------------- */
    const portal = (r) => { const p = r.portal || [0, 0]; return [r.centro[0] + p[0], r.centro[1] + p[1]]; };
    const pathCost = (x, y) => {
      if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) return Infinity;
      const i = I(x, y);
      if (prot[i] || lake[i] || entAt[i] >= 0) return Infinity;
      const g = ground[i];
      let c = 1 + px.noise(x * 0.18, y * 0.18, S + 5) * 1.6;
      if (g === GT.PATH || g === GT.STONE || g === GT.BRIDGE) c *= 0.45; // reaproveita trilhas
      else if (g === GT.WATER) c += 7;
      else if (SOLID[g]) c += 3.5;
      if (objAt[i] >= 0) c += 2.5;
      if (border[i]) c += 1.2;
      return c;
    };
    const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    function astar(sx, sy, tx, ty) {
      const s = I(sx, sy), t = I(tx, ty);
      const g = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
      const open = new Heap();
      g[s] = 0; open.push(s, 0);
      while (open.size) {
        const cur = open.pop();
        if (cur === t) break;
        if (done[cur]) continue;
        done[cur] = 1;
        const cx = cur % W, cy = (cur / W) | 0;
        for (const [dx, dy, m] of DIRS) {
          const nx = cx + dx, ny = cy + dy;
          if (!inb(nx, ny)) continue;
          const ni = I(nx, ny);
          if (done[ni]) continue;
          const c = ni === t ? 1 : pathCost(nx, ny);
          if (!isFinite(c)) continue;
          if (dx && dy && (!isFinite(pathCost(cx + dx, cy)) || !isFinite(pathCost(cx, cy + dy)))) continue;
          const ng = g[cur] + c * m;
          if (ng < g[ni]) { g[ni] = ng; from[ni] = cur; open.push(ni, ng + (Math.abs(nx - tx) + Math.abs(ny - ty)) * 0.8); }
        }
      }
      if (s !== t && from[t] < 0) return null;
      const out = [];
      for (let k = t; k !== -1; k = from[k]) { out.push(k); if (k === s) break; }
      return out.reverse();
    }
    function carve(list, thin) {
      const r = thin ? 0 : 1;
      if (thin) {
        // passo diagonal fino não é atravessável com colisão 4-conectada: abre o canto
        const ext = [];
        list.forEach((i, k) => {
          ext.push(i);
          const n = list[k + 1];
          if (n !== undefined && i % W !== n % W && ((i / W) | 0) !== ((n / W) | 0)) ext.push(((i / W) | 0) * W + (n % W));
        });
        list = ext;
      }
      for (const i of list) {
        const x = i % W, y = (i / W) | 0, cw = ground[i] === GT.WATER || ground[i] === GT.BRIDGE;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 1 || yy < 1 || xx >= W - 1 || yy >= H - 1) continue;
          const j = I(xx, yy);
          if (prot[j] || lake[j] || entAt[j] >= 0) continue;
          const g = ground[j];
          if (g === GT.WATER) { if (cw) { ground[j] = GT.BRIDGE; resv[j] = 1; } continue; }
          if (!killObj(j)) continue;
          if (g === GT.BASE || g === GT.ROCK || g === GT.WALL || g === GT.HEDGE || g === GT.SAND) ground[j] = bioAt(j) === 'mosteiro' ? GT.STONE : GT.PATH;
          resv[j] = 1;
        }
      }
    }
    D.conexoes.forEach(([a, b]) => {
      const A = portal(regs[idOf[a]]), B = portal(regs[idOf[b]]), p = astar(A[0], A[1], B[0], B[1]);
      if (p) carve(p); else notes.push('sem trilha ' + a + '–' + b);
    });

    /* 6. entidades ------------------------------------------------------- */
    const off = (r, v, d) => { const o = v || d; return [r.centro[0] + o[0], r.centro[1] + o[1]]; };
    function clearAt(x, y, rad) {
      ellipse(x + 0.5, y + 0.5, rad, rad, (xx, yy) => {
        const j = I(xx, yy);
        if (prot[j]) return;
        killObj(j);
        const g = ground[j];
        if (g === GT.ROCK || g === GT.WALL || g === GT.HEDGE) ground[j] = GT.BASE;
      });
    }
    function place(kind, x, y, data) {
      if (!inb(x, y)) { notes.push('fora do mapa: ' + kind); return null; }
      const j = I(x, y);
      if (entAt[j] >= 0) { notes.push('sobreposto: ' + kind + ' ' + x + ',' + y); return null; }
      if (objAt[j] >= 0 && !killObj(j)) { notes.push('ocupado: ' + kind + ' ' + x + ',' + y); return null; }
      if (SOLID[ground[j]] && !lake[j]) ground[j] = GT.BASE;
      const e = Object.assign({ kind, tx: x, ty: y, idx: ents.length }, data);
      ents.push(e); entAt[j] = e.idx; resv[j] = 1;
      return e;
    }
    const capsuleOf = {};
    regs.forEach((r) => {
      const [kx, ky] = off(r, r.posCapsula, [0, 0]), [gx, gy] = off(r, r.posGuardiao, [2, 0]), [sx, sy] = off(r, r.posPlaca, [-3, 2]);
      clearAt(kx, ky, 2.3); clearAt(gx, gy, 1.6); clearAt(sx, sy, 1.1);
      capsuleOf[r.id] = place('capsule', kx, ky, { reg: r });
      place('npc', gx, gy, { reg: r, role: 'guardiao', nome: r.guardiao.nome, visual: r.guardiao.visual });
      place('sign', sx, sy, { reg: r, titulo: r.nome, texto: r.placa, sprite: 'sign' });
      if (r.posAltar) { const [ax, ay] = off(r, r.posAltar); clearAt(ax, ay, 1.2); place('altar', ax, ay, { reg: r }); }
      (r.extras || []).forEach((ex) => {
        const [x, y] = off(r, ex.pos);
        clearAt(x, y, 0.8);
        if (ex.tipo === 'npc') place('npc', x, y, { reg: r, role: 'aldeao', nome: ex.nome, visual: ex.visual, falas: ex.falas });
        else place('sign', x, y, { reg: r, titulo: ex.titulo, texto: ex.texto, sprite: ex.tipo === 'tumulo' ? 'tomb' : 'sign' });
      });
    });

    /* 7. colisão e alcance ---------------------------------------------- */
    const solid = new Uint8Array(N);
    const calcSolid = () => { for (let i = 0; i < N; i++) solid[i] = SOLID[ground[i]] || objAt[i] >= 0 || entAt[i] >= 0 ? 1 : 0; };
    calcSolid();
    const ini = regs[idOf[D.inicio.regiao]], spawnT = [ini.centro[0] + D.inicio.pos[0], ini.centro[1] + D.inicio.pos[1]];
    const bfs = () => {
      const seen = new Uint8Array(N), q = new Int32Array(N), s = I(spawnT[0], spawnT[1]);
      let h = 0, t = 0;
      if (solid[s]) { notes.push('spawn bloqueado'); return seen; }
      seen[s] = 1; q[t++] = s;
      while (h < t) {
        const i = q[h++], x = i % W;
        if (x > 0 && !seen[i - 1] && !solid[i - 1]) { seen[i - 1] = 1; q[t++] = i - 1; }
        if (x < W - 1 && !seen[i + 1] && !solid[i + 1]) { seen[i + 1] = 1; q[t++] = i + 1; }
        if (i >= W && !seen[i - W] && !solid[i - W]) { seen[i - W] = 1; q[t++] = i - W; }
        if (i < N - W && !seen[i + W] && !solid[i + W]) { seen[i + W] = 1; q[t++] = i + W; }
      }
      return seen;
    };
    let reach = bfs();
    const touches = (e) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inb(e.tx + dx, e.ty + dy) && reach[I(e.tx + dx, e.ty + dy)]);
    let fixes = 0;
    ents.forEach((e) => {
      if (touches(e)) return;
      const P = portal(e.reg), p = astar(e.tx, e.ty, P[0], P[1]);
      if (p) { carve(p.slice(1), true); fixes++; }
    });
    if (fixes) { calcSolid(); reach = bfs(); }
    ents.forEach((e) => { if (!touches(e)) notes.push('inalcançável: ' + e.kind + ' ' + (e.nome || e.titulo || e.reg.id)); });

    /* 8. fragmentos (sempre alcançáveis e fora das trilhas) -------------- */
    const rnd = px.rng(S + 99), frags = [];
    regs.forEach((r, k) => {
      const [cx, cy] = r.centro, cands = [];
      for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
        const i = I(x, y);
        if (region[i] !== k || solid[i] || !reach[i]) continue;
        const g = ground[i];
        if (g === GT.PATH || g === GT.STONE || g === GT.BRIDGE || g === GT.DOCK) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d >= 6 && d <= 17) cands.push(i);
      }
      for (let a = cands.length - 1; a > 0; a--) { const b = (rnd() * (a + 1)) | 0; const t = cands[a]; cands[a] = cands[b]; cands[b] = t; }
      const chosen = [];
      for (const i of cands) {
        if (chosen.length >= r.fragmentos.length) break;
        const x = i % W, y = (i / W) | 0;
        if (chosen.every((j) => Math.hypot(x - (j % W), y - ((j / W) | 0)) >= 6)) chosen.push(i);
      }
      if (chosen.length < r.fragmentos.length) notes.push('poucos fragmentos em ' + r.id);
      chosen.forEach((i, n) => {
        const e = { kind: 'frag', id: r.id + '-' + n, tx: i % W, ty: (i / W) | 0, reg: r, texto: r.fragmentos[n], idx: ents.length };
        ents.push(e); frags.push(e);
      });
    });

    /* 9. brilhos (luzes) -------------------------------------------------- */
    const glows = [];
    objs.forEach((o) => {
      if (!o.alive) return;
      const d = px.OBJ[o.type];
      if (d.glow) glows.push({ x: o.x * T + d.glow[0], y: o.y * T + d.glow[1], r: d.glow[2], c: d.glow[3] });
    });

    /* 10. pré-renderização ----------------------------------------------- */
    const B = new px.Buf(W * T, H * T);
    let qx = 0, qy = 0;
    const at = (dx, dy) => { const x = qx + dx, y = qy + dy; return inb(x, y) ? ground[I(x, y)] : -1; };
    const atm = (dx, dy) => { const x = qx + dx, y = qy + dy; return inb(x, y) ? meta[I(x, y)] : 0; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      qx = x; qy = y;
      const i = I(x, y);
      px.drawGround(B, x, y, ground[i], bioAt(i), at, meta[i], atm);
    }
    for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
      const i = I(x, y), up = ground[I(x, y - 1)];
      if (SOLID[ground[i]] || !(up === GT.ROCK || up === GT.WALL || up === GT.HEDGE)) continue;
      for (let k = 0; k < 3; k++) for (let xx = 0; xx < T; xx++) B.shade(x * T + xx, y * T + k, 0.72 + k * 0.09);
    }
    objs.filter((o) => o.alive).sort((a, b) => a.y + a.h - (b.y + b.h) || a.x - b.x).forEach((o) => px.drawObj(B, o, bioAt(I(o.x, o.y))));
    ents.forEach((e) => { if (e.kind === 'sign') px.drawObj(B, { type: e.sprite, x: e.tx, y: e.ty, v: 0 }, bioAt(I(e.tx, e.ty))); });
    const canvas = B.canvas();

    let reachable = 0;
    for (let i = 0; i < N; i++) reachable += reach[i];
    Object.assign(world, {
      ground, meta, region, solid, reach, ents, frags, capsuleOf, glows, canvas, notes,
      spawn: { x: spawnT[0] * T + 8, y: spawnT[1] * T + 14 },
      dyn: ents.filter((e) => e.kind !== 'sign'),
      interact: ents.filter((e) => e.kind !== 'frag'),
      stats: { ms: Math.round(performance.now() - t0), objetos: objs.filter((o) => o.alive).length, entidades: ents.length, fixes, alcancaveis: reachable }
    });
    return world;
  };

  world.tileSolid = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H || world.solid[ty * W + tx] === 1;
  world.blockedRect = (x0, y0, x1, y1) => {
    const a = Math.floor(x0 / T), b = Math.floor(x1 / T), c = Math.floor(y0 / T), d = Math.floor(y1 / T);
    for (let ty = c; ty <= d; ty++) for (let tx = a; tx <= b; tx++) if (world.tileSolid(tx, ty)) return true;
    return false;
  };
  world.regionAt = (x, y) => {
    const tx = Math.max(0, Math.min(W - 1, Math.floor(x / T))), ty = Math.max(0, Math.min(H - 1, Math.floor(y / T)));
    return world.region[ty * W + tx];
  };
})();
