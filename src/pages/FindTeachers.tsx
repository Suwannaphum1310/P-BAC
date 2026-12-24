import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, Mail, Phone, Users, ChevronRight,
  X, Shield, FileText, CheckCircle2, Layers
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import MessengerButton from '@/components/MessengerButton';
import { useLanguage } from '@/hooks/useLanguage';
import { withBase } from '@/utils/basePath';
import { 
  committeeService, 
  CommitteeCategory, 
  CommitteeMember
} from '@/services/committeeService';

/* ─────────────────────────────────────────────
   Animated Section Observer
   ───────────────────────────────────────────── */
const useReveal = (ready: boolean = true) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const el = ref.current;
    if (!el) {
      const timer = setTimeout(() => setIsVisible(true), 100);
      return () => clearTimeout(timer);
    }
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true); },
      { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
    );
    observer.observe(el);

    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 300);

    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [ready]);

  return { ref, isVisible };
};

/* ─────────────────────────────────────────────
   Main Page Component: ทำเนียบคณะกรรมการและคณาจารย์
   ───────────────────────────────────────────── */
const FindTeachers = () => {
  const { lang } = useLanguage();

  const [categories, setCategories] = useState<CommitteeCategory[]>([]);
  const [members, setMembers] = useState<CommitteeMember[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<CommitteeMember[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('board'); // Default to the institutional board of directors
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const gridReveal = useReveal(!loading);

  // Load committee data
  const loadData = useCallback(() => {
    setLoading(true);
    try {
      const cats = committeeService.getCategories();
      const mems = committeeService.getMembers();
      setCategories(cats);
      setMembers(mems);
    } catch (err) {
      console.error('Error loading committee data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const handleUpdate = () => loadData();
    window.addEventListener('pbac-committees-updated', handleUpdate);
    return () => window.removeEventListener('pbac-committees-updated', handleUpdate);
  }, [loadData]);

  // If the selected category is deleted (or missing), fall back to the first available category.
  useEffect(() => {
    if (loading || categories.length === 0) return;
    if (selectedCategory !== 'all' && !categories.some(c => c.id === selectedCategory)) {
      setSelectedCategory(categories[0].id);
    }
  }, [categories, selectedCategory, loading]);

  // Filter members based on selected category & search
  const applyFilters = useCallback(() => {
    let result = members.filter(m => m.isActive !== false);

    if (selectedCategory !== 'all') {
      result = result.filter(m => m.categoryId === selectedCategory);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      result = result.filter(m =>
        m.name.toLowerCase().includes(q) ||
        m.committeeRole.toLowerCase().includes(q) ||
        (m.collegePosition && m.collegePosition.toLowerCase().includes(q)) ||
        (m.department && m.department.toLowerCase().includes(q)) ||
        (m.duties && m.duties.toLowerCase().includes(q)) ||
        (m.categoryName && m.categoryName.toLowerCase().includes(q)) ||
        (m.orderNumber && m.orderNumber.includes(q))
      );
    }

    // Sort by displayOrder
    result.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    setFilteredMembers(result);
  }, [members, selectedCategory, searchTerm]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  // Current active category object
  const currentCategory = categories.find(c => c.id === selectedCategory);
  const filteredHasDemo = filteredMembers.some(m => m.isDemo);

  const pageTitle = lang === 'th' ? 'ทำเนียบคณะกรรมการและคณาจารย์' : 'Executive Committees & Faculty Directory';
  const pageSubtitle = lang === 'th'
    ? 'ทำเนียบคณะกรรมการบริหารสถานศึกษาและคณาจารย์ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต'
    : 'Institutional Board of Directors and faculty directory of Phuwiang Bundit Technological College.';

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <Header />

      {/* ═══════════════ HERO BANNER ═══════════════ */}
      <section className="relative z-10 overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900/95 to-slate-950 text-white">
        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)',
            backgroundSize: '48px 48px'
          }}
        />

        <div className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 md:pt-12 pb-14 md:pb-16">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-white/50 text-xs sm:text-sm mb-6">
            <Link to="/" className="hover:text-white transition-colors">
              {lang === 'th' ? 'หน้าแรก' : 'Home'}
            </Link>
            <ChevronRight size={14} />
            <span className="text-[#8b0000] font-medium">{pageTitle}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl space-y-4">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#8b0000]/20 border border-[#8b0000]/40 text-[#8b0000] text-xs sm:text-sm font-semibold shadow-xs">
                <Shield size={16} />
                <span>{lang === 'th' ? 'คณะกรรมการวิทยาลัย' : 'College Committees'}</span>
              </div>

              {/* Title */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.15]">
                {lang === 'th' ? (
                  <>ทำเนียบ<span className="text-[#8b0000]">คณะกรรมการ</span>และคณาจารย์</>
                ) : (
                  <>Executive <span className="text-[#8b0000]">Committees</span> & Faculty</>
                )}
              </h1>

              {/* Subtitle */}
              <p className="text-sm sm:text-base md:text-lg text-white/70 max-w-2xl leading-relaxed">
                {pageSubtitle}
              </p>

              {/* Directory badge / empty notice */}
              <div className="inline-flex flex-wrap items-center gap-2.5 p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-xs text-white/90">
                <FileText size={16} className="text-[#8b0000] shrink-0" />
                <span className="font-medium">
                  {members.length === 0
                    ? (lang === 'th'
                        ? 'ยังไม่มีข้อมูลคณะกรรมการ/คณาจารย์ — อยู่ระหว่างรวบรวมข้อมูลจากวิทยาลัย'
                        : 'No personnel data yet — awaiting verified college records')
                    : filteredHasDemo
                      ? (lang === 'th'
                          ? 'รายชื่อที่ติดป้าย DEMO เป็นข้อมูลตัวอย่างเพื่อสาธิตการทำงานของระบบ — ไม่ใช่ข้อมูลบุคลากรจริงของวิทยาลัย'
                          : 'Records marked DEMO are for system demonstration only — not official college personnel records')
                      : selectedCategory === 'board'
                        ? (lang === 'th'
                            ? 'คณะกรรมการบริหารสถานศึกษาชุดปัจจุบัน ตามเอกสารข้อมูลพื้นฐาน หน้า 9'
                            : 'Current Institutional Board of Directors — Basic Information Document, page 9')
                        : (lang === 'th'
                            ? 'ทำเนียบคณะกรรมการและคณาจารย์ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต'
                            : 'Executive & Faculty Directory — Phuwiang Bundit Technological College')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom soft fade */}
        <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-background to-transparent" />
      </section>

      {/* ═══════════════ SEARCH & COMMITTEE CATEGORY SELECTOR ═══════════════ */}
      <section className="relative z-20 -mt-6 mb-8 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-card/75 backdrop-blur-[8px]  rounded-3xl border border-border/80 shadow-xl p-5 sm:p-6 space-y-5">
          {/* Search input */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={lang === 'th' ? 'ค้นหาชื่อกรรมการ, ตำแหน่ง, หน้าที่ความรับผิดชอบ, สาขาวิชา...' : 'Search by name, role, duties, or department...'}
              className="w-full pl-12 pr-12 py-3.5 bg-muted/50 border border-border rounded-2xl text-foreground placeholder:text-muted-foreground/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#F29F24]/30 focus:border-[#8b0000]/40 transition-all "
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
              >
                <X size={18} />
              </button>
            )}
          </div>

          {/* Committee Categories Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Layers size={14} className="text-[#8b0000] dark:text-[#FFD166]" />
                <span>{lang === 'th' ? 'เลือกหมวดหมู่คณะกรรมการ' : 'Select Committee Category'}</span>
              </span>
              <span className="text-[11px] font-normal lowercase text-muted-foreground/70">
                {lang === 'th' ? `${categories.length} หมวดหมู่ในระบบ` : `${categories.length} categories`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat.id;
                const count = members.filter(m => m.categoryId === cat.id && m.isActive !== false).length;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md scale-[1.02]'
                        : 'bg-white/60 dark:bg-white/[0.05] backdrop-blur-md text-slate-600 dark:text-slate-300 hover:bg-white/90 dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/10'
                    }`}
                  >
                    <span>{cat.orderNumber ? `${cat.orderNumber}. ` : ''}{cat.nameTh}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-mono ${
                      isActive 
                        ? 'bg-white/20 text-white dark:bg-black/10 dark:text-slate-900' 
                        : 'bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}

              {/* View All pill */}
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md scale-[1.02]'
                    : 'bg-white/60 dark:bg-white/[0.05] backdrop-blur-md text-slate-600 dark:text-slate-300 hover:bg-white/90 dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/10'
                }`}
              >
                <Users size={14} />
                <span>{lang === 'th' ? 'ทั้งหมด (All)' : 'All Members'}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-mono ${
                  selectedCategory === 'all'
                    ? 'bg-white/20 text-white dark:bg-black/10 dark:text-slate-900'
                    : 'bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}>
                  {members.filter(m => m.isActive !== false).length}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════ ACTIVE COMMITTEE DETAILS BANNER ═══════════════ */}
      {currentCategory && selectedCategory !== 'all' && (
        <section className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mb-8">
          <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 p-6 sm:p-8 shadow-sm ">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-slate-100/90 dark:bg-white/[0.08] text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-white/10 text-xs font-bold font-mono">
                    {currentCategory.orderNumber ? `หมวดที่ ${currentCategory.orderNumber}` : 'หมวดหมู่คณะกรรมการ'}
                  </span>
                  <span className="text-xs text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground">{currentCategory.officialRef}</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                  {currentCategory.nameTh}
                </h2>

                {currentCategory.description && (
                  <div className="p-4 rounded-2xl bg-white/40 dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/10 text-xs sm:text-sm text-foreground/90 leading-relaxed space-y-1">
                    <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 uppercase text-xs tracking-wider">
                      <CheckCircle2 size={15} className="text-slate-500 dark:text-slate-400" />
                      <span>ขอบเขตอำนาจหน้าที่และความรับผิดชอบ:</span>
                    </div>
                    <p className="text-muted-foreground pl-5 font-sans leading-relaxed">
                      {currentCategory.description}
                    </p>
                  </div>
                )}
              </div>

              {/* Category stats badge */}
              <div className="shrink-0 p-4 rounded-2xl bg-white/50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 shadow-xs text-center min-w-[140px]">
                <div className="text-xs text-muted-foreground font-medium">จำนวนกรรมการ</div>
                <div className="text-3xl font-black text-slate-900 dark:text-white font-mono mt-1">
                  {filteredMembers.length}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">ท่านในหมวดนี้</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════ COMMITTEE MEMBERS GRID ═══════════════ */}
      <section className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        {/* Demo data notice */}
        {!loading && filteredMembers.some(m => m.isDemo) && (
          <div className="mb-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
            <strong>{lang === 'th' ? 'ข้อมูลตัวอย่าง (DEMO):' : 'DEMO data:'}</strong>{' '}
            {lang === 'th'
              ? 'รายชื่อที่ติดป้าย DEMO ในหน้านี้ใช้เพื่อสาธิตการทำงานของระบบเท่านั้น ไม่ใช่ข้อมูลบุคลากรจริงของวิทยาลัย และไม่ถูกนำไปอ้างอิงในรายงานฉบับทางการ'
              : 'Records marked DEMO on this page are for system demonstration only, not official college personnel records.'}
          </div>
        )}

        {/* Results count header */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-xs sm:text-sm text-muted-foreground">
            {lang === 'th' ? (
              <>แสดงรายชื่อ <span className="font-bold text-foreground font-mono">{filteredMembers.length}</span> ท่าน</>
            ) : (
              <>Showing <span className="font-bold text-foreground font-mono">{filteredMembers.length}</span> members</>
            )}
          </p>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-card rounded-3xl border border-border p-6 space-y-4 animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-18 h-18 rounded-2xl bg-muted" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                </div>
                <div className="h-12 bg-muted/60 rounded-xl" />
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && filteredMembers.length === 0 && (
          <div className="text-center py-20 p-8 rounded-3xl bg-card border border-border space-y-4 ">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              <Search size={28} />
            </div>
            <h3 className="text-lg font-bold text-foreground">
              {members.length === 0
                ? (lang === 'th' ? 'ยังไม่มีข้อมูลบุคลากร' : 'No personnel data yet')
                : (lang === 'th' ? 'ไม่พบข้อมูลกรรมการตามเงื่อนไขที่เลือก' : 'No committee members found')}
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
              {members.length === 0
                ? (lang === 'th'
                    ? 'คณะกรรมการและคณาจารย์จะแสดงที่นี่เมื่อมีข้อมูลจริงจากวิทยาลัย'
                    : 'Committee members and faculty will appear here once the college provides real data.')
                : (lang === 'th'
                    ? 'ลองล้างคำค้นหาหรือเลือกหมวดหมู่คณะกรรมการอื่น'
                    : 'Try clearing your search term or selecting another committee category.')}
            </p>
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="px-4 py-2 rounded-xl bg-[#8b0000] text-slate-950 text-xs font-bold"
              >
                ล้างคำค้นหา
              </button>
            )}
          </div>
        )}

        {/* Committee Member Cards Grid */}
        {!loading && filteredMembers.length > 0 && (
          <div
            ref={gridReveal.ref}
            className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 transition-all duration-700 ${
              gridReveal.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            {filteredMembers.map((member) => (
              <CommitteeMemberCard key={member.id} member={member} lang={lang} />
            ))}
          </div>
        )}
      </section>

      <Footer />
      <BackToTop />
      <MessengerButton />
    </div>
  );
};

/* ─────────────────────────────────────────────
   Individual Committee Member Card
   ───────────────────────────────────────────── */
interface MemberCardProps {
  member: CommitteeMember;
  lang?: string;
}

const CommitteeMemberCard = ({ member }: MemberCardProps) => {
  const [imageError, setImageError] = useState(false);

  // Monogram initials
  const initials = member.name
    .replace(/(นางสาว|นาย|นาง|ดร\.|ผศ\.|รศ\.|อ\.)/g, '')
    .trim()
    .split(' ')
    .map(p => p[0] || '')
    .join('')
    .substring(0, 2) || 'ครู';

  return (
    <div
      className="group bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  rounded-3xl border border-slate-200/80 dark:border-white/10 p-5 sm:p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-slate-300 dark:hover:border-white/20 relative overflow-hidden"
    >
      <div>
        {/* Top Header: Order & Role Badge */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-muted-foreground">
            {member.orderNumber && (
              <span className="px-2 py-0.5 rounded-lg bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400">
                {member.orderNumber}
              </span>
            )}
            <span className="text-[11px] font-normal truncate max-w-[120px]">
              {member.categoryName}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {member.isDemo && (
              <span className="inline-flex items-center text-[10px] px-2 py-0.5 rounded-full border border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300 font-bold uppercase tracking-wide">
                DEMO
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full border border-slate-200/80 dark:border-white/10 bg-slate-100/90 dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 font-semibold shadow-2xs">
              <span>{member.committeeRole}</span>
            </span>
          </div>
        </div>

        {/* Member Profile Block */}
        <div className="flex items-start gap-4 mb-4">
          {/* Avatar Photo Frame */}
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-white/15 bg-slate-100 dark:bg-slate-800 flex items-center justify-center shadow-sm transition-transform duration-300 group-hover:scale-105">
              {member.avatarUrl && !imageError ? (
                <img
                  src={withBase(member.avatarUrl)}
                  alt={member.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="w-full h-full bg-slate-200/90 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 font-bold text-xl font-display">
                  {initials}
                </div>
              )}
            </div>
          </div>

          {/* Member Name & Official Position */}
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white leading-snug group-hover:text-[#8b0000] dark:text-[#FFD166] transition-colors">
              {member.name}
            </h3>

            {member.collegePosition && (
              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                {member.collegePosition}
              </p>
            )}

            {member.department && (
              <p className="text-xs text-muted-foreground truncate">
                {member.department}
              </p>
            )}
          </div>
        </div>

        {/* Specific Duties Box */}
        {member.duties && (
          <div className="p-3 rounded-2xl bg-slate-100/60 dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/10 text-xs text-muted-foreground leading-relaxed mb-4">
            <span className="font-bold text-foreground block mb-0.5 text-[11px] uppercase tracking-wider">
              หน้าที่ความรับผิดชอบ:
            </span>
            <p className="line-clamp-3">
              {member.duties}
            </p>
          </div>
        )}
      </div>

      {/* Card Footer: Contacts & Action */}
      <div className="pt-3 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-3 truncate">
          {member.phone && (
            <span className="flex items-center gap-1 shrink-0 font-mono">
              <Phone size={12} className="text-slate-400 dark:text-slate-500" />
              <span>{member.phone}</span>
            </span>
          )}
          {member.email && (
            <span className="flex items-center gap-1 truncate font-mono">
              <Mail size={12} className="text-slate-400 dark:text-slate-500 shrink-0" />
              <span className="truncate">{member.email}</span>
            </span>
          )}
        </div>

        <span className="text-[11px] text-muted-foreground/80 font-medium group-hover:text-[#8b0000] dark:text-[#FFD166] transition-colors shrink-0">
          วิทยาลัย P-BAC
        </span>
      </div>
    </div>
  );
};

export default FindTeachers;
