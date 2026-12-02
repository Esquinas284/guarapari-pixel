// Editor de visual do jogador. Salva no aparelho e gera o código público (comentado no Instagram).
import { OPC, NOME_OPC, lookPadrao, desenharBoneco, retrato, codigoVisual } from './boneco.js';

export { lookPadrao };
// compatibilidade com o formato antigo salvo no aparelho
export function normalizarLook(o) {
  if (!o) return null;
  const n = { ...lookPadrao(), ...o };
  if (o.glasses === true && !o.oculos) n.oculos = 'escuros';
  if (o.stripes === true && !o.estampa) n.estampa = 'listrada';
  for (const k of Object.keys(OPC)) if (!OPC[k].includes(n[k])) n[k] = lookPadrao()[k];
  return n;
}
export const desenharVisual = (P, x, y, o, t, walk) => desenharBoneco(P, x + 2, y + 8, o, t, { walk }); // assinatura antiga (canto do boneco antigo)

const GRUPOS = [
  ['Corpo', ['skin', 'hs', 'hair', 'barba', 'rosto']],
  ['Roupa', ['fantasia', 'shirt', 'estampa', 'pants', 'calcado', 'shoes']],
  ['Acessórios', ['hatT', 'hatColor', 'oculos', 'acc', 'segura']],
];
const ROTULO = { skin: 'Pele', hair: 'Cor do cabelo', hs: 'Cabelo', barba: 'Rosto', shirt: 'Camisa', estampa: 'Estampa', pants: 'Short/calça', shoes: 'Tênis',
  hatT: 'Na cabeça', hatColor: 'Cor do chapéu/flor', oculos: 'Óculos', acc: 'Acessório', fantasia: 'Fantasia ou uniforme', rosto: 'Rosto', calcado: 'Nos pés', segura: 'Na mão' };

export function previewVisual(canvas, o) {
  const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, canvas.width, canvas.height);
  retrato(c, 0, 0, Math.floor(canvas.width / 11), o);
}

export function montarEditor(el, look, onChange, loja = null) {
  const o = normalizarLook(look) || lookPadrao();
  let aba = 0;
  const item = (k, v) => {
    const on = o[k] === v ? 'on' : '', preco = loja ? loja.preco(k, v) : 0, lock = preco ? ' lock' : '';
    const etiqueta = preco ? `<i>🔒${preco}</i>` : '';
    return v.startsWith('#') ? `<button class="sw ${on}${lock}" data-k="${k}" data-v="${v}" style="background:${v}" aria-label="${ROTULO[k]}">${etiqueta}</button>`
      : `<button class="tag ${on}${lock}" data-k="${k}" data-v="${v}">${NOME_OPC[k]?.[v] || v}${preco ? ' 🔒' + preco : ''}</button>`;
  };
  const render = () => {
    el.innerHTML = `<div class="avedit"><div class="avside"><canvas id="avPrev" width="132" height="192"></canvas>
        <button class="tag" id="avSorte">🎲 Sortear</button></div>
      <div class="avopts"><div class="avtabs">${GRUPOS.map(([n], i) => `<button class="tag ${i === aba ? 'on' : ''}" data-aba="${i}">${n}</button>`).join('')}</div>
      ${GRUPOS[aba][1].map(k => `<div class="avrow"><small>${ROTULO[k]}</small><div>${OPC[k].map(v => item(k, v)).join('')}</div></div>`).join('')}</div></div>`;
    previewVisual(el.querySelector('#avPrev'), o);
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k, v = b.dataset.v;
      if (loja && loja.preco(k, v) && !loja.comprar(k, v)) return;
      o[k] = v; onChange({ ...o }); render();
    });
    el.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { aba = +b.dataset.aba; render(); });
    el.querySelector('#avSorte').onclick = () => {
      for (const k of Object.keys(OPC)) { const livres = OPC[k].filter(v => !loja || !loja.preco(k, v)); o[k] = livres[Math.floor(Math.random() * livres.length)]; }
      if (Math.random() < 0.7) o.fantasia = 'nenhuma';
      onChange({ ...o }); render();
    };
  };
  render();
  return { get: () => ({ ...o }), codigo: () => codigoVisual(o) };
}
