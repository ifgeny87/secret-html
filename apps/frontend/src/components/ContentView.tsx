import React from 'react';

interface IProps
{
	editorMode: boolean;
	contentHtml: string;
	onReset: () => void;
	onEdit: () => void;
}

// Экран расшифрованного контента с действиями пользователя.
export function ContentView({ editorMode, contentHtml, onReset, onEdit }: IProps): React.ReactElement {
	return (
		<div className="page">
			<div className="top-actions">
				<button className="lock-btn" onClick={onReset}>Зашифровать</button>
				{editorMode ?
					<button className="lock-btn" onClick={onEdit}>Редактировать</button> : null}
			</div>
			<div className="content-view" dangerouslySetInnerHTML={{ __html: contentHtml }} />
		</div>
	);
}
