/* ==========================================================================
   Rumo ao Domingo · data.js
   --------------------------------------------------------------------------
   Só conteúdo. O motor (pixel.js, world.js, game.js) não conhece nenhum texto.
   Base: HIMANEN, Pekka. A ética dos hackers e o espírito da era da informação.
   Rio de Janeiro: Campus, 2001 (prefácio de Linus Torvalds, posfácio de
   Manuel Castells).

   Regras de conteúdo:
   - "livro.resumo" é PARÁFRASE do capítulo, nunca transcrição.
   - Fictício: guardiões, NPCs, cartas, autores das cartas e inventários.
     Nenhuma pessoa real recebe fala inventada.
   - Real e com fonte: linhas do tempo, artefatos (textos de domínio público,
     de licença livre ou citação curta com autoria), fragmentos e notas sobre
     o presente. Cada região lista as fontes em "fontes".
   - "bioma" escolhe o visual do motor (paletas, marcos, música); "id" é o
     conteúdo. Layout (centro, peso, portal, pos*) segue o bioma original.
   ========================================================================== */
(function () {
  'use strict';
  const CT = (window.CT = window.CT || {});

  const PELE = { a: '#f2c6a0', b: '#d9a27a', c: '#a8714f', d: '#6f4630' };
  const LIVRO = 'HIMANEN, A ética dos hackers e o espírito da era da informação (Campus, 2001)';

  CT.data = {
    titulo: 'Rumo ao Domingo',

    mundo: {
      w: 144,
      h: 104,
      semente: 20261211,
      rio: [[84, 1], [88, 14], [95, 26], [99, 38], [101, 50], [103, 62], [112, 67], [125, 74], [130, 84]],
      lago: { c: [130, 95], r: [19, 12] }
    },

    inicio: { regiao: 'mosteiro', pos: [0, 6] },

    heroi: {
      nome: 'Aprendiz',
      pele: PELE.b, cabelo: '#3b2417', penteado: 'curto',
      chapeu: 'capuz', corChapeu: '#2f3a2a',
      roupa: '#2f3a2a', calca: '#22252b', cachecol: '#ffb347', mochila: true
    },

    // mural de ideias: issues com o rótulo "ideia", consolidadas em data/mural.json por uma Action
    mural: {
      repo: 'LucasRikelmi/rumo-ao-domingo',
      template: 'ideia.yml',
      json: ['https://raw.githubusercontent.com/LucasRikelmi/rumo-ao-domingo/main/data/mural.json', 'data/mural.json'],
      pagina: 'mural.html'
    },

    textos: {
      fim1: 'As onze cápsulas foram abertas. Do Mosteiro da Sexta-feira ao Santuário do Domingo, cada tese do livro de 2001 foi conferida com o presente.',
      fim2: 'Falta uma contribuição: a sua. O Altar do Sétimo Dia, no Santuário do Domingo, acendeu. Deixe lá o que você quer criar e, se quiser, compartilhe no mural com quem também chegou ao domingo.',
      altarApagado: ['O altar está apagado. Ele só acende no domingo, depois que as onze cápsulas forem abertas.'],
      altar: 'Altar do Sétimo Dia',
      vazia: 'Ainda vazia. Deixe a sua contribuição no Altar do Sétimo Dia, no Santuário do Domingo.',
      reset: 'O mundo voltou ao começo. Todas as cápsulas estão lacradas de novo.'
    },

    // trilhas entre regiões (o traçado é calculado com A* em world.js)
    conexoes: [
      ['mosteiro', 'academia'], ['mosteiro', 'prologo'], ['mosteiro', 'cuidado'], ['mosteiro', 'paixao'], ['mosteiro', 'arquivo'],
      ['academia', 'rede'], ['academia', 'expressao'], ['rede', 'expressao'], ['expressao', 'prologo'], ['prologo', 'setimo'],
      ['setimo', 'cuidado'], ['cuidado', 'dadiva'], ['dadiva', 'paixao'], ['paixao', 'arquivo'], ['arquivo', 'liberdade'], ['liberdade', 'rede']
    ],

    regioes: [
      /* ============================================================ MOSTEIRO (início) */
      {
        id: 'mosteiro', bioma: 'mosteiro', nome: 'Mosteiro da Sexta-feira', tech: 'A ética protestante', ano: 1905, lacre: '1905, com a segunda parte do ensaio de Weber',
        centro: [72, 54], peso: 2, cor: '#e0a83a',
        portal: [0, 3], posCapsula: [0, 4], posGuardiao: [2, 3], posPlaca: [-3, 3],
        placa: 'Mosteiro da Sexta-feira. Aqui o trabalho é dever, o tempo é medido e o domingo nunca chega. As trilhas para fora levam aos sete valores da ética hacker.',
        guardiao: {
          nome: 'Irmão Relógio',
          visual: { pele: PELE.a, cabelo: '#6b3b1f', penteado: 'curto', chapeu: 'capuz', corChapeu: '#5a4632', roupa: '#5a4632', calca: '#3b2e22', manto: true, item: 'livro' },
          ola: [
            'Bem-vindo, Aprendiz. Aqui no Mosteiro o sino toca na hora certa, e cada hora tem sua tarefa.',
            'O livro que você carrega compara duas éticas. A daqui, que um sociólogo alemão chamou de protestante, trata o trabalho como dever. A dos hackers trata o trabalho como paixão.',
            'Onze cápsulas estão espalhadas pelo mundo. Cada guardião guarda uma chave. A primeira está bem aqui. Responda:'
          ],
          pergunta: {
            texto: 'Quem escreveu "A ética protestante e o espírito do capitalismo", a obra que Himanen usa como contraponto?',
            opcoes: ['Max Weber', 'Karl Marx', 'Benjamin Franklin'], certa: 0,
            dica: 'É um sociólogo alemão, publicado em duas partes, em 1904 e 1905.'
          },
          acerto: 'Isso. Weber mostrou como o dever de trabalhar saiu do mosteiro e foi para o mundo inteiro. Tome a chave.',
          comChave: ['A cápsula está no pedestal, ao lado da fonte.'],
          depois: ['Agora saia do Mosteiro. Aperte M para ver o mapa. O Santuário do Domingo só abre para quem trouxer as outras dez chaves.']
        },
        livro: {
          onde: 'Capítulo 1, "A ética dos hackers no trabalho", e Capítulo 2, "Tempo é dinheiro?"',
          resumo: [
            'Himanen usa a obra de Max Weber como espelho. Na ética protestante, o trabalho é um dever em si, a ser cumprido mesmo sem prazer. O ócio é suspeito.',
            'Ele resume a mudança com uma imagem: antes, o centro da vida era o domingo, o dia do descanso. A ética protestante deslocou o centro para a sexta-feira, o dia do trabalho.',
            'O relógio também nasceu disciplinando o mosteiro: a Regra de São Bento marcava hora para rezar, ler e trabalhar. Para Himanen, a ética protestante levou esse relógio para fora dos muros.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Irmã Matilde Ponteiro', papel: 'copista e encarregada do sino', data: '1905',
            texto: [
              'Ao futuro: hoje li sobre um estudioso de Heidelberg que investiga por que tanta gente trabalha como se fosse pecado parar.',
              'Aqui no mosteiro, a gente acerta o dia pelo sino há séculos. Lá fora, agora, as fábricas fazem a mesma coisa com apito.',
              'Aposto que no seu tempo ninguém mais vai trabalhar aos domingos, e que as máquinas vão nos dar mais horas livres do que conseguimos usar.'
            ]
          },
          linha: [
            [529, 'Data tradicional da fundação de Monte Cassino por Bento de Núrsia. A Regra de São Bento organiza o dia em horas fixas.'],
            [1719, 'A expressão "tempo é dinheiro" já aparece impressa no jornal inglês The Free-Thinker.'],
            [1748, 'Benjamin Franklin escreve "Conselhos a um jovem comerciante", que Weber cita como exemplo do espírito do capitalismo.'],
            [1904, 'Max Weber publica a primeira parte de "A ética protestante e o espírito do capitalismo".'],
            [1905, 'Sai a segunda parte do ensaio.'],
            [2001, 'Pekka Himanen publica "A ética dos hackers", que propõe uma ética alternativa à de Weber.']
          ],
          artefato: {
            titulo: 'Regra de São Bento, capítulo 48 (século VI)', lang: 'latim',
            codigo: 'Otiositas inimica est animae.\n\n(A ociosidade é inimiga da alma.)\n\n-- depois disso, a Regra fixa as horas\n   de trabalho manual e de leitura de cada dia'
          },
          previsoes: [
            ['Ninguém mais vai trabalhar aos domingos.', 'errou', 'Comércio e serviços abrem aos domingos, e o celular leva o trabalho para casa. O próprio livro já falava na "sextafeirização" do domingo.'],
            ['As máquinas vão nos dar horas livres de sobra.', 'meio', 'A produtividade cresceu muito, mas a jornada não encolheu na mesma proporção. Boa parte do ganho virou mais trabalho e mais consumo.'],
            ['O ritmo das fábricas vai mandar no dia de todos.', 'acertou', 'A lógica do relógio se espalhou. Hoje mede até o tempo livre, com metas de passos, de horas de sono e de produtividade pessoal.']
          ],
          inventario: ['1 ampulheta que só corre para um lado', '1 folha de ponto em branco', '1 sino com o badalo gasto']
        },
        fontes: [
          ['Weber, A ética protestante e o espírito do capitalismo (verbete)', 'https://pt.wikipedia.org/wiki/A_%C3%89tica_Protestante_e_o_Esp%C3%ADrito_do_Capitalismo'],
          ['Regra de São Bento (verbete)', 'https://pt.wikipedia.org/wiki/Regra_de_S%C3%A3o_Bento'],
          ['Franklin, "Advice to a Young Tradesman" (Founders Online)', 'https://founders.archives.gov/documents/Franklin/01-03-02-0130'],
          ['The Hacker Ethic and the Spirit of the Information Age (verbete)', 'https://en.wikipedia.org/wiki/The_Hacker_Ethic_and_the_Spirit_of_the_Information_Age']
        ],
        fragmentos: [
          'Himanen usa a palavra "hacker" no sentido original: quem programa com paixão. Para quem invade sistemas, os próprios hackers preferem a palavra "cracker".',
          'O ensaio de Weber saiu em duas partes, em 1904 e 1905, e foi revisado por ele para uma nova edição em 1920.'
        ],
        extras: [
          { tipo: 'placa', pos: [-11, -3], titulo: 'Cela das Matinas', texto: 'Aqui o dia começa antes do sol. Na Regra de São Bento, cada hora tem sua oração e sua tarefa.' },
          { tipo: 'placa', pos: [13, -3], titulo: 'Cela do Trabalho', texto: 'Regra da casa: trabalhar mesmo sem vontade. Vontade é detalhe, dever é o que conta.' },
          { tipo: 'placa', pos: [-11, 7], titulo: 'Cela da Contabilidade', texto: 'Aqui se anota cada minuto. O que não se mede, dizem, não existe.' },
          { tipo: 'placa', pos: [13, 7], titulo: 'Cela do Domingo', texto: 'Vazia. O morador saiu e não voltou. Dizem que foi procurar os hackers.' },
          {
            tipo: 'npc', pos: [-5, 2], nome: 'Noviço Pontual',
            visual: { pele: PELE.b, cabelo: '#4a2c1a', penteado: 'curto', chapeu: 'bone', corChapeu: '#5a4632', roupa: '#8a6a48', calca: '#3b4a6b' },
            falas: ['Aperte M para abrir o mapa! As regiões que você ainda não visitou ficam cobertas de névoa.', 'Os disquetes brilhando pelo caminho são fragmentos de memória. Cada um guarda uma curiosidade real.']
          },
          {
            tipo: 'npc', pos: [6, -1], nome: 'Relojoeira Hora',
            visual: { pele: PELE.c, cabelo: '#2a1a12', penteado: 'longo', roupa: '#c98a3a', calca: '#6a4a2a', avental: '#f2eadb' },
            falas: ['Conserto relógios para o Mosteiro inteiro. Engraçado: ninguém aqui me pede um relógio que ande mais devagar.', 'Prefere ler a jogar? Na tela de título há um modo leitura com todo o conteúdo em texto.']
          }
        ]
      },

      /* ============================================================ PREFÁCIO · Lei de Linus */
      {
        id: 'prologo', bioma: 'helsinki', nome: 'Universidade de Helsinque', tech: 'Prefácio · A Lei de Linus', ano: 1991, lacre: '25 de agosto de 1991, na Usenet',
        centro: [66, 16], peso: 0, cor: '#a8977e',
        posCapsula: [0, 0], posGuardiao: [2, 0], posPlaca: [-3, 2],
        placa: 'Universidade de Helsinque, Finlândia. Em 1991, um estudante de computação daqui começou o Linux no computador de casa, só por diversão. É ele quem escreve o prefácio do livro.',
        guardiao: {
          nome: 'Monitora Aurora',
          visual: { pele: PELE.a, cabelo: '#e8d49a', penteado: 'longo', chapeu: 'boina', corChapeu: '#2a5aa0', roupa: '#2a5aa0', calca: '#20262e', cachecol: '#f4f8fc', item: 'disquete' },
          ola: [
            'Bem-vindo a Helsinque, Aprendiz. No inverno escurece cedo, e muita gente aqui passa a noite diante de uma tela. Nem sempre por obrigação.',
            'O prefácio do livro foi escrito pelo criador do Linux. Ele propõe uma lei sobre o que move as pessoas, e diz que os hackers já passaram da primeira fase.',
            'Diga lá:'
          ],
          pergunta: {
            texto: 'Pela "Lei de Linus" do prefácio, em que ordem as motivações evoluem?',
            opcoes: ['Sobrevivência, vida social, diversão', 'Dinheiro, fama, poder', 'Diversão, trabalho, sobrevivência'], certa: 0,
            dica: 'Começa no que todo ser vivo precisa e termina no que dá sentido à vida.'
          },
          acerto: 'Exato. Primeiro sobreviver, depois os laços sociais, e por fim a diversão, no sentido de algo que apaixona. Tome a chave.',
          comChave: ['A cápsula está na praça, em frente ao prédio da universidade.'],
          depois: ['Repare: dinheiro compra sobrevivência, mas não compra amigos nem paixão. É o que o prefácio diz, com outras palavras.']
        },
        livro: {
          onde: 'Prefácio, de Linus Torvalds: "O que faz o coração de um hacker bater mais rápido, também conhecido como a Lei de Linus"',
          resumo: [
            'Torvalds propõe que tudo o que nos motiva cabe em três categorias, que se sucedem: sobrevivência, vida social e diversão.',
            'Para ele, os hackers são pessoas que já não programam para sobreviver. Programam porque é interessante, e porque fazem isso junto com outras pessoas.',
            'O texto também lembra que o dinheiro garante a sobrevivência, mas dificilmente compra laços sociais ou o tipo de diversão que dá sentido à vida.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Aino Kerneli', papel: 'estudante de computação em Helsinque', data: 'agosto de 1991',
            texto: [
              'Ao futuro: um colega do curso anunciou na Usenet que está escrevendo um sistema operacional de graça, "só por hobby".',
              'Ele mesmo diz que não vai ser grande nem profissional. Roda só em PC 386, e ninguém sabe se vai passar do verão.',
              'Minha aposta: daqui a trinta anos, isso vai ser só uma nota de rodapé. Sistema operacional sério é coisa de empresa grande.'
            ]
          },
          linha: [
            [1987, 'Andrew Tanenbaum lança o Minix, um sistema didático parecido com o Unix.'],
            [1991, 'Em 25 de agosto, Linus Torvalds anuncia no grupo comp.os.minix o sistema que viria a ser o Linux.'],
            [1992, 'O Linux passa a ser distribuído sob a licença GPL, do projeto GNU.'],
            [2001, 'Torvalds escreve o prefácio de "A ética dos hackers".'],
            [2008, 'É lançado o primeiro celular Android, cujo sistema usa o núcleo Linux.'],
            [2017, 'Todos os 500 supercomputadores da lista TOP500 passam a rodar Linux.']
          ],
          artefato: {
            titulo: 'o anúncio de 25/08/1991 (trecho)', lang: 'usenet',
            codigo: 'From: torvalds@klaava.Helsinki.FI (Linus Benedict Torvalds)\nNewsgroups: comp.os.minix\nSubject: What would you like to see most in minix?\n\nI\'m doing a (free) operating system (just a hobby,\nwon\'t be big and professional like gnu) for\n386(486) AT clones.'
          },
          previsoes: [
            ['Vai ser só uma nota de rodapé.', 'errou', 'O Linux roda na maioria dos servidores da internet, no Android e em todos os supercomputadores da lista TOP500.'],
            ['Sistema operacional sério é coisa de empresa grande.', 'meio', 'Grandes empresas hoje pagam programadores para trabalhar no Linux, mas o projeto continua aberto e coordenado em comunidade.'],
            ['Não vai passar do verão.', 'errou', 'O projeto completou 35 anos em 2026 e segue ativo.']
          ],
          inventario: ['1 disquete de 3½" com o núcleo 0.01', '1 pinguim de pelúcia, ainda sem nome', '1 lista de três motivos: viver, conviver, se divertir']
        },
        fontes: [
          ['Repostagem do anúncio original (lore.kernel.org)', 'https://lore.kernel.org/lkml/30th.anniversary.repost@klaava.Helsinki.FI/'],
          ['Linux (verbete)', 'https://pt.wikipedia.org/wiki/Linux'],
          ['Estatísticas de sistemas operacionais da TOP500', 'https://www.top500.org/statistics/list/']
        ],
        fragmentos: [
          'Existem duas "Leis de Linus". A do prefácio fala de motivação. A outra, batizada por Eric Raymond, diz que "com olhos suficientes, todo bug é superficial".',
          'O anúncio do Linux foi feito num grupo de discussão sobre o Minix, o sistema que Torvalds usava e queria melhorar.'
        ],
        extras: [
          { tipo: 'placa', pos: [5, 2], titulo: 'Os três degraus', texto: 'Sobreviver, conviver, se divertir. O primeiro degrau da Lei de Linus é necessário, mas ninguém quer morar só nele.' },
          { tipo: 'placa', pos: [-3, -3], titulo: 'Mural de avisos', texto: 'Recorte de 25 de agosto de 1991, num grupo de discussão sobre o Minix: um estudante daqui anuncia um sistema operacional livre, "só um hobby".' }
        ]
      },

      /* ============================================================ PAIXÃO · cap. 1 */
      {
        id: 'paixao', bioma: 'mit', nome: 'Campus do MIT', tech: 'Cap. 1 · Paixão', ano: 1961, lacre: 'fim de 1961, no MIT',
        centro: [86, 86], peso: 0, cor: '#e8c547',
        posCapsula: [0, 0], posGuardiao: [2, 0], posPlaca: [-3, 2],
        placa: 'MIT, Instituto de Tecnologia de Massachusetts. Segundo o livro, foi aqui que, no começo dos anos 1960, um grupo de programadores apaixonados passou a se chamar de hackers.',
        guardiao: {
          nome: 'Malabarista Hack',
          visual: { pele: PELE.b, cabelo: '#5a3a22', penteado: 'curto', chapeu: 'bobo', corChapeu: '#7a4fa0', corChapeu2: '#e8c547', roupa: '#7a4fa0', calca: '#3d2a5a', item: 'bolas' },
          ola: [
            'Olá, Aprendiz! Está vendo estas bolas no ar? Ninguém me paga para jogá-las. Jogo porque é divertido.',
            'O primeiro valor da ética hacker é esse: fazer algo porque é interessante, excitante e lúdico, e não por obrigação.',
            'Uma pergunta para ganhar a chave:'
          ],
          pergunta: {
            texto: 'Para Himanen, o que move o hacker no trabalho, ao contrário da ética protestante?',
            opcoes: ['A paixão: o trabalho é interessante em si', 'O dever: trabalhar é uma obrigação moral', 'O salário: só o dinheiro justifica o esforço'], certa: 0,
            dica: 'Pense no Torvalds dizendo que o computador, por si só, já é uma diversão.'
          },
          acerto: 'Isso! Paixão é o primeiro dos sete valores. Tome a chave.',
          comChave: ['A cápsula está no meio do circuito do trenzinho. Rodeie à vontade.'],
          depois: ['Paixão sozinha não basta. O próximo valor é a liberdade de organizar o próprio tempo. Os Jardins ficam a oeste.']
        },
        livro: {
          onde: 'Capítulo 1, "A ética dos hackers no trabalho"',
          resumo: [
            'O capítulo abre com o prefácio de Torvalds: para um hacker, o computador já é uma diversão. Himanen mostra que outros pioneiros, como Vint Cerf, um dos pais da internet, e Steve Wozniak, descrevem a programação do mesmo jeito.',
            'O contraste é com a ética protestante. Nela, o trabalho é dever e o sofrimento faz parte dele. Na ética hacker, o trabalho é paixão: o centro de gravidade volta da sexta-feira para o domingo.',
            'Himanen lembra que a ideia não é nova. A academia e os artistas sempre trabalharam assim. Os hackers a levaram para a economia da informação.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Dora Relé', papel: 'sócia de um clube de ferromodelismo', data: 'dezembro de 1961',
            texto: [
              'Ao futuro: chegou ao prédio 26 um computador novo, doado por uma empresa da região. Tem tela e cabe numa sala.',
              'O pessoal do clube não sai de lá. Passam a noite programando coisas que ninguém pediu, só para ver se funciona. Chamam isso de "hack".',
              'Aposto que essa mania vai passar quando eles se formarem e arrumarem emprego de verdade.'
            ]
          },
          linha: [
            [1946, 'É fundado o Tech Model Railroad Club (TMRC), no MIT.'],
            [1959, 'O dicionário do TMRC registra "hacker" como quem faz "hacks".'],
            [1961, 'Chega ao MIT, no fim do ano, um PDP-1 doado pela Digital Equipment Corporation.'],
            [1962, 'Steve Russell e colegas criam Spacewar!. O código não é vendido: circula entre universidades.'],
            [1975, 'Começa a circular a primeira versão do Jargon File, o dicionário da cultura hacker.']
          ],
          artefato: {
            titulo: 'o que é um hacker, segundo o Jargon File (domínio público)', lang: 'jargon',
            codigo: 'hacker n.\n[originally, someone who makes furniture with an axe]\n\n1. A person who enjoys exploring the details of\n   programmable systems and how to stretch their\n   capabilities, as opposed to most users, who\n   prefer to learn only the minimum necessary.'
          },
          previsoes: [
            ['A mania vai passar quando eles arrumarem emprego.', 'errou', 'Muitos levaram o jeito hacker para o emprego, e empresas passaram a copiar o modelo, com tempo livre para projetos pessoais.'],
            ['Ninguém vai pagar por coisas que nasceram de brincadeira.', 'errou', 'Jogos, sistemas e a própria cultura de software livre viraram uma indústria bilionária.'],
            ['Trabalhar por paixão vai virar a regra.', 'meio', 'Virou ideal e até slogan de vaga de emprego. Mas "trabalhe com o que ama" também passou a justificar jornadas longas.']
          ],
          inventario: ['1 fita perfurada com um jogo de naves', '1 relé de ferromodelismo', '1 lista de "hacks" que ninguém pediu']
        },
        fontes: [
          ['Tech Model Railroad Club (verbete)', 'https://en.wikipedia.org/wiki/Tech_Model_Railroad_Club'],
          ['Spacewar! (verbete)', 'https://en.wikipedia.org/wiki/Spacewar!'],
          ['Jargon File, verbete "hacker" (domínio público)', 'http://www.catb.org/jargon/html/H/hacker.html']
        ],
        fragmentos: [
          'Spacewar! só rodava no PDP-1, que tinha poucos donos. Por isso o autor não vendeu o jogo e deixou o código circular.',
          'O Jargon File também define "cracker": quem quebra a segurança de sistemas. Os hackers insistem na diferença.'
        ],
        extras: [
          { tipo: 'placa', pos: [6, 5], titulo: 'Maquete do clube de ferromodelismo', texto: 'Nos anos 1950, no Tech Model Railroad Club do MIT, "hack" virou elogio: uma solução engenhosa, feita pelo prazer de fazer. O trem dá voltas sem chegar a lugar nenhum, e tudo bem.' }
        ]
      },

      /* ============================================================ LIBERDADE · cap. 2 */
      {
        id: 'liberdade', bioma: 'jardins', nome: 'Jardins do Tempo Livre', tech: 'Cap. 2 · Liberdade', ano: 1748, lacre: '21 de julho de 1748, na Filadélfia',
        centro: [22, 88], peso: 0, cor: '#7cc95a',
        posCapsula: [0, 0], posGuardiao: [2, 0], posPlaca: [-3, 2],
        placa: 'Jardins do Tempo Livre. Aqui ninguém bate ponto. Cada um planta na hora em que a ideia brota.',
        guardiao: {
          nome: 'Jardineira Madrugada',
          visual: { pele: PELE.d, cabelo: '#1f1a17', penteado: 'longo', chapeu: 'palha', corChapeu: '#d8b46a', roupa: '#4f7f5a', calca: '#3c5a44', manto: true, item: 'ancinho' },
          ola: [
            'Bom dia, Aprendiz. Ou boa tarde, tanto faz. Aqui acordo quando acordo e trabalho quando as ideias aparecem.',
            'O segundo valor é a liberdade: organizar o próprio tempo, alternando trabalho criativo, descanso, família e diversão.',
            'Para passar:'
          ],
          pergunta: {
            texto: 'Qual frase de Benjamin Franklin, de 1748, o livro usa como lema da ética que os hackers desafiam?',
            opcoes: ['"Tempo é dinheiro"', '"Penso, logo existo"', '"Conhecimento é poder"'], certa: 0,
            dica: 'É o título do próprio capítulo 2, com um ponto de interrogação no fim.'
          },
          acerto: 'Isso. Himanen pergunta se tempo é mesmo dinheiro, e os hackers respondem com noites de código e tardes de folga. Tome a chave.',
          comChave: ['A cápsula está entre as fileiras de sebe.'],
          depois: ['Cuidado com o outro lado da liberdade: a flexibilidade também pode fazer o trabalho ocupar a vida inteira. O livro avisa isso.']
        },
        livro: {
          onde: 'Capítulo 2, "Tempo é dinheiro?"',
          resumo: [
            'O Linux, a internet e o PC não nasceram no horário comercial. Himanen conta que Torvalds trabalhava até tarde da noite e alternava código, brincadeira e outras atividades.',
            'Na economia da informação, o tempo virou algo a ser otimizado: cada minuto deve render. O capítulo mostra essa lógica entrando até na vida em família, com a ideia de "tempo de qualidade" com os filhos, discutida pela socióloga Arlie Russell Hochschild.',
            'O risco é o domingo virar sexta-feira. A proposta hacker é o contrário: aproximar a sexta-feira do domingo, com um ritmo próprio que deixa espaço para a vida.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Josias Balcão', papel: 'aprendiz de comerciante na Filadélfia', data: 'julho de 1748',
            texto: [
              'Ao futuro: meu patrão me deu para ler os conselhos de um velho comerciante da cidade. O primeiro diz: lembre-se de que tempo é dinheiro.',
              'Pela conta dele, se eu fico meia tarde à toa, não perco só o que gastei. Perco também o que deixei de ganhar.',
              'Acho que o mundo inteiro vai acabar fazendo essa conta. Só não sei se alguém vai ter tempo de aproveitar o dinheiro.'
            ]
          },
          linha: [
            [1748, 'Franklin escreve "Advice to a Young Tradesman", que começa com "Remember that time is money".'],
            [1905, 'Weber cita Franklin como exemplo puro do espírito do capitalismo.'],
            [1991, 'O Linux começa como projeto noturno de um estudante.'],
            [1997, 'Arlie Russell Hochschild publica "The Time Bind", sobre o trabalho invadindo a vida familiar.'],
            [2001, 'Himanen descreve a "sextafeirização" do domingo.'],
            [2020, 'A pandemia espalha o trabalho remoto e apaga a fronteira entre casa e escritório para milhões de pessoas.']
          ],
          artefato: {
            titulo: 'Franklin, "Advice to a Young Tradesman", 1748 (domínio público)', lang: 'en',
            codigo: 'Remember that TIME is Money. He that can earn\nTen Shillings a Day by his Labour, and goes abroad,\nor sits idle one half of that Day, tho\' he spends\nbut Sixpence during his Diversion or Idleness,\nought not to reckon That the only Expence; he has\nreally spent or rather thrown away Five Shillings\nbesides.'
          },
          previsoes: [
            ['O mundo inteiro vai fazer a conta do tempo.', 'acertou', 'Aplicativos medem produtividade, passos e até sono. O tempo livre também virou algo a otimizar.'],
            ['Ninguém vai ter tempo de aproveitar o dinheiro.', 'meio', 'Discussões sobre esgotamento e semana de quatro dias mostram que o problema é real, mas não é de todo mundo.'],
            ['Trabalhar fora do horário fixo é coisa de vadio.', 'errou', 'Projetos como o Linux nasceram fora do expediente, e o horário flexível virou benefício disputado.']
          ],
          inventario: ['1 relógio de bolso parado de propósito', '1 rede de descanso', '1 caderno com ideias anotadas às 3h da manhã']
        },
        fontes: [
          ['Franklin, "Advice to a Young Tradesman" (Founders Online)', 'https://founders.archives.gov/documents/Franklin/01-03-02-0130'],
          ['Time is money, história do aforismo (verbete)', 'https://en.wikipedia.org/wiki/Time_is_money_(aphorism)'],
          ['The Time Bind, de Arlie Russell Hochschild (verbete)', 'https://en.wikipedia.org/wiki/Arlie_Russell_Hochschild']
        ],
        fragmentos: [
          'Franklin não inventou "tempo é dinheiro": a frase já aparecia impressa em 1719. Ele só a tornou famosa.',
          'No mesmo texto de 1748, Franklin também escreveu "lembre-se de que crédito é dinheiro".'
        ],
        extras: [
          { tipo: 'placa', pos: [-7, -7], titulo: 'Relógio de Sol Quebrado', texto: 'Ninguém consertou. Aqui a hora certa é a hora em que a ideia chega.' }
        ]
      },

      /* ============================================================ DÁDIVA · cap. 3 */
      {
        id: 'dadiva', bioma: 'vale', nome: 'Vale do Silício', tech: 'Cap. 3 · Valor social', ano: 1998, lacre: 'abril de 1998',
        centro: [116, 80], peso: 4, cor: '#3d8fd6',
        posCapsula: [10, 13], posGuardiao: [1, 2], posPlaca: [-3, 1],
        placa: 'Vale do Silício, Califórnia. O livro usa empresas daqui, como a Netscape, como exemplo da cultura da velocidade. Mesmo assim, em 31 de março de 1998, a Netscape abriu o código do seu navegador.',
        guardiao: {
          nome: 'Engenheira Dádiva',
          visual: { pele: PELE.d, cabelo: '#1b1b1b', penteado: 'coque', chapeu: 'bone', corChapeu: '#24477a', roupa: '#24477a', calca: '#1d2f4f', item: 'disquete' },
          ola: [
            'Olá, Aprendiz! Aqui no Vale todo mundo fala de dinheiro. Mas repare em quem ganha prestígio entre os programadores: quem dá mais.',
            'O livro passa do trabalho para o dinheiro. Para muitos hackers, dinheiro não é um fim em si. O que vale é criar algo útil e ser reconhecido pelos colegas.',
            'A pergunta é:'
          ],
          pergunta: {
            texto: 'Segundo o capítulo 3, o que costuma motivar mais o hacker do que o dinheiro?',
            opcoes: ['O reconhecimento da comunidade pelo valor do que ele cria', 'A garantia de um emprego estável', 'O medo de ser punido se não produzir'], certa: 0,
            dica: 'Raymond falou numa cultura em que o prestígio vem de dar.'
          },
          acerto: 'Exato. E repare: o reconhecimento tem de vir da paixão, não substituí-la. Tome a chave.',
          comChave: ['A cápsula está no fim do píer, na beira da baía.'],
          depois: ['Para dar, é preciso abrir. O próximo valor é a abertura, lá na Academia de Platão.']
        },
        livro: {
          onde: 'Capítulo 3, "O motivo é dinheiro?", Parte 2, "A ética do dinheiro"',
          resumo: [
            'Himanen diz que a ética do dinheiro é o ponto em que as opiniões se dividem. O Linux foi feito por voluntários no tempo livre, sob o "copyleft", a licença criada no projeto GNU de Richard Stallman.',
            'Para explicar a motivação, ele combina a Lei de Linus com a ideia de que as pessoas precisam pertencer a um grupo e ser reconhecidas. Eric Raymond chama a comunidade de cultura da dádiva: o prestígio vem de doar trabalho.',
            'O capítulo também é honesto: há hackers que ficaram ricos, como Bill Joy, da Sun, e até Bill Gates, que começou como hacker ao escrever um interpretador BASIC. A questão é se o dinheiro vira o objetivo.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Rafa Mantenedor', papel: 'voluntário num projeto de software livre', data: 'abril de 1998',
            texto: [
              'Ao futuro: passei o fim de semana corrigindo um defeito num programa que uso de graça. Hoje o autor pôs meu nome no arquivo de créditos.',
              'Ninguém me pagou nada, e mesmo assim estou mais contente do que com o último aumento.',
              'Minha aposta: as empresas nunca vão confiar em programa feito por voluntário. E isso de "dar código" vai acabar quando o dinheiro aparecer.'
            ]
          },
          linha: [
            [1983, 'Stallman anuncia o projeto GNU.'],
            [1989, 'Sai a primeira versão da GNU GPL, a licença "copyleft".'],
            [1997, 'Raymond apresenta "A Catedral e o Bazar".'],
            [1998, 'Raymond escreve "Homesteading the Noosphere", sobre reputação e cultura da dádiva. A Netscape abre o código do navegador.'],
            [2001, 'Nasce a Wikipédia, uma enciclopédia escrita por voluntários.'],
            [2023, 'O GitHub anuncia ter passado de 100 milhões de desenvolvedores.']
          ],
          artefato: {
            titulo: 'arquivo de créditos no formato do CREDITS do Linux (entrada fictícia)', lang: 'credits',
            codigo: 'N: Rafa Mantenedor\nE: rafa@exemplo.invalid\nD: Corrigiu o travamento ao salvar arquivos grandes\nD: Traduziu as mensagens de erro para o português\nS: Califórnia'
          },
          previsoes: [
            ['Empresas nunca vão confiar em programa de voluntário.', 'errou', 'Software livre e de código aberto está na base da maior parte dos sistemas comerciais de hoje.'],
            ['Dar código vai acabar quando o dinheiro aparecer.', 'meio', 'O dinheiro apareceu e muitas empresas pagam pessoas para contribuir. Ainda assim, projetos críticos seguem dependendo de poucos voluntários sobrecarregados.'],
            ['Reconhecimento vale mais que aumento.', 'meio', 'Para muita gente, sim. Mas reconhecimento não paga aluguel, e o esgotamento de mantenedores virou um problema conhecido.']
          ],
          inventario: ['1 arquivo CREDITS com um nome a mais', '1 envelope com "Copyleft: all rights reversed"', '1 caixa de patches enviados sem cobrar']
        },
        fontes: [
          ['Homesteading the Noosphere (verbete)', 'https://en.wikipedia.org/wiki/Homesteading_the_Noosphere'],
          ['Arquivo CREDITS do Linux (GitHub)', 'https://github.com/torvalds/linux/blob/master/CREDITS'],
          ['Copyleft (verbete)', 'https://pt.wikipedia.org/wiki/Copyleft'],
          ['GitHub: 100 milhões de desenvolvedores (blog oficial)', 'https://github.blog/news-insights/company-news/100-million-developers-and-counting/'],
          ['Mozilla faz 20 anos: a abertura do código em 31/03/1998 (blog da Mozilla)', 'https://blog.mozilla.org/blog/2018/03/31/mozilla-turns-twenty/']
        ],
        fragmentos: [
          'Segundo o livro, Stallman tirou a palavra "copyleft" de um envelope que recebeu, com a brincadeira "Copyleft: all rights reversed".',
          'A ideia de "cultura da dádiva" foi criticada: há quem prefira chamar de "cultura da reputação".'
        ],
        extras: [
          { tipo: 'placa', pos: [4, 1], titulo: 'Mural dos Créditos', texto: 'Aqui se pregam os nomes de quem contribuiu. É o único pagamento aceito no porto, e ninguém reclama.' }
        ]
      },

      /* ============================================================ ACADEMIA · cap. 4 */
      {
        id: 'academia', bioma: 'academia', nome: 'Academia de Platão', tech: 'Cap. 4 · Abertura', ano: 1985, lacre: 'março de 1985',
        centro: [40, 44], peso: -1, cor: '#c9a46a',
        posCapsula: [0, 0], posGuardiao: [2, 0], posPlaca: [-2, 3],
        placa: 'Academia de Platão, Atenas. A escola nasceu por volta de 387 a.C. num bosque de oliveiras fora dos muros da cidade. Aqui o saber se testa em diálogo, e os livros não têm cadeado.',
        guardiao: {
          nome: 'Bibliotecária Sinúsia',
          visual: { pele: PELE.a, cabelo: '#7a3e22', penteado: 'coque', oculos: true, roupa: '#8a2f3c', calca: '#3b2a30', manto: true, item: 'livro' },
          ola: [
            'Seja bem-vindo à Academia, Aprendiz. Aqui o conhecimento circula. Lá no Mosteiro, ele fica trancado com o abade.',
            'O quarto valor é a abertura. O hacker entrega sua criação para que outros possam usá-la, testá-la e melhorá-la, como a ciência faz com as descobertas.',
            'Responda:'
          ],
          pergunta: {
            texto: 'Que modelo histórico Himanen usa como metáfora do desenvolvimento aberto, em oposição ao mosteiro?',
            opcoes: ['A Academia de Platão', 'A corporação medieval de ofício', 'O exército romano'], certa: 0,
            dica: 'O título do capítulo é "A Academia e o Mosteiro".'
          },
          acerto: 'Isso. Na Academia, a autoridade vem do que se realiza e qualquer um pode criticar. No mosteiro, a regra vem de cima. Tome a chave.',
          comChave: ['A cápsula está no meio das estantes.'],
          depois: ['Abrir o código é um começo. Abrir a sociedade é o passo seguinte: a ética da rede, que você vê em Belgrado.']
        },
        livro: {
          onde: 'Capítulo 4, "A Academia e o Mosteiro"',
          resumo: [
            'O capítulo conta como Torvalds partiu do Minix e pediu ajuda na rede. Raymond chamou esse jeito aberto de "bazar", em oposição à "catedral" fechada.',
            'Himanen compara o modelo aberto à academia científica, que vem da Academia de Platão: a pesquisa é publicada, criticada e corrigida por outros, num processo que se autocorrige.',
            'O oposto é o modelo do mosteiro: informação restrita e autoridade que não se questiona. Para Himanen, o modelo aberto é mais justo e também mais eficiente para criar conhecimento.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Prof.ª Lia Revisão', papel: 'pesquisadora de um laboratório universitário', data: 'março de 1985',
            texto: [
              'Ao futuro: um programador do nosso prédio publicou numa revista um manifesto pedindo que todo software seja livre para copiar, estudar e modificar.',
              'Na ciência sempre foi assim: ninguém leva a sério um resultado que não pode ser conferido. No software, está virando o contrário.',
              'Minha aposta: as empresas vão fechar tudo. Daqui a quarenta anos, ler código-fonte vai ser crime.'
            ]
          },
          linha: [
            [-387, 'Data tradicional da fundação da Academia de Platão, em Atenas.'],
            [1665, 'Começam as Philosophical Transactions, da Royal Society, um dos primeiros periódicos científicos.'],
            [1985, 'O Manifesto GNU sai na revista Dr. Dobb\'s. Meses depois é fundada a Free Software Foundation.'],
            [1991, 'Tim Berners-Lee publica a Web; em 1993 o CERN a libera em domínio público.'],
            [1998, 'Surge o termo "open source".'],
            [2001, 'Himanen chama esse modelo de "modelo aberto da Academia".']
          ],
          artefato: {
            titulo: 'Manifesto GNU, 1985 (cópia literal permitida)', lang: 'en',
            codigo: 'I consider that the golden rule requires that\nif I like a program I must share it with other\npeople who like it.\n\n-- Richard Stallman, "Why I Must Write GNU"'
          },
          previsoes: [
            ['As empresas vão fechar tudo.', 'errou', 'Grandes empresas publicam código aberto e dependem dele. O fechado continua existindo, lado a lado.'],
            ['Ler código-fonte vai ser crime.', 'errou', 'Plataformas públicas guardam centenas de milhões de repositórios abertos.'],
            ['A ciência vai ficar mais aberta que o software.', 'meio', 'O acesso aberto cresceu, mas muito artigo ainda fica atrás de assinatura paga. O software, em boa parte, abriu primeiro.']
          ],
          inventario: ['1 exemplar da revista com o manifesto', '1 caneta vermelha de revisor', '1 diálogo de Platão com as margens anotadas']
        },
        fontes: [
          ['Manifesto GNU (gnu.org)', 'https://www.gnu.org/gnu/manifesto.html'],
          ['A Catedral e o Bazar (verbete)', 'https://pt.wikipedia.org/wiki/A_Catedral_e_o_Bazar'],
          ['Academia de Platão (verbete)', 'https://pt.wikipedia.org/wiki/Academia_de_Plat%C3%A3o']
        ],
        fragmentos: [
          'Himanen lembra a "synusia" da Academia de Platão: aprender junto, em diálogo, e não ouvindo calado uma autoridade.',
          'A Netscape abriu o código do seu navegador em 1998. Desse código nasceu o projeto Mozilla.'
        ],
        extras: [
          { tipo: 'placa', pos: [-2, -3], titulo: 'Seção de Revisão por Pares', texto: 'Aqui qualquer leitor pode apontar um erro. Inclusive no texto desta placa.' }
        ]
      },

      /* ============================================================ EXPRESSÃO · cap. 5 */
      {
        id: 'expressao', bioma: 'belgrado', nome: 'Rádio B92 de Belgrado', tech: 'Cap. 5 · Atividade', ano: 1999, lacre: '24 de março de 1999',
        centro: [22, 16], peso: 0, cor: '#9fc5e8',
        posCapsula: [0, 0], posGuardiao: [2, 0], posPlaca: [-3, 2],
        placa: 'Belgrado, março de 1999. O governo calou o transmissor da Rádio B92, mas o programa seguiu pela internet, com ajuda do provedor holandês XS4ALL.',
        guardiao: {
          nome: 'Operador Sinal',
          visual: { pele: PELE.a, cabelo: '#d9d9d9', barba: '#ececec', penteado: 'longo', chapeu: 'capuz', corChapeu: '#4a5568', roupa: '#4a5568', manto: true, item: 'lanterna' },
          ola: [
            'Psiu, Aprendiz. Fale baixo, mas fale. Aqui a gente defende o direito de qualquer um se expressar e de ter privacidade.',
            'O livro chama isso de "nética", a ética da rede. Vai além da netiqueta, que são as boas maneiras online. Ela inclui liberdade de expressão, privacidade e o direito de agir.',
            'Para ganhar a chave:'
          ],
          pergunta: {
            texto: 'Que caso o capítulo 5 usa para mostrar a rede driblando a censura?',
            opcoes: ['A rádio B92, de Belgrado, que transmitiu pela internet durante a guerra do Kosovo', 'O lançamento do primeiro navegador gráfico', 'A criação do primeiro provedor de e-mail gratuito'], certa: 0,
            dica: 'Março de 1999: o governo calou o transmissor, mas não o sinal pela rede.'
          },
          acerto: 'Isso. Com ajuda do provedor holandês XS4ALL, a B92 seguiu no ar pela internet. Tome a chave.',
          comChave: ['A cápsula está na praça, em frente ao estúdio da rádio.'],
          depois: ['Liberdade de expressão sem privacidade é frágil. Repare como os hackers defenderam a criptografia, no fragmento aqui perto.']
        },
        livro: {
          onde: 'Capítulo 5, "Da netiqueta à nética", Parte 3, "A ética da rede"',
          resumo: [
            'Himanen separa a netiqueta, que são boas maneiras na rede, da nética, a ética dos hackers em relação às redes. Ela inclui liberdade de expressão, privacidade e uma vida ativa em vez de passiva.',
            'Ele cita a Electronic Frontier Foundation (EFF), criada por Mitch Kapor e John Perry Barlow, que defendeu na justiça a liberdade de expressão online e o uso de criptografia forte.',
            'O caso central é o do Kosovo, em 1999. Serviços de anonimato protegeram quem relatava abusos, e a rádio independente B92 seguiu transmitindo pela internet depois de ter o transmissor confiscado. O capítulo também alerta para a vigilância de governos e empresas.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Vesna Antena', papel: 'técnica de som de uma rádio independente', data: '24 de março de 1999',
            texto: [
              'Ao futuro: hoje levaram nosso transmissor e detiveram o editor por algumas horas. À noite, começaram os bombardeios.',
              'Mas o sinal não parou. Um provedor de Amsterdã está repassando nosso áudio pela internet, e rádios de outros países retransmitem.',
              'Minha aposta: com a internet, nenhum governo vai conseguir calar ninguém de novo. E ninguém vai precisar se esconder para falar.'
            ]
          },
          linha: [
            [1990, 'É fundada a Electronic Frontier Foundation (EFF).'],
            [1991, 'Phil Zimmermann publica o PGP, programa de criptografia de e-mail, com o código-fonte.'],
            [1995, 'A RFC 1855 reúne as regras de netiqueta.'],
            [1999, 'Em 24 de março, a rádio B92 tem o transmissor confiscado e passa a transmitir pela internet, com apoio do XS4ALL.'],
            [2013, 'Os documentos revelados por Edward Snowden expõem programas de vigilância em massa.'],
            [2016, 'O WhatsApp passa a usar criptografia de ponta a ponta para todos os usuários.']
          ],
          artefato: {
            titulo: 'RFC 1855, Netiquette Guidelines, 1995 (trecho)', lang: 'rfc',
            codigo: 'o Remember that the recipient is a human being\n  whose culture, language, and humor have different\n  points of reference from your own.'
          },
          previsoes: [
            ['Nenhum governo vai conseguir calar ninguém de novo.', 'errou', 'Bloqueios de sites, cortes de internet e censura de plataformas seguem comuns em vários países.'],
            ['Ninguém vai precisar se esconder para falar.', 'errou', 'A vigilância em massa revelada em 2013 mostrou o contrário. Anonimato e criptografia continuam essenciais para jornalistas e ativistas.'],
            ['A criptografia forte vai chegar a todo mundo.', 'acertou', 'Hoje ela vem por padrão em mensageiros e na maior parte da navegação na web, algo que nos anos 1990 chegou a ser tratado como arma.']
          ],
          inventario: ['1 fita com a vinheta da rádio', '1 chave pública impressa num papel', '1 lista de servidores-espelho na Holanda']
        },
        fontes: [
          ['CPJ: campanha de apoio à mídia independente na Iugoslávia (1999)', 'https://cpj.org/1999/04/international-campaign-launched-to-support-indepen/'],
          ['Electronic Frontier Foundation (verbete)', 'https://pt.wikipedia.org/wiki/Electronic_Frontier_Foundation'],
          ['RFC 1855, Netiquette Guidelines', 'https://www.rfc-editor.org/rfc/rfc1855'],
          ['Pretty Good Privacy (verbete)', 'https://pt.wikipedia.org/wiki/Pretty_Good_Privacy']
        ],
        fragmentos: [
          'Nos anos 1990, os EUA tratavam criptografia forte como munição para fins de exportação. O livro conta de um hacker que tatuou o algoritmo RSA no braço, em protesto.',
          'O livro também critica a passividade: esperar a sexta-feira para ver TV, em vez de usar o tempo livre para criar.'
        ],
        extras: [
          { tipo: 'placa', pos: [-5, -3], titulo: 'Repetidora Holandesa', texto: 'Se a antena cair, o sinal dá a volta pelo mundo e volta. A rede foi feita para isso.' }
        ]
      },

      /* ============================================================ CUIDADO · cap. 6 */
      {
        id: 'cuidado', bioma: 'longoagora', nome: 'Bosque do Longo Agora', tech: 'Cap. 6 · Cuidado', ano: 1996, lacre: '1996, ano da Long Now Foundation',
        centro: [112, 50], peso: 0, cor: '#4caf50',
        posCapsula: [0, 0], posGuardiao: [2, 1], posPlaca: [-2, 2],
        placa: 'Bosque do Longo Agora. As árvores daqui foram plantadas por quem nunca vai ver a sombra delas.',
        guardiao: {
          nome: 'Anciã Sequoia',
          visual: { pele: PELE.a, cabelo: '#e8e4dc', penteado: 'coque', roupa: '#6a4c93', calca: '#6a4c93', manto: true, xale: '#3f8a3a', item: 'bengala' },
          ola: [
            'Devagar, Aprendiz. Aqui o tempo se conta em milênios.',
            'O sexto valor é o cuidado. É se importar com o outro como um fim em si, pensar nas consequências a longo prazo e ajudar quem ficou à margem.',
            'O livro diz que a sociedade em rede empurra todos para uma lógica de sobrevivência. O cuidado é a saída. Responda:'
          ],
          pergunta: {
            texto: 'Que projeto o capítulo 6 cita como símbolo de pensar a longo prazo?',
            opcoes: ['Um relógio feito para funcionar por 10 mil anos', 'Um satélite que fotografa a Terra todo dia', 'Um banco de dados que nunca apaga nada'], certa: 0,
            dica: 'Danny Hillis queria um cuco que saísse uma vez por milênio.'
          },
          acerto: 'Isso: o Relógio do Longo Agora. O mecanismo importa menos do que a ideia de dar tempo à preocupação. Tome a chave.',
          comChave: ['A cápsula está na ilha, entre os dois braços do riacho.'],
          depois: ['Cuidar também é usar o que se ganhou para quem está à margem. O livro dá exemplos de hackers que fizeram isso.']
        },
        livro: {
          onde: 'Capítulo 6, "O espírito do informacionalismo"',
          resumo: [
            'Himanen descreve o "trabalhador autoprogramável" da era da rede, que precisa se reinventar sem parar. Ele compara os livros de autoajuda de metas e otimização, como os de Anthony Robbins, aos antigos manuais de disciplina dos monges.',
            'O resultado é uma lógica de sobrevivência: cada um cuida de si, com pressa. Para ele, ética exige o contrário: tempo para pensar, visão de longo prazo e responsabilidade pelas consequências.',
            'Como exemplos de cuidado, ele cita o Relógio do Longo Agora, de Danny Hillis e outros, e hackers que usaram o dinheiro ganho na nova economia para causas sociais, como Mitch Kapor e Sandy Lerner.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Teodoro Semente', papel: 'voluntário de um projeto de inclusão digital', data: '1996',
            texto: [
              'Ao futuro: um grupo de engenheiros e artistas quer construir um relógio que funcione por dez mil anos. Muita gente riu.',
              'Eu entendi. Tudo na rede é para ontem. Um relógio assim obriga a perguntar o que vamos deixar para quem vem depois.',
              'Minha aposta: quando todo mundo estiver conectado, a desigualdade vai diminuir sozinha.'
            ]
          },
          linha: [
            [1972, 'A Apollo 17 faz a foto "Blue Marble". O livro compara o relógio a essas primeiras imagens da Terra inteira, que viraram símbolo ambiental.'],
            [1990, 'Mitch Kapor, cofundador da Lotus, cria a EFF com John Perry Barlow.'],
            [1996, 'Stewart Brand, Danny Hillis, Brian Eno e outros criam a Long Now Foundation.'],
            [1999, 'O primeiro protótipo do relógio fica pronto na véspera do ano 2000. Hoje está no Science Museum de Londres.'],
            [2018, 'Começa a montagem do relógio em escala real dentro de uma montanha no oeste do Texas.']
          ],
          artefato: {
            titulo: 'datas com cinco dígitos, como a Long Now escreve', lang: 'datas',
            codigo: '01996  fundação da Long Now\n02001  publicação de "A ética dos hackers"\n02026  hoje\n12026  daqui a dez mil anos\n\n-- o zero à esquerda lembra que o futuro\n   não termina no ano 9999'
          },
          previsoes: [
            ['O relógio vai ser construído.', 'meio', 'O livro fala de um terreno em Nevada. A obra em escala real começou depois, num terreno no Texas, e não tinha data de conclusão divulgada nas fontes consultadas.'],
            ['Com todos conectados, a desigualdade cai sozinha.', 'errou', 'O acesso cresceu muito, mas a riqueza da economia digital se concentrou em poucas empresas.'],
            ['A pressa da rede vai piorar.', 'acertou', 'Notificações, ciclos de notícia de minutos e metas de produtividade pessoal confirmam o diagnóstico do capítulo.']
          ],
          inventario: ['1 engrenagem que gira uma vez por ano', '1 muda de sequoia', '1 lista de quem ficou fora da rede']
        },
        fontes: [
          ['O relógio da Long Now (longnow.org)', 'https://longnow.org/clock/'],
          ['Clock of the Long Now (verbete)', 'https://en.wikipedia.org/wiki/Clock_of_the_Long_Now'],
          ['Science Museum: o protótipo do relógio', 'https://blog.sciencemuseum.org.uk/the-clock-of-the-long-now/']
        ],
        fragmentos: [
          'Quem batizou o projeto de "Relógio do Longo Agora" foi o músico Brian Eno, um dos fundadores.',
          'Na proposta de Hillis, o ponteiro dos séculos avança a cada cem anos e o cuco sai uma vez por milênio.'
        ],
        extras: []
      },

      /* ============================================================ REDE · posfácio */
      {
        id: 'rede', bioma: 'berkeley', nome: 'Campus de Berkeley', tech: 'Posfácio · Castells', ano: 1996, lacre: '1996, com "A sociedade em rede"',
        centro: [16, 54], peso: 0, cor: '#d9773a',
        posCapsula: [0, 0], posGuardiao: [0, 3], posPlaca: [-3, -2],
        placa: 'Universidade da Califórnia em Berkeley, onde Castells ensinou de 1979 a 2003. O livro lembra o campus como domínio tradicional dos hackers: foi aqui que nasceu o BSD, o Unix de Berkeley.',
        guardiao: {
          nome: 'Professora Nó',
          visual: { pele: PELE.c, cabelo: '#2b1d14', penteado: 'longo', oculos: true, roupa: '#8e4a2a', calca: '#3d2a1e', item: 'livro' },
          ola: [
            'Sente-se, Aprendiz, o seminário já vai começar. O posfácio do livro foi escrito por um sociólogo que estuda a sociedade em rede.',
            'Para ele, cada época tem uma tecnologia-chave. Na nossa, a fonte de produtividade é a capacidade de gerar, processar e transmitir informação.',
            'Responda:'
          ],
          pergunta: {
            texto: 'Que nome Manuel Castells dá ao novo paradigma tecnológico descrito no posfácio?',
            opcoes: ['Informacionalismo', 'Industrialismo', 'Mercantilismo'], certa: 0,
            dica: 'Está no título do posfácio: "O informacionalismo e a sociedade em rede".'
          },
          acerto: 'Exato. E a forma de organização dessa época é a rede. Tome a chave.',
          comChave: ['A cápsula está entre os dois pilares.'],
          depois: ['Castells lembra que tecnologia não decide sozinha o rumo da sociedade. Pessoas, valores e política também pesam.']
        },
        livro: {
          onde: 'Posfácio, de Manuel Castells: "O informacionalismo e a sociedade em rede"',
          resumo: [
            'Castells abre dizendo que a tecnologia é uma dimensão fundamental da mudança social, mas que só se entende junto com cultura, economia e política.',
            'Ele chama o paradigma atual de informacionalismo, baseado na microeletrônica, no software e na engenharia genética. O que define a época é a rede como forma de organizar empresas, Estados e a vida social.',
            'O texto liga isso aos hackers: a cultura aberta deles ajudou a criar a internet e o PC. A sociedade em rede, porém, também cria exclusão para quem fica fora dela.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Marta Roteadora', papel: 'analista de uma empresa que acabou de "virar rede"', data: '1996',
            texto: [
              'Ao futuro: minha empresa trocou os andares de chefia por equipes ligadas por e-mail, em três países. Chamam isso de empresa em rede.',
              'Trabalho de casa duas vezes por semana com um modem que apita. Dizem que logo todo mundo vai trabalhar assim.',
              'Minha aposta: a rede vai acabar com os grandes centros de poder. Ninguém mais vai mandar em todo mundo.'
            ]
          },
          linha: [
            [1969, 'A ARPANET conecta seus primeiros computadores.'],
            [1971, 'A Intel lança o microprocessador 4004.'],
            [1991, 'A Web é aberta ao público.'],
            [1996, 'Castells publica "A sociedade em rede", primeiro volume da trilogia "A era da informação".'],
            [1998, 'Sai o terceiro volume da trilogia, "Fim de milênio".'],
            [2001, 'Castells escreve o posfácio de "A ética dos hackers".']
          ],
          artefato: {
            titulo: 'hierarquia contra rede (diagrama)', lang: 'ascii',
            codigo: '  HIERARQUIA               REDE\n\n      [A]               [A]---[B]\n     /   \\               | \\ / |\n   [B]   [C]             |  X  |\n   / \\     \\             | / \\ |\n [D] [E]   [F]          [C]---[D]\n\n um caminho só        vários caminhos'
          },
          previsoes: [
            ['A rede vai acabar com os grandes centros de poder.', 'errou', 'A rede criou novos centros: poucas plataformas concentram busca, redes sociais, comércio e nuvem.'],
            ['Logo todo mundo vai trabalhar de casa.', 'meio', 'O trabalho remoto cresceu muito depois de 2020, mas está longe de ser de todo mundo e varia muito por profissão.'],
            ['A empresa vai se organizar em rede.', 'acertou', 'Equipes distribuídas, terceirização global e cadeias de fornecedores conectadas viraram o padrão.']
          ],
          inventario: ['1 modem de 28,8 kbps', '1 organograma rasgado ao meio', '1 crachá de visitante do campus']
        },
        fontes: [
          ['A era da informação: economia, sociedade e cultura (verbete)', 'https://en.wikipedia.org/wiki/The_Information_Age:_Economy,_Society_and_Culture'],
          ['Manuel Castells (verbete)', 'https://pt.wikipedia.org/wiki/Manuel_Castells'],
          ['Manuel Castells no Departamento de Sociologia de Berkeley', 'https://sociology.berkeley.edu/user/527'],
          ['Berkeley Software Distribution (verbete)', 'https://pt.wikipedia.org/wiki/Berkeley_Software_Distribution']
        ],
        fragmentos: [
          'A trilogia de Castells tem três volumes: "A sociedade em rede" (1996), "O poder da identidade" (1997) e "Fim de milênio" (1998).',
          'Castells revisou bastante "A sociedade em rede" na edição de 2010, com um prefácio novo.'
        ],
        extras: [
          { tipo: 'placa', pos: [4, -2], titulo: 'Unix de Berkeley', texto: 'No fim dos anos 1970, estudantes daqui começaram a distribuir o BSD, uma versão do Unix feita na universidade e passada adiante com o código.' }
        ]
      },

      /* ============================================================ ARQUIVO · apêndice */
      {
        id: 'arquivo', bioma: 'homebrew', nome: 'Garagem do Homebrew', tech: 'Apêndice · Breve história', ano: 1975, lacre: '5 de março de 1975, numa garagem em Menlo Park',
        centro: [52, 88], peso: 0, cor: '#8a7fa0',
        posCapsula: [0, 0], posGuardiao: [2, 0], posPlaca: [-2, 2],
        placa: 'Garagem do Homebrew, Menlo Park. Em março de 1975, uns trinta curiosos se reuniram numa garagem para ver um Altair. Em volta, as lápides das máquinas e ideias que vieram antes.',
        guardiao: {
          nome: 'Coveira Bit',
          visual: { pele: PELE.a, cabelo: '#2b2b2b', penteado: 'curto', chapeu: 'cartola', corChapeu: '#1f1f24', roupa: '#2f2f38', calca: '#1f1f24', item: 'pa' },
          ola: [
            'Boa noite, Aprendiz. Não tenha medo: aqui só se enterra o que já cumpriu seu papel.',
            'O apêndice do livro conta a história do hackerismo em tom de paródia bíblica, com "gêneses" e "evangelhos". É uma brincadeira, não um documento histórico. Os fatos reais estão nas lápides.',
            'Uma pergunta de história:'
          ],
          pergunta: {
            texto: 'Em que clube de 1975 hobbistas trocavam ideias sobre computadores montados em casa, e onde Wozniak mostrou seus projetos?',
            opcoes: ['Homebrew Computer Club', 'Tech Model Railroad Club', 'Clube do Mainframe Fechado'], certa: 0,
            dica: '"Homebrew" quer dizer feito em casa.'
          },
          acerto: 'Isso. A primeira reunião foi numa garagem, em março de 1975, com uns trinta curiosos e um Altair. Tome a chave.',
          comChave: ['A cápsula está na frente da garagem, descendo a trilha.'],
          depois: ['Leia as lápides. Cada uma conta um capítulo real da história que o apêndice conta em forma de paródia.']
        },
        livro: {
          onde: 'Apêndice, "Uma breve história do hackerismo na computação"',
          resumo: [
            'O apêndice reconta a história da computação como paródia de texto sagrado: os "filhos de Von Neumann", as corporações de mainframe e suas licenças, a chegada do PC, da Microsoft, do Linux e da Web.',
            'O tom é irônico. Ele não deve ser lido como fonte de fatos. Por isso o jogo põe ao lado as datas verificadas.',
            'A ideia de fundo é a mesma do livro: as grandes mudanças da computação vieram, muitas vezes, de hackers que compartilharam o que criaram.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Gilda Soldador', papel: 'hobbista com um Altair na mesa da cozinha', data: 'março de 1975',
            texto: [
              'Ao futuro: fui a uma reunião numa garagem. Trinta pessoas, um computador em kit sem teclado e sem tela, só chaves e luzinhas.',
              'Todo mundo trocava esquemas e programas, de graça. Um rapaz alto não largava o ferro de solda.',
              'Minha aposta: computador em casa nunca vai passar de passatempo de quem gosta de soldar.'
            ]
          },
          linha: [
            [1945, 'John von Neumann descreve a arquitetura de programa armazenado.'],
            [1969, 'Nasce o Unix, na Bell Labs, e a ARPANET entra no ar.'],
            [1975, 'Primeira reunião do Homebrew Computer Club, em 5 de março. Paul Allen e Bill Gates fazem um BASIC para o Altair.'],
            [1976, 'Gates publica a "Carta aberta aos hobbistas", contra a cópia do BASIC. A Apple I é apresentada.'],
            [1983, 'Stallman anuncia o projeto GNU.'],
            [1991, 'Nascem o Linux e a Web.']
          ],
          artefato: {
            titulo: 'Carta aberta aos hobbistas, Bill Gates, 1976 (trecho)', lang: 'en',
            codigo: 'As the majority of hobbyists must be aware,\nmost of you steal your software.\n\n-- An Open Letter to Hobbyists, 1976'
          },
          previsoes: [
            ['Computador em casa vai ser só passatempo.', 'errou', 'O PC virou ferramenta de trabalho em poucos anos, e hoje o celular é um computador no bolso.'],
            ['Trocar programas de graça vai continuar normal.', 'meio', 'O software virou produto pago, como queria a carta de Gates. Mas o software livre manteve viva a troca, e hoje as duas coisas convivem.'],
            ['Quem solda vai continuar mandando.', 'meio', 'O hardware aberto voltou com Arduino, Raspberry Pi e impressão 3D, mas o grosso do mercado ficou com grandes fabricantes.']
          ],
          inventario: ['1 Altair 8800 com chaves no painel', '1 boletim do clube, fotocopiado', '1 fita cassete com um BASIC copiado']
        },
        fontes: [
          ['Homebrew Computer Club (verbete)', 'https://en.wikipedia.org/wiki/Homebrew_Computer_Club'],
          ['An Open Letter to Hobbyists (verbete)', 'https://en.wikipedia.org/wiki/An_Open_Letter_to_Hobbyists'],
          ['Unix (verbete)', 'https://pt.wikipedia.org/wiki/Unix']
        ],
        fragmentos: [
          'A carta de Gates alegava que menos de 10% dos donos de Altair tinham comprado o BASIC.',
          'No fim do livro, Himanen cita Tom Pittman, do Homebrew Computer Club, comparando a alegria de criar com a de um criador diante da obra pronta.'
        ],
        extras: [
          { tipo: 'tumulo', pos: [-6, -3], titulo: 'Multics', texto: 'Aqui jaz o Multics. A Bell Labs saiu do projeto em 1969, e da saída nasceu o Unix.' },
          { tipo: 'tumulo', pos: [-3, -3], titulo: 'ARPANET, 1969 a 1990', texto: 'Aqui jaz a ARPANET. Foi desligada em 1990, depois que a internet cresceu em volta dela.' },
          { tipo: 'tumulo', pos: [3, -3], titulo: 'Altair 8800', texto: 'Vinha em kit, sem teclado e sem tela: chaves e luzes no painel. Mesmo assim, mudou tudo.' },
          { tipo: 'tumulo', pos: [6, -3], titulo: 'Spacewar!, 1962', texto: 'Não foi vendido. O código passou de mão em mão entre universidades.' },
          { tipo: 'tumulo', pos: [-4, 4], titulo: 'Netscape Navigator', texto: 'Aqui jaz o Netscape Navigator, aposentado em 2008. Dez anos antes, em 1998, teve o código aberto, e dele nasceu o Mozilla.' },
          { tipo: 'tumulo', pos: [4, 4], titulo: 'Software de brinde', texto: 'Aqui jaz o software que só vinha embutido no preço do hardware. A IBM passou a vender os dois separados em 1969. Na paródia do apêndice, as licenças são o pecado das corporações de mainframe.' }
        ]
      },

      /* ============================================================ SÉTIMO DIA (final) */
      {
        id: 'setimo', bioma: 'santuario', nome: 'Santuário do Domingo', tech: 'Cap. 7 · Criatividade', ano: 2001, lacre: '2001, ano do livro',
        centro: [116, 18], peso: 0, cor: '#6fd3e0',
        posCapsula: [0, 0], posGuardiao: [2, 0], posPlaca: [-2, -3], posAltar: [-3, 2],
        placa: 'Santuário do Domingo. Sete pedras, sete valores. O último só aparece para quem viveu os outros seis.',
        guardiao: {
          nome: 'Guardiã do Sétimo Dia',
          visual: { pele: PELE.c, cabelo: '#e8e8f0', penteado: 'longo', chapeu: 'boina', corChapeu: '#2e3a6b', roupa: '#3b3f7a', calca: '#23264d', manto: true, oculos: true, item: 'luneta' },
          requerTodas: true,
          espera: [
            'Você chegou cedo, Aprendiz. O domingo não se alcança pulando a semana.',
            'Volte quando tiver aberto as outras dez cápsulas: paixão, liberdade, valor social, abertura, atividade, cuidado e o que há em volta deles.'
          ],
          ola: [
            'Enfim, Aprendiz. Você saiu do Mosteiro da Sexta-feira e atravessou a semana inteira.',
            'O último capítulo se chama "Descanso". Ele junta os seis valores e revela o sétimo, que só aparece para quem vive os outros.',
            'Última pergunta:'
          ],
          pergunta: {
            texto: 'Qual é o sétimo valor da ética hacker, o que faz do hacker um "herói" segundo o capítulo 7?',
            opcoes: ['A criatividade', 'A estabilidade', 'A determinação'], certa: 0,
            dica: 'Estabilidade e determinação estão na lista do Mosteiro, não na dos hackers.'
          },
          acerto: 'Isso: criatividade. É usar com imaginação as próprias habilidades, superar-se e dar ao mundo algo novo e valioso. Tome a última chave.',
          comChave: ['A cápsula está no centro do círculo de pedras.'],
          depois: ['O Altar do Sétimo Dia, aqui ao lado, espera a sua contribuição. O que você quer criar?']
        },
        livro: {
          onde: 'Capítulo 7, "Descanso", na conclusão do livro',
          resumo: [
            'Himanen resume as duas listas. Os valores dominantes da sociedade em rede, herdeiros da ética protestante, são dinheiro, trabalho, otimização, flexibilidade, estabilidade, determinação e contabilização de resultados.',
            'Os da ética hacker são paixão e liberdade (trabalho), valor social e abertura (dinheiro), atividade e cuidado (rede). O sétimo é a criatividade.',
            'Ele fecha voltando ao Gênesis: em vez de trabalhar seis dias por dever e descansar no sétimo, o hacker busca uma vida em que o trabalho já tenha algo de domingo. O próprio autor avisa que poucos hackers vivem todos esses valores.'
          ]
        },
        capsula: {
          carta: {
            autor: 'Nina Sétima', papel: 'leitora da primeira edição do livro', data: '2001',
            texto: [
              'Ao futuro: terminei de ler um livro que diz que dá para trabalhar como quem descansa no domingo, com paixão, com liberdade e para os outros.',
              'Parece bonito demais. Meu escritório ainda tem cartão de ponto.',
              'Minha aposta: daqui a 25 anos, ou todo mundo vai trabalhar assim, ou ninguém vai lembrar desse livro.'
            ]
          },
          linha: [
            [1904, 'Weber descreve a ética protestante.'],
            [1961, 'Os hackers do MIT começam a programar o PDP-1.'],
            [1985, 'O Manifesto GNU propõe compartilhar software como dever ético.'],
            [1991, 'Nascem o Linux e a Web.'],
            [2001, 'Himanen publica "A ética dos hackers", com prefácio de Torvalds e posfácio de Castells.'],
            [2026, 'Você abre esta cápsula.']
          ],
          artefato: {
            titulo: 'as duas listas de sete valores, segundo o capítulo 7', lang: 'tabela',
            codigo: 'MOSTEIRO (sociedade em rede)   DOMINGO (ética hacker)\n-----------------------------  ----------------------\ndinheiro                       paixão\ntrabalho                       liberdade\notimização                     valor social\nflexibilidade                  abertura\nestabilidade                   atividade\ndeterminação                   cuidado\ncontabilização dos resultados  criatividade'
          },
          previsoes: [
            ['Ou todo mundo vai trabalhar assim, ou ninguém vai lembrar.', 'meio', 'Nem um nem outro. Parte das ideias virou prática comum (código aberto, horário flexível), e parte virou discurso de empresa sem a substância.'],
            ['O cartão de ponto vai sumir.', 'meio', 'O cartão de papel sumiu, mas o controle de jornada ficou digital e muitas vezes mais detalhado.'],
            ['O livro vai envelhecer.', 'acertou', 'O otimismo com a rede de 2001 contrasta com a concentração de plataformas e a vigilância de hoje. Os valores propostos continuam sendo uma boa régua.']
          ],
          inventario: ['1 exemplar do livro com as orelhas dobradas', '1 lista de sete valores, escrita à mão', '1 página em branco para a sua contribuição']
        },
        fontes: [
          ['The Hacker Ethic and the Spirit of the Information Age (verbete)', 'https://en.wikipedia.org/wiki/The_Hacker_Ethic_and_the_Spirit_of_the_Information_Age'],
          ['Pekka Himanen (verbete)', 'https://en.wikipedia.org/wiki/Pekka_Himanen']
        ],
        fragmentos: [
          'O capítulo 7 fecha com a metáfora do Gênesis, a mesma com que o capítulo 1 começou.',
          'Himanen repete várias vezes que poucos hackers compartilham todos os sete valores. A ética é um tipo ideal, não um retrato de todo mundo.'
        ],
        extras: [
          { tipo: 'placa', pos: [-6, -1], titulo: 'Círculo dos Sete', texto: 'Doze pedras no círculo, mas só sete valores. As outras cinco ficam livres para o que você inventar.' }
        ]
      }
    ]
  };

  CT.data.referencia = LIVRO;
})();
