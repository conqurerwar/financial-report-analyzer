import fs from 'fs/promises';

let pdfjsPromise = null;

async function getPdfJs() {
  if (!pdfjsPromise) {
    // Provide lightweight stubs for browser canvas globals unused during text-only extraction
    if (typeof globalThis.DOMMatrix === 'undefined') {
      globalThis.DOMMatrix = class DOMMatrix {};
    }
    if (typeof globalThis.ImageData === 'undefined') {
      globalThis.ImageData = class ImageData {};
    }
    if (typeof globalThis.Path2D === 'undefined') {
      globalThis.Path2D = class Path2D {};
    }
    pdfjsPromise = import('pdfjs-dist/legacy/build/pdf.mjs');
  }
  return pdfjsPromise;
}

/**
 * Extracts text page-by-page from a PDF file using pdfjs-dist.
 * Preserves page numbers so RAG responses can cite exact pages.
 */
export async function extractPdfPages(filePath) {
  const pdfjsLib = await getPdfJs();
  const fileBuffer = await fs.readFile(filePath);
  const data = new Uint8Array(fileBuffer);

  const loadingTask = pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
    disableFontFace: true,
    verbosity: 0,
  });

  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;
  const pages = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();

    let lastY = null;
    const parts = [];
    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const y = item.transform?.[5];
      if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 5) {
        parts.push('\n');
      } else if (parts.length > 0 && !parts[parts.length - 1].endsWith('\n')) {
        parts.push(' ');
      }
      parts.push(item.str);
      if (y !== undefined) lastY = y;
    }

    const cleaned = parts
      .join('')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (cleaned.length > 0) {
      pages.push({ pageNumber: pageNum, text: cleaned });
    }
  }

  return {
    pageCount: numPages,
    pages,
    totalCharacters: pages.reduce((sum, p) => sum + p.text.length, 0),
  };
}
