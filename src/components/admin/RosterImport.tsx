import { useRef, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { teacherAuthService } from '@/services/teacherAuthService';
import { generateStudentPassword } from '@/services/studentAuthService';
import {
  parseRoster,
  template,
  type Kind,
  type RosterRow,
  type Department,
} from '@/utils/rosterWorkbook';

type Result = { password?: string; error?: string };

export function RosterImport({ kind, refresh }: { kind: Kind; refresh: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [rows, setRows] = useState<RosterRow[]>([]);
  const [errors, setErrors] = useState<(string | null)[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [reveal, setReveal] = useState<number>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const student = kind === 'student';
  const invalid = errors.filter(Boolean).length;
  const finished = results.length > 0 && !busy;

  async function work(job: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage('');
    try {
      await job();
    } catch {
      setMessage('ติดต่อระบบไม่ได้ กรุณาตรวจรายชื่อที่บันทึกแล้วก่อนลองใหม่');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function toggle(next: boolean) {
    if (lock.current) return;
    if (
      !next &&
      finished &&
      !window.confirm('ปิดหน้าต่างแล้วจะดูรหัสเริ่มต้นซ้ำไม่ได้ ยืนยันปิดหรือไม่?')
    )
      return;
    setOpen(next);
    setRows([]);
    setErrors([]);
    setReveal(undefined);
    setResults([]);
    setDepartments([]);
    if (!next) {
      if (finished) void refresh();
      return;
    }
    void work(async () => {
      const { data, error } = await supabase.from('departments').select('id,code,name').order('name');
      if (error || !data?.length) throw new Error();
      setDepartments(data);
    });
  }
  async function check(entries: RosterRow[]) {
    const { data, error } = await supabase.rpc('roster_check', { kind, entries });
    if (error || !Array.isArray(data) || data.length !== entries.length) throw new Error();
    setErrors(data as (string | null)[]);
    return !data.some(Boolean);
  }
  function preview(file: File) {
    void work(async () => {
      setRows([]);
      setErrors([]);
      if (!/\.xlsx$/i.test(file.name) || file.size > 1024 * 1024)
        return setMessage('เลือกไฟล์ .xlsx ขนาดไม่เกิน 1 MB');
      let entries: RosterRow[];
      try {
        entries = parseRoster(new Uint8Array(await file.arrayBuffer()), kind, departments);
      } catch (e) {
        return setMessage(
          e instanceof Error && /[ก-๙]/.test(e.message)
            ? e.message
            : 'อ่านไฟล์ไม่ได้ กรุณาตรวจรูปแบบ Excel',
        );
      }
      await check(entries);
      setRows(entries);
    });
  }
  function save() {
    if (
      !rows.length ||
      invalid ||
      finished ||
      lock.current ||
      !window.confirm('ยืนยันสร้างบัญชีใหม่ ' + rows.length + ' รายการตามตัวอย่างนี้หรือไม่?')
    )
      return;
    void work(async () => {
      if (student) {
        const { data, error } = await supabase.rpc('import_students', { entries: rows });
        const response = data as { errors?: string[]; created?: { code: string; password: string }[] };
        if (error || !response) throw new Error();
        if (response.errors) return setErrors(response.errors);
        if (response.created?.length !== rows.length) throw new Error();
        setResults(response.created.map((r) => ({ password: r.password })));
      } else {
        if (!(await check(rows))) return;
        // Use the same Auth provisioning and compensation as the individual account form.
        for (const row of rows) {
          try {
            const account = await teacherAuthService.createOrAssignAccount({
              source: 'excel',
              fullName: row.first + ' ' + row.last,
              email: row.email,
              employeeCode: row.code,
              departmentId: row.department,
              password: generateStudentPassword() + 'Aa!',
            });
            setResults((prev) => [...prev, { password: account.password }]);
          } catch {
            setResults((prev) => [...prev, { error: 'ยังไม่ยืนยันผล ตรวจบัญชีก่อนลองใหม่' }]);
          }
        }
      }
    });
  }
  return (
    <Dialog open={open} onOpenChange={toggle}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <FileSpreadsheet size={17} />
          นำเข้า Excel
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[96vw] max-w-5xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>นำเข้า{student ? 'นักศึกษา' : 'ครู'}จาก Excel</DialogTitle>
          <DialogDescription>
            เพิ่มบัญชีใหม่เท่านั้น ครั้งละไม่เกิน 100 แถว กรอกรหัสเป็นข้อความ ดูรหัสสาขาในแผ่นงานที่สอง
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm">
          {student
            ? 'เว้นอีเมลว่างได้ หากพบข้อผิดพลาดจะไม่บันทึกทั้งชุด'
            : 'สร้างทีละบัญชีในสิทธิ์ครูผู้สอน แถวที่สำเร็จจะคงอยู่หากแถวอื่นล้มเหลว เฉพาะ Super Admin ที่มอบหมายหน้าที่เพิ่มเติมได้'}
        </p>
        {!results.length && (
          <div className="flex flex-wrap gap-3 items-center">
            <Button
              variant="outline"
              disabled={busy || !departments.length}
              onClick={() => void work(() => template(kind, departments))}
            >
              ดาวน์โหลดแม่แบบ
            </Button>
            <input
              aria-label="เลือกรายชื่อ Excel"
              type="file"
              className="max-w-full text-sm"
              accept=".xlsx"
              disabled={busy || !departments.length}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) preview(file);
              }}
            />
          </div>
        )}
        {message && (
          <p role="alert" className="text-red-700 dark:text-red-300">
            {message}
          </p>
        )}
        {busy && (
          <p role="status">
            กำลังดำเนินการ… {results.length > 0 && results.length + ' / ' + rows.length}{' '}
            กรุณาอย่าปิดหน้านี้
          </p>
        )}
        {!!rows.length && (
          <>
            <p role="status" className="text-sm font-semibold">
              {finished
                ? 'สร้างสำเร็จ ' +
                  results.filter((r) => r.password).length +
                  ' จาก ' +
                  rows.length +
                  ' บัญชี · ส่งรหัสให้เจ้าของบัญชีเป็นการส่วนตัวก่อนปิด'
                : 'ตรวจพบ ' + rows.length + ' แถว · ต้องแก้ไข ' + invalid + ' แถว'}
            </p>
            <div className="max-h-[42dvh] overflow-auto rounded-xl border">
              <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    {['แถว', 'รหัส', 'ชื่อ - นามสกุล', 'สาขา / ปี', 'อีเมล', 'ผลตรวจ'].map((h) => (
                      <th key={h} className="p-3">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={row.line} className="border-t [&>td]:p-3">
                      <td>{row.line}</td>
                      <td>{row.code}</td>
                      <td>
                        {row.first} {row.last}
                      </td>
                      <td>
                        {departments.find((d) => d.id === row.department)?.code || '–'} {row.year}
                      </td>
                      <td>{row.email || '–'}</td>
                      <td>
                        {results[i]?.password ? (
                          <button
                            className="underline font-mono"
                            onClick={() => setReveal(reveal === i ? undefined : i)}
                          >
                            {reveal === i ? results[i].password : 'สำเร็จ · ดูรหัสเริ่มต้น'}
                          </button>
                        ) : (
                          <span
                            className={
                              errors[i] || results[i]?.error ? 'text-red-700 dark:text-red-300' : ''
                            }
                          >
                            {errors[i] || results[i]?.error || 'พร้อม'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!finished && (
              <Button disabled={busy || invalid > 0 || errors.length !== rows.length} onClick={save}>
                ยืนยันนำเข้า {rows.length} รายการ
              </Button>
            )}
            {finished && <Button onClick={() => toggle(false)}>เสร็จสิ้น</Button>}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
