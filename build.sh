#!/bin/sh
# Installs the requirements, builds the site and opens it in the browser.
set -e
cd "$(dirname "$0")"
. scripts/ensure-node.sh
npm ci
npm run aggregate || echo "Warning: feeds could not be updated; building without them."
npm run build
npx vite preview --open
