import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, X } from 'lucide-react';
import { cmsApi } from '../../lib/api.ts';
import { MediaPickerModal } from './MediaLibraryView.tsx';
import type { CmsPage, MenuItem, MenusState, SiteSettings, UserRole } from '../../types/cms.ts';

interface MenusManagerViewProps {
  menus: MenusState;
  pages: CmsPage[];
  userRole: UserRole;
  onUpdated: () => Promise<void>;
}

export const MenusManagerView: React.FC<MenusManagerViewProps> = ({ menus, pages, userRole, onUpdated }) => {
  const [draft, setDraft] = useState<MenusState>(menus);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const canEdit = userRole === 'admin' || userRole === 'editor';

  const updateList = (zone: 'header' | 'footer', next: MenuItem[]) => {
    setDraft((prev) => ({ ...prev, [zone]: next }));
  };

  const moveItem = (zone: 'header' | 'footer', idx: number, dir: -1 | 1) => {
    const list = [...draft[zone]];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(target, 0, item);
    updateList(zone, list);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await cmsApi.saveMenusDraft(draft);
      await onUpdated();
      setMessage('Navigation menus saved to draft. Publish changes when ready to go live.');
    } catch (err: any) {
      setError(err.message || 'Failed to save menus');
    } finally {
      setSaving(false);
    }
  };

  const renderZone = (zone: 'header' | 'footer', title: string) => (
    <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">Add, edit, or reorder navigation links.</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() =>
              updateList(zone, [
                ...draft[zone],
                { id: `menu-${Date.now()}`, label: 'New Link', href: '#about', isCta: false },
              ])
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#3a2057] text-white rounded-md"
          >
            <Plus className="w-3.5 h-3.5" /> Add Link
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {draft[zone].map((item, idx) => (
          <div
            key={item.id}
            className="p-3 bg-slate-50 border border-slate-200 rounded-md grid sm:grid-cols-12 gap-2.5 items-center"
          >
            <div className="sm:col-span-4">
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Label</label>
              <input
                type="text"
                value={item.label}
                disabled={!canEdit}
                onChange={(e) => {
                  const next = [...draft[zone]];
                  next[idx] = { ...item, label: e.target.value };
                  updateList(zone, next);
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded bg-white"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Destination</label>
              <input
                type="text"
                value={item.href}
                disabled={!canEdit}
                onChange={(e) => {
                  const next = [...draft[zone]];
                  next[idx] = { ...item, href: e.target.value };
                  updateList(zone, next);
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Quick Pick</label>
              <select
                value=""
                disabled={!canEdit}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const next = [...draft[zone]];
                  next[idx] = { ...item, href: e.target.value };
                  updateList(zone, next);
                }}
                className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded bg-white"
              >
                <option value="">Select...</option>
                {pages.map((p) => (
                  <option key={p.id} value={p.isHomepage ? '/' : `/${p.slug}`}>
                    Page: {p.title}
                  </option>
                ))}
                <option value="#about">#about</option>
                <option value="#academics">#academics</option>
                <option value="#life">#life</option>
                <option value="#gallery">#gallery</option>
                <option value="#facilities">#facilities</option>
                <option value="#leadership">#leadership</option>
                <option value="#contact">#contact</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex items-center justify-end gap-1 pt-3 sm:pt-0">
              {zone === 'header' && (
                <label className="flex items-center gap-1 text-[11px] font-medium text-slate-600 mr-1">
                  <input
                    type="checkbox"
                    checked={Boolean(item.isCta)}
                    disabled={!canEdit}
                    onChange={(e) => {
                      const next = [...draft[zone]];
                      next[idx] = { ...item, isCta: e.target.checked };
                      updateList(zone, next);
                    }}
                  />
                  CTA
                </label>
              )}
              <button
                type="button"
                disabled={!canEdit || idx === 0}
                onClick={() => moveItem(zone, idx, -1)}
                className="p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-100 disabled:opacity-30"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!canEdit || idx >= draft[zone].length - 1}
                onClick={() => moveItem(zone, idx, 1)}
                className="p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-100 disabled:opacity-30"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => updateList(zone, draft[zone].filter((_, i) => i !== idx))}
                className="p-1.5 border border-red-200 text-red-600 rounded bg-white hover:bg-red-50 disabled:opacity-30"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Menus & Navigation</h2>
          <p className="text-xs text-slate-500">Manage header links, primary CTA button, and footer navigation.</p>
        </div>
        {canEdit && (
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3a2057] hover:bg-[#4e2c74] text-white text-xs font-semibold rounded-md"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Menu Draft'}
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 flex justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex justify-between">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {renderZone('header', 'Primary Header Menu')}
      {renderZone('footer', 'Footer Navigation')}
    </div>
  );
};

interface WebsiteSettingsViewProps {
  settings: SiteSettings;
  userRole: UserRole;
  onUpdated: () => Promise<void>;
}

export const WebsiteSettingsView: React.FC<WebsiteSettingsViewProps> = ({ settings, userRole, onUpdated }) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const canEdit = userRole === 'admin' || userRole === 'editor';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await cmsApi.saveSettingsDraft(form);
      await onUpdated();
      setMessage('Website settings saved to draft. Publish from the Publish Center or Visual Editor to push live.');
    } catch (err: any) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Website Settings</h2>
          <p className="text-xs text-slate-500">Global school identity, top announcement bar, brand colors, and contact details.</p>
        </div>
        {canEdit && (
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3a2057] hover:bg-[#4e2c74] text-white text-xs font-semibold rounded-md"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings Draft'}
          </button>
        )}
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">{error}</div>}
      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800">{message}</div>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">School Identity & Logo</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">School Title</label>
              <input
                type="text"
                disabled={!canEdit}
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subtitle</label>
              <input
                type="text"
                disabled={!canEdit}
                value={form.schoolSubName}
                onChange={(e) => setForm({ ...form, schoolSubName: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">School Motto</label>
            <input
              type="text"
              disabled={!canEdit}
              value={form.motto}
              onChange={(e) => setForm({ ...form, motto: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">School Badge / Logo</label>
            <div className="flex items-center gap-3">
              <img src={form.logoUrl} alt="School badge" className="w-12 h-12 object-contain border border-slate-200 rounded p-1" />
              <input
                type="text"
                disabled={!canEdit}
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                className="flex-1 px-3 py-2 text-xs font-mono border border-slate-200 rounded-md"
              />
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Choose
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Purple</label>
              <input
                type="color"
                disabled={!canEdit}
                value={form.primaryColor}
                onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                className="w-full h-9 p-0 border border-slate-200 rounded cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Accent Gold</label>
              <input
                type="color"
                disabled={!canEdit}
                value={form.accentColor}
                onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                className="w-full h-9 p-0 border border-slate-200 rounded cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Canvas Cream</label>
              <input
                type="color"
                disabled={!canEdit}
                value={form.creamColor}
                onChange={(e) => setForm({ ...form, creamColor: e.target.value })}
                className="w-full h-9 p-0 border border-slate-200 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Announcement Bar & Footer
          </h3>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={form.announcementEnabled}
              onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
            />
            Show Top Announcement Bar on Public Website
          </label>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Announcement Left Text</label>
            <input
              type="text"
              disabled={!canEdit}
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Announcement Right Text</label>
            <input
              type="text"
              disabled={!canEdit}
              value={form.announcementMotto}
              onChange={(e) => setForm({ ...form, announcementMotto: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Footer Tagline</label>
            <input
              type="text"
              disabled={!canEdit}
              value={form.footerTagline}
              onChange={(e) => setForm({ ...form, footerTagline: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Footer Closing Note</label>
            <input
              type="text"
              disabled={!canEdit}
              value={form.footerCopyrightNote}
              onChange={(e) => setForm({ ...form, footerCopyrightNote: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md"
            />
          </div>
        </div>
      </div>

      <MediaPickerModal
        open={pickerOpen}
        userRole={userRole}
        filterType="image"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset) => setForm({ ...form, logoUrl: asset.url })}
      />
    </form>
  );
};
