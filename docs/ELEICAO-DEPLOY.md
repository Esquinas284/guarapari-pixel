# Eleição fictícia: operação e reversão

A API guarda candidaturas e votos em `DATA_DIR/city.sqlite`. O jogo busca `/api/eleicao` a cada 30 segundos. Sem sessão é possível ler a apuração; candidatura e voto exigem sessão, e candidatura exige @ de morador.

## Datas padrão (Brasília)

- Inscrições: 05/12 00h a 08/12 00h.
- Urna: 11/12 00h a 13/12 00h (48 horas).
- Resultado: depois de 13/12 00h. Empate: candidatura mais antiga vence.

As quatro datas podem ser alteradas com `ELEICAO_INSCRICOES_ABREM`, `ELEICAO_INSCRICOES_FECHAM`, `ELEICAO_VOTACAO_ABRE`, `ELEICAO_VOTACAO_FECHA` (ISO 8601 com fuso). Configurar no serviço antes da publicação. Se houver mais de 12 inscrições, registrar as 12 contas mais curtidas no post de anúncio em `ELEICAO_FINALISTAS`, separadas por vírgula (IDs de conta ou @ sem arroba), e reiniciar o serviço na janela segura. Enquanto não houver lista válida, a urna fica suspensa para não escolher os 12 arbitrariamente.

## Publicar

Rodar `npm --prefix api test` e conferir `node --check site/js/app.js` e `node --check site/js/jogo.js`. Fazer backup do banco, guardar o commit anterior, mesclar o PR e publicar somente na madrugada BRT indicada pela curva de jogadores. Antes de reiniciar, confirmar `/api/saude` com zero jogadores online; se houver alguém, aguardar outra janela. Executar `tools/atualizar-online.sh` no servidor e conferir `/api/eleicao`, a candidatura em conta de teste e a tela no celular.

## Reversão

Se a saúde ou o fluxo falhar, voltar o site e os arquivos da API ao commit anterior e reiniciar o serviço na janela sem jogadores. `tools/atualizar-online.sh` já guarda os módulos anteriores e reverte se a saúde falhar. Manter `city.sqlite`: as tabelas novas são isoladas e preservam votos e candidaturas para uma correção posterior.

## Texto curto para Bia e Rafa

"A disputa pela prefeitura pixel começou! Moradores podem se candidatar no jogo com uma promessa curtinha. A urna abre no dia 11/12: um voto por conta, direto no mapa. O prefeito eleito ganha coroa e faixa na praça após a apuração. 👑🗳️"
