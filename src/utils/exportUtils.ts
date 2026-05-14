import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { saveAs } from 'file-saver';

/**
 * Capture an HTML element and return it as a HTMLCanvasElement
 */
export const captureAsCanvas = async (elementId: string): Promise<HTMLCanvasElement> => {
  const element = document.getElementById(elementId);
  if (!element) throw new Error(`Element with id ${elementId} not found`);

  const canvas = await html2canvas(element, {
    scale: 2, // High resolution
    useCORS: true,
    backgroundColor: '#0f172a', // Match var(--bg-color)
    logging: false,
    allowTaint: true,
  });

  return canvas;
};

/**
 * Capture and download as Image
 */
export const downloadAsImage = async (elementId: string, filename: string) => {
  try {
    const canvas = await captureAsCanvas(elementId);
    
    return new Promise<void>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Canvas to Blob failed'));
          return;
        }
        
        saveAs(blob, `${filename}.png`);
        resolve();
      }, 'image/png');
    });
  } catch (error) {
    console.error('Error downloading image:', error);
    throw error;
  }
};

/**
 * Capture and copy Image to Clipboard
 */
export const copyImageToClipboard = async (elementId: string) => {
  try {
    const canvas = await captureAsCanvas(elementId);

    return new Promise<void>((resolve, reject) => {
      canvas.toBlob(async (blob) => {
        if (!blob) {
          reject(new Error('Canvas to Blob failed'));
          return;
        }
        try {
          const item = new ClipboardItem({ 'image/png': blob });
          await navigator.clipboard.write([item]);
          resolve();
        } catch (err) {
          reject(err);
        }
      }, 'image/png');
    });
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    throw error;
  }
};

/**
 * Prepare PDF Blob in background — does NOT trigger download.
 * Page size is derived from the canvas itself, so the output is always
 * exactly 1 page that fits the entire dashboard with no clipping.
 */
export const preparePDFBlob = async (elementId: string): Promise<Blob> => {
  const canvas = await captureAsCanvas(elementId);

  // Convert canvas pixels → mm at 96 DPI (1px = 0.2646 mm)
  // html2canvas scale:2 doubles the pixel count, so we halve back
  const PX_TO_MM = 0.2646;
  const canvasWidthMm  = (canvas.width  / 2) * PX_TO_MM;
  const canvasHeightMm = (canvas.height / 2) * PX_TO_MM;

  // Create a PDF whose page is exactly the canvas size — always 1 page
  const pdf = new jsPDF({
    orientation: canvasWidthMm >= canvasHeightMm ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [canvasWidthMm, canvasHeightMm], // dynamic size
  });

  pdf.addImage(
    canvas.toDataURL('image/png'),
    'PNG',
    0, 0,
    canvasWidthMm,
    canvasHeightMm,
  );

  return new Blob([pdf.output('arraybuffer')], { type: 'application/pdf' });
};

/**
 * Immediately save a pre-built PDF Blob.
 * Must be called from a direct user click handler to preserve the trusted event context.
 */
export const savePDFBlob = (blob: Blob, filename: string) => {
  saveAs(blob, `${filename}.pdf`);
};

/**
 * Legacy one-shot download (kept for reference)
 */
export const downloadAsPDF = async (elementId: string, filename: string) => {
  try {
    const blob = await preparePDFBlob(elementId);
    saveAs(blob, `${filename}.pdf`);
  } catch (error) {
    console.error('Error downloading PDF:', error);
    throw error;
  }
};
