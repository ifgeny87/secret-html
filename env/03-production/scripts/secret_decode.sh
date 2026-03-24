#!/bin/bash
#----------------------------------------------------------------
# Скрипт расшифровывает секретный контент
# 1. Выполняет расшифровку файла из html-static/secret-puzzle.json
# 2. Генерирует файл из html-static/secret-puzzle.json в output.html
#----------------------------------------------------------------
set -euo pipefail
WORK_DIR="$(cd "$(dirname -- "$0")/.." && pwd)"
BUILD_DIR="$(cd "$(dirname -- "$0")/../../../build" && pwd)"
cd "${WORK_DIR}"

mkdir -p .test-data

node $BUILD_DIR/puzzle-tools/decode.js output/secret-puzzle.json \
  КОВРИК .test-data/output1.html

echo -e "========================\nВывод output1.html\n------------------------"
cat .test-data/output1.html && rm .test-data/output1.html

rmdir .test-data || echo 'Удалить папку .test-data не удалось, может там есть другие файлы'
