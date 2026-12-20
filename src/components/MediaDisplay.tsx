import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  Play, Maximize2, Film, Image as ImageIcon, 
  X, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Images, AlertTriangle,
  VolumeX
} from 'lucide-react';
import { detectMediaType } from '@/utils/mediaUtils';
import { withBase } from '@/utils/basePath';
import { useVideoAutoplay } from '@/hooks/useVideoAutoplay';

interface MediaDisplayProps {
  src?: string | null;
  alt?: string;
  mode?: 'card' | 'detail' | 'preview';
  className?: string;
  fallbackSrc?: string;
  facebookEmbed?: string | null;
  aspectRatioClass?: string;
  gallery?: string[];
  autoPlay?: boolean;
}

export const MediaDisplay: React.FC<MediaDisplayProps> = ({
  src,
  alt = 'รูปภาพข่าวสาร',
  mode = 'card',
  className = '',
  fallbackSrc = '',
  facebookEmbed,
  aspectRatioClass = 'h-48 sm:h-52',
  gallery = [],
  autoPlay,
}) => {
  const { autoPlay: globalAutoPlay, toggleAutoPlay } = useVideoAutoplay();
  // If autoPlay prop is explicitly passed, use it; otherwise use the global user setting (default: true)
  const isAutoPlayEnabled = autoPlay !== undefined ? autoPlay : globalAutoPlay;

  const [hasError, setHasError] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [videoHasPicture, setVideoHasPicture] = useState(true);
  const [isMuted, setIsMuted] = useState(mode === 'card'); // Cards must be muted for browser autoplay policies
  const [isInViewport, setIsInViewport] = useState(mode !== 'card');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Compile active gallery list (never auto-inject unrelated placeholder images)
  const mediaList: string[] = React.useMemo(() => {
    const list: string[] = [];
    const addUnique = (rawUrl: string, prepend = false) => {
      const resolved = withBase(rawUrl.trim());
      if (!resolved || list.includes(resolved)) return;
      if (prepend) list.unshift(resolved);
      else list.push(resolved);
    };
    if (gallery && gallery.length > 0) {
      gallery.forEach((url) => {
        if (url && typeof url === 'string' && url.trim()) addUnique(url);
      });
    }
    if (src && src.trim()) addUnique(src, true);
    if (list.length === 0 && fallbackSrc) {
      return [withBase(fallbackSrc)];
    }
    return list;
  }, [src, gallery, fallbackSrc]);

  // Current media item
  const currentMediaUrl = mediaList[currentIndex] || withBase(src) || withBase(fallbackSrc) || '';
  const mediaInfo = detectMediaType(currentMediaUrl, currentIndex === 0 ? facebookEmbed : null);
  const effectiveSrc = hasError || !currentMediaUrl ? withBase(fallbackSrc) : currentMediaUrl;

  // IntersectionObserver: Pause card videos when scrolled out of viewport to preserve 60fps scroll performance
  useEffect(() => {
    const video = videoRef.current;
    if (!video || mode !== 'card') {
      setIsInViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setIsInViewport(entries[0].isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [mode, effectiveSrc]);

  useEffect(() => {
    setVideoHasPicture(true);
  }, [effectiveSrc]);

  // Handle autoplay / pause IMMEDIATELY in real-time across ALL modes (card, detail, preview)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || mediaInfo.type !== 'video') return;

    if (isAutoPlayEnabled && isInViewport) {
      if (mode === 'card') {
        video.muted = true;
      }
      const promise = video.play();
      if (promise !== undefined) {
        promise.catch(() => {
          // If browser policy blocked unmuted autoplay (e.g. in detail view), mute and play
          video.muted = true;
          setIsMuted(true);
          video.play().catch(() => {});
        });
      }
    } else {
      // Immediately pause whenever autoplay is turned OFF or scrolled off-screen!
      video.pause();
    }
  }, [isAutoPlayEnabled, isInViewport, mode, mediaInfo.type, effectiveSrc]);

  // Extract YouTube ID if applicable
  const ytMatch = effectiveSrc.match(/(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i);
  const ytId = ytMatch ? ytMatch[1] : null;
  const ytThumbnail = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null;

  // Navigation handlers
  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setZoomLevel(1);
    setCurrentIndex((prev) => (prev + 1) % mediaList.length);
  };

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setZoomLevel(1);
    setCurrentIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length);
  };

  const handleFrameClick = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    setCurrentIndex(index);
    setZoomLevel(1);
    setIsLightboxOpen(true);
  };

  // Helper to render media item inside a card frame
  const renderFrameContent = (mediaUrl: string, index: number, isCollage: boolean = false) => {
    const itemInfo = detectMediaType(mediaUrl, index === 0 ? facebookEmbed : null);
    const itemSrc = hasError || !mediaUrl ? withBase(fallbackSrc) : mediaUrl;

    if (itemInfo.type === 'youtube') {
      const ytMatch = itemSrc.match(/(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i);
      const ytId = ytMatch ? ytMatch[1] : null;
      const thumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : itemSrc;

      return (
        <div className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
          <img
            src={thumb}
            alt={alt}
            className="w-full h-full object-cover transition-transform duration-300 group-hover/frame:scale-105"
          />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-10 h-10 rounded-full bg-[#8b0000]/90 text-white flex items-center justify-center shadow-lg backdrop-blur-xs">
              <Play size={18} className="fill-current ml-0.5" />
            </div>
          </div>
          <div className="absolute bottom-2 right-2 z-10 flex items-center gap-1 bg-black/75 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm border border-white/10">
            <Film size={10} />
            <span>YouTube</span>
          </div>
        </div>
      );
    }

    if (itemInfo.type === 'video') {
      return (
        <div className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
          {index === 0 && !isCollage ? (
            <video
              ref={videoRef}
              src={itemSrc}
              autoPlay={isAutoPlayEnabled && isInViewport}
              muted
              loop
              playsInline
              preload={isAutoPlayEnabled && isInViewport ? "auto" : "none"}
              onCanPlay={() => {
                if (isAutoPlayEnabled && isInViewport && videoRef.current && videoRef.current.paused) {
                  videoRef.current.play().catch(() => {});
                }
              }}
              className="max-h-full max-w-full object-contain mx-auto"
            />
          ) : (
            <>
              <video
                src={itemSrc}
                muted
                playsInline
                preload="metadata"
                className="w-full h-full object-cover transition-transform duration-300 group-hover/frame:scale-105"
              />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-9 h-9 rounded-full bg-[#8b0000]/90 text-white flex items-center justify-center shadow-md backdrop-blur-xs">
                  <Play size={16} className="fill-current ml-0.5" />
                </div>
              </div>
            </>
          )}
          <div className="absolute bottom-2 right-2 z-10 flex items-center gap-1 bg-black/75 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm border border-white/10">
            <Film size={10} className={isAutoPlayEnabled && index === 0 ? "text-emerald-400" : "text-slate-300"} />
            <span>{isCollage ? 'วิดีโอ' : isAutoPlayEnabled ? 'วิดีโอ (Auto)' : 'วิดีโอ (หยุดเล่น)'}</span>
          </div>
        </div>
      );
    }

    return (
      <div className="relative w-full h-full bg-slate-900 overflow-hidden">
        <img
          src={itemSrc}
          alt={`${alt} ${index + 1}`}
          loading="lazy"
          decoding="async"
          onError={() => setHasError(true)}
          className="relative z-10 w-full h-full object-cover transition-transform duration-300 group-hover/frame:scale-105"
        />
        {itemInfo.isGif && (
          <div className="absolute top-2 right-2 z-20 bg-purple-600/90 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-sm tracking-wider">
            GIF
          </div>
        )}
      </div>
    );
  };

  // Keyboard navigation
  useEffect(() => {
    if (!isLightboxOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLightboxOpen(false);
        setZoomLevel(1);
      } else if (e.key === 'ArrowRight' && mediaList.length > 1) {
        handleNext();
      } else if (e.key === 'ArrowLeft' && mediaList.length > 1) {
        handlePrev();
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLightboxOpen, mediaList.length]);

  // FULLSCREEN LIGHTBOX MODAL
  const renderLightbox = () => {
    if (!isLightboxOpen || typeof document === 'undefined') return null;

    return createPortal(
      <div 
        className="fixed inset-0 z-[99999] flex flex-col items-center justify-between text-white select-none animate-in fade-in duration-200"
        onClick={() => {
          setIsLightboxOpen(false);
          setZoomLevel(1);
        }}
      >
        {/* Lightbox Top Header Bar */}
        <div 
          className="w-full flex items-center justify-between px-4 sm:px-6 py-3.5 bg-gradient-to-b from-black/90 to-transparent z-10"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 max-w-[65%] sm:max-w-[75%]">
            <div className="p-1.5 rounded-lg bg-white/10 text-white/90">
              {mediaInfo.type === 'video' || mediaInfo.type === 'youtube' ? <Film size={16} /> : <ImageIcon size={16} />}
            </div>
            <p className="text-sm font-medium truncate text-white/90">
              {alt} {mediaList.length > 1 ? `(${currentIndex + 1}/${mediaList.length})` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Zoom Toggle Button (For images only) */}
            {mediaInfo.type === 'image' && (
              <button
                type="button"
                onClick={() => setZoomLevel((prev) => (prev >= 2.5 ? 1 : prev + 0.5))}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 transition-colors text-white border border-white/10 cursor-pointer"
                title="ซูมเข้า/ออก"
              >
                {zoomLevel > 1 ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
                <span>{Math.round(zoomLevel * 100)}%</span>
              </button>
            )}

            {/* Close Button */}
            <button
              type="button"
              onClick={() => {
                setIsLightboxOpen(false);
                setZoomLevel(1);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#8b0000] hover:bg-[#6b0000] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
              title="ปิดหน้าต่างขยายรูป (Esc)"
            >
              <X size={16} />
              <span>ปิด</span>
            </button>
          </div>
        </div>

        {/* Center Viewport */}
        <div 
          className="relative flex-1 w-full h-full flex items-center justify-center p-2 sm:p-6 overflow-hidden"
          onClick={() => {
            setIsLightboxOpen(false);
            setZoomLevel(1);
          }}
        >
          {/* Navigation Arrows for Multiple Media */}
          {mediaList.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                className="absolute left-3 sm:left-6 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md transition-transform hover:scale-110 active:scale-95 border border-white/20 shadow-xl cursor-pointer"
                title="รูปก่อนหน้า (ลูกศรซ้าย)"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="absolute right-3 sm:right-6 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md transition-transform hover:scale-110 active:scale-95 border border-white/20 shadow-xl cursor-pointer"
                title="รูปถัดไป (ลูกศรขวา)"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}

          {/* Media Content */}
          {mediaInfo.type === 'youtube' && mediaInfo.embedUrl ? (
            <div 
              className="w-full max-w-4xl aspect-video max-h-[82vh] rounded-xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <iframe
                src={mediaInfo.embedUrl}
                title={alt}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : mediaInfo.type === 'video' ? (
            <div 
              className="w-full max-w-4xl aspect-video max-h-[82vh] rounded-xl overflow-hidden shadow-2xl bg-black flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <video
                src={effectiveSrc}
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <img
              src={effectiveSrc}
              alt={alt}
              style={{ transform: `scale(${zoomLevel})` }}
              className={`max-w-[95vw] max-h-[82vh] object-contain rounded-xl shadow-2xl transition-transform duration-200 select-none ${
                zoomLevel > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
              onClick={(e) => {
                e.stopPropagation();
                setZoomLevel((prev) => (prev === 1 ? 1.75 : 1));
              }}
            />
          )}
        </div>

        {/* Bottom Bar Info & Thumbnail Strip */}
        <div 
          className="w-full flex flex-col items-center pb-3 text-xs text-white/70 gap-2 z-10 bg-gradient-to-t from-black/90 to-transparent pt-3"
          onClick={(e) => e.stopPropagation()}
        >
          {mediaList.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto max-w-[90vw] px-2 py-1 scrollbar-none">
              {mediaList.map((url, idx) => {
                const itemInfo = detectMediaType(url);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setZoomLevel(1);
                    }}
                    className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 cursor-pointer ${
                      idx === currentIndex ? 'border-[#8b0000] scale-105 shadow-md' : 'border-white/20 opacity-55 hover:opacity-100'
                    }`}
                  >
                    {itemInfo.type === 'video' || itemInfo.type === 'youtube' ? (
                      <div className="w-full h-full bg-slate-800 flex items-center justify-center text-white">
                        <Play size={14} className="fill-current" />
                      </div>
                    ) : (
                      <img src={url} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="text-center pointer-events-none">
            {mediaList.length > 1 ? (
              <span>กดปุ่มลูกศร ◀ ▶ เพื่อเปลี่ยนรูป • กด <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-white font-mono text-[11px]">Esc</kbd> เพื่อปิด</span>
            ) : (
              <span>คลิกที่รูปเพื่อซูม • คลิกพื้นที่ว่างหรือกด <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-white font-mono text-[11px]">Esc</kbd> เพื่อปิด</span>
            )}
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // If there is no real image, video, or fallback configured, render nothing (keep post clean/empty)
  if (mediaList.length === 0 || !effectiveSrc) {
    return null;
  }

  // CARD MODE (Facebook-style Collage: Max 3 frames, +N overlay, clicking opens Lightbox)
  if (mode === 'card') {
    const totalCount = mediaList.length;

    return (
      <div className={`relative ${aspectRatioClass} w-full overflow-hidden bg-slate-950 select-none ${className}`}>
        {totalCount <= 1 ? (
          /* Single Media Display */
          <div 
            className="relative w-full h-full group/frame cursor-pointer"
            onClick={(e) => handleFrameClick(e, 0)}
          >
            {renderFrameContent(effectiveSrc, 0, false)}
          </div>
        ) : (
          /* 2+ Photos: Clean 50% / 50% split at full height with NO photo covered up */
          <div className="grid grid-cols-2 gap-0.5 w-full h-full relative">
            <div 
              className="relative w-full h-full group/frame cursor-pointer overflow-hidden"
              onClick={(e) => handleFrameClick(e, 0)}
            >
              {renderFrameContent(mediaList[0], 0, true)}
            </div>
            <div 
              className="relative w-full h-full group/frame cursor-pointer overflow-hidden"
              onClick={(e) => handleFrameClick(e, 1)}
            >
              {renderFrameContent(mediaList[1], 1, true)}
            </div>

            {/* Sleek Floating Album Pill in corner (only if more than 2 photos, never obscuring/covering the image) */}
            {totalCount > 2 && (
              <div 
                className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-1.5 bg-black/80 backdrop-blur-md text-white text-[11px] font-bold px-3 py-1 rounded-full border border-white/20 shadow-xl pointer-events-none"
              >
                <Images size={13} className="text-[#8b0000]" />
                <span>+{totalCount - 2} รูป</span>
              </div>
            )}
          </div>
        )}

        {/* Fullscreen Lightbox Portal */}
        {renderLightbox()}
      </div>
    );
  }

  // DETAIL / MODAL MODE
  if (mode === 'detail') {
    return (
      <div className="space-y-3">
        <div className={`relative w-full max-h-[75vh] flex items-center justify-center bg-slate-950 rounded-xl overflow-hidden border border-border shadow-inner group ${className}`}>
          {/* Ambient Glow */}
          <div 
            className="absolute inset-0 w-full h-full bg-cover bg-center filter blur-2xl opacity-25 scale-125 pointer-events-none"
            style={{ backgroundImage: `url(${ytThumbnail || effectiveSrc})` }}
            aria-hidden="true"
          />

          {/* Previous / Next buttons for multi-media */}
          {mediaList.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                className="absolute left-2.5 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 border border-white/20 shadow-md cursor-pointer"
                title="รูปก่อนหน้า"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="absolute right-2.5 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 border border-white/20 shadow-md cursor-pointer"
                title="รูปถัดไป"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}

          {/* Media Content */}
          {mediaInfo.type === 'youtube' && mediaInfo.embedUrl ? (
            <div className="relative z-10 w-full aspect-video max-h-[70vh]">
              <iframe
                key={isAutoPlayEnabled ? 'yt-auto' : 'yt-manual'}
                src={isAutoPlayEnabled ? `${mediaInfo.embedUrl}${mediaInfo.embedUrl.includes('?') ? '&' : '?'}autoplay=1&mute=1` : mediaInfo.embedUrl}
                title={alt}
                className="w-full h-full rounded-lg"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : mediaInfo.type === 'video' ? (
            <div className="relative z-10 w-full aspect-video max-h-[75vh] flex items-center justify-center bg-black rounded-lg overflow-hidden p-1 group/video">
              <video
                ref={videoRef}
                src={effectiveSrc}
                controls
                autoPlay={isAutoPlayEnabled}
                muted={isMuted}
                playsInline
                preload="auto"
                onCanPlay={() => {
                  if (isAutoPlayEnabled && videoRef.current && videoRef.current.paused) {
                    videoRef.current.play().catch(() => {});
                  }
                }}
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth === 0 && v.duration > 0) setVideoHasPicture(false);
                }}
                onPlaying={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth === 0) setVideoHasPicture(false);
                }}
                className="w-full h-full object-contain mx-auto rounded-lg shadow-2xl"
              />

              {/* Detail Video Controls Overlay */}
              <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
                {isMuted && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (videoRef.current) {
                        videoRef.current.muted = false;
                        setIsMuted(false);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-600/90 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg backdrop-blur-md transition-all active:scale-95 cursor-pointer border border-amber-400/30"
                    title="คลิกเพื่อเปิดเสียง"
                  >
                    <VolumeX size={14} />
                    <span>เปิดเสียง</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleAutoPlay();
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 backdrop-blur-md transition-all shadow-md active:scale-95 border cursor-pointer ${
                    isAutoPlayEnabled
                      ? 'bg-emerald-600/85 hover:bg-emerald-600 text-white border-emerald-400/40'
                      : 'bg-black/70 hover:bg-black/90 text-slate-300 border-white/20'
                  }`}
                  title={isAutoPlayEnabled ? 'เล่นวิดีโออัตโนมัติ: เปิดอยู่ (คลิกเพื่อปิด)' : 'เล่นวิดีโออัตโนมัติ: ปิดอยู่ (คลิกเพื่อเปิด)'}
                >
                  <Film size={13} className={isAutoPlayEnabled ? 'text-white' : 'text-slate-400'} />
                  <span>เล่นอัตโนมัติ: {isAutoPlayEnabled ? 'เปิด' : 'ปิด'}</span>
                </button>
              </div>
              {!videoHasPicture && (
                <div className="absolute inset-0 bg-black/92 flex flex-col items-center justify-center p-4 text-center z-20 text-white pointer-events-auto">
                  <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mb-2">
                    <AlertTriangle size={24} />
                  </div>
                  <p className="text-sm font-bold text-amber-300">เบราว์เซอร์ไม่สามารถถอดรหัสภาพวิดีโอนี้ได้ (H.265 / HEVC)</p>
                  <p className="text-xs text-slate-300 mt-1 max-w-sm leading-relaxed">
                    Google Chrome บน Windows ไม่รองรับภาพ Codec H.265 จึงมีเฉพาะเสียง<br />
                    <span className="text-amber-200 font-semibold">แนะนำ: แปลงเป็น H.264 (MP4) หรือวางลิงก์ YouTube</span>
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="relative z-10 w-full max-h-[75vh] flex items-center justify-center p-2">
              <img
                src={effectiveSrc}
                alt={alt}
                onError={() => setHasError(true)}
                onClick={() => setIsLightboxOpen(true)}
                title="คลิกเพื่อขยายดูรูปขนาดเต็ม"
                className="max-h-[70vh] w-auto max-w-full object-contain mx-auto rounded-lg shadow-2xl select-none cursor-zoom-in hover:opacity-95 transition-all"
              />
              {/* In-page Full Image Lightbox Button */}
              {effectiveSrc && effectiveSrc !== fallbackSrc && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsLightboxOpen(true);
                  }}
                  title="ขยายดูรูปภาพขนาดเต็มในหน้าเว็บไซต์"
                  className="absolute top-3 right-3 z-20 flex items-center gap-1.5 bg-black/70 hover:bg-black/90 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-md backdrop-blur-md transition-all border border-white/10 hover:border-white/30 active:scale-95 cursor-pointer"
                >
                  <Maximize2 size={13} />
                  <span>ดูรูปเต็ม</span>
                </button>
              )}
            </div>
          )}

          {/* Count Badge on detail viewer */}
          {mediaList.length > 1 && (
            <div className="absolute bottom-3 right-3 z-20 bg-black/75 backdrop-blur-sm text-white text-xs font-bold px-2.5 py-1 rounded-md border border-white/10 pointer-events-none">
              {currentIndex + 1} / {mediaList.length}
            </div>
          )}
        </div>

        {/* Thumbnail Carousel Bar */}
        {mediaList.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-1 scrollbar-thin">
            {mediaList.map((url, idx) => {
              const itemInfo = detectMediaType(url);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 cursor-pointer ${
                    idx === currentIndex
                      ? 'border-[#FFD166] scale-105 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 opacity-60 hover:opacity-100'
                  }`}
                >
                  {itemInfo.type === 'video' || itemInfo.type === 'youtube' ? (
                    <div className="w-full h-full bg-slate-900 flex items-center justify-center text-white">
                      <Play size={16} className="fill-current text-[#8b0000]" />
                    </div>
                  ) : (
                    <img src={url} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* In-Page Lightbox Modal */}
        {renderLightbox()}
      </div>
    );
  }

  // PREVIEW MODE (for Admin & Creation Form)
  return (
    <div className={`relative w-full rounded-xl overflow-hidden border border-border bg-slate-950 ${className}`}>
      {mediaInfo.type === 'youtube' && mediaInfo.embedUrl ? (
        <div className="aspect-video w-full max-h-72">
          <iframe src={mediaInfo.embedUrl} title="Preview" className="w-full h-full" />
        </div>
      ) : mediaInfo.type === 'video' ? (
        <div className="relative w-full aspect-video max-h-72 bg-black flex items-center justify-center overflow-hidden">
          <video 
            src={effectiveSrc} 
            controls 
            playsInline 
            preload="metadata"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (v.videoWidth === 0 && v.duration > 0) setVideoHasPicture(false);
            }}
            onPlaying={(e) => {
              const v = e.currentTarget;
              if (v.videoWidth === 0) setVideoHasPicture(false);
            }}
            className="w-full h-full object-contain mx-auto" 
          />
          {!videoHasPicture && (
            <div className="absolute inset-0 bg-black/92 flex flex-col items-center justify-center p-4 text-center z-20 text-white pointer-events-auto">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mb-1.5">
                <AlertTriangle size={20} />
              </div>
              <p className="text-xs font-bold text-amber-300">เบราว์เซอร์ไม่รองรับภาพวิดีโอนี้ (H.265 / HEVC)</p>
              <p className="text-[11px] text-slate-300 mt-0.5 max-w-xs leading-relaxed">
                Chrome บน Windows ไม่มีตัวถอดรหัสภาพ H.265 จึงมีแต่เสียง<br />
                <span className="text-amber-200 font-semibold">แนะนำ: แปลงเป็น H.264 (MP4) หรือวางลิงก์ YouTube</span>
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="relative h-56 flex items-center justify-center overflow-hidden bg-slate-900">
          <div 
            className="absolute inset-0 bg-cover bg-center filter blur-md opacity-35"
            style={{ backgroundImage: `url(${effectiveSrc})` }}
          />
          <img
            src={effectiveSrc}
            alt={alt}
            onError={() => setHasError(true)}
            className="relative z-10 max-h-52 max-w-full object-contain mx-auto"
          />
        </div>
      )}
    </div>
  );
};

export default MediaDisplay;
