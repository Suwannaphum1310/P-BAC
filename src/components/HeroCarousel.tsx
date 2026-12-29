import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { useVideoAutoplay } from '@/hooks/useVideoAutoplay';
import { detectMediaType } from '@/utils/mediaUtils';
import MobileHeroPoster from './MobileHeroPoster';
import { withBase } from '@/utils/basePath';
import {
  DEFAULT_HERO_SLIDES,
  heroSlideService,
  type HeroSlide,
  type HeroTransition,
} from '@/services/heroSlideService';

const isTouchDevice = () => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
};

const transitionClasses = (transition: HeroTransition, active: boolean, index: number, current: number) => {
  if (!active) {
    if (transition === 'slide') return index < current ? '-translate-x-8' : 'translate-x-8';
    if (transition === 'zoom') return 'scale-105';
    return '';
  }
  return transition === 'zoom' ? 'scale-100' : 'translate-x-0';
};

interface HeroCarouselProps {
  children?: React.ReactNode;
}

const HeroCarousel = ({ children }: HeroCarouselProps) => {
  const { lang } = useLanguage();
  // Kept for external YouTube embeds only; direct Storage video is click-to-play.
  const { autoPlay: videoAutoPlay } = useVideoAutoplay();
  const [slides, setSlides] = useState<HeroSlide[]>(DEFAULT_HERO_SLIDES);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isViewingPoster, setIsViewingPoster] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  );
  const [containerEl, setContainerEl] = useState<HTMLElement | null>(null);
  const setContainerRef = useCallback((element: HTMLElement | null) => setContainerEl(element), []);
  const [isHeroVisible, setIsHeroVisible] = useState(true);
  const [isDocumentVisible, setIsDocumentVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState !== 'hidden'
  );
  const touchStartX = useRef<number | null>(null);
  const [mobileViewport, mobileCarousel] = useEmblaCarousel({
    loop: true,
    duration: 24,
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
  });

  // Stop auto-advancing while the hero is off-screen or the tab is in the background.
  // Otherwise the carousel keeps downloading later slide media that nobody is viewing.
  useEffect(() => {
    if (!containerEl || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => setIsHeroVisible(entries[0]?.isIntersecting !== false),
      { threshold: 0.05 }
    );
    observer.observe(containerEl);
    return () => observer.disconnect();
  }, [containerEl]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibilityChange = () => setIsDocumentVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    let alive = true;
    heroSlideService.getPublishedSlides().then((data) => {
      if (!alive || !data.length) return;
      setSlides(data);
      setActiveIndex((current) => Math.min(current, data.length - 1));
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query = window.matchMedia('(max-width: 767px)');
    const handleChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    setIsMobile(query.matches);
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  // Embla handles dragging and animates the same track for dots and autoplay.
  useEffect(() => {
    if (!mobileCarousel) return;
    const select = () => setActiveIndex(mobileCarousel.selectedScrollSnap());
    mobileCarousel.on('select', select);
    return () => { mobileCarousel.off('select', select); };
  }, [mobileCarousel]);

  useEffect(() => {
    if (mobileCarousel && mobileCarousel.selectedScrollSnap() !== activeIndex) {
      mobileCarousel.scrollTo(activeIndex);
    }
  }, [activeIndex, mobileCarousel]);

  const activeSlide = slides[activeIndex] || slides[0];
  const activeDuration = activeSlide?.duration_ms || 6500;
  // Directly stored videos are click-to-play, so keep their slide on screen until
  // the visitor finishes watching or navigates manually instead of advancing away.
  const activeIsDirectVideo = detectMediaType(activeSlide?.media_url || '').type === 'video';
  const shouldAdvance = isPlaying && !isHovered && !isViewingPoster && isHeroVisible && isDocumentVisible && !activeIsDirectVideo && slides.length > 1;

  useEffect(() => {
    if (!shouldAdvance) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, activeDuration);
    return () => window.clearTimeout(timer);
  }, [activeDuration, activeIndex, shouldAdvance, slides.length]);

  const goTo = (index: number) => {
    setActiveIndex((index + slides.length) % slides.length);
  };

  const handleTouchStart = (event: React.TouchEvent) => {
    const target = event.target as HTMLElement;
    if (target.closest('button, a, video, iframe')) {
      touchStartX.current = null;
      return;
    }
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 50) return;
    goTo(activeIndex + (delta < 0 ? 1 : -1));
  };

  const handleCardMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (isTouchDevice()) return;
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
    card.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
  };

  const magneticMove = (event: React.MouseEvent<HTMLAnchorElement>, ref: React.RefObject<HTMLAnchorElement>) => {
    if (isTouchDevice() || !ref.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    ref.current.style.transition = 'transform 0.1s ease-out';
    ref.current.style.transform = `translate3d(${(x / (rect.width / 2)) * 14}px, ${(y / (rect.height / 2)) * 10}px, 0) scale(1.04)`;
  };

  const magneticLeave = (ref: React.RefObject<HTMLAnchorElement>) => {
    if (!ref.current) return;
    ref.current.style.transition = 'transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    ref.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
  };

  const applyRef = useRef<HTMLAnchorElement>(null);

  const getSlideBadge = (slide: HeroSlide) => {
    const title = (lang === 'th' ? slide.title_th : slide.title_en) || '';
    const th = lang === 'th';
    if (/สมัคร|admission|enrol|enroll/i.test(title)) return th ? 'รับสมัครนักศึกษาใหม่' : 'Admission Open';
    if (/หลักสูตร|program|course/i.test(title)) return th ? 'หลักสูตรที่เปิดสอน' : 'Study Programs';
    if (/ข่าว|กิจกรรม|news|event|activit/i.test(title)) return th ? 'ข่าวสารและกิจกรรม' : 'News & Activities';
    return th ? 'ประชาสัมพันธ์' : 'Announcement';
  };

  const renderMedia = (slide: HeroSlide, index: number, variant: 'desktop' | 'mobile' = 'desktop') => {
    const mediaUrl = withBase(slide.media_url);
    const info = detectMediaType(mediaUrl);
    const active = index === activeIndex;
    const transition = transitionClasses(slide.transition, active, index, activeIndex);
    const mobile = variant === 'mobile';

    if (info.type === 'youtube' && info.embedUrl) {
      if (!active) {
        if (mobile) {
          const match = mediaUrl.match(
            /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i
          );
          if (match) {
            return (
              <img
                src={`https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`}
                alt=""
                className="w-full h-full object-cover"
                loading="lazy"
              />
            );
          }
        }
        return null;
      }
      return (
        <iframe
          src={`${info.embedUrl}${info.embedUrl.includes('?') ? '&' : '?'}autoplay=${videoAutoPlay ? 1 : 0}&mute=1&loop=1&controls=0&playsinline=1&rel=0`}
          title={lang === 'th' ? slide.title_th || 'วิดีโอสไลด์' : slide.title_en || 'Video slide'}
          className={`${mobile ? 'pointer-events-none' : 'pointer-events-auto'} w-full h-full object-cover transition-transform duration-700 ${transition}`}
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      );
    }

    if (info.type === 'video') {
      // Click-to-play only: no preload/autoplay means a stored MP4 is not fetched
      // from Storage until the visitor explicitly presses play.
      return (
        <video
          src={mediaUrl}
          muted={mobile ? true : isMuted}
          loop
          playsInline
          controls
          preload="none"
          className={`pointer-events-auto w-full h-full object-cover transition-transform duration-700 ${transition}`}
        />
      );
    }

    if (mobile) {
      return (
        <MobileHeroPoster
          key={mediaUrl}
          src={mediaUrl}
          title={lang === 'th' ? slide.title_th || 'ภาพสไลด์' : slide.title_en || 'Slide image'}
          lang={lang}
          active={active}
          onViewingChange={setIsViewingPoster}
        />
      );
    }

    return (
      <img
        src={mediaUrl}
        alt={lang === 'th' ? slide.title_th || 'ภาพสไลด์' : slide.title_en || 'Slide image'}
        className={`w-full h-full object-cover transition-transform duration-700 ${transition}`}
        loading="eager"
        decoding="async"
      />
    );
  };

  if (isMobile) {
    return (
      <section
        ref={setContainerRef}
        className="relative"
        role="region"
        aria-roledescription="carousel"
        aria-label={lang === 'th' ? 'ข่าวประชาสัมพันธ์หลัก' : 'Featured slides'}
        onTouchStart={() => setIsHovered(true)}
        onTouchEnd={() => setIsHovered(false)}
        onTouchCancel={() => setIsHovered(false)}
      >
        <div ref={mobileViewport} className="overflow-hidden rounded-2xl">
          <div className="flex touch-pan-y gap-4">
            {slides.map((slide, index) => {
              const title = lang === 'th' ? slide.title_th : slide.title_en;
              const subtitle = lang === 'th' ? slide.subtitle_th : slide.subtitle_en;
              const active = index === activeIndex;
              // Paint neighboring posters before the swipe reveals them. Never preload videos.
              const distance = Math.abs(index - activeIndex);
              const adjacentImage = isHeroVisible && isDocumentVisible &&
                Math.min(distance, slides.length - distance) === 1 &&
                detectMediaType(slide.media_url).type === 'image';
              const buttonLabel =
                (lang === 'th' ? slide.button_label_th : slide.button_label_en) ||
                (lang === 'th' ? 'อ่านเพิ่มเติม' : 'Read more');
              const buttonUrl = slide.button_url;
              const isExternal = buttonUrl ? /^(https?:|tel:|mailto:)/i.test(buttonUrl) : false;
              const buttonClass =
                'mt-2 inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-xl bg-[#F29F24] px-4 py-2 text-sm font-bold text-slate-950 active:bg-amber-300';

              return (
                <article
                  key={slide.id}
                  className="relative shrink-0 w-full min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0b132b] shadow-xl flex flex-col"
                  aria-hidden={!active}
                  aria-roledescription="slide"
                  aria-label={`${index + 1} / ${slides.length}`}
                >
                  {/* Top zone: clean full poster image without overlapping HTML text */}
                  <div className="relative w-full aspect-[940/788] max-h-[min(40svh,350px)] overflow-hidden bg-gradient-to-br from-slate-800 to-[#0b132b]">
                    {active || adjacentImage ? (
                      renderMedia(slide, index, 'mobile')
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950" aria-hidden="true" />
                    )}
                  </div>

                  {/* Bottom zone: dedicated dark text & CTA strip */}
                  <div className="flex flex-col items-start gap-1 px-4 py-3 [overflow-wrap:anywhere] bg-[#0b132b] border-t border-white/10 text-left">
                    {!title && <span className="text-sm font-bold text-amber-300">{getSlideBadge(slide)}</span>}
                    {title && (
                      <h2 className="text-[clamp(18px,5vw,22px)] font-extrabold leading-snug text-white line-clamp-2">
                        {title}
                      </h2>
                    )}
                    {subtitle && (
                      <p className="text-sm font-medium leading-relaxed text-slate-300 line-clamp-2">
                        {subtitle}
                      </p>
                    )}
                    {buttonUrl &&
                      (isExternal ? (
                        <a
                          href={buttonUrl}
                          tabIndex={active ? 0 : -1}
                          target={buttonUrl.startsWith('http') ? '_blank' : undefined}
                          rel="noreferrer"
                          className={buttonClass}
                        >
                          {buttonLabel} <ArrowRight size={16} aria-hidden="true" />
                        </a>
                      ) : (
                        <Link to={buttonUrl} tabIndex={active ? 0 : -1} className={buttonClass}>
                          {buttonLabel} <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                      ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Pagination dots */}
        {slides.length > 1 && (
          <div className="flex flex-wrap items-center justify-center">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(index)}
                className="flex h-11 w-11 items-center justify-center rounded-lg"
                aria-label={`${lang === 'th' ? 'ไปยังสไลด์ที่' : 'Go to slide'} ${index + 1}`}
                aria-current={index === activeIndex}
              >
                <span className={`h-1.5 rounded-full transition-all ${index === activeIndex
                  ? 'w-7 bg-[#8b0000] dark:bg-[#F29F24]'
                  : 'w-3 bg-slate-400 dark:bg-slate-600'}`} />
              </button>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <div
      ref={setContainerRef}
      className="relative rounded-3xl md:rounded-[2.5rem] overflow-hidden min-h-0 sm:min-h-[380px] md:min-h-[400px] flex items-center p-5 sm:p-8 md:p-14 spotlight-card transition-shadow duration-300"
      onMouseMove={handleCardMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="region"
      aria-roledescription="carousel"
      aria-label={lang === 'th' ? 'ข่าวประชาสัมพันธ์หลัก' : 'Featured slides'}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') goTo(activeIndex - 1);
        if (event.key === 'ArrowRight') goTo(activeIndex + 1);
      }}
    >
      {children}

      {/* Media layer — render only the active slide so hidden slides are not downloaded */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {activeSlide && (
          <div
            key={activeSlide.id}
            className="hero-media-fade absolute inset-y-0 right-0 w-full md:w-[45%] overflow-hidden opacity-100"
          >
            <div className="w-full h-full opacity-20 md:opacity-100 md:[clip-path:polygon(18%_0,100%_0,100%_100%,0_100%)]">
              {renderMedia(activeSlide, activeIndex)}
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-white/40 via-transparent to-black/10 dark:from-slate-850/50 pointer-events-none" />
          </div>
        )}
      </div>

      {/* Text layer */}
      {activeSlide && (
        <div
          key={activeSlide.id}
          className="w-full md:w-[60%] z-30 flex flex-col justify-center gap-4 sm:gap-5 relative animate-in fade-in slide-in-from-bottom-3 duration-500"
        >
          {(lang === 'th' ? activeSlide.title_th : activeSlide.title_en) && (
            <h1 className="text-2xl sm:text-4xl lg:text-[2.8rem] font-extrabold text-slate-900 dark:text-white tracking-tight font-display text-left flex flex-col gap-1.5 sm:gap-2 lg:gap-3.5">
              <span className="leading-normal">{lang === 'th' ? activeSlide.title_th : activeSlide.title_en}</span>
            </h1>
          )}

          {(lang === 'th' ? activeSlide.subtitle_th : activeSlide.subtitle_en) && (
            <p className="text-sm sm:text-base md:text-lg text-slate-650 dark:text-slate-200 font-bold leading-relaxed max-w-md text-left">
              {lang === 'th' ? activeSlide.subtitle_th : activeSlide.subtitle_en}
            </p>
          )}

          {activeSlide.button_url && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2 sm:pt-3.5 w-full sm:w-auto">
              {(() => {
                const buttonUrl = activeSlide.button_url!;
                const isExternal = /^(https?:|tel:|mailto:)/i.test(buttonUrl);
                const buttonProps = {
                  ref: applyRef,
                  onMouseMove: (event: React.MouseEvent<HTMLAnchorElement>) => magneticMove(event, applyRef),
                  onMouseLeave: () => magneticLeave(applyRef),
                  className:
                    'bg-[#8b0000] hover:bg-[#6b0000] text-white font-extrabold text-sm sm:text-base px-6 sm:px-7 py-3 sm:py-3.5 rounded-full shadow-md shadow-[#8b0000]/20 hover:shadow-[#8b0000]/30 hover:scale-103 active:scale-98 transition-all duration-300 text-center',
                };
                const label =
                  (lang === 'th' ? activeSlide.button_label_th : activeSlide.button_label_en) ||
                  (lang === 'th' ? 'อ่านเพิ่มเติม' : 'Read more');

                return isExternal ? (
                  <a href={buttonUrl} target={buttonUrl.startsWith('http') ? '_blank' : undefined} rel="noreferrer" {...buttonProps}>
                    {label}
                  </a>
                ) : (
                  <Link to={buttonUrl} {...buttonProps}>
                    {label}
                  </Link>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-40 flex items-center gap-1.5 rounded-full border border-slate-300/70 dark:border-white/10 bg-white/75 dark:bg-slate-900/75 backdrop-blur-md p-1 shadow-sm">
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => goTo(activeIndex - 1)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-[#8b0000] hover:text-white transition-colors"
              aria-label={lang === 'th' ? 'สไลด์ก่อนหน้า' : 'Previous slide'}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              type="button"
              onClick={() => goTo(activeIndex + 1)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-[#8b0000] hover:text-white transition-colors"
              aria-label={lang === 'th' ? 'สไลด์ถัดไป' : 'Next slide'}
            >
              <ChevronRight size={17} />
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((value) => !value)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-[#8b0000] hover:text-white transition-colors"
              aria-label={isPlaying ? (lang === 'th' ? 'หยุดสไลด์' : 'Pause slides') : (lang === 'th' ? 'เล่นสไลด์' : 'Play slides')}
            >
              {isPlaying ? <Pause size={15} /> : <Play size={15} />}
            </button>
          </>
        )}

        {detectMediaType(activeSlide?.media_url || '').type === 'video' && (
          <button
            type="button"
            onClick={() => {
              setIsMuted((value) => !value);
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-[#8b0000] hover:text-white transition-colors"
            aria-label={isMuted ? (lang === 'th' ? 'เปิดเสียง' : 'Unmute') : (lang === 'th' ? 'ปิดเสียง' : 'Mute')}
          >
            {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        )}

        {slides.length > 1 && (
          <div className="flex items-center gap-1 px-1.5">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(index)}
                className={`h-1.5 rounded-full transition-all ${
                  index === activeIndex ? 'w-5 bg-[#8b0000]' : 'w-1.5 bg-slate-400/70 hover:bg-slate-500'
                }`}
                aria-label={`${lang === 'th' ? 'ไปยังสไลด์ที่' : 'Go to slide'} ${index + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HeroCarousel;
