import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Eye, Rocket, RotateCcw, ShieldAlert } from 'lucide-react';
import { cmsApi } from '../../lib/api.ts';
import type { UserRole } from '../../types/cms.ts';

interface PublishCenterViewProps {
  userRole: UserRole;
  onRefreshAll: () => Promise<void>;
  onOpenPreview: (slug: string) => void;
}

export const PublishCenterView: React.FC<PublishCenterViewProps> = ({
  userRole,
  onRefreshAll,
  onOpenPreview,
}) => {
  const [statusData, setStatusData] = useState<{
    settingsPending: boolean;
    settingsPublishedAt: string | null;
    menusPending: boolean;
    menusPublishedAt: string | null;
    pages: Array<{
      id: string;
      title: string;
      slug: string;
      status: string;
      visibility: string;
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
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const canPublish = userRole === 'admin' || userRole === 'editor';

  const load = async () => {
    setLoading(true);
    try {
      const res = await cmsApi.getPublishStatus();
      setStatusData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load publish status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublishAll = async () => {
    setPublishing(true);
    setError('');
    setMessage('');
    try {
      const res = await cmsApi.publishChanges({
        publishSettings: true,
        publishMenus: true,
        note: note.trim() || 'Published from Publish Center',
      });
      setNote('');
      setMessage(
        res.publishedTargets.length > 0
          ? `Published live: ${res.publishedTargets.join(', ')}`
          : 'Live site is already up to date with all drafts.'
      );
      await load();
      await onRefreshAll();
    } catch (err: any) {
      setError(err.message || 'Publish failed');
    } finally {
      setPublishing(false);
    }
  };

  const handleRevert = async (pageId: string, revisionId: string, publishImmediately: boolean) => {
    setError('');
    setMessage('');
    try {
      await cmsApi.revertPage(pageId, revisionId, publishImmediately);
      setMessage(publishImmediately ? 'Reverted and published live.' : 'Restored revision into page draft.');
      await load();
      await onRefreshAll();
    } catch (err: any) {
      setError(err.message || 'Revert failed');
    }
  };

  if (loading || !statusData) {
    return <div className="p-8 text-center text-xs text-slate-500">Loading publish center...</div>;
  }

  const pendingPagesCount = statusData.pages.filter((p) => p.hasUnpublishedChanges || p.status === 'draft').length;
  const totalPending = pendingPagesCount + (statusData.settingsPending ? 1 : 0) + (statusData.menusPending ? 1 : 0);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Publish Center & Revision Control</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Review unpublished draft changes, preview before going live, publish updates, or revert to previous versions.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onOpenPreview(statusData.pages[0]?.slug || 'home')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 rounded-md text-xs font-semibold hover:bg-slate-50"
          >
            <Eye className="w-4 h-4" /> Preview Draft Site
          </button>

          {canPublish ? (
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublishAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3a2057] hover:bg-[#4e2c74] text-white rounded-md text-xs font-semibold disabled:opacity-60"
            >
              <Rocket className="w-4 h-4 text-[#e8bd70]" />
              {publishing ? 'Publishing...' : `Publish All Changes (${totalPending})`}
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
              <ShieldAlert className="w-4 h-4" /> Contributors cannot publish live
            </div>
          )}
        </div>
      </div>

      {canPublish && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional release note for revision history (e.g., Updated admissions banner & gallery photos)"
            className="flex-1 min-w-[240px] px-3 py-2 text-xs border border-slate-200 rounded-md"
          />
        </div>
      )}

      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">{error}</div>}
      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800">{message}</div>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Pending & Live Status Table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Site Publishing Status</h3>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="p-3.5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-900">Website Settings</p>
                <p className="text-[11px] text-slate-500">
                  Last published:{' '}
                  {statusData.settingsPublishedAt ? new Date(statusData.settingsPublishedAt).toLocaleString() : 'Never'}
                </p>
              </div>
              {statusData.settingsPending ? (
                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                  <Clock className="w-3.5 h-3.5" /> Draft pending
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Synced
                </span>
              )}
            </div>

            <div className="p-3.5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-900">Navigation Menus</p>
                <p className="text-[11px] text-slate-500">
                  Last published:{' '}
                  {statusData.menusPublishedAt ? new Date(statusData.menusPublishedAt).toLocaleString() : 'Never'}
                </p>
              </div>
              {statusData.menusPending ? (
                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                  <Clock className="w-3.5 h-3.5" /> Draft pending
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Synced
                </span>
              )}
            </div>

            {statusData.pages.map((p) => (
              <div key={p.id} className="p-3.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900">
                    Page: {p.title} <span className="font-mono text-[11px] text-slate-500">(/{p.slug})</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {p.publishedAt ? `Published ${new Date(p.publishedAt).toLocaleString()}` : 'Not published yet'}
                  </p>
                </div>
                {p.hasUnpublishedChanges || p.status === 'draft' ? (
                  <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                    <Clock className="w-3.5 h-3.5" /> Unpublished changes
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Live
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Revision History & Revert */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Recent Revisions & Rollback</h3>
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto text-xs">
            {statusData.recentRevisions.map((rev) => (
              <div key={rev.id} className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {rev.pageTitle} · <span className="uppercase text-[10px] text-[#56327a]">{rev.revisionType}</span>
                  </p>
                  <p className="text-slate-600 text-[11px]">{rev.note}</p>
                  <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                    {new Date(rev.createdAt).toLocaleString()} · {rev.createdByName}
                  </p>
                </div>
                {canPublish && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRevert(rev.pageId, rev.id, false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded hover:bg-slate-50 font-medium"
                      title="Load into draft"
                    >
                      <RotateCcw className="w-3 h-3" /> To Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRevert(rev.pageId, rev.id, true)}
                      className="px-2.5 py-1.5 bg-slate-900 text-white rounded hover:bg-slate-800 font-medium"
                      title="Restore & publish immediately"
                    >
                      Restore Live
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
