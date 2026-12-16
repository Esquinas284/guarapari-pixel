// Guarapari Pixel — configuração da cidade
// ATENÇÃO: depois do lançamento, NÃO altere coordenadas de bairros/landmarks já fundados.
// A posição das casas depende delas (persistência entre episódios).

export const MAP_W = 96;   // tiles
export const MAP_H = 240;  // tiles
export const TS = 8;       // px por tile

export const SITE = {
  nome: 'Guarapari Pixel',
  instagram: 'guaraparipixel',
  api: 'https://guaraparipixel.vercel.app', // ranking online (funções do Vercel + Redis Upstash, grátis)
  tiktok: 'guaraparipixel',
  fundacaoMinima: 20,        // moradores para fundar um bairro
  fusoHorario: 'America/Sao_Paulo',
};

export const SETORES = {
  mar:     { nome: 'Mar',     cor: '#1A8FA0' },
  panela:  { nome: 'Panela',  cor: '#FF8C42' },
  turismo: { nome: 'Turismo', cor: '#FFD166' },
  obra:    { nome: 'Obra',    cor: '#E8A33D' },
  saude:   { nome: 'Saúde',   cor: '#F2F2F2' },
  saber:   { nome: 'Saber',   cor: '#8E6CCF' },
  ordem:   { nome: 'Ordem',   cor: '#2C5FA8' },
  noite:   { nome: 'Noite',   cor: '#C2185B' },
  tech:    { nome: 'Tech',    cor: '#2EC4B6' },
};

// 40 profissões canônicas (o parser do pipeline mapeia texto livre para estas)
export const PROFISSOES = [
  ['pescador', 'Pescador(a)', '🎣', 'mar'], ['marisqueiro', 'Marisqueiro(a)', '🦀', 'mar'],
  ['barqueiro', 'Barqueiro(a)', '⛵', 'mar'], ['salva-vidas', 'Salva-vidas', '🛟', 'mar'],
  ['surfista', 'Surfista', '🏄', 'mar'],
  ['cozinheiro', 'Cozinheiro(a)', '🍲', 'panela'], ['pizzaiolo', 'Pizzaiolo(a)', '🍕', 'panela'], ['garcom', 'Garçom/Garçonete', '🍽️', 'panela'],
  ['quiosqueiro', 'Dono(a) de quiosque', '🥥', 'panela'], ['confeiteiro', 'Confeiteiro(a)', '🧁', 'panela'],
  ['ambulante', 'Ambulante', '🍦', 'panela'],
  ['recepcionista', 'Recepcionista', '🛎️', 'turismo'], ['guia', 'Guia de turismo', '🗺️', 'turismo'],
  ['motorista', 'Motorista de app', '🚗', 'turismo'], ['entregador','Entregador(a)','📦','turismo'], ['corretor', 'Corretor(a)', '🔑', 'turismo'],
  ['pedreiro', 'Pedreiro(a)', '🧱', 'obra'], ['mecanico','Mecânico(a)','🧰','obra'], ['eletricista', 'Eletricista', '💡', 'obra'],
  ['arquiteto', 'Arquiteto(a)', '📐', 'obra'], ['engenheiro', 'Engenheiro(a)', '🏗️', 'obra'],
  ['pintor', 'Pintor(a)', '🎨', 'obra'],
  ['medico', 'Médico(a)', '🩺', 'saude'], ['enfermeiro', 'Enfermeiro(a)', '💉', 'saude'],
  ['dentista', 'Dentista', '🦷', 'saude'], ['fisioterapeuta', 'Fisioterapeuta', '🦴', 'saude'],
  ['psicologo', 'Psicólogo(a)', '🧠', 'saude'],
  ['professor', 'Professor(a)', '📚', 'saber'], ['estudante', 'Estudante', '🎒', 'saber'],
  ['pesquisador', 'Pesquisador(a)', '🔬', 'saber'],
  ['policial', 'Policial', '👮', 'ordem'], ['bombeiro', 'Bombeiro(a)', '🚒', 'ordem'],
  ['gari', 'Gari', '🧹', 'ordem'], ['advogado', 'Advogado(a)', '⚖️', 'ordem'],
  ['servidor', 'Servidor(a) público', '🗂️', 'ordem'],
  ['dj', 'DJ', '🎧', 'noite'], ['musico', 'Músico(a)', '🎸', 'noite'],
  ['bartender', 'Bartender', '🍹', 'noite'], ['tatuador', 'Tatuador(a)', '🖋️', 'noite'],
  ['dev', 'Dev', '💻', 'tech'], ['designer', 'Designer', '✏️', 'tech'],
  ['social-media', 'Social media', '📱', 'tech'],
  ['faz-tudo', 'Faz-tudo', '🧰', 'obra'],
].map(([id, nome, emoji, setor]) => ({ id, nome, emoji, setor }));

export const PROF = Object.fromEntries(PROFISSOES.map(p => [p.id, p]));

// Bairros. Litoral: x1 = null => vai até a orla. Mapa estilizado norte (topo) -> sul (base).
// lado 'leste' = entre a Rodovia do Sol e o mar; 'oeste' = interior.
export const BAIRROS = [
  { id: 'setiba',          nome: 'Setiba',            x0: 33, x1: null, y0: 27,  y1: 41,  lado: 'leste' },
  { id: 'santa-monica',    nome: 'Santa Mônica',      x0: 33, x1: null, y0: 47,  y1: 66,  lado: 'leste' },
  { id: 'perocao',         nome: 'Perocão',           x0: 33, x1: null, y0: 77,  y1: 84,  lado: 'leste' },
  { id: 'praia-do-morro',  nome: 'Praia do Morro',    x0: 33, x1: null, y0: 98,  y1: 139, lado: 'leste' },
  { id: 'centro',          nome: 'Centro',            x0: 33, x1: null, y0: 148, y1: 166, lado: 'leste' },
  { id: 'enseada-azul',    nome: 'Enseada Azul',      x0: 33, x1: null, y0: 169, y1: 187, lado: 'leste' },
  { id: 'meaipe',          nome: 'Meaípe',            x0: 33, x1: null, y0: 195, y1: 231, lado: 'leste' },
  { id: 'itapebussu',      nome: 'Itapebussu',        x0: 2,  x1: 27,   y0: 84,  y1: 104, lado: 'oeste' },
  { id: 'ipiranga',        nome: 'Ipiranga',          x0: 2,  x1: 27,   y0: 106, y1: 124, lado: 'oeste' },
  { id: 'muquicaba',       nome: 'Muquiçaba',         x0: 2,  x1: 27,   y0: 126, y1: 143, lado: 'oeste' },
  { id: 'bela-vista',      nome: 'Bela Vista',        x0: 2,  x1: 27,   y0: 148, y1: 166, lado: 'oeste' },
  { id: 'sao-gabriel',     nome: 'São Gabriel',       x0: 2,  x1: 27,   y0: 168, y1: 186, lado: 'oeste' },
  { id: 'coroado',         nome: 'Coroado',           x0: 2,  x1: 27,   y0: 188, y1: 206, lado: 'oeste' },
  { id: 'village-do-sol',  nome: 'Village do Sol',    x0: 2,  x1: 27,   y0: 208, y1: 231, lado: 'oeste' },
  { id: 'outros',          nome: 'Outros bairros',    x0: 2,  x1: 27,   y0: 46,  y1: 80,  lado: 'oeste' },
];
export const BAIRRO = Object.fromEntries(BAIRROS.map(b => [b.id, b]));

// Landmarks (em tiles). info = fatos reais, curtos.
export const QUARTEL = {id:'quartel-bombeiros',nome:'Quartel Guarda da Costa',x:34,y:85,w:13,h:5,bh:4,
  info:'Base da brigada fictícia de Guarapari Pixel. Entre para treinar, acompanhar chamados e sair em missão.'};
export const QUARTEL_PORTA = {x:(QUARTEL.x+9)*TS,y:(QUARTEL.y+QUARTEL.h)*TS+4};
export const LANDMARKS = [
  { id: 'radium', nome: 'Radium Hotel', x: 55, y: 153, w: 6, h: 4,
    info: 'Inaugurado em 1953 como hotel-cassino de 140 quartos, de frente para a Areia Preta. Na vida real fechou em 1992 e foi tombado em 1998. Em Guarapari Pixel, reabriu reformado a pedido do prefeito… e ainda tem uma janela que acende sozinha de madrugada.' },
  { id: 'igreja', nome: 'Igreja de N. Sra. da Conceição', x: 46, y: 149, w: 3, h: 5,
    info: 'Construída em 1677, no tempo em que a vila ainda se chamava Guaraparim. Prédio histórico: em Guarapari Pixel, ninguém pode demolir.' },
  { id: 'camara', nome: 'Câmara Municipal', x: 44, y: 100, w: 4, h: 3,
    info: 'Aqui despacha o prefeito de Guarapari Pixel, eleito pelos moradores.' },
  { id: 'mozer', nome: 'Mozer Pizza', x: 46, y: 110, w: 5, h: 4, bh: 3,
    info: 'Pizzaria da Praia do Morro. Entre no Turno na Mozer e prepare pizzas para os moradores.' },
  { id: 'vlt-obras', nome: 'Pátio do VLT', x: 49, y: 95, w: 3, h: 3,
    info: 'Promessa cumprida do prefeito Paulo. Daqui saem os trens que ligam as praias, de Setiba a Meaípe, pela orla.' },
  { id: 'petshop', nome: 'Pet Shop Caramelo', x: 47, y: 85, w: 5, h: 4,
    info: 'Pedido do prefeito Paulo: os caramelos que viviam soltos na orla agora têm quintal, ração e casinha. Adote o seu!' },
  { id: 'fundadores', nome: 'Placa dos Fundadores', x: 34, y: 15, w: 11, h: 10,
    info: 'Os 20 primeiros moradores de Guarapari Pixel têm o nome cravado aqui, na entrada da cidade. Para sempre.' },
  { id: 'caixa', nome: "Caixa d'água de Setiba", x: 52, y: 21, w: 2, h: 3,
    info: 'Quando ela seca, Setiba decide no voto o que fazer.' },
  { id: 'panela', nome: 'Panela de Barro de Meaípe', x: 50, y: 203, w: 4, h: 3,
    info: 'Meaípe, a capital da moqueca capixaba. Sem dendê. Sem leite de coco. Sem discussão.' },
  { id: 'posto-saude', nome: 'Posto de Saúde', x: 39, y: 138, w: 10, h: 5,
    info: 'Construído porque os moradores votaram nos Stories. Os médicos, enfermeiros e dentistas da cidade trabalham aqui. Passa pra um check-up!' },
  { id: 'qg-policia', nome: 'QG da Polícia', x: 33, y: 92, w: 11, h: 5, bh: 4,
    info: 'Quartel-general da Polícia de Guarapari Pixel. Lá dentro: alistamento, quadro de ocorrências, gabinete do Comandante e carceragem. De Recruta a Coronel.' },
  QUARTEL,
  { id: 'placa', nome: 'Entrada da cidade', x: 34, y: 10, w: 5, h: 3,
    info: 'Bem-vindo a Guarapari Pixel. Cada seguidor é um morador.' },
];

export const AREAS_INFO = [
  { id: 'areia-preta', nome: 'Praia da Areia Preta', praia: true, x: 62, y: 154, w: 4, h: 8,
    info: 'Areia escura de monazita, com radioatividade natural. Deu a Guarapari o apelido de Cidade Saúde nos anos 60 e 70 (sem comprovação científica, mas com muita fé). É aqui que o Monazito mora.' },
  { id: 'morro', nome: 'Morro da Pescaria', x: 54, y: 82, w: 18, h: 13,
    info: 'Parque natural municipal e posto avançado da Reserva da Biosfera da Mata Atlântica. Lá de cima dá pra ver a cidade toda.' },
  { id: 'lagoa', nome: 'Lagoa de Caraís', x: 46, y: 5, w: 13, h: 8,
    info: 'No Parque Estadual Paulo César Vinha: 1.500 hectares de restinga e uma lagoa de água escura.' },
  { id: 'ilha-rasa', nome: 'Ilha Rasa Correcional', x: 76, y: 125, w: 9, h: 7,
    info: 'A cadeia de Guarapari Pixel. Quem pede profissão de bandido no comentário vem direto pra cá.' },
  { id: 'tres-ilhas', nome: 'Três Ilhas', x: 73, y: 67, w: 12, h: 14,
    info: 'Passeio de barco saindo de Perocão.' },
  { id: 'marlim', nome: 'Marlim da Praia do Morro', x: 52, y: 119.4, w: 2.6, h: 3.6,
    info: 'O marlim azul saltando na areia da Praia do Morro. Guarapari é famosa pela pesca oceânica do marlim, e o peixe virou símbolo da orla. Ponto de encontro e de foto obrigatória.' },
  { id: 'tres-praias', nome: 'Três Praias', x: 64, y: 87, w: 4, h: 4, praia: true,
    info: 'Três prainhas escondidas no costão do Morro da Pescaria. Pouca gente, água clarinha.' },
  { id: 'castanheiras', nome: 'Praia das Castanheiras', x: 64, y: 146, w: 4, h: 5, praia: true,
    info: 'Prainha do Centro, com sombra de castanheira e água calma. Boa pra criança.' },
  { id: 'bacutia', nome: 'Praia de Bacutia', x: 62, y: 169, w: 4, h: 5, praia: true,
    info: 'Na Enseada Azul. Água azul-turquesa e mar calminho.' },
  { id: 'peracanga', nome: 'Praia de Peracanga', x: 61, y: 176, w: 4, h: 5, praia: true,
    info: 'Na Enseada Azul, entre pedras. Bom pra mergulhar e ver peixinho.' },
  { id: 'guaibura', nome: 'Praia de Guaibura', x: 62, y: 182, w: 4, h: 5, praia: true,
    info: 'Na Enseada Azul. Quando tem onda, a galera do surfe aparece.' },
  { id: 'mirante-morro', nome: 'Mirante do Morro da Pescaria', x: 61, y: 86, w: 3, h: 3,
    info: 'Lá de cima dá pra ver Guarapari Pixel inteira. Sobe pela trilha que sai da Praia do Morro.' },
  { id: 'pier', nome: 'Píer de Perocão', x: 66, y: 78, w: 10, h: 3,
    info: 'Daqui saem os barcos para a Ilha Escalvada e as Três Ilhas. Pescar na ponta do píer rende peixe maior.' },
  { id: 'siribeira', nome: 'Pedra da Paquera (Siribeira)', x: 64, y: 149, w: 4, h: 4,
    info: 'Na Praia do Meio. Quando interditam a pedra, o índice de namoro da cidade cai.' },
  { id: 'rodovia', nome: 'Rodovia do Sol', x: 28, y: 0, w: 5, h: 240,
    info: 'Por onde chegam os turistas, os ônibus de BH e os engarrafamentos de janeiro.' },
];

export const FRASES_MONAZITO = [
  'Eu brilho. Ninguém sabe por quê.',
  'Moqueca é capixaba. O resto é peixada.',
  'Já viu a Areia Preta de madrugada?',
  'Chama teu vizinho. Teu bairro precisa de 20.',
  'Se a Rodovia do Sol andar, eu ando de frente.',
];
