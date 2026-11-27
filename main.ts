// HearthLedger — entry program for make.fun best-household-budget-site-20261126-1457.
//
// Copies app/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from the
// kit's vendor/makefun-frontend.ts. Node 22 standard library only.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
//
// Run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program is deterministic: the same repository always produces
// the same bytes in the output directory.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.trim().length > 0) return resolve(fromEnv);
  return '/output';
}

function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const from = join(sourceDir, entry.name);
    const to = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      copyTree(from, to);
    } else if (entry.isFile()) {
      cpSync(from, to);
    }
  }
}

async function main(): Promise<void> {
  const out = outputDir();

  // Start from a clean output directory so stale files can never leak in.
  // Clean only the contents, never the directory itself: the grader
  // mounts the output directory as a volume, and removing a mount
  // point fails (EBUSY). Removing each child entry is safe either way.
  mkdirSync(out, { recursive: true });
  for (const entry of readdirSync(out)) {
    rmSync(join(out, entry), { recursive: true, force: true });
  }

  const appDir = join(repoRoot, 'app');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(appDir) || !statSync(appDir).isDirectory()) {
    throw new Error('HearthLedger: app/ directory is missing from the repository');
  }
  if (!existsSync(join(appDir, 'index.html'))) {
    throw new Error('HearthLedger: app/index.html is missing from the repository');
  }

  copyTree(appDir, join(out, 'app'));
  if (existsSync(shotsDir) && statSync(shotsDir).isDirectory()) {
    copyTree(shotsDir, join(out, 'screenshots'));
  }

  const vendorPath = join(repoRoot, 'vendor', 'makefun-frontend.ts');
  const vendor = await import(pathToFileURL(vendorPath).href) as {
    buildDossier: (dir: string, caps: Record<string, unknown>) => Uint8Array;
  };
  const dossier = vendor.buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
    app_max_files: 993,
    app_max_bytes: 16 * 1024 * 1024,
    app_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);

  // Sanity report: the gate caps the dossier at 1.5 MiB. Fail loudly
  // here instead of shipping an entry the gate would refuse.
  if (dossier.length > 1536 * 1024) {
    throw new Error(`HearthLedger: dossier.json is ${dossier.length} bytes, over the 1.5 MiB cap`);
  }
  const appFiles = readdirSync(join(out, 'app'), { recursive: true }).length;
  const shotFiles = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).length
    : 0;
  process.stdout.write(
    `HearthLedger built: ${appFiles} app entries, ${shotFiles} screenshots, dossier.json ${dossier.length} bytes\n`,
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`HearthLedger build failed: ${message}\n`);
  process.exit(1);
});
