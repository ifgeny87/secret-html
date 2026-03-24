#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD_DIR="${ROOT_DIR}/build"

rm -rf "${BUILD_DIR}"
mkdir -p "${BUILD_DIR}"

echo "Building frontend..."
npm --prefix "${ROOT_DIR}" run build:frontend

echo "Building CLI tools..."
npm --prefix "${ROOT_DIR}" run build:tools

echo "Build complete: ${BUILD_DIR}"
