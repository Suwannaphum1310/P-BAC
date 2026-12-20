/**
 * Universal reliable file downloader for same-origin, Blob/Data URLs,
 * Supabase Storage public URLs, and external document links.
 */
import { withBase } from '@/utils/basePath';

const MIME_TO_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/zip': 'zip',
  'application/x-rar-compressed': 'rar',
  'application/x-7z-compressed': '7z',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/json': 'json',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
};

/**
 * Infer file extension from URL path or fallback value.
 */
export const inferFileExtension = (url?: string | null, fallback = 'bin'): string => {
  if (!url) return fallback;
  try {
    const cleanUrl = url.split('?')[0].split('#')[0];
    const lastSegment = cleanUrl.split('/').pop() || '';
    const dotIdx = lastSegment.lastIndexOf('.');
    if (dotIdx > 0 && dotIdx < lastSegment.length - 1) {
      const ext = lastSegment.slice(dotIdx + 1).toLowerCase().replace(/[^a-z0-9]/g, '');
      if (ext && ext.length <= 6) return ext;
    }
  } catch {
    // ignore URL parse issues
  }
  return fallback;
};

/**
 * Normalize well-known cloud share links to direct download endpoints where possible.
 */
export const normalizeDownloadUrl = (rawUrl: string): string => {
  const url = rawUrl.trim();
  // Google Drive: https://drive.google.com/file/d/<ID>/view...
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }
  // Google Drive open?id=<ID>
  const driveOpenMatch = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveOpenMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${driveOpenMatch[1]}`;
  }
  // Dropbox ?dl=0 -> ?dl=1
  if (url.includes('dropbox.com') && url.includes('dl=0')) {
    return url.replace('dl=0', 'dl=1');
  }
  return url;
};

// eslint-disable-next-line no-control-regex
const sanitizeFileName = (name: string): string =>
  name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'download';

const triggerAnchorDownload = (href: string, fileName: string, openBlank = false) => {
  const link = document.createElement('a');
  link.href = href;
  if (fileName) {
    link.download = fileName;
  }
  if (openBlank) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export interface DownloadFileResult {
  ok: boolean;
  method: 'blob' | 'direct' | 'external' | 'error';
  fileName?: string;
  error?: string;
}

/**
 * Force browser file download even for cross-origin Supabase Storage URLs,
 * preserving filename and supporting all document/media/archive file types.
 */
export async function downloadRemoteOrLocalFile(
  rawUrl?: string | null,
  suggestedFileName?: string
): Promise<DownloadFileResult> {
  if (!rawUrl || !rawUrl.trim()) {
    return { ok: false, method: 'error', error: 'ไม่พบลิงก์หรือไฟล์สำหรับดาวน์โหลด' };
  }

  const normalizedUrl = withBase(normalizeDownloadUrl(rawUrl));
  const urlExt = inferFileExtension(normalizedUrl, '');
  let targetName = sanitizeFileName(suggestedFileName || '');

  if (!targetName || targetName === 'download') {
    const rawSegment = normalizedUrl.split('?')[0].split('/').pop() || 'document';
    try {
      targetName = sanitizeFileName(decodeURIComponent(rawSegment));
    } catch {
      targetName = sanitizeFileName(rawSegment);
    }
  } else if (urlExt && !/\.[a-z0-9]{1,6}$/i.test(targetName)) {
    targetName = `${targetName}.${urlExt}`;
  }

  // Local data: or blob: URLs can download synchronously
  if (normalizedUrl.startsWith('data:') || normalizedUrl.startsWith('blob:')) {
    try {
      triggerAnchorDownload(normalizedUrl, targetName);
      return { ok: true, method: 'direct', fileName: targetName };
    } catch (err: any) {
      return { ok: false, method: 'error', error: err?.message || 'ไม่สามารถดาวน์โหลดไฟล์ได้' };
    }
  }

  // Fetch as Blob first so cross-origin URLs (e.g. Supabase Storage) download with exact filename
  try {
    const response = await fetch(normalizedUrl, { mode: 'cors' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const blob = await response.blob();
    const contentType = blob.type || response.headers.get('content-type')?.split(';')[0]?.trim() || '';

    if (!/\.[a-z0-9]{1,6}$/i.test(targetName)) {
      const mimeExt = MIME_TO_EXT[contentType];
      if (mimeExt) {
        targetName = `${targetName}.${mimeExt}`;
      }
    }

    const blobUrl = URL.createObjectURL(blob);
    triggerAnchorDownload(blobUrl, targetName);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    return { ok: true, method: 'blob', fileName: targetName };
  } catch {
    // Fallback for external domains with strict CORS (e.g. Google Drive / OneDrive)
    try {
      const win = window.open(normalizedUrl, '_blank', 'noopener,noreferrer');
      if (!win) {
        triggerAnchorDownload(normalizedUrl, targetName, true);
      }
      return { ok: true, method: 'external', fileName: targetName };
    } catch (err: any) {
      return { ok: false, method: 'error', error: err?.message || 'ไม่สามารถเปิดไฟล์ได้' };
    }
  }
}

