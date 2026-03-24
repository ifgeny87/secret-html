export interface AppInfo {
	name: string;
	version: string;
}

// Формирует объект с базовой информацией о приложении.
export function createAppInfo(name: string, version: string): AppInfo {
	return {
		name,
		version
	};
}

// Нормализует фразу: верхний регистр и удаление пробелов.
export function normalizePhrase(value: string): string {
	return value.toUpperCase().replace(/\s+/g, '');
}

export * from './puzzle';
