#!/usr/bin/env node

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { minify as minifyHtml } from 'html-minifier-terser';
import CleanCSS from 'clean-css';
import { minify as minifyJs } from 'terser';

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const buildDir = path.join(rootDir, 'build');
const isDebug = process.argv.includes('--debug');

// Рекурсивно собираем список файлов в build.
async function walkFiles(dir) {
	const result = [];
	const entries = await fs.readdir(dir, { withFileTypes: true });
	for (const entry of entries) {
		const fullPath = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			const nested = await walkFiles(fullPath);
			result.push(...nested);
		} else {
			result.push(fullPath);
		}
	}
	return result;
}

// Бесплатное решение для JS: terser (compress + mangle).
async function optimizeJs(filePath) {
	const code = await fs.readFile(filePath, 'utf-8');
	const result = await minifyJs(code, {
		compress: {
			drop_console: !isDebug,
			drop_debugger: true,
			passes: 3
		},
		mangle: true,
		format: {
			comments: false
		},
		sourceMap: isDebug
			? {
				filename: path.basename(filePath),
				url: path.basename(filePath) + '.map'
			}
			: false
	});
	await fs.writeFile(filePath, result.code || '', 'utf-8');
	if (isDebug && result.map) {
		await fs.writeFile(filePath + '.map', result.map, 'utf-8');
	}
}

// Production CSS: агрессивная минификация.
async function optimizeCss(filePath) {
	const css = await fs.readFile(filePath, 'utf-8');
	const result = new CleanCSS({ level: 2, sourceMap: isDebug }).minify(css);
	await fs.writeFile(filePath, result.styles, 'utf-8');
	if (isDebug && result.sourceMap) {
		await fs.writeFile(filePath + '.map', result.sourceMap.toString(), 'utf-8');
	}
}

// Production HTML: удаляем лишние пробелы/комментарии и минимизируем inline-код.
async function optimizeHtml(filePath) {
	const html = await fs.readFile(filePath, 'utf-8');
	const result = await minifyHtml(html, {
		collapseWhitespace: true,
		removeComments: true,
		removeRedundantAttributes: true,
		removeScriptTypeAttributes: true,
		removeStyleLinkTypeAttributes: true,
		useShortDoctype: true,
		minifyCSS: true,
		minifyJS: true
	});
	await fs.writeFile(filePath, result, 'utf-8');
}

async function removeMapFiles(files) {
	for (const filePath of files) {
		if (filePath.endsWith('.map')) {
			await fs.unlink(filePath);
		}
	}
}

// Порядок важен: сначала обработка файлов, затем удаление map в production.
async function main() {
	const files = await walkFiles(buildDir);
	for (const filePath of files) {
		if (filePath.endsWith('.js')) await optimizeJs(filePath);
		if (filePath.endsWith('.css')) await optimizeCss(filePath);
		if (filePath.endsWith('.html')) await optimizeHtml(filePath);
	}
	if (!isDebug) {
		const afterFiles = await walkFiles(buildDir);
		await removeMapFiles(afterFiles);
	}
}

main().catch((err) => {
	console.error('Build optimize failed:', err instanceof Error ? err.message : String(err));
	process.exit(1);
});
