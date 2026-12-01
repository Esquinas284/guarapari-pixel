// Modo manual (enquanto não há token da Meta): processa comentários colados num arquivo de texto.
// Formato de cada linha:   usuario: texto do comentário      (o @ é opcional)
// Uso: node bot/src/manual.mjs bot/entrada/comentarios.txt [seguidores]
// Saída: respostas prontas para copiar + cadastro acumulado em bot/data/db.json (o mesmo banco do robô)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const botDir = path.resolve(here, '..');
const [file, seguidores] = process.argv.slice(2);
if (!file) { console.log('uso: node bot/src/manual.mjs <arquivo.txt> [seguidores]'); process.exit(1); }
const linhas = fs.readFileSync(file, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const comments = [];
for (const l of linhas) {
  const m = l.match(/^@?([\w.]{1,40})\s*[:\-–]\s*(.+)$/);
  if (!m) { console.log('linha ignorada (formato "usuario: comentário"):', l); continue; }
  comments.push({ id: 'manual_' + hash(m[1] + '|' + m[2]), username: m[1], text: m[2], timestamp: new Date(Date.now() + comments.length * 1000).toISOString() });
}
const mock = path.join(botDir, 'data/manual-entrada.json');
fs.mkdirSync(path.dirname(mock), { recursive: true });
let prev = 0; try { prev = JSON.parse(fs.readFileSync(path.join(botDir, 'data/db.json'), 'utf8')).seguidores || 0; } catch {}
fs.writeFileSync(mock, JSON.stringify({ followers: Number(seguidores) || prev, media: [{ id: 'manual', timestamp: new Date().toISOString(), comments }] }));
const r = spawnSync(process.execPath, [path.join(here, 'main.mjs')], {
  encoding: 'utf8', env: { ...process.env, MOCK_FILE: mock, ONCE: '1', RESPONDER_ANTIGOS: '1', DRY_RUN: '1', DB_FILE: 'data/db.json', SITE_DATA: 'out/cidade.json' },
});
const respostas = (r.stdout || '').split('\n').filter(l => l.includes('comentário @')).map(l => l.replace(/^\[[^\]]+\] comentário /, ''));
console.log('\n=== RESPOSTAS PARA COPIAR ===');
for (const l of respostas) {
  const m = l.match(/^@(\S+): "(.*)" -> (\w+)(?: \| (.*))?$/);
  if (!m) continue;
  if (m[3] === 'responder') console.log(`\n@${m[1]} ("${m[2]}")\n  → ${m[4]}`);
  if (m[3] === 'ocultar') console.log(`\n@${m[1]} ("${m[2]}")\n  → OCULTAR este comentário (ofensivo)`);
}
const nada = respostas.filter(l => / -> nada/.test(l)).length;
if (nada) console.log(`\n(${nada} comentário(s) sem resposta: repetidos, já cadastrados ou sem conteúdo)`);
if (r.stderr) console.error(r.stderr);
spawnSync(process.execPath, [path.join(here, 'relatorio.mjs')], { stdio: 'inherit' });
