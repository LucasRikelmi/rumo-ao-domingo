/* ==========================================================================
   Rumo ao Domingo · audio.js
   Efeitos e trilha 100% sintetizados com Web Audio (nenhum arquivo de som).
   A trilha é gerada por região: escala, andamento e timbre próprios, com
   melodia em passeio aleatório determinístico (sempre a mesma por região).
   Modos: 2 = tudo, 1 = só efeitos, 0 = mudo.
   ========================================================================== */
(function () {
  'use strict';
  const CT = window.CT;
  const A = (CT.audio = { mode: 2, ctx: null });
  let master = null, sfx = null, mus = null, theme = null, seq = null, step = 0, nextT = 0;

  A.setMode = function (m) {
    A.mode = m;
    if (!master) return;
    sfx.gain.value = m >= 1 ? 0.9 : 0;
    mus.gain.value = m >= 2 ? 0.55 : 0;
  };
  A.cycle = function () { A.setMode((A.mode + 2) % 3); return A.mode; };

  // contexto só pode nascer depois de um gesto do usuário (política de autoplay)
  A.unlock = function () {
    if (!A.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        A.ctx = new AC();
        master = A.ctx.createGain(); master.gain.value = 0.6; master.connect(A.ctx.destination);
        sfx = A.ctx.createGain(); mus = A.ctx.createGain();
        sfx.connect(master); mus.connect(master);
        A.setMode(A.mode);
      } catch (e) { A.ctx = null; return; }
    }
    if (A.ctx.state === 'suspended') A.ctx.resume().catch(() => {});
  };
  A.pause = () => { if (A.ctx && A.ctx.state === 'running') A.ctx.suspend().catch(() => {}); };

  function tone(f, t, d, type, v, dest, f2) {
    const c = A.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + d + 0.03);
  }
  const ok = () => A.ctx && A.ctx.state === 'running' && A.mode >= 1;
  const now = () => A.ctx.currentTime;

  A.blip = () => { if (ok()) tone(520 + Math.random() * 60, now(), 0.035, 'square', 0.03, sfx); };
  A.select = () => { if (ok()) tone(880, now(), 0.05, 'square', 0.035, sfx); };
  A.pick = () => { if (!ok()) return; const t = now(); tone(988, t, 0.08, 'square', 0.045, sfx); tone(1480, t + 0.07, 0.14, 'square', 0.045, sfx); };
  A.key = () => { if (!ok()) return; const t = now(); [659, 831, 988, 1319].forEach((f, i) => tone(f, t + i * 0.07, 0.18, 'triangle', 0.09, sfx)); };
  A.open = () => { if (!ok()) return; const t = now(); [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.1, 0.35, 'triangle', 0.1, sfx)); tone(1568, t + 0.55, 0.7, 'sine', 0.06, sfx); };
  A.deny = () => { if (!ok()) return; const t = now(); tone(196, t, 0.12, 'square', 0.035, sfx, 150); tone(147, t + 0.12, 0.2, 'square', 0.035, sfx, 110); };

  // temas por região: tônica MIDI, escala (semitons), andamento e timbre (chave = bioma).
  // Mosteiro em modo dórico, lento, como cantochão; os lugares hackers vão ficando mais vivos;
  // o Santuário do Domingo fecha em lídio, luminoso.
  const TH = {
    mosteiro:   { root: 50, sc: [0, 2, 3, 5, 7, 9, 10], bpm: 58, lead: 'sine', seed: 101 },     // Mosteiro da Sexta-feira
    helsinki:   { root: 52, sc: [0, 3, 5, 7, 10], bpm: 70, lead: 'triangle', seed: 102 },       // Helsinki, inverno de 1991
    mit:        { root: 64, sc: [0, 2, 4, 7, 9], bpm: 122, lead: 'square', seed: 103 },         // MIT, paixão
    jardins:    { root: 62, sc: [0, 2, 4, 5, 7, 9, 11], bpm: 76, lead: 'sine', seed: 104 },     // Jardins do Tempo Livre
    vale:       { root: 60, sc: [0, 2, 4, 7, 9], bpm: 100, lead: 'triangle', seed: 105 },       // Vale do Silício
    academia:   { root: 57, sc: [0, 2, 3, 5, 7, 9, 10], bpm: 84, lead: 'triangle', seed: 106 }, // Academia de Platão
    belgrado:   { root: 59, sc: [0, 1, 3, 5, 7, 8, 10], bpm: 92, lead: 'square', seed: 107 },   // Rádio B92, Belgrado
    longoagora: { root: 55, sc: [0, 2, 4, 7, 9], bpm: 60, lead: 'sine', seed: 108 },            // Bosque do Longo Agora
    berkeley:   { root: 53, sc: [0, 2, 3, 5, 7, 8, 10], bpm: 104, lead: 'square', seed: 109 },  // Berkeley, Castells
    homebrew:   { root: 57, sc: [0, 2, 3, 5, 7, 8, 11], bpm: 64, lead: 'triangle', seed: 110 }, // Garagem do Homebrew
    santuario:  { root: 65, sc: [0, 2, 4, 6, 7, 9, 11], bpm: 80, lead: 'sine', seed: 111 }      // Santuário do Domingo
  };
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function gen(th) {
    const r = CT.px.rng(th.seed * 7919 + 13), mel = [];
    let d = 2;
    for (let i = 0; i < 32; i++) {
      if (i % 4 !== 0 && r() < 0.28) { mel.push(null); continue; }
      d += [-2, -1, -1, 0, 1, 1, 2][(r() * 7) | 0];
      d = Math.max(0, Math.min(th.sc.length * 2 - 1, d));
      mel.push(d);
    }
    return mel;
  }
  A.setTheme = function (id) {
    const th = TH[id];
    if (!th || theme === th) return;
    theme = th; seq = gen(th); step = 0;
    if (A.ctx) nextT = Math.max(nextT, A.ctx.currentTime + 0.12);
  };
  // agendador com antecedência curta (chamado a cada quadro)
  A.update = function () {
    if (!A.ctx || A.ctx.state !== 'running' || A.mode < 2 || !theme) return;
    const c = A.ctx, dur = 60 / theme.bpm / 2;
    if (nextT < c.currentTime) nextT = c.currentTime + 0.05;
    while (nextT < c.currentTime + 0.25) {
      const i = step % seq.length, d = seq[i];
      if (d !== null) {
        const oct = Math.floor(d / theme.sc.length), deg = theme.sc[d % theme.sc.length];
        tone(midi(theme.root + 12 * oct + deg), nextT, dur * 0.9, theme.lead, theme.lead === 'square' ? 0.016 : 0.04, mus);
      }
      if (i % 4 === 0) tone(midi(theme.root - 24 + (Math.floor(i / 8) % 2 ? 7 : 0)), nextT, dur * 3.6, 'triangle', 0.055, mus);
      nextT += dur; step++;
    }
  };
})();
