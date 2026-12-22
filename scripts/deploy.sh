#!/usr/bin/env bash
# Ship out/release.tgz (built elsewhere: dist, prisma, node_modules/.prisma) to the server.
# Refuses schema changes that drop anything. Rollback: docker tag citypulse-api:previous citypulse-api:latest and up -d.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "commit first"; exit 1; }
H=$(git rev-parse --short HEAD)
ssh botferma 'rm -rf /opt/citypulse-api/.release && mkdir -p /opt/citypulse-api/.release'
scp -q out/release.tgz Dockerfile.release botferma:/opt/citypulse-api/.release/
git archive HEAD src prisma test scripts README.md Dockerfile.release package.json | ssh botferma 'cd /opt/citypulse-api && tar x'
ssh botferma H="$H" bash -s <<'S'
set -euo pipefail
cd /opt/citypulse-api/.release && tar xzf release.tgz
docker build -q --build-arg BASE=citypulse-api:pre-1222 -f Dockerfile.release -t "citypulse-api:$H" . >/dev/null
cd .. ; NET=$(docker inspect citypulse-api --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}}{{end}}')
SQL=$(docker run --rm --network "$NET" --env-file .env "citypulse-api:$H" npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script 2>/dev/null)
if grep -iE 'DROP (TABLE|COLUMN|TYPE|INDEX)' <<<"$SQL"; then echo "schema change drops data, stopped"; exit 9; fi
docker tag citypulse-api:latest citypulse-api:previous
docker tag "citypulse-api:$H" citypulse-api:latest
docker compose -p citypulse -f docker-compose.prod.yml up -d --no-build --no-deps api 2>&1 | tail -1
for _ in $(seq 1 40); do s=$(docker inspect -f '{{.State.Health.Status}}' citypulse-api); [ "$s" = healthy ] && break; sleep 2; done
echo "$H" > .deployed-commit; echo "health: $s, commit $H"
S
