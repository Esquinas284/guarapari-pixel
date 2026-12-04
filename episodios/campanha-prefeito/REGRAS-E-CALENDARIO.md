# Campanha para Prefeito — Guarapari Pixel (GUA-15)
Obs.: não houve eleição de vereadores nem candidatos reais registrados ainda; a campanha roda direto para prefeito (eps. 17–20 do plano, comprimidos).

## Regras (versão pública, curta)
- **Quem pode se candidatar:** qualquer morador com conta no jogo (cadastro/login ativo). Máx. 12 candidatos; se passar, os 12 com mais curtidas no post de anúncio.
- **Como se candidata:** no jogo (botão "Candidatar-se", nome + 1 promessa de até 80 caracteres) ou comentando "SOU CANDIDATO + promessa" no post. Promessa passa por filtro (sem ofensa, política real, marcas).
- **Como vota:** 1 voto por conta, na urna dentro do jogo. Não dá para mudar depois de votar. Sem voto por comentário/curtida (só no jogo).
- **Resultado:** aparece no mapa (faixa/coroa do prefeito eleito na praça) e vira o Ep. 20 (posse + 1º decreto).
- Brincadeira de pixel; sem relação com política real nem com a Prefeitura de Guarapari.

## Calendário (D0 = hoje, 04/12)
| Dia | O quê |
|---|---|
| D0 (04/12) | Stories: anúncio + enquete "bora ter prefeito?" |
| D1 | Reel de anúncio (Ep. 17) + inscrições abertas no jogo |
| D1–D3 | Inscrições; Rafa responde candidatos; Stories com promessas |
| D4 | Ep. 18: candidatos + humor de bairro; campanha |
| D4–D6 | Campanha, Stories de enquete/debate |
| D7 | Ep. 19: urna aberta (jogo atualizado na janela de menor movimento antes) |
| D7–D9 | Votação (48h) |
| D10 | Ep. 20: resultado no mapa, posse e 1º decreto |

## Jogo (Léo) — mínimo viável
1. Candidatura: endpoint + botão (nome, promessa ≤80, 1 por conta). 2. Urna: 1 voto/conta, validado no servidor, janela de abertura/fechamento configurável. 3. Resultado: contagem pública `/api/eleicao` e coroa/faixa no mapa. Testes + publicar só na janela de menor movimento (dados do Caio ainda insuficientes: sem série; usar madrugada BRT até haver 7 dias).
