import { ComboEntry, SecretItem } from '../types';

export const COLORS = ['#00cc33', '#33aa55', '#228844', '#55bb66', '#11aa44', '#44cc77', '#339966', '#22bb55', '#00aa33'];

// Возвращает новую перемешанную копию массива.
export function shuffle<T>(arr: T[]): T[] {
	const result = arr.slice();
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		const t = result[i];
		result[i] = result[j];
		result[j] = t;
	}
	return result;
}

// Обрезает длинный item для отображения в панели редактора.
export function truncateItem(raw: string): string {
	if (raw.length <= 48) return raw;
	return raw.substring(0, 32) + '...' + raw.substring(raw.length - 16);
}

// Генерирует координаты/стили слогов для экрана пазла.
export function buildPuzzleEntries(nextCombos: string[]): ComboEntry[] {
	const shuffled = shuffle(nextCombos);
	const count = shuffled.length;
	const cols = window.innerWidth <= 400 ? 3 : window.innerWidth <= 600 ? 4 : 5;
	const rows = Math.ceil(count / cols);
	const cellW = 96 / cols;
	const cellH = 82 / rows;
	const cells: Array<{ col: number; row: number }> = [];
	for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({ col: c, row: r });
	const shuffledCells = shuffle(cells);
	const list: ComboEntry[] = [];
	for (let i = 0; i < count; i++) {
		const cell = shuffledCells[i];
		list.push({
			value: shuffled[i],
			x: 2 + cell.col * cellW + Math.random() * Math.max(1, cellW - 10),
			y: 2 + cell.row * cellH + Math.random() * Math.max(1, cellH - 6),
			angle: Math.round((Math.random() * 20 - 10) * 10) / 10,
			color: COLORS[Math.floor(Math.random() * COLORS.length)],
			lower: Math.random() > 0.5
		});
	}
	return list;
}

// Нормализует items из пазл-файла.
export function parseItems(rawItems: unknown): SecretItem[] {
	if (Array.isArray(rawItems)) {
		return rawItems.map((it) => {
			if (typeof it === 'string' && it.length >= 32) return { raw: it, k: it.substring(0, 32), d: it.substring(32) };
			if (it && typeof it === 'object') {
				const obj = it as { k?: unknown; d?: unknown };
				if (typeof obj.k === 'string' && typeof obj.d === 'string') return { raw: obj.k + obj.d, k: obj.k, d: obj.d };
			}
			throw new Error('Некорректный формат пазл-файла (item: строка или {k,d})');
		});
	}
	throw new Error('Некорректный формат пазл-файла (ожидается i: массив)');
}
