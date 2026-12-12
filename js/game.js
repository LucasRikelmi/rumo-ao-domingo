/* ==========================================================================
   Rumo ao Domingo · game.js
   Estado do jogo, loop, entrada (teclado, toque), colisão, câmera,
   partículas, interação com guardiões/cápsulas e persistência.
   Estados: title → play ⇄ dialog | modal | cutscene
   ========================================================================== */
(function () {
  'use strict';
  const CT = window.CT, D = CT.data, px = CT.px, A = CT.audio, ui = CT.ui, GT = px.GT;
  const KEY = 'rumo-ao-domingo-v1'; // chave própria: no GitHub Pages, jogos do mesmo usuário dividem a origem
  const G = (CT.game = {});
  const $ = (id) => document.getElementById(id);
  const cv = $('screen'), ctx = cv.getContext('2d', { alpha: false });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let world = null, VW = 320, VH = 240, curRegion = -1, target = null, cut = null, saveAcc = 0, touchMode = false, touchRun = false, ambient = 'mosteiro', lastErr = null;
  const cam = { x: 0, y: 0 }, keys = new Set(), stickV = { x: 0, y: 0 }, parts = [], bursts = [], tint = { r: 0, g: 0, b: 0, a: 0 };
  G.year = new Date().getFullYear();
  G.t = 0;
  G.state = 'boot';
  G.player = { x: 0, y: 0, dir: 'down', frame: 0, anim: 0, moving: false };

  /* ------------------------------------------------------------ persistência */
  const fresh = () => ({ v: 1, opened: [], keys: [], frags: [], seen: [], talked: [], pos: null, own: null, sound: 2, done: false });
  function sanitize(s) {
    if (!s || s.v !== 1) return null;
    const f = fresh();
    ['opened', 'keys', 'frags', 'seen', 'talked'].forEach((k) => { if (Array.isArray(s[k])) f[k] = s[k].filter((x) => typeof x === 'string'); });
    if (s.pos && isFinite(s.pos.x) && isFinite(s.pos.y)) f.pos = { x: +s.pos.x, y: +s.pos.y, dir: ['up', 'down', 'left', 'right'].includes(s.pos.dir) ? s.pos.dir : 'down' };
    if (s.own && typeof s.own.msg === 'string' && isFinite(s.own.abreEm) && isFinite(s.own.lacradaEm)) f.own = s.own;
    if ([0, 1, 2].includes(s.sound)) f.sound = s.sound;
    f.done = !!s.done;
    return f;
  }
  G.storageOk = (() => { try { localStorage.setItem(KEY + '-t', '1'); localStorage.removeItem(KEY + '-t'); return true; } catch (e) { return false; } })();
  const load = () => { try { return sanitize(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } };
  G.persist = function () {
    if (!G.save) return;
    if (G.state !== 'title' && G.state !== 'boot') G.save.pos = { x: Math.round(G.player.x), y: Math.round(G.player.y), dir: G.player.dir };
    try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (e) { /* sem armazenamento: segue em memória */ }
  };
  G.reg = (id) => D.regioes.find((r) => r.id === id);

  /* ------------------------------------------------------------ boot */
  function start(hot) {
    try { world = CT.world.build(); }
    catch (e) { console.error(e); ui.fatal('Não foi possível gerar o mundo neste navegador.'); return; }
    if (world.notes.length) console.warn('[Rumo ao Domingo] avisos do gerador:', world.notes);
    G.world = world;
    G.chrono = D.regioes.slice().sort((a, b) => a.ano - b.ano || a.nome.localeCompare(b.nome, 'pt')).map((r) => r.id);
    G.fragTotal = world.frags.length;
    ui.init(G);
    bindInput();
    resize();
    addEventListener('resize', resize);
    if (window.visualViewport) visualViewport.addEventListener('resize', resize);
    const fromHot = hot && hot.v === 1 ? sanitize(hot) : null;
    const saved = fromHot || load();
    G.hasSave = !!(saved && (saved.opened.length || saved.talked.length || saved.seen.length > 1 || saved.own));
    G.save = saved || fresh();
    A.setMode(G.save.sound);
    ui.setSound(G.save.sound);
    placePlayer();
    ui.hud(null);
    if (fromHot && G.hasSave) { G.state = 'play'; ui.hideTitle(); snapCam(); }
    else { G.state = 'title'; ui.showTitle(G.hasSave); }
    sync();
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => (G.save ? JSON.parse(JSON.stringify(G.save)) : {}));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { G.persist(); A.pause(); } else if (G.state !== 'title' && A.ctx) A.unlock(); });
    addEventListener('pagehide', () => G.persist());
    requestAnimationFrame(loop);
  }

  function placePlayer() {
    const p = G.player, s = G.save.pos;
    const ok = s && s.x > 0 && s.y > 0 && s.x < world.W * 16 && s.y < world.H * 16 && !blocked(s.x, s.y) && world.reach[Math.floor((s.y - 1) / 16) * world.W + Math.floor(s.x / 16)];
    if (ok) { p.x = s.x; p.y = s.y; p.dir = s.dir; }
    else { p.x = world.spawn.x; p.y = world.spawn.y; p.dir = 'down'; }
  }

  G.begin = function (newGame) {
    A.unlock();
    if (newGame) { const snd = G.save.sound; G.save = fresh(); G.save.sound = snd; placePlayer(); }
    ui.hideTitle();
    G.state = 'play';
    curRegion = -1;
    snapCam();
    sync();
    ui.hud(null);
    G.persist();
    $('game').focus({ preventScroll: true });
  };
  G.reset = function () {
    const snd = G.save.sound;
    G.save = fresh(); G.save.sound = snd;
    try { localStorage.removeItem(KEY); } catch (e) { /* ok */ }
    ui.closeModal();
    placePlayer();
    curRegion = -1;
    snapCam();
    ui.hud(null);
    ui.toast('Progresso apagado', D.textos.reset);
    G.persist();
  };
  G.cycleSound = function () { A.unlock(); const m = A.cycle(); G.save.sound = m; ui.setSound(m); G.persist(); };

  /* ------------------------------------------------------------ entrada */
  const DIRK = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  const ACT = new Set(['KeyE', 'Space', 'Enter', 'NumpadEnter', 'KeyZ']);
  function bindInput() {
    addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName, typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.code === 'Escape') { if (ui.modalOpen()) { ui.closeModal(); e.preventDefault(); } else if (G.state === 'dialog') ui.closeDialog(); return; }
      if (typing) return;
      const d = DIRK[e.code];
      if (d) {
        if (ui.modalOpen()) return; // deixa as setas rolarem o documento aberto
        e.preventDefault();
        keys.add(d);
        if (G.state === 'dialog' && (d === 'up' || d === 'down')) ui.dlgKey(d);
        return;
      }
      if (e.key === 'Shift') { keys.add('run'); return; }
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (ACT.has(e.code)) {
        if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') return; // o próprio botão trata
        e.preventDefault();
        A.unlock();
        action();
        return;
      }
      if (/^(Digit|Numpad)[1-9]$/.test(e.code) && G.state === 'dialog') { ui.dlgKey(Number(e.code.slice(-1))); return; }
      if (e.code === 'KeyM') G.toggle('map');
      else if (e.code === 'KeyJ') G.toggle('album');
      else if (e.code === 'KeyH') G.toggle('help');
    });
    addEventListener('keyup', (e) => { const d = DIRK[e.code]; if (d) keys.delete(d); if (e.key === 'Shift') keys.delete('run'); });
    addEventListener('blur', () => keys.clear());

    const stick = $('stick'), knob = $('knob');
    let sid = null;
    const move = (e) => {
      const r = stick.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const max = r.width * 0.36, d = Math.hypot(dx, dy);
      if (d > max) { dx *= max / d; dy *= max / d; }
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      const m = Math.hypot(dx, dy) / max;
      stickV.x = m > 0.2 ? dx / max : 0;
      stickV.y = m > 0.2 ? dy / max : 0;
    };
    stick.addEventListener('pointerdown', (e) => { e.preventDefault(); sid = e.pointerId; try { stick.setPointerCapture(sid); } catch (err) { /* segue sem captura */ } A.unlock(); move(e); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === sid) move(e); });
    const end = (e) => { if (e.pointerId !== sid) return; sid = null; stickV.x = stickV.y = 0; knob.style.transform = ''; };
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);
    $('btn-a').addEventListener('pointerdown', (e) => { e.preventDefault(); A.unlock(); action(); });
    // no toque não existe Shift: B liga e desliga a corrida (alternar é mais fácil que segurar com o polegar)
    const bRun = $('btn-b');
    const setRun = (on) => { touchRun = on; bRun.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    bRun.addEventListener('pointerdown', (e) => { e.preventDefault(); A.unlock(); setRun(!touchRun); });
    bRun.addEventListener('click', (e) => { if (e.detail === 0) setRun(!touchRun); });
    const enableTouch = () => { if (touchMode) return; touchMode = true; document.body.classList.add('touch'); };
    if (matchMedia('(pointer: coarse)').matches) enableTouch();
    addEventListener('touchstart', enableTouch, { passive: true });
  }

  function action() {
    if (G.state === 'title') { G.begin(false); return; }
    if (G.state === 'dialog') { ui.dlgAdvance(); return; }
    if (G.state === 'play' && target) interact(target);
  }

  const MODAL = { map: 'm-map', album: 'm-album', help: 'm-help' };
  G.toggle = function (name) {
    const id = MODAL[name], cur = ui.modalOpen();
    if (cur === id) { ui.closeModal(); return; }
    if (G.state === 'play' || (G.state === 'modal' && Object.values(MODAL).includes(cur))) G.open(name);
  };
  G.open = function (name) {
    if (name === 'map') ui.showMap();
    else if (name === 'album') ui.showAlbum();
    else if (name === 'help') ui.showHelp();
    else if (name === 'seal') ui.showSeal();
  };
  G.onModal = function (open) {
    if (open) { if (G.state !== 'title') G.state = 'modal'; }
    else if (G.state === 'modal') G.state = 'play';
    keys.clear();
    sync();
  };
  G.onDialogClosed = function () { if (G.state === 'dialog') G.state = 'play'; sync(); G.persist(); };
  function sync() { document.body.dataset.state = G.state; if (G.state !== 'play') ui.prompt(null); }

  /* ------------------------------------------------------------ interação */
  function say(pages, done) { G.state = 'dialog'; sync(); ui.dialog(pages, done); }
  function interact(e) {
    if (e.kind === 'npc') { if (e.role === 'guardiao') talkGuardian(e); else say(e.falas.map((t) => ({ name: e.nome, text: t }))); }
    else if (e.kind === 'sign') say([{ name: e.titulo, text: e.texto }]);
    else if (e.kind === 'capsule') useCapsule(e);
    else if (e.kind === 'altar') {
      if (!G.save.done) { A.deny(); say(D.textos.altarApagado.map((t) => ({ name: D.textos.altar, text: t }))); }
      else { A.select(); G.open('seal'); }
    }
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function talkGuardian(e) {
    const r = e.reg, g = r.guardiao, id = r.id, s = G.save, line = (t) => ({ name: g.nome, text: t });
    if (s.opened.includes(id)) { say(g.depois.map(line)); return; }
    if (s.keys.includes(id)) { say(g.comChave.map(line)); return; }
    // região final: só entrega a pergunta depois que as outras cápsulas foram abertas
    if (g.requerTodas) {
      const faltam = D.regioes.filter((x) => x.id !== id && !s.opened.includes(x.id));
      if (faltam.length) {
        const nomes = faltam.filter((x) => s.seen.includes(x.id)).map((x) => x.nome);
        say(g.espera.map(line).concat([line('Ainda faltam ' + faltam.length + (faltam.length === 1 ? ' cápsula' : ' cápsulas') + '.' + (nomes.length ? ' Já visitadas e ainda lacradas: ' + nomes.join(', ') + '.' : ''))]));
        return;
      }
    }
    const first = !s.talked.includes(id);
    if (first) s.talked.push(id);
    const pages = (first ? g.ola : g.ola.slice(-1)).map(line);
    const q = g.pergunta, order = shuffle(q.opcoes.map((_, i) => i)); // ordem nova a cada tentativa
    pages.push({
      name: g.nome, text: q.texto, choices: order.map((i) => q.opcoes[i]),
      onChoice: (k) => {
        if (order[k] === q.certa) {
          if (!s.keys.includes(id)) s.keys.push(id);
          A.key();
          burst(e.tx * 16 + 8, e.ty * 16 - 6, 18, ['#ffe08a', '#fff6d6', '#7ff3e8']);
          G.persist();
          return [line(g.acerto), { name: '', text: 'Você recebeu a chave da cápsula de ' + r.nome + '.' }].concat(g.comChave.map(line));
        }
        A.deny();
        return [line('Hmm, não é bem isso. ' + q.dica + ' Fale comigo de novo quando quiser tentar.')];
      }
    });
    say(pages);
  }
  function useCapsule(e) {
    const r = e.reg, id = r.id;
    if (G.save.opened.includes(id)) { A.select(); ui.showCapsule(r); return; }
    if (!G.save.keys.includes(id)) { A.deny(); say([{ name: 'Cápsula de ' + r.ano, text: 'Lacrada desde ' + r.lacre + '. A chave está com ' + r.guardiao.nome + '.' }]); return; }
    G.state = 'cutscene';
    sync();
    A.open();
    burst(e.tx * 16 + 8, e.ty * 16 + 2, 46, ['#fff6d6', '#7ff3e8', '#ffe08a', '#ffffff']);
    cut = {
      t: 0, dur: reduced ? 0.15 : 1.1,
      done: () => { G.save.opened.push(id); G.persist(); ui.hud(D.regioes[curRegion]); ui.flash(); ui.showCapsule(r, true, afterOpen); }
    };
  }
  function afterOpen() {
    if (G.save.opened.length < D.regioes.length || G.save.done) return;
    G.save.done = true;
    G.persist();
    say([{ name: D.titulo, text: D.textos.fim1 }, { name: D.titulo, text: D.textos.fim2 }]);
  }
  function enterRegion(ri) {
    curRegion = ri;
    const r = D.regioes[ri];
    ambient = r.bioma || r.id;
    A.setTheme(r.bioma || r.id);
    if (G.state === 'title') return;
    const first = !G.save.seen.includes(r.id);
    if (first) { G.save.seen.push(r.id); G.persist(); }
    ui.banner(r.nome, r.tech + ' · ' + r.ano, first);
    ui.hud(r);
  }

  const DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function findTarget() {
    const p = G.player, f = DV[p.dir], cx = p.x, cy = p.y - 6;
    let best = null, bs = Infinity;
    for (const e of world.interact) {
      const dx = e.tx * 16 + 8 - cx, dy = e.ty * 16 + 8 - cy;
      if (Math.abs(dx) > 26 || Math.abs(dy) > 26) continue;
      const d = Math.hypot(dx, dy);
      if (d > 24) continue;
      const dot = d ? (dx * f[0] + dy * f[1]) / d : 1;
      if (d > 15 && dot < 0.4) continue;
      const sc = d - dot * 8;
      if (sc < bs) { bs = sc; best = e; }
    }
    return best;
  }
  function promptFor(e) {
    if (!e || G.state !== 'play') { ui.prompt(null); return; }
    if (e.kind === 'npc') ui.prompt('Falar', e.nome);
    else if (e.kind === 'sign') ui.prompt('Ler', e.titulo);
    else if (e.kind === 'capsule') ui.prompt(G.save.opened.includes(e.reg.id) ? 'Reler' : 'Abrir', 'cápsula de ' + e.reg.ano);
    else if (e.kind === 'altar') ui.prompt('Usar', D.textos.altar);
  }
  function pickFrags() {
    const p = G.player;
    for (const f of world.frags) {
      if (G.save.frags.includes(f.id)) continue;
      const dx = f.tx * 16 + 8 - p.x, dy = f.ty * 16 + 8 - (p.y - 4);
      if (dx * dx + dy * dy >= 144) continue;
      G.save.frags.push(f.id);
      A.pick();
      burst(f.tx * 16 + 8, f.ty * 16 + 6, 14, ['#ffffff', '#9fd3ff', '#ffe08a']);
      ui.toast('Fragmento ' + G.save.frags.length + ' de ' + G.fragTotal, f.texto);
      ui.hud(D.regioes[curRegion]);
      G.persist();
    }
  }

  /* ------------------------------------------------------------ movimento e colisão */
  // caixa de colisão nos pés: 10 x 5 px
  const blocked = (x, y) => world.blockedRect(x - 5, y - 5, x + 4.99, y - 0.01);
  function movePlayer(dt) {
    const p = G.player;
    let ix = 0, iy = 0;
    if (keys.has('left')) ix -= 1;
    if (keys.has('right')) ix += 1;
    if (keys.has('up')) iy -= 1;
    if (keys.has('down')) iy += 1;
    if (stickV.x || stickV.y) { ix = stickV.x; iy = stickV.y; }
    const m = Math.hypot(ix, iy);
    if (m < 0.01) { p.moving = false; p.frame = 0; p.anim = 0; return; }
    ix /= Math.max(1, m); iy /= Math.max(1, m);
    const want = [];
    if (Math.abs(ix) > 0.3) want.push(ix < 0 ? 'left' : 'right');
    if (Math.abs(iy) > 0.3) want.push(iy < 0 ? 'up' : 'down');
    if (want.length && !want.includes(p.dir)) p.dir = Math.abs(ix) > Math.abs(iy) ? want[0] : want[want.length - 1];
    const run = keys.has('run') || touchRun, sp = (run ? 128 : 84) * dt;
    step(ix * sp, iy * sp);
    p.moving = true;
    p.anim += dt * (run ? 1.6 : 1);
    p.frame = [1, 0, 2, 0][Math.floor(p.anim / 0.13) % 4];
  }
  function step(dx, dy) {
    const p = G.player, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
    for (let k = 0; k < n; k++) {
      const sx = dx / n, sy = dy / n;
      if (sx) { if (!blocked(p.x + sx, p.y)) p.x += sx; else if (!sy) nudge('y', Math.sign(sx)); }
      if (sy) { if (!blocked(p.x, p.y + sy)) p.y += sy; else if (!sx) nudge('x', Math.sign(sy)); }
    }
  }
  // desliza em quinas: se só uma ponta da caixa bate, empurra 1 px para o lado livre
  function nudge(axis, d) {
    const p = G.player;
    for (let k = 1; k <= 7; k++) {
      if (axis === 'y') {
        if (!blocked(p.x + d, p.y - k)) { if (!blocked(p.x, p.y - 1)) p.y -= 1; return; }
        if (!blocked(p.x + d, p.y + k)) { if (!blocked(p.x, p.y + 1)) p.y += 1; return; }
      } else {
        if (!blocked(p.x - k, p.y + d)) { if (!blocked(p.x - 1, p.y)) p.x -= 1; return; }
        if (!blocked(p.x + k, p.y + d)) { if (!blocked(p.x + 1, p.y)) p.x += 1; return; }
      }
    }
  }

  /* ------------------------------------------------------------ câmera */
  function clampCam() {
    const ww = world.W * 16, wh = world.H * 16;
    cam.x = VW >= ww ? (ww - VW) / 2 : Math.max(0, Math.min(ww - VW, cam.x));
    cam.y = VH >= wh ? (wh - VH) / 2 : Math.max(0, Math.min(wh - VH, cam.y));
  }
  function snapCam() { cam.x = G.player.x - VW / 2; cam.y = G.player.y - 8 - VH / 2; clampCam(); parts.length = 0; }
  function follow(dt) {
    const k = 1 - Math.pow(0.0006, dt);
    cam.x += (G.player.x - VW / 2 - cam.x) * k;
    cam.y += (G.player.y - 8 - VH / 2 - cam.y) * k;
    clampCam();
  }
  function titleCam() {
    const ww = world.W * 16 - VW, wh = world.H * 16 - VH, t = G.t * 0.035;
    cam.x = ww * (0.5 + 0.42 * Math.sin(t));
    cam.y = wh * (0.5 + 0.4 * Math.sin(t * 1.37 + 1));
    clampCam();
  }
  // A escala é um número inteiro de pixels FÍSICOS por pixel do jogo. Em celular o devicePixelRatio
  // costuma ser fracionário (2,625; 2,75...): com escala inteira só em pixels CSS, cada pixel do jogo
  // virava 5 ou 6 pixels da tela, e as colunas largas e estreitas "andavam" junto com a câmera (tremor).
  let lastSize = '';
  function resize() {
    const dpr = window.devicePixelRatio || 1, vw = Math.max(1, innerWidth), vh = Math.max(1, innerHeight);
    const size = vw + 'x' + vh + '@' + dpr;
    if (size === lastSize) return;
    lastSize = size;
    const pw = Math.round(vw * dpr), ph = Math.round(vh * dpr), want = vw >= vh ? 26 : 14;
    let s = Math.max(1, Math.round(pw / (want * 16)));
    while (s > 1 && ph / s < 11 * 16) s--;
    VW = Math.ceil(pw / s); VH = Math.ceil(ph / s);
    cv.width = VW; cv.height = VH;
    cv.style.width = (VW * s) / dpr + 'px'; cv.style.height = (VH * s) / dpr + 'px';
    ctx.imageSmoothingEnabled = false;
    if (world) clampCam();
  }

  /* ------------------------------------------------------------ ambiente: tinta, luzes, partículas */
  // tinta de cor por bioma: o frio de Helsinki, o crepúsculo de Belgrado, o sol da Califórnia...
  const TINT = { helsinki: [220, 232, 255, 0.06], belgrado: [40, 24, 64, 0.14], berkeley: [255, 190, 90, 0.05], homebrew: [26, 30, 38, 0.26], longoagora: [0, 26, 8, 0.1], santuario: [8, 14, 46, 0.46] };
  function updTint(dt) {
    const t = TINT[ambient] || [0, 0, 0, 0], k = Math.min(1, dt * 1.6);
    tint.r += (t[0] - tint.r) * k; tint.g += (t[1] - tint.g) * k; tint.b += (t[2] - tint.b) * k; tint.a += (t[3] - tint.a) * k;
  }
  const AMB = { mosteiro: ['mote', 12], helsinki: ['snow', 70], mit: ['bit', 16], jardins: ['firefly', 14], vale: ['spark', 10], academia: ['leaf', 12], belgrado: ['dust', 18], longoagora: ['leaf', 16], berkeley: ['leaf', 14], homebrew: ['fog', 9], santuario: ['token', 26] };
  function spawnP(kind) {
    const q = { kind, x: cam.x + Math.random() * VW, y: cam.y + Math.random() * VH, vx: 0, vy: 0, s: Math.random() * 100 };
    switch (kind) {
      case 'snow': q.vy = 14 + Math.random() * 16; q.vx = -4 + Math.random() * 8; break;
      case 'leaf': case 'petal': q.vy = 8 + Math.random() * 8; q.vx = 6 + Math.random() * 10; break;
      case 'sand': q.vx = 50 + Math.random() * 40; q.vy = -3 + Math.random() * 6; break;
      case 'dust': case 'mote': q.vy = 2 + Math.random() * 5; q.vx = -2 + Math.random() * 4; break;
      case 'token': case 'bit': q.vy = -(5 + Math.random() * 9); q.vx = -2 + Math.random() * 4; break;
      case 'fog': q.vx = 5 + Math.random() * 6; q.vy = -1 + Math.random() * 2; break;
      default: q.vx = -6 + Math.random() * 12; q.vy = -6 + Math.random() * 12;
    }
    return q;
  }
  function updParticles(dt) {
    const a = AMB[ambient] || AMB.mosteiro, n = reduced ? Math.ceil(a[1] / 3) : a[1];
    while (parts.length < n) parts.push(spawnP(a[0]));
    if (parts.length > n) parts.length = n;
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i];
      if (q.kind !== a[0] && Math.random() < dt * 1.5) { parts[i] = spawnP(a[0]); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.kind === 'leaf' || q.kind === 'petal' || q.kind === 'snow') q.x += Math.sin(G.t * 2 + q.s) * 8 * dt;
      if (q.kind === 'firefly' || q.kind === 'spark') { q.vx = (q.vx + (Math.random() - 0.5) * 30 * dt) * 0.98; q.vy = (q.vy + (Math.random() - 0.5) * 30 * dt) * 0.98; }
      // sai por um lado, volta pelo outro: densidade constante com a câmera andando
      const m = q.kind === 'fog' ? 70 : 12;
      if (q.x < cam.x - m) q.x += VW + 2 * m; else if (q.x > cam.x + VW + m) q.x -= VW + 2 * m;
      if (q.y < cam.y - m) q.y += VH + 2 * m; else if (q.y > cam.y + VH + m) q.y -= VH + 2 * m;
    }
  }
  function burst(x, y, n, cols) {
    const k = reduced ? Math.ceil(n / 3) : n;
    for (let i = 0; i < k; i++) {
      const a = Math.random() * Math.PI * 2, s = 20 + Math.random() * 60;
      bursts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, t: 0, life: 0.6 + Math.random() * 0.6, c: cols[i % cols.length] });
    }
  }
  function updBursts(dt) {
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.t += dt; b.vy += 90 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.t > b.life) bursts.splice(i, 1);
    }
  }

  /* ------------------------------------------------------------ loop */
  function update(dt) {
    G.t += dt;
    if (G.state === 'title') titleCam();
    else {
      if (G.state === 'play') movePlayer(dt);
      else { G.player.moving = false; G.player.frame = 0; }
      if (G.state === 'dialog') ui.dlgUpdate(dt);
      if (cut) { cut.t += dt; if (cut.t >= cut.dur) { const f = cut.done; cut = null; G.state = 'play'; sync(); f(); } }
      follow(dt);
    }
    const ri = G.state === 'title' ? world.regionAt(cam.x + VW / 2, cam.y + VH / 2) : world.regionAt(G.player.x, G.player.y - 4);
    if (ri !== curRegion) enterRegion(ri);
    target = G.state === 'play' ? findTarget() : null;
    promptFor(target);
    if (G.state === 'play') pickFrags();
    updTint(dt); updWeek(dt); updParticles(dt); updBursts(dt);
    if (G.state !== 'title') { saveAcc += dt; if (saveAcc > 8) { saveAcc = 0; G.persist(); } }
  }
  let last = 0;
  function loop(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    try { update(dt); render(); A.update(); }
    catch (e) { if (String(e) !== lastErr) { lastErr = String(e); console.error(e); } }
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------ desenho */
  const PLAYER = { kind: 'player' };
  const footY = (e) => (e.kind === 'player' ? G.player.y : e.kind === 'frag' ? e.ty * 16 + 4 : e.ty * 16 + 15);
  // Câmera em pixel inteiro presa ao pixel inteiro do jogador. Antes, câmera e jogador eram
  // arredondados cada um por conta própria; com a câmera atrasada uma fração de pixel, o jogador
  // pulava 1 px para a frente e para trás na tela a cada passo. Agora o atraso (cam - jogador) é
  // arredondado com histerese, e o mundo anda exatamente junto com o pixel do jogador.
  const lag = { x: 0, y: 0 };
  const lagRound = (k, v) => { if (Math.abs(v - lag[k]) > 0.75) lag[k] = Math.round(v); return lag[k]; };
  function camPx() {
    const ww = world.W * 16, wh = world.H * 16;
    if (G.state === 'title') return [Math.round(cam.x), Math.round(cam.y)];
    const px = Math.round(G.player.x), py = Math.round(G.player.y);
    let cx = px + lagRound('x', cam.x - G.player.x), cy = py + lagRound('y', cam.y - G.player.y);
    cx = VW >= ww ? Math.round((ww - VW) / 2) : Math.max(0, Math.min(ww - VW, cx));
    cy = VH >= wh ? Math.round((wh - VH) / 2) : Math.max(0, Math.min(wh - VH, cy));
    return [cx, cy];
  }
  function render() {
    const [cx, cy] = camPx(), ww = world.W * 16, wh = world.H * 16;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0e1018';
    ctx.fillRect(0, 0, VW, VH);
    const sx = Math.max(0, cx), sy = Math.max(0, cy), sw = Math.min(ww - sx, VW - (sx - cx)), sh = Math.min(wh - sy, VH - (sy - cy));
    if (sw > 0 && sh > 0) ctx.drawImage(world.canvas, sx, sy, sw, sh, sx - cx, sy - cy, sw, sh);
    waterFx(cx, cy);
    const list = [];
    for (const e of world.dyn) {
      const x = e.tx * 16 - cx, y = e.ty * 16 - cy;
      if (x < -24 || y < -32 || x > VW + 24 || y > VH + 24) continue;
      if (e.kind === 'frag' && G.save.frags.includes(e.id)) continue;
      list.push(e);
    }
    if (G.state !== 'title') list.push(PLAYER);
    list.sort((a, b) => footY(a) - footY(b));
    for (const e of list) drawEnt(e, cx, cy);
    drawTint();
    drawWeek();
    drawGlows(cx, cy);
    drawParticles(cx, cy);
    drawBursts(cx, cy);
    if (G.state !== 'title') drawMarkers(cx, cy);
    if (cut) { ctx.fillStyle = 'rgba(255,250,230,' + Math.max(0, (cut.t / cut.dur) * 0.55 - 0.1).toFixed(3) + ')'; ctx.fillRect(0, 0, VW, VH); }
  }
  function drawEnt(e, cx, cy) {
    const x = e.tx * 16 - cx, y = e.ty * 16 - cy;
    switch (e.kind) {
      case 'player': {
        const p = G.player, X = Math.round(p.x) - cx, Y = Math.round(p.y) - cy;
        ctx.drawImage(px.shadow(), X - 7, Y - 4);
        ctx.drawImage(px.person(D.heroi, p.dir, p.frame, false), X - 8, Y - 19);
        break;
      }
      case 'npc': {
        const bob = Math.sin(G.t * 2.2 + e.idx) > 0.55 ? -1 : 0, blink = (G.t + e.idx * 0.37) % 4 < 0.12;
        ctx.drawImage(px.shadow(), x + 1, y + 12);
        ctx.drawImage(px.person(e.visual, 'down', 0, blink), x, y - 4 + bob);
        if (e.visual.item === 'bolas') juggle(x + 8, y - 6 + bob, e.idx);
        break;
      }
      case 'capsule': {
        const open = G.save.opened.includes(e.reg.id);
        ctx.drawImage(px.capsule(open), x, y - 4);
        if (!open) { ctx.globalAlpha = 0.3 + 0.35 * Math.sin(G.t * 3 + e.idx); ctx.fillStyle = '#e4fffb'; ctx.fillRect(x + 4, y + 5, 8, 2); ctx.globalAlpha = 1; }
        break;
      }
      case 'altar': ctx.drawImage(px.altar(!!G.save.own), x, y - 4); break;
      case 'frag': {
        const b = Math.round(Math.sin(G.t * 3 + e.tx) * 1.5);
        ctx.globalAlpha = 0.35; ctx.drawImage(px.shadow(), x + 1, y + 11); ctx.globalAlpha = 1;
        ctx.drawImage(px.frag(), x + 2, y + 1 + b);
        if ((G.t * 1.5 + e.tx * 0.3) % 2 < 0.18) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 12, y + b, 1, 3); ctx.fillRect(x + 11, y + 1 + b, 3, 1); }
        break;
      }
    }
  }
  function juggle(x, y, s) {
    const cols = ['#ff6b5a', '#ffd84a', '#7ff3e8'];
    for (let k = 0; k < 3; k++) {
      const a = G.t * 5 + k * 2.09 + s;
      ctx.fillStyle = cols[k];
      ctx.fillRect(Math.round(x + Math.cos(a) * 6) - 1, Math.round(y - 4 + Math.sin(a) * 3 - Math.abs(Math.cos(a)) * 3) - 1, 3, 3);
    }
  }
  function waterFx(cx, cy) {
    const W = world.W, x0 = Math.max(0, Math.floor(cx / 16)), y0 = Math.max(0, Math.floor(cy / 16));
    const x1 = Math.min(W - 1, Math.floor((cx + VW) / 16)), y1 = Math.min(world.H - 1, Math.floor((cy + VH) / 16));
    ctx.fillStyle = 'rgba(236,248,255,0.85)';
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (world.ground[ty * W + tx] !== GT.WATER) continue;
      const h = px.hash(tx, ty, 5), ph = (G.t * 0.8 + h * 10) % 3;
      if (ph < 0.7) ctx.fillRect(tx * 16 + 2 + (((h * 97) | 0) % 11) - cx, ty * 16 + 3 + (((h * 53) | 0) % 10) - cy, ph < 0.35 ? 2 : 3, 1);
    }
  }
  /* da sexta ao domingo: o mundo começa cinzento e esquenta a cada cápsula aberta */
  let weekP = -1;
  G.weekTarget = () => (G.save.done ? 1 : G.save.opened.length / D.regioes.length);
  function updWeek(dt) {
    const t = G.weekTarget();
    if (weekP < 0) weekP = t;
    weekP += (t - weekP) * Math.min(1, dt * (reduced ? 10 : 0.9));
  }
  function drawWeek() {
    const p = Math.max(0, weekP);
    ctx.save();
    if (p < 0.98) {
      ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.62 * (1 - p);
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, VW, VH);
      ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.28 * (1 - p);
      ctx.fillStyle = '#8f9ab4'; ctx.fillRect(0, 0, VW, VH);
    }
    if (p > 0.02) {
      ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.5 * p;
      ctx.fillStyle = '#ffb347'; ctx.fillRect(0, 0, VW, VH);
    }
    ctx.restore();
  }
  function drawTint() {
    if (tint.a < 0.01) return;
    ctx.fillStyle = 'rgba(' + (tint.r | 0) + ',' + (tint.g | 0) + ',' + (tint.b | 0) + ',' + tint.a.toFixed(3) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
  function drawGlows(cx, cy) {
    const dark = tint.r + tint.g + tint.b < 300 ? tint.a : 0, base = 0.14 + dark * 1.3;
    ctx.globalCompositeOperation = 'lighter';
    for (const g of world.glows) {
      const x = g.x - cx, y = g.y - cy;
      if (x < -g.r || y < -g.r || x > VW + g.r || y > VH + g.r) continue;
      ctx.globalAlpha = Math.min(0.9, base * (0.88 + 0.12 * Math.sin(G.t * 6 + g.x * 0.17)));
      ctx.drawImage(px.glow(g.c), x - g.r, y - g.r, g.r * 2, g.r * 2);
    }
    for (const r of D.regioes) {
      if (G.save.opened.includes(r.id)) continue;
      const e = world.capsuleOf[r.id], x = e.tx * 16 + 8 - cx, y = e.ty * 16 + 6 - cy;
      if (x < -30 || y < -30 || x > VW + 30 || y > VH + 30) continue;
      ctx.globalAlpha = Math.min(0.9, (0.22 + dark) * (0.7 + 0.3 * Math.sin(G.t * 3)));
      ctx.drawImage(px.glow('110,240,230'), x - 18, y - 18, 36, 36);
    }
    for (const e of world.dyn) {
      if (e.kind !== 'altar') continue;
      const x = e.tx * 16 + 8 - cx, y = e.ty * 16 + 2 - cy;
      ctx.globalAlpha = Math.min(0.9, (0.3 + dark) * (0.75 + 0.25 * Math.sin(G.t * 2)));
      ctx.drawImage(px.glow(G.save.own ? '255,220,140' : '120,240,255'), x - 20, y - 20, 40, 40);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function drawParticles(cx, cy) {
    for (const q of parts) {
      const x = Math.round(q.x - cx), y = Math.round(q.y - cy);
      switch (q.kind) {
        case 'snow': ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, q.s > 60 ? 2 : 1, q.s > 60 ? 2 : 1); break;
        case 'leaf': ctx.fillStyle = q.s > 50 ? '#d98b2b' : '#6fbf4a'; if (Math.sin(G.t * 4 + q.s) > 0) ctx.fillRect(x, y, 2, 1); else ctx.fillRect(x, y, 1, 2); break;
        case 'petal': ctx.fillStyle = q.s > 66 ? '#ffffff' : q.s > 33 ? '#ffd0e1' : '#ffe680'; ctx.fillRect(x, y, 2, 1); break;
        case 'sand': ctx.fillStyle = 'rgba(255,214,160,0.7)'; ctx.fillRect(x, y, 2, 1); break;
        case 'dust': ctx.fillStyle = 'rgba(205,195,175,0.55)'; ctx.fillRect(x, y, 1, 1); break;
        case 'mote': ctx.fillStyle = 'rgba(255,236,190,0.6)'; ctx.fillRect(x, y, 1, 1); break;
        case 'firefly': {
          const a = 0.5 + 0.5 * Math.sin(G.t * 3 + q.s);
          ctx.fillStyle = 'rgba(220,255,120,' + a.toFixed(2) + ')';
          ctx.fillRect(x, y, 1, 1);
          ctx.globalAlpha = a * 0.35; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); ctx.globalAlpha = 1;
          break;
        }
        case 'spark': {
          const a = Math.sin(G.t * 2 + q.s);
          if (a > 0.6) { ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')'; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
          break;
        }
        case 'token': {
          const a = 0.4 + 0.6 * Math.abs(Math.sin(G.t * 1.5 + q.s)), sz = q.s > 70 ? 2 : 1;
          ctx.fillStyle = 'rgba(140,245,255,' + a.toFixed(2) + ')';
          ctx.fillRect(x, y, sz, sz);
          break;
        }
        case 'bit': // um "1" ou um "0" subindo
          ctx.fillStyle = 'rgba(255,236,170,0.55)';
          if (q.s > 50) ctx.fillRect(x, y, 1, 3);
          else { ctx.fillRect(x, y, 2, 1); ctx.fillRect(x, y + 2, 2, 1); ctx.fillRect(x - 1, y + 1, 1, 1); ctx.fillRect(x + 2, y + 1, 1, 1); }
          break;
        case 'fog': ctx.globalAlpha = 0.5; ctx.drawImage(px.puff(), x - 32, y - 16); ctx.globalAlpha = 1; break;
      }
    }
  }
  function drawBursts(cx, cy) {
    for (const b of bursts) {
      ctx.globalAlpha = Math.max(0, 1 - b.t / b.life);
      ctx.fillStyle = b.c;
      ctx.fillRect(Math.round(b.x - cx), Math.round(b.y - cy), 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  function drawMarkers(cx, cy) {
    const bob = Math.round(Math.sin(G.t * 4) * 1.5), s = G.save;
    for (const e of world.interact) {
      let ch = null;
      if (e.kind === 'npc' && e.role === 'guardiao' && !s.talked.includes(e.reg.id) && !s.keys.includes(e.reg.id)) ch = '?';
      else if (e.kind === 'capsule' && s.keys.includes(e.reg.id) && !s.opened.includes(e.reg.id)) ch = '!';
      if (!ch) continue;
      const x = e.tx * 16 + 3 - cx, y = e.ty * 16 - (e.kind === 'npc' ? 18 : 16) - cy + bob;
      if (x < -16 || y < -16 || x > VW || y > VH) continue;
      ctx.drawImage(px.bubble(ch), x, y);
    }
  }

  /* ------------------------------------------------------------ ganchos de teste (console) */
  G.debug = {
    near(kind, id) {
      const e = world.interact.find((x) => x.kind === kind && x.reg.id === id && (kind !== 'npc' || x.role === 'guardiao'));
      if (!e) return false;
      for (const [dx, dy, dir] of [[0, 1, 'up'], [-1, 0, 'right'], [1, 0, 'left'], [0, -1, 'down']]) {
        const tx = e.tx + dx, ty = e.ty + dy;
        if (!world.tileSolid(tx, ty) && world.reach[ty * world.W + tx]) {
          G.player.x = tx * 16 + 8; G.player.y = ty * 16 + 14; G.player.dir = dir; snapCam();
          return true;
        }
      }
      return false;
    },
    info: () => ({ state: G.state, region: curRegion >= 0 ? D.regioes[curRegion].id : null, target: target ? target.nome || target.titulo || target.kind : null, x: Math.round(G.player.x), y: Math.round(G.player.y), view: [VW, VH] })
  };

  // dá tempo para o título pintar antes de gerar o mundo (bloqueia ~0,3 s)
  const boot = (hot) => setTimeout(() => start(hot), 30);
  if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(boot);
  else boot(window.claude && window.claude.hot ? window.claude.hot.data : null);
})();
