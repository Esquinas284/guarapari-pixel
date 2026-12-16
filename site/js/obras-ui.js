// Telas das obras do prefeito Paulo: lista de promessas, pet shop, embarque nos trilhos e recepção do Radium.
import { ACESSORIOS } from './petshop.js';
import { sortearHospedes } from './radium.js';
import { natalAberto } from './natal.js';
import { retratoDog } from './cachorro.js';

const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const ler = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço */ } };
export const OBRAS = [
  ['natal', '🎄', 'Cidade natalina', 'Luzes na orla e nas casas, árvores nos bairros e 10 presentes escondidos. Até 06/01.', 'vila-natal'],
  ['pet', '🐶', 'Pet Shop Caramelo', 'Os caramelos saíram da rua e esperam um dono no quintal da loja.', 'petshop'],
  ['vlt', '🚊', 'VLT das Praias', 'De Setiba a Meaípe pela orla, com 8 estações e túnel no Morro da Pescaria.', 'vlt-praia-do-morro'],
  ['trem', '🚂', 'Trenzinho Turístico', 'Da entrada da cidade até a Igreja de 1677 e o Radium, com guia contando histórias.', 'trem-entrada'],
  ['radium', '🏨', 'Radium Hotel reformado', 'Fachada nova, letreiro aceso e a recepção esperando um bom concierge.', 'radium']];

export function telasObras({ $, body, openSheet, closeSheet, toast, esc, prog, getJogo, irAte, interagir, banner, panorama }) {
  const J = () => getJogo();
  const ligar = (sel, f) => body.querySelectorAll(sel).forEach(b => (b.onclick = () => f(b)));
  function obras() {
    openSheet(`<h2>🏛️ Obras do prefeito</h2><p>O prefeito <b>Paulo</b> quer Guarapari Pixel como uma grande cidade turística. Estas são as obras que ele pediu:</p>
      ${OBRAS.filter(o => o[0] !== 'natal' || natalAberto()).map(([id, e, n, d, p]) => `<button class="row obra" data-ir="${p}"><span class="obraE">${e}</span><span><b>${esc(n)}</b> <em>✅ entregue</em><br><small>${esc(d)}</small></span></button>`).join('')}
      <p class="hint">Toque em uma obra para traçar a rota até lá.</p>`, 'obras');
    ligar('[data-ir]', b => irAte(b.dataset.ir));
  }

  // ---------- pet shop ----------
  // retratos vivos: piscam, respiram e abanam o rabo enquanto a tela está aberta
  let vivo = null;
  function retratos(pet) {
    clearInterval(vivo); const lista = [...body.querySelectorAll('canvas[data-cor]')];
    const pinta = () => { if (!lista[0]?.isConnected) return clearInterval(vivo); const t = performance.now() / 1000, meu = pet && J().jeitoPet(t, true);
      for (const c of lista) retratoDog(c, c.dataset.cor, t, c.id === 'petFoto' ? { ...meu, pose: 'senta', feliz: Date.now() < festa } : { id: Number(c.dataset.id), pose: Number(c.dataset.id) % 2 ? 'senta' : 'pe', rua: true }); };
    pinta(); vivo = setInterval(pinta, 130);
  }
  let festa = 0;
  function petshop() {
    const jogo = J(), pet = jogo.pet, dogs = jogo.pt.dogs, cuidou = ler('gp_petcuidado', '') === hoje();
    openSheet(`<h2>🐶 Pet Shop Caramelo</h2>
      ${pet ? `<div class="petMeu"><canvas id="petFoto" width="126" height="102" data-cor="${esc(pet.cor)}"></canvas><div><b>${esc(pet.nome)}</b><small>Seu caramelo vai com você pra todo lado.</small>
        <label>Nome <input id="petNome" maxlength="14" autocomplete="off" value="${esc(pet.nome)}" aria-label="Nome do pet"></label></div></div>
        <button class="btn primary wide" id="petBanho" ${cuidou ? 'disabled' : ''}>${cuidou ? '🛁 Banho tomado. Volte amanhã!' : '🛁 Dar banho e ração · grátis'}</button>
        <h3>Acessórios</h3><div class="petItens">${Object.entries(ACESSORIOS).filter(([, a]) => !a.natal || natalAberto()).map(([id, a]) => { const tem = !a.preco || (pet.tem || []).includes(id), uso = (pet.acessorio || 'nada') === id;
          return `<button class="btn ${uso ? 'primary' : ''}" data-ac="${id}">${a.e} ${esc(a.n)}<small>${uso ? 'Usando' : tem ? 'Usar' : a.preco + ' 🪙'}</small></button>`; }).join('')}</div>`
      : '<p>Eles viviam soltos na orla, pegando chuva. Agora têm quintal, ração e casinha. Só falta você!</p>'}
      <h3>${pet ? 'Esperando um dono' : 'Escolha o seu caramelo'}</h3><div class="petLista">${dogs.filter(d => d.id !== pet?.id).map(d => `<button class="btn" data-dog="${d.id}"><canvas width="126" height="102" data-id="${d.id}" data-cor="${esc(d.cor)}"></canvas><b>${esc(d.nome)}</b><small>${pet ? 'Trocar' : 'Adotar'}</small></button>`).join('')}</div>`, 'petshop');
    retratos(pet);
    if (pet) {
      $('#petNome').onchange = e => { const n = e.target.value.replace(/[<>&"]/g, '').trim().slice(0, 14); if (!n) { e.target.value = pet.nome; return; } pet.nome = n; jogo.salvarPet(); toast(`🐶 Agora ele se chama ${n}!`); };
      $('#petBanho').onclick = () => { if (ler('gp_petcuidado', '') === hoje()) return; gravar('gp_petcuidado', hoje()); prog.ganhar(20, 10, '🛁 Cuidou do pet'); jogo.som('missao'); festa = Date.now() + 4000; toast(`🛁 ${pet.nome} está cheiroso e de barriga cheia!`); petshop(); };
      ligar('[data-ac]', b => { const id = b.dataset.ac, a = ACESSORIOS[id]; if (a.preco && !(pet.tem || []).includes(id)) { if (prog.moedas < a.preco) return toast('Faltam moedas 🪙'); prog.moedas -= a.preco; prog.salvar(); pet.tem = [...(pet.tem || []), id]; jogo.som('concha'); }
        pet.acessorio = id; festa = Date.now() + 2500; jogo.salvarPet(); jogo.ui.hud(); petshop(); });
    }
    let confirma = null;
    ligar('[data-dog]', b => { const d = dogs.find(x => x.id === Number(b.dataset.dog)); if (!d) return;
      if (pet && confirma !== d.id) { confirma = d.id; b.querySelector('small').textContent = 'Toque de novo'; return toast(`${pet.nome} volta para o quintal e o ${d.nome} vai com você. Toque de novo para confirmar.`); }
      jogo.adotar(d); closeSheet(); });
  }

  // ---------- VLT e trenzinho ----------
  function trilho(id, aqui) {
    const linha = J().trilhos()[id], vlt = id === 'vlt';
    openSheet(`<h2>${linha.emoji} ${esc(linha.nome)}</h2><p>${vlt ? 'De frente para o mar, de Setiba a Meaípe.' : 'Um passeio sem pressa, com as histórias da cidade pelo caminho.'}</p>
      <p class="hint">Você está em <b>${esc(aqui.nome)}</b>. Passagem grátis, presente da prefeitura.</p>
      <div class="trilhoLista ${id}">${linha.paradas.map(p => `<button class="row" data-para="${p.id}" ${p.id === aqui.id ? 'disabled' : ''}><i></i><span><b>${esc(p.nome)}</b>${p.id === aqui.id ? '<small> · você está aqui</small>' : ''}</span></button>`).join('')}</div>`, 'trilho');
    ligar('[data-para]', b => { closeSheet(); if (!J().embarcar(id, aqui.id, b.dataset.para)) toast('Aproxime-se da plataforma, a pé, para embarcar.'); });
  }
  let ultimo = '';
  function passeio(v) {
    let el = $('#passeioHud');
    if (!v) { el?.remove(); ultimo = ''; document.body.classList.remove('passeando'); return; }
    const chave = v.linha.id + v.fase + v.fala + Math.round(v.k * 40); if (chave === ultimo) return; ultimo = chave;
    if (!el) { el = document.createElement('div'); el.id = 'passeioHud'; el.setAttribute('role', 'status'); document.body.append(el); document.body.classList.add('passeando'); }
    el.innerHTML = `<b>${v.linha.emoji} ${esc(v.fase === 'viagem' ? 'Próxima parada: ' + v.destino.nome : 'Chegando na plataforma…')}</b><div class="bar"><i style="width:${Math.round(v.k * 100)}%"></i></div>${v.fala ? `<p>${esc(v.fala)}</p>` : ''}`;
  }

  // ---------- Radium ----------
  function radium() {
    const d = ler('gp_radium', {}), feito = d.dia === hoje();
    openSheet(`<h2>🏨 Radium Hotel</h2><p>O hotel-cassino de 1953 ganhou fachada nova. O saguão está cheio de turistas: ajude cada um a encontrar o passeio certo!</p>
      <button class="btn primary wide" id="radJogar">🛎️ Atender na recepção${feito ? '' : ' · até 60 XP e 60 🪙'}</button><p class="hint">Recorde: ${d.recorde || 0}/6 hóspedes felizes.${feito ? ' O prêmio de hoje já foi. Amanhã tem mais!' : ''}</p>
      <button class="btn wide" id="radVista">🌅 Ver a cidade do terraço</button><button class="btn wide" id="radMuseu">🏛️ Museu do Radium</button>
      <p class="hint small">Na vida real, o hotel fechou em 1992 e foi tombado em 1998. Aqui na cidade de pixel, ele reabriu.</p>`, 'radium');
    $('#radJogar').onclick = recepcao; $('#radVista').onclick = () => { closeSheet(); panorama(); };
    $('#radMuseu').onclick = () => { closeSheet(); interagir('museu'); };
  }
  function recepcao() {
    const fila = sortearHospedes(6, natalAberto()); let i = 0, certos = 0;
    const CARA = ['🧔', '👩‍🦱', '👵', '👨‍🦳', '👩‍🦰', '🧑‍🦱', '👴', '👱‍♀️'];
    const tela = () => {
      const h = fila[i];
      openSheet(`<h2>🛎️ Recepção do Radium</h2><p class="hint">Hóspede ${i + 1} de ${fila.length} · 😊 ${certos}</p><div class="hospede"><span>${CARA[(i * 3 + fila[0].fala.length) % CARA.length]}</span><p>${esc(h.fala)}</p></div>
        ${h.opcoes.map(o => `<button class="btn wide" data-op="${esc(o)}">${esc(o)}</button>`).join('')}<p id="radMsg" role="status"></p>`, 'radium');
      let respondeu = false;
      ligar('[data-op]', b => { if (respondeu) return; respondeu = true; const ok = b.dataset.op === h.certa; if (ok) certos++; J().som(ok ? 'concha' : 'erro');
        body.querySelectorAll('[data-op]').forEach(x => { x.disabled = true; if (x.dataset.op === h.certa) x.classList.add('certa'); else if (x === b) x.classList.add('errada'); });
        $('#radMsg').innerHTML = `${ok ? '😊 Hóspede feliz!' : '😅 Quase! Era ' + esc(h.certa) + '.'} <button class="btn primary wide" id="radProx">${i + 1 < fila.length ? 'Próximo hóspede' : 'Ver resultado'}</button>`;
        $('#radProx').onclick = () => { i++; if (i < fila.length) tela(); else fim(); }; });
    };
    const fim = () => {
      const d = ler('gp_radium', {}), premio = d.dia !== hoje() && certos > 0; gravar('gp_radium', { dia: premio ? hoje() : d.dia, recorde: Math.max(d.recorde || 0, certos) });
      if (premio) prog.ganhar(certos * 10, certos * 10, '🛎️ Recepção do Radium'); if (certos === 6) J().quests.ganharTitulo('Concierge do Radium');
      J().som('missao'); J().ui.hud();
      openSheet(`<h2>🏨 Fim do turno!</h2><p class="big">${certos}/6<small>hóspedes felizes</small></p><p>${certos === 6 ? 'Perfeito! Você ganhou o título <b>Concierge do Radium</b>.' : certos > 3 ? 'O turismo da cidade agradece!' : 'Passeie pela cidade para conhecer melhor os pontos turísticos.'}</p><button class="btn primary wide" id="radDeNovo">🛎️ Atender de novo</button><button class="btn wide" id="radSair">Voltar à cidade</button>`, 'radium');
      $('#radDeNovo').onclick = recepcao; $('#radSair').onclick = closeSheet;
    };
    tela();
  }
  // Aviso único para quem já jogava; quem chega agora descobre pelo caminho.
  function anunciar() { if (ler('gp_obras_visto', 0)) return; gravar('gp_obras_visto', 1); banner('🏛️ O prefeito entregou as obras!', 'Natal, pet shop, VLT, trenzinho e Radium'); J().som('missao'); setTimeout(() => { if (J()?.on && !J().dentro && !J().passeio && document.querySelector('#sheet')?.classList.contains('hidden') !== false) obras(); }, 2600); }
  return { obras, petshop, trilho, passeio, radium, anunciar, irAte };
}
