import React from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import MessengerButton from '@/components/MessengerButton';
import { useLanguage } from '@/hooks/useLanguage';
import { AlertTriangle, ArrowLeft, FileText, Map, ShieldCheck } from 'lucide-react';

export type LegalPageKey = 'privacy' | 'terms' | 'sitemap';

interface MetaRow {
  label: string;
  value: React.ReactNode;
}

interface LegalDraftLayoutProps {
  active: LegalPageKey;
  badge: string;
  title: string;
  titleEn: string;
  subtitle: string;
  meta?: MetaRow[];
  notice?: React.ReactNode;
  children: React.ReactNode;
}

const pageTabs: { key: LegalPageKey; to: string; labelTh: string; labelEn: string; icon: React.ReactNode }[] = [
  { key: 'privacy', to: '/privacy-policy', labelTh: 'นโยบายความเป็นส่วนตัว (PDPA)', labelEn: 'Privacy Policy (PDPA)', icon: <ShieldCheck size={15} /> },
  { key: 'terms', to: '/terms-of-use', labelTh: 'ข้อกำหนดการใช้งาน', labelEn: 'Terms of Use', icon: <FileText size={15} /> },
  { key: 'sitemap', to: '/sitemap', labelTh: 'แผนที่เว็บไซต์', labelEn: 'Sitemap', icon: <Map size={15} /> },
];

const LegalDraftLayout: React.FC<LegalDraftLayoutProps> = ({
  active,
  badge,
  title,
  titleEn,
  subtitle,
  meta,
  notice,
  children,
}) => {
  const { lang } = useLanguage();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
      <Header />

      <main className="flex-grow pb-16 relative z-10">
        <div className="relative overflow-hidden bg-gradient-to-b from-[#F29F24]/10 via-transparent to-transparent dark:from-[#F29F24]/10 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 md:pt-10 pb-9 md:pb-12 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166] text-xs sm:text-sm font-bold mb-4 border border-[#8b0000]/30">
              <ShieldCheck size={16} />
              <span>{badge}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight font-display mb-2">
              {lang === 'th' ? title : titleEn}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#8b0000] dark:text-[#FFD166] mb-3">
              {lang === 'th' ? titleEn : title}
            </p>
            <p className="max-w-3xl mx-auto text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              {subtitle}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
              {pageTabs.map((tab) => {
                const isActive = tab.key === active;
                return (
                  <Link
                    key={tab.key}
                    to={tab.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      isActive
                        ? 'bg-[#8b0000] text-white border-[#8b0000] shadow-sm'
                        : 'bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-[#8b0000]/60 hover:text-[#8b0000] dark:hover:text-[#FFD166]'
                    }`}
                  >
                    {tab.icon}
                    <span>{lang === 'th' ? tab.labelTh : tab.labelEn}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-7 sm:pt-9">
          {notice && (
            <div className="mb-6 rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 p-4 sm:p-5 text-left text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-relaxed flex items-start gap-3">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-1.5">{notice}</div>
            </div>
          )}

          {meta && meta.length > 0 && (
            <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {meta.map((row, index) => (
                <div
                  key={index}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 shadow-xs"
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                    {row.label}
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed break-words">
                    {row.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-7 md:p-10 text-left">
            {children}
          </article>

          <div className="mt-6 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <Link to="/" className="inline-flex items-center gap-1.5 hover:text-[#8b0000] dark:hover:text-[#FFD166] transition-colors font-semibold">
              <ArrowLeft size={14} />
              <span>{lang === 'th' ? 'กลับสู่หน้าแรก' : 'Back to Home'}</span>
            </Link>
            <span>{lang === 'th' ? 'อัปเดตล่าสุด: 23 ธันวาคม 2569' : 'Last updated: 23 December 2026'}</span>
          </div>
        </div>
      </main>

      <Footer />
      <BackToTop />
      <MessengerButton />
    </div>
  );
};

interface LegalSectionProps {
  number: string;
  title: string;
  children: React.ReactNode;
}

export const LegalSection: React.FC<LegalSectionProps> = ({ number, title, children }) => (
  <section className="scroll-mt-24 space-y-3">
    <div className="flex items-start gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-2">
      <span className="shrink-0 inline-flex items-center justify-center min-w-7 h-7 px-2 rounded-lg bg-[#F29F24]/15 text-[#8b0000] dark:text-[#FFD166] text-xs font-black border border-[#8b0000]/20">
        {number}
      </span>
      <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug pt-0.5">
        {title}
      </h2>
    </div>
    <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
      {children}
    </div>
  </section>
);

export const LegalSubHeading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white pt-1">
    {children}
  </h3>
);

export const LegalParagraph: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="leading-7">{children}</p>
);

export const LegalList: React.FC<{ items: React.ReactNode[] }> = ({ items }) => (
  <ul className="list-disc pl-5 space-y-1.5 marker:text-[#8b0000] dark:marker:text-[#FFD166]">
    {items.map((item, index) => (
      <li key={index} className="leading-7">
        {item}
      </li>
    ))}
  </ul>
);

export const PendingFlag: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="inline-block rounded-md bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700 px-1.5 py-0.5 text-[11px] sm:text-xs font-semibold text-amber-900 dark:text-amber-200">
    {children}
  </span>
);

export const LegalChecklist: React.FC<{ items: React.ReactNode[] }> = ({ items }) => (
  <ul className="space-y-2">
    {items.map((item, index) => (
      <li key={index} className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-3.5 py-2.5 leading-6">
        <span aria-hidden="true" className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-amber-500/70 bg-white dark:bg-slate-900" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

export default LegalDraftLayout;
