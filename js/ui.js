/* ==========================================================================
   Rumo ao Domingo · ui.js
   Tudo o que é DOM: HUD, faixas de região, diálogo com efeito de máquina
   de escrever, quiz, modais (cápsula, mapa, álbum, ajuda, altar).
   Texto vindo de dados ou do jogador entra sempre via textContent.
   ========================================================================== */
(function () {
  'use strict';
  const CT = window.CT, D = CT.data;
  const $ = (id) => document.getElementById(id);
  const ui = (CT.ui = {});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let G = null;

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  };
  const pad2 = (n) => String(n).padStart(2, '0');
  const fmtDate = (ts) => new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const fmtFull = (ts) => new Date(ts).toLocaleString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  /* ------------------------------------------------------------ inicialização */
  ui.init = function (game) {
    G = game;
    document.querySelectorAll('[data-ico]').forEach((s) => s.appendChild(CT.px.icon(s.dataset.ico)));
    const emb = $('t-emblem');
    if (emb) emb.appendChild(sunEmblem());
    const hudBtn = (id, fn) => $(id).addEventListener('click', (e) => { e.currentTarget.blur(); fn(); });
    hudBtn('b-map', () => G.toggle('map'));
    hudBtn('b-album', () => G.toggle('album'));
    hudBtn('b-help', () => G.toggle('help'));
    hudBtn('b-sound', () => G.cycleSound());
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => ui.closeModal()));
    document.querySelectorAll('.modal').forEach((m) => m.addEventListener('pointerdown', (e) => { if (e.target === m) ui.closeModal(); }));
    $('dialog').addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); ui.dlgAdvance(); });
    $('cap-copy').addEventListener('click', () => copyText($('cap-code').textContent, $('cap-copy'), $('cap-code')));
    $('seal-form').addEventListener('submit', onSeal);
    $('own-msg').addEventListener('input', () => $('own-msg').removeAttribute('aria-invalid'));
    armConfirm($('h-reset'), 'Apagar mesmo?', () => G.reset());
    $('t-start').addEventListener('click', () => G.begin(false));
    armConfirm($('t-new'), 'Apagar progresso?', () => G.begin(true));
    $('t-year').textContent = G.year;
    $('t-start').disabled = false;
  };

  // sol nascendo sobre o horizonte, desenhado pixel a pixel (24 x 16)
  function sunEmblem() {
    const c = document.createElement('canvas'); c.width = 24; c.height = 16;
    const g = c.getContext('2d');
    const put = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    for (let y = 0; y < 16; y++) for (let x = 0; x < 24; x++) {
      const dx = x - 11.5, dy = y - 12, d = Math.hypot(dx, dy);
      if (y > 12) continue;
      if (d < 5.2) put(x, y, d < 3 ? '#fff3c4' : '#ffcf6e');
      else if (d < 9.5 && d > 6.6 && (Math.round(Math.atan2(dy, dx) * 8 / Math.PI) % 2 === 0)) put(x, y, '#ffb347');
    }
    g.fillStyle = '#c8f7b4'; g.fillRect(0, 13, 24, 1);
    g.fillStyle = '#3d5a34'; g.fillRect(2, 15, 20, 1);
    c.setAttribute('aria-hidden', 'true');
    return c;
  }

  // botão que pede um segundo clique para confirmar (sem confirm(), que é bloqueado em iframes)
  function armConfirm(btn, label, fn) {
    let armed = 0, orig = '';
    const disarm = () => { armed = 0; btn.textContent = orig; btn.classList.remove('warn'); };
    btn.addEventListener('click', () => {
      if (armed && Date.now() - armed < 4000) { disarm(); fn(); return; }
      orig = btn.textContent; armed = Date.now();
      btn.textContent = label; btn.classList.add('warn');
      setTimeout(() => { if (armed && Date.now() - armed >= 3900) disarm(); }, 4100);
    });
  }

  function copyText(text, btn, selectEl) {
    const orig = btn.dataset.lbl || btn.textContent;
    btn.dataset.lbl = orig;
    const done = (msg) => { btn.textContent = msg; setTimeout(() => (btn.textContent = orig), 1800); };
    const fallback = () => {
      if (selectEl) { const r = document.createRange(); r.selectNodeContents(selectEl); const s = getSelection(); s.removeAllRanges(); s.addRange(r); done('Selecionado'); }
      else done('Não foi possível');
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done('Copiado'), fallback);
      else fallback();
    } catch (e) { fallback(); }
  }

  /* ------------------------------------------------------------ HUD */
  ui.hud = function (r) {
    if (r) { $('hud-region').textContent = r.nome; $('hud-tech').textContent = r.tech + ' · ' + r.ano; }
    $('hud-caps').textContent = G.save.opened.length + '/' + D.regioes.length;
    $('hud-frags').textContent = G.save.frags.length + '/' + G.fragTotal;
    // dia da semana: sexta (0-4 cápsulas), sábado (5-10), domingo (todas)
    const n = G.save.opened.length, tot = D.regioes.length;
    const dia = G.save.done || n >= tot ? 'Domingo' : n >= 5 ? 'Sábado' : 'Sexta-feira';
    const box = $('hud-day');
    if (box) {
      box.textContent = '';
      box.appendChild(el('span', null, dia));
      for (let k = 0; k < tot; k++) box.appendChild(el('i', k < n ? 'on' : null));
      box.setAttribute('aria-label', dia + ': ' + n + ' de ' + tot + ' cápsulas abertas');
    }
  };
  ui.setSound = function (mode) {
    const s = $('b-sound-ico');
    s.textContent = '';
    s.appendChild(CT.px.icon('som' + mode));
    $('b-sound-lbl').textContent = ['Mudo', 'Efeitos', 'Som'][mode];
    $('b-sound').setAttribute('aria-label', 'Som: ' + ['mudo', 'só efeitos', 'música e efeitos'][mode]);
  };

  let bannerT = 0;
  ui.banner = function (t, s, big) {
    const b = $('banner');
    $('banner-t').textContent = t;
    $('banner-s').textContent = s || '';
    b.className = '';
    void b.offsetWidth;
    b.className = big ? 'show big' : 'show';
    clearTimeout(bannerT);
    bannerT = setTimeout(() => (b.className = ''), big ? 3700 : 2700);
  };

  let toastT = 0;
  ui.toast = function (title, text) {
    const t = $('toast');
    t.textContent = '';
    t.append(el('b', null, title), el('span', null, text));
    t.hidden = false;
    t.classList.remove('in'); void t.offsetWidth; t.classList.add('in');
    clearTimeout(toastT);
    toastT = setTimeout(() => (t.hidden = true), 7000);
  };

  let lastPrompt = '';
  ui.prompt = function (verb, what) {
    const key = verb ? verb + '|' + what : '';
    if (key === lastPrompt) return;
    lastPrompt = key;
    const p = $('prompt'), a = $('btn-a');
    if (!verb) { p.hidden = true; $('btn-a-lbl').textContent = ''; a.classList.remove('live'); return; }
    p.hidden = false;
    p.textContent = '';
    p.append(el('kbd', null, 'E'), document.createTextNode(verb + ': ' + what));
    $('btn-a-lbl').textContent = verb;
    a.classList.add('live');
  };

  ui.flash = function () {
    if (reduced) return;
    const f = $('flash');
    f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  };

  /* ------------------------------------------------------------ título */
  ui.showTitle = function (hasSave) {
    $('title').hidden = false;
    $('hud').hidden = true;
    $('t-start').textContent = hasSave ? 'Continuar' : 'Começar';
    $('t-new').hidden = !hasSave;
    setTimeout(() => $('t-start').focus({ preventScroll: true }), 60);
  };
  ui.hideTitle = function () { $('title').hidden = true; $('hud').hidden = false; $('game').focus({ preventScroll: true }); };
  ui.fatal = function (msg) {
    $('t-start').disabled = true;
    $('t-start').textContent = 'Erro';
    $('t-sub').textContent = msg;
  };

  /* ------------------------------------------------------------ diálogo */
  const dlg = { pages: [], i: 0, shown: 0, full: '', acc: 0, done: null, choices: null, sel: 0, open: false };
  ui.dialog = function (pages, done) {
    dlg.pages = pages.slice(); dlg.i = 0; dlg.done = done || null; dlg.open = true;
    $('dialog').hidden = false;
    showPage();
  };
  function showPage() {
    const p = dlg.pages[dlg.i], nm = $('dlg-name');
    nm.textContent = p.name || '';
    nm.hidden = !p.name;
    dlg.full = p.text; dlg.shown = reduced ? p.text.length : 0; dlg.acc = 0; dlg.choices = null;
    $('dlg-text').textContent = dlg.full.slice(0, dlg.shown);
    const box = $('dlg-choices');
    box.textContent = ''; box.hidden = true;
    $('dlg-next').hidden = true;
    $('sr').textContent = (p.name ? p.name + ': ' : '') + p.text;
    if (dlg.shown >= dlg.full.length) finishPage();
  }
  function finishPage() {
    dlg.shown = dlg.full.length;
    $('dlg-text').textContent = dlg.full;
    const p = dlg.pages[dlg.i];
    if (!p.choices) { $('dlg-next').hidden = false; return; }
    const box = $('dlg-choices');
    box.hidden = false;
    dlg.choices = p.choices;
    p.choices.forEach((c, k) => {
      const b = el('button', 'choice');
      b.type = 'button';
      b.append(el('b', null, k + 1), document.createTextNode(c));
      b.addEventListener('click', () => choose(k));
      b.addEventListener('pointerenter', () => setSel(k));
      box.appendChild(b);
    });
    setSel(0);
  }
  function setSel(k) { dlg.sel = k; Array.from($('dlg-choices').children).forEach((b, j) => b.classList.toggle('sel', j === k)); }
  function choose(k) {
    const p = dlg.pages[dlg.i];
    if (!p || !p.choices || dlg.shown < dlg.full.length) return;
    CT.audio.select();
    const more = p.onChoice ? p.onChoice(k) : null;
    if (more && more.length) dlg.pages.splice(dlg.i + 1, 0, ...more);
    nextPage();
  }
  function nextPage() {
    dlg.i++;
    if (dlg.i >= dlg.pages.length) { ui.closeDialog(); return; }
    showPage();
  }
  ui.dlgUpdate = function (dt) {
    if (!dlg.open || dlg.shown >= dlg.full.length) return;
    dlg.acc += dt * 55;
    const n = Math.floor(dlg.acc);
    if (n <= 0) return;
    dlg.acc -= n;
    const prev = dlg.shown;
    dlg.shown = Math.min(dlg.full.length, dlg.shown + n);
    $('dlg-text').textContent = dlg.full.slice(0, dlg.shown);
    if (Math.floor(prev / 3) !== Math.floor(dlg.shown / 3)) CT.audio.blip();
    if (dlg.shown >= dlg.full.length) finishPage();
  };
  ui.dlgAdvance = function () {
    if (!dlg.open) return;
    if (dlg.shown < dlg.full.length) { finishPage(); return; }
    if (dlg.choices) { choose(dlg.sel); return; }
    CT.audio.select();
    nextPage();
  };
  ui.dlgKey = function (k) {
    if (!dlg.open || !dlg.choices || dlg.shown < dlg.full.length) return false;
    const n = dlg.choices.length;
    if (k === 'up') { setSel((dlg.sel + n - 1) % n); return true; }
    if (k === 'down') { setSel((dlg.sel + 1) % n); return true; }
    if (typeof k === 'number' && k >= 1 && k <= n) { choose(k - 1); return true; }
    return false;
  };
  ui.closeDialog = function () {
    dlg.open = false;
    $('dialog').hidden = true;
    const cb = dlg.done;
    dlg.done = null;
    G.onDialogClosed();
    if (cb) cb();
  };
  ui.dialogOpen = () => dlg.open;

  /* ------------------------------------------------------------ modais */
  let openId = null, onClose = null;
  ui.openModal = function (id, cb) {
    if (openId) shut(false);
    openId = id; onClose = cb || null;
    const m = $(id);
    m.hidden = false;
    const f = m.querySelector('[data-close]');
    if (f) f.focus({ preventScroll: true });
    G.onModal(true);
  };
  function shut(notify) {
    $(openId).hidden = true;
    openId = null;
    const cb = onClose;
    onClose = null;
    if (notify) G.onModal(false);
    if (cb) cb();
    $('game').focus({ preventScroll: true });
  }
  ui.closeModal = function () { if (openId) shut(true); };
  ui.modalOpen = () => openId;

  /* ---- cápsula ---- */
  const STAMP = { acertou: 'Acertou', errou: 'Errou', meio: 'Meio a meio' };
  ui.showCapsule = function (r, first, cb) {
    const c = r.capsula, y = G.year, ord = G.chrono.indexOf(r.id) + 1;
    $('cap-num').textContent = 'Cápsula ' + pad2(ord) + ' de ' + D.regioes.length + ' · ' + r.nome;
    $('cap-tech').textContent = r.tech;
    $('cap-dates').textContent = 'Selada em ' + r.lacre + '. Aberta em ' + y + ', depois de ' + (y - r.ano) + ' anos.';
    $('cap-seal').textContent = r.ano;
    const L = $('cap-letter');
    L.textContent = '';
    c.carta.texto.forEach((t) => L.appendChild(el('p', null, t)));
    $('cap-sig').textContent = c.carta.autor + ', ' + c.carta.papel + ' · ' + c.carta.data;
    const ol = $('cap-line');
    ol.textContent = '';
    c.linha.forEach(([a, t]) => { const li = el('li'); li.append(el('b', null, a < 0 ? -a + ' a.C.' : a), el('span', null, t)); ol.appendChild(li); });
    $('cap-art-t').textContent = 'Artefato: ' + c.artefato.titulo;
    $('cap-code').textContent = c.artefato.codigo;
    const ul = $('cap-pred');
    ul.textContent = '';
    c.previsoes.forEach(([t, st, n]) => { const li = el('li', 'pv ' + st); li.append(el('span', 'stamp', STAMP[st]), el('q', null, t), el('small', null, n)); ul.appendChild(li); });
    const inv = $('cap-inv');
    inv.textContent = '';
    c.inventario.forEach((t) => inv.appendChild(el('li', null, t)));
    // o que o livro diz (paráfrase) e de onde vêm os fatos
    const lv = $('cap-book');
    lv.textContent = '';
    if (r.livro) {
      lv.appendChild(el('p', 'src', r.livro.onde));
      r.livro.resumo.forEach((t) => lv.appendChild(el('p', null, t)));
    }
    const fo = $('cap-src');
    fo.textContent = '';
    (r.fontes || []).forEach(([t, url]) => fo.appendChild(ui.link(t, url)));
    const m = $('m-capsule');
    m.style.setProperty('--accent', r.cor);
    m.classList.toggle('first', !!first);
    ui.openModal('m-capsule', cb);
    m.querySelector('.cap-body').scrollTop = 0;
  };

  // link externo seguro: só https, abre em nova aba sem referrer
  ui.link = function (t, url) {
    const li = el('li');
    if (/^https:\/\//.test(url)) {
      const a = el('a', null, t);
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      li.appendChild(a);
    } else li.textContent = t;
    return li;
  };

  /* ---- mapa: a rede, desenhada como o diagrama da ARPANET de 1969 ----
     Cada região é um nó (círculo) e cada trilha de D.conexoes é um enlace em linha reta.
     O relevo do mundo fica apagado por baixo; regiões não visitadas ficam na névoa. */
  ui.showMap = function () {
    const w = CT.world, cv = $('map-cv'), S = 6, seen = new Set(G.save.seen), opened = new Set(G.save.opened);
    cv.width = w.W * S; cv.height = w.H * S;
    const g = cv.getContext('2d');
    g.fillStyle = '#07100a'; g.fillRect(0, 0, cv.width, cv.height);
    g.save(); g.globalAlpha = 0.2; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(w.canvas, 0, 0, cv.width, cv.height); g.restore();
    g.fillStyle = 'rgba(7,16,10,0.88)';
    for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) if (!seen.has(D.regioes[w.region[y * w.W + x]].id)) g.fillRect(x * S, y * S, S, S);
    g.strokeStyle = 'rgba(125,255,154,0.07)'; g.lineWidth = 1;
    g.beginPath();
    for (let x = 0; x <= cv.width; x += 4 * S) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, cv.height); }
    for (let y = 0; y <= cv.height; y += 4 * S) { g.moveTo(0, y + 0.5); g.lineTo(cv.width, y + 0.5); }
    g.stroke();
    const ctr = (r) => [(r.centro[0] + 0.5) * S, (r.centro[1] + 0.5) * S];
    const links = {};
    D.conexoes.forEach(([a, b]) => {
      (links[a] = links[a] || []).push(b); (links[b] = links[b] || []).push(a);
      const ka = seen.has(a), kb = seen.has(b);
      if (!ka && !kb) return;
      const [x1, y1] = ctr(G.reg(a)), [x2, y2] = ctr(G.reg(b));
      g.setLineDash(ka && kb ? [] : [7, 7]);
      g.strokeStyle = ka && kb ? 'rgba(125,255,154,0.8)' : 'rgba(125,255,154,0.32)';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    });
    g.setLineDash([]);
    D.regioes.forEach((r) => {
      const [x, y] = ctr(r), k = seen.has(r.id), o = opened.has(r.id);
      g.lineWidth = 3;
      g.fillStyle = o ? '#ffb347' : '#07100a';
      g.strokeStyle = o ? '#ffe0a8' : k ? '#7dff9a' : 'rgba(125,255,154,0.32)';
      g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill(); g.stroke();
      if (k) { g.fillStyle = o ? '#3a2408' : '#7dff9a'; g.fillRect(x - 4, y - 4, 8, 8); } // o "hospedeiro" ligado ao nó
    });
    const lab = $('map-labels');
    lab.textContent = '';
    const pos = (x, y, e) => { e.style.left = (x / w.W) * 100 + '%'; e.style.top = (y / w.H) * 100 + '%'; return e; };
    D.regioes.forEach((r) => {
      const known = seen.has(r.id);
      lab.appendChild(pos(r.centro[0] + 0.5, r.centro[1] - 3.2, el('span', 'map-lbl' + (known ? '' : ' unk'), known ? r.nome : '???')));
      if (known && !opened.has(r.id)) { const e = w.capsuleOf[r.id]; lab.appendChild(pos(e.tx + 0.5, e.ty + 0.5, el('i', 'map-cap closed'))); }
    });
    lab.appendChild(pos(G.player.x / 16, (G.player.y - 6) / 16, el('i', 'map-you')));
    // a mesma rede em texto, para leitor de tela
    const list = $('map-list');
    list.textContent = '';
    D.regioes.filter((r) => seen.has(r.id)).forEach((r) => {
      const viz = (links[r.id] || []).map((id) => (seen.has(id) ? G.reg(id).nome : 'região não visitada'));
      list.appendChild(el('li', null, r.nome + (opened.has(r.id) ? ' (cápsula aberta)' : ' (cápsula lacrada)') + '. Ligada a: ' + viz.join('; ') + '.'));
    });
    $('map-sum').textContent = seen.size + ' de ' + D.regioes.length + ' nós visitados · ' + opened.size + ' cápsulas abertas';
    ui.openModal('m-map');
  };

  /* ---- álbum (linha do tempo das cápsulas) ---- */
  ui.showAlbum = function () {
    const list = $('album-list');
    list.textContent = '';
    G.chrono.forEach((id) => {
      const r = G.reg(id), open = G.save.opened.includes(id), seen = G.save.seen.includes(id);
      const li = el('li', 'card' + (open ? ' open' : seen ? '' : ' unk'));
      li.style.setProperty('--accent', r.cor);
      li.append(
        el('b', 'yr', open || seen ? r.ano : '????'),
        el('strong', null, open || seen ? r.tech : '???'),
        el('span', null, seen ? r.nome : 'Região ainda não visitada'),
        el('em', 'stamp' + (open ? ' ok' : ''), open ? 'Aberta' : 'Lacrada')
      );
      if (open) { const b = el('button', 'btn small', 'Ler de novo'); b.type = 'button'; b.addEventListener('click', () => ui.showCapsule(r)); li.appendChild(b); }
      list.appendChild(li);
    });
    const own = G.save.own, li = el('li', 'card own' + (own ? ' open' : ''));
    li.append(
      el('b', 'yr', own ? new Date(own.abreEm).getFullYear() : '20??'),
      el('strong', null, 'Sua cápsula'),
      el('span', null, own ? (Date.now() >= own.abreEm ? 'Pronta para abrir.' : 'Abre em ' + fmtDate(own.abreEm) + '.') : D.textos.vazia),
      el('em', 'stamp' + (own ? ' ok' : ''), own ? 'Lacrada' : 'Vazia')
    );
    if (own) { const b = el('button', 'btn small', 'Ver'); b.type = 'button'; b.addEventListener('click', () => ui.showSeal()); li.appendChild(b); }
    list.appendChild(li);
    $('album-sum').textContent = G.save.opened.length + ' de ' + D.regioes.length + ' cápsulas abertas · ' + G.save.frags.length + ' de ' + G.fragTotal + ' fragmentos';
    ui.openModal('m-album');
  };

  /* ---- ajuda ---- */
  ui.showHelp = function () {
    $('help-save').textContent = G.storageOk
      ? 'O progresso fica salvo só neste navegador (localStorage).'
      : 'Este navegador bloqueou o armazenamento local: o progresso some ao fechar a página.';
    ui.openModal('m-help');
  };

  /* ---- Altar: a cápsula do jogador ---- */
  let sealTimer = 0;
  ui.showSeal = function () { renderSeal(); ui.openModal('m-seal', () => clearInterval(sealTimer)); };
  function renderSeal() {
    clearInterval(sealTimer);
    const own = G.save.own, form = $('seal-form'), view = $('seal-view');
    form.hidden = !!own;
    view.hidden = !own;
    if (!own) return;
    view.textContent = '';
    const ready = Date.now() >= own.abreEm;
    const head = el('div', 'own-head'), info = el('div');
    info.append(
      el('p', 'own-t', own.nome ? 'Cápsula de ' + own.nome : 'Sua cápsula'),
      el('p', null, 'Lacrada em ' + fmtFull(own.lacradaEm) + '.'),
      el('p', null, (ready ? 'Liberada desde ' : 'Abre em ') + fmtFull(own.abreEm) + '.')
    );
    head.append(el('div', 'seal', new Date(own.lacradaEm).getFullYear()), info);
    view.appendChild(head);
    if (!ready) {
      const cd = el('p', 'countdown');
      view.appendChild(cd);
      const tick = () => {
        const ms = own.abreEm - Date.now();
        if (ms <= 0) { renderSeal(); return; }
        const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
        cd.textContent = (d ? d + (d === 1 ? ' dia, ' : ' dias, ') : '') + pad2(h) + ':' + pad2(m) + ':' + pad2(s % 60);
      };
      tick();
      sealTimer = setInterval(tick, 1000);
      view.appendChild(el('p', 'fine', 'O conteúdo fica lacrado até a data. Fica guardado só neste navegador: limpar os dados do site apaga a cápsula.'));
    } else if (!own.aberta) {
      const b = el('button', 'btn big', 'Abrir cápsula');
      b.type = 'button';
      b.addEventListener('click', () => { own.aberta = Date.now(); G.persist(); CT.audio.open(); ui.flash(); renderSeal(); });
      view.appendChild(b);
    } else {
      const letter = el('div', 'own-letter');
      letter.append(el('h3', null, 'Mensagem'), el('p', null, own.msg));
      if (own.prev && own.prev.length) {
        letter.appendChild(el('h3', null, 'Previsões'));
        const ul = el('ul');
        own.prev.forEach((p) => ul.appendChild(el('li', null, p)));
        letter.appendChild(ul);
      }
      letter.appendChild(el('p', 'fine', 'Aberta em ' + fmtFull(own.aberta) + '. Hora de conferir as previsões com o presente.'));
      view.appendChild(letter);
    }
    // mural: compartilhar a ideia como issue pública (só para quem zerou)
    const mu = el('div', 'mural-box');
    mu.append(el('h3', null, 'Mural de ideias'), el('p', null, 'Quer que outras pessoas vejam a sua ideia? O botão abre um formulário no GitHub já preenchido. Para publicar é preciso conta no GitHub, e o seu usuário aparece no mural. A ideia entra depois de passar por moderação.'));
    const mrow = el('div', 'row');
    const share = el('a', 'btn small', 'Compartilhar no mural');
    share.href = ui.muralUrl(own); share.target = '_blank'; share.rel = 'noopener noreferrer';
    const ver = el('a', 'btn small ghost', 'Ver o mural');
    ver.href = D.mural.pagina; ver.target = '_blank'; ver.rel = 'noopener';
    mrow.append(share, ver);
    mu.appendChild(mrow);
    view.appendChild(mu);
    const row = el('div', 'row');
    const cp = el('button', 'btn small', 'Copiar como JSON');
    cp.type = 'button';
    cp.addEventListener('click', () => copyText(JSON.stringify(own, null, 2), cp, null));
    const del = el('button', 'btn small ghost', 'Quebrar o lacre e apagar');
    del.type = 'button';
    armConfirm(del, 'Confirmar exclusão', () => { G.save.own = null; G.persist(); renderSeal(); });
    row.append(cp, del);
    view.appendChild(row);
  }
  // URL de issue já preenchida (campos do formulário .github/ISSUE_TEMPLATE/ideia.yml)
  ui.muralUrl = function (own) {
    const M = D.mural, q = new URLSearchParams();
    q.set('template', M.template);
    q.set('title', '[Ideia] ' + own.msg.split('\n')[0].slice(0, 60));
    if (own.nome) q.set('nome', own.nome);
    q.set('ideia', own.msg);
    if (own.prev && own.prev.length) q.set('previsoes', own.prev.join('\n'));
    return 'https://github.com/' + M.repo + '/issues/new?' + q.toString();
  };
  function onSeal(e) {
    e.preventDefault();
    const msgEl = $('own-msg'), msg = msgEl.value.trim();
    if (!msg) { msgEl.setAttribute('aria-invalid', 'true'); msgEl.focus(); return; }
    const anos = Number($('own-when').value), now = Date.now();
    let abre;
    if (anos === 0) abre = now + 60 * 1000;
    else { const d = new Date(now); d.setFullYear(d.getFullYear() + anos); abre = d.getTime(); }
    G.save.own = {
      v: 1,
      nome: $('own-name').value.trim().slice(0, 40),
      msg: msg.slice(0, 600),
      prev: ['own-p1', 'own-p2', 'own-p3'].map((id) => $(id).value.trim().slice(0, 120)).filter(Boolean),
      lacradaEm: now, abreEm: abre, aberta: null
    };
    G.persist();
    CT.audio.open();
    ui.flash();
    $('seal-form').reset();
    renderSeal();
  }
})();
