// Twin Atlas entrypoint: stage the game and screenshots into the output
// directory, then emit the make.fun dossier for the staged tree.
import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The output directory may be a grader mount point: create it if missing,
// but only ever clear what is inside it, never the directory itself.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

// The repo may be mounted read-only, and cpSync carries those modes over,
// so normalize permissions after copying each staged tree.
function normalizeModes(dir: string): void {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir)) {
    const target = join(dir, entry);
    if (statSync(target).isDirectory()) {
      normalizeModes(target);
    } else {
      chmodSync(target, 0o644);
    }
  }
}

for (const name of ['game', 'screenshots']) {
  const staged = join(outputDir, name);
  cpSync(join(repoRoot, name), staged, { recursive: true });
  normalizeModes(staged);
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`dossier.json written: ${Buffer.byteLength(dossier)} bytes`);
