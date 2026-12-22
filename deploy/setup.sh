#!/usr/bin/env bash
# Astra + Hysteria2 masquerade installer for Ubuntu 22.04/24.04 or Debian 12 (run as root).
# Usage:
#   sudo bash deploy/setup.sh your.domain.com you@email.com [vpn_password]
set -euo pipefail

DOMAIN="${1:-}"
EMAIL="${2:-}"
PASSWORD="${3:-}"

if [[ -z "$DOMAIN" || -z "$EMAIL" ]]; then
  echo "Usage: sudo bash deploy/setup.sh <domain> <email> [vpn_password]"
  exit 1
fi

if [[ "$EUID" -ne 0 ]]; then
  echo "Please run as root (or with sudo)."
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
APP_DIR="/opt/astra"

if [[ -z "$PASSWORD" ]]; then
  PASSWORD="$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))' 2>/dev/null || openssl rand -hex 24)"
fi

echo "==> 1/6 Installing system packages (python3, curl, Node.js 22)..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y python3 python3-venv python3-pip curl ca-certificates ufw openssl

if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]]; then
  ARCH="$(uname -m)"
  case "$ARCH" in
    x86_64) NODE_ARCH="linux-x64" ;;
    aarch64|arm64) NODE_ARCH="linux-arm64" ;;
    *) echo "Unsupported architecture: $ARCH"; exit 1 ;;
  esac
  NODE_VER="v22.14.0"
  curl -fsSL "https://nodejs.org/dist/${NODE_VER}/node-${NODE_VER}-${NODE_ARCH}.tar.xz" -o /tmp/node.tar.xz
  tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1
  rm -f /tmp/node.tar.xz
fi

echo "==> 2/6 Copying project to $APP_DIR..."
mkdir -p "$APP_DIR"
tar --exclude='./.venv' --exclude='./frontend/node_modules' --exclude='./frontend/.angular' \
    --exclude='./frontend/dist' --exclude='./data' --exclude='./.git' \
    -cf - -C "$SRC_DIR" . | tar -xf - -C "$APP_DIR"

echo "==> 3/6 Building Angular production bundle & Python venv..."
cd "$APP_DIR"
python3 -m venv .venv
.venv/bin/pip install --upgrade pip >/dev/null
.venv/bin/pip install -r requirements.txt
npm --prefix frontend install --no-fund --no-audit
npm --prefix frontend run build

if ! id -u astra >/dev/null 2>&1; then
  useradd -r -s /usr/sbin/nologin -d "$APP_DIR" astra
fi
mkdir -p "$APP_DIR/data"
chown -R astra:astra "$APP_DIR"

echo "==> 4/6 Installing Hysteria2 (official script if not installed)..."
if ! command -v hysteria >/dev/null 2>&1; then
  bash <(curl -fsSL https://get.hy2.sh/)
fi
mkdir -p /etc/hysteria

python3 - "$APP_DIR/deploy/hysteria2.yaml" "$DOMAIN" "$EMAIL" "$PASSWORD" <<'PY'
import sys
from pathlib import Path

src, domain, email, password = sys.argv[1:5]
text = Path(src).read_text(encoding="utf-8")
text = text.replace("__DOMAIN__", domain).replace("__EMAIL__", email).replace("__PASSWORD__", password)
out = Path("/etc/hysteria/config.yaml")
out.write_text(text, encoding="utf-8")
PY
chmod 600 /etc/hysteria/config.yaml

# Render client config file for convenience
python3 - "$APP_DIR/deploy/client.yaml" "$DOMAIN" "$PASSWORD" <<'PY'
import sys
from pathlib import Path

src, domain, password = sys.argv[1:4]
text = Path(src).read_text(encoding="utf-8").replace("__DOMAIN__", domain).replace("__PASSWORD__", password)
out = Path("/root/astra-client.yaml")
out.write_text(text, encoding="utf-8")
PY
chmod 600 /root/astra-client.yaml

echo "==> 5/6 Configuring systemd and firewall rules..."
cp "$APP_DIR/deploy/astra-site.service" /etc/systemd/system/astra-site.service
systemctl daemon-reload

# Open ports if ufw is present (allow SSH first to avoid lockout)
if command -v ufw >/dev/null 2>&1; then
  ufw allow OpenSSH >/dev/null 2>&1 || true
  ufw allow 80/tcp >/dev/null 2>&1 || true
  ufw allow 443/tcp >/dev/null 2>&1 || true
  ufw allow 443/udp >/dev/null 2>&1 || true
fi

systemctl enable astra-site >/dev/null 2>&1
systemctl restart astra-site
systemctl enable hysteria-server >/dev/null 2>&1
systemctl restart hysteria-server

sleep 3

echo "==> 6/6 Status check..."
systemctl --no-pager --full status astra-site | head -n 12 || true
systemctl --no-pager --full status hysteria-server | head -n 12 || true
curl -fsS http://127.0.0.1:8000/api/health && echo "" || echo "WARN: local site check failed, run: journalctl -u astra-site -n 50"

cat <<EOF

============================================================
 Astra + Hysteria2 masquerade deployed!
============================================================
  Website (public):   https://${DOMAIN}/
  Local site health:  http://127.0.0.1:8000/api/health
  Swagger /docs:      disabled in masquerade mode (ASTRA_EXPOSE_DOCS=0)

  VPN server:         ${DOMAIN}:443
  VPN password:       ${PASSWORD}

  Connection URI (import into Hiddify / Throne / v2rayN / Streisand):
  hysteria2://${PASSWORD}@${DOMAIN}:443/?sni=${DOMAIN}#Astra-VPN

  Official client config saved at: /root/astra-client.yaml

  NOTE: Make sure ports TCP 80, TCP 443 and UDP 443 are also open
  in your hosting provider's firewall / security group (AWS SG, Hetzner, etc.).
============================================================
EOF
