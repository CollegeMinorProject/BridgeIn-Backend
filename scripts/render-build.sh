#!/usr/bin/env bash
set -euo pipefail
npm ci --include=dev --no-audit
npm run build
client=$(mktemp -d)
git clone --depth 1 --branch main https://github.com/CollegeMinorProject/BridgeIn-Client.git "$client"
(
  cd "$client"
  # Only the public OAuth client ID belongs in the browser build.
  export VITE_GOOGLE_CLIENT_ID="${GOOGLE_CLIENT_ID:?Missing Google client ID}"
  env -i HOME="$HOME" PATH="$PATH" npm ci --include=dev --legacy-peer-deps --no-audit
  env -i HOME="$HOME" PATH="$PATH" VITE_GOOGLE_CLIENT_ID="$VITE_GOOGLE_CLIENT_ID" npm run build
)
mkdir -p dist/client
cp -R "$client/dist/." dist/client/
