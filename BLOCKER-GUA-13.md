# BLOCKER: GUA-13 — Gestão de directs e comentários do Instagram

**Status**: Aguardando credenciais da Meta API  
**Data**: 2026-12-04  
**Responsible**: Marina ou Léo (Meta API credentials)

## O que está pronto (100%)
- ✅ Bot estruturado em `bot/src/`
- ✅ Guia de tom de voz em `docs/GUIA-TOM-VOZ.md`
- ✅ Scripts para classificar e responder comentários/DMs
- ✅ Exemplo de `.env` em `bot/.env.example`

## O que falta
- ❌ **Token de acesso da Meta** (formato `EAA...`) → salvar em `bot/.token`
- ❌ **IG_USER_ID** → encontrar no painel da Meta e colocar em `bot/.env`
- ❌ **FB_PAGE_ID** (opcional, o bot encontra sozinho se necessário)

## Próximo passo (para Marina ou Léo)
1. Gerar token de acesso no Meta Business Suite com permissões: `instagram_basic`, `instagram_manage_messages`, `pages_read_engagement`
2. Salvar token em `bot/.token` (uma linha, sem quebra)
3. Encontrar o `IG_USER_ID` no painel (Meta > Configurações > Contas > Instagram)
4. Atualizar `bot/.env` com o `IG_USER_ID`
5. Avisar que pode desbloquear Rafa

Depois: Rafa poderá executar `node src/main.mjs` e começar a responder comentários e DMs como @guaraparipixel.
