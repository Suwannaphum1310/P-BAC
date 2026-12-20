/**
 * Utility functions for handling images and videos of all dimensions and file sizes
 */

export interface MediaInfo {
  type: 'image' | 'video' | 'youtube' | 'facebook_embed';
  url: string;
  embedUrl?: string;
  isGif?: boolean;
}

export interface ParsedNewsMedia {
  coverUrl: string;
  gallery: string[];
  facebookEmbed: string | null;
}

/**
 * Checks if a URL or embed is a video, YouTube, GIF, or image
 */
export const detectMediaType = (url?: string | null, embedHtml?: string | null): MediaInfo => {
  if (!url && !embedHtml) {
    return { type: 'image', url: '', isGif: false };
  }

  // Check if there is a facebook embed with video
  if (embedHtml && (embedHtml.includes('video') || embedHtml.includes('plugins/video.php'))) {
    return { type: 'facebook_embed', url: '', embedUrl: embedHtml, isGif: false };
  }

  const cleanUrl = (url || '').trim();
  const lowerUrl = cleanUrl.toLowerCase();
  const isGif = lowerUrl.endsWith('.gif') || lowerUrl.includes('.gif?');

  // YouTube detection (Standard, Shorts, Embed)
  const ytMatch = cleanUrl.match(/(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i);
  if (ytMatch && ytMatch[1]) {
    return {
      type: 'youtube',
      url: cleanUrl,
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=0&rel=0`,
      isGif: false
    };
  }

  // Direct video file extensions: MP4, WebM, OGG, MOV, M4V, MKV, AVI, FLV, 3GP, WMV
  const videoExtRegex = /\.(mp4|webm|ogg|mov|m4v|mkv|avi|flv|3gp|wmv)(\?.*)?$/i;
  if (videoExtRegex.test(cleanUrl) || cleanUrl.includes('/videos/') || cleanUrl.includes('video-')) {
    return {
      type: 'video',
      url: cleanUrl,
      isGif: false
    };
  }

  return {
    type: 'image',
    url: cleanUrl,
    isGif
  };
};

/**
 * Parses news media: extracts cover URL, full multi-media gallery, and Facebook iframe
 * Handles both single URL strings and JSON-serialized multi-media arrays in imageUrl or facebookEmbed.
 */
export const parseNewsMedia = (
  imageUrl?: string | null,
  facebookEmbed?: string | null
): ParsedNewsMedia => {
  let gallery: string[] = [];
  let embedHtml: string | null = facebookEmbed || null;
  let coverUrl = '';

  // 1. Check if imageUrl itself is a JSON array or object
  if (imageUrl && (imageUrl.trim().startsWith('[') || imageUrl.trim().startsWith('{'))) {
    try {
      const parsed = JSON.parse(imageUrl.trim());
      if (Array.isArray(parsed)) {
        gallery = parsed.filter((item: any) => typeof item === 'string' && item.trim().length > 0);
        coverUrl = gallery[0] || '';
      } else if (parsed && typeof parsed === 'object') {
        const items = parsed.items || parsed.gallery;
        if (Array.isArray(items)) {
          gallery = items.filter((item: any) => typeof item === 'string' && item.trim().length > 0);
        }
        coverUrl = parsed.cover || parsed.coverUrl || gallery[0] || '';
      }
    } catch (e) {
      // If parsing fails, fall back to treating it as regular string below
    }
  }

  // 2. Check if facebookEmbed contains JSON payload
  if (facebookEmbed && facebookEmbed.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(facebookEmbed.trim());
      const items = parsed.items || parsed.gallery;
      if (Array.isArray(items)) {
        const parsedItems = items.filter((item: any) => typeof item === 'string' && item.trim().length > 0);
        parsedItems.forEach((url: string) => {
          if (!gallery.includes(url)) gallery.push(url);
        });
      }
      embedHtml = parsed.facebook_iframe || parsed.facebook_embed || null;
    } catch (e) {
      // Not JSON, treat as standard embed code
    }
  }

  // 3. If imageUrl was a standard non-JSON string
  if (!coverUrl && imageUrl && imageUrl.trim() && !imageUrl.trim().startsWith('[') && !imageUrl.trim().startsWith('{')) {
    const cleanCover = imageUrl.trim();
    coverUrl = cleanCover;
    if (!gallery.includes(cleanCover)) {
      gallery.unshift(cleanCover);
    }
  }

  if (!coverUrl && gallery.length > 0) {
    coverUrl = gallery[0];
  }

  return {
    coverUrl: coverUrl || '',
    gallery,
    facebookEmbed: embedHtml
  };
};

/**
 * Supabase Storage serves public objects through its CDN. Long-lived caching on
 * immutable (unique) object paths prevents repeat downloads from consuming the
 * project's cached egress quota. Never use this for mutable/upserted objects.
 */
export const PUBLIC_MEDIA_CACHE_CONTROL = '31536000';

export interface ImageUploadOptions {
  /** Longest edge in pixels after resizing. */
  maxDimension: number;
  /** Initial encoder quality (0-1). */
  quality: number;
  /** Target maximum encoded size per image. */
  maxBytes: number;
  /** Downscale further if the target size cannot be reached by quality alone. */
  minDimension?: number;
  /** Prefer WebP when the browser can encode it (with JPEG fallback). */
  preferWebp?: boolean;
}

export interface OptimizedImageResult {
  file: File;
  width: number;
  height: number;
  mimeType: string;
  extension: string;
  originalBytes: number;
  optimizedBytes: number;
  optimized: boolean;
}

export const IMAGE_UPLOAD_PRESETS = {
  news: { maxDimension: 1600, quality: 0.82, maxBytes: 600 * 1024, minDimension: 960, preferWebp: true },
  hero: { maxDimension: 1920, quality: 0.84, maxBytes: 800 * 1024, minDimension: 1024, preferWebp: true },
  committeeAvatar: { maxDimension: 512, quality: 0.82, maxBytes: 150 * 1024, minDimension: 256, preferWebp: true },
  profileAvatar: { maxDimension: 512, quality: 0.82, maxBytes: 150 * 1024, minDimension: 256, preferWebp: true },
} as const satisfies Record<string, ImageUploadOptions>;

export type ImageUploadPreset = keyof typeof IMAGE_UPLOAD_PRESETS;

const MIME_TO_EXTENSION: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/apng': 'apng',
};

const PRESERVED_IMAGE_EXTENSIONS = ['gif', 'svg', 'apng'];

export const getFileExtension = (name?: string | null): string => {
  const match = (name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] || '';
};

export const extensionForMimeType = (mimeType?: string | null, fallbackName?: string | null): string => {
  const normalized = (mimeType || '').toLowerCase().split(';')[0].trim();
  return MIME_TO_EXTENSION[normalized] || getFileExtension(fallbackName) || 'jpg';
};

/** GIF, APNG and SVG must not be rasterised because that would drop animation/vector data. */
export const isPreservedImage = (file: Pick<File, 'name' | 'type'>): boolean => {
  const mime = (file.type || '').toLowerCase();
  const ext = getFileExtension(file.name);
  return (
    mime === 'image/gif' ||
    mime === 'image/svg+xml' ||
    mime === 'image/apng' ||
    PRESERVED_IMAGE_EXTENSIONS.includes(ext)
  );
};

export const formatFileSizeMB = (bytes: number): string => `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

let webpEncodeSupport: boolean | null = null;

const canEncodeWebp = (): boolean => {
  if (webpEncodeSupport !== null) return webpEncodeSupport;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    webpEncodeSupport = canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    webpEncodeSupport = false;
  }
  return webpEncodeSupport;
};

const loadImageElement = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    };
    img.src = objectUrl;
  });

const encodeCanvasBlob = (
  img: HTMLImageElement,
  width: number,
  height: number,
  mimeType: string,
  quality: number
): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('ไม่สามารถสร้าง canvas context ได้'));
      return;
    }

    // JPEG has no alpha channel; fill white so transparent PNGs do not turn black.
    if (mimeType === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('ไม่สามารถบีบอัดรูปภาพได้'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });

const resolveUploadOptions = (
  presetOrOptions: ImageUploadPreset | ImageUploadOptions = 'news'
): Required<ImageUploadOptions> => {
  const raw = typeof presetOrOptions === 'string'
    ? (IMAGE_UPLOAD_PRESETS[presetOrOptions] || IMAGE_UPLOAD_PRESETS.news)
    : presetOrOptions;
  return {
    maxDimension: Math.max(64, Math.round(raw.maxDimension || 1600)),
    quality: Math.min(1, Math.max(0.3, raw.quality || 0.82)),
    maxBytes: Math.max(16 * 1024, Math.round(raw.maxBytes || 600 * 1024)),
    minDimension: Math.max(64, Math.round(raw.minDimension || 512)),
    preferWebp: raw.preferWebp !== false,
  };
};

/**
 * Optimises an image in-browser before uploading to public Storage:
 * - resizes to a sensible display dimension
 * - encodes to WebP when supported (JPEG fallback)
 * - progressively lowers quality / size until it fits the max-byte target
 * - preserves GIF, APNG and SVG byte-for-byte so animations/vectors remain intact
 */
export const optimizeImageForUpload = async (
  file: File,
  presetOrOptions: ImageUploadPreset | ImageUploadOptions = 'news'
): Promise<OptimizedImageResult> => {
  const lowerName = file.name.toLowerCase();
  const isImage = file.type.startsWith('image/') || /\.(gif|svg|apng|png|jpe?g|webp|bmp|avif)$/i.test(lowerName);
  if (!isImage) {
    throw new Error('ไฟล์ที่เลือกไม่ใช่รูปภาพ');
  }

  if (isPreservedImage(file)) {
    const ext = getFileExtension(file.name);
    let mimeType = (file.type || '').toLowerCase().split(';')[0].trim();
    let extension = extensionForMimeType(mimeType, file.name);
    if (ext === 'svg') {
      mimeType = 'image/svg+xml';
      extension = 'svg';
    } else if (ext === 'gif') {
      mimeType = 'image/gif';
      extension = 'gif';
    } else if (ext === 'apng') {
      mimeType = 'image/apng';
      extension = 'apng';
    } else if (!mimeType) {
      mimeType = 'image/gif';
    }
    return {
      file,
      width: 0,
      height: 0,
      mimeType,
      extension,
      originalBytes: file.size,
      optimizedBytes: file.size,
      optimized: false,
    };
  }

  const options = resolveUploadOptions(presetOrOptions);
  const img = await loadImageElement(file);
  const originalWidth = img.naturalWidth || img.width;
  const originalHeight = img.naturalHeight || img.height;
  if (!originalWidth || !originalHeight) {
    throw new Error('ไม่สามารถอ่านขนาดรูปภาพได้');
  }

  let targetWidth = originalWidth;
  let targetHeight = originalHeight;
  if (targetWidth > options.maxDimension || targetHeight > options.maxDimension) {
    if (targetWidth >= targetHeight) {
      targetHeight = Math.max(1, Math.round((targetHeight * options.maxDimension) / targetWidth));
      targetWidth = options.maxDimension;
    } else {
      targetWidth = Math.max(1, Math.round((targetWidth * options.maxDimension) / targetHeight));
      targetHeight = options.maxDimension;
    }
  }

  const requestedMime = options.preferWebp && canEncodeWebp() ? 'image/webp' : 'image/jpeg';
  const qualitySteps = Array.from(new Set([options.quality, 0.76, 0.68, 0.6, 0.52].filter((q) => q <= options.quality)));
  if (qualitySteps.length === 0) qualitySteps.push(options.quality);

  let width = targetWidth;
  let height = targetHeight;
  let chosenBlob: Blob | null = null;
  let smallestBlob: Blob | null = null;
  let chosenMime = requestedMime;

  // Up to three rounds (original capped size + two downscales) to honour maxBytes.
  for (let round = 0; round < 3 && !chosenBlob; round++) {
    for (const quality of qualitySteps) {
      let blob = await encodeCanvasBlob(img, width, height, chosenMime, quality);
      // Some browsers silently return PNG when WebP encoding is unavailable.
      if (chosenMime === 'image/webp' && blob.type !== 'image/webp') {
        chosenMime = 'image/jpeg';
        blob = await encodeCanvasBlob(img, width, height, 'image/jpeg', quality);
      }
      if (!smallestBlob || blob.size < smallestBlob.size) {
        smallestBlob = blob;
        chosenMime = blob.type || chosenMime;
      }
      if (blob.size <= options.maxBytes) {
        chosenBlob = blob;
        chosenMime = blob.type || chosenMime;
        break;
      }
    }
    if (chosenBlob) break;

    const longestEdge = Math.max(width, height);
    if (longestEdge <= options.minDimension) break;
    const scale = Math.max(0.5, Math.min(0.82, options.minDimension / longestEdge));
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const finalBlob = chosenBlob || smallestBlob;
  if (!finalBlob) {
    throw new Error('ไม่สามารถบีบอัดรูปภาพได้');
  }

  const normalizedMime = (finalBlob.type || chosenMime || 'image/jpeg').toLowerCase();
  const extension = extensionForMimeType(normalizedMime, file.name);
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';

  // If the original is already small, within dimension limits and no larger than
  // our re-encoded result, keep the original bytes to avoid quality/size regressions.
  const originalMime = (file.type || '').toLowerCase();
  const originalAlreadyEfficient =
    ['image/jpeg', 'image/webp', 'image/png'].includes(originalMime) &&
    originalWidth <= options.maxDimension &&
    originalHeight <= options.maxDimension &&
    file.size <= options.maxBytes &&
    file.size <= finalBlob.size;

  if (originalAlreadyEfficient) {
    return {
      file,
      width: originalWidth,
      height: originalHeight,
      mimeType: originalMime,
      extension: extensionForMimeType(originalMime, file.name),
      originalBytes: file.size,
      optimizedBytes: file.size,
      optimized: false,
    };
  }

  const optimizedFile = new File([finalBlob], `${baseName}.${extension}`, {
    type: normalizedMime,
    lastModified: Date.now(),
  });

  return {
    file: optimizedFile,
    width,
    height,
    mimeType: normalizedMime,
    extension,
    originalBytes: file.size,
    optimizedBytes: optimizedFile.size,
    optimized: true,
  };
};

/**
 * Backwards-compatible wrapper. New upload code should call
 * `optimizeImageForUpload` with one of the named presets instead.
 */
export const compressImageClientSide = async (
  file: File,
  maxDimension = 1600,
  quality = 0.84
): Promise<OptimizedImageResult> => {
  return optimizeImageForUpload(file, {
    maxDimension,
    quality,
    maxBytes: 800 * 1024,
    minDimension: Math.min(1024, Math.round(maxDimension * 0.6)),
    preferWebp: true,
  });
};
