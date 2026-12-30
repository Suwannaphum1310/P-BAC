import { Capacitor } from '@capacitor/core';
import deployment from './deployment.json';

/**
 * Deployment base path helpers.
 *
 * The web app can be hosted either at the domain root ("/") or under a
 * sub-path such as GitHub Pages project sites ("/P-BAC/"). Vite exposes the
 * configured base at build time through import.meta.env.BASE_URL.
 */
const rawBase = (import.meta.env.BASE_URL || '/').trim();
export const BASE_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

/** React Router basename ("" for root, "/P-BAC" for a project sub-path). */
export const ROUTER_BASENAME = BASE_URL === '/' ? '' : BASE_URL.replace(/\/+$/, '');

/**
 * Resolve a public asset or root-relative media path against the deployment
 * base path. External URLs, data/blob URLs, hash links and relative paths are
 * returned unchanged. Values that already include the base are not doubled.
 */
export const withBase = (path?: string | null): string => {
  if (!path) return '';
  const value = String(path).trim();
  if (!value) return value;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value)) return value;
  if (!value.startsWith('/')) return value;
  if (BASE_URL === '/') return value;

  const baseNoSlash = BASE_URL.slice(0, -1);
  if (value === baseNoSlash || value === BASE_URL || value.startsWith(BASE_URL)) {
    return value;
  }
  return `${baseNoSlash}${value}`;
};

/** Remove the deployment base from a browser pathname (window.location.pathname). */
export const stripBase = (pathname: string): string => {
  if (!pathname) return '/';
  if (BASE_URL === '/') return pathname;

  const baseNoSlash = BASE_URL.slice(0, -1);
  if (pathname === baseNoSlash) return '/';
  if (pathname.startsWith(BASE_URL)) {
    return pathname.slice(baseNoSlash.length) || '/';
  }
  return pathname;
};

/** Absolute same-origin URL for a root-relative app path (for copy/share links). */
export const siteUrl = (path = '/'): string => {
  if (typeof window === 'undefined') return withBase(path);
  return `${window.location.origin}${withBase(path)}`;
};

// Packaged apps run on file: or a local webview, not the public website.
export const publicWebsite = (): string => {
  if (window.location.protocol !== 'file:' && !Capacitor.isNativePlatform()) return siteUrl();
  return deployment.nativeDefault === 'college' ? deployment.college : deployment.legacy;
};
