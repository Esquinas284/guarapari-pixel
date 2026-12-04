# Guarapari Pixel 59 · Aeroporto Costa do Sol

O Aeroporto Costa do Sol ocupa o terreno público a oeste da Rodovia do Sol, antes da Praça do Encontro e da Vila Natalina. A comparação com o mapa anterior preservou os 815 lotes, seus IDs, a praça e a vila. A nova via liga o terminal à rodovia. A parada Aeroporto Costa do Sol consta da rede gratuita de ônibus. O mapa, a busca, o GPS e o diário oferecem acesso à aviação.

## Linha do horizonte

| Etapa | Onde jogar | Objetivo |
| --- | --- | --- |
| Agente de aeroporto · Malas para Setiba | Terminal | Encaminhar cinco bagagens com base nas etiquetas e no painel de destinos. A associação de destinos aos portões varia entre tentativas. |
| Comissário(a) de bordo · Janela para o mar | Portão Leste | Memorizar os pedidos dos passageiros fictícios e atender os cinco assentos na ordem da chamada. |
| Cadete · Circuito das Três Ilhas | Escola de Aviação | Subir, cruzar três arcos e pousar na faixa verde de aproximação. |
| Piloto(a) regional · Ponte aérea do Morro | Escola de Aviação | Cruzar quatro arcos, compensar o vento e pousar. |
| Comandante · Luzes da Enseada | Escola de Aviação | Completar quatro arcos em céu noturno e pousar sob um vento mais forte. |

As certificações exigem 70 de 100 pontos. Cada etapa tem recorde e pode ser repetida. Pousos fora da faixa terminam em arremetida com instrução de recuperação. Com os cinco certificados, a formatura no terminal concede 180 moedas e 120 XP uma vez. Bia, Luísa e Raul são personagens fictícios.

Qualquer visitante pode aprender e se certificar. Escolher Aviação na Agência habilita salário, XP profissional e histórico de turnos aprovados, com os limites de repetição comuns às profissões. Após a credencial de solo, o uniforme opcional pode ser usado no aeroporto. A aparência principal e as skins exclusivas permanecem guardadas. A carreira, as certificações e o uniforme são gravados no salvamento existente.

O tráfego ambiente aproxima a aeronave, toca a pista, segue ao pátio, decola e sobrevoa os bairros costeiros. O Mirante da Pista mostra a fase do tráfego. O passageiro pode assistir ao sobrevoo e à chegada no passeio panorâmico, com vista do próprio mapa e troca de lado da janela.

As três telas de atividade são desenhadas em Canvas 2D. O mapa usa sua camada estática para terminal, hangar, torre, pinturas de pista e sinalização. O avião animado é recortado pela câmera. No modo leve, as atividades usam canvas de 300 × 190, limitam a renderização a 30 quadros por segundo e simplificam efeitos. As animações da partida param em segundo plano. As obras visuais e o código do aeroporto foram criados para este jogo.

## Ajustes da Maré Viva incluídos

- Entrada de visitante visível e independente da primeira resposta da conta. Quando um progresso diferente já existe na nuvem, a conta pede escolha antes de substituir o progresso aberto.
- Primeira tarde na Praia do Morro com pesca guiada e rally de três bolas. A busca encontra atividades no mapa e a ação principal pode ser executada com um toque. O joystick oferece lado e posição configuráveis.
- Frescobol com rally, treino e desafio. Surf com treino, modo avançado e dicas após a queda. Caranguejos têm aviso antes de aparecer. Pesca, frescobol, surf e caranguejos oferecem revanche. A escavação do tesouro guarda camadas concluídas.
- Corrida de bike com treino, parciais, recuperação no último arco e referência visual do recorde pessoal. Passeio de jet ski no mar acessível antes do nível do circuito.
- Turnos de experiência, estimativas de pagamento e especializações nas profissões anteriores. Cozinha com duas comandas simultâneas, DJ com dificuldade e teclado, entregador com variação de destinos incluindo o aeroporto. As operações policiais pontuam acompanhamento com espaço entre os veículos.
- O Varal de Perocão oferece escolha entre fotografia e pesca. O jogador pode substituir uma diária ainda intacta. O Festival da Orla reúne atividades de esporte, comércio, culinária, DJ e entregas e oferece convite à praça.

## Verificação

- `node tests/cidade-viva.mjs` e `node tests/aviacao.mjs` validam terreno, lotes, trajetórias, controles e pontuação das três rotas aéreas, recuperação e bloqueios de progressão, além dos sistemas existentes.
- `npm test --prefix api` executa a suíte de SQLite e WebSocket com dados isolados, incluindo login, recuperação, concorrência, chat, casas, gestos e carga simulada.
- `tools/test-aviacao-browser.mjs` percorre os cinco contratos, embarque no ônibus, pause, cancelamento, arremetida, nova tentativa, formatura e recarregamento. Emula Chromium a 320 × 568 e 640 × 360, CPU 4×, rede lenta e queda de conexão. Gera capturas da cidade e dos minigames.
- `tools/test-mega57-browser.mjs` e `tools/test-online-browser.mjs` cobrem regressões das atividades anteriores e da presença multiplayer com duas sessões.
- Nos testes de navegador, `PLAYWRIGHT_MODULE` aponta para o Playwright e `CHROMIUM_PATH` para o executável. `GP_QA_OUTPUT` define a pasta que recebe as capturas.
- Em uma amostra de 6,5 segundos a 320 × 568, DPR 2 e CPU emulada 4×, o modo leve registrou 30 FPS na versão 58 e 29,7 FPS na 59, com a aeronave visível em pouso. O heap JavaScript amostrado foi de 16 MiB e 19,5 MiB, respectivamente. A amostra usa a câmera parada e cobre apenas o heap JavaScript, que varia com a coleta de lixo.
- Falta aferir FPS, memória total, aquecimento e bateria com Android de 2–3 GB e iPhone físicos. Economia autoritativa no servidor e atividades cooperativas do Festival com verificação no servidor continuam pendentes. O voo é individual e não tem ranking competitivo global.

## Publicação e VPS

A Aviação roda com o backend em uso. A atualização do cliente usa a publicação existente do GitHub Pages. O procedimento de instalação futura dos módulos do multiplayer, incluindo backup SQLite e rollback, permanece no [relatório da versão 57](MEGA-UPDATE-57.md#instalação-futura-na-vps). Nenhuma ação na VPS é necessária para esta versão. Para reverter a publicação do cliente, reverta o commit desejado em `main` e acompanhe a nova execução do GitHub Pages. O identificador do release público consta em `site/release.json`.
