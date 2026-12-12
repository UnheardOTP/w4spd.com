#!/bin/sh
# Build the site image and (re)start the container. Run on the Unraid server:
#   sh deploy.sh            (port 8088)
#   PORT=9000 sh deploy.sh
set -eu
cd "$(dirname "$0")"
PORT="${PORT:-8088}"

docker build --pull -t w4spd-site:latest .
docker rm -f w4spd-site >/dev/null 2>&1 || true
docker run -d \
  --name w4spd-site \
  --restart unless-stopped \
  -p "$PORT:80" \
  --label net.unraid.docker.webui="http://[IP]:[PORT:80]/" \
  w4spd-site:latest

echo "Running on port $PORT"
