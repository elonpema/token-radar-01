// Token launch radar — entrypoint.
//
// This script turns the sealed DefiLlama snapshot into the ranked board the
// judge reads. It loads every protocol from the snapshot file, hands them to
// the scoring model in lib/model.ts, and writes three things into the output
// directory: board.json (the ranking), data.js (the same ranking as a script
// the dashboard page can load), and dossier.json (the summary built from the
// finished output directory by the vendored make.fun helper). The static
// dashboard/ and screenshots/ folders are copied alongside.
//
// Run it outside the grader container by pointing MAKEFUN_OUTPUT_DIR at a
// scratch folder, for example:
//   mkdir -p /tmp/radar-verify && MAKEFUN_OUTPUT_DIR=/tmp/radar-verify \
//     node main.ts --input ../kit/token-radar-01-kit/input/snapshot.json
//
// Only the Node standard library is used; the scoring itself lives in
// lib/model.ts and the dossier builder in vendor/makefun-board.ts.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

// Where this file lives, so dashboard/ and screenshots/ can be found next to it.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));

// Caps the grader enforces (see the kit's gate rules): the dossier's source
// text is capped, and screenshots are capped in count and size.
const DOSSIER_TEXT_CAP = 65536;
const SHOT_LIMITS = { max: 4, max_bytes: 524288 };
const DASHBOARD_LIMITS = { max_files: 400, max_bytes: 4194304 };
const SHOT_NAME = new RegExp('^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$');

/** Pull a `--flag value` or `--flag=value` pair out of the process arguments. */
function readFlag(flagName: string, fallback: string): string {
  const args = process.argv;
  for (let i = 2; i < args.length; i += 1) {
    const token = args[i]!;
    if (token === `--${flagName}`) {
      return i + 1 < args.length ? args[i + 1]! : fallback;
    }
    const prefix = `--${flagName}=`;
    if (token.startsWith(prefix)) return token.slice(prefix.length);
  }
  return fallback;
}

// Locate the snapshot: --input takes a snapshot file or the directory holding
// one; without it the sealed /input mount is assumed.
const inputGiven = readFlag('input', '/input');
const snapshotPath = inputGiven.endsWith('.json') ? inputGiven : join(inputGiven, 'snapshot.json');
if (!existsSync(snapshotPath)) {
  process.stderr.write(
    `token radar: cannot find a snapshot at ${snapshotPath} — pass --input <snapshot.json|directory> or mount the sealed /input\n`,
  );
  process.exit(2);
}

// The output directory: --output wins, then the environment, then /output.
const outputDir = readFlag('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// Score the snapshot and refuse to continue if the board breaks a gate rule.
const snapshot = parseSnapshot(readFileSync(snapshotPath, 'utf8'));
const { board, radar } = buildRadar(snapshot);
const boardProblem = boardIssue(board, snapshot);
if (boardProblem !== null) {
  process.stderr.write(`token radar: the scored board fails a gate rule: ${boardProblem}\n`);
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'board.json'), JSON.stringify({ rows: board }) + '\n');
writeFileSync(join(outputDir, 'data.js'), dataScript(radar));

/**
 * Copy every plain file from one folder into another, leaving out anything
 * whose name starts with a dot, and report the names that were copied.
 */
function copyPlainFiles(sourceDir: string, targetDir: string): string[] {
  if (!existsSync(sourceDir)) return [];
  mkdirSync(targetDir, { recursive: true });
  const copiedNames: string[] = [];
  for (const entry of readdirSync(sourceDir)) {
    if (entry.startsWith('.')) continue;
    const sourcePath = join(sourceDir, entry);
    if (!statSync(sourcePath).isFile()) continue;
    copyFileSync(sourcePath, join(targetDir, entry));
    copiedNames.push(entry);
  }
  return copiedNames;
}

copyPlainFiles(join(repoRoot, 'dashboard'), join(outputDir, 'dashboard'));
const shotNames = copyPlainFiles(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
if (shotNames.length < 3) {
  const plural = shotNames.length === 1 ? '' : 's';
  process.stderr.write(
    `token radar: screenshots/ holds only ${shotNames.length} image${plural} — hand in 3: the board, a detail view and a filtered view\n`,
  );
  process.exit(1);
}
for (const shot of shotNames) {
  if (!SHOT_NAME.test(shot)) {
    process.stderr.write(
      `token radar: screenshots/${shot}: names use letters, digits and . _ - only, 1 to 128 characters\n`,
    );
    process.exit(1);
  }
}

// The dossier goes last: the helper rebuilds it from the finished output
// directory, and the grader compares it byte for byte.
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, { text_max_bytes: DOSSIER_TEXT_CAP, screenshots: SHOT_LIMITS, dashboard: DASHBOARD_LIMITS }),
);

process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols read, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows ranked (${radar.early_size} early, ${radar.live_size} live set aside)\n` +
    `token radar: wrote ${join(outputDir, 'board.json')}, ${join(outputDir, 'data.js')}, ${join(outputDir, 'dashboard')} (3 files), ${join(outputDir, 'screenshots')} (${shotNames.length} images) and ${join(outputDir, 'dossier.json')}\n`,
);
