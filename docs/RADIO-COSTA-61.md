# Guarapari Pixel 61 · Rádio Costa do Sol

## A referência

**Mini Airways** foi selecionado pela vista superior 2D, pela leitura rápida do mapa e pela comunidade. A Steam consultada mostrava 1.409 avaliações e 92% de aprovação. Uma avaliação recomendada registrava 32,6 horas na conta. Esse relato documenta a experiência de uma pessoa. [Página do jogo](https://store.steampowered.com/app/2289650/Mini_Airways/?l=english) · [Avaliações com horas registradas](https://store.steampowered.com/app/2289650?l=english)

A mecânica estudada é decidir qual voo priorizar quando duas operações competem pelo mesmo espaço. A situação muda durante a partida e algumas melhorias afetam as próximas decisões. Há relatos públicos de interesse prolongado e críticas à repetição das aeronaves e ao formato de partidas muito semelhantes. Isso orientou a criação de operações curtas com objetivos e restrições próprios. [Descrição da operação e dos upgrades](https://store.steampowered.com/app/2289650/Mini_Airways/?l=english) · [Críticas na comunidade Steam](https://steamcommunity.com/app/2289650/negativereviews/?browsefilter=toprated)

## O que entrou no Costa do Sol

- O Rádio Costa do Sol abre na torre com a credencial de solo. O painel usa o próprio mapa em pixel art da cidade, com cartões que indicam o tipo de voo, a prioridade e os segundos disponíveis.
- **Manhã na Orla** tem seis aeronaves e um intervalo em que só os pousos são autorizados. **Correio do Farol** tem sete aeronaves, uma vistoria e uma chegada prioritária. **Tarde na Enseada** tem oito aeronaves, conexão prioritária e garoa que prolonga a ocupação da pista.
- Cada turno tem três configurações de horários e destinos. O jogador escolhe o avião e autoriza quando a pista está disponível. Se perder a janela, o voo é redirecionado. A partida termina quando toda a escala for resolvida.
- As **luzes da cabeceira** reduzem o tempo de ocupação das chegadas. A **janela reserva** estende o prazo de um voo por turno. Os equipamentos são desbloqueados por desempenho em escalas distintas. Há um modo de treino com relógio mais lento, além de pausa e opção de repetir.
- A escala de pista anterior continua na torre. O novo modo guarda recorde por turno dentro do salvamento da aviação e usa os eventos já existentes de sincronização.

O recorte do mapa reaproveita o canvas estático, e o modo leve usa 300 × 190 pixels. A fila é navegável por botão e teclado. Os avisos usam texto e cor.

## Verificação

- `node tests/trafego-aereo.mjs` cobre nove configurações, autorizações, fechar a pista, garoa, prazos, treino, reserva de uso único, recordes e compatibilidade do estado anterior.
- `tools/test-trafego-browser.mjs` usa Chromium com Playwright e banco local isolado. Exercita os três turnos em retrato e paisagem, confirma os desbloqueios, pausa, repetição, saída e recarregamento.
- A experiência prolongada em celulares físicos e a resposta dos jogadores ainda precisam ser observadas.
