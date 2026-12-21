#!/usr/bin/env bash
# Сборка и публикация dist в ветку gh-pages (GitHub Pages).
# Сайт: https://dzmitryzh-DZ.github.io/goalie-stats-pro/
# Нужны права push в репозиторий: git credential helper, SSH-ключ или токен.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO_URL="${REPO_URL:-https://github.com/dzmitryzh-DZ/goalie-stats-pro.git}"

npm run build
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
cp -r dist/. "$WORK/"
cd "$WORK"
git init -q
git checkout -q -b gh-pages
git add -A
git -c user.name="dzmitryzh-DZ" -c user.email="315515636+dzmitryzh-DZ@users.noreply.github.com" commit -q -m "deploy: $(date -u +%Y-%m-%dT%H:%MZ)"
git push -f "$REPO_URL" gh-pages
echo "✓ опубликовано: $REPO_URL → gh-pages"
