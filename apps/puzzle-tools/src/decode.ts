#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import {
	decrypt,
	deriveKey,
	PUZZLE_FIELD_COMBOS,
	PUZZLE_FIELD_ITEMS
} from '#common';

const args = process.argv.slice(2);
// CLI-режим: ожидаем пазл и пары (фраза -> выходной файл).
if (args.length < 3 || args.length % 2 !== 1) {
	console.error('Использование: node decode.js <пазл-файл.json> <фраза1> <выход1> [<фраза2> <выход2> ...]');
	process.exit(1);
}

const puzzlePath = path.resolve(args[0]);
let json: { [key: string]: unknown };
try {
	json = JSON.parse(fs.readFileSync(puzzlePath, 'utf-8')) as { [key: string]: unknown };
} catch (e) {
	const err = e as Error;
	console.error('Ошибка чтения пазл-файла:', err.message);
	process.exit(1);
}

const rawCombos = json[PUZZLE_FIELD_COMBOS];
const rawItems = json[PUZZLE_FIELD_ITEMS];

if (typeof rawCombos !== 'string' || !Array.isArray(rawItems)) {
	console.error('Ошибка: в пазл-файле должны быть поля c (строка) и i (массив строк)');
	process.exit(1);
}

const items = rawItems as unknown[];
// Для каждой фразы ищем совпадающий секрет по хешу ключа и расшифровываем его.
for (let i = 1; i < args.length; i += 2) {
	const phrase = args[i].toUpperCase();
	const outPath = path.resolve(args[i + 1]);
	const key = deriveKey(phrase);

	let found: string | null = null;
	for (let j = 0; j < items.length; j++) {
		const item = items[j];
		if (typeof item === 'string' && item.length >= 32 && item.substring(0, 32) === key.hex) {
			found = item;
			break;
		}
	}

	if (!found) {
		// Если хеш не найден, значит фраза не подходит ни к одному item.
		console.error('Ошибка: кодовая фраза не подходит для одного из секретов');
		process.exit(1);
	}

	let content: string;
	try {
		content = decrypt(found.substring(32), key.bytes);
	} catch (e) {
		const err = e as Error;
		console.error('Ошибка расшифровки:', err.message);
		process.exit(1);
	}

	try {
		fs.writeFileSync(outPath, content, 'utf-8');
	} catch (e) {
		const err = e as Error;
		console.error('Ошибка записи файла', outPath + ':', err.message);
		process.exit(1);
	}

	console.log('Расшифровано в', outPath);
}
