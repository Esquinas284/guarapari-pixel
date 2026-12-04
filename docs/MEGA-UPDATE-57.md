# Guarapari Pixel 57 · Maré de Memórias

Base da atualização [73cf782](https://github.com/Esquinas284/guarapari-pixel/commit/73cf7827a4112c991f775a7117951c0e1d2cf788), versão 56. A cidade continua em Canvas 2D, com site estático e API HTTP/WebSocket separada. O ramo `cidade` continua abastecendo os dados públicos gerados pelo bot. A publicação do cliente usa GitHub Pages.

## Atividades de lazer

| Atividade | O que foi revisado na 57 |
| --- | --- |
| Pesca na praia, no píer e nas ilhas | A partida começa depois de o jogador ler as instruções e tocar em Começar. A pausa congela a janela da boia e solta a entrada de pressão. O resumo da captura mostra espécie e tamanho. Seguem valendo os recordes e os fatores de raridade existentes. |
| Frescobol | Pontos, rebatidas e rebatidas perfeitas são contabilizados separadamente. A diária de oito rebatidas agora usa a contagem certa. A sequência de combo e o recorde permanecem. |
| Surf na Guaibura | Início explícito, pausa e resultado que explica a distância de salto. Cancelar antes do resultado abandona a tentativa. |
| Caranguejos na Areia Preta | Cronômetro começa depois da leitura das instruções. Área de toque aumentada, partículas limitadas e resultado com pontos e erros. |
| Corrida de bike | Contagem regressiva visível, bike parada antes da largada, cronômetro acompanha o tempo em jogo e desembarcar cancela a corrida. |
| Jet ski | Passeio no mar e circuito opcional de cinco portões no próprio mapa, usando o mesmo veículo. Inclui direção ao próximo portão, limite de 60 segundos ativos, recorde e opção de cancelar. |
| Roleta diária | O resultado pode ser lido antes de voltar à cidade. Fechar após o início do giro entrega o prêmio sorteado e conta o giro do dia. O giro gratuito e a tabela de prêmios existente foram mantidos. |
| Tesouro de 1677 | Bússola e escavação preservam a solução alcançada ao fechar o painel. O jogador pode retomar a história a partir de pistas e itens já registrados. |
| Gothampari | Auditoria das cinco fases: enigmas, beco, telhados, cofre e confronto fictício com Dr. Maré. Pausa e relógio ativo, limpeza de eventos, tamanho de canvas menor e inimigos fictícios no beco. |
| Praia, casas e eventos | Revisão dos pontos de escavação diária, conchas, lixo, banho, carinhos, horta, cozinha, vendas, poças de maré, naufrágio, mirante, interações domésticas, presentes do Natal e eventos de multiplicador. As rotinas continuam disponíveis nos pontos originais. |

Os minigames de tela com pausa podem ser reiniciados pelo ponto original do mapa. As atividades com resultado já registrado concluem normalmente ao fechar o resultado. Tentativas canceladas antes de terminar deixam o local disponível para nova partida.

## Carreiras

As 14 carreiras usam o mesmo ciclo de entrada no local, escolha de turno, experiência, pagamento escalonado e histórico. Os modos de ordens e atendimentos continuam disponíveis conforme o nível. Atividades práticas em Canvas receberam início explícito, pausa, resultado persistente e descarte do quadro ao sair.

| Carreira jogável | Atividade prática e intervenção |
| --- | --- |
| Médico | Encaminha visitantes fictícios ao setor correto do posto. Cartões apresentam cadastro, recepção, arquivo e outros pedidos. |
| Policial | Reconhecimento de personagens fictícios na prática e operações próprias no mapa. |
| Salva-vidas | Lançamento de boias dentro da janela de resgate. |
| Professor | Quiz educativo com leitura, seleção e janela de resposta. |
| Cozinheiro | Sequências de ingredientes da moqueca. A pontuação máxima corresponde ao total de ingredientes das quatro rodadas e o intervalo entre pedidos obedece à pausa. |
| Bombeiro | Jogo de coordenação fictício para conter focos, com temporização do turno. |
| Pedreiro | Montagem com peças e lógica espacial. |
| Comerciante | Caixa do mercado. Pagamentos gerados sempre cobrem o valor do pedido, inclusive lotes grandes nas faixas avançadas. |
| DJ | Sequência original de 26 notas, batida sintetizada e julgamento pelo mesmo relógio das notas. Placar mostra acertos, perfeitas e maior combo. |
| Pescador | Pescaria por tensão com dificuldade por espécie e registro mantido por peixe. |
| Surfista | Surf de salto e coleta na Guaibura com opções de pausa e cancelamento. |
| Mecânico | Bancada de quatro módulos, seletores que exigem combinar cor e número. |
| Bartender | Sucos sem álcool com quantidades individuais, esvaziar copo, servir e conferir comanda. |
| Entregador | Quebra-cabeça de rotas mantido. Turno adicional com três encomendas no mercado, na Panela e em uma residência, GPS, verificação de etiqueta e histórico remunerado. O roteiro em andamento pode ser retomado. |

A troca de profissão mantém XP e contratos anteriores. A 57 não introduz especializações nem uma coleção de uniformes por carreira. Os uniformes e benefícios existentes continuam no jogo.

## Missões e polícia

- O diário mostra todas as histórias disponíveis e recupera registros duráveis, como praias descobertas, marlim pescado, visitas culturais, nível profissional, peças e tesouro. Dona Cida assume a oferta se o filtro de moradores ficar vazio. NPCs moradores podem concluir diálogos de missão quando estão em casa.
- A história **Maré de memórias** combina observação de caranguejos na Areia Preta com pesca no píer de Perocão, com Dona Cida como personagem fictícia. Missões diárias de bairros, praias, bicos e escavação ganham alvos úteis para o GPS.
- Categorias examinadas no código: histórias e pré-requisitos, diárias rotativas, bicos, roteiros profissionais, missões de trabalho e contratos, visitas e passaporte, economia e museu, tesouro e ilhas, Natal e especiais, conquistas e ocorrências da Central.
- Quadro, academia e achados e perdidos voltam a processar listas de botões corretamente. O atendimento comunitário começa no bairro e termina com o arquivamento do relatório no QG. Encerrar o aplicativo nessa etapa permite retomar do relatório.
- A perseguição termina com reconhecimento da placa do veículo fictício. A proximidade sustenta o acompanhamento, e perder o alvo abre nova tentativa no mesmo chamado. O progresso é salvo ao aceitar a ocorrência e ao passar à identificação. Uma interrupção no meio da perseguição retorna ao último ponto salvo.
- O código da API aceita cooperação por rádio entre dois jogadores autenticados. Valida a profissão gravada, presença recente na cidade e distância do chamado. Cada chamado recebe uma confirmação por vez e não concede moedas, XP ou bônus competitivos. O atestado expira, e um reinício encerra convites em aberto.
- Identidades, casas, veículos, skins, pets e progressão continuam nas chaves existentes. A 57 acrescenta campos opcionais e delega a gravação à rotina de salvamento e controle de versão já usada pelo jogo.

## Mobile e contas

- Canvas das atividades compartilhadas em 300 × 190 pixels no modo leve. A simulação conhece sua área lógica e os controles usam a posição CSS real do toque.
- O mapa para de renderizar atrás dos minigames. O modo leve limita quadros e efeitos nas atividades, reduz canvas de cenas policiais e do Gothampari, limita as partículas e evita sombras e desfoque em pontos quentes. Tráfego de movimento e consultas periódicas de chat ficam suspensos com a aba oculta.
- Pausar solta o dedo virtual. Cancelar ou terminar remove o listener de teclado, a captura e o RAF do minigame. Os controles da moldura mantêm 44 px CSS e ficam ao lado do canvas em telas baixas na horizontal.
- No modo leve, o canvas de jogo de 300 × 190 tem 57.000 pixels, frente a 513.000 pixels do canvas 900 × 570 anterior. Trata-se da área de rasterização por canvas. A taxa de quadros, memória total, consumo de bateria e aquecimento exigem medição no dispositivo.
- A API mantém o código de recuperação acessível na criação de um novo login por arroba. O cliente preserva o código já salvo ao entrar novamente na mesma conta. Salvamentos concorrentes consultam a revisão do banco depois de receber o corpo da requisição.
- O login de moradores sem PIN ainda depende do modelo legado. Verificação externa de titularidade e economia autoritativa para moedas, itens e patentes seguem pendentes. Os limites de ranking continuam operando. O servidor recebe formatos legados de save e pode ser atualizado depois do cliente.

## Verificações

- `node tests/cidade-viva.mjs` cobre a cidade e as regressões de carreiras, posições, casas e skins, animação, gráficos, minigames, polícia, jet ski, entregas e checkpoints.
- `npm test --prefix api` usa SQLite temporário e clientes WebSocket e cobre login e PIN, código de recuperação, salvamento concorrente, ranking, chat, aviso oficial, casas, gestos, benefícios e rádio cooperativo de confirmação única.
- `tools/test-online-browser.mjs` roda duas sessões Chromium com telas móveis e cobre entrada, presença, movimento, aparência, ranking, gravação, expiração de token, perda de conexão e recuperação em outro dispositivo.
- `tools/test-mega57-browser.mjs` usa o app e a API em loopback. Abre e cancela as 14 atividades práticas, percorre telas 320 × 568, 360 × 640 e 640 × 360, verifica etapas e gera capturas. Para simular deslocamento longo em alguns fluxos, o teste posiciona o jogador no destino e usa as ações normais para progredir.
- Repetir os testes de navegador com Playwright disponível e `CHROMIUM_PATH` apontando para o Chromium instalado. `PLAYWRIGHT_MODULE` permite usar uma instalação local do Playwright sem alterar as dependências da produção. `GP_QA_OUTPUT` recebe a pasta de capturas do teste 57.
- Cobertura que falta para declarar a missão integralmente concluída: vitória e repetição em cada minigame, percurso de ponta a ponta de cada história, condução completa da perseguição e todas as variantes de investigação e blitz. Ainda faltam Safari/iOS físico, Android de 2–3 GB, benchmark comparativo no mesmo aparelho e sessão prolongada para medir bateria e estabilidade térmica.

## Instalação futura na VPS

Preparar uma janela de atendimento e usar o SHA publicado da 57 previamente verificado. Antes, verificar a disponibilidade do comando preexistente de backup, a saúde do serviço e os arquivos de chave já provisionados. O comando abaixo atualiza apenas até a revisão selecionada, exige fast-forward e usa o instalador existente que gera backup antes da troca de arquivos. Use o SHA confirmado no relatório da publicação.

```bash
(
  set -euo pipefail
  release='COLE_AQUI_O_SHA_PUBLICADO_DA_57'
  [[ "$release" =~ ^[0-9a-f]{40}$ ]]
  cd /srv/apps/guaraparipixel
  git diff --quiet
  git diff --cached --quiet
  git fetch origin main
  git merge-base --is-ancestor "$release" origin/main
  git merge --ff-only "$release"
  test "$(git rev-parse HEAD)" = "$release"
  sudo test -s /srv/guaraparipixel-online/data/admin-chat.token
  sudo test -s /srv/apps/guaraparipixel/bot/data/.admin-chat.token
  sudo bash tools/atualizar-online.sh
  curl -fsS http://127.0.0.1:5191/api/saude | node -e '
    const api = JSON.parse(require("node:fs").readFileSync(0, "utf8"))
    if (api.ok !== true || api.features?.policeAssist !== true) process.exit(1)
    console.log("API saudável com rádio cooperativo")
  '
)
```

O instalador usa o backup consistente de SQLite já documentado em [Operação do multiplayer](MULTIPLAYER_STATUS.md) e guarda os arquivos anteriores em `/var/backups/guaraparipixel/servidor-<carimbo UTC>`. Ele repõe os arquivos anteriores se o serviço atualizado não responder à checagem local. Se a checagem adicional de capacidade depois da instalação falhar, restaure somente os módulos `.mjs` do backup identificado pelo carimbo retornado, com proprietário `root:gp-online` e modo `640`. Reinicie apenas `guaraparipixel-online` e verifique `/api/saude`. O banco em uso preserva os salvamentos posteriores à instalação.

Para restaurar dados apenas em caso de problema no banco, primeiro recupere a cópia em diretório temporário, rode `PRAGMA integrity_check` e compare contagens. Em janela de serviço, preserve o banco ativo e seus arquivos WAL/SHM antes de instalar a cópia verificada. Para reverter o cliente público, use `git revert` em uma `main` atualizada e confirme a nova execução do GitHub Pages.
