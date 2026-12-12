# Rumo ao Domingo

Jogo de aventura em pixel art, visto de cima, sobre o livro **A ética dos hackers e o espírito da era da informação**, de Pekka Himanen (Rio de Janeiro: Campus, 2001), com prefácio de Linus Torvalds e posfácio de Manuel Castells.

Você começa no **Mosteiro da Sexta-feira**, que representa a ética protestante do trabalho descrita por Max Weber. Atravessa lugares citados no livro (a Universidade de Helsinque, o MIT, o Vale do Silício, a Academia de Platão, a Rádio B92 de Belgrado, Berkeley, a garagem do Homebrew), cada um ligado a um valor da ética hacker, e chega ao **Santuário do Domingo**. Em cada região, um guardião faz uma pergunta sobre o capítulo. Quem acerta recebe a chave de uma cápsula com:

- um resumo parafraseado do capítulo;
- uma carta fictícia escrita na época;
- uma linha do tempo com fatos reais;
- um artefato da época (texto de domínio público, de licença livre ou citação curta);
- as previsões da carta conferidas com o presente;
- as fontes para conferir.

O título vem da metáfora central do livro. A ética protestante deslocou o centro da vida do domingo para a sexta-feira, e a ética hacker tenta trazer a sexta-feira de volta para perto do domingo.

Material complementar da AED 3 de Sistemas Operacionais I (PUC Goiás, 2026).

**Jogar:** https://lucasrikelmi.github.io/rumo-ao-domingo/
**Modo leitura (acessível):** https://lucasrikelmi.github.io/rumo-ao-domingo/leitura.html
**Mural de ideias:** https://lucasrikelmi.github.io/rumo-ao-domingo/mural.html

## Regiões

Cada região é um lugar citado no livro, conferido em fonte pública. Só o começo, o fim e o capítulo 2 continuam como alegoria, porque são a imagem central do livro (a semana que vai da sexta-feira ao domingo) ou porque o capítulo não tem um lugar.

| Região | Parte do livro | Valor ou tema | Cápsula selada em |
|---|---|---|---|
| Mosteiro da Sexta-feira (início) | Caps. 1 e 2 | A ética protestante (Weber) | 1905 |
| Universidade de Helsinque | Prefácio, de Torvalds | A Lei de Linus | 1991 |
| Campus do MIT | Cap. 1 | Paixão | 1961 |
| Jardins do Tempo Livre | Cap. 2 | Liberdade | 1748 |
| Vale do Silício | Cap. 3 | Valor social | 1998 |
| Academia de Platão | Cap. 4 | Abertura | 1985 |
| Rádio B92 de Belgrado | Cap. 5 | Atividade (a "nética") | 1999 |
| Bosque do Longo Agora | Cap. 6 | Cuidado | 1996 |
| Campus de Berkeley | Posfácio, de Castells | Informacionalismo | 1996 |
| Garagem do Homebrew | Apêndice | Breve história do hackerismo | 1975 |
| Santuário do Domingo (final) | Cap. 7 | Criatividade | 2001 |

O Santuário só entrega a última pergunta depois que as outras dez cápsulas forem abertas. Lá fica o **Altar do Sétimo Dia**, que só acende depois disso. Nele o jogador lacra a própria contribuição e pode publicá-la no mural.

## Mural de ideias

O sétimo valor do livro é a criatividade, e a ética hacker é de compartilhar. Por isso quem termina o jogo pode publicar a própria ideia, e todo mundo pode ler as ideias dos outros em [`mural.html`](mural.html).

Como funciona, sem servidor:

1. O botão **Compartilhar no mural**, no altar, abre o formulário de issue do repositório ([`.github/ISSUE_TEMPLATE/ideia.yml`](.github/ISSUE_TEMPLATE/ideia.yml)) já preenchido com o que o jogador escreveu. Ele revisa e envia pelo GitHub.
2. A Action [`mural.yml`](.github/workflows/mural.yml) roda a cada issue aberta, editada, fechada ou rotulada. Ela chama [`scripts/gerar-mural.mjs`](scripts/gerar-mural.mjs), que lê as issues abertas com os rótulos `ideia` **e** `aprovada`, limpa e limita o texto e grava [`data/mural.json`](data/mural.json).
3. `mural.html` lê o JSON (primeiro do `raw.githubusercontent.com`, para não esperar o Pages reconstruir, e depois a cópia local) e mostra tudo como texto puro, nunca como HTML.

Moderação **prévia**: o formulário põe só o rótulo `ideia`, e nada aparece no mural até o dono do repositório aprovar. Para aprovar, abra a issue e adicione o rótulo **`aprovada`** (barra lateral, *Labels*); a Action roda sozinha e a ideia entra no mural. Só quem tem acesso de triagem ao repositório consegue pôr rótulo, então quem envia não consegue se autoaprovar. Para tirar do mural depois: remova `aprovada`, ponha **`oculta`** ou feche a issue. Se o autor editar uma ideia já aprovada, a Action remove `aprovada` e ela volta para a fila.

Limites conhecidos: publicar exige conta no GitHub, e o usuário de quem publica fica visível. Depois de aprovada, a ideia leva alguns minutos para aparecer (Action mais o cache de uns 5 minutos do `raw.githubusercontent.com`). A cápsula pessoal continua só no navegador. Só vai para o mural o que o jogador enviar.

## Identidade visual

O motor é o mesmo de Cápsulas de Ascíria. A identidade foi refeita para remeter ao livro e à história da cultura hacker:

- **A luz da semana.** O mundo começa cinza e frio, na sexta-feira, e esquenta até o dourado do domingo conforme as cápsulas são abertas. O HUD mostra o dia (Sexta-feira, Sábado, Domingo) e onze marcas de progresso.
- **Interface de terminal.** Caixas em verde fósforo com linhas de varredura, diálogo como janela de terminal com prompt e cursor piscando, título com cursor `_`.
- **Cápsula como impressão de computador.** O conteúdo da cápsula aparece em formulário contínuo de impressora matricial, com furos de tração, faixas verdes e picote. O ano vira carimbo de borracha.
- **Cada lugar com o seu cenário.** Helsinque com neve, a praça e o prédio da universidade. No MIT, o PDP-1, a maquete de trem do clube de ferromodelismo (onde "hack" virou elogio) e a Grande Cúpula. No Vale do Silício, escritórios dos anos 1990 na beira da baía. Na Academia de Platão, colunas e oliveiras. Em Belgrado, o estúdio da rádio com a antena, entre blocos de apartamentos. Em Berkeley, o Campanile e colinas douradas. No Homebrew, a garagem de 1975 cercada de lápides de máquinas. O Mosteiro tem uma torre do relógio, e o Bosque, o relógio do Longo Agora.
- **Mapa da rede.** O mapa (tecla M) é desenhado como o primeiro diagrama da ARPANET, de 1969: cada lugar é um nó, cada trilha é um enlace. Os nós ainda não visitados ficam na névoa, com o enlace tracejado. Para leitor de tela, a mesma rede vai em lista de texto.
- **Herói de capuz** e trilha sonora própria.

## Acessibilidade

- **Modo leitura** (`leitura.html`): todo o conteúdo em HTML semântico, na ordem do percurso, com sumário, perguntas em `fieldset` com rádio e resposta anunciada em `aria-live`. Gera tudo a partir do mesmo `data.js`, então não diverge do jogo. Respeita tema escuro e zoom.
- No jogo: link "pular para o modo leitura" como primeiro item de foco, controle completo por teclado, janelas com `role="dialog"`, anúncios em região `aria-live` e respeito a `prefers-reduced-motion`.
- Auditoria automática com axe-core (WCAG 2.1 A/AA e boas práticas) sem violações no modo leitura e no mural, nos temas claro e escuro, nem na tela inicial do jogo. Auditoria automática não substitui teste com leitor de tela de verdade (NVDA, Orca ou TalkBack).
- Limitação honesta: a exploração do mapa em si é visual. Quem usa leitor de tela tem o mesmo conteúdo pelo modo leitura, não a mesma experiência de jogo.

## Como rodar localmente

Abra `index.html` direto no navegador (funciona em `file://`) ou sirva a pasta:

```
python3 -m http.server 8000
```

Controles: setas ou WASD para andar, Shift para correr, E ou Espaço para interagir, 1 a 3 para responder, M para o mapa, J para o álbum, H para a ajuda e Esc para fechar. No celular aparecem um direcional virtual, o botão A (interagir) e o botão B, que liga e desliga a corrida.

## Regras de conteúdo

1. **Nada de transcrição do livro.** O livro tem direitos autorais. Os resumos são paráfrases com indicação do capítulo, e citações literais do livro não entram.
2. **Pessoas reais não recebem fala inventada.** Guardiões, NPCs, cartas e autores das cartas são fictícios. Pessoas reais só aparecem em fatos, com fonte, ou em citação curta e atribuída de texto público (Franklin 1748, Manifesto GNU, anúncio do Linux, RFC 1855, Jargon File, carta de Gates de 1976).
3. **Nomes e datas conferidos fora da transcrição.** A transcrição automática do audiolivro errou vários nomes ("Riminen", "Kestels", "Torvots", "VintonSurf", "Rothschild" no lugar de Hochschild). Cada região lista em `fontes` onde conferir.
4. **O apêndice é paródia.** Ele reconta a história em tom bíblico. Os fatos da Garagem do Homebrew vêm de fontes, não do apêndice.
5. **Lugares reais, com fonte.** Cada placa que cita um lugar, uma data ou uma pessoa real tem a fonte listada na cápsula da região.

## Estrutura

```
index.html        HUD, diálogo, título e modais
leitura.html      modo leitura acessível
mural.html        mural de ideias (lê data/mural.json)
css/style.css     interface do jogo
css/leitura.css   modo leitura (claro e escuro)
js/data.js        todo o conteúdo: regiões, guardiões, perguntas, cápsulas, fontes
js/leitura.js     monta o modo leitura a partir de data.js
js/mural.js       monta o mural (só textContent)
data/mural.json   ideias publicadas, gerado pela Action
scripts/gerar-mural.mjs   issues com rótulo "ideia" -> data/mural.json
.github/          formulário de issue e workflow do mural
js/pixel.js       pixel art procedural
js/world.js       gerador do mundo: Voronoi, marcos, trilhas A*, validação BFS
js/audio.js       efeitos e trilha sintetizados (Web Audio)
js/ui.js          HUD, diálogo, quiz e modais
js/game.js        estado, loop, entrada, colisão, câmera e save
assets/fonts/     Press Start 2P e VT323 (SIL OFL, licenças incluídas)
```

## Origem do motor

O motor foi derivado de **Cápsulas de Ascíria**, jogo do mesmo autor. As mudanças no motor foram:

- campo `bioma` por região: o visual (paleta, marcos, decoração, música, partículas) ficou separado do conteúdo (`id`). Os biomas têm nome de lugar (`helsinki`, `mit`, `vale`, `academia`, `belgrado`, `berkeley`, `homebrew`...) e cenários próprios;
- região final com `requerTodas`: o guardião só pergunta depois das outras cápsulas;
- cápsula com as seções "O que o livro diz" e "Fontes para conferir";
- textos fixos (altar, fim, reset) passaram para `data.js`;
- altar travado até o fim do jogo e ligado ao mural;
- filtro de cor por progresso (a luz da semana), interface e cápsula redesenhadas, prédios novos para cada lugar e mapa em forma de rede (ver Identidade visual);
- chave própria no `localStorage` (`rumo-ao-domingo-v1`), porque no GitHub Pages todos os projetos do mesmo usuário dividem a origem e o save colidiria com o de outro jogo.

## Limitações conhecidas

- O progresso e a cápsula do jogador ficam no `localStorage` deste navegador.
- Não há suporte a gamepad.
- As notas "previsão × presente" refletem fontes consultadas em dezembro de 2026 e envelhecem.

## Licença

Código e textos originais do jogo: [MIT](LICENSE). Ficam fora da licença, cada um com os próprios termos: as fontes em `assets/fonts/` (SIL OFL, licenças incluídas), as citações curtas de terceiros nos artefatos, com autoria indicada, e o livro de Pekka Himanen, que é só resumido por paráfrase.
