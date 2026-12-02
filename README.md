# Guarapari Pixel 🦀

Guarapari em pixel art, começando do zero. **Cada seguidor é um morador**: quem comenta nome + profissão no [@guaraparipixel](https://www.instagram.com/guaraparipixel/) ganha um bonequinho com o próprio @ e uma casa na cidade.

🗺️ **Ache sua casa:** https://esquinas284.github.io/guarapari-pixel/

## O que tem aqui
| Pasta | O quê |
|---|---|
| `site/` | A cidade: mapa em pixel art (geografia de Guarapari), moradores, Placa dos Fundadores. Também é o cenário dos vídeos (`?video`) |
| `site/video/` | Diretores de cena de cada episódio (câmera, cenas, legendas) |
| `tools/` | Pipeline de vídeo: alinhamento da narração, trilha e efeitos originais gerados por código, render quadro a quadro e MP4 |
| `bot/` | Robô do "cartório": lê comentários pela API oficial do Instagram, cadastra moradores e responde |
| `episodios/` | Roteiros, storyboards e materiais de publicação |

Rodar a cidade localmente: `node site/server.js` e abrir http://localhost:5178

Projeto independente de entretenimento, sem relação com a Prefeitura de Guarapari. Para sair da cidade, mande uma DM para @guaraparipixel.
