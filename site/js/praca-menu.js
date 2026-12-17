// Os cinco botões da praça: Mapa, Amigos, Roupas, Casa e Novidades. Tudo abre por cima, sem carregar a cidade.
import * as rede from './online.js';
import { montarEditor, previewVisual } from './avatar.js';
import { visualDoMorador, codigoVisual } from './boneco.js';
import { SITE, PROF } from './config.js';
import { NOVIDADES } from './novidades.js';
import { esc } from './util.js';

const IG = `https://www.instagram.com/${SITE.instagram}/`;
export const LUGARES = [
  ['praca', '🎉', 'Praça', 'Você está aqui'], ['pizzaria', '🍕', 'Pizzaria Pixel', 'Faça pizza, ganhe moedas'],
  ['praia', '🏖️', 'Praia do Morro', 'Frescobol, surfe e pesca'], ['petshop', '🐶', 'Pet shop', 'Adote um caramelo'],
  ['casa', '🏠', 'Minha casa', 'Seu canto na cidade'], ['cidade', '🚗', 'Passeio pela cidade', 'Carros, polícia e profissões'],
];

// ctx: { eu, ls, prog, som, marcar, festa(), quando(), tombos(), ponto(aceso), vestir(look), ir(destino, texto), pizza() }
export function menuPraca(ctx) {
  const { ls, marcar, eu } = ctx; let aba = null, timer = null, volta = null;
  const el = document.createElement('section'); el.id = 'pcFolha'; el.hidden = true;
  for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'pfT']]) el.setAttribute(k, v);
  el.innerHTML = '<div class="pfCaixa"><header><h2 id="pfT"></h2><button id="pfX" aria-label="Fechar">✕</button></header><div id="pfB"></div></div>'; document.body.append(el);
  const $ = s => el.querySelector(s), corpo = $('#pfB');
  const fechar = () => { if (el.hidden) return; el.hidden = true; aba = null; clearInterval(timer); corpo.replaceChildren(); volta?.focus?.({ preventScroll: true }); };
  $('#pfX').onclick = fechar; el.onclick = e => { if (e.target === el) fechar(); };
  function mostra(t, html) { $('#pfT').textContent = t; corpo.innerHTML = html; corpo.scrollTop = 0; if (el.hidden) { volta = document.activeElement; el.hidden = false; $('#pfX').focus({ preventScroll: true }); } }
  const cartao = m => {
    const pr = PROF[m.p];
    return `<div class="pfCartao morador"><canvas id="pfRetrato" width="132" height="192" aria-hidden="true"></canvas><div><h3>${esc(m.n || '@' + m.u)}</h3><p>${pr?.emoji || '💼'} ${esc(m.pt || pr?.nome || 'Morador')}</p>${m.bt ? `<p>📍 ${esc(m.bt)}</p>` : ''}${Number(m.o) ? `<p>🏅 Morador nº ${Number(m.o)}</p>` : ''}</div></div>`;
  };
  const favoritos = () => { const v = ls.get('gp_favoritos', []); return Array.isArray(v) ? v.filter(u => typeof u === 'string') : []; };

  const T = {
    mapa() {
      mostra('Mapa', `<div class="pfLugares">${LUGARES.map(([id, e, n, d]) => `<button data-ir="${id}"${id === 'praca' ? ' aria-current="true"' : ''}><span>${e}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>`);
      corpo.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => {
        const id = b.dataset.ir; if (id === 'casa') return abrir('casa'); fechar(); if (id === 'pizzaria') return ctx.pizza();
        if (id !== 'praca') ctx.ir(id, { praia: 'Indo pra praia…', petshop: 'Indo ao pet shop…' }[id]);
      });
    },
    amigos() {
      const linha = (n, on, pode, f) => `<li><i class="${on ? 'on' : ''}"></i><span>${esc(n)}</span>${pode ? `<button data-fav="${esc(n)}" aria-label="${f.includes(n) ? 'Tirar dos amigos' : 'Guardar nos amigos'}">${f.includes(n) ? '★' : '☆'}</button>` : ''}</li>`;
      const pinta = () => {
        const aqui = rede.pracaPeers(), nomes = new Set(aqui.map(q => q.nome)), f = favoritos(), fora = f.filter(n => !nomes.has(n)), box = $('#pfAmigos'); if (!box) return;
        const html = `<h3>Na praça agora</h3><ul class="pfGente">${aqui.length ? aqui.map(q => linha(q.nome || 'Visitante', true, /^@/.test(q.nome || ''), f)).join('') : '<li>Ninguém ainda. Chame alguém!</li>'}</ul>${fora.length ? `<h3>Meus amigos</h3><ul class="pfGente">${fora.map(n => linha(n, false, true, f)).join('')}</ul>` : ''}`;
        if (box.dataset.h === html) return; box.dataset.h = html; box.innerHTML = html;
        box.querySelectorAll('[data-fav]').forEach(b => b.onclick = () => { const s = new Set(favoritos()), n = b.dataset.fav; if (s.has(n)) s.delete(n); else if (s.size < 80) s.add(n); ls.set('gp_favoritos', [...s]); pinta(); });
      };
      mostra('Amigos', '<button class="btn primary wide" id="pfConvite">📲 Chamar alguém pra praça</button><div id="pfAmigos"></div>'); pinta(); timer = setInterval(pinta, 2000);
      $('#pfConvite').onclick = async () => {
        marcar('convite'); const text = 'Tô na praça do Guarapari Pixel. Vem me ajudar a tombar o trio!', url = location.origin + location.pathname + '?praca';
        if (navigator.share) { try { await navigator.share({ text, url }); } catch {} return; }
        try { await navigator.clipboard.writeText(`${text} ${url}`); $('#pfConvite').textContent = '✅ Link copiado. É só colar!'; } catch { prompt('Copie o link:', url); }
      };
    },
    roupas() {
      marcar('roupas'); const { prog } = ctx, uniforme = eu.m ? visualDoMorador({ ...eu.m, v: null }).fantasia : null, meu = (k, v) => k === 'fantasia' && v === uniforme;
      const saldo = () => `🪙 ${prog.moedas.toLocaleString('pt-BR')}`, festas = ls.get('gp_festas', []);
      mostra('Roupas', `<p class="pfSaldo"><b id="pfMoedas">${saldo()}</b><span>Toque para provar. Só paga se comprar.</span></p>${festas.length ? '<button class="btn wide" id="pfChapeu"></button>' : ''}<div id="pcEd"></div>${eu.u ? `<details class="pfCod"><summary>Mostrar esse visual no mapa da cidade</summary><p>Comente este código em um post da @${SITE.instagram}:</p><code id="pfCodigo"></code></details>` : ''}`);
      const cod = l => { const c = $('#pfCodigo'); if (c) c.textContent = 'VISUAL ' + codigoVisual(l); }, chapeu = () => { const b = $('#pfChapeu'); if (b) b.textContent = eu.look.festa ? 'Guardar o chapéu da festa' : '🎉 Usar o chapéu da festa'; };
      montarEditor($('#pcEd'), eu.look, l => { const n = { ...l }; if (eu.look.festa) n.festa = eu.look.festa; else delete n.festa; ctx.vestir(n); cod(l); }, {
        saldo: () => prog.moedas, nivel: () => prog.nivel, nivelMin: (k, v) => (meu(k, v) ? 0 : prog.nivelMin(k, v)), preco: (k, v) => (meu(k, v) ? 0 : prog.preco(k, v)),
        comprar: (k, v) => { const ok = prog.comprar(k, v); if (ok) { ctx.som.premio(); $('#pfMoedas').textContent = saldo(); } return ok; },
      });
      cod(eu.look); chapeu(); $('#pfChapeu')?.addEventListener('click', () => { const l = { ...eu.look }; if (l.festa) delete l.festa; else l.festa = festas.at(-1); ctx.vestir(l); chapeu(); });
    },
    casa() {
      marcar('casa'); const m = eu.m;
      if (!eu.u) return mostra('Minha casa', `<div class="pfCartao"><h3>Ganhe uma casa com seu nome</h3><p>Comente <b>NOME + PROFISSÃO</b> no último vídeo da @${SITE.instagram}. Em poucos minutos a cidade monta sua casa e seu boneco. É grátis.</p></div><a class="btn primary wide" href="${IG}" target="_blank" rel="noopener">Abrir o Instagram</a><p class="pfNota">Já comentou? Abra o jogo de novo e toque em “entrar com meu @”.</p>`);
      if (!m) return mostra('Minha casa', '<p>Sua casa ainda está carregando. Tente de novo em instantes.</p>');
      mostra('Minha casa', cartao(m) + '<button class="btn primary wide" id="pfCasa">🏠 Entrar em casa</button><p class="pfNota">A casa fica no mapa da cidade, que leva alguns segundos para montar.</p>'); previewVisual($('#pfRetrato'), eu.look);
      $('#pfCasa').onclick = () => { fechar(); ctx.ir('casa', 'Abrindo sua casa…'); };
    },
    novidades() {
      const n = ctx.tombos(); ls.set('gp_novidades', NOVIDADES[0].id); ctx.ponto(false);
      mostra('Novidades', `<article class="pfNova festa"><h3>🎉 ${esc(ctx.quando())}</h3><p>Toda sexta, das 20h às 22h. Fique 3 minutos e ganhe um chapéu que só quem veio tem.</p></article>${n > 1 ? `<article class="pfNova"><h3>🚚 O trio já tombou ${n} vezes</h3><p>Suba, vá para uma ponta e chame o povo.</p></article>` : ''}${NOVIDADES.map(v => `<article class="pfNova"><h3>${v.e} ${esc(v.t)}</h3><p>${esc(v.d)}</p>${v.ig ? `<a class="btn wide" href="${IG}" target="_blank" rel="noopener">Abrir o Instagram</a>` : ''}</article>`).join('')}`);
    },
    bemvindo() { mostra('Você mora aqui!', cartao(eu.m) + '<button class="btn primary wide" id="pfBora">🎮 Brincar na praça</button>'); previewVisual($('#pfRetrato'), eu.look); $('#pfBora').onclick = fechar; },
  };
  function abrir(t) { clearInterval(timer); if (aba === t) return fechar(); aba = t; T[t](); }
  return { abrir, fechar, aberta: () => !el.hidden, temNova: () => ls.get('gp_novidades', null) !== NOVIDADES[0].id, remover: () => { clearInterval(timer); el.remove(); } };
}
