import React, { useEffect, useState } from 'react';
import { ContentView } from './components/ContentView';
import { EditorFormView } from './components/EditorFormView';
import { EditorPanel } from './components/EditorPanel';
import { PuzzleView } from './components/PuzzleView';
import {
	decrypt,
	deriveKey,
	PUZZLE_FIELD_COMBOS,
	PUZZLE_FIELD_EDITOR,
	PUZZLE_FIELD_ITEMS
} from '#common';
import { buildPuzzleEntries, parseItems } from './lib/puzzle';
import { ComboEntry, FormMode, SecretItem, ViewMode } from './types';

const STORAGE_KEY = 'sk';
const EDITOR_MODE_KEY = 'editor-mode';
const DEFAULT_PUZZLE_FILE = 'secret-puzzle.json';
const PUZZLE_NOT_FOUND_TEXT = 'Puzzle not found';

// Возвращает имя пазл-файла из search-строки или значение по умолчанию.
function resolvePuzzleFileName(): string {
	const rawSearch = window.location.search;
	if (!rawSearch || rawSearch === '?') return DEFAULT_PUZZLE_FILE;
	const candidate = rawSearch.slice(1).trim();
	return candidate || DEFAULT_PUZZLE_FILE;
}

export function App(): React.ReactElement {
	const [mode, setMode] = useState<ViewMode>('loading');
	const [error, setError] = useState('');
	const [combos, setCombos] = useState<string[]>([]);
	const [comboSet, setComboSet] = useState<Record<string, true>>({});
	const [entries, setEntries] = useState<ComboEntry[]>([]);
	const [used, setUsed] = useState<boolean[]>([]);
	const [word, setWord] = useState('');
	const [items, setItems] = useState<SecretItem[]>([]);
	const [editorKeyHex, setEditorKeyHex] = useState('');
	const [editorMode, setEditorMode] = useState(false);
	const [contentHtml, setContentHtml] = useState('');
	const [formMode, setFormMode] = useState<FormMode>('create');
	const [formText, setFormText] = useState('');
	const [formPhrase, setFormPhrase] = useState('');

	useEffect(() => {
		// Экспортируем вспомогательные функции в window для legacy-контента.
		const copy = (e: HTMLElement): void => {
			navigator.clipboard.writeText(e.innerHTML).catch(() => window.alert('Ошибка при копировании'));
		};
		const open = (e: HTMLElement): void => {
			window.open(e.innerHTML, '_blank');
		};
		(window as unknown as { copyme: (e: HTMLElement) => void; openme: (e: HTMLElement) => void }).copyme = copy;
		(window as unknown as { copyme: (e: HTMLElement) => void; openme: (e: HTMLElement) => void }).openme = open;
	}, []);

	// Сбрасывает состояние пазла к начальному.
	function resetPuzzle(nextCombos: string[]): void {
		setEntries(buildPuzzleEntries(nextCombos));
		setUsed(new Array(nextCombos.length).fill(false));
		setWord('');
		setMode('puzzle');
	}

	useEffect(() => {
		// Загружаем пазл и пытаемся восстановить ранее открытый секрет из sessionStorage.
		const puzzleFileName = resolvePuzzleFileName();
		fetch('/' + puzzleFileName)
			.then((r) => {
				if (!r.ok) throw new Error(`Не удалось загрузить пазл "${puzzleFileName}" (${r.status} ${r.statusText})`);
				return r.json();
			})
			.then((json: { [key: string]: unknown }) => {
				if (!json) throw new Error('Некорректный формат пазл-файла');
				const combosField = json[PUZZLE_FIELD_COMBOS];
				const list = typeof combosField === 'string'
					? Array.from({ length: Math.floor(combosField.length / 2) }, (_, i) => combosField.substring(i * 2, i * 2 + 2))
					: Array.isArray(combosField) ? combosField as string[] : null;
				if (!list) throw new Error('Некорректный формат пазл-файла (ожидается c: строка или массив)');
				const nextSet: Record<string, true> = {};
				for (let i = 0; i < list.length; i++) nextSet[list[i]] = true;
				setCombos(list);
				setComboSet(nextSet);
				setItems(parseItems(json[PUZZLE_FIELD_ITEMS]));
				const editorField = json[PUZZLE_FIELD_EDITOR];
				setEditorKeyHex(typeof editorField === 'string' ? editorField : '');
				try {
					const isEditor = sessionStorage.getItem(EDITOR_MODE_KEY) === '1';
					setEditorMode(isEditor);
				} catch (_) {}
				resetPuzzle(list);
				try {
					const saved = sessionStorage.getItem(STORAGE_KEY);
					if (saved) {
						const key = deriveKey(saved);
						const hit = parseItems(json[PUZZLE_FIELD_ITEMS]).find((x) => x.k === key.hex);
						if (hit) {
							setWord(saved);
							setContentHtml(decrypt(hit.d, key.bytes));
							setMode('content');
						}
					}
				} catch (_) {}
			})
			.catch(() => {
				setError(PUZZLE_NOT_FOUND_TEXT);
				setMode('error');
			});
	}, []);

	// После каждого клика пересчитываем ключ и проверяем:
	// 1) код редактора, 2) код одного из секретов.
	function onComboClick(idx: number): void {
		if (mode !== 'puzzle' || used[idx]) return;
		const nextUsed = used.slice();
		nextUsed[idx] = true;
		setUsed(nextUsed);
		const nextWord = word + entries[idx].value;
		setWord(nextWord);
		const key = deriveKey(nextWord);
		if (editorKeyHex && key.hex === editorKeyHex) {
			setEditorMode(true);
			try { sessionStorage.setItem(EDITOR_MODE_KEY, '1'); } catch (_) {}
			setMode('editor');
			return;
		}
		const hit = items.find((x) => x.k === key.hex);
		if (!hit) return;
		try {
			setContentHtml(decrypt(hit.d, key.bytes));
			try { sessionStorage.setItem(STORAGE_KEY, nextWord); } catch (_) {}
			setMode('content');
		} catch (_) {}
	}

	// clearEditor=true полностью выключает режим редактора.
	function resetToPuzzle(clearEditor?: boolean): void {
		if (clearEditor) {
			setEditorMode(false);
			try { sessionStorage.removeItem(EDITOR_MODE_KEY); } catch (_) {}
		}
		try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) {}
		resetPuzzle(combos);
	}

	// Открывает форму создания или редактирования контента.
	function openForm(nextMode: FormMode): void {
		setFormMode(nextMode);
		setFormText(nextMode === 'edit' ? contentHtml : '');
		setFormPhrase(nextMode === 'edit' ? word : '');
		setMode('form');
	}

	// Сохранение пока заглушка, но валидация фразы уже рабочая.
	function saveForm(): void {
		const phrase = formPhrase.toUpperCase().replace(/\s+/g, '');
		if (!phrase || phrase.length % 2 !== 0) {
			window.alert('Секретная фраза должна быть четной длины и состоять из пар.');
			return;
		}
		for (let i = 0; i < phrase.length; i += 2) {
			if (!comboSet[phrase.substring(i, i + 2)]) {
				window.alert('Секретная фраза должна состоять из пар букв из пазла.');
				return;
			}
		}
		window.alert('Заглушка: сохранение не реализовано.');
	}

	return (
		<div className="app">
			{editorMode ? <div className="editor-badge">*</div> : null}
			{mode === 'error' ? <div className="error-placeholder">{error}</div> : null}

			{mode === 'puzzle' || mode === 'loading' ? (
				<PuzzleView entries={entries} used={used} word={word} onComboClick={onComboClick} />
			) : null}

			{mode === 'content' ? (
				<ContentView
					editorMode={editorMode}
					contentHtml={contentHtml}
					onReset={() => resetToPuzzle(false)}
					onEdit={() => openForm('edit')}
				/>
			) : null}

			{mode === 'editor' ? (
				<EditorPanel
					items={items}
					onLock={() => resetToPuzzle(true)}
					onBack={() => resetToPuzzle(false)}
					onCreate={() => openForm('create')}
				/>
			) : null}

			{mode === 'form' ? (
				<EditorFormView
					formMode={formMode}
					formText={formText}
					formPhrase={formPhrase}
					combos={combos}
					onTextChange={setFormText}
					onPhraseChange={setFormPhrase}
					onBack={() => setMode(formMode === 'edit' ? 'content' : 'puzzle')}
					onSave={saveForm}
				/>
			) : null}
		</div>
	);
}
