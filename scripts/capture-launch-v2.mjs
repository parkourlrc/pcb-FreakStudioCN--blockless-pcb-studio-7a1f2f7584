import {spawnSync} from 'node:child_process';
import {copyFile, mkdir, rm} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';

const root = path.resolve(import.meta.dirname, '..');
const captureDir = path.join(root, 'launch-video', 'public', 'captures');
const tempDir = path.join(captureDir, '.raw');
const baseUrl = process.env.BLOCKLESS_BASE_URL ?? 'http://127.0.0.1:5173';

async function installCaptureCursor(page) {
  await page.evaluate(() => {
    const style = document.createElement('style');
    style.textContent = `
      * { cursor: none !important; }
      #launch-cursor {
        position: fixed; left: 0; top: 0; z-index: 2147483647;
        width: 22px; height: 22px; pointer-events: none;
        transform: translate3d(32px, 32px, 0);
        transition: transform 280ms cubic-bezier(.22,.8,.24,1);
        filter: drop-shadow(0 2px 3px rgba(0,0,0,.75));
      }
      #launch-cursor::before {
        content: ''; display: block; width: 14px; height: 19px;
        background: #f4f7f4; border: 1.5px solid #0b0f0d;
        clip-path: polygon(0 0, 0 100%, 31% 69%, 52% 100%, 68% 91%, 47% 62%, 100% 62%);
        transform-origin: 3px 3px; transition: transform 90ms ease;
      }
      #launch-cursor.down::before { transform: scale(.82); }
    `;
    document.head.appendChild(style);
    const cursor = document.createElement('div');
    cursor.id = 'launch-cursor';
    document.body.appendChild(cursor);
  });
}

async function moveTo(page, locator, {click = false} = {}) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Target is not visible');
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + box.height / 2);
  await page.evaluate(({x, y}) => {
    document.querySelector('#launch-cursor').style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, {x, y});
  await page.waitForTimeout(340);
  if (click) {
    await page.evaluate(() => document.querySelector('#launch-cursor').classList.add('down'));
    await page.waitForTimeout(90);
    await locator.click();
    await page.evaluate(() => document.querySelector('#launch-cursor').classList.remove('down'));
    await page.waitForTimeout(170);
  }
  return {x, y};
}

await rm(tempDir, {recursive: true, force: true});
await mkdir(tempDir, {recursive: true});
await mkdir(captureDir, {recursive: true});

const browser = await chromium.launch({headless: true});
const context = await browser.newContext({
  viewport: {width: 1920, height: 1080},
  deviceScaleFactor: 1,
  recordVideo: {dir: tempDir, size: {width: 1920, height: 1080}},
});
await context.addInitScript(() => localStorage.setItem('blockless-pcb-locale', 'en'));
const page = await context.newPage();
const video = page.video();

try {
  await page.goto(baseUrl);
  await page.getByRole('heading', {name: 'Modular PCB design workstation'}).waitFor();
  await installCaptureCursor(page);
  await page.waitForTimeout(500);

  await moveTo(page, page.getByRole('button', {name: 'Generate board', exact: true}), {click: true});
  await page.getByRole('heading', {name: 'Generate', exact: true}).waitFor({timeout: 12_000});
  await page.waitForTimeout(550);

  await moveTo(page, page.getByRole('button', {name: 'Interactive sketch', exact: true}), {click: true});
  await moveTo(page, page.getByRole('button', {name: '3D drag', exact: true}), {click: true});
  const canvas = page.locator('.three-host canvas');
  await canvas.waitFor();
  await page.waitForTimeout(450);
  const box = await canvas.boundingBox();
  if (!box) throw new Error('3D canvas is not visible');
  const start = {x: Math.round(box.x + box.width * 0.66), y: Math.round(box.y + box.height * 0.55)};
  const end = {x: Math.round(box.x + box.width * 0.47), y: Math.round(box.y + box.height * 0.38)};
  await page.evaluate(({x, y}) => { document.querySelector('#launch-cursor').style.transform = `translate3d(${x}px, ${y}px, 0)`; }, start);
  await page.waitForTimeout(340);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let i = 1; i <= 22; i++) {
    const p = i / 22;
    const x = Math.round(start.x + (end.x - start.x) * p);
    const y = Math.round(start.y + (end.y - start.y) * p);
    await page.mouse.move(x, y);
    await page.evaluate(({x, y}) => { document.querySelector('#launch-cursor').style.transform = `translate3d(${x}px, ${y}px, 0)`; }, {x, y});
    await page.waitForTimeout(18);
  }
  await page.mouse.up();
  await page.waitForTimeout(650);

  await moveTo(page, page.getByRole('button', {name: 'KiCad output', exact: true}), {click: true});
  await moveTo(page, page.getByRole('button', {name: '3D appearance', exact: true}), {click: true});
  await page.locator('.kicad-appearance-view').waitFor();
  await page.waitForTimeout(750);

  await moveTo(page, page.getByRole('button', {name: 'Export', exact: true}), {click: true});
  await page.getByRole('heading', {name: 'BOM / checks / export'}).waitFor();
  await page.waitForTimeout(500);
  await page.getByRole('heading', {name: 'PCB to CNC toolpaths'}).scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
} finally {
  await context.close();
  await browser.close();
}

const recordedPath = await video.path();
const webmPath = path.join(captureDir, 'walkthrough.webm');
const mp4Path = path.join(captureDir, 'walkthrough.mp4');
await copyFile(recordedPath, webmPath);

const conversion = spawnSync('ffmpeg', [
  '-y', '-i', webmPath, '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4Path,
], {cwd: root, stdio: 'inherit'});
if (conversion.status !== 0) throw new Error(`ffmpeg conversion failed: ${conversion.status}`);

await rm(tempDir, {recursive: true, force: true});
console.log(mp4Path);
