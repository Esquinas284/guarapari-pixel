// Manda um aviso oficial (📢 Guarapari Pixel, em destaque dourado) no chat da cidade.
// Uso na VPS (usuário operador):  node /srv/apps/guaraparipixel/tools/aviso-chat.mjs "texto do aviso"
// Só funciona de dentro da VPS: fala direto com o servidor em 127.0.0.1 (sem passar pelo proxy) e precisa da chave
// bot/data/.admin-chat.token, que o atualizar-online.sh cria (cópia privada do servidor em data/admin-chat.token).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const texto = process.argv.slice(2).join(' ').trim();
if (!texto) { console.log('uso: aviso-chat.mjs "texto do aviso" (até 200 letras)'); process.exit(1); }
let chave; try { chave = fs.readFileSync(path.join(raiz, 'bot/data/.admin-chat.token'), 'utf8').trim(); } catch { console.log('falta a chave bot/data/.admin-chat.token (rode o atualizar-online.sh com sudo uma vez)'); process.exit(1); }
const r = await fetch('http://127.0.0.1:' + (process.env.PORTA_ONLINE || 5191) + '/api/admin/aviso', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Token': chave }, body: JSON.stringify({ texto }) });
const b = await r.json().catch(() => ({}));
if (!r.ok) { console.log('❌ não foi:', r.status, b.erro || ''); process.exit(1); }
console.log(`✅ aviso no chat às ${new Date(b.at).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })}: ${b.nome}: ${b.texto}`);
