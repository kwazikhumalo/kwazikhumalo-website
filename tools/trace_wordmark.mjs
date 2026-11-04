// Trace the KHUMALO wordmark (PNG) into vector outlines for the 3D wordmark.
//   node tools/trace_wordmark.mjs <upscaled black-on-white png>
// Writes public/assets/brand/khumalo-wordmark.svg
import potrace from 'potrace';
import { writeFileSync } from 'node:fs';
const src = process.argv[2];
potrace.trace(src, { threshold: 128, turdSize: 20, optTolerance: 0.4, alphaMax: 0.9 }, (err, svg) => {
  if (err) throw err;
  writeFileSync('public/assets/brand/khumalo-wordmark.svg', svg);
  console.log('wrote public/assets/brand/khumalo-wordmark.svg', svg.length, 'bytes');
});
