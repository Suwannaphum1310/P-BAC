import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { supabase } from '@/integrations/supabase/client';
import { withBase } from '@/utils/basePath';

export interface AppReleaseInfo {
  version: string;
  notes: string;
  publishedAt: string;
  windowsUrl?: string;
  androidUrl?: string;
  forceUpdate?: boolean;
}

export type AppRuntime = 'electron' | 'android-apk' | 'web';

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';

const RELEASE_STORAGE_BUCKET = 'applications';
const RELEASE_STORAGE_PATH = 'system/app-release.json';

export function detectAppRuntime(): AppRuntime {
  if (typeof window !== 'undefined' && window.electronAPI?.isElectron) {
    return 'electron';
  }
  try {
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
      return 'android-apk';
    }
  } catch {
    // ignore in plain web environments
  }
  return 'web';
}

export async function getInstalledAppVersion(): Promise<string> {
  try {
    if (typeof window !== 'undefined' && window.electronAPI?.isElectron) {
      const v = await window.electronAPI.getVersion();
      if (v) return v;
    }
    if (Capacitor.isNativePlatform()) {
      const info = await CapApp.getInfo();
      if (info?.version) return info.version;
    }
  } catch {
    // fallback to build-time version
  }
  return APP_VERSION;
}

/**
 * Compare two semantic version strings (e.g. "1.0.2" vs "1.0.0").
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const cleanA = String(a || '0.0.0').replace(/^v/i, '').split('-')[0];
  const cleanB = String(b || '0.0.0').replace(/^v/i, '').split('-')[0];
  const partsA = cleanA.split('.').map((n) => parseInt(n, 10) || 0);
  const partsB = cleanB.split('.').map((n) => parseInt(n, 10) || 0);
  const maxLen = Math.max(partsA.length, partsB.length, 3);

  for (let i = 0; i < maxLen; i++) {
    const valA = partsA[i] || 0;
    const valB = partsB[i] || 0;
    if (valA > valB) return 1;
    if (valA < valB) return -1;
  }
  return 0;
}

function getSupabaseReleaseUrl(): string {
  const { data } = supabase.storage
    .from(RELEASE_STORAGE_BUCKET)
    .getPublicUrl(RELEASE_STORAGE_PATH);
  return data.publicUrl;
}

export async function fetchLatestReleaseInfo(): Promise<AppReleaseInfo | null> {
  const candidates: string[] = [];

  const envUrl = import.meta.env.VITE_APP_UPDATE_URL as string | undefined;
  if (envUrl && envUrl.trim()) {
    candidates.push(envUrl.trim());
  }

  // Hosted /version.json first when served over HTTP(S): always available on the web
  // and avoids a noisy 400 from the (optional) Storage manifest before falling through.
  if (typeof window !== 'undefined' && /^https?:/i.test(window.location.protocol)) {
    candidates.push(`${window.location.origin}${withBase('/version.json')}`);
  }

  // Shared Supabase Storage release manifest (works in Electron file://, Capacitor, and Web!)
  candidates.push(getSupabaseReleaseUrl());

  for (const baseUrl of candidates) {
    try {
      const sep = baseUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${baseUrl}${sep}t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!res.ok) continue;
      const json = (await res.json()) as Partial<AppReleaseInfo>;
      if (json && typeof json.version === 'string' && json.version.trim()) {
        return {
          version: json.version.trim(),
          notes: json.notes || '',
          publishedAt: json.publishedAt || new Date().toISOString(),
          windowsUrl: json.windowsUrl || '',
          androidUrl: json.androidUrl || '',
          forceUpdate: Boolean(json.forceUpdate),
        };
      }
    } catch {
      // Try next candidate silently
    }
  }

  return null;
}

export async function publishReleaseInfo(
  release: Omit<AppReleaseInfo, 'publishedAt'> & { publishedAt?: string }
): Promise<{ success: boolean; error?: string; publicUrl?: string }> {
  try {
    const payload: AppReleaseInfo = {
      version: release.version.trim(),
      notes: release.notes.trim(),
      publishedAt: release.publishedAt || new Date().toISOString(),
      windowsUrl: release.windowsUrl?.trim() || '',
      androidUrl: release.androidUrl?.trim() || '',
      forceUpdate: Boolean(release.forceUpdate),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });

    const { error } = await supabase.storage
      .from(RELEASE_STORAGE_BUCKET)
      .upload(RELEASE_STORAGE_PATH, blob, {
        cacheControl: '0',
        upsert: true,
        contentType: 'application/json',
      });

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      publicUrl: getSupabaseReleaseUrl(),
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'ไม่สามารถบันทึกข้อมูลเวอร์ชันใหม่ได้',
    };
  }
}

export function triggerManualUpdateCheck() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('pbac-check-app-update', { detail: { manual: true } }));
  }
}

