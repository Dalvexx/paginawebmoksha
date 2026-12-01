#!/bin/bash
set -euo pipefail

cd -- "$(dirname -- "$0")/.."
export PATH="$HOME/.local/bin:/Applications/GitHub Desktop.app/Contents/Resources/app/git/libexec/git-core:$PATH"
export GIT_TERMINAL_PROMPT=0

origin='https://github.com/Dalvexx/paginawebmoksha.git'
branch='refs/heads/main'
if [[ $(git remote get-url origin) != "$origin" || $(git remote get-url --push --all origin) != "$origin" ]]; then
  echo 'El remoto origin de Moksha cambió. Se omitió la sincronización.' >&2
  exit 1
fi

local_head=$(git rev-parse --verify "$branch")
remote_ref=$(git ls-remote --exit-code origin "$branch")
remote_head=${remote_ref%%$'\t'*}
if [[ $local_head == "$remote_head" ]]; then
  exit 0
fi

if ! git merge-base --is-ancestor "$remote_head" "$local_head"; then
  echo 'main en GitHub avanzó fuera de esta copia. Revisa el historial antes de sincronizar.' >&2
  exit 1
fi

commits=$(git rev-list "$remote_head..$local_head")
while IFS= read -r commit; do
  trailer=$(git show -s --format='%(trailers:key=Moksha-Auto-Push,valueonly)' "$commit")
  if [[ $trailer != 'yes' ]]; then
    echo "El commit $commit requiere revisión antes de publicarse automáticamente." >&2
    exit 1
  fi
done <<< "$commits"

if [[ $(gh api --hostname github.com user --jq .login) != 'Dalvexx' ]]; then
  echo 'GitHub necesita una sesión autorizada de Dalvexx.' >&2
  exit 1
fi

git -c credential.helper= -c 'credential.helper=!gh auth git-credential' \
  push origin "$local_head:$branch"
