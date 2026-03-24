export type SecretItem = {
	raw: string;
	k: string;
	d: string;
};

export type ComboEntry = {
	value: string;
	x: number;
	y: number;
	angle: number;
	color: string;
	lower: boolean;
};

export type ViewMode = 'loading' | 'puzzle' | 'content' | 'editor' | 'form' | 'error';
export type FormMode = 'create' | 'edit';
