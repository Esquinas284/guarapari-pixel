# Guarapari Pixel 63 · Guarda da Costa

O **Quartel Guarda da Costa** fica entre Perocão e a Praia do Morro, junto à Rodovia do Sol. Abra **Bombeiros e quartel** pelo menu do jogo para traçar o GPS. Há um novo acesso pela rodovia e uma parada de ônibus. A comparação com a versão 62 confirmou os 815 lotes com os mesmos IDs, coordenadas, quadras e bairros, além de todas as paradas anteriores.

| Área | Experiência |
| --- | --- |
| Pátio | Theo conduz o treino **Linha d’água**, um quebra-cabeça de rotação em três tabuleiros. Conectar a bomba à saída libera a primeira ocorrência. O pátio também reúne o inventário, o simulado de rádio e Janelas em chamas. |
| Central | Mara libera quatro chamados em sequência. Cada chamado gera um destino no mapa e fica anotado até concluir ou cancelar. |
| Campo | No píer, no mercado, na Areia Preta e em Meaípe, escolha caminhos, administre a água e conduza um resgate por vez até a saída. As ocorrências avançadas adicionam mais personagens e brasas que avançam conforme as jogadas. |
| Vestiário | Iara mostra as cinco patentes. O primeiro resgate libera o uniforme para bombeiros contratados. O quarto concede o título **Guarda da Costa**. |

A tela de resultado explica como melhorar a próxima tentativa. Bater recordes e treinar estão disponíveis a visitantes. Bombeiros contratados recebem o salário, XP, especializações e contratos pelo sistema de carreira existente. A placa de patente e os recordes da brigada são gravados dentro de `gp_carreira`, aproveitando a sincronização atual. Os ambientes do quartel usam as regras de interiores privados. O modo leve usa Canvas 2D de 300 × 190 nos minigames e o cenário interno tem uma camada estática reutilizável.

## Referência

*Nuclear Blaze*, de Deepnight Games, combina pixel art, fogo que altera o caminho e resgates de gatos. A página da Steam registrava 96% de avaliações positivas na consulta. Guarapari usa mapas próprios, vista superior, decisões por turno e uma campanha conectada à cidade. [Nuclear Blaze na Steam](https://store.steampowered.com/app/1662480/Nuclear_Blaze)

## Verificação e rollback

- `node tests/brigada.mjs` cobre a implantação no mapa, a navegação interna, as colisões, a privacidade, seis combinações do pátio, as duas versões dos quatro resgates e a progressão com dados anteriores.
- `tools/test-brigada-browser.mjs` percorre os fluxos em Chromium com a API local e um banco descartável. `GP_QA_OUTPUT` define o diretório de capturas.
- A versão 63 é publicada pelo GitHub Pages. Para voltar ao cliente anterior, reverta o commit da versão na `main` e confira a execução do Pages. Os registros permanecem no salvamento da conta.
