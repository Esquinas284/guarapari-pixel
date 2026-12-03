// Plantão do Gothampari: o robô cuida do mini-game do Batman sozinho (liga com GOTHAM_PLANTAO=1 no bot/.env).
//  1) Quem zera recebe um código (GZ…) no jogo e manda no direct. O robô confere (o código só bate com o @ de quem mandou)
//     e responde na hora com a posição provisória. A ordem é pela hora em que a pessoa terminou.
//  2) Se o servidor do jogo já tiver a ordem oficial (/api/conquistas/gothampari), ela vale primeiro.
//  3) Responde dúvidas sobre o Gothampari (DM e comentários) com respostas prontas. Conversa livre continua indo pra caixa.
//  4) GOTHAM_ESPERA_MIN depois do 1º código válido (padrão 20 min, pra quem zerou antes ter tempo de mandar),
//     anuncia o campeão: monta o story (ffmpeg) e publica, e manda DM pro campeão. Tudo fica em bot/data/gotham-plantao.json.
// Nunca pede chave Pix nem dado pessoal: o prêmio é combinado pela equipe com um adulto responsável.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { lerVitoria, GOTHAM_ABRE_MS } from '../../site/js/gotham-codigo.js';

const brt = ms => new Date(ms).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const SITE = 'guaraparipixel.vercel.app';
const R = {
  info: `🦇 GOTHAMPARI: entra em ${SITE}, faz login com teu @ (menu Conta) e vai até o Radium. São 5 desafios: enigmas, beco, telhados, cofre e o chefão Dr. Maré. O 1º que zerar leva R$10 no Pix (pago a um adulto responsável por você) e aparece no próximo episódio 🎬`,
  antes: h => `🦇 O Gothampari abre às 19h! Entra em ${SITE} e faz login com teu @ pra valer. O 1º que zerar os 5 desafios leva R$10 no Pix 💸 (faltam ${h})`,
  premio: `💸 O prêmio é R$10 no Pix pro 1º que zerar os 5 desafios do Gothampari com o @ logado no jogo. O Pix vai pra um adulto responsável por você (pai, mãe ou responsável): a equipe combina direto com ele. Quem vem logo depois aparece no próximo episódio 🎬`,
  zerei: `🏆 Boa!! Abre o Gothampari de novo no jogo: na tela do troféu aparece teu código (começa com GZ). Manda ele aqui que eu confiro na hora.`,
  invalido: `🤔 Esse código não bateu com teu @. Confere se tu tá logado no jogo com ESTE mesmo @ (menu Conta) e manda de novo o código que aparece na tela do troféu.`,
  semLogin: `Pra valer no ranking e no prêmio, entra no jogo com teu @ (menu Conta → Entrar com @), abre o Gothampari de novo e manda o código que aparecer 🦇`,
};
export function criarPlantao({ db, log, E, botDir }) {
  const ligado = E.GOTHAM_PLANTAO === '1';
  const ESPERA = Number(E.GOTHAM_ESPERA_MIN ?? 20) * 60e3, API = E.GOTHAM_API || 'https://207-244-243-1.sslip.io/api/conquistas/gothampari';
  const arq = path.join(botDir, 'data', 'gotham-plantao.json');
  const st = () => db.d.gotham ||= { codigos: [], faq: {}, oficial: null, campeao: null, anunciado: false };
  const salvarStatus = () => { const g = st(); fs.mkdirSync(path.dirname(arq), { recursive: true }); fs.writeFileSync(arq, JSON.stringify({ atualizado: new Date().toISOString(), ranking: ranking().map((c, i) => ({ pos: i + 1, u: c.u, terminou: brt(c.fim), tempo: mmss(c.seg), mandou: brt(c.em) })), suspeitos: g.codigos.filter(c => c.motivo), oficial: g.oficial, campeao: g.campeao, anunciado: g.anunciado }, null, 1)); };
  const ranking = () => { const vist = new Set(); return st().codigos.filter(c => !c.motivo).sort((a, b) => a.fim - b.fim || a.em - b.em).filter(c => !vist.has(c.u) && vist.add(c.u)); };
  const podeFaq = (u, k, h = 2) => { const f = st().faq, ch = u + ':' + k; if ((f[ch] || 0) > Date.now() - h * 3600e3) return false; f[ch] = Date.now(); return true; };
  function tema(t) {
    const x = t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    if (/\bzerei\b|\bterminei\b|\bconclui\b|\bganhei\b|\bvenci\b/.test(x)) return 'zerei';
    if (/\bpix\b|premio|r\$ ?10|\b10 reais\b|dinheiro/.test(x) && /gotham|batman|pix|premio|r\$|reais/.test(x)) return 'premio';
    if (/gotham|batman|dr\.? ?mare|mini ?game|minigame/.test(x)) return 'info';
    return null;
  }
  const faltam = () => { const m = Math.max(1, Math.round((GOTHAM_ABRE_MS - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`; };

  // DM: devolve o texto da resposta (ou null pra seguir o fluxo normal da caixa)
  function naDM(u, texto, em) {
    if (!ligado) return null;
    const v = lerVitoria(texto, u), g = st();
    if (v?.invalido) { log(`GOTHAM código inválido de @${u}: ${v.codigo}`); return R.invalido; }
    if (v) {
      if (g.codigos.some(c => c.u === u && c.codigo === v.codigo)) return null; // já conferido
      let motivo = null;
      if (em < GOTHAM_ABRE_MS) motivo = 'mandou antes de abrir';
      else if (v.fim < GOTHAM_ABRE_MS - 5 * 60e3) motivo = 'relógio diz que terminou antes de abrir';
      else if (v.fim > em + 3 * 60e3) motivo = 'terminou depois de mandar (relógio adiantado?)';
      else if (v.seg < 240) motivo = 'tempo de jogo abaixo de 4 min';
      const c = { u, codigo: v.codigo, seg: v.seg, fim: Math.min(v.fim, em), em, motivo };
      g.codigos.push(c); salvarStatus();
      if (motivo) { log(`GOTHAM código de @${u} vai pra conferência manual: ${motivo}`); return `🔎 Recebi teu código, @${u}! Ele vai passar por uma conferência da equipe antes de entrar no ranking. Valeu por jogar o Gothampari 🦇`; }
      const pos = ranking().findIndex(r => r.u === u) + 1;
      log(`GOTHAM ✅ @${u} zerou em ${mmss(v.seg)} às ${brt(c.fim)} → ${pos}º provisório`);
      if (g.anunciado) return `✅ Código conferido, @${u}! Você zerou o Gothampari em ${mmss(v.seg)} 🦇 O campeão já foi anunciado, mas os mais rápidos aparecem no próximo episódio 🎬`;
      return `✅ Código conferido, @${u}! Você zerou em ${mmss(v.seg)} e terminou às ${brt(c.fim)}. Por enquanto você é o ${pos}º a zerar (vale a hora em que terminou; quem zerou antes ainda pode mandar o código). O campeão sai nos stories assim que fechar a conferência 🦇`;
    }
    const k = tema(texto); if (!k || !podeFaq(u, k)) return null;
    log(`GOTHAM dúvida de @${u} (${k})`);
    const meu = g.codigos.find(c => c.u === u);
    if (meu && (k === 'zerei' || k === 'premio')) { // já mandou o código: não pede de novo
      if (meu.motivo) return `🔎 Teu código já tá comigo, @${u}! Ele tá na conferência da equipe; assim que fechar eu te aviso por aqui 🦇`;
      const pos = ranking().findIndex(r => r.u === u) + 1;
      if (g.anunciado && g.campeao?.u === u && /@|\d{4,}|\bpix\b|\bcpf\b|\bchave\b/i.test(texto)) { log(`GOTHAM campeão @${u} mandou dado pra pagamento: conferir à mão (não fica no log)`); return `🏆 Recebi, @${u}! O Pix é feito à mão pela equipe, e só pra um adulto responsável por você. Pede pro teu pai, mãe ou responsável mandar uma mensagem aqui confirmando que tá de acordo, e não precisa mandar mais nenhum dado pessoal por aqui 💛`; }
      if (g.anunciado) return g.campeao?.u === u ? `🏆 Você é o campeão, @${u}! Pra receber, pede pra um adulto responsável por você mandar mensagem aqui no direct: a equipe combina com ele 💸` : `✅ Teu código já tá registrado, @${u} (zerou em ${mmss(meu.seg)}). O campeão já foi anunciado nos stories, mas os mais rápidos aparecem no próximo episódio 🎬`;
      return `✅ Teu código já tá registrado, @${u}! Zerou em ${mmss(meu.seg)} e por enquanto você é o ${pos}º. Não precisa mandar de novo: o campeão sai nos stories assim que fechar a conferência 🦇`;
    }
    if (Date.now() < GOTHAM_ABRE_MS && k !== 'premio') return R.antes(faltam());
    return R[k];
  }
  // comentário público: resposta curta (no máximo 1 por pessoa a cada 3 h)
  function noComentario(u, texto) {
    if (!ligado) return null;
    const k = tema(texto); if (!k || !podeFaq(u, 'c' + k, 3)) return null;
    if (k === 'zerei') return `@${u} 🏆 manda o código da tela do troféu (começa com GZ) no nosso direct que eu confiro na hora!`;
    if (Date.now() < GOTHAM_ABRE_MS) return `@${u} 🦇 abre às 19h em ${SITE}! Entra com teu @: o 1º que zerar leva R$10 no Pix 💸`;
    return `@${u} 🦇 tá aberto! ${SITE} → vai até o Radium. O 1º que zerar leva R$10 no Pix (pago a um adulto responsável) 💸`;
  }

  async function oficial() {
    try { const r = await fetch(API, { signal: AbortSignal.timeout(12000) }); const j = await r.json(); if (j.erro || !Array.isArray(j.top)) return null; return j; } catch { return null; }
  }
  function montarStory(u, seg) {
    const modelo = path.join(botDir, 'campeao-modelo.png'), saida = path.join(botDir, 'data', 'campeao-gothampari.png'), fonte = E.GOTHAM_FONTE || '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
    const tu = path.join(botDir, 'data', 'campeao-u.txt'), tt = path.join(botDir, 'data', 'campeao-t.txt');
    fs.writeFileSync(tu, '@' + u); fs.writeFileSync(tt, seg ? `zerou em ${mmss(seg)}` : '1º a zerar');
    const tam = u.length > 16 ? 50 : 64;
    const vf = `drawtext=fontfile=${fonte}:textfile=${tu}:fontsize=${tam}:fontcolor=0xFFD166:borderw=10:bordercolor=0x0B1730:x=(w-text_w)/2:y=1250-${tam},` +
      `drawtext=fontfile=${fonte}:textfile=${tt}:fontsize=40:fontcolor=white:borderw=7:bordercolor=0x0B1730:x=(w-text_w)/2:y=1300`;
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', modelo, '-vf', vf, saida], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error('ffmpeg: ' + (r.stderr || '').slice(0, 200));
    return saida;
  }
  function anunciar(c, fila) {
    const g = st();
    try {
      const png = montarStory(c.u, c.seg);
      const insta = path.join(botDir, 'src', 'insta.mjs');
      const n = spawnSync(process.execPath, [insta, 'nova', 'story', png, ''], { cwd: botDir, encoding: 'utf8' });
      const id = (n.stdout.match(/rascunho criado: (\S+)/) || [])[1]; if (!id) throw new Error('não criou o story: ' + n.stdout + n.stderr);
      if (E.GOTHAM_PUBLICA_SOZINHO !== '0') { const a = spawnSync(process.execPath, [insta, 'aprovar', id], { cwd: botDir, encoding: 'utf8' }); log('GOTHAM story do campeão:', a.stdout.trim()); }
      else log(`GOTHAM story do campeão pronto (${id}): aprove com node src/insta.mjs aprovar ${id}`);
      g.anunciado = true; g.campeao = { ...c, anunciadoEm: Date.now(), story: id }; salvarStatus();
      if (c.viaDM) fila({ u: c.u, texto: `🏆 VOCÊ É O CAMPEÃO DO GOTHAMPARI, @${c.u}! Foi o 1º a zerar os 5 desafios. Pra receber os R$10 no Pix, pede pra um adulto responsável por você (pai, mãe ou responsável) mandar mensagem aqui no direct: a equipe confere tudo e combina com ele. E prepara: você aparece no próximo episódio 🎬🦇` });
      log(`GOTHAM 🏆 CAMPEÃO ANUNCIADO: @${c.u} (${c.seg ? mmss(c.seg) : 'oficial do servidor'})`);
    } catch (e) { log('GOTHAM falha ao anunciar campeão:', e.message); }
  }
  // story "FALTAM N PRA 1000" com o número de seguidores da hora (GOTHAM_FALTAM=22:10>22:30: monta às 22:10, publica 22:30)
  function faltamStory() {
    if (E.GOTHAM_FALTAM === '0' || E.GOTHAM_FALTAM === '') return; // desligado
    const [monta, publica] = String(E.GOTHAM_FALTAM || '22:10>22:30').split('>'), g = st();
    const agora = new Date(Date.now() - 3 * 3600e3), hoje = agora.toISOString().slice(0, 10), hm = agora.toISOString().slice(11, 16);
    if (g.faltamFeito === hoje || hm < monta || hm > publica) return;
    g.faltamFeito = hoje; salvarStatus();
    const n = Math.max(0, 1000 - (db.d.seguidores || 0));
    if (!n) { log('GOTHAM bateu 1000 seguidores! story "faltam" não foi feito'); return; }
    try {
      const modelo = path.join(botDir, 'faltam-modelo.png'), saida = path.join(botDir, 'data', 'faltam-hoje.png'), fonte = E.GOTHAM_FONTE || '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', tf = path.join(botDir, 'data', 'faltam-n.txt');
      fs.writeFileSync(tf, String(n));
      const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', modelo, '-vf', `drawtext=fontfile=${fonte}:textfile=${tf}:fontsize=150:fontcolor=0x0B1730:borderw=8:bordercolor=white:x=(w-text_w)/2:y=545-text_h/2`, saida], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error('ffmpeg: ' + (r.stderr || '').slice(0, 200));
      const insta = path.join(botDir, 'src', 'insta.mjs');
      const c = spawnSync(process.execPath, [insta, 'nova', 'story', saida, ''], { cwd: botDir, encoding: 'utf8' });
      const id = (c.stdout.match(/rascunho criado: (\S+)/) || [])[1]; if (!id) throw new Error('não criou: ' + c.stdout + c.stderr);
      const a = spawnSync(process.execPath, [insta, 'aprovar', id, publica], { cwd: botDir, encoding: 'utf8' });
      log(`GOTHAM story "faltam ${n}" pronto: ${a.stdout.trim()}`);
    } catch (e) { log('GOTHAM falha no story faltam:', e.message); }
  }
  let ultimaOficial = 0;
  async function tique(fila) {
    if (ligado) faltamStory();
    if (!ligado || st().anunciado || Date.now() < GOTHAM_ABRE_MS) return;
    const g = st();
    if (Date.now() - ultimaOficial > 60e3) { ultimaOficial = Date.now(); const o = await oficial();
      if (o) { const top = o.top.find(t => t.u); if (top && (!g.oficial || g.oficial.u !== top.u)) { g.oficial = { u: top.u, em: Date.parse(top.em) }; log(`GOTHAM servidor oficial: 1º @${top.u} às ${brt(g.oficial.em)}`); salvarStatus(); } } }
    // vale o servidor oficial (se estiver no ar); senão, o 1º código válido do direct
    const r = ranking(), primeiro = r[0];
    const base = g.oficial?.em || (r.length ? Math.min(...r.map(c => c.em)) : 0); if (!base) return;
    if (Date.now() - base < ESPERA) return;
    if (g.oficial) { const doDM = r.find(c => c.u === g.oficial.u); anunciar({ u: g.oficial.u, seg: doDM?.seg || 0, fim: g.oficial.em, viaDM: !!doDM }, fila); }
    else anunciar({ ...primeiro, viaDM: true }, fila);
  }
  return { ligado, naDM, noComentario, tique, ranking };
}
