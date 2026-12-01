# Processo de produção de cada episódio

```
Roteiro → ElevenLabs (você) → voz.wav em episodios/epNN/audio/ → build → revisão → aprovação → publicação manual
```

## Gerar o Ep. 01 com a voz final
1. Salve a narração como `episodios/ep01/audio/voz.wav` (ou `.mp3`).
2. Rode:
   ```
   node tools/build-ep01.mjs
   ```
   O comando:
   - detecta as pausas da voz e alinha as 10 frases;
   - gera a trilha e os efeitos nos tempos certos;
   - renderiza 30 quadros por segundo no navegador, sem interface (headless);
   - mixa e codifica `episodios/ep01/guaraparipixel-ep01.mp4`.
3. Para pré-visualizar no navegador: `http://localhost:5178/?video=manual&vazia&crowd=600&ep=ep01`. Acrescente `&t=12.5` para congelar num instante.

## Arquivos que se reaproveitam
| Peça | Onde | Reuso |
|---|---|---|
| Cidade (mapa, luz, animações) | `site/js/*` | É o mesmo cenário em todo episódio, com a continuidade garantida |
| Diretor de cena | `site/video/epNN.js` | Copiar o do Ep. 01 e trocar planos e textos |
| Linha do tempo (frases e eventos de som) | `site/video/epNN.timeline.js` | Escrever as falas e os momentos-chave |
| Sintetizador (trilha e efeitos originais) | `tools/audio/synth.mjs` | A biblioteca de sons cresce a cada episódio |
| Pipeline | `tools/build-ep01.mjs` | Será generalizado para `build.mjs epNN` depois do lançamento |

**Direitos:** a trilha e os efeitos são gerados pelo nosso próprio código, então não há licença de terceiros envolvida. As fontes Montserrat e Press Start 2P usam a licença OFL, que permite uso comercial.
