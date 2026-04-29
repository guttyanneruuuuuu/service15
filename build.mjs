// Build script: copy public/ to dist/
import { cp, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const DIST = 'dist';

async function main() {
  if (existsSync(DIST)) await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  await cp('public', DIST, { recursive: true });
  console.log('✅ Build complete -> dist/');
}
main();
