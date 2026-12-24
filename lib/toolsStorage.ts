import { AiTool } from './types';

const TOOLS_ADMIN_CACHE_KEY = 'aitoolhindi_admin_tools_cache_v1';
const TOOLS_PENDING_DELETED_KEY = 'aitoolhindi_pending_deleted_tools_v1';

function getPendingDeletedToolKeys(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(TOOLS_PENDING_DELETED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr.map((s) => String(s).toLowerCase()) : []);
  } catch {
    return new Set();
  }
}

export async function testFirestoreConnection(): Promise<boolean> {
  return true;
}

export function getCachedAdminToolsSync(): AiTool[] {
  if (typeof window === 'undefined') return [];
  try {
    const cached = localStorage.getItem(TOOLS_ADMIN_CACHE_KEY);
    if (!cached) return [];
    const parsed: AiTool[] = JSON.parse(cached);
    if (!Array.isArray(parsed) || parsed.length === 0) return [];
    const deletedKeys = getPendingDeletedToolKeys();
    return parsed
      .filter((t) => {
        if (!t || typeof t !== 'object' || typeof t.slug !== 'string' || !t.slug.trim()) return false;
        const slugKey = t.slug.toLowerCase();
        const idKey = typeof t.id === 'string' ? t.id.toLowerCase() : '';
        return !deletedKeys.has(slugKey) && (!idKey || !deletedKeys.has(idKey));
      })
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  } catch {
    return [];
  }
}

export async function fetchAdminTools(): Promise<AiTool[]> {
  let diskTools: AiTool[] = [];
  for (const endpoint of ['/api/tools/?admin=1', '/tools.json']) {
    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : Array.isArray(data?.tools) ? data.tools : [];
        if (list.length > 0) {
          diskTools = list;
          break;
        }
      }
    } catch (err) {
      console.warn('Tools fetch notice:', err);
    }
  }

  const deletedKeys = getPendingDeletedToolKeys();
  const map = new Map<string, AiTool>();

  for (const t of diskTools) {
    if (!t || !t.slug) continue;
    const slugKey = t.slug.toLowerCase();
    const idKey = (t.id || '').toLowerCase();
    if (deletedKeys.has(slugKey) || (idKey && deletedKeys.has(idKey))) continue;
    map.set(slugKey, t);
  }

  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem(TOOLS_ADMIN_CACHE_KEY);
      if (cached) {
        const parsed: AiTool[] = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          for (const t of parsed) {
            if (!t || !t.slug) continue;
            const slugKey = t.slug.toLowerCase();
            const idKey = (t.id || '').toLowerCase();
            if (deletedKeys.has(slugKey) || (idKey && deletedKeys.has(idKey))) continue;
            const existing = map.get(slugKey);
            const tTs = t.updatedAt || t.createdAt || 0;
            const eTs = existing ? (existing.updatedAt || existing.createdAt || 0) : -1;
            if (!existing || tTs >= eTs) {
              map.set(slugKey, t);
            }
          }
        }
      }
    } catch {}
  }

  const merged = Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  if (typeof window !== 'undefined' && merged.length > 0) {
    try {
      localStorage.setItem(TOOLS_ADMIN_CACHE_KEY, JSON.stringify(merged));
    } catch {}
  }

  return merged.length > 0 ? merged : diskTools;
}

export async function saveAdminTool(tool: Partial<AiTool>): Promise<AiTool> {
  let savedTool: AiTool | null = null;
  try {
    const res = await fetch('/api/tools/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tool }),
    });
    const data = await res.json();
    if (res.ok && data?.tool) {
      savedTool = data.tool as AiTool;
    }
  } catch {}

  if (!savedTool) {
    const cleanSlug = (tool.slug || tool.name || 'tool')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    savedTool = {
      id: tool.id || `tool-${cleanSlug}`,
      name: tool.name || 'Untitled Tool',
      slug: cleanSlug,
      tagline: tool.tagline || '',
      category: tool.category || 'AI Chatbots',
      pricing: tool.pricing || 'Freemium',
      pricingDetails: tool.pricingDetails || '',
      description: tool.description || '',
      features: tool.features || [],
      useCases: tool.useCases || [],
      pros: tool.pros || [],
      cons: tool.cons || [],
      websiteUrl: tool.websiteUrl || 'https://',
      logoUrl: tool.logoUrl,
      logoText: tool.logoText || (tool.name || 'AI').slice(0, 2).toUpperCase(),
      accentColor: tool.accentColor || '#ea580c',
      featured: Boolean(tool.featured),
      tags: tool.tags || [],
      rating: tool.rating || '4.8',
      createdAt: tool.createdAt || Date.now(),
      updatedAt: Date.now(),
    };
  }

  if (typeof window !== 'undefined') {
    try {
      const deleted = getPendingDeletedToolKeys();
      deleted.delete(savedTool.slug.toLowerCase());
      deleted.delete(savedTool.id.toLowerCase());
      localStorage.setItem(TOOLS_PENDING_DELETED_KEY, JSON.stringify(Array.from(deleted)));

      const cached = localStorage.getItem(TOOLS_ADMIN_CACHE_KEY);
      const list: AiTool[] = cached ? JSON.parse(cached) : [];
      const idx = list.findIndex((t) => t.id === savedTool!.id || t.slug === savedTool!.slug);
      if (idx >= 0) list[idx] = savedTool;
      else list.unshift(savedTool);
      localStorage.setItem(TOOLS_ADMIN_CACHE_KEY, JSON.stringify(list));
    } catch {}
  }

  return savedTool;
}

export async function deleteAdminTool(id: string, slug: string): Promise<void> {
  fetch(
    `/api/tools/?id=${encodeURIComponent(id)}&slug=${encodeURIComponent(slug)}`,
    { method: 'DELETE' }
  ).catch(() => {});

  if (typeof window !== 'undefined') {
    try {
      const deleted = getPendingDeletedToolKeys();
      if (id) deleted.add(id.toLowerCase());
      if (slug) deleted.add(slug.toLowerCase());
      localStorage.setItem(TOOLS_PENDING_DELETED_KEY, JSON.stringify(Array.from(deleted)));

      const cached = localStorage.getItem(TOOLS_ADMIN_CACHE_KEY);
      if (cached) {
        let list: AiTool[] = JSON.parse(cached);
        list = list.filter((t) => t.id !== id && t.slug !== slug);
        localStorage.setItem(TOOLS_ADMIN_CACHE_KEY, JSON.stringify(list));
      }
    } catch {}
  }
}

export function markToolsGitHubSyncComplete(syncedTools?: AiTool[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(TOOLS_PENDING_DELETED_KEY);
    if (Array.isArray(syncedTools) && syncedTools.length > 0) {
      localStorage.setItem(TOOLS_ADMIN_CACHE_KEY, JSON.stringify(syncedTools));
    }
  } catch {}
}

export async function syncToolsToFirestore(tools: AiTool[]): Promise<number> {
  return tools.length;
}

export function downloadToolsJsonFile(tools: AiTool[]) {
  const jsonStr = JSON.stringify(tools, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tools.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
