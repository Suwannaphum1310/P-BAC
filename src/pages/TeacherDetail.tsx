import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Mail, Phone, GraduationCap, BookOpen, Award,
  Calendar, MapPin, Users, Loader2, Quote
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import MessengerButton from '@/components/MessengerButton';
import { useLanguage } from '@/hooks/useLanguage';
import { withBase } from '@/utils/basePath';
import { supabase } from '@/integrations/supabase/client';
import { committeeService } from '@/services/committeeService';
import { extractBioText } from '@/services/teacherAuthService';
import { normalizeScheduleEntry } from '@/services/scheduleService';

interface Teacher {
  id: string; name: string; email: string | null; phone: string | null;
  department_id: string | null; avatar_url: string | null; position: string | null;
  bio: string | null; education: string | null; specialization: string | null;
  display_order: number; created_at: string; department_name?: string; department_code?: string;
}

interface Subject { id: string; name: string; code: string; }
interface ScheduleEntry { id: string; day_of_week: string; period_start: number; period_span: number; subject_name: string | null; room_name: string | null; }

const TeacherDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { lang } = useLanguage();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [activeTab, setActiveTab] = useState<'about' | 'subjects' | 'schedule'>('about');

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        let tData: any = null;
        try {
          const res = await (supabase as any).from('teachers').select('*,departments:department_id(name,code)').eq('id', id).single();
          tData = res.data;
        } catch {
          // not found in supabase teachers table
        }

        if (!tData) {
          const comMember = committeeService.getMembers().find(m => m.id === id);
          if (comMember) {
            setTeacher({
              id: comMember.id,
              name: comMember.name,
              position: `${comMember.committeeRole} • ${comMember.collegePosition || ''}`,
              department_name: comMember.categoryName,
              department_id: null,
              avatar_url: comMember.avatarUrl || null,
              bio: comMember.duties || `คณะกรรมการ ${comMember.categoryName} วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต`,
              education: null,
              specialization: comMember.committeeRole,
              phone: comMember.phone || null,
              email: comMember.email || null,
              display_order: comMember.displayOrder,
              created_at: new Date().toISOString(),
            });
            setLoading(false);
            return;
          }
        }

        if (tData) {
          setTeacher({ ...tData, department_name: tData.departments?.name || null, department_code: tData.departments?.code || null });
          const [sRes, scRes] = await Promise.all([
            supabase.from('subjects').select('*').eq('department_id', tData.department_id).order('name'),
            (supabase as any).from('schedule_entries').select('*').eq('teacher_id', id).order('day_of_week').order('period_start'),
          ]);
          if (sRes.data) setSubjects(sRes.data);
          if (scRes.data) setSchedule(scRes.data.map(normalizeScheduleEntry));
        }
      } catch (e) { console.error(e); } finally { setLoading(false); }
    };
    fetchData();
  }, [id]);

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  const getColor = (name: string) => {
    const c = ['from-rose-500 to-rose-600','from-amber-500 to-amber-600','from-emerald-500 to-emerald-600','from-sky-500 to-sky-600','from-violet-500 to-violet-600'];
    return c[name.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0) % c.length];
  };

  const dayMap: Record<string, string> = { 'จันทร์': lang === 'th' ? 'จันทร์' : 'Monday', 'อังคาร': lang === 'th' ? 'อังคาร' : 'Tuesday', 'พุธ': lang === 'th' ? 'พุธ' : 'Wednesday', 'พฤหัสบดี': lang === 'th' ? 'พฤหัสบดี' : 'Thursday', 'ศุกร์': lang === 'th' ? 'ศุกร์' : 'Friday' };
  const scheduleByDay = schedule.reduce((acc, e) => { const d = e.day_of_week; if (!acc[d]) acc[d] = []; acc[d].push(e); return acc; }, {} as Record<string, ScheduleEntry[]>);

  const tabs = [
    { key: 'about' as const, label: lang === 'th' ? 'เกี่ยวกับ' : 'About', icon: Users },
    { key: 'subjects' as const, label: lang === 'th' ? 'วิชาที่สอน' : 'Subjects', icon: BookOpen },
    { key: 'schedule' as const, label: lang === 'th' ? 'ตารางสอน' : 'Schedule', icon: Calendar },
  ];

  if (loading) return (
    <div className="min-h-screen bg-background"><Header />
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-[#8b0000] dark:text-[#FFD166] animate-spin mb-4" />
        <p className="text-muted-foreground">{lang === 'th' ? 'กำลังโหลด...' : 'Loading...'}</p>
      </div>
    </div>
  );

  if (!teacher) return (
    <div className="min-h-screen bg-background"><Header />
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <Users className="text-muted-foreground mb-4" size={48} />
        <h2 className="text-2xl font-bold mb-2">{lang === 'th' ? 'ไม่พบอาจารย์' : 'Not Found'}</h2>
        <Link to="/teachers" className="inline-flex items-center gap-2 px-6 py-3 bg-[#8b0000] text-slate-950 rounded-xl font-semibold">
          <ArrowLeft size={18} /> {lang === 'th' ? 'กลับ' : 'Back'}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      {/* ═══════════════ HERO ═══════════════ */}
      <section className="relative z-10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900/95 to-slate-950" />
        <div className="relative z-10 max-w-[1200px] mx-auto px-4 md:px-6 pt-8 sm:pt-12 md:pt-14 pb-20">
          <Link to="/teachers" className="inline-flex items-center gap-1.5 text-white/50 hover:text-white/80 transition-colors text-sm mb-8">
            <ArrowLeft size={16} /> {lang === 'th' ? 'กลับ' : 'Back'}
          </Link>

          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              <div className={`w-32 h-32 md:w-40 md:h-40 rounded-3xl shadow-2xl overflow-hidden border-4 border-white/10 ${!teacher.avatar_url || imageError ? `bg-gradient-to-br ${getColor(teacher.name)}` : 'bg-slate-200'} flex items-center justify-center`}>
                {teacher.avatar_url && !imageError ? (
                  <img src={withBase(teacher.avatar_url)} alt={teacher.name} className="w-full h-full object-cover" onError={() => setImageError(true)} />
                ) : (
                  <span className="text-white text-4xl md:text-5xl font-bold">{getInitials(teacher.name)}</span>
                )}
              </div>
              {/* Online indicator */}
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-500 rounded-full border-3 border-slate-950 flex items-center justify-center">
                <span className="text-white text-[10px]">✓</span>
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              {teacher.department_name && (
                <span className="inline-block px-3 py-1 bg-white/10 backdrop-blur-sm text-[#8b0000] text-xs font-bold uppercase rounded-full mb-3">{teacher.department_name}</span>
              )}
              <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-1.5 tracking-tight">{teacher.name}</h1>
              {teacher.position && <p className="text-lg text-white/70 font-medium mb-3">{teacher.position}</p>}

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-4">
                {teacher.email && (
                  <a href={`mailto:${teacher.email}`} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/15 backdrop-blur-sm rounded-xl text-white text-sm transition-colors">
                    <Mail size={15} /> {teacher.email}
                  </a>
                )}
                {teacher.phone && (
                  <a href={`tel:${teacher.phone}`} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/15 backdrop-blur-sm rounded-xl text-white text-sm transition-colors">
                    <Phone size={15} /> {teacher.phone}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-background to-transparent" />
      </section>

      {/* ═══════════════ CONTENT ═══════════════ */}
      <section className="relative z-10 -mt-10 pb-16">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6">
          <div className="bg-card/75 backdrop-blur-[8px]  rounded-2xl shadow-xl shadow-black/[0.04] border border-border/60 overflow-hidden">

            {/* Tabs */}
            <div className="flex border-b border-border/60 overflow-x-auto sticky top-0 bg-card z-10">
              {tabs.map(tab => (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center justify-center gap-2 py-4 px-5 font-semibold text-sm transition-all duration-200 whitespace-nowrap flex-1 min-w-[100px] relative ${
                    activeTab === tab.key
                      ? 'text-[#8b0000] dark:text-[#FFD166]'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}>
                  <tab.icon size={18} />
                  <span className="hidden sm:inline">{tab.label}</span>
                  {activeTab === tab.key && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#8b0000]" />}
                </button>
              ))}
            </div>

            <div className="p-6 md:p-8">

              {/* ── ABOUT ── */}
              {activeTab === 'about' && (() => {
                const cleanBio = extractBioText(teacher.bio);
                return (
                <div className="space-y-6">
                  {cleanBio && (
                    <div className="bg-muted/50 rounded-2xl p-6 border border-border/40 ">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-[#8b0000]/10 flex items-center justify-center flex-shrink-0"><Quote className="text-[#8b0000] dark:text-[#FFD166]" size={20} /></div>
                        <div>
                          <h3 className="text-lg font-bold mb-2">{lang === 'th' ? 'ประวัติ' : 'Biography'}</h3>
                          <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{cleanBio}</p>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {teacher.education && <InfoCard icon={<GraduationCap className="text-emerald-500" size={20} />} title={lang === 'th' ? 'การศึกษา' : 'Education'} value={teacher.education} />}
                    {teacher.specialization && <InfoCard icon={<Award className="text-violet-500" size={20} />} title={lang === 'th' ? 'ความเชี่ยวชาญ' : 'Expertise'} value={teacher.specialization} />}
                    {teacher.department_name && <InfoCard icon={<BookOpen className="text-sky-500" size={20} />} title={lang === 'th' ? 'สาขาวิชา' : 'Department'} value={teacher.department_name} />}
                    {teacher.position && <InfoCard icon={<Users className="text-amber-500" size={20} />} title={lang === 'th' ? 'ตำแหน่ง' : 'Position'} value={teacher.position} />}
                  </div>
                  {!cleanBio && !teacher.education && !teacher.specialization && (
                    <div className="text-center py-12"><Users className="text-muted-foreground mx-auto mb-4" size={28} /><p className="text-muted-foreground">{lang === 'th' ? 'ยังไม่มีข้อมูล' : 'No information yet'}</p></div>
                  )}
                </div>
                );
              })()}

              {/* ── SUBJECTS ── */}
              {activeTab === 'subjects' && (
                subjects.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {subjects.map(s => (
                      <div key={s.id} className="flex items-center gap-4 p-4 bg-muted/50 rounded-xl border border-border/40 hover:border-border hover:shadow-sm transition-all ">
                        <div className="w-12 h-12 rounded-xl bg-[#8b0000]/10 flex items-center justify-center flex-shrink-0"><BookOpen className="text-[#8b0000] dark:text-[#FFD166]" size={20} /></div>
                        <div><h4 className="font-semibold">{s.name}</h4><p className="text-sm text-muted-foreground">#{s.code}</p></div>
                      </div>
                    ))}
                  </div>
                ) : <EmptyState icon={BookOpen} text={lang === 'th' ? 'ยังไม่มีวิชา' : 'No subjects'} />
              )}

              {/* ── SCHEDULE ── */}
              {activeTab === 'schedule' && (
                Object.keys(scheduleByDay).length > 0 ? (
                  <div className="space-y-4">
                    {Object.entries(scheduleByDay).map(([day, entries]) => (
                      <div key={day} className="bg-muted/50 rounded-xl border border-border/40 overflow-hidden ">
                        <div className="bg-[#8b0000]/10 px-4 py-2"><h4 className="font-bold text-[#8b0000] dark:text-[#FFD166] text-sm">{dayMap[day] || day}</h4></div>
                        <div className="divide-y divide-border/30">
                          {entries.map(e => (
                            <div key={e.id} className="flex items-center justify-between px-4 py-3">
                              <div className="flex items-center gap-3">
                                <span className="text-sm font-mono text-muted-foreground w-14">{e.period_start}:00</span>
                                <span className="font-medium">{e.subject_name || '—'}</span>
                              </div>
                              {e.room_name && <span className="text-sm text-muted-foreground flex items-center gap-1"><MapPin size={14} />{e.room_name}</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <EmptyState icon={Calendar} text={lang === 'th' ? 'ยังไม่มีตารางสอน' : 'No schedule'} />
              )}

            </div>
          </div>
        </div>
      </section>

      <Footer /><BackToTop /><MessengerButton />
    </div>
  );
};

const EmptyState = ({ icon: Icon, text }: { icon: React.ElementType; text: string }) => (
  <div className="text-center py-16"><Icon className="text-muted-foreground/40 mx-auto mb-4" size={36} /><p className="text-muted-foreground">{text}</p></div>
);

const InfoCard = ({ icon, title, value }: { icon: React.ReactNode; title: string; value: string }) => (
  <div className="bg-card/75 backdrop-blur-[8px]  border border-border/60 rounded-2xl p-5 hover:shadow-sm transition-shadow">
    <div className="flex items-center gap-3 mb-3"><div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">{icon}</div><h4 className="font-bold text-sm">{title}</h4></div>
    <p className="text-muted-foreground text-sm whitespace-pre-line leading-relaxed">{value}</p>
  </div>
);

export default TeacherDetail;
