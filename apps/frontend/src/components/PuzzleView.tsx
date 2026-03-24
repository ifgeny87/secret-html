import React from 'react';
import { ComboEntry } from '../types';

interface IProps
{
	entries: ComboEntry[];
	used: boolean[];
	word: string;
	onComboClick: (idx: number) => void;
}

// Экран пазла: слоги + строка текущего набора.
export function PuzzleView({ entries, used, word, onComboClick }: IProps): React.ReactElement {
	return (
		<>
			<div className="puzzle">
				{entries.map((entry, idx) => (
					<span
						key={`${entry.value}-${idx}`}
						className={`combo ${used[idx] ? 'used' : ''}`}
						style={{
							left: `${entry.x}%`,
							top: `${entry.y}%`,
							color: entry.color,
							transform: `rotate(${entry.angle}deg)`
						}}
						onClick={() => onComboClick(idx)}
					>
						{entry.lower ? entry.value.toLowerCase() : entry.value}
					</span>
				))}
			</div>
			<div className="display">
				<div className={`word ${word ? '' : 'placeholder'}`}>{word || '• • •'}</div>
			</div>
		</>
	);
}
