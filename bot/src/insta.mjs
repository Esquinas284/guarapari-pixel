// Painel do Instagram (linha de comando). Nada é publicado ou enviado sem passar por "aprovar"/"responder".
//   node src/insta.mjs listar                         Stories/Reels e o status de cada um
//   node src/insta.mjs nova story|reel <arquivo> ["legenda"]   cria um rascunho (imagem vira vídeo curto)
//   node src/insta.mjs aprovar <id> [21:30 | 2026-12-05T21:30]  aprova (e agenda, horário de Brasília)
//   node src/insta.mjs cancelar <id>
//   node src/insta.mjs dms [quantas] [pendentes]      caixa de DMs (o robô guarda, não responde conversa)
//   node src/insta.mjs responder @usuario "texto"     manda uma resposta que você aprovou
//   node src/insta.mjs permissoes                     confere o que o token da Meta deixa fazer
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { IG } from './ig.mjs';

const botDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const E = { ...process.env };
const envFile = path.join(botDir, '.env');
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in E)) E[m[1]] = m[2]; }
const pubDir = path.join(botDir, 'data/publicacoes'), saidaDir = path.join(botDir, 'data/dm-saida');
const lerJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const gravar = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, 1)); fs.renameSync(f + '.tmp', f); };
const brt = ms => new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
const item = id => { const f = path.join(pubDir, id, 'item.json'); if (!fs.existsSync(f)) { console.log('não achei', id, '(veja: listar)'); process.exit(1); } return [f, lerJSON(f, {})]; };
const [cmd, ...a] = process.argv.slice(2);

function quando(s) {
  if (!s) return null;
  if (/^\d{1,2}:\d{2}$/.test(s)) { // hoje (ou amanhã, se já passou) no horário de Brasília
    const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    let t = Date.parse(`${hoje}T${s.padStart(5, '0')}:00-03:00`); if (t < Date.now()) t += 864e5; return new Date(t).toISOString();
  }
  const t = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + '-03:00'); if (isNaN(t)) { console.log('horário inválido:', s); process.exit(1); } return new Date(t).toISOString();
}

if (cmd === 'nova') {
  const [tipo, arq, legenda = ''] = a;
  if (!['story', 'reel'].includes(tipo) || !arq || !fs.existsSync(arq)) { console.log('uso: nova story|reel <arquivo> ["legenda"]'); process.exit(1); }
  const id = new Date().toISOString().slice(0, 10) + '-' + tipo + '-' + path.basename(arq).replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
  const d = path.join(pubDir, id); fs.mkdirSync(d, { recursive: true });
  let arquivo = 'midia' + path.extname(arq).toLowerCase();
  if (/\.(jpe?g|png|webp)$/i.test(arq)) { // imagem vira vídeo de 6 s (o envio direto da Meta só aceita vídeo sem link público)
    arquivo = 'midia.mp4';
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', arq, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '6',
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x0B1730,format=yuv420p', '-r', '30',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', path.join(d, arquivo)], { encoding: 'utf8' });
    if (r.status !== 0) { console.log('ffmpeg falhou:', r.stderr); process.exit(1); }
  } else fs.copyFileSync(arq, path.join(d, arquivo));
  gravar(path.join(d, 'item.json'), { tipo, arquivo, legenda, status: 'rascunho', criadoEm: new Date().toISOString(), original: path.basename(arq) });
  console.log(`rascunho criado: ${id}\npara publicar: node src/insta.mjs aprovar ${id} [HH:MM]`);
} else if (cmd === 'aprovar') {
  const [f, o] = item(a[0]);
  if (o.status === 'publicado') { console.log('já foi publicado:', o.permalink || o.mediaId); process.exit(0); }
  Object.assign(o, { status: 'aprovado', aprovadoEm: new Date().toISOString(), quando: quando(a[1]) }); delete o.erro; gravar(f, o);
  console.log(`aprovado: ${a[0]} → ${o.quando ? 'publica em ' + brt(Date.parse(o.quando)) : 'publica no próximo minuto'}`);
} else if (cmd === 'cancelar') {
  const [f, o] = item(a[0]); if (o.status === 'publicando' || o.status === 'publicado') { console.log('não dá pra cancelar:', o.status); process.exit(1); }
  o.status = 'cancelado'; gravar(f, o); console.log('cancelado:', a[0]);
} else if (cmd === 'listar' || !cmd) {
  const ps = fs.existsSync(pubDir) ? fs.readdirSync(pubDir).sort() : [];
  if (!ps.length) console.log('nenhum Story/Reel preparado ainda');
  for (const id of ps) { const o = lerJSON(path.join(pubDir, id, 'item.json'), {}); console.log(`${o.status?.padEnd(10)} ${o.tipo?.padEnd(5)} ${id}${o.quando ? ' · ' + brt(Date.parse(o.quando)) : ''}${o.permalink ? ' · ' + o.permalink : ''}${o.erro ? ' · ERRO: ' + o.erro : ''}`); }
} else if (cmd === 'dms') {
  const c = lerJSON(path.join(botDir, 'data/caixa-dm.json'), null);
  if (!c) { console.log('caixa vazia (ligue DMS=1 no .env e reinicie o robô)'); process.exit(0); }
  console.log(`caixa de DMs (${c.modo}) · atualizada ${brt(Date.parse(c.atualizado))}\n`);
  const so = a.includes('pendentes'); // só as que ninguém respondeu e ainda dá tempo
  for (const m of c.mensagens.filter(m => !so || (!m.respondida && !m.resp && Date.now() - m.em < 24 * 3600e3)).slice(-(Number(a[0]) || 30))) {
    const resta = 24 - (Date.now() - m.em) / 3600e3;
    console.log(`${brt(m.em)} @${m.u}: ${m.texto || '(foto/áudio/figurinha)'}\n   → ${m.acao}${m.resp ? ': ' + m.resp : ''}${m.respondida ? ' · ✔ ' + m.respondida : ''}${resta > 0 ? ` · dá pra responder por mais ${resta.toFixed(0)} h` : ' · passou das 24 h'}`);
  }
} else if (cmd === 'responder') {
  const [u, ...t] = a, texto = t.join(' ').trim();
  if (!u || !texto) { console.log('uso: responder @usuario "texto"'); process.exit(1); }
  const f = path.join(saidaDir, Date.now() + '-' + u.replace(/\W/g, '') + '.json');
  gravar(f, { u, texto, aprovadaEm: new Date().toISOString() });
  console.log(`na fila: @${u.replace(/^@/, '')} ← "${texto}" (o robô manda no próximo minuto, se a pessoa falou nas últimas 24 h)`);
} else if (cmd === 'permissoes') {
  const tf = path.resolve(botDir, E.TOKEN_FILE || '.token');
  const ig = new IG(fs.readFileSync(tf, 'utf8').trim(), { igUserId: E.IG_USER_ID, version: E.IG_API_VERSION, pageId: E.FB_PAGE_ID });
  const ok = (n, v) => console.log((v ? '✅ ' : '❌ ') + n);
  try { const me = await ig.me(); ok(`conta @${me.username} (${me.followers_count} seguidores)`, true); } catch (e) { ok('ler a conta: ' + e.message, false); }
  const sc = await ig.permissoes();
  if (sc) {
    console.log('permissões do token:', sc.join(', '));
    const tem = (...x) => x.some(p => sc.includes(p));
    ok('comentários', tem('instagram_manage_comments', 'instagram_business_manage_comments'));
    ok('publicar Stories e Reels (instagram_content_publish)', tem('instagram_content_publish', 'instagram_business_content_publish'));
    ok('DMs (instagram_manage_messages)', tem('instagram_manage_messages', 'instagram_business_manage_messages'));
    if (ig.fb) ok('achar a Página do Facebook (pages_show_list)', tem('pages_show_list'));
    ok('estatísticas (instagram_manage_insights)', tem('instagram_manage_insights', 'instagram_business_manage_insights'));
  }
  try { const l = (await ig.limitePublicacao()).data?.[0]; ok(`publicações nas últimas 24 h: ${l?.quota_usage ?? '?'} de ${l?.config?.quota_total ?? 50}`, true); } catch (e) { ok('limite de publicação: ' + e.message, false); }
  try { const pg = await ig.pagina(); ok(`Página ligada: ${pg.nome || pg.id}`, true); const c = await ig.conversas(3); ok(`ler DMs (${(c.data || []).length} conversas recentes)`, true); } catch (e) { ok('DMs: ' + e.message, false); }
} else console.log('comandos: listar | nova | aprovar | cancelar | dms | responder | permissoes');
