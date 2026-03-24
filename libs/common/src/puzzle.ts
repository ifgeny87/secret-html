export const RUSSIAN = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ';
export const HASH_SEEDS = [5381, 7919, 13331, 19937] as const;

// поля пазл-файла: список комбинаций
export const PUZZLE_FIELD_COMBOS = 'c';
// поля пазл-файла: список шифротекстов
export const PUZZLE_FIELD_ITEMS = 'i';
// поля пазл-файла: хеш кода редактора
export const PUZZLE_FIELD_EDITOR = 'e';

export interface DerivedKey {
	hex: string;
	bytes: number[];
}

// Хеш строится как конкатенация 4 djb2 с разными seed (128 бит в hex).
export function hash32(str: string): string {
	function djb2(s: string, seed: number): number {
		let h = seed >>> 0;
		for (let i = 0; i < s.length; i++) {
			h = (((h << 5) >>> 0) + h + s.charCodeAt(i)) >>> 0;
		}
		return h;
	}

	let result = '';
	for (let i = 0; i < HASH_SEEDS.length; i++) {
		result += djb2(str, HASH_SEEDS[i]).toString(16).padStart(8, '0');
	}
	return result;
}

// Производный ключ: 1000 раундов hash(h + phrase).
export function deriveKey(phrase: string): DerivedKey {
	let h = phrase;
	for (let i = 0; i < 1000; i++) {
		h = hash32(h + phrase);
	}
	const bytes: number[] = [];
	for (let i = 0; i < 32; i += 2) {
		bytes.push(parseInt(h.substring(i, i + 2), 16));
	}
	return { hex: h, bytes };
}

// RC4-drop3072: перед шифрованием/дешифрованием отбрасываем первые 3072 байта потока.
export function rc4(keyBytes: number[], data: Uint8Array): Uint8Array {
	const s: number[] = new Array(256);
	let j = 0;

	for (let i = 0; i < 256; i++) s[i] = i;
	for (let i = 0; i < 256; i++) {
		j = (j + s[i] + keyBytes[i % keyBytes.length]) & 255;
		const tmp = s[i];
		s[i] = s[j];
		s[j] = tmp;
	}

	let a = 0;
	let b = 0;
	for (let i = 0; i < 3072; i++) {
		a = (a + 1) & 255;
		b = (b + s[a]) & 255;
		const tmp = s[a];
		s[a] = s[b];
		s[b] = tmp;
	}

	const result = new Uint8Array(data.length);
	for (let i = 0; i < data.length; i++) {
		a = (a + 1) & 255;
		b = (b + s[a]) & 255;
		const tmp = s[a];
		s[a] = s[b];
		s[b] = tmp;
		result[i] = data[i] ^ s[(s[a] + s[b]) & 255];
	}
	return result;
}

// Шифротекст храним в base64 для компактного текстового JSON.
export function encrypt(text: string, keyBytes: number[]): string {
	const utf8Bytes = new TextEncoder().encode(text);
	return toBase64(rc4(keyBytes, utf8Bytes));
}

// Расшифровывает base64-шифротекст в UTF-8 строку.
export function decrypt(base64: string, keyBytes: number[]): string {
	return new TextDecoder().decode(rc4(keyBytes, fromBase64(base64)));
}

// Фраза секрета: четная длина 6..20, только русские буквы, без повторяющихся пар.
export function validateContentPhrase(phrase: string): string | null {
	if (phrase.length < 6 || phrase.length > 20 || phrase.length % 2 !== 0) {
		return 'фраза должна быть четной длины, от 6 до 20 символов';
	}
	for (let i = 0; i < phrase.length; i++) {
		if (RUSSIAN.indexOf(phrase[i]) === -1) {
			return 'фраза должна содержать только русские буквы';
		}
	}
	const seen: Record<string, true> = {};
	for (let i = 0; i < phrase.length; i += 2) {
		const pair = phrase.substring(i, i + 2);
		if (seen[pair]) return 'в фразе есть повторяющиеся пары: ' + pair;
		seen[pair] = true;
	}
	return null;
}

// Код редактора: четная длина и минимум 8 символов.
export function validateEditorPhrase(phrase: string): string | null {
	if (phrase.length < 8 || phrase.length % 2 !== 0) {
		return 'пароль редактора должен быть четной длины и минимум 8 символов';
	}
	for (let i = 0; i < phrase.length; i++) {
		if (RUSSIAN.indexOf(phrase[i]) === -1) {
			return 'пароль редактора должен содержать только русские буквы';
		}
	}
	return null;
}

// Генерирует случайную пару русских букв.
export function randomPair(): string {
	const a = RUSSIAN[Math.floor(Math.random() * RUSSIAN.length)];
	const b = RUSSIAN[Math.floor(Math.random() * RUSSIAN.length)];
	return a + b;
}

function toBase64(bytes: Uint8Array): string {
	if (typeof Buffer !== 'undefined') {
		return Buffer.from(bytes).toString('base64');
	}
	let binary = '';
	for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
	return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
	if (typeof Buffer !== 'undefined') {
		return new Uint8Array(Buffer.from(base64, 'base64'));
	}
	const binary = atob(base64);
	const out = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
	return out;
}
