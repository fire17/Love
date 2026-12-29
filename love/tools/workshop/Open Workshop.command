#!/bin/zsh
# The native host chooses an ephemeral loopback port and creates the journal.
set -eu
cd "${0:A:h}"
umask 077
mkdir -p sandbox
if [[ -L sandbox || -L site || ! -f site/workshop.html || ! -x ./wayz-lab ]]; then
  echo 'Keep the launcher, site and native Wayz host together.' >&2
  exit 1
fi
coproc "$PWD/wayz-lab" "$PWD/site"
pid=$!
trap 'kill -TERM "$pid" 2>/dev/null || true' EXIT
trap 'exit 0' INT TERM HUP
read -r -p origin || exit 1
[[ "$origin" = http://127.0.0.1:<-> ]] || exit 1
print -r -- "$origin/workshop"
print -r -- "Open this address in your browser. Press Control-C to stop the workshop."
if [[ "${WAYZ_NO_OPEN:-}" != 1 ]]; then /usr/bin/open "$origin/workshop" || true; fi
wait "$pid"
