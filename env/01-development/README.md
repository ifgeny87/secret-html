# env/01-development

Dev-окружение для работы с пазл-файлом и тестами.

## Запуск тестов

```bash
bash env/01-development/scripts/tests_run.sh
```

Что делает скрипт:

- переходит в корень репозитория;
- запускает `env/01-development/tests/run-tests.js`;
- перед тестами автоматически собирает `puzzle-tools` (`npm run build:tools`).

## Шифрование пазл-файла

```bash
bash env/01-development/scripts/secret_encode.sh
```

Скрипт:

- собирает `puzzle-tools`;
- запускает `build/puzzle-tools/encode.js`;
- берет input из `env/01-development/input/*`;
- пишет пазл в `html-static/secret-puzzle.json`.

## Расшифрование пазл-файла

```bash
bash env/01-development/scripts/secret_decode.sh
```

Скрипт:

- собирает `puzzle-tools`;
- запускает `build/puzzle-tools/decode.js`;
- читает `html-static/secret-puzzle.json`;
- пишет результат в `env/01-development/output*.html`.
