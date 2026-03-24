#!/usr/bin/env node

import { build } from 'esbuild';
import path from 'node:path';

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const isDebug = process.argv.includes('--debug');

const commonOptions = {
	entryPoints: ['apps/puzzle-tools/src/encode.ts', 'apps/puzzle-tools/src/decode.ts'],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node20',
	outdir: 'build/puzzle-tools',
	absWorkingDir: rootDir,
	minify: !isDebug,
	sourcemap: isDebug,
};

build(commonOptions).catch((err) => {
	console.error('Сборка puzzle-tools завершилась с ошибкой:', err instanceof Error ? err.message : String(err));
	process.exit(1);
});
