/// <reference types="vitest" />
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import type { InlineConfig } from 'vitest/node';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MONOREPO_ROOT = path.resolve(__dirname, '../..');

const packageJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
const safePackageName = packageJson.name.replace('/', '-');

export const sharedConfig: InlineConfig = {
  globals: true,
  reporters: ['default'],
  setupFiles: [path.resolve(__dirname, './vitest-setup.ts')],
  include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
  environment: 'node',
  coverage: {
    provider: 'v8',
    reporter: [['json', { file: `${path.basename(process.cwd())}.json` }], 'text', 'html'],
    reportsDirectory: path.resolve(MONOREPO_ROOT, `.coverage/${safePackageName}`),
    clean: true,
    include: ['src/**/*'],
    exclude: ['**/*.d.ts', '**/*.md', '**/*.json', '**/src/index.ts', '**/src/types.ts', '**/*.css', '**/*.svg'],
  },
};

export const baseConfig = defineConfig({
  resolve: {
    conditions: ['development'],
  },
  test: sharedConfig,
});
