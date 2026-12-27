import React, { useEffect, useState } from 'react';
import { Calendar, Megaphone, Plus, Shield, Trash2, UserPlus, X } from 'lucide-react';
import { cmsApi } from '../../lib/api.ts';
import { MediaPickerModal } from './MediaLibraryView.tsx';
import type { AnnouncementItem, NewsEventItem, UserRecord, UserRole } from '../../types/cms.ts';

// =============================================================================
// ANNOUNCEMENTS MANAGER
// =============================================================================

export const AnnouncementsManagerView: React.FC<{ userRole: UserRole }> = ({ userRole }) => {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('General');
  const [pinned, setPinned] = useState(false);
  const [status, setStatus] = useState<'published' | 'draft'>(userRole === 'contributor' ? 'draft' : 'published');
  const [error, setError] = useState('');

  const canPublish = userRole === 'admin' || userRole === 'editor';

  const load = async () => {
    setLoading(true);
    try {
      const res = await cmsApi.getAnnouncements();
      setItems(res.announcements);
    } catch (err: any) {
      setError(err.message || 'Failed to load announcements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await cmsApi.createAnnouncement({ title, body, category, pinned, status: canPublish ? status : 'draft' });
      setTitle('');
      setBody('');
      setPinned(false);
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to create announcement');
    }
  };

  const toggleStatus = async (item: AnnouncementItem) => {
    setError('');
    try {
      await cmsApi.updateAnnouncement(item.id, {
        status: item.status === 'published' ? 'draft' : 'published',
      });
      await load();
    } catch (err: any) {
      setError(err.message || 'Update failed');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await cmsApi.deleteAnnouncement(id);
      await load();
    } catch (err: any) {
      setError(err.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center gap-2 mb-3">
          <Megaphone className="w-4 h-4 text-[#3a2057]" />
          <h2 className="text-base font-semibold text-slate-900">Create School Announcement</h2>
        </div>
        {error && <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{error}</div>}
        <form onSubmit={handleCreate} className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement headline"
            className="px-3 py-2 text-xs border border-slate-300 rounded-md"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category (e.g. Admissions)"
              className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md"
            />
            {canPublish && (
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
                className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            )}
          </div>
          <textarea
            required
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Announcement message for parents and learners..."
            className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-md"
          />
          <div className="sm:col-span-2 flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
              Pin announcement at top
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3a2057] text-white text-xs font-semibold rounded-md"
            >
              <Plus className="w-3.5 h-3.5" /> Post Announcement
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading announcements...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No announcements yet.</div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="p-4 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="text-[11px] font-semibold text-[#56327a]">
                  {item.category} · {item.status.toUpperCase()} {item.pinned ? '· PINNED' : ''}
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600">{item.body}</p>
              </div>
              <div className="flex items-center gap-2">
                {canPublish && (
                  <>
                    <button
                      type="button"
                      onClick={() => toggleStatus(item)}
                      className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-50"
                    >
                      {item.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 border border-red-200 text-red-600 rounded hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// =============================================================================
// NEWS & EVENTS MANAGER
// =============================================================================

export const NewsEventsManagerView: React.FC<{ userRole: UserRole }> = ({ userRole }) => {
  const [items, setItems] = useState<NewsEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<'news' | 'event'>('news');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('Springout School Campus');
  const [imageUrl, setImageUrl] = useState('/images/students-01.png');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');

  const canPublish = userRole === 'admin' || userRole === 'editor';

  const load = async () => {
    setLoading(true);
    try {
      const res = await cmsApi.getNewsEvents();
      setItems(res.newsEvents);
    } catch (err: any) {
      setError(err.message || 'Failed to load news & events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await cmsApi.createNewsEvent({
        title,
        summary,
        body: summary,
        category,
        eventDate,
        location,
        imageUrl,
        status: canPublish ? 'published' : 'draft',
      });
      setTitle('');
      setSummary('');
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to create item');
    }
  };

  const toggleStatus = async (item: NewsEventItem) => {
    try {
      await cmsApi.updateNewsEvent(item.id, {
        status: item.status === 'published' ? 'draft' : 'published',
      });
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await cmsApi.deleteNewsEvent(id);
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to delete item');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-4 h-4 text-[#3a2057]" />
          <h2 className="text-base font-semibold text-slate-900">Add News Story or School Event</h2>
        </div>
        {error && <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{error}</div>}
        <form onSubmit={handleCreate} className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="px-3 py-2 text-xs border border-slate-300 rounded-md"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'news' | 'event')}
              className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
            >
              <option value="news">School News</option>
              <option value="event">Upcoming Event</option>
            </select>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location"
            className="px-3 py-2 text-xs border border-slate-300 rounded-md"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Cover Image URL"
              className="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
            />
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Browse
            </button>
          </div>
          <textarea
            required
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Story summary..."
            className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-md"
          />
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3a2057] text-white text-xs font-semibold rounded-md"
            >
              <Plus className="w-3.5 h-3.5" /> Save Story / Event
            </button>
          </div>
        </form>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500 col-span-2">Loading news & events...</div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
              {item.imageUrl && (
                <img src={item.imageUrl} alt={item.title} className="w-full h-40 object-cover border-b border-slate-100" />
              )}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-[#56327a]">
                    {item.category} · {item.eventDate} · {item.status}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-1">{item.summary}</p>
                </div>
                {canPublish && (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => toggleStatus(item)}
                      className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-50"
                    >
                      {item.status === 'published' ? 'Move to Draft' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 border border-red-200 text-red-600 rounded hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <MediaPickerModal
        open={pickerOpen}
        userRole={userRole}
        filterType="image"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset) => setImageUrl(asset.url)}
      />
    </div>
  );
};

// =============================================================================
// USER MANAGEMENT (Admin Only)
// =============================================================================

export const UsersManagerView: React.FC<{ currentUser: UserRecord }> = ({ currentUser }) => {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('editor');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await cmsApi.getUsers();
      setUsers(res.users);
    } catch (err: any) {
      setError(err.message || 'Failed to load staff users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser.role === 'admin') load();
  }, [currentUser.role]);

  if (currentUser.role !== 'admin') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <Shield className="w-8 h-8 text-slate-400 mx-auto mb-2" />
        <h3 className="text-sm font-semibold text-slate-900">Administrator Access Required</h3>
        <p className="text-xs text-slate-500 mt-1">Only administrators can manage staff accounts and role permissions.</p>
      </div>
    );
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await cmsApi.createUser({ name, username: username.trim().toLowerCase(), password, role });
      setName('');
      setUsername('');
      setPassword('');
      setNotice('Staff account created.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to create user');
    }
  };

  const handleRoleChange = async (userId: string, nextRole: UserRole) => {
    setError('');
    try {
      await cmsApi.updateUser(userId, { role: nextRole });
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to update role');
    }
  };

  const handleToggleActive = async (u: UserRecord) => {
    setError('');
    try {
      await cmsApi.updateUser(u.id, { active: !u.active });
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to update account status');
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await cmsApi.deleteUser(id);
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to delete user');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center gap-2 mb-3">
          <UserPlus className="w-4 h-4 text-[#3a2057]" />
          <h2 className="text-base font-semibold text-slate-900">Add Staff User</h2>
        </div>
        <p className="text-xs text-slate-500 mb-3">
          Roles: <strong>Admin</strong> (full access + users), <strong>Editor</strong> (edit & publish),{' '}
          <strong>Contributor</strong> (edit drafts & upload media only; cannot publish).
        </p>
        {error && (
          <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700 flex justify-between">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {notice && (
          <div className="mb-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">{notice}</div>
        )}
        <form onSubmit={handleCreate} className="grid sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name"
            className="px-3 py-2 text-xs border border-slate-300 rounded-md"
          />
          <input
            type="text"
            required
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username (e.g., mrs.ade)"
            className="px-3 py-2 text-xs border border-slate-300 rounded-md"
          />
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 8 chars)"
            className="px-3 py-2 text-xs border border-slate-300 rounded-md"
          />
          <div className="flex gap-2">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="flex-1 px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
            >
              <option value="editor">Editor</option>
              <option value="contributor">Contributor</option>
              <option value="admin">Admin</option>
            </select>
            <button
              type="submit"
              className="px-3.5 py-2 bg-[#3a2057] text-white text-xs font-semibold rounded-md"
            >
              Add
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Last Sign-in</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Loading staff...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">
                        {u.name} {u.id === currentUser.id ? '(You)' : ''}
                      </p>
                      <p className="text-[11px] text-slate-500">@{u.username}</p>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        disabled={u.id === currentUser.id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                        className="px-2 py-1 border border-slate-200 rounded bg-white text-xs"
                      >
                        <option value="admin">Admin</option>
                        <option value="editor">Editor</option>
                        <option value="contributor">Contributor</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      {u.active ? (
                        <span className="text-emerald-700">Active</span>
                      ) : (
                        <span className="text-red-600">Disabled</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 tabular-nums">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      {u.id !== currentUser.id && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className="px-2.5 py-1 border border-slate-200 rounded hover:bg-slate-50"
                          >
                            {u.active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(u.id)}
                            className="p-1.5 border border-red-200 text-red-600 rounded hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
