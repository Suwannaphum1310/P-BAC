import thSarabunFontUrl from '@/assets/fonts/THSarabunNew.ttf';

export const DOCUMENT_FONT_NAME = 'TH Sarabun New';
export const DOCUMENT_FONT_ALIAS = 'THSarabunNew';
export const DOCUMENT_FONT_FAMILY = "'TH Sarabun New', 'THSarabunNew', 'Sarabun', sans-serif";

export const PRINT_ICON_FONT_EXCLUDE_SELECTOR =
  ':not([class*="fa-"]):not(.fa):not(.fas):not(.far):not(.fab):not(.fa-solid):not(.fa-regular):not(.fa-brands)';

let cachedDataUri: string | null = null;
let preloadPromise: Promise<string | null> | null = null;
let fontLoadPromise: Promise<void> | null = null;

/**
 * Resolve absolute URL to the bundled THSarabunNew.ttf asset
 * (works on web root '/', nested routes, Capacitor, and Electron './' file:// builds).
 */
export const getDocumentFontUrl = (): string => {
  if (typeof window === 'undefined') return thSarabunFontUrl;
  try {
    return new URL(thSarabunFontUrl, document.baseURI || window.location.href).href;
  } catch {
    return thSarabunFontUrl;
  }
};

/**
 * Convert binary bytes to base64 in chunks to avoid call stack limits on ~474 KB TTF.
 */
const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
};

/**
 * Fetch and cache THSarabunNew.ttf as an inline base64 data URI once per session
 * so popup print windows and offline HTML previews render instantly without extra network fetches.
 */
export const preloadDocumentFont = (): Promise<string | null> => {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (cachedDataUri) return Promise.resolve(cachedDataUri);
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    try {
      const response = await fetch(getDocumentFontUrl());
      if (!response.ok) return null;
      const buffer = await response.arrayBuffer();
      const base64 = arrayBufferToBase64(buffer);
      cachedDataUri = `data:font/ttf;base64,${base64}`;
      return cachedDataUri;
    } catch {
      return null;
    }
  })();

  return preloadPromise;
};

/**
 * Generate @font-face CSS pointing to the cached data URI (if ready) or resolved asset URL.
 */
export const getDocumentFontFaceCss = (preferInlineDataUri = true): string => {
  const srcUrl = preferInlineDataUri && cachedDataUri ? cachedDataUri : getDocumentFontUrl();
  // Register only normal (400) so the browser cleanly synthesizes bold (600/700/800) weights.
  return `
    @font-face {
      font-family: 'TH Sarabun New';
      src: url('${srcUrl}') format('truetype');
      font-weight: normal;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'THSarabunNew';
      src: url('${srcUrl}') format('truetype');
      font-weight: normal;
      font-style: normal;
      font-display: swap;
    }
  `;
};

/**
 * Ensure TH Sarabun New is loaded in document.fonts before html2canvas or window.print() runs.
 */
export const ensureDocumentFontLoaded = async (): Promise<void> => {
  if (typeof document === 'undefined') return;
  if (!fontLoadPromise) {
    fontLoadPromise = (async () => {
      const dataUri = await preloadDocumentFont();
      const srcUrl = dataUri || getDocumentFontUrl();

      if (!document.getElementById('pbac-doc-font-face')) {
        const styleEl = document.createElement('style');
        styleEl.id = 'pbac-doc-font-face';
        styleEl.textContent = getDocumentFontFaceCss(true);
        document.head.appendChild(styleEl);
      }

      if (typeof FontFace !== 'undefined' && document.fonts) {
        const existingNames = new Set(Array.from(document.fonts).map((f) => f.family.replace(/['"]/g, '')));
        if (!existingNames.has(DOCUMENT_FONT_NAME)) {
          const primaryFace = new FontFace(DOCUMENT_FONT_NAME, `url(${srcUrl})`, {
            style: 'normal',
            weight: 'normal',
          });
          await primaryFace.load();
          document.fonts.add(primaryFace);
        }
        if (!existingNames.has(DOCUMENT_FONT_ALIAS)) {
          const aliasFace = new FontFace(DOCUMENT_FONT_ALIAS, `url(${srcUrl})`, {
            style: 'normal',
            weight: 'normal',
          });
          await aliasFace.load();
          document.fonts.add(aliasFace);
        }
      }

      if (document.fonts?.load) {
        await Promise.allSettled([
          document.fonts.load('400 16px "TH Sarabun New"'),
          document.fonts.load('700 16px "TH Sarabun New"'),
        ]);
      }
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
    })().catch((err) => {
      console.warn('Could not preload TH Sarabun New font:', err);
      fontLoadPromise = null;
    });
  }
  await fontLoadPromise;
};

const escapeHtmlAttr = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

export interface PrintableHtmlWindowOptions {
  title: string;
  styles: string;
  bodyHtml: string;
  onPopupBlocked?: () => void;
}

/**
 * Synchronously open a popup window, embed TH Sarabun New, wait for fonts and images to settle,
 * and open the browser print / Save-as-PDF dialog.
 */
export const openPrintableHtmlWindow = ({
  title,
  styles,
  bodyHtml,
  onPopupBlocked,
}: PrintableHtmlWindowOptions): Window | null => {
  // Call window.open synchronously in the user gesture stack so popup blockers do not block it
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    if (onPopupBlocked) {
      onPopupBlocked();
    } else {
      alert('กรุณาอนุญาตให้เปิด Pop-up เพื่อสั่งพิมพ์หรือบันทึกเป็น PDF');
    }
    return null;
  }

  const baseHref = typeof document !== 'undefined' ? document.baseURI || window.location.href : '/';
  const fontFaceCss = getDocumentFontFaceCss(true);

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="th">
    <head>
      <meta charset="utf-8">
      <base href="${escapeHtmlAttr(baseHref)}">
      <title>${escapeHtmlAttr(title)}</title>
      <style>
        ${fontFaceCss}
        body,
        body *${PRINT_ICON_FONT_EXCLUDE_SELECTOR} {
          font-family: ${DOCUMENT_FONT_FAMILY};
        }
        ${styles}
      </style>
    </head>
    <body>
      ${bodyHtml}
      <script>
        (function () {
          var printed = false;
          function runPrint() {
            if (printed) return;
            printed = true;
            try {
              window.focus();
              window.print();
            } catch (e) {}
          }
          function waitForImages() {
            var imgs = Array.prototype.slice.call(document.images || []);
            if (imgs.length === 0) return Promise.resolve();
            return Promise.all(
              imgs.map(function (img) {
                if (img.complete) return Promise.resolve();
                return new Promise(function (resolve) {
                  img.addEventListener('load', resolve, { once: true });
                  img.addEventListener('error', resolve, { once: true });
                });
              })
            );
          }
          var readyFonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
          Promise.race([
            Promise.all([readyFonts, waitForImages()]),
            new Promise(function (resolve) { setTimeout(resolve, 2500); })
          ]).then(function () {
            setTimeout(runPrint, 120);
          });
        })();
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  return printWindow;
};

// Warm up cache in the background when document utilities are imported in browser
if (typeof window !== 'undefined') {
  setTimeout(() => {
    void preloadDocumentFont();
  }, 300);
}
