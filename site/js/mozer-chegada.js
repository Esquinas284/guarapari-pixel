// Chegada pelo anúncio (?pizzaria): abre só a cozinha, sem montar a cidade.
// A cidade (moradores, rotas, mapa) pesa vários segundos num celular simples e carrega depois da pizza.
import { turnoMozer } from './mozer.js';
import { loadCity } from './data.js';

export function chegadaMozer() {
  const tela = document.querySelector('#loading'), original = tela.innerHTML;
  const cidade = loadCity().catch(() => ({ moradores: [] }));
  const ganhos = []; let som = null;
  const mudo = () => { try { return JSON.parse(localStorage.getItem('gp_mudo') || 'false') === true; } catch { return false; } };
  const audio = () => { if (mudo()) return null; try { return som ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } };
  tela.classList.add('mzEntrada');
  tela.innerHTML = '<div class="mzChegada"><img src="img/mozer/logo.svg" alt="Mozer Pizza Delivery" width="190" height="174"><h2>Faça sua pizza na Mozer</h2><p>Abra a massa, capriche no recheio e acerte o ponto do forno. Leva um minuto e é grátis.</p><button class="btn primary wide" id="mzJa">🍕 Fazer minha pizza</button><button class="btn wide" id="mzCidade">Conhecer a cidade primeiro</button></div>';
  return new Promise(resolve => {
    const seguir = destino => {
      tela.classList.remove('mzEntrada'); tela.innerHTML = original;
      if (destino === 'salao') tela.querySelector('p').textContent = 'Abrindo o salão da Mozer…';
      som?.close?.().catch(() => {});
      // dois quadros: a tela de espera aparece antes do trabalho pesado
      requestAnimationFrame(() => requestAnimationFrame(() => resolve({ destino, ganhos })));
    };
    let outra = false;
    const cozinha = async () => {
      const { moradores } = await cidade; outra = false;
      await turnoMozer({ moradores, world: null, audio, recompensa: r => ganhos.push(r), replayTurn: () => { outra = true; setTimeout(cozinha, 0); } });
      setTimeout(() => { if (!outra && !document.querySelector('#mg')) seguir('salao'); }, 0);
    };
    const ja = tela.querySelector('#mzJa');
    ja.onclick = () => { ja.disabled = true; ja.textContent = 'Acendendo o forno…'; audio(); cozinha(); };
    tela.querySelector('#mzCidade').onclick = () => seguir('cidade');
  });
}
