// node tools/swatches/run.mjs  → public/assets/materials/*.webp
import { build } from 'esbuild';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const PAINTS = [
  ['studio', '#0E0F10', 0.15, 0.18, 0.05], ['satin-white', '#ECE6DA', 0.04, 0.4, 0, 0.3], ['verde-mara', '#1D4434', 0.62, 0.32, 0.55],
  ['verde-pampa', '#6E8467', 0.45, 0.36, 0.4], ['grigio-londra', '#4A4C4F', 0.7, 0.3, 0.6], ['azzurro', '#7AA3BF', 0.55, 0.32, 0.45], ['rose-gold', '#C4917C', 0.9, 0.28, 0.7]];
const tiles = [
  ...PAINTS.flatMap(([id, hex, metal, rough, flake, cr]) => [0, 1].map((a) => ({ file: `paint-${id}${a ? '-b' : ''}`, a, spec: { kind: 'paint', hex, metal, rough, flake, cr } }))),
  ...[['gold', '#C9A54A'], ['bronze', '#A8774A'], ['titanium', '#9AA0A6'], ['rose', '#C99A85'], ['silver', '#D8DADC']].map(([id, hex]) => ({ file: `metal-${id}`, a: 0, spec: { kind: 'metal', hex } })),
  ...[['tan', '#B0784A'], ['saddle', '#7A4A2C'], ['cognac', '#9A5A2E'], ['ivory', '#E6DAC6'], ['forest', '#2F4A36']].map(([id, hex]) => ({ file: `leather-${id}`, a: 0, spec: { kind: 'leather', hex } })),
  { file: 'carbon-brown', a: 0, spec: { kind: 'carbon', hex: '#5A3E2B' } }, { file: 'carbon-blue', a: 0, spec: { kind: 'carbon', hex: '#2C3A4E' } },
  { file: 'carbon-forged', a: 0, spec: { kind: 'carbon', hex: '#3a3a3a', forged: true, matte: true } }];

const out = 'tools/swatches/.out'; mkdirSync(out, { recursive: true }); mkdirSync('public/assets/materials', { recursive: true });
const js = (await build({ entryPoints: ['tools/swatches/render.js'], bundle: true, write: false, format: 'iife' })).outputFiles[0].text;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setContent('<body style="margin:0"></body>'); await page.addScriptTag({ content: js });
await page.waitForFunction('window.ready');
for (const t of tiles) {
  const url = await page.evaluate(([s, a]) => window.renderTile(s, a), [t.spec, t.a]);
  writeFileSync(`${out}/${t.file}.png`, Buffer.from(url.split(',')[1], 'base64'));
  process.stdout.write('.');
}
await browser.close();
execFileSync('python3', ['-c', `
import glob,os
from PIL import Image
for f in glob.glob('${out}/*.png'):
    n=os.path.basename(f)[:-4]
    Image.open(f).convert('RGB').resize((600,600),Image.LANCZOS).save('public/assets/materials/'+n+'.webp','WEBP',quality=80,method=6)
`]);
console.log('\nwrote', tiles.length, 'tiles to public/assets/materials');
