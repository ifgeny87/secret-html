import React from 'react';
import { SecretItem } from '../types';
import { truncateItem } from '../lib/puzzle';

interface IProps
{
	items: SecretItem[];
	onLock: () => void;
	onBack: () => void;
	onCreate: () => void;
}

// Экран режима редактора со списком item-ов и управляющими кнопками.
export function EditorPanel({ items, onLock, onBack, onCreate }: IProps): React.ReactElement {
	return (
		<div className="page editor-panel">
			<h2>Режим редактора</h2>
			<div className="top-actions">
				<button className="lock-btn" onClick={onLock}>Зашифровать</button>
				<button className="lock-btn" onClick={onBack}>Вернуться к пазлу</button>
				<button className="lock-btn" onClick={onCreate}>Создать контент</button>
			</div>
			<div className="items-title">items из пазл-файла</div>
			<ul className="items-list">
				{items.map((it, i) => <li key={i}>{truncateItem(it.raw)}</li>)}
			</ul>
		</div>
	);
}
