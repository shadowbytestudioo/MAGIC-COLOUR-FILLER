import { jsPDF } from 'jspdf';

export type ExportFormat = 'png' | 'jpeg' | 'pdf';
export type ExportResolution = '1080x1080' | '1920x1080' | '1080x1920' | '4k' | 'a4';

const RESOLUTION_MAP: Record<ExportResolution, { width: number; height: number; label: string }> = {
  '1080x1080': { width: 1080, height: 1080, label: 'Square 1080 × 1080' },
  '1920x1080': { width: 1920, height: 1080, label: 'Landscape 1920 × 1080' },
  '1080x1920': { width: 1080, height: 1920, label: 'Portrait 1080 × 1920' },
  '4k': { width: 3840, height: 2160, label: 'Ultra HD 4K (3840 × 2160)' },
  a4: { width: 2480, height: 3508, label: 'A4 Printable (300 DPI)' },
};

export const EXPORT_RESOLUTIONS = Object.entries(RESOLUTION_MAP).map(([value, info]) => ({
  value: value as ExportResolution,
  label: info.label,
}));

export function renderCleanExportCanvas(
  colorCanvas: HTMLCanvasElement,
  outlineCanvas: HTMLCanvasElement | null,
  resolution: ExportResolution
): HTMLCanvasElement {
  const target = RESOLUTION_MAP[resolution];
  const out = document.createElement('canvas');
  out.width = target.width;
  out.height = target.height;
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, target.width, target.height);

  const srcW = colorCanvas.width;
  const srcH = colorCanvas.height;
  const scale = Math.min(target.width / srcW, target.height / srcH) * 0.94;
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const dx = (target.width - drawW) / 2;
  const dy = (target.height - drawH) / 2;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(colorCanvas, dx, dy, drawW, drawH);
  if (outlineCanvas) {
    ctx.drawImage(outlineCanvas, dx, dy, drawW, drawH);
  }
  return out;
}

export function triggerDownload(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportArtworkFile(
  colorCanvas: HTMLCanvasElement,
  outlineCanvas: HTMLCanvasElement | null,
  title: string,
  format: ExportFormat,
  resolution: ExportResolution
): void {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'artwork';
  const cleanCanvas = renderCleanExportCanvas(colorCanvas, outlineCanvas, resolution);

  if (format === 'png') {
    triggerDownload(cleanCanvas.toDataURL('image/png'), `${slug}.png`);
    return;
  }

  if (format === 'jpeg') {
    triggerDownload(cleanCanvas.toDataURL('image/jpeg', 0.94), `${slug}.jpg`);
    return;
  }

  // Real PDF export via jsPDF
  const isLandscape = cleanCanvas.width > cleanCanvas.height;
  const pdf = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const pad = 10;
  const availW = pageW - pad * 2;
  const availH = pageH - pad * 2;
  const ratio = Math.min(availW / cleanCanvas.width, availH / cleanCanvas.height);
  const imgW = cleanCanvas.width * ratio;
  const imgH = cleanCanvas.height * ratio;
  const x = (pageW - imgW) / 2;
  const y = (pageH - imgH) / 2;

  pdf.addImage(cleanCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', x, y, imgW, imgH);
  pdf.save(`${slug}.pdf`);
}

export async function shareArtworkCanvas(
  colorCanvas: HTMLCanvasElement,
  outlineCanvas: HTMLCanvasElement | null,
  title: string
): Promise<'shared' | 'downloaded'> {
  const cleanCanvas = renderCleanExportCanvas(colorCanvas, outlineCanvas, '1080x1080');
  const blob = await new Promise<Blob | null>((resolve) => cleanCanvas.toBlob(resolve, 'image/png'));
  if (blob && typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
    const file = new File([blob], `${title.replace(/\s+/g, '-')}.png`, { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) {
      await navigator.share({
        title,
        text: `Check out "${title}" created in Magic Colour Filler`,
        files: [file],
      });
      return 'shared';
    }
  }
  triggerDownload(cleanCanvas.toDataURL('image/png'), `${title.replace(/\s+/g, '-')}.png`);
  return 'downloaded';
}

export function printArtworkCanvas(
  colorCanvas: HTMLCanvasElement,
  outlineCanvas: HTMLCanvasElement | null,
  title: string
): void {
  const cleanCanvas = renderCleanExportCanvas(colorCanvas, outlineCanvas, 'a4');
  const dataUrl = cleanCanvas.toDataURL('image/png');
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(`<!doctype html><html><head><title>${title.replace(/[<>&]/g, '')}</title><style>@page{margin:10mm}body{margin:0;display:flex;justify-content:center;align-items:center}img{max-width:100%;max-height:95vh;object-fit:contain}</style></head><body><img src="${dataUrl}" onload="window.print();setTimeout(()=>window.parent.document.body.removeChild(window.frameElement),300)"/></body></html>`);
    doc.close();
  }
}
