# Ep. 03: "Essa cidade não tem prefeito"

## Estratégia em uma linha
Vídeo feito para quem **nunca viu** Guarapari Pixel: prova de que é real, humor, poder do público, conflito, regra que obriga a entrar e um **loop** que joga o fim de volta no começo.

- **Duração:** cerca de 24 s. Abaixo de 25 s, o loop pesa mais que a duração.
- **Ritmo:** um corte a cada 1 a 1,5 s. Nenhum plano parado por mais de 2 s.
- **Sem "de mentirinha".** A imersão manda.
- **O Ep. 04 elege o prefeito.** O Ep. 03 só abre a ferida.

## As 6 regras de retenção deste vídeo
1. **Frame 1 já em movimento.** Nada de logo, título ou "oi gente". O vídeo começa no meio da ação: zoom rápido e a voz entrando no frame 0.
2. **Uma novidade por segundo.** Cada fala mostra algo que a pessoa ainda não viu. Quem desliza perde coisa.
3. **Loop aberto o tempo todo.** "Não tem prefeito" abre aos 11 s e só fecha no Ep. 04. Quem chega até ali fica até o fim para entender.
4. **Poder do público (o gatilho mais forte).** "Pediram um posto, a gente construiu" prova que comentar muda a cidade. É isso que faz a pessoa comentar.
5. **Legenda queimada grande**, palavra-chave em amarelo. Metade assiste sem som.
6. **Fim que emenda no começo.** A última frase é cortada no meio e completa com a primeira. O Instagram conta a revisualização e o algoritmo empurra.

## Falas para a ElevenLabs
**Configuração:** a mesma voz dos episódios 1 e 2.
- Stability por volta de 40%. Similarity 75%. Style 30 a 40%. Speaker boost ligado.
- Velocidade 1,1 (ou +18% na edição, como antes).

Gere **tudo numa faixa só**. As reticências criam a pausa curta. Os números já estão escritos por extenso para ela não errar.

```
Essa cidade tem quase quinhentos moradores... e todos são de verdade.
Cada um comentou o nome... e virou um bonequinho, com casa e com o próprio arroba.
Teve gente que pediu pra ser bandido. Foi preso na hora.
E não é só pra olhar: você entra e joga. Tem até um tesouro escondido numa ilha.
Os moradores pediram um posto de saúde. A gente construiu.
Mas essa cidade tem um problema... ela não tem prefeito.
Cinco moradores querem o cargo. Um prometeu um aeroporto internacional. Outro, um shopping pra quem votar nele.
No próximo episódio, a gente elege o prefeito. E só morador vota.
Comenta seu nome e sua profissão. Em poucos minutos, você mora aqui. Se não comentar, vai ficar de fora de...
```

**Importante na última fala:** ela termina em **"de fora de..."**, sem completar. Na edição eu corto o áudio logo depois do "de", e o vídeo volta para o frame 1: "...essa cidade tem quase quinhentos moradores". A frase vira "vai ficar de fora dessa cidade". Quem chega ao fim é puxado para o começo sem perceber.

Se a entonação do "de..." sair final demais (descendo), gere só essa fala de novo com um traço: `vai ficar de fora de—`.

## Segundo a segundo
| Tempo | Voz | Tela | Texto na tela | Som | Por que prende |
|---|---|---|---|---|---|
| **0,0–1,0** | "Essa cidade tem quase quinhentos moradores…" | Já começa em zoom-out rápido de um rosto de pixel até a cidade inteira | **QUASE 500 MORADORES** | Whoosh no frame 0 | Movimento forte antes do polegar decidir |
| **1,0–2,2** | "…e todos são de verdade." | Chuva de @ reais aparecendo sobre as casas | **DE VERDADE** (amarelo) | "Plim" em cada @ | Choque: "como assim de verdade?" |
| **2,2–4,6** | "Cada um comentou o nome… e virou um bonequinho, com casa e com o próprio arroba." | Print de um comentário real; a casa brota do chão e o boneco sai andando com o @ | **COMENTOU → VIROU MORADOR** | Pop da casa | Prova e o desejo "quero o meu" |
| **4,6–6,6** | "Teve gente que pediu pra ser bandido. Foi preso na hora." | Boneco de máscara e corte seco para as grades descendo na Ilha Rasa | **PRESO NA HORA** 🚔 | Sirene curta e "clang" da grade | Risada: faz marcar o amigo |
| **6,6–7,8** | "E não é só pra olhar: você entra e joga." | Corte rápido: o boneco é controlado pelo dedo, sai correndo, sobe na bike, pesca, surfa (um plano de 0,3 s cada) | **VOCÊ JOGA** 🎮 | Um "tic" em cada corte | Virada: não é só um vídeo, é um jogo |
| **7,8–9,4** | "Tem até um tesouro escondido numa ilha." | Barco chegando na ilha, um X na areia e o baú abrindo com brilho | **ACHA O TESOURO?** | Moedas tilintando | Desafio: a pessoa quer tentar |
| **9,4–11,2** | "Os moradores pediram um posto de saúde. A gente construiu." | Print da enquete dos Stories e corte para o Posto de Saúde já pronto, com médicos na porta | **VOCÊS PEDIRAM → CONSTRUÍMOS** | "Ding" de conquista | Poder do público: comentar muda a cidade |
| **11,2–13,0** | "Mas essa cidade tem um problema… ela não tem prefeito." | Câmara vazia, cadeira com placa **VAGO**, câmera parando | **SEM PREFEITO** | **Trilha corta por 0,4 s** (silêncio) | Quebra de padrão: o silêncio segura o polegar |
| **13,0–14,2** | "Cinco moradores querem o cargo." | Os 5 candidatos lado a lado com plaquinhas 10 a 50 | **5 CANDIDATOS** | Trilha volta mais forte | Personagens reais com @ |
| **14,2–15,6** | "Um prometeu um aeroporto internacional." | Close no Godzilla e um avião cruzando o céu da cidade | **"AEROPORTO INTERNACIONAL"** | Turbina de avião | Absurdo: dá vontade de rever |
| **15,6–17,0** | "Outro, um shopping pra quem votar nele." | Close no Dav e um shopping piscando em cima da casa dele | **"SHOPPING PRA QUEM VOTAR"** | "Cha-ching" | Humor e polêmica nos comentários |
| **17,0–19,4** | "No próximo episódio, a gente elege o prefeito. E só morador vota." | Urna eletrônica em frente à Câmara e um cadeado fechando | **EP. 04: ELEIÇÃO** / **SÓ MORADOR VOTA** 🔒 | Batida grave e "click" do cadeado | Urgência: preciso entrar já |
| **19,4–21,8** | "Comenta seu nome e sua profissão. Em poucos minutos, você mora aqui." | Lote vazio piscando com **VOCÊ?** e um boneco cinza sem @ chegando | **COMENTA: NOME + PROFISSÃO** | Batida subindo | CTA simples, de uma ação só |
| **21,8–23,0** | "Se não comentar, vai ficar de fora de…" | O boneco cinza fica do lado de fora da cerca, e zoom-out rápido **igual ao do frame 1, só que ao contrário** | (sem texto: deixa o loop limpo) | Whoosh invertido que casa com o do começo | **Loop:** emenda em "essa cidade tem quase quinhentos moradores" |

## Truques para assistir de novo
- **"Ache o seu @":** no plano de 1,0–2,2 s aparecem dezenas de @ reais. A legenda do post diz "pausa no segundo 1 e procura o seu". Seguidor atual pausa, procura e revê.
- **Easter egg de 1 frame:** o Batman em cima do Radium aparece por um instante no zoom-out de 0–1 s. Fixe um comentário: "Quem achou o Batman?". A pessoa volta para procurar.
- **Texto rápido demais de propósito:** as promessas dos candidatos (14–17 s) ficam na tela 1,4 s cada. Dá para ler, mas quase. Quem quer ler direito revê.
- **Zoom-out do fim igual ao do começo:** o corte do loop fica invisível e o vídeo parece não ter fim.

## Legenda do post
```
Essa cidade não tem prefeito. Ainda. 🗳️

Quase 500 moradores, todos seguidores de verdade. Vocês pediram um posto de saúde e ele foi construído. Agora a cidade precisa de um prefeito.

Os candidatos:
10 · Godzilla: aeroporto internacional
20 · Dav: "quem votar em mim eu faço um shopping"
30 · Paulo: VLT nas praias e a cadeia saindo da ilha
40 · Pedro: centro cultural e prefeitura reformada
50 · Yuri: orla cheia de barcos, praça e prefeitura nova

Só morador vota:
1️⃣ Comenta NOME + PROFISSÃO (+ bairro) e ganhe sua casa
2️⃣ Comenta VOTO + o número do seu candidato
📊 Apuração ao vivo no site: link na bio

Pausa no segundo 1 e procura o seu @ 👀
Marca aquele amigo que ia parar na cadeia no primeiro dia 👇
#guarapari #guaraparies #espiritosanto #capixaba #pixelart
```

**Comentário fixado:** "🗳️ Pra votar: 1) NOME + PROFISSÃO pra virar morador 2) VOTO 10 · 20 · 30 · 40 ou 50. Achou o Batman? 🦇"
Marque os 5 candidatos no post (Marcar pessoas). Cada um vai compartilhar para pedir voto, e isso é alcance de graça.

## Postagem
- **Horário:** entre 18h e 20h, quando a cidade está no celular.
- **Primeira hora:** responder rápido os comentários (o robô já registra os moradores; responda também à mão os engraçados).
- **Stories:**
  1. Ao postar: print da apuração com o adesivo "Novo post".
  2. 3 h depois: "Godzilla lidera com X%. Vai deixar?", com o link do site.
  3. Sexta à tarde: "Urna fecha às 22h" com contagem regressiva.
  4. Foto do Posto de Saúde: "Vocês pediram, a gente construiu 🏥".

## Ep. 04 (sábado): a eleição
- Apuração final, com a contagem subindo voto a voto.
- Posse do vencedor na Câmara.
- A promessa dele **aparece construída no mapa**.
- Fecha com o "primeiro decreto do prefeito", o gancho do Ep. 05.
