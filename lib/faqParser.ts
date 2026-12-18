export interface ParsedFaqItem {
  question: string;
  answerHtml: string;
  answerText: string;
}

export function stripHtmlAndEntities(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#8220;|&#8221;|&quot;/g, '"')
    .replace(/&#8216;|&#8217;|&#039;/g, "'")
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findMatchingClosingDiv(html: string, openTagEndIndex: number): number {
  const divTokenRegex = /<\/?div\b[^>]*>/gi;
  divTokenRegex.lastIndex = openTagEndIndex;
  let depth = 1;
  let token: RegExpExecArray | null;
  while ((token = divTokenRegex.exec(html)) !== null) {
    if (token[0].startsWith('</')) {
      depth--;
      if (depth === 0) {
        return divTokenRegex.lastIndex;
      }
    } else if (!token[0].endsWith('/>')) {
      depth++;
    }
  }
  return -1;
}

function parseRankMathBlockItems(blockHtml: string): ParsedFaqItem[] {
  const items: ParsedFaqItem[] = [];
  const itemOpenRegex = /<div\b[^>]*class=["'][^"']*rank-math-(?:list|faq)-item[^"']*["'][^>]*>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemOpenRegex.exec(blockHtml)) !== null) {
    const startIdx = match.index;
    const contentStart = itemOpenRegex.lastIndex;
    const endIdx = findMatchingClosingDiv(blockHtml, contentStart);
    const snippet = endIdx !== -1 ? blockHtml.slice(startIdx, endIdx) : blockHtml.slice(startIdx);

    const qMatch = snippet.match(
      /<h[234]\b[^>]*class=["'][^"']*rank-math-question[^"']*["'][^>]*>([\s\S]*?)<\/h[234]>/i
    );
    const aOpenMatch = snippet.match(
      /<div\b[^>]*class=["'][^"']*rank-math-answer[^"']*["'][^>]*>/i
    );

    if (qMatch && aOpenMatch && aOpenMatch.index !== undefined) {
      const aContentStart = aOpenMatch.index + aOpenMatch[0].length;
      const aEnd = findMatchingClosingDiv(snippet, aContentStart);
      const answerHtml =
        aEnd !== -1
          ? snippet.slice(aContentStart, aEnd - 6).trim()
          : snippet.slice(aContentStart).replace(/<\/div>\s*$/i, '').trim();

      const question = stripHtmlAndEntities(qMatch[1]);
      const answerText = stripHtmlAndEntities(answerHtml);
      if (question && answerText) {
        items.push({ question, answerHtml, answerText });
      }
    }

    if (endIdx !== -1) {
      itemOpenRegex.lastIndex = endIdx;
    }
  }

  return items;
}

function parsePlainFaqSectionBody(bodyHtml: string): ParsedFaqItem[] {
  const items: ParsedFaqItem[] = [];

  // Pattern A: <h3>Question</h3> followed by paragraphs/lists until next <h3>
  if (/<h3\b/i.test(bodyHtml)) {
    const h3Regex = /<h3\b[^>]*>([\s\S]*?)<\/h3>/gi;
    const headings: { question: string; start: number; end: number }[] = [];
    let m: RegExpExecArray | null;
    while ((m = h3Regex.exec(bodyHtml)) !== null) {
      headings.push({
        question: stripHtmlAndEntities(m[1]),
        start: m.index,
        end: h3Regex.lastIndex,
      });
    }

    for (let i = 0; i < headings.length; i++) {
      const nextStart = i + 1 < headings.length ? headings[i + 1].start : bodyHtml.length;
      const answerHtml = bodyHtml.slice(headings[i].end, nextStart).trim();
      const question = headings[i].question;
      const answerText = stripHtmlAndEntities(answerHtml);
      if (question && answerText) {
        items.push({ question, answerHtml, answerText });
      }
    }
    return items;
  }

  // Pattern B: <p>Question?<br>Answer...</p>
  const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let pm: RegExpExecArray | null;
  while ((pm = pRegex.exec(bodyHtml)) !== null) {
    const inner = pm[1].trim();
    const brSplit = inner.split(/<br\s*\/?>/i);
    if (brSplit.length >= 2) {
      const qRaw = brSplit[0];
      const aRaw = brSplit.slice(1).join('<br>').trim();
      const question = stripHtmlAndEntities(qRaw);
      const answerText = stripHtmlAndEntities(aRaw);
      if (question && answerText && (question.includes('?') || /^Q\d/i.test(question))) {
        items.push({ question, answerHtml: `<p>${aRaw}</p>`, answerText });
      }
    }
  }

  return items;
}

export function replaceFaqBlocksForRender(html: string): {
  cleanedHtml: string;
  faqBlocks: ParsedFaqItem[][];
} {
  if (!html) return { cleanedHtml: '', faqBlocks: [] };

  const faqBlocks: ParsedFaqItem[][] = [];

  // Pass 1: #rank-math-faq or .wp-block-rank-math-faq-block
  const blockRegex =
    /<div\b[^>]*(?:\bid=["']rank-math-faq["']|\bclass=["'][^"']*wp-block-rank-math-faq-block[^"']*["'])[^>]*>/gi;
  let pass1 = '';
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(html)) !== null) {
    const blockStart = match.index;
    const afterOpen = blockRegex.lastIndex;
    const blockEnd = findMatchingClosingDiv(html, afterOpen);
    if (blockEnd === -1) break;

    const fullBlock = html.slice(blockStart, blockEnd);
    const parsedItems = parseRankMathBlockItems(fullBlock);
    if (parsedItems.length > 0) {
      pass1 += html.slice(cursor, blockStart);
      const blockIdx = faqBlocks.length;
      faqBlocks.push(parsedItems);
      pass1 += `<div data-faq-block="${blockIdx}"></div>`;
      cursor = blockEnd;
      blockRegex.lastIndex = blockEnd;
    }
  }
  pass1 += html.slice(cursor);

  // Pass 2: <h2>FAQ Heading</h2> followed by plain H3 Q&A or <p>Q<br>A</p> until next <h2>
  const faqHeadingRegex =
    /<h2\b[^>]*>(?:(?!<\/h2>).)*(?:faq|frequently asked|अक्सर पूछे जाने वाले|सवाल-जवाब)[\s\S]*?<\/h2>/gi;

  let pass2 = '';
  cursor = 0;
  let hMatch: RegExpExecArray | null;

  while ((hMatch = faqHeadingRegex.exec(pass1)) !== null) {
    const headingEnd = faqHeadingRegex.lastIndex;
    const restAfterHeading = pass1.slice(headingEnd);

    // Next <h2> or existing <div data-faq-block="..."> closes this FAQ section
    const nextH2Match = restAfterHeading.match(/<h2\b/i);
    const sectionEndOffset = nextH2Match?.index ?? restAfterHeading.length;
    const sectionBody = restAfterHeading.slice(0, sectionEndOffset);

    if (sectionBody.includes('data-faq-block=')) {
      continue;
    }

    const plainItems = parsePlainFaqSectionBody(sectionBody);
    if (plainItems.length >= 2) {
      pass2 += pass1.slice(cursor, headingEnd);
      const blockIdx = faqBlocks.length;
      faqBlocks.push(plainItems);
      pass2 += `<div data-faq-block="${blockIdx}"></div>`;
      cursor = headingEnd + sectionEndOffset;
      faqHeadingRegex.lastIndex = cursor;
    }
  }
  pass2 += pass1.slice(cursor);

  return { cleanedHtml: pass2, faqBlocks };
}

export function extractAllFaqsForSchema(
  postFaqs?: Array<{ question: string; answer: string }>,
  contentHtml?: string
): Array<{ question: string; answer: string }> {
  const results: Array<{ question: string; answer: string }> = [];
  const seen = new Set<string>();

  if (Array.isArray(postFaqs)) {
    for (const item of postFaqs) {
      const q = (item?.question || '').trim();
      const a = stripHtmlAndEntities(item?.answer || '');
      if (q && a && !seen.has(q)) {
        seen.add(q);
        results.push({ question: q, answer: a });
      }
    }
  }

  if (contentHtml) {
    const { faqBlocks } = replaceFaqBlocksForRender(contentHtml);
    for (const block of faqBlocks) {
      for (const item of block) {
        if (item.question && item.answerText && !seen.has(item.question)) {
          seen.add(item.question);
          results.push({ question: item.question, answer: item.answerText });
        }
      }
    }
  }

  return results;
}
