#!/bin/bash
set -e

echo "[+] Building Vault Manager AppImage"

# Ensure frontend is built properly via next.js static export
echo "[+] Building frontend (Next.js out/ directory)"
npm run build

echo "[+] Removing developer tools and applying Cargo release optimizations"
# The Tauri CLI handles AppImage bundling through tauri.conf.json natively
# This expects `tauri.conf.json` -> bundle -> targets: ["appimage"]

cd src-tauri
# Security profile overrides: LTO true, opt-level 3, panic abort
export CARGO_PROFILE_RELEASE_LTO=true
export CARGO_PROFILE_RELEASE_OPT_LEVEL=3
export CARGO_PROFILE_RELEASE_PANIC=abort

# Compile
npx tauri build --target x86_64-unknown-linux-gnu

echo "[+] Build complete!"
echo "Find your AppImage in src-tauri/target/release/bundle/appimage/"
