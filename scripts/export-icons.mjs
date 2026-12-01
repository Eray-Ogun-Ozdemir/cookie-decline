import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

// Renders public/icons/cookie-decline-logo.svg to the transparent PNGs used by
// the manifest, popup, README, and demo. Run after editing the SVG.
const icons = new URL('../public/icons/', import.meta.url);
const svg = await readFile(new URL('cookie-decline-logo.svg', icons), 'utf8');
const outputs = [
  ['cookie-decline-logo.png', 512],
  ['icon-128.png', 128],
  ['icon-48.png', 48],
  ['icon-32.png', 32],
  ['icon-16.png', 16],
];

const browser = await chromium.launch();
try {
  for (const [name, size] of outputs) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    await page.screenshot({ path: fileURLToPath(new URL(name, icons)), omitBackground: true });
    await page.close();
    console.log(`${name} (${size}×${size})`);
  }
} finally {
  await browser.close();
}
