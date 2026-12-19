import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Copy,
  Printer,
  KeyRound,
  User,
  School,
  Phone,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { withBase } from '@/utils/basePath';
import { DOCUMENT_FONT_FAMILY, openPrintableHtmlWindow } from '@/utils/documentFont';

// Helper format ID card: X-XXXX-XXXXX-XX-X
const formatThaiIdCard = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 1) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 1)}-${digits.slice(1)}`;
  if (digits.length <= 10) return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10)}`;
  return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10, 12)}-${digits.slice(12, 13)}`;
};

const courseNames: Record<string, string> = {
  automotive: 'สาขาวิชาช่างยนต์',
  electronics: 'สาขาวิชาอิเล็กทรอนิกส์',
  'digital-business': 'สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล',
  healthcare: 'สาขาวิชาการจัดการงานบริการสถานพยาบาล',
};

interface ApplicationResult {
  id: string;
  created_at: string;
  status: string;
  course: string;
  education_level: string | null;
  prefix: string;
  first_name: string;
  last_name: string;
  phone_masked: string | null;
  previous_school: string;
  gpa: number;
  student_id?: string | null;
}

const CheckApplicationStatus = () => {
  const navigate = useNavigate();
  const [searchIdCard, setSearchIdCard] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<ApplicationResult[]>([]);

  const handleIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchIdCard(formatThaiIdCard(e.target.value));
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawId = searchIdCard.replace(/\D/g, '');

    if (!rawId) {
      toast.error('กรุณากรอกเลขบัตรประจำตัวประชาชน');
      return;
    }

    if (rawId.length !== 13) {
      toast.error('เลขบัตรประจำตัวประชาชนต้องครบ 13 หลัก');
      return;
    }

    setIsLoading(true);
    setHasSearched(true);

    try {
      const { data, error } = await supabase.rpc('check_application_status', {
        _id_card: rawId,
      });

      if (error) throw error;

      const payload = (data || {}) as { ok?: boolean; applications?: ApplicationResult[] };
      const apps = payload.ok && Array.isArray(payload.applications) ? payload.applications : [];

      if (apps.length === 0) {
        setResults([]);
        toast.info('ไม่พบข้อมูลการสมัครด้วยเลขบัตรประชาชนนี้');
        return;
      }

      setResults(apps);
      toast.success(`พบข้อมูลการสมัคร ${apps.length} รายการ`);
    } catch (err: any) {
      console.error('Search error:', err);
      toast.error('เกิดข้อผิดพลาดในการค้นหา: ' + (err.message || 'โปรดลองใหม่อีกครั้ง'));
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`คัดลอก ${label} แล้ว`);
  };

  const printAdmissionLetter = (app: ApplicationResult) => {
    const courseName = courseNames[app.course] || app.course;
    const todayThai = new Date().toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    openPrintableHtmlWindow({
      title: `ใบยืนยันสิทธิ์การเข้าศึกษา - ${app.first_name} ${app.last_name}`,
      onPopupBlocked: () => toast.error('โปรดอนุญาตให้เปิดหน้าต่าง Pop-up'),
      styles: `
        body {
          font-family: ${DOCUMENT_FONT_FAMILY};
          font-size: 16pt;
          padding: 40px;
          color: #1e293b;
          line-height: 1.5;
          max-width: 800px;
          margin: 0 auto;
        }
        .header {
          text-align: center;
          border-bottom: 2px solid #002b49;
          padding-bottom: 18px;
          margin-bottom: 24px;
        }
        .logo {
          font-size: 24pt;
          font-weight: 700;
          color: #002b49;
          margin-bottom: 4px;
        }
        .sublogo {
          font-size: 15pt;
          color: #64748b;
        }
        .title {
          text-align: center;
          font-size: 20pt;
          font-weight: 700;
          margin: 18px 0;
          color: #0f172a;
        }
        .content-box {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 20px 24px;
          margin-bottom: 20px;
        }
        .row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 10px;
          font-size: 15pt;
        }
        .label {
          color: #64748b;
          font-weight: 600;
        }
        .value {
          font-weight: 700;
          color: #0f172a;
        }
        .highlight {
          background: #ecfdf5;
          border: 1px solid #10b981;
          padding: 16px;
          border-radius: 8px;
          text-align: center;
          margin: 20px 0;
        }
        .highlight h3 {
          margin: 0 0 8px 0;
          color: #047857;
          font-size: 17pt;
        }
        .credentials {
          font-family: ${DOCUMENT_FONT_FAMILY};
          font-size: 18pt;
          font-weight: bold;
          color: #0f172a;
        }
        .footer {
          margin-top: 44px;
          text-align: right;
          font-size: 15pt;
        }
        .sign-area {
          margin-top: 56px;
          text-align: center;
          float: right;
          width: 260px;
        }
        @media print {
          body { padding: 20px; }
          .no-print { display: none; }
        }
      `,
      bodyHtml: `
        <div class="header">
          <div class="logo">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</div>
          <div class="sublogo">PHUWIANG BANDIT COLLEGE OF TECHNOLOGY</div>
          <div class="sublogo" style="font-size: 13pt; margin-top: 4px;">สังกัดสำนักงานคณะกรรมการการอาชีวศึกษา กระทรวงศึกษาธิการ</div>
        </div>

        <div class="title">หนังสือยืนยันสิทธิ์การเข้าศึกษาต่อ</div>

        <p style="text-indent: 40px;">
          หนังสือฉบับนี้ออกให้เพื่อรับรองว่า <strong>${app.prefix}${app.first_name} ${app.last_name}</strong>
          ได้ผ่านการคัดเลือกและได้รับการอนุมัติให้เข้าศึกษาต่อ ณ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต ในระดับและสาขาวิชาดังต่อไปนี้:
        </p>

        <div class="content-box">
          <div class="row">
            <span class="label">ระดับการศึกษา:</span>
            <span class="value">${app.education_level || 'ปวช. 1'}</span>
          </div>
          <div class="row">
            <span class="label">สาขาวิชา:</span>
            <span class="value">${courseName}</span>
          </div>
          <div class="row">
            <span class="label">สถานศึกษาเดิม:</span>
            <span class="value">${app.previous_school}</span>
          </div>
          <div class="row">
            <span class="label">เกรดเฉลี่ยสะสม (GPA):</span>
            <span class="value">${app.gpa?.toFixed(2) || '-'}</span>
          </div>
        </div>

        ${
          app.student_id
            ? `
          <div class="highlight">
            <h3>ข้อมูลบัญชีนักศึกษาสำหรับเข้าสู่ระบบสารสนเทศ</h3>
            <div class="credentials">รหัสนักศึกษา: ${app.student_id}</div>
            <div style="font-size: 14pt; color: #475569; margin-top: 4px;">เข้าใช้งานระบบได้ที่เว็บไซต์: ${window.location.origin}${withBase('/student-login')}</div>
          </div>
        `
            : ''
        }

        <p style="margin-top: 24px; font-size: 14pt; color: #475569;">
          * โปรดนำหนังสือยืนยันสิทธิ์ฉบับนี้พร้อมเอกสารตัวจริงมาแสดงในวันมอบตัวและปฐมนิเทศนักศึกษาใหม่ ณ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต
        </p>

        <div class="footer">
          <div>ออกให้ ณ วันที่ ${todayThai}</div>
          <div class="sign-area">
            <div>........................................................</div>
            <div style="margin-top: 5px;">(นายทะเบียน / ผู้มีอำนาจลงนาม)</div>
            <div>วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต</div>
          </div>
        </div>
      `,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Page Hero */}
      <section className="pt-8 sm:pt-12 md:pt-14 pb-14 bg-gradient-to-br from-slate-900 via-slate-900/95 to-slate-950 backdrop-blur-sm text-white text-center relative z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent pointer-events-none" />
        <div className="container relative z-10 max-w-4xl px-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-xs sm:text-sm font-medium mb-4">
            <ShieldCheck size={16} className="text-emerald-300" />
            ระบบบริการนักศึกษาและผู้สมัครเรียนออนไลน์
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-3 tracking-tight">
            ตรวจสอบสถานะการสมัครเรียน
          </h1>
          <p className="opacity-90 text-sm md:text-base max-w-2xl mx-auto">
            ตรวจสอบผลการพิจารณาใบสมัคร รหัสนักศึกษาใหม่ และรหัสผ่านเข้าสู่ระบบสารสนเทศ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-full border border-white/20 transition-all"
            >
              <School size={14} />
              ยังไม่ได้สมัคร? สมัครเรียนออนไลน์คลิกที่นี่
            </Link>
          </div>
        </div>
      </section>

      {/* Main Search Section */}
      <main className="section py-12 md:py-16 relative z-10">
        <div className="container max-w-3xl px-4">
          {/* Search Card */}
          <div className="bg-card/75 backdrop-blur-[8px]  border border-border p-6 md:p-8 rounded-2xl shadow-lg mb-8">
            <h2 className="text-xl font-bold mb-2 flex items-center gap-2 text-foreground">
              <Search className="w-5 h-5 text-[#8b0000] dark:text-[#FFD166]" />
              กรอกข้อมูลเพื่อค้นหาใบสมัคร
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              ระบุเลขประจำตัวประชาชน 13 หลักที่ใช้ในการกรอกแบบฟอร์มสมัครเรียน
            </p>

            <form onSubmit={handleSearch} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-foreground">
                    เลขบัตรประจำตัวประชาชน 13 หลัก <span className="text-destructive">*</span>
                  </label>
                  <span
                    className={cn(
                      'text-xs font-mono font-medium px-2 py-0.5 rounded',
                      searchIdCard.replace(/\D/g, '').length === 13
                        ? 'text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950/60'
                        : 'text-muted-foreground bg-muted'
                    )}
                  >
                    {searchIdCard.replace(/\D/g, '').length === 13
                      ? '✓ ครบ 13 หลัก'
                      : `${searchIdCard.replace(/\D/g, '').length}/13 หลัก`}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={searchIdCard}
                    onChange={handleIdChange}
                    maxLength={17}
                    placeholder="X-XXXX-XXXXX-XX-X"
                    className="w-full px-4 py-3.5 border border-border rounded-xl bg-background text-lg font-mono tracking-widest focus:outline-none focus:border-[#8b0000] focus:ring-2 focus:ring-[#F29F24]/20 transition-all "
                    required
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  * ข้อมูลของท่านได้รับการคุ้มครองตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล (PDPA)
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-6 bg-[#8b0000] hover:bg-[#8b0000]/90 text-slate-950 font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-base disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin" />
                    กำลังตรวจสอบข้อมูล...
                  </>
                ) : (
                  <>
                    <Search className="w-5 h-5" />
                    ตรวจสอบสถานะใบสมัคร
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Results Area */}
          {hasSearched && (
            <div className="space-y-6">
              {results.length === 0 ? (
                <div className="bg-card border border-border rounded-2xl p-8 text-center shadow-sm ">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center">
                    <AlertCircle className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-2">ไม่พบข้อมูลใบสมัคร</h3>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
                    ไม่พบข้อมูลใบสมัครสำหรับเลขบัตรประชาชน <strong>{searchIdCard}</strong> กรุณาตรวจสอบตัวเลขอีกครั้ง หรือหากยังไม่ได้ส่งใบสมัคร สามารถสมัครได้ทันที
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <Link
                      to="/register"
                      className="px-6 py-2.5 bg-[#8b0000] text-slate-950 text-sm font-medium rounded-lg hover:bg-[#8b0000]/90 transition-colors inline-flex items-center gap-1.5"
                    >
                      <School size={16} />
                      กรอกใบสมัครเรียนออนไลน์
                    </Link>
                    <a
                      href="tel:0894204315"
                      className="px-6 py-2.5 border border-border text-foreground text-sm font-medium rounded-lg hover:bg-muted transition-colors inline-flex items-center gap-1.5"
                    >
                      <Phone size={16} />
                      โทรสอบถามฝ่ายรับสมัคร 089-4204315
                    </a>
                  </div>
                </div>
              ) : (
                results.map((app) => {
                  const isApproved = app.status === 'approved' || app.status === 'student_created';
                  const isPending = app.status === 'pending';
                  const isRejected = app.status === 'rejected';

                  return (
                    <div
                      key={app.id}
                      className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-lg space-y-6 animate-fade-in "
                    >
                      {/* Status Banner */}
                      <div
                        className={cn(
                          'p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3',
                          isApproved && 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200',
                          isPending && 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200',
                          isRejected && 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
                        )}
                      >
                        <div className="flex items-center gap-3">
                          {isApproved && (
                            <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                              <CheckCircle2 className="w-6 h-6" />
                            </div>
                          )}
                          {isPending && (
                            <div className="w-10 h-10 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                              <Clock className="w-6 h-6" />
                            </div>
                          )}
                          {isRejected && (
                            <div className="w-10 h-10 rounded-full bg-red-500 text-white flex items-center justify-center shrink-0">
                              <AlertCircle className="w-6 h-6" />
                            </div>
                          )}
                          <div>
                            <span className="text-xs uppercase tracking-wider font-semibold opacity-75">
                              สถานะใบสมัคร
                            </span>
                            <h3 className="text-lg font-bold">
                              {isApproved && 'ผ่านการคัดเลือก / อนุมัติการเข้าศึกษา'}
                              {isPending && 'อยู่ระหว่างการตรวจสอบเอกสาร (รอการอนุมัติ)'}
                              {isRejected && 'เอกสารไม่สมบูรณ์ / ไม่อนุมัติ'}
                            </h3>
                          </div>
                        </div>

                        <div className="text-xs font-mono opacity-80 self-end sm:self-center">
                          ส่งเมื่อ:{' '}
                          {new Date(app.created_at).toLocaleDateString('th-TH', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </div>
                      </div>

                      {/* Step Timeline Indicator */}
                      <div className="p-4 bg-muted/40 rounded-xl border border-border ">
                        <div className="grid grid-cols-3 gap-2 text-center text-xs">
                          {/* Step 1 */}
                          <div className="space-y-1">
                            <div className="w-7 h-7 mx-auto rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-xs">
                              ✓
                            </div>
                            <p className="font-semibold text-foreground">1. ส่งใบสมัคร</p>
                            <p className="text-[11px] text-muted-foreground">บันทึกข้อมูลแล้ว</p>
                          </div>

                          {/* Step 2 */}
                          <div className="space-y-1">
                            <div
                              className={cn(
                                'w-7 h-7 mx-auto rounded-full flex items-center justify-center font-bold text-xs',
                                isApproved
                                  ? 'bg-emerald-500 text-white'
                                  : isPending
                                  ? 'bg-amber-500 text-white animate-pulse'
                                  : 'bg-red-500 text-white'
                              )}
                            >
                              {isApproved ? '✓' : isPending ? '2' : '✕'}
                            </div>
                            <p className="font-semibold text-foreground">2. ตรวจสอบเอกสาร</p>
                            <p className="text-[11px] text-muted-foreground">
                              {isApproved ? 'ผ่านการตรวจสอบ' : isPending ? 'กำลังดำเนินการ' : 'ไม่ผ่าน'}
                            </p>
                          </div>

                          {/* Step 3 */}
                          <div className="space-y-1">
                            <div
                              className={cn(
                                'w-7 h-7 mx-auto rounded-full flex items-center justify-center font-bold text-xs',
                                isApproved ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground'
                              )}
                            >
                              {isApproved ? '✓' : '3'}
                            </div>
                            <p className="font-semibold text-foreground">3. ออกรหัสนักศึกษา</p>
                            <p className="text-[11px] text-muted-foreground">
                              {isApproved ? 'ออกรหัสเรียบร้อย' : 'รอดำเนินการ'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Student Credentials Card (Shown if Approved) */}
                      {isApproved && (
                        <div className="bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border-2 border-emerald-500/30 rounded-2xl p-6 space-y-4">
                          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold">
                            <ShieldCheck className="w-5 h-5 text-emerald-500" />
                            <span>ข้อมูลบัญชีสำหรับเข้าสู่ระบบนักศึกษา (Student Portal)</span>
                          </div>

                          <p className="text-sm text-muted-foreground">
                            ขอแสดงความยินดี! ใบสมัครของท่านได้รับการอนุมัติแล้ว ท่านสามารถใช้รหัสนักศึกษาเข้าสู่ระบบสารสนเทศของวิทยาลัยเพื่อดูตารางเรียน ผลการเรียน และเช็คชื่อได้ทันที
                          </p>

                          <div className="bg-background border border-border p-4 rounded-xl shadow-sm space-y-1.5 ">
                            <span className="text-xs text-muted-foreground font-medium">
                              รหัสนักศึกษา (Username)
                            </span>
                            <div className="flex items-center justify-between">
                              <span className="text-2xl font-mono font-extrabold text-[#8b0000] dark:text-[#FFD166] tracking-wider">
                                {app.student_id || 'กำลังประมวลผล'}
                              </span>
                              {app.student_id && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyToClipboard(
                                      app.student_id || '',
                                      'รหัสนักศึกษา'
                                    )
                                  }
                                  className="p-2 text-muted-foreground hover:text-[#8b0000] dark:text-[#FFD166] hover:bg-[#8b0000]/10 rounded-lg transition-colors"
                                  title="คัดลอกรหัสนักศึกษา"
                                >
                                  <Copy size={16} />
                                </button>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                              เพื่อความปลอดภัย ระบบจะไม่แสดงรหัสผ่านบนหน้านี้ หากลืมรหัสผ่าน ให้ใช้เมนู “ลืมรหัสผ่าน” ที่หน้าเข้าสู่ระบบนักศึกษา
                            </p>
                          </div>

                          {/* Quick Action Buttons */}
                          <div className="flex flex-wrap gap-3 pt-2">
                            <button
                              type="button"
                              onClick={() => {
                                const studentId = app.student_id || '';
                                navigate(`/student-login?studentId=${encodeURIComponent(studentId)}`);
                              }}
                              className="flex-1 min-w-[200px] py-3 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm"
                            >
                              <KeyRound size={16} />
                              เข้าสู่ระบบนักศึกษา
                              <ArrowRight size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => printAdmissionLetter(app)}
                              className="py-3 px-5 border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 text-sm"
                            >
                              <Printer size={16} />
                              พิมพ์ใบยืนยันสิทธิ์
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Applicant Summary */}
                      <div className="space-y-3 pt-2">
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-2">
                          <User size={16} className="text-[#8b0000] dark:text-[#FFD166]" />
                          ข้อมูลผู้สมัครเรียน
                        </h4>

                        <div className="grid sm:grid-cols-2 gap-3 text-sm">
                          <div>
                            <span className="text-muted-foreground">ชื่อ-นามสกุล: </span>
                            <strong className="text-foreground">
                              {app.prefix}
                              {app.first_name} {app.last_name}
                            </strong>
                          </div>
                          <div>
                            <span className="text-muted-foreground">ระดับการศึกษา: </span>
                            <strong className="text-foreground">
                              {app.education_level || 'ปวช. 1'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-muted-foreground">สาขาวิชาที่สมัคร: </span>
                            <strong className="text-foreground">
                              {courseNames[app.course] || app.course}
                            </strong>
                          </div>
                          <div>
                            <span className="text-muted-foreground">สถานศึกษาเดิม: </span>
                            <strong className="text-foreground">{app.previous_school}</strong>
                          </div>
                          <div>
                            <span className="text-muted-foreground">เกรดเฉลี่ยสะสม (GPA): </span>
                            <strong className="text-foreground">{app.gpa?.toFixed(2)}</strong>
                          </div>
                          <div>
                            <span className="text-muted-foreground">เบอร์โทรศัพท์ติดต่อ: </span>
                            <strong className="text-foreground font-mono">{app.phone_masked || '-'}</strong>
                          </div>
                        </div>
                      </div>

                      {/* Status Advice message */}
                      {isPending && (
                        <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl text-sm text-amber-800 dark:text-amber-300 space-y-1">
                          <p className="font-semibold flex items-center gap-1.5">
                            <Clock size={16} />
                            ข้อแนะนำระหว่างรอการตรวจสอบ:
                          </p>
                          <p className="text-xs opacity-90 leading-relaxed">
                            เจ้าหน้าที่งานรับสมัครกำลังตรวจสอบความถูกต้องของเอกสาร โดยปกติจะใช้เวลา 1-3 วันทำการ หลังจากได้รับการอนุมัติ ท่านจะได้รับรหัสนักศึกษาและรหัสผ่านเข้าสู่ระบบในหน้านี้ทันที หากมีข้อสงสัยสามารถติดต่อฝ่ายรับสมัคร โทร. 089-4204315
                          </p>
                        </div>
                      )}

                      {isRejected && (
                        <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl text-sm text-red-800 dark:text-red-300 space-y-1">
                          <p className="font-semibold flex items-center gap-1.5">
                            <AlertCircle size={16} />
                            คำแนะนำสำหรับผู้สมัคร:
                          </p>
                          <p className="text-xs opacity-90 leading-relaxed">
                            ใบสมัครของท่านอาจมีเอกสารบางส่วนไม่ครบถ้วนหรือไม่ชัดเจน กรุณาติดต่อฝ่ายแนะแนวและรับสมัครนักศึกษา วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต เพื่อตรวจสอบหรือยื่นเอกสารเพิ่มเติมได้ที่เบอร์ 089-4204315 หรือเดินทางมาติดต่อด้วยตนเองที่ห้องธุรการ
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
      <BackToTop />
    </div>
  );
};

export default CheckApplicationStatus;
