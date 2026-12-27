import type {
  AnnouncementItem,
  AuditLogEntry,
  CmsPage,
  CmsSection,
  MediaAsset,
  MenusState,
  NewsEventItem,
  PageRevision,
  PageVisibility,
  PublicSitePayload,
  SiteSettings,
  UserRecord,
  UserRole,
} from '../types/cms.ts';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'SpringoutCMS');
  if (memoryToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (options.body && typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const cmsApi = {
  // Public
  getPublicSite: () => apiFetch<PublicSitePayload>('/api/public/site'),

  // Auth
  getAuthStatus: () => apiFetch<{ needsSetup: boolean; envAdminConfigured: boolean }>('/api/auth/status'),
  setupAdmin: (payload: { name: string; username: string; password: string }) =>
    apiFetch<{ user: UserRecord; token: string }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { username: string; password: string }) =>
    apiFetch<{ user: UserRecord; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () => apiFetch<{ user: UserRecord }>('/api/auth/me'),

  // Overview & Preview
  getOverview: () =>
    apiFetch<{
      stats: {
        totalPages: number;
        publishedPages: number;
        unpublishedPages: number;
        settingsPending: boolean;
        menusPending: boolean;
        mediaCount: number;
        announcementsCount: number;
        newsEventsCount: number;
        activeUsersCount: number;
      };
      recentLogs: AuditLogEntry[];
    }>('/api/cms/overview'),
  getPreviewSite: () => apiFetch<PublicSitePayload>('/api/cms/preview/site'),

  // Pages
  getPages: () => apiFetch<{ pages: CmsPage[] }>('/api/cms/pages'),
  createPage: (payload: { title: string; slug: string; seoDescription?: string; visibility?: PageVisibility }) =>
    apiFetch<{ page: CmsPage }>('/api/cms/pages', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  duplicatePage: (id: string) =>
    apiFetch<{ page: CmsPage }>(`/api/cms/pages/${id}/duplicate`, {
      method: 'POST',
    }),
  updatePageMeta: (
    id: string,
    payload: Partial<{
      title: string;
      slug: string;
      seoDescription: string;
      visibility: PageVisibility;
      isHomepage: boolean;
    }>
  ) =>
    apiFetch<{ page: CmsPage }>(`/api/cms/pages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  savePageDraft: (id: string, sections: CmsSection[], createRevision = false, note = '') =>
    apiFetch<{ page: CmsPage }>(`/api/cms/pages/${id}/draft`, {
      method: 'PUT',
      body: JSON.stringify({ sections, createRevision, note }),
    }),
  deletePage: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/cms/pages/${id}`, {
      method: 'DELETE',
    }),
  getPageRevisions: (id: string) => apiFetch<{ revisions: PageRevision[] }>(`/api/cms/pages/${id}/revisions`),
  revertPage: (id: string, revisionId: string, publishImmediately = false) =>
    apiFetch<{ page: CmsPage }>(`/api/cms/pages/${id}/revert`, {
      method: 'POST',
      body: JSON.stringify({ revisionId, publishImmediately }),
    }),

  // Settings & Menus
  getSettings: () =>
    apiFetch<{
      draft: SiteSettings;
      published: SiteSettings;
      hasUnpublishedChanges: boolean;
      updatedAt: string;
      publishedAt: string | null;
    }>('/api/cms/settings'),
  saveSettingsDraft: (settings: Partial<SiteSettings>) =>
    apiFetch<{
      draft: SiteSettings;
      published: SiteSettings;
      hasUnpublishedChanges: boolean;
    }>('/api/cms/settings/draft', {
      method: 'PUT',
      body: JSON.stringify({ settings }),
    }),
  getMenus: () =>
    apiFetch<{
      draft: MenusState;
      published: MenusState;
      hasUnpublishedChanges: boolean;
    }>('/api/cms/menus'),
  saveMenusDraft: (menus: MenusState) =>
    apiFetch<{
      draft: MenusState;
      published: MenusState;
      hasUnpublishedChanges: boolean;
    }>('/api/cms/menus/draft', {
      method: 'PUT',
      body: JSON.stringify({ menus }),
    }),

  // Publish
  getPublishStatus: () =>
    apiFetch<{
      settingsPending: boolean;
      settingsPublishedAt: string | null;
      menusPending: boolean;
      menusPublishedAt: string | null;
      pages: Array<{
        id: string;
        title: string;
        slug: string;
        status: string;
        visibility: PageVisibility;
        hasUnpublishedChanges: boolean;
        updatedAt: string;
        publishedAt: string | null;
      }>;
      recentRevisions: Array<{
        id: string;
        pageId: string;
        pageTitle: string;
        revisionType: string;
        note: string;
        createdByName: string;
        createdAt: string;
      }>;
    }>('/api/cms/publish/status'),
  publishChanges: (payload: {
    pageIds?: string[];
    publishSettings?: boolean;
    publishMenus?: boolean;
    note?: string;
  }) =>
    apiFetch<{ ok: boolean; publishedAt: string; publishedTargets: string[] }>('/api/cms/publish', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Media
  getMedia: (q = '', type = 'all') =>
    apiFetch<{ media: MediaAsset[] }>(
      `/api/cms/media?q=${encodeURIComponent(q)}&type=${encodeURIComponent(type)}`
    ),
  uploadMedia: async (file: File, altText = ''): Promise<{ asset: MediaAsset }> => {
    const headers = new Headers({
      'X-Requested-With': 'SpringoutCMS',
      'X-File-Name': encodeURIComponent(file.name),
      'X-File-Type': file.type || 'application/octet-stream',
      'X-Alt-Text': encodeURIComponent(altText),
      'Content-Type': file.type || 'application/octet-stream',
    });
    if (memoryToken) {
      headers.set('Authorization', `Bearer ${memoryToken}`);
    }
    const res = await fetch('/api/cms/media', {
      method: 'POST',
      headers,
      body: file,
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Upload failed');
    }
    return res.json();
  },
  replaceMedia: async (id: string, file: File): Promise<{ asset: MediaAsset }> => {
    const headers = new Headers({
      'X-Requested-With': 'SpringoutCMS',
      'X-File-Name': encodeURIComponent(file.name),
      'X-File-Type': file.type || 'application/octet-stream',
      'Content-Type': file.type || 'application/octet-stream',
    });
    if (memoryToken) {
      headers.set('Authorization', `Bearer ${memoryToken}`);
    }
    const res = await fetch(`/api/cms/media/${id}/replace`, {
      method: 'PUT',
      headers,
      body: file,
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Replace failed');
    }
    return res.json();
  },
  updateMediaMeta: (id: string, payload: { altText?: string; originalName?: string }) =>
    apiFetch<{ asset: MediaAsset }>(`/api/cms/media/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteMedia: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/cms/media/${id}`, {
      method: 'DELETE',
    }),

  // Announcements
  getAnnouncements: () => apiFetch<{ announcements: AnnouncementItem[] }>('/api/cms/announcements'),
  createAnnouncement: (payload: {
    title: string;
    body: string;
    category: string;
    pinned: boolean;
    status: 'published' | 'draft';
  }) =>
    apiFetch<{ announcement: AnnouncementItem }>('/api/cms/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAnnouncement: (id: string, payload: Partial<AnnouncementItem>) =>
    apiFetch<{ announcement: AnnouncementItem }>(`/api/cms/announcements/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteAnnouncement: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/cms/announcements/${id}`, {
      method: 'DELETE',
    }),

  // News & Events
  getNewsEvents: () => apiFetch<{ newsEvents: NewsEventItem[] }>('/api/cms/news-events'),
  createNewsEvent: (payload: {
    title: string;
    summary: string;
    body: string;
    category: 'news' | 'event';
    eventDate: string;
    location: string;
    imageUrl: string;
    status: 'published' | 'draft';
  }) =>
    apiFetch<{ item: NewsEventItem }>('/api/cms/news-events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateNewsEvent: (id: string, payload: Partial<NewsEventItem>) =>
    apiFetch<{ item: NewsEventItem }>(`/api/cms/news-events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteNewsEvent: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/cms/news-events/${id}`, {
      method: 'DELETE',
    }),

  // Users
  getUsers: () => apiFetch<{ users: UserRecord[] }>('/api/cms/users'),
  createUser: (payload: { name: string; username: string; password: string; role: UserRole }) =>
    apiFetch<{ user: UserRecord }>('/api/cms/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (
    id: string,
    payload: Partial<{ name: string; role: UserRole; active: boolean; password: string }>
  ) =>
    apiFetch<{ user: UserRecord }>(`/api/cms/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteUser: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/cms/users/${id}`, {
      method: 'DELETE',
    }),
};
