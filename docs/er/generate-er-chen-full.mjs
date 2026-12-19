/**
 * Full-detail Chen ER diagram for P-BAC.
 * Every table and every column is rendered as an entity / attribute oval.
 *
 * Run:  node docs/er/generate-er-chen-full.mjs
 * Out:  docs/er/ER-P-BAC-Chen-Full.drawio
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENTITIES, RELS } from './er-full-schema.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const slug = (value) => String(value).replace(/[^a-zA-Z0-9]+/g, '-');

const FONT = 'fontFamily=Tahoma;';

const DOMAIN = {
  auth: { body: '#F8FAFC', border: '#334155' },
  people: { body: '#EFF6FF', border: '#1E40AF' },
  academic: { body: '#F0FDFA', border: '#0F766E' },
  student: { body: '#FFF1F2', border: '#9F1239' },
  result: { body: '#FFFBEB', border: '#B45309' },
  content: { body: '#F5F3FF', border: '#6D28D9' },
};

// ---------------------------------------------------------------------------
// Layout constants
// ---------------------------------------------------------------------------
const OVAL_W = 190;
const OVAL_H = 50;
const OVAL_GAP = 18;
const OVAL_PITCH = OVAL_W + OVAL_GAP;
const ENTITY_W = 320;
const ENTITY_H = 70;
const CLUSTER_PAD = 40;
const GUTTER_W = 1000;
const ROW_Y0 = 220;
const ROW_PITCH = 560;
const TOP_ROUTE_Y = 120;

const COLUMNS = [
  { id: 1, entities: ['auth-users', 'profiles', 'user_roles', 'notifications', 'news'], sameSide: 'right' },
  { id: 2, entities: ['departments', 'teachers', 'subjects', 'rooms', 'teacher_reviews'], sameSide: 'left' },
  { id: 3, entities: ['students', 'grades', 'attendance', 'schedule_entries'], sameSide: 'right' },
  { id: 4, entities: ['applications', 'application_trash', 'hero_slides', 'academic_calendar'], sameSide: 'right' },
];

const byId = Object.fromEntries(ENTITIES.map((e) => [e.id, e]));

for (const e of ENTITIES) {
  const n = e.cols.length;
  e.nTop = Math.ceil(n / 2);
  e.nBottom = n - e.nTop;
  e.topW = e.nTop ? e.nTop * OVAL_PITCH - OVAL_GAP : 0;
  e.bottomW = e.nBottom ? e.nBottom * OVAL_PITCH - OVAL_GAP : 0;
  e.clusterW = Math.max(e.topW, e.bottomW, ENTITY_W) + CLUSTER_PAD;
}

let cursorX = 100;
for (const col of COLUMNS) {
  col.areaW = Math.max(...col.entities.map((id) => byId[id].clusterW));
  col.x = cursorX;
  col.centerX = cursorX + col.areaW / 2;
  col.gutterX = cursorX + col.areaW;
  col.gutterCenter = col.gutterX + GUTTER_W / 2;
  cursorX += col.areaW + GUTTER_W;
}

const PAGE_W = Math.ceil(cursorX + 100);
const PAGE_H = 3200;

for (const col of COLUMNS) {
  col.entities.forEach((id, row) => {
    const e = byId[id];
    e.col = col.id;
    e.row = row;
    e.cx = col.centerX;
    e.rowY = ROW_Y0 + row * ROW_PITCH;
    e.cy = e.rowY + 105;
    e.clusterX = e.cx - e.clusterW / 2;
    e.entityX = e.cx - ENTITY_W / 2;
    e.entityY = e.rowY + 70;
    e.topStartX = e.cx - e.topW / 2;
    e.bottomStartX = e.cx - e.bottomW / 2;
  });
}

const gutters = {};
for (let i = 0; i < COLUMNS.length; i++) {
  const col = COLUMNS[i];
  gutters[`G${i + 1}`] = { x: col.gutterCenter, left: col.gutterX, right: col.gutterX + GUTTER_W };
}

const gutterFor = (colA, colB) => {
  if (colA === colB) {
    const col = COLUMNS[colA - 1];
    return col.sameSide === 'left' ? `G${colA - 1}` : `G${colA}`;
  }
  return `G${Math.min(colA, colB)}`;
};

// ---------------------------------------------------------------------------
// Relationship routing
// ---------------------------------------------------------------------------
const DIAMOND_W = 170;
const DIAMOND_H = 100;

// Diamonds are parked in the empty bands between entity clusters so that an
// edge can never cut through an attribute oval.
const slotYs = [];
for (let row = 0; row < 5; row++) {
  const base = ROW_Y0 + row * ROW_PITCH;
  slotYs.push(base + 300, base + 430);
}
slotYs.pop(); // leave the footnote band free

const byGutter = {};

for (const r of RELS) {
  const a = byId[r.a];
  const b = byId[r.b];
  r.aCol = a.col;
  r.bCol = b.col;
  r.aY = a.cy;
  r.bY = b.cy;
  r.midY = (a.cy + b.cy) / 2;
  r.long = Math.abs(a.col - b.col) > 1;

  if (r.long) {
    r.gutter = null;
  } else {
    r.gutter = gutterFor(a.col, b.col);
    (byGutter[r.gutter] ||= []).push(r);
  }
}

// One unique vertical slot per relationship inside each gutter, ordered by the
// natural midpoint between the two entities.
for (const key of Object.keys(byGutter)) {
  const list = byGutter[key].sort((x, y) => x.midY - y.midY);
  const slots = slotYs.slice();
  const offset = Math.max(0, Math.round((slots.length - list.length) / 2));
  list.forEach((r, i) => {
    r.diamondY = slots[Math.min(slots.length - 1, i + offset)];
  });
}

// Vertical runs sit just outside each entity's attribute cluster, never inside
// the oval band. Each endpoint gets its own corridor so lines stay parallel.
const sideUse = {};
const corridorFor = (entity, gutterKey) => {
  const colIndex = Number(gutterKey.slice(1)); // Gk sits right of column k
  const leftOfGutter = entity.col <= colIndex;
  const col = COLUMNS[entity.col - 1];
  const sign = leftOfGutter ? 1 : -1;
  const edgeX = col.centerX + sign * (col.areaW / 2);
  const key = `${entity.id}:${gutterKey}:${leftOfGutter ? 'R' : 'L'}`;
  const idx = sideUse[key] ?? 0;
  sideUse[key] = idx + 1;
  return edgeX + sign * (24 + idx * 14);
};

for (const r of RELS) {
  if (r.long) {
    const a = byId[r.a];
    const b = byId[r.b];
    const sourceChannel = a.col < b.col ? `G${a.col}` : `G${a.col - 1}`;
    const targetChannel = a.col < b.col ? `G${b.col - 1}` : `G${b.col}`;
    r.sourceX = corridorFor(a, sourceChannel);
    r.targetX = corridorFor(b, targetChannel);
    r.diamondX = (r.sourceX + r.targetX) / 2;
    r.diamondY = TOP_ROUTE_Y;
  } else {
    r.diamondX = gutters[r.gutter].x;
    r.aCorridor = corridorFor(byId[r.a], r.gutter);
    r.bCorridor = corridorFor(byId[r.b], r.gutter);
  }
}

// ---------------------------------------------------------------------------
// XML
// ---------------------------------------------------------------------------
const cells = [];

const pushVertex = (id, value, style, x, y, w, h) => {
  cells.push(
    `<mxCell id="${esc(id)}" value="${esc(value)}" style="${esc(style)}" vertex="1" parent="1">` +
      `<mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry" />` +
      `</mxCell>`
  );
};

const pushEdge = (id, from, to, style, points = []) => {
  const pts = points.length
    ? `<Array as="points">${points
        .map(([x, y]) => `<mxPoint x="${x}" y="${y}" />`)
        .join('')}</Array>`
    : '';
  cells.push(
    `<mxCell id="${esc(id)}" value="" style="${esc(style)}" edge="1" parent="1" source="${esc(
      from
    )}" target="${esc(to)}">` +
      `<mxGeometry relative="1" as="geometry">${pts}</mxGeometry>` +
      `</mxCell>`
  );
};

// Entities
for (const e of ENTITIES) {
  const domain = DOMAIN[e.domain];
  const dashed = e.external || e.badge ? 'dashed=1;dashPattern=6 4;' : '';
  const style =
    `rounded=0;whiteSpace=wrap;html=1;fillColor=${domain.body};strokeColor=${domain.border};` +
    `strokeWidth=2.4;${FONT}fontSize=12;fontStyle=1;fontColor=#0F172A;${dashed}`;

  const badge = e.badge ? `<div style="font-size:8px;line-height:10px;color:#B45309;">${esc(e.badge)}</div>` : '';
  const dep = e.deprecated
    ? `<div style="font-size:7px;line-height:9px;color:#9F1239;">เลิกใช้งาน</div>`
    : '';
  const note = e.note
    ? `<div style="font-size:6.5px;line-height:8px;color:#64748B;">${esc(e.note)}</div>`
    : '';

  const value =
    `<div style="font-size:12px;font-weight:bold;line-height:15px;">${esc(e.title)}</div>` +
    `<div style="font-size:8px;font-weight:normal;line-height:10px;color:#475569;">${esc(e.th)}</div>` +
    badge +
    dep +
    note;

  pushVertex(`ent-${e.id}`, value, style, e.entityX, e.entityY, ENTITY_W, ENTITY_H);
}

// Attributes
for (const e of ENTITIES) {
  e.cols.forEach((attr, index) => {
    const isTop = index < e.nTop;
    const rowIndex = isTop ? index : index - e.nTop;
    const x = (isTop ? e.topStartX : e.bottomStartX) + rowIndex * OVAL_PITCH;
    const y = isTop ? e.rowY : e.rowY + 158;

    const key = attr.key || '';
    const isPK = key.includes('PK');
    const isFK = key.includes('FK');
    const isUQ = key.includes('UQ');
    const isLogical = key === 'LOGICAL';

    let stroke = '#94A3B8';
    let strokeWidth = 1.2;
    let dash = '';
    let extra = '';

    if (isFK) {
      stroke = '#1E40AF';
      strokeWidth = 1.5;
      extra += ' · FK';
    }
    if (isUQ) {
      stroke = isFK ? '#1E40AF' : '#0F766E';
      strokeWidth = 1.5;
      extra += ' · UQ';
    }
    if (isPK) {
      stroke = '#B45309';
      strokeWidth = 1.8;
    }
    if (isLogical) {
      stroke = '#9F1239';
      strokeWidth = 1.5;
      dash = 'dashed=1;dashPattern=4 3;';
      extra += ' · logical';
    }
    if (attr.pending) {
      dash = 'dashed=1;dashPattern=4 3;';
      extra += ' †';
      if (!isPK && !isFK && !isUQ && !isLogical) stroke = '#B45309';
    }

    const style =
      `ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=${stroke};` +
      `strokeWidth=${strokeWidth};${dash}${FONT}fontSize=8;fontColor=#0F172A;`;

    const value =
      `<div style="font-size:8px;font-weight:bold;line-height:10px;${isPK ? 'text-decoration:underline;' : ''}">${esc(
        attr.name
      )}</div>` +
      `<div style="font-size:6.5px;line-height:9px;color:#475569;">${esc(attr.type + extra)}</div>`;

    const id = `attr-${e.id}-${slug(attr.name)}`;
    pushVertex(id, value, style, x, y, OVAL_W, OVAL_H);

    // Route attribute edges through a horizontal "bus" between the oval row
    // and the entity, so a line never cuts through a neighbouring oval.
    const ovalCX = x + OVAL_W / 2;
    const busY = isTop ? e.rowY + 60 : e.rowY + 148;
    pushEdge(
      `attr-edge-${e.id}-${slug(attr.name)}`,
      `ent-${e.id}`,
      id,
      'endArrow=none;html=1;strokeColor=#CBD5E1;strokeWidth=0.8;',
      [
        [e.cx, busY],
        [ovalCX, busY],
      ]
    );
  });
}

// Relationship diamonds + routed edges
for (const r of RELS) {
  const dashed = Boolean(r.dashed);
  const style =
    `rhombus;whiteSpace=wrap;html=1;fillColor=${dashed ? '#FFF1F2' : '#FEF3C7'};` +
    `strokeColor=${dashed ? '#9F1239' : '#B45309'};strokeWidth=1.6;` +
    `${dashed ? 'dashed=1;dashPattern=5 3;' : ''}${FONT}fontSize=9.5;fontColor=#0F172A;`;

  const value =
    `<div style="font-size:9.5px;font-weight:bold;line-height:12px;">${esc(r.name)}</div>` +
    `<div style="font-size:8px;line-height:10px;">${esc(r.cardA)} : ${esc(r.cardB)}</div>` +
    `<div style="font-size:6.5px;line-height:9px;color:${dashed ? '#9F1239' : '#92400E'};">${esc(
      r.fk
    )}${dashed ? ' · logical' : ''}</div>`;

  pushVertex(`rel-${r.id}`, value, style, r.diamondX - 85, r.diamondY - 50, 170, 100);

  const edgeStyle =
    `endArrow=none;html=1;strokeColor=${dashed ? '#9F1239' : '#334155'};strokeWidth=1.4;` +
    `${dashed ? 'dashed=1;dashPattern=5 3;' : ''}`;

  if (r.long) {
    pushEdge(`edge-${r.id}-a`, `ent-${r.a}`, `rel-${r.id}`, edgeStyle, [
      [r.sourceX, r.aY],
      [r.sourceX, TOP_ROUTE_Y],
    ]);
    pushEdge(`edge-${r.id}-b`, `rel-${r.id}`, `ent-${r.b}`, edgeStyle, [
      [r.targetX, TOP_ROUTE_Y],
      [r.targetX, r.bY],
    ]);
  } else {
    pushEdge(`edge-${r.id}-a`, `ent-${r.a}`, `rel-${r.id}`, edgeStyle, [
      [r.aCorridor, r.aY],
      [r.aCorridor, r.diamondY],
    ]);
    pushEdge(`edge-${r.id}-b`, `ent-${r.b}`, `rel-${r.id}`, edgeStyle, [
      [r.bCorridor, r.bY],
      [r.bCorridor, r.diamondY],
    ]);
  }
}

// ---------------------------------------------------------------------------
// Header, legend, footnote
// ---------------------------------------------------------------------------
const attrCount = ENTITIES.reduce((sum, e) => sum + e.cols.length, 0);

pushVertex(
  'title',
  'ER Diagram (Chen Notation) — ระบบ P-BAC (ฉบับละเอียดทุกคอลัมน์)',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=24;fontStyle=1;fontColor=#0F172A;`,
  100,
  18,
  2400,
  40
);

pushVertex(
  'subtitle',
  `รูปสี่เหลี่ยม = Entity • วงรี = Attribute • สี่เหลี่ยมขนมเปียกปูน = Relationship • ${ENTITIES.length} entity • ${attrCount} attribute • ${RELS.length} relationship • วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต`,
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10.5;fontColor=#475569;`,
  100,
  58,
  4200,
  24
);

// Legend
pushVertex(
  'legend-bg',
  '',
  `rounded=1;arcSize=3;html=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1;`,
  8800,
  20,
  3200,
  190
);
pushVertex(
  'legend-title',
  'สัญลักษณ์ (Chen Notation)',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=12;fontStyle=1;fontColor=#0F172A;`,
  8820,
  26,
  400,
  22
);

pushVertex('legend-ent', 'TABLE', `rounded=0;whiteSpace=wrap;html=1;fillColor=#EFF6FF;strokeColor=#1E40AF;strokeWidth=1.5;${FONT}fontSize=7;fontStyle=1;`, 8820, 58, 58, 24);
pushVertex('legend-ent-text', 'Entity = ตาราง', `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`, 8886, 58, 160, 24);
pushVertex('legend-attr', 'attr', `ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#94A3B8;strokeWidth=1.2;${FONT}fontSize=7;`, 9060, 58, 58, 24);
pushVertex('legend-attr-text', 'Attribute = คอลัมน์', `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`, 9126, 58, 170, 24);
pushVertex('legend-pk', 'id', `ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#B45309;strokeWidth=1.6;${FONT}fontSize=7;fontStyle=4;`, 9310, 58, 58, 24);
pushVertex('legend-pk-text', 'PK (ขีดเส้นใต้)', `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`, 9376, 58, 150, 24);
pushVertex('legend-fk', 'fk', `ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#1E40AF;strokeWidth=1.5;${FONT}fontSize=7;`, 9540, 58, 58, 24);
pushVertex('legend-fk-text', 'FK (ขอบน้ำเงิน)', `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`, 9606, 58, 150, 24);

pushVertex('legend-rel', 'rel', `rhombus;whiteSpace=wrap;html=1;fillColor=#FEF3C7;strokeColor=#B45309;strokeWidth=1.4;${FONT}fontSize=6.5;`, 8820, 96, 58, 30);
pushVertex('legend-rel-text', 'Relationship', `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`, 8886, 96, 150, 30);
pushVertex('legend-logical', 'rel', `rhombus;whiteSpace=wrap;html=1;fillColor=#FFF1F2;strokeColor=#9F1239;strokeWidth=1.4;dashed=1;dashPattern=5 3;${FONT}fontSize=6.5;`, 9060, 96, 58, 30);
pushVertex('legend-logical-text', 'Logical link (ไม่มี FK)', `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#9F1239;`, 9126, 96, 200, 30);
pushVertex('legend-pending', '†', `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=12;fontStyle=1;fontColor=#B45309;`, 9340, 96, 30, 30);
pushVertex('legend-pending-text', 'คอลัมน์รอ migration', `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`, 9370, 96, 220, 30);

pushVertex('legend-pending-table', 'TABLE', `rounded=0;whiteSpace=wrap;html=1;fillColor=#F5F3FF;strokeColor=#6D28D9;strokeWidth=1.5;dashed=1;dashPattern=6 4;${FONT}fontSize=6.5;`, 8820, 140, 58, 24);
pushVertex('legend-pending-table-text', '‡ ตารางรอ migration', `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`, 8886, 140, 220, 24);
pushVertex('legend-auth-text', 'auth.users = ตารางภายนอก Supabase Auth', `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`, 9126, 140, 520, 24);
pushVertex('legend-count', `Cardinality ใน diamond = source : target • PK / FK / UQ ดูจากสีและขีดเส้นใต้`, `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=8.5;fontColor=#64748B;`, 8820, 172, 3100, 24);

// Footnote
pushVertex(
  'note',
  'หมายเหตุ : แผนภาพนี้แสดงทุกตารางและทุกคอลัมน์ของฐานข้อมูล P-BAC • รูปสี่เหลี่ยม = Entity, วงรี = Attribute, สี่เหลี่ยมขนมเปียกปูน = Relationship • PK ขีดเส้นใต้, FK ขอบน้ำเงิน, UQ ขอบเขียว • เส้นประแดง = ความสัมพันธ์เชิงตรรกะที่ไม่มี FK • ตัวเลขใน diamond = cardinality (source : target)<br>' +
    '† = คอลัมน์ที่รอ migration (20261203_grade_system_numeric.sql / 20261030_add_facebook_sync_columns.sql) • ‡ = ตารางที่รอ migration (hero_slides, academic_calendar) • teacher_reviews เลิกใช้งานแล้วแต่ยังอยู่ในฐานข้อมูล • auth.users เป็นตารางภายนอกของ Supabase Auth',
  `text;html=1;${FONT}whiteSpace=wrap;strokeColor=none;fillColor=none;align=left;verticalAlign=top;fontSize=9;fontColor=#64748B;`,
  100,
  3040,
  PAGE_W - 200,
  120
);

// ---------------------------------------------------------------------------
// Write
// ---------------------------------------------------------------------------
const xml =
  `<mxfile host="app.diagrams.net" modified="${new Date().toISOString()}" agent="P-BAC Chen full generator" version="24.7.17" type="device">` +
  `<diagram id="pbac-er-chen-full" name="P-BAC ER Chen Full">` +
  `<mxGraphModel dx="2000" dy="1200" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${PAGE_W}" pageHeight="${PAGE_H}" math="0" shadow="0">` +
  `<root><mxCell id="0" /><mxCell id="1" parent="0" />` +
  cells.join('') +
  `</root></mxGraphModel></diagram></mxfile>`;

const outFile = path.join(__dirname, 'ER-P-BAC-Chen-Full.drawio');
fs.writeFileSync(outFile, xml, 'utf8');

const viewerData = JSON.stringify({
  xml,
  nav: true,
  resize: false,
  border: 0,
  toolbar: '',
  fit: false,
  zoom: 1,
});
const htmlAttr = viewerData
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

const preview = `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-BAC ER Diagram (Chen Full) — draw.io preview</title>
<style>
  html,body{margin:0;padding:0;background:#f8fafc;font-family:system-ui,sans-serif}
  .wrap{width:${PAGE_W + 40}px;max-width:none;overflow:visible;padding:16px}
  .note{font-size:12px;color:#475569;margin-bottom:10px}
  .mxgraph{background:#fff;border:1px solid #e2e8f0;border-radius:8px;width:${PAGE_W}px;height:${PAGE_H}px}
</style>
</head>
<body>
<div class="wrap">
  <div class="note">พรีวิวจากไฟล์ <b>ER-P-BAC-Chen-Full.drawio</b> — เปิดไฟล์นี้ใน draw.io เพื่อแก้ไขได้</div>
  <div class="mxgraph" data-mxgraph="${htmlAttr}"></div>
</div>
<script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>`;
fs.writeFileSync(path.join(__dirname, 'ER-P-BAC-Chen-Full-preview.html'), preview, 'utf8');

console.log(`Wrote ${outFile}`);
console.log(`Page ${PAGE_W} x ${PAGE_H}, entities ${ENTITIES.length}, attributes ${attrCount}, relationships ${RELS.length}, cells ${cells.length}`);
