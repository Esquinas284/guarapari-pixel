// O Mistério do Tesouro de 1677: pescadores e mergulhadores dão as pistas (com sinal em cima da cabeça),
// o mapa foi rasgado em 3 pedaços enterrados em 3 praias (buraco com X), e o baú está na Ilha Escalvada.
import { TS } from './config.js';
import { SAND_W } from './world.js';
import { lookPadrao } from './boneco.js';

// personagens da cidade (não são moradores do Instagram): ficam sempre no mesmo lugar e dão dicas
export function pisteiros(world, pier) {
  const agua = y => (world.coast[y] + SAND_W + 0.4) * TS, beira = y => (world.coast[y] + SAND_W - 1.2) * TS;
  return [
    { id: 'ze', u: 'npc:ze', n: 'Seu Zé Mergulhador', titulo: 'Mergulhador há 50 anos', x: agua(121), y: 121 * TS + 4, agua: true,
      look: { ...lookPadrao(), shirt: '#1B1B1B', pants: '#1B1B1B', skin: '#A56B45', hair: '#DADADA', oculos: 'mergulho' },
      dicas: ['Peixe grande gosta de água funda: vai na ponta do píer de Perocão.', 'Quando o mar tá calmo, o Marlim chega perto da costa. Já vi com estes olhos!', 'Molha os pés que o mar de Guarapari cura tudo, menino(a).'] },
    { id: 'cida', u: 'npc:cida', n: 'Dona Cida Pescadora', titulo: 'Rainha da rede', x: beira(157), y: 157 * TS + 4,
      look: { ...lookPadrao(), shirt: '#FF8C42', pants: '#2E86C1', skin: '#7A4A2E', hair: '#3B2A1E', hs: 'coque', hatT: 'flor' },
      dicas: ['Na Areia Preta tem caranguejo que não acaba mais. É só ter mão rápida!', 'A areia preta faz bem pros ossos, sabia? Por isso vem turista de todo lugar.', 'Peixe bom se pesca cedinho ou no fim da tarde.'] },
    { id: 'tito', u: 'npc:tito', n: 'Tito do Barco', titulo: 'Barqueiro de Perocão', x: pier ? pier.x0 - 6 : 66 * TS, y: pier ? pier.y0 + 4 : 79 * TS + 4,
      look: { ...lookPadrao(), shirt: '#FFFFFF', pants: '#1A5276', skin: '#C98E66', hair: '#1B1B1B', hatT: 'cowboy' },
      dicas: ['Meu barco leva pras ilhas por 20 moedas, ida e volta.', 'Nas poças de maré das ilhas tem bicho raro: polvo, cavalo-marinho e até tartaruga!', 'O farol da Escalvada é o lugar mais alto do mar de Guarapari.'] },
  ];
}
// os 3 buracos com X (só aparecem quando a pista manda cavar)
export function buracos(world) {
  const meio = y => (world.coast[y] + SAND_W * 0.5) * TS;
  return [
    { id: 'morro', nome: 'Praia do Morro', x: meio(127), y: 127 * TS + 4 },
    { id: 'areia', nome: 'Areia Preta', x: meio(159), y: 159 * TS + 4 },
    { id: 'peracanga', nome: 'Praia de Peracanga', x: meio(178), y: 178 * TS + 4 },
  ];
}
export function desenharBuraco(P, b, t, cavado) {
  const { x, y } = b;
  if (cavado) { P(x - 4, y - 1, 9, 4, '#8A6A3A'); P(x - 3, y, 7, 2, '#5A3A22'); return; }
  const k = Math.sin(t * 4) > 0;
  for (let s = 0; s < 5; s++) { P(x - 2 + s, y - 2 + s, 1, 1, '#E63946'); P(x + 2 - s, y - 2 + s, 1, 1, '#E63946'); } // X vermelho na areia
  if (k) { P(x - 6, y - 5, 1, 1, '#FFFFFF'); P(x + 6, y - 4, 1, 1, '#FFD166'); P(x, y - 7, 1, 1, '#FFFFFF'); }
}
// falas das pistas, na ordem da caçada
export const PISTAS = {
  ze1: ['Tesouro? Hehe… então você ouviu a lenda.', 'Em 1677 um pirata escondeu um baú de ouro aqui no mar de Guarapari.', 'O mapa foi rasgado em 3 pedaços e enterrado em 3 praias. O primeiro tá aqui na Praia do Morro, perto do Marlim. Procura o X na areia!'],
  cida1: ['O Zé te mandou? Esse velho não guarda segredo nenhum! 😂', 'O segundo pedaço do mapa tá na Areia Preta, onde a areia brilha. Cava no X.'],
  tito1: ['Pedaço de mapa? Deixa eu ver… isso é letra de pirata!', 'O último pedaço tá em Peracanga. Junta os três que eu te levo de barco depois.'],
  tito2: ['Agora sim! Olha o desenho: um farol e um X do lado.', 'Isso é a Ilha Escalvada! Pega meu barco aqui no píer, sobe no farol pra ver de cima e cava no X.'],
};
