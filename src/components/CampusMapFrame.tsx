import { useEffect, useRef, useState, type IframeHTMLAttributes } from 'react';
import { MapPin } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

// Some mobile viewports give isolated frames only a fraction of their CSS size.
// Measure a local, sandboxed frame instead of assuming all high-DPI phones fail.
function useSmallFrame() {
  const mobile = useIsMobile();
  const [small, setSmall] = useState(false);

  useEffect(() => {
    if (!mobile || window.devicePixelRatio <= 1) return;
    const probe = document.createElement('iframe');
    probe.setAttribute('aria-hidden', 'true');
    probe.tabIndex = -1;
    probe.sandbox.add('allow-scripts');
    probe.style.cssText = 'position:fixed;inset:0;width:240px;height:40px;visibility:hidden;border:0;pointer-events:none';
    // Ignore the temporary 0x0 or 1x viewport during process startup.
    probe.srcdoc = `<script>
      function report() {
        if (innerWidth && devicePixelRatio > 1) parent.postMessage(innerWidth, '*');
      }
      onresize = onload = report;
      setTimeout(report, 300);
    </script>`;
    let timeout: number | undefined;
    const dispose = () => {
      window.clearTimeout(timeout);
      window.removeEventListener('message', check);
      probe.remove();
    };
    const check = (event: MessageEvent) => {
      if (event.source !== probe.contentWindow || typeof event.data !== 'number') return;
      setSmall(event.data > 0 && event.data < probe.clientWidth * 0.9);
      dispose();
    };
    // A blocked script must not replace a working Google map.
    probe.onload = () => { timeout = window.setTimeout(dispose, 5000); };
    window.addEventListener('message', check);
    document.body.append(probe);
    return () => {
      dispose();
      setSmall(false);
    };
  }, [mobile]);

  return mobile && small;
}

// Same center as the Google embed. Fetch only tiles visible in this card.
function campusTiles(width: number, height: number) {
  const zoom = 14;
  const size = 256;
  const world = size * 2 ** zoom;
  const latitude = 16.6730915 * Math.PI / 180;
  const left = Math.round(world * (102.3703182 + 180) / 360 - width / 2);
  const top = Math.round(world * (1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2 - height / 2);
  const tiles = [];
  for (let x = Math.floor(left / size); x * size < left + width; x++) {
    for (let y = Math.floor(top / size); y * size < top + height; y++) {
      tiles.push(
        <img key={`${x}-${y}`} alt="" loading="lazy" decoding="async" referrerPolicy="strict-origin-when-cross-origin"
          src={`https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`}
          className="absolute max-w-none" width={size} height={size}
          style={{ left: x * size - left, top: y * size - top }} />
      );
    }
  }
  return tiles;
}

function CampusPreview({ title, href }: { title: string; href: string }) {
  const link = useRef<HTMLAnchorElement>(null);
  const [bounds, setBounds] = useState<DOMRectReadOnly>();
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBounds(entry.contentRect));
    observer.observe(link.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <a href={href} ref={link} target="_blank" rel="noopener noreferrer" aria-label={title}
        className="absolute inset-0 block overflow-hidden bg-slate-100">
        {bounds && campusTiles(bounds.width, bounds.height)}
        <span className="absolute bottom-1/2 left-1/2 flex -translate-x-1/2 flex-col items-center drop-shadow-md">
          <span className="rounded-lg border-2 border-white bg-[#8b0000] px-2 py-1 text-xs font-bold text-white">P-BAC</span>
          <MapPin size={30} className="fill-[#8b0000] text-white" aria-hidden="true" />
        </span>
      </a>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer"
        className="absolute bottom-0 left-0 bg-white/95 px-1 text-[11px] leading-5 text-slate-800 underline">
        © OpenStreetMap contributors
      </a>
    </>
  );
}

type Props = IframeHTMLAttributes<HTMLIFrameElement> & { title: string; href: string };

export default function CampusMapFrame({ href, ...props }: Props) {
  const small = useSmallFrame();
  return small ? <CampusPreview title={props.title} href={href} /> : <iframe {...props} />;
}
