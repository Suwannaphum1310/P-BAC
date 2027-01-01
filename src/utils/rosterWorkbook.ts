import { unzipSync, strFromU8 } from 'fflate';

export type Kind = 'teacher' | 'student';
export type Department = { id: string; code: string; name: string };
export type RosterRow = {
  line: number;
  code: string;
  first: string;
  last: string;
  department: string;
  email: string;
  year: string;
};

const headers = (kind: Kind) =>
  kind === 'teacher'
    ? ['รหัสบุคลากร', 'ชื่อ', 'นามสกุล', 'รหัสสาขา', 'อีเมล']
    : ['รหัสนักศึกษา', 'ชื่อ', 'นามสกุล', 'รหัสสาขา', 'อีเมล', 'ชั้นปี'];

export async function template(kind: Kind, departments: Department[]) {
  const x = await import('xlsx');
  const book = x.utils.book_new();
  const sheet = x.utils.aoa_to_sheet([headers(kind)]);
  sheet['!cols'] = headers(kind).map(() => ({ wch: 24 }));
  for (let i = 1; i <= 100; i++) sheet['A' + (i + 1)] = { t: 's', v: '', z: '@' };
  sheet['!ref'] = kind === 'teacher' ? 'A1:E101' : 'A1:F101';
  x.utils.book_append_sheet(book, sheet, 'รายชื่อ');
  const reference = x.utils.aoa_to_sheet([
    ['รหัสสาขา', 'ชื่อสาขา'],
    ...departments.map((d) => [d.code, d.name]),
  ]);
  reference['!cols'] = [{ wch: 22 }, { wch: 55 }];
  x.utils.book_append_sheet(book, reference, 'สาขา');
  x.writeFile(book, 'P-BAC-' + kind + '.xlsx');
}

// Read only the template's data sheet. Do not evaluate formulas, links or macros.
export function parseRoster(bytes: Uint8Array, kind: Kind, departments: Department[]): RosterRow[] {
  const invalid = () => new Error('ไฟล์ไม่ตรงกับแม่แบบ กรุณาใช้ไฟล์ .xlsx ที่ดาวน์โหลดจากหน้านี้');
  if (bytes.length > 1024 * 1024) throw invalid();
  let size = 0;
  const files = unzipSync(bytes, {
    filter: (f) => {
      if (!['xl/sharedStrings.xml', 'xl/worksheets/sheet1.xml'].includes(f.name)) return false;
      size += f.originalSize;
      if (size > 2 * 1024 * 1024) throw invalid();
      return true;
    },
  });
  function xml(path: string) {
    if (!files[path]) throw invalid();
    const text = strFromU8(files[path]);
    if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw invalid();
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) throw invalid();
    return doc;
  }
  const shared = files['xl/sharedStrings.xml']
    ? Array.from(xml('xl/sharedStrings.xml').querySelectorAll('si'), (el) => el.textContent ?? '')
    : [];
  const sheet = xml('xl/worksheets/sheet1.xml');
  if (sheet.querySelector('f')) throw new Error('พบสูตรในรายชื่อ กรุณาวางเป็นค่าเท่านั้น');
  const rows: RosterRow[] = [];
  const columns = headers(kind);
  let lastLine = 0;
  for (const row of sheet.querySelectorAll('sheetData > row')) {
    const line = Number(row.getAttribute('r'));
    if (!Number.isInteger(line) || line <= lastLine || (!lastLine && line !== 1)) throw invalid();
    lastLine = line;
    const values = columns.map(() => '');
    for (const cell of row.querySelectorAll('c')) {
      const ref = cell.getAttribute('r') ?? '';
      const type = cell.getAttribute('t');
      const raw = cell.querySelector('v')?.textContent ?? '';
      const value = (
        type === 's'
          ? shared[Number(raw)]
          : type === 'inlineStr'
            ? cell.querySelector('is')?.textContent
            : raw
      )?.trim();
      if (!value) continue;
      const i = ref.charCodeAt(0) - 65;
      if (i < 0 || i >= columns.length || ref.slice(1) !== String(line) || values[i] || type === 'e')
        throw invalid();
      if (i === 0 && !['s', 'inlineStr', 'str'].includes(type || ''))
        throw new Error('แถว ' + line + ' กรุณากรอกรหัสเป็นข้อความ เพื่อรักษาเลขศูนย์ด้านหน้า');
      values[i] = value;
    }
    if (line === 1) {
      if (columns.some((c, i) => c !== values[i])) throw invalid();
      continue;
    }
    if (!values.some(Boolean)) continue;
    if (rows.length >= 100) throw new Error('นำเข้าได้ครั้งละไม่เกิน 100 รายการ');
    const [code, first, last, dept, email, year = ''] = values;
    const matches = departments.filter((d) => d.code?.toLowerCase() === dept.toLowerCase());
    rows.push({
      line,
      code,
      first,
      last,
      department: matches.length === 1 ? matches[0].id : '',
      email: email.toLowerCase(),
      year,
    });
  }
  if (!rows.length) throw new Error('ไม่พบรายชื่อในแผ่นงานแรก');
  return rows;
}
