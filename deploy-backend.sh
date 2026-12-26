#!/usr/bin/env bash
set -euo pipefail

# Usage: ./deploy-backend.sh
# Prerequisites: Docker and Docker Compose installed on the server.
# Copy .env.example to .env and fill in real values before running.

if [ ! -f .env ]; then
  echo "Error: .env file not found. Copy .env.example to .env and fill in values."
  exit 1
fi

# Load .env
set -a
source .env
set +a

# Build and start
docker compose build --no-cache
docker compose up -d

# Wait for backend to be ready
echo "Waiting for backend to start..."
for i in {1..30}; do
  if curl -sf http://localhost:8080/actuator/health >/dev/null 2>&1; then
    echo "Backend is up at http://localhost:8080"
    exit 0
  fi
  sleep 2
done
echo "Backend did not become healthy in time. Check logs with: docker compose logs backend"
exit 1