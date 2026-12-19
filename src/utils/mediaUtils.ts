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
 * Compresses and optimizes large image files in-browser using HTML5 Canvas.
 * Can take a 10MB-50MB photo and compress it down to an ultra-sharp HD file (< 2MB)
 * while preserving aspect ratio.
 * 
 * NOTE: For animated GIF and SVG, it intentionally skips canvas compression to
 * preserve 100% of the animation frames and vector data intact!
 */
export const compressImageClientSide = async (
  file: File, 
  maxDimension = 2560, 
  quality = 0.88
): Promise<{ file: File; dataUrl: string; width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    // If it's not an image (e.g. video), return as-is
    if (!file.type.startsWith('image/')) {
      return reject(new Error('ไฟล์ที่เลือกไม่ใช่รูปภาพ'));
    }

    const lowerName = file.name.toLowerCase();
    const isAnimatedOrVector = 
      file.type === 'image/gif' || 
      file.type === 'image/svg+xml' || 
      lowerName.endsWith('.gif') || 
      lowerName.endsWith('.svg');

    // If it's a GIF or SVG, NEVER re-encode with canvas - preserve full animation & vectors!
    if (isAnimatedOrVector) {
      return resolve({
        file,
        dataUrl: URL.createObjectURL(file),
        width: 0,
        height: 0
      });
    }

    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Calculate target dimensions while preserving aspect ratio
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ไม่สามารถสร้าง canvas context ได้'));
          return;
        }

        // Use high quality image smoothing
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Export as JPEG with chosen quality
        const outputMimeType = 'image/jpeg';
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('ไม่สามารถบีบอัดรูปภาพได้'));
              return;
            }

            const optimizedFile = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
              type: outputMimeType,
              lastModified: Date.now()
            });

            resolve({
              file: optimizedFile,
              dataUrl: canvas.toDataURL(outputMimeType, quality),
              width,
              height
            });
          },
          outputMimeType,
          quality
        );
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};
