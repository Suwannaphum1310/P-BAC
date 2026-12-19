/**
 * Generates an editable draw.io ER diagram for the P-BAC database.
 *
 * Run:  node docs/er/generate-er-drawio.mjs
 * Out:  docs/er/pbac-er.drawio
 *
 * Source of truth: src/integrations/supabase/types.ts + supabase/migrations/*
 * Public schema: 16 tables. auth.users is shown as the Supabase-managed parent.
 *
 * Legend:
 *   †  column added by migration 20261203_grade_system_numeric.sql (pending)
 *   ‡  table added by a pending migration (academic_calendar / hero_slides)
 *   dashed red = logical link with no FK in the database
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

const PAGE_W = 1760;
const PAGE_H = 1700;
const FONT = 'fontFamily=Tahoma;';
const W = 340;
const HEADER_H = 38;
const ROW_H = 15;
const PAD = 3;

const DOMAIN = {
  auth: { header: '#334155', body: '#F8FAFC', border: '#334155', label: 'Supabase Auth' },
  people: { header: '#1E40AF', body: '#EFF6FF', border: '#1E40AF', label: 'ผู้ใช้และสิทธิ์' },
  academic: { header: '#0F766E', body: '#F0FDFA', border: '#0F766E', label: 'ข้อมูลพื้นฐานการศึกษา' },
  student: { header: '#9F1239', body: '#FFF1F2', border: '#9F1239', label: 'นักศึกษาและใบสมัคร' },
  result: { header: '#B45309', body: '#FFFBEB', border: '#B45309', label: 'การเรียนและผลการเรียน' },
  content: { header: '#6D28D9', body: '#F5F3FF', border: '#6D28D9', label: 'เนื้อหาและการสื่อสาร' },
};

const col = (name, type, key = '') => ({ name, type, key });

// ---------------------------------------------------------------------------
// Entities. Columns mirror the live/target schema used by types.ts.
// students.education_level is intentionally omitted: it is not in the live DB
// or any migration; the level is derived from year + department code.
// ---------------------------------------------------------------------------
const ENTITIES = [
  {
    id: 'auth-users',
    title: 'auth.users',
    th: 'ผู้ใช้ Supabase Auth',
    domain: 'auth',
    external: true,
    x: 40,
    y: 170,
    cols: [col('id', 'uuid', 'PK'), col('email', 'text'), col('raw_user_meta_data', 'jsonb')],
  },
  {
    id: 'profiles',
    title: 'profiles',
    th: 'โปรไฟล์ผู้ใช้',
    domain: 'people',
    x: 40,
    y: 300,
    cols: [
      col('id', 'uuid', 'PK'),
      col('user_id', 'uuid · UQ', 'FK'),
      col('full_name', 'text'),
      col('position', 'text'),
      col('email', 'text'),
      col('phone', 'text'),
      col('avatar_url', 'text'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
  {
    id: 'user-roles',
    title: 'user_roles',
    th: 'สิทธิ์การใช้งาน',
    domain: 'people',
    x: 40,
    y: 520,
    cols: [
      col('id', 'uuid', 'PK'),
      col('user_id', 'uuid', 'FK'),
      col('role', 'app_role'),
      col('created_at', 'timestamptz'),
      col('UQ (user_id, role)', 'constraint', 'UQ'),
    ],
  },
  {
    id: 'notifications',
    title: 'notifications',
    th: 'การแจ้งเตือน',
    domain: 'people',
    x: 40,
    y: 665,
    cols: [
      col('id', 'uuid', 'PK'),
      col('user_id', 'uuid', 'FK'),
      col('title', 'text'),
      col('message', 'text'),
      col('type', 'text'),
      col('link', 'text'),
      col('is_read', 'boolean'),
      col('created_at', 'timestamptz'),
    ],
  },
  {
    id: 'departments',
    title: 'departments',
    th: 'สาขาวิชา',
    domain: 'academic',
    x: 460,
    y: 170,
    cols: [
      col('id', 'uuid', 'PK'),
      col('code', 'text · UQ', 'UQ'),
      col('name', 'text · UQ', 'UQ'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
  {
    id: 'teachers',
    title: 'teachers',
    th: 'อาจารย์',
    domain: 'academic',
    x: 460,
    y: 330,
    cols: [
      col('id', 'uuid', 'PK'),
      col('name', 'text'),
      col('email', 'text'),
      col('phone', 'text'),
      col('department_id', 'uuid', 'FK'),
      col('position', 'text'),
      col('specialization', 'text'),
      col('education', 'text'),
      col('bio', 'text'),
      col('avatar_url', 'text'),
      col('is_active', 'boolean'),
      col('display_order', 'integer'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
  {
    id: 'subjects',
    title: 'subjects',
    th: 'รายวิชา',
    domain: 'academic',
    x: 460,
    y: 625,
    cols: [
      col('id', 'uuid', 'PK'),
      col('code', 'text · UQ', 'UQ'),
      col('name', 'text'),
      col('department_id', 'uuid', 'FK'),
      col('credits', 'numeric(4,1) †'),
      col('category', 'text †'),
      col('teacher_name', 'text †'),
      col('year', 'integer †'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
  {
    id: 'rooms',
    title: 'rooms',
    th: 'ห้องเรียน',
    domain: 'academic',
    x: 460,
    y: 860,
    cols: [
      col('id', 'uuid', 'PK'),
      col('name', 'text'),
      col('building', 'text'),
      col('capacity', 'integer'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
  {
    id: 'schedule-entries',
    title: 'schedule_entries',
    th: 'ตารางเรียน',
    domain: 'academic',
    x: 460,
    y: 1035,
    cols: [
      col('id', 'uuid', 'PK'),
      col('department_id', 'uuid', 'FK'),
      col('subject_id', 'uuid', 'FK'),
      col('teacher_id', 'uuid', 'FK'),
      col('room_id', 'uuid', 'FK'),
      col('day_of_week', 'text'),
      col('period_start', 'integer'),
      col('period_span', 'integer'),
      col('subject_name', 'text'),
      col('teacher_name', 'text'),
      col('room_name', 'text'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
      col('UQ (dept, day, period)', 'constraint', 'UQ'),
    ],
  },
  {
    id: 'attendance',
    title: 'attendance',
    th: 'การเข้าเรียน',
    domain: 'result',
    x: 460,
    y: 1315,
    cols: [
      col('id', 'uuid', 'PK'),
      col('student_id', 'uuid', 'FK'),
      col('schedule_entry_id', 'uuid', 'FK'),
      col('check_in_time', 'timestamptz'),
      col('status', 'text'),
      col('note', 'text'),
      col('recorded_by', 'uuid', 'FK'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
  {
    id: 'students',
    title: 'students',
    th: 'ข้อมูลนักศึกษา',
    domain: 'student',
    x: 900,
    y: 170,
    cols: [
      col('id', 'uuid', 'PK'),
      col('student_id', 'text · UQ', 'UQ'),
      col('first_name', 'text'),
      col('last_name', 'text'),
      col('department_id', 'uuid', 'FK'),
      col('year', 'integer'),
      col('gpa', 'numeric(3,2)'),
      col('status', 'text'),
      col('email', 'text'),
      col('phone', 'text'),
      col('address', 'text'),
      col('birth_date', 'date'),
      col('enrollment_date', 'date'),
      col('avatar_url', 'text'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
  {
    id: 'grades',
    title: 'grades',
    th: 'ผลการเรียน',
    domain: 'result',
    x: 900,
    y: 510,
    cols: [
      col('id', 'uuid', 'PK'),
      col('student_id', 'uuid', 'FK'),
      col('subject_id', 'uuid', 'FK'),
      col('academic_year', 'integer'),
      col('semester', 'integer'),
      col('score', 'numeric(5,2) †'),
      col('max_score', 'numeric(5,2) †'),
      col('grade_letter', 'varchar(5)'),
      col('grade_point', 'numeric(3,2)'),
      col('credits', 'numeric(4,1) †'),
      col('conduct', 'integer †'),
      col('analysis', 'integer †'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
  {
    id: 'applications',
    title: 'applications',
    th: 'ใบสมัครเรียน',
    domain: 'student',
    x: 900,
    y: 805,
    cols: [
      col('id', 'uuid', 'PK'),
      col('status', 'text'),
      col('course', 'text'),
      col('education_level', 'text'),
      col('prefix', 'text'),
      col('first_name', 'text'),
      col('last_name', 'text'),
      col('id_card', 'text'),
      col('birth_date', 'date'),
      col('phone', 'text'),
      col('email', 'text'),
      col('line_id', 'text'),
      col('facebook', 'text'),
      col('address', 'text'),
      col('parent_name', 'text'),
      col('parent_relation', 'text'),
      col('parent_phone', 'text'),
      col('parent_occupation', 'text'),
      col('chronic_disease', 'text'),
      col('allergies', 'text'),
      col('previous_school', 'text'),
      col('gpa', 'numeric(3,2)'),
      col('graduation_year', 'text'),
      col('photo_url', 'text'),
      col('id_card_file_url', 'text'),
      col('house_reg_file_url', 'text'),
      col('transcript_file_url', 'text'),
      col('medical_cert_file_url', 'text'),
      col('parent_id_file_url', 'text'),
      col('created_at', 'timestamptz'),
    ],
  },
  {
    id: 'application-trash',
    title: 'application_trash',
    th: 'ถังขยะใบสมัคร',
    domain: 'student',
    x: 900,
    y: 1355,
    cols: [
      col('id', 'uuid', 'PK'),
      col('application_id', 'uuid · logical'),
      col('data', 'jsonb'),
      col('deleted_at', 'timestamptz'),
      col('deleted_by', 'text'),
      col('deletion_reason', 'text'),
    ],
  },
  {
    id: 'news',
    title: 'news',
    th: 'ข่าวสาร',
    domain: 'content',
    x: 1340,
    y: 170,
    cols: [
      col('id', 'uuid', 'PK'),
      col('title', 'text'),
      col('content', 'text'),
      col('category', 'text'),
      col('image_url', 'text'),
      col('author_id', 'uuid', 'FK'),
      col('is_published', 'boolean'),
      col('source', 'text'),
      col('facebook_post_id', 'text · UQ', 'UQ'),
      col('facebook_post_url', 'text'),
      col('facebook_embed', 'text'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
  {
    id: 'hero-slides',
    title: 'hero_slides',
    th: 'สไลด์หน้าแรก',
    domain: 'content',
    badge: '‡',
    x: 1340,
    y: 450,
    cols: [
      col('id', 'uuid', 'PK'),
      col('title_th', 'text'),
      col('title_en', 'text'),
      col('subtitle_th', 'text'),
      col('subtitle_en', 'text'),
      col('media_url', 'text'),
      col('button_label_th', 'text'),
      col('button_label_en', 'text'),
      col('button_url', 'text'),
      col('display_order', 'integer'),
      col('is_published', 'boolean'),
      col('duration_ms', 'integer'),
      col('transition', 'text'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
  {
    id: 'academic-calendar',
    title: 'academic_calendar',
    th: 'ปฏิทินการศึกษา',
    domain: 'content',
    badge: '‡',
    x: 1340,
    y: 760,
    cols: [
      col('id', 'uuid', 'PK'),
      col('title', 'text'),
      col('start_date', 'date'),
      col('end_date', 'date'),
      col('date_display', 'text'),
      col('academic_year', 'integer'),
      col('semester', 'text'),
      col('category', 'text'),
      col('description', 'text'),
      col('color', 'text'),
      col('is_published', 'boolean'),
      col('display_order', 'integer'),
      col('created_at', 'timestamptz'),
      col('updated_at', 'timestamptz'),
    ],
  },
];

// ---------------------------------------------------------------------------
// XML helpers
// ---------------------------------------------------------------------------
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

const entityHeight = (entity) => HEADER_H + entity.cols.length * ROW_H + PAD;

const keyColor = { PK: '#B45309', FK: '#9F1239', UQ: '#475569' };

const entityLabel = (entity) => {
  const domain = DOMAIN[entity.domain];
  const rows = entity.cols
    .map((column, index) => {
      const bg = index % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      const key = column.key
        ? `<span style="display:inline-block;min-width:22px;font-size:7px;font-weight:bold;color:${
            keyColor[column.key]
          };">${column.key}</span>`
        : '<span style="display:inline-block;min-width:22px;"></span>';
      return (
        `<tr style="background:${bg};">` +
        `<td style="padding:0 5px;border-bottom:1px solid #E2E8F0;font-family:Tahoma;font-size:9px;line-height:14px;height:15px;white-space:nowrap;">` +
        `${key}<span style="color:#0F172A;font-weight:${column.key ? 'bold' : 'normal'};">${esc(
          column.name
        )}</span></td>` +
        `<td style="padding:0 5px;border-bottom:1px solid #E2E8F0;font-family:Tahoma;font-size:8px;line-height:14px;height:15px;color:#64748B;text-align:right;white-space:nowrap;">${esc(
          column.type
        )}</td>` +
        `</tr>`
      );
    })
    .join('');

  return (
    `<div style="background:${domain.header};color:#FFFFFF;padding:4px 8px 5px 8px;border-radius:6px 6px 0 0;">` +
    `<div style="font-size:12px;font-weight:bold;line-height:15px;">${esc(entity.title)}` +
    `<span style="float:right;font-size:7.5px;color:#FDE68A;font-weight:normal;">${entity.cols.length} cols${
      entity.badge ? ' ' + entity.badge : ''
    }</span></div>` +
    `<div style="font-size:8.5px;color:#E2E8F0;line-height:12px;">${esc(entity.th)}</div>` +
    `</div>` +
    `<table style="width:100%;border-collapse:collapse;table-layout:fixed;">` +
    `<colgroup><col style="width:68%"><col style="width:32%"></colgroup>` +
    `${rows}</table>`
  );
};

const boxes = {};

ENTITIES.forEach((entity) => {
  const h = entityHeight(entity);
  const domain = DOMAIN[entity.domain];
  const style =
    `rounded=1;arcSize=3;whiteSpace=wrap;html=1;${FONT}` +
    `fillColor=${domain.body};strokeColor=${domain.border};strokeWidth=1.5;` +
    `align=left;verticalAlign=top;spacing=0;overflow=hidden;` +
    (entity.external ? 'dashed=1;dashPattern=6 4;' : '');
  pushVertex(`tbl-${entity.id}`, entityLabel(entity), style, entity.x, entity.y, W, h);
  boxes[entity.id] = { x: entity.x, y: entity.y, w: W, h };
});

// ---------------------------------------------------------------------------
// Relationship helper. Source = child / FK holder, target = parent.
// ---------------------------------------------------------------------------
const anchor = (box, side, at) => {
  if (side === 'left') return { x: box.x, y: at, ax: 0, ay: (at - box.y) / box.h };
  if (side === 'right') return { x: box.x + box.w, y: at, ax: 1, ay: (at - box.y) / box.h };
  if (side === 'top') return { x: at, y: box.y, ax: (at - box.x) / box.w, ay: 0 };
  return { x: at, y: box.y + box.h, ax: (at - box.x) / box.w, ay: 1 };
};

const rel = ({
  id,
  from,
  to,
  fromSide = 'right',
  toSide = 'left',
  fromAt,
  toAt,
  via = [],
  startArrow = 'ERzeroToMany',
  endArrow = 'ERmandOne',
  dashed = false,
  color = '#475569',
  label = '',
}) => {
  const source = anchor(boxes[from], fromSide, fromAt);
  const target = anchor(boxes[to], toSide, toAt);

  const style =
    `edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;horizontal=1;${FONT}` +
    `startArrow=${startArrow};startFill=0;endArrow=${endArrow};endFill=0;` +
    `strokeColor=${color};strokeWidth=1.15;fontSize=8.5;fontColor=${color};labelBackgroundColor=#FFFFFF;` +
    `exitX=${source.ax.toFixed(4)};exitY=${source.ay.toFixed(4)};exitDx=0;exitDy=0;` +
    `entryX=${target.ax.toFixed(4)};entryY=${target.ay.toFixed(4)};entryDx=0;entryDy=0;` +
    (dashed ? 'dashed=1;dashPattern=6 4;' : '');

  pushEdge(`rel-${id}`, `tbl-${from}`, `tbl-${to}`, label, style, via);
};

// Auth / people
rel({
  id: 'profiles-auth',
  from: 'profiles',
  to: 'auth-users',
  fromSide: 'top',
  toSide: 'bottom',
  fromAt: 210,
  toAt: 210,
  startArrow: 'ERzeroToOne',
  endArrow: 'ERmandOne',
});
rel({
  id: 'roles-auth',
  from: 'user-roles',
  to: 'auth-users',
  fromSide: 'left',
  toSide: 'left',
  fromAt: 570,
  toAt: 230,
  via: [[20, 570], [20, 230]],
});
rel({
  id: 'notifications-auth',
  from: 'notifications',
  to: 'auth-users',
  fromSide: 'right',
  toSide: 'right',
  fromAt: 745,
  toAt: 200,
  via: [[410, 745], [410, 200]],
});

// Content authorship
rel({
  id: 'news-profiles',
  from: 'news',
  to: 'profiles',
  fromSide: 'left',
  toSide: 'right',
  fromAt: 300,
  toAt: 420,
  via: [[1300, 300], [1300, 120], [430, 120], [430, 420]],
});

// Attendance recorder
rel({
  id: 'attendance-auth',
  from: 'attendance',
  to: 'auth-users',
  fromSide: 'left',
  toSide: 'right',
  fromAt: 1400,
  toAt: 235,
  via: [[435, 1400], [435, 235]],
  endArrow: 'ERzeroToOne',
});

// Academic master
rel({
  id: 'teachers-departments',
  from: 'teachers',
  to: 'departments',
  fromSide: 'top',
  toSide: 'bottom',
  fromAt: 630,
  toAt: 630,
});
rel({
  id: 'subjects-departments',
  from: 'subjects',
  to: 'departments',
  fromSide: 'left',
  toSide: 'left',
  fromAt: 700,
  toAt: 280,
  via: [[440, 700], [440, 280]],
  endArrow: 'ERzeroToOne',
});
rel({
  id: 'schedule-departments',
  from: 'schedule-entries',
  to: 'departments',
  fromSide: 'left',
  toSide: 'left',
  fromAt: 1100,
  toAt: 200,
  via: [[450, 1100], [450, 200]],
});
rel({
  id: 'students-departments',
  from: 'students',
  to: 'departments',
  fromSide: 'left',
  toSide: 'right',
  fromAt: 250,
  toAt: 250,
  endArrow: 'ERzeroToOne',
});

// Schedule
rel({
  id: 'schedule-teachers',
  from: 'schedule-entries',
  to: 'teachers',
  fromSide: 'right',
  toSide: 'right',
  fromAt: 1150,
  toAt: 480,
  via: [[820, 1150], [820, 480]],
  endArrow: 'ERzeroToOne',
});
rel({
  id: 'schedule-subjects',
  from: 'schedule-entries',
  to: 'subjects',
  fromSide: 'right',
  toSide: 'right',
  fromAt: 1200,
  toAt: 740,
  via: [[840, 1200], [840, 740]],
  endArrow: 'ERzeroToOne',
});
rel({
  id: 'schedule-rooms',
  from: 'schedule-entries',
  to: 'rooms',
  fromSide: 'top',
  toSide: 'bottom',
  fromAt: 630,
  toAt: 630,
  endArrow: 'ERzeroToOne',
});
rel({
  id: 'attendance-schedule',
  from: 'attendance',
  to: 'schedule-entries',
  fromSide: 'top',
  toSide: 'bottom',
  fromAt: 630,
  toAt: 630,
  endArrow: 'ERzeroToOne',
});

// Results
rel({
  id: 'attendance-students',
  from: 'attendance',
  to: 'students',
  fromSide: 'right',
  toSide: 'left',
  fromAt: 1400,
  toAt: 400,
  via: [[860, 1400], [860, 400]],
});
rel({
  id: 'grades-students',
  from: 'grades',
  to: 'students',
  fromSide: 'top',
  toSide: 'bottom',
  fromAt: 1070,
  toAt: 1070,
});
rel({
  id: 'grades-subjects',
  from: 'grades',
  to: 'subjects',
  fromSide: 'left',
  toSide: 'right',
  fromAt: 700,
  toAt: 700,
});

// Logical links (no FK in the database)
rel({
  id: 'applications-students',
  from: 'applications',
  to: 'students',
  fromSide: 'right',
  toSide: 'right',
  fromAt: 900,
  toAt: 300,
  via: [[1280, 900], [1280, 300]],
  startArrow: 'ERzeroToMany',
  endArrow: 'ERzeroToOne',
  dashed: true,
  color: '#9F1239',
});

// Horizontal label for the logical link (draw.io rotates edge labels on long
// vertical segments, so use a separate text cell instead).
pushVertex(
  'label-logical',
  'logical',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=8.5;fontColor=#9F1239;`,
  1290,
  590,
  50,
  18
);
rel({
  id: 'trash-applications',
  from: 'application-trash',
  to: 'applications',
  fromSide: 'top',
  toSide: 'bottom',
  fromAt: 1070,
  toAt: 1070,
  startArrow: 'ERzeroToMany',
  endArrow: 'ERzeroToOne',
  dashed: true,
  color: '#9F1239',
  label: 'snapshot',
});

// ---------------------------------------------------------------------------
// Header, legend, footnote
// ---------------------------------------------------------------------------
pushVertex(
  'title',
  'ER Diagram — ฐานข้อมูลระบบ P-BAC',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=25;fontStyle=1;fontColor=#0F172A;`,
  40,
  18,
  1000,
  38
);
pushVertex(
  'subtitle',
  'Supabase PostgreSQL • 16 ตารางใน public schema + auth.users • ความสัมพันธ์ PK/FK และ cardinality • วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10.5;fontColor=#475569;`,
  40,
  58,
  1400,
  22
);

const legendY = 1547;
pushVertex(
  'legend-bg',
  '',
  `rounded=1;arcSize=3;html=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1;`,
  40,
  legendY - 12,
  1680,
  40
);
pushVertex(
  'legend-pk',
  'PK',
  `rounded=1;arcSize=20;html=1;${FONT}fillColor=#FEF3C7;strokeColor=#B45309;fontSize=8;fontStyle=1;fontColor=#92400E;align=center;verticalAlign=middle;`,
  52,
  legendY,
  28,
  16
);
pushVertex(
  'legend-pk-text',
  'Primary Key',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`,
  86,
  legendY - 2,
  90,
  20
);
pushVertex(
  'legend-fk',
  'FK',
  `rounded=1;arcSize=20;html=1;${FONT}fillColor=#FFE4E6;strokeColor=#9F1239;fontSize=8;fontStyle=1;fontColor=#9F1239;align=center;verticalAlign=middle;`,
  188,
  legendY,
  28,
  16
);
pushVertex(
  'legend-fk-text',
  'Foreign Key',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`,
  222,
  legendY - 2,
  90,
  20
);
pushVertex(
  'legend-uq',
  'UQ',
  `rounded=1;arcSize=20;html=1;${FONT}fillColor=#E2E8F0;strokeColor=#475569;fontSize=8;fontStyle=1;fontColor=#334155;align=center;verticalAlign=middle;`,
  326,
  legendY,
  28,
  16
);
pushVertex(
  'legend-uq-text',
  'Unique',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`,
  360,
  legendY - 2,
  60,
  20
);
pushVertex(
  'legend-solid',
  '',
  `endArrow=block;endFill=1;html=1;strokeColor=#475569;strokeWidth=1.4;`,
  440,
  legendY + 8,
  30,
  0
);
pushVertex(
  'legend-solid-text',
  'FK constraint',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`,
  480,
  legendY - 2,
  100,
  20
);
pushVertex(
  'legend-dashed',
  '',
  `endArrow=block;endFill=1;html=1;strokeColor=#9F1239;strokeWidth=1.4;dashed=1;dashPattern=6 4;`,
  600,
  legendY + 8,
  30,
  0
);
pushVertex(
  'legend-dashed-text',
  'logical link (no FK)',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#9F1239;`,
  640,
  legendY - 2,
  150,
  20
);
pushVertex(
  'legend-auth',
  '',
  `rounded=1;arcSize=3;html=1;fillColor=#F8FAFC;strokeColor=#334155;strokeWidth=1.2;dashed=1;dashPattern=6 4;`,
  810,
  legendY,
  28,
  16
);
pushVertex(
  'legend-auth-text',
  'Supabase Auth (external)',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`,
  846,
  legendY - 2,
  170,
  20
);
pushVertex(
  'legend-crow',
  '1 ─── N',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`,
  1030,
  legendY - 2,
  90,
  20
);
pushVertex(
  'legend-crow-text',
  'one-to-many (crow’s foot)',
  `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#64748B;`,
  1030,
  legendY + 14,
  180,
  18
);

const domainY = 1595;
pushVertex(
  'domain-bg',
  '',
  `rounded=1;arcSize=3;html=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1;`,
  40,
  domainY - 12,
  1680,
  40
);

const domainItems = [
  ['people', 52, 120],
  ['academic', 210, 170],
  ['student', 420, 160],
  ['result', 620, 170],
  ['content', 830, 160],
  ['auth', 1030, 140],
];

domainItems.forEach(([key, x, textW], index) => {
  const domain = DOMAIN[key];
  pushVertex(
    `domain-chip-${key}`,
    '',
    `rounded=1;arcSize=20;html=1;fillColor=${domain.header};strokeColor=${domain.header};`,
    x,
    domainY,
    16,
    16
  );
  pushVertex(
    `domain-text-${key}`,
    domain.label,
    `text;html=1;${FONT}strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontColor=#334155;`,
    x + 22,
    domainY - 2,
    textW,
    20
  );
});

pushVertex(
  'note',
  'หมายเหตุ : อ้างอิง schema จาก src/integrations/supabase/types.ts + migrations • auth.users จัดการโดย Supabase Auth • † ฟิลด์ใหม่ที่รอรัน migration 20261203_grade_system_numeric.sql<br>' +
    '‡ ตารางที่รอรัน migration (academic_calendar, hero_slides) • เส้นประสีแดง = ความสัมพันธ์เชิงตรรกะที่ไม่มี FK ในฐานข้อมูล<br>' +
    'students ไม่มีคอลัมน์ education_level (คำนวณระดับจาก year + รหัสสาขา) • teacher_reviews ถูกยกเลิกการใช้งานแล้ว',
  `text;html=1;${FONT}whiteSpace=wrap;strokeColor=none;fillColor=none;align=left;verticalAlign=top;fontSize=9;fontColor=#64748B;`,
  40,
  1634,
  1680,
  56
);

// ---------------------------------------------------------------------------
// Build file
// ---------------------------------------------------------------------------
const xml =
  `<mxfile host="app.diagrams.net" modified="${new Date().toISOString()}" agent="P-BAC ER generator" version="24.7.17" type="device">` +
  `<diagram id="pbac-er" name="P-BAC ER Diagram">` +
  `<mxGraphModel dx="1600" dy="1000" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${PAGE_W}" pageHeight="${PAGE_H}" math="0" shadow="0">` +
  `<root><mxCell id="0" /><mxCell id="1" parent="0" />` +
  cells.join('') +
  `</root></mxGraphModel></diagram></mxfile>`;

const outFile = path.join(__dirname, 'pbac-er.drawio');
fs.writeFileSync(outFile, xml, 'utf8');

// Standalone preview that renders the same XML with the official draw.io viewer.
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
<title>P-BAC ER Diagram — draw.io preview</title>
<style>
  html,body{margin:0;padding:0;background:#f8fafc;font-family:system-ui,sans-serif}
  .wrap{width:1800px;max-width:none;overflow:visible;padding:16px}
  .note{font-size:12px;color:#475569;margin-bottom:10px}
  .mxgraph{background:#fff;border:1px solid #e2e8f0;border-radius:8px;width:${PAGE_W}px;height:${PAGE_H}px}
</style>
</head>
<body>
<div class="wrap">
  <div class="note">พรีวิวจากไฟล์ <b>pbac-er.drawio</b> — เปิดไฟล์นี้ใน draw.io เพื่อแก้ไขได้</div>
  <div class="mxgraph" data-mxgraph="${htmlAttr}"></div>
</div>
<script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>`;
fs.writeFileSync(path.join(__dirname, 'pbac-er-preview.html'), preview, 'utf8');

console.log(`Wrote ${outFile} (${(xml.length / 1024).toFixed(1)} KB, ${cells.length} cells)`);
console.log(`Preview: ${path.join(__dirname, 'pbac-er-preview.html')}`);
