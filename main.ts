// Twin Atlas hand-in: copy game/ and screenshots/ into the output
// directory and write dossier.json with the kit's buildDossier library.
import {
  chmodSync,
  cpSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The grader's /output is a mount point: never remove it, only clear
// what is inside it.
mkdirSync(outputDir, { recursive: true });
for (const name of readdirSync(outputDir)) {
  rmSync(join(outputDir, name), { recursive: true, force: true });
}

function normalizeModes(path: string): void {
  if (statSync(path).isDirectory()) {
    chmodSync(path, 0o755);
    for (const name of readdirSync(path)) normalizeModes(join(path, name));
  } else {
    chmodSync(path, 0o644);
  }
}

for (const part of ['game', 'screenshots']) {
  cpSync(join(repoRoot, part), join(outputDir, part), { recursive: true });
  // Copies from the read-only repo keep their read-only mode; the grader
  // reads /output as another user, so normalize modes.
  normalizeModes(join(outputDir, part));
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`dossier.json written: ${dossier.length} bytes -> ${outputDir}`);
