import React, { useState } from 'react';
import { Copy, Edit3, Eye, Globe, Home, Plus, Trash2, X } from 'lucide-react';
import { cmsApi } from '../../lib/api.ts';
import type { CmsPage, PageVisibility, UserRole } from '../../types/cms.ts';

interface PagesManagerViewProps {
  pages: CmsPage[];
  userRole: UserRole;
  onRefresh: () => Promise<void>;
  onOpenVisualEditor: (pageId: string) => void;
  onOpenPreview: (slug: string) => void;
}

export const PagesManagerView: React.FC<PagesManagerViewProps> = ({
  pages,
  userRole,
  onRefresh,
  onOpenVisualEditor,
  onOpenPreview,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newSeo, setNewSeo] = useState('');
  const [newVisibility, setNewVisibility] = useState<PageVisibility>('public');

  const [editingMeta, setEditingMeta] = useState<CmsPage | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const canManagePages = userRole === 'admin' || userRole === 'editor';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const slug = newSlug.trim() || newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await cmsApi.createPage({
        title: newTitle,
        slug,
        seoDescription: newSeo,
        visibility: newVisibility,
      });
      setShowCreate(false);
      setNewTitle('');
      setNewSlug('');
      setNewSeo('');
      setNotice('New page created in draft.');
      await onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to create page');
    }
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeta) return;
    setError('');
    try {
      await cmsApi.updatePageMeta(editingMeta.id, {
        title: editingMeta.title,
        slug: editingMeta.slug,
        seoDescription: editingMeta.seoDescription,
        visibility: editingMeta.visibility,
        isHomepage: editingMeta.isHomepage,
      });
      setEditingMeta(null);
      setNotice('Page settings updated.');
      await onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to update page');
    }
  };

  const handleDuplicate = async (id: string) => {
    setError('');
    try {
      await cmsApi.duplicatePage(id);
      setNotice('Page duplicated.');
      await onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to duplicate page');
    }
  };

  const handleSetHomepage = async (id: string) => {
    setError('');
    try {
      await cmsApi.updatePageMeta(id, { isHomepage: true, visibility: 'public' });
      setNotice('Homepage updated.');
      await onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to set homepage');
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await cmsApi.deletePage(id);
      setConfirmDeleteId(null);
      setNotice('Page deleted.');
      await onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to delete page');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Website Pages ({pages.length})</h2>
          <p className="text-xs text-slate-500">
            Create pages, manage URL slugs and visibility, set the homepage, or launch the Visual Editor.
          </p>
        </div>
        {canManagePages && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3a2057] hover:bg-[#4e2c74] text-white text-xs font-semibold rounded-md"
          >
            <Plus className="w-4 h-4" /> Create New Page
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Page Title & URL</th>
                <th className="py-3 px-4">Visibility</th>
                <th className="py-3 px-4">Publish Status</th>
                <th className="py-3 px-4">Last Updated</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pages.map((page) => (
                <tr key={page.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">{page.title}</span>
                      {page.isHomepage && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#56327a]">
                          <Home className="w-3.5 h-3.5" /> Homepage
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                      {page.isHomepage ? '/' : `/${page.slug}`} · {page.draftSections.length} sections
                    </p>
                  </td>
                  <td className="py-3.5 px-4 capitalize text-slate-700 font-medium">{page.visibility}</td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-800 capitalize">{page.status}</span>
                    {page.hasUnpublishedChanges && (
                      <span className="block text-[11px] text-amber-700 font-medium">Unpublished draft edits</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 tabular-nums">
                    {new Date(page.updatedAt).toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onOpenVisualEditor(page.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#3a2057] hover:bg-[#4e2c74] text-white rounded font-semibold"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Visual Editor
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPreview(page.slug)}
                        className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 text-slate-700"
                        title="Preview Draft"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {canManagePages && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditingMeta(page)}
                            className="px-2.5 py-1.5 border border-slate-200 rounded hover:bg-slate-100 text-slate-700 font-medium"
                          >
                            Settings
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(page.id)}
                            className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 text-slate-700"
                            title="Duplicate Page"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          {!page.isHomepage && (
                            <button
                              type="button"
                              onClick={() => handleSetHomepage(page.id)}
                              className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 text-slate-700"
                              title="Set as Homepage"
                            >
                              <Globe className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {!page.isHomepage &&
                            (confirmDeleteId === page.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDelete(page.id)}
                                  className="px-2 py-1 bg-red-600 text-white rounded font-semibold"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-1.5 py-1 text-slate-600"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(page.id)}
                                className="p-1.5 border border-red-200 text-red-600 rounded hover:bg-red-50"
                                title="Delete Page"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ))}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Page Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Create New Page</h3>
              <button type="button" onClick={() => setShowCreate(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Page Title</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  if (!newSlug) {
                    setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
                  }
                }}
                placeholder="e.g., Admissions"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">URL Slug</label>
              <input
                type="text"
                required
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="admissions"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Visibility</label>
              <select
                value={newVisibility}
                onChange={(e) => setNewVisibility(e.target.value as PageVisibility)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="public">Public</option>
                <option value="hidden">Hidden (Direct link only)</option>
                <option value="draft">Draft (Staff only)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SEO Description</label>
              <textarea
                rows={2}
                value={newSeo}
                onChange={(e) => setNewSeo(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#3a2057] text-white rounded-md"
              >
                Create Page
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Page Meta Modal */}
      {editingMeta && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveMeta} className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Page Settings · {editingMeta.title}</h3>
              <button type="button" onClick={() => setEditingMeta(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Page Title</label>
              <input
                type="text"
                required
                value={editingMeta.title}
                onChange={(e) => setEditingMeta({ ...editingMeta, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">URL Slug</label>
              <input
                type="text"
                required
                value={editingMeta.slug}
                onChange={(e) => setEditingMeta({ ...editingMeta, slug: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Visibility</label>
              <select
                value={editingMeta.visibility}
                onChange={(e) => setEditingMeta({ ...editingMeta, visibility: e.target.value as PageVisibility })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="public">Public</option>
                <option value="hidden">Hidden</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SEO Description</label>
              <textarea
                rows={2}
                value={editingMeta.seoDescription}
                onChange={(e) => setEditingMeta({ ...editingMeta, seoDescription: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={editingMeta.isHomepage}
                onChange={(e) => setEditingMeta({ ...editingMeta, isHomepage: e.target.checked })}
              />
              Set as School Homepage
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMeta(null)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#3a2057] text-white rounded-md"
              >
                Save Settings
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
