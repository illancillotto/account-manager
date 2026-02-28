#!/bin/bash
set -eo pipefail

echo "[+] Starting Security Check for Vault Manager"

# Ensure tools are installed
if ! command -v cargo-audit &> /dev/null; then
    echo "[!] cargo-audit not found. Installing..."
    cargo install cargo-audit
fi

if ! command -v cargo-clippy &> /dev/null; then
    echo "[!] clippy not found. Installing..."
    rustup component add clippy
fi

echo "[+] Running cargo audit to check for CVEs in dependencies..."
cd src-tauri
cargo audit

echo "[+] Running security-focused clippy checks..."
# Deny common safety issues, unsafe blocks, and math overflows
cargo clippy --all-targets --all-features -- -D warnings \
    -D clippy::unwrap_used \
    -D clippy::expect_used \
    -D clippy::panic \
    -D unsafe_code

echo "[+] Running unit tests and property-based tests..."
cargo test

echo "[+] All security checks passed! \o/"
