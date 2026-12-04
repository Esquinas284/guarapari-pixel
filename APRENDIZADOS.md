# Aprendizados

## Roteiros (Bia)
- Funcionou (Ep02): gancho "Ontem: zero. Hoje: N" teve 23,7% de pulo e 92% das views de não-seguidores.
- Falhou (Caraguá, referência): formato repetido com lista de @ derruba views a cada episódio; evitar.
- Lacuna: não há métricas por episódio registradas no repositório; o Duda deve anotar aqui o resultado dos ganchos A/B/C de cada episódio.
- Ep. 01 (04/12/2026): roteiro, storyboard, capa, Stories e kit de publicação já estão prontos; produção/publicação parou por falta de ElevenLabs, Virality Predictor e Instagram acessíveis nesta sessão. Não inventar nota prevista nem resultados; retomar após habilitar as conexões.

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
- **Status (04-Dec-2026 16:39)**: ✅ PRONTO. Guia tone of voice em `docs/GUIA-TOM-VOZ.md` (118 linhas): pessoa real, local, simpático, curto. 6 tipos de resposta (jogo/bugs/vídeo/apoio/crítica/elogio) com exemplos e checklists.
- **Hand-back**: Rafa pode **começar aplicar agora** na rotina de comentários/directs (manual ou bot quando GUA-13 ativa). Medir taxa de conversão (comentário → jogar / → DM / → vídeo) após 2 semanas.
- **Dependência**: Bot (GUA-13) ativará quando Marina libera credenciais; enquanto isso, Rafa usa o guia manualmente.

## Gestão de directs e comentários (Rafa) — GUA-13
- **Status (04-Dec-2026 16:27)**: Bot 100% pronto em `bot/src/`, bloqueado por credenciais Meta API externas (token + IG_USER_ID). BLOCKER-GUA-13.md documenta exatamente o que Marina/Léo precisam fazer.
- **Hand-back trigger**: assim que credenciais chegarem em `bot/.env` e `bot/.token`, Rafa desbloqueia: `node src/main.mjs` responde comentários/DMs como @guaraparipixel.
- **Connections (04-Dec-2026 16:36)**: Composio habilitado (Instagram, ElevenLabs, Higgsfield) mas MCP falhou → ferramentas não acessíveis via tool. Aguardando Marina carregar credenciais em bot/.env / bot/.token ou via Secrets.

## Melhorias do jogo (Caio) — GUA-3
- 2026-12-04: priorização baseada em `docs/MULTIPLAYER_STATUS.md` e `docs/ARQUITETURA-JOGO.md`; não há funil de desistência nem feedback real arquivado. `bot/test/comentarios.json` é fixture de testes e não conta como voz de jogador.
- Maior alavanca de receita: validar recompensas/economia no servidor antes de ativar comércio/benefícios pagos; maior alavanca de retenção: medir e suavizar entrada/recuperação entre dispositivos; instrumentar erros e quedas para validar impacto.
- GUA-11 (Bia): Ep04–06 finalizados conforme diagnóstico GUA-10: Ep04 sem vencedor inventado ("ninguém achou + pista nova"), 1 CTA por episódio (Ep04 jogo, Ep05 nome+profissão, Ep06 cidade MG). Falta só aprovação da Marina para voz.

## Eleição fictícia (Léo) — GUA-16
- Voto e candidatura no SQLite do multiplayer, com unicidade por conta e datas no servidor; resultado no mapa só após o fechamento. Um estado estático em `cidade.json` não serve como fonte da urna.
- Se houver mais de 12 inscritos, a urna espera `ELEICAO_FINALISTAS` (12 @ ou IDs ordenados pelas curtidas do anúncio); o servidor não presume curtidas que não consegue verificar.
## Gothapari — GUA-9
- A vitória do chefe ficou presa porque um callback usava `me` sem referência; capturar a cena e bloquear entradas no estado final torna a transição segura.
- Reduzir repetição e retomar perto da falha mantém o desafio sem apagar fases salvas; teste de navegador com save antigo detecta o erro terminal.
