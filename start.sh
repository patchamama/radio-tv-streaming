#!/bin/sh
# Serves the latest build and opens it in the browser.
set -e
cd "$(dirname "$0")"
if [ ! -f dist/index.html ] || [ ! -d node_modules ]; then
  echo "No build found. Running build.sh first."
  exec ./build.sh
fi
. scripts/ensure-node.sh
npx vite preview --open
