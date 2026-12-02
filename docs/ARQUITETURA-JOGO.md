# Guarapari Pixel: arquitetura do jogo

Meta: um jogo de cidade que a pessoa abra todo dia, com a qualidade de referência de Stardew Valley, a vida social de um MMO leve e a identidade de Guarapari. Os moradores são seguidores de verdade do @guaraparipixel.

## Camadas

| Camada | Onde | O que faz |
|---|---|---|
| Mundo | `site/js/world.js`, `paint.js` | Mapa determinístico de Guarapari (96×240 tiles de 8 px), pintado em 2x com detalhes de meio pixel |
| Vida | `gente.js`, `live.js` | Moradores com rotina pelo relógio real, mar, carros, nuvens, dia e noite |
| Personagem | `boneco.js`, `avatar.js` | Boneco 9×15 na mesma grade de pixel do mapa; 16 categorias de visual (cabelo, rosto, estampa, calçado, chapéu, óculos, acessório, objeto na mão, 18 fantasias), objeto da profissão escrita, código público GQ (o GP antigo continua valendo) |
| Jogo | `jogo.js`, `veiculos.js`, `casa.js`, `minigames.js` | Controle, física, veículos, pets, interiores, pescaria e frescobol, missões |
| Vida na cidade | `economia.js` | Mochila e itens, Horta Comunitária (cresce no tempo real, regar dobra), Mercado do Peixe, Casa da Lavoura (sementes e ferramentas), Quadro de Pedidos com moradores reais, amizade com corações e presentes, escavação diária de artefatos, Museu do Radium, cozinha na Panela de Meaípe, cocos |
| Geografia | `ilhas.js`, `config.js` | Ilhas visitadas de barco (Ilha Escalvada com farol e tesouro de 1677; Três Ilhas com bancos de areia e naufrágio), poças de maré com 6 bichos, peixe exclusivo (cherne); Píer de Perocão; trilha e Mirante do Morro da Pescaria; Guia de Praias (Três Praias, Castanheiras, Areia Preta, Bacutia, Peracanga, Guaibura) |
| Mini-games | `minigames.js` | Pesca com briga de tensão (tamanho em cm e recorde por espécie), frescobol com PERFEITO e combo, surf na Guaibura, caça aos caranguejos na Areia Preta, corrida de bike da orla com 6 arcos, roleta da sorte diária; vibração no celular |
| Missões e ajuda | `bicos.js`, `tutoriais.js` | Bicos pedidos pelos moradores na conversa (recado, item, foto, visita, cachorro), com seta e marcador de distância; tutorial curto na primeira vez de cada atividade; limpeza de praia (lixo diário dá moedas) |
| Progresso | `progresso.js` | XP, nível e título, moedas, prêmio diário, loja e envio pro ranking |
| Servidor | `api/server.mjs` (VPS, 127.0.0.1:5190, pelo túnel Cloudflare) | Ranking com limites contra trapaça. É aqui que entram contas e benefícios |
| Cartório | `bot/` (VPS) | Lê comentários do Instagram, cadastra moradores e visuais, e publica a cidade |

## Loop de retenção

1. **Todo dia:** prêmio por sequência de dias (50 → 400 🪙), 3 missões sorteadas iguais pra todos e a rotina dos moradores, que muda com o horário.
2. **Sessão:** plantar e voltar pra colher, atender pedidos, cavar os pontos do dia, pescar e cozinhar pra vender, conversar e presentear (corações), frescobol, conchas, explorar bairros e casas.
   Desempenho: modo leve automático em celular fraco (resolução limitada, sem nuvens, brilhos e vinheta, 30 fps).
3. **Longo prazo:** nível e título, ranking, coleção (álbum, balde, conchas) e um visual raro para exibir.
4. **Social:** o visual público vai por comentário no Instagram, o boneco aparece nos vídeos e a foto vira Stories.

## Monetização (preparada, ainda desligada)

- **Moedas** vêm só de jogar, por enquanto. A loja (`LOJA` em `progresso.js`) já tem preços e itens.
- **Benefícios pagos (futuro):** visuais exclusivos, pet raro, casa decorada, destaque no mapa e no vídeo, nome dourado no ranking, missões extras.
- **O que exige servidor:** contas com login (Instagram ou e-mail), compras validadas no servidor (Pix ou Stripe) e itens guardados no servidor. Nunca só no aparelho, porque dá pra editar.

## Próximas fases

1. **Contas:** login (com o @ verificado por comentário, como no visual), progresso salvo no servidor e entre aparelhos.
2. **Multiplayer leve:** ver outros jogadores andando (WebSocket pelo túnel), chat com frases prontas e emotes.
3. **Casa própria:** decorar o interior com móveis comprados, visitar a casa dos amigos.
4. **Mundo maior:** interiores do Radium, da Câmara e do quiosque; píer; ilhas de barco; clima (chuva, ressaca); eventos de verão.
5. **Economia:** trabalhos por profissão (salva-vidas resgata, pescador vende peixe, garçom entrega moqueca) que pagam moedas.
6. **Temporadas:** ranking semanal com prêmios, eleição para prefeito dentro do jogo.

## Posto de Saúde (votado nos Stories)
- Landmark `posto-saude` (config.js, x39 y138 10×5), desenhado em `drawLandmarks` (paint.js) com letreiro, cruz, porta de vidro e ambulância. Colisão via `BLOQUEIA`.
- Moradores do setor `saude` trabalham na frente do posto (gente.js); bombeiros seguem no Centro.
- No jogo: chegar na porta mostra "🏥 Entrar no Posto de Saúde" → `openPosto()` (app.js): check-up 1×/dia (+30 XP, +25 moedas, dica de um profissional real) e lista da equipe. Missão diária `checkup`.

## Ajustes de jogabilidade (dez/2026)
- **Pescaria 3.0** (`minigames.js`): beliscada antes de afundar (tocar cedo só avisa, 3 vezes espanta), 1,6 s pra fisgar, tensão sobe devagar e mais devagar ainda perto do topo, arrancada avisada 0,55 s antes, linha só arrebenta após 0,5 s no vermelho (0,42 s no Marlim). Depois de 2 derrotas seguidas vem "sorte de pescador" (peixe 25% mais manso). Calibrado por simulação: jogador médio pega tudo, desajeitado pega o Marlim ~metade das vezes.
- Segurar no celular usa `setPointerCapture` (o dedo pode escorregar do botão). Frescobol ignora toque muito cedo.
- **Movimento**: a pé 32/62 px/s (era 24/50); quinas fazem escorregar em vez de travar; bater em parede a pé não treme a tela.
- **Seta azul de missão** (`alvoMissao`): aponta pro lugar da 1ª missão que falta; tocar numa missão escolhe qual guiar. Amarela continua sendo bico/corrida.
- Celular: botão "Falar com…" centralizado (`translate` não briga com a animação), chip da eleição some durante o jogo, toast abaixo da barra, 1ª entrada mostra uma coisa de cada vez.
- Praia: moradores de folga se espalham pela areia larga em vez de fazer fila no calçadão.

## Profundidade do jogo (dez/2026, 2ª rodada)
- **Entrar com o @** (`api/multiplayer.mjs` /api/login, /api/pin; `online.js` entrarComArroba): o @ precisa ser morador (lista lida de `site/data/cidade.json`). 1ª vez entra direto; outro celular cai no mesmo progresso; PIN de 4–6 números é opcional (Perfil). Teste: `cd api && npm test`. Publicar o servidor: `sudo bash tools/atualizar-online.sh` no VPS.
- **Quests** (`quests.js`): doador fixo por filtro (morador ou personagem npc:*), ❗ pra pegar, 💬 pista, ❓ pra entregar. Passos por evento do jogo (`jogo.evento`). Diário no botão 📜, seta só na quest rastreada ou missão escolhida. Títulos aparecem em cima do nome.
- **Profissões do jogador** (`Carreira` em `quests.js`): 11 profissões, cada uma com lugar de trabalho, jogo próprio (`trabalhos.js`: consulta, suspeito, resgate, quiz, receita, fogo, obra, troco, ritmo + pesca e surf), salário por qualidade e nível, 4 turnos pagos/dia, promoção Estagiário → Lenda de Guarapari. Troca na Agência do Trabalhador (ao lado da Câmara). Morador começa na profissão que comentou.
- **Posto de Saúde por dentro** (`casa.js` gerarPosto): recepção (check-up), consultório (turno de médico), vacina, farmacinha (protetor = +30% surf/frescobol no dia), equipe real.
- **Tesouro de 1677** (`tesouro.js`): Seu Zé Mergulhador, Dona Cida Pescadora e Tito do Barco dão pistas; mapa em 3 pedaços (X na Praia do Morro, Areia Preta e Peracanga); depois barco → farol → baú na Escalvada.
- **Luz**: à noite, camada de escuro com furos de luz (postes, janelas, faróis, jogadores); de dia, sol suave. **NPCs**: andam pelas ruas (sem atravessar casas), param e andam, balõezinhos de conversa/emoção.
