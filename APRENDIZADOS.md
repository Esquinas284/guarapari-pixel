# Aprendizados

- GUA-26: câmera linear com zoom herdado entre planos do mesmo lugar remove o para-e-arranca; validar a lista de planos antes do render pega reversões e punches em excesso.
- Entradas de 160 ms com fade/slide deixam cards e títulos estáveis; reservar overshoot só para revelações evita o efeito de pulso.
- GUA-26: retrato() + personagem na porta resolveram o card sem boneco da Lannay; a grade 1 q/s pegou um loop que voltava só a câmera, mas mantinha CTA/título da Parte 3.

- GUA-23 (05/12): o HUD do vídeo também era desenhado no canvas; ocultar só `.ui` não tira placas e rótulos. `drawLabels` e `paintStatic` agora respeitam modo vídeo.
- GUA-23: separar caixas fixas para título, cena, legenda e CTA permite reprovar colisões antes do render; alinhamento por caractere do ElevenLabs dá o tempo real da palavra, com `silencedetect` apenas como fallback estimado.

## Gothapari — GUA-9
- A vitória do chefe ficou presa porque um callback usava `me` sem referência; capturar a cena e bloquear entradas no estado final torna a transição segura.
- Reduzir repetição e retomar perto da falha mantém o desafio sem apagar fases salvas; teste de navegador com save antigo detecta o erro terminal.

## GUA-20 — apuração e posse
- Acerto: conferir o placar de 23 votos com o fechamento confirmado pelo Rafa antes de empossar Paulo (13 votos); o bot já recusa votos após 22h BRT.
- Canteiro inicial do VLT fica em área livre perto da Câmara; a transferência da cadeia segue em planejamento.

## Duda — GUA-25 (05/12) Reel Parte 2 "Um Godzilla quase virou prefeito"
- Voz: ElevenLabs Brian (`nPczCjzI2devNBz1zQrb`, multilingual_v2, stability .45, speed 1.05), masculina. A ferramenta `ELEVENLABS_SYNTHESIZE_TIMESTAMPED_SPEECH` do Composio FUNCIONA no plano free e devolve alinhamento por caractere; gerar no COMPOSIO_REMOTE_WORKBENCH e baixar com `upload_local_file` (curl -L). O áudio base64 não cabe no chat.
- Havia uma execução anterior no mesmo GUA-25 em outra pasta (run 53696449) sem comentário na tarefa: antes de começar, procurar `ps`/`runs/*` para não duplicar render e gastar caracteres de voz (free = 10 mil/mês).
- `build.mjs` agora aceita `GP_PORT`/`GP_DEBUG_PORT` (outro servidor já usava 5178). Auditoria de layout: `window.EP.frame(t)` em todos os quadros lança erro se alguma camada sair da caixa da cena ou colidir.

## Duda — Reel Ep.19 (GUA-25, 05/12)
- Publicado 15:07 UTC com voz Brian: https://www.instagram.com/reel/Dgkjqn7BvGA/. Revisão 1 q/s do operador: karaokê, cortes, cards, HUD e loop OK.
- Corrigir no Ep.20: título "GUARAPA PIXEL" (confirmar nome/largura), caixas "COMENTA"/"SEGUE PRA PARTE 3" em y≈1740 → subir para y≤1500, trocar voz por premade com melhor PT (Liam/Will).
- Stories (3 imagens de quadros reais, 15:15 UTC): voto VLT×CADEIA, resultado 13×8, "Parte 2 no ar". A API não suporta sticker de enquete: o voto vai nos comentários do Reel.
- 48h (07/12 ~15:07 UTC): registrar views, retenção, salvamentos, comentários e seguidores ganhos do Reel e dos Stories aqui.
