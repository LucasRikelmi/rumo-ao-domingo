// Gera data/mural.json a partir das issues abertas com o rótulo "ideia".
// Roda na Action .github/workflows/mural.yml. Node 20+, sem dependências.
// Moderação prévia: só entram issues que também têm o rótulo "aprovada"
// (só quem tem acesso de triagem ao repositório consegue pôr rótulo).
// Esconde: issues fechadas, pull requests, sem "aprovada" ou com "oculta".
import { writeFileSync, readFileSync } from 'node:fs';

const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
if (!repo || !token) { console.error('faltam GITHUB_REPOSITORY e GITHUB_TOKEN'); process.exit(1); }

const LIM = { nome: 40, ideia: 1200, previsao: 200, previsoes: 3 };
const VAZIO = /^_?no response_?$/i;

// limpa texto vindo de terceiros: sem caracteres de controle, sem espaço sobrando
const limpa = (s, n) => String(s || '')
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  .replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);

// corpo de issue form: "### Rótulo\n\nvalor\n\n### Rótulo\n\n..."
function campos(body) {
  const out = {};
  for (const bloco of String(body || '').split(/^### /m).slice(1)) {
    const i = bloco.indexOf('\n');
    const rot = bloco.slice(0, i).trim().toLowerCase();
    const val = bloco.slice(i + 1).trim();
    if (!val || VAZIO.test(val)) continue;
    if (rot.startsWith('como quer ser chamado')) out.nome = val;
    else if (rot.startsWith('sua ideia')) out.ideia = val;
    else if (rot.startsWith('previs')) out.previsoes = val;
  }
  return out;
}

async function pagina(n) {
  const url = `https://api.github.com/repos/${repo}/issues?labels=ideia&state=open&per_page=100&page=${n}`;
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } });
  if (!r.ok) throw new Error(`GitHub respondeu ${r.status} em ${url}`);
  return r.json();
}

const ideias = [];
for (let n = 1; n <= 50; n++) {
  const lote = await pagina(n);
  for (const is of lote) {
    if (is.pull_request) continue;
    const rotulos = (is.labels || []).map((l) => l.name);
    if (!rotulos.includes('aprovada') || rotulos.includes('oculta')) continue;
    const c = campos(is.body);
    const ideia = limpa(c.ideia, LIM.ideia);
    if (!ideia) continue;
    ideias.push({
      numero: is.number,
      url: is.html_url,
      autor: is.user.login,
      nome: limpa(c.nome, LIM.nome) || null,
      ideia,
      previsoes: limpa(c.previsoes, 2000).split('\n').map((p) => limpa(p.replace(/^[-*\d.)\s]+/, ''), LIM.previsao)).filter(Boolean).slice(0, LIM.previsoes),
      criadaEm: is.created_at
    });
  }
  if (lote.length < 100) break;
}
ideias.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));

const caminho = 'data/mural.json';
const novo = JSON.stringify({ ideias }, null, 2) + '\n';
let antigo = '';
try { antigo = readFileSync(caminho, 'utf8'); } catch { /* primeira vez */ }
if (antigo.replace(/"geradoEm":.*\n/, '') === novo) { console.log('mural sem mudanças'); process.exit(0); }
writeFileSync(caminho, novo);
console.log(`mural com ${ideias.length} ideia(s)`);
