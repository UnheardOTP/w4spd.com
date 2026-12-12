#!/bin/sh
# Build the images and (re)start the containers. Run on the Unraid server:
#   sh deploy.sh            (port 8088)
#   PORT=9000 sh deploy.sh
set -eu
cd "$(dirname "$0")"
PORT="${PORT:-8088}"

docker build --pull -t w4spd-site:latest .
docker build --pull -t w4spd-contact:latest contact

docker network inspect w4spd-net >/dev/null 2>&1 || docker network create w4spd-net >/dev/null

# The contact form's mail settings live in .env (see .env.example)
ENV_FILE=""
if [ -f .env ]; then
  ENV_FILE="--env-file .env"
else
  echo "No .env file: the site will run, but the contact form cannot send."
fi
docker rm -f w4spd-contact >/dev/null 2>&1 || true
docker run -d \
  --name w4spd-contact \
  --restart unless-stopped \
  --network w4spd-net \
  $ENV_FILE \
  w4spd-contact:latest

docker rm -f w4spd-stats >/dev/null 2>&1 || true
docker run -d \
  --name w4spd-stats \
  --restart unless-stopped \
  --network w4spd-net \
  -p 8089:8080 \
  -v w4spd-stats:/home/goatcounter/goatcounter-data \
  arp242/goatcounter:2.7

docker rm -f w4spd-site >/dev/null 2>&1 || true
docker run -d \
  --name w4spd-site \
  --network w4spd-net \
  --restart unless-stopped \
  -p "$PORT:80" \
  --label net.unraid.docker.webui="http://[IP]:[PORT:80]/" \
  w4spd-site:latest

echo "Running on port $PORT"
