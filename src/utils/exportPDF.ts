import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import {
  DOCUMENT_FONT_FAMILY,
  PRINT_ICON_FONT_EXCLUDE_SELECTOR,
  ensureDocumentFontLoaded,
  getDocumentFontFaceCss,
} from './documentFont';

export interface ExportOptions {
  filename?: string;
  title?: string;
  subtitle?: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4' | 'letter';
}

export interface StructuredPdfTableOptions {
  title: string;
  subtitle?: string;
  summaryText?: string;
  headers: string[];
  rows: (string | number)[][];
  filename: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4' | 'letter';
}

const escapeHtml = (value: unknown): string => {
  const str = value === null || value === undefined ? '-' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const getThaiTimestamp = () =>
  new Date().toLocaleString('th-TH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const buildLightHeaderHtml = (title?: string, subtitle?: string) => `
  <div style="border-bottom: 2px solid #8b0000; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; font-family: ${DOCUMENT_FONT_FAMILY}; color: #0f172a;">
    <div>
      <div style="font-size: 15px; font-weight: 700; color: #8b0000; letter-spacing: 0.02em;">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</div>
      <div style="font-size: 26px; font-weight: 700; color: #0f172a; margin-top: 2px; line-height: 1.15;">${escapeHtml(title || 'รายงานเอกสารทางการ')}</div>
      ${subtitle ? `<div style="font-size: 16px; color: #475569; margin-top: 2px;">${escapeHtml(subtitle)}</div>` : ''}
    </div>
    <div style="text-align: right; font-size: 14px; color: #64748b; white-space: nowrap;">
      <div>วันที่ออกเอกสาร</div>
      <div style="font-weight: 700; color: #334155;">${escapeHtml(getThaiTimestamp())} น.</div>
    </div>
  </div>
`;

const buildLightFooterHtml = () => `
  <div style="margin-top: 16px; padding-top: 8px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 13px; color: #64748b; font-family: ${DOCUMENT_FONT_FAMILY};">
    <span>P-BAC — Phuwiangbandith Technological College</span>
    <span>เอกสารสร้างจากระบบสารสนเทศ P-BAC</span>
  </div>
`;

const applyLightPaperReset = (container: HTMLElement) => {
  container.setAttribute('data-pdf-sheet', 'true');
  container.style.setProperty('--background', '0 0% 100%');
  container.style.setProperty('--foreground', '222.2 84% 4.9%');
  container.style.setProperty('--card', '0 0% 100%');
  container.style.setProperty('--card-foreground', '222.2 84% 4.9%');
  container.style.setProperty('--popover', '0 0% 100%');
  container.style.setProperty('--popover-foreground', '222.2 84% 4.9%');
  container.style.setProperty('--muted', '210 40% 96.1%');
  container.style.setProperty('--muted-foreground', '215.4 16.3% 46.9%');
  container.style.setProperty('--border', '214.3 31.8% 88%');
  container.style.background = '#ffffff';
  container.style.color = '#0f172a';
  container.style.colorScheme = 'light';
  container.style.fontFamily = DOCUMENT_FONT_FAMILY;

  const styleTag = document.createElement('style');
  styleTag.textContent = `
    ${getDocumentFontFaceCss(true)}
    [data-pdf-sheet="true"],
    [data-pdf-sheet="true"] *${PRINT_ICON_FONT_EXCLUDE_SELECTOR} {
      font-family: ${DOCUMENT_FONT_FAMILY} !important;
    }
    [data-pdf-sheet="true"] * {
      color-scheme: light !important;
      border-color: #cbd5e1;
    }
    [data-pdf-sheet="true"] .bg-card,
    [data-pdf-sheet="true"] .bg-background {
      background-color: #ffffff !important;
      color: #0f172a !important;
    }
    [data-pdf-sheet="true"] .bg-muted,
    [data-pdf-sheet="true"] .bg-muted\\/30,
    [data-pdf-sheet="true"] .bg-muted\\/50 {
      background-color: #f8fafc !important;
      color: #0f172a !important;
    }
    [data-pdf-sheet="true"] .text-foreground {
      color: #0f172a !important;
    }
    [data-pdf-sheet="true"] .text-muted-foreground {
      color: #475569 !important;
    }
    [data-pdf-sheet="true"] table {
      color: #0f172a !important;
      background-color: #ffffff !important;
    }
  `;
  container.prepend(styleTag);
};

async function renderWrapperToPagedPdf(
  wrapper: HTMLElement,
  options: { filename: string; orientation: 'portrait' | 'landscape'; format: 'a4' | 'letter' }
): Promise<void> {
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.zIndex = '-9999';
  wrapper.style.padding = '24px';
  wrapper.style.boxSizing = 'border-box';
  applyLightPaperReset(wrapper);

  document.body.appendChild(wrapper);

  try {
    await ensureDocumentFontLoaded();
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    await new Promise((resolve) => setTimeout(resolve, 140));

    const canvas = await html2canvas(wrapper, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      allowTaint: true,
      removeContainer: true,
    });

    const pdf = new jsPDF({
      orientation: options.orientation,
      unit: 'mm',
      format: options.format,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const printableWidth = pageWidth - margin * 2;
    const printableHeight = pageHeight - margin * 2;

    const pageCanvasHeightPx = Math.floor((canvas.width * printableHeight) / printableWidth);
    let renderedHeightPx = 0;
    let pageIndex = 0;

    while (renderedHeightPx < canvas.height) {
      const sliceHeightPx = Math.min(pageCanvasHeightPx, canvas.height - renderedHeightPx);
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sliceHeightPx;

      const ctx = pageCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0,
          renderedHeightPx,
          canvas.width,
          sliceHeightPx,
          0,
          0,
          canvas.width,
          sliceHeightPx
        );
      }

      const sliceImgData = pageCanvas.toDataURL('image/png', 1.0);
      const sliceHeightMm = (sliceHeightPx * printableWidth) / canvas.width;

      if (pageIndex > 0) {
        pdf.addPage();
      }
      pdf.addImage(sliceImgData, 'PNG', margin, margin, printableWidth, sliceHeightMm);

      renderedHeightPx += sliceHeightPx;
      pageIndex += 1;
    }

    // eslint-disable-next-line no-control-regex
    const safeFilename = options.filename.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'document';
    const pdfBlob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = safeFilename.toLowerCase().endsWith('.pdf') ? safeFilename : `${safeFilename}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  } finally {
    if (wrapper.parentNode === document.body) {
      document.body.removeChild(wrapper);
    }
  }
}

/**
 * Export an HTML element to PDF with Thai font & Light-paper preservation
 */
export async function exportToPDF(
  elementId: string,
  options: ExportOptions = {}
): Promise<void> {
  const {
    filename = 'document.pdf',
    title,
    subtitle,
    orientation = 'landscape',
    format = 'a4',
  } = options;

  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element with id "${elementId}" not found`);
    return;
  }

  const wrapper = document.createElement('div');
  const captureWidth = Math.max(element.offsetWidth || 0, orientation === 'landscape' ? 1120 : 820);
  wrapper.style.width = `${captureWidth}px`;

  const headerDiv = document.createElement('div');
  headerDiv.innerHTML = buildLightHeaderHtml(title || 'เอกสารส่งออก P-BAC', subtitle);
  wrapper.appendChild(headerDiv);

  const clone = element.cloneNode(true) as HTMLElement;
  clone.style.width = '100%';
  wrapper.appendChild(clone);

  const footerDiv = document.createElement('div');
  footerDiv.innerHTML = buildLightFooterHtml();
  wrapper.appendChild(footerDiv);

  await renderWrapperToPagedPdf(wrapper, { filename, orientation, format });
}

/**
 * Render structured tabular data directly into a crisp Thai-supported A4 PDF
 */
export async function exportStructuredTableToPDF(
  options: StructuredPdfTableOptions
): Promise<void> {
  const {
    title,
    subtitle,
    summaryText,
    headers,
    rows,
    filename,
    orientation = 'portrait',
    format = 'a4',
  } = options;

  const wrapper = document.createElement('div');
  wrapper.style.width = orientation === 'landscape' ? '1160px' : '840px';

  const headerHtml = buildLightHeaderHtml(title, subtitle);
  const summaryHtml = summaryText
    ? `<div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 12px; margin-bottom: 12px; font-size: 16px; color: #1e293b; font-weight: 700;">${escapeHtml(summaryText)}</div>`
    : '';

  const thCells = headers
    .map(
      (h) =>
        `<th style="background: #8b0000; color: #ffffff; padding: 8px 10px; border: 1px solid #991b1b; font-size: 16px; font-weight: 700; text-align: left; white-space: nowrap;">${escapeHtml(h)}</th>`
    )
    .join('');

  const bodyRows =
    rows.length === 0
      ? `<tr><td colspan="${Math.max(headers.length, 1)}" style="padding: 18px; text-align: center; font-size: 16px; color: #64748b; border: 1px solid #cbd5e1;">ไม่มีข้อมูล</td></tr>`
      : rows
          .map(
            (row, idx) =>
              `<tr style="background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">${row
                .map(
                  (cell) =>
                    `<td style="padding: 7px 10px; border: 1px solid #cbd5e1; font-size: 15px; line-height: 1.35; color: #0f172a; vertical-align: top;">${escapeHtml(cell)}</td>`
                )
                .join('')}</tr>`
          )
          .join('');

  wrapper.innerHTML = `
    ${headerHtml}
    ${summaryHtml}
    <table style="width: 100%; border-collapse: collapse; background: #ffffff;">
      <thead><tr>${thCells}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
    ${buildLightFooterHtml()}
  `;

  await renderWrapperToPagedPdf(wrapper, { filename, orientation, format });
}

/**
 * Export schedule to PDF with Thai-safe layout
 */
export async function exportScheduleToPDF(
  elementId: string,
  departmentName: string
): Promise<void> {
  await exportToPDF(elementId, {
    filename: `ตารางเรียน_${departmentName || 'export'}.pdf`,
    title: 'ตารางเรียน / Class Schedule',
    subtitle: departmentName || 'สาขาวิชา',
    orientation: 'landscape',
  });
}

/**
 * Export grades to PDF with Thai-safe layout
 */
export async function exportGradesToPDF(
  elementId: string,
  studentName: string
): Promise<void> {
  await exportToPDF(elementId, {
    filename: `ผลการเรียน_${studentName || 'export'}.pdf`,
    title: 'รายงานผลการเรียนนักศึกษา',
    subtitle: studentName || 'นักศึกษา',
    orientation: 'portrait',
  });
}
