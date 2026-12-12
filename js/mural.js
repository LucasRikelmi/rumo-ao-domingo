/* ==========================================================================
   Rumo ao Domingo · mural.js
   Lê data/mural.json (gerado por uma Action a partir das issues "ideia").
   Tenta o arquivo do branch main (mais fresco) e depois a cópia do site.
   Tudo o que vem de terceiros entra via textContent.
   ========================================================================== */
(function () {
  'use strict';
  const M = window.CT.data.mural;
  const $ = (id) => document.getElementById(id);
  const el = (tag, attrs, text) => {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  };
  const fmt = (iso) => {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  };
  const LOGIN = /^[A-Za-z0-9-]{1,39}$/;

  $('direto').href = 'https://github.com/' + M.repo + '/issues/new?template=' + encodeURIComponent(M.template);

  async function carregar() {
    for (const url of M.json) {
      try {
        const r = await fetch(url, { cache: 'no-cache' });
        if (!r.ok) continue;
        const j = await r.json();
        if (j && Array.isArray(j.ideias)) return j.ideias;
      } catch (e) { /* tenta a próxima fonte */ }
    }
    return null;
  }

  carregar().then((lista) => {
    const ol = $('ideias'), st = $('estado');
    if (!lista) { st.textContent = 'Não foi possível carregar o mural agora. As ideias também podem ser lidas nas issues do repositório no GitHub.'; return; }
    if (!lista.length) { st.textContent = 'Ainda não há ideias no mural. A primeira pode ser a sua.'; return; }
    st.textContent = lista.length === 1 ? '1 ideia no mural.' : lista.length + ' ideias no mural.';
    lista.forEach((it, n) => {
      const li = el('li');
      const id = 'ideia-' + n;
      const art = el('article', { 'aria-labelledby': id });
      const quem = it.nome || it.autor || 'alguém';
      art.appendChild(el('h2', { id }, 'Ideia de ' + quem));
      String(it.ideia).split(/\n{2,}/).forEach((par) => art.appendChild(el('p', { class: 'ideia' }, par)));
      if (it.previsoes && it.previsoes.length) {
        art.appendChild(el('h3', null, 'Previsões'));
        const ul = el('ul');
        it.previsoes.forEach((p) => ul.appendChild(el('li', null, p)));
        art.appendChild(ul);
      }
      const partes = [];
      const quando = fmt(it.criadaEm);
      if (quando) partes.push(document.createTextNode(quando));
      if (LOGIN.test(it.autor)) partes.push(el('a', { href: 'https://github.com/' + it.autor, rel: 'noopener noreferrer ugc' }, '@' + it.autor));
      if (/^https:\/\/github\.com\//.test(it.url)) partes.push(el('a', { href: it.url, rel: 'noopener noreferrer ugc' }, 'ver no GitHub'));
      if (partes.length) {
        const meta = el('p', { class: 'meta' });
        partes.forEach((x, k) => { if (k) meta.appendChild(document.createTextNode(' · ')); meta.appendChild(x); });
        art.appendChild(meta);
      }
      li.appendChild(art);
      ol.appendChild(li);
    });
  });
})();
