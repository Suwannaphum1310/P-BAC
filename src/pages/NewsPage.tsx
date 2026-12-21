import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import NewsCard from '@/components/NewsCard';
import { supabase } from '@/integrations/supabase/client';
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
const FB_EMBED_URL = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(FB_PAGE_URL)}&tabs=timeline&width=500&height=800&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true`;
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
    const [currentPage, setCurrentPage] = useState(1);
    const { autoPlay, toggleAutoPlay } = useVideoAutoplay();

    useEffect(() => {
        const fetchNews = async () => {
            setLoadError(false);
            try {
                const { data, error } = await supabase
                    .from('news')
                    .select('id, title, content, image_url, facebook_embed, source, category, facebook_post_url, created_at')
                    .eq('is_published', true)
                    .not('category', 'in', '("ปฏิทินการศึกษา","academic_calendar")')
                    .order('created_at', { ascending: false });

                if (error) throw error;

                if (data) {
                    setNews(data.map(n => {
                        const isFb = n.source === 'facebook' || n.category === 'Facebook' || n.content?.includes('facebook.com');
                        return {
                            id: n.id,
                            image: n.image_url || '',
                            date: new Date(n.created_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }),
                            title: n.title,
                            excerpt: n.content,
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
            <Header />
            <main className="flex-grow pt-0 pb-28 relative z-10">
                {/* Hero Banner — Compact, Clean & Responsive on Mobile */}
                <section className="relative overflow-hidden -mt-[72px] lg:-mt-[132px] bg-gradient-to-b from-[#F29F24]/10 via-transparent to-transparent dark:from-[#F29F24]/10 border-b border-slate-200 dark:border-slate-800 pt-[96px] sm:pt-[104px] lg:pt-[172px] pb-8 sm:pb-12 md:pb-16">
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
                                className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#1877F2] hover:bg-[#166fe5] text-white px-4 py-2 sm:px-5 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold shadow-md transition-all duration-300 hover:scale-105 active:scale-95"
                            >
                                <Facebook size={14} className="fill-current shrink-0" />
                                <span>เยี่ยมชม Facebook ทางการ (2,100+ ผู้ติดตาม)</span>
                                <ExternalLink size={12} className="shrink-0" />
                            </a>
                        </div>
                    </div>
                </section>

                {/* Back Button & Tabs Switcher */}
                <div className="container px-4 py-4 sm:py-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 sm:pb-5">
                        <div className="flex items-center justify-between w-full sm:w-auto">
                            <Link
                                to="/"
                                className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 hover:text-[#8b0000] dark:hover:text-[#FFD166] transition-colors font-medium"
                            >
                                <ArrowLeft size={15} />
                                <span>กลับหน้าหลัก</span>
                            </Link>

                            {/* Autoplay Video Toggle (Mobile Compact Pill) */}
                            <button
                                type="button"
                                onClick={toggleAutoPlay}
                                className={`inline-flex sm:hidden items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all border cursor-pointer ${
                                    autoPlay
                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                                }`}
                                title={autoPlay ? 'เล่นวิดีโออัตโนมัติ: เปิดอยู่' : 'เล่นวิดีโออัตโนมัติ: ปิดอยู่'}
                            >
                                <Film size={12} className={autoPlay ? 'text-emerald-500 animate-pulse' : 'text-slate-400'} />
                                <span>วิดีโอ: {autoPlay ? 'เปิด' : 'ปิด'}</span>
                            </button>
                        </div>

                        {/* View Switcher Tabs & Autoplay Toggle */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                            {/* Autoplay Video Toggle (Desktop only) */}
                            <button
                                type="button"
                                onClick={toggleAutoPlay}
                                className={`hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all border cursor-pointer ${
                                    autoPlay
                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 shadow-xs'
                                        : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-slate-950 hover:bg-white/90'
                                }`}
                                title={autoPlay ? 'เล่นวิดีโออัตโนมัติ: เปิดอยู่ (คลิกเพื่อปิด)' : 'เล่นวิดีโออัตโนมัติ: ปิดอยู่ (คลิกเพื่อเปิด)'}
                            >
                                <Film size={15} className={autoPlay ? 'text-emerald-500 animate-pulse' : 'text-slate-400'} />
                                <span>เล่นวิดีโออัตโนมัติ:</span>
                                <span className={`px-2 py-0.5 rounded text-[10px] sm:text-[11px] font-black tracking-wide ${
                                    autoPlay ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                }`}>
                                    {autoPlay ? 'เปิด' : 'ปิด'}
                                </span>
                            </button>

                            {/* View Switcher Tabs (2-Column Segmented Grid on Mobile, Flex on Desktop) */}
                            <div className="grid grid-cols-2 sm:flex p-1 bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl  rounded-xl border border-slate-200 dark:border-white/10 shadow-2xs w-full sm:w-auto">
                                <button
                                    onClick={() => setActiveTab('cards')}
                                    className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                                        activeTab === 'cards' 
                                            ? 'bg-[#8b0000] text-slate-950 shadow-xs' 
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <Newspaper size={14} className="shrink-0" />
                                    <span className="truncate">โพสต์ในระบบ ({news.length})</span>
                                </button>
                                <button
                                    onClick={() => setActiveTab('facebook_live')}
                                    className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                                        activeTab === 'facebook_live' 
                                            ? 'bg-[#1877F2] text-white shadow-xs' 
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <Radio size={14} className="animate-pulse shrink-0 text-red-300 sm:text-white" />
                                    <span className="truncate">ฟีดสด Facebook</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* TAB 1: News Cards Grid */}
                {activeTab === 'cards' && (
                    <section className="container px-4">
                        {/* Search & Category Filter Bar */}
                        <div className="space-y-3 sm:space-y-4 mb-6 sm:mb-8">
                            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4">
                                {/* 3 Main Category Tabs (Horizontal Scrollable on Mobile) */}
                                <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-1 scroll-smooth snap-x">
                                    <button
                                        type="button"
                                        onClick={() => { setActiveCategory('all'); setActiveSubCategory('all'); }}
                                        className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 snap-start cursor-pointer whitespace-nowrap ${
                                            activeCategory === 'all'
                                                ? 'bg-[#8b0000] text-slate-950 shadow-md'
                                                : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:border-slate-950 dark:hover:border-white/30 shadow-2xs hover:bg-white/90'
                                        }`}
                                    >
                                        <IconCategoryAll size={14} className="shrink-0" />
                                        <span>ทั้งหมด</span>
                                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] sm:text-[11px] font-black ${
                                            activeCategory === 'all' ? 'bg-white/20 text-white' : 'bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166]'
                                        }`}>
                                            {news.length}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => { setActiveCategory('pr'); setActiveSubCategory('all'); }}
                                        className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 snap-start cursor-pointer whitespace-nowrap ${
                                            activeCategory === 'pr'
                                                ? 'bg-[#8b0000] text-slate-950 shadow-md'
                                                : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:border-slate-950 dark:hover:border-white/30 shadow-2xs hover:bg-white/90'
                                        }`}
                                    >
                                        <IconCategoryAnnouncement size={14} className="shrink-0" />
                                        <span>ข่าวประชาสัมพันธ์</span>
                                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] sm:text-[11px] font-black ${
                                            activeCategory === 'pr' ? 'bg-white/20 text-white' : 'bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166]'
                                        }`}>
                                            {prCount}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => { setActiveCategory('activities'); setActiveSubCategory('all'); }}
                                        className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 snap-start cursor-pointer whitespace-nowrap ${
                                            activeCategory === 'activities'
                                                ? 'bg-indigo-700 text-white shadow-md'
                                                : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:border-slate-950 dark:hover:border-white/30 shadow-2xs hover:bg-white/90'
                                        }`}
                                    >
                                        <IconCategoryActivity size={14} className="shrink-0" />
                                        <span>ข่าวกิจกรรมวิทยาลัย</span>
                                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] sm:text-[11px] font-black ${
                                            activeCategory === 'activities' ? 'bg-white/20 text-white' : 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300'
                                        }`}>
                                            {activitiesCount}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => { setActiveCategory('general'); setActiveSubCategory('all'); }}
                                        className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 snap-start cursor-pointer whitespace-nowrap ${
                                            activeCategory === 'general'
                                                ? 'bg-emerald-700 text-white shadow-md'
                                                : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:border-slate-950 dark:hover:border-white/30 shadow-2xs hover:bg-white/90'
                                        }`}
                                    >
                                        <IconCategoryGeneral size={14} className="shrink-0" />
                                        <span>ข่าวสารทั่วไป</span>
                                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] sm:text-[11px] font-black ${
                                            activeCategory === 'general' ? 'bg-white/20 text-white' : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300'
                                        }`}>
                                            {generalCount}
                                        </span>
                                    </button>

                                    <Link
                                        to="/activities-calendar"
                                        className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 snap-start cursor-pointer whitespace-nowrap bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 hover:bg-amber-100 shadow-2xs group/cal"
                                    >
                                        <CalendarDays size={14} className="text-[#8b0000] shrink-0" />
                                        <span>ปฏิทินกิจกรรม</span>
                                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-amber-500 text-white uppercase">
                                            NEW
                                        </span>
                                    </Link>
                                </div>

                                {/* Search Box */}
                                <div className="relative w-full md:w-64 shrink-0">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                                    <input
                                        type="text"
                                        placeholder="ค้นหาหัวข้อหรือเนื้อหาข่าว..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full pl-9 pr-4 py-2 bg-white/75 dark:bg-slate-900/75 backdrop-blur-lg border border-slate-200 dark:border-white/10 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-slate-950 dark:focus:border-white/40 focus:ring-2 focus:ring-slate-900/10 shadow-2xs transition-all "
                                    />
                                </div>
                            </div>

                            {/* Subcategory Pills Bar (Horizontal Scrollable on Mobile) */}
                            {availableSubCategories.length > 0 && (
                                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1.5 scroll-smooth snap-x border-t border-slate-200/60 dark:border-white/10">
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
                                                        ? 'bg-[#8b0000] text-slate-950 shadow-xs'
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
                            )}
                        </div>

                        {/* Loading State */}
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-24 gap-3">
                                <Loader2 className="w-8 h-8 animate-spin text-[#8b0000] dark:text-[#FFD166]" />
                                <p className="text-xs text-muted-foreground">กำลังโหลดข่าวสาร...</p>
                            </div>
                        ) : loadError ? (
                            <div className="text-center py-20 bg-card rounded-2xl border border-dashed border-amber-400/70 p-8">
                                <div className="w-16 h-16 bg-amber-100 dark:bg-amber-950/50 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <AlertTriangle className="text-amber-600 dark:text-amber-400" size={28} />
                                </div>
                                <h3 className="text-lg font-bold text-foreground mb-1">ไม่สามารถโหลดข่าวสารได้ในขณะนี้</h3>
                                <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                                    ระบบข่าวสารอยู่ระหว่างปิดปรับปรุงชั่วคราว กรุณาลองใหม่อีกครั้งภายหลัง
                                </p>
                                <button
                                    type="button"
                                    onClick={() => { setLoading(true); setReloadKey((key) => key + 1); }}
                                    className="text-xs text-[#8b0000] dark:text-[#FFD166] font-bold hover:underline cursor-pointer"
                                >
                                    ลองโหลดอีกครั้ง
                                </button>
                            </div>
                        ) : filteredNews.length === 0 ? (
                            <div className="text-center py-20 bg-card rounded-2xl border border-dashed border-border p-8 ">
                                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Newspaper className="text-muted-foreground" size={28} />
                                </div>
                                <h3 className="text-lg font-bold text-foreground mb-1">ไม่พบข่าวสารที่ค้นหา</h3>
                                <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                                    ลองเปลี่ยนคำค้นหา หรือเลือกหมวดหมู่อื่นเพื่อดูโพสต์เพิ่มเติม
                                </p>
                                <button
                                    onClick={() => { setSearchTerm(''); setActiveCategory('all'); setActiveSubCategory('all'); }}
                                    className="text-xs text-[#8b0000] dark:text-[#FFD166] font-bold hover:underline"
                                >
                                    ล้างการค้นหา
                                </button>
                            </div>
                        ) : (
                            <>
                                <div id="news-grid" className="scroll-mt-24">
                                    <div className="mb-3 sm:mb-4 flex items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                                        <span>
                                            แสดง {firstVisibleIndex}–{lastVisibleIndex} จาก {sortedNews.length} ข่าว
                                        </span>
                                        {totalPages > 1 && (
                                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                                                หน้า {safePage} / {totalPages}
                                            </span>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
                                        {paginatedNews.map((item, index) => (
                                            <NewsCard key={item.id || `${safePage}-${index}`} {...item} />
                                        ))}
                                    </div>
                                </div>

                                {totalPages > 1 && (
                                    <nav
                                        aria-label="แบ่งหน้าข่าวสาร"
                                        className="mt-8 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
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
                                                <span key={`ellipsis-${index}`} className="px-1.5 text-slate-400 select-none">…</span>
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

                {/* TAB 2: Facebook Live Feed Widget */}
                {activeTab === 'facebook_live' && (
                    <section className="container px-4 max-w-4xl mx-auto">
                        <div className="bg-card rounded-2xl border border-border p-4 sm:p-6 shadow-sm mb-6 text-left ">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-full bg-[#1877F2] text-white flex items-center justify-center text-xl shadow-md">
                                        <Facebook size={24} className="fill-current" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-base sm:text-lg text-foreground">
                                            วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต P-BAC
                                        </h3>
                                        <p className="text-xs text-muted-foreground">
                                            ฟีดสดเชื่อมต่อ Facebook Official Page อัปเดตจากระบบข่าวสาร
                                        </p>
                                    </div>
                                </div>
                                <a
                                    href={FB_PAGE_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 bg-[#1877F2] hover:bg-[#166fe5] text-white px-4 py-2 rounded-full text-xs font-bold transition-all shadow-sm"
                                >
                                    <Facebook size={14} className="fill-current" />
                                    <span>เปิดเพจบน Facebook</span>
                                    <ExternalLink size={12} />
                                </a>
                            </div>

                            <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
                                <strong>ฟีดสดจาก Facebook:</strong> ทุกโพสต์ใหม่ วิดีโอ ภาพกิจกรรม และประกาศที่โพสต์ลงบนหน้าเพจ Facebook ของวิทยาลัยจะปรากฏในกรอบด้านล่างนี้ทันทีแบบเรียลไทม์ สามารถเลื่อนดูโพสต์ย้อนหลังทั้งหมดได้โดยตรง
                            </p>
                        </div>

                        {/* Embedded Facebook Page Timeline Widget */}
                        <div className="flex flex-col items-center bg-card rounded-2xl border border-border p-4 sm:p-6 shadow-sm overflow-hidden gap-4 ">
                            <div className="w-full max-w-[500px] overflow-hidden rounded-xl border border-border shadow-inner bg-white">
                                <iframe
                                    src={FB_EMBED_URL}
                                    width="500"
                                    height="800"
                                    style={{ border: 'none', overflow: 'hidden', width: '100%', minHeight: '800px' }}
                                    scrolling="yes"
                                    frameBorder="0"
                                    allowFullScreen={true}
                                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                                    title="P-BAC Official Facebook Page Stream"
                                />
                            </div>

                            {/* Help & Fast Action Bar if Facebook timeline is blocked by browser/Meta cookies */}
                            <div className="w-full max-w-[500px] bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-left space-y-2.5">
                                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                    <span>หากกล่องด้านบนแสดงเป็นพื้นที่สีขาว หรือไม่แสดงรายการโพสต์:</span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                    เกิดจากนโยบายความเป็นส่วนตัวของเบราว์เซอร์หรือการบล็อกคุกกี้บุคคลที่สาม (Third-Party Cookies) ของ Meta/Facebook และตัวบล็อกโฆษณา (AdBlocker) ท่านสามารถเข้าชมโพสต์ได้ 2 ช่องทาง:
                                </p>
                                <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                                    <a
                                        href={FB_PAGE_URL}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-1.5 bg-[#1877F2] hover:bg-[#166fe5] text-white py-2 px-3 rounded-lg text-xs font-bold shadow-xs transition-colors"
                                    >
                                        <Facebook size={13} className="fill-current" />
                                        <span>เปิดดูบนแอป Facebook</span>
                                        <ExternalLink size={12} />
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('cards')}
                                        className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-1.5 bg-[#8b0000] hover:bg-[#F29F24] text-slate-950 py-2 px-3 rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                                    >
                                        <Newspaper size={13} />
                                        <span>ดูโพสต์ในระบบ P-BAC ({news.length})</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>
                )}
            </main>
            <Footer />
            <BackToTop />
        </div>
    );
};

export default NewsPage;
