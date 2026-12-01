import { createRunner } from './runner';
import { createPageWatcher } from './watcher';

// This adapter runs the real rejection rules on the demo page without using any
// extension APIs or affecting another website. It is not bundled into dist.
const controls = document.querySelector<HTMLElement>('#preview-controls')!;
const toggle = document.querySelector<HTMLInputElement>('#preview-enabled')!;
const status = document.querySelector<HTMLElement>('#preview-status')!;
const intro = document.querySelector<HTMLElement>('#intro')!;
controls.hidden = false;
intro.textContent = 'Try it without installing an extension. Choose a consent language and show a banner. Use the switch above to pause or resume automation.';
document.title = 'Cookie Decline · Install-free preview';

const watcher = createPageWatcher(document, createRunner(document));

function update() {
  status.textContent = toggle.checked ? 'On' : 'Paused';
  if (toggle.checked) watcher.start();
  else watcher.stop();
}

toggle.addEventListener('change', update);
update();
