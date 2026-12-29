import { useState, useEffect, useRef } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { 
  Newspaper, Plus, Search, Edit, Trash2, Loader2, ImagePlus, 
  X as XIcon, ExternalLink, Facebook, Star, Check, 
  Sparkles, CheckCircle2, Film, Images, Pin, ArrowUpDown, ChevronLeft, ChevronRight,
  Tag, AlertTriangle
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { withBase } from '@/utils/basePath';
import { supabase } from '@/integrations/supabase/client';
import { notifyNewAnnouncement } from '@/utils/notifications';
import MediaDisplay from '@/components/MediaDisplay';
import { IconCategoryAll } from '@/components/icons/PbacIcons';
import {
    optimizeImageForUpload,
    detectMediaType,
    parseNewsMedia,
    getFileExtension,
    PUBLIC_MEDIA_CACHE_CONTROL,
} from '@/utils/mediaUtils';
import { 
  parseNewsCategory, 
  formatCategoryString, 
  PRESET_SUBCATEGORIES, 
  MAIN_CATEGORIES,
  getCategoryDisplayMeta,
  MainCategoryType 
} from '@/utils/categoryUtils';

interface News {
    id: string;
    title: string;
    content: string;
    image_url: string | null;
    facebook_embed: string | null;
    facebook_post_id: string | null;
    facebook_post_url: string | null;
    source: string;
    category: string | null;
    is_published: boolean;
    created_at: string;
}

interface AdminMediaItem {
    id: string;
    url: string;
    type: 'image' | 'video' | 'youtube';
    isCover: boolean;
    isGif?: boolean;
}

let cachedAdminNews: News[] | null = null;

const AdminNews = () => {
    const { toast } = useToast();
    const [newsList, setNewsList] = useState<News[]>(() => cachedAdminNews || []);
    const [loading, setLoading] = useState<boolean>(() => !cachedAdminNews);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [selectedNews, setSelectedNews] = useState<News | null>(null);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState('');
    const [mediaTab, setMediaTab] = useState<'upload' | 'url'>('upload');
    const [urlInput, setUrlInput] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Multi-media gallery state
    const [mediaItems, setMediaItems] = useState<AdminMediaItem[]>([]);
    const [activePreviewIndex, setActivePreviewIndex] = useState(0);

    const [sortBy, setSortBy] = useState<'pinned_first' | 'latest' | 'oldest' | 'title'>('pinned_first');
    const [adminCategoryFilter, setAdminCategoryFilter] = useState<'all' | MainCategoryType>('all');

    // Category management states for Create/Edit Modal
    const [mainCategory, setMainCategory] = useState<MainCategoryType>('ข่าวประชาสัมพันธ์');
    const [subCategory, setSubCategory] = useState<string>('ประกาศวิทยาลัย');
    const [isPinned, setIsPinned] = useState<boolean>(false);

    // Quick Category Edit Dialog state
    const [quickEditNews, setQuickEditNews] = useState<News | null>(null);
    const [quickMainCat, setQuickMainCat] = useState<MainCategoryType>('ข่าวประชาสัมพันธ์');
    const [quickSubCat, setQuickSubCat] = useState<string>('');
    const [quickIsPinned, setQuickIsPinned] = useState<boolean>(false);

    // Optional-field confirmation warning dialog state
    const [isMissingConfirmOpen, setIsMissingConfirmOpen] = useState(false);
    const [missingFieldsList, setMissingFieldsList] = useState<string[]>([]);

    const [formData, setFormData] = useState({
        title: '',
        content: '',
        category: '',
        image_url: '',
        facebook_embed: '',
        is_published: true,
    });

    useEffect(() => {
        fetchNews();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchNews = async () => {
        if (!cachedAdminNews) {
            setLoading(true);
        }
        try {
            const { data, error } = await supabase
                .from('news')
                .select('*')
                .not('category', 'in', '("ปฏิทินการศึกษา","academic_calendar")')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setNewsList(data || []);
            cachedAdminNews = data || [];
        } catch (error) {
            console.error('Error fetching news:', error);
            toast({
                title: "เกิดข้อผิดพลาด",
                description: "ไม่สามารถโหลดข้อมูลข่าวสารได้",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleMoveNews = async (currentIndex: number, direction: 'prev' | 'next') => {
        const targetIndex = direction === 'prev' ? currentIndex - 1 : currentIndex + 1;
        if (targetIndex < 0 || targetIndex >= sortedNews.length) return;

        const currentItem = sortedNews[currentIndex];
        const targetItem = sortedNews[targetIndex];

        const currentIsPinned = currentItem.category?.includes('📌') || currentItem.category?.startsWith('ปักหมุด');
        const targetIsPinned = targetItem.category?.includes('📌') || targetItem.category?.startsWith('ปักหมุด');

        // Normal post cannot surpass pinned post
        if (!currentIsPinned && targetIsPinned && direction === 'prev') {
            toast({
                title: "ไม่สามารถเลื่อนแซงข่าวที่ปักหมุดได้",
                description: "ข่าวปักหมุดจะอยู่อันดับบนสุดเสมอ หากต้องการให้ข่าวนี้อยู่บนสุด กรุณากดปุ่มปักหมุดข่าวนี้ครับ",
            });
            return;
        }

        // Calculate swapped timestamps
        let currentNewTime = targetItem.created_at;
        let targetNewTime = currentItem.created_at;

        if (new Date(currentNewTime).getTime() === new Date(targetNewTime).getTime()) {
            const base = new Date(currentNewTime).getTime();
            if (direction === 'prev') {
                currentNewTime = new Date(base + 1000).toISOString();
                targetNewTime = new Date(base - 1000).toISOString();
            } else {
                currentNewTime = new Date(base - 1000).toISOString();
                targetNewTime = new Date(base + 1000).toISOString();
            }
        }

        // Optimistic state update
        setNewsList(prev => prev.map(item => {
            if (item.id === currentItem.id) return { ...item, created_at: currentNewTime };
            if (item.id === targetItem.id) return { ...item, created_at: targetNewTime };
            return item;
        }));

        try {
            const [res1, res2] = await Promise.all([
                supabase.from('news').update({ created_at: currentNewTime, updated_at: new Date().toISOString() }).eq('id', currentItem.id),
                supabase.from('news').update({ created_at: targetNewTime, updated_at: new Date().toISOString() }).eq('id', targetItem.id),
            ]);

            if (res1.error) throw res1.error;
            if (res2.error) throw res2.error;

            toast({
                title: "ขยับตำแหน่งข่าวสารสำเร็จ",
                description: `ย้ายไปยังตำแหน่ง #${targetIndex + 1} เรียบร้อยแล้ว`,
            });
        } catch (err: any) {
            console.error('Error moving news:', err);
            // Revert on error
            setNewsList(prev => prev.map(item => {
                if (item.id === currentItem.id) return { ...item, created_at: currentItem.created_at };
                if (item.id === targetItem.id) return { ...item, created_at: targetItem.created_at };
                return item;
            }));
            toast({
                title: "เกิดข้อผิดพลาด",
                description: "ไม่สามารถบันทึกตำแหน่งใหม่ได้",
                variant: "destructive",
            });
        }
    };

    const handleTogglePin = async (news: News) => {
        const parsed = parseNewsCategory(news.category, news.title, news.content);
        const newPinned = !parsed.isPinned;
        const newCategory = formatCategoryString(parsed.mainCategory, parsed.subCategory, newPinned);

        // Optimistic update
        setNewsList(prev => prev.map(item => item.id === news.id ? { ...item, category: newCategory } : item));

        try {
            const { error } = await supabase
                .from('news')
                .update({ category: newCategory, updated_at: new Date().toISOString() })
                .eq('id', news.id);

            if (error) throw error;
            toast({
                title: !newPinned ? 'ถอนหมุดแล้ว' : 'ปักหมุดข่าวประกาศสำเร็จ',
                description: !newPinned 
                    ? `ข่าว "${news.title}" กลับมาอยู่ตามลำดับปกติ` 
                    : `ข่าว "${news.title}" จะแสดงขึ้นเป็นลำดับแรกเสมอ`,
            });
        } catch (err: any) {
            console.error('Error toggling pin:', err);
            // Revert on error
            setNewsList(prev => prev.map(item => item.id === news.id ? { ...item, category: news.category } : item));
            toast({
                title: 'เกิดข้อผิดพลาด',
                description: 'ไม่สามารถเปลี่ยนสถานะปักหมุดได้',
                variant: 'destructive',
            });
        }
    };

    const handleOpenQuickEdit = (news: News) => {
        setQuickEditNews(news);
        const parsed = parseNewsCategory(news.category, news.title, news.content);
        setQuickMainCat(parsed.mainCategory);
        setQuickSubCat(parsed.subCategory || '');
        setQuickIsPinned(parsed.isPinned);
    };

    const handleSaveQuickCategory = async () => {
        if (!quickEditNews) return;
        setSaving(true);
        const finalCategory = formatCategoryString(quickMainCat, quickSubCat, quickIsPinned);

        try {
            const { error } = await supabase
                .from('news')
                .update({ category: finalCategory, updated_at: new Date().toISOString() })
                .eq('id', quickEditNews.id);

            if (error) throw error;

            setNewsList(prev => prev.map(item => item.id === quickEditNews.id ? { ...item, category: finalCategory } : item));
            toast({
                title: 'แก้ไขหมวดหมู่สำเร็จ',
                description: `เปลี่ยนหมวดหมู่เป็น "${finalCategory}" เรียบร้อยแล้ว`,
            });
            setQuickEditNews(null);
        } catch (err: any) {
            console.error('Error saving quick category:', err);
            toast({
                title: 'เกิดข้อผิดพลาด',
                description: 'ไม่สามารถบันทึกหมวดหมู่ได้',
                variant: 'destructive',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleOpenModal = (news?: News) => {
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        setUploading(false);
        setUploadStatus('');
        setUrlInput('');

        if (news) {
            setSelectedNews(news);
            const parsed = parseNewsMedia(news.image_url, news.facebook_embed);
            const parsedCat = parseNewsCategory(news.category, news.title, news.content);
            setMainCategory(parsedCat.mainCategory);
            setSubCategory(parsedCat.subCategory || '');
            setIsPinned(parsedCat.isPinned);
            
            // Build media items list from gallery or cover
            const items: AdminMediaItem[] = parsed.gallery.map((url, idx) => {
                const info = detectMediaType(url);
                return {
                    id: `media-${idx}-${Date.now()}`,
                    url,
                    type: info.type as any,
                    isCover: url === parsed.coverUrl || idx === 0,
                    isGif: info.isGif,
                };
            });

            setMediaItems(items);
            setActivePreviewIndex(0);

            setFormData({
                title: news.title || '',
                content: news.content || '',
                category: news.category || '',
                image_url: parsed.coverUrl || '',
                facebook_embed: parsed.facebookEmbed || '',
                is_published: news.is_published ?? true,
            });
        } else {
            setSelectedNews(null);
            setMediaItems([]);
            setActivePreviewIndex(0);
            setMainCategory('ข่าวประชาสัมพันธ์');
            setSubCategory('ประกาศวิทยาลัย');
            setIsPinned(false);
            setFormData({
                title: '',
                content: '',
                category: '',
                image_url: '',
                facebook_embed: '',
                is_published: true,
            });
        }
        setIsModalOpen(true);
    };

    // Add media item from URL (YouTube or Image/Video URL)
    const handleAddUrl = () => {
        const cleanUrl = urlInput.trim();
        if (!cleanUrl) return;

        const info = detectMediaType(cleanUrl);
        if (info.type === 'video') {
            toast({
                title: "ไม่รองรับลิงก์ไฟล์วิดีโอโดยตรง",
                description: "กรุณาอัปโหลดคลิปขึ้น YouTube แล้ววางลิงก์ YouTube หรือ YouTube Shorts เพื่อลดการใช้ bandwidth ของเว็บไซต์",
                variant: "destructive",
            });
            return;
        }
        const newItem: AdminMediaItem = {
            id: `media-url-${Date.now()}`,
            url: cleanUrl,
            type: info.type as any,
            isCover: mediaItems.length === 0,
            isGif: info.isGif,
        };

        setMediaItems(prev => [...prev, newItem]);
        setActivePreviewIndex(mediaItems.length);
        setUrlInput('');
        toast({
            title: "เพิ่มสื่อสำเร็จ",
            description: info.type === 'youtube' ? "เพิ่มคลิป YouTube เรียบร้อยแล้ว" : "เพิ่มสื่อลงในคลังเรียบร้อยแล้ว",
        });
    };

    // Set media item as cover
    const handleSetCover = (index: number) => {
        setMediaItems(prev => prev.map((item, idx) => ({
            ...item,
            isCover: idx === index
        })));
        setActivePreviewIndex(index);
        toast({
            title: "ตั้งเป็นภาพปกแล้ว",
            description: "สื่อนี้จะแสดงเป็นภาพหน้าปกหลักของข่าวสาร",
        });
    };

    // Delete media item
    const handleDeleteMediaItem = (index: number) => {
        setMediaItems(prev => {
            const updated = prev.filter((_, idx) => idx !== index);
            // If the deleted item was cover, set the first item as cover
            if (updated.length > 0 && !updated.some(i => i.isCover)) {
                updated[0].isCover = true;
            }
            return updated;
        });
        if (activePreviewIndex >= index && activePreviewIndex > 0) {
            setActivePreviewIndex(prev => prev - 1);
        }
    };

    const executeSave = async () => {
        setSaving(true);
        try {
            // Find cover item or first item
            const coverItem = mediaItems.find(m => m.isCover) || mediaItems[0];
            const coverUrl = coverItem?.url || formData.image_url?.trim() || null;

            // Determine image_url payload:
            // If multiple media items, serialize the ordered gallery into image_url as JSON!
            // The selected cover item is always placed at index 0.
            let finalImageUrl: string | null = null;
            if (mediaItems.length > 1) {
                const orderedUrls = [
                    coverUrl,
                    ...mediaItems.map(m => m.url).filter(u => u !== coverUrl)
                ].filter(Boolean) as string[];
                finalImageUrl = JSON.stringify(orderedUrls);
            } else if (mediaItems.length === 1) {
                finalImageUrl = mediaItems[0].url;
            } else {
                finalImageUrl = formData.image_url?.trim() || null;
            }

            const finalCategory = formatCategoryString(mainCategory, subCategory, isPinned);

            const baseData: Record<string, any> = {
                title: formData.title.trim(),
                content: formData.content.trim(),
                category: finalCategory,
                image_url: finalImageUrl,
                facebook_embed: formData.facebook_embed.trim() || null,
                is_published: formData.is_published,
            };

            const newsData: Record<string, unknown> = { ...baseData };

            let saveError: any = null;
            if (selectedNews) {
                let { error } = await supabase
                    .from('news')
                    .update(newsData as any)
                    .eq('id', selectedNews.id);

                if (error && error.message?.includes('facebook_embed')) {
                    delete newsData.facebook_embed;
                    const retry = await supabase.from('news').update(newsData as any).eq('id', selectedNews.id);
                    error = retry.error;
                }
                saveError = error;
                if (!error) {
                    toast({ title: "บันทึกสำเร็จ", description: "อัปเดตข่าวสารและสื่อเรียบร้อยแล้ว" });
                }
            } else {
                let { data, error } = await supabase.from('news').insert([newsData as any]).select().single();
                if (error && error.message?.includes('facebook_embed')) {
                    delete newsData.facebook_embed;
                    const retry = await supabase.from('news').insert([newsData as any]).select().single();
                    data = retry.data;
                    error = retry.error;
                }
                saveError = error;
                if (!error) {
                    toast({ title: "เพิ่มสำเร็จ", description: "เพิ่มข่าวสารใหม่เรียบร้อยแล้ว" });
                    if (newsData.is_published) {
                        notifyNewAnnouncement((newsData.title as string) || 'ข่าวประกาศใหม่', data?.id);
                    }
                }
            }

            if (saveError) throw saveError;

            setIsMissingConfirmOpen(false);
            setIsModalOpen(false);
            fetchNews();
        } catch (error: any) {
            console.error('Error saving news:', error);
            toast({
                title: "เกิดข้อผิดพลาด",
                description: "ไม่สามารถบันทึกข้อมูลได้: " + (error.message || ''),
                variant: "destructive",
            });
        } finally {
            setSaving(false);
        }
    };

    const handleSave = async () => {
        const missing: string[] = [];
        if (!formData.title.trim()) missing.push('หัวข้อข่าว');
        if (!subCategory.trim()) missing.push('หมวดหมู่ย่อย (Subcategory)');
        if (mediaItems.length === 0 && !formData.image_url?.trim()) missing.push('รูปภาพประกอบข่าว (หรือลิงก์ YouTube)');
        if (!formData.content.trim()) missing.push('เนื้อหาข่าว');

        if (missing.length > 0) {
            setMissingFieldsList(missing);
            setIsMissingConfirmOpen(true);
            return;
        }

        await executeSave();
    };

    const handleDelete = async () => {
        if (!selectedNews) return;
        setSaving(true);
        try {
            const { error } = await supabase.from('news').delete().eq('id', selectedNews.id);
            if (error) throw error;
            toast({ title: "ลบสำเร็จ", description: "ลบข้อมูลข่าวสารเรียบร้อยแล้ว" });
            setIsDeleteDialogOpen(false);
            setSelectedNews(null);
            fetchNews();
        } catch (error) {
            console.error('Error deleting news:', error);
            toast({ title: "เกิดข้อผิดพลาด", description: "ไม่สามารถลบข้อมูลได้", variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const categoryCounts = MAIN_CATEGORIES.reduce((acc, cat) => {
        acc[cat] = newsList.filter(n => parseNewsCategory(n.category, n.title, n.content).mainCategory === cat).length;
        return acc;
    }, {} as Record<MainCategoryType, number>);

    const filteredNews = newsList.filter(n => {
        const matchesSearch = 
            n.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            n.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (n.category && n.category.toLowerCase().includes(searchTerm.toLowerCase()));

        if (!matchesSearch) return false;

        if (adminCategoryFilter !== 'all') {
            const parsedCat = parseNewsCategory(n.category, n.title, n.content);
            if (parsedCat.mainCategory !== adminCategoryFilter) return false;
        }

        return true;
    });

    const sortedNews = [...filteredNews].sort((a, b) => {
        const aPinned = a.category?.includes('📌') || a.category?.startsWith('ปักหมุด');
        const bPinned = b.category?.includes('📌') || b.category?.startsWith('ปักหมุด');

        if (sortBy === 'pinned_first') {
            if (aPinned && !bPinned) return -1;
            if (!aPinned && bPinned) return 1;
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        if (sortBy === 'latest') {
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        if (sortBy === 'oldest') {
            return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }
        if (sortBy === 'title') {
            return a.title.localeCompare(b.title, 'th');
        }
        return 0;
    });

    if (loading && !cachedAdminNews) {
        return (
            <AdminLayout>
                <div className="flex items-center justify-center h-64 animate-in fade-in duration-300">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <Newspaper className="text-primary" size={28} />
                    <h1 className="text-2xl font-semibold text-foreground">จัดการข่าวประกาศ</h1>
                </div>
                <Button onClick={() => handleOpenModal()} className="gap-2 bg-[#8b0000] hover:bg-[#700000] text-white">
                    <Plus size={18} />
                    เพิ่มข่าวประกาศ
                </Button>
            </div>

            {/* Category Filter Tabs (ทั้งหมด, ข่าวประชาสัมพันธ์, ข่าวกิจกรรมวิทยาลัย) */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
                <button
                    type="button"
                    onClick={() => setAdminCategoryFilter('all')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                        adminCategoryFilter === 'all'
                            ? 'bg-[#8b0000] text-white shadow-sm'
                            : 'bg-background hover:bg-muted text-muted-foreground border border-border'
                    }`}
                >
                    <span className="flex items-center gap-1.5">
                        <IconCategoryAll size={14} className="shrink-0" />
                        <span>ทั้งหมด (ทุกหมวดหมู่)</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        adminCategoryFilter === 'all' ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                    }`}>
                        {newsList.length}
                    </span>
                </button>

                {MAIN_CATEGORIES.map((cat) => {
                    const meta = getCategoryDisplayMeta(cat);
                    const isSelected = adminCategoryFilter === cat;
                    const CategoryIcon = meta.icon;
                    return (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setAdminCategoryFilter(cat)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                isSelected
                                    ? meta.solidBadgeClass + ' shadow-sm'
                                    : 'bg-background hover:bg-muted text-muted-foreground border border-border'
                            }`}
                        >
                            <span className="flex items-center gap-1.5">
                                <CategoryIcon size={14} className="shrink-0" />
                                <span>{cat}</span>
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                isSelected ? 'bg-white/20 text-white' : meta.countPillClass
                            }`}>
                                {categoryCounts[cat]}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <Input
                        placeholder="ค้นหาข่าวประกาศ..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 "
                    />
                </div>

                {/* Sort Order Selector */}
                <div className="flex items-center gap-2">
                    <ArrowUpDown size={15} className="text-muted-foreground" />
                    <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">จัดลำดับ:</span>
                    <select
                        value={sortBy}
                        onChange={(e: any) => setSortBy(e.target.value)}
                        className="bg-background border border-border text-foreground text-xs sm:text-sm rounded-lg px-3 py-2 font-medium focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer shadow-sm "
                    >
                        <option value="pinned_first">ปักหมุด & ล่าสุด (แนะนำ)</option>
                        <option value="latest">วันที่ล่าสุด (ใหม่สุด)</option>
                        <option value="oldest">วันที่เก่าสุด (เก่าสุด)</option>
                        <option value="title">ตามชื่อข่าว (ก - ฮ)</option>
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sortedNews.length === 0 ? (
                    <div className="col-span-full text-center py-12 bg-background rounded-xl border border-dashed border-border text-muted-foreground ">
                        {searchTerm ? 'ไม่พบข้อมูลข่าวสารที่ค้นหา' : 'ยังไม่มีข้อมูลข่าวสาร'}
                    </div>
                ) : (
                    sortedNews.map((news, idx) => {
                        const parsedMedia = parseNewsMedia(news.image_url, news.facebook_embed);
                        const parsedCat = parseNewsCategory(news.category, news.title, news.content);
                        const isPinned = parsedCat.isPinned;
                        return (
                            <div key={news.id} className={`bg-background rounded-xl shadow-sm overflow-hidden flex flex-col transition-all ${isPinned ? "border-2 border-amber-500/70 shadow-amber-500/10" : "border border-border"} `}>
                                {/* Card Position & Move Ribbon */}
                                <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/90 dark:bg-slate-950 text-white text-xs border-b border-border/40 backdrop-blur-sm z-20">
                                    <div className="flex items-center gap-1.5">
                                        <span className="font-bold text-[11px] bg-white/10 px-2 py-0.5 rounded text-amber-300">
                                            ลำดับ #{idx + 1}
                                        </span>
                                        {isPinned && (
                                            <span className="flex items-center gap-1 text-[10px] bg-amber-500 text-slate-950 font-extrabold px-1.5 py-0.5 rounded shadow-sm">
                                                <Pin size={10} className="fill-current rotate-45" /> ปักหมุด
                                            </span>
                                        )}
                                    </div>

                                    {/* Move Left / Right Buttons */}
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            disabled={idx === 0}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleMoveNews(idx, 'prev');
                                            }}
                                            className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer text-white flex items-center gap-0.5 text-[11px] active:scale-95"
                                            title="ขยับตำแหน่งไปทางซ้าย (ขึ้น 1 อันดับ)"
                                        >
                                            <ChevronLeft size={14} />
                                            <span>ย้ายซ้าย</span>
                                        </button>
                                        <button
                                            type="button"
                                            disabled={idx === sortedNews.length - 1}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleMoveNews(idx, 'next');
                                            }}
                                            className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer text-white flex items-center gap-0.5 text-[11px] active:scale-95"
                                            title="ขยับตำแหน่งไปทางขวา (ลง 1 อันดับ)"
                                        >
                                            <span>ย้ายขวา</span>
                                            <ChevronRight size={14} />
                                        </button>
                                    </div>
                                </div>
                                {parsedMedia.coverUrl && (
                                    <MediaDisplay
                                        src={parsedMedia.coverUrl}
                                        alt={news.title}
                                        mode="card"
                                        gallery={parsedMedia.gallery}
                                        aspectRatioClass="h-44"
                                        facebookEmbed={parsedMedia.facebookEmbed}
                                    />
                                )}
                                <div className="p-4 flex-1 flex flex-col justify-between">
                                    <div>
                                        <div className="flex justify-between items-start mb-2 gap-2">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                {/* Main Category Badge (clickable for quick edit) */}
                                                {(() => {
                                                    const catMeta = getCategoryDisplayMeta(parsedCat.mainCategory);
                                                    return (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenQuickEdit(news)}
                                                            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer hover:opacity-85 transition-opacity ${catMeta.outlineBadgeClass}`}
                                                            title="คลิกเพื่อแก้ไขหมวดหมู่ด่วน"
                                                        >
                                                            <catMeta.icon size={12} className="shrink-0" />
                                                            <span>{parsedCat.mainCategory}</span>
                                                            <Edit size={10} className="opacity-70" />
                                                        </button>
                                                    );
                                                })()}

                                                {/* Subcategory Pill */}
                                                {parsedCat.subCategory && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenQuickEdit(news)}
                                                        className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                                        title="หมวดหมู่ย่อย (คลิกเพื่อแก้ไข)"
                                                    >
                                                        <Tag size={10} className="text-muted-foreground" />
                                                        <span>{parsedCat.subCategory}</span>
                                                    </button>
                                                )}

                                                {parsedMedia.gallery.length > 1 && (
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full dark:bg-amber-950/40 dark:text-amber-400">
                                                        <Images size={11} />
                                                        {parsedMedia.gallery.length} ภาพ/สื่อ
                                                    </span>
                                                )}
                                                {(news.source === 'facebook' || news.category?.includes('Facebook') || news.content?.includes('facebook.com')) && (
                                                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full dark:bg-blue-900/30 dark:text-blue-400">
                                                        <Facebook size={10} />
                                                        FB Sync
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                                                {new Date(news.created_at).toLocaleDateString('th-TH')}
                                            </span>
                                        </div>
                                        <h3 className="font-semibold text-base mb-1.5 line-clamp-1">
                                            {news.title || <span className="italic text-muted-foreground font-normal">(ไม่มีหัวข้อข่าว)</span>}
                                        </h3>
                                        <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 mb-4 leading-relaxed">
                                            {news.content || <span className="italic text-muted-foreground/70">(ไม่มีเนื้อหาข่าว)</span>}
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between pt-3 border-t border-border mt-auto">
                                        <div className="flex items-center gap-2">
                                            <span className={`text-xs font-medium ${news.is_published ? 'text-green-600' : 'text-amber-600'}`}>
                                                {news.is_published ? '● เผยแพร่แล้ว' : '● ฉบับร่าง'}
                                            </span>
                                            {news.facebook_post_url && (
                                                <a
                                                    href={news.facebook_post_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-xs text-blue-500 hover:text-blue-600 transition-colors"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <ExternalLink size={12} />
                                                    Facebook
                                                </a>
                                            )}
                                        </div>
                                        <div className="flex gap-1 items-center">
                                            <Button 
                                                variant="ghost" 
                                                size="sm" 
                                                onClick={() => handleOpenQuickEdit(news)} 
                                                className="text-slate-600 hover:text-[#8b0000] hover:bg-slate-100 dark:hover:bg-slate-800 p-2 h-8 w-8 cursor-pointer"
                                                title="แก้ไขหมวดหมู่และหมวดหมู่ย่อย"
                                            >
                                                <Tag size={16} />
                                            </Button>
                                            <Button 
                                                variant="ghost" 
                                                size="sm" 
                                                onClick={() => handleTogglePin(news)} 
                                                className={`p-2 h-8 w-8 transition-all cursor-pointer ${
                                                    isPinned 
                                                        ? 'text-amber-500 hover:text-amber-600 bg-amber-50 dark:bg-amber-950/40' 
                                                        : 'text-muted-foreground hover:text-amber-500 hover:bg-muted'
                                                }`}
                                                title={isPinned ? "คลิกเพื่อถอนหมุดข่าวนี้" : "คลิกเพื่อปักหมุดข่าวนี้ให้อยู่บนสุด"}
                                            >
                                                <Pin size={16} className={isPinned ? "fill-amber-500 rotate-45 text-amber-500" : ""} />
                                            </Button>
                                            <Button variant="ghost" size="sm" onClick={() => handleOpenModal(news)} className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 p-2 h-8 w-8 cursor-pointer">
                                                <Edit size={16} />
                                            </Button>
                                            <Button variant="ghost" size="sm" onClick={() => { setSelectedNews(news); setIsDeleteDialogOpen(true); }} className="text-red-600 hover:text-red-700 hover:bg-red-50 p-2 h-8 w-8 cursor-pointer">
                                                <Trash2 size={16} />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* CREATE / EDIT MODAL */}
            <Dialog open={isModalOpen} onOpenChange={(open) => {
                setIsModalOpen(open);
                if (!open) {
                    setSelectedNews(null);
                    setUploading(false);
                    setUploadStatus('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                }
            }}>
                <DialogContent className="sm:max-w-3xl max-h-[92vh] overflow-y-auto text-left">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">{selectedNews ? 'แก้ไขข่าวประกาศ' : 'เพิ่มข่าวประกาศใหม่'}</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="title" className="font-semibold text-xs sm:text-sm flex items-center justify-between">
                                <span>หัวข้อข่าว</span>
                                <span className="text-[11px] font-normal text-muted-foreground">(ไม่บังคับกรอก — ระบบจะถามยืนยันหากเว้นว่าง)</span>
                            </Label>
                            <Input id="title" value={formData.title} onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))} placeholder="ใส่หัวข้อข่าวที่นี่" />
                        </div>

                        {/* ADVANCED CATEGORY & SUBCATEGORY SELECTOR */}
                        <div className="rounded-2xl border border-border p-4 bg-muted/20 space-y-3.5 ">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                                <Label className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                                    <Tag size={15} className="text-[#8b0000]" />
                                    <span>หมวดหมู่และหมวดหมู่ย่อย</span>
                                </Label>
                                {/* Live Category Preview Pill */}
                                <div className="flex items-center gap-1.5 text-[11px] flex-wrap">
                                    <span className="text-muted-foreground font-medium">พรีวิวแท็ก:</span>
                                    {isPinned && (
                                        <span className="bg-amber-500 text-slate-950 font-bold px-1.5 py-0.5 rounded text-[10px] flex items-center gap-0.5 shadow-xs">
                                            <Pin size={9} className="fill-current rotate-45" /> ปักหมุด
                                        </span>
                                    )}
                                    {(() => {
                                        const mainMeta = getCategoryDisplayMeta(mainCategory);
                                        const MainIcon = mainMeta.icon;
                                        return (
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold shadow-xs ${mainMeta.solidBadgeClass}`}>
                                                <MainIcon size={12} className="shrink-0" />
                                                <span>{mainCategory}</span>
                                            </span>
                                        );
                                    })()}
                                    {subCategory.trim() && (
                                        <span className="px-2 py-0.5 rounded-full font-medium bg-slate-200 dark:bg-slate-700 text-foreground border border-border">
                                            {subCategory.trim()}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* 1. Main Category Choice */}
                            <div>
                                <span className="text-xs font-semibold text-muted-foreground block mb-1.5">1. เลือกหมวดหมู่หลัก (Main Category):</span>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    {MAIN_CATEGORIES.map((cat) => {
                                        const meta = getCategoryDisplayMeta(cat);
                                        const isSelected = mainCategory === cat;
                                        const CategoryIcon = meta.icon;
                                        return (
                                            <button
                                                key={cat}
                                                type="button"
                                                onClick={() => {
                                                    setMainCategory(cat);
                                                    if (!PRESET_SUBCATEGORIES[cat].includes(subCategory)) {
                                                        setSubCategory(PRESET_SUBCATEGORIES[cat][0]);
                                                    }
                                                }}
                                                className={`p-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-between transition-all cursor-pointer ${
                                                    isSelected
                                                        ? meta.activeButtonClass
                                                        : 'bg-background hover:bg-muted text-foreground border-border'
                                                }`}
                                            >
                                                <span className="flex items-center gap-2.5 min-w-0">
                                                    <CategoryIcon size={16} className="shrink-0" />
                                                    <span className="text-left min-w-0">
                                                        <span className="block font-bold truncate">{cat}</span>
                                                        <span className="block text-[10px] font-normal opacity-85 line-clamp-1">{meta.description}</span>
                                                    </span>
                                                </span>
                                                {isSelected && <CheckCircle2 size={16} className="shrink-0 ml-1" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 2. Subcategory (Custom text + Preset Suggestions) */}
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-xs font-semibold text-muted-foreground">2. ระบุหรือแก้ไขหมวดหมู่ย่อย (Subcategory):</span>
                                    {subCategory && (
                                        <button
                                            type="button"
                                            onClick={() => setSubCategory('')}
                                            className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer underline"
                                        >
                                            ล้างค่าหมวดหมู่ย่อย
                                        </button>
                                    )}
                                </div>
                                <Input
                                    value={subCategory}
                                    onChange={(e) => setSubCategory(e.target.value)}
                                    placeholder={
                                        mainCategory === 'ข่าวประชาสัมพันธ์'
                                            ? "เช่น รับสมัครนักศึกษา, ประกาศวิทยาลัย, วิชาการและหลักสูตร..."
                                            : mainCategory === 'ข่าวกิจกรรมวิทยาลัย'
                                            ? "เช่น กิจกรรมและสานสัมพันธ์, โครงการฝึกทักษะวิชาชีพ..."
                                            : "เช่น ข่าวทั่วไป, สาระน่ารู้, เรื่องเล่าชาว P-BAC..."
                                    }
                                    className="text-xs sm:text-sm mb-2 "
                                />

                                {/* Suggestion Chips */}
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[11px] text-muted-foreground font-medium">คำแนะนำหมวดหมู่ย่อย:</span>
                                    {PRESET_SUBCATEGORIES[mainCategory].map(preset => (
                                        <button
                                            key={preset}
                                            type="button"
                                            onClick={() => setSubCategory(preset)}
                                            className={`text-[11px] px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer flex items-center gap-1 ${
                                                subCategory === preset
                                                    ? 'bg-[#8b0000] text-white shadow-xs font-bold'
                                                    : 'bg-background border border-border hover:bg-muted text-foreground hover:border-foreground/30'
                                            }`}
                                        >
                                            {subCategory === preset && <Check size={11} />}
                                            <span>{preset}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* 3. Pin to top checkbox */}
                            <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                                <label className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-semibold select-none">
                                    <input
                                        type="checkbox"
                                        checked={isPinned}
                                        onChange={(e) => setIsPinned(e.target.checked)}
                                        className="w-4 h-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500 "
                                    />
                                    <span className="flex items-center gap-1.5">
                                        <Pin size={14} className="text-amber-500 fill-amber-500 rotate-45" />
                                        <span>ปักหมุดข่าวนี้ไว้บนสุด (Featured Announcement)</span>
                                    </span>
                                </label>
                                <span className="text-[11px] text-muted-foreground">จะแสดงเป็นลำดับแรกเสมอ</span>
                            </div>
                        </div>

                        {/* ADVANCED MULTI-MEDIA UPLOAD & GALLERY SECTION */}
                        <div className="space-y-4 rounded-2xl border border-border p-4 sm:p-5 bg-muted/20 ">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                                <div className="space-y-0.5">
                                    <Label className="text-sm font-bold flex items-center gap-1.5">
                                        <Sparkles size={16} className="text-[#8b0000]" />
                                        <span>คลังสื่อประกอบข่าว (รูปภาพหลายไฟล์ & ลิงก์วิดีโอ YouTube)</span>
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        อัปโหลดรูปภาพได้หลายไฟล์พร้อมกัน (ระบบย่อ/บีบอัดอัตโนมัติ) และใช้ลิงก์ YouTube สำหรับคลิปวิดีโอ
                                    </p>
                                </div>
                                
                                {/* Tab Switcher */}
                                <div className="inline-flex p-0.5 bg-muted rounded-lg border text-xs">
                                    <button
                                        type="button"
                                        onClick={() => setMediaTab('upload')}
                                        className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                                            mediaTab === 'upload' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        อัปโหลดไฟล์จากเครื่อง
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMediaTab('url')}
                                        className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                                            mediaTab === 'url' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        เพิ่มลิงก์ YouTube / URL
                                    </button>
                                </div>
                            </div>

                            {/* ACTIVE MEDIA PREVIEW (16:9 Video & Full Images) */}
                            {mediaItems.length > 0 && mediaItems[activePreviewIndex] && (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <span>กำลังพรีวิวสื่อที่ {activePreviewIndex + 1} จาก {mediaItems.length}</span>
                                            {mediaItems[activePreviewIndex].isCover && (
                                                <span className="bg-[#8b0000] text-white px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1">
                                                    <Star size={10} className="fill-current" /> ภาพปกหลัก
                                                </span>
                                            )}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            {!mediaItems[activePreviewIndex].isCover && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleSetCover(activePreviewIndex)}
                                                    className="text-xs text-[#8b0000] hover:underline flex items-center gap-1 font-bold cursor-pointer"
                                                >
                                                    <Star size={12} /> ตั้งเป็นภาพปก
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteMediaItem(activePreviewIndex)}
                                                className="text-xs text-red-600 hover:text-red-700 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                                            >
                                                <Trash2 size={12} /> ลบสื่อนี้
                                            </button>
                                        </div>
                                    </div>

                                    {/* Real 16:9 Aspect Video / HD Image Preview */}
                                    <MediaDisplay
                                        src={mediaItems[activePreviewIndex].url}
                                        mode="preview"
                                        alt="Active Preview"
                                    />
                                </div>
                            )}

                            {/* UPLOAD / ADD MEDIA ACTIONS */}
                            {mediaTab === 'upload' ? (
                                <div className="space-y-3">
                                    <label className="block">
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            multiple
                                            accept="image/*,.gif,.webp,.svg,.png,.jpg,.jpeg,.bmp,.avif,.apng"
                                            className="hidden "
                                            disabled={uploading}
                                            onChange={async (e) => {
                                                const files = Array.from(e.target.files || []);
                                                if (files.length === 0) return;

                                                setUploading(true);
                                                let uploadedCount = 0;
                                                const newItems: AdminMediaItem[] = [];

                                                for (let i = 0; i < files.length; i++) {
                                                    const file = files[i];
                                                    const lowerName = file.name.toLowerCase();
                                                    const isGif = file.type === 'image/gif' || lowerName.endsWith('.gif');
                                                    const isSvg = file.type === 'image/svg+xml' || lowerName.endsWith('.svg');
                                                    const isVideoFile =
                                                        file.type.startsWith('video/') ||
                                                        /\.(mp4|webm|mov|m4v|avi|mkv|ogg|flv|3gp|wmv)$/i.test(lowerName);
                                                    const isImageFile =
                                                        file.type.startsWith('image/') ||
                                                        /\.(gif|webp|svg|png|jpe?g|bmp|avif|apng)$/i.test(lowerName);

                                                    // Direct video uploads to Supabase Storage burn through the egress quota.
                                                    if (isVideoFile) {
                                                        toast({
                                                            title: `ไม่รองรับการอัปโหลดวิดีโอ (${file.name})`,
                                                            description: 'กรุณาอัปโหลดคลิปขึ้น YouTube แล้วเพิ่มเป็นลิงก์ในแท็บ "เพิ่มลิงก์ YouTube / URL" แทน',
                                                            variant: 'destructive',
                                                        });
                                                        continue;
                                                    }
                                                    if (!isImageFile) {
                                                        toast({
                                                            title: `ไม่รองรับไฟล์ประเภทนี้ (${file.name})`,
                                                            description: 'รองรับเฉพาะไฟล์รูปภาพและ GIF เท่านั้น สำหรับวิดีโอกรุณาใช้ลิงก์ YouTube',
                                                            variant: 'destructive',
                                                        });
                                                        continue;
                                                    }

                                                    // Check file size against 50MB storage limit
                                                    const MAX_STORAGE_SIZE = 50 * 1024 * 1024;
                                                    if (file.size > MAX_STORAGE_SIZE) {
                                                        const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
                                                        toast({
                                                            title: `ไฟล์ขนาดใหญ่เกินไป (${file.name})`,
                                                            description: `ไฟล์มีขนาด ${sizeMb} MB เกินขีดจำกัดเซิร์ฟเวอร์ (สูงสุดไม่เกิน 50 MB) แนะนำให้ย่อขนาดไฟล์`,
                                                            variant: 'destructive',
                                                        });
                                                        continue;
                                                    }

                                                    setUploadStatus(`กำลังเตรียมไฟล์ (${i + 1}/${files.length}): ${file.name}...`);

                                                    try {
                                                        let uploadFile: File = file;
                                                        let uploadMimeType = file.type || '';

                                                        if (isGif) {
                                                            setUploadStatus(`กำลังเตรียมภาพเคลื่อนไหว GIF (${i + 1}/${files.length})...`);
                                                            uploadFile = file; // Preserve 100% animation frames
                                                            uploadMimeType = 'image/gif';
                                                        } else if (isSvg) {
                                                            setUploadStatus(`กำลังเตรียมภาพเวกเตอร์ SVG (${i + 1}/${files.length})...`);
                                                            uploadFile = file; // Preserve 100% vector paths
                                                            uploadMimeType = 'image/svg+xml';
                                                        } else {
                                                            setUploadStatus(`กำลังย่อและบีบอัดภาพอัตโนมัติ (${i + 1}/${files.length})...`);
                                                            try {
                                                                const optimized = await optimizeImageForUpload(file, 'news');
                                                                uploadFile = optimized.file;
                                                                uploadMimeType = optimized.mimeType;
                                                            } catch (compErr) {
                                                                uploadFile = file;
                                                                uploadMimeType = file.type || '';
                                                            }
                                                        }

                                                        const fileExt = isGif
                                                            ? 'gif'
                                                            : isSvg
                                                                ? 'svg'
                                                                : (getFileExtension(uploadFile.name) || 'jpg');
                                                        const fileName = `news/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
                                                        const contentType = uploadMimeType || undefined;

                                                        const { error: uploadError } = await supabase.storage
                                                            .from('applications')
                                                            .upload(fileName, uploadFile, {
                                                                cacheControl: PUBLIC_MEDIA_CACHE_CONTROL,
                                                                upsert: false,
                                                                contentType
                                                            });

                                                        if (uploadError) throw uploadError;

                                                        const { data: { publicUrl } } = supabase.storage
                                                            .from('applications')
                                                            .getPublicUrl(fileName);

                                                        const info = detectMediaType(publicUrl);
                                                        newItems.push({
                                                            id: `media-${Date.now()}-${i}`,
                                                            url: publicUrl,
                                                            type: info.type as any,
                                                            isCover: mediaItems.length === 0 && i === 0,
                                                            isGif: isGif || info.isGif,
                                                        });
                                                        uploadedCount++;
                                                    } catch (err: any) {
                                                        console.error('File upload error:', err);
                                                        toast({
                                                            title: `อัปโหลดไฟล์ไม่สำเร็จ (${file.name})`,
                                                            description: err.message || 'เกิดข้อผิดพลาดในการอัปโหลด',
                                                            variant: 'destructive',
                                                        });
                                                    }
                                                }

                                                if (newItems.length > 0) {
                                                    setMediaItems(prev => [...prev, ...newItems]);
                                                    toast({
                                                        title: 'อัปโหลดสำเร็จ',
                                                        description: `อัปโหลดสื่อสำเร็จ ${uploadedCount} ไฟล์เรียบร้อยแล้ว`,
                                                    });
                                                }

                                                setUploading(false);
                                                setUploadStatus('');
                                                if (fileInputRef.current) fileInputRef.current.value = '';
                                            }}
                                        />
                                        <div className="flex flex-col items-center justify-center gap-2 p-5 border-2 border-dashed border-border rounded-xl hover:border-[#8b0000] hover:bg-muted/40 cursor-pointer transition-all text-center ">
                                            {uploading ? (
                                                <div className="flex flex-col items-center gap-2 py-2">
                                                    <Loader2 className="animate-spin text-[#8b0000]" size={28} />
                                                    <span className="text-sm font-semibold text-foreground">{uploadStatus}</span>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="w-12 h-12 rounded-full bg-[#8b0000]/10 text-[#8b0000] flex items-center justify-center">
                                                        <ImagePlus size={24} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-foreground">
                                                            {mediaItems.length > 0 ? '+ คลิกเพื่อเลือกรูปภาพหรือไฟล์ GIF เพิ่ม (เลือกหลายไฟล์ได้)' : 'คลิกเพื่อเลือกไฟล์รูปภาพหรือภาพเคลื่อนไหว GIF (เลือกหลายไฟล์ได้)'}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground mt-1">
                                                            รองรับ: ภาพเคลื่อนไหว .GIF, .WEBP, .PNG, .JPG (ย่อ/บีบอัดอัตโนมัติ), .SVG, .APNG
                                                        </p>
                                                        <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
                                                            วิดีโอ: กรุณาอัปโหลดคลิปขึ้น YouTube แล้วเพิ่มเป็นลิงก์ในแท็บ “เพิ่มลิงก์ YouTube / URL” เพื่อประหยัด bandwidth ของเซิร์ฟเวอร์
                                                        </p>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </label>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <div className="flex gap-2">
                                        <Input
                                            placeholder="วางลิงก์ YouTube (https://youtu.be/...) หรือ URL รูปภาพ ที่นี่..."
                                            value={urlInput}
                                            onChange={(e) => setUrlInput(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleAddUrl();
                                                }
                                            }}
                                            className="font-mono text-xs "
                                        />
                                        <Button
                                            type="button"
                                            onClick={handleAddUrl}
                                            disabled={!urlInput.trim()}
                                            className="bg-[#8b0000] hover:bg-[#700000] text-white shrink-0 text-xs font-bold"
                                        >
                                            + เพิ่มสื่อ
                                        </Button>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        เคล็ดลับ: วางลิงก์คลิปวิดีโอจาก YouTube หรือ YouTube Shorts ได้ไม่จำกัดจำนวน (ไม่รองรับลิงก์ไฟล์วิดีโอโดยตรง) และสำหรับโพสต์ Facebook หลายภาพสามารถวาง Embed Code ในช่อง Facebook Embed Code ด้านล่างได้
                                    </p>
                                </div>
                            )}

                            {/* MULTI-MEDIA GALLERY THUMBNAIL LIST */}
                            {mediaItems.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-border">
                                    <div className="flex items-center justify-between text-xs font-bold">
                                        <span>รายการสื่อในอัลบั้มข่าวนี้ ({mediaItems.length} รายการ):</span>
                                        <span className="text-muted-foreground font-normal">คลิกรูปเพื่อเลือกพรีวิว</span>
                                    </div>

                                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                                        {mediaItems.map((item, idx) => (
                                            <div
                                                key={item.id || idx}
                                                onClick={() => setActivePreviewIndex(idx)}
                                                className={`relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition-all group ${
                                                    idx === activePreviewIndex
                                                        ? 'border-[#8b0000] ring-2 ring-[#8b0000]/30 shadow-md'
                                                        : 'border-border hover:border-foreground/40'
                                                } `}
                                            >
                                                {/* Thumbnail preview */}
                                                {item.type === 'video' || item.type === 'youtube' ? (
                                                    <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center text-white">
                                                        <Film size={20} className="text-[#8b0000]" />
                                                        <span className="text-[9px] mt-1 font-mono uppercase">{item.type}</span>
                                                    </div>
                                                ) : (
                                                    <img
                                                        src={withBase(item.url)}
                                                        alt={`Media ${idx + 1}`}
                                                        loading={idx === activePreviewIndex ? 'eager' : 'lazy'}
                                                        decoding="async"
                                                        className="w-full h-full object-cover"
                                                    />
                                                )}

                                                {/* Cover Badge */}
                                                {item.isCover && (
                                                    <div className="absolute top-1 left-1 bg-[#8b0000] text-white p-0.5 rounded shadow text-[9px] font-bold " title="ภาพปกหลัก">
                                                        <Star size={10} className="fill-current" />
                                                    </div>
                                                )}

                                                {/* GIF Badge */}
                                                {item.isGif && (
                                                    <div className="absolute bottom-1 left-1 bg-purple-600 text-white px-1 py-0.2 rounded text-[8px] font-black shadow tracking-wider ">
                                                        GIF
                                                    </div>
                                                )}

                                                {/* Delete Button */}
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDeleteMediaItem(idx);
                                                    }}
                                                    className="absolute top-1 right-1 bg-red-600/90 hover:bg-red-700 text-white p-1 rounded-md shadow opacity-0 group-hover:opacity-100 transition-opacity "
                                                    title="ลบออกจากอัลบั้ม"
                                                >
                                                    <XIcon size={11} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* CONTENT */}
                        <div className="space-y-1.5">
                            <Label htmlFor="content" className="font-semibold text-xs sm:text-sm flex items-center justify-between">
                                <span>เนื้อหาข่าว</span>
                                <span className="text-[11px] font-normal text-muted-foreground">(ไม่บังคับกรอก)</span>
                            </Label>
                            <Textarea id="content" value={formData.content} onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))} placeholder="รายละเอียดข่าวสาร..." className="min-h-[140px] " />
                        </div>

                        {/* FACEBOOK EMBED */}
                        <div className="space-y-1.5">
                            <Label htmlFor="facebook_embed" className="font-semibold text-xs sm:text-sm flex items-center justify-between">
                                <span>Facebook Embed Code (โพสต์ Facebook)</span>
                                <span className="text-xs text-muted-foreground font-normal">(ไม่จำเป็น — ช่วยลด bandwidth สำหรับโพสต์หลายภาพ)</span>
                            </Label>
                            <Textarea
                                id="facebook_embed"
                                value={formData.facebook_embed}
                                onChange={(e) => setFormData(prev => ({ ...prev, facebook_embed: e.target.value }))}
                                placeholder='วาง Embed Code จาก Facebook ที่นี่ เช่น <iframe src="https://www.facebook.com/plugins/post.php?..." ...'
                                className="min-h-[70px] font-mono text-xs "
                            />
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                            <input
                                type="checkbox"
                                id="is_published"
                                checked={formData.is_published}
                                onChange={(e) => setFormData(prev => ({ ...prev, is_published: e.target.checked }))}
                                className="w-4 h-4 rounded border-gray-300 text-[#8b0000] focus:ring-[#8b0000] "
                            />
                            <Label htmlFor="is_published" className="cursor-pointer text-sm font-semibold">เผยแพร่ข่าวนี้ทันที</Label>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => {
                            setIsModalOpen(false);
                            setSelectedNews(null);
                        }}>ยกเลิก</Button>
                        <Button onClick={handleSave} disabled={saving} className="bg-[#8b0000] hover:bg-[#700000] text-white">
                            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            {selectedNews ? 'บันทึกการแก้ไข' : 'เพิ่มข่าวประกาศ'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* MISSING FIELDS CONFIRMATION WARNING DIALOG */}
            <Dialog open={isMissingConfirmOpen} onOpenChange={setIsMissingConfirmOpen}>
                <DialogContent className="sm:max-w-md text-left">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold">
                            <AlertTriangle className="w-5 h-5 shrink-0" />
                            <span>แจ้งเตือน: ยังไม่ได้กรอกข้อมูลบางส่วน</span>
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2 text-sm">
                        <p className="text-muted-foreground">
                            คุณยังไม่ได้กรอกข้อมูลในช่องต่อไปนี้:
                        </p>
                        <ul className="space-y-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                            {missingFieldsList.map((field) => (
                                <li key={field} className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-medium">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                                    <span>{field}</span>
                                </li>
                            ))}
                        </ul>
                        <p className="text-foreground font-medium">
                            แน่ใจหรือไม่ว่าจะบันทึกข่าวสารนี้โดยไม่กรอกข้อมูลข้างต้น?
                        </p>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsMissingConfirmOpen(false)}
                            disabled={saving}
                        >
                            กลับไปกรอกเพิ่มเติม
                        </Button>
                        <Button
                            type="button"
                            onClick={executeSave}
                            disabled={saving}
                            className="bg-amber-700 hover:bg-amber-800 text-white font-semibold"
                        >
                            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            แน่ใจ, บันทึกเลย
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* DELETE MODAL */}
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>ยืนยันการลบ</DialogTitle>
                    </DialogHeader>
                    <p className="text-muted-foreground text-sm">คุณต้องการลบข่าวประกาศ "{selectedNews?.title}" ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>ยกเลิก</Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={saving}>
                            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            ลบข่าวประกาศ
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* QUICK CATEGORY EDIT DIALOG */}
            <Dialog open={quickEditNews !== null} onOpenChange={(open) => {
                if (!open) setQuickEditNews(null);
            }}>
                <DialogContent className="sm:max-w-md text-left">
                    <DialogHeader>
                        <DialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                            <Tag className="text-[#8b0000]" size={18} />
                            <span>แก้ไขหมวดหมู่ข่าวสารด่วน</span>
                        </DialogTitle>
                    </DialogHeader>

                    {quickEditNews && (
                        <div className="space-y-4 py-2">
                            <div className="p-3 bg-muted/40 rounded-xl border border-border ">
                                <span className="text-[11px] font-semibold text-muted-foreground block mb-0.5">หัวข้อข่าว:</span>
                                <p className="text-xs sm:text-sm font-bold text-foreground line-clamp-2">{quickEditNews.title}</p>
                            </div>

                            {/* 1. Main Category */}
                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold text-muted-foreground">1. หมวดหมู่หลัก:</Label>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    {MAIN_CATEGORIES.map((cat) => {
                                        const meta = getCategoryDisplayMeta(cat);
                                        const isSelected = quickMainCat === cat;
                                        const CategoryIcon = meta.icon;
                                        return (
                                            <button
                                                key={cat}
                                                type="button"
                                                onClick={() => {
                                                    setQuickMainCat(cat);
                                                    if (!PRESET_SUBCATEGORIES[cat].includes(quickSubCat)) {
                                                        setQuickSubCat(PRESET_SUBCATEGORIES[cat][0]);
                                                    }
                                                }}
                                                className={`p-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                                    isSelected
                                                        ? meta.solidBadgeClass + ' border-transparent shadow-sm'
                                                        : 'bg-background hover:bg-muted text-foreground border-border'
                                                }`}
                                            >
                                                <CategoryIcon size={13} className="shrink-0" />
                                                <span>{meta.shortLabel}</span>
                                                {isSelected && <Check size={13} />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 2. Sub Category */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs font-semibold text-muted-foreground">2. หมวดหมู่ย่อย (ระบุเองหรือเลือกด้านล่าง):</Label>
                                    {quickSubCat && (
                                        <button
                                            type="button"
                                            onClick={() => setQuickSubCat('')}
                                            className="text-[10px] text-muted-foreground hover:text-foreground cursor-pointer underline"
                                        >
                                            ล้างค่า
                                        </button>
                                    )}
                                </div>
                                <Input
                                    value={quickSubCat}
                                    onChange={(e) => setQuickSubCat(e.target.value)}
                                    placeholder="พิมพ์ระบุหมวดหมู่ย่อย..."
                                    className="text-xs sm:text-sm "
                                />

                                <div className="flex items-center gap-1 flex-wrap pt-1">
                                    {PRESET_SUBCATEGORIES[quickMainCat].map(sub => (
                                        <button
                                            key={sub}
                                            type="button"
                                            onClick={() => setQuickSubCat(sub)}
                                            className={`text-[10px] px-2 py-0.5 rounded-md font-medium transition-all cursor-pointer ${
                                                quickSubCat === sub
                                                    ? 'bg-[#8b0000] text-white shadow-xs font-bold'
                                                    : 'bg-background border border-border hover:bg-muted text-foreground'
                                            }`}
                                        >
                                            {sub}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* 3. Pin Toggle */}
                            <label className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-semibold select-none pt-2 border-t border-border">
                                <input
                                    type="checkbox"
                                    checked={quickIsPinned}
                                    onChange={(e) => setQuickIsPinned(e.target.checked)}
                                    className="w-4 h-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500 "
                                />
                                <span className="flex items-center gap-1.5">
                                    <Pin size={13} className="text-amber-500 fill-amber-500 rotate-45" />
                                    <span>ปักหมุดข่าวนี้ไว้บนสุด</span>
                                </span>
                            </label>
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="outline" size="sm" onClick={() => setQuickEditNews(null)}>ยกเลิก</Button>
                        <Button size="sm" onClick={handleSaveQuickCategory} disabled={saving} className="bg-[#8b0000] hover:bg-[#700000] text-white">
                            {saving && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                            บันทึกหมวดหมู่
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
};

export default AdminNews;
