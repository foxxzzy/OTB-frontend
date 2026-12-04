// Builds the self-contained Chessground page used by the native ChessBoard.
//
// Output: src/features/chessboard/webview/boardHtml.generated.ts, which
// exports
//   - BOARD_PAGE_HTML: the full page loaded into the native WebView
//   - CHESSGROUND_CSS: Lichess's base + cburnett piece CSS (also used on web)
//
// Everything is inlined (the piece images are already data URIs), so the
// WebView needs no network access or bundled asset files.
//
// Run with `npm run build:board` whenever the board page, the shared board
// config, or the Chessground version changes. The output is committed so the
// app runs without a build step.

import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const boardDir = path.join(root, 'src/features/chessboard/webview');
const assetsDir = path.join(root, 'node_modules/@lichess-org/chessground/assets');

const bundle = await build({
  entryPoints: [path.join(boardDir, 'boardPage.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  // Chessground ships modern syntax; iOS 15+ and current Android WebViews support ES2020.
  target: ['es2020'],
  write: false,
});
const script = bundle.outputFiles[0].text;

const css = (
  await Promise.all(
    ['chessground.base.css', 'chessground.cburnett.css'].map((file) =>
      readFile(path.join(assetsDir, file), 'utf8'),
    ),
  )
).join('\n');

const pageCss = `
html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: transparent; }
body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
#board { width: 100vw; height: 100vw; }
`;

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>${css}\n${pageCss}</style>
<style id="board-theme"></style>
</head>
<body>
<div id="board"></div>
<script>${script.replace(/<\/script/g, '<\\/script')}</script>
</body>
</html>`;

const output = `// GENERATED FILE — do not edit by hand.
// Source: src/features/chessboard/webview/boardPage.ts
// Rebuild: npm run build:board

export const CHESSGROUND_CSS = ${JSON.stringify(css)};

export const BOARD_PAGE_HTML = ${JSON.stringify(html)};
`;

const outputPath = process.argv.find(arg => arg.startsWith('--output='))?.slice('--output='.length) ?? path.join(boardDir, 'boardHtml.generated.ts');
if (process.argv.includes('--check')) {
  if (await readFile(path.join(boardDir, 'boardHtml.generated.ts'), 'utf8') !== output) throw new Error('Bundled chessboard differs from current source/package. Rebuild and review its licensing.');
} else await writeFile(outputPath, output);
console.log(`${process.argv.includes('--check') ? 'Verified' : 'Wrote'} boardHtml.generated.ts (${Math.round(output.length / 1024)} KB)`);
