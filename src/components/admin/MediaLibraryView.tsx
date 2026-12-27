import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { cmsApi } from '../../lib/api.ts';
import type { MediaAsset, UserRole } from '../../types/cms.ts';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface MediaLibraryViewProps {
  userRole: UserRole;
  selectionMode?: boolean;
  filterType?: 'all' | 'image' | 'video' | 'document';
  onSelectAsset?: (asset: MediaAsset) => void;
}

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  userRole,
  selectionMode = false,
  filterType = 'all',
  onSelectAsset,
}) => {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video' | 'document'>(filterType);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [altDraft, setAltDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const loadMedia = async (q = search, t = typeFilter) => {
    setLoading(true);
    try {
      const res = await cmsApi.getMedia(q, t);
      setMedia(res.media);
    } catch (err: any) {
      setError(err.message || 'Failed to load media library');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedia(search, typeFilter);
  }, [typeFilter]);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError('');
    setNotice('');
    setUploading(true);
    try {
      let count = 0;
      let lastUploaded: MediaAsset | null = null;
      for (const file of Array.from(files)) {
        const res = await cmsApi.uploadMedia(file);
        lastUploaded = res.asset;
        count += 1;
      }
      setNotice(`Uploaded ${count} file${count > 1 ? 's' : ''} persistently.`);
      await loadMedia(search, typeFilter);
      if (lastUploaded) {
        setSelected(lastUploaded);
        setAltDraft(lastUploaded.altText);
      }
    } catch (err: any) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (uploadInputRef.current) uploadInputRef.current.value = '';
    }
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selected) return;
    setError('');
    setUploading(true);
    try {
      const res = await cmsApi.replaceMedia(selected.id, file);
      setSelected(res.asset);
      setAltDraft(res.asset.altText);
      setNotice(`Replaced "${selected.originalName}" with "${res.asset.originalName}".`);
      await loadMedia(search, typeFilter);
    } catch (err: any) {
      setError(err.message || 'Replace failed');
    } finally {
      setUploading(false);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleSaveAlt = async () => {
    if (!selected) return;
    try {
      const res = await cmsApi.updateMediaMeta(selected.id, { altText: altDraft });
      setSelected(res.asset);
      setMedia((prev) => prev.map((m) => (m.id === res.asset.id ? res.asset : m)));
      setNotice('Updated alt text.');
    } catch (err: any) {
      setError(err.message || 'Failed to update metadata');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await cmsApi.deleteMedia(id);
      setConfirmDeleteId(null);
      if (selected?.id === id) setSelected(null);
      setMedia((prev) => prev.filter((m) => m.id !== id));
      setNotice('Media asset deleted.');
    } catch (err: any) {
      setError(err.message || 'Delete failed');
    }
  };

  const handleCopyUrl = (asset: MediaAsset) => {
    navigator.clipboard?.writeText(asset.url);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const filtered = media.filter((m) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return m.originalName.toLowerCase().includes(q) || m.altText.toLowerCase().includes(q);
  });

  const canManage = userRole === 'admin' || userRole === 'editor';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files or alt text..."
              className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-md w-56 focus:outline-none focus:ring-2 focus:ring-[#3a2057]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(['all', 'image', 'video', 'document'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors capitalize ${
                  typeFilter === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'all' ? 'All Files' : `${t}s`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <input
            ref={uploadInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime,application/pdf,.docx,.txt"
            onChange={(e) => handleUploadFiles(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#3a2057] hover:bg-[#4e2c74] text-white text-xs font-semibold rounded-md transition-colors disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Uploading...' : 'Upload Media'}
          </button>
        </div>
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

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        {/* Grid */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-4">
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-500">Loading media files...</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              No matching media files found. Click “Upload Media” to add images, videos, or documents.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {filtered.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelected(item);
                      setAltDraft(item.altText);
                      setConfirmDeleteId(null);
                    }}
                    className={`group border rounded-md overflow-hidden cursor-pointer transition-all bg-slate-50 ${
                      isSelected ? 'border-[#3a2057] ring-2 ring-[#3a2057]/25' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="h-32 bg-slate-100 relative overflow-hidden flex items-center justify-center">
                      {item.mediaType === 'image' ? (
                        <img
                          src={item.url}
                          alt={item.altText || item.originalName}
                          className="w-full h-full object-cover"
                        />
                      ) : item.mediaType === 'video' ? (
                        <div className="flex flex-col items-center gap-1 text-slate-600">
                          <Film className="w-7 h-7" />
                          <span className="text-[11px] font-medium">Video</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-slate-600">
                          <FileText className="w-7 h-7" />
                          <span className="text-[11px] font-medium">Document</span>
                        </div>
                      )}
                    </div>
                    <div className="p-2.5 bg-white border-t border-slate-100">
                      <p className="text-xs font-semibold text-slate-800 truncate">{item.originalName}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {formatBytes(item.sizeBytes)} · {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Details Inspector */}
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          {!selected ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <ImageIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              Select any file to preview, inspect metadata, update alt text, replace, or delete.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-md overflow-hidden border border-slate-200 bg-slate-100">
                {selected.mediaType === 'image' ? (
                  <img
                    src={selected.url}
                    alt={selected.altText}
                    className="w-full max-h-56 object-contain mx-auto"
                  />
                ) : selected.mediaType === 'video' ? (
                  <video src={selected.url} controls className="w-full max-h-56" />
                ) : (
                  <div className="p-8 text-center">
                    <FileText className="w-10 h-10 text-slate-500 mx-auto mb-2" />
                    <a
                      href={selected.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#3a2057] underline"
                    >
                      Open / Download Document
                    </a>
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-sm font-semibold text-slate-900 break-all">{selected.originalName}</h4>
                <p className="text-xs text-slate-500 tabular-nums mt-1">
                  {selected.mimeType} · {formatBytes(selected.sizeBytes)}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Uploaded {new Date(selected.createdAt).toLocaleString()} by {selected.uploadedBy}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={selected.url}
                  className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => handleCopyUrl(selected)}
                  className="p-2 border border-slate-200 rounded hover:bg-slate-50 text-slate-600"
                  title="Copy URL"
                >
                  {copiedId === selected.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Alt Text / Caption</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={altDraft}
                    onChange={(e) => setAltDraft(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3a2057]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveAlt}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800"
                  >
                    Save
                  </button>
                </div>
              </div>

              {selectionMode && onSelectAsset && (
                <button
                  type="button"
                  onClick={() => onSelectAsset(selected)}
                  className="w-full py-2.5 bg-[#3a2057] hover:bg-[#4e2c74] text-white text-xs font-semibold rounded-md transition-colors"
                >
                  Use Selected File
                </button>
              )}

              {canManage && (
                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime,application/pdf,.docx,.txt"
                    onChange={handleReplaceFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => replaceInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-md hover:bg-slate-50 text-slate-700"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Replace File
                  </button>

                  {confirmDeleteId === selected.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(selected.id)}
                        className="px-2.5 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selected.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 rounded-md hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface MediaPickerModalProps {
  open: boolean;
  userRole: UserRole;
  filterType?: 'all' | 'image' | 'video' | 'document';
  onClose: () => void;
  onSelect: (asset: MediaAsset) => void;
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  open,
  userRole,
  filterType = 'image',
  onClose,
  onSelect,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-[#f8fafc] rounded-lg shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Select or Upload Media</h3>
            <p className="text-xs text-slate-500">Pick an existing file or upload a new asset to insert into your page.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500"
            aria-label="Close media picker"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">
          <MediaLibraryView
            userRole={userRole}
            selectionMode
            filterType={filterType}
            onSelectAsset={(asset) => {
              onSelect(asset);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
};
