// Respostas no tom da cidade. Nunca repete a mesma frase nas últimas 12 respostas.
const T = {
  fundador: [
    '{n}, {p}: Fundador(a) nº {k} de Guarapari Pixel! 🏛️ Teu nome vai pra placa da entrada.',
    'Anotado no cartório! {n}, {p}, fundador(a) nº {k} 🏛️ Amanhã você aparece.',
    'Fundador(a) nº {k}: {n}, {p} 🏝️ Placa da entrada reservada pra você.',
    '{n} chegou cedo! {p} e fundador(a) nº {k} de Guarapari Pixel 🏛️',
  ],
  morador: [
    'Bem-vindo(a), {n}! {p} oficial de Guarapari Pixel 🏠 Amanhã você aparece no episódio.',
    'Anotado! {n}, {p}{b}. Tua casa já tá separada 🏠',
    '{p}? A cidade tava precisando. Bem-vindo(a), {n} 🏝️',
    'Cartório carimbou: {n}, {p}{b} 📋 Fica de olho no próximo episódio.',
    '{n} é o(a) novo(a) {p} de Guarapari Pixel 🏠 Chama teus vizinhos!',
    'Chegou mais um(a)! {n}, {p}{b}. Casa e emprego garantidos 🏝️',
  ],
  advogado: [
    'Mais um(a) advogado(a)… {n}, a cidade já tem {c}! Bem-vindo(a) mesmo assim 😅⚖️',
    '{n}, advogado(a) nº {c} de Guarapari Pixel ⚖️ Alguém aí é pedreiro?',
  ],
  fora: [
    'Turista confirmado(a)! {n}, {p}, direto de {b0} 🧳 Guarapari Pixel te espera.',
    '{n} veio de {b0}! {p} de temporada em Guarapari Pixel 🏝️',
  ],
  crime: [
    'Pediu pra ser bandido? 🚔 {n} foi direto pra cadeia da Ilha Rasa 😂',
    '{n}, o cartório chamou a polícia 😂 Cadeia da Ilha Rasa pra você 🚔'
  ],
  piada: [
    '{n} quis ser dono da cidade 😂 O cartório registrou como "Síndico geral (não reconhecido)". Bem-vindo(a)!',
    'Cargo criado: {n}, Síndico geral (não reconhecido) 🏛️😂',
  ],
  piadaFundador: [
    '{n}, fundador(a) nº {k} e "Síndico geral (não reconhecido)" 😂🏛️ Teu nome vai pra placa mesmo assim.',
  ],
  convite: [
    'Bora morar aqui? 🏝️ Comenta teu NOME + PROFISSÃO que você ganha personagem e casa.',
    'Falta só o principal: teu nome + profissão 😄 Aí você entra na cidade!',
    'Quer aparecer no próximo episódio? Comenta NOME + PROFISSÃO 📋',
  ],
  visual: [
    'Visual novo carimbado, {n}! 🎨 Já tá valendo no mapa de Guarapari Pixel.',
    '{n} chegou de visual novo 😎 Confere teu boneco no mapa (link na bio)!',
    'Cartório da moda aprovou, {n} ✅🎨 Teu boneco já mudou na cidade.',
  ],
  voto: [
    'Voto computado! 🗳️ {num} - {c} agradece. Apuração ao vivo no site (link na bio)',
    'A urna recebeu: {num} - {c} ✅ Acompanhe a apuração ao vivo no site!',
    'Voto registrado pro {c} ({num}) 🗳️ Agora chama a galera pra votar também!',
  ],
  votoSemCasa: [
    'Só morador vota 🗳️ Comenta teu NOME + PROFISSÃO pra ganhar casa em Guarapari Pixel… e depois manda o VOTO de novo!',
    'Urna só pra morador 🏠 Comenta NOME + PROFISSÃO primeiro, aí teu VOTO vale!',
  ],
  votoPreso: [
    '{n}, preso não vota 🚔😂 Cumpre a pena na Ilha Rasa primeiro!',
  ],
  votoInvalido: [
    'Esse número não tá na urna 🤔 Comenta VOTO + número: {lista}',
  ],
  visualSemCasa: [
    'Que visual! 🎨 Mas pra aparecer na cidade, primeiro comenta teu NOME + PROFISSÃO que tu ganha casa 🏠',
  ],
  pendenteMorador: [
    '{n}, você já mora em Guarapari Pixel! 🏠 {p}{b}. Te acha no mapa pelo link da bio. Comenta VOTO + número pra escolher o prefeito 🗳️',
    'Cadastro feito, {n} ✅ {p}{b}. Tua casa tá no site (link na bio). A eleição tá rolando: VOTO + número do candidato 🗳️',
    'Tá na cidade, {n}! 🏘️ {p}{b}. Entra no site e joga com teu bonequinho. Só morador vota pra prefeito: comenta VOTO + número',
  ],
  pendenteVotou: [
    '{n}, você já mora em Guarapari Pixel 🏠 {p}{b}, e teu voto no {c} ({num}) tá na urna ✅',
    'Tudo certo, {n}! {p}{b} e voto no {num} computado 🗳️ Apuração ao vivo no link da bio',
  ],
  pendentePreso: [
    '{n}, você tá preso(a) na Ilha Rasa 🚔 Comenta teu nome + uma profissão honesta pra sair e ganhar uma casa',
  ],
  atualizado: [
    'Atualizado no cartório: {n}, {p}{b} 📋',
    'Mudança registrada! Agora você é {p}{b} 🏠',
  ],
};
const recent = [];
export function pickReply(kind, vars, seed = Math.random()) {
  const list = T[kind] || T.morador;
  const avail = list.map((s, i) => i).filter(i => !recent.includes(kind + i));
  const pool = avail.length ? avail : list.map((s, i) => i);
  const i = pool[Math.floor(seed * pool.length) % pool.length];
  recent.push(kind + i); if (recent.length > 12) recent.shift();
  return list[i].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '').replace(/\s+/g, ' ').trim();
}
