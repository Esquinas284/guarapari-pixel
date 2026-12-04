# Aprendizados

## Roteiros (Bia)
- Funcionou (Ep02): gancho "Ontem: zero. Hoje: N" teve 23,7% de pulo e 92% das views de não-seguidores.
- Falhou (Caraguá, referência): formato repetido com lista de @ derruba views a cada episódio; evitar.
- Lacuna: não há métricas por episódio registradas no repositório; o Duda deve anotar aqui o resultado dos ganchos A/B/C de cada episódio.

## Oferta Apoiador (Rafa) — GUA-6
- **Setup (04-Dec-2026)**: Mapeado 3 tiers (R$10/R$25/R$50) ao sistema manual. Texto de oferta criado em docs/OFERTA-APOIADOR.md. Fluxo: DM → Pix → Léo registra → cosmética ativa.
- **Meta semana 1**: 3 apoios até 2026-12-11. Resultado será registrado aqui.

## Curva de jogadores online (Caio) — GUA-2
- 2026-12-04 09:16 UTC: API pública `/api/saude` retornou 0 online e 199 contas no ranking; snapshot registrado em `dados/horarios.csv`.
- Lacuna: presença é volátil/em memória, sem série histórica; um snapshot não identifica picos. Não recomendar janela semanal sem coletar amostras horárias por ao menos 7 dias.
- 2026-12-04: criada rotina Paperclip horária em UTC para registrar amostras no CSV e recalcular após 7 dias de cobertura; rotina pula ticks perdidos e não inventa dados retroativos.
- 2026-12-04 15:53 UTC: comentário informa média 0, pico 0 às 12h de Brasília e apenas 1 amostra; registrei como resumo reportado, não como série bruta verificada. Não sustenta janela semanal.
- Próximo passo: auditar a primeira execução e comparar médias por dia/hora somente após cobertura suficiente; manter recomendações em aberto até lá.

## Padrão de respostas da comunidade (Rafa) — GUA-5
- **Criado (04-Dec-2026)**: Guia tom de voz em `docs/GUIA-TOM-VOZ.md`. Princípios: pessoa real (sem "olá!", sem robô), local, simpático. Exemplos para jogo/bugs/vídeo/apoio. Checklists para levar pro jogo e pro vídeo. Regra: máx 3 linhas.
- **Próximo**: aplicar no respondedor de comentários/DMs; medir taxa de conversão (comentário → jogar / → DM / → vídeo) após 2 semanas.

## Melhorias do jogo (Caio) — GUA-3
- 2026-12-04: priorização baseada em `docs/MULTIPLAYER_STATUS.md` e `docs/ARQUITETURA-JOGO.md`; não há funil de desistência nem feedback real arquivado. `bot/test/comentarios.json` é fixture de testes e não conta como voz de jogador.
- Maior alavanca de receita: validar recompensas/economia no servidor antes de ativar comércio/benefícios pagos; maior alavanca de retenção: medir e suavizar entrada/recuperação entre dispositivos; instrumentar erros e quedas para validar impacto.

## Bíblia + Ep04–06 (Bia) — GUA-11
- 2026-12-04: bíblia em `episodios/serie/BIBLIA.md`, roteiros com falas e 3 Reels cada em `episodios/serie/ep04-05-06.md`. @ de vencedor/Top 3 são placeholders: preencher só com dado real do servidor. Duda: registrar aqui qual gancho A/B/C venceu.
