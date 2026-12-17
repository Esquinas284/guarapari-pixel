export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SCENES = [
  {start:0,end:2,id:'mao',line:'Essa areia preta é radioativa.'},
  {start:2,end:4,id:'banhistas',line:'E tem gente que se enterra nela… de propósito.'},
  {start:4,end:7,id:'mapa',line:'Fica em Guarapari, no Espírito Santo. Uma das praias com radiação natural mais alta do mundo.'},
  {start:7,end:10,id:'monazita',line:'O culpado tem nome: Monazito. Quer dizer… a monazita.'},
  {start:10,end:13,id:'torio',line:'Ela carrega tório, que solta radiação o tempo todo. Ninguém colocou ali.'},
  {start:13,end:17,id:'john',line:'Em 1898, um engenheiro chamado John Gordon olhou essa areia… e mandou analisar.'},
  {start:17,end:21,id:'lampiao',line:'Porque naquela época o tório fazia os lampiões a gás brilharem mais forte.'},
  {start:21,end:24,id:'reator',line:'Depois, virou matéria-prima da indústria nuclear.'},
  {start:24,end:28,id:'cidade',line:'E aí aconteceu o inesperado: Guarapari virou a Cidade Saúde.'},
  {start:28,end:31,id:'turistas',line:'Gente do Brasil inteiro vinha se enterrar na areia, acreditando que ela fazia bem.'},
  {start:31,end:34,id:'ciencia',line:'E a ciência? Na UFES, bactérias diminuíram em contato com essa areia… mas ainda estão estudando.'},
  {start:34,end:37,id:'erosao',line:'Só que tem um problema: essa areia tá sumindo.'},
  {start:37,end:40,id:'decisao',line:'E você: deitaria nessa areia? Comenta: DEITARIA ou NUNCA.'},
  {start:40,end:42,id:'loop',line:'Segue: Guarapari tem segredo que nem quem mora lá conhece.'},
];
export const DURATION = 42;
export const sceneAt = t => SCENES.find(s => t >= s.start && t < s.end) || SCENES.at(-1);
