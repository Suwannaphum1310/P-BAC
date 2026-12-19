import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = 'C:/Users/adew8/Downloads/DFD-P-BAC/ER-P-BAC-Chen-Full.drawio';
const xml = fs.readFileSync(src, 'utf8');
const W = +( /pageWidth="([0-9.]+)"/.exec(xml)?.[1] ?? 12192);
const H = +( /pageHeight="([0-9.]+)"/.exec(xml)?.[1] ?? 3200);

const SLICES = 4;
const sliceW = Math.ceil(W / SLICES);

const escAttr = (v) =>
  v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const config = JSON.stringify({
  xml,
  nav: false,
  resize: false,
  border: 0,
  toolbar: '',
  fit: false,
  zoom: 1,
});

for (let i = 0; i < SLICES; i++) {
  const offset = i * sliceW;
  const html = `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<title>P-BAC ER full slice ${i + 1}</title>
<style>
  html,body{margin:0;padding:0;background:#ffffff}
  body{width:${sliceW}px}
  #clip{position:relative;width:${sliceW}px;height:${H}px;overflow:hidden;background:#fff}
  .mxgraph{position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform:translateX(-${offset}px)}
  .mxgraph svg{display:block}
</style>
</head>
<body>
<div id="clip"><div class="mxgraph" data-mxgraph="${escAttr(config)}"></div></div>
<script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>`;
  const out = path.join(__dirname, `export-er-full-slice-${i + 1}.html`);
  fs.writeFileSync(out, html, 'utf8');
  console.log(`Wrote ${out} (offset ${offset}, ${sliceW} x ${H})`);
}
