#!/bin/zsh

cd -- "${0:A:h}/../.." || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"

web_url='http://127.0.0.1:4174/'

platform_ready() {
  local response
  response=$(/usr/bin/curl -fsS --max-time 1 "${web_url}api/platform/health" 2>/dev/null) || return 1
  [[ $response == *'"application":"moksha-plataforma"'* && $response == *'"ready":true'* ]]
}

open_safari() {
  /usr/bin/open -a Safari "$web_url"
}

if platform_ready; then
  open_safari
  exit $?
fi

# Serialize startup if the launcher is opened twice while Moksha is loading.
mkdir -p .local-data || exit 1
zmodload zsh/system || exit 1
lock_file='.local-data/launcher-macos.lock'
touch "$lock_file" || exit 1
if ! zsystem flock -t 25 -f launcher_lock "$lock_file"; then
  print -u2 'Moksha todavía se está iniciando. Intenta abrirla de nuevo.'
  exit 1
fi

if platform_ready; then
  open_safari
  exit $?
fi

for port in 4173 4174 4310; do
  if /usr/sbin/lsof -nP -tiTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    print -u2 "El puerto $port ya está en uso y Moksha no está lista. Revisa el servicio que ocupa ese puerto."
    exit 1
  fi
done

node_bin=''
for candidate in "$(command -v node)" '/opt/homebrew/bin/node' '/usr/local/bin/node' '/Applications/ChatGPT.app/Contents/Resources/node'; do
  if [[ -x $candidate ]] && "$candidate" -e 'process.exit(Number(process.versions.node.split(".")[0]) < 24 ? 1 : 0)' 2>/dev/null; then
    node_bin=$candidate
    break
  fi
done

if [[ -z $node_bin ]]; then
  print -u2 'Se necesita Node.js 24 o posterior para abrir Moksha.'
  exit 1
fi

"$node_bin" scripts/dev.mjs &
platform_pid=$!
stop_platform() {
  kill -INT "$platform_pid" 2>/dev/null
  wait "$platform_pid" 2>/dev/null
}
trap 'stop_platform; exit 0' INT HUP TERM

for attempt in {1..80}; do
  if platform_ready; then
    zsystem flock -u "$launcher_lock"
    print 'Moksha está lista. Deja esta ventana abierta mientras la usas.'
    open_safari
    wait "$platform_pid"
    exit $?
  fi
  kill -0 "$platform_pid" 2>/dev/null || break
  sleep 0.25
done

print -u2 'La web y el CMR no terminaron de conectarse. Revisa los mensajes anteriores.'
stop_platform
exit 1
