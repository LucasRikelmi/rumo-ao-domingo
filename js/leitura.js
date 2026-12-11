/* ==========================================================================
   Rumo ao Domingo · leitura.js
   Monta o modo leitura a partir do mesmo data.js do jogo, para o conteúdo
   nunca divergir. Só DOM semântico; texto sempre via textContent.
   ========================================================================== */
(function () {
  'use strict';
  const D = window.CT.data;
  const $ = (id) => document.getElementById(id);
  const el = (tag, attrs, text) => {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  };
  const SELO = { acertou: 'Acertou', errou: 'Errou', meio: 'Em parte' };
  const anoTxt = (a) => (a < 0 ? -a + ' a.C.' : String(a));

  const sumario = $('sumario'), raiz = $('regioes');

  D.regioes.forEach((r, n) => {
    const id = 'r-' + r.id, c = r.capsula, g = r.guardiao;
    const li = el('li');
    li.appendChild(el('a', { href: '#' + id }, r.nome + ' (' + r.tech + ')'));
    sumario.appendChild(li);

    const sec = el('section', { id, 'aria-labelledby': id + '-h', class: 'regiao' });
    sec.style.setProperty('--cor', r.cor);
    sec.appendChild(el('h2', { id: id + '-h' }, (n + 1) + '. ' + r.nome));
    sec.appendChild(el('p', { class: 'tema' }, r.tech + '. Cápsula selada em ' + r.lacre + '.'));
    sec.appendChild(el('p', { class: 'placa' }, r.placa));

    // o que o livro diz
    sec.appendChild(el('h3', null, 'O que o livro diz'));
    sec.appendChild(el('p', { class: 'onde' }, r.livro.onde));
    r.livro.resumo.forEach((t) => sec.appendChild(el('p', null, t)));

    // guardião e pergunta (interativa, acessível)
    sec.appendChild(el('h3', null, 'O guardião: ' + g.nome));
    g.ola.slice(0, -1).forEach((t) => sec.appendChild(el('p', null, t)));
    const form = el('form', { class: 'quiz', novalidate: '' });
    const fs = el('fieldset');
    fs.appendChild(el('legend', null, g.pergunta.texto));
    g.pergunta.opcoes.forEach((op, k) => {
      const rid = id + '-op' + k, lab = el('label', { for: rid });
      const inp = el('input', { type: 'radio', name: id + '-q', id: rid, value: String(k) });
      lab.append(inp, document.createTextNode(' ' + op));
      fs.appendChild(lab);
    });
    form.appendChild(fs);
    form.appendChild(el('button', { type: 'submit' }, 'Conferir resposta'));
    const out = el('p', { class: 'resultado', role: 'status', 'aria-live': 'polite' });
    form.appendChild(out);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const sel = form.querySelector('input:checked');
      if (!sel) { out.textContent = 'Escolha uma alternativa antes de conferir.'; return; }
      out.textContent = Number(sel.value) === g.pergunta.certa ? 'Resposta certa. ' + g.acerto.replace(/^(Isso|Exato|Exatamente)[.!:]\s*/, '').replace(/ Tome a (última )?chave\.?$/, '') : 'Ainda não. Dica: ' + g.pergunta.dica;
    });
    sec.appendChild(form);

    // carta
    sec.appendChild(el('h3', null, 'Carta ao futuro (fictícia)'));
    const bq = el('blockquote');
    c.carta.texto.forEach((t) => bq.appendChild(el('p', null, t)));
    bq.appendChild(el('p', { class: 'assina' }, c.carta.autor + ', ' + c.carta.papel + ', ' + c.carta.data + '.'));
    sec.appendChild(bq);

    // linha do tempo
    sec.appendChild(el('h3', null, 'Linha do tempo'));
    const ol = el('ol', { class: 'linha' });
    c.linha.forEach(([a, t]) => { const i = el('li'); i.append(el('strong', null, anoTxt(a) + ': '), document.createTextNode(t)); ol.appendChild(i); });
    sec.appendChild(ol);

    // artefato
    sec.appendChild(el('h3', null, 'Artefato: ' + c.artefato.titulo));
    const pre = el('pre', { tabindex: '0', 'aria-label': 'Artefato: ' + c.artefato.titulo });
    pre.appendChild(el('code', null, c.artefato.codigo));
    sec.appendChild(pre);

    // previsões
    sec.appendChild(el('h3', null, 'Previsões da carta conferidas com o presente'));
    const ul = el('ul', { class: 'prev' });
    c.previsoes.forEach(([t, st, nota]) => {
      const i = el('li', { class: st });
      i.append(el('strong', null, SELO[st] + ': '), el('q', null, t), document.createTextNode(' ' + nota));
      ul.appendChild(i);
    });
    sec.appendChild(ul);

    // curiosidades: fragmentos e placas
    sec.appendChild(el('h3', null, 'Curiosidades'));
    const cu = el('ul');
    r.fragmentos.forEach((t) => cu.appendChild(el('li', null, t)));
    (r.extras || []).filter((x) => x.tipo !== 'npc').forEach((x) => cu.appendChild(el('li', null, x.titulo + ': ' + x.texto)));
    sec.appendChild(cu);

    // fontes
    sec.appendChild(el('h3', null, 'Fontes para conferir'));
    const fo = el('ul');
    (r.fontes || []).forEach(([t, url]) => {
      const i = el('li');
      if (/^https?:\/\//.test(url)) i.appendChild(el('a', { href: url, rel: 'noopener noreferrer' }, t));
      else i.textContent = t;
      fo.appendChild(i);
    });
    sec.appendChild(fo);

    sec.appendChild(el('p', { class: 'volta' })).appendChild(el('a', { href: '#sumario-h' }, 'Voltar ao sumário'));
    raiz.appendChild(sec);
  });
})();
