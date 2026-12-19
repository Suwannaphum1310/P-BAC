/**
 * Generates an editable draw.io (diagrams.net) file for the P-BAC DFD.
 *
 * Run:  node docs/dfd/generate-drawio.mjs
 * Out:  docs/dfd/pbac-dfd.drawio
 *
 * The layout intentionally mirrors the 6-process / 14-store diagram:
 *   E1–E5  external entities
 *   P1–P6  internal processes
 *   D1–D14 data stores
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

const PAGE_W = 2100;
const PAGE_H = 1290;

const FONT = 'fontFamily=Tahoma;';

const STYLE = {
  title:
    `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=26;fontStyle=1;fontColor=#0F172A;`,
  subtitle:
    `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=12;fontColor=#475569;`,
  entity:
    `rounded=0;whiteSpace=wrap;html=1;${FONT}fillColor=#FFFFFF;strokeColor=#B91C1C;strokeWidth=2;fontSize=13;fontColor=#111827;`,
  entityLabel:
    `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=11;fontColor=#6B7280;`,
  process:
    `rounded=1;arcSize=14;whiteSpace=wrap;html=1;${FONT}fillColor=#DBEAFE;strokeColor=#1E40AF;strokeWidth=2;fontSize=13.5;fontColor=#0F172A;spacingLeft=10;spacingRight=8;`,
  boundary:
    'rounded=0;whiteSpace=wrap;html=1;fillColor=#EFF6FF;strokeColor=#60A5FA;strokeWidth=1.5;dashed=1;dashPattern=8 6;opacity=55;',
  store:
    `rounded=0;whiteSpace=wrap;html=1;${FONT}fillColor=#FEF3C7;strokeColor=#B45309;strokeWidth=1.5;fontSize=12;fontColor=#111827;align=left;verticalAlign=middle;spacingLeft=10;spacingRight=8;`,
  bar:
    `rounded=1;arcSize=50;whiteSpace=wrap;html=1;${FONT}fillColor=#0F172A;strokeColor=none;fontSize=10;fontColor=#FFFFFF;align=center;verticalAlign=middle;`,
  legendEntity:
    'rounded=0;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#B91C1C;strokeWidth=2;',
  legendProcess:
    'rounded=1;arcSize=20;whiteSpace=wrap;html=1;fillColor=#DBEAFE;strokeColor=#1E40AF;strokeWidth=2;',
  legendStore:
    'rounded=0;whiteSpace=wrap;html=1;fillColor=#FEF3C7;strokeColor=#B45309;strokeWidth=1.5;',
  legendText:
    `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10.5;fontColor=#334155;`,
  note:
    `text;html=1;${FONT}whiteSpace=wrap;strokeColor=none;fillColor=none;align=left;verticalAlign=top;fontSize=9;fontColor=#64748B;`,
};

const EDGE_BASE =
  `edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;${FONT}endArrow=block;endFill=1;strokeColor=#475569;strokeWidth=1.15;fontSize=10;fontColor=#334155;labelBackgroundColor=#FFFFFF;`;

const cells = [];

const pushVertex = (id, value, style, x, y, w, h) => {
  cells.push(
    `<mxCell id="${esc(id)}" value="${esc(value)}" style="${esc(style)}" vertex="1" parent="1">` +
      `<mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry" />` +
      `</mxCell>`
  );
};

const pushEdge = (id, from, to, label, style) => {
  cells.push(
    `<mxCell id="${esc(id)}" value="${esc(label || '')}" style="${esc(style)}" edge="1" parent="1" source="${esc(
      from
    )}" target="${esc(to)}">` +
      `<mxGeometry relative="1" as="geometry" />` +
      `</mxCell>`
  );
};

const procLabel = (num, text) =>
  `<span style="display:inline-block;width:26px;height:26px;line-height:26px;border-radius:50%;background:#1E3A8A;color:#FFFFFF;font-weight:bold;text-align:center;margin-right:7px;">${num}</span>${text}`;

// ---------------------------------------------------------------------------
// Header
// ---------------------------------------------------------------------------
pushVertex('title', 'ระบบสารสนเทศและศูนย์บริการ', STYLE.title, 24, 14, 900, 44);
pushVertex(
  'subtitle',
  'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต • 6 กระบวนการ • 14 แหล่งจัดเก็บข้อมูล • ระบบงานที่ใช้งานจริง • จัดเก็บ-สืบค้น-ส่งต่อข้อมูล',
  STYLE.subtitle,
  24,
  58,
  1350,
  24
);

// ---------------------------------------------------------------------------
// External entities (left)
// ---------------------------------------------------------------------------
const entities = [
  { id: 'E1', hint: 'ผู้สมัคร / ผู้ปกครอง', label: 'ผู้สมัครเรียน<br>และผู้ปกครอง', y: 250 },
  { id: 'E2', hint: 'ผู้ใช้งานทั่วไป', label: 'ผู้ใช้งานทั่วไป<br>ผู้สนใจศึกษาต่อ', y: 430 },
  { id: 'E3', hint: 'นักศึกษา', label: 'นักศึกษา', y: 610 },
  { id: 'E4', hint: 'อาจารย์', label: 'อาจารย์', y: 790 },
  { id: 'E5', hint: 'ผู้ดูแลระบบ / ผู้บริหาร', label: 'ผู้ดูแลระบบ<br>เจ้าหน้าที่', y: 970 },
];

entities.forEach((entity) => {
  pushVertex(`${entity.id}-label`, entity.hint, STYLE.entityLabel, 20, entity.y - 22, 200, 18);
  pushVertex(entity.id, `<b>${entity.label}</b>`, STYLE.entity, 20, entity.y, 200, 70);
});

// Facebook page (external service at the top)
pushVertex(
  'FB',
  '<b>Facebook Page วิทยาลัย</b><br>(ระบบภายนอก)',
  STYLE.entity,
  595,
  55,
  260,
  62
);

// ---------------------------------------------------------------------------
// Process boundary + processes
// ---------------------------------------------------------------------------
pushVertex('boundary', '', STYLE.boundary, 535, 135, 500, 900);

const processes = [
  { id: 'P1', num: 1, text: 'ระบบจัดการเนื้อหากิจกรรม<br>และการเผยแพร่ข้อมูล', y: 160 },
  { id: 'P2', num: 2, text: 'ระบบจัดการข้อมูลพื้นฐาน<br>และบุคลากร', y: 310 },
  { id: 'P3', num: 3, text: 'ระบบรับสมัครเรียนออนไลน์<br>และตรวจสอบสถานะ', y: 460 },
  { id: 'P4', num: 4, text: 'ระบบยืนยันตัวตน<br>และจัดการสิทธิ์', y: 610 },
  { id: 'P5', num: 5, text: 'ระบบบริการการศึกษา<br>(ผลการเรียน • การเข้าเรียน)', y: 760 },
  { id: 'P6', num: 6, text: 'ระบบรายงานสถิติ<br>และการแจ้งเตือน', y: 910 },
];

processes.forEach((process) => {
  pushVertex(process.id, procLabel(process.num, process.text), STYLE.process, 560, process.y, 280, 92);
});

// System boundary label
pushVertex(
  'layer-bar',
  'ชั้นกลาง (Intermediate Layer) : ชั้น 1 – ตรวจสอบ • ชั้น 2 – อนุมัติ • ชั้น 3 – ส่งต่อ',
  STYLE.bar,
  535,
  1046,
  500,
  28
);

// ---------------------------------------------------------------------------
// Data stores (right)
// ---------------------------------------------------------------------------
const stores = [
  { id: 'D7', title: 'ข่าวสารและโพสต์ Facebook', sub: 'news (source = facebook_post.id)', hint: 'ข่าว/โพสต์', y: 140 },
  { id: 'D8', title: 'ปฏิทินกิจกรรม/กิจกรรม', sub: 'academic_calendar', hint: 'ประกาศ/ปฏิทิน', y: 208 },
  { id: 'D9', title: 'สไลด์หน้าแรก (Hero)', sub: 'hero_slides', hint: 'สไลด์', y: 276 },
  { id: 'D12', title: 'เอกสาร/คู่มือ และหลักฐานการโหลด', sub: 'localStorage • public college documents • download logs', hint: 'เอกสาร/คู่มือ', y: 344 },
  { id: 'D13', title: 'กิจกรรม • คณะกรรมการ • ตำแหน่งงานเรียน', sub: 'localStorage • activities • committees • schedule versions', hint: 'กิจกรรม/หลักสูตร', y: 412 },
  { id: 'D14', title: 'ไฟล์รูปภาพและเอกสาร', sub: 'Supabase Storage • buckets: applications • avatars', hint: 'ไฟล์/รูปภาพและเอกสาร', y: 480 },
  { id: 'D2', title: 'ข้อมูลบุคลากร/อาจารย์', sub: 'teachers', hint: 'อาจารย์', y: 548 },
  { id: 'D3', title: 'ข้อมูลนักศึกษา', sub: 'students', hint: 'นักศึกษา', y: 616 },
  { id: 'D4', title: 'สาขา • วิชา • ห้อง • ตารางเรียน', sub: 'departments • subjects • rooms • schedule_entries', hint: 'สาขา/วิชา/ห้อง/ตารางเรียน', y: 684 },
  { id: 'D10', title: 'ข้อมูลใบสมัครเรียน', sub: 'applications', hint: 'ใบสมัคร', y: 752 },
  { id: 'D1', title: 'ข้อมูลผู้ใช้และสิทธิ์', sub: 'profiles • user_roles', hint: 'สิทธิ์', y: 820 },
  { id: 'D5', title: 'ข้อมูลการเข้าเรียน', sub: 'attendance', hint: 'เข้าเรียน', y: 888 },
  { id: 'D6', title: 'ข้อมูลผลการเรียน', sub: 'grades', hint: 'ผลการเรียน', y: 956 },
  { id: 'D11', title: 'ข้อมูลการแจ้งเตือน', sub: 'notifications', hint: 'แจ้งเตือน', y: 1024 },
];

stores.forEach((store) => {
  const label = `<b>${store.id}</b>&nbsp; ${store.title}<br><span style="font-size:10px;color:#92400E;">${store.sub}</span>`;
  pushVertex(store.id, label, STYLE.store, 1480, store.y, 560, 52);
  pushVertex(
    `hint-${store.id}`,
    store.hint,
    'text;html=1;strokeColor=none;fillColor=none;align=right;verticalAlign=middle;fontSize=10;fontColor=#475569;',
    1340,
    store.y + 14,
    128,
    24
  );
});

// ---------------------------------------------------------------------------
// Edges: external actors
// ---------------------------------------------------------------------------
const entityY = Object.fromEntries(entities.map((entity) => [entity.id, entity.y]));
const processY = Object.fromEntries(processes.map((process) => [process.id, process.y]));
const labelSlots = {};

const externalEdge = (id, from, to, label, exitY = 0.5, entryY = 0.5, reverse = false) => {
  const style =
    EDGE_BASE +
    (reverse
      ? `exitX=0;exitY=${exitY};entryX=1;entryY=${entryY};`
      : `exitX=1;exitY=${exitY};entryX=0;entryY=${entryY};`);
  pushEdge(id, from, to, '', style);

  // Put the label beside the source box instead of on the shared vertical trunk,
  // and give every label from the same source its own row so nothing overlaps.
  const sourceIsEntity = !reverse;
  const sourceY = sourceIsEntity ? entityY[from] + exitY * 70 : processY[from] + exitY * 92;
  const slot = labelSlots[from] || 0;
  labelSlots[from] = slot + 1;
  const labelX = sourceIsEntity ? 236 : 402;
  const align = sourceIsEntity ? 'left' : 'right';
  pushVertex(
    `lbl-${id}`,
    label,
    `text;html=1;${FONT}fontSize=10;fontColor=#334155;align=${align};verticalAlign=middle;`,
    labelX,
    sourceY - 6 + slot * 16,
    150,
    16
  );
};

// E1 — applicant / parent
externalEdge('x-e1-p3', 'E1', 'P3', 'ใบสมัคร • เอกสารสมัคร', 0.5, 0.2);
externalEdge('x-p3-e1', 'P3', 'E1', 'ผลการสมัคร • สถานะ', 0.35, 0.35, true);
externalEdge('x-p1-e1', 'P1', 'E1', 'ข่าว • สไลด์ • ปฏิทิน • เอกสาร', 0.3, 0.7, true);

// E2 — public visitor
externalEdge('x-e2-p1', 'E2', 'P1', 'ข่าวสาร • เอกสาร • ปฏิทิน', 0.3, 0.7);
externalEdge('x-p1-e2', 'P1', 'E2', 'ข่าว • สไลด์ • ปฏิทิน', 0.5, 0.3, true);
externalEdge('x-e2-p2', 'E2', 'P2', 'ข้อมูลสาขา • หลักสูตร', 0.6, 0.25);
externalEdge('x-p2-e2', 'P2', 'E2', 'ข่าวสาร/กิจกรรม', 0.45, 0.6, true);
externalEdge('x-e2-p3', 'E2', 'P3', 'แผนที่/สาขา • ข่าวสาร/กิจกรรม', 0.85, 0.55);

// E3 — student
externalEdge('x-e3-p4', 'E3', 'P4', 'เข้าสู่ระบบ', 0.35, 0.25);
externalEdge('x-p4-e3', 'P4', 'E3', 'ข้อมูลผู้ใช้ • สิทธิ์', 0.45, 0.65, true);
externalEdge('x-e3-p5', 'E3', 'P5', 'ตรวจสอบผลการเรียน • การเข้าเรียน', 0.75, 0.25);
externalEdge('x-p5-e3', 'P5', 'E3', 'ผลการเรียน • การเข้าเรียน', 0.45, 0.85, true);

// E4 — teacher
externalEdge('x-e4-p4', 'E4', 'P4', 'เข้าสู่ระบบ', 0.3, 0.7);
externalEdge('x-p4-e4', 'P4', 'E4', 'ข้อมูลผู้ใช้ • สิทธิ์', 0.85, 0.55, true);
externalEdge('x-e4-p5', 'E4', 'P5', 'บันทึกผลการเรียน • เช็คชื่อ', 0.65, 0.6);
externalEdge('x-p5-e4', 'P5', 'E4', 'รายชื่อนักศึกษา • ตารางสอน', 0.75, 0.8, true);

// E5 — admin / staff
externalEdge('x-e5-p2', 'E5', 'P2', 'บุคลากร • สาขา • วิชา • ห้อง', 0.15, 0.85);
externalEdge('x-p2-e5', 'P2', 'E5', 'จัดการข้อมูลพื้นฐาน', 0.95, 0.25, true);
externalEdge('x-e5-p3', 'E5', 'P3', 'พิจารณาอนุมัติ', 0.35, 0.85);
externalEdge('x-p3-e5', 'P3', 'E5', 'ผลการพิจารณา', 0.95, 0.45, true);
externalEdge('x-e5-p4', 'E5', 'P4', 'กำหนดสิทธิ์ผู้ใช้', 0.55, 0.9);
externalEdge('x-p4-e5', 'P4', 'E5', 'ข้อมูลสิทธิ์', 0.98, 0.6, true);
externalEdge('x-e5-p5', 'E5', 'P5', 'จัดการผล • การเข้าเรียน', 0.7, 0.9);
externalEdge('x-e5-p6', 'E5', 'P6', 'รายงานสถิติ', 0.85, 0.5);
externalEdge('x-p6-e5', 'P6', 'E5', 'รายงาน/แจ้งเตือน', 0.7, 0.9, true);

// Facebook <-> content process
pushEdge(
  'x-fb-p1',
  'FB',
  'P1',
  'โพสต์/ดึงข้อมูล Facebook (Graph API)',
  EDGE_BASE + 'exitX=0.35;exitY=1;entryX=0.35;entryY=0;'
);
pushEdge(
  'x-p1-fb',
  'P1',
  'FB',
  'ผลการซิงก์',
  EDGE_BASE + 'exitX=0.65;exitY=0;entryX=0.65;entryY=1;'
);

// ---------------------------------------------------------------------------
// Edges: process -> data store
// ---------------------------------------------------------------------------
const storeEdge = (from, to, label, exitY, entryY = 0.5) => {
  const id = `x-${from.toLowerCase()}-${to.toLowerCase()}`;
  pushEdge(
    id,
    from,
    to,
    label,
    EDGE_BASE + `startArrow=block;startFill=1;exitX=1;exitY=${exitY};entryX=0;entryY=${entryY};`
  );
};

storeEdge('P1', 'D7', '', 0.18);
storeEdge('P1', 'D8', '', 0.3);
storeEdge('P1', 'D9', '', 0.42);
storeEdge('P1', 'D12', '', 0.54);
storeEdge('P1', 'D13', '', 0.66);
storeEdge('P1', 'D14', '', 0.78, 0.3);

storeEdge('P2', 'D2', '', 0.25, 0.35);
storeEdge('P2', 'D3', '', 0.5, 0.35);
storeEdge('P2', 'D4', '', 0.75, 0.35);

storeEdge('P3', 'D10', '', 0.3);
storeEdge('P3', 'D3', '', 0.55, 0.7);
storeEdge('P3', 'D14', '', 0.8, 0.75);

storeEdge('P4', 'D1', '', 0.35);
storeEdge('P4', 'D4', '', 0.7, 0.7);

storeEdge('P5', 'D4', '', 0.3, 0.9);
storeEdge('P5', 'D5', '', 0.6, 0.35);
storeEdge('P5', 'D6', '', 0.85, 0.35);

storeEdge('P6', 'D11', '', 0.3);
storeEdge('P6', 'D5', '', 0.55, 0.75);
storeEdge('P6', 'D6', '', 0.8, 0.75);

// ---------------------------------------------------------------------------
// Edges: process <-> process
// ---------------------------------------------------------------------------
const processEdge = (id, from, to, label, exitX, entryX, down = true) => {
  const style =
    EDGE_BASE +
    `startArrow=block;startFill=1;exitX=${exitX};exitY=${down ? 1 : 0};entryX=${entryX};entryY=${down ? 0 : 1};`;
  pushEdge(id, from, to, label, style);
};

processEdge('x-p1-p2', 'P1', 'P2', 'ข้อมูลพื้นฐาน (สาขา/วิชา/บุคลากร)', 0.4, 0.4, true);
processEdge('x-p3-p2', 'P3', 'P2', 'ผู้ผ่านการคัดเลือก → ข้อมูลนักศึกษา', 0.6, 0.6, false);
processEdge('x-p4-p3', 'P4', 'P3', 'ผู้สมัคร → ตั้งค่าบัญชีนักศึกษา', 0.4, 0.4, false);
processEdge('x-p4-p5', 'P4', 'P5', 'สิทธิ์การเข้าใช้ → ข้อมูลวิชาการ', 0.6, 0.6, true);
processEdge('x-p5-p6', 'P5', 'P6', 'ผลการเรียน/เข้าเรียน → รายงาน', 0.4, 0.4, true);

// ---------------------------------------------------------------------------
// Legend + note
// ---------------------------------------------------------------------------
const legendX = 24;
const legendY = 1114;

pushVertex('leg-entity', '', STYLE.legendEntity, legendX, legendY, 24, 16);
pushVertex('leg-entity-text', 'หน่วยงานภายนอก', STYLE.legendText, legendX + 32, legendY - 2, 180, 20);

pushVertex('leg-process', '', STYLE.legendProcess, legendX, legendY + 30, 24, 16);
pushVertex('leg-process-text', 'กระบวนการทำงาน', STYLE.legendText, legendX + 32, legendY + 28, 180, 20);

pushVertex('leg-store', '', STYLE.legendStore, legendX, legendY + 60, 24, 16);
pushVertex('leg-store-text', 'แหล่งจัดเก็บข้อมูล', STYLE.legendText, legendX + 32, legendY + 58, 180, 20);

pushEdge(
  'leg-arrow',
  '',
  '',
  '',
  'endArrow=block;endFill=1;html=1;strokeColor=#334155;strokeWidth=1.4;'
);
// replace the empty legend arrow with a line cell (no source/target)
cells.pop();
cells.push(
  `<mxCell id="leg-arrow" value="" style="${esc(
    'endArrow=block;endFill=1;html=1;strokeColor=#334155;strokeWidth=1.4;'
  )}" edge="1" parent="1">` +
    `<mxGeometry x="${legendX}" y="${legendY + 98}" width="30" height="0" relative="1" as="geometry">` +
    `<mxPoint x="${legendX}" y="${legendY + 98}" as="sourcePoint" />` +
    `<mxPoint x="${legendX + 30}" y="${legendY + 98}" as="targetPoint" />` +
    `</mxGeometry></mxCell>`
);
pushVertex('leg-arrow-text', 'ทิศทางของข้อมูล', STYLE.legendText, legendX + 38, legendY + 88, 180, 20);

pushVertex(
  'note',
  'หมายเหตุ : E1–E5 ผู้ใช้ระบบ/เจ้าหน้าที่ • แหล่งข้อมูล 14 แหล่ง หมายถึง แหล่งข้อมูลภายในที่ใช้งาน (ไม่รวมระบบภายนอก) • ลูกศรแสดงทิศทางของข้อมูล (หัวสองทาง = อ่าน/เขียน) • D12/D13 เก็บใน localStorage ของเบราว์เซอร์ ส่วน D14 เก็บไฟล์ใน Supabase Storage',
  STYLE.note,
  24,
  1230,
  1600,
  40
);

// ---------------------------------------------------------------------------
// Build file
// ---------------------------------------------------------------------------
const xml =
  `<mxfile host="app.diagrams.net" modified="${new Date().toISOString()}" agent="P-BAC DFD generator" version="24.7.17" type="device">` +
  `<diagram id="pbac-dfd" name="P-BAC DFD (6 processes / 14 stores)">` +
  `<mxGraphModel dx="1600" dy="1000" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${PAGE_W}" pageHeight="${PAGE_H}" math="0" shadow="0">` +
  `<root><mxCell id="0" /><mxCell id="1" parent="0" />` +
  cells.join('') +
  `</root></mxGraphModel></diagram></mxfile>`;

const outFile = path.join(__dirname, 'pbac-dfd.drawio');
fs.writeFileSync(outFile, xml, 'utf8');

// Standalone preview that renders the same XML with the official draw.io viewer.
const viewerData = JSON.stringify({ xml, nav: true, resize: false, border: 0, toolbar: '', fit: false, zoom: 1 });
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
<title>P-BAC DFD — draw.io preview</title>
<style>
  html,body{margin:0;padding:0;background:#f8fafc;font-family:system-ui,sans-serif}
  .wrap{width:2140px;max-width:none;overflow:visible;padding:16px}
  .note{font-size:12px;color:#475569;margin-bottom:10px}
  .mxgraph{background:#fff;border:1px solid #e2e8f0;border-radius:8px;width:2100px;height:1290px}
</style>
</head>
<body>
<div class="wrap">
  <div class="note">พรีวิวจากไฟล์ <b>pbac-dfd.drawio</b> — เปิดไฟล์นี้ใน draw.io เพื่อแก้ไขได้</div>
  <div class="mxgraph" data-mxgraph="${htmlAttr}"></div>
</div>
<script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>`;
fs.writeFileSync(path.join(__dirname, 'pbac-dfd-preview.html'), preview, 'utf8');

console.log(`Wrote ${outFile} (${(xml.length / 1024).toFixed(1)} KB, ${cells.length} cells)`);
console.log(`Preview: ${path.join(__dirname, 'pbac-dfd-preview.html')}`);
