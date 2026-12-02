#!/bin/bash
set -euo pipefail
ROOT=/srv/guaraparipixel-online
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p /var/backups/guaraparipixel
chmod 700 /var/backups/guaraparipixel
tar -czf "/var/backups/guaraparipixel/pre-online-$STAMP.tar.gz" -C /srv/apps/guaraparipixel api site/vercel.json .github/workflows
if ! id gp-online >/dev/null 2>&1; then useradd --system --home "$ROOT" --shell /usr/sbin/nologin gp-online; fi
install -d -o gp-online -g gp-online -m 750 "$ROOT" "$ROOT/data"
install -o root -g gp-online -m 640 /tmp/gp-multiplayer.mjs "$ROOT/multiplayer.mjs"
install -o root -g gp-online -m 640 /tmp/gp-package.json "$ROOT/package.json"
cd "$ROOT"
npm install --omit=dev --ignore-scripts
chown -R root:gp-online "$ROOT/node_modules"
cat > /etc/systemd/system/guaraparipixel-online.service <<'UNIT'
[Unit]
Description=Guarapari Pixel persistent multiplayer
After=network.target
[Service]
User=gp-online
Group=gp-online
WorkingDirectory=/srv/guaraparipixel-online
Environment=PORT=5191
Environment=DATA_DIR=/srv/guaraparipixel-online/data
ExecStart=/usr/bin/node /srv/guaraparipixel-online/multiplayer.mjs
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/srv/guaraparipixel-online/data
MemoryMax=384M
CPUQuota=100%
LimitNOFILE=4096
UMask=0077
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now guaraparipixel-online.service
if ! command -v caddy >/dev/null; then apt-get install -y --no-install-recommends caddy; fi
cp -an /etc/caddy/Caddyfile "/var/backups/guaraparipixel/Caddyfile-$STAMP"
cat > /etc/caddy/Caddyfile <<'CADDY'
207-244-243-1.sslip.io {
  reverse_proxy 127.0.0.1:5191
  header X-Content-Type-Options nosniff
  header Referrer-Policy no-referrer
}
CADDY
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy
cat > /usr/local/sbin/guaraparipixel-backup <<'BACKUP'
#!/bin/bash
set -euo pipefail
umask 077
DEST=/var/backups/guaraparipixel
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
/usr/bin/node --input-type=module - "$DEST/city-$STAMP.sqlite" <<'JS'
import {DatabaseSync,backup} from 'node:sqlite';
const db=new DatabaseSync('/srv/guaraparipixel-online/data/city.sqlite');
await backup(db,process.argv[2]);db.close();
JS
find "$DEST" -maxdepth 1 -type f -name 'city-*.sqlite' -mtime +14 -delete
BACKUP
chmod 700 /usr/local/sbin/guaraparipixel-backup
cat > /etc/systemd/system/guaraparipixel-backup.service <<'UNIT'
[Unit]
Description=Consistent SQLite backup for Guarapari Pixel
[Service]
Type=oneshot
ExecStart=/usr/local/sbin/guaraparipixel-backup
UNIT
cat > /etc/systemd/system/guaraparipixel-backup.timer <<'UNIT'
[Unit]
Description=Hourly Guarapari Pixel backup
[Timer]
OnCalendar=hourly
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now guaraparipixel-backup.timer
/usr/local/sbin/guaraparipixel-backup
curl --fail --silent http://127.0.0.1:5191/api/saude
