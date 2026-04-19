import { readdir, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const OUT_DIR = join(ROOT, 'temporary screenshots');

const PUPPETEER_CANDIDATES = [
  'C:/Users/nateh/AppData/Local/Temp/puppeteer-test/node_modules/puppeteer',
  'C:/Users/pc/AppData/Local/Temp/puppeteer-test/node_modules/puppeteer',
  'puppeteer',
];

function loadPuppeteer() {
  const require = createRequire(import.meta.url);
  for (const p of PUPPETEER_CANDIDATES) {
    try { return require(p); } catch {}
  }
  throw new Error('puppeteer not found. Install: npm i -g puppeteer, or adjust PUPPETEER_CANDIDATES in screenshot.mjs');
}

async function nextIndex() {
  if (!existsSync(OUT_DIR)) await mkdir(OUT_DIR, { recursive: true });
  const files = await readdir(OUT_DIR);
  let max = 0;
  for (const f of files) {
    const m = f.match(/^screenshot-(\d+)(?:-.*)?\.png$/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return max + 1;
}

async function main() {
  const url = process.argv[2];
  const label = process.argv[3];
  if (!url) {
    console.error('Usage: node screenshot.mjs <url> [label]');
    process.exit(1);
  }

  const puppeteer = loadPuppeteer();
  const idx = await nextIndex();
  const name = label ? `screenshot-${idx}-${label}.png` : `screenshot-${idx}.png`;
  const out = join(OUT_DIR, name);

  const browser = await puppeteer.launch({ headless: 'new' });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 30_000 });
    await page.screenshot({ path: out, fullPage: true });
    console.log(out);
  } finally {
    await browser.close();
  }
}

main().catch((e) => { console.error(e.message); process.exit(1); });
