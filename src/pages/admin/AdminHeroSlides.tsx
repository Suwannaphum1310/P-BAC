import React, { useEffect, useRef, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import MediaDisplay from '@/components/MediaDisplay';
import { withBase } from '@/utils/basePath';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Eye,
  EyeOff,
  Facebook,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Layers3,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
  Youtube,
  type LucideIcon,
} from 'lucide-react';
import {
  heroSlideService,
  type HeroMediaItem,
  type HeroSlide,
  type HeroTransition,
} from '@/services/heroSlideService';
import { detectMediaType } from '@/utils/mediaUtils';

type StatusFilter = 'all' | 'published' | 'draft';
type SectionTab = 'slides' | 'media';
type MediaKind = ReturnType<typeof detectMediaType>['type'];

interface SlideForm {
  title_th: string;
  title_en: string;
  subtitle_th: string;
  subtitle_en: string;
  button_label_th: string;
  button_label_en: string;
  button_url: string;
  media_url: string;
  display_order: number | string;
  duration_ms: number | string;
  transition: HeroTransition;
  is_published: boolean;
}

type DeleteTarget =
  | { type: 'slide'; slide: HeroSlide }
  | { type: 'media'; media: HeroMediaItem };

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const MEDIA_ACCEPT = 'image/*,.gif,.webp,.svg,.png,.jpg,.jpeg,.bmp,.avif,.apng';

const EMPTY_FORM: SlideForm = {
  title_th: '',
  title_en: '',
  subtitle_th: '',
  subtitle_en: '',
  button_label_th: '',
  button_label_en: '',
  button_url: '',
  media_url: '',
  display_order: 1,
  duration_ms: 6500,
  transition: 'fade',
  is_published: true,
};

const clampDuration = (value: number | string): number =>
  Math.min(30000, Math.max(2500, Number(value) || 6500));

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : '';

const formatBytes = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return '-';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (value?: string): string => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('th-TH');
};

const getYoutubeId = (url: string): string | null => {
  const match = url.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i
  );
  return match?.[1] || null;
};

const MEDIA_LABELS: Record<MediaKind, { label: string; Icon: LucideIcon; className: string }> = {
  image: {
    label: 'รูปภาพ',
    Icon: ImageIcon,
    className: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
  },
  video: {
    label: 'วิดีโอ',
    Icon: Film,
    className: 'bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300',
  },
  youtube: {
    label: 'YouTube',
    Icon: Youtube,
    className: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300',
  },
  facebook_embed: {
    label: 'Facebook',
    Icon: Facebook,
    className: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300',
  },
};

const MediaTypeBadge = ({ url }: { url: string }) => {
  const info = detectMediaType(url);
  const meta = MEDIA_LABELS[info.type];
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.className}`}>
      <Icon size={11} />
      {meta.label}
    </span>
  );
};

/** Small thumbnail used in slide rows and the media library. */
const MediaThumb = ({
  src,
  type,
  alt,
  className = 'h-28',
}: {
  src: string;
  type: MediaKind;
  alt: string;
  className?: string;
}) => {
  if (!src) {
    return (
      <div className={`${className} w-full flex flex-col items-center justify-center gap-1 bg-muted text-muted-foreground`}>
        <ImageIcon size={22} />
        <span className="text-[10px] font-medium">ไม่มีสื่อ</span>
      </div>
    );
  }

  if (type === 'facebook_embed') {
    return (
      <div className={`${className} w-full flex flex-col items-center justify-center gap-1 bg-blue-950/80 text-blue-300`}>
        <Facebook size={22} />
        <span className="text-[10px] font-bold">Facebook Embed</span>
      </div>
    );
  }

  if (type === 'video') {
    // Existing stored videos stay supported, but admin thumbnails never fetch
    // video metadata/bytes from Storage; preview loads only when explicitly opened.
    return (
      <div className={`${className} w-full overflow-hidden bg-slate-950 flex flex-col items-center justify-center gap-1 text-white/85`}>
        <Film size={24} />
        <span className="text-[10px] font-bold">วิดีโอ (เปิดพรีวิวเพื่อเล่น)</span>
      </div>
    );
  }

  const youtubeId = type === 'youtube' ? getYoutubeId(src) : null;
  const imageSrc = youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : withBase(src);

  return (
    <div className={`${className} relative w-full overflow-hidden bg-muted`}>
      <ImageIcon size={22} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-muted-foreground/40" />
      <img
        src={imageSrc}
        alt={alt}
        loading="lazy"
        className="relative h-full w-full object-cover"
        onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    </div>
  );
};

export default function AdminHeroSlides() {
  const [section, setSection] = useState<SectionTab>('slides');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  const [mediaItems, setMediaItems] = useState<HeroMediaItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [libraryUploading, setLibraryUploading] = useState(false);
  const [libraryUploadStatus, setLibraryUploadStatus] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);
  const [form, setForm] = useState<SlideForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [mediaTab, setMediaTab] = useState<'upload' | 'url'>('upload');
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');

  const [confirmDelete, setConfirmDelete] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const dialogFileRef = useRef<HTMLInputElement>(null);
  const libraryFileRef = useRef<HTMLInputElement>(null);

  const loadSlides = async () => {
    setLoading(true);
    try {
      const data = await heroSlideService.getSlides();
      setSlides([...data].sort((a, b) => a.display_order - b.display_order));
    } catch (error) {
      console.error('Error loading hero slides:', error);
      toast.error('ไม่สามารถโหลดข้อมูลสไลด์ได้', { description: errorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  const loadMedia = async () => {
    setMediaLoading(true);
    try {
      setMediaItems(await heroSlideService.listMedia());
    } catch (error) {
      console.error('Error loading hero media:', error);
      toast.error('ไม่สามารถโหลดคลังสื่อได้', { description: errorMessage(error) });
    } finally {
      setMediaLoading(false);
    }
  };

  useEffect(() => {
    loadSlides();
  }, []);

  useEffect(() => {
    if (section === 'media' && mediaItems.length === 0) {
      loadMedia();
    }
    // Refresh is also triggered manually after uploads/deletes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  const nextOrder = slides.length > 0 ? Math.max(...slides.map((slide) => slide.display_order)) + 1 : 1;

  const filteredSlides = slides.filter((slide) => {
    const statusMatch =
      statusFilter === 'all' ||
      (statusFilter === 'published' ? slide.is_published : !slide.is_published);
    if (!statusMatch) return false;

    const query = searchTerm.trim().toLowerCase();
    if (!query) return true;
    return [
      slide.title_th,
      slide.title_en,
      slide.subtitle_th,
      slide.subtitle_en,
      slide.media_url,
    ].some((value) => (value || '').toLowerCase().includes(query));
  });

  const resetUploadState = () => {
    setUploading(false);
    setUploadStatus('');
    setUrlInput('');
    if (dialogFileRef.current) dialogFileRef.current.value = '';
  };

  const openCreate = (mediaUrl = '') => {
    setEditingSlide(null);
    setForm({ ...EMPTY_FORM, media_url: mediaUrl, display_order: nextOrder });
    setMediaTab(mediaUrl ? 'url' : 'upload');
    resetUploadState();
    setUrlInput(mediaUrl);
    setModalOpen(true);
  };

  const openEdit = (slide: HeroSlide) => {
    setEditingSlide(slide);
    setForm({
      title_th: slide.title_th || '',
      title_en: slide.title_en || '',
      subtitle_th: slide.subtitle_th || '',
      subtitle_en: slide.subtitle_en || '',
      button_label_th: slide.button_label_th || '',
      button_label_en: slide.button_label_en || '',
      button_url: slide.button_url || '',
      media_url: slide.media_url || '',
      display_order: slide.display_order,
      duration_ms: slide.duration_ms,
      transition: slide.transition,
      is_published: slide.is_published,
    });
    setMediaTab('upload');
    resetUploadState();
    setModalOpen(true);
  };

  const handleDialogUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isVideoFile =
      file.type.startsWith('video/') ||
      /\.(mp4|webm|ogg|mov|m4v|mkv|avi|flv|3gp|wmv)$/i.test(lowerName);
    if (isVideoFile) {
      toast.error('ไม่รองรับการอัปโหลดวิดีโอโดยตรง', {
        description: 'กรุณาอัปโหลดคลิปขึ้น YouTube แล้วใช้แท็บ “ใส่ลิงก์ URL” เพื่อประหยัด bandwidth ของเซิร์ฟเวอร์',
      });
      event.target.value = '';
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error('ไฟล์ใหญ่เกิน 50 MB', { description: 'กรุณาเลือกไฟล์ที่เล็กลงแล้วลองอีกครั้ง' });
      event.target.value = '';
      return;
    }

    setUploading(true);
    setUploadStatus(`กำลังอัปโหลด ${file.name}...`);
    try {
      const item = await heroSlideService.uploadMedia(file);
      setForm((prev) => ({ ...prev, media_url: item.url }));
      setUrlInput('');
      setMediaTab('url');
      toast.success('อัปโหลดสื่อสำเร็จ', { description: file.name });
    } catch (error) {
      console.error('Hero media upload error:', error);
      toast.error('อัปโหลดสื่อไม่สำเร็จ', { description: errorMessage(error) || 'เกิดข้อผิดพลาดในการอัปโหลด' });
    } finally {
      setUploading(false);
      setUploadStatus('');
      event.target.value = '';
    }
  };

  const handleAddUrl = () => {
    const cleanUrl = urlInput.trim();
    if (!cleanUrl) {
      toast.error('กรุณาใส่ลิงก์ URL ก่อน');
      return;
    }
    const mediaType = detectMediaType(cleanUrl).type;
    if (mediaType === 'video') {
      toast.error('ไม่รองรับลิงก์ไฟล์วิดีโอโดยตรง', {
        description: 'กรุณาใช้ลิงก์ YouTube หรือ YouTube Shorts สำหรับสไลด์วิดีโอ เพื่อลดการใช้ bandwidth ของเซิร์ฟเวอร์',
      });
      return;
    }
    setForm((prev) => ({ ...prev, media_url: cleanUrl }));
    toast.success('เพิ่มลิงก์แล้ว', { description: `ตรวจพบประเภทสื่อ: ${MEDIA_LABELS[mediaType].label}` });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const mediaUrl = form.media_url.trim();
    if (!mediaUrl) {
      toast.error('กรุณาอัปโหลดไฟล์หรือใส่ลิงก์ URL ของสื่อก่อนบันทึก');
      return;
    }

    const payload: Partial<HeroSlide> & { media_url: string } = {
      media_url: mediaUrl,
      title_th: form.title_th.trim() || null,
      title_en: form.title_en.trim() || null,
      subtitle_th: form.subtitle_th.trim() || null,
      subtitle_en: form.subtitle_en.trim() || null,
      button_label_th: form.button_label_th.trim() || null,
      button_label_en: form.button_label_en.trim() || null,
      button_url: form.button_url.trim() || null,
      display_order: Math.max(1, Math.floor(Number(form.display_order) || nextOrder)),
      duration_ms: clampDuration(form.duration_ms),
      transition: form.transition,
      is_published: form.is_published,
    };
    if (editingSlide) payload.id = editingSlide.id;

    setSaving(true);
    try {
      const result = await heroSlideService.saveSlide(payload);
      if (!result.success) {
        toast.error('บันทึกสไลด์ไม่สำเร็จ', { description: result.error || 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ' });
        return;
      }
      if (result.localOnly) {
        toast.warning('บันทึกเฉพาะบนอุปกรณ์นี้', {
          description: result.error || 'ยังไม่ได้บันทึกลง Supabase กรุณาตรวจสอบการเชื่อมต่อ',
        });
      } else {
        toast.success(editingSlide ? 'อัปเดตสไลด์สำเร็จ' : 'เพิ่มสไลด์ใหม่สำเร็จ');
      }
      setModalOpen(false);
      await loadSlides();
    } catch (error) {
      console.error('Error saving hero slide:', error);
      toast.error('บันทึกสไลด์ไม่สำเร็จ', { description: errorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (slide: HeroSlide) => {
    const is_published = !slide.is_published;
    setSlides((prev) => prev.map((item) => (item.id === slide.id ? { ...item, is_published } : item)));
    try {
      const result = await heroSlideService.saveSlide({ ...slide, is_published });
      if (result.localOnly) {
        toast.warning('บันทึกเฉพาะบนอุปกรณ์นี้', { description: result.error || '' });
      } else {
        toast.success(is_published ? 'เผยแพร่สไลด์แล้ว' : 'ย้ายสไลด์ไปยังฉบับร่างแล้ว');
      }
    } catch (error) {
      setSlides((prev) => prev.map((item) => (item.id === slide.id ? { ...item, is_published: slide.is_published } : item)));
      console.error('Error toggling hero slide:', error);
      toast.error('ไม่สามารถเปลี่ยนสถานะสไลด์ได้', { description: errorMessage(error) });
    }
  };

  const handleMove = async (slide: HeroSlide, direction: 'up' | 'down') => {
    const ordered = [...slides].sort((a, b) => a.display_order - b.display_order);
    const currentIndex = ordered.findIndex((item) => item.id === slide.id);
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= ordered.length) return;

    const previous = slides;
    [ordered[currentIndex], ordered[targetIndex]] = [ordered[targetIndex], ordered[currentIndex]];
    setSlides(ordered);
    setReorderingId(slide.id);

    try {
      const result = await heroSlideService.reorderSlides(ordered.map((item) => item.id));
      if (result.localOnly) {
        toast.warning('บันทึกเฉพาะบนอุปกรณ์นี้', { description: 'ลำดับสไลด์ยังไม่ได้ซิงค์กับ Supabase' });
      } else {
        toast.success(`ขยับสไลด์ไปตำแหน่ง #${targetIndex + 1} แล้ว`);
      }
    } catch (error) {
      setSlides(previous);
      console.error('Error reordering hero slides:', error);
      toast.error('ไม่สามารถจัดลำดับสไลด์ได้', { description: errorMessage(error) });
    } finally {
      setReorderingId(null);
    }
  };

  const handleLibraryUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isVideoFile =
      file.type.startsWith('video/') ||
      /\.(mp4|webm|ogg|mov|m4v|mkv|avi|flv|3gp|wmv)$/i.test(lowerName);
    if (isVideoFile) {
      toast.error('ไม่รองรับการอัปโหลดวิดีโอโดยตรง', {
        description: 'กรุณาใช้ลิงก์ YouTube สำหรับสไลด์วิดีโอ เพื่อประหยัด bandwidth ของเซิร์ฟเวอร์',
      });
      event.target.value = '';
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error('ไฟล์ใหญ่เกิน 50 MB', { description: 'กรุณาเลือกไฟล์ที่เล็กลงแล้วลองอีกครั้ง' });
      event.target.value = '';
      return;
    }

    setLibraryUploading(true);
    setLibraryUploadStatus(`กำลังอัปโหลด ${file.name}...`);
    try {
      await heroSlideService.uploadMedia(file);
      toast.success('อัปโหลดสื่อเข้าคลังสำเร็จ', { description: file.name });
      await loadMedia();
    } catch (error) {
      console.error('Error uploading to media library:', error);
      toast.error('อัปโหลดสื่อไม่สำเร็จ', { description: errorMessage(error) });
    } finally {
      setLibraryUploading(false);
      setLibraryUploadStatus('');
      event.target.value = '';
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!copied) throw new Error('execCommand copy failed');
      }
      toast.success('คัดลอก URL แล้ว');
    } catch (error) {
      console.error('Error copying URL:', error);
      toast.error('คัดลอก URL ไม่สำเร็จ');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      if (confirmDelete.type === 'slide') {
        const slide = confirmDelete.slide;
        const result = await heroSlideService.deleteSlide(slide.id);
        if (result.localOnly) {
          toast.warning('ลบเฉพาะบนอุปกรณ์นี้', { description: result.error || '' });
        } else {
          toast.success('ลบสไลด์สำเร็จ');
        }
        setSlides((prev) => prev.filter((item) => item.id !== slide.id));
      } else {
        const media = confirmDelete.media;
        await heroSlideService.deleteMedia(media.path);
        toast.success('ลบไฟล์สื่อสำเร็จ', { description: media.name });
        await loadMedia();
      }
      setConfirmDelete(null);
    } catch (error) {
      console.error('Error deleting item:', error);
      toast.error('ลบไม่สำเร็จ', { description: errorMessage(error) });
    } finally {
      setDeleting(false);
    }
  };

  const publishedCount = slides.filter((slide) => slide.is_published).length;

  return (
    <AdminLayout title="จัดการสไลด์หน้าแรก">
      <div className="space-y-6 text-left">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                Homepage Hero Slider
              </span>
              <span className="text-xs text-muted-foreground">• จัดการภาพ/วิดีโอและข้อความบนหน้าแรก</span>
            </div>
            <div className="flex items-center gap-2">
              <Layers3 className="text-[#8b0000]" size={26} />
              <h1 className="text-2xl font-bold text-foreground tracking-tight">จัดการสไลด์หน้าแรก</h1>
            </div>
            <p className="text-xs text-muted-foreground">
              เพิ่ม แก้ไข จัดลำดับ และกำหนดระยะเวลาการแสดงของแต่ละสไลด์ รวมถึงอัปโหลดไฟล์รูปภาพเข้าคลัง (วิดีโอใช้ลิงก์ YouTube)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setSection('media')}
              className={`text-xs rounded-xl gap-1.5 ${section === 'media' ? 'border-[#8b0000] text-[#8b0000]' : ''}`}
            >
              <FolderOpen size={15} /> คลังสื่อ ({mediaItems.length})
            </Button>
            <Button
              onClick={() => openCreate()}
              className="gap-2 bg-[#8b0000] hover:bg-[#700000] text-white text-xs font-bold rounded-xl shadow-md"
            >
              <Plus size={16} /> เพิ่มสไลด์
            </Button>
          </div>
        </div>

        {/* Section tabs */}
        <div className="flex items-center gap-1 border-b border-border overflow-x-auto">
          <button
            type="button"
            onClick={() => setSection('slides')}
            className={`flex items-center gap-1.5 whitespace-nowrap px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer ${
              section === 'slides'
                ? 'border-[#8b0000] text-[#8b0000]'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers3 size={15} /> สไลด์ ({slides.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('media')}
            className={`flex items-center gap-1.5 whitespace-nowrap px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer ${
              section === 'media'
                ? 'border-[#8b0000] text-[#8b0000]'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <FolderOpen size={15} /> คลังสื่อ ({mediaItems.length})
          </button>
        </div>

        {section === 'slides' ? (
          <>
            {/* Status filter + search */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card/60 p-3 rounded-2xl border border-border/80 ">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {([
                  { key: 'all', label: 'สไลด์ทั้งหมด', count: slides.length },
                  { key: 'published', label: 'เผยแพร่แล้ว', count: publishedCount },
                  { key: 'draft', label: 'ฉบับร่าง', count: slides.length - publishedCount },
                ] as { key: StatusFilter; label: string; count: number }[]).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      statusFilter === tab.key
                        ? 'bg-[#8b0000] text-white shadow-sm'
                        : 'bg-background hover:bg-muted text-foreground border border-border/60'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                ))}
              </div>
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={17} />
                <Input
                  value={searchTerm}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                  placeholder="ค้นหาชื่อสไลด์ หรือ URL สื่อ..."
                  className="pl-10 h-9 text-xs rounded-xl bg-background "
                />
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center gap-2 py-20 text-muted-foreground">
                <Loader2 className="animate-spin text-[#8b0000]" size={28} />
                <span className="text-xs font-semibold">กำลังโหลดข้อมูลสไลด์...</span>
              </div>
            ) : filteredSlides.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-20 rounded-2xl border border-dashed border-border bg-card/40 text-muted-foreground ">
                <Layers3 size={32} className="opacity-50" />
                <p className="text-sm font-semibold">
                  {searchTerm || statusFilter !== 'all' ? 'ไม่พบสไลด์ที่ค้นหา' : 'ยังไม่มีสไลด์หน้าแรก'}
                </p>
                <p className="text-xs">กดปุ่ม “เพิ่มสไลด์” เพื่อเริ่มสร้างสไลด์ใหม่</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredSlides.map((slide) => {
                  const info = detectMediaType(slide.media_url);
                  const globalIndex = slides.findIndex((item) => item.id === slide.id);
                  const isFirst = globalIndex <= 0;
                  const isLast = globalIndex === slides.length - 1;
                  const isReordering = reorderingId === slide.id;

                  return (
                    <div
                      key={slide.id}
                      className="rounded-2xl border border-border bg-card/70 overflow-hidden flex flex-col shadow-sm hover:shadow-md transition-all "
                    >
                      {/* Order ribbon */}
                      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/90 text-white">
                        <span className="text-[11px] font-black bg-white/10 px-2 py-0.5 rounded">
                          ลำดับ #{globalIndex + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isFirst || isReordering}
                            onClick={() => handleMove(slide, 'up')}
                            className="p-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-25 disabled:pointer-events-none cursor-pointer transition-colors"
                            title="ขยับขึ้น 1 อันดับ"
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            disabled={isLast || isReordering}
                            onClick={() => handleMove(slide, 'down')}
                            className="p-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-25 disabled:pointer-events-none cursor-pointer transition-colors"
                            title="ขยับลง 1 อันดับ"
                          >
                            <ArrowDown size={14} />
                          </button>
                        </div>
                      </div>

                      <MediaThumb
                        src={slide.media_url}
                        type={info.type}
                        alt={slide.title_th || slide.title_en || 'Hero slide'}
                        className="h-36"
                      />

                      <div className="p-4 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <MediaTypeBadge url={slide.media_url} />
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              slide.is_published
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                            }`}
                          >
                            {slide.is_published ? <Check size={11} /> : <X size={11} />}
                            {slide.is_published ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-bold text-sm text-foreground line-clamp-1">
                            {slide.title_th || <span className="italic font-normal text-muted-foreground">(ไม่มีหัวข้อภาษาไทย)</span>}
                          </h3>
                          {slide.title_en && (
                            <p className="text-xs text-muted-foreground italic line-clamp-1">{slide.title_en}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground pt-1">
                          <span className="inline-flex items-center gap-1">
                            <Clock3 size={12} className="text-[#8b0000]" />
                            {slide.duration_ms.toLocaleString()} ms
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Film size={12} className="text-[#8b0000]" />
                            transition: {slide.transition}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between px-3 py-2 border-t border-border/60 bg-muted/30">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTogglePublish(slide)}
                          className="h-8 text-xs gap-1 px-2 text-muted-foreground hover:text-foreground"
                          title={slide.is_published ? 'ย้ายไปฉบับร่าง' : 'เผยแพร่สไลด์'}
                        >
                          {slide.is_published ? <EyeOff size={14} /> : <Eye size={14} />}
                          {slide.is_published ? 'ยกเลิกเผยแพร่' : 'เผยแพร่'}
                        </Button>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(slide)}
                            className="h-8 w-8 rounded-lg text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer"
                            title="แก้ไขสไลด์"
                          >
                            <Pencil size={15} />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setConfirmDelete({ type: 'slide', slide })}
                            className="h-8 w-8 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                            title="ลบสไลด์"
                          >
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* Media library */
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/60 p-4 ">
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-foreground flex items-center gap-1.5">
                  <FolderOpen size={16} className="text-[#8b0000]" /> คลังสื่อหน้าแรก
                </p>
                <p className="text-xs text-muted-foreground">
                  ไฟล์รูปภาพในโฟลเดอร์ hero · รองรับเฉพาะภาพ ขนาดสูงสุด 50 MB ต่อไฟล์ (วิดีโอใช้ลิงก์ YouTube)
                </p>
              </div>
              <input
                ref={libraryFileRef}
                type="file"
                accept={MEDIA_ACCEPT}
                className="hidden"
                disabled={libraryUploading}
                onChange={handleLibraryUpload}
              />
              <Button
                type="button"
                onClick={() => libraryFileRef.current?.click()}
                disabled={libraryUploading}
                className="gap-2 bg-[#8b0000] hover:bg-[#700000] text-white text-xs font-bold rounded-xl"
              >
                {libraryUploading ? <Loader2 size={15} className="animate-spin" /> : <UploadCloud size={15} />}
                {libraryUploading ? libraryUploadStatus || 'กำลังอัปโหลด...' : 'อัปโหลดรูปภาพ'}
              </Button>
            </div>

            {mediaLoading ? (
              <div className="flex flex-col items-center justify-center gap-2 py-20 text-muted-foreground">
                <Loader2 className="animate-spin text-[#8b0000]" size={28} />
                <span className="text-xs font-semibold">กำลังโหลดคลังสื่อ...</span>
              </div>
            ) : mediaItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-20 rounded-2xl border border-dashed border-border bg-card/40 text-muted-foreground ">
                <FolderOpen size={32} className="opacity-50" />
                <p className="text-sm font-semibold">ยังไม่มีไฟล์ในคลังสื่อ</p>
                <p className="text-xs">อัปโหลดภาพเพื่อนำไปใช้กับสไลด์หน้าแรก (สำหรับวิดีโอให้ใช้ลิงก์ YouTube)</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {mediaItems.map((item) => (
                  <div key={item.path} className="rounded-2xl border border-border bg-card/70 overflow-hidden flex flex-col shadow-sm ">
                    <MediaThumb src={item.url} type={item.type} alt={item.name} className="h-36" />
                    <div className="p-3 flex-1 space-y-2">
                      <p className="text-xs font-bold text-foreground truncate" title={item.name}>{item.name}</p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <MediaTypeBadge url={item.url} />
                        <span className="text-[10px] text-muted-foreground">{formatBytes(item.size)}</span>
                        <span className="text-[10px] text-muted-foreground">• {formatDate(item.createdAt)}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-1 px-3 py-2 border-t border-border/60 bg-muted/30">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopyUrl(item.url)}
                        className="h-8 text-[11px] gap-1 px-2 text-muted-foreground hover:text-foreground"
                        title="คัดลอก URL ของไฟล์"
                      >
                        <Copy size={13} /> copy URL
                      </Button>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openCreate(item.url)}
                          className="h-8 text-[11px] gap-1 px-2 rounded-lg text-[#8b0000] border-[#8b0000]/40 hover:bg-[#8b0000]/10"
                        >
                          <Plus size={13} /> ใช้สไลด์นี้
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setConfirmDelete({ type: 'media', media: item })}
                          className="h-8 w-8 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                          title="ลบไฟล์สื่อ"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* CREATE / EDIT SLIDE DIALOG */}
      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) resetUploadState();
        }}
      >
        <DialogContent className="sm:max-w-3xl max-h-[92vh] overflow-y-auto text-left">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              {editingSlide ? 'แก้ไขสไลด์หน้าแรก' : 'เพิ่มสไลด์ใหม่'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              กำหนดข้อความ สื่อ และลำดับการแสดงผลของสไลด์บนหน้าแรก
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="slide-title-th" className="text-xs font-bold">หัวข้อ (ภาษาไทย)</Label>
                <Input
                  id="slide-title-th"
                  value={form.title_th}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, title_th: e.target.value }))}
                  placeholder="เช่น เปิดรับสมัครนักเรียนใหม่"
                  className="text-xs rounded-xl "
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slide-title-en" className="text-xs font-bold">หัวข้อ (ภาษาอังกฤษ)</Label>
                <Input
                  id="slide-title-en"
                  value={form.title_en}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, title_en: e.target.value }))}
                  placeholder="e.g. Admission is open"
                  className="text-xs rounded-xl "
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="slide-subtitle-th" className="text-xs font-bold">คำอธิบาย (ภาษาไทย)</Label>
                <Textarea
                  id="slide-subtitle-th"
                  rows={2}
                  value={form.subtitle_th}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm((prev) => ({ ...prev, subtitle_th: e.target.value }))}
                  placeholder="รายละเอียดเพิ่มเติมของสไลด์"
                  className="text-xs rounded-xl resize-none "
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slide-subtitle-en" className="text-xs font-bold">คำอธิบาย (ภาษาอังกฤษ)</Label>
                <Textarea
                  id="slide-subtitle-en"
                  rows={2}
                  value={form.subtitle_en}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm((prev) => ({ ...prev, subtitle_en: e.target.value }))}
                  placeholder="English subtitle"
                  className="text-xs rounded-xl resize-none "
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="slide-btn-th" className="text-xs font-bold">ข้อความปุ่ม (ไทย)</Label>
                <Input
                  id="slide-btn-th"
                  value={form.button_label_th}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, button_label_th: e.target.value }))}
                  placeholder="สมัครเรียนออนไลน์"
                  className="text-xs rounded-xl "
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slide-btn-en" className="text-xs font-bold">ข้อความปุ่ม (อังกฤษ)</Label>
                <Input
                  id="slide-btn-en"
                  value={form.button_label_en}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, button_label_en: e.target.value }))}
                  placeholder="Apply online"
                  className="text-xs rounded-xl "
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slide-btn-url" className="text-xs font-bold">ลิงก์ปุ่ม</Label>
                <Input
                  id="slide-btn-url"
                  value={form.button_url}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, button_url: e.target.value }))}
                  placeholder="/register หรือ https://..."
                  className="text-xs rounded-xl "
                />
              </div>
            </div>

            {/* Media input */}
            <div className="space-y-3 rounded-2xl border border-border p-4 bg-muted/20 ">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-sm font-bold flex items-center gap-1.5">
                  <ImageIcon size={15} className="text-[#8b0000]" /> สื่อของสไลด์ *
                </Label>
                <div className="inline-flex p-0.5 bg-muted rounded-lg border text-xs">
                  <button
                    type="button"
                    onClick={() => setMediaTab('upload')}
                    className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                      mediaTab === 'upload' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1"><UploadCloud size={13} /> อัปโหลดไฟล์</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaTab('url')}
                    className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                      mediaTab === 'url' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1"><Link2 size={13} /> ใส่ลิงก์ URL</span>
                  </button>
                </div>
              </div>

              {mediaTab === 'upload' ? (
                <div className="space-y-2">
                  <input
                    ref={dialogFileRef}
                    type="file"
                    accept={MEDIA_ACCEPT}
                    className="hidden"
                    disabled={uploading}
                    onChange={handleDialogUpload}
                  />
                  <button
                    type="button"
                    onClick={() => dialogFileRef.current?.click()}
                    disabled={uploading}
                    className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border p-5 text-center transition-all hover:border-[#8b0000] hover:bg-background/60 disabled:opacity-70 cursor-pointer"
                  >
                    {uploading ? (
                      <>
                        <Loader2 size={26} className="animate-spin text-[#8b0000]" />
                        <span className="text-xs font-semibold text-foreground">{uploadStatus || 'กำลังอัปโหลด...'}</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud size={26} className="text-[#8b0000]" />
                        <span className="text-xs font-bold text-foreground">คลิกเพื่อเลือกไฟล์รูปภาพ (สูงสุด 50 MB)</span>
                        <span className="text-[10px] text-muted-foreground">รองรับ JPG, PNG, GIF, WebP, SVG, BMP, AVIF, APNG</span>
                        <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">สำหรับวิดีโอ กรุณาใช้ลิงก์ YouTube ผ่านแท็บ “ใส่ลิงก์ URL”</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      value={urlInput}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddUrl();
                        }
                      }}
                      placeholder="https://... ลิงก์รูปภาพ หรือ YouTube"
                      className="text-xs rounded-xl font-mono "
                    />
                    <Button type="button" onClick={handleAddUrl} className="shrink-0 gap-1 bg-[#8b0000] hover:bg-[#700000] text-white text-xs rounded-xl">
                      <Plus size={14} /> เพิ่มลิงก์
                    </Button>
                  </div>
                </div>
              )}

              {form.media_url && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground break-all">URL: {form.media_url}</span>
                    <MediaTypeBadge url={form.media_url} />
                  </div>
                  <MediaDisplay src={form.media_url} mode="preview" alt="พรีวิวสไลด์" />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="slide-order" className="text-xs font-bold">ลำดับที่แสดง</Label>
                <Input
                  id="slide-order"
                  type="number"
                  min={1}
                  value={form.display_order}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, display_order: e.target.value }))}
                  className="text-xs rounded-xl "
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slide-duration" className="text-xs font-bold">ระยะเวลา (ms)</Label>
                <Input
                  id="slide-duration"
                  type="number"
                  min={2500}
                  max={30000}
                  step={100}
                  value={form.duration_ms}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, duration_ms: e.target.value }))}
                  className="text-xs rounded-xl "
                />
                <p className="text-[10px] text-muted-foreground">ระบบจะปรับให้อยู่ในช่วง 2,500–30,000 ms</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slide-transition" className="text-xs font-bold">เอฟเฟกต์เปลี่ยนสไลด์</Label>
                <select
                  id="slide-transition"
                  value={form.transition}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setForm((prev) => ({ ...prev, transition: e.target.value as HeroTransition }))
                  }
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer "
                >
                  <option value="fade">Fade</option>
                  <option value="slide">Slide</option>
                  <option value="zoom">Zoom</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-border p-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setForm((prev) => ({ ...prev, is_published: e.target.checked }))
                }
                className="h-4 w-4 rounded border-border text-[#8b0000] focus:ring-[#8b0000] cursor-pointer "
              />
              <span className="text-xs font-semibold text-foreground">เผยแพร่สไลด์ทันที (แสดงบนหน้าแรก)</span>
            </label>

            <DialogFooter className="pt-3 border-t border-border/60 gap-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)} className="text-xs rounded-xl">
                ยกเลิก
              </Button>
              <Button
                type="submit"
                disabled={saving || uploading}
                className="gap-1.5 bg-[#8b0000] hover:bg-[#700000] text-white text-xs font-bold rounded-xl"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                {editingSlide ? 'บันทึกการแก้ไข' : 'เพิ่มสไลด์'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION */}
      <Dialog open={!!confirmDelete} onOpenChange={(open) => { if (!open) setConfirmDelete(null); }}>
        <DialogContent className="sm:max-w-md text-left">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">ยืนยันการลบ</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {confirmDelete?.type === 'slide'
                ? `ต้องการลบสไลด์ “${confirmDelete.slide.title_th || confirmDelete.slide.title_en || 'ไม่มีชื่อ'}” หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้`
                : `ต้องการลบไฟล์ “${confirmDelete?.media.name || ''}” ออกจากคลังสื่อหรือไม่? สไลด์ที่ใช้งานไฟล์นี้อาจแสดงผลไม่ได้`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setConfirmDelete(null)} className="text-xs rounded-xl">
              ยกเลิก
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="gap-1.5 text-xs rounded-xl"
            >
              {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              ยืนยันลบ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
