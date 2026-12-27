import React, { useEffect, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu as MenuIcon,
  Navigation,
  Paintbrush,
  Rocket,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { cmsApi, setAuthToken } from '../../lib/api.ts';
import type {
  AnnouncementItem,
  AuditLogEntry,
  CmsPage,
  MenusState,
  NewsEventItem,
  SiteSettings,
  UserRecord,
} from '../../types/cms.ts';
import { MediaLibraryView } from './MediaLibraryView.tsx';
import { PagesManagerView } from './PagesManagerView.tsx';
import { VisualEditor } from './VisualEditor.tsx';
import { MenusManagerView, WebsiteSettingsView } from './MenusSettingsViews.tsx';
import { AnnouncementsManagerView, NewsEventsManagerView, UsersManagerView } from './ContentModulesViews.tsx';
import { PublishCenterView } from './PublishCenterView.tsx';

export type AdminSectionId =
  | 'overview'
  | 'pages'
  | 'visual-editor'
  | 'media'
  | 'sections'
  | 'menus'
  | 'announcements'
  | 'news-events'
  | 'settings'
  | 'users'
  | 'preview'
  | 'publish';

interface AdminDashboardProps {
  user: UserRecord;
  onLogout: () => void;
  onOpenPublicSite: () => void;
  onOpenPreview: (slug: string) => void;
  onLivePublished: () => Promise<void>;
}

const NAV_ITEMS: Array<{ id: AdminSectionId; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'pages', label: 'Pages', Icon: FileText },
  { id: 'visual-editor', label: 'Visual Website Editor', Icon: Paintbrush },
  { id: 'media', label: 'Media Library', Icon: ImageIcon },
  { id: 'sections', label: 'Website Sections', Icon: Layers },
  { id: 'menus', label: 'Menus & Navigation', Icon: Navigation },
  { id: 'announcements', label: 'Announcements', Icon: Megaphone },
  { id: 'news-events', label: 'News & Events', Icon: Calendar },
  { id: 'settings', label: 'Website Settings', Icon: Settings },
  { id: 'users', label: 'User Management', Icon: Users },
  { id: 'preview', label: 'Preview', Icon: Eye },
  { id: 'publish', label: 'Publish', Icon: Rocket },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onLogout,
  onOpenPublicSite,
  onOpenPreview,
  onLivePublished,
}) => {
  const [activeTab, setActiveTab] = useState<AdminSectionId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [pages, setPages] = useState<CmsPage[]>([]);
  const [selectedEditorPageId, setSelectedEditorPageId] = useState<string>('');
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [menus, setMenus] = useState<MenusState | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [newsEvents, setNewsEvents] = useState<NewsEventItem[]>([]);
  const [overviewStats, setOverviewStats] = useState<any>(null);
  const [recentLogs, setRecentLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAllCmsData = async () => {
    try {
      const [ov, pg, st, mn, ann, nw] = await Promise.all([
        cmsApi.getOverview(),
        cmsApi.getPages(),
        cmsApi.getSettings(),
        cmsApi.getMenus(),
        cmsApi.getAnnouncements(),
        cmsApi.getNewsEvents(),
      ]);
      setOverviewStats(ov.stats);
      setRecentLogs(ov.recentLogs);
      setPages(pg.pages);
      if (!selectedEditorPageId && pg.pages[0]) {
        setSelectedEditorPageId(pg.pages[0].id);
      }
      setSettings(st.draft);
      setMenus(mn.draft);
      setAnnouncements(ann.announcements);
      setNewsEvents(nw.newsEvents);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllCmsData();
  }, []);

  const handleNavClick = (id: AdminSectionId) => {
    setSidebarOpen(false);
    if (id === 'preview') {
      const targetPage = pages.find((p) => p.id === selectedEditorPageId) || pages[0];
      onOpenPreview(targetPage?.slug || 'home');
      return;
    }
    setActiveTab(id);
  };

  const handleSignOut = async () => {
    try {
      await cmsApi.logout();
    } finally {
      setAuthToken(null);
      onLogout();
    }
  };

  const pendingTotal =
    (overviewStats?.unpublishedPages || 0) +
    (overviewStats?.settingsPending ? 1 : 0) +
    (overviewStats?.menusPending ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col lg:flex-row">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Left Sidebar (260px) */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#21152f] text-white flex flex-col shrink-0 transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/images/school-badge.png"
              alt="Springout"
              className="w-9 h-9 object-contain bg-white rounded p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold tracking-wider truncate">SPRINGOUT CMS</p>
              <p className="text-[10px] text-[#e8bd70] uppercase tracking-widest">Editor’s Portal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-300 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5" aria-label="CMS Navigation">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            if (id === 'users' && user.role !== 'admin') return null;
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-md text-xs font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#e8bd70] text-[#21152f] font-bold'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </span>
                {id === 'publish' && pendingTotal > 0 && (
                  <span className="text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded bg-amber-500 text-slate-950">
                    {pendingTotal}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-white/10 space-y-2.5">
          <div className="px-2">
            <p className="text-xs font-semibold truncate">{user.name}</p>
            <p className="text-[11px] text-slate-300 capitalize">Role: {user.role}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-white/10 hover:bg-white/15 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-md hover:bg-slate-100 text-slate-700"
              aria-label="Open navigation menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="text-xs text-slate-500 truncate">
              <span>Editor’s Portal</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-slate-900">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Overview'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenPublicSite}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-md text-xs font-semibold text-slate-700 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" /> View Live Site
            </button>
            {activeTab !== 'visual-editor' && (
              <button
                type="button"
                onClick={() => setActiveTab('visual-editor')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#3a2057] hover:bg-[#4e2c74] text-white rounded-md text-xs font-semibold whitespace-nowrap"
              >
                <Paintbrush className="w-3.5 h-3.5" /> Open Visual Editor
              </button>
            )}
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {loading ? (
            <div className="py-20 text-center text-sm text-slate-500">Loading Springout CMS workspace...</div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="text-lg font-semibold text-slate-900">
                        Welcome back, {user.name}
                      </h1>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Manage Springout Private Schools pages, media, announcements, news, and live updates.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('visual-editor')}
                        className="px-4 py-2 bg-[#3a2057] text-white text-xs font-semibold rounded-md hover:bg-[#4e2c74]"
                      >
                        Edit Homepage Visually
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('media')}
                        className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-md hover:bg-slate-50"
                      >
                        Upload Photos & Videos
                      </button>
                      {pendingTotal > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('publish')}
                          className="px-4 py-2 bg-[#e8bd70] text-[#21152f] text-xs font-bold rounded-md hover:bg-[#dfb05c]"
                        >
                          Review & Publish ({pendingTotal})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Total Pages', value: overviewStats?.totalPages ?? 0, sub: `${overviewStats?.publishedPages ?? 0} published` },
                      { label: 'Pending Draft Changes', value: pendingTotal, sub: pendingTotal > 0 ? 'Ready to publish' : 'All synced' },
                      { label: 'Media Library Files', value: overviewStats?.mediaCount ?? 0, sub: 'Images, videos & docs' },
                      { label: 'Announcements & News', value: (overviewStats?.announcementsCount ?? 0) + (overviewStats?.newsEventsCount ?? 0), sub: `${overviewStats?.activeUsersCount ?? 1} active staff` },
                    ].map((stat) => (
                      <div key={stat.label} className="bg-white border border-slate-200 rounded-lg p-4">
                        <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                        <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{stat.value}</p>
                        <p className="text-[11px] text-slate-400 mt-1">{stat.sub}</p>
                      </div>
                    ))}
                  </div>

                  {/* Recent Activity */}
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Recent Editorial Activity
                      </h2>
                    </div>
                    <div className="divide-y divide-slate-100 text-xs">
                      {recentLogs.length === 0 ? (
                        <div className="p-6 text-center text-slate-500">No activity recorded yet.</div>
                      ) : (
                        recentLogs.map((log) => (
                          <div key={log.id} className="px-4 py-3 flex items-center justify-between gap-4">
                            <div>
                              <span className="font-semibold text-slate-900">{log.actorName}</span>{' '}
                              <span className="text-slate-600">{log.action}</span>{' '}
                              <span className="font-medium text-[#56327a]">· {log.target}</span>
                            </div>
                            <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'pages' && (
                <PagesManagerView
                  pages={pages}
                  userRole={user.role}
                  onRefresh={loadAllCmsData}
                  onOpenVisualEditor={(pageId) => {
                    setSelectedEditorPageId(pageId);
                    setActiveTab('visual-editor');
                  }}
                  onOpenPreview={onOpenPreview}
                />
              )}

              {activeTab === 'visual-editor' && settings && menus && (
                <VisualEditor
                  pages={pages}
                  selectedPageId={selectedEditorPageId || pages[0]?.id || ''}
                  onSelectPageId={setSelectedEditorPageId}
                  settings={settings}
                  menus={menus}
                  announcements={announcements}
                  newsEvents={newsEvents}
                  userRole={user.role}
                  onPageUpdated={(updatedPage) => {
                    setPages((prev) => prev.map((p) => (p.id === updatedPage.id ? updatedPage : p)));
                  }}
                  onOpenPreview={onOpenPreview}
                  onPublished={async () => {
                    await loadAllCmsData();
                    await onLivePublished();
                  }}
                />
              )}

              {activeTab === 'media' && <MediaLibraryView userRole={user.role} />}

              {activeTab === 'sections' && (
                <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">Website Sections Overview</h2>
                      <p className="text-xs text-slate-500">
                        Inspect all sections across your pages and jump straight into editing them visually.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('visual-editor')}
                      className="px-4 py-2 bg-[#3a2057] text-white text-xs font-semibold rounded-md"
                    >
                      Reorder & Edit in Visual Editor
                    </button>
                  </div>
                  <div className="space-y-4">
                    {pages.map((p) => (
                      <div key={p.id} className="border border-slate-200 rounded-md overflow-hidden">
                        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">
                            {p.title} ({p.isHomepage ? '/' : `/${p.slug}`})
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEditorPageId(p.id);
                              setActiveTab('visual-editor');
                            }}
                            className="text-xs font-semibold text-[#56327a] hover:underline"
                          >
                            Edit Page Sections →
                          </button>
                        </div>
                        <div className="divide-y divide-slate-100 text-xs">
                          {p.draftSections.map((s, idx) => (
                            <div key={s.id} className="px-4 py-2.5 flex items-center justify-between">
                              <div>
                                <span className="font-mono text-slate-400 mr-2">0{idx + 1}.</span>
                                <span className="font-semibold text-slate-800">{s.name}</span>
                                <span className="ml-2 text-slate-400">({s.type})</span>
                              </div>
                              <span className={s.visible ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                                {s.visible ? 'Visible' : 'Hidden'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'menus' && menus && (
                <MenusManagerView
                  menus={menus}
                  pages={pages}
                  userRole={user.role}
                  onUpdated={loadAllCmsData}
                />
              )}

              {activeTab === 'announcements' && <AnnouncementsManagerView userRole={user.role} />}

              {activeTab === 'news-events' && <NewsEventsManagerView userRole={user.role} />}

              {activeTab === 'settings' && settings && (
                <WebsiteSettingsView
                  settings={settings}
                  userRole={user.role}
                  onUpdated={loadAllCmsData}
                />
              )}

              {activeTab === 'users' && <UsersManagerView currentUser={user} />}

              {activeTab === 'publish' && (
                <PublishCenterView
                  userRole={user.role}
                  onRefreshAll={async () => {
                    await loadAllCmsData();
                    await onLivePublished();
                  }}
                  onOpenPreview={onOpenPreview}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
