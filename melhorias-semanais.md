# Guarapari Pixel — triagem semanal para Léo

Atualizado: 2026-12-04 · Até 5 itens · Sem feedback novo do Rafa localizado nesta rodada.

| Prior. | Problema / evidência | Sugestão curta | Janela recomendada |
|---|---|---|---|
| P1 | Promessa de participação pouco visível. No diagnóstico do Ep02, comentários pediram bonequinhos com @; houve receio explícito de não ganhar casa. Evidência de 01/12, não feedback desta semana. | Tornar verificável no jogo: mostrar personagem/casa após cadastro e uma confirmação simples do estado da recompensa. | Próxima janela de atualização de baixo movimento; horários ainda sem série confiável. |
| P1 | Risco em progresso e benefícios: aprendizado GUA-3 recomenda validar recompensas/economia no servidor antes de comércio pago; arquitetura registra compras ainda desligadas. | Antes de vender, garantir concessão e persistência server-side e cobrir duplicidade/reenvio de compra. | Antes de ativar qualquer oferta paga. |
| P2 | Entrada/recuperação entre dispositivos é alavanca de retenção apontada no GUA-3; não há taxa de falha ou abandono registrada. | Instrumentar início, sucesso e erro de login/transferência; revisar pontos com mais falha antes de redesenhar fluxo. | Próxima atualização pequena; evitar coincidir com pico até haver curva semanal. |
| P2 | Sem evidência quantificada de travamentos, lentidão ou desistência nesta rodada. | Registrar erros de cliente/API e etapa da sessão de saída, com contagem agregada; não inferir problema a partir de fixtures. | Próxima janela de atualização de baixo movimento, ainda indeterminada. |

**Base consultada:** APRENDIZADOS.md (GUA-3/GUA-2), `episodios/ep02/01-diagnostico-e-roteiro.md`, `docs/MULTIPLAYER_STATUS.md`, `docs/ARQUITETURA-JOGO.md`, `dados/horarios.csv`. CSV contém apenas um resumo reportado de uma amostra; não define horário de pico/vale. `bot/test/comentarios.json` é fixture e foi excluído como voz de jogador.
