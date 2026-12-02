# Ep. 03: "Essa cidade não tem prefeito"

Cerca de 24 s, feito para quem **nunca viu** Guarapari Pixel. Sem "de mentirinha": a imersão manda. O Ep. 04 elege o prefeito.

## As técnicas (o que os grandes perfis usam)
1. **Gancho triplo no frame 0:** imagem em movimento, fala e texto ao mesmo tempo. Sem logo, sem "oi gente", sem respiro. A decisão de ficar acontece em 1 segundo.
2. **Lacuna de curiosidade:** "cada um é uma pessoa de verdade" cria a pergunta "como assim?", e o vídeo responde só no plano seguinte.
3. **Estrutura "mas / então":** cada fala vira a anterior. Nunca "e… e… e…". "Não é só pra olhar", "Mas tem um problema".
4. **Escalada:** cada bloco é mais forte que o anterior. Morador real, depois bandido preso, depois jogo, depois a cidade obedece, depois a eleição.
5. **Quebra de padrão a cada 1 a 1,5 s:** corte, zoom punch, som novo ou texto novo. No meio, um silêncio de 0,4 s, que é a quebra mais forte que existe.
6. **Re-gancho no meio (11 s):** "Mas essa cidade tem um problema" segura quem ia sair na metade.
7. **Poder do público:** "pediram, a gente construiu" prova que comentar muda a cidade. É o motivo para comentar.
8. **Prazo e exclusão:** "só morador vota" e "urna fecha sexta". O medo de ficar de fora vira comentário.
9. **Falar com "você":** a pessoa é a protagonista. "Você entra e joga", "você mora aqui".
10. **Loop perfeito:** a última frase é cortada e se completa com a primeira. Taxa de revisualização acima de 100% é o sinal que mais empurra um Reels.
11. **Isca de revisualização:** coisas rápidas demais para ver de primeira (os @, o Batman escondido, as promessas).
12. **Isca de comentário:** promessas absurdas e "marca o amigo que ia ser preso".

## Falas para a ElevenLabs (uma faixa só)
**Configuração:** a mesma voz dos episódios 1 e 2.
- Stability 40%, Similarity 75%, Style 35%, Speaker boost ligado.
- Velocidade 1,1.

```
Essa cidade tem quase quinhentos moradores... e cada um é uma pessoa de verdade.
Comentou o nome, ganhou casa, bonequinho e o próprio arroba.
Teve gente que pediu pra ser bandido. Foi preso na hora.
E não é só pra olhar: você entra e joga. Tem até um tesouro escondido numa ilha.
Os moradores pediram um posto de saúde. A gente construiu.
Mas essa cidade tem um problema... ela não tem prefeito.
Cinco moradores querem o cargo. Um prometeu um aeroporto internacional. Outro, um shopping pra quem votar nele.
No próximo episódio, a gente elege o prefeito. E só morador vota.
Comenta seu nome e sua profissão. Em poucos minutos, você mora aqui. Se não comentar, vai ficar de fora de...
```

**Última fala:** termina em "de fora de..." **sem completar**. Eu corto o áudio logo depois do "de" e o vídeo volta ao frame 1: "…essa cidade tem quase quinhentos moradores". A frase vira "fora dessa cidade". Se o "de" sair com tom de final (descendo), gere só ela de novo assim: `vai ficar de fora de—`.

## Segundo a segundo
| Tempo | Voz | Tela | Texto | Som | Técnica |
|---|---|---|---|---|---|
| **0,0–1,0** | "Essa cidade tem quase quinhentos moradores…" | Já em zoom-out rápido de um rosto até a cidade inteira; Batman no Radium por 1 frame | **QUASE 500 MORADORES** | Whoosh no frame 0 | Gancho triplo e isca de revisualização |
| **1,0–2,4** | "…e cada um é uma pessoa de verdade." | Chuva de @ reais surgindo sobre as casas | **PESSOAS DE VERDADE** (amarelo) | "Plim" em cada @ | Lacuna de curiosidade |
| **2,4–4,4** | "Comentou o nome, ganhou casa, bonequinho e o próprio arroba." | Print de comentário real, casa brotando e o boneco saindo com o @ (3 cortes, um por item) | **COMENTOU → MORADOR** | Pop, pop, pop | Prova: o "como" respondido |
| **4,4–6,4** | "Teve gente que pediu pra ser bandido. Foi preso na hora." | Boneco de máscara; corte seco para a grade descendo na Ilha Rasa | **PRESO NA HORA** 🚔 | Sirene e "clang" | Humor, compartilhamento, "mas" |
| **6,4–7,8** | "E não é só pra olhar: você entra e joga." | Dedo controlando o boneco: corre, bike, pesca, surfa (0,3 s cada) | **VOCÊ JOGA** 🎮 | "Tic" a cada corte | Virada, escalada e "você" |
| **7,8–9,4** | "Tem até um tesouro escondido numa ilha." | Barco chegando, X na areia, baú abrindo com brilho | **ACHA O TESOURO?** | Moedas | Desafio |
| **9,4–11,2** | "Os moradores pediram um posto de saúde. A gente construiu." | Print da enquete dos Stories; corte para o Posto de Saúde pronto, com médicos na porta | **VOCÊS PEDIRAM → CONSTRUÍMOS** | "Ding" de conquista | Poder do público |
| **11,2–13,0** | "Mas essa cidade tem um problema… ela não tem prefeito." | Câmara vazia, cadeira com placa **VAGO**, câmera parada | **SEM PREFEITO** | **Trilha corta por 0,4 s** | Re-gancho e quebra de padrão |
| **13,0–14,2** | "Cinco moradores querem o cargo." | Os 5 candidatos lado a lado com as plaquinhas 10 a 50 | **5 CANDIDATOS** | Trilha volta mais forte | Personagens reais |
| **14,2–15,6** | "Um prometeu um aeroporto internacional." | Close no Godzilla e um avião cruzando o céu | **"AEROPORTO INTERNACIONAL"** (1,4 s) | Turbina | Absurdo e isca de comentário |
| **15,6–17,0** | "Outro, um shopping pra quem votar nele." | Close no Dav e um shopping piscando sobre a casa dele | **"SHOPPING PRA QUEM VOTAR"** (1,4 s) | "Cha-ching" | Polêmica nos comentários |
| **17,0–19,4** | "No próximo episódio, a gente elege o prefeito. E só morador vota." | Urna na frente da Câmara e um cadeado fechando | **EP. 04: ELEIÇÃO** / **SÓ MORADOR VOTA** 🔒 / **URNA FECHA SEXTA 22H** | Batida grave e "click" | Prazo e exclusão |
| **19,4–21,8** | "Comenta seu nome e sua profissão. Em poucos minutos, você mora aqui." | Lote vazio piscando com **VOCÊ?** e um boneco cinza sem @ chegando | **COMENTA: NOME + PROFISSÃO** | Batida subindo | CTA de uma ação só |
| **21,8–23,0** | "Se não comentar, vai ficar de fora de…" | O boneco cinza fica do lado de fora da cerca; zoom-out **espelhando o frame 1** | (sem texto) | Whoosh invertido que casa com o do começo | Loop perfeito |

## Regras de edição
- **Legenda queimada:** fonte pixel grande, no máximo 3 palavras na tela, palavra-chave em amarelo. Metade assiste sem som.
- **Zona segura:** nada importante nos 20% de baixo nem na lateral direita, onde ficam os botões do Instagram.
- **Nenhum plano parado mais de 2 s**, a não ser o "VAGO" (o silêncio é proposital).
- **Trilha:** a mesma batida do Ep. 01, que já é marca. Volume baixo atrás da voz e sobe nos cortes.
- **O primeiro e o último frame são quase iguais.** O loop não pode ter "pulo".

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
⏰ Urna fecha sexta às 22h

Pausa no segundo 1 e procura o seu @ 👀
Marca aquele amigo que ia parar na cadeia no primeiro dia 👇
#guarapari #guaraparies #espiritosanto #capixaba #pixelart
```

**Comentário fixado:** "🗳️ Pra votar: 1) NOME + PROFISSÃO pra virar morador 2) VOTO 10 · 20 · 30 · 40 ou 50. Achou o Batman? 🦇"
**Marcar pessoas:** os 5 candidatos. Cada um compartilha para pedir voto, e isso é alcance de graça.

## Postagem
- **Horário:** 18h a 20h, até quinta, para dar tempo de votar antes de sexta 22h.
- **Primeira hora:** responda à mão os comentários engraçados (o robô já registra os moradores). Comentário respondido puxa mais comentário.
- **Stories:**
  1. Ao postar: print da apuração com o adesivo "Novo post".
  2. 3 h depois: "Godzilla lidera com X%. Vai deixar?", com o link do site.
  3. Sexta à tarde: "Urna fecha às 22h" com contagem regressiva.
  4. Posto de Saúde: "Vocês pediram, a gente construiu 🏥".

## Ep. 04 (sábado): a eleição
- Apuração final, com a contagem subindo voto a voto.
- Posse do vencedor na Câmara.
- A promessa dele **aparece construída no mapa**.
- Fecha com o "primeiro decreto do prefeito", o gancho do Ep. 05.
