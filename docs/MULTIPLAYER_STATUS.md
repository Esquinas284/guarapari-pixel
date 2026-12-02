# Guarapari Pixel — multiplayer

## Release 2026-12-02

Backend dedicado: `https://207-244-243-1.sslip.io`, API local 127.0.0.1:5191.
Frontend oficial: https://guaraparipixel.vercel.app/ . GitHub Pages usa a mesma API.
O hostname pixel.esquinasbar.com.br estava sem DNS e não estava no túnel existente. Foi utilizado HTTPS dedicado com certificado Let's Encrypt/Caddy, sem modificar Cloudflare/Paperclip nem DNS de outros serviços. Nenhum serviço pago contratado.

### Implementado e testado em isolamento

- SQLite WAL, synchronous FULL, conta e sessões persistentes, tokens aleatórios de 256 bits; banco só acessível localmente.
- Código privado de recuperação armazenado no servidor apenas como SHA-256. Sessão enviada em Authorization ou primeira mensagem WSS, nunca na URL.
- Salvamento de todas as chaves gp_* relevantes, excluindo credenciais, após ações e a cada dez segundos; restauração antes de construir os módulos do jogo; posição incluída.
- Controle otimista por versão: conflito retorna 409 e interrompe gravações, sem mesclar inventários nem sobrescrever silenciosamente outra sessão.
- Backup local anterior à restauração e à recuperação; nenhum progresso local é apagado antes da confirmação do estado do servidor.
- Transferência entre domínios por código aleatório, privado, de uso único e validade de cinco minutos. Iniciar no endereço antigo, aguardar confirmação de salvamento, gerar código no indicador online, colar em Receber transferência no oficial. Sem dados ou credenciais em parâmetros de URL.
- Ranking XP, peixes, frescobol e álbum, fonte única na VPS; proxy compatível nos endpoints Vercel. Escrita exige sessão, limites absolutos e de evolução/frequência. Não há reivindicação de @ por quem chegar primeiro.
- WSS autenticado, heartbeat, reconexão com backoff, substituição de sessão duplicada, presença real, movimentos interpolados e aparência existente; limite de mensagens, tamanho e deslocamento; interesse espacial e atualizações incrementais.
- Conta online independente de @ público. A seleção arbitrária de um morador como login foi removida. Moradores, coordenadas, casas e bot preservados.
- Usuário gp-online sem login, serviço systemd com recursos limitados e reinício automático; backup horário consistente com retenção de 14 dias.
- ignoreCommand do Vercel preservado: mudanças apenas em cidade.json não exigem recompilar. Cache dos módulos revalida.

### Evidências

`cd api && npm test`: conta, sessão, isolamento de contas, recuperação, salvamento, conflito, quatro rankings ordenados, rejeição de pontuação excessiva, transferência de uso único, reinício do processo, dois jogadores, movimento e aparência, desconexão.

Carga local isolada, aproximadamente 1,9 segundo por estágio (não é teste de longa duração): 10/50/100 conexões, todas ativas. Última execução anterior à publicação: RSS 61/68/95 MiB, health 2/2/1 ms, CPU acumulada 156/219/563 ms. Não prova capacidade para 500 usuários. Tráfego de multidão concentrada ainda exige otimização antes de escalar.

`tools/test-online-browser.mjs`: Chromium, dois contextos móveis 390×844 e 430×932, entrada pelo fluxo real, presença 2 online, movimento via teclado refletido no outro cliente, roupas diferentes, reload com inventário, recuperação no segundo dispositivo, ranking e zero pageerrors. Screenshot local ignorado pelo Git: site/qa-multiplayer-mobile.png.

`npm audit --omit=dev`: zero vulnerabilidades na dependência ws 8.23.1.

### Limites reais / próximas etapas

- A economia e as recompensas de atividades antigas ainda são calculadas no cliente. O salvamento autenticado e os limites do ranking não equivalem a economia autoritativa nem a antitrapaça completa. É necessário migrar cada atividade para comandos validados e transações idempotentes antes de habilitar comércio entre contas ou premiações competitivas. Dados locais históricos não possuem prova criptográfica de legitimidade; importações altas não entram automaticamente no ranking.
- Chat público, amizades entre contas, bloqueio/denúncia e moderação não foram habilitados.
- Vinculação verificada de Instagram depende de um fluxo de prova pelo bot/OAuth; não aceitar apenas conhecimento do @.
- Interiores/ilhas permanecem com sua experiência individual. Sincronização visual principal é no mapa exterior; veículos remotos usam o avatar atual.
- Conta nova no mesmo navegador de outro domínio deve usar recuperação ou transferência explicitamente. Não há acesso automático a localStorage de outra origem.
- Teste móvel automatizado foi em Chromium. Safari/iOS e navegador interno do Instagram exigem verificação específica; não afirmar cobertura que não foi executada.

### Operação e recuperação

Serviço: `systemctl status guaraparipixel-online`; logs: `journalctl -u guaraparipixel-online` (sem payloads/token).
API: `curl https://207-244-243-1.sslip.io/api/saude` e `/api/ranking?cat=xp`.
Banco: /srv/guaraparipixel-online/data/city.sqlite . Backups: /var/backups/guaraparipixel . Rodar /usr/local/sbin/guaraparipixel-backup antes de atualizar.
Backup usa node:sqlite backup, consistente com WAL. Restaurar primeiro em diretório isolado e verificar PRAGMA integrity_check e contagens; só então parar APENAS guaraparipixel-online, preservar banco atual e WAL/SHM e instalar a cópia verificada com proprietário gp-online e modo 600. Nunca reiniciar a VPS ou restaurar dados do bot.
Rollback do backend: arquivo anterior em /var/backups/guaraparipixel/multiplayer-before-release.mjs; manter SQLite e dados novos. Frontend: git revert do commit específico sobre main atualizado, nunca reset/force push.
API antiga em 5190 fica preservada para rollback e não é a fonte pública de ranking desta release.

### Publicação

Publicado na main, preservando commits concorrentes do bot:
- 18f9147: contas persistentes, ranking e multiplayer; bb49b12: integração com os moradores novos.
- 395421c / ef38cf8: API por rewrite estático do Vercel, removendo dependência das funções Redis.
- a4d42ba / 00c32b3: preservação de gravações offline pendentes e correção de ignoreCommand. O diff de histórico ausente agora resulta em exit 1 (construir), sem erro 128 que abortava a publicação. Os testes cobrem histórico ausente, inicial, sem mudanças, somente moradores e código alterado.
- Deployment Vercel confirmado pelo GitHub: H5wE1friLUa3os5ub5t795QuUy9Y, status success. Domínio oficial serve release multiplayer-1.1 e /api/saude responde 200 com multiplayer-1.
- https://guaraparipixel-ten.vercel.app/ responde 307 para o oficial.
- Validação móvel pública em https://guaraparipixel.vercel.app/ e https://esquinas284.github.io/guarapari-pixel/: cidade com 273 moradores cadastrados (população total 535), saúde e ranking funcionais, zero pageerrors. Contas privadas de QA não entraram em atividades nem enviaram pontuações.
- Há pontuação real de jogador no ranking público; nenhum placar de teste foi inserido.
- tools/verify-online-vps.mjs confirmou HTTPS/CORS, sessão WSS, progresso privado, recuperação, reinício APENAS da API quando vazia e restauração de backup com integrity_check=ok. Conta privada de teste removida ao terminar.
- Teste móvel isolado também cobriu ficar offline, sair da página, retornar online, recuperar gravações pendentes e salvá-las antes de recuperar em outro dispositivo.

O conector Vercel da sessão não possui acesso à equipe esquinasbarstms-projects (403), e a CLI não possui credenciais. Não foi contornada autenticação: a publicação foi feita pelo fluxo Git existente. Para administração direta futura, autenticar normalmente na equipe proprietária.

Não reiniciar a API enquanto houver jogadores por motivo de teste. Após a validação foram observados jogadores reais; quaisquer novas alterações de backend exigem janela/aviso e backup prévio.

Refinamento frontend multiplayer-1.2: sessão expirada recupera automaticamente a mesma conta pelo código privado salvo; contador atualizado também para espectadores; indicador reposicionado para não cobrir o perfil no celular; ranking atualiza a cada 15 segundos enquanto aberto. Teste móvel repetido com clique normal em perfil e ranking, sessão inválida simulada, modo offline, restauração e recuperação entre dispositivos: passou, zero pageerrors. Backend permaneceu ativo, sem reiniciar jogadores.

Validação final: aeacb39 integrado à main em 1db3f14; deployment Vercel 8ESVe2U8BYGfCSNugyXLxEjBzxjk concluído com sucesso, release.json confirma multiplayer-1.2. Comparação integral de js/app.js, js/online.js e js/bootstrap.js publicados no domínio oficial e no Pages com os arquivos testados: seis correspondências, sem divergência de cache. Backend ativo, NRestarts=0, MemoryCurrent=25.559.040 bytes na observação final; timer de backup habilitado e bot ativo. As duas contas de QA públicas sem pontuação foram removidas com checagem que recusa excluir contas com personagem ou ranking; jogadores legítimos preservados.
