# Aprendizados

- GUA-23 (05/12): o HUD do vídeo também era desenhado no canvas; ocultar só `.ui` não tira placas e rótulos. `drawLabels` e `paintStatic` agora respeitam modo vídeo.
- GUA-23: separar caixas fixas para título, cena, legenda e CTA permite reprovar colisões antes do render; alinhamento por caractere do ElevenLabs dá o tempo real da palavra, com `silencedetect` apenas como fallback estimado.

## Gothapari — GUA-9
- A vitória do chefe ficou presa porque um callback usava `me` sem referência; capturar a cena e bloquear entradas no estado final torna a transição segura.
- Reduzir repetição e retomar perto da falha mantém o desafio sem apagar fases salvas; teste de navegador com save antigo detecta o erro terminal.

## GUA-20 — apuração e posse
- Acerto: conferir o placar de 23 votos com o fechamento confirmado pelo Rafa antes de empossar Paulo (13 votos); o bot já recusa votos após 22h BRT.
- Canteiro inicial do VLT fica em área livre perto da Câmara; a transferência da cadeia segue em planejamento.

## GUA-29 — A areia que brilha
- A grade de 1 quadro por segundo revelou cenas históricas estáticas; ações visuais por batida de 1,4 s deixam a história avançar sem zoom pulsante.
- O render final exige voz e alinhamento por palavra; validar o texto falado antes da montagem evita karaokê fora de sincronia.
- `MediaRecorder` perdeu quadros (29 em 3 s); JPEGs numerados + ffmpeg entregaram 90 quadros em 3 s exatos com menor custo que PNG.
