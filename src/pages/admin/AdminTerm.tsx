import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import AdminLayout from '@/components/AdminLayout';
import { ScheduleEntryModal } from '@/components/schedule/ScheduleEntryModal';
import { Button } from '@/components/ui/button';
import { useStaff } from '@/components/StaffBoundary';
import { hasDuty } from '@/utils/staffAccess';
import { supabase } from '@/integrations/supabase/client';
import type { Department } from '@/services/scheduleService';

type Report = {
  active: number;
  target: number;
  version: string;
  ready: boolean;
  draft: boolean;
  students: number;
  teachers: number;
  pendingTeachers: number;
  wrongGroups: number;
  subjects: number;
  rooms: number;
  registrars: number;
  noEmail: number;
  noCredentials: number;
  noRoom: number;
  invalid: number;
  missing: { name: string | null; year: number; pupils: number }[];
  lessons: {
    id: string;
    department: string;
    year: number;
    day_of_week: string;
    period_start: number;
    period_span: number;
    teacher: string;
    subject: string;
    room: string | null;
    invalid: boolean;
  }[];
};

const label = (key: number) =>
  key ? (key % 10 === 3 ? 'ฤดูร้อน' : key % 10) + '/' + Math.floor(key / 10) : 'ตารางเดิม';

export default function AdminTerm() {
  const access = useStaff();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [year, setYear] = useState(String(new Date().getFullYear() + 543));
  const [semester, setSemester] = useState(1);
  const [report, setReport] = useState<Report>();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const request = useRef(0);
  const target = semester === 0 ? 0 : Number(year) * 10 + semester;
  const valid = semester === 0 || (/^\d{4}$/.test(year) && Number(year) >= 2500 && Number(year) <= 2999);
  const current = report?.target === target ? report : undefined;

  async function load(key: number) {
    const id = ++request.current;
    setLoading(true);
    setFailed(false);
    try {
      const [state, depts] = await Promise.all([
        supabase.rpc('term_readiness', { target: key }),
        supabase.from('departments').select('id,name,code').order('name'),
      ]);
      if (id !== request.current) return;
      if (state.error || !state.data || depts.error) throw new Error();
      setReport(state.data as unknown as Report);
      setDepartments(depts.data);
    } catch {
      if (id === request.current) {
        setReport(undefined);
        setFailed(true);
      }
    } finally {
      if (id === request.current) setLoading(false);
    }
  }
  // Only fetch the initial term automatically. Subsequent edits require “ตรวจความพร้อม”.
  const initialTarget = useRef(target);
  useEffect(() => {
    void load(initialTarget.current);
  }, []);

  async function change(removeId?: string) {
    if (!current || loading) return;
    const message = removeId
      ? 'ลบคาบนี้จากฉบับร่างเท่านั้น?'
      : 'เปลี่ยนตารางทั้งวิทยาลัยจาก ' +
        label(current.active) +
        ' เป็น ' +
        label(target) +
        ' รวม ' +
        current.lessons.length +
        ' คาบทันที? ระบบจะเปลี่ยนสิทธิ์การสอนตามตาราง โดยคงข้อมูลภาคก่อนหน้าไว้';
    if (!window.confirm(message)) return;
    setLoading(true);
    try {
      const { error } = removeId
        ? await supabase.rpc('edit_term_draft', { target, entry: {}, remove_id: removeId })
        : await supabase.rpc('switch_schedule_term', {
            expected: current.active,
            target,
            preview_version: current.version,
          });
      if (error) throw error;
      toast.success(removeId ? 'ลบคาบร่างแล้ว' : 'เปิดใช้ตาราง ' + label(target) + ' แล้ว');
    } catch {
      toast.error('บันทึกไม่ได้ กรุณาตรวจข้อมูลล่าสุดและสิทธิ์ของคุณ');
    } finally {
      await load(target);
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-5 text-sm">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <h1 className="flex items-center gap-2 font-bold text-xl">
            <CalendarCheck className="text-primary" />
            เตรียมเปิดภาคเรียน
          </h1>
          <Button asChild variant="outline">
            <Link to="/dashboard/schedule">ตารางที่ใช้อยู่ {report && label(report.active)}</Link>
          </Button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (valid && !loading) void load(target);
          }}
          className="flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-4"
        >
          <label>
            ปีการศึกษา พ.ศ.
            <input
              className="block mt-1 w-28 border rounded-lg p-2 bg-background"
              inputMode="numeric"
              maxLength={4}
              value={year}
              disabled={loading || semester === 0}
              onChange={(e) => setYear(e.target.value)}
            />
          </label>
          <label>
            ภาคเรียน
            <select
              className="block mt-1 p-2 border rounded-lg bg-background"
              value={semester}
              disabled={loading}
              onChange={(e) => setSemester(Number(e.target.value))}
            >
              <option value={1}>ภาคเรียน 1</option>
              <option value={2}>ภาคเรียน 2</option>
              <option value={3}>ฤดูร้อน</option>
              <option value={0}>ตารางเดิม</option>
            </select>
          </label>
          <Button disabled={loading || !valid} className="gap-2">
            <RefreshCw size={16} />
            {loading ? 'กำลังตรวจ…' : 'ตรวจความพร้อม'}
          </Button>
          {!valid && <p role="alert">ระบุปี พ.ศ. 2500–2999</p>}
        </form>
        {failed && <p role="alert">โหลดไม่ได้ กรุณาตรวจสิทธิ์วิชาการและการติดตั้งฐานข้อมูล</p>}
        {current && valid && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  ['นักศึกษาที่กำลังเรียน', current.students],
                  ['ครูที่ผูกบัญชี', current.teachers],
                  ['วิชาที่เปิดใช้', current.subjects],
                  ['ห้องเรียน', current.rooms],
                ] as const
              ).map(([name, value]) => (
                <div key={name} className="p-4 rounded-2xl border bg-card">
                  <p className="text-muted-foreground">{name}</p>
                  <p className="text-2xl font-bold mt-1">{value}</p>
                </div>
              ))}
            </div>
            <section className="space-y-3 border bg-card p-5 rounded-2xl">
              <h2 className="font-semibold text-base" role="status">
                {label(target)} · {current.ready ? 'ผ่านเงื่อนไขขั้นต่ำ' : 'ยังไม่พร้อมเปิดใช้'}
              </h2>
              <p>
                ตรวจตามรายชื่อนักศึกษาปัจจุบัน
                ต้องมีบัญชีและคาบที่ใช้ได้อย่างน้อยหนึ่งคาบต่อสาขาและชั้นปี
                โปรดเทียบจำนวนวิชาและคาบกับแผนการเรียนก่อนยืนยัน
              </p>
              <ul className="list-disc pl-5 text-red-800 dark:text-red-300">
                {!current.students && <li>ยังไม่มีนักศึกษาที่กำลังศึกษา</li>}
                {current.wrongGroups > 0 && (
                  <li>ตรวจสอบสาขาหรือชั้นปีของนักศึกษา {current.wrongGroups} คน</li>
                )}
                {current.noCredentials > 0 && <li>ยังไม่มีรหัสผ่าน {current.noCredentials} คน</li>}
                {!current.lessons.length && <li>ยังไม่มีคาบเรียน</li>}
                {current.invalid > 0 && (
                  <li>ตรวจสอบวิชา ชั้นปี หรือบัญชีครูในคาบที่แจ้งเตือน {current.invalid} คาบ</li>
                )}
                {current.missing.map((m, i) => (
                  <li key={i}>
                    {m.name || 'ยังไม่ระบุสาขา'} ปี {m.year} · {m.pupils} คน ยังไม่มีคาบที่ใช้ได้
                  </li>
                ))}
              </ul>
              <ul className="text-amber-900 dark:text-amber-200 space-y-1">
                {current.pendingTeachers > 0 && (
                  <li>ครู {current.pendingTeachers} คนยังต้องเปลี่ยนรหัสผ่านเริ่มต้น</li>
                )}
                {!current.registrars && <li>ยังไม่มีครูรับหน้าที่ทะเบียน ควรมอบหมายก่อนเปิดเรียน</li>}
                {current.noEmail > 0 && (
                  <li>ไม่มีอีเมล {current.noEmail} คน · ต้องใช้รหัสกู้คืนจากทะเบียน</li>
                )}
                {current.noRoom > 0 && <li>ยังไม่ระบุห้อง {current.noRoom} คาบ</li>}
              </ul>
              <div className="flex flex-wrap gap-2">
                {hasDuty(access, 'registrar') && (
                  <Button variant="outline" asChild>
                    <Link to="/dashboard/students">ทะเบียนนักศึกษา</Link>
                  </Button>
                )}
                {access.level === 'super_admin' && (
                  <Button variant="outline" asChild>
                    <Link to="/dashboard/user-roles">บัญชีและหน้าที่ครู</Link>
                  </Button>
                )}
                <Button
                  disabled={!current.ready || loading || current.active === target}
                  onClick={() => void change()}
                >
                  {current.active === target ? 'กำลังใช้ตารางนี้' : 'ยืนยันเปิดใช้ ' + label(target)}
                </Button>
              </div>
            </section>
            <section className="rounded-2xl bg-card border overflow-hidden">
              <div className="flex flex-wrap gap-3 items-center justify-between p-4">
                <h2 className="font-semibold">
                  {current.draft
                    ? 'ฉบับร่าง · นักศึกษายังไม่เห็น'
                    : current.active === target
                      ? 'ตารางปัจจุบัน'
                      : 'ดูตารางย้อนหลัง'}{' '}
                  · {current.lessons.length} คาบ
                </h2>
                {current.draft && (
                  <Button className="gap-2" disabled={loading} onClick={() => setOpen(true)}>
                    <Plus size={16} />
                    เพิ่มคาบร่าง
                  </Button>
                )}
              </div>
              <div className="overflow-auto max-h-[55vh]">
                <table className="text-left w-full whitespace-nowrap">
                  <thead className="sticky top-0 bg-muted">
                    <tr>
                      {['สาขา / ปี', 'วัน / คาบ', 'วิชา', 'ผู้สอน', 'ห้อง', ''].map((h) => (
                        <th key={h} className="p-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {current.lessons.map((e) => (
                      <tr key={e.id} className="border-t [&>td]:p-3">
                        <td>
                          {e.department} · {e.year}
                        </td>
                        <td>
                          {e.day_of_week} · {e.period_start}–{e.period_start + e.period_span - 1}
                        </td>
                        <td>{e.subject}</td>
                        <td>
                          {e.teacher}{' '}
                          {e.invalid && (
                            <strong className="text-red-700 dark:text-red-300">ตรวจสอบคาบ</strong>
                          )}
                        </td>
                        <td>{e.room || '–'}</td>
                        <td>
                          {current.draft && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={loading}
                              onClick={() => void change(e.id)}
                            >
                              ลบคาบร่าง
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            {current.draft && (
              <ScheduleEntryModal
                draft
                termKey={target}
                open={open}
                onOpenChange={setOpen}
                departments={departments}
                onSaved={() => void load(target)}
              />
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}
