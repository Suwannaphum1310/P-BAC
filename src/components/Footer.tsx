import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import logo from '@/assets/logo.png';
import { withBase } from '@/utils/basePath';
import { ChevronUp } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

const Footer = () => {
  const { lang } = useLanguage();
  const currentYear = new Date().getFullYear();
  const [timeStrDesktop, setTimeStrDesktop] = useState('');
  const [timeStrMobile, setTimeStrMobile] = useState('');

  // Live clock with timezone +07
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const locale = lang === 'th' ? 'th-TH' : 'en-US';
      
      // Desktop Full Format
      const optionsDateFull: Intl.DateTimeFormatOptions = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      };
      const dateStrFull = now.toLocaleDateString(locale, optionsDateFull);
      const timeVal = now.toLocaleTimeString(locale, { hour12: true });
      setTimeStrDesktop(`${dateStrFull} | ${timeVal} +07`);

      // Mobile Compact Format (ไม่ล้นจอ)
      const optionsDateCompact: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      };
      const dateStrCompact = now.toLocaleDateString(locale, optionsDateCompact);
      const timeValCompact = now.toLocaleTimeString(locale, { hour12: false });
      setTimeStrMobile(`${dateStrCompact} | ${timeValCompact} น.`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [lang]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const quickLinks = lang === 'th' ? [
    { to: '/', label: 'หน้าแรก' },
    { to: '/about', label: 'เกี่ยวกับวิทยาลัย' },
    { to: '/courses', label: 'หลักสูตร' },
    { to: '/news', label: 'ข่าวสาร' },
    { to: '/calendar', label: 'ปฏิทินการศึกษา' },
    { to: '/downloads', label: 'ดาวน์โหลดเอกสาร' },
  ] : [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About College' },
    { to: '/courses', label: 'Courses' },
    { to: '/news', label: 'News' },
    { to: '/calendar', label: 'Academic Calendar' },
    { to: '/downloads', label: 'Downloads' },
  ];

  const socialLinks = [
    { href: 'https://www.facebook.com/profile.php?id=61552255512101', icon: 'fa-brands fa-facebook-f', label: 'Facebook' },
    { href: 'https://www.youtube.com/@pbacphuwiang', icon: 'fa-brands fa-youtube', label: 'YouTube' },
  ];

  return (
    <footer className="relative z-10 w-full text-white/90 font-sans text-left">

      {/* Back to top floating indicator line separator */}
      <div className="absolute left-1/2 -translate-x-1/2 -top-5 z-20">
        <button
          onClick={scrollToTop}
          className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-white hover:bg-slate-700 hover:-translate-y-1 transition-all duration-300 shadow-lg shadow-black/20"
          aria-label="Back to top"
        >
          <ChevronUp size={18} />
        </button>
      </div>

      {/* 1. MAIN FOOTER (สีแดงเข้ม) */}
      <div className="bg-[#7a0c10] pt-14 pb-12 border-b border-[#961217]">
        <div className="w-full max-w-[1512px] mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-14">

            {/* Column 1: P-BAC Logo & Info */}
            <div className="flex flex-col gap-4">
              <Link to="/" className="flex items-center gap-3.5 group">
                <div className="bg-white/10 p-2 rounded-xl backdrop-blur-sm border border-white/10 transition-transform duration-300 group-hover:scale-105">
                  <img
                    src={logo}
                    alt="P-BAC Logo"
                    className="h-12 w-auto"
                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = withBase('/logo.png'); }}
                  />
                </div>
                <div>
                  <h3 className="font-extrabold text-2xl tracking-wider leading-none text-white">P-BAC</h3>
                  <span className="text-xs text-white/60 font-semibold block mt-1.5 leading-snug">
                    {lang === 'th' ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต' : 'Phuwiang Bundit Technological College'}
                  </span>
                </div>
              </Link>

              <div className="flex flex-col gap-3 text-sm text-white/80 font-medium leading-relaxed mt-2.5">
                <div className="flex items-start gap-2.5">
                  <i className="fa-solid fa-location-dot mt-1 text-white/60 w-4 text-center text-xs" />
                  <p>
                    {lang === 'th' ? (
                      <>
                        ที่อยู่: บ้านหนองหญ้าปล้อง<br />
                        อำเภอ ภูเวียง จังหวัดขอนแก่น 40150
                      </>
                    ) : (
                      <>
                        Address: Nong Ya Plong,<br />
                        Phu Wiang, Khon Kaen, 40150
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-solid fa-phone text-white/60 w-4 text-center text-xs" />
                  <p>
                    {lang === 'th' ? 'โทร' : 'Tel'}:{' '}
                    <a href="tel:0895526658" className="hover:underline hover:text-white transition-colors">
                      089-552-6658
                    </a>
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <i className="fa-solid fa-envelope text-white/60 w-4 text-center text-xs" />
                  <p>
                    {lang === 'th' ? 'อีเมล' : 'Email'}:{' '}
                    <a href="mailto:pbac.college@gmail.com" className="hover:underline hover:text-white transition-colors">
                      pbac.college@gmail.com
                    </a>
                  </p>
                </div>
              </div>
            </div>

            {/* Column 2: ลิงก์ด่วน */}
            <div className="flex flex-col gap-4">
              <h4 className="font-extrabold text-base border-b border-white/10 pb-2 text-white">
                {lang === 'th' ? 'ลิงก์ด่วน' : 'Quick Links'}
              </h4>
              <ul className="grid grid-cols-1 gap-3 text-sm font-semibold">
                {quickLinks.map((link, i) => (
                  <li key={i}>
                    {link.to.includes('#') ? (
                      <a href={withBase(link.to)} className="text-white/80 hover:text-white transition-colors duration-300 flex items-center gap-1.5 hover:translate-x-1 transition-transform">
                        <span>•</span> {link.label}
                      </a>
                    ) : (
                      <Link to={link.to} className="text-white/80 hover:text-white transition-colors duration-300 flex items-center gap-1.5 hover:translate-x-1 transition-transform">
                        <span>•</span> {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: ไอคอนโซเชียลมีเดีย */}
            <div className="flex flex-col gap-4">
              <h4 className="font-extrabold text-base border-b border-white/10 pb-2 text-white font-display">
                {lang === 'th' ? 'โซเชียลมีเดีย' : 'Social Media'}
              </h4>
              <div className="flex flex-wrap gap-2.5 mt-2">
                {socialLinks.map((social, i) => (
                  <a
                    key={i}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white text-white hover:text-[#7a0c10] border border-white/15 transition-all duration-300 shadow-sm group hover:scale-103"
                    title={social.label}
                    aria-label={social.label}
                  >
                    <div className="w-5 h-5 flex items-center justify-center text-sm">
                      <i className={social.icon} />
                    </div>
                    <span className="text-xs font-bold text-white/90 group-hover:text-[#7a0c10] transition-colors">
                      {social.label}
                    </span>
                  </a>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* 2. BOTTOM BAR (สีเทาเข้มจัด) */}
      <div className="bg-[#111827] py-6 pb-24 lg:pb-6 text-slate-400 text-sm">
        <div className="w-full max-w-[1512px] mx-auto px-4 md:px-6 flex flex-col lg:flex-row items-center justify-between gap-4 font-semibold">
          {/* Left: Copyright */}
          <div className="text-center lg:text-left flex flex-col gap-1.5">
            <p className="text-slate-350">
              &copy; Copyright {currentYear} Phuwiang Bundit Technological College. {lang === 'th' ? 'สงวนลิขสิทธิ์.' : 'All rights reserved.'}
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mt-1 text-xs text-slate-500">
              <Link to="/privacy-policy" className="hover:text-white transition-colors">
                {lang === 'th' ? 'นโยบายความเป็นส่วนตัว (PDPA)' : 'Privacy Policy (PDPA)'}
              </Link>
              <span>|</span>
              <Link to="/terms-of-use" className="hover:text-white transition-colors">
                {lang === 'th' ? 'ข้อกำหนดการใช้งาน' : 'Terms of Use'}
              </Link>
              <span>|</span>
              <Link to="/sitemap" className="hover:text-white transition-colors">
                {lang === 'th' ? 'แผนที่เว็บไซต์' : 'Sitemap'}
              </Link>
            </div>
          </div>

          {/* Right: Dynamic Timezone Clock (Responsive & No Overflow) */}
          <div className="w-full sm:w-auto max-w-full justify-center bg-slate-900/80 border border-slate-800 rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs text-slate-400 font-mono flex items-center gap-2 shadow-inner overflow-hidden">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="hidden sm:inline truncate tracking-wider">{timeStrDesktop || (lang === 'th' ? 'กำลังโหลดนาฬิกา...' : 'Loading clock...')}</span>
            <span className="sm:hidden truncate font-medium">{timeStrMobile || (lang === 'th' ? 'กำลังโหลด...' : 'Loading...')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
