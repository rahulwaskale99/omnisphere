import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import wabt from 'wabt';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const wat = (await wabt()).parseWat('surge.wat', fs.readFileSync('modules/surge.wat', 'utf8'));
fs.writeFileSync('modules/surge.wasm', wat.toBinary({}).buffer);
const names = [
  'three',
  'lucide',
  '@fontsource-variable/space-grotesk',
  '@fontsource-variable/inter',
  '@fontsource-variable/jetbrains-mono',
];
fs.writeFileSync(
  'assets/licenses.txt',
  names
    .map((name) => name + '\n' + fs.readFileSync('frontend/node_modules/' + name + '/LICENSE', 'utf8'))
    .join('\n\n'),
);
await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['frontend/src/main.js'],
  bundle: true,
  minify: true,
  legalComments: 'none',
  target: 'es2022',
  outfile: 'app.js',
});
await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['frontend/src/engine/EcosystemDiorama.tsx'],
  bundle: true,
  minify: true,
  jsx: 'automatic',
  target: 'es2022',
  outfile: 'worlds.js',
});
let files = [
  'worlds.js',
  'modules/boids.wasm',
  'assets/draco/draco_decoder.wasm',
  'assets/draco/draco_wasm_wrapper.js',
  'index.html',
  'app.js',
  'style.css',
  'logo.svg',
  'credits.html',
  'modules/surge.wasm',
  'modules/worker.js',
  ...fs
    .readdirSync('assets')
    .filter((s) => s !== 'draco')
    .map((s) => 'assets/' + s),
].filter((x) => fs.existsSync(x));
const hash = createHash('sha256');
for (const file of files) hash.update(fs.readFileSync(file));
fs.writeFileSync(
  'sw.js',
  'const VERSION="omnisphere-' +
    hash.digest('hex').slice(0, 12) +
    '", FILES=' +
    JSON.stringify(['./', ...files]) +
    ';\n' +
    fs.readFileSync('frontend/src/offline.js', 'utf8'),
);
console.log('Built', files.length, 'offline assets');
