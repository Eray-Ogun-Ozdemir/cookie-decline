import { build, context } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });

// package.json is the only place the version is written by hand.
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const { manifest_version, name, ...manifest } = JSON.parse(await readFile('public/manifest.json', 'utf8'));
await writeFile('dist/manifest.json', `${JSON.stringify({ manifest_version, name, version, ...manifest }, null, 2)}\n`);

const options = {
  entryPoints: ['src/content.ts', 'src/popup.ts', 'src/background.ts'],
  outdir: 'dist',
  bundle: true,
  format: 'iife',
  target: 'chrome109',
  sourcemap: true,
  logLevel: 'info',
};

if (process.argv.includes('--watch')) {
  const builder = await context(options);
  await builder.watch();
  console.log('Watching TypeScript changes. Run npm run build after editing HTML, CSS, or the manifest.');
} else {
  await build(options);
}
