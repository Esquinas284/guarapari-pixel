// Publica a cidade no site (GitHub Pages) sozinho: quando o cidade.json muda, envia pro ramo "cidade" do GitHub.
// Esse ramo tem um único commit (sobrescrito a cada envio) e a Vercel NÃO publica ele (site/vercel.json do ramo):
// antes cada envio do robô gastava um deploy da Vercel e estourava o limite diário do plano grátis.
// O GitHub Pages junta o cidade.json desse ramo com o site do main; o jogo busca o arquivo de novo a cada 30 s.
// Liga com PUBLICAR_GIT=1 no bot/.env. SITE_DATA deve apontar para ../site/data/cidade.json.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const RAMO = 'cidade';
export function criarPublicador({ repoDir, arquivo, intervaloS = 90, log = console.log }) {
  let ultimo = 0, pendente = false, ultimoConteudo = null;
  const dir = path.join(repoDir, 'bot/data/ramo-cidade'); // cópia só do ramo de dados (fica fora do Git, em bot/data)
  const git = (cwd, ...a) => spawnSync('git', a, { cwd, encoding: 'utf8', timeout: 60000 });
  const quem = ['-c', 'user.name=Cartório Guarapari Pixel', '-c', 'user.email=cartorio@users.noreply.github.com'];
  function prepara() {
    if (fs.existsSync(path.join(dir, '.git'))) return true;
    // a cópia usa a mesma chave do repositório principal (core.sshCommand), senão o GitHub recusa
    const url = git(repoDir, 'remote', 'get-url', 'origin').stdout.trim(), ssh = git(repoDir, 'config', '--get', 'core.sshCommand').stdout.trim();
    const r = spawnSync('git', [...(ssh ? ['-c', 'core.sshCommand=' + ssh] : []), 'clone', '-q', '--depth', '1', '--single-branch', '--branch', RAMO, url, dir], { encoding: 'utf8', timeout: 120000 });
    if (r.status !== 0) { log('publicar: não consegui baixar o ramo cidade:', (r.stderr || '').replace(/https:\/\/[^@\s]+@/g, 'https://***@').trim().slice(0, 300)); return false; }
    if (ssh) git(dir, 'config', 'core.sshCommand', ssh);
    return true;
  }
  return function publicar(resumo = '') {
    if (!fs.existsSync(arquivo)) return;
    const conteudo = fs.readFileSync(arquivo, 'utf8');
    if (conteudo === ultimoConteudo && !pendente) return;                  // nada mudou
    if (Date.now() - ultimo < intervaloS * 1000) { pendente = true; return; } // segura um pouco pra juntar chegadas
    if (!prepara()) { pendente = true; return; }
    const destino = path.join(dir, 'site/data/cidade.json');
    fs.mkdirSync(path.dirname(destino), { recursive: true }); fs.writeFileSync(destino, conteudo);
    if (git(dir, 'status', '--porcelain').stdout.trim()) {
      git(dir, 'add', '-A');
      const c = git(dir, ...quem, 'commit', '-q', '--amend', '-m', `Cidade: ${resumo || 'atualização automática'}`);
      if (c.status !== 0) { log('publicar: commit falhou:', (c.stderr || '').trim().slice(0, 300)); pendente = true; return; }
      const p = git(dir, 'push', '-q', '--force', 'origin', `HEAD:${RAMO}`);
      if (p.status !== 0) { log('publicar: push falhou:', (p.stderr || '').replace(/https:\/\/[^@\s]+@/g, 'https://***@').trim().slice(0, 300)); pendente = true; return; }
      log('publicar: cidade enviada para o site', resumo);
    }
    ultimoConteudo = conteudo; ultimo = Date.now(); pendente = false;
  };
}
