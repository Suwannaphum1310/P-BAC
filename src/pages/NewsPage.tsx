import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import PortalPageBar from '@/components/PortalPageBar';
import Footer from '@/components/Footer';
import NewsCard from '@/components/NewsCard';
import { fetchPublishedNews } from '@/services/publicNewsService';
import { Loader2, ArrowLeft, Search, Facebook, ExternalLink, Newspaper, Radio, Film, Tag, CalendarDays, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { useSEO } from '@/hooks/useSEO';
import { useVideoAutoplay } from '@/hooks/useVideoAutoplay';
import { parseNewsCategory, MainCategoryType } from '@/utils/categoryUtils';
import {
  IconCategoryAnnouncement,
  IconCategoryActivity,
  IconCategoryGeneral,
  IconCategoryAll,
} from '@/components/icons/PbacIcons';

const FB_PAGE_URL = 'https://www.facebook.com/profile.php?id=61552255512101';
const FB_EMBED_URL = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(FB_PAGE_URL)}&tabs=timeline&width=500&height=400&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true`;
// Limit rendered cards per page so unpublished pages/galleries are never fetched or rendered.
const NEWS_PAGE_SIZE = 9;

const getPaginationItems = (totalPages: number, currentPage: number): Array<number | 'ellipsis'> => {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    const pages = new Set<number>([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
    const sorted = Array.from(pages)
        .filter((page) => page >= 1 && page <= totalPages)
        .sort((a, b) => a - b);
    const items: Array<number | 'ellipsis'> = [];
    sorted.forEach((page, index) => {
        if (index > 0 && page - sorted[index - 1] > 1) items.push('ellipsis');
        items.push(page);
    });
    return items;
};

const NewsPage = () => {
    useSEO({
        title: 'ข่าวสารและกิจกรรม | P-BAC',
        description: 'ติดตามข่าวสารประชาสัมพันธ์ กิจกรรม และความเคลื่อนไหวล่าสุดของวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต ทั้งจากเว็บไซต์และ Facebook Page',
    });

    const [news, setNews] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCategory, setActiveCategory] = useState<'all' | 'pr' | 'activities' | 'general'>('all');
    const [activeSubCategory, setActiveSubCategory] = useState<string>('all');
    const [activeTab, setActiveTab] = useState<'cards' | 'facebook_live'>('cards');
    const [showTimeline, setShowTimeline] = useState(false);
    const facebookNews = news.filter(item => item.source === 'facebook' || item.facebook_post_url || item.facebook_embed);
    const [currentPage, setCurrentPage] = useState(1);
    const { autoPlay, toggleAutoPlay } = useVideoAutoplay();

    useEffect(() => {
        const fetchNews = async () => {
            setLoadError(false);
            try {
                const { data, error } = await fetchPublishedNews();

                if (error) throw error;

                if (data) {
                    setNews(data.map(n => {
                        const isFb = n.source === 'facebook' || n.category === 'Facebook' || n.content?.includes('facebook.com');
                        return {
                            id: n.id,
                            image: n.image_url || '',
                            date: new Date(n.created_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }),
                            title: n.title || '',
                            excerpt: n.content || '',
                            category: n.category || (isFb ? 'Facebook' : 'ข่าวประชาสัมพันธ์'),
                            facebook_embed: n.facebook_embed,
                            source: isFb ? 'facebook' : (n.source || 'manual'),
                            facebook_post_url: n.facebook_post_url || (isFb ? FB_PAGE_URL : undefined),
                        };
                    }));
                }
            } catch (error) {
                console.error('Error fetching news:', error);
                setLoadError(true);
            } finally {
                setLoading(false);
            }
        };
        fetchNews();
    }, [reloadKey]);

    // Parse categories for all news items
    const newsWithCategory = useMemo(() => {
        return news.map(item => ({
            ...item,
            parsedCat: parseNewsCategory(item.category, item.title, item.excerpt)
        }));
    }, [news]);

    const categoryKeyToMain: Record<Exclude<typeof activeCategory, 'all'>, MainCategoryType> = {
        pr: 'ข่าวประชาสัมพันธ์',
        activities: 'ข่าวกิจกรรมวิทยาลัย',
        general: 'ข่าวสารทั่วไป',
    };

    const prCount = newsWithCategory.filter(n => n.parsedCat.mainCategory === 'ข่าวประชาสัมพันธ์').length;
    const activitiesCount = newsWithCategory.filter(n => n.parsedCat.mainCategory === 'ข่าวกิจกรรมวิทยาลัย').length;
    const generalCount = newsWithCategory.filter(n => n.parsedCat.mainCategory === 'ข่าวสารทั่วไป').length;

    // Detect unique subcategories dynamically for currently selected main category
    const availableSubCategories = useMemo(() => {
        const targetNews = activeCategory === 'all'
            ? newsWithCategory
            : newsWithCategory.filter(n => n.parsedCat.mainCategory === categoryKeyToMain[activeCategory]);
        
        const set = new Set<string>();
        targetNews.forEach(n => {
            if (n.parsedCat.subCategory) {
                set.add(n.parsedCat.subCategory);
            }
        });
        return Array.from(set);
    }, [newsWithCategory, activeCategory]);

    // Filter news by search, main category, and subcategory
    const filteredNews = newsWithCategory.filter(item => {
        const matchesSearch = 
            searchTerm.trim() === '' ||
            item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.excerpt.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (item.parsedCat.subCategory && item.parsedCat.subCategory.toLowerCase().includes(searchTerm.toLowerCase()));

        if (!matchesSearch) return false;

        if (activeCategory !== 'all') {
            if (item.parsedCat.mainCategory !== categoryKeyToMain[activeCategory]) return false;
        }

        if (activeSubCategory !== 'all' && item.parsedCat.subCategory !== activeSubCategory) return false;
        return true;
    });

    // Pinned news automatically comes first
    const sortedNews = [...filteredNews].sort((a, b) => {
        const aPinned = a.parsedCat.isPinned;
        const bPinned = b.parsedCat.isPinned;
        if (aPinned && !bPinned) return -1;
        if (!aPinned && bPinned) return 1;
        return 0;
    });

    // Reset to the first page whenever the search/filter changes.
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, activeCategory, activeSubCategory]);

    const totalPages = Math.max(1, Math.ceil(sortedNews.length / NEWS_PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedNews = sortedNews.slice(
        (safePage - 1) * NEWS_PAGE_SIZE,
        safePage * NEWS_PAGE_SIZE
    );
    const firstVisibleIndex = sortedNews.length === 0 ? 0 : (safePage - 1) * NEWS_PAGE_SIZE + 1;
    const lastVisibleIndex = Math.min(safePage * NEWS_PAGE_SIZE, sortedNews.length);
    const paginationItems = getPaginationItems(totalPages, safePage);

    const goToPage = (page: number) => {
        const targetPage = Math.min(Math.max(1, page), totalPages);
        if (targetPage === safePage) return;
        setCurrentPage(targetPage);
        if (typeof document !== 'undefined') {
            document.getElementById('news-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
            <PortalPageBar />
            <main className="flex-grow min-w-0 max-md:pb-12 max-md:[overflow-wrap:anywhere] pt-0 pb-28 relative z-10">
                <div className="px-4 pt-3 md:hidden">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#8b0000] dark:text-[#FFD166]">
                    <Newspaper size={18} /> P-BAC
                  </div>
                  <h1 className="mt-1 text-2xl font-extrabold leading-snug">ข่าวสารและกิจกรรม</h1>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
                    <Link to="/activities-calendar" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#8b0000] dark:text-[#FFD166]">
                      <CalendarDays size={16} /> ปฏิทินกิจกรรม
                    </Link>
                    <button type="button" aria-pressed={autoPlay} onClick={toggleAutoPlay}
                      className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                      <Film size={15} /> เล่นอัตโนมัติ
                      <span className={`rounded-lg px-2 py-1 ${autoPlay ? 'bg-emerald-700 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}>{autoPlay ? 'เปิด' : 'ปิด'}</span>
                    </button>
                  </div>
                </div>
                <section className="hidden md:block relative overflow-hidden -mt-[72px] lg:-mt-[132px] bg-gradient-to-b from-[#F29F24]/10 via-transparent to-transparent dark:from-[#F29F24]/10 border-b border-slate-200 dark:border-slate-800 pt-[96px] sm:pt-[104px] lg:pt-[172px] pb-8 sm:pb-12 md:pb-16">
                    <div className="container relative z-10 text-center max-w-4xl mx-auto px-4">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166] text-[11px] sm:text-sm font-bold mb-3 sm:mb-4 border border-[#8b0000]/30">
                            <Facebook size={13} className="fill-current text-[#1877F2] dark:text-blue-400 shrink-0" />
                            <span className="truncate">อัปเดตตรงจาก Facebook & ระบบวิทยาลัย</span>
                        </div>
                        <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight font-display mb-2.5 sm:mb-4">
                            ข่าวสารและกิจกรรม P-BAC
                        </h1>
                        <p className="max-w-2xl mx-auto text-xs sm:text-base md:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                            ติดตามข่าวสารประชาสัมพันธ์ ประกาศรับสมัครนักศึกษา และกิจกรรมสำคัญทั้งหมดของวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต
                        </p>

                        {/* Direct Facebook Link CTA */}
                        <div className="mt-4 sm:mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                            <a
                                href={FB_PAGE_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#1664cf] hover:bg-[#1254ae] text-white px-4 py-2 sm:px-5 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold shadow-md transition-all duration-300 hover:scale-105 active:scale-95"
                            >
                                <Facebook size={14} className="fill-current shrink-0" />
                                <span>เยี่ยมชม Facebook ทางการ (2,100+ ผู้ติดตาม)</span>
                                <ExternalLink size={12} className="shrink-0" />
                            </a>
                        </div>
                    </div>
                </section>

                {/* Back Button & Tabs Switcher */}
                <div className="container px-4 pt-2 pb-4 md:py-6">
                    <div className="flex items-center justify-between gap-4 md:border-b border-slate-200 dark:border-slate-800 md:pb-5">
                        <div className="hidden md:flex items-center justify-between">
                            <Link
                                to="/"
                                className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 hover:text-[#8b0000] dark:hover:text-[#FFD166] transition-colors font-medium"
                            >
                                <ArrowLeft size={15} />
                                <span>กลับหน้าหลัก</span>
                            </Link>
                        </div>

                        {/* View Switcher Tabs & Autoplay Toggle */}
                        <div className="flex items-center gap-3 w-full md:w-auto">
                            {/* Autoplay Video Toggle (Desktop only) */}
                            <button
                                type="button"
                                onClick={toggleAutoPlay}
                                className={`hidden md:inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all border cursor-pointer ${
                                    autoPlay
                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 shadow-xs'
                                        : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-slate-950 hover:bg-white/90'
                                }`}
                                title={autoPlay ? 'เล่นวิดีโออัตโนมัติ: เปิดอยู่ (คลิกเพื่อปิด)' : 'เล่นวิดีโออัตโนมัติ: ปิดอยู่ (คลิกเพื่อเปิด)'}
                            >
                                <Film size={15} className={autoPlay ? 'text-emerald-500 animate-pulse' : 'text-slate-400'} />
                                <span>เล่นวิดีโออัตโนมัติ:</span>
                                <span className={`px-2 py-0.5 rounded text-[10px] sm:text-[11px] font-black tracking-wide ${
                                    autoPlay ? 'bg-emerald-700 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                }`}>
                                    {autoPlay ? 'เปิด' : 'ปิด'}
                                </span>
                            </button>

                            {/* View Switcher Tabs (2-Column Segmented Grid on Mobile, Flex on Desktop) */}
                            <div className="grid grid-cols-2 md:flex p-1 bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl  rounded-xl border border-slate-200 dark:border-white/10 shadow-2xs w-full md:w-auto">
                                <button
                                    aria-pressed={activeTab === 'cards'}
                                    onClick={() => setActiveTab('cards')}
                                    className={`inline-flex items-center justify-center gap-1.5 min-h-11 md:min-h-0 px-1 md:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                                        activeTab === 'cards' 
                                            ? 'bg-[#8b0000] text-white shadow-xs'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <Newspaper size={14} className="shrink-0" />
                                    <span className="md:hidden">ข่าววิทยาลัย</span>
                                    <span className="hidden md:inline">โพสต์ในระบบ ({news.length})</span>
                                </button>
                                <button
                                    aria-pressed={activeTab === 'facebook_live'}
                                    onClick={() => setActiveTab('facebook_live')}
                                    className={`inline-flex items-center justify-center gap-1.5 min-h-11 md:min-h-0 px-1 md:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                                        activeTab === 'facebook_live' 
                                            ? 'bg-[#1664cf] text-white shadow-xs'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <Radio size={14} className="shrink-0" />
                                    <span className="md:hidden">Facebook</span>
                                    <span className="hidden md:inline">ข่าว Facebook</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* TAB 1: News Cards Grid */}
                {activeTab === 'cards' && (
                    <section className="container px-4">
                        {/* Search & Category Filter Bar */}
                        <div className={`space-y-3 md:space-y-4 mb-4 md:mb-8 ${loadError || loading ? 'hidden md:block' : ''}`}>
                            <div className="flex flex-col-reverse md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4">
                                {/* All four categories fit without horizontal scrolling on phones. */}
                                <div className="grid grid-cols-2 gap-2 md:flex md:items-center md:overflow-x-auto md:min-w-0 no-scrollbar md:py-1 scroll-smooth snap-x">
                                    <button
                                        type="button"
                                        aria-pressed={activeCategory === 'all'}
                                        onClick={() => { setActiveCategory('all'); setActiveSubCategory('all'); }}
                                        className={`min-w-0 min-h-11 px-2 py-2 md:min-h-0 md:min-w-max md:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 snap-start cursor-pointer md:whitespace-nowrap ${
                                            activeCategory === 'all'
                                                ? 'bg-[#8b0000] text-white shadow-md'
                                                : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:border-slate-950 dark:hover:border-white/30 shadow-2xs hover:bg-white/90'
                                        }`}
                                    >
                                        <IconCategoryAll size={14} className="shrink-0 max-[360px]:hidden" />
                                        <span className="md:hidden">ทั้งหมด</span>
                                        <span className="hidden md:inline">ทั้งหมด</span>
                                        <span className={`max-md:ml-auto px-1.5 py-0.2 rounded-full text-[10px] sm:text-[11px] font-black ${
                                            activeCategory === 'all' ? 'bg-white/20 text-white' : 'bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166]'
                                        }`}>
                                            {news.length}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        aria-pressed={activeCategory === 'pr'}
                                        onClick={() => { setActiveCategory('pr'); setActiveSubCategory('all'); }}
                                        className={`min-w-0 min-h-11 px-2 py-2 md:min-h-0 md:min-w-max md:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 snap-start cursor-pointer md:whitespace-nowrap ${
                                            activeCategory === 'pr'
                                                ? 'bg-[#8b0000] text-white shadow-md'
                                                : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:border-slate-950 dark:hover:border-white/30 shadow-2xs hover:bg-white/90'
                                        }`}
                                    >
                                        <IconCategoryAnnouncement size={14} className="shrink-0 max-[360px]:hidden" />
                                        <span className="md:hidden">ประชาสัมพันธ์</span>
                                        <span className="hidden md:inline">ข่าวประชาสัมพันธ์</span>
                                        <span className={`max-md:ml-auto px-1.5 py-0.2 rounded-full text-[10px] sm:text-[11px] font-black ${
                                            activeCategory === 'pr' ? 'bg-white/20 text-white' : 'bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166]'
                                        }`}>
                                            {prCount}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        aria-pressed={activeCategory === 'activities'}
                                        onClick={() => { setActiveCategory('activities'); setActiveSubCategory('all'); }}
                                        className={`min-w-0 min-h-11 px-2 py-2 md:min-h-0 md:min-w-max md:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 snap-start cursor-pointer md:whitespace-nowrap ${
                                            activeCategory === 'activities'
                                                ? 'bg-indigo-700 text-white shadow-md'
                                                : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:border-slate-950 dark:hover:border-white/30 shadow-2xs hover:bg-white/90'
                                        }`}
                                    >
                                        <IconCategoryActivity size={14} className="shrink-0 max-[360px]:hidden" />
                                        <span className="md:hidden">กิจกรรม</span>
                                        <span className="hidden md:inline">ข่าวกิจกรรมวิทยาลัย</span>
                                        <span className={`max-md:ml-auto px-1.5 py-0.2 rounded-full text-[10px] sm:text-[11px] font-black ${
                                            activeCategory === 'activities' ? 'bg-white/20 text-white' : 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300'
                                        }`}>
                                            {activitiesCount}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        aria-pressed={activeCategory === 'general'}
                                        onClick={() => { setActiveCategory('general'); setActiveSubCategory('all'); }}
                                        className={`min-w-0 min-h-11 px-2 py-2 md:min-h-0 md:min-w-max md:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 snap-start cursor-pointer md:whitespace-nowrap ${
                                            activeCategory === 'general'
                                                ? 'bg-emerald-700 text-white shadow-md'
                                                : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:border-slate-950 dark:hover:border-white/30 shadow-2xs hover:bg-white/90'
                                        }`}
                                    >
                                        <IconCategoryGeneral size={14} className="shrink-0 max-[360px]:hidden" />
                                        <span className="md:hidden">ทั่วไป</span>
                                        <span className="hidden md:inline">ข่าวสารทั่วไป</span>
                                        <span className={`max-md:ml-auto px-1.5 py-0.2 rounded-full text-[10px] sm:text-[11px] font-black ${
                                            activeCategory === 'general' ? 'bg-white/20 text-white' : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300'
                                        }`}>
                                            {generalCount}
                                        </span>
                                    </button>

                                    <Link
                                        to="/activities-calendar"
                                        className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all hidden md:flex items-center gap-1.5 shrink-0 snap-start cursor-pointer whitespace-nowrap bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 hover:bg-amber-100 shadow-2xs group/cal"
                                    >
                                        <CalendarDays size={14} className="text-primary shrink-0" />
                                        <span>ปฏิทินกิจกรรม</span>
                                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-amber-500 text-slate-950 uppercase">
                                            NEW
                                        </span>
                                    </Link>
                                </div>

                                {/* Search Box */}
                                <div className="relative w-full md:w-64 shrink-0">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                                    <input
                                        type="search"
                                        aria-label="ค้นหาข่าวสาร"
                                        placeholder="ค้นหาหัวข้อหรือเนื้อหาข่าว..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full max-md:min-h-12 pl-9 pr-4 py-2 bg-white/75 dark:bg-slate-900/75 backdrop-blur-lg border border-slate-200 dark:border-white/10 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-400 focus:outline-none focus:border-slate-950 dark:focus:border-white/40 focus:ring-2 focus:ring-slate-900/10 shadow-2xs transition-all "
                                    />
                                </div>
                            </div>

                            {/* Subcategory Pills Bar (Horizontal Scrollable on Mobile) */}
                            {availableSubCategories.length > 0 && (
                              <>
                                <select aria-label="หมวดหมู่ย่อย" value={activeSubCategory} onChange={(event) => setActiveSubCategory(event.target.value)}
                                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-slate-900 md:hidden">
                                  <option value="all">ทุกหมวดหมู่ย่อย</option>
                                  {availableSubCategories.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                                </select>
                                <div className="hidden md:flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1.5 scroll-smooth snap-x border-t border-slate-200/60 dark:border-white/10">
                                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-0.5 flex items-center gap-1 shrink-0">
                                        <Tag size={12} className="text-[#8b0000] dark:text-[#FFD166]" />
                                        <span className="hidden sm:inline">หมวดหมู่ย่อย:</span>
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() => setActiveSubCategory('all')}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 snap-start whitespace-nowrap ${
                                            activeSubCategory === 'all'
                                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                                                : 'bg-white/60 dark:bg-slate-900/40 backdrop-blur-md text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-slate-950'
                                        }`}
                                    >
                                        ทั้งหมด
                                    </button>

                                    {availableSubCategories.map((sub) => {
                                        const countInSub = newsWithCategory.filter(n => {
                                            const matchMain = activeCategory === 'all' || 
                                                n.parsedCat.mainCategory === categoryKeyToMain[activeCategory];
                                            return matchMain && n.parsedCat.subCategory === sub;
                                        }).length;

                                        return (
                                            <button
                                                key={sub}
                                                type="button"
                                                onClick={() => setActiveSubCategory(sub)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 snap-start whitespace-nowrap ${
                                                    activeSubCategory === sub
                                                        ? 'bg-[#8b0000] text-white shadow-xs'
                                                        : 'bg-white/60 dark:bg-slate-900/40 backdrop-blur-md text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-slate-950 hover:bg-white/90'
                                                }`}
                                            >
                                                <span>{sub}</span>
                                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                                                    activeSubCategory === sub ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                                }`}>
                                                    {countInSub}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                              </>
                            )}
                        </div>

                        {/* Loading State */}
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-24 gap-3">
                                <Loader2 className="w-8 h-8 animate-spin text-[#8b0000] dark:text-[#FFD166]" />
                                <p className="text-xs text-muted-foreground">กำลังโหลดข่าวสาร...</p>
                            </div>
                        ) : loadError ? (
                            <div className="text-center max-md:px-4 max-md:py-6 md:py-20 bg-card rounded-2xl border border-dashed border-amber-400/70 p-8">
                                <div className="size-12 md:size-16 bg-amber-100 dark:bg-amber-950/50 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <AlertTriangle className="text-amber-600 dark:text-amber-400" size={28} />
                                </div>
                                <h3 className="text-base md:text-lg font-bold text-foreground mb-1">ไม่สามารถโหลดข่าวสารได้ในขณะนี้</h3>
                                <p className="text-sm sm:text-sm text-muted-foreground mb-4">
                                    ระบบข่าวสารอยู่ระหว่างปิดปรับปรุงชั่วคราว กรุณาลองใหม่อีกครั้งภายหลัง
                                </p>
                                <button
                                    type="button"
                                    onClick={() => { setLoading(true); setReloadKey((key) => key + 1); }}
                                    className="text-sm max-md:min-h-11 max-md:rounded-xl max-md:bg-[#8b0000] max-md:px-5 max-md:text-white md:text-xs md:text-[#8b0000] md:dark:text-[#FFD166] font-bold hover:underline cursor-pointer"
                                >
                                    ลองโหลดอีกครั้ง
                                </button>
                              <a href={FB_PAGE_URL} target="_blank" rel="noopener noreferrer"
                                className="mx-auto mt-2 flex min-h-11 w-fit items-center justify-center gap-1.5 text-sm font-bold text-blue-700 dark:text-blue-300 md:hidden">
                                เปิดเพจ Facebook <ExternalLink size={15} />
                              </a>
                            </div>
                        ) : filteredNews.length === 0 ? (
                            <div className="text-center max-md:px-4 max-md:py-6 md:py-20 bg-card rounded-2xl border border-dashed border-border p-8 ">
                                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Newspaper className="text-muted-foreground" size={28} />
                                </div>
                                <h3 className="text-lg font-bold text-foreground mb-1">ไม่พบข่าวสารที่ค้นหา</h3>
                                <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                                    ลองเปลี่ยนคำค้นหา หรือเลือกหมวดหมู่อื่นเพื่อดูโพสต์เพิ่มเติม
                                </p>
                                <button
                                    onClick={() => { setSearchTerm(''); setActiveCategory('all'); setActiveSubCategory('all'); }}
                                    className="min-h-11 text-sm md:text-xs text-[#8b0000] dark:text-[#FFD166] font-bold hover:underline"
                                >
                                    ล้างการค้นหา
                                </button>
                            </div>
                        ) : (
                            <>
                                <div id="news-grid" className="scroll-mt-24 min-w-0">
                                    <div className="mb-3 sm:mb-4 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                                        <span>
                                            แสดง {firstVisibleIndex}–{lastVisibleIndex} จาก {sortedNews.length} ข่าว
                                        </span>
                                        {totalPages > 1 && (
                                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                                                หน้า {safePage} / {totalPages}
                                            </span>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
                                        {paginatedNews.map((item, index) => (
                                            <NewsCard key={item.id || `${safePage}-${index}`} {...item} />
                                        ))}
                                    </div>
                                </div>

                                {totalPages > 1 && (
                                    <nav
                                        aria-label="แบ่งหน้าข่าวสาร"
                                        className="mt-8 max-md:[&_button]:min-h-11 max-md:[&_button]:min-w-11 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => goToPage(safePage - 1)}
                                            disabled={safePage <= 1}
                                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-[#8b0000] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                        >
                                            <ChevronLeft size={15} />
                                            <span>ก่อนหน้า</span>
                                        </button>

                                        {paginationItems.map((item, index) => (
                                            item === 'ellipsis' ? (
                                                <span key={`ellipsis-${index}`} className="px-1.5 text-muted-foreground select-none">…</span>
                                            ) : (
                                                <button
                                                    key={item}
                                                    type="button"
                                                    onClick={() => goToPage(item)}
                                                    aria-current={item === safePage ? 'page' : undefined}
                                                    className={`min-w-[36px] h-9 sm:h-10 px-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                                                        item === safePage
                                                            ? 'bg-[#8b0000] border-[#8b0000] text-white shadow-sm'
                                                            : 'bg-white/80 dark:bg-slate-900/70 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-[#8b0000]'
                                                    }`}
                                                >
                                                    {item}
                                                </button>
                                            )
                                        ))}

                                        <button
                                            type="button"
                                            onClick={() => goToPage(safePage + 1)}
                                            disabled={safePage >= totalPages}
                                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-[#8b0000] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                        >
                                            <span>ถัดไป</span>
                                            <ChevronRight size={15} />
                                        </button>
                                    </nav>
                                )}
                            </>
                        )}
                    </section>
                )}

                {/* TAB 2: Facebook news and optional timeline */}
                {activeTab === 'facebook_live' && (
                    <section className="container px-4 max-w-4xl mx-auto">
                        <div className="bg-card rounded-2xl border border-border p-4 md:p-6 shadow-sm mb-6 text-left ">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border">
                                <div className="flex items-center gap-3">
                                    <div className="shrink-0 w-12 h-12 rounded-full bg-[#1877F2] text-white flex items-center justify-center text-xl shadow-md">
                                        <Facebook size={24} className="fill-current" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-base sm:text-lg text-foreground">
                                            วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต P-BAC
                                        </h3>
                                        <p className="text-xs text-muted-foreground">
                                            ดูโพสต์ล่าสุดทั้งหมดได้ที่เพจทางการของวิทยาลัย
                                        </p>
                                    </div>
                                </div>
                                <a
                                    href={FB_PAGE_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex max-md:min-h-11 items-center gap-1.5 bg-[#1664cf] hover:bg-[#1254ae] text-white px-4 py-2 rounded-full text-xs font-bold transition-all shadow-sm"
                                >
                                    <Facebook size={14} className="fill-current" />
                                    <span>เปิดเพจบน Facebook</span>
                                    <ExternalLink size={12} />
                                </a>
                            </div>

                            <details className="mt-4" onToggle={event => setShowTimeline(event.currentTarget.open)}>
                                <summary className="cursor-pointer text-sm font-semibold text-blue-700 dark:text-blue-300">
                                    ดูไทม์ไลน์ Facebook ในหน้านี้
                                </summary>
                                <p className="my-3 text-sm text-muted-foreground">หากเห็นเฉพาะหัวเพจ ให้กด “เปิดเพจบน Facebook” ด้านบนเพื่อดูโพสต์ล่าสุด</p>
                                {showTimeline && (
                                    <iframe
                                        src={FB_EMBED_URL}
                                        title="ไทม์ไลน์ Facebook ของ P-BAC"
                                        className="mx-auto block w-full max-w-[500px] rounded-xl border-0"
                                        height="400"
                                        allowFullScreen
                                        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                                    />
                                )}
                            </details>
                        </div>

                        {loading ? (
                            <Loader2 className="mx-auto animate-spin" aria-label="กำลังโหลดข่าว" />
                        ) : loadError ? (
                            <div className="text-center" role="alert">
                                โหลดข่าวไม่สำเร็จ
                                <button className="ml-3 underline" onClick={() => { setLoading(true); setReloadKey(key => key + 1); }}>
                                    ลองอีกครั้ง
                                </button>
                            </div>
                        ) : news.length === 0 ? (
                            <p className="text-center">ยังไม่มีข่าวในระบบ สามารถดูโพสต์ล่าสุดบนเพจ Facebook ได้โดยตรง</p>
                        ) : (
                            <>
                                <h2 className="mb-4 text-lg font-bold">
                                    {facebookNews.length ? 'ข่าวที่เกี่ยวข้องกับ Facebook ในระบบ P-BAC' : 'ข่าวล่าสุดจากเว็บไซต์วิทยาลัย'}
                                </h2>
                                <div className="grid gap-5 md:grid-cols-2">
                                    {(facebookNews.length ? facebookNews : news.slice(0, 4)).map(item => (
                                        <NewsCard key={item.id} {...item} />
                                    ))}
                                </div>
                                <button className="mx-auto my-6 block font-semibold underline" onClick={() => setActiveTab('cards')}>
                                    ดูข่าวทั้งหมดในระบบ P-BAC
                                </button>
                            </>
                        )}
                    </section>
                )}
            </main>
            <Footer />
        </div>
    );
};

export default NewsPage;
