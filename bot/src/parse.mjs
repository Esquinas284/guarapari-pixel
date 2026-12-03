// Entende comentários no formato livre "Nome, profissão, bairro" (sem custo de IA).
import { BAIRROS } from '../../site/js/config.js';
import { hashStr } from '../../site/js/util.js';

// quem não diz o bairro ganha um no sorteio (sempre o mesmo para o mesmo @)
const SORTEIO = BAIRROS.filter(b => b.id !== 'outros').map(b => b.id);
export const sortearBairro = u => SORTEIO[hashStr('bairro:' + String(u || '').toLowerCase()) % SORTEIO.length];

export const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// sinônimos -> id canônico. Cada sinônimo separado por "|" (expressões com espaço valem como um todo)
const PROF_SYN = {
  pescador: 'pescador|pescadora|pesca|pescaria',
  marisqueiro: 'marisqueiro|marisqueira|catador de caranguejo',
  barqueiro: 'barqueiro|barqueira|marinheiro|marinheira|capitao|comandante de barco',
  'salva-vidas': 'salva vidas|salvavidas|guarda vidas|guardavidas',
  surfista: 'surfista|surf|bodyboarder',
  cozinheiro: 'cozinheiro|cozinheira|chef|chefe de cozinha|auxiliar de cozinha',
  garcom: 'garcom|garconete|atendente',
  quiosqueiro: 'quiosqueiro|quiosqueira|dono de quiosque|dona de quiosque|quiosque',
  confeiteiro: 'confeiteiro|confeiteira|doceira|doceiro|boleira|padeiro|padeira',
  ambulante: 'ambulante|vendedor de picole|picolezeiro|vendedor ambulante|camelo',
  recepcionista: 'recepcionista|hoteleiro|hoteleira',
  guia: 'guia|guia de turismo|turismologo|turismologa',
  motorista: 'motorista|uber|motorista de aplicativo|taxista|caminhoneiro|motoboy|entregador|entregadora',
  corretor: 'corretor|corretora|corretor de imoveis',
  pedreiro: 'pedreiro|pedreira|servente de obra|mestre de obras',
  eletricista: 'eletricista|eletrotecnico|mecanico|mecanica|mecanico de moto|funileiro|soldador|soldadora',
  arquiteto: 'arquiteto|arquiteta|urbanista',
  engenheiro: 'engenheiro|engenheira',
  pintor: 'pintor|pintora',
  medico: 'medico|medica|cirurgiao|cirurgia|pediatra|cardiologista|clinico geral',
  enfermeiro: 'enfermeiro|enfermeira|tecnico de enfermagem|tecnica de enfermagem|enfermagem',
  dentista: 'dentista|odontologo|odontologa',
  fisioterapeuta: 'fisioterapeuta|fisio',
  psicologo: 'psicologo|psicologa|terapeuta|psiquiatra',
  professor: 'professor|professora|prof|pedagogo|pedagoga|educador|educadora',
  estudante: 'estudante|aluno|aluna|universitario|universitaria',
  pesquisador: 'pesquisador|pesquisadora|cientista|biologo|biologa',
  policial: 'policial|pm|policia militar|policia civil|delegado|delegada|investigador|investigadora|detetive',
  bombeiro: 'bombeiro|bombeira|bombeiro civil',
  gari: 'gari|varredor|coletor de lixo',
  advogado: 'advogado|advogada|juiz|juiza|promotor|promotora',
  servidor: 'servidor|servidora|servidor publico|funcionario publico|concursado|concursada',
  dj: 'dj',
  musico: 'musico|cantor|cantora|guitarrista|baterista|violonista|sambista|pagodeiro',
  bartender: 'bartender|barman|dono de bar|dona de bar',
  tatuador: 'tatuador|tatuadora|tatuagem|piercer',
  dev: 'dev|programador|programadora|desenvolvedor|desenvolvedora|analista de sistemas',
  designer: 'designer|designer grafico|ilustrador|ilustradora',
  'social-media': 'social media|influencer|influenciador|influenciadora|youtuber|criador de conteudo|criadora de conteudo|tiktoker',
  'faz-tudo': 'faz tudo|autonomo|autonoma|empresario|empresaria|comerciante|vendedor|vendedora',
};
const PROF_INDEX = Object.entries(PROF_SYN).flatMap(([id, list]) => list.split('|').map(s => [norm(s).split(' '), id]))
  .sort((a, b) => b[0].length - a[0].length);

const CRIME = ['droga', 'drogas', 'maconha', 'traficante', 'trafico', 'ladrao', 'ladra', 'bandido', 'bandida', 'assaltante', 'miliciano', 'golpista', 'estelionatario', '171', 'pistoleiro', 'matador', 'contrabandista', 'agiota', 'sequestrador', 'assassino'];
// pesado (ódio, sexual, ataque): oculta e não responde
const PESADO = ['buceta', 'viado', 'fdp', 'filho da puta', 'arrombado', 'vagabunda', 'macaco', 'nazista', 'estupr', 'pedofil', 'piranha', 'corno', 'retardado', 'xereca'];
// leve (gíria comum): não oculta, só não repete a palavra
const LEVE = ['porra', 'caralho', 'merda', 'foda', 'puta', 'pqp', 'cacete', 'bosta'];

const BAIRRO_ALIAS = {
  'praia-do-morro': ['praia do morro', 'p do morro', 'morro'],
  'santa-monica': ['santa monica', 'sta monica', 'st monica'],
  'enseada-azul': ['enseada azul', 'enseada'],
  muquicaba: ['muquicaba', 'muqui'],
  meaipe: ['meaipe'], setiba: ['setiba', 'setibao'], perocao: ['perocao'], centro: ['centro'],
  itapebussu: ['itapebussu'], ipiranga: ['ipiranga'], 'bela-vista': ['bela vista'], 'sao-gabriel': ['sao gabriel'],
  coroado: ['coroado'], 'village-do-sol': ['village do sol', 'village'],
};
const BAIRRO_INDEX = Object.entries(BAIRRO_ALIAS).flatMap(([id, al]) => al.map(a => [a.split(' '), id])).sort((a, b) => b[0].length - a[0].length);
const BNAME = Object.fromEntries(BAIRROS.map(b => [b.id, b.nome]));

const FILLER = new Set(['eu', 'sou', 'a', 'o', 'me', 'chamo', 'meu', 'nome', 'e', 'aqui', 'dr', 'dra', 'doutor', 'doutora', 'prazer', 'oi', 'ola', 'opa', 'salve', 'bom', 'dia', 'boa', 'tarde', 'noite',
  'minha', 'profissao', 'trabalho', 'como', 'quero', 'ser', 'sou']);
const isFiller = n => FILLER.has(n) || /^eu+$/.test(n) || /^o+i+e*$/.test(n) || /^ol+a+$/.test(n);
// "profissão: jogador", "minha profissão é", "sou", "trabalho como" no começo da profissão
const tiraPrefixo = t => t.replace(/^\s*((minha\s+)?profiss[aã]o\s*(é|e|:)?|sou|eu\s+sou|trabalho\s+(como|de)|quero\s+ser)\s+/iu, '');
// "mecânico e", "pedreiro de" -> sem o conector solto no fim
const tiraConectorFim = t => t.replace(/(\s+(e|ou|de|do|da|dos|das|em|no|na|a|o))+\s*$/iu, '');
const CONNECT = new Set(['em', 'no', 'na', 'do', 'da', 'de', 'moro', 'morador', 'moradora', 'bairro']);
const LAUGH = /^(k{2,}|(ha){2,}h?|(he){2,}|rs+|kk)$/i;

const capWord = w => (w.length <= 2 && w === w.toLowerCase() && !/^z[eé]$/i.test(w) ? w : w[0].toUpperCase() + w.slice(1).toLowerCase());
const capName = s => s.trim().split(/\s+/).map(capWord).join(' ');
// "DJ produtor", "TI", "PM": siglas digitadas em maiúsculas continuam em maiúsculas
const sentence = s => { const ws = s.trim().split(/\s+/).filter(Boolean).map(w => (/^\p{Lu}{2,4}$/u.test(w) ? w : w.toLowerCase())); const r = ws.join(' '); return r ? r[0].toUpperCase() + r.slice(1) : r; };
const keepCase = s => (s.length <= 3 ? s.toUpperCase() : capName(s));

/** procura um termo (lista de palavras normalizadas) na lista de palavras; retorna [ini, fim) ou null */
function findSpan(nwords, index, skip = new Set()) {
  for (const [terms, id] of index)
    for (let i = 0; i + terms.length <= nwords.length; i++) {
      if (terms.every((t, k) => nwords[i + k] === t) && ![...Array(terms.length).keys()].some(k => skip.has(i + k))) return { i, j: i + terms.length, id };
    }
  return null;
}

/**
 * Retorna { kind, nome, profId, profTexto, bairroId, bairroTexto, piada }
 * kind: 'cidadao' | 'crime' | 'ofensa' | 'convite' (sem formato) | 'ignorar'
 */
export function parseComment(raw, username = '') {
  let text = String(raw || '').replace(/@[\w.]+/g, ' ').replace(/https?:\/\/\S+/g, ' ');
  // "Felipe quero trabalhar de entregador", "Ana queria ser médica": o desejo vira separador entre nome e profissão,
  // mas só quando antes dele vem um nome de verdade (1 a 3 palavras com inicial maiúscula, fora "eu", "meu nome é"...)
  text = text.replace(/(^|\s)(?:eu\s+)?(?:quero|queria|gostaria\s+de|vou|posso|quer)\s+(?:ser|trabalhar|virar|atuar)(?:\s+(?:de|como|um|uma|o|a))?(?=\s)/giu, (m, pre, off, all) => {
    const antes = all.slice(0, off).split(/[\s:,]+/).filter(Boolean).filter(w => !isFiller(norm(w)));
    return antes.length >= 1 && antes.length <= 3 && antes.every(w => /^\p{Lu}/u.test(w)) && !/[,;/|]/.test(all.slice(0, off)) ? ', ' : m;
  });
  const nAll = norm(text);
  if (!nAll) return { kind: 'ignorar' };
  if (PESADO.some(w => (' ' + nAll + ' ').includes(' ' + w) )) return { kind: 'ofensa' };
  const temLeve = LEVE.some(w => (' ' + nAll + ' ').includes(' ' + w));

  // palavras com o separador de "parte" (vírgula, hífen solto, barra, +, |, quebra de linha)
  const parts = text.split(/\s*(?:,|;|\/|\+|\n|\||\s[-–—]\s|^[-–—]|[-–—]$)\s*/).map(p => p.trim()).filter(Boolean);
  const words = []; // { w (original), n (normalizado), part }
  parts.forEach((p, pi) => p.split(/\s+/).forEach(w => {
    const n = norm(w); if (!n || LAUGH.test(n) || /^\p{Extended_Pictographic}+$/u.test(w)) return;
    // "salva-vidas" vira 2 palavras normalizadas; mantemos juntas no original
    n.split(' ').forEach((nn, k) => words.push({ w: k === 0 ? w.replace(/[!?.…:;"]+$/u, '') : '', n: nn, part: pi }));
  }));
  const nw = words.map(x => x.n);
  const crime = CRIME.find(c => nw.includes(c));
  const prof = findSpan(nw, PROF_INDEX);
  const used = new Set(prof ? [...Array(prof.j - prof.i).keys()].map(k => prof.i + k) : []);
  const bairro = findSpan(nw, BAIRRO_INDEX, used);
  if (bairro) for (let k = bairro.i; k < bairro.j; k++) used.add(k);
  const crimeIdx = crime ? nw.indexOf(crime) : -1;
  if (crimeIdx >= 0) used.add(crimeIdx);
  LEVE.forEach(l => nw.forEach((n, i) => { if (n.startsWith(l)) used.add(i); }));

  // nome: palavras da 1ª parte que não são profissão/bairro/enchimento, antes do primeiro termo usado
  const firstUsed = Math.min(...[...used].filter(i => words[i].part === 0), Infinity);
  let nomeWords = words.filter((x, i) => x.part === 0 && i < firstUsed && x.w && !isFiller(x.n));
  if (!nomeWords.length) nomeWords = words.filter((x, i) => x.part === 0 && !used.has(i) && x.w && !isFiller(x.n) && !CONNECT.has(x.n));
  let nome = capName(nomeWords.slice(0, 3).map(x => x.w).join(' ').replace(/[^\p{L}\p{N} '.-]/gu, '').replace(/['.-]+(?=\s|$)/g, '').trim());
  if (nome.length > 22) nome = nome.split(' ').slice(0, 2).join(' ');
  if (!nome || norm(nome).length < 2) nome = username ? capName(username.replace(/[._\d]+/g, ' ').trim()).slice(0, 18) : '';

  // profissão como a pessoa escreveu (respeita gênero): a parte da profissão sem bairro/conectores no fim
  let profTexto = null;
  if (prof) {
    const pi = words[prof.i].part;
    const span = words.map((x, i) => ({ ...x, i })).filter(x => x.part === pi && x.i >= prof.i && !(bairro && x.i >= bairro.i && x.i < bairro.j) && !LEVE.some(l => x.n.startsWith(l)));
    // termina antes de "em/no/na + bairro"
    // corta em "em/no/na", "moro", ou "de/do/da" quando logo depois vem o bairro ("vendedora de água de coco" fica inteiro)
    const cut = span.findIndex((x, k) => x.i > prof.j - 1 && ((bairro && x.i >= bairro.i) || ['em', 'no', 'na', 'moro', 'morador', 'moradora', 'bairro'].includes(x.n)
      || (['de', 'do', 'da'].includes(x.n) && bairro && span[k + 1]?.i === bairro.i)));
    profTexto = sentence(tiraConectorFim(tiraPrefixo(span.slice(0, cut < 0 ? undefined : cut).map(x => x.w).filter(Boolean).join(' ')))).replace(/[^\p{L}\p{N} '().-]/gu, '').slice(0, 32);
  }
  // cidade de fora: última parte que não é nome nem profissão nem bairro
  let fora = null;
  if (!bairro && parts.length >= 3) { const last = parts[parts.length - 1]; if (!prof || words[prof.i].part !== parts.length - 1) fora = keepCase(last.replace(/[^\p{L} ]/gu, '').trim()).slice(0, 24) || null; }
  // "moro perto da praia", "mora na orla", "Guarapari", "ES": não é cidade de fora
  if (fora && /^(moro|mora|perto|aqui|na|no|em|pert)\b|praia|orla|guarapari|^es$|espirito santo/.test(norm(fora))) fora = null;
  // "por favor", "pfv", "obrigado", "valeu"…: educação, não é cidade ("Derick / Pedreiro, por favor")
  if (fora && /^(por ?fa?vo?r|pfv\w*|pf|pls|plis|please|obrigad\w*|obg\w*|brigad\w*|vlw|valeu|agrade\w*|bjs?|beijos?|tmj|amem|amen|deus\b)/.test(norm(fora))) fora = null;
  // comentário comprido (história, plano de governo) não tem cidade no fim: a última parte é frase, não lugar
  if (fora && (fora.split(' ').length > 5 || nAll.split(' ').length > 16 || /\b(quero|ser|q|que|tbm|vou|escolhe|minha|meu)\b/.test(norm(fora)))) fora = null;

  if (crime) return { kind: 'crime', nome };
  if (!prof) {
    // profissão fora do dicionário mas no formato "Nome, coisa" -> cargo personalizado
    // a profissão é a 1ª parte (depois do nome) que não é bairro: "Gabriel, Santa Monica, banqueiro"
    const p2 = parts.slice(1).find(p => !findSpan(norm(p).split(' '), BAIRRO_INDEX)) || null;
    if (p2 && nome && norm(p2).length >= 3 && norm(p2).split(' ').length <= 5 && !temLeve)
      return { kind: 'cidadao', nome, profId: 'faz-tudo', profTexto: sentence(tiraConectorFim(tiraPrefixo(p2.replace(/[^\p{L}\p{N} '().-]/gu, ' ').trim()))).slice(0, 32), bairroId: bairro?.id || (fora ? 'outros' : sortearBairro(username)), bairroTexto: bairro ? BNAME[bairro.id] : fora, sorteado: !bairro && !fora };
    if (temLeve && nome) return { kind: 'cidadao', piada: true, nome: nome.split(' ')[0], profId: 'faz-tudo', profTexto: 'Síndico geral (não reconhecido)', bairroId: bairro?.id || (fora ? 'outros' : sortearBairro(username)), bairroTexto: bairro ? BNAME[bairro.id] : fora, sorteado: !bairro && !fora };
    return { kind: 'convite' };
  }
  if (!nome) return { kind: 'convite' };
  return { kind: 'cidadao', nome, profId: prof.id, profTexto, bairroId: bairro?.id || (fora ? 'outros' : sortearBairro(username)), bairroTexto: bairro ? BNAME[bairro.id] : fora, sorteado: !bairro && !fora };
}
