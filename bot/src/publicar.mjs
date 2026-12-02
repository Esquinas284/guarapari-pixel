// Publica a cidade no site (GitHub Pages) sozinho: quando o cidade.json muda, faz commit só desse arquivo e push.
// O site busca o arquivo de novo a cada 30 s, então quem chega aparece no mapa ~1–2 min depois de comentar.
// Liga com PUBLICAR_GIT=1 no bot/.env. SITE_DATA deve apontar para ../site/data/cidade.json.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export function criarPublicador({ repoDir, arquivo, intervaloS = 90, log = console.log }) {
  let ultimo = 0, pendente = false;
  const rel = path.relative(repoDir, arquivo).split(path.sep).join('/');
  const git = (...a) => spawnSync('git', a, { cwd: repoDir, encoding: 'utf8', timeout: 60000 });
  return function publicar(resumo = '') {
    if (!fs.existsSync(arquivo)) return;
    const st = git('status', '--porcelain', '--', rel);
    if (st.status !== 0) { log('publicar: git indisponível:', (st.stderr || '').trim()); return; }
    if (!st.stdout.trim() && !pendente) return;          // nada mudou
    if (Date.now() - ultimo < intervaloS * 1000) { pendente = true; return; } // segura um pouco pra juntar chegadas
    if (st.stdout.trim()) {
      const add = git('add', '--', rel);
      const c = git('-c', 'user.name=Cartório Guarapari Pixel', '-c', 'user.email=cartorio@users.noreply.github.com',
        'commit', '-m', `Cidade: ${resumo || 'atualização automática'}`, '--', rel);
      if (add.status !== 0 || c.status !== 0) { log('publicar: commit falhou:', (c.stderr || add.stderr || '').trim().slice(0, 300)); return; }
    }
    git('pull', '--rebase', '--autostash', '-q');
    const p = git('push', '-q');
    if (p.status !== 0) { log('publicar: push falhou:', (p.stderr || '').trim().slice(0, 300)); pendente = true; return; }
    ultimo = Date.now(); pendente = false;
    log('publicar: cidade enviada para o site', resumo);
  };
}
