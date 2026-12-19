/**
 * Chen-notation ER diagram for P-BAC (rectangles = entities, ovals = attributes,
 * diamonds = relationships). Editable draw.io output.
 *
 * Run:  node docs/er/generate-er-chen-drawio.mjs
 * Out:  docs/er/pbac-er-chen.drawio
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const PAGE_W = 2600;
const PAGE_H = 2000;
const FONT = 'fontFamily=Tahoma;';

const DOMAIN = {
  auth: { body: '#F8FAFC', border: '#334155' },
  people: { body: '#EFF6FF', border: '#1E40AF' },
  academic: { body: '#F0FDFA', border: '#0F766E' },
  student: { body: '#FFF1F2', border: '#9F1239' },
  result: { body: '#FFFBEB', border: '#B45309' },
};

const ENTITIES = [
  { id: 'user', label: 'USER', th: 'ผู้ใช้ระบบ', domain: 'auth', x: 120, y: 180, external: true },
  { id: 'profile', label: 'PROFILE', th: 'โปรไฟล์', domain: 'people', x: 520, y: 180 },
  { id: 'role', label: 'ROLE', th: 'สิทธิ์การใช้งาน', domain: 'people', x: 520, y: 480 },
  { id: 'department', label: 'DEPARTMENT', th: 'สาขาวิชา', domain: 'academic', x: 1000, y: 520 },
  { id: 'teacher', label: 'TEACHER', th: 'อาจารย์', domain: 'academic', x: 400, y: 900 },
  { id: 'subject', label: 'SUBJECT', th: 'รายวิชา', domain: 'academic', x: 1000, y: 900 },
  { id: 'student', label: 'STUDENT', th: 'นักศึกษา', domain: 'student', x: 1600, y: 900 },
  { id: 'room', label: 'ROOM', th: 'ห้องเรียน', domain: 'academic', x: 400, y: 1300 },
  { id: 'schedule', label: 'SCHEDULE', th: 'ตารางเรียน', domain: 'academic', x: 1000, y: 1300 },
  { id: 'attendance', label: 'ATTENDANCE', th: 'การเข้าเรียน', domain: 'result', x: 1000, y: 1650 },
  { id: 'grade', label: 'GRADE', th: 'ผลการเรียน', domain: 'result', x: 1600, y: 1300 },
  { id: 'application', label: 'APPLICATION', th: 'ใบสมัครเรียน', domain: 'student', x: 2100, y: 900 },
];

const ENTITY_W = 200;
const ENTITY_H = 80;

const ATTRS = [
  { entity: 'user', name: 'user_id', x: 145, y: 80, pk: true },
  { entity: 'user', name: 'email', x: 20, y: 270 },
  { entity: 'profile', name: 'profile_id', x: 545, y: 80, pk: true },
  { entity: 'profile', name: 'full_name', x: 545, y: 300 },
  { entity: 'role', name: 'role_id', x: 760, y: 480, pk: true },
  { entity: 'role', name: 'role', x: 545, y: 600 },
  { entity: 'department', name: 'department_id', x: 1025, y: 400, pk: true },
  { entity: 'department', name: 'code', x: 720, y: 620 },
  { entity: 'department', name: 'name', x: 1220, y: 460 },
  { entity: 'teacher', name: 'teacher_id', x: 180, y: 900, pk: true },
  { entity: 'teacher', name: 'name', x: 180, y: 1020 },
  { entity: 'subject', name: 'subject_id', x: 800, y: 800, pk: true },
  { entity: 'subject', name: 'code', x: 800, y: 900 },
  { entity: 'subject', name: 'credits', x: 1230, y: 820 },
  { entity: 'student', name: 'student_id', x: 1625, y: 800, pk: true },
  { entity: 'student', name: 'first_name', x: 1380, y: 900 },
  { entity: 'student', name: 'year', x: 1820, y: 1020 },
  { entity: 'room', name: 'room_id', x: 425, y: 1200, pk: true },
  { entity: 'room', name: 'name', x: 425, y: 1420 },
  { entity: 'schedule', name: 'schedule_id', x: 1200, y: 1200, pk: true },
  { entity: 'schedule', name: 'day/period', x: 1200, y: 1400 },
  { entity: 'attendance', name: 'attendance_id', x: 780, y: 1650, pk: true },
  { entity: 'attendance', name: 'status', x: 1025, y: 1750 },
  { entity: 'grade', name: 'grade_id', x: 1820, y: 1300, pk: true },
  { entity: 'grade', name: 'score', x: 1625, y: 1420 },
  { entity: 'application', name: 'application_id', x: 2125, y: 800, pk: true },
  { entity: 'application', name: 'status', x: 2125, y: 1020 },
];

const ATTR_W = 150;
const ATTR_H = 50;

const RELS = [
  { id: 'r1', a: 'user', b: 'profile', name: 'has', fk: 'user_id', cardA: '1', cardB: '1', x: 360, y: 180 },
  { id: 'r2', a: 'user', b: 'role', name: 'assigned', fk: 'user_id', cardA: '1', cardB: 'N', x: 320, y: 330 },
  { id: 'r3', a: 'department', b: 'teacher', name: 'has', fk: 'department_id', cardA: '1', cardB: 'N', x: 700, y: 710 },
  { id: 'r4', a: 'department', b: 'student', name: 'has', fk: 'department_id', cardA: '1', cardB: 'N', x: 1300, y: 710 },
  { id: 'r5', a: 'department', b: 'subject', name: 'offers', fk: 'department_id', cardA: '1', cardB: 'N', x: 1000, y: 710 },
  {
    id: 'r6',
    a: 'department',
    b: 'schedule',
    name: 'manages',
    fk: 'department_id',
    cardA: '1',
    cardB: 'N',
    x: 780,
    y: 1180,
    viaA: [[970, 600], [970, 1223], [920, 1223]],
  },
  { id: 'r7', a: 'teacher', b: 'schedule', name: 'teaches', fk: 'teacher_id', cardA: '1', cardB: 'N', x: 620, y: 1200 },
  { id: 'r8', a: 'subject', b: 'schedule', name: 'scheduled', fk: 'subject_id', cardA: '1', cardB: 'N', x: 1000, y: 1100 },
  { id: 'r9', a: 'room', b: 'schedule', name: 'hosts', fk: 'room_id', cardA: '1', cardB: 'N', x: 700, y: 1300 },
  { id: 'r10', a: 'student', b: 'attendance', name: 'attends', fk: 'student_id', cardA: '1', cardB: 'N', x: 1250, y: 1450 },
  { id: 'r11', a: 'schedule', b: 'attendance', name: 'records', fk: 'schedule_entry_id', cardA: '1', cardB: 'N', x: 1000, y: 1480 },
  { id: 'r12', a: 'student', b: 'grade', name: 'receives', fk: 'student_id', cardA: '1', cardB: 'N', x: 1600, y: 1100 },
  { id: 'r13', a: 'subject', b: 'grade', name: 'assessed', fk: 'subject_id', cardA: '1', cardB: 'N', x: 1300, y: 1100 },
  {
    id: 'r14',
    a: 'application',
    b: 'student',
    name: 'becomes',
    fk: 'student_id_ref',
    cardA: '1',
    cardB: '1',
    x: 1850,
    y: 900,
    dashed: true,
  },
];

const REL_W = 140;
const REL_H = 86;

const cells = [];

const pushVertex = (id, value, style, x, y, w, h) => {
  cells.push(
    `<mxCell id="${esc(id)}" value="${esc(value)}" style="${esc(style)}" vertex="1" parent="1">` +
      `<mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry" />` +
      `</mxCell>`
  );
};

const pushEdge = (id, from, to, value, style, points = []) => {
  const pts = points.length
    ? `<Array as="points">${points
        .map(([x, y]) => `<mxPoint x="${x}" y="${y}" />`)
        .join('')}</Array>`
    : '';
  cells.push(
    `<mxCell id="${esc(id)}" value="${esc(value)}" style="${esc(style)}" edge="1" parent="1" source="${esc(
      from
    )}" target="${esc(to)}">` +
      `<mxGeometry relative="1" as="geometry">${pts}</mxGeometry>` +
      `</mxCell>`
  );
};

const slug = (value) => String(value).replace(/[^a-zA-Z0-9]+/g, '-');

// Entities
ENTITIES.forEach((entity) => {
  const domain = DOMAIN[entity.domain];
  const style =
    `rounded=0;whiteSpace=wrap;html=1;fillColor=${domain.body};strokeColor=${domain.border};strokeWidth=2;` +
    `${FONT}fontSize=13;fontStyle=1;fontColor=#0F172A;` +
    (entity.external ? 'dashed=1;dashPattern=6 4;' : '');
  const value =
    `<div style="font-size:13px;font-weight:bold;line-height:16px;">${esc(entity.label)}</div>` +
    `<div style="font-size:8px;font-weight:normal;line-height:11px;color:#475569;">${esc(entity.th)}</div>`;
  pushVertex(`ent-${entity.id}`, value, style, entity.x, entity.y, ENTITY_W, ENTITY_H);
});

// Attributes
ATTRS.forEach((attr) => {
  const style =
    `ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#94A3B8;strokeWidth=1.2;` +
    `${FONT}fontSize=9;fontColor=#0F172A;`;
  const value = attr.pk
    ? `<span style="text-decoration:underline;font-weight:bold;">${esc(attr.name)}</span><br>` +
      `<span style="font-size:7px;color:#B45309;">PK</span>`
    : esc(attr.name);
  const id = `attr-${attr.entity}-${slug(attr.name)}`;
  pushVertex(id, value, style, attr.x, attr.y, ATTR_W, ATTR_H);
  pushEdge(
    `attr-edge-${attr.entity}-${slug(attr.name)}`,
    `ent-${attr.entity}`,
    id,
    '',
    'endArrow=none;html=1;strokeColor=#94A3B8;strokeWidth=1;'
  );
});

// Relationship diamonds + edges
RELS.forEach((rel) => {
  const dashed = Boolean(rel.dashed);
  const diamondStyle =
    `rhombus;whiteSpace=wrap;html=1;fillColor=${dashed ? '#FFF1F2' : '#FEF3C7'};` +
    `strokeColor=${dashed ? '#9F1239' : '#B45309'};strokeWidth=1.6;${FONT}fontSize=10;fontColor=#0F172A;` +
    (dashed ? 'dashed=1;dashPattern=5 3;' : '');
  const diamondValue =
    `<div style="font-size:10px;font-weight:bold;line-height:12px;">${esc(rel.name)}</div>` +
    `<div style="font-size:7.5px;line-height:10px;color:${dashed ? '#9F1239' : '#92400E'};">${esc(
      rel.fk
    )}</div>`;
  pushVertex(`rel-${rel.id}`, diamondValue, diamondStyle, rel.x, rel.y, REL_W, REL_H);

  const edgeStyle = (card) =>
    `endArrow=none;html=1;strokeColor=${dashed ? '#9F1239' : '#334155'};strokeWidth=1.4;` +
    `${FONT}fontSize=9;fontStyle=1;fontColor=${dashed ? '#9F1239' : '#0F172A'};labelBackgroundColor=#FFFFFF;` +
    (dashed ? 'dashed=1;dashPattern=5 3;' : '');

  pushEdge(`edge-${rel.id}-a`, `ent-${rel.a}`, `rel-${rel.id}`, rel.cardA, edgeStyle(), rel.viaA || []);
  pushEdge(`edge-${rel.id}-b`, `rel-${rel.id}`, `ent-${rel.b}`, rel.cardB, edgeStyle(), rel.viaB || []);
});

// Header
pushVertex(
  'title',
  'ER Diagram (Chen Notation) — ระบบ P-BAC',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=26;fontStyle=1;fontColor=#0F172A;`,
  40,
  18,
  1200,
  40
);
pushVertex(
  'subtitle',
  'รูปสี่เหลี่ยม = Entity • รูปวงรี = Attribute • รูปสี่เหลี่ยมขนมเปียกปูน = Relationship • วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10.5;fontColor=#475569;`,
  40,
  58,
  1600,
  24
);

// Legend
pushVertex(
  'legend-bg',
  '',
  `rounded=1;arcSize=3;html=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1;`,
  1780,
  80,
  800,
  230
);
pushVertex(
  'legend-title',
  'สัญลักษณ์ (Chen Notation)',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=13;fontStyle=1;fontColor=#0F172A;`,
  1800,
  92,
  420,
  24
);
pushVertex(
  'legend-ent',
  'TABLE',
  `rounded=0;whiteSpace=wrap;html=1;fillColor=#EFF6FF;strokeColor=#1E40AF;strokeWidth=1.5;${FONT}fontSize=8;fontStyle=1;`,
  1800,
  130,
  60,
  28
);
pushVertex(
  'legend-ent-text',
  'Entity = ตาราง',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#334155;`,
  1870,
  130,
  200,
  28
);
pushVertex(
  'legend-attr',
  'attr',
  `ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#94A3B8;strokeWidth=1.2;${FONT}fontSize=8;`,
  1800,
  170,
  60,
  28
);
pushVertex(
  'legend-attr-text',
  'Attribute = คอลัมน์',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#334155;`,
  1870,
  170,
  200,
  28
);
pushVertex(
  'legend-pk',
  'id',
  `ellipse;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#94A3B8;strokeWidth=1.2;${FONT}fontSize=8;fontStyle=4;`,
  1800,
  210,
  60,
  28
);
pushVertex(
  'legend-pk-text',
  'Primary Key (ขีดเส้นใต้)',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#334155;`,
  1870,
  210,
  220,
  28
);
pushVertex(
  'legend-rel',
  'rel',
  `rhombus;whiteSpace=wrap;html=1;fillColor=#FEF3C7;strokeColor=#B45309;strokeWidth=1.4;${FONT}fontSize=7;`,
  1800,
  250,
  60,
  34
);
pushVertex(
  'legend-rel-text',
  'Relationship = ความสัมพันธ์',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#334155;`,
  1870,
  250,
  240,
  34
);
pushVertex(
  'legend-line',
  '',
  'endArrow=none;html=1;strokeColor=#334155;strokeWidth=1.4;',
  2180,
  145,
  80,
  0
);
pushVertex(
  'legend-1',
  '1',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=center;verticalAlign=middle;fontSize=9;fontStyle=1;fontColor=#0F172A;`,
  2170,
  128,
  20,
  18
);
pushVertex(
  'legend-n',
  'N',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=center;verticalAlign=middle;fontSize=9;fontStyle=1;fontColor=#0F172A;`,
  2250,
  128,
  20,
  18
);
pushVertex(
  'legend-card-text',
  'Cardinality 1 : N',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#334155;`,
  2290,
  130,
  220,
  20
);
pushVertex(
  'legend-logical',
  'rel',
  `rhombus;whiteSpace=wrap;html=1;fillColor=#FFF1F2;strokeColor=#9F1239;strokeWidth=1.4;dashed=1;dashPattern=5 3;${FONT}fontSize=7;`,
  2180,
  170,
  60,
  34
);
pushVertex(
  'legend-logical-text',
  'Logical link (ไม่มี FK)',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#9F1239;`,
  2250,
  170,
  240,
  34
);
pushVertex(
  'legend-fk-text',
  'FK อยู่ใต้ชื่อความสัมพันธ์ เช่น has / department_id',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=top;fontSize=9;fontColor=#64748B;`,
  2180,
  214,
  360,
  36
);

// Footnote
pushVertex(
  'note',
  'หมายเหตุ : แผนภาพนี้เป็น ER Diagram แบบ Chen Notation — รูปสี่เหลี่ยม = Entity, รูปวงรี = Attribute, รูปสี่เหลี่ยมขนมเปียกปูน = Relationship • PK ขีดเส้นใต้ • FK แสดงใต้ชื่อความสัมพันธ์ • เส้นประสีแดง = ความสัมพันธ์เชิงตรรกะที่ไม่มี FK<br>' +
    'ตารางเนื้อหา (news, hero_slides, academic_calendar) และ application_trash แสดงใน ER ฉบับละเอียด (pbac-er.drawio) • ชื่อ attribute เป็นตัวอย่างคีย์หลัก/คีย์สำคัญ ไม่ได้แสดงทุกคอลัมน์',
  `text;html=1;${FONT}whiteSpace=wrap;strokeColor=none;fillColor=none;align=left;verticalAlign=top;fontSize=9.5;fontColor=#64748B;`,
  40,
  1860,
  2500,
  80
);

const xml =
  `<mxfile host="app.diagrams.net" modified="${new Date().toISOString()}" agent="P-BAC Chen ER generator" version="24.7.17" type="device">` +
  `<diagram id="pbac-er-chen" name="P-BAC ER (Chen)">` +
  `<mxGraphModel dx="1600" dy="1000" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${PAGE_W}" pageHeight="${PAGE_H}" math="0" shadow="0">` +
  `<root><mxCell id="0" /><mxCell id="1" parent="0" />` +
  cells.join('') +
  `</root></mxGraphModel></diagram></mxfile>`;

const outFile = path.join(__dirname, 'pbac-er-chen.drawio');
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
<title>P-BAC ER Diagram (Chen) — draw.io preview</title>
<style>
  html,body{margin:0;padding:0;background:#f8fafc;font-family:system-ui,sans-serif}
  .wrap{width:2640px;max-width:none;overflow:visible;padding:16px}
  .note{font-size:12px;color:#475569;margin-bottom:10px}
  .mxgraph{background:#fff;border:1px solid #e2e8f0;border-radius:8px;width:${PAGE_W}px;height:${PAGE_H}px}
</style>
</head>
<body>
<div class="wrap">
  <div class="note">พรีวิวจากไฟล์ <b>pbac-er-chen.drawio</b> — เปิดไฟล์นี้ใน draw.io เพื่อแก้ไขได้</div>
  <div class="mxgraph" data-mxgraph="${htmlAttr}"></div>
</div>
<script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>`;
fs.writeFileSync(path.join(__dirname, 'pbac-er-chen-preview.html'), preview, 'utf8');

console.log(`Wrote ${outFile} (${(xml.length / 1024).toFixed(1)} KB, ${cells.length} cells)`);
console.log(`Preview: ${path.join(__dirname, 'pbac-er-chen-preview.html')}`);
