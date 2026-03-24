import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendRoot = dirname(fileURLToPath(import.meta.url));
const developmentOutputRoot = resolve(frontendRoot, '../../env/01-development/output');

export default defineConfig(({ command }) => ({
	root: frontendRoot,
	// В dev-режиме отдаем тестовые статические файлы из env/01-development/output.
	publicDir: command === 'serve'
		? developmentOutputRoot
		: false,
	plugins: [react(), tsconfigPaths()],
	build: {
		outDir: resolve(frontendRoot, '../../build/frontend'),
		emptyOutDir: false,
		sourcemap: process.env.BUILD_DEBUG === '1',
		minify: 'terser',
		cssMinify: true,
		terserOptions: {
			compress: {
				drop_console: true,
				drop_debugger: true,
				passes: 3
			},
			mangle: true,
			format: {
				comments: false
			}
		}
	}
}));
