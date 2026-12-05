// Catálogo de atividades e programação permanente da orla.
const clean = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export function matchesActivity(terms, query) {
 const haystack = clean(terms);
 return clean(query).split(/\s+/).every(word => haystack.includes(word));
}

export const FESTIVAL = Object.freeze([
 { id: 'mercado', icon: '🐟', name: 'Banca da orla', place: 'mercado', event: 'vender', goal: 1, hint: 'Venda um produto no Mercado do Peixe. Pesque na praia para abastecer a banca.' },
 { id: 'cozinha', icon: '🍲', name: 'Sabores de Meaípe', place: 'cozinha', event: 'cozinhar', goal: 1, hint: 'Prepare uma receita na Panela de Meaípe.' },
 { id: 'entrega', icon: '📦', name: 'Caravana da feira', place: 'quadro', event: 'festival:entrega', goal: 3, hint: 'Recolha três encomendas no Quadro de Pedidos e entregue na feira da praça, uma por vez.' },
 { id: 'palco', icon: '🎧', name: 'Palco da orla', place: 'palco', event: 'festival:dj', goal: 1, hint: 'Toque um set no palco. Acerte notas para concluir a apresentação.' },
 { id: 'esporte', icon: '🏓', name: 'Rally da praia', place: 'fresco', event: 'festival:fresco', goal: 1, hint: 'Faça três rebatidas numa partida de frescobol.' }
]);

export function festivalState(value) {
 const active = FESTIVAL.find(stage => stage.id === value?.active);
 const done = [...new Set((Array.isArray(value?.done) ? value.done : []).filter(id => FESTIVAL.some(stage => stage.id === id)))];
 return { active: active && !done.includes(active.id) ? active.id : null, count: active ? Math.max(0, Math.min(active.goal, Math.floor(Number(value.count) || 0))) : 0, done, carrying: active?.id === 'entrega' && value.carrying === true };
}

export function festivalAdvance(value, event) {
 const state = festivalState(value), task = FESTIVAL.find(item => item.id === state.active);
 if (!task || task.event !== event || task.id==='entrega' && !state.carrying) return null;
 const count = Math.min(state.count + 1, task.goal);
 const complete = count === task.goal;
 return { state: { ...state, count, active: complete ? null : state.active, carrying: false, done: complete ? [...state.done, task.id] : state.done }, complete, task };
}

export function joystickVector(dx, dy, radius, deadZone = .12) {
 const length = Math.hypot(dx,dy);
 if (!length || radius <= 0) return { x: 0, y: 0, px: 0, py: 0 };
 const travel = Math.min(1, length / radius), strength = Math.max(0, (travel - deadZone) / (1 - deadZone));
 return { x: dx / length * strength, y: dy / length * strength, px: dx / length * travel * radius, py: dy / length * travel * radius };
}

export const SPECIALTIES = Object.freeze({
 medico:['Recepção do posto','Organização de fichas'], policial:['Patrulha da orla','Apoio comunitário'],
 salvavidas:['Vigia da praia','Organização do posto'], professor:['Oficina de lógica','Apoio à turma'],
 cozinheiro:['Comandas da panela','Organização da cozinha'], bombeiro:['Coordenação da equipe','Apoio no quartel'],
 pedreiro:['Montagem da obra','Planejamento de materiais'], vendedor:['Caixa da feira','Organização de encomendas'],
 dj:['Palco principal','Produção de eventos'], pescador:['Pesca de píer','Mercado de pescado'],
 surfista:['Baterias de surf','Escolinha da Guaibura'], mecanico:['Bancada de ajustes','Recepção da oficina'],
 bartender:['Sucos da orla','Organização do balcão'], entregador:['Rotas da cidade','Central de encomendas']
});

export function specialtyBonus(focus, mode, stars) {
 if (stars < 1) return 0;
 if (focus === 'pratica' && ['classico','entregas','comandas','brigada'].includes(mode)) return 4;
 if (focus === 'apoio' && ['casos','ordens'].includes(mode)) return 4;
 return 0;
}

export function selectReplacement(missions, daily, id, seed, eligible) {
 if (daily.changed || daily.feitas.includes(id) || daily.prog[id] > 0 || !daily.ids.includes(id)) return null;
 const types = new Set(missions.filter(m => daily.ids.includes(m.id)).map(m => m.ev.split(':')[0]));
 const options = missions.filter(m => !types.has(m.ev.split(':')[0]) && eligible(m));
 if (!options.length) return null;
 return options[Math.abs(seed) % options.length];
}
