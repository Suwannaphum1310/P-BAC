import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertTriangle, X } from 'lucide-react';

const STATUS_CACHE_KEY = 'pbac_supabase_status_v1';
const DISMISS_KEY = 'pbac_supabase_notice_dismissed_v1';
const STATUS_TTL_MS = 10 * 60 * 1000;

const HIDDEN_ROUTE_RE = /^\/(?:dashboard|student(?:\/|$)|profile(?:\/|$)|force-change-password(?:\/|$))/;

const readCachedStatus = (): boolean | null => {
  try {
    const raw = sessionStorage.getItem(STATUS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { restricted?: boolean; at?: number };
    if (typeof parsed.at === 'number' && Date.now() - parsed.at < STATUS_TTL_MS) {
      return parsed.restricted === true;
    }
  } catch {
    // Ignore storage/JSON errors (private mode, quota, etc.)
  }
  return null;
};

/**
 * Shows a polite maintenance notice when Supabase answers HTTP 402
 * (`exceed_cached_egress_quota`), so visitors understand why news,
 * applications and logins are temporarily unavailable while static
 * college information keeps working. Hidden automatically when healthy.
 */
const ServiceStatusBanner = () => {
  const location = useLocation();
  const [restricted, setRestricted] = useState<boolean>(() => readCachedStatus() === true);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (readCachedStatus() !== null) return;

    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return;

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);

    const checkStatus = async () => {
      try {
        const res = await fetch(`${url}/auth/v1/settings`, {
          method: 'GET',
          headers: { apikey: key },
          cache: 'no-store',
          signal: controller.signal,
        });
        if (cancelled) return;
        const isRestricted = res.status === 402;
        setRestricted(isRestricted);
        try {
          sessionStorage.setItem(
            STATUS_CACHE_KEY,
            JSON.stringify({ restricted: isRestricted, at: Date.now() }),
          );
        } catch {
          // Ignore storage errors
        }
      } catch {
        // Offline/network failures should not show a false maintenance notice.
      } finally {
        window.clearTimeout(timer);
      }
    };

    void checkStatus();

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  if (!restricted || dismissed || HIDDEN_ROUTE_RE.test(location.pathname)) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative z-[70] flex items-start sm:items-center justify-center gap-2 bg-amber-400 px-10 py-2 text-center text-[11px] sm:text-sm font-semibold leading-snug text-slate-950 shadow-sm"
    >
      <AlertTriangle size={15} className="mt-0.5 sm:mt-0 shrink-0" aria-hidden="true" />
      <span>
        ระบบข่าวสาร ใบสมัครเรียน และการเข้าสู่ระบบ อยู่ระหว่างปิดปรับปรุงชั่วคราว — ข้อมูลทั่วไปของวิทยาลัยยังใช้งานได้ตามปกติ
      </span>
      <button
        type="button"
        aria-label="ปิดข้อความแจ้งเตือน"
        onClick={dismiss}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-900/80 hover:bg-amber-500/40 hover:text-slate-950 transition-colors cursor-pointer"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
};

export default ServiceStatusBanner;
