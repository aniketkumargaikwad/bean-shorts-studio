#!/usr/bin/env bash
# Show the encrypted log of a posting run (key: POST_LOG_KEY in .env).  Usage: tools/read_post_log.sh [run id, default latest]
set -euo pipefail
cd "$(dirname "$0")/.."
R=${1:-$(gh run list -w post.yml -L 1 --json databaseId --jq '.[0].databaseId')}
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
gh run download "$R" -n log -D "$D"
export POST_LOG_KEY="$(sed -n 's/^POST_LOG_KEY=//p' .env | tr -d '\r')"
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:POST_LOG_KEY -in "$D/post.log.enc"
