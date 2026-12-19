import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const jobs = [
  {
    src: 'C:/Users/adew8/Downloads/DFD-P-BAC/DFD-P-BAC-6proc.drawio',
    out: path.join(__dirname, 'dfd', 'export-dfd.html'),
    title: 'P-BAC DFD export',
    scale: 2,
  },
  {
    src: 'C:/Users/adew8/Downloads/DFD-P-BAC/ER-P-BAC-Chen-Full.drawio',
    out: path.join(__dirname, 'er', 'export-er-full.html'),
    title: 'P-BAC ER full export',
    scale: 1,
  },
  {
    src: 'C:/Users/adew8/Downloads/DFD-P-BAC/ER-P-BAC-Table.drawio',
    out: path.join(__dirname, 'er', 'export-er-table.html'),
    title: 'P-BAC ER table export',
    scale: 1,
  },
];

const escAttr = (v) =>
  v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

for (const job of jobs) {
  const xml = fs.readFileSync(job.src, 'utf8');
  const w = +( /pageWidth="([0-9.]+)"/.exec(xml)?.[1] ?? 2000);
  const h = +( /pageHeight="([0-9.]+)"/.exec(xml)?.[1] ?? 1400);
  const scale = job.scale ?? 1;
  const cw = Math.round(w * scale);
  const ch = Math.round(h * scale);

  const config = JSON.stringify({
    xml,
    nav: false,
    resize: false,
    border: 0,
    toolbar: '',
    fit: false,
    zoom: scale,
  });

  const html = `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<title>${job.title}</title>
<style>
  html,body{margin:0;padding:0;background:#ffffff}
  .mxgraph{width:${cw}px;height:${ch}px;overflow:hidden}
  .mxgraph svg{display:block}
</style>
</head>
<body>
<div class="mxgraph" data-mxgraph="${escAttr(config)}"></div>
<script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>`;

  fs.mkdirSync(path.dirname(job.out), { recursive: true });
  fs.writeFileSync(job.out, html, 'utf8');
  console.log(`Wrote ${job.out} (${cw} x ${ch}, zoom ${scale})`);
}
