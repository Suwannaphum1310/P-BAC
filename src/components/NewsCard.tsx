import { ArrowUpRight, Facebook, ExternalLink, Pin } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import MediaDisplay from '@/components/MediaDisplay';
import { parseNewsMedia } from '@/utils/mediaUtils';
import { parseNewsCategory, getCategoryDisplayMeta } from '@/utils/categoryUtils';

interface NewsCardProps {
  id?: string;
  image: string;
  date: string;
  title: string;
  excerpt: string;
  category?: string;
  facebook_embed?: string;
  source?: string;
  facebook_post_url?: string;
}

const NewsCard = ({ image, date, title, excerpt, category, facebook_embed, source, facebook_post_url }: NewsCardProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const parsedMedia = parseNewsMedia(image, facebook_embed);

  const FB_DEFAULT_URL = 'https://www.facebook.com/profile.php?id=61552255512101';
  const isFromFacebook =
    source === 'facebook' ||
    category === 'Facebook' ||
    Boolean(facebook_post_url) ||
    (excerpt && excerpt.includes('facebook.com'));
  const effectiveFbUrl = facebook_post_url || (isFromFacebook ? FB_DEFAULT_URL : undefined);
  const hasMedia = Boolean(parsedMedia.coverUrl) || parsedMedia.gallery.length > 0;

  return (
    <>
      <article
        onClick={() => setIsOpen(true)}
        className="min-w-0 max-md:[overflow-wrap:anywhere] max-md:bg-white max-md:dark:bg-slate-900 group relative cursor-pointer rounded-2xl overflow-hidden transition-[transform,box-shadow,border-color] duration-200 lg:hover:-translate-y-1.5 text-left flex flex-col h-full glass-surface-subtle hover:border-white/30 hover:shadow-md"
      >
        {hasMedia ? (
          <div className="relative overflow-hidden max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-y-3">
            <MediaDisplay
              src={parsedMedia.coverUrl}
              alt={title}
              mode="card"
              gallery={parsedMedia.gallery}
              facebookEmbed={parsedMedia.facebookEmbed}
              aspectRatioClass="aspect-[3/2] max-md:max-h-[320px] max-md:[&_img]:object-contain max-md:[&_img]:!scale-100 md:aspect-auto md:h-52"
            />
            {category && (() => {
              const parsedCat = parseNewsCategory(category, title, excerpt);
              const catMeta = getCategoryDisplayMeta(parsedCat.mainCategory);
              return (
                <div className="md:absolute max-md:mx-3.5 top-2.5 left-2.5 sm:top-3 sm:left-3 z-20 flex items-center gap-1 sm:gap-1.5 flex-wrap md:max-w-[88%]">
                  {parsedCat.isPinned && (
                    <span className="bg-amber-500 text-slate-950 text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded shadow-sm flex items-center gap-1 shrink-0">
                      <Pin size={10} className="fill-current rotate-45" /> ปักหมุด
                    </span>
                  )}
                  <span className={`inline-flex items-center gap-1 text-[9px] sm:text-[11px] font-bold px-2 py-0.5 rounded shadow-sm shrink-0 ${catMeta.solidBadgeClass}`}>
                    <catMeta.icon size={10} className="shrink-0 sm:w-[11px] sm:h-[11px]" />
                    <span className="truncate max-w-[130px] sm:max-w-none">{parsedCat.mainCategory}</span>
                  </span>
                  {parsedCat.subCategory && (
                    <span className="bg-slate-900/80 text-slate-100 text-[9px] sm:text-[11px] font-medium px-1.5 sm:px-2 py-0.5 rounded border border-white/20 shadow-sm shrink-0 truncate max-w-[110px] sm:max-w-none">
                      {parsedCat.subCategory}
                    </span>
                  )}
                </div>
              );
            })()}
            {isFromFacebook && (
              <div className="md:absolute max-md:ml-3.5 top-2.5 right-2.5 sm:top-3 sm:right-3 z-20 flex items-center gap-1 bg-[#1877F2] text-white text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full shadow-md shrink-0">
                <Facebook size={11} className="fill-current sm:w-3 sm:h-3" />
                <span className="hidden sm:inline">Facebook</span>
              </div>
            )}
          </div>
        ) : (
          <div className="px-4 pt-4 sm:px-5 sm:pt-5 pb-0 flex items-center justify-between gap-1.5 sm:gap-2 flex-wrap relative z-10">
            {category && (() => {
              const parsedCat = parseNewsCategory(category, title, excerpt);
              const catMeta = getCategoryDisplayMeta(parsedCat.mainCategory);
              return (
                <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
                  {parsedCat.isPinned && (
                    <span className="bg-amber-500 text-slate-950 text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
                      <Pin size={10} className="fill-current rotate-45" /> ปักหมุด
                    </span>
                  )}
                  <span className={`inline-flex items-center gap-1 text-[9px] sm:text-[11px] font-bold px-2 py-0.5 rounded shadow-sm ${catMeta.solidBadgeClass}`}>
                    <catMeta.icon size={10} className="shrink-0 sm:w-[11px] sm:h-[11px]" />
                    <span>{parsedCat.mainCategory}</span>
                  </span>
                  {parsedCat.subCategory && (
                    <span className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-[9px] sm:text-[11px] font-medium px-1.5 sm:px-2 py-0.5 rounded border border-slate-300 dark:border-white/15">
                      {parsedCat.subCategory}
                    </span>
                  )}
                </div>
              );
            })()}
            {isFromFacebook && (
              <div className="flex items-center gap-1 bg-[#1877F2] text-white text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full shadow-sm">
                <Facebook size={11} className="fill-current sm:w-3 sm:h-3" />
                <span className="hidden sm:inline">Facebook</span>
              </div>
            )}
          </div>
        )}
        <div className="p-3.5 sm:p-5 flex flex-col flex-1 justify-between gap-2.5 sm:gap-3 relative z-10">
          <div>
            <time className="text-xs text-slate-500 dark:text-slate-400 font-mono block">{date}</time>
            <h4 className="text-base font-bold mt-1 mb-1.5 line-clamp-2 text-slate-950 dark:text-white group-hover:text-[#8b0000] dark:group-hover:text-[#FFD166] transition-colors leading-snug">
              {title || '(ไม่มีหัวข้อข่าว)'}
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 sm:line-clamp-3 leading-relaxed whitespace-pre-line">
              {excerpt || ''}
            </p>
          </div>

          <div className="pt-2 sm:pt-2.5 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs font-bold text-[#8b0000] dark:text-[#FFD166]">
            <button type="button" className="max-md:min-h-11" aria-label={`อ่านต่อ ${title || 'ข่าวสาร'}`}>อ่านต่อเพิ่มเติม</button>
            <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>
      </article>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-md:z-[80] max-md:bg-card w-[94vw] max-w-[94vw] sm:max-w-2xl md:max-w-3xl max-h-[90dvh] min-w-0 [overflow-wrap:anywhere] [&_iframe]:max-w-full overflow-y-auto text-left font-sans p-4 sm:p-6 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="max-md:pr-6 text-lg md:text-xl font-bold leading-snug">{title || '(ไม่มีหัวข้อข่าว)'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {hasMedia && (
              <MediaDisplay
                src={parsedMedia.coverUrl}
                alt={title}
                mode="detail"
                gallery={parsedMedia.gallery}
                facebookEmbed={parsedMedia.facebookEmbed}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {category && (() => {
                  const parsedCat = parseNewsCategory(category, title, excerpt);
                  const catMeta = getCategoryDisplayMeta(parsedCat.mainCategory);
                  return (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`font-bold px-2.5 py-0.5 rounded text-[11px] ${catMeta.solidBadgeClass}`}>
                        {parsedCat.mainCategory}
                      </span>
                      {parsedCat.subCategory && (
                        <span className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold px-2 py-0.5 rounded text-[11px]">
                          {parsedCat.subCategory}
                        </span>
                      )}
                    </div>
                  );
                })()}
                <span>{date}</span>
              </div>

              {isFromFacebook && (
                <a
                  href={effectiveFbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#1664cf] hover:bg-[#1254ae] px-3 py-1.5 rounded-full transition-colors shadow-sm"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Facebook size={13} className="fill-current" />
                  <span>ดูโพสต์ต้นฉบับบน Facebook</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>

            <div className="prose prose-sm dark:prose-invert max-w-none">
              <p className="whitespace-pre-line text-foreground/90 leading-relaxed text-base">
                {excerpt}
              </p>
            </div>

            {parsedMedia.facebookEmbed && (
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-sm font-semibold mb-3">โพสต์จาก Facebook:</p>
                <div className="overflow-hidden rounded-xl border border-border" dangerouslySetInnerHTML={{ __html: parsedMedia.facebookEmbed }} />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default NewsCard;
