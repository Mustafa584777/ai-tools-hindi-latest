'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  FileText,
  Wrench,
  Plus,
  Search,
  Pencil,
  Trash2,
  Download,
  ExternalLink,
  X,
  Check,
  Menu,
  CloudUpload,
  Home,
  Compass,
  Loader2,
  AlertTriangle,
  Star,
  Folder,
  FolderPlus,
  ArrowRightLeft,
  Eye,
  EyeOff,
  RefreshCw,
  Github,
  GitBranch,
  GitCommit,
  UploadCloud,
  Settings,
  Key,
  CheckCircle2,
} from 'lucide-react';
import { AiTool, BlogPost, ToolPricing } from '@/lib/types';
import {
  fetchAdminTools,
  saveAdminTool,
  deleteAdminTool,
  downloadToolsJsonFile,
  markToolsGitHubSyncComplete,
} from '@/lib/toolsStorage';
import {
  fetchAdminBlogPosts,
  saveAllBlogPostsLocal,
  deleteBlogPostLocal,
  getStoredPendingPushCount,
  setStoredPendingPushCount,
  markGitHubSyncComplete,
  savePendingCategoriesLocal,
  getPendingCategoriesLocal,
  downloadPostsJsonFile,
} from '@/lib/storage';
import { GitHubConfig } from '@/lib/githubSync';
import { getAllPendingImages } from '@/lib/idb';
import ToolLogo from '@/components/ToolLogo';
import WordPressArticleEditor from '@/components/WordPressArticleEditor';

type SidebarSection = 'articles' | 'categories' | 'tools';

const TOOL_CATEGORIES = [
  'AI Chatbots',
  'Image Generation',
  'Video Generation',
  'Coding & Dev',
  'Audio & Voice',
  'Design & UI',
  'Research & Search',
  'Productivity',
];

const TOOL_PRICINGS: ToolPricing[] = ['Free', 'Freemium', 'Paid', 'Open Source'];

function slugifyText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface NoticeState {
  type: 'success' | 'error';
  text: string;
}

interface PendingDelete {
  kind: 'article' | 'tool';
  id: string;
  slug: string;
  name: string;
}

export default function AdminPanelClient() {
  const [activeSection, setActiveSection] = useState<SidebarSection>('articles');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [tools, setTools] = useState<AiTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // GitHub Sync & Automation state
  const [githubConfig, setGithubConfig] = useState<GitHubConfig>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('aitoolhindi_github_config');
        if (saved) {
          return {
            token: '',
            owner: '',
            repo: '',
            branch: 'main',
            autoPush: true,
            ...JSON.parse(saved),
          };
        }
      } catch {}
    }
    return {
      token: '',
      owner: '',
      repo: '',
      branch: 'main',
      autoPush: true,
    };
  });
  const [githubModalOpen, setGithubModalOpen] = useState(false);
  const [serverHasToken, setServerHasToken] = useState(false);
  const [showTokenInput, setShowTokenInput] = useState(false);
  const [testingGitHub, setTestingGitHub] = useState(false);
  const [pushingToGitHub, setPushingToGitHub] = useState(false);
  const [lastCommitSha, setLastCommitSha] = useState<string | null>(null);
  const [lastCommitUrl, setLastCommitUrl] = useState<string | null>(null);
  const [pendingPushCount, setPendingPushCount] = useState<number>(() =>
    getStoredPendingPushCount()
  );
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  // Article filters & modal state
  const [articleSearch, setArticleSearch] = useState('');
  const [articleStatusFilter, setArticleStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [articleCategoryFilter, setArticleCategoryFilter] = useState<string>('ALL');
  const [editingArticle, setEditingArticle] = useState<Partial<BlogPost> | null>(null);
  const [isNewArticle, setIsNewArticle] = useState(false);

  // Categories manager state
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [deletedCategories, setDeletedCategories] = useState<string[]>([]);
  const [categorySearch, setCategorySearch] = useState('');
  const [newCategoryModalOpen, setNewCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [renameCategoryModal, setRenameCategoryModal] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [deleteCategoryModal, setDeleteCategoryModal] = useState<{
    category: string;
    moveTo: string;
    count: number;
  } | null>(null);

  // Tool filters & modal state
  const [toolSearch, setToolSearch] = useState('');
  const [toolCategoryFilter, setToolCategoryFilter] = useState<string>('All');
  const [editingTool, setEditingTool] = useState<{
    id?: string;
    name: string;
    slug: string;
    tagline: string;
    category: string;
    pricing: ToolPricing;
    pricingDetails: string;
    description: string;
    featuresText: string;
    useCasesText: string;
    prosText: string;
    consText: string;
    websiteUrl: string;
    logoUrl: string;
    logoText: string;
    accentColor: string;
    featured: boolean;
    tagsText: string;
    rating: string;
    createdAt?: number;
  } | null>(null);
  const [isNewTool, setIsNewTool] = useState(false);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
  };

  const isGitHubReady = Boolean(
    (githubConfig.token || serverHasToken) && githubConfig.owner && githubConfig.repo
  );
  const isAutoPushEnabled = isGitHubReady && githubConfig.autoPush !== false;

  const bumpPendingPushCount = (delta = 1) => {
    setPendingPushCount((prev) => {
      const next = Math.max(0, prev + delta);
      setStoredPendingPushCount(next);
      return next;
    });
  };

  const buildCategoriesExtraFiles = (customCats: string[], deletedCats: string[]) => {
    const json = JSON.stringify(
      { customCategories: customCats, deletedCategories: deletedCats },
      null,
      2
    );
    return [
      { path: 'public/categories.json', content: json },
      { path: 'data/categories.json', content: json },
    ];
  };

  const refreshAdminArticles = async (silent = false) => {
    try {
      const [loadedPosts, categoriesRes] = await Promise.all([
        fetchAdminBlogPosts(false),
        fetch('/api/categories/', { cache: 'no-store' }),
      ]);
      setPosts(loadedPosts);

      const localCats = getPendingCategoriesLocal();
      if (localCats) {
        setCustomCategories(localCats.customCategories);
        setDeletedCategories(localCats.deletedCategories);
      } else if (categoriesRes.ok) {
        const catData = await categoriesRes.json();
        if (Array.isArray(catData.customCategories)) {
          setCustomCategories(catData.customCategories);
        }
        if (Array.isArray(catData.deletedCategories)) {
          setDeletedCategories(catData.deletedCategories);
        }
      }
      if (!silent) {
        showNotice('success', 'Refreshed articles (posts.json + local browser changes).');
      }
    } catch (err) {
      if (!silent) {
        showNotice('error', (err as Error).message || 'Failed to refresh articles');
      }
    }
  };

  const saveGithubConfig = (newCfg: GitHubConfig) => {
    setGithubConfig(newCfg);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('aitoolhindi_github_config', JSON.stringify(newCfg));
      } catch {}
    }
  };

  const handleTestGitHub = async () => {
    setTestingGitHub(true);
    try {
      const res = await fetch('/api/github/sync/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test', config: githubConfig }),
      });
      const data = await res.json();
      if (data.success) {
        saveGithubConfig(githubConfig);
        showNotice(
          'success',
          `GitHub Connected: ${data.repoName} (Default Branch: ${data.defaultBranch || githubConfig.branch || 'main'})`
        );
      } else {
        showNotice('error', data.error || 'Failed to connect to GitHub');
      }
    } catch (err) {
      showNotice('error', (err as Error).message || 'Connection test failed');
    } finally {
      setTestingGitHub(false);
    }
  };

  const handlePushAllToGitHub = async () => {
    if (!isGitHubReady) {
      setGithubModalOpen(true);
      showNotice('error', 'Please configure your GitHub Token and Repository first.');
      return;
    }
    setPushingToGitHub(true);
    try {
      const pendingImages = await getAllPendingImages();
      const extraFiles = [
        ...buildCategoriesExtraFiles(customCategories, deletedCategories),
        ...(tools.length > 0
          ? [
              { path: 'public/tools.json', content: JSON.stringify(tools, null, 2) },
              { path: 'data/tools.json', content: JSON.stringify(tools, null, 2) },
            ]
          : []),
      ];
      const res = await fetch('/api/github/sync/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'push',
          config: githubConfig,
          posts,
          images: pendingImages,
          extraFiles,
          commitMessage: `Sync ${posts.length} articles and ${pendingImages.length} media files from Admin Panel`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to push to GitHub');
      }
      await markGitHubSyncComplete(posts);
      markToolsGitHubSyncComplete(tools);
      setPendingPushCount(0);
      setLastCommitSha(data.commitSha || null);
      setLastCommitUrl(data.commitUrl || null);
      showNotice(
        'success',
        `Successfully pushed ${data.pushedFiles?.length || 0} files to GitHub (${data.commitSha?.slice(0, 7)})! Cloudflare deployment triggered.`
      );
    } catch (err) {
      showNotice('error', (err as Error).message || 'GitHub push failed');
    } finally {
      setPushingToGitHub(false);
    }
  };

  useEffect(() => {
    let active = true;

    // Check server for any env-configured GitHub defaults
    fetch('/api/github/sync/')
      .then((r) => r.json())
      .then((serverCfg) => {
        if (!active) return;
        if (serverCfg?.hasToken) {
          setServerHasToken(true);
        }
        if (serverCfg?.owner || serverCfg?.repo) {
          setGithubConfig((prev) => ({
            ...prev,
            owner: prev.owner || serverCfg.owner || '',
            repo: prev.repo || serverCfg.repo || '',
            branch: prev.branch || serverCfg.branch || 'main',
          }));
        }
      })
      .catch(() => {});

    async function loadAll() {
      try {
        const [loadedPosts, categoriesRes, loadedTools, pendingImgs] = await Promise.all([
          fetchAdminBlogPosts(false),
          fetch('/api/categories/', { cache: 'no-store' }),
          fetchAdminTools(),
          getAllPendingImages(),
        ]);

        if (active) {
          setPosts(loadedPosts);
          const storedCount = getStoredPendingPushCount();
          if (pendingImgs.length > storedCount) {
            setStoredPendingPushCount(pendingImgs.length);
            setPendingPushCount(pendingImgs.length);
          }
        }
        const localCats = getPendingCategoriesLocal();
        if (active && localCats) {
          setCustomCategories(localCats.customCategories);
          setDeletedCategories(localCats.deletedCategories);
        } else if (categoriesRes.ok) {
          const catData = await categoriesRes.json();
          if (active) {
            if (Array.isArray(catData.customCategories)) {
              setCustomCategories(catData.customCategories);
            }
            if (Array.isArray(catData.deletedCategories)) {
              setDeletedCategories(catData.deletedCategories);
            }
          }
        }
        if (active) {
          setTools(loadedTools);
        }
      } catch (err) {
        if (active) {
          showNotice('error', (err as Error).message || 'Failed to load admin data');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const categoryRows = useMemo(() => {
    const statsMap = new Map<
      string,
      { name: string; slug: string; total: number; published: number; draft: number; hidden: boolean }
    >();

    const ensureRow = (rawName: string) => {
      const name = rawName.trim();
      if (!name) return null;
      if (!statsMap.has(name)) {
        statsMap.set(name, {
          name,
          slug: name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
          total: 0,
          published: 0,
          draft: 0,
          hidden: deletedCategories.includes(name),
        });
      }
      return statsMap.get(name)!;
    };

    for (const c of customCategories) {
      ensureRow(c);
    }

    for (const p of posts) {
      const row = ensureRow(p.category || 'AI Guides');
      if (row) {
        row.total += 1;
        if (p.status === 'draft') row.draft += 1;
        else row.published += 1;
      }
    }

    return Array.from(statsMap.values()).sort(
      (a, b) => b.total - a.total || a.name.localeCompare(b.name)
    );
  }, [posts, customCategories, deletedCategories]);

  const allCategoryNames = useMemo(
    () => categoryRows.map((c) => c.name),
    [categoryRows]
  );

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return categoryRows;
    return categoryRows.filter(
      (c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
    );
  }, [categoryRows, categorySearch]);

  const filteredPosts = useMemo(() => {
    const q = articleSearch.trim().toLowerCase();
    return posts.filter((p) => {
      if (articleStatusFilter !== 'all' && p.status !== articleStatusFilter) return false;
      if (articleCategoryFilter !== 'ALL' && (p.category || '').trim() !== articleCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (p.title || '').toLowerCase().includes(q) ||
        (p.slug || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });
  }, [posts, articleSearch, articleStatusFilter, articleCategoryFilter]);

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    return tools.filter((t) => {
      if (toolCategoryFilter !== 'All' && t.category !== toolCategoryFilter) return false;
      if (!q) return true;
      return (
        (t.name || '').toLowerCase().includes(q) ||
        (t.slug || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q) ||
        (t.tagline || '').toLowerCase().includes(q)
      );
    });
  }, [tools, toolSearch, toolCategoryFilter]);

  // Article Handlers
  const openNewArticleModal = () => {
    setIsNewArticle(true);
    setEditingArticle({
      title: '',
      slug: '',
      category:
        articleCategoryFilter !== 'ALL'
          ? articleCategoryFilter
          : allCategoryNames[0] || 'AI Guides',
      author: 'Anwar',
      date: new Date().toLocaleDateString('hi-IN'),
      readTime: '5 min read',
      image: '',
      imageAlt: '',
      imageSlug: '',
      excerpt: '',
      metaDescription: '',
      content: '<p>यहाँ अपना आर्टिकल लिखें...</p>',
      status: 'published',
      noIndex: false,
      faqs: [],
      recommendedTools: [],
    });
  };

  const openEditArticleModal = (post: BlogPost) => {
    setIsNewArticle(false);
    setEditingArticle({
      ...post,
      faqs: post.faqs || [],
      recommendedTools: post.recommendedTools || [],
    });
  };

  const handleSaveArticleFromEditor = async (
    targetStatus?: 'published' | 'draft',
    overridePost?: Partial<BlogPost>,
    pendingImages?: Array<{ path: string; base64: string }>
  ) => {
    const postPayload = {
      ...(overridePost || editingArticle),
      status: targetStatus || overridePost?.status || editingArticle?.status || 'published',
    };
    if (!postPayload?.title?.trim()) {
      showNotice('error', 'Article title is required.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/articles/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post: postPayload }),
      });
      const data = await res.json();
      if (!res.ok || !data.post) {
        throw new Error(data.error || 'Failed to save article');
      }

      const savedPost = data.post as BlogPost;

      // Merge savedPost into existing client posts state (preserves earlier browser-local edits)
      const baseList = posts.length > 0 ? posts : Array.isArray(data.posts) ? (data.posts as BlogPost[]) : [];
      const existingIdx = baseList.findIndex(
        (p) => p.id === savedPost.id || p.slug.toLowerCase() === savedPost.slug.toLowerCase()
      );
      const mergedPosts = [...baseList];
      if (existingIdx >= 0) {
        mergedPosts[existingIdx] = savedPost;
      } else {
        mergedPosts.unshift(savedPost);
      }
      mergedPosts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      setPosts(mergedPosts);

      // 1. Save full updated catalog locally in browser IndexedDB & localStorage
      await saveAllBlogPostsLocal(mergedPosts);

      // 2. Gather all unpushed images (current editor + IndexedDB pending_images)
      const idbImages = await getAllPendingImages();
      const imageMap = new Map<string, { path: string; base64: string }>();
      for (const img of [...idbImages, ...(pendingImages || [])]) {
        if (img?.path && img?.base64) {
          imageMap.set(img.path.replace(/^\/+/, ''), {
            path: img.path.replace(/^\/+/, ''),
            base64: img.base64,
          });
        }
      }
      const allImages = Array.from(imageMap.values());

      // 3. If GitHub sync configured and autoPush enabled, push automatically!
      if (isAutoPushEnabled) {
        try {
          const pushRes = await fetch('/api/github/sync/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'push',
              config: githubConfig,
              posts: mergedPosts,
              updatedPost: savedPost,
              images: allImages,
              extraFiles: buildCategoriesExtraFiles(customCategories, deletedCategories),
              commitMessage: `Publish article: "${savedPost.title}" [Admin Panel]`,
            }),
          });
          const pushData = await pushRes.json();
          if (pushData.success && pushData.commitSha) {
            await markGitHubSyncComplete(mergedPosts);
            setLastCommitSha(pushData.commitSha);
            setLastCommitUrl(pushData.commitUrl || null);
            setPendingPushCount(0);
            setEditingArticle(null);
            showNotice(
              'success',
              `Article "${savedPost.title}" saved and pushed to GitHub (${pushData.commitSha.slice(0, 7)})! Live site deployment triggered.`
            );
            return;
          }
          if (pushData?.error) {
            showNotice(
              'error',
              `Saved in browser, but GitHub push failed: ${pushData.error}. Click "Push to GitHub" to retry.`
            );
            bumpPendingPushCount(1);
            setEditingArticle(null);
            return;
          }
        } catch (pushErr) {
          console.warn('Auto push notice:', pushErr);
        }
      }

      bumpPendingPushCount(1);
      setEditingArticle(null);
      showNotice(
        'success',
        `Article "${savedPost.title}" ${
          savedPost.status === 'draft' ? 'saved as draft' : 'published'
        } locally in browser. ${
          isGitHubReady
            ? 'Click "Push to GitHub" to publish live.'
            : 'Configure GitHub in Settings to auto-push live.'
        }`
      );
    } catch (err) {
      showNotice('error', (err as Error).message || 'Could not save article.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCategoryInline = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      const nextCustom = Array.from(new Set([...customCategories, trimmed]));
      const nextDeleted = deletedCategories.filter(
        (c) => c.toLowerCase() !== trimmed.toLowerCase()
      );
      setCustomCategories(nextCustom);
      setDeletedCategories(nextDeleted);
      savePendingCategoriesLocal({
        customCategories: nextCustom,
        deletedCategories: nextDeleted,
      });

      fetch('/api/categories/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', name: trimmed }),
      }).catch(() => {});

      if (isAutoPushEnabled) {
        const pushRes = await fetch('/api/github/sync/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'push',
            config: githubConfig,
            extraFiles: buildCategoriesExtraFiles(nextCustom, nextDeleted),
            commitMessage: `Add category: "${trimmed}" [Admin Panel]`,
          }),
        });
        const pushData = await pushRes.json().catch(() => ({}));
        if (pushData?.success && pushData?.commitSha) {
          setLastCommitSha(pushData.commitSha);
          setLastCommitUrl(pushData.commitUrl || null);
          showNotice('success', `Category "${trimmed}" added and synced to GitHub.`);
          return;
        }
      }

      bumpPendingPushCount(1);
      showNotice('success', `Category "${trimmed}" added locally in browser.`);
    } catch (err) {
      showNotice('error', (err as Error).message || 'Could not create category.');
    }
  };

  const handleExportPostsJson = async () => {
    await downloadPostsJsonFile(posts);
  };

  // Tool Handlers
  const openNewToolModal = () => {
    setIsNewTool(true);
    setEditingTool({
      name: '',
      slug: '',
      tagline: '',
      category: 'AI Chatbots',
      pricing: 'Freemium',
      pricingDetails: '',
      description: '',
      featuresText: '',
      useCasesText: '',
      prosText: '',
      consText: '',
      websiteUrl: 'https://',
      logoUrl: '',
      logoText: '',
      accentColor: '#ea580c',
      featured: false,
      tagsText: '',
      rating: '4.8',
    });
  };

  const openEditToolModal = (tool: AiTool) => {
    setIsNewTool(false);
    setEditingTool({
      id: tool.id,
      name: tool.name,
      slug: tool.slug,
      tagline: tool.tagline || '',
      category: tool.category || 'AI Chatbots',
      pricing: tool.pricing || 'Freemium',
      pricingDetails: tool.pricingDetails || '',
      description: tool.description || '',
      featuresText: (tool.features || []).join('\n'),
      useCasesText: (tool.useCases || []).join('\n'),
      prosText: (tool.pros || []).join('\n'),
      consText: (tool.cons || []).join('\n'),
      websiteUrl: tool.websiteUrl || '',
      logoUrl: tool.logoUrl || '',
      logoText: tool.logoText || tool.name.slice(0, 2).toUpperCase(),
      accentColor: tool.accentColor || '#ea580c',
      featured: Boolean(tool.featured),
      tagsText: (tool.tags || []).join(', '),
      rating: tool.rating || '4.8',
      createdAt: tool.createdAt,
    });
  };

  const handleSaveTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTool?.name.trim() || !editingTool?.websiteUrl.trim()) {
      showNotice('error', 'Tool Name and Website URL are required.');
      return;
    }

    setSaving(true);
    try {
      const splitLines = (txt: string) =>
        txt
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);

      const saved = await saveAdminTool({
        id: editingTool.id,
        name: editingTool.name.trim(),
        slug: editingTool.slug.trim() || slugifyText(editingTool.name),
        tagline: editingTool.tagline.trim(),
        category: editingTool.category,
        pricing: editingTool.pricing,
        pricingDetails: editingTool.pricingDetails.trim(),
        description: editingTool.description.trim(),
        features: splitLines(editingTool.featuresText),
        useCases: splitLines(editingTool.useCasesText),
        pros: splitLines(editingTool.prosText),
        cons: splitLines(editingTool.consText),
        websiteUrl: editingTool.websiteUrl.trim(),
        logoUrl: editingTool.logoUrl.trim() || undefined,
        logoText: editingTool.logoText.trim() || editingTool.name.slice(0, 2).toUpperCase(),
        accentColor: editingTool.accentColor || '#ea580c',
        featured: editingTool.featured,
        tags: editingTool.tagsText
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean),
        rating: editingTool.rating.trim() || '4.8',
        createdAt: editingTool.createdAt,
      });

      const existingToolIdx = tools.findIndex(
        (t) => t.id === saved.id || t.slug.toLowerCase() === saved.slug.toLowerCase()
      );
      const nextTools = [...tools];
      if (existingToolIdx >= 0) {
        nextTools[existingToolIdx] = saved;
      } else {
        nextTools.unshift(saved);
      }
      setTools(nextTools);
      setEditingTool(null);

      if (isAutoPushEnabled) {
        try {
          const pushRes = await fetch('/api/github/sync/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'push',
              config: githubConfig,
              extraFiles: [
                { path: 'public/tools.json', content: JSON.stringify(nextTools, null, 2) },
                { path: 'data/tools.json', content: JSON.stringify(nextTools, null, 2) },
              ],
              commitMessage: `Save AI Tool: "${saved.name}" [Admin Panel]`,
            }),
          });
          const pushData = await pushRes.json().catch(() => ({}));
          if (pushData?.success && pushData?.commitSha) {
            markToolsGitHubSyncComplete(nextTools);
            setLastCommitSha(pushData.commitSha);
            setLastCommitUrl(pushData.commitUrl || null);
            showNotice(
              'success',
              `AI Tool "${saved.name}" saved & synced to GitHub (${pushData.commitSha.slice(0, 7)})!`
            );
            return;
          }
        } catch {}
      }

      bumpPendingPushCount(1);
      showNotice('success', `AI Tool "${saved.name}" saved locally at /tools/${saved.slug}/`);
    } catch (err) {
      showNotice('error', (err as Error).message || 'Could not save AI tool.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setSaving(true);
    try {
      if (pendingDelete.kind === 'article') {
        const nextPosts = posts.filter(
          (p) =>
            p.id !== pendingDelete.id &&
            (p.slug || '').toLowerCase() !== pendingDelete.slug.toLowerCase()
        );
        setPosts(nextPosts);

        await deleteBlogPostLocal(pendingDelete.id, pendingDelete.slug);
        await saveAllBlogPostsLocal(nextPosts);

        fetch(
          `/api/articles/?id=${encodeURIComponent(pendingDelete.id)}&slug=${encodeURIComponent(pendingDelete.slug)}`,
          { method: 'DELETE' }
        ).catch(() => {});

        if (isAutoPushEnabled) {
          try {
            const pendingImages = await getAllPendingImages();
            const pushRes = await fetch('/api/github/sync/', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'push',
                config: githubConfig,
                posts: nextPosts,
                images: pendingImages,
                extraFiles: buildCategoriesExtraFiles(customCategories, deletedCategories),
                commitMessage: `Delete article: "${pendingDelete.name}" [Admin Panel]`,
              }),
            });
            const pushData = await pushRes.json().catch(() => ({}));
            if (pushData?.success && pushData?.commitSha) {
              await markGitHubSyncComplete(nextPosts);
              setPendingPushCount(0);
              setLastCommitSha(pushData.commitSha);
              setLastCommitUrl(pushData.commitUrl || null);
              showNotice(
                'success',
                `Deleted "${pendingDelete.name}" and pushed update to GitHub (${pushData.commitSha.slice(0, 7)}).`
              );
              setPendingDelete(null);
              return;
            }
          } catch {}
        }

        bumpPendingPushCount(1);
        showNotice('success', `Deleted article "${pendingDelete.name}" locally. Push to GitHub to update live site.`);
      } else {
        await deleteAdminTool(pendingDelete.id, pendingDelete.slug);
        const nextTools = tools.filter(
          (t) => t.id !== pendingDelete.id && t.slug !== pendingDelete.slug
        );
        setTools(nextTools);
        if (isAutoPushEnabled) {
          try {
            const pushRes = await fetch('/api/github/sync/', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'push',
                config: githubConfig,
                extraFiles: [
                  { path: 'public/tools.json', content: JSON.stringify(nextTools, null, 2) },
                  { path: 'data/tools.json', content: JSON.stringify(nextTools, null, 2) },
                ],
                commitMessage: `Delete AI Tool: "${pendingDelete.name}" [Admin Panel]`,
              }),
            });
            const pushData = await pushRes.json().catch(() => ({}));
            if (pushData?.success && pushData?.commitSha) {
              setLastCommitSha(pushData.commitSha);
              setLastCommitUrl(pushData.commitUrl || null);
            }
          } catch {}
        }
        showNotice('success', `Deleted AI Tool "${pendingDelete.name}".`);
      }
      setPendingDelete(null);
    } catch (err) {
      showNotice('error', (err as Error).message || 'Delete failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      const nextCustom = Array.from(new Set([...customCategories, trimmed]));
      const nextDeleted = deletedCategories.filter(
        (c) => c.toLowerCase() !== trimmed.toLowerCase()
      );
      setCustomCategories(nextCustom);
      setDeletedCategories(nextDeleted);
      savePendingCategoriesLocal({
        customCategories: nextCustom,
        deletedCategories: nextDeleted,
      });

      fetch('/api/categories/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', name: trimmed }),
      }).catch(() => {});

      setNewCategoryName('');
      setNewCategoryModalOpen(false);

      if (isAutoPushEnabled) {
        const pushRes = await fetch('/api/github/sync/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'push',
            config: githubConfig,
            extraFiles: buildCategoriesExtraFiles(nextCustom, nextDeleted),
            commitMessage: `Add category: "${trimmed}" [Admin Panel]`,
          }),
        });
        const pushData = await pushRes.json().catch(() => ({}));
        if (pushData?.success && pushData?.commitSha) {
          setLastCommitSha(pushData.commitSha);
          setLastCommitUrl(pushData.commitUrl || null);
          showNotice('success', `Category "${trimmed}" added and synced to GitHub.`);
          return;
        }
      }

      bumpPendingPushCount(1);
      showNotice('success', `Category "${trimmed}" added locally.`);
    } catch (err) {
      showNotice('error', (err as Error).message || 'Could not create category.');
    } finally {
      setSaving(false);
    }
  };

  const handleRenameCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameCategoryModal) return;
    const from = renameCategoryModal.from.trim();
    const to = renameCategoryModal.to.trim();
    if (!from || !to) return;
    setSaving(true);
    try {
      const now = Date.now();
      let updatedCount = 0;
      const nextPosts = posts.map((post) => {
        if ((post.category || '').trim() !== from) return post;
        updatedCount += 1;
        return { ...post, category: to, updatedAt: now };
      });
      const nextCustom = Array.from(
        new Set([...customCategories.filter((c) => c !== from), to])
      );
      const nextDeleted = deletedCategories.filter((c) => c !== from);

      setPosts(nextPosts);
      setCustomCategories(nextCustom);
      setDeletedCategories(nextDeleted);
      await saveAllBlogPostsLocal(nextPosts);
      savePendingCategoriesLocal({
        customCategories: nextCustom,
        deletedCategories: nextDeleted,
      });

      fetch('/api/categories/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'rename', from, to }),
      }).catch(() => {});

      if (articleCategoryFilter === from) setArticleCategoryFilter(to);
      setRenameCategoryModal(null);

      if (isAutoPushEnabled) {
        const pendingImages = await getAllPendingImages();
        const pushRes = await fetch('/api/github/sync/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'push',
            config: githubConfig,
            posts: nextPosts,
            images: pendingImages,
            extraFiles: buildCategoriesExtraFiles(nextCustom, nextDeleted),
            commitMessage: `Rename category "${from}" -> "${to}" (${updatedCount} articles) [Admin Panel]`,
          }),
        });
        const pushData = await pushRes.json().catch(() => ({}));
        if (pushData?.success && pushData?.commitSha) {
          await markGitHubSyncComplete(nextPosts);
          setPendingPushCount(0);
          setLastCommitSha(pushData.commitSha);
          setLastCommitUrl(pushData.commitUrl || null);
          showNotice(
            'success',
            `Updated ${updatedCount} article(s) from "${from}" to "${to}" and synced to GitHub.`
          );
          return;
        }
      }

      bumpPendingPushCount(1);
      showNotice(
        'success',
        `Updated ${updatedCount} article(s) from "${from}" to "${to}" locally.`
      );
    } catch (err) {
      showNotice('error', (err as Error).message || 'Could not rename category.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCategoryVisibility = async (category: string, currentlyHidden: boolean) => {
    setSaving(true);
    try {
      const nextHidden = !currentlyHidden;
      const nextDeleted = nextHidden
        ? Array.from(new Set([...deletedCategories, category]))
        : deletedCategories.filter((c) => c !== category);
      setDeletedCategories(nextDeleted);
      savePendingCategoriesLocal({
        customCategories,
        deletedCategories: nextDeleted,
      });

      fetch('/api/categories/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggleVisibility',
          category,
          hidden: nextHidden,
        }),
      }).catch(() => {});

      if (isAutoPushEnabled) {
        const pushRes = await fetch('/api/github/sync/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'push',
            config: githubConfig,
            extraFiles: buildCategoriesExtraFiles(customCategories, nextDeleted),
            commitMessage: `${nextHidden ? 'Hide' : 'Show'} category "${category}" in sitemap [Admin Panel]`,
          }),
        });
        const pushData = await pushRes.json().catch(() => ({}));
        if (pushData?.success && pushData?.commitSha) {
          setLastCommitSha(pushData.commitSha);
          setLastCommitUrl(pushData.commitUrl || null);
          showNotice(
            'success',
            `Category "${category}" is now ${nextHidden ? 'hidden from sitemap' : 'visible in sitemap'} (synced to GitHub).`
          );
          return;
        }
      }

      bumpPendingPushCount(1);
      showNotice(
        'success',
        `Category "${category}" is now ${nextHidden ? 'hidden from sitemap' : 'visible in sitemap'} (saved locally).`
      );
    } catch (err) {
      showNotice('error', (err as Error).message || 'Visibility update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteCategoryModal) return;
    setSaving(true);
    try {
      const category = deleteCategoryModal.category;
      const moveTo = deleteCategoryModal.moveTo || 'AI Guides';
      const now = Date.now();
      let reassignedCount = 0;
      const nextPosts = posts.map((post) => {
        if ((post.category || '').trim() !== category) return post;
        reassignedCount += 1;
        return { ...post, category: moveTo, updatedAt: now };
      });
      const nextCustom = customCategories.filter((c) => c !== category);
      const nextDeleted = deletedCategories.filter((c) => c !== category);

      setPosts(nextPosts);
      setCustomCategories(nextCustom);
      setDeletedCategories(nextDeleted);
      await saveAllBlogPostsLocal(nextPosts);
      savePendingCategoriesLocal({
        customCategories: nextCustom,
        deletedCategories: nextDeleted,
      });

      fetch('/api/categories/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete',
          category,
          moveTo,
        }),
      }).catch(() => {});

      if (articleCategoryFilter === category) {
        setArticleCategoryFilter('ALL');
      }
      setDeleteCategoryModal(null);

      if (isAutoPushEnabled) {
        const pendingImages = await getAllPendingImages();
        const pushRes = await fetch('/api/github/sync/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'push',
            config: githubConfig,
            posts: nextPosts,
            images: pendingImages,
            extraFiles: buildCategoriesExtraFiles(nextCustom, nextDeleted),
            commitMessage: `Delete category "${category}" -> "${moveTo}" [Admin Panel]`,
          }),
        });
        const pushData = await pushRes.json().catch(() => ({}));
        if (pushData?.success && pushData?.commitSha) {
          await markGitHubSyncComplete(nextPosts);
          setPendingPushCount(0);
          setLastCommitSha(pushData.commitSha);
          setLastCommitUrl(pushData.commitUrl || null);
          showNotice(
            'success',
            `Removed "${category}", moved ${reassignedCount} article(s) to "${moveTo}", and synced to GitHub.`
          );
          return;
        }
      }

      bumpPendingPushCount(1);
      showNotice(
        'success',
        `Removed "${category}" and moved ${reassignedCount} article(s) to "${moveTo}" locally.`
      );
    } catch (err) {
      showNotice('error', (err as Error).message || 'Failed to delete category.');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncToolsGitHub = async () => {
    if (!isGitHubReady) {
      setGithubModalOpen(true);
      showNotice('error', 'Please configure your GitHub Token and Repository first.');
      return;
    }
    setPushingToGitHub(true);
    try {
      const res = await fetch('/api/github/sync/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'push',
          config: githubConfig,
          extraFiles: [
            { path: 'public/tools.json', content: JSON.stringify(tools, null, 2) },
            { path: 'data/tools.json', content: JSON.stringify(tools, null, 2) },
          ],
          commitMessage: `Update AI Tools (${tools.length} tools) [Admin Panel]`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to push tools to GitHub');
      }
      setLastCommitSha(data.commitSha || null);
      setLastCommitUrl(data.commitUrl || null);
      showNotice('success', `Synced ${tools.length} AI Tools to GitHub (${data.commitSha?.slice(0, 7)})!`);
    } catch (err) {
      showNotice('error', (err as Error).message || 'Failed to sync tools to GitHub');
    } finally {
      setPushingToGitHub(false);
    }
  };

  if (editingArticle) {
    return (
      <div className="min-h-screen bg-slate-100">
        {notice && (
          <div
            role="status"
            className={`fixed bottom-4 right-4 z-50 max-w-md px-4 py-3 rounded-2xl border shadow-lg flex items-center justify-between gap-3 text-sm font-semibold ${
              notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <WordPressArticleEditor
          article={editingArticle}
          isNew={isNewArticle}
          categories={allCategoryNames}
          tools={tools}
          saving={saving}
          onChange={setEditingArticle}
          onSave={handleSaveArticleFromEditor}
          onCancel={() => setEditingArticle(null)}
          onCreateCategory={handleCreateCategoryInline}
          onNotice={showNotice}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-40 bg-white border-b border-slate-200 px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((v) => !v)}
            aria-label="Toggle Admin Sidebar"
            className="p-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer shrink-0"
          >
            {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-extrabold text-sm sm:text-base text-slate-950 truncate">
            AI Tool Hindi Admin
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setGithubModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 text-white text-[11px] font-bold rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Github className="w-3.5 h-3.5 text-orange-400" />
            <span>GitHub Settings</span>
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isGitHubReady ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </button>
          <Link
            href="/tools"
            rel="nofollow"
            className="text-xs font-bold text-orange-600 hover:text-orange-700 whitespace-nowrap hidden sm:inline"
          >
            Tools
          </Link>
        </div>
      </header>

      {/* Left Sidebar Navigation */}
      <aside
        className={`${
          mobileSidebarOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden'
        } lg:sticky lg:top-0 lg:flex lg:h-screen w-64 shrink-0 bg-white border-r border-slate-200 flex-col justify-between gap-4 p-4 overflow-y-auto`}
      >
        <div className="space-y-6">
          {/* Sidebar Header */}
          <div className="flex items-center justify-between px-2 pt-1">
            <div>
              <div className="font-extrabold text-lg text-slate-950 tracking-tight">
                AI Tool Hindi
              </div>
              <div className="text-xs font-semibold text-orange-600">Admin Workspace</div>
            </div>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Close Sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Sections */}
          <nav aria-label="Admin sections" className="space-y-1.5">
            <div className="px-2 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Content Manager
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveSection('articles');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                activeSection === 'articles'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-orange-50 hover:text-orange-700'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <FileText className="w-4 h-4" />
                <span>Articles</span>
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-lg tabular-nums ${
                  activeSection === 'articles'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {posts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSection('categories');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                activeSection === 'categories'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-orange-50 hover:text-orange-700'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Folder className="w-4 h-4" />
                <span>Categories</span>
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-lg tabular-nums ${
                  activeSection === 'categories'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {categoryRows.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSection('tools');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                activeSection === 'tools'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-orange-50 hover:text-orange-700'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Wrench className="w-4 h-4" />
                <span>AI Tools</span>
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-lg tabular-nums ${
                  activeSection === 'tools'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tools.length}
              </span>
            </button>
          </nav>

          {/* Quick Links */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <div className="px-2 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Live Site
            </div>
            <Link
              href="/"
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <Home className="w-4 h-4 text-orange-600" />
              <span>Homepage</span>
            </Link>
            <Link
              href="/tools"
              rel="nofollow"
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <Compass className="w-4 h-4 text-orange-600" />
              <span>Tools Directory</span>
            </Link>
          </div>

          {/* GitHub Sync Status Card */}
          <div className="pt-2 border-t border-slate-100">
            <div className="px-3.5 py-3 bg-slate-900 text-white rounded-2xl text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Github className="w-3.5 h-3.5 text-orange-400" />
                  <span>GitHub Sync</span>
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    isGitHubReady ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                  title={isGitHubReady ? 'Connected' : 'Setup needed'}
                />
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {githubConfig.owner && githubConfig.repo
                  ? `${githubConfig.owner}/${githubConfig.repo} (${githubConfig.branch || 'main'})`
                  : 'GitHub connect karein taaki updates automatically Cloudflare per deploy ho sakein.'}
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileSidebarOpen(false);
                    setGithubModalOpen(true);
                  }}
                  className="flex-1 px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[11px] font-bold text-center cursor-pointer transition-colors"
                >
                  Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileSidebarOpen(false);
                    handlePushAllToGitHub();
                  }}
                  disabled={pushingToGitHub}
                  className="px-2.5 py-1.5 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors disabled:opacity-50"
                  title="Push all posts and images to GitHub"
                >
                  {pushingToGitHub ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Push'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="px-3 py-3 bg-orange-50/70 border border-orange-100 rounded-2xl text-xs text-slate-700 space-y-1">
          <div className="font-extrabold text-orange-800">SEO Protection Active</div>
          <p className="leading-relaxed text-[11px]">
            All /tools pages are marked noindex, excluded from sitemap.xml, and blocked in robots.txt.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Notice Banner */}
        {notice && (
          <div
            role="status"
            className={`px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-sm font-semibold ${
              notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Always-Visible GitHub Sync & Settings Box */}
        <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 border border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Github className="w-4 h-4 text-orange-400 shrink-0" />
              <span className="font-extrabold text-sm tracking-tight">
                GitHub Sync &amp; Image Delivery
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  isGitHubReady
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isGitHubReady ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {isGitHubReady ? 'Connected' : 'Setup Needed'}
              </span>
              {pendingPushCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-orange-600 text-[11px] font-extrabold text-white">
                  {pendingPushCount} pending local change{pendingPushCount === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {isGitHubReady
                ? `Repo: ${githubConfig.owner}/${githubConfig.repo} (${githubConfig.branch || 'main'}) · Auto-push ${
                    githubConfig.autoPush !== false ? 'ON' : 'OFF'
                  }`
                : 'GitHub PAT Token aur Repo configure karein taaki posts.json aur /wp-content/uploads/ images automatically GitHub per push ho sakein.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setGithubModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>GitHub Settings</span>
            </button>
            <button
              type="button"
              onClick={handlePushAllToGitHub}
              disabled={pushingToGitHub}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {pushingToGitHub ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              <span>Push to GitHub</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 flex items-center justify-center gap-3 text-slate-600 font-bold">
            <Loader2 className="w-5 h-5 animate-spin text-orange-600" />
            <span>Loading Admin Workspace...</span>
          </div>
        ) : activeSection === 'articles' ? (
          /* ================= ARTICLES MANAGER ================= */
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                  Articles Manager
                </h1>
                <p className="text-sm text-slate-600 font-medium">
                  Blog articles add, edit, delete करें और हर article के recommended AI tools चुनें।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handlePushAllToGitHub}
                  disabled={pushingToGitHub}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                  title="Push posts.json and images to GitHub repo"
                >
                  {pushingToGitHub ? (
                    <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
                  ) : (
                    <Github className="w-4 h-4" />
                  )}
                  <span>Push to GitHub</span>
                  {pendingPushCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-orange-500 text-[10px] font-extrabold text-white">
                      {pendingPushCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setGithubModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  title="Configure GitHub Token, Repository, and Auto-Push"
                >
                  <Settings className="w-4 h-4 text-slate-600" />
                  <span>GitHub Settings</span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isGitHubReady ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => refreshAdminArticles(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-4 h-4 text-orange-600" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPostsJson}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Export posts.json</span>
                </button>
                <button
                  type="button"
                  onClick={openNewArticleModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Article</span>
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={articleSearch}
                  onChange={(e) => setArticleSearch(e.target.value)}
                  placeholder="Search articles by title, slug, category..."
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter articles by category"
                  value={articleCategoryFilter}
                  onChange={(e) => setArticleCategoryFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <option value="ALL">All Categories ({posts.length})</option>
                  {categoryRows.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.total})
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5">
                  {(['all', 'published', 'draft'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setArticleStatusFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer whitespace-nowrap ${
                        articleStatusFilter === status
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Articles Table */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-4">Article</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredPosts.map((post) => (
                      <tr key={post.id} className="hover:bg-orange-50/30 transition-colors">
                        <td className="py-3.5 px-4 max-w-md">
                          <div className="font-bold text-slate-950 line-clamp-1">{post.title}</div>
                          <div className="text-xs text-slate-500 font-mono truncate">
                            /{post.slug}/
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {post.category}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-bold whitespace-nowrap">
                          <span
                            className={
                              post.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                            }
                          >
                            {post.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/${post.slug}`}
                              target="_blank"
                              className="p-2 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition-colors"
                              title="Open Article"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditArticleModal(post)}
                              className="p-2 rounded-lg text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                              title="Edit Article"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingDelete({
                                  kind: 'article',
                                  id: post.id,
                                  slug: post.slug,
                                  name: post.title,
                                })
                              }
                              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete Article"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        ) : activeSection === 'categories' ? (
          /* ================= CATEGORIES MANAGER ================= */
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                  Categories Manager
                </h1>
                <p className="text-sm text-slate-600 font-medium">
                  यहाँ सभी blog categories देखें, नई category जोड़ें, rename/merge करें और sitemap visibility कंट्रोल करें।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => refreshAdminArticles(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-4 h-4 text-orange-600" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewCategoryModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>Add Category</span>
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  placeholder="Search categories by name or URL slug..."
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="text-xs font-bold text-slate-600">
                Showing {filteredCategories.length} categories across {posts.length} articles
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Archive URL</th>
                      <th className="py-3.5 px-4">Articles</th>
                      <th className="py-3.5 px-4">Sitemap</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredCategories.map((cat) => (
                      <tr key={cat.name} className="hover:bg-orange-50/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => {
                              setArticleCategoryFilter(cat.name);
                              setActiveSection('articles');
                            }}
                            className="inline-flex items-center gap-2 font-bold text-slate-950 hover:text-orange-600 cursor-pointer text-left"
                          >
                            <Folder className="w-4 h-4 text-orange-600 shrink-0" />
                            <span>{cat.name}</span>
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                          /{cat.slug}/
                        </td>
                        <td className="py-3.5 px-4 text-xs font-bold text-slate-800 whitespace-nowrap tabular-nums">
                          <span>{cat.total} total</span>
                          <span className="text-slate-400 font-medium">
                            {' '}
                            ({cat.published} pub{cat.draft > 0 ? `, ${cat.draft} draft` : ''})
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-bold whitespace-nowrap">
                          <span className={cat.hidden ? 'text-amber-700' : 'text-emerald-700'}>
                            {cat.hidden ? 'Hidden' : 'Visible'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setArticleCategoryFilter(cat.name);
                                setActiveSection('articles');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-700 text-xs font-bold transition-colors cursor-pointer"
                            >
                              View Articles
                            </button>
                            <Link
                              href={`/${cat.slug}`}
                              target="_blank"
                              className="p-2 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition-colors"
                              title="Open Category Archive"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                setRenameCategoryModal({ from: cat.name, to: cat.name })
                              }
                              className="p-2 rounded-lg text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                              title="Rename or Merge Category"
                            >
                              <ArrowRightLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleCategoryVisibility(cat.name, cat.hidden)}
                              className="p-2 rounded-lg text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                              title={cat.hidden ? 'Show in Sitemap' : 'Hide from Sitemap'}
                            >
                              {cat.hidden ? (
                                <EyeOff className="w-4 h-4 text-amber-600" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteCategoryModal({
                                  category: cat.name,
                                  moveTo:
                                    allCategoryNames.find((n) => n !== cat.name) || 'AI Guides',
                                  count: cat.total,
                                })
                              }
                              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete Category"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        ) : (
          /* ================= AI TOOLS MANAGER ================= */
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                  AI Tools Directory Manager
                </h1>
                <p className="text-sm text-slate-600 font-medium">
                  यहाँ से /tools/[slug] pages add, edit और delete करें — blog articles में relevant tool boxes अपने-आप अपडेट होंगे।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSyncToolsGitHub}
                  disabled={pushingToGitHub}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  title="Push tools.json to GitHub repository"
                >
                  {pushingToGitHub ? (
                    <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                  ) : (
                    <Github className="w-4 h-4 text-slate-800" />
                  )}
                  <span>Push tools to GitHub</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadToolsJsonFile(tools)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Export tools.json</span>
                </button>
                <button
                  type="button"
                  onClick={openNewToolModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add AI Tool</span>
                </button>
              </div>
            </div>

            {/* Tool Filters */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={toolSearch}
                  onChange={(e) => setToolSearch(e.target.value)}
                  placeholder="Search tools by name, slug, category..."
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                {['All', ...TOOL_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setToolCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      toolCategoryFilter === cat
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Tools Table */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-4">AI Tool</th>
                      <th className="py-3.5 px-4">Route URL</th>
                      <th className="py-3.5 px-4">Category · Pricing</th>
                      <th className="py-3.5 px-4">Rating</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredTools.map((tool) => (
                      <tr key={tool.id} className="hover:bg-orange-50/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <ToolLogo tool={tool} size="sm" />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-950 flex items-center gap-2">
                                <span>{tool.name}</span>
                                {tool.featured && (
                                  <span className="text-[10px] font-extrabold uppercase text-orange-600">
                                    Popular
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 line-clamp-1 max-w-xs">
                                {tool.tagline}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                          /tools/{tool.slug}/
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {tool.category} · <span className="text-orange-700">{tool.pricing}</span>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-bold text-slate-800 tabular-nums whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {tool.rating || '4.8'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/tools/${tool.slug}`}
                              target="_blank"
                              rel="nofollow"
                              className="p-2 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition-colors"
                              title="View Tool Page"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditToolModal(tool)}
                              className="p-2 rounded-lg text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                              title="Edit Tool"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingDelete({
                                  kind: 'tool',
                                  id: tool.id,
                                  slug: tool.slug,
                                  name: tool.name,
                                })
                              }
                              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete Tool"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ================= AI TOOL CREATE / EDIT MODAL ================= */}
      {editingTool && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-950">
                {isNewTool ? 'Add New AI Tool' : `Edit ${editingTool.name}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingTool(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTool} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tool Name *</label>
                  <input
                    type="text"
                    required
                    value={editingTool.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingTool((prev) =>
                        prev
                          ? {
                              ...prev,
                              name: val,
                              slug: isNewTool ? slugifyText(val) : prev.slug,
                              logoText: isNewTool ? val.slice(0, 2).toUpperCase() : prev.logoText,
                            }
                          : null
                      );
                    }}
                    placeholder="e.g., Grok"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    URL Slug (/tools/slug)
                  </label>
                  <input
                    type="text"
                    value={editingTool.slug}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, slug: slugifyText(e.target.value) } : null
                      )
                    }
                    placeholder="e.g., grok"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={editingTool.category}
                    onChange={(e) =>
                      setEditingTool((prev) => (prev ? { ...prev, category: e.target.value } : null))
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium bg-white"
                  >
                    {TOOL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pricing</label>
                  <select
                    value={editingTool.pricing}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, pricing: e.target.value as ToolPricing } : null
                      )
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium bg-white"
                  >
                    {TOOL_PRICINGS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Official Website URL *
                  </label>
                  <input
                    type="url"
                    required
                    value={editingTool.websiteUrl}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, websiteUrl: e.target.value } : null
                      )
                    }
                    placeholder="https://example.com"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Logo Image URL (Optional — auto-fetches official favicon if empty)
                  </label>
                  <input
                    type="text"
                    value={editingTool.logoUrl}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, logoUrl: e.target.value } : null
                      )
                    }
                    placeholder="/tool-logos/grok.png or https://..."
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Short Tagline (Hinglish)
                  </label>
                  <input
                    type="text"
                    value={editingTool.tagline}
                    onChange={(e) =>
                      setEditingTool((prev) => (prev ? { ...prev, tagline: e.target.value } : null))
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pricing Details
                  </label>
                  <input
                    type="text"
                    value={editingTool.pricingDetails}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, pricingDetails: e.target.value } : null
                      )
                    }
                    placeholder="Free tier · Pro $20/mo"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Logo Text</label>
                    <input
                      type="text"
                      maxLength={4}
                      value={editingTool.logoText}
                      onChange={(e) =>
                        setEditingTool((prev) =>
                          prev ? { ...prev, logoText: e.target.value.toUpperCase() } : null
                        )
                      }
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Color</label>
                    <input
                      type="color"
                      value={editingTool.accentColor}
                      onChange={(e) =>
                        setEditingTool((prev) =>
                          prev ? { ...prev, accentColor: e.target.value } : null
                        )
                      }
                      className="w-full h-[42px] p-1 border border-slate-200 rounded-xl cursor-pointer bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Rating</label>
                    <input
                      type="text"
                      value={editingTool.rating}
                      onChange={(e) =>
                        setEditingTool((prev) =>
                          prev ? { ...prev, rating: e.target.value } : null
                        )
                      }
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Hinglish Description
                </label>
                <textarea
                  rows={3}
                  value={editingTool.description}
                  onChange={(e) =>
                    setEditingTool((prev) =>
                      prev ? { ...prev, description: e.target.value } : null
                    )
                  }
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Key Features (1 per line)
                  </label>
                  <textarea
                    rows={3}
                    value={editingTool.featuresText}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, featuresText: e.target.value } : null
                      )
                    }
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Best Use Cases (1 per line)
                  </label>
                  <textarea
                    rows={3}
                    value={editingTool.useCasesText}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, useCasesText: e.target.value } : null
                      )
                    }
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pros (1 per line)
                  </label>
                  <textarea
                    rows={2}
                    value={editingTool.prosText}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, prosText: e.target.value } : null
                      )
                    }
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Cons (1 per line)
                  </label>
                  <textarea
                    rows={2}
                    value={editingTool.consText}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, consText: e.target.value } : null
                      )
                    }
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tags (comma separated, for article matching)
                  </label>
                  <input
                    type="text"
                    value={editingTool.tagsText}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, tagsText: e.target.value } : null
                      )
                    }
                    placeholder="photo, prompt, video, chat"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                  />
                </div>

                <label className="inline-flex items-center gap-2.5 text-sm font-bold text-slate-800 pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingTool.featured}
                    onChange={(e) =>
                      setEditingTool((prev) =>
                        prev ? { ...prev, featured: e.target.checked } : null
                      )
                    }
                    className="w-4 h-4 accent-orange-600 rounded"
                  />
                  <span>Mark as Popular / Featured Tool</span>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingTool(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Save AI Tool</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= ADD CATEGORY MODAL ================= */}
      {newCategoryModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreateCategory}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-950">Add New Category</h3>
              <button
                type="button"
                onClick={() => setNewCategoryModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Category Name *
              </label>
              <input
                type="text"
                required
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g., Video Tutorials"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setNewCategoryModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Create Category</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================= RENAME / MERGE CATEGORY MODAL ================= */}
      {renameCategoryModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleRenameCategory}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-950">Rename / Merge Category</h3>
              <button
                type="button"
                onClick={() => setRenameCategoryModal(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Current Category
              </label>
              <input
                type="text"
                readOnly
                value={renameCategoryModal.from}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                New or Target Category Name *
              </label>
              <input
                type="text"
                required
                list="existing-category-names"
                value={renameCategoryModal.to}
                onChange={(e) =>
                  setRenameCategoryModal((prev) =>
                    prev ? { ...prev, to: e.target.value } : null
                  )
                }
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
              />
              <datalist id="existing-category-names">
                {allCategoryNames.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRenameCategoryModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Update Articles</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================= DELETE CATEGORY MODAL ================= */}
      {deleteCategoryModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleConfirmDeleteCategory}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center gap-3 text-red-600">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-extrabold text-slate-950">Delete Category</h3>
            </div>
            <p className="text-sm text-slate-700 font-medium leading-relaxed">
              Category <strong className="text-slate-950">{deleteCategoryModal.category}</strong> में{' '}
              {deleteCategoryModal.count} article(s) हैं। इन्हें किस category में move करना है?
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Move Articles To
              </label>
              <select
                value={deleteCategoryModal.moveTo}
                onChange={(e) =>
                  setDeleteCategoryModal((prev) =>
                    prev ? { ...prev, moveTo: e.target.value } : null
                  )
                }
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium bg-white"
              >
                {allCategoryNames
                  .filter((n) => n !== deleteCategoryModal.category)
                  .map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                {!allCategoryNames.some((n) => n !== deleteCategoryModal.category) && (
                  <option value="AI Guides">AI Guides</option>
                )}
              </select>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteCategoryModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Category</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================= DELETE CONFIRMATION MODAL ================= */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-extrabold text-slate-950">Confirm Deletion</h3>
            </div>
            <p className="text-sm text-slate-700 font-medium leading-relaxed">
              क्या आप वाकई <strong className="text-slate-950">{pendingDelete.name}</strong> को हमेशा के लिए डिलीट करना चाहते हैं?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= GITHUB SETTINGS MODAL ================= */}
      {githubModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
                  <Github className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-950">GitHub Sync &amp; Deployment</h3>
                  <p className="text-xs text-slate-500 font-medium">Auto-push posts.json &amp; /wp-content/uploads/ to GitHub</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGithubModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-orange-50/80 border border-orange-100 rounded-2xl text-xs text-slate-700 space-y-1">
              <div className="font-extrabold text-orange-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-orange-600" />
                <span>Zero-Cloudinary Direct Delivery</span>
              </div>
              <p className="leading-relaxed text-[11px] text-slate-600">
                Sari uploaded images WordPress folder structure (<code className="font-mono text-orange-800">public/wp-content/uploads/YYYY/MM/</code>) me save hoti hain. GitHub me push hote hi Cloudflare CDN se 100% free deliver hongi bina kisi bandwidth limit ke.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveGithubConfig(githubConfig);
                showNotice('success', 'GitHub configuration saved in browser.');
                setGithubModalOpen(false);
              }}
              className="space-y-4 text-xs font-semibold"
            >
              <div>
                <label className="block text-slate-700 mb-1 font-bold">
                  GitHub Personal Access Token (PAT) {serverHasToken ? '(Optional — Server Env Configured)' : '*'}
                </label>
                <div className="relative">
                  <input
                    type={showTokenInput ? 'text' : 'password'}
                    value={githubConfig.token}
                    onChange={(e) =>
                      setGithubConfig((prev) => ({ ...prev, token: e.target.value.trim() }))
                    }
                    placeholder={
                      serverHasToken
                        ? 'Using server GITHUB_TOKEN (or paste PAT to override)'
                        : 'ghp_xxxxxxxxxxxxxxxxxxxx or github_pat_...'
                    }
                    className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    required={!serverHasToken}
                  />
                  <button
                    type="button"
                    onClick={() => setShowTokenInput((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showTokenInput ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 font-normal mt-1">
                  GitHub &rarr; Settings &rarr; Developer Settings &rarr; Personal Access Tokens (&apos;repo&apos; scope required).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Repository Owner / Username *</label>
                  <input
                    type="text"
                    value={githubConfig.owner}
                    onChange={(e) =>
                      setGithubConfig((prev) => ({ ...prev, owner: e.target.value.trim() }))
                    }
                    placeholder="e.g. iphone15cover"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Repository Name *</label>
                  <input
                    type="text"
                    value={githubConfig.repo}
                    onChange={(e) =>
                      setGithubConfig((prev) => ({ ...prev, repo: e.target.value.trim() }))
                    }
                    placeholder="e.g. aitoolhindi"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Target Branch</label>
                <input
                  type="text"
                  value={githubConfig.branch || 'main'}
                  onChange={(e) =>
                    setGithubConfig((prev) => ({ ...prev, branch: e.target.value.trim() }))
                  }
                  placeholder="main"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={githubConfig.autoPush !== false}
                    onChange={(e) =>
                      setGithubConfig((prev) => ({ ...prev, autoPush: e.target.checked }))
                    }
                    className="w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500 cursor-pointer"
                  />
                  <span className="text-xs text-slate-800 font-bold">
                    Automatically push to GitHub on article publish or update
                  </span>
                </label>
              </div>

              {lastCommitSha && (
                <div className="p-2.5 bg-slate-100 rounded-xl text-[11px] text-slate-600 flex items-center justify-between">
                  <span>Last commit: <code className="font-mono font-bold text-slate-900">{lastCommitSha.slice(0, 7)}</code></span>
                  {lastCommitUrl && (
                    <a
                      href={lastCommitUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-orange-600 font-bold hover:underline"
                    >
                      <span>View on GitHub</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleTestGitHub}
                  disabled={testingGitHub || (!githubConfig.token && !serverHasToken) || !githubConfig.owner || !githubConfig.repo}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {testingGitHub ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Key className="w-3.5 h-3.5" />}
                  <span>Test Connection</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGithubModalOpen(false)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold cursor-pointer shadow-xs"
                  >
                    Save Settings
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
