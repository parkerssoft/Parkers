#!/usr/bin/env bash
# Updates the live website + backend on the EC2 server from GitHub.
# Usage (on the server):  bash ~/parkers/scripts/deploy-ec2.sh
# Touches only the website (folder ~/parkers, service parkers-api); the CRM, nginx and its database are not involved.
set -euo pipefail

export PATH=/opt/node24/bin:$PATH
cd "$(dirname "$0")/.."

echo "1/5 Getting the latest code..."
git pull --ff-only

echo "2/5 Installing packages..."
npm ci --no-audit --no-fund

echo "3/5 Updating the database (adds new tables/columns; existing data is kept)..."
npm run db:migrate

echo "4/5 Building the website..."
npm run build

echo "5/5 Restarting the backend..."
sudo systemctl restart parkers-api
sleep 3
if systemctl is-active --quiet parkers-api; then
  echo "Done: parkers-api is running. Version: $(git log -1 --format='%h %s')"
else
  echo "parkers-api did not start. Last log lines:"
  sudo journalctl -u parkers-api -n 30 --no-pager
  exit 1
fi
