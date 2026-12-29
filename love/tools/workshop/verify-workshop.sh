#!/bin/sh
set -eu
cd "$(dirname "$0")"
unset HOST
export CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
node launch-test.cjs
node workshop.cjs
node demo-test.cjs
