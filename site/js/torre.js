// Tabuleiro de horários fictício. Um voo por janela e uma janela livre depois de cada pouso.
const SCHEDULES = [
  [['CS 108',1,2,2],['CS 317',0,1,3],['CS 226',1,5,5],['CS 441',0,4,6]],
  [['CS 104',0,4,6],['CS 203',1,1,2],['CS 312',0,2,4],['CS 412',1,6,6]],
  [['CS 119',1,4,5],['CS 217',0,2,3],['CS 321',1,1,2],['CS 431',0,6,6]]
];
export const TOWER_SLOTS=6;
export const towerSchedule = seed => SCHEDULES[(seed%SCHEDULES.length+SCHEDULES.length)%SCHEDULES.length]
  .map(([code,arrival,first,last])=>({code,arrival:!!arrival,first,last}));
export function towerPlace(flights, slots, flight, time) {
  const item=flights[flight];
  if(!item||!Number.isInteger(time)||time<1||time>TOWER_SLOTS)return {error:'Selecione um voo e depois uma janela.'};
  if(time<item.first||time>item.last)return {error:'Esse voo precisa de uma janela entre '+item.first+' e '+item.last+'.'};
  if(slots[time-1]!=null&&slots[time-1]!==flight)return {error:'Essa janela já está reservada.'};
  const next=slots.map(value=>value===flight?null:value);
  if(time>1&&flights[next[time-2]]?.arrival)return {error:'O pouso anterior precisa de uma janela livre.'};
  if(item.arrival&&time<TOWER_SLOTS&&next[time]!=null)return {error:'Deixe a próxima janela livre para desocupar a pista.'};
  next[time-1]=flight;
  return {slots:next};
}
