# A areia que brilha — pacote de animação

Branch: `leo/gua-29-areia`. A cena em `site/video/areia.html` é vetorial e não usa o mapa do jogo.

## Montagem

1. Colocar `audio/voz.mp3` e `audio/elevenlabs-alignment.json` (saída WITH_TIMESTAMPS, com o texto exato de `site/video/areia.timeline.js`).
2. Rodar `node tools/build-areia.mjs --sync-only` para criar `site/video/areia-sync.json` e `audio/palavras.json`.
3. Rodar `node tools/build-areia.mjs` e `node tools/qa-areia.mjs`.
4. Conferir a grade, a capa, o trecho animado e a faixa de narração com `ffprobe` antes de publicar. O build bloqueia entrega final sem voz.

Saídas: `areia-video-com-voz.mp4`, `capa-areia.png`, `grade-1qps.jpg`, `qa-video-layout.json`.

Novidade para Bia e Rafa: Monazito apresenta a história real da areia preta de Guarapari, do brilho dos lampiões à erosão da praia. Pergunta final: **DEITARIA ou NUNCA?** Sem promessa de cura.
