// Chegada: monta o boneco, escolhe o nome e cai direto na praça. Quem volta vê o próprio boneco e só toca em jogar.
import * as rede from './online.js';
import { abrirPraca, quando, quemSou, ls, marcar } from './praca.js';
import { festaEm } from './praca-regras.js';
import { OPC, NOME_OPC } from './boneco.js';
import { previewVisual } from './avatar.js';
import { esc } from './util.js';

const A = ['Siri', 'Caju', 'Maresia', 'Tatuí', 'Pipoca', 'Açaí', 'Moqueca', 'Coco', 'Jangada', 'Peroá', 'Concha', 'Picolé'], B = ['Turbo', 'da Praia', 'do Morro', 'Feliz', 'Valente', 'da Orla'];
const p = l => l[Math.floor(Math.random() * l.length)];
export const nomeSorteado = () => `${p(A)} ${p(B)}`.slice(0, 16);
const PELES = ['#FFE6D0', '#F5D0B5', '#D9A27A', '#A56B45', '#8A5636', '#6B3F26', '#3A2416'], CABELOS = ['#1B1B1B', '#3B2A1E', '#6B4423', '#B5651D', '#E8C35A', '#FF8C42', '#F2F2F2'], CAMISAS = ['#FF3C38', '#FF8C42', '#FFD166', '#27AE60', '#2EC4B6', '#2E86C1', '#8E6CCF', '#F7B2AD', '#FFFFFF'];

export function chegadaPraca() {
  const tela = document.querySelector('#loading'), original = tela.innerHTML; let f = festaEm(Date.now());
  tela.classList.add('pcEntrada'); marcar('abriu');
  return new Promise(resolve => {
    const seguir = (destino, txt = 'Montando a cidade…') => {
      tela.classList.remove('pcEntrada'); tela.innerHTML = original; const q = tela.querySelector('p'); if (q) q.textContent = txt;
      requestAnimationFrame(() => requestAnimationFrame(() => resolve({ destino })));
    };
    const jogar = async () => { const r = await abrirPraca(); seguir(r?.destino || 'cidade', r?.txt); };
    let direto = false; try { direto = sessionStorage.getItem('gp_direto') === '1'; sessionStorage.removeItem('gp_direto'); } catch {}
    if (direto) return void jogar();

    const festa = () => { const el = tela.querySelector('#pcFrase'); if (el) el.textContent = f.ativa ? '🎉 A festa está rolando agora!' : `🎉 ${quando(f)}`; };
    function moldura(html) { tela.innerHTML = `<div class="pcChegada"><h2>Guarapari Pixel</h2>${html}</div>`; festa(); return s => tela.querySelector(s); }

    function voltou() {
      const eu = quemSou(), $ = moldura(`<canvas id="ceBoneco" width="132" height="192" aria-hidden="true"></canvas>
        <p class="ceSub">Oi, ${esc(eu.nome)}!<small id="pcFrase"></small></p>
        <button class="btn primary wide" id="pcJa">🎮 Jogar</button>
        <button class="pcLink" id="pcArroba">${eu.u ? 'Entrar com outro @' : 'Já moro aqui: entrar com meu @'}</button>${eu.u ? '' : '<button class="pcLink" id="ceNovo">Mudar nome e boneco</button>'}`);
      previewVisual($('#ceBoneco'), eu.look); $('#pcJa').onclick = () => { marcar('jogar'); void jogar(); };
      $('#pcArroba').onclick = entrar; if ($('#ceNovo')) $('#ceNovo').onclick = criar;
    }

    function criar() {
      const eu = quemSou(), look = eu.look, sug = nomeSorteado();
      const cor = (k, l, nome) => `<div class="ceCores" role="group" aria-label="${nome}">${l.map((v, i) => `<button type="button" data-k="${k}" data-v="${v}" style="background:${v}" aria-label="${nome} ${i + 1}"></button>`).join('')}</div>`;
      const $ = moldura(`<p class="ceSub">Monte seu boneco<small id="pcFrase"></small></p>
        <div class="ceMonta"><div class="ceLado"><canvas id="ceBoneco" width="132" height="192" aria-hidden="true"></canvas><button type="button" id="ceSorte" class="ceMini">🎲 Sortear</button></div>
          <div class="ceOpc"><small>Pele</small>${cor('skin', PELES, 'Pele')}<small>Cabelo</small><div class="ceTroca"><button type="button" id="ceAnt" aria-label="Cabelo anterior">‹</button><b id="ceCabelo"></b><button type="button" id="ceProx" aria-label="Próximo cabelo">›</button></div>${cor('hair', CABELOS, 'Cor do cabelo')}<small>Camisa</small>${cor('shirt', CAMISAS, 'Camisa')}</div></div>
        <label class="ceNome"><span>Seu nome no jogo</span><input id="ceNome" type="text" maxlength="16" autocomplete="nickname" placeholder="${esc(sug)}" value="${esc(ls.get('gp_eu', null)?.nome || '')}"></label>
        <button class="btn primary wide" id="pcJa">🎮 Entrar na praça</button>
        <button class="pcLink" id="pcArroba">Já moro aqui: entrar com meu @</button>`);
      const estilos = OPC.hs.filter(h => !['undercut', 'mariachiquinha'].includes(h)); // esses dois são da loja
      const pinta = () => { previewVisual($('#ceBoneco'), look); $('#ceCabelo').textContent = NOME_OPC.hs[look.hs] || look.hs; tela.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', String(look[b.dataset.k] === b.dataset.v))); };
      const passa = n => { look.hs = estilos[(Math.max(0, estilos.indexOf(look.hs)) + n + estilos.length) % estilos.length]; pinta(); };
      tela.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { look[b.dataset.k] = b.dataset.v; pinta(); });
      $('#ceAnt').onclick = () => passa(-1); $('#ceProx').onclick = () => passa(1);
      $('#ceSorte').onclick = () => { look.skin = p(PELES); look.hair = p(CABELOS); look.shirt = p(CAMISAS); look.hs = p(estilos); pinta(); };
      const vai = () => {
        ls.set('gp_looks', { ...ls.get('gp_looks', {}), visitante: look }); ls.set('gp_eu', { nome: $('#ceNome').value.trim().slice(0, 16) || sug, v: Math.floor(Math.random() * 1e6) });
        marcar('jogar'); void jogar();
      };
      $('#pcJa').onclick = vai; $('#ceNome').onkeydown = e => { if (e.key === 'Enter') vai(); }; $('#pcArroba').onclick = entrar; pinta();
    }

    function entrar() {
      const $ = moldura(`<p class="ceSub">Entrar com meu @<small>Seu progresso abre em qualquer celular.</small></p>
        <label class="ceNome"><span>Seu @ do Instagram</span><input id="ceU" type="text" inputmode="email" autocapitalize="none" autocomplete="username" spellcheck="false" maxlength="31" placeholder="seu.arroba"></label>
        <label class="ceNome" id="cePinL" hidden><span>Seu PIN do jogo</span><input id="cePin" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>
        <p id="ceMsg" role="status"></p>
        <button class="btn primary wide" id="ceVai">Entrar</button><button class="pcLink" id="ceVolta">Voltar</button>`);
      const msg = t => { $('#ceMsg').textContent = t; };
      const vai = async () => {
        const u = $('#ceU').value.trim().replace(/^@+/, '').toLowerCase(), b = $('#ceVai');
        if (!u) return msg('Digite seu @ do Instagram.'); if (b.disabled) return; b.disabled = true; msg('Entrando…');
        try {
          await rede.entrarComArroba(u, $('#cePin').value.trim()); try { sessionStorage.setItem('gp_direto', '1'); } catch {}
          const api = new URLSearchParams(location.search).get('api'); location.replace(location.pathname + '?praca' + (api ? '&api=' + encodeURIComponent(api) : ''));
        } catch (e) {
          if (!$('#ceVai')) return; b.disabled = false;
          if (e.data?.naoMora) msg(`@${u} ainda não mora na cidade. Comente NOME + PROFISSÃO no Instagram e em poucos minutos você ganha casa. Enquanto isso, volte e jogue como visitante.`);
          else if (e.data?.precisaPin) { $('#cePinL').hidden = false; $('#cePin').focus(); msg(e.status === 429 ? e.data.erro : e.data.erro === 'PIN errado' ? 'PIN errado. Tente de novo.' : 'Esse @ tem PIN. Digite o seu.'); }
          else msg(e.message || 'Sem conexão. Tente de novo.');
        }
      };
      $('#ceVai').onclick = vai; $('#ceU').onkeydown = $('#cePin').onkeydown = e => { if (e.key === 'Enter') vai(); }; $('#ceVolta').onclick = inicio; $('#ceU').focus();
    }
    function inicio() { if (rede.meuArroba()?.u || ls.get('gp_eu', null)?.nome) voltou(); else criar(); }
    inicio(); rede.request('/api/praca').then(r => { if (r?.festa) { f = r.festa; festa(); } }).catch(() => {});
  });
}
