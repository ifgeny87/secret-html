#!/bin/bash
#----------------------------------------------------------------
# Скрипт запускает тесты
#----------------------------------------------------------------
set -euo pipefail
ROOT_DIR="$(cd "$(dirname -- "$0")/../../.." && pwd)"
cd "${ROOT_DIR}"

# папка с временными файлами будет удалена после успешного прохождения теста
CLEANUP=true
node env/01-development/tests/run-tests.js env/01-development/.test-data $CLEANUP
