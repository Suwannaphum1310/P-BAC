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

export interface Pab6CumulativeSummary {
  basicRegistered: number;
  basicEarned: number;
  additionalRegistered: number;
  additionalEarned: number;
  totalRegistered: number;
  totalEarned: number;
  gpax: number | null;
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
  cumulative?: Pab6CumulativeSummary;
  classRank?: number | null;
  levelRank?: number | null;
  advisorNames?: string | null;
  registrarName?: string | null;
  directorName?: string | null;
  issueDate?: string | null;
  logoUrl?: string;
  onPopupBlocked?: () => void;
}

const COLLEGE_NAME = 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต';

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
  return `ปลายภาคเรียนที่ ${semester}`;
};

const categoryOf = (row: Pab6SubjectRow): SubjectCategory => {
  const value = (row.category || 'basic').toLowerCase();
  if (value === 'additional' || value === 'activity') return value;
  return 'basic';
};

const PAB6_STYLES = `
  @page { size: A4 portrait; margin: 10mm 12mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 0;
    color: #000;
    background: #fff;
    font-family: ${DOCUMENT_FONT_FAMILY};
    font-size: 13.5pt;
    line-height: 1.25;
  }
  .doc { width: 100%; overflow-wrap: anywhere; }
  .doc.page-break { page-break-after: always; }
  .head { display: flex; align-items: flex-start; gap: 16px; }
  .logo { width: 74px; height: 74px; object-fit: contain; flex-shrink: 0; }
  .head-text { flex: 1; min-width: 0; padding-top: 2px; }
  .college { font-size: 16pt; font-weight: 700; line-height: 1.2; }
  .title { font-size: 14pt; font-weight: 700; margin-top: 2px; }
  .student-line {
    display: flex;
    flex-wrap: nowrap;
    gap: 18px;
    margin-top: 4px;
    font-size: 13.5pt;
    align-items: baseline;
  }
  .dotted-field {
    display: inline-block;
    border-bottom: 1px dotted #000;
    padding: 0 6px 0 4px;
    min-width: 110px;
    line-height: 1.1;
  }
  .dotted-field.short { min-width: 74px; text-align: center; }
  .advisor-line { margin-top: 4px; font-size: 13pt; }
  .advisor-dots {
    display: inline-block;
    border-bottom: 1px dotted #000;
    min-width: 240px;
    padding: 0 4px;
    line-height: 1.05;
  }

  /* Main grade table — crisp vertical borders, clean open rows */
  .grade-table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 10px;
    table-layout: fixed;
    border: 1px solid #000;
  }
  .grade-table th {
    border: 1px solid #000;
    text-align: center;
    font-weight: 700;
    font-size: 12.5pt;
    line-height: 1.15;
    padding: 3px 2px;
    vertical-align: middle;
  }
  .grade-table td {
    border-left: 1px solid #000;
    border-right: 1px solid #000;
    border-top: none;
    border-bottom: none;
    padding: 1.5px 5px;
    font-size: 12.5pt;
    line-height: 1.25;
    vertical-align: top;
  }
  .grade-table tbody tr:last-child td { padding-bottom: 8px; }
  .grade-table .subject-head { width: 39%; }
  .grade-table .narrow { width: 6.2%; }
  .grade-table .credit-col { width: 5.8%; }
  .grade-table .teacher-head { width: 17.5%; }
  .subject-cell { text-align: left; }
  .subject-code { display: inline-block; min-width: 58px; }
  .group-label {
    font-weight: 700;
    text-decoration: underline;
    padding-left: 58px;
    display: inline-block;
    margin-top: 2px;
  }
  .num { text-align: center; white-space: nowrap; }
  .teacher-cell { text-align: left; font-size: 12pt; }
  .spacer-row td { height: 14px; }

  /* Bottom summary + signatures */
  .bottom-grid {
    display: flex;
    gap: 16px;
    margin-top: 10px;
    align-items: flex-start;
  }
  .summary-box {
    width: 44%;
    flex-shrink: 0;
  }
  .summary-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12pt;
    border: 1px solid #000;
  }
  .summary-table th,
  .summary-table td {
    border: 1px solid #000;
    padding: 1.5px 4px;
    line-height: 1.22;
  }
  .summary-table td.no-inner-h { border-top: none; border-bottom: none; }
  .summary-table tr.band-top td { border-top: 1px solid #000; }
  .summary-table th { text-align: center; font-weight: 700; }
  .summary-table .label-col { text-align: left; width: 28%; }
  .summary-table .unit-col { text-align: center; width: 10%; }
  .summary-table .num-col { text-align: right; padding-right: 6px; width: 15.5%; }
  .summary-table .center-col { text-align: center; }
  .summary-table .criteria-cell {
    font-size: 10.8pt;
    line-height: 1.3;
    padding: 3px 6px;
    text-align: left;
  }
  .criteria-title { font-weight: 700; }

  .sign-box {
    flex: 1;
    min-width: 0;
    padding-top: 26px;
    font-size: 12.5pt;
  }
  .sig-row-top {
    display: flex;
    align-items: baseline;
    gap: 6px;
    margin-bottom: 4px;
  }
  .sig-line {
    flex: 1;
    border-bottom: 1px dotted #000;
    height: 1px;
    display: inline-block;
    min-width: 90px;
  }
  .sig-paren {
    text-align: center;
    font-size: 12pt;
    margin-top: 2px;
  }
  .sig-row-bottom {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin-top: 32px;
  }
  .sig-col { text-align: center; }
  .sig-col .line-wrap {
    display: flex;
    align-items: baseline;
    gap: 4px;
    text-align: left;
  }
  .sig-col .role { margin-top: 1px; font-size: 12pt; }
  .sig-col .date { margin-top: 1px; font-size: 11.5pt; }

  /* Parent feedback box */
  .parent-box {
    margin-top: 10px;
    border: 1px solid #000;
    padding: 6px 10px 10px;
    display: flex;
    justify-content: space-between;
    gap: 16px;
    min-height: 78px;
    font-size: 12.5pt;
  }
  .parent-left { flex: 1; }
  .parent-right {
    width: 44%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    text-align: center;
  }
  .parent-ack { text-align: left; }
  .parent-sign-line {
    display: flex;
    align-items: baseline;
    gap: 4px;
    margin-top: 12px;
  }

  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .grade-table tr, .bottom-grid, .parent-box { page-break-inside: avoid; }
  }
`;

export const buildPab6PageHtml = (data: Pab6ReportData, addPageBreak = false): string => {
  const logo = resolveLogoUrl(data.logoUrl);
  const groups = SUBJECT_CATEGORY_ORDER.map((category) => ({
    category,
    label: SUBJECT_CATEGORY_LABELS[category],
    rows: data.subjects.filter((row) => categoryOf(row) === category),
  })).filter((group) => group.rows.length > 0);

  const gpaRows = data.subjects.filter((row) => !isActivityCategory(categoryOf(row)));
  const termGpa = computeGpa(
    gpaRows.map((row) => ({
      grade_letter: row.gradeLetter,
      grade_point: row.gradePoint,
      credits: row.credits,
    }))
  );

  const basicRows = data.subjects.filter((row) => categoryOf(row) === 'basic');
  const additionalRows = data.subjects.filter((row) => categoryOf(row) === 'additional');

  const sumRegistered = (rows: Pab6SubjectRow[]) =>
    rows.reduce((sum, row) => sum + (Number(row.credits) || 0), 0);
  const sumEarned = (rows: Pab6SubjectRow[]) =>
    rows.reduce((sum, row) => sum + (isPassingGrade(row.gradeLetter, row.gradePoint) ? Number(row.credits) || 0 : 0), 0);

  const basicReg = sumRegistered(basicRows);
  const basicEarn = sumEarned(basicRows);
  const addReg = sumRegistered(additionalRows);
  const addEarn = sumEarned(additionalRows);
  const totalReg = basicReg + addReg;
  const totalEarn = basicEarn + addEarn;

  const cum = data.cumulative;

  const subjectRowsHtml = groups
    .map((group) => {
      const headerRow = `
        <tr>
          <td class="subject-cell"><span class="group-label">${escapeHtml(group.label)}</span></td>
          <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
        </tr>`;
      const rowsHtml = group.rows
        .map((row) => {
          const isActivity = group.category === 'activity';
          return `
            <tr>
              <td class="subject-cell"><span class="subject-code">${escapeHtml(row.code)}</span>${escapeHtml(row.name)}</td>
              <td class="num">${isActivity ? '-' : formatCredits(row.credits)}</td>
              <td class="num">${isActivity ? '-' : formatScore(row.maxScore)}</td>
              <td class="num">${isActivity ? '-' : formatScore(row.score)}</td>
              <td class="num">${escapeHtml(row.gradeLetter || '-')}</td>
              <td class="num"></td>
              <td class="num">${isActivity || row.conduct === null || row.conduct === undefined ? '' : escapeHtml(row.conduct)}</td>
              <td class="num">${isActivity || row.analysis === null || row.analysis === undefined ? '' : escapeHtml(row.analysis)}</td>
              <td class="teacher-cell">${escapeHtml(row.teacherName || '')}</td>
            </tr>`;
        })
        .join('');
      return `${headerRow}${rowsHtml}`;
    })
    .join('');

  // Ensure table has comfortable visual height matching formal A4 report
  const renderedRows = data.subjects.length + groups.length;
  const minRows = 16;
  const spacerHtml =
    renderedRows < minRows
      ? `<tr class="spacer-row" style="height:${Math.max(18, (minRows - renderedRows) * 18)}px">
          <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
        </tr>`
      : '';

  const advisorHtml = data.advisorNames?.trim()
    ? escapeHtml(data.advisorNames)
    : '<span class="advisor-dots">&nbsp;</span>';
  const advisorParen = data.advisorNames?.trim()
    ? `( ${escapeHtml(data.advisorNames)} )`
    : '( .................................................... )';
  const registrarParen = data.registrarName?.trim()
    ? `( ${escapeHtml(data.registrarName)} )`
    : '( .................................... )';
  const directorParen = data.directorName?.trim()
    ? `( ${escapeHtml(data.directorName)} )`
    : '( .................................... )';
  const dateLabel = data.issueDate?.trim() ? `วันที่ ${escapeHtml(data.issueDate)}` : 'วันที่ .... / .... / ........';

  return `
    <div class="doc${addPageBreak ? ' page-break' : ''}">
      <div class="head">
        <img class="logo" src="${escapeHtml(logo)}" alt="P-BAC" />
        <div class="head-text">
          <div class="college">${escapeHtml(COLLEGE_NAME)}</div>
          <div class="title">รายงานผลการเรียน ${escapeHtml(semesterLabel(data.semester))} ปีการศึกษา ${escapeHtml(data.academicYear)} &nbsp; ระดับชั้น ${escapeHtml(data.student.levelLabel)} ${escapeHtml(data.student.departmentName)} เลขที่ ${escapeHtml(data.student.seatNo)}</div>
          <div class="student-line">
            <span>ชื่อ <span class="dotted-field">${escapeHtml(data.student.firstName)}</span></span>
            <span>นามสกุล <span class="dotted-field">${escapeHtml(data.student.lastName)}</span></span>
            <span>เลขประจำตัว <span class="dotted-field short">${escapeHtml(data.student.studentId)}</span></span>
          </div>
          <div class="advisor-line">ครูที่ปรึกษา &nbsp; ${advisorHtml}</div>
        </div>
      </div>

      <table class="grade-table">
        <thead>
          <tr>
            <th rowspan="2" class="subject-head">วิชา</th>
            <th rowspan="2" class="credit-col">หน่วย<br/>กิต</th>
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
          ${spacerHtml}
        </tbody>
      </table>

      <div class="bottom-grid">
        <div class="summary-box">
          <table class="summary-table">
            <thead>
              <tr>
                <th colspan="4">ภาคเรียนนี้ (GPA)</th>
                <th colspan="2">สะสมถึงภาคนี้ (GPAX)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="label-col"></td>
                <td class="center-col num-col"><strong>เรียน</strong></td>
                <td class="center-col num-col"><strong>ได้</strong></td>
                <td class="unit-col"></td>
                <td class="center-col num-col"><strong>เรียน</strong></td>
                <td class="center-col num-col"><strong>ได้</strong></td>
              </tr>
              <tr>
                <td class="label-col no-inner-h">พื้นฐาน</td>
                <td class="num-col no-inner-h">${formatCredits(basicReg)}</td>
                <td class="num-col no-inner-h">${formatCredits(basicEarn)}</td>
                <td class="unit-col no-inner-h">นก.</td>
                <td class="num-col no-inner-h">${cum ? formatCredits(cum.basicRegistered) : '-'}</td>
                <td class="num-col no-inner-h">${cum ? formatCredits(cum.basicEarned) : '-'}</td>
              </tr>
              <tr>
                <td class="label-col no-inner-h">เพิ่มเติม</td>
                <td class="num-col no-inner-h">${formatCredits(addReg)}</td>
                <td class="num-col no-inner-h">${formatCredits(addEarn)}</td>
                <td class="unit-col no-inner-h">นก.</td>
                <td class="num-col no-inner-h">${cum ? formatCredits(cum.additionalRegistered) : '-'}</td>
                <td class="num-col no-inner-h">${cum ? formatCredits(cum.additionalEarned) : '-'}</td>
              </tr>
              <tr>
                <td class="label-col no-inner-h">รวม</td>
                <td class="num-col no-inner-h"><strong>${formatCredits(totalReg)}</strong></td>
                <td class="num-col no-inner-h"><strong>${formatCredits(totalEarn)}</strong></td>
                <td class="unit-col no-inner-h">นก.</td>
                <td class="num-col no-inner-h"><strong>${cum ? formatCredits(cum.totalRegistered) : '-'}</strong></td>
                <td class="num-col no-inner-h"><strong>${cum ? formatCredits(cum.totalEarned) : '-'}</strong></td>
              </tr>
              <tr class="band-top">
                <td colspan="2" class="label-col no-inner-h">ผลการเรียนเฉลี่ย</td>
                <td colspan="2" class="center-col no-inner-h"><strong>${termGpa?.toFixed(2) ?? '-'}</strong></td>
                <td colspan="2" class="center-col no-inner-h"><strong>${cum?.gpax !== null && cum?.gpax !== undefined ? cum.gpax.toFixed(2) : '-'}</strong></td>
              </tr>
              <tr>
                <td colspan="2" class="label-col no-inner-h">อันดับที่ของห้อง</td>
                <td colspan="2" class="center-col no-inner-h">${data.classRank ? escapeHtml(data.classRank) : '-'}</td>
                <td colspan="2" class="no-inner-h"></td>
              </tr>
              <tr>
                <td colspan="2" class="label-col no-inner-h">อันดับที่ของระดับ</td>
                <td colspan="2" class="center-col no-inner-h">${data.levelRank ? escapeHtml(data.levelRank) : '-'}</td>
                <td colspan="2" class="no-inner-h"></td>
              </tr>
              <tr class="band-top">
                <td colspan="6" class="criteria-cell">
                  <div class="criteria-title">เกณฑ์การประเมิน</div>
                  <div>คุณลักษณะอันพึงประสงค์ การอ่าน คิดวิเคราะห์ และเขียน</div>
                  <div>3 = ดีเยี่ยม, 2 = ดี, 1 = ผ่านเกณฑ์, 0 = ต้องปรับปรุง</div>
                  <div>กิจกรรมพัฒนาผู้เรียน ผ = ผ่าน, มผ = ไม่ผ่าน</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="sign-box">
          <div class="sig-row-top">
            <span>ลงชื่อ</span>
            <span class="sig-line"></span>
            <span>ครูที่ปรึกษา</span>
          </div>
          <div class="sig-paren">${advisorParen}</div>

          <div class="sig-row-bottom">
            <div class="sig-col">
              <div class="line-wrap">
                <span>ลงชื่อ</span>
                <span class="sig-line"></span>
              </div>
              <div class="sig-paren">${registrarParen}</div>
              <div class="role">นายทะเบียน</div>
              <div class="date">${dateLabel}</div>
            </div>

            <div class="sig-col">
              <div class="line-wrap">
                <span>ลงชื่อ</span>
                <span class="sig-line"></span>
              </div>
              <div class="sig-paren">${directorParen}</div>
              <div class="role">ผู้อำนวยการ${escapeHtml(COLLEGE_NAME)}</div>
              <div class="date">${dateLabel}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="parent-box">
        <div class="parent-left">ความเห็นผู้ปกครอง</div>
        <div class="parent-right">
          <div class="parent-ack">ทราบ</div>
          <div>
            <div class="parent-sign-line">
              <span>ลงชื่อ</span>
              <span class="sig-line"></span>
            </div>
            <div>ผู้ปกครอง</div>
            <div>............/............/............</div>
          </div>
        </div>
      </div>
    </div>
  `;
};

export const buildPab6ReportHtml = (data: Pab6ReportData): { styles: string; bodyHtml: string } => ({
  styles: PAB6_STYLES,
  bodyHtml: buildPab6PageHtml(data, false),
});

export const openPab6Report = (data: Pab6ReportData): void => {
  const { styles, bodyHtml } = buildPab6ReportHtml(data);
  openPrintableHtmlWindow({
    title: `ปพ.6 - ${data.student.firstName} ${data.student.lastName}`,
    styles,
    bodyHtml,
    onPopupBlocked: data.onPopupBlocked,
  });
};

export const openPab6BatchReport = (
  reports: Pab6ReportData[],
  options?: { title?: string; onPopupBlocked?: () => void }
): void => {
  if (reports.length === 0) return;
  const bodyHtml = reports
    .map((report, index) => buildPab6PageHtml(report, index < reports.length - 1))
    .join('');
  openPrintableHtmlWindow({
    title: options?.title || `ปพ.6 รวม (${reports.length} คน)`,
    styles: PAB6_STYLES,
    bodyHtml,
    onPopupBlocked: options?.onPopupBlocked,
  });
};
