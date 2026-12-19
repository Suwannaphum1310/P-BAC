import { useState, useEffect } from 'react';

const STORAGE_KEY = 'pbac-video-autoplay';
const EVENT_NAME = 'pbac-video-autoplay-change';

/**
 * Custom hook to manage the video autoplay state across news cards and news dialogs.
 * Default value is TRUE (ค่าเริ่มต้นคือเปิดให้เล่นวิดีโออัตโนมัติ).
 * Users can toggle this on or off, and the preference is saved in localStorage.
 */
export const useVideoAutoplay = () => {
  const [autoPlay, setAutoPlayState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem(STORAGE_KEY);
    // ค่าเริ่มต้นคือเปิดเล่นวิดีโออัตโนมัติ (default is true)
    return saved === null ? true : saved === 'true';
  });

  const setAutoPlay = (value: boolean | ((prev: boolean) => boolean)) => {
    setAutoPlayState((prev) => {
      const nextValue = typeof value === 'function' ? value(prev) : value;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(STORAGE_KEY, String(nextValue));
          window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: nextValue }));
        } catch (e) {
          console.error('[useVideoAutoplay] Error saving preference:', e);
        }
      }
      return nextValue;
    });
  };

  const toggleAutoPlay = () => {
    setAutoPlayState((prev) => {
      const nextValue = !prev;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(STORAGE_KEY, String(nextValue));
          window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: nextValue }));
        } catch (e) {
          console.error('[useVideoAutoplay] Error saving preference:', e);
        }
      }
      return nextValue;
    });
  };

  useEffect(() => {
    const handleSync = (e: Event) => {
      const customEvent = e as CustomEvent<boolean>;
      if (customEvent && typeof customEvent.detail === 'boolean') {
        setAutoPlayState(customEvent.detail);
      } else {
        const saved = localStorage.getItem(STORAGE_KEY);
        setAutoPlayState(saved === null ? true : saved === 'true');
      }
    };

    window.addEventListener(EVENT_NAME, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(EVENT_NAME, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  return { autoPlay, setAutoPlay, toggleAutoPlay };
};

export default useVideoAutoplay;

