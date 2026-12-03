// Evento da hora: a cada 15 minutos a cidade inteira ganha um bônus 2x numa atividade.
// É o mesmo pra todo mundo (vem do relógio), então quem está online se encontra no mesmo lugar.
export const SLOT = 15 * 60e3;
export const EVENTOS = [
  { id: 'cardume', e: '🐟', nome: 'Cardume na praia', desc: 'Pescaria rende XP em dobro', tipo: 'pesca', verbo: 'Pescar' },
  { id: 'torneio', e: '🏓', nome: 'Torneio de frescobol', desc: 'Frescobol vale XP e moedas em dobro', tipo: 'fresco', verbo: 'Jogar' },
  { id: 'operacao', e: '🚨', nome: 'Operação Verão', desc: 'Ocorrências da polícia valem o dobro', tipo: 'policia', verbo: 'Ir ao QG' },
  { id: 'swell', e: '🏄', nome: 'Swell na Guaibura', desc: 'Surf vale XP e moedas em dobro', tipo: 'surf', verbo: 'Surfar' },
  { id: 'horaextra', e: '💼', nome: 'Hora extra na cidade', desc: 'Turnos de trabalho pagam em dobro', tipo: 'trabalho', verbo: 'Trabalhar' },
  { id: 'revoada', e: '🦀', nome: 'Revoada de caranguejos', desc: 'Caça aos caranguejos em dobro', tipo: 'carang', verbo: 'Caçar' },
];
export function eventoAgora(agora = Date.now()) {
  const slot = Math.floor(agora / SLOT), ev = EVENTOS[slot % EVENTOS.length];
  return { ...ev, slot, ate: (slot + 1) * SLOT, resta: (slot + 1) * SLOT - agora };
}
export const proximoEvento = (agora = Date.now()) => eventoAgora(agora + SLOT);
export const multEvento = tipo => (eventoAgora().tipo === tipo ? 2 : 1);
