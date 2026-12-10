// Shared Mozer v3 score rules.
export const RECIPES=[
 {nome:'Mussarela',itens:['queijo'],level:1},{nome:'Calabresa',itens:['queijo','calabresa'],level:1},
 {nome:'Tomatíssima',itens:['queijo','tomate'],level:2},{nome:'Frango com catupiry',itens:['queijo','frango','catupiry'],level:3},
 {nome:'Portuguesa',itens:['queijo','presunto','ovo','cebola'],level:4},{nome:'Marguerita',itens:['queijo','tomate','manjericao'],level:4},
 {nome:'Bacon crocante',itens:['queijo','bacon','cebola'],level:5},{nome:'Quatro queijos',itens:['queijo','catupiry','parmesao','gorgonzola'],level:6},
 {nome:'Vegetariana',itens:['queijo','tomate','cebola','cogumelo','manjericao'],level:7},{nome:'Especial do pizzaiolo',itens:['queijo','calabresa','bacon','cebola','azeitona'],level:8}];
export const INGREDIENTS=[...new Set(RECIPES.flatMap(r=>r.itens))];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const levelMozer=xp=>clamp(1+Math.floor(Math.sqrt(Math.max(0,Number(xp)||0)/45)),1,10);
export const xpMozer=points=>Math.round(8+clamp(points,0,100)*.4);
export function coverage(pedido,postos){
 const info={};let valid=true;const required=pedido.gigante?10:6;
 for(const p of postos){
 if(!p||!INGREDIENTS.includes(p.item)||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.hypot(p.x-150,p.y-103)>52.001){valid=false;continue;}
 const g=info[p.item]||={points:[],sectors:new Set()};
 if(g.points.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<7.99)){valid=false;continue;}
 g.points.push(p);g.sectors.add((Math.floor((Math.atan2(p.y-103,p.x-150)+Math.PI)/(Math.PI*2)*8)+8)%8);
 }
 const extras=Object.keys(info).filter(k=>!pedido.itens.includes(k)),missing=pedido.itens.filter(k=>!info[k]?.points.length);
 const value=pedido.itens.reduce((sum,k)=>{const g=info[k];return sum+(g?Math.min(1,g.points.length/required,g.sectors.size/Math.min(required,8)):0);},0)/pedido.itens.length;
 return {valid,extras,missing,value};
}
export function scoreMozer({pedido,postos,massa,molho,forno,cortes,corteAlvo=8,embalado,tempo,delivery=false,batidas=0}){
 const t=coverage(pedido,postos),certo=!t.extras.length&&!t.missing.length&&t.valid;
 const detail={receita:certo?25:Math.max(0,Math.round(25*(1-t.missing.length/pedido.itens.length)-10*t.extras.length)),cobertura:Math.round(20*t.value),massa:Math.round(10*clamp(massa/12,0,1)),molho:Math.round(10*clamp(molho/12,0,1)),forno:Math.round(15*clamp(1-Math.max(0,Math.abs(forno-.6)-.04)*2.8,0,1)),corte:Math.round(10*clamp(cortes/corteAlvo,0,1)),embalagem:embalado?5:0,satisfacao:Math.round(5*clamp(1-Math.max(0,tempo-90)/120,0,1))};
 let pontos=clamp(Object.values(detail).reduce((a,b)=>a+b,0),0,100);if(!certo)pontos=Math.min(59,pontos);
 return {pontos,estrelas:pontos>=95?5:pontos>=80?4:pontos>=60?3:pontos>=40?2:1,certo,detail,entrega:delivery?clamp(100-batidas*15,0,100):null,coverage:Math.round(t.value*100)};
}
