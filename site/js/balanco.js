// Economia v5: fontes, preços e regras em um único lugar. Sem alterar saldos históricos.
export const PATRIMONIO = Object.freeze({
  casa1:{nome:'Casa reformada',emoji:'🏡',preco:3000,nivel:5,base:0},
  casa2:{nome:'Casa de luxo',emoji:'🏠',preco:10000,nivel:12,base:1},
  casa3:{nome:'Residência premium',emoji:'🏛️',preco:30000,nivel:22,base:2},
  bike:{nome:'Bicicleta própria',emoji:'🚲',preco:1200,nivel:3,base:null},
  popular:{nome:'Carro próprio',emoji:'🚙',preco:6000,nivel:9,base:null},
  esportivo:{nome:'Carro esportivo',emoji:'🏎️',preco:22000,nivel:20,base:null},
  classico:{nome:'Clássico 67',emoji:'🚗',preco:13000,nivel:14,base:null},
  suv:{nome:'SUV Atlântico',emoji:'🚙',preco:18000,nivel:17,base:null},
  supercarro:{nome:'Vortex GT-R',emoji:'🏎️',preco:48000,nivel:30,base:null}
});
export const DIA = () => new Date(Date.now()-3*3600000).toISOString().slice(0,10);
export function fatorRepeticao(n){return n<3?1:n<8?.55:.25;}
export function premioAtividade(n,xp,coins){const f=fatorRepeticao(n);return {xp:Math.max(0,Math.floor(xp*f)),coins:Math.max(0,Math.floor(coins*f))};}
// Curva marginal sobre a receita bruta de cada categoria. Diferença cumulativa evita vantagem de fracionar lotes.
export function receitaMercado(bruto){bruto=Math.max(0,Math.floor(bruto));return Math.floor(Math.min(bruto,350)+Math.min(Math.max(0,bruto-350),450)*.65+Math.max(0,bruto-800)*.30);}
export function cotacaoMercado(anterior,bruto){return receitaMercado(anterior+bruto)-receitaMercado(anterior);}
