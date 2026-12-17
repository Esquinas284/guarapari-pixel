# Guarapari Pixel 68 · Praça

Sala leve (`place:praca`), separada do mapa, que abre antes de a cidade montar. Link direto: `/?praca`. Para pular a tela de chegada: `/?cidade`.

| Parte | Onde |
| --- | --- |
| Regras iguais no jogo e no servidor (medidas, caminhos, trio, bexiga, frases, calendário da festa) | `site/js/praca-regras.js` = `api/praca-regras.mjs` (o teste confere se são idênticos) |
| Servidor: inclinação, tombo, acertos, figurantes, presença e chapéu | `api/praca.mjs` |
| Tela e controles | `site/js/praca.js`, `site/praca.css` |
| Chegada: criar boneco e nome, voltar, entrar com @ | `site/js/praca-entrada.js` |
| Cinco botões (Mapa, Amigos, Roupas, Casa, Novidades) | `site/js/praca-menu.js` |
| Lista de novidades (trocar o `id` do primeiro item acende a bolinha) | `site/js/novidades.js` |
| Arte e som (tudo por código) | `site/js/praca-arte.js`, `site/js/praca-som.js` |
| Filtro do chat livre | `api/filtro.mjs` |

- **Festa:** sexta, 20h às 22h (Brasília). A primeira data fica em `FESTA.primeira`, nos dois arquivos de regras. Ficar 3 minutos dá o chapéu daquela sexta, confirmado pelo servidor.
- **Conversa:** na praça só existem frases prontas; o servidor recebe o número da frase, nunca texto. No chat da cidade, o modo de frases prontas é o padrão e o texto livre é opcional.
- **Prefeito:** na festa o prefeito eleito da cidade (`cidade.json`) entra como figurante identificado; se ele estiver jogando, vale o boneco dele.
- **Figurantes:** 10 moradores reais sorteados a cada 30 minutos, com nome em cinza, sem contar como jogadores. Jogador de verdade tem nome verde e círculo no chão.
- **Números:** `DATA_DIR=/srv/guaraparipixel-online/data node api/relatorio-praca.mjs` mostra pessoas por dia, pico simultâneo e quantos voltaram em 7 dias.
- **Publicar:** primeiro o servidor (`tools/atualizar-online.sh`), depois o site. Com o servidor antigo, a praça avisa que ainda está sendo montada.
- **Mapa:** a pizzaria abre por cima da praça; praia, pet shop, casa e passeio montam a cidade e já começam jogando no lugar (`chegarEm` em `site/js/app.js`).
- **Onde as pessoas param:** `POST /api/passo` grava só conta anônima, dia e nome do passo (lista fechada em `api/praca.mjs`); o relatório mostra uma coluna por passo.
- **Nome de visitante:** passa pelo filtro do chat; nome impróprio vira "Visitante".
- **Se o Vercel não publicar:** confira se o commit da `main` recebeu o status "Vercel" no GitHub. Sem status, o aviso se perdeu (aconteceu em 17/12/2026); um novo commit na `main` dispara a publicação.
