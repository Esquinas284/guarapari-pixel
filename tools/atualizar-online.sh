#!/bin/bash
# Atualiza o servidor do multiplayer (contas, @, ranking) com a versão do repositório. Rodar com sudo.
# Faz backup do banco antes, troca só o arquivo do servidor e confere a saúde. Não mexe em mais nada.
set -euo pipefail
REPO=/srv/apps/guaraparipixel
ROOT=/srv/guaraparipixel-online
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
node --check "$REPO/api/multiplayer.mjs"
/usr/local/sbin/guaraparipixel-backup
cp -a "$ROOT/multiplayer.mjs" "/var/backups/guaraparipixel/multiplayer-$STAMP.mjs"
install -o root -g gp-online -m 640 "$REPO/api/multiplayer.mjs" "$ROOT/multiplayer.mjs"
systemctl restart guaraparipixel-online
for i in $(seq 1 20); do sleep 1; if curl -fsS http://127.0.0.1:5191/api/saude >/dev/null; then break; fi; done
curl -fsS http://127.0.0.1:5191/api/saude && echo
echo "OK: multiplayer atualizado (backup do servidor anterior: /var/backups/guaraparipixel/multiplayer-$STAMP.mjs)"
