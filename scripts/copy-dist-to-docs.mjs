#!/usr/bin/env node
// Copy Astro dist/ output into docs/ for GitHub Pages deployment.
// Preserves docs/CNAME (GitHub Pages custom domain) and any other
// top-level files/dirs listed in PRESERVE.

import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const SRC = join(ROOT, 'dist');
const DEST = join(ROOT, 'docs');

const PRESERVE = new Set(['CNAME', '.git', 'superpowers']);

async function copyDir(srcDir, destDir) {
  await fs.mkdir(destDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = join(srcDir, entry.name);
    const destPath = join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function countFiles(dir) {
  let count = 0;
  let total = 0;
  async function walk(d) {
    const entries = await fs.readdir(d, { withFileTypes: true });
    for (const e of entries) {
      const p = join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else {
        count++;
        const stat = await fs.stat(p);
        total += stat.size;
      }
    }
  }
  await walk(dir);
  return { count, total };
}

async function main() {
  try {
    await fs.access(SRC);
  } catch {
    console.error(`[copy-dist-to-docs] ERRORE: ${SRC} non esiste. Esegui prima "npm run build".`);
    process.exit(1);
  }

  try {
    const existing = await fs.readdir(DEST);
    for (const name of existing) {
      if (PRESERVE.has(name)) continue;
      const p = join(DEST, name);
      await fs.rm(p, { recursive: true, force: true });
    }
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    await fs.mkdir(DEST, { recursive: true });
  }

  await copyDir(SRC, DEST);

  // Disable Jekyll processing on GitHub Pages: without this, GitHub Pages
  // ignores any directory starting with "_" (e.g. _astro), breaking the
  // hashed CSS/JS bundles.
  await fs.writeFile(join(DEST, '.nojekyll'), '');

  const { count, total } = await countFiles(DEST);
  const kb = (total / 1024).toFixed(1);
  console.log(`[copy-dist-to-docs] OK: ${count} file copiati in docs/ (${kb} KB totali)`);
}

main().catch((err) => {
  console.error('[copy-dist-to-docs] ERRORE:', err);
  process.exit(1);
});
