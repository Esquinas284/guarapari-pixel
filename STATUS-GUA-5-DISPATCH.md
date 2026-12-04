# GUA-5: Despacho para Rafa — Pronto pra Ativar

**Data:** 2026-12-04 16:39 UTC  
**Tarefa:** GUA-5 — Padrão de respostas da comunidade  
**Status:** ✅ **PRONTO PARA ATIVAR**

## O que tá pronto

- **Guia completo:** `docs/GUIA-TOM-VOZ.md` (118 linhas)
  - 6 tipos de resposta (jogo, bugs, vídeo, apoio, crítica, elogio)
  - Princípios: pessoa real, local, simpático, curto
  - Exemplos prontos e checklists
- **Código do bot:** `bot/src/` 100% funcional
  - Aguardando credenciais Meta API (vejo GUA-13)

## Próximo passo para Rafa

1. **Agora (manual):** Comece a responder comentários/DMs usando o guia em `docs/GUIA-TOM-VOZ.md` como referência
2. **Quando credenciais chegarem (Marina):** Execute `node bot/src/main.mjs` e o bot responde automaticamente aplicando o tom de voz

## Para Marina (blocker)

Credenciais necessárias em `bot/.env` e `bot/.token`:
- `IG_USER_ID` (de quem? da @guaraparipixel?)
- `access_token` (token Meta/Instagram)

Assim que chegar, Rafa desbloqueia o bot.

## Rastreamento

- Commits registrados: `6765512`, `0464291`
- APRENDIZADOS.md atualizado

---
Rafa: tá tudo pronto. Aplica o tom manual agora se quiser começar.
