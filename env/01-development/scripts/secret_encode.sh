#!/bin/bash
#----------------------------------------------------------------
# Скрипт шифрует секретный контент
# 1. Выполняет шифрование файла из input/input_example.html
# 2. Генерирует секретный контент в html-static/secret-puzzle.json
#----------------------------------------------------------------
set -euo pipefail
WORK_DIR="$(cd "$(dirname -- "$0")/.." && pwd)"
BUILD_DIR="$(cd "$(dirname -- "$0")/../../../build" && pwd)"
cd "${WORK_DIR}"

node $BUILD_DIR/puzzle-tools/encode.js 11 output/secret-puzzle.json \
  --editor-pass ВЛАДИМИР \
  input/input_example_1.html ПРИВЕТ \
  input/input_example_2.html СЕКРЕТ \
  input/input_example_3.html СОЛНЦЕ

node $BUILD_DIR/puzzle-tools/encode.js 20 output/puzzleA.json \
  input/input_example_A.html АБВГДЕ
