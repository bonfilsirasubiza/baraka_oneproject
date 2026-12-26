#!/usr/bin/env bash
set -euo pipefail

# Run this on a fresh Ubuntu/Debian VPS as root or with sudo.
# It installs Docker, Docker Compose, and starts the backend + Postgres.

echo "=== Updating system ==="
apt-get update -y
apt-get install -y ca-certificates curl gnupg

echo "=== Installing Docker ==="
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
chmod a+r /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  tee /etc/apt/sources.list.d/docker.list > /dev/null
apt-get update -y
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

echo "=== Enabling Docker ==="
systemctl enable --now docker

echo "=== Opening firewall ports ==="
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 8080/tcp
ufw --force enable

echo "=== Done. Next steps: ==="
echo "1. Copy the project folder to this server."
echo "2. cp .env.example .env and fill in real values."
echo "3. ./deploy-backend.sh"