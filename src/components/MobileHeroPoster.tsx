import { useEffect, useRef, type PointerEvent } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Maximize2 } from 'lucide-react';

interface MobileHeroPosterProps {
  src: string;
  title: string;
  lang: 'th' | 'en';
  active: boolean;
  onViewingChange: (viewing: boolean) => void;
}

type Point = { x: number; y: number };
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

function gesture(points: Map<number, Point>) {
  // The image scales around the center of the viewport.
  const [a, b = a] = points.values();
  return {
    x: (a.x + b.x - window.innerWidth) / 2,
    y: (a.y + b.y - window.innerHeight) / 2,
    distance: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

// Mounted only while the preview is open. Pinching moves the image around the
// fingertips, leaving the page's scroll position and the carousel untouched.
function PosterPreview({ src, title, lang }: Pick<MobileHeroPosterProps, 'src' | 'title' | 'lang'>) {
  const image = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const view = useRef({ x: 0, y: 0, scale: 1 });
  const moved = useRef(false);
  const start = useRef({ x: 0, y: 0 });

  const moveImage = (scale: number, x: number, y: number) => {
    const el = image.current;
    if (!el) return;
    x = clamp(x, Math.max(0, (el.clientWidth * scale - window.innerWidth) / 2));
    y = clamp(y, Math.max(0, (el.clientHeight * scale - window.innerHeight) / 2));
    view.current = { scale, x, y };
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
  };

  const begin = (event: PointerEvent<HTMLButtonElement>) => {
    const points = pointers.current;
    if (points.size >= 2) return;
    const point = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!points.size) start.current = point;
    moved.current = points.size > 0;
    points.set(event.pointerId, point);
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const points = pointers.current;
    if (!points.has(event.pointerId)) return;
    const before = gesture(points);
    const { clientX: x, clientY: y } = event;
    points.set(event.pointerId, { x, y });
    if (Math.hypot(x - start.current.x, y - start.current.y) > 6) moved.current = true;
    const after = gesture(points);
    const prev = view.current;
    const ratio = before.distance ? after.distance / before.distance : 1;
    const scale = Math.max(1, Math.min(4, prev.scale * ratio));
    const factor = scale / prev.scale;
    moveImage(
      scale,
      after.x + (prev.x - before.x) * factor,
      after.y + (prev.y - before.y) * factor,
    );
  };

  const end = (event: PointerEvent<HTMLButtonElement>) => {
    pointers.current.delete(event.pointerId);
  };

  return (
    <Dialog.Close
      type="button"
      aria-label={lang === 'th' ? 'แตะเพื่อปิดภาพ ใช้สองนิ้วเพื่อซูม' : 'Tap to close, pinch to zoom'}
      className="grid size-full touch-none cursor-zoom-out select-none place-items-center overflow-hidden outline-none motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200"
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onClick={event => {
        if (event.detail && moved.current) event.preventDefault();
      }}
      onKeyDown={event => {
        if (event.key === '+' || event.key === '=') moveImage(Math.min(4, view.current.scale + 0.5), 0, 0);
        if (event.key === '-') moveImage(Math.max(1, view.current.scale - 0.5), 0, 0);
      }}
    >
      <img ref={image} src={src} alt={title} draggable={false}
        className="pointer-events-none block max-h-[78dvh] max-w-[calc(100vw-12px)] rounded-xl shadow-2xl" />
    </Dialog.Close>
  );
}

export default function MobileHeroPoster({ src, title, lang, active, onViewingChange }: MobileHeroPosterProps) {
  // A rotation or a new set of published slides can unmount an open preview.
  useEffect(() => {
    if (active) return () => onViewingChange(false);
  }, [active, onViewingChange]);

  return (
    <Dialog.Root onOpenChange={onViewingChange}>
      <Dialog.Trigger
        type="button"
        tabIndex={active ? 0 : -1}
        disabled={!active}
        aria-label={lang === 'th' ? `ขยายภาพ ${title}` : `Enlarge image: ${title}`}
        className="relative isolate block size-full cursor-zoom-in overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-400"
      >
        <img src={src} alt="" aria-hidden="true" draggable={false} decoding="async"
          className="pointer-events-none absolute inset-0 size-full scale-125 object-cover blur-[20px] brightness-[0.54] saturate-[0.85]" />
        <img src={src} alt={title} draggable={false} decoding="async"
          className="pointer-events-none relative size-full object-contain" />
        <span aria-hidden="true" className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-slate-950/65 text-white ring-1 ring-white/30">
          <Maximize2 size={16} />
        </span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[150] bg-slate-950/50 [backdrop-filter:blur(6px)] motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[151] overflow-hidden">
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <PosterPreview src={src} title={title} lang={lang} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
