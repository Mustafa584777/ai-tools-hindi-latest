'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  Code2,
  Link2,
  Unlink,
  Image as ImageIcon,
  Video,
  Table2,
  Undo2,
  Redo2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Minus,
  RemoveFormatting,
  Sparkles,
  Eye,
  Code,
  FileText,
  PanelRightClose,
  PanelRightOpen,
  ExternalLink,
  Check,
  Loader2,
  Upload,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Search,
  Globe,
  Clock,
  User,
  Calendar,
  Folder,
  Wrench,
  HelpCircle,
  X,
  Youtube,
  ArrowUp,
  ArrowDown,
  ListTree,
  GripVertical,
  Star,
} from 'lucide-react';
import { AiTool, BlogPost } from '@/lib/types';
import { compressImageBase64 } from '@/lib/storage';
import { saveIdbImage, getIdbImage } from '@/lib/idb';
import { extractTocFromHtml } from '@/lib/utils';
import ArticleContent from '@/components/ArticleContent';
import BlogImage from '@/components/BlogImage';

type EditorMode = 'visual' | 'html' | 'preview';
type ActiveInsertTool = 'link' | 'image' | 'video' | 'table' | null;

interface SelectedImageMeta {
  src: string;
  alt: string;
  caption: string;
  width: string;
  align: 'left' | 'center' | 'right';
  radius: 'sharp' | 'rounded' | 'card';
  canMoveUp: boolean;
  canMoveDown: boolean;
  blockIndex: number;
  totalBlocks: number;
}

interface WordPressArticleEditorProps {
  article: Partial<BlogPost>;
  isNew: boolean;
  categories: string[];
  tools: AiTool[];
  saving: boolean;
  onChange: (updated: Partial<BlogPost>) => void;
  onSave: (
    targetStatus?: 'published' | 'draft',
    overridePost?: Partial<BlogPost>,
    pendingImages?: Array<{ path: string; base64: string }>
  ) => Promise<void> | void;
  onCancel: () => void;
  onCreateCategory?: (name: string) => Promise<void>;
  onNotice?: (type: 'success' | 'error', text: string) => void;
}

function slugifyText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      return id || null;
    }
    if (url.searchParams.get('v')) {
      return url.searchParams.get('v');
    }
    const parts = url.pathname.split('/').filter(Boolean);
    const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
    if (embedIdx >= 0 && parts[embedIdx + 1]) {
      return parts[embedIdx + 1];
    }
  } catch {
    return null;
  }
  return null;
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function applyInlineMarkdown(line: string): string {
  return line
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="nofollow noopener noreferrer">$1</a>')
    .replace(/\*\*\*([^*\n]+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*\\])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/(^|[\s(>])_([^_\n]+?)_(?=[\s).,!?:;<]|$)/g, '$1<em>$2</em>')
    .replace(/~~([^~\n]+?)~~/g, '<s>$1</s>')
    .replace(/`([^`\n]+?)`/g, '<code>$1</code>')
    .replace(/\\([*#_\->`~\[\]()!])/g, '$1');
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isMarkdownTableSeparator(line: string): boolean {
  return /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(line.trim());
}

function splitMarkdownTableRow(line: string): string[] {
  const cleaned = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return cleaned.split('|').map((cell) => cell.trim());
}

function convertMarkdownSnippetsToHtml(raw: string): string {
  if (!raw) return '';
  const normalizedRaw = raw.replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\r\n?/g, '\n').trim();
  if (!normalizedRaw) return '';

  // If already contains structured HTML blocks, clean any stray markdown inline markers inside it
  if (/<(p|h[1-6]|ul|ol|table|blockquote|pre|div)\b/i.test(normalizedRaw)) {
    return normalizedRaw
      .replace(/<h1(\b[^>]*)>([\s\S]*?)<\/h1>/gi, '<h2$1>$2</h2>')
      .replace(/\*\*([^*\n<>]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\\([*#_\->`~])/g, '$1');
  }

  const lines = normalizedRaw.split('\n');
  const output: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      output.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      output.push('</ol>');
      inOl = false;
    }
  };

  const peekNextNonEmpty = (startIndex: number): string | null => {
    for (let j = startIndex; j < lines.length; j++) {
      const candidate = lines[j].trim();
      if (candidate) return candidate;
    }
    return null;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    // Handle fenced code blocks ```...```
    if (line.startsWith('```')) {
      closeLists();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      output.push(`<pre><code>${escapeHtmlText(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    if (!line) {
      // Keep list open across a single blank line if the next item continues the same list type
      const nextLine = peekNextNonEmpty(i + 1);
      if (inOl && nextLine && /^\d+[.)]\s+/.test(nextLine)) {
        continue;
      }
      if (inUl && nextLine && /^[-*+•]\s+/.test(nextLine)) {
        continue;
      }
      closeLists();
      continue;
    }

    // Handle Markdown Tables
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      isMarkdownTableSeparator(lines[i + 1])
    ) {
      closeLists();
      const headers = splitMarkdownTableRow(line);
      let tableHtml = '<table><thead><tr>';
      for (const h of headers) {
        tableHtml += `<th>${applyInlineMarkdown(h)}</th>`;
      }
      tableHtml += '</tr></thead><tbody>';
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|') && !isMarkdownTableSeparator(lines[i])) {
        const cells = splitMarkdownTableRow(lines[i]);
        tableHtml += '<tr>';
        for (let c = 0; c < headers.length; c++) {
          tableHtml += `<td>${applyInlineMarkdown(cells[c] || '')}</td>`;
        }
        tableHtml += '</tr>';
        i++;
      }
      i--; // step back 1 because outer loop increments
      tableHtml += '</tbody></table>';
      output.push(tableHtml);
      continue;
    }

    if (/^####\s+(.+)$/.test(line)) {
      closeLists();
      const inner = applyInlineMarkdown(line.replace(/^####\s+/, '')).replace(/^<strong>([\s\S]*)<\/strong>$/i, '$1');
      output.push(`<h4>${inner}</h4>`);
    } else if (/^###\s+(.+)$/.test(line)) {
      closeLists();
      const inner = applyInlineMarkdown(line.replace(/^###\s+/, '')).replace(/^<strong>([\s\S]*)<\/strong>$/i, '$1');
      output.push(`<h3>${inner}</h3>`);
    } else if (/^##\s+(.+)$/.test(line)) {
      closeLists();
      const inner = applyInlineMarkdown(line.replace(/^##\s+/, '')).replace(/^<strong>([\s\S]*)<\/strong>$/i, '$1');
      output.push(`<h2>${inner}</h2>`);
    } else if (/^#\s+(.+)$/.test(line)) {
      closeLists();
      const inner = applyInlineMarkdown(line.replace(/^#\s+/, '')).replace(/^<strong>([\s\S]*)<\/strong>$/i, '$1');
      output.push(`<h2>${inner}</h2>`);
    } else if (/^>\s*(.+)$/.test(line)) {
      closeLists();
      const quoteLines = [applyInlineMarkdown(line.replace(/^>\s*/, ''))];
      while (i + 1 < lines.length && /^>\s*(.+)$/.test(lines[i + 1].trim())) {
        i++;
        quoteLines.push(applyInlineMarkdown(lines[i].trim().replace(/^>\s*/, '')));
      }
      output.push(`<blockquote><p>${quoteLines.join('<br />')}</p></blockquote>`);
    } else if (/^[-*+•]\s+(.+)$/.test(line)) {
      if (inOl) {
        output.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        output.push('<ul>');
        inUl = true;
      }
      output.push(`<li>${applyInlineMarkdown(line.replace(/^[-*+•]\s+/, ''))}</li>`);
    } else if (/^\d+[.)]\s+(.+)$/.test(line)) {
      if (inUl) {
        output.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        output.push('<ol>');
        inOl = true;
      }
      output.push(`<li>${applyInlineMarkdown(line.replace(/^\d+[.)]\s+/, ''))}</li>`);
    } else if (/^(?:---+|___+|\*\*\*+)$/.test(line)) {
      closeLists();
      output.push('<hr />');
    } else {
      closeLists();
      output.push(`<p>${applyInlineMarkdown(line)}</p>`);
    }
  }

  closeLists();
  return output.join('\n');
}

function cleanPastedRichHtml(rawHtml: string): string {
  if (typeof document === 'undefined') return rawHtml;
  const parser = document.createElement('div');
  parser.innerHTML = rawHtml;

  // Remove unsafe or noisy tags
  parser.querySelectorAll('script, style, meta, link, title, button, svg').forEach((el) => el.remove());

  // Clean attributes on all elements
  const allowedAttrs: Record<string, string[]> = {
    A: ['href', 'target', 'rel'],
    IMG: ['src', 'alt', 'width', 'height'],
    TD: ['colspan', 'rowspan'],
    TH: ['colspan', 'rowspan'],
  };

  const walkAndClean = (root: HTMLElement) => {
    const children = Array.from(root.children) as HTMLElement[];
    for (const el of children) {
      walkAndClean(el);

      // Convert H1 -> H2, B -> STRONG, I -> EM
      let targetTag = el.tagName;
      if (targetTag === 'H1') targetTag = 'H2';
      else if (targetTag === 'B') targetTag = 'STRONG';
      else if (targetTag === 'I') targetTag = 'EM';

      if (targetTag !== el.tagName) {
        const replacement = document.createElement(targetTag.toLowerCase());
        while (el.firstChild) replacement.appendChild(el.firstChild);
        el.replaceWith(replacement);
        continue;
      }

      // Unwrap decorative <span> or empty wrapper <div> without block significance
      if (el.tagName === 'SPAN') {
        el.replaceWith(...Array.from(el.childNodes));
        continue;
      }

      const keep = allowedAttrs[el.tagName] || [];
      for (const attr of Array.from(el.attributes)) {
        if (!keep.includes(attr.name.toLowerCase())) {
          el.removeAttribute(attr.name);
        }
      }

      if (el.tagName === 'A') {
        const href = el.getAttribute('href') || '';
        if (href.startsWith('http://') || href.startsWith('https://')) {
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'nofollow noopener noreferrer');
        }
      }
    }
  };

  walkAndClean(parser);

  // Convert any leftover **bold** markdown text inside text nodes
  const walker = document.createTreeWalker(parser, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest('pre, code')) continue;
    if (node.nodeValue && /\*\*|__|\\[*#_\->]/.test(node.nodeValue)) {
      textNodes.push(node as Text);
    }
  }
  for (const tNode of textNodes) {
    const val = tNode.nodeValue || '';
    const formatted = applyInlineMarkdown(val);
    if (formatted !== val) {
      const span = document.createElement('span');
      span.innerHTML = formatted;
      tNode.replaceWith(...Array.from(span.childNodes));
    }
  }

  return parser.innerHTML.replace(/<p>\s*<\/p>/gi, '').trim();
}

function hasMarkdownSyntax(text: string): boolean {
  return (
    /(^|\n)\s{0,3}(?:#{1,4}\s+|[-*+•]\s+|\d+[.)]\s+|>\s+|```|---+|___+)/m.test(text) ||
    /\*\*[^*\n]+\*\*/.test(text) ||
    /\[[^\]]+\]\(https?:\/\/[^\s)]+\)/.test(text) ||
    (/\|/.test(text) && isMarkdownTableSeparator(text.split('\n')[1] || ''))
  );
}

function countWordsFromHtml(html: string): number {
  const plain = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim();
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

export default function WordPressArticleEditor({
  article,
  isNew,
  categories,
  tools,
  saving,
  onChange,
  onSave,
  onCancel,
  onCreateCategory,
  onNotice,
}: WordPressArticleEditorProps) {
  const [editorMode, setEditorMode] = useState<EditorMode>('visual');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [editingSlugInline, setEditingSlugInline] = useState(isNew);
  const [blockFormat, setBlockFormat] = useState('p');

  // Insert popovers
  const [activeInsertTool, setActiveInsertTool] = useState<ActiveInsertTool>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [linkNewTab, setLinkNewTab] = useState(true);
  const [linkNoFollow, setLinkNoFollow] = useState(true);

  const [imgTab, setImgTab] = useState<'upload' | 'url'>('upload');
  const [insertImgUrl, setInsertImgUrl] = useState('');
  const [insertImgAlt, setInsertImgAlt] = useState('');
  const [insertImgCaption, setInsertImgCaption] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [pendingImages, setPendingImages] = useState<Array<{ path: string; base64: string }>>([]);

  const [videoTab, setVideoTab] = useState<'youtube' | 'upload'>('youtube');
  const [youtubeInput, setYoutubeInput] = useState('');

  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [tableHeader, setTableHeader] = useState(true);

  // Sidebar collapsible panels
  const [openSections, setOpenSections] = useState({
    publish: true,
    categories: true,
    featuredImage: true,
    seo: true,
    tools: false,
  });

  // Category creation inside sidebar
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [inlineCategoryName, setInlineCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);

  // Recommended tools filter
  const [toolFilter, setToolFilter] = useState('');

  // FAQs meta box
  const [faqsOpen, setFaqsOpen] = useState(true);
  const [tocOpen, setTocOpen] = useState(false);

  const visualEditorRef = useRef<HTMLDivElement>(null);
  const htmlTextareaRef = useRef<HTMLTextAreaElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const htmlSelectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });
  const editingAnchorRef = useRef<HTMLAnchorElement | null>(null);
  const lastVisualSyncedHtml = useRef<string | null>(null);
  const [isEditingExistingLink, setIsEditingExistingLink] = useState(false);

  // Visual Image Selection & Drag-and-Drop Repositioning
  const selectedImgRef = useRef<HTMLImageElement | null>(null);
  const draggedBlockRef = useRef<HTMLElement | null>(null);
  const dropTargetRef = useRef<{ el: HTMLElement; pos: 'before' | 'after' } | null>(null);
  const [selectedImageMeta, setSelectedImageMeta] = useState<SelectedImageMeta | null>(null);
  const [replacingInlineImage, setReplacingInlineImage] = useState(false);

  const contentHtml = article.content || '<p></p>';
  const wordCount = useMemo(() => countWordsFromHtml(contentHtml), [contentHtml]);
  const estimatedReadMinutes = useMemo(() => Math.max(1, Math.ceil(wordCount / 180)), [wordCount]);
  const tocItems = useMemo(() => extractTocFromHtml(contentHtml), [contentHtml]);
  const faqs = useMemo(() => article.faqs || [], [article.faqs]);

  const matchedPreviewTools = useMemo(() => {
    const selected = article.recommendedTools || [];
    if (selected.length > 0) {
      return tools.filter((t) => selected.includes(t.slug));
    }
    return tools.slice(0, 3);
  }, [tools, article.recommendedTools]);

  const filteredToolsList = useMemo(() => {
    const q = toolFilter.trim().toLowerCase();
    if (!q) return tools;
    return tools.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q)
    );
  }, [tools, toolFilter]);

  const metaDescriptionValue = article.metaDescription ?? article.excerpt ?? '';
  const excerptValue = article.excerpt ?? '';
  const seoTitle = (article.title || 'Your Article Title').trim();
  const seoSlug = (article.slug || slugifyText(seoTitle) || 'your-post-slug').trim();

  const hydratePendingImagesInVisualDom = useCallback((rootEl: HTMLElement | null) => {
    if (!rootEl) return;
    const imgs = rootEl.querySelectorAll<HTMLImageElement>('img');
    imgs.forEach((imgEl) => {
      if (!imgEl.closest('.lite-youtube-embed')) {
        imgEl.setAttribute('draggable', 'true');
      }

      const src = imgEl.getAttribute('src') || '';
      if (!imgEl.complete || imgEl.naturalWidth === 0) {
        imgEl.classList.add('img-skeleton-loading');
        imgEl.addEventListener(
          'load',
          () => {
            imgEl.classList.remove('img-skeleton-loading');
            imgEl.classList.add('img-skeleton-loaded');
          },
          { once: true }
        );
      }

      if (!src.includes('/wp-content/') || imgEl.dataset.idbBound === '1') return;
      imgEl.dataset.idbBound = '1';

      const tryRecoverIdb = async () => {
        const origSrc = imgEl.getAttribute('data-wp-src') || imgEl.getAttribute('src') || '';
        if (!origSrc.includes('/wp-content/')) return;
        try {
          const localDataUrl = await getIdbImage(origSrc);
          if (localDataUrl) {
            imgEl.setAttribute('data-wp-src', origSrc);
            imgEl.setAttribute('src', localDataUrl);
          }
        } catch {}
      };

      if (imgEl.complete && imgEl.naturalWidth === 0) {
        void tryRecoverIdb();
      } else {
        imgEl.addEventListener('error', tryRecoverIdb, { once: true });
      }
    });
  }, []);

  const serializeVisualDomHtml = useCallback((rootEl: HTMLElement): string => {
    const clone = rootEl.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[data-drop-pos], [data-img-dragging]').forEach((el) => {
      el.removeAttribute('data-drop-pos');
      el.removeAttribute('data-img-dragging');
    });
    const imgs = clone.querySelectorAll<HTMLImageElement>('img');
    imgs.forEach((imgEl) => {
      const wpSrc = imgEl.getAttribute('data-wp-src');
      if (wpSrc) {
        imgEl.setAttribute('src', wpSrc);
        imgEl.removeAttribute('data-wp-src');
      }
      imgEl.removeAttribute('data-idb-bound');
      imgEl.removeAttribute('data-img-selected');
      imgEl.removeAttribute('draggable');
      imgEl.classList.remove('img-skeleton-loading', 'img-skeleton-loaded');
      if (imgEl.getAttribute('class') === '') {
        imgEl.removeAttribute('class');
      }
    });
    return clone.innerHTML;
  }, []);

  // Sync Visual Editor DOM when entering Visual mode or when external code changes content
  useEffect(() => {
    if (editorMode !== 'visual') return;
    const el = visualEditorRef.current;
    if (!el) return;
    if (lastVisualSyncedHtml.current !== contentHtml) {
      el.innerHTML = contentHtml || '<p><br></p>';
      lastVisualSyncedHtml.current = contentHtml;
      hydratePendingImagesInVisualDom(el);
    }
  }, [editorMode, contentHtml, hydratePendingImagesInVisualDom]);

  const saveCurrentSelection = () => {
    if (editorMode !== 'visual') return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && visualEditorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSavedSelection = () => {
    const el = visualEditorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const syncVisualToState = useCallback(() => {
    const el = visualEditorRef.current;
    if (!el) return;
    hydratePendingImagesInVisualDom(el);
    const html = serializeVisualDomHtml(el);
    lastVisualSyncedHtml.current = html;
    onChange({ ...article, content: html });
  }, [article, onChange, hydratePendingImagesInVisualDom, serializeVisualDomHtml]);

  const getTopLevelBlock = useCallback((node: HTMLElement, rootEl: HTMLElement): HTMLElement | null => {
    let curr: HTMLElement | null = node;
    while (curr && curr.parentElement && curr.parentElement !== rootEl) {
      curr = curr.parentElement;
    }
    if (curr && curr.parentElement === rootEl) return curr;
    return null;
  }, []);

  const ensureMovableImageBlock = useCallback(
    (imgEl: HTMLImageElement, rootEl: HTMLElement): HTMLElement | null => {
      const topBlock = getTopLevelBlock(imgEl, rootEl);
      if (!topBlock) return null;
      if (topBlock === imgEl) {
        const wrapper = document.createElement('p');
        topBlock.replaceWith(wrapper);
        wrapper.appendChild(imgEl);
        return wrapper;
      }
      if (topBlock.tagName === 'P' && (topBlock.textContent || '').trim().length > 0) {
        const wrapper = document.createElement('p');
        topBlock.parentNode?.insertBefore(wrapper, topBlock.nextSibling);
        wrapper.appendChild(imgEl);
        return wrapper;
      }
      return topBlock;
    },
    [getTopLevelBlock]
  );

  const readImageMetaFromDom = useCallback(
    (imgEl: HTMLImageElement, rootEl: HTMLElement): SelectedImageMeta => {
      const figureEl = imgEl.closest('figure');
      const figcaptionEl = figureEl ? figureEl.querySelector('figcaption') : null;
      const ml = imgEl.style.marginLeft;
      const mr = imgEl.style.marginRight;
      let align: 'left' | 'center' | 'right' = 'center';
      if ((ml === '0px' || ml === '0') && mr === 'auto') align = 'left';
      else if (ml === 'auto' && (mr === '0px' || mr === '0')) align = 'right';

      const br = imgEl.style.borderRadius;
      let radius: 'sharp' | 'rounded' | 'card' = 'rounded';
      if (br === '0px' || br === '0') radius = 'sharp';
      else if (br === '20px') radius = 'card';

      const topBlock = getTopLevelBlock(imgEl, rootEl);
      const children = Array.from(rootEl.children) as HTMLElement[];
      const blockIndex = topBlock ? children.indexOf(topBlock) : -1;

      return {
        src: imgEl.getAttribute('data-wp-src') || imgEl.getAttribute('src') || '',
        alt: imgEl.getAttribute('alt') || '',
        caption: figcaptionEl?.textContent || '',
        width: imgEl.style.width || '100%',
        align,
        radius,
        canMoveUp: blockIndex > 0,
        canMoveDown: blockIndex >= 0 && blockIndex < children.length - 1,
        blockIndex: blockIndex >= 0 ? blockIndex + 1 : 1,
        totalBlocks: Math.max(1, children.length),
      };
    },
    [getTopLevelBlock]
  );

  const selectImageInEditor = useCallback(
    (imgEl: HTMLImageElement | null) => {
      const rootEl = visualEditorRef.current;
      if (rootEl) {
        rootEl.querySelectorAll('img[data-img-selected]').forEach((node) => {
          node.removeAttribute('data-img-selected');
        });
      }
      if (!imgEl || !rootEl || !rootEl.contains(imgEl)) {
        selectedImgRef.current = null;
        setSelectedImageMeta(null);
        return;
      }
      imgEl.setAttribute('data-img-selected', '1');
      selectedImgRef.current = imgEl;
      setSelectedImageMeta(readImageMetaFromDom(imgEl, rootEl));
    },
    [readImageMetaFromDom]
  );

  const updateSelectedImageAttrs = useCallback(
    (updates: {
      alt?: string;
      caption?: string;
      width?: string;
      align?: 'left' | 'center' | 'right';
      radius?: 'sharp' | 'rounded' | 'card';
    }) => {
      const rootEl = visualEditorRef.current;
      let imgEl = selectedImgRef.current;
      if (!rootEl || !imgEl || !rootEl.contains(imgEl)) return;

      if (updates.alt !== undefined) {
        imgEl.setAttribute('alt', updates.alt);
      }

      if (updates.width !== undefined) {
        imgEl.style.width = updates.width;
        imgEl.style.maxWidth = '100%';
        imgEl.style.height = 'auto';
      }

      if (updates.align !== undefined) {
        imgEl.style.display = 'block';
        if (updates.align === 'left') {
          imgEl.style.marginLeft = '0';
          imgEl.style.marginRight = 'auto';
        } else if (updates.align === 'right') {
          imgEl.style.marginLeft = 'auto';
          imgEl.style.marginRight = '0';
        } else {
          imgEl.style.marginLeft = 'auto';
          imgEl.style.marginRight = 'auto';
        }
        const existingCap = imgEl.closest('figure')?.querySelector('figcaption');
        if (existingCap) {
          existingCap.style.textAlign = updates.align;
        }
      }

      if (updates.radius !== undefined) {
        imgEl.style.borderRadius =
          updates.radius === 'sharp' ? '0px' : updates.radius === 'card' ? '20px' : '12px';
      }

      if (updates.caption !== undefined) {
        const capText = updates.caption;
        const currentFig = imgEl.closest('figure');
        if (capText.trim().length > 0) {
          if (currentFig) {
            let capEl = currentFig.querySelector('figcaption');
            if (!capEl) {
              capEl = document.createElement('figcaption');
              capEl.className = 'text-center text-xs sm:text-sm text-slate-500 mt-2 font-medium';
              currentFig.appendChild(capEl);
            }
            capEl.textContent = capText;
          } else {
            const topBlock = getTopLevelBlock(imgEl, rootEl);
            const newFig = document.createElement('figure');
            if (topBlock && topBlock.tagName === 'P' && !(topBlock.textContent || '').trim()) {
              topBlock.replaceWith(newFig);
            } else if (imgEl.parentElement === rootEl) {
              imgEl.replaceWith(newFig);
            } else {
              topBlock?.parentNode?.insertBefore(newFig, topBlock.nextSibling);
            }
            newFig.appendChild(imgEl);
            const capEl = document.createElement('figcaption');
            capEl.className = 'text-center text-xs sm:text-sm text-slate-500 mt-2 font-medium';
            capEl.textContent = capText;
            newFig.appendChild(capEl);
            imgEl = newFig.querySelector('img') || imgEl;
            selectedImgRef.current = imgEl;
          }
        } else if (currentFig) {
          const capEl = currentFig.querySelector('figcaption');
          capEl?.remove();
          if (currentFig.parentElement === rootEl) {
            const p = document.createElement('p');
            currentFig.replaceWith(p);
            p.appendChild(imgEl);
          }
        }
      }

      imgEl.setAttribute('data-img-selected', '1');
      syncVisualToState();
      setSelectedImageMeta(readImageMetaFromDom(imgEl, rootEl));
    },
    [getTopLevelBlock, readImageMetaFromDom, syncVisualToState]
  );

  const handleMoveSelectedImage = useCallback(
    (direction: -1 | 1) => {
      const rootEl = visualEditorRef.current;
      const imgEl = selectedImgRef.current;
      if (!rootEl || !imgEl || !rootEl.contains(imgEl)) return;
      const block = ensureMovableImageBlock(imgEl, rootEl);
      if (!block) return;

      if (direction === -1 && block.previousElementSibling) {
        rootEl.insertBefore(block, block.previousElementSibling);
      } else if (direction === 1 && block.nextElementSibling) {
        rootEl.insertBefore(block.nextElementSibling, block);
      } else {
        return;
      }

      syncVisualToState();
      setSelectedImageMeta(readImageMetaFromDom(imgEl, rootEl));
      block.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },
    [ensureMovableImageBlock, readImageMetaFromDom, syncVisualToState]
  );

  const handleReplaceSelectedImage = async (file: File) => {
    const rootEl = visualEditorRef.current;
    const imgEl = selectedImgRef.current;
    if (!file || !rootEl || !imgEl || !rootEl.contains(imgEl)) return;
    setReplacingInlineImage(true);
    try {
      const reader = new FileReader();
      const rawBase64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read replacement image'));
        reader.readAsDataURL(file);
      });
      const compressed = await compressImageBase64(rawBase64, 1200, 0.82);
      const baseName = slugifyText(file.name.replace(/\.[^/.]+$/, '')) || 'article-img';
      const now = new Date();
      const yyyy = String(now.getFullYear());
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const fileName = `${baseName}-${Date.now().toString(36)}.webp`;
      let relativeUrl = `/wp-content/uploads/${yyyy}/${mm}/${fileName}`;
      let repoPath = `public/wp-content/uploads/${yyyy}/${mm}/${fileName}`;
      let finalBase64 = compressed;

      try {
        const upRes = await fetch('/api/upload-image/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            base64: compressed,
            fileName,
            folder: `${yyyy}/${mm}`,
            preserveFileName: true,
          }),
        });
        if (upRes.ok) {
          const upData = await upRes.json();
          if (upData?.url) relativeUrl = upData.url;
          if (upData?.repoPath) repoPath = upData.repoPath;
          if (upData?.base64) finalBase64 = upData.base64;
        }
      } catch {}

      try {
        await saveIdbImage(repoPath, finalBase64);
      } catch {}

      setPendingImages((prev) => [...prev, { path: repoPath, base64: finalBase64 }]);
      imgEl.setAttribute('data-wp-src', relativeUrl);
      imgEl.setAttribute('src', finalBase64);
      imgEl.classList.remove('img-skeleton-loading');
      imgEl.classList.add('img-skeleton-loaded');

      syncVisualToState();
      setSelectedImageMeta(readImageMetaFromDom(imgEl, rootEl));
      onNotice?.('success', 'Image replaced & converted to WebP cleanly.');
    } catch (err) {
      onNotice?.('error', (err as Error).message || 'Image replacement failed');
    } finally {
      setReplacingInlineImage(false);
    }
  };

  const handleSetSelectedAsFeatured = () => {
    const imgEl = selectedImgRef.current;
    if (!imgEl) return;
    const cleanSrc = imgEl.getAttribute('data-wp-src') || imgEl.getAttribute('src') || '';
    if (!cleanSrc) return;
    onChange({
      ...article,
      image: cleanSrc,
      imageAlt: imgEl.getAttribute('alt') || article.imageAlt || article.title || '',
    });
    onNotice?.('success', 'Selected article image set as Featured Thumbnail.');
  };

  const handleDeleteSelectedImage = () => {
    const rootEl = visualEditorRef.current;
    const imgEl = selectedImgRef.current;
    if (!rootEl || !imgEl || !rootEl.contains(imgEl)) return;
    const fig = imgEl.closest('figure');
    const p = imgEl.closest('p');
    if (fig && rootEl.contains(fig)) {
      fig.remove();
    } else if (p && rootEl.contains(p) && (p.textContent || '').trim().length === 0) {
      p.remove();
    } else {
      imgEl.remove();
    }
    selectImageInEditor(null);
    syncVisualToState();
  };

  const execVisualCommand = (command: string, value?: string) => {
    if (editorMode === 'visual') {
      restoreSavedSelection();
      document.execCommand(command, false, value);
      syncVisualToState();
    } else if (editorMode === 'html') {
      const wrapMap: Record<string, [string, string]> = {
        bold: ['<strong>', '</strong>'],
        italic: ['<em>', '</em>'],
        underline: ['<u>', '</u>'],
        strikeThrough: ['<s>', '</s>'],
        insertUnorderedList: ['<ul>\n  <li>', '</li>\n</ul>'],
        insertOrderedList: ['<ol>\n  <li>', '</li>\n</ol>'],
        insertHorizontalRule: ['\n<hr />\n', ''],
      };
      const pair = wrapMap[command];
      if (pair) {
        insertSnippetInHtmlTextarea(pair[0], pair[1]);
      }
    }
  };

  const handleBlockFormatChange = (tag: string) => {
    setBlockFormat(tag);
    if (editorMode === 'visual') {
      restoreSavedSelection();
      if (tag === 'pre') {
        document.execCommand('formatBlock', false, 'PRE');
      } else if (tag === 'blockquote') {
        document.execCommand('formatBlock', false, 'BLOCKQUOTE');
      } else {
        document.execCommand('formatBlock', false, tag.toUpperCase());
      }
      syncVisualToState();
    } else if (editorMode === 'html') {
      insertSnippetInHtmlTextarea(`<${tag}>`, `</${tag}>`);
    }
  };

  const insertSnippetInHtmlTextarea = (before: string, after = '', fallbackText = '') => {
    const textarea = htmlTextareaRef.current;
    const current = article.content || '';
    if (!textarea) {
      const nextHtml = `${current}\n${before}${fallbackText}${after}`;
      lastVisualSyncedHtml.current = null;
      onChange({ ...article, content: nextHtml });
      return;
    }
    const start = textarea.selectionStart ?? current.length;
    const end = textarea.selectionEnd ?? current.length;
    const selected = current.slice(start, end) || fallbackText;
    const updated = current.slice(0, start) + before + selected + after + current.slice(end);
    lastVisualSyncedHtml.current = null;
    onChange({ ...article, content: updated });
    requestAnimationFrame(() => {
      textarea.focus();
      const cursorPos = start + before.length + selected.length;
      textarea.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const insertHtmlAtCursor = (htmlSnippet: string) => {
    if (editorMode === 'visual') {
      restoreSavedSelection();
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && visualEditorRef.current?.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const temp = document.createElement('div');
        temp.innerHTML = htmlSnippet;
        const frag = document.createDocumentFragment();
        let lastNode: Node | null = null;
        while (temp.firstChild) {
          lastNode = frag.appendChild(temp.firstChild);
        }
        range.insertNode(frag);
        if (lastNode) {
          range.setStartAfter(lastNode);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
        }
      } else if (visualEditorRef.current) {
        visualEditorRef.current.insertAdjacentHTML('beforeend', htmlSnippet);
      }
      syncVisualToState();
    } else {
      insertSnippetInHtmlTextarea(`\n${htmlSnippet}\n`);
    }
  };

  const handleOpenInsertTool = (tool: ActiveInsertTool) => {
    saveCurrentSelection();

    if (tool === 'link') {
      editingAnchorRef.current = null;
      setIsEditingExistingLink(false);

      if (editorMode === 'visual') {
        const sel = window.getSelection();
        const anchorNode = sel?.anchorNode || null;
        const parentEl =
          anchorNode?.nodeType === Node.ELEMENT_NODE
            ? (anchorNode as HTMLElement)
            : anchorNode?.parentElement || null;
        const existingAnchor = parentEl?.closest('a') as HTMLAnchorElement | null;

        if (existingAnchor && visualEditorRef.current?.contains(existingAnchor)) {
          editingAnchorRef.current = existingAnchor;
          setIsEditingExistingLink(true);
          setLinkUrl(existingAnchor.getAttribute('href') || '');
          setLinkText(existingAnchor.textContent || '');
          setLinkNewTab(existingAnchor.getAttribute('target') === '_blank');
          setLinkNoFollow((existingAnchor.getAttribute('rel') || '').includes('nofollow'));
        } else {
          const selectedTxt = sel ? sel.toString().trim() : '';
          setLinkUrl('');
          setLinkText(selectedTxt);
          setLinkNewTab(true);
          setLinkNoFollow(true);
        }
      } else if (editorMode === 'html') {
        const textarea = htmlTextareaRef.current;
        const current = article.content || '';
        const start = textarea?.selectionStart ?? current.length;
        const end = textarea?.selectionEnd ?? current.length;
        htmlSelectionRef.current = { start, end };
        const selectedTxt = current.slice(start, end).trim();
        setLinkUrl('');
        setLinkText(selectedTxt);
        setLinkNewTab(true);
        setLinkNoFollow(true);
      }
    }

    setActiveInsertTool((prev) => (prev === tool ? null : tool));
  };

  const handleInsertLink = () => {
    const rawUrl = linkUrl.trim();
    if (!rawUrl) {
      onNotice?.('error', 'Please enter a URL for the link.');
      return;
    }
    const normalizedUrl =
      rawUrl.startsWith('http://') ||
      rawUrl.startsWith('https://') ||
      rawUrl.startsWith('/') ||
      rawUrl.startsWith('#') ||
      rawUrl.startsWith('mailto:') ||
      rawUrl.startsWith('tel:')
        ? rawUrl
        : `https://${rawUrl}`;
    const label = (linkText.trim() || normalizedUrl).trim();
    const targetAttr = linkNewTab ? ' target="_blank"' : '';
    const relParts = [linkNoFollow ? 'nofollow' : '', linkNewTab ? 'noopener noreferrer' : '']
      .filter(Boolean)
      .join(' ');
    const relAttr = relParts ? ` rel="${relParts}"` : '';

    if (editorMode === 'visual' && editingAnchorRef.current) {
      const anchor = editingAnchorRef.current;
      anchor.setAttribute('href', normalizedUrl);
      anchor.textContent = label;
      if (linkNewTab) {
        anchor.setAttribute('target', '_blank');
      } else {
        anchor.removeAttribute('target');
      }
      if (relParts) {
        anchor.setAttribute('rel', relParts);
      } else {
        anchor.removeAttribute('rel');
      }
      syncVisualToState();
      editingAnchorRef.current = null;
      setIsEditingExistingLink(false);
    } else if (editorMode === 'html' && htmlTextareaRef.current) {
      const { start, end } = htmlSelectionRef.current;
      const current = article.content || '';
      const anchorHtml = `<a href="${escapeHtmlAttr(normalizedUrl)}"${targetAttr}${relAttr}>${label}</a>`;
      const updated = current.slice(0, start) + anchorHtml + current.slice(end);
      lastVisualSyncedHtml.current = null;
      onChange({ ...article, content: updated });
      requestAnimationFrame(() => {
        const ta = htmlTextareaRef.current;
        if (!ta) return;
        ta.focus();
        const pos = start + anchorHtml.length;
        ta.setSelectionRange(pos, pos);
      });
    } else {
      insertHtmlAtCursor(`<a href="${escapeHtmlAttr(normalizedUrl)}"${targetAttr}${relAttr}>${label}</a>`);
    }

    setLinkUrl('');
    setLinkText('');
    setActiveInsertTool(null);
  };

  const handleRemoveLink = () => {
    if (editorMode !== 'visual') return;
    if (editingAnchorRef.current && visualEditorRef.current?.contains(editingAnchorRef.current)) {
      const anchor = editingAnchorRef.current;
      anchor.replaceWith(...Array.from(anchor.childNodes));
      editingAnchorRef.current = null;
      setIsEditingExistingLink(false);
      setActiveInsertTool(null);
      syncVisualToState();
      return;
    }
    restoreSavedSelection();
    const sel = window.getSelection();
    const anchorNode = sel?.anchorNode || null;
    const parentEl =
      anchorNode?.nodeType === Node.ELEMENT_NODE
        ? (anchorNode as HTMLElement)
        : anchorNode?.parentElement || null;
    const anchor = parentEl?.closest('a') as HTMLAnchorElement | null;
    if (anchor && visualEditorRef.current?.contains(anchor)) {
      anchor.replaceWith(...Array.from(anchor.childNodes));
    } else {
      document.execCommand('unlink', false);
    }
    setActiveInsertTool(null);
    syncVisualToState();
  };

  const handleVisualPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const clipboard = e.clipboardData;
    if (!clipboard) return;

    const plain = clipboard.getData('text/plain') || '';
    const html = clipboard.getData('text/html') || '';
    if (!plain && !html) return;

    e.preventDefault();
    saveCurrentSelection();

    let formattedHtml = '';
    const plainHasMarkdown = hasMarkdownSyntax(plain);
    const htmlHasStructuredBlocks =
      Boolean(html) && /<(h[1-6]|ul|ol|table|blockquote|pre|p|li)\b/i.test(html);

    if (plainHasMarkdown) {
      // LLM outputs pasted with markdown punctuation (**bold**, ## heading, - list, tables, code)
      formattedHtml = convertMarkdownSnippetsToHtml(plain);
    } else if (htmlHasStructuredBlocks) {
      // Rich HTML copied from LLM chat UI without markdown markers -> strip noisy styles/classes cleanly
      formattedHtml = cleanPastedRichHtml(html);
      if (!formattedHtml && plain) {
        formattedHtml = convertMarkdownSnippetsToHtml(plain);
      }
    } else if (plain) {
      // Multi-paragraph plain text -> clean paragraphs
      formattedHtml = convertMarkdownSnippetsToHtml(plain);
    }

    if (formattedHtml) {
      insertHtmlAtCursor(formattedHtml);
    }
  };

  const handleHtmlTextareaPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const clipboard = e.clipboardData;
    if (!clipboard) return;
    const plain = clipboard.getData('text/plain') || '';
    if (!plain.trim()) return;

    // If pasted text is NOT raw HTML blocks and either has Markdown syntax or multi-line plain paragraphs, auto-convert to clean HTML
    const looksLikeHtmlCode = /<(p|div|h[1-6]|ul|ol|table|pre|iframe|img|section|blockquote)\b/i.test(plain);
    if (!looksLikeHtmlCode && (hasMarkdownSyntax(plain) || plain.includes('\n'))) {
      e.preventDefault();
      const formatted = convertMarkdownSnippetsToHtml(plain);
      insertSnippetInHtmlTextarea(formatted);
      onNotice?.('success', 'LLM text pasted with clean HTML formatting.');
    }
  };

  const handleUploadInlineImage = async (file: File) => {
    if (!file) return;
    setUploadingMedia(true);
    try {
      const reader = new FileReader();
      const rawBase64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });
      const compressed = await compressImageBase64(rawBase64, 1200, 0.82);
      const baseName = slugifyText(file.name.replace(/\.[^/.]+$/, '')) || 'article-img';
      const now = new Date();
      const yyyy = String(now.getFullYear());
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const fileName = `${baseName}-${Date.now().toString(36)}.webp`;
      let relativeUrl = `/wp-content/uploads/${yyyy}/${mm}/${fileName}`;
      let repoPath = `public/wp-content/uploads/${yyyy}/${mm}/${fileName}`;
      let finalBase64 = compressed;

      try {
        const upRes = await fetch('/api/upload-image/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            base64: compressed,
            fileName,
            folder: `${yyyy}/${mm}`,
            preserveFileName: true,
          }),
        });
        if (upRes.ok) {
          const upData = await upRes.json();
          if (upData?.url) relativeUrl = upData.url;
          if (upData?.repoPath) repoPath = upData.repoPath;
          if (upData?.base64) finalBase64 = upData.base64;
        }
      } catch {}

      try {
        await saveIdbImage(repoPath, finalBase64);
      } catch {}

      setPendingImages((prev) => [...prev, { path: repoPath, base64: finalBase64 }]);

      const altText = insertImgAlt.trim() || article.title || baseName;
      const imgTag = `<img src="${relativeUrl}" alt="${escapeHtmlAttr(altText)}" loading="lazy" />`;
      const snippet = insertImgCaption.trim()
        ? `<figure>${imgTag}<figcaption>${escapeHtmlAttr(insertImgCaption.trim())}</figcaption></figure><p></p>`
        : `<p>${imgTag}</p>`;

      insertHtmlAtCursor(snippet);
      setInsertImgAlt('');
      setInsertImgCaption('');
      setActiveInsertTool(null);
      onNotice?.('success', 'Image converted to WebP and uploaded to /wp-content/uploads/.');
    } catch (err) {
      onNotice?.('error', (err as Error).message || 'Image upload failed');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleInsertImageByUrl = () => {
    const src = insertImgUrl.trim();
    if (!src) {
      onNotice?.('error', 'Please enter an image URL.');
      return;
    }
    const altText = insertImgAlt.trim() || article.title || 'AI Tutorial Image';
    const imgTag = `<img src="${escapeHtmlAttr(src)}" alt="${escapeHtmlAttr(altText)}" loading="lazy" />`;
    const snippet = insertImgCaption.trim()
      ? `<figure>${imgTag}<figcaption>${escapeHtmlAttr(insertImgCaption.trim())}</figcaption></figure><p></p>`
      : `<p>${imgTag}</p>`;
    insertHtmlAtCursor(snippet);
    setInsertImgUrl('');
    setInsertImgAlt('');
    setInsertImgCaption('');
    setActiveInsertTool(null);
  };

  const handleUploadFeaturedImage = async (file: File) => {
    if (!file) return;
    setUploadingMedia(true);
    try {
      const reader = new FileReader();
      const rawBase64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });
      const compressed = await compressImageBase64(rawBase64, 1200, 0.82);
      const baseSlug = slugifyText(article.slug || file.name.replace(/\.[^/.]+$/, '')) || 'featured';
      const now = new Date();
      const yyyy = String(now.getFullYear());
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const fileName = `${baseSlug}-${Date.now().toString(36)}.webp`;
      let relativeUrl = `/wp-content/uploads/${yyyy}/${mm}/${fileName}`;
      let repoPath = `public/wp-content/uploads/${yyyy}/${mm}/${fileName}`;
      let finalBase64 = compressed;

      try {
        const upRes = await fetch('/api/upload-image/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            base64: compressed,
            fileName,
            folder: `${yyyy}/${mm}`,
            preserveFileName: true,
          }),
        });
        if (upRes.ok) {
          const upData = await upRes.json();
          if (upData?.url) relativeUrl = upData.url;
          if (upData?.repoPath) repoPath = upData.repoPath;
          if (upData?.base64) finalBase64 = upData.base64;
        }
      } catch {}

      try {
        await saveIdbImage(repoPath, finalBase64);
      } catch {}

      setPendingImages((prev) => [...prev, { path: repoPath, base64: finalBase64 }]);

      onChange({
        ...article,
        image: relativeUrl,
        imageSlug: baseSlug,
        imageAlt: article.imageAlt || article.title || baseSlug,
      });
      onNotice?.('success', 'Featured image converted to WebP and uploaded to /wp-content/uploads/.');
    } catch (err) {
      onNotice?.('error', (err as Error).message || 'Featured image upload failed');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleInsertYouTube = () => {
    const videoId = extractYouTubeId(youtubeInput);
    if (!videoId) {
      onNotice?.('error', 'Valid YouTube URL or 11-character Video ID required.');
      return;
    }
    const snippet = `<div class="lite-youtube-embed relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-900 cursor-pointer my-6 border border-slate-200" data-video-id="${videoId}"><img src="https://img.youtube.com/vi/${videoId}/hqdefault.jpg" alt="YouTube video tutorial" class="w-full h-full object-cover" /><div class="absolute inset-0 flex items-center justify-center bg-black/30"><span class="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-extrabold">Play Video</span></div></div><p></p>`;
    insertHtmlAtCursor(snippet);
    setYoutubeInput('');
    setActiveInsertTool(null);
  };

  const handleUploadInlineVideo = async (file: File) => {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      onNotice?.('error', 'Please upload videos under 12MB or embed via YouTube.');
      return;
    }
    setUploadingMedia(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read video file'));
        reader.readAsDataURL(file);
      });
      const snippet = `<div class="my-6 rounded-2xl overflow-hidden bg-black aspect-video border border-slate-200"><video controls playsinline class="w-full h-full" src="${base64}"></video></div><p></p>`;
      insertHtmlAtCursor(snippet);
      setActiveInsertTool(null);
      onNotice?.('success', 'Video inserted into article.');
    } catch (err) {
      onNotice?.('error', (err as Error).message || 'Video upload failed');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleInsertTable = () => {
    const r = Math.max(1, Math.min(20, tableRows));
    const c = Math.max(1, Math.min(10, tableCols));
    let html = '<table>';
    if (tableHeader) {
      html += '<thead><tr>';
      for (let col = 1; col <= c; col++) {
        html += `<th>Column ${col}</th>`;
      }
      html += '</tr></thead>';
    }
    html += '<tbody>';
    for (let row = 1; row <= r; row++) {
      html += '<tr>';
      for (let col = 1; col <= c; col++) {
        html += `<td>Cell ${row}-${col}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table><p></p>';
    insertHtmlAtCursor(html);
    setActiveInsertTool(null);
  };

  const handleInsertPromptBox = () => {
    const snippet = `<pre><code>Write your AI prompt here so readers can copy it with 1 click...</code></pre><p></p>`;
    insertHtmlAtCursor(snippet);
  };

  const handleConvertMarkdown = () => {
    const formatted = convertMarkdownSnippetsToHtml(contentHtml);
    lastVisualSyncedHtml.current = null;
    onChange({ ...article, content: formatted });
    onNotice?.('success', 'Formatted Markdown syntax into clean WordPress HTML blocks.');
  };

  const handleAddFaq = () => {
    const nextFaqs = [...faqs, { question: '', answer: '' }];
    onChange({ ...article, faqs: nextFaqs });
  };

  const handleUpdateFaq = (index: number, field: 'question' | 'answer', value: string) => {
    const nextFaqs = faqs.map((item, i) => (i === index ? { ...item, [field]: value } : item));
    onChange({ ...article, faqs: nextFaqs });
  };

  const handleRemoveFaq = (index: number) => {
    const nextFaqs = faqs.filter((_, i) => i !== index);
    onChange({ ...article, faqs: nextFaqs });
  };

  const handleMoveFaq = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= faqs.length) return;
    const next = [...faqs];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange({ ...article, faqs: next });
  };

  const toggleRecommendedToolSlug = (slug: string) => {
    const current = article.recommendedTools || [];
    const exists = current.includes(slug);
    onChange({
      ...article,
      recommendedTools: exists ? current.filter((s) => s !== slug) : [...current, slug],
    });
  };

  const handleInlineCreateCategory = async () => {
    const name = inlineCategoryName.trim();
    if (!name) return;
    setCreatingCategory(true);
    try {
      if (onCreateCategory) {
        await onCreateCategory(name);
      }
      onChange({ ...article, category: name });
      setInlineCategoryName('');
      setShowAddCategory(false);
    } finally {
      setCreatingCategory(false);
    }
  };

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const categoryOptions = useMemo(() => {
    return Array.from(new Set([article.category || '', ...categories].filter(Boolean)));
  }, [article.category, categories]);

  const handleSaveWithStatus = (targetStatus?: 'published' | 'draft') => {
    // Capture latest visual editor DOM HTML before saving
    let latestContent = article.content || '';
    if (editorMode === 'visual' && visualEditorRef.current) {
      latestContent = serializeVisualDomHtml(visualEditorRef.current);
    }
    const nextPost: Partial<BlogPost> = {
      ...article,
      content: latestContent,
      status: targetStatus || article.status || 'published',
    };
    onChange(nextPost);
    onSave(targetStatus, nextPost, pendingImages);
  };

  const renderSidebarPanels = () => (
    <div className="divide-y divide-slate-200 text-sm">
      {/* 1. Publish & Visibility */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection('publish')}
          className="w-full px-5 py-3.5 flex items-center justify-between font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Globe className="w-4 h-4 text-orange-600" />
            <span>Status &amp; Visibility</span>
          </span>
          {openSections.publish ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {openSections.publish && (
          <div className="px-5 pb-5 space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Status</label>
                <select
                  value={article.status || 'published'}
                  onChange={(e) =>
                    onChange({ ...article, status: e.target.value as 'published' | 'draft' })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>Publish Date</span>
                </label>
                <input
                  type="text"
                  value={article.date || ''}
                  onChange={(e) => onChange({ ...article, date: e.target.value })}
                  placeholder="DD/MM/YYYY"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 inline-flex items-center gap-1">
                  <User className="w-3 h-3" />
                  <span>Author</span>
                </label>
                <input
                  type="text"
                  value={article.author || 'Anwar'}
                  onChange={(e) => onChange({ ...article, author: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-600 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Read Time</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...article, readTime: `${estimatedReadMinutes} min read` })
                    }
                    className="text-[11px] font-bold text-orange-600 hover:underline cursor-pointer"
                  >
                    Auto ({estimatedReadMinutes}m)
                  </button>
                </div>
                <input
                  type="text"
                  value={article.readTime || ''}
                  onChange={(e) => onChange({ ...article, readTime: e.target.value })}
                  placeholder="5 min read"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(article.noIndex)}
                onChange={(e) => onChange({ ...article, noIndex: e.target.checked })}
                className="mt-0.5 w-4 h-4 accent-orange-600 rounded"
              />
              <span className="text-xs text-slate-700 leading-snug">
                <strong className="font-bold text-slate-900">Discourage search engines</strong> (sets{' '}
                <code className="font-mono text-[11px]">noindex</code>)
              </span>
            </label>
          </div>
        )}
      </div>

      {/* 2. Categories */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection('categories')}
          className="w-full px-5 py-3.5 flex items-center justify-between font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Folder className="w-4 h-4 text-orange-600" />
            <span>Category</span>
          </span>
          {openSections.categories ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {openSections.categories && (
          <div className="px-5 pb-5 space-y-3">
            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
              {categoryOptions.map((cat) => {
                const selected = (article.category || '') === cat;
                return (
                  <label
                    key={cat}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      selected
                        ? 'bg-orange-50 border-orange-300 text-orange-900'
                        : 'bg-slate-50/70 border-slate-200/80 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="radio"
                      name="wp-article-category"
                      checked={selected}
                      onChange={() => onChange({ ...article, category: cat })}
                      className="accent-orange-600"
                    />
                    <span className="truncate">{cat}</span>
                  </label>
                );
              })}
            </div>

            {showAddCategory ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={inlineCategoryName}
                  onChange={(e) => setInlineCategoryName(e.target.value)}
                  placeholder="New category name"
                  className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                />
                <button
                  type="button"
                  disabled={creatingCategory}
                  onClick={handleInlineCreateCategory}
                  className="px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {creatingCategory ? '...' : 'Add'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCategory(false)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                  aria-label="Cancel new category"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddCategory(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Category</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. Featured Image */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection('featuredImage')}
          className="w-full px-5 py-3.5 flex items-center justify-between font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-orange-600" />
            <span>Featured Image</span>
          </span>
          {openSections.featuredImage ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {openSections.featuredImage && (
          <div className="px-5 pb-5 space-y-3">
            <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
              {article.image ? (
                <BlogImage
                  key={article.image}
                  src={article.image}
                  alt={article.imageAlt || article.title || 'Featured preview'}
                  fill
                  sizes="360px"
                  className="object-cover"
                />
              ) : (
                <span className="text-xs font-semibold text-slate-400">No featured image set</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer">
                {uploadingMedia ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>Upload Image</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadFeaturedImage(file);
                    e.target.value = '';
                  }}
                />
              </label>
              {article.image && (
                <button
                  type="button"
                  onClick={() => onChange({ ...article, image: '' })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Image URL</label>
              <input
                type="text"
                value={article.image || ''}
                onChange={(e) => onChange({ ...article, image: e.target.value })}
                placeholder="/wp-content/... or https://..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Alt Text (SEO)</label>
              <input
                type="text"
                value={article.imageAlt || ''}
                onChange={(e) => onChange({ ...article, imageAlt: e.target.value })}
                placeholder="Describe featured image..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Image Slug</label>
              <input
                type="text"
                value={article.imageSlug || ''}
                onChange={(e) => onChange({ ...article, imageSlug: slugifyText(e.target.value) })}
                placeholder="ai-photo-tutorial"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
              />
            </div>
          </div>
        )}
      </div>

      {/* 4. Excerpt & Yoast/RankMath SEO Preview */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection('seo')}
          className="w-full px-5 py-3.5 flex items-center justify-between font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="w-4 h-4 text-orange-600" />
            <span>SEO &amp; Excerpt</span>
          </span>
          {openSections.seo ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {openSections.seo && (
          <div className="px-5 pb-5 space-y-3.5">
            {/* Google SERP Preview */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Google Search Preview
              </div>
              <div className="text-xs text-emerald-700 font-medium truncate">
                https://aitoolhindi.online/{seoSlug}/
              </div>
              <div className="text-sm font-bold text-blue-700 leading-snug line-clamp-2">
                {seoTitle}
              </div>
              <div className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                {metaDescriptionValue ||
                  'Add a clear Hinglish meta description (under 160 characters) to improve Google CTR.'}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-600">Meta Description</label>
                <span
                  className={`text-[11px] font-bold tabular-nums ${
                    metaDescriptionValue.length > 160 ? 'text-amber-600' : 'text-emerald-700'
                  }`}
                >
                  {metaDescriptionValue.length} / 160
                </span>
              </div>
              <textarea
                rows={3}
                value={metaDescriptionValue}
                onChange={(e) =>
                  onChange({
                    ...article,
                    metaDescription: e.target.value,
                    excerpt: article.excerpt ? article.excerpt : e.target.value,
                  })
                }
                placeholder="Write a crisp Hinglish SEO meta description..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium leading-relaxed"
              />
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mt-1.5">
                <div
                  className={`h-full transition-all ${
                    metaDescriptionValue.length > 160
                      ? 'bg-amber-500'
                      : metaDescriptionValue.length >= 110
                        ? 'bg-emerald-500'
                        : 'bg-orange-500'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round((metaDescriptionValue.length / 160) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Article Excerpt (Card Summary)
              </label>
              <textarea
                rows={3}
                value={excerptValue}
                onChange={(e) => onChange({ ...article, excerpt: e.target.value })}
                placeholder="Short summary displayed on homepage and category cards..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium leading-relaxed"
              />
            </div>
          </div>
        )}
      </div>

      {/* 5. Recommended AI Tools */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection('tools')}
          className="w-full px-5 py-3.5 flex items-center justify-between font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Wrench className="w-4 h-4 text-orange-600" />
            <span>
              Recommended AI Tools{' '}
              {(article.recommendedTools || []).length > 0 &&
                `(${(article.recommendedTools || []).length})`}
            </span>
          </span>
          {openSections.tools ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {openSections.tools && (
          <div className="px-5 pb-5 space-y-2.5">
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Auto-matches relevant AI tools if empty, or pick specific tools to embed inside the article.
            </p>
            <input
              type="search"
              value={toolFilter}
              onChange={(e) => setToolFilter(e.target.value)}
              placeholder="Filter AI tools..."
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            />
            <div className="max-h-48 overflow-y-auto flex flex-wrap gap-1.5 pt-1">
              {filteredToolsList.map((t) => {
                const selected = (article.recommendedTools || []).includes(t.slug);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleRecommendedToolSlug(t.slug)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      selected
                        ? 'bg-orange-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-dvh overflow-hidden bg-slate-100 text-slate-900 flex flex-col">
      {/* ================= FIXED WORDPRESS HEADER BAR ================= */}
      <header className="shrink-0 z-40 bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Articles</span>
            <span className="sm:hidden">Back</span>
          </button>

          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-slate-950 truncate">
              {isNew ? 'New Article' : 'Edit Article'}
            </div>
            <div className="text-[11px] font-semibold text-slate-500 tabular-nums truncate">
              {wordCount} words · {estimatedReadMinutes} min read ·{' '}
              <span className={article.status === 'draft' ? 'text-amber-700' : 'text-emerald-700'}>
                {article.status === 'draft' ? 'Draft' : 'Published'}
              </span>
            </div>
          </div>
        </div>

        {/* Mode Switcher + Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Visual / HTML / Preview Switcher */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setEditorMode('visual')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                editorMode === 'visual'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Visual</span>
            </button>
            <button
              type="button"
              onClick={() => {
                selectImageInEditor(null);
                setEditorMode('html');
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                editorMode === 'html'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>HTML</span>
            </button>
            <button
              type="button"
              onClick={() => {
                selectImageInEditor(null);
                setEditorMode('preview');
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                editorMode === 'preview'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
          </div>

          {!isNew && article.slug && (
            <a
              href={`/${article.slug}/`}
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-300 bg-white text-slate-700 text-xs font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Post</span>
            </a>
          )}

          {/* Mobile Settings Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-bold cursor-pointer"
          >
            <PanelRightOpen className="w-4 h-4 text-orange-600" />
            <span>Settings</span>
          </button>

          {/* Desktop Settings Collapse Toggle */}
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            title={sidebarOpen ? 'Hide Post Settings' : 'Show Post Settings'}
          >
            {sidebarOpen ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4 text-orange-600" />
            )}
            <span>Settings</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveWithStatus('draft')}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            Save Draft
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveWithStatus('published')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold shadow-xs cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>{isNew || article.status === 'draft' ? 'Publish' : 'Update'}</span>
          </button>
        </div>
      </header>

      {/* ================= MAIN WORKSPACE (CANVAS + RIGHT SETTINGS SIDEBAR) ================= */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Main Writing Column */}
        <div className="flex-1 min-w-0 flex flex-col min-h-0">
          {/* FIXED FORMATTING TOOLBAR (Pinned above scrollable writing canvas) */}
          {editorMode !== 'preview' && (
            <div className="shrink-0 z-30 bg-slate-50 border-b border-slate-200 px-3 sm:px-5 py-2 space-y-2 shadow-xs">
              <div className="max-w-4xl mx-auto flex flex-wrap items-center gap-1">
                {/* Heading / Block Format */}
                <select
                  aria-label="Block format"
                  value={blockFormat}
                  onChange={(e) => handleBlockFormatChange(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 mr-1 cursor-pointer"
                >
                  <option value="p">Paragraph</option>
                  <option value="h2">Heading 2</option>
                  <option value="h3">Heading 3</option>
                  <option value="h4">Heading 4</option>
                  <option value="blockquote">Blockquote</option>
                  <option value="pre">Prompt / Code</option>
                </select>

                <div className="h-5 w-px bg-slate-200 mx-1" />

                {/* Inline Formatting */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => execVisualCommand('bold')}
                  className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer"
                  title="Bold"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => execVisualCommand('italic')}
                  className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer"
                  title="Italic"
                >
                  <Italic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => execVisualCommand('underline')}
                  className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer"
                  title="Underline"
                >
                  <Underline className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => execVisualCommand('strikeThrough')}
                  className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer"
                  title="Strikethrough"
                >
                  <Strikethrough className="w-4 h-4" />
                </button>

                <div className="h-5 w-px bg-slate-200 mx-1" />

                {/* Lists & Quote */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => execVisualCommand('insertUnorderedList')}
                  className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer"
                  title="Bulleted List"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => execVisualCommand('insertOrderedList')}
                  className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer"
                  title="Numbered List"
                >
                  <ListOrdered className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleBlockFormatChange('blockquote')}
                  className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer"
                  title="Blockquote"
                >
                  <Quote className="w-4 h-4" />
                </button>

                <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

                {/* Alignment */}
                {editorMode === 'visual' && (
                  <>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => execVisualCommand('justifyLeft')}
                      className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer hidden sm:inline-flex"
                      title="Align Left"
                    >
                      <AlignLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => execVisualCommand('justifyCenter')}
                      className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer hidden sm:inline-flex"
                      title="Align Center"
                    >
                      <AlignCenter className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => execVisualCommand('justifyRight')}
                      className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer hidden sm:inline-flex"
                      title="Align Right"
                    >
                      <AlignRight className="w-4 h-4" />
                    </button>
                    <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />
                  </>
                )}

                {/* Hyperlink + Rich Block Inserts */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleOpenInsertTool('link')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    activeInsertTool === 'link'
                      ? 'bg-orange-600 text-white'
                      : 'text-slate-700 bg-white border border-slate-200/80 hover:border-orange-300 hover:text-orange-600'
                  }`}
                  title="Insert or Edit Hyperlink (Ctrl+K)"
                >
                  <Link2 className="w-4 h-4" />
                  <span>Link</span>
                </button>

                {editorMode === 'visual' && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleRemoveLink}
                    className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-red-600 cursor-pointer"
                    title="Remove Hyperlink (Unlink)"
                  >
                    <Unlink className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleOpenInsertTool('image')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    activeInsertTool === 'image'
                      ? 'bg-orange-600 text-white'
                      : 'text-slate-700 hover:bg-white hover:text-orange-600'
                  }`}
                  title="Add Media Image"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span className="hidden md:inline">Image</span>
                </button>

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleOpenInsertTool('video')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    activeInsertTool === 'video'
                      ? 'bg-orange-600 text-white'
                      : 'text-slate-700 hover:bg-white hover:text-orange-600'
                  }`}
                  title="Embed YouTube or Upload Video"
                >
                  <Video className="w-4 h-4" />
                  <span className="hidden md:inline">Video</span>
                </button>

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleOpenInsertTool('table')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    activeInsertTool === 'table'
                      ? 'bg-orange-600 text-white'
                      : 'text-slate-700 hover:bg-white hover:text-orange-600'
                  }`}
                  title="Insert Table"
                >
                  <Table2 className="w-4 h-4" />
                  <span className="hidden md:inline">Table</span>
                </button>

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleInsertPromptBox}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer"
                  title="Insert Copyable AI Prompt Box"
                >
                  <Code2 className="w-4 h-4" />
                  <span className="hidden md:inline">Prompt Box</span>
                </button>

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => execVisualCommand('insertHorizontalRule')}
                  className="p-2 rounded-lg text-slate-700 hover:bg-white hover:text-orange-600 cursor-pointer"
                  title="Horizontal Divider"
                >
                  <Minus className="w-4 h-4" />
                </button>

                <div className="h-5 w-px bg-slate-200 mx-1" />

                <button
                  type="button"
                  onClick={handleConvertMarkdown}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 text-xs font-bold cursor-pointer"
                  title="Convert **bold**, ## headings, lists & tables into clean HTML"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Format Markdown</span>
                </button>

                {editorMode === 'visual' && (
                  <>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => execVisualCommand('removeFormat')}
                      className="p-2 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
                      title="Clear Formatting"
                    >
                      <RemoveFormatting className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => execVisualCommand('undo')}
                      className="p-2 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
                      title="Undo"
                    >
                      <Undo2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => execVisualCommand('redo')}
                      className="p-2 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
                      title="Redo"
                    >
                      <Redo2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Interactive Insert Tool Panels (inside Fixed Bar) */}
              {activeInsertTool === 'link' && (
                <div className="max-w-4xl mx-auto p-3 bg-white rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5 shadow-sm">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Destination URL or Internal Path *
                    </label>
                    <input
                      type="text"
                      autoFocus
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleInsertLink();
                        }
                      }}
                      placeholder="https://example.com or /tools/chatgpt/"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Anchor / Display Text
                    </label>
                    <input
                      type="text"
                      value={linkText}
                      onChange={(e) => setLinkText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleInsertLink();
                        }
                      }}
                      placeholder="Click here / Tool name"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium"
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={linkNewTab}
                          onChange={(e) => setLinkNewTab(e.target.checked)}
                          className="accent-orange-600"
                        />
                        <span>Open in new tab</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={linkNoFollow}
                          onChange={(e) => setLinkNoFollow(e.target.checked)}
                          className="accent-orange-600"
                        />
                        <span>rel=&quot;nofollow&quot;</span>
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      {isEditingExistingLink && editorMode === 'visual' && (
                        <button
                          type="button"
                          onClick={handleRemoveLink}
                          className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-bold text-red-700 cursor-pointer"
                        >
                          Remove Link
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          editingAnchorRef.current = null;
                          setIsEditingExistingLink(false);
                          setActiveInsertTool(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleInsertLink}
                        className="px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {isEditingExistingLink ? 'Update Link' : 'Insert Link'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeInsertTool === 'image' && (
                <div className="max-w-4xl mx-auto p-3 bg-white rounded-xl border border-slate-200 space-y-2.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="inline-flex gap-1 bg-slate-100 p-1 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setImgTab('upload')}
                        className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                          imgTab === 'upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        Upload File
                      </button>
                      <button
                        type="button"
                        onClick={() => setImgTab('url')}
                        className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                          imgTab === 'url' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        Image URL
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveInsertTool(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={insertImgAlt}
                      onChange={(e) => setInsertImgAlt(e.target.value)}
                      placeholder="Alt text (SEO description)"
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium"
                    />
                    <input
                      type="text"
                      value={insertImgCaption}
                      onChange={(e) => setInsertImgCaption(e.target.value)}
                      placeholder="Optional caption"
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium"
                    />
                  </div>

                  {imgTab === 'upload' ? (
                    <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 hover:border-orange-400 rounded-xl bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                      {uploadingMedia ? (
                        <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                      ) : (
                        <Upload className="w-4 h-4 text-orange-600" />
                      )}
                      <span>
                        {uploadingMedia ? 'Uploading to media storage...' : 'Select Image to Upload & Insert'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadInlineImage(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={insertImgUrl}
                        onChange={(e) => setInsertImgUrl(e.target.value)}
                        placeholder="https://... or /wp-content/..."
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleInsertImageByUrl}
                        className="px-3.5 py-2 rounded-lg bg-orange-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Insert
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeInsertTool === 'video' && (
                <div className="max-w-4xl mx-auto p-3 bg-white rounded-xl border border-slate-200 space-y-2.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="inline-flex gap-1 bg-slate-100 p-1 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setVideoTab('youtube')}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                          videoTab === 'youtube' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <Youtube className="w-3.5 h-3.5 text-red-600" />
                        <span>YouTube Embed</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setVideoTab('upload')}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                          videoTab === 'upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Video</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveInsertTool(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {videoTab === 'youtube' ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={youtubeInput}
                        onChange={(e) => setYoutubeInput(e.target.value)}
                        placeholder="https://youtube.com/watch?v=... or youtu.be/..."
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium"
                      />
                      <button
                        type="button"
                        onClick={handleInsertYouTube}
                        className="px-3.5 py-2 rounded-lg bg-orange-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Embed Video
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 hover:border-orange-400 rounded-xl bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                      {uploadingMedia ? (
                        <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                      ) : (
                        <Upload className="w-4 h-4 text-orange-600" />
                      )}
                      <span>
                        {uploadingMedia ? 'Uploading video chunks...' : 'Choose MP4 / WebM Video (< 12MB)'}
                      </span>
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadInlineVideo(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>
              )}

              {activeInsertTool === 'table' && (
                <div className="max-w-4xl mx-auto p-3 bg-white rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                  <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-700">
                    <label className="inline-flex items-center gap-1.5">
                      <span>Rows</span>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={tableRows}
                        onChange={(e) => setTableRows(Number(e.target.value) || 2)}
                        className="w-14 px-2 py-1 border border-slate-200 rounded-lg text-center"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <span>Columns</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={tableCols}
                        onChange={(e) => setTableCols(Number(e.target.value) || 2)}
                        className="w-14 px-2 py-1 border border-slate-200 rounded-lg text-center"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tableHeader}
                        onChange={(e) => setTableHeader(e.target.checked)}
                        className="accent-orange-600"
                      />
                      <span>Header row</span>
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveInsertTool(null)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleInsertTable}
                      className="px-3.5 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Insert Table
                    </button>
                  </div>
                </div>
              )}

              {/* Contextual Selected Image Inspector (Pinned Toolbar Drawer) */}
              {editorMode === 'visual' && selectedImageMeta && (
                <div className="max-w-4xl mx-auto p-3 bg-orange-50/90 rounded-xl border border-orange-200 space-y-2.5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-600 text-white text-[11px] font-extrabold">
                        <GripVertical className="w-3.5 h-3.5" />
                        <span>Image Selected (Block #{selectedImageMeta.blockIndex}/{selectedImageMeta.totalBlocks})</span>
                      </span>
                      <span className="text-[11px] font-semibold text-orange-900 hidden sm:inline">
                        Tip: Drag image up/down inside the article or use arrows
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!selectedImageMeta.canMoveUp}
                        onClick={() => handleMoveSelectedImage(-1)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-200 hover:bg-orange-100 text-slate-800 text-xs font-bold cursor-pointer disabled:opacity-40"
                        title="Move Image Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5 text-orange-600" />
                        <span>Up</span>
                      </button>
                      <button
                        type="button"
                        disabled={!selectedImageMeta.canMoveDown}
                        onClick={() => handleMoveSelectedImage(1)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-200 hover:bg-orange-100 text-slate-800 text-xs font-bold cursor-pointer disabled:opacity-40"
                        title="Move Image Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5 text-orange-600" />
                        <span>Down</span>
                      </button>

                      <label
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-200 hover:bg-orange-100 text-slate-800 text-xs font-bold cursor-pointer"
                        title="Replace this image (auto-converted to WebP)"
                      >
                        {replacingInlineImage ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-orange-600" />
                        )}
                        <span>{replacingInlineImage ? 'Replacing...' : 'Replace'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleReplaceSelectedImage(file);
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={handleSetSelectedAsFeatured}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-200 hover:bg-orange-100 text-slate-800 text-xs font-bold cursor-pointer"
                        title="Set as Article Featured Thumbnail"
                      >
                        <Star className="w-3.5 h-3.5 text-amber-500" />
                        <span className="hidden md:inline">Set Featured</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDeleteSelectedImage}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                        title="Remove image from article"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Delete</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectImageInEditor(null)}
                        className="p-1 rounded-lg text-slate-500 hover:bg-white cursor-pointer"
                        title="Close Image Options"
                        aria-label="Close Image Options"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Size, Alignment, Corners, Alt & Caption */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                    <div className="md:col-span-4 flex flex-wrap items-center gap-1">
                      <span className="text-[11px] font-bold text-slate-600 mr-1">Width:</span>
                      {(['25%', '50%', '75%', '100%'] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => updateSelectedImageAttrs({ width: w })}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                            selectedImageMeta.width === w
                              ? 'bg-orange-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-700 hover:border-orange-300'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>

                    <div className="md:col-span-4 flex flex-wrap items-center gap-1">
                      <span className="text-[11px] font-bold text-slate-600 mr-1">Align:</span>
                      <button
                        type="button"
                        onClick={() => updateSelectedImageAttrs({ align: 'left' })}
                        className={`p-1.5 rounded-md cursor-pointer ${
                          selectedImageMeta.align === 'left'
                            ? 'bg-orange-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-700'
                        }`}
                        title="Align Left"
                      >
                        <AlignLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedImageAttrs({ align: 'center' })}
                        className={`p-1.5 rounded-md cursor-pointer ${
                          selectedImageMeta.align === 'center'
                            ? 'bg-orange-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-700'
                        }`}
                        title="Align Center"
                      >
                        <AlignCenter className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedImageAttrs({ align: 'right' })}
                        className={`p-1.5 rounded-md cursor-pointer ${
                          selectedImageMeta.align === 'right'
                            ? 'bg-orange-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-700'
                        }`}
                        title="Align Right"
                      >
                        <AlignRight className="w-3.5 h-3.5" />
                      </button>

                      <span className="text-[11px] font-bold text-slate-600 ml-2 mr-1">Frame:</span>
                      {(['sharp', 'rounded', 'card'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => updateSelectedImageAttrs({ radius: r })}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold capitalize cursor-pointer ${
                            selectedImageMeta.radius === r
                              ? 'bg-slate-900 text-white'
                              : 'bg-white border border-slate-200 text-slate-700'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>

                    <div className="md:col-span-4 grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={selectedImageMeta.alt}
                        onChange={(e) => updateSelectedImageAttrs({ alt: e.target.value })}
                        placeholder="Alt text (SEO)..."
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium"
                      />
                      <input
                        type="text"
                        value={selectedImageMeta.caption}
                        onChange={(e) => updateSelectedImageAttrs({ caption: e.target.value })}
                        placeholder="Image caption..."
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SCROLLABLE WRITING CANVAS */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-6 lg:p-8">
            <div className="max-w-4xl mx-auto space-y-5">
              {/* Title + Permalink Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-3 shadow-xs">
                <input
                  type="text"
                  value={article.title || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChange({
                      ...article,
                      title: val,
                      slug: isNew ? slugifyText(val) : article.slug,
                    });
                  }}
                  placeholder="Add article title in Hinglish / Hindi..."
                  className="w-full text-xl sm:text-3xl font-extrabold text-slate-950 placeholder:text-slate-300 focus:outline-none bg-transparent"
                />

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
                  <span className="font-bold text-slate-500">Permalink:</span>
                  <span className="font-mono text-slate-600 truncate">
                    https://aitoolhindi.online/
                  </span>
                  {editingSlugInline ? (
                    <div className="inline-flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        value={article.slug || ''}
                        onChange={(e) => onChange({ ...article, slug: e.target.value })}
                        placeholder="url-slug"
                        className="px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-lg font-mono text-xs text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onChange({
                            ...article,
                            slug: slugifyText(article.slug || article.title || ''),
                          });
                          setEditingSlugInline(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="font-mono font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md">
                        {article.slug || slugifyText(article.title || '') || 'post-slug'}/
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingSlugInline(true)}
                        className="px-2 py-0.5 rounded-md border border-slate-200 hover:bg-slate-50 font-bold text-slate-700 cursor-pointer"
                      >
                        Edit Slug
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Editor Surface */}
              {editorMode !== 'preview' ? (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  {editorMode === 'visual' ? (
                    <div
                      ref={visualEditorRef}
                      contentEditable
                      suppressContentEditableWarning
                      onInput={syncVisualToState}
                      onPaste={handleVisualPaste}
                      onClick={(e) => {
                        const target = e.target as HTMLElement | null;
                        const clickedImg = target?.closest('img') as HTMLImageElement | null;
                        if (
                          clickedImg &&
                          visualEditorRef.current?.contains(clickedImg) &&
                          !clickedImg.closest('.lite-youtube-embed')
                        ) {
                          selectImageInEditor(clickedImg);
                        } else {
                          selectImageInEditor(null);
                        }
                      }}
                      onDragStart={(e) => {
                        const rootEl = visualEditorRef.current;
                        if (!rootEl) return;
                        const target = e.target as HTMLElement | null;
                        const dragImg =
                          target?.tagName === 'IMG'
                            ? (target as HTMLImageElement)
                            : (target?.closest('img') as HTMLImageElement | null);
                        if (!dragImg || !rootEl.contains(dragImg) || dragImg.closest('.lite-youtube-embed')) {
                          return;
                        }
                        const block = ensureMovableImageBlock(dragImg, rootEl);
                        if (!block) return;
                        draggedBlockRef.current = block;
                        block.setAttribute('data-img-dragging', '1');
                        selectImageInEditor(dragImg);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/aitoolhindi-img-drag', '1');
                      }}
                      onDragOver={(e) => {
                        const rootEl = visualEditorRef.current;
                        const draggedBlock = draggedBlockRef.current;
                        if (!rootEl || !draggedBlock) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';

                        rootEl
                          .querySelectorAll('[data-drop-pos]')
                          .forEach((node) => node.removeAttribute('data-drop-pos'));
                        dropTargetRef.current = null;

                        const target = e.target as HTMLElement | null;
                        let candidate = target ? getTopLevelBlock(target, rootEl) : null;
                        if (!candidate || candidate === draggedBlock) {
                          const children = Array.from(rootEl.children) as HTMLElement[];
                          let bestDist = Infinity;
                          for (const child of children) {
                            if (child === draggedBlock) continue;
                            const r = child.getBoundingClientRect();
                            const dist = Math.abs(e.clientY - (r.top + r.height / 2));
                            if (dist < bestDist) {
                              bestDist = dist;
                              candidate = child;
                            }
                          }
                        }
                        if (!candidate || candidate === draggedBlock) return;
                        const rect = candidate.getBoundingClientRect();
                        const pos: 'before' | 'after' =
                          e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                        candidate.setAttribute('data-drop-pos', pos);
                        dropTargetRef.current = { el: candidate, pos };
                      }}
                      onDragLeave={(e) => {
                        const rootEl = visualEditorRef.current;
                        if (!rootEl || !draggedBlockRef.current) return;
                        const related = e.relatedTarget as Node | null;
                        if (!related || !rootEl.contains(related)) {
                          rootEl
                            .querySelectorAll('[data-drop-pos]')
                            .forEach((node) => node.removeAttribute('data-drop-pos'));
                          dropTargetRef.current = null;
                        }
                      }}
                      onDrop={(e) => {
                        const rootEl = visualEditorRef.current;
                        const draggedBlock = draggedBlockRef.current;
                        if (!rootEl || !draggedBlock) return;
                        e.preventDefault();
                        e.stopPropagation();

                        const dropTarget = dropTargetRef.current;
                        if (
                          dropTarget &&
                          dropTarget.el !== draggedBlock &&
                          rootEl.contains(dropTarget.el)
                        ) {
                          if (dropTarget.pos === 'before') {
                            rootEl.insertBefore(draggedBlock, dropTarget.el);
                          } else {
                            rootEl.insertBefore(draggedBlock, dropTarget.el.nextSibling);
                          }
                        }
                        rootEl
                          .querySelectorAll('[data-drop-pos], [data-img-dragging]')
                          .forEach((node) => {
                            node.removeAttribute('data-drop-pos');
                            node.removeAttribute('data-img-dragging');
                          });
                        draggedBlockRef.current = null;
                        dropTargetRef.current = null;
                        syncVisualToState();
                        const movedImg =
                          draggedBlock.tagName === 'IMG'
                            ? (draggedBlock as HTMLImageElement)
                            : draggedBlock.querySelector('img');
                        if (movedImg) selectImageInEditor(movedImg);
                      }}
                      onDragEnd={() => {
                        const rootEl = visualEditorRef.current;
                        if (rootEl) {
                          rootEl
                            .querySelectorAll('[data-drop-pos], [data-img-dragging]')
                            .forEach((node) => {
                              node.removeAttribute('data-drop-pos');
                              node.removeAttribute('data-img-dragging');
                            });
                        }
                        draggedBlockRef.current = null;
                        dropTargetRef.current = null;
                      }}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                          e.preventDefault();
                          handleOpenInsertTool('link');
                        }
                      }}
                      onBlur={() => {
                        saveCurrentSelection();
                        syncVisualToState();
                      }}
                      onKeyUp={saveCurrentSelection}
                      onMouseUp={saveCurrentSelection}
                      className="min-h-[520px] p-5 sm:p-8 focus:outline-none text-slate-900 leading-relaxed text-base md:text-lg [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-7 [&_h2]:mb-3 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-5 [&_h3]:mb-2 [&_h4]:text-lg [&_h4]:font-bold [&_h4]:mt-4 [&_h4]:mb-2 [&_p]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_li]:mb-1 [&_blockquote]:border-l-4 [&_blockquote]:border-orange-500 [&_blockquote]:pl-4 [&_blockquote]:py-2 [&_blockquote]:my-4 [&_blockquote]:bg-orange-50/50 [&_blockquote]:italic [&_a]:text-orange-600 [&_a]:underline [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-4 [&_pre]:rounded-xl [&_pre]:font-mono [&_pre]:text-sm [&_pre]:my-4 [&_pre]:overflow-x-auto [&_table]:w-full [&_table]:border-collapse [&_table]:my-4 [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-100 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:text-sm [&_td]:border [&_td]:border-slate-200 [&_td]:px-3 [&_td]:py-2 [&_td]:text-sm [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-4 [&_hr]:my-6 [&_hr]:border-slate-200"
                    />
                  ) : (
                    <textarea
                      ref={htmlTextareaRef}
                      value={article.content || ''}
                      onChange={(e) => {
                        lastVisualSyncedHtml.current = null;
                        onChange({ ...article, content: e.target.value });
                      }}
                      onPaste={handleHtmlTextareaPaste}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                          e.preventDefault();
                          handleOpenInsertTool('link');
                        }
                      }}
                      rows={24}
                      spellCheck={false}
                      placeholder="<p>यहाँ HTML आर्टिकल कोड लिखें या LLM से copy किया content paste करें...</p>"
                      className="w-full min-h-[520px] p-5 sm:p-6 font-mono text-xs sm:text-sm leading-relaxed text-slate-900 bg-slate-950/2 focus:outline-none resize-y"
                    />
                  )}
                </div>
              ) : (
                /* Live Blog Article Preview */
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 space-y-6 shadow-xs">
                  <div className="space-y-3 border-b border-slate-200 pb-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-orange-700">
                      <span>{article.category || 'AI Guides'}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">{article.author || 'Anwar'}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">{article.date || 'Today'}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">{article.readTime || `${estimatedReadMinutes} min read`}</span>
                    </div>
                    <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-950 leading-tight">
                      {article.title || 'Untitled Article'}
                    </h1>
                    {article.image && (
                      <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-100 mt-4">
                        <BlogImage
                          key={article.image}
                          src={article.image}
                          alt={article.imageAlt || article.title || 'Featured image'}
                          fill
                          sizes="(max-width: 768px) 100vw, 800px"
                          priority
                          className="object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <ArticleContent content={contentHtml} relevantTools={matchedPreviewTools} />

                  {faqs.length > 0 && (
                    <div className="pt-6 border-t border-slate-200 space-y-3">
                      <h2 className="text-xl font-extrabold text-slate-950">
                        Frequently Asked Questions (FAQs)
                      </h2>
                      <div className="space-y-3">
                        {faqs.map((f, i) => (
                          <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                            <div className="font-bold text-slate-950 text-sm">{f.question}</div>
                            <div className="text-sm text-slate-700 mt-1 leading-relaxed">{f.answer}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* WordPress Meta Box: Table of Contents Structure */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setTocOpen((v) => !v)}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-sm font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <ListTree className="w-4 h-4 text-orange-600" />
                    <span>Auto Table of Contents Outline ({tocItems.length} Headings)</span>
                  </span>
                  {tocOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </button>
                {tocOpen && (
                  <div className="px-5 pb-4 border-t border-slate-100 pt-3">
                    {tocItems.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Add Heading 2 (&lt;h2&gt;) or Heading 3 (&lt;h3&gt;) blocks to auto-generate the live article Table of Contents.
                      </p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {tocItems.map((item) => (
                          <li
                            key={item.id}
                            className={`font-medium text-slate-700 ${
                              item.level === 3 ? 'pl-4 text-slate-500' : 'font-bold text-slate-900'
                            }`}
                          >
                            H{item.level} · {item.text}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* WordPress Meta Box: FAQs Schema Builder */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setFaqsOpen((v) => !v)}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-sm font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-orange-600" />
                    <span>Article FAQs Builder ({faqs.length})</span>
                  </span>
                  {faqsOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </button>

                {faqsOpen && (
                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 space-y-3">
                    {faqs.length === 0 && (
                      <p className="text-xs text-slate-500">
                        Add common reader questions &amp; answers in Hinglish to boost rich search snippets.
                      </p>
                    )}

                    {faqs.map((faq, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-500">FAQ #{idx + 1}</span>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveFaq(idx, -1)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === faqs.length - 1}
                              onClick={() => handleMoveFaq(idx, 1)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveFaq(idx)}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                              title="Remove FAQ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) => handleUpdateFaq(idx, 'question', e.target.value)}
                          placeholder="Question (e.g. Kya yeh AI tool bilkul free hai?)"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900"
                        />
                        <textarea
                          rows={2}
                          value={faq.answer}
                          onChange={(e) => handleUpdateFaq(idx, 'answer', e.target.value)}
                          placeholder="Answer..."
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                        />
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={handleAddFaq}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-orange-300 bg-white text-xs font-bold text-slate-800 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-orange-600" />
                      <span>Add FAQ Question</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Right Settings Sidebar */}
        {sidebarOpen && (
          <aside className="hidden lg:block w-[360px] xl:w-[380px] shrink-0 bg-white border-l border-slate-200 overflow-y-auto">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Post Settings
              </span>
              <span className="text-[11px] font-semibold text-slate-500">WordPress Inspector</span>
            </div>
            {renderSidebarPanels()}
          </aside>
        )}
      </div>

      {/* Mobile / Tablet Settings Drawer */}
      {mobileSidebarOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end"
        >
          <div className="w-full max-w-sm bg-white h-full overflow-y-auto flex flex-col shadow-2xl">
            <div className="sticky top-0 z-10 px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-extrabold text-slate-950">Post Settings</span>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
            {renderSidebarPanels()}
          </div>
        </div>
      )}
    </div>
  );
}
