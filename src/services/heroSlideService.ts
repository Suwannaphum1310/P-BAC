import { supabase } from '@/integrations/supabase/client';
import {
  optimizeImageForUpload,
  detectMediaType,
  getFileExtension,
  extensionForMimeType,
  PUBLIC_MEDIA_CACHE_CONTROL,
} from '@/utils/mediaUtils';

export type HeroTransition = 'fade' | 'slide' | 'zoom';

export interface HeroSlide {
  id: string;
  title_th: string | null;
  title_en: string | null;
  subtitle_th: string | null;
  subtitle_en: string | null;
  media_url: string;
  button_label_th: string | null;
  button_label_en: string | null;
  button_url: string | null;
  display_order: number;
  is_published: boolean;
  duration_ms: number;
  transition: HeroTransition;
  created_at?: string;
  updated_at?: string;
}

export interface HeroMediaItem {
  name: string;
  path: string;
  url: string;
  type: 'image' | 'video' | 'youtube' | 'facebook_embed';
  size?: number;
  createdAt?: string;
}

const CACHE_KEY = 'pbac_hero_slides_v1';
const MEDIA_BUCKET = 'applications';
const MEDIA_FOLDER = 'hero';
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    title_th: 'เปิดรับสมัครนักเรียนใหม่',
    title_en: 'Admission is open',
    subtitle_th: 'ปีการศึกษา 2569 · หลักสูตร ปวช. และ ปวส.',
    subtitle_en: 'Academic year 2026 · Vocational Certificate and Diploma',
    media_url: '/hero1.jpg',
    button_label_th: 'สมัครเรียนออนไลน์',
    button_label_en: 'Apply online',
    button_url: '/register',
    display_order: 1,
    is_published: true,
    duration_ms: 6500,
    transition: 'fade',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    title_th: 'หลักสูตรที่เปิดสอน',
    title_en: 'Offered programs',
    subtitle_th: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต · ภูเวียง ขอนแก่น',
    subtitle_en: 'Phuwiang Bundit Technology College · Phuwiang, Khon Kaen',
    media_url: '/hero2.jpg',
    button_label_th: 'ดูหลักสูตรที่เปิดสอน',
    button_label_en: 'View programs',
    button_url: '/courses',
    display_order: 2,
    is_published: true,
    duration_ms: 6500,
    transition: 'slide',
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    title_th: 'ข่าวสารและกิจกรรมของวิทยาลัย',
    title_en: 'College news and activities',
    subtitle_th: 'ติดต่อสอบถาม 089-552-6658',
    subtitle_en: 'Call 089-552-6658 for more information',
    media_url: '/hero3.jpg',
    button_label_th: 'อ่านข่าวสาร',
    button_label_en: 'Read news',
    button_url: '/news',
    display_order: 3,
    is_published: true,
    duration_ms: 6500,
    transition: 'fade',
  },
];

const normalizeTransition = (value: unknown): HeroTransition =>
  value === 'slide' || value === 'zoom' || value === 'fade' ? value : 'fade';

const normalize = (row: any): HeroSlide => ({
  id: String(row.id),
  title_th: row.title_th ?? null,
  title_en: row.title_en ?? null,
  subtitle_th: row.subtitle_th ?? null,
  subtitle_en: row.subtitle_en ?? null,
  media_url: String(row.media_url || ''),
  button_label_th: row.button_label_th ?? null,
  button_label_en: row.button_label_en ?? null,
  button_url: row.button_url ?? null,
  display_order: Number(row.display_order ?? 0),
  is_published: row.is_published !== false,
  duration_ms: Math.min(30000, Math.max(2500, Number(row.duration_ms) || 6500)),
  transition: normalizeTransition(row.transition),
  created_at: row.created_at,
  updated_at: row.updated_at,
});

const sortSlides = (slides: HeroSlide[]) =>
  [...slides].sort((a, b) => a.display_order - b.display_order || (a.created_at || '').localeCompare(b.created_at || ''));

const makeId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `slide_${Date.now()}_${Math.random().toString(36).slice(2)}`;
};

class HeroSlideService {
  private readCache(): HeroSlide[] {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(normalize) : [];
    } catch {
      return [];
    }
  }

  private writeCache(slides: HeroSlide[]) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(sortSlides(slides)));
    } catch {
      // Local cache is best-effort only.
    }
  }

  private async fetchFromCloud(): Promise<HeroSlide[] | null> {
    try {
      const { data, error } = await (supabase.from as any)('hero_slides')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true });

      if (error || !data) return null;
      const slides = sortSlides(data.map(normalize));
      this.writeCache(slides);
      return slides;
    } catch {
      return null;
    }
  }

  /** All slides for the teacher/admin manager, including drafts. */
  async getSlides(): Promise<HeroSlide[]> {
    const cloud = await this.fetchFromCloud();
    if (cloud) return cloud;

    const cached = this.readCache();
    if (cached.length > 0) return cached;

    this.writeCache(DEFAULT_HERO_SLIDES);
    return DEFAULT_HERO_SLIDES.map((slide) => ({ ...slide }));
  }

  /** Published slides for the public homepage. */
  async getPublishedSlides(): Promise<HeroSlide[]> {
    const all = await this.getSlides();
    const published = sortSlides(all.filter((slide) => slide.is_published && slide.media_url));
    if (published.length > 0) return published;

    // If the manager has unpublished everything, keep the homepage usable with the real defaults.
    return DEFAULT_HERO_SLIDES.map((slide) => ({ ...slide }));
  }

  async saveSlide(slide: Partial<HeroSlide> & { media_url: string }): Promise<{
    success: boolean;
    id?: string;
    error?: string;
    localOnly?: boolean;
  }> {
    const current = await this.getSlides();
    const id = slide.id || makeId();
    const nextOrder = slide.display_order ?? (current.reduce((max, item) => Math.max(max, item.display_order), 0) + 1);

    const payload = {
      id,
      title_th: slide.title_th ?? null,
      title_en: slide.title_en ?? null,
      subtitle_th: slide.subtitle_th ?? null,
      subtitle_en: slide.subtitle_en ?? null,
      media_url: slide.media_url,
      button_label_th: slide.button_label_th ?? null,
      button_label_en: slide.button_label_en ?? null,
      button_url: slide.button_url ?? null,
      display_order: nextOrder,
      is_published: slide.is_published !== false,
      duration_ms: Math.min(30000, Math.max(2500, Number(slide.duration_ms) || 6500)),
      transition: normalizeTransition(slide.transition),
      updated_at: new Date().toISOString(),
    };

    const existsLocally = current.some((item) => item.id === id);
    const nextCache = existsLocally
      ? current.map((item) => (item.id === id ? { ...item, ...payload, transition: payload.transition as HeroTransition } : item))
      : [...current, { ...payload, transition: payload.transition as HeroTransition, created_at: new Date().toISOString() }];
    this.writeCache(nextCache);

    let localOnly = false;
    let error: string | undefined;
    try {
      const { error: cloudError } = await (supabase.from as any)('hero_slides').upsert(payload);
      if (cloudError) throw cloudError;
    } catch (err: any) {
      localOnly = true;
      error = err?.message || 'บันทึกเฉพาะบนอุปกรณ์นี้ (ยังไม่ได้บันทึกใน Supabase)';
    }

    return { success: true, id, localOnly, error };
  }

  async deleteSlide(id: string): Promise<{ success: boolean; error?: string; localOnly?: boolean }> {
    const current = await this.getSlides();
    this.writeCache(current.filter((item) => item.id !== id));

    let localOnly = false;
    let error: string | undefined;
    try {
      const { error: cloudError } = await (supabase.from as any)('hero_slides').delete().eq('id', id);
      if (cloudError) throw cloudError;
    } catch (err: any) {
      localOnly = true;
      error = err?.message || 'ลบเฉพาะบนอุปกรณ์นี้ (ยังไม่ได้ลบใน Supabase)';
    }

    return { success: true, localOnly, error };
  }

  async reorderSlides(orderedIds: string[]): Promise<{ success: boolean; localOnly?: boolean }> {
    const current = await this.getSlides();
    const orderMap = new Map(orderedIds.map((id, index) => [id, index + 1]));
    const reordered = sortSlides(current.map((slide) => ({
      ...slide,
      display_order: orderMap.get(slide.id) ?? slide.display_order,
    })));
    this.writeCache(reordered);

    try {
      await Promise.all(
        reordered.map((slide) =>
          (supabase.from as any)('hero_slides')
            .update({ display_order: slide.display_order, updated_at: new Date().toISOString() })
            .eq('id', slide.id)
        )
      );
      return { success: true };
    } catch {
      return { success: true, localOnly: true };
    }
  }

  /** Uploads an image/GIF/SVG to applications/hero and returns its public URL. Direct video uploads are not allowed. */
  async uploadMedia(file: File): Promise<HeroMediaItem> {
    const originalExt = getFileExtension(file.name) || '';
    const isVideo =
      file.type.startsWith('video/') ||
      ['mp4', 'webm', 'ogg', 'mov', 'm4v', 'mkv', 'avi', 'flv', '3gp', 'wmv'].includes(originalExt);
    if (isVideo) {
      throw new Error('ไม่รองรับการอัปโหลดไฟล์วิดีโอโดยตรง กรุณาอัปโหลดคลิปขึ้น YouTube แล้วใช้ลิงก์ YouTube แทน');
    }

    const isVectorOrGif = ['gif', 'svg', 'apng'].includes(originalExt);
    const isRasterImageExt = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'bmp'].includes(originalExt);
    const isImage = file.type.startsWith('image/') || isVectorOrGif || isRasterImageExt;
    if (!isImage) {
      throw new Error('รองรับเฉพาะไฟล์รูปภาพและ GIF เท่านั้น กรุณาเลือกไฟล์รูปภาพหรือใช้ลิงก์ YouTube สำหรับวิดีโอ');
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error('ไฟล์ใหญ่เกิน 50 MB กรุณาเลือกไฟล์ที่เล็กลง');
    }

    let uploadFile: File = file;
    let extension = extensionForMimeType(file.type, file.name);
    let contentType = file.type || undefined;

    const optimized = await optimizeImageForUpload(file, 'hero');
    uploadFile = optimized.file;
    extension = optimized.extension;
    contentType = optimized.mimeType || contentType;

    const path = `${MEDIA_FOLDER}/${Date.now()}_${Math.random().toString(36).slice(2)}.${extension}`;
    const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, uploadFile, {
      cacheControl: PUBLIC_MEDIA_CACHE_CONTROL,
      contentType,
      upsert: false,
    });
    if (error) throw error;

    const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
    const url = data.publicUrl;

    return {
      name: file.name,
      path,
      url,
      type: detectMediaType(url).type,
      size: uploadFile.size,
      createdAt: new Date().toISOString(),
    };
  }

  async listMedia(): Promise<HeroMediaItem[]> {
    const { data, error } = await supabase.storage.from(MEDIA_BUCKET).list(MEDIA_FOLDER, {
      limit: 200,
      sortBy: { column: 'created_at', order: 'desc' },
    });
    if (error) throw error;

    return (data || [])
      .filter((item) => item.name && item.name.includes('.'))
      .map((item) => {
        const path = `${MEDIA_FOLDER}/${item.name}`;
        const { data: publicData } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
        return {
          name: item.name,
          path,
          url: publicData.publicUrl,
          type: detectMediaType(publicData.publicUrl).type,
          size: (item.metadata as any)?.size,
          createdAt: item.created_at,
        };
      });
  }

  async deleteMedia(pathOrUrl: string): Promise<void> {
    let path = pathOrUrl;
    const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
    const markerIndex = path.indexOf(marker);
    if (markerIndex >= 0) path = path.slice(markerIndex + marker.length);
    path = decodeURIComponent(path).replace(/^\/+/, '');

    if (!path.startsWith(`${MEDIA_FOLDER}/`)) {
      throw new Error('ลบได้เฉพาะไฟล์ในโฟลเดอร์ hero เท่านั้น');
    }

    const { error } = await supabase.storage.from(MEDIA_BUCKET).remove([path]);
    if (error) throw error;
  }
}

export const heroSlideService = new HeroSlideService();
