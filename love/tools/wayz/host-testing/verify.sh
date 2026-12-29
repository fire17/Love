#!/bin/sh
# All fixtures are synthetic. Keep this test suite independent of any live drive.
set -eu
cd "$(dirname "$0")"
mkdir -p tmp
export HOST="${HOST:-./wayz-host}"
node test.cjs
node extra.cjs
node heartbeat.cjs
node view-test.cjs
if test -n "${SITE:-}"; then
  node browser.cjs "$SITE"
fi
