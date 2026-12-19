import { useEffect, useState, useCallback } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export type ClientPlatform = 'android' | 'ios' | 'windows' | 'mac' | 'other';

const listeners = new Set<() => void>();
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;

function detectIsInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  const isStandaloneMedia = window.matchMedia('(display-mode: standalone)').matches;
  const isFullscreenMedia = window.matchMedia('(display-mode: window-controls-overlay)').matches;
  const isIosStandalone = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  const isElectron = Boolean((window as unknown as { electronAPI?: unknown }).electronAPI) || window.location.protocol === 'file:';
  const isCapacitor = Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
  return isStandaloneMedia || isFullscreenMedia || isIosStandalone || isElectron || isCapacitor;
}

function detectPlatform(): ClientPlatform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent.toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/windows/.test(ua)) return 'windows';
  if (/macintosh|mac os x/.test(ua)) return 'mac';
  return 'other';
}

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function ensureGlobalListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notifyListeners();
  });
}

// Register listener immediately on module load so early beforeinstallprompt events are never missed
ensureGlobalListeners();

export function usePWAInstall() {
  const [isInstalled, setIsInstalled] = useState<boolean>(detectIsInstalled);
  const [hasPrompt, setHasPrompt] = useState<boolean>(() => Boolean(deferredPrompt));
  const [platform] = useState<ClientPlatform>(detectPlatform);

  useEffect(() => {
    ensureGlobalListeners();
    const sync = () => {
      setHasPrompt(Boolean(deferredPrompt));
      setIsInstalled(detectIsInstalled());
    };
    listeners.add(sync);

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = () => setIsInstalled(detectIsInstalled());
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', onDisplayModeChange);
    }

    sync();

    return () => {
      listeners.delete(sync);
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', onDisplayModeChange);
      }
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPrompt = null;
        notifyListeners();
      }
      return choice.outcome;
    } catch {
      return 'unavailable';
    }
  }, []);

  return {
    isInstalled,
    canPromptNatively: hasPrompt && !isInstalled,
    platform,
    promptInstall,
  };
}

