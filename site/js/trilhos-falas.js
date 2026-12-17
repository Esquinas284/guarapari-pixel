// O que o guia conta em cada trecho: [id, x, y, fala]. Só fatos que já fazem parte da cidade.
const p = (id, tx, ty, txt) => [id, tx * 8, ty * 8, txt];
export const FALAS = {
  trem: [
    p('placa', 33, 18, 'À esquerda, a Placa dos Fundadores: os 20 primeiros moradores estão gravados ali para sempre.'),
    p('aero', 31, 27, 'Do outro lado da pista fica o Aeroporto Costa do Sol. Dá até para trabalhar na torre!'),
    p('haras', 33, 45, 'Ali está o haras. Os cavalos são mansinhos e adoram um passeio na praia.'),
    p('monica', 33, 62, 'Santa Mônica! Perto daqui fica a Horta Comunitária, onde todo mundo planta.'),
    p('rio', 31, 74, 'Estamos cruzando o rio Perocão, que desce até o píer dos barcos.'),
    p('pet', 33, 89, 'Os latidos? São do Pet Shop Caramelo. Tem um vira-lata esperando por você.'),
    p('camara', 31, 101, 'A Câmara Municipal: foi dali que o prefeito Paulo mandou construir este trenzinho.'),
    p('mozer', 31, 112, 'Sentiu o cheiro? É a Pizzaria Pixel, na Praia do Morro. Dá vontade de descer, né?'),
    p('posto', 31, 139, 'O Posto de Saúde foi construído porque os moradores votaram nele nos Stories.'),
    p('igreja', 43, 151, 'A Igreja de Nossa Senhora da Conceição é de 1677, quando a vila se chamava Guaraparim.'),
    p('radium', 54, 162, 'O Radium Hotel abriu em 1953 como hotel-cassino, de frente para a Areia Preta.')],
  vlt: [
    p('setiba', 62, 37, 'Setiba ficou para trás: praia calma e restinga preservada no Parque Paulo César Vinha.'),
    p('ilhas', 61, 62, 'No horizonte, as Três Ilhas. O barco para lá sai do Píer de Perocão.'),
    p('morro', 66, 84, 'Segura firme: vamos passar por dentro do Morro da Pescaria!'),
    p('pm', 57, 104, 'Praia do Morro, a mais animada da cidade. Olha a fila de quiosques!'),
    p('marlim', 52, 120, 'O marlim azul saltando na areia é o símbolo da orla. Parada obrigatória para foto.'),
    p('castanheiras', 62, 146, 'Praia das Castanheiras: água calma e sombra, bem no Centro.'),
    p('preta', 63, 156, 'A areia daqui é escura por causa da monazita. Foi ela que deu à cidade o apelido de Cidade Saúde.'),
    p('bacutia', 62, 171, 'Bacutia, Peracanga e Guaibura: as praias da Enseada Azul, com água azul-turquesa.'),
    p('meaipe', 60, 197, 'Chegando a Meaípe, a capital da moqueca capixaba. Sem dendê e sem discussão!')]
};
