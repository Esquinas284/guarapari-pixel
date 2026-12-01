# Guarapari Pixel: site (mapa "ache sua casa")

Site estático, sem dependências e sem build. Roda em qualquer hospedagem estática (VPS com Caddy/Nginx, Cloudflare Pages).

## Rodar localmente
```
node server.js
```
Depois abra http://localhost:5178.

## Arquivos
| Arquivo | Função |
|---|---|
| `index.html`, `style.css` | Interface (HUD, contador 23h59, painéis) |
| `js/config.js` | Bairros, landmarks, profissões e @ do Instagram. **Depois do lançamento, não mude coordenadas.** |
| `js/world.js` | Geografia estilizada de Guarapari (determinística) |
| `js/paint.js` | Pixel art do terreno, das casas e prédios, dos landmarks e dos avatares |
| `js/live.js` | Animação: banhistas, Rodovia do Sol, barcos, gaivotas, Monazito, noite, janela do Radium |
| `js/card.js` | Cartão 1080×1920 "Eu moro em Guarapari Pixel" para Stories |
| `js/app.js` | Câmera, toque e pinça, busca, perfil, bairros, jornal, votação |
| `data/cidade.json` | **Estado da cidade, escrito pelo pipeline diário** |
| `privacidade.html`, `sair.html` | LGPD (preencha o controlador e o e-mail) |

## Modos de visualização (parâmetros na URL)
| URL | O que faz |
|---|---|
| `/?vazia` | Mostra o **Dia 1**: cidade com 0 moradores, só a natureza, os coqueiros e o Monazito |
| `/?hora=21.5` | Força a hora do dia: `17.5` é o pôr do sol dourado, `21.5` é a noite com o Radium aceso |
| `/?video` | **Modo vídeo**: sem nenhuma interface e sem rótulos, para gravar em 9:16. Acrescente `&labels` para manter os nomes dos bairros |
| `/?video=manual` | Quadro a quadro, para o pipeline de render (ver abaixo) |

### API para gerar vídeos (Playwright, Remotion)
```js
await GP.ready;
GP.hour(17.5);               // luz do pôr do sol
GP.camera(52, 132, 4);       // centro em tiles (x, y) + zoom
GP.focus('usuario_ig', 6);   // câmera e seta na casa do morador
GP.render(t);                // desenha o quadro do segundo t (sempre igual para o mesmo t)
```
Todas as animações são função do tempo, então o mesmo `t` gera o mesmo quadro. É isso que garante continuidade entre os episódios e animação idêntica em telas de 60 Hz ou 120 Hz.

## Prévia de link (WhatsApp/Instagram)
O `og.png` (1200×630) já está gerado. Em produção, troque `content="og.png"` no `index.html` pela URL absoluta (`https://seu-dominio/og.png`).

## Para lançar
1. Em `data/cidade.json`, troque para `"demo": false`, `"dia": 0`, `"populacao": 0` e `"moradores": []`. A cidade abre vazia, só com o Monazito.
2. Confirme o @ em `js/config.js` (`instagram: 'guaraparipixel'`).
3. Preencha o controlador e o e-mail em `privacidade.html`.

## Formato de `moradores[]` (gerado pelo pipeline)
```json
{ "u": "usuario_ig", "n": "Sara", "p": "tatuador", "b": "praia-do-morro", "d": 3, "o": 57,
  "c": "Vereador(a) Fundador(a)", "s": "ativo", "ep": [3, 4] }
```
- `p` é um dos ids de `PROFISSOES`.
- `b` é um id de `BAIRROS`.
- `o` é a ordem global de chegada. **Nunca muda**, e é ela que garante que a casa fique no mesmo lugar.
- `s` vale `ativo` ou `ilha_rasa`.
- `ep` lista os episódios em que o morador apareceu.

**Persistência:** a casa é calculada pela ordem de chegada dentro do bairro. Quando o bairro enche, as casas viram sobrados e depois prédios. Em produção, o pipeline também deve gravar `lot_id` e `andar` no banco, para que futuras mudanças no código não movam ninguém.
