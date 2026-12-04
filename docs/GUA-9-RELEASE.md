# Gothapari — entrega para revisão

## Novidade para Bia e Rafa

Gothapari ficou mais justo no celular: enigmas com mais tempo, beco e telhados mais curtos, cofre mais direto e Dr. Maré com ataques mais claros. Se o herói cair, volta perto de onde parou; agora o golpe final abre o troféu sem travar.

## Verificação

- Regressão automatizada: vitória do chefe, troféu, fechamento e reabertura de save antigo em 360×640 e 640×360.
- Smoke no navegador: toque/teclado, pausa e encaixe nas duas orientações nas quatro fases anteriores.
- API: `cd api && npm ci && npm test` (6/6 passaram).
- Modo leve: 300×190 e 24 gotas por quadro; mediana local de 60 quadros: 33 ms, ante 40 ms no modo normal 600×380. Amostra em Chromium headless; não substitui medição em celular físico.

## Publicação e reversão

Este PR deve permanecer sem merge até Caio indicar a janela de menor movimento. Na janela, conferir jogadores ativos em `/api/saude`; se houver jogadores, adiar. Após o merge, verificar o deploy estático, concluir uma vitória de teste e acompanhar erros de console. Para reverter, fazer revert do commit na `main` e aguardar o redeploy do site; nenhum banco ou serviço da API muda.
