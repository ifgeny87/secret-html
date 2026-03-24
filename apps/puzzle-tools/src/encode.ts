#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import {
	deriveKey,
	encrypt,
	PUZZLE_FIELD_COMBOS,
	PUZZLE_FIELD_EDITOR,
	PUZZLE_FIELD_ITEMS,
	randomPair,
	rc4,
	validateContentPhrase,
	validateEditorPhrase
} from '#common';

type SecretPair = {
	file: string;
	phrase: string;
};

const args = process.argv.slice(2);
// CLI-режим: читаем параметры и валидируем базовый формат вызова.
if (args.length < 4) {
	console.error('Использование: node encode.js <кол-во комбинаций> <выходной.json> [--editor-pass <фраза>] <файл1> <фраза1> [<файл2> <фраза2> ...]');
	console.error('Опционально: --editor-pass <фраза редактора>');
	console.error('Фраза: русские буквы, четная длина, 6-20 символов, без повторяющихся пар');
	process.exit(1);
}

const comboCountArg = Number.parseInt(args[0], 10);
const outputPath = path.resolve(args[1]);
let editorPass: string | null = null;
const pairArgs = args.slice(2);

// Опционально извлекаем пароль редактора из аргументов.
for (let i = 0; i < pairArgs.length; i++) {
	if (pairArgs[i] === '--editor-pass' || pairArgs[i] === '-e') {
		if (i + 1 >= pairArgs.length) {
			console.error('Ошибка: для --editor-pass нужно передать значение');
			process.exit(1);
		}
		editorPass = pairArgs[i + 1].toUpperCase();
		pairArgs.splice(i, 2);
		break;
	}
}

if (pairArgs.length < 2 || pairArgs.length % 2 === 1) {
	console.error('Использование: node encode.js <кол-во комбинаций> <выходной.json> [--editor-pass <фраза>] <файл1> <фраза1> [<файл2> <фраза2> ...]');
	process.exit(1);
}

const pairs: SecretPair[] = [];
for (let i = 0; i < pairArgs.length; i += 2) {
	pairs.push({ file: pairArgs[i], phrase: pairArgs[i + 1].toUpperCase() });
}

// Проверяем валидность всех фраз и их уникальность.
const phraseSet: Record<string, true> = {};
for (let i = 0; i < pairs.length; i++) {
	const err = validateContentPhrase(pairs[i].phrase);
	if (err) {
		console.error(`Ошибка (фраза "${pairs[i].phrase}"):`, err);
		process.exit(1);
	}
	if (phraseSet[pairs[i].phrase]) {
		console.error('Ошибка: фразы не должны повторяться. Дубликат:', pairs[i].phrase);
		process.exit(1);
	}
	phraseSet[pairs[i].phrase] = true;
}

if (editorPass) {
	// Код редактора валидируем отдельно: свои ограничения по длине.
	const editorErr = validateEditorPhrase(editorPass);
	if (editorErr) {
		console.error(`Ошибка в пароле редактора:`, editorErr);
		process.exit(1);
	}
	if (phraseSet[editorPass]) {
		console.error('Ошибка: пароль редактора не должен совпадать с фразами секретов');
		process.exit(1);
	}
}

const allPairsSet: Record<string, true> = {};
for (let i = 0; i < pairs.length; i++) {
	for (let j = 0; j < pairs[i].phrase.length; j += 2) {
		allPairsSet[pairs[i].phrase.substring(j, j + 2)] = true;
	}
}
const uniquePairList = Object.keys(allPairsSet);
const minCombos = uniquePairList.length + 3;

// Количество комбинаций не может быть меньше минимума по фразам.
if (!Number.isFinite(comboCountArg) || comboCountArg < minCombos) {
	console.error(`Ошибка: количество комбинаций должно быть не менее ${minCombos} (уникальных пар из фраз: ${uniquePairList.length}, плюс минимум 3 дополнительные)`);
	process.exit(1);
}

const combos = uniquePairList.slice();
const existing: Record<string, true> = {};
for (let i = 0; i < combos.length; i++) existing[combos[i]] = true;
// Добиваем пазл случайными уникальными парами до нужного количества.
while (combos.length < comboCountArg) {
	const pair = randomPair();
	if (!existing[pair]) {
		combos.push(pair);
		existing[pair] = true;
	}
}
for (let i = combos.length - 1; i > 0; i--) {
	const j = Math.floor(Math.random() * (i + 1));
	const tmp = combos[i];
	combos[i] = combos[j];
	combos[j] = tmp;
}

const items: string[] = [];
// Для каждого входного файла шифруем контент и сохраняем с префиксом хеша ключа.
for (let i = 0; i < pairs.length; i++) {
	let html: string;
	try {
		html = fs.readFileSync(path.resolve(pairs[i].file), 'utf-8');
	} catch (e) {
		const err = e as Error;
		console.error('Ошибка чтения файла:', pairs[i].file, err.message);
		process.exit(1);
	}
	const key = deriveKey(pairs[i].phrase);
	const base64 = encrypt(html, key.bytes);
	// Быстрая проверка корректности шифрования (расшифровка должна совпасть с исходником).
	const decCheck = new TextDecoder().decode(rc4(key.bytes, new Uint8Array(Buffer.from(base64, 'base64'))));
	if (decCheck !== html) {
		console.error('Ошибка верификации шифрования для', pairs[i].file);
		process.exit(1);
	}
	items.push(key.hex + base64);
}

const output: Record<string, string | string[]> = {
	[PUZZLE_FIELD_COMBOS]: combos.join(''),
	[PUZZLE_FIELD_ITEMS]: items
};
// В пазл добавляем хеш кода редактора только если код задан.
if (editorPass) output[PUZZLE_FIELD_EDITOR] = deriveKey(editorPass).hex;

try {
	fs.writeFileSync(outputPath, JSON.stringify(output), 'utf-8');
} catch (e) {
	const err = e as Error;
	console.error('Ошибка записи файла:', err.message);
	process.exit(1);
}

console.log('Комбинаций:', combos.length);
console.log('Секретов:', items.length);
console.log('Записано в', outputPath);
