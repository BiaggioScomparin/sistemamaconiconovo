import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

/**
 * Wait for all <img> elements inside an element to finish loading before html2canvas capture.
 */
export async function waitForElementImages(element: HTMLElement): Promise<void> {
  const imgs = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 4000);
        img.addEventListener('load', () => { clearTimeout(timer); resolve(); }, { once: true });
        img.addEventListener('error', () => { clearTimeout(timer); resolve(); }, { once: true });
      });
    })
  );
}

/**
 * Capture a card DOM element at high DPI with fixed desktop-proportion export normalization
 * so mobile viewports never produce truncated or vertically clipped exports.
 */
export async function captureCardCanvas(element: HTMLElement, scale = 4): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if fonts check is unavailable
    }
  }
  await waitForElementImages(element);

  return await html2canvas(element, {
    scale,
    backgroundColor: null,
    useCORS: true,
    allowTaint: false,
    logging: false,
    windowWidth: 1200,
    onclone: (_clonedDoc, clonedEl) => {
      if (clonedEl.getAttribute('data-card-export') === 'credit-card') {
        clonedEl.style.width = '514px';
        clonedEl.style.minWidth = '514px';
        clonedEl.style.maxWidth = '514px';
        clonedEl.style.height = 'auto';
        clonedEl.style.minHeight = '324px';
        clonedEl.style.aspectRatio = 'auto';
      }

      // Remove animations (like animate-pulse) that could capture mid-opacity
      clonedEl.querySelectorAll('.animate-pulse').forEach((node) => {
        node.classList.remove('animate-pulse');
        (node as HTMLElement).style.opacity = '1';
      });

      // Ensure no text field is clipped by overflow/ellipsis during rasterization
      clonedEl.querySelectorAll('[data-card-field]').forEach((node) => {
        const el = node as HTMLElement;
        el.style.overflow = 'visible';
        el.style.textOverflow = 'clip';
        el.style.whiteSpace = 'normal';
      });
    },
  });
}

/**
 * Draw a captured card canvas onto a credit-card-sized PDF page without stretching or clipping.
 */
export function addCardCanvasToPdfPage(pdf: jsPDF, canvas: HTMLCanvasElement, bgColor = '#0b0f19'): void {
  const pageW = 85.6;
  const pageH = 53.98;
  const imgData = canvas.toDataURL('image/png');
  const canvasRatio = canvas.width / canvas.height;
  const pageRatio = pageW / pageH;

  if (Math.abs(canvasRatio - pageRatio) < 0.03) {
    pdf.addImage(imgData, 'PNG', 0, 0, pageW, pageH);
    return;
  }

  // Fill background so proportional fitting never leaves white margins if card expanded vertically
  pdf.setFillColor(bgColor);
  pdf.rect(0, 0, pageW, pageH, 'F');

  let drawW = pageW;
  let drawH = pageW / canvasRatio;
  if (drawH > pageH) {
    drawH = pageH;
    drawW = pageH * canvasRatio;
  }
  const offsetX = (pageW - drawW) / 2;
  const offsetY = (pageH - drawH) / 2;
  pdf.addImage(imgData, 'PNG', offsetX, offsetY, drawW, drawH);
}

/**
 * Download a single card side (Front or Back) as a crisp, ultra-high-definition PNG image.
 */
export async function downloadCardImageHD(
  element: HTMLElement | null,
  filename: string,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  if (!element) return;
  try {
    if (onStart) onStart();
    const canvas = await captureCardCanvas(element, 4);
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  } catch (error) {
    console.error('Error exporting card image HD:', error);
    throw error;
  } finally {
    if (onEnd) onEnd();
  }
}

/**
 * Combine Front and Back sides into a single, stacked high-definition PNG image.
 */
export async function downloadCombinedCardImageHD(
  frontElement: HTMLElement | null,
  backElement: HTMLElement | null,
  filename: string,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  if (!frontElement || !backElement) return;
  try {
    if (onStart) onStart();

    const canvasFront = await captureCardCanvas(frontElement, 4);
    const canvasBack = await captureCardCanvas(backElement, 4);

    const padding = 40;
    const combinedCanvas = document.createElement('canvas');
    combinedCanvas.width = Math.max(canvasFront.width, canvasBack.width);
    combinedCanvas.height = canvasFront.height + canvasBack.height + padding;

    const ctx = combinedCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0b0f19';
      ctx.fillRect(0, 0, combinedCanvas.width, combinedCanvas.height);

      const xFront = (combinedCanvas.width - canvasFront.width) / 2;
      ctx.drawImage(canvasFront, xFront, 0);

      const xBack = (combinedCanvas.width - canvasBack.width) / 2;
      ctx.drawImage(canvasBack, xBack, canvasFront.height + padding);
    }

    const link = document.createElement('a');
    link.download = `${filename}-completa.png`;
    link.href = combinedCanvas.toDataURL('image/png', 1.0);
    link.click();
  } catch (error) {
    console.error('Error exporting combined card image HD:', error);
    throw error;
  } finally {
    if (onEnd) onEnd();
  }
}

/**
 * Download official Credit Card format PDF (Landscape 85.6mm x 53.98mm)
 */
export async function downloadCardPDF(
  frontElement: HTMLElement | null,
  backElement: HTMLElement | null,
  filename: string,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  if (!frontElement || !backElement) return;
  try {
    if (onStart) onStart();

    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [85.6, 53.98],
    });

    const canvasFront = await captureCardCanvas(frontElement, 3);
    addCardCanvasToPdfPage(pdf, canvasFront);

    pdf.addPage([85.6, 53.98], 'landscape');
    const canvasBack = await captureCardCanvas(backElement, 3);
    addCardCanvasToPdfPage(pdf, canvasBack);

    pdf.save(`${filename}.pdf`);
  } catch (error) {
    console.error('Error exporting card PDF:', error);
    throw error;
  } finally {
    if (onEnd) onEnd();
  }
}
