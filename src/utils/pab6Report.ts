import logoAsset from '@/assets/logo.png';
import { DOCUMENT_FONT_FAMILY, openPrintableHtmlWindow } from '@/utils/documentFont';
import {
  SUBJECT_CATEGORY_LABELS,
  SUBJECT_CATEGORY_ORDER,
  computeGpa,
  isActivityCategory,
  isPassingGrade,
  type SubjectCategory,
} from '@/utils/gradeUtils';

export interface Pab6SubjectRow {
  code: string;
  name: string;
  credits: number;
  category: SubjectCategory;
  teacherName?: string | null;
  score: number | null;
  maxScore: number;
  gradeLetter: string;
  gradePoint: number | null;
  conduct: number | null;
  analysis: number | null;
}

export interface Pab6ReportData {
  student: {
    studentId: string;
    firstName: string;
    lastName: string;
    levelLabel: string;
    departmentName: string;
    seatNo: number;
  };
  semester: number;
  academicYear: number;
  subjects: Pab6SubjectRow[];
  classRank?: number | null;
  levelRank?: number | null;
  advisorNames?: string | null;
  logoUrl?: string;
  onPopupBlocked?: () => void;
}

const COLLEGE_NAME = 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต';
const COLLEGE_ADDRESS = 'บ้านหนองหญ้าปล้อง อำเภอภูเวียง จังหวัดขอนแก่น 40150';
const COLLEGE_PHONE = '089-552-6658';

const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const formatScore = (value: number | null | undefined): string => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '-';
  const numeric = Number(value);
  if (Number.isInteger(numeric)) return numeric.toFixed(1);
  return numeric.toFixed(2).replace(/0+$/, '').replace(/\.$/, '.0');
};

const formatCredits = (value: number | null | undefined): string => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '-';
  return Number(value).toFixed(1);
};

const resolveLogoUrl = (explicit?: string): string => {
  if (explicit) return explicit;
  if (typeof document === 'undefined') return logoAsset;
  try {
    return new URL(logoAsset, document.baseURI || window.location.href).href;
  } catch {
    return logoAsset;
  }
};

const semesterLabel = (semester: number): string => {
  if (semester === 3) return 'ภาคฤดูร้อน';
  return `ภาคเรียนที่ ${semester}`;
};

const categoryOf = (row: Pab6SubjectRow): SubjectCategory => {
  const value = (row.category || 'basic').toLowerCase();
  if (value === 'additional' || value === 'activity') return value;
  return 'basic';
};

export const buildPab6ReportHtml = (data: Pab6ReportData): { styles: string; bodyHtml: string } => {
  const logo = resolveLogoUrl(data.logoUrl);
  const groups = SUBJECT_CATEGORY_ORDER.map((category) => ({
    category,
    label: SUBJECT_CATEGORY_LABELS[category],
    rows: data.subjects.filter((row) => categoryOf(row) === category),
  })).filter((group) => group.rows.length > 0);

  const gpaRows = data.subjects.filter((row) => !isActivityCategory(categoryOf(row)));
  const gpa = computeGpa(
    gpaRows.map((row) => ({
      grade_letter: row.gradeLetter,
      grade_point: row.gradePoint,
      credits: row.credits,
    }))
  );

  const summary = groups
    .filter((group) => group.category !== 'activity')
    .map((group) => {
      const registered = group.rows.reduce((sum, row) => sum + (Number(row.credits) || 0), 0);
      const earned = group.rows.reduce(
        (sum, row) => sum + (isPassingGrade(row.gradeLetter, row.gradePoint) ? Number(row.credits) || 0 : 0),
        0
      );
      return { label: group.label, registered, earned };
    });

  const totalRegistered = summary.reduce((sum, row) => sum + row.registered, 0);
  const totalEarned = summary.reduce((sum, row) => sum + row.earned, 0);
  const activityRows = data.subjects.filter((row) => isActivityCategory(categoryOf(row)));
  const activityPassed = activityRows.filter((row) => isPassingGrade(row.gradeLetter, row.gradePoint)).length;

  const subjectRowsHtml = groups
    .map((group) => {
      const rowsHtml = group.rows
        .map((row) => {
          const isActivity = group.category === 'activity';
          return `
            <tr>
              <td class="subject-cell"><span class="subject-code">${escapeHtml(row.code)}</span>${escapeHtml(row.name)}</td>
              <td class="num">${isActivity ? '-' : formatCredits(row.credits)}</td>
              <td class="num">${formatScore(row.maxScore)}</td>
              <td class="num">${formatScore(row.score)}</td>
              <td class="num grade-cell">${escapeHtml(row.gradeLetter || '-')}</td>
              <td class="num"></td>
              <td class="num">${row.conduct === null || row.conduct === undefined ? '-' : escapeHtml(row.conduct)}</td>
              <td class="num">${row.analysis === null || row.analysis === undefined ? '-' : escapeHtml(row.analysis)}</td>
              <td class="teacher-cell">${escapeHtml(row.teacherName || '-')}</td>
            </tr>`;
        })
        .join('');
      return `
        <tr class="group-row">
          <td colspan="9">${escapeHtml(group.label)}</td>
        </tr>
        ${rowsHtml}`;
    })
    .join('');

  const summaryRowsHtml = summary
    .map(
      (row) => `
        <tr>
          <td>${escapeHtml(row.label)}</td>
          <td class="num">${formatCredits(row.registered)}</td>
          <td class="num">${formatCredits(row.earned)}</td>
        </tr>`
    )
    .join('');

  const rankHtml =
    data.classRank || data.levelRank
      ? `<div class="rank-line">
          ${data.classRank ? `อันดับที่ของห้อง <strong>${escapeHtml(data.classRank)}</strong>` : ''}
          ${data.classRank && data.levelRank ? ' • ' : ''}
          ${data.levelRank ? `อันดับที่ของระดับ <strong>${escapeHtml(data.levelRank)}</strong>` : ''}
        </div>`
      : '';

  const advisor = data.advisorNames?.trim()
    ? escapeHtml(data.advisorNames)
    : '................................................................................';

  const bodyHtml = `
    <div class="doc">
      <div class="head">
        <img class="logo" src="${escapeHtml(logo)}" alt="P-BAC" />
        <div class="head-text">
          <div class="college">${escapeHtml(COLLEGE_NAME)}</div>
          <div class="addr">${escapeHtml(COLLEGE_ADDRESS)} โทร. ${escapeHtml(COLLEGE_PHONE)}</div>
          <div class="title">รายงานผลการเรียน ${escapeHtml(semesterLabel(data.semester))} ปีการศึกษา ${escapeHtml(data.academicYear)}</div>
          <div class="subtitle">ระดับชั้น ${escapeHtml(data.student.levelLabel)} สาขาวิชา ${escapeHtml(data.student.departmentName)} เลขที่ ${escapeHtml(data.student.seatNo)}</div>
        </div>
      </div>

      <div class="student-line">
        <span>ชื่อ <strong>${escapeHtml(data.student.firstName)}</strong></span>
        <span>นามสกุล <strong>${escapeHtml(data.student.lastName)}</strong></span>
        <span>เลขประจำตัว <strong>${escapeHtml(data.student.studentId)}</strong></span>
      </div>
      <div class="advisor-line">ครูที่ปรึกษา ${advisor}</div>

      <table class="grade-table">
        <thead>
          <tr>
            <th rowspan="2" class="subject-head">วิชา</th>
            <th rowspan="2" class="narrow">หน่วย<br/>กิต</th>
            <th colspan="4">การประเมินผลสัมฤทธิ์</th>
            <th rowspan="2" class="narrow">คุณ<br/>ลักษณะ</th>
            <th rowspan="2" class="narrow">คิด<br/>วิเคราะห์</th>
            <th rowspan="2" class="teacher-head">ครูผู้สอน</th>
          </tr>
          <tr>
            <th class="narrow">เต็ม</th>
            <th class="narrow">ได้</th>
            <th class="narrow">ปกติ</th>
            <th class="narrow">แก้ตัว</th>
          </tr>
        </thead>
        <tbody>
          ${subjectRowsHtml}
        </tbody>
      </table>

      <div class="summary">
        <table class="summary-table">
          <thead>
            <tr>
              <th>หมวดวิชา</th>
              <th>ลงทะเบียน (นก.)</th>
              <th>ได้ (นก.)</th>
            </tr>
          </thead>
          <tbody>
            ${summaryRowsHtml}
            <tr class="summary-total">
              <td>รวม</td>
              <td class="num">${formatCredits(totalRegistered)}</td>
              <td class="num">${formatCredits(totalEarned)}</td>
            </tr>
          </tbody>
        </table>

        <div class="summary-side">
          <div class="gpa-line">ผลการเรียนเฉลี่ย (GPA) <strong>${(gpa ?? 0).toFixed(2)}</strong></div>
          ${rankHtml}
          ${
            activityRows.length > 0
              ? `<div class="activity-line">กิจกรรมพัฒนาผู้เรียน ผ่าน <strong>${activityPassed}</strong> / ${activityRows.length} รายการ</div>`
              : ''
          }
        </div>
      </div>

      <div class="criteria">
        <div class="criteria-title">เกณฑ์การประเมิน</div>
        <div>80–100 = 4.0 • 75–79 = 3.5 • 70–74 = 3.0 • 65–69 = 2.5 • 60–64 = 2.0 • 55–59 = 1.5 • 50–54 = 1.0 • 0–49 = 0</div>
        <div>คุณลักษณะอันพึงประสงค์ 3 = ดีเยี่ยม • 2 = ดี • 1 = ผ่านเกณฑ์ • 0 = ต้องปรับปรุง</div>
        <div>กิจกรรมพัฒนาผู้เรียน ผ = ผ่าน • มผ = ไม่ผ่าน</div>
      </div>

      <div class="signatures">
        <div class="sig">
          <div class="line">ครูที่ปรึกษา</div>
        </div>
        <div class="sig">
          <div class="line">นายทะเบียน</div>
        </div>
        <div class="sig">
          <div class="line">ผู้อำนวยการ</div>
        </div>
        <div class="sig">
          <div class="line">ผู้ปกครอง</div>
        </div>
      </div>

      <div class="footer-note">เอกสารสร้างจากระบบสารสนเทศ P-BAC</div>
    </div>
  `;

  const styles = `
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      color: #000;
      background: #fff;
      font-family: ${DOCUMENT_FONT_FAMILY};
      font-size: 14pt;
      line-height: 1.35;
    }
    .doc { width: 100%; }
    .head { display: flex; align-items: center; gap: 14px; }
    .logo { width: 70px; height: 70px; object-fit: contain; flex-shrink: 0; }
    .head-text { flex: 1; min-width: 0; }
    .college { font-size: 18pt; font-weight: 700; line-height: 1.2; }
    .addr { font-size: 11.5pt; color: #222; margin-top: 1px; }
    .title { font-size: 15pt; font-weight: 700; margin-top: 4px; }
    .subtitle { font-size: 13pt; margin-top: 1px; }
    .student-line { display: flex; flex-wrap: wrap; gap: 6px 26px; margin-top: 10px; font-size: 13pt; }
    .advisor-line { margin-top: 3px; font-size: 12.5pt; }
    .grade-table { width: 100%; border-collapse: collapse; margin-top: 8px; table-layout: fixed; }
    .grade-table th,
    .grade-table td { border: 1px solid #000; padding: 2px 4px; font-size: 12.5pt; vertical-align: middle; }
    .grade-table th { text-align: center; font-weight: 700; font-size: 12pt; line-height: 1.15; padding: 2px 2px; }
    .grade-table .subject-head { width: 33%; }
    .grade-table .teacher-head { width: 14%; }
    .grade-table .narrow { width: 6.5%; }
    .subject-cell { text-align: left; }
    .subject-code { display: inline-block; min-width: 62px; }
    .num { text-align: center; white-space: nowrap; }
    .teacher-cell { text-align: left; font-size: 12pt; }
    .grade-cell { font-weight: 700; }
    .group-row td { font-weight: 700; padding-left: 10px; background: #f2f2f2; }
    .summary { display: flex; flex-wrap: wrap; gap: 20px; margin-top: 10px; align-items: flex-start; }
    .summary-table { border-collapse: collapse; font-size: 12.5pt; min-width: 330px; }
    .summary-table th,
    .summary-table td { border: 1px solid #000; padding: 2px 8px; }
    .summary-table th { text-align: center; font-weight: 700; }
    .summary-total td { font-weight: 700; }
    .summary-side { font-size: 13pt; padding-top: 2px; }
    .gpa-line { font-size: 14pt; }
    .rank-line, .activity-line { margin-top: 4px; font-size: 12.5pt; }
    .criteria { margin-top: 10px; font-size: 11.5pt; line-height: 1.45; }
    .criteria-title { font-weight: 700; }
    .signatures { display: flex; gap: 14px; margin-top: 26px; font-size: 12pt; }
    .sig { flex: 1; text-align: center; }
    .sig .line { border-top: 1px dotted #000; padding-top: 3px; margin-top: 34px; }
    .footer-note { margin-top: 14px; font-size: 10pt; color: #444; text-align: right; }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .grade-table tr, .summary, .signatures { page-break-inside: avoid; }
    }
  `;

  return { styles, bodyHtml };
};

export const openPab6Report = (data: Pab6ReportData): void => {
  const { styles, bodyHtml } = buildPab6ReportHtml(data);
  openPrintableHtmlWindow({
    title: `ปพ.6 - ${data.student.firstName} ${data.student.lastName}`,
    styles,
    bodyHtml,
    onPopupBlocked: data.onPopupBlocked,
  });
};
