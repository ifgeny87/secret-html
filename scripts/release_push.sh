#!/usr/bin/env bash
set -euo pipefail

# Подготовка и публикация релиза в GitHub.
# Версия: последний git-тег (v*), patch увеличивается на 1. Если тегов нет — v1.0.0.
# Использование: ./github-release.sh [TAG — опционально, иначе следующий patch после последнего тега]
# Окружение: GH_TOKEN, OWNER, REPO (обязательны).

GH_TOKEN=${GH_TOKEN:-}
OWNER=${OWNER:-"ifgeny87"}
REPO=${REPO:-"secret-html"}
DIST_DIR=${DIST_DIR:-"dist"}

# проверка обязательных переменных
if [[ -z "${GH_TOKEN}" || -z "${OWNER}" || -z "${REPO}" ]]; then
	echo "Ошибка: задайте переменные GH_TOKEN, OWNER и REPO." >&2
	exit 1
fi

# определение версии будущего релиза
if [[ -n "${1}" ]]; then
	TAG="${1}"
else
	latestTag="$(git tag -l 'v*' 2>/dev/null | sort -V | tail -1)"
	if [[ -z "${latestTag}" ]]; then
		TAG="v1.0.0"
	else
		# увеличиваем patch версию (example: v1.0.5 -> v1.0.6)
		ver="${latestTag#v}"
		major="${ver%%.*}"
		rest="${ver#*.}"
		minor="${rest%%.*}"
		patch="${rest#*.}"
		[[ "${patch}" == "${rest}" ]] && patch=0
		patch=$((patch + 1))
		TAG="v${major}.${minor}.${patch}"
	fi
fi
echo "Версия будущего релиза: ${TAG}"

export GH_TOKEN

# аргументы для создания релиза
RELEASE_ARGS=(
	"${TAG}"
	--repo "${OWNER}/${REPO}"
	--title "Release ${TAG}"
	--notes "Release ${TAG}"
)

# добавление файлов из DIST_DIR в релиз
if [[ -d "${DIST_DIR}" ]]; then
	shopt -s nullglob
	distFiles=("${DIST_DIR}"/*)
	shopt -u nullglob
	if [[ ${#distFiles[@]} -gt 0 ]]; then
		echo "Добавление файлов из ${DIST_DIR}/ в релиз..."
		RELEASE_ARGS+=("${distFiles[@]}")
	fi
fi

echo "Создание и публикация релиза ${TAG}..."
gh release create "${RELEASE_ARGS[@]}"

echo ""
echo "Релиз опубликован: https://github.com/${OWNER}/${REPO}/releases/tag/${TAG}"
