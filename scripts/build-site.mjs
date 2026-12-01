import { build } from 'esbuild';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Builds the install-free preview as a static site (for GitHub Pages) into `site/`.
const out = new URL('../site/', import.meta.url);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

await build({
  entryPoints: [fileURLToPath(new URL('../src/preview.ts', import.meta.url))],
  outfile: fileURLToPath(new URL('preview.js', out)),
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: true,
  logLevel: 'info',
});

const demo = await readFile(new URL('../demo/index.html', import.meta.url), 'utf8');
await writeFile(new URL('index.html', out), demo.replace('</head>', '<script src="preview.js" defer></script></head>'));
await copyFile(new URL('../public/icons/icon-128.png', import.meta.url), new URL('icon.png', out));
console.log('Static preview written to site/');
