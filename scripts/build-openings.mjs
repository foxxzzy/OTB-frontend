// Builds the local opening table used for ECO identification.
//
// Input: third_party/chess-openings/{a,b,c,d,e}.tsv — the lichess-org
// chess-openings dataset (CC0), columns `eco`, `name`, `pgn` (SAN).
//
// Output: src/features/openings/data/openings.generated.ts, one entry per
// named position: [eco, name, ply, epd]. The EPD (first four FEN fields) is
// computed here by replaying each line with chess.js, so the app matches
// games by position, which also catches transpositions.
//
// Run with `npm run build:openings` after updating the TSV files. The output
// is committed so the app runs without a build step.

import { Chess } from 'chess.js';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'third_party/chess-openings');
const outFile = path.join(root, 'src/features/openings/data/openings.generated.ts');
const DATASET_VERSION = 'lichess-org/chess-openings@c67912be581f0793dbaa776be5ccf111e01f88d9';

const toEpd = (fen) => fen.split(' ').slice(0, 4).join(' ');

const byEpd = new Map();
let rows = 0;
for (const file of ['a', 'b', 'c', 'd', 'e']) {
  const lines = (await readFile(path.join(sourceDir, `${file}.tsv`), 'utf8')).trim().split('\n').slice(1);
  for (const line of lines) {
    const [eco, name, pgn] = line.split('\t');
    const chess = new Chess();
    chess.loadPgn(pgn);
    const ply = chess.history().length;
    const epd = toEpd(chess.fen());
    rows += 1;
    // A few positions are reachable by more than one listed line; keep the
    // shortest (then first) so each position has one name.
    const existing = byEpd.get(epd);
    if (!existing || ply < existing[2]) byEpd.set(epd, [eco, name, ply, epd]);
  }
}

const entries = [...byEpd.values()].sort((a, b) => a[0].localeCompare(b[0]) || a[2] - b[2] || a[1].localeCompare(b[1]));
const maxPly = Math.max(...entries.map((entry) => entry[2]));

const output = `// GENERATED FILE — do not edit by hand.
// Source: third_party/chess-openings (${DATASET_VERSION}, CC0)
// Rebuild: npm run build:openings

/** [eco, name, ply, epd] for every named opening position. */
export type OpeningEntry = readonly [eco: string, name: string, ply: number, epd: string];

export const OPENING_DATASET = '${DATASET_VERSION}';

/** The deepest listed position, in plies; matching can stop after this. */
export const OPENING_MAX_PLY = ${maxPly};

export const OPENING_ENTRIES: readonly OpeningEntry[] = [
${entries.map((entry) => `  ${JSON.stringify(entry)},`).join('\n')}
];
`;

if (process.argv.includes('--check')) {
  if (await readFile(outFile, 'utf8') !== output) throw new Error('Opening dataset output differs from its pinned source. Rebuild and review.');
} else await writeFile(outFile, output);
console.log(`${rows} rows → ${entries.length} positions, max ply ${maxPly}, ${(output.length / 1024).toFixed(0)} KB → ${path.relative(root, outFile)}`);
