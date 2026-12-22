// Запуск тестов без тест-фреймворка: esbuild собирает tests/logic.test.ts
// в один CJS-файл, node --test исполняет его встроенным раннером.
import { buildSync } from 'esbuild';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'node_modules', '.cache');
fs.mkdirSync(outDir, { recursive: true });
const outfile = path.join(outDir, 'gsp-tests.cjs');

buildSync({
  entryPoints: [path.join(root, 'tests', 'logic.test.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile,
  logLevel: 'warning',
});

const res = spawnSync(process.execPath, ['--test', outfile], { stdio: 'inherit' });
process.exit(res.status ?? 1);
