// Visual do jogador: pele, cabelo (cor e estilo), camisa, short, chapéu e óculos. Fica salvo no aparelho.
import { mini } from './gente.js';

export const OPCOES = {
  skin: ['#F5D0B5', '#E8B48F', '#C98E66', '#A56B45', '#7A4A2E', '#4E2F1E'],
  hair: ['#1B1B1B', '#3B2A1E', '#6B4423', '#B5651D', '#E8C35A', '#F2F2F2', '#E63946', '#2E86C1', '#8E6CCF'],
  hs: [['curto', 'Curto'], ['longo', 'Longo'], ['coque', 'Coque'], ['moicano', 'Moicano'], ['careca', 'Careca']],
  shirt: ['#FF3C38', '#FF8C42', '#FFD166', '#27AE60', '#2EC4B6', '#2E86C1', '#8E6CCF', '#F7B2AD', '#FFFFFF', '#1B1B1B'],
  stripes: [[false, 'Lisa'], [true, 'Listrada']],
  pants: ['#2C3E50', '#1A5276', '#5D4037', '#27AE60', '#FF8C42', '#F2F2F2', '#E63946', '#8E6CCF'],
  hatT: [['nenhum', 'Nada'], ['bone', 'Boné'], ['palha', 'Chapéu de palha'], ['tiara', 'Tiara']],
  hatColor: ['#FFD166', '#FF3C38', '#FFFFFF', '#1B1B1B', '#2E86C1', '#27AE60', '#E8C9A0'],
  glasses: [[false, 'Sem óculos'], [true, 'Óculos escuros']],
};
const NOMES = { skin: 'Pele', hair: 'Cor do cabelo', hs: 'Cabelo', shirt: 'Camisa', stripes: 'Estampa', pants: 'Short/calça', hatT: 'Na cabeça', hatColor: 'Cor do chapéu', glasses: 'Óculos' };

export const lookPadrao = () => ({ skin: '#C98E66', hair: '#1B1B1B', hs: 'curto', shirt: '#2EC4B6', stripes: false, pants: '#2C3E50', hatT: 'nenhum', hatColor: '#FFD166', glasses: false, ph: 0 });

// desenha o jogador (bonequinho 5x8 + extras do visual)
export function desenharVisual(P, x, y, o, t, walk) {
  const temChapeu = o.hatT && o.hatT !== 'nenhum';
  const base = { ...o, hat: o.hatT === 'bone' || o.hatT === 'palha' ? o.hatColor : o.hat && !o.hatT ? o.hat : null, hair: o.hs === 'careca' ? o.skin : o.hair };
  mini(P, x, y, base, t, walk);
  if (o.hs === 'longo' && o.hatT !== 'palha') { P(x, y, 1, 3, o.hair); P(x + 4, y, 1, 3, o.hair); }
  if (o.hs === 'coque' && !temChapeu) P(x + 2, y - 2, 2, 1, o.hair);
  if (o.hs === 'moicano' && !temChapeu) P(x + 2, y - 2, 1, 1, o.hair);
  if (o.hatT === 'bone') P(x + 4, y, 2, 1, o.hatColor);
  if (o.hatT === 'palha') { P(x - 1, y - 1, 7, 1, o.hatColor); P(x + 1, y - 2, 3, 1, o.hatColor); P(x + 1, y - 1, 3, 1, '#8A5A35'); }
  if (o.hatT === 'tiara') P(x + 1, y - 1, 3, 1, o.hatColor);
  if (o.glasses) P(x + 1, y + 1, 3, 1, '#111111');
}

export function previewVisual(canvas, o, t = 0) {
  const s = Math.floor(canvas.width / 9), c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false; c.clearRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#8ECAE6'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#F4E3B5'; c.fillRect(0, s * 9, canvas.width, canvas.height);
  const P = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x * s), Math.round(y * s), w * s, h * s); };
  desenharVisual(P, 2, 2.5, o, t, false);
}

// abre o editor dentro de um elemento; chama onChange a cada mudança
export function montarEditor(el, look, onChange) {
  const o = { ...lookPadrao(), ...look };
  const swatch = (k, v) => `<button class="sw ${o[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}" style="background:${v}" aria-label="${NOMES[k]}"></button>`;
  const chip = (k, [v, nome]) => `<button class="tag ${o[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}">${nome}</button>`;
  const html = () => `<div class="avedit"><canvas id="avPrev" width="180" height="198"></canvas>
    <div class="avopts">${Object.keys(OPCOES).map(k => `<div class="avrow"><small>${NOMES[k]}</small><div>${
      OPCOES[k].map(v => Array.isArray(v) ? chip(k, v) : swatch(k, v)).join('')}</div></div>`).join('')}</div></div>`;
  const render = () => {
    el.innerHTML = html();
    previewVisual(el.querySelector('#avPrev'), o);
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k; let v = b.dataset.v; if (v === 'true') v = true; if (v === 'false') v = false;
      o[k] = v; onChange({ ...o }); render();
    });
  };
  render();
  return () => ({ ...o });
}
