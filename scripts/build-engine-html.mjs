// Builds the self-contained Stockfish page used by the local engine.
//
// Output: src/features/analysis/engine/webview/engineHtml.generated.ts, which
// exports ENGINE_PAGE_HTML: one HTML page containing
//   - the Stockfish 18 lite single-threaded loader  (third_party/stockfish, GPLv3)
//   - its WASM binary, base64-encoded               (third_party/stockfish, GPLv3)
//   - our bridge page (webview/enginePage.ts)
// so the engine runs in a WebView (or iframe on web) with no network access,
// CDN or separate asset files.
//
// The output is about 10 MB, so it is not committed: this runs on
// `npm install` (postinstall) and can be re-run with `npm run build:engine`.

import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const engineDir = path.join(root, 'src/features/analysis/engine/webview');
const stockfishDir = path.join(root, 'third_party/stockfish');
const outFile = path.join(engineDir, 'engineHtml.generated.ts');

const bundle = await build({
  entryPoints: [path.join(engineDir, 'enginePage.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  write: false,
});
const pageScript = bundle.outputFiles[0].text;

const loader = await readFile(path.join(stockfishDir, 'stockfish-18-lite-single.js'), 'utf8');
const wasm = (await readFile(path.join(stockfishDir, 'stockfish-18-lite-single.wasm'))).toString('base64');

const inline = (script) => script.replace(/<\/script/gi, '<\\/script');

// The loader sets `document.currentScript._exports` to its factory, which the
// page script reads from the element with id "stockfish".
const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Stockfish</title></head>
<body>
<!-- Stockfish.js 18 (c) Chess.com, LLC, based on Stockfish (c) the Stockfish developers. GPLv3. See third_party/stockfish. -->
<script id="stockfish">${inline(loader)}</script>
<script>window.__otbEngineWasm="${wasm}";</script>
<script>${inline(pageScript)}</script>
</body>
</html>`;

const output = `// GENERATED FILE — do not edit or commit (see .gitignore).
// Source: src/features/analysis/engine/webview/enginePage.ts + third_party/stockfish (GPLv3)
// Rebuild: npm run build:engine (also runs on npm install)

export const ENGINE_PAGE_HTML = ${JSON.stringify(html)};
`;

await mkdir(engineDir, { recursive: true });
await writeFile(outFile, output);
console.log(`Engine page: ${(html.length / 1024 / 1024).toFixed(1)} MB → ${path.relative(root, outFile)}`);
