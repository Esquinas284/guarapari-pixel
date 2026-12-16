import { scheduleSave } from './online.js';
// Tutoriais curtinhos: aparecem só na PRIMEIRA vez que a pessoa faz cada coisa (fica salvo no aparelho).
const TUT = {
  pescar: ['🎣', 'Como pescar', ['Espere a boia <b>afundar</b>. Beliscada não conta: se tocar cedo, ela só avisa.', 'Quando aparecer <b>AFUNDOU! PUXA!</b>, toque.', 'Na briga: <b>segure</b> pra puxar e <b>solte</b> quando a barra ficar vermelha. A arrancada é avisada antes!']],
  fresco: ['🏓', 'Frescobol', ['A bolinha vai e volta entre você (embaixo) e o parceiro.', 'Toque quando ela chegar em você (aparece uma faixa verde).', 'Cada rebatida deixa mais rápido. 8 rebatidas já é bom!']],
  horta: ['🌱', 'Horta Comunitária', ['Compre sementes na <b>Casa da Lavoura</b>, ao lado.', 'Toque num canteiro vazio para plantar.', '<b>Regue</b>: cresce mais rápido e dá o <b>dobro</b>.', 'As plantas crescem no tempo real, até com o site fechado. Volte pra colher!']],
  cavar: ['⛏️', 'Escavação', ['Pontinhos brilhando no chão escondem coisas.', 'Pare em cima e cave. Às vezes é só areia…', 'Artefatos podem ser doados ao Museu do Radium ou vendidos.', 'Os pontos mudam todo dia.']],
  posto: ['🏥', 'Posto de Saúde', ['Na <b>recepção</b> você faz o check-up do dia.', 'No <b>consultório</b> quem é médico(a) atende pacientes (é o turno de trabalho).', 'Tem <b>vacina</b> e farmacinha. A equipe são moradores de verdade: fale com eles!']],
  turno: ['💼', 'Turno de trabalho', ['Cada profissão tem seu jogo. Faça bem feito: ⭐⭐⭐ paga o salário cheio e dá mais experiência.', 'Com experiência você é promovido(a): Estagiário, Aprendiz, Júnior… até Lenda de Guarapari!', 'Os 4 primeiros turnos do dia pagam salário cheio. Troque de profissão na Agência do Trabalhador (Câmara).']],
  quest: ['📜', 'Quests', ['Morador com ❗ em cima da cabeça tem uma quest pra você. Fale com ele e aceite.', 'Cumpra os passos (a seta azul ajuda se você quiser) e volte quando aparecer ❓.', 'Quest dá moedas, XP e títulos que aparecem em cima do teu nome!']],
  barco: ['⛵', 'Barco para as ilhas', ['Ida e volta custa 20 🪙.', 'Nas ilhas tem poças de maré (bichos raros), peixes exclusivos e segredos.', 'Para voltar, vá até o cais e toque em <b>Voltar pro continente</b>.']],
  mercado: ['🐟', 'Mercado do Peixe', ['Venda peixe, coco, colheita, artefato e prato pronto.', 'Prato cozinhado vale bem mais que os ingredientes.']],
  lavoura: ['🏪', 'Casa da Lavoura', ['Sementes para a horta e ferramentas que ajudam.', 'Vara de carbono: mais peixe raro. Regador grande: rega tudo. Pá de aço: mais artefato raro.']],
  quadro: ['📋', 'Quadro de Pedidos', ['Moradores de verdade pedem coisas todo dia.', 'Tendo o item na mochila, toque em <b>Entregar</b>.', 'Paga bem e aumenta a amizade.']],
  cozinha: ['🍲', 'Panela de Meaípe', ['Junte os ingredientes e cozinhe.', 'Consulte o preço atual no mercado. Os moradores gostam de ganhar pratos.']],
  museu: ['🏛️', 'Museu do Radium', ['Doe os artefatos que você cavar.', 'Cada doação dá XP e moedas. A coleção completa dá um prêmio enorme.']],
  carro: ['🚗', 'Dirigindo', ['Aponte o joystick ou as setas para onde quer ir. Movimentos pequenos ajudam a manobrar.', 'Solte para frear ou use 🛑 / Espaço para parar. A direção assistida facilita curvas e colisões.', 'Quer mais velocidade? Escolha a direção esportiva na Garagem. Tecla <b>H</b> buzina.']],
  bike: ['🚲', 'Bike', ['Bem mais rápida que a pé. Na areia fica pesada.', 'Desça quando quiser: ela volta pro bicicletário.']],
  cavalo: ['🐴', 'Cavalo', ['Corre muito na areia e entra no raso.', 'Desça em qualquer lugar: ele fica esperando ali.']],
  casa: ['🏠', 'Casa dos moradores', ['Cada casa é única e tem a cara da profissão do dono.', 'Se o dono estiver, dá pra conversar. Pra sair, desça até a porta.']],
  dog: ['🐶', 'Vira-lata caramelo', ['Eles moram no quintal do Pet Shop Caramelo, perto da Câmara.', 'Adote um: ele te segue pra todo lado (até nas ilhas).', 'Fazer carinho nos outros caramelos conta missão.']],
  bico: ['📜', 'Bicos dos moradores', ['Às vezes, numa conversa, o morador pede uma ajuda.', 'Uma <b>seta amarela</b> aponta pro destino.', 'Cumpra e volte: paga em moedas, XP e amizade. Até 3 bicos ao mesmo tempo.']],
  surf: ['🏄', 'Surf na Guaibura', ['Toque pra pular as pedras e as boias.', 'Pegue as conchas no ar: valem 5 pontos.', 'A onda vai acelerando. Quanto mais longe, mais moedas!']],
  carang: ['🦀', 'Caça aos caranguejos', ['Toque nos caranguejos antes que eles voltem pra toca.', 'O dourado vale 5 pontos.', 'São 25 segundos. A recompensa depende do desempenho e da repetição.']],
  corrida: ['🏁', 'Corrida da orla', ['Você ganha uma bike na largada.', 'Passe pelos 6 arcos amarelos (a seta mostra o próximo).', 'Quanto mais rápido, mais moedas. Bata seu recorde!']],
  roleta: ['🎡', 'Roleta da sorte', ['Um giro grátis por dia.', 'Pode sair moeda, XP, coco, muda de maracujá… e o prêmio grande de 600 🪙!']],
  lixo: ['🧹', 'Praia limpa', ['Tem lixo espalhado nas praias. Passe por cima pra recolher.', 'Cada um vale moedas. A cidade agradece!']],
  presente: ['🎁', 'Presentes', ['Um presente por pessoa por dia.', 'Cada profissão tem um gosto: acertar vale muito mais amizade.']],
  visual: ['🎨', 'Seu visual', ['Mexa à vontade: fica salvo neste aparelho.', 'Itens com 🔒 custam moedas.', 'Morador? Comente o código <b>VISUAL</b> no Instagram e todo mundo vê seu boneco assim.']],
};
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); scheduleSave(); } catch {} } };
const vistos = new Set(ls.get('gp_tut', []));

export function tutorial(chave) {
  return new Promise(res => {
    const t = TUT[chave];
    if (!t || vistos.has(chave)) return res(false);
    vistos.add(chave); ls.set('gp_tut', [...vistos]);
    const el = document.createElement('div'); el.id = 'tut';
    el.innerHTML = `<div class="tutbox"><div class="tuticon">${t[0]}</div><h3>${t[1]}</h3><ol>${t[2].map(x => `<li>${x}</li>`).join('')}</ol><button class="mgbtn">Entendi!</button><small>Dica que só aparece na primeira vez</small></div>`;
    document.body.appendChild(el);
    const fecha = e => { e?.preventDefault(); el.remove(); removeEventListener('keydown', tecla, true); res(true); };
    const tecla = e => { if ([' ', 'Enter', 'e', 'E', 'Escape'].includes(e.key)) { e.stopPropagation(); fecha(e); } };
    el.querySelector('button').onclick = fecha; addEventListener('keydown', tecla, true);
  });
}
export const resetTutoriais = () => { vistos.clear(); ls.set('gp_tut', []); };
