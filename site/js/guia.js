export function metas(c,p,n,m,home){return Object.entries(c).filter(([id,x])=>x.base===null?!p.veiculos.includes(id):home&&p.casa===x.base).map(([id,x])=>({id,...x,falta:Math.max(0,x.preco-m),nivelFalta:Math.max(0,x.nivel-n)})).sort((a,b)=>Number(a.nivelFalta>0)-Number(b.nivelFalta>0)||a.preco-b.preco);}
export function recomendar(c){if(c.manual)return 'manual';if(c.historia)return 'historia';if(c.diaria)return 'diaria';if(c.pronta)return 'comprar';if(!c.profissao)return 'profissao';if(!c.turnos)return 'trabalho';if(c.pendente)return 'pendente';if(c.turnos<4&&c.meta)return 'trabalho';if(c.meta&&c.venda)return 'mercado';if(c.meta)return 'ganhar';return 'explorar';}

export function etapaInicial(s,f){if(s.skip)return 'livre';if(!s.moveu)return 'movimento';if(f.temCasa&&!s.casa)return 'casa';if(!f.profissao)return 'profissao';if(!s.turno&&!f.trabalhou)return 'turno';if(!s.meta)return 'meta';return 'livre';}
export function pontoValido(p){return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);}
export function podeInteragir(p,atual,modo,limite=12){return pontoValido(p)&&pontoValido(atual)&&modo==='pe'&&Math.hypot(p.x-atual.x,p.y-atual.y)<limite;}
