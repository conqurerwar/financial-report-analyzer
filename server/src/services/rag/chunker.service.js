const SECTION_PATTERNS = [
  { name: "Auditor's Report", regex: /independent auditor|caro|key audit matters|emphasis of matter/i },
  { name: 'Balance Sheet', regex: /balance sheet|assets\s+equity and liabilities|non-current assets/i },
  { name: 'Profit & Loss Statement', regex: /statement of profit and loss|revenue from operations|profit before tax|profit after tax|earnings per share/i },
  { name: 'Cash Flow Statement', regex: /cash flow statement|operating activities|investing activities|financing activities/i },
  { name: 'Management Discussion & Analysis', regex: /management discussion|md&a|industry structure|outlook|risks and concerns/i },
  { name: 'Contingent Liabilities & Commitments', regex: /contingent liabilities|commitments|litigation/i },
  { name: 'Segment Reporting', regex: /segment revenue|segment results|segment-wise/i },
  { name: 'Shareholding & Governance', regex: /shareholding pattern|promoter|corporate governance|board of directors/i },
  { name: 'Notes to Accounts', regex: /notes to.*financial statements|significant accounting policies|related party/i },
];

export function guessSection(text) {
  for (const sec of SECTION_PATTERNS) {
    if (sec.regex.test(text)) return sec.name;
  }
  return 'Financial Report';
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'its', 'our', 'per', 'all', 'any',
  'into', 'during', 'under', 'other', 'total', 'year', 'ended', 'march',
  'crore', 'crores', 'lakhs', 'rupees', 'india', 'indian', 'limited', 'ltd',
]);

export function extractKeywords(text, limit = 16) {
  const words = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9%.-]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  const freq = new Map();
  for (const w of words) {
    freq.set(w, (freq.get(w) || 0) + 1);
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w);
}

/**
 * Splits extracted PDF pages into overlapping chunks optimized for financial RAG.
 */
export function chunkPages(pages, { chunkSize = 1000, overlap = 180 } = {}) {
  const chunks = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const text = page.text;
    if (!text || text.length < 30) continue;

    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + chunkSize, text.length);

      // Try to snap to a newline or sentence boundary if not at end of page
      if (end < text.length) {
        const newlineBreak = text.lastIndexOf('\n', end);
        const periodBreak = text.lastIndexOf('. ', end);
        const bestBreak = Math.max(newlineBreak, periodBreak);
        if (bestBreak > start + chunkSize * 0.55) {
          end = bestBreak + 1;
        }
      }

      const content = text.slice(start, end).trim();
      if (content.length >= 40) {
        chunks.push({
          chunkIndex: chunkIndex++,
          pageNumber: page.pageNumber,
          sectionGuess: guessSection(content),
          content,
          keywords: extractKeywords(content),
        });
      }

      if (end >= text.length) break;
      start = Math.max(end - overlap, start + 1);
    }
  }

  return chunks;
}
