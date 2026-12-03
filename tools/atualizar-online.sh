#!/bin/bash
# Atualiza o servidor do multiplayer (contas, @, chat, ranking, conquistas) com a versão do repositório. Rodar com sudo.
# Faz backup do banco e dos arquivos antes, troca só os arquivos do servidor e confere a saúde.
# Se o servidor não voltar saudável em 20 s, desfaz sozinho e volta a versão anterior.
set -euo pipefail
REPO=/srv/apps/guaraparipixel
ROOT=/srv/guaraparipixel-online
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
BK=/var/backups/guaraparipixel/servidor-$STAMP
# arquivos do servidor: o principal e os módulos que ele importa (sem testes)
ARQS=$(cd "$REPO/api" && ls *.mjs | grep -v -E '\.test\.mjs$|^server\.mjs$|^relatorio')
for f in $ARQS; do node --check "$REPO/api/$f"; done
/usr/local/sbin/guaraparipixel-backup
mkdir -p "$BK"; cp -a "$ROOT"/*.mjs "$BK"/ 2>/dev/null || true
for f in $ARQS; do install -o root -g gp-online -m 640 "$REPO/api/$f" "$ROOT/$f"; done
systemctl restart guaraparipixel-online
ok=0; for i in $(seq 1 20); do sleep 1; if curl -fsS http://127.0.0.1:5191/api/saude >/dev/null 2>&1; then ok=1; break; fi; done
if [ "$ok" != 1 ]; then
  echo "ERRO: o servidor novo não respondeu. Voltando a versão anterior…"
  for f in $ARQS; do [ -f "$BK/$f" ] && install -o root -g gp-online -m 640 "$BK/$f" "$ROOT/$f" || rm -f "$ROOT/$f"; done
  systemctl restart guaraparipixel-online; sleep 3; curl -fsS http://127.0.0.1:5191/api/saude && echo; exit 1
fi
curl -fsS http://127.0.0.1:5191/api/saude && echo
echo "OK: multiplayer atualizado ($ARQS). Backup dos arquivos anteriores em $BK"
