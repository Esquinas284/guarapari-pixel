# GUA-26 — revisão do rascunho

- `antes-0a10-grade.jpg` / `depois-0a10-grade.jpg`: 1 quadro por segundo, mesma sequência do Ep.19.
- `antes-lannay-7s.png` / `depois-lannay-7s.png`: @, retrato e personagem na porta no mesmo quadro.
- `antes-6a9-rascunho-sem-voz.mp4` / `depois-6a9-rascunho-sem-voz.mp4`: 3 s, 30 fps, comparação de movimento. Uso técnico; não publicar.
- `depois-ep19-grade-completa.jpg`: 42 quadros de 0 a 41 s. `depois-loop-final.jpg`: quadro em 41,5 s, com a abertura restaurada.

`node --test site/video/motion.test.mjs tests/video-pipeline.test.mjs`: 6 testes passaram. `node tools/audit-gua26.mjs`: nenhum erro de caixa no Ep.19.
