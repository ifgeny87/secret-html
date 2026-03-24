import React from 'react';
import { FormMode } from '../types';

interface IProps
{
	formMode: FormMode;
	formText: string;
	formPhrase: string;
	combos: string[];
	onTextChange: (value: string) => void;
	onPhraseChange: (value: string) => void;
	onBack: () => void;
	onSave: () => void;
}

// Форма создания/редактирования контента и секретной фразы.
export function EditorFormView(props: IProps): React.ReactElement {
	return (
		<div className="page markdown-editor-wrap">
			<h2>{props.formMode === 'edit' ? 'Редактирование контента' : 'Создание контента'}</h2>
			<textarea className="markdown-input" value={props.formText} onChange={(e) => props.onTextChange(e.target.value)} />
			<div className="phrase-row">
				<input
					className="phrase-input"
					value={props.formPhrase}
					onChange={(e) => props.onPhraseChange(e.target.value)}
					placeholder="Секретная фраза"
				/>
				<div className="pairs-hint">Пары: {props.combos.join(' ')}</div>
			</div>
			<div className="top-actions">
				<button className="lock-btn" onClick={props.onBack}>Вернуться</button>
				<button className="lock-btn" onClick={props.onSave}>Сохранить</button>
			</div>
		</div>
	);
}
