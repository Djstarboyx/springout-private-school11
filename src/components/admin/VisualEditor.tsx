import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Image as ImageIcon,
  Layers,
  Layout,
  Monitor,
  MousePointerClick,
  Plus,
  Redo2,
  Rocket,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { cmsApi } from '../../lib/api.ts';
import { createSectionTemplate } from '../../lib/springoutSeed.ts';
import { SectionRenderer, type InspectorFocus } from '../public/SectionRenderer.tsx';
import { MediaPickerModal } from './MediaLibraryView.tsx';
import type {
  AnnouncementItem,
  ButtonProps,
  CmsPage,
  CmsSection,
  MediaAsset,
  MenusState,
  NewsEventItem,
  PageRevision,
  SectionType,
  SiteSettings,
  UserRole,
} from '../../types/cms.ts';

interface VisualEditorProps {
  pages: CmsPage[];
  selectedPageId: string;
  onSelectPageId: (id: string) => void;
  settings: SiteSettings;
  menus: MenusState;
  announcements: AnnouncementItem[];
  newsEvents: NewsEventItem[];
  userRole: UserRole;
  onPageUpdated: (page: CmsPage) => void;
  onOpenPreview: (slug: string) => void;
  onPublished: () => void;
}

const SECTION_CATALOG: Array<{ type: SectionType; label: string; description: string }> = [
  { type: 'rich_text', label: 'Text & Media Block', description: 'Heading, rich copy, optional image and action button.' },
  { type: 'cta_banner', label: 'Call-to-Action Banner', description: 'Centered announcement or admissions callout with CTA.' },
  { type: 'feature_cards', label: 'Feature Pillars Grid', description: 'Multi-column editorial cards for school highlights.' },
  { type: 'announcements_feed', label: 'Announcements Feed', description: 'Live list of published school announcements.' },
  { type: 'news_events_feed', label: 'News & Events Feed', description: 'Live stories and upcoming campus events.' },
  { type: 'gallery', label: 'Photo & Video Gallery', description: 'Responsive media gallery grid with captions.' },
  { type: 'hero', label: 'Hero Banner', description: 'Full-width purple hero with headline, motto and photo.' },
  { type: 'about', label: 'Story Split Section', description: 'Two-column layout with dual photos and numbered values.' },
  { type: 'academics', label: 'Programmes Grid', description: 'Three-column academic programme showcase cards.' },
  { type: 'statement', label: 'Quote Statement Band', description: 'Patterned lavender band with large editorial quote.' },
  { type: 'campus', label: 'Campus Bento Grid', description: 'Four-tile asymmetric showcase of school spaces.' },
  { type: 'life', label: 'School Life Split', description: 'Dark purple split with overlapping photo stack.' },
  { type: 'leadership', label: 'Leadership Portrait', description: 'Portrait and leadership message block.' },
  { type: 'contact', label: 'Contact & Hours Panel', description: 'Address, phone links, hours and map button.' },
];

const BRAND_SWATCHES = ['#3a2057', '#241337', '#e8bd70', '#faf8f4', '#f1edf3', '#eee7f3', '#21152f', '#756e7b', '#ffffff'];

export const VisualEditor: React.FC<VisualEditorProps> = ({
  pages,
  selectedPageId,
  onSelectPageId,
  settings,
  announcements,
  newsEvents,
  userRole,
  onPageUpdated,
  onOpenPreview,
  onPublished,
}) => {
  const activePage = pages.find((p) => p.id === selectedPageId) || pages[0];
  const [sections, setSections] = useState<CmsSection[]>(activePage?.draftSections || []);
  const [selectedSectionId, setSelectedSectionId] = useState<string>(activePage?.draftSections?.[0]?.id || '');
  const [inspectorTab, setInspectorTab] = useState<InspectorFocus>('text');
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [mobilePane, setMobilePane] = useState<'navigator' | 'canvas' | 'inspector'>('canvas');

  const [historyPast, setHistoryPast] = useState<CmsSection[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<CmsSection[][]>([]);

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showRevisions, setShowRevisions] = useState(false);
  const [revisions, setRevisions] = useState<PageRevision[]>([]);
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);

  const [mediaModalTarget, setMediaModalTarget] = useState<{
    filter: 'image' | 'video' | 'all';
    onPick: (asset: MediaAsset) => void;
  } | null>(null);

  const dragIndexRef = useRef<number | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);
  const skipNextAutosaveRef = useRef(true);
  const fileUploadInputRef = useRef<HTMLInputElement>(null);
  const pendingUploadCallbackRef = useRef<((asset: MediaAsset) => void) | null>(null);

  // Sync when switching pages
  useEffect(() => {
    if (!activePage) return;
    skipNextAutosaveRef.current = true;
    setSections(activePage.draftSections || []);
    setSelectedSectionId(activePage.draftSections?.[0]?.id || '');
    setHistoryPast([]);
    setHistoryFuture([]);
    setSaveState('idle');
  }, [activePage?.id]);

  // Debounced autosave to server draft_sections_json (never overwrites published content!)
  useEffect(() => {
    if (!activePage) return;
    if (skipNextAutosaveRef.current) {
      skipNextAutosaveRef.current = false;
      return;
    }

    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }

    setSaveState('saving');
    autosaveTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await cmsApi.savePageDraft(activePage.id, sections, false);
        onPageUpdated(res.page);
        setSaveState('saved');
        setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      } catch (err: any) {
        setSaveState('error');
        setErrorMessage(err.message || 'Autosave failed');
      }
    }, 1500);

    return () => {
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    };
  }, [sections]);

  const commitSections = (next: CmsSection[]) => {
    setHistoryPast((prev) => [...prev.slice(-24), sections]);
    setHistoryFuture([]);
    setSections(next);
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1];
    setHistoryFuture((f) => [sections, ...f]);
    setHistoryPast((p) => p.slice(0, -1));
    setSections(prev);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryPast((p) => [...p, sections]);
    setHistoryFuture((f) => f.slice(1));
    setSections(next);
  };

  const selectedSection = sections.find((s) => s.id === selectedSectionId) || sections[0];

  const updateSelectedSection = (updater: (sec: CmsSection) => CmsSection) => {
    if (!selectedSection) return;
    commitSections(sections.map((s) => (s.id === selectedSection.id ? updater(s) : s)));
  };

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    commitSections(copy);
  };

  const handleDuplicateSection = (sectionId: string) => {
    const idx = sections.findIndex((s) => s.id === sectionId);
    if (idx === -1) return;
    const clone: CmsSection = JSON.parse(JSON.stringify(sections[idx]));
    clone.id = `sec-${clone.type}-${Date.now().toString(36)}`;
    clone.name = `${clone.name} (Copy)`;
    clone.anchorId = clone.id;
    const copy = [...sections];
    copy.splice(idx + 1, 0, clone);
    commitSections(copy);
    setSelectedSectionId(clone.id);
  };

  const handleToggleVisibility = (sectionId: string) => {
    commitSections(sections.map((s) => (s.id === sectionId ? { ...s, visible: !s.visible } : s)));
  };

  const handleDeleteSection = (sectionId: string) => {
    if (sections.length <= 1) {
      setErrorMessage('A page must contain at least one section.');
      return;
    }
    const remaining = sections.filter((s) => s.id !== sectionId);
    commitSections(remaining);
    if (selectedSectionId === sectionId) {
      setSelectedSectionId(remaining[0]?.id || '');
    }
    setConfirmDeleteSectionId(null);
  };

  const handleAddSection = (type: SectionType) => {
    const newSec = createSectionTemplate(type);
    const idx = sections.findIndex((s) => s.id === selectedSectionId);
    const insertAt = idx >= 0 ? idx + 1 : sections.length;
    const copy = [...sections];
    copy.splice(insertAt, 0, newSec);
    commitSections(copy);
    setSelectedSectionId(newSec.id);
    setShowAddModal(false);
    setMobilePane('inspector');
  };

  const handleManualSaveDraft = async () => {
    if (!activePage) return;
    setErrorMessage('');
    setSaveState('saving');
    try {
      const res = await cmsApi.savePageDraft(activePage.id, sections, true, 'Manual draft save from Visual Editor');
      onPageUpdated(res.page);
      setSaveState('saved');
      setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setStatusMessage('Draft snapshot saved.');
      setTimeout(() => setStatusMessage(''), 2500);
    } catch (err: any) {
      setSaveState('error');
      setErrorMessage(err.message || 'Save failed');
    }
  };

  const handlePublishPage = async () => {
    if (!activePage) return;
    setErrorMessage('');
    try {
      // Ensure latest draft is saved first
      await cmsApi.savePageDraft(activePage.id, sections, false);
      await cmsApi.publishChanges({
        pageIds: [activePage.id],
        publishSettings: true,
        publishMenus: true,
        note: `Published ${activePage.title} from Visual Editor`,
      });
      const updatedList = await cmsApi.getPages();
      const refreshed = updatedList.pages.find((p) => p.id === activePage.id);
      if (refreshed) onPageUpdated(refreshed);
      onPublished();
      setStatusMessage('Published live to the public website!');
      setTimeout(() => setStatusMessage(''), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Publish failed');
    }
  };

  const openRevisionsDrawer = async () => {
    if (!activePage) return;
    setShowRevisions(true);
    try {
      const res = await cmsApi.getPageRevisions(activePage.id);
      setRevisions(res.revisions);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load revisions');
    }
  };

  const handleRevertRevision = async (revisionId: string) => {
    if (!activePage) return;
    try {
      const res = await cmsApi.revertPage(activePage.id, revisionId, false);
      skipNextAutosaveRef.current = true;
      setSections(res.page.draftSections);
      onPageUpdated(res.page);
      setShowRevisions(false);
      setStatusMessage('Reverted draft to selected revision.');
      setTimeout(() => setStatusMessage(''), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Revert failed');
    }
  };

  const triggerDirectUpload = (callback: (asset: MediaAsset) => void) => {
    pendingUploadCallbackRef.current = callback;
    fileUploadInputRef.current?.click();
  };

  const handleDirectFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !pendingUploadCallbackRef.current) return;
    try {
      const res = await cmsApi.uploadMedia(file);
      pendingUploadCallbackRef.current(res.asset);
      setStatusMessage(`Uploaded "${res.asset.originalName}" and applied.`);
      setTimeout(() => setStatusMessage(''), 2500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Upload failed');
    } finally {
      e.target.value = '';
      pendingUploadCallbackRef.current = null;
    }
  };

  const handleDropSection = (dropIdx: number) => {
    const fromIdx = dragIndexRef.current;
    dragIndexRef.current = null;
    if (fromIdx === null || fromIdx === dropIdx) return;
    const copy = [...sections];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(dropIdx, 0, moved);
    commitSections(copy);
  };

  if (!activePage) {
    return <div className="p-8 text-center text-sm text-slate-500">No pages available to edit.</div>;
  }

  const canPublish = userRole === 'admin' || userRole === 'editor';

  const renderTextEditorFields = () => {
    if (!selectedSection) return null;
    const c = selectedSection.content || {};
    const updateContent = (patch: Record<string, any>) =>
      updateSelectedSection((sec) => ({ ...sec, content: { ...sec.content, ...patch } }));

    const updateTextStyle = (target: 'heading' | 'body', patch: Record<string, any>) =>
      updateSelectedSection((sec) => ({
        ...sec,
        styles: {
          ...sec.styles,
          [target]: { ...(sec.styles?.[target] || {}), ...patch },
        },
      }));

    const headingStyle = selectedSection.styles?.heading || {};
    const bodyStyle = selectedSection.styles?.body || {};

    return (
      <div className="space-y-5">
        {/* Editable Text Inputs per Section */}
        <div className="space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Content Copy</p>

          {c.eyebrow !== undefined && (
            <FieldInput label="Eyebrow Label" value={c.eyebrow} onChange={(v) => updateContent({ eyebrow: v })} />
          )}
          {c.headingStart !== undefined && (
            <FieldTextarea
              label="Main Heading"
              value={c.headingStart}
              rows={2}
              onChange={(v) => updateContent({ headingStart: v })}
            />
          )}
          {c.headingAccent !== undefined && (
            <FieldInput
              label="Italic Accent Word(s)"
              value={c.headingAccent}
              onChange={(v) => updateContent({ headingAccent: v })}
            />
          )}
          {c.lede !== undefined && (
            <FieldTextarea label="Hero Lede" value={c.lede} rows={3} onChange={(v) => updateContent({ lede: v })} />
          )}
          {c.leadText !== undefined && (
            <FieldInput label="Lead Text" value={c.leadText} onChange={(v) => updateContent({ leadText: v })} />
          )}
          {c.accentText !== undefined && (
            <FieldInput label="Accent Text" value={c.accentText} onChange={(v) => updateContent({ accentText: v })} />
          )}
          {c.largeCopy !== undefined && (
            <FieldTextarea
              label="Intro Paragraph"
              value={c.largeCopy}
              rows={3}
              onChange={(v) => updateContent({ largeCopy: v })}
            />
          )}
          {c.bodyCopy !== undefined && (
            <FieldTextarea
              label="Body Paragraph"
              value={c.bodyCopy}
              rows={4}
              onChange={(v) => updateContent({ bodyCopy: v })}
            />
          )}
          {c.sectionDescription !== undefined && (
            <FieldTextarea
              label="Section Description"
              value={c.sectionDescription}
              rows={3}
              onChange={(v) => updateContent({ sectionDescription: v })}
            />
          )}
          {c.paragraphOne !== undefined && (
            <FieldTextarea
              label="Paragraph 1"
              value={c.paragraphOne}
              rows={3}
              onChange={(v) => updateContent({ paragraphOne: v })}
            />
          )}
          {c.paragraphTwo !== undefined && (
            <FieldTextarea
              label="Paragraph 2"
              value={c.paragraphTwo}
              rows={3}
              onChange={(v) => updateContent({ paragraphTwo: v })}
            />
          )}
          {c.quoteStart !== undefined && (
            <FieldInput label="Quote Line 1" value={c.quoteStart} onChange={(v) => updateContent({ quoteStart: v })} />
          )}
          {c.quoteAccent !== undefined && (
            <FieldInput
              label="Quote Accent Line"
              value={c.quoteAccent}
              onChange={(v) => updateContent({ quoteAccent: v })}
            />
          )}
          {c.caption !== undefined && (
            <FieldInput label="Caption" value={c.caption} onChange={(v) => updateContent({ caption: v })} />
          )}
          {c.mottoTitle !== undefined && (
            <div className="grid grid-cols-2 gap-2">
              <FieldInput
                label="Motto Title"
                value={c.mottoTitle}
                onChange={(v) => updateContent({ mottoTitle: v })}
              />
              <FieldInput
                label="Motto Subtitle"
                value={c.mottoSubtitle}
                onChange={(v) => updateContent({ mottoSubtitle: v })}
              />
            </div>
          )}
          {c.portraitCaption !== undefined && (
            <FieldInput
              label="Portrait Badge"
              value={c.portraitCaption}
              onChange={(v) => updateContent({ portraitCaption: v })}
            />
          )}
          {c.signoffTitle !== undefined && (
            <div className="grid grid-cols-2 gap-2">
              <FieldInput
                label="Sign-off Name"
                value={c.signoffTitle}
                onChange={(v) => updateContent({ signoffTitle: v })}
              />
              <FieldInput
                label="Sign-off Motto"
                value={c.signoffSubtitle}
                onChange={(v) => updateContent({ signoffSubtitle: v })}
              />
            </div>
          )}
          {c.visitAddress !== undefined && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <FieldTextarea
                label="Campus Address"
                value={c.visitAddress}
                rows={2}
                onChange={(v) => updateContent({ visitAddress: v })}
              />
              <div className="grid grid-cols-2 gap-2">
                <FieldInput label="Phone 1" value={c.phoneOne} onChange={(v) => updateContent({ phoneOne: v })} />
                <FieldInput label="Phone 2" value={c.phoneTwo} onChange={(v) => updateContent({ phoneTwo: v })} />
              </div>
              <FieldInput label="School Hours" value={c.hoursText} onChange={(v) => updateContent({ hoursText: v })} />
            </div>
          )}

          {/* Gallery Portal Banner text */}
          {selectedSection.type === 'gallery' && (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <FieldInput
                label="Staff Banner Headline"
                value={c.portalHeadline || ''}
                onChange={(v) => updateContent({ portalHeadline: v })}
              />
              <FieldTextarea
                label="Staff Banner Description"
                value={c.portalDescription || ''}
                rows={2}
                onChange={(v) => updateContent({ portalDescription: v })}
              />
            </div>
          )}

          {/* Repeatable Values (About) */}
          {Array.isArray(c.values) && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Core Values List</p>
              {c.values.map((val: any, idx: number) => (
                <div key={val.id || idx} className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-1.5">
                  <input
                    type="text"
                    value={val.title}
                    onChange={(e) => {
                      const next = [...c.values];
                      next[idx] = { ...val, title: e.target.value };
                      updateContent({ values: next });
                    }}
                    className="w-full px-2 py-1 text-xs font-semibold border border-slate-200 rounded bg-white"
                  />
                  <input
                    type="text"
                    value={val.description}
                    onChange={(e) => {
                      const next = [...c.values];
                      next[idx] = { ...val, description: e.target.value };
                      updateContent({ values: next });
                    }}
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Repeatable Cards (Academics / Feature Cards) */}
          {Array.isArray(c.cards) && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Cards ({c.cards.length})</p>
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      cards: [
                        ...c.cards,
                        {
                          id: `card-${Date.now()}`,
                          tag: `0${c.cards.length + 1} / NEW`,
                          title: 'New Pillar',
                          description: 'Describe this highlight or programme.',
                          imageSrc: '/images/classroom-01.png',
                          imageAlt: 'Springout classroom',
                          linkLabel: 'Learn more',
                          linkHref: '#contact',
                        },
                      ],
                    })
                  }
                  className="text-xs font-semibold text-[#3a2057] hover:underline"
                >
                  + Add Card
                </button>
              </div>
              {c.cards.map((card: any, idx: number) => (
                <div key={card.id || idx} className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={card.tag}
                      onChange={(e) => {
                        const next = [...c.cards];
                        next[idx] = { ...card, tag: e.target.value };
                        updateContent({ cards: next });
                      }}
                      className="flex-1 px-2 py-1 text-[11px] border border-slate-200 rounded bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => updateContent({ cards: c.cards.filter((_: any, i: number) => i !== idx) })}
                      className="p-1 text-red-600 hover:bg-red-50 rounded"
                      title="Remove card"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={card.title}
                    onChange={(e) => {
                      const next = [...c.cards];
                      next[idx] = { ...card, title: e.target.value };
                      updateContent({ cards: next });
                    }}
                    className="w-full px-2 py-1 text-xs font-semibold border border-slate-200 rounded bg-white"
                  />
                  <textarea
                    rows={2}
                    value={card.description}
                    onChange={(e) => {
                      const next = [...c.cards];
                      next[idx] = { ...card, description: e.target.value };
                      updateContent({ cards: next });
                    }}
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Typography Styling Controls */}
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Heading Typography</p>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Font Size (px)</label>
              <input
                type="number"
                min={18}
                max={96}
                value={headingStyle.fontSize || ''}
                placeholder="Auto"
                onChange={(e) =>
                  updateTextStyle('heading', { fontSize: e.target.value ? Number(e.target.value) : undefined })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Font Weight</label>
              <select
                value={headingStyle.fontWeight || 600}
                onChange={(e) => updateTextStyle('heading', { fontWeight: Number(e.target.value) })}
                className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded bg-white"
              >
                <option value={400}>Regular (400)</option>
                <option value={500}>Medium (500)</option>
                <option value={600}>SemiBold (600)</option>
                <option value={700}>Bold (700)</option>
                <option value={800}>ExtraBold (800)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Alignment</label>
              <div className="flex border border-slate-200 rounded overflow-hidden">
                {(['left', 'center', 'right'] as const).map((align) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() => updateTextStyle('heading', { textAlign: align })}
                    className={`p-1.5 ${
                      headingStyle.textAlign === align ? 'bg-[#3a2057] text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {align === 'left' ? (
                      <AlignLeft className="w-3.5 h-3.5" />
                    ) : align === 'center' ? (
                      <AlignCenter className="w-3.5 h-3.5" />
                    ) : (
                      <AlignRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Heading Color</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={headingStyle.color || '#21152f'}
                  onChange={(e) => updateTextStyle('heading', { color: e.target.value })}
                  className="w-8 h-7 p-0 border border-slate-200 rounded cursor-pointer"
                />
                <input
                  type="text"
                  value={headingStyle.color || ''}
                  placeholder="Default"
                  onChange={(e) => updateTextStyle('heading', { color: e.target.value || undefined })}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded"
                />
              </div>
            </div>
          </div>

          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 pt-2">Body Typography</p>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Font Size (px)</label>
              <input
                type="number"
                min={11}
                max={32}
                value={bodyStyle.fontSize || ''}
                placeholder="Auto"
                onChange={(e) =>
                  updateTextStyle('body', { fontSize: e.target.value ? Number(e.target.value) : undefined })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Font Weight</label>
              <select
                value={bodyStyle.fontWeight || 400}
                onChange={(e) => updateTextStyle('body', { fontWeight: Number(e.target.value) })}
                className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded bg-white"
              >
                <option value={400}>Regular (400)</option>
                <option value={500}>Medium (500)</option>
                <option value={600}>SemiBold (600)</option>
                <option value={700}>Bold (700)</option>
              </select>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Alignment</label>
              <div className="flex border border-slate-200 rounded overflow-hidden">
                {(['left', 'center', 'right'] as const).map((align) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() => updateTextStyle('body', { textAlign: align })}
                    className={`p-1.5 ${
                      bodyStyle.textAlign === align ? 'bg-[#3a2057] text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {align === 'left' ? (
                      <AlignLeft className="w-3.5 h-3.5" />
                    ) : align === 'center' ? (
                      <AlignCenter className="w-3.5 h-3.5" />
                    ) : (
                      <AlignRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Body Color</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={bodyStyle.color || '#756e7b'}
                  onChange={(e) => updateTextStyle('body', { color: e.target.value })}
                  className="w-8 h-7 p-0 border border-slate-200 rounded cursor-pointer"
                />
                <input
                  type="text"
                  value={bodyStyle.color || ''}
                  placeholder="Default"
                  onChange={(e) => updateTextStyle('body', { color: e.target.value || undefined })}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderImagesEditor = () => {
    if (!selectedSection) return null;
    const c = selectedSection.content || {};
    const imageSlots = Object.entries(selectedSection.images || {});

    const updateSlot = (slotKey: string, patch: Record<string, any>) => {
      updateSelectedSection((sec) => ({
        ...sec,
        images: {
          ...sec.images,
          [slotKey]: { ...(sec.images?.[slotKey] || { src: '', alt: '' }), ...patch },
        },
      }));
    };

    const removeSlotImage = (slotKey: string) => {
      updateSelectedSection((sec) => ({
        ...sec,
        images: {
          ...sec.images,
          [slotKey]: { ...(sec.images?.[slotKey] || { alt: '' }), src: '' },
        },
      }));
    };

    return (
      <div className="space-y-4">
        {imageSlots.map(([key, img]) => (
          <div key={key} className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">{key} Image</span>
              {img.src && (
                <button
                  type="button"
                  onClick={() => removeSlotImage(key)}
                  className="text-[11px] text-red-600 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>

            {img.src ? (
              <img src={img.src} alt={img.alt} className="w-full h-32 object-cover rounded border border-slate-200" />
            ) : (
              <div className="w-full h-24 bg-slate-100 border border-dashed border-slate-300 rounded flex items-center justify-center text-xs text-slate-400">
                No image set
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setMediaModalTarget({
                    filter: 'image',
                    onPick: (asset) => updateSlot(key, { src: asset.url, alt: img.alt || asset.altText }),
                  })
                }
                className="px-2.5 py-1.5 text-xs font-semibold bg-[#3a2057] text-white rounded hover:bg-[#4e2c74]"
              >
                Media Library
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerDirectUpload((asset) => updateSlot(key, { src: asset.url, alt: img.alt || asset.altText }))
                }
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-slate-300 bg-white rounded hover:bg-slate-50"
              >
                <Upload className="w-3.5 h-3.5" /> Upload
              </button>
            </div>

            <FieldInput label="Alt Text" value={img.alt || ''} onChange={(v) => updateSlot(key, { alt: v })} />

            <div className="grid grid-cols-2 gap-2">
              <FieldInput
                label="Width (e.g. 100%)"
                value={img.width || ''}
                onChange={(v) => updateSlot(key, { width: v || undefined })}
              />
              <FieldInput
                label="Height (e.g. 380px)"
                value={img.height || ''}
                onChange={(v) => updateSlot(key, { height: v || undefined })}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Fit</label>
                <select
                  value={img.objectFit || 'cover'}
                  onChange={(e) => updateSlot(key, { objectFit: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded bg-white"
                >
                  <option value="cover">Cover (Crop)</option>
                  <option value="contain">Contain (Full)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Position</label>
                <select
                  value={img.objectPosition || 'center center'}
                  onChange={(e) => updateSlot(key, { objectPosition: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded bg-white"
                >
                  <option value="center center">Center</option>
                  <option value="center 25%">Upper Focus</option>
                  <option value="top center">Top</option>
                  <option value="bottom center">Bottom</option>
                  <option value="left center">Left</option>
                  <option value="right center">Right</option>
                </select>
              </div>
            </div>
          </div>
        ))}

        {/* Gallery Section Items */}
        {selectedSection.type === 'gallery' && Array.isArray(c.items) && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Gallery Media ({c.items.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setMediaModalTarget({
                    filter: 'all',
                    onPick: (asset) => {
                      const nextItems = [
                        {
                          id: `gal-${Date.now()}`,
                          src: asset.url,
                          alt: asset.altText || asset.originalName,
                          caption: asset.altText || asset.originalName.replace(/\.[^.]+$/, ''),
                          mediaType: asset.mediaType === 'video' ? 'video' : 'image',
                        },
                        ...c.items,
                      ];
                      updateSelectedSection((sec) => ({
                        ...sec,
                        content: { ...sec.content, items: nextItems },
                      }));
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#3a2057] text-white rounded"
              >
                <Plus className="w-3.5 h-3.5" /> Add Photo/Video
              </button>
            </div>
            {c.items.map((item: any, idx: number) => (
              <div key={item.id || idx} className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-2">
                <div className="flex items-center gap-2.5">
                  {item.mediaType === 'video' ? (
                    <video src={item.src} className="w-16 h-12 object-cover rounded border" />
                  ) : (
                    <img src={item.src} alt={item.alt} className="w-16 h-12 object-cover rounded border" />
                  )}
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      value={item.caption}
                      onChange={(e) => {
                        const next = [...c.items];
                        next[idx] = { ...item, caption: e.target.value };
                        updateSelectedSection((sec) => ({ ...sec, content: { ...sec.content, items: next } }));
                      }}
                      placeholder="Caption"
                      className="w-full px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = c.items.filter((_: any, i: number) => i !== idx);
                      updateSelectedSection((sec) => ({ ...sec, content: { ...sec.content, items: next } }));
                    }}
                    className="p-1 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setMediaModalTarget({
                        filter: 'all',
                        onPick: (asset) => {
                          const next = [...c.items];
                          next[idx] = {
                            ...item,
                            src: asset.url,
                            alt: asset.altText || item.caption,
                            mediaType: asset.mediaType === 'video' ? 'video' : 'image',
                          };
                          updateSelectedSection((sec) => ({ ...sec, content: { ...sec.content, items: next } }));
                        },
                      })
                    }
                    className="text-[11px] font-semibold text-[#3a2057] hover:underline"
                  >
                    Replace from Library
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerDirectUpload((asset) => {
                        const next = [...c.items];
                        next[idx] = {
                          ...item,
                          src: asset.url,
                          alt: asset.altText || item.caption,
                          mediaType: asset.mediaType === 'video' ? 'video' : 'image',
                        };
                        updateSelectedSection((sec) => ({ ...sec, content: { ...sec.content, items: next } }));
                      })
                    }
                    className="text-[11px] font-semibold text-slate-600 hover:underline"
                  >
                    Upload New
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Academic Cards or Campus Items Images */}
        {(selectedSection.type === 'academics' || selectedSection.type === 'campus') && (
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700">Item Images</p>
            {(selectedSection.type === 'academics' ? c.cards : c.items)?.map((item: any, idx: number) => (
              <div key={item.id || idx} className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-2">
                <div className="flex items-center gap-2.5">
                  <img src={item.imageSrc} alt={item.imageAlt} className="w-16 h-12 object-cover rounded border" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{item.title}</p>
                    <input
                      type="text"
                      value={item.imageAlt || ''}
                      placeholder="Alt text"
                      onChange={(e) => {
                        const key = selectedSection.type === 'academics' ? 'cards' : 'items';
                        const next = [...c[key]];
                        next[idx] = { ...item, imageAlt: e.target.value };
                        updateSelectedSection((sec) => ({ ...sec, content: { ...sec.content, [key]: next } }));
                      }}
                      className="w-full mt-1 px-2 py-1 text-[11px] border border-slate-200 rounded bg-white"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setMediaModalTarget({
                        filter: 'image',
                        onPick: (asset) => {
                          const key = selectedSection.type === 'academics' ? 'cards' : 'items';
                          const next = [...c[key]];
                          next[idx] = { ...item, imageSrc: asset.url, imageAlt: asset.altText || item.title };
                          updateSelectedSection((sec) => ({ ...sec, content: { ...sec.content, [key]: next } }));
                        },
                      })
                    }
                    className="px-2.5 py-1 text-[11px] font-semibold bg-[#3a2057] text-white rounded"
                  >
                    Replace Image
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerDirectUpload((asset) => {
                        const key = selectedSection.type === 'academics' ? 'cards' : 'items';
                        const next = [...c[key]];
                        next[idx] = { ...item, imageSrc: asset.url, imageAlt: asset.altText || item.title };
                        updateSelectedSection((sec) => ({ ...sec, content: { ...sec.content, [key]: next } }));
                      })
                    }
                    className="px-2.5 py-1 text-[11px] font-semibold border border-slate-300 bg-white rounded"
                  >
                    Upload New
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {imageSlots.length === 0 &&
          selectedSection.type !== 'gallery' &&
          selectedSection.type !== 'academics' &&
          selectedSection.type !== 'campus' && (
            <div className="text-xs text-slate-500 py-6 text-center">
              This section type is text-only and does not include image slots.
            </div>
          )}
      </div>
    );
  };

  const renderButtonsEditor = () => {
    if (!selectedSection) return null;
    const buttons = selectedSection.buttons || [];

    const updateButton = (idx: number, patch: Partial<ButtonProps>) => {
      const next = [...buttons];
      next[idx] = { ...next[idx], ...patch };
      updateSelectedSection((sec) => ({ ...sec, buttons: next }));
    };

    const addButton = () => {
      const next: ButtonProps[] = [
        ...buttons,
        {
          id: `btn-${Date.now()}`,
          label: 'Learn More',
          href: '#contact',
          variant: 'gold',
          bgColor: '#e8bd70',
          textColor: '#281936',
        },
      ];
      updateSelectedSection((sec) => ({ ...sec, buttons: next }));
    };

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Buttons ({buttons.length})
          </p>
          <button
            type="button"
            onClick={addButton}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#3a2057] text-white rounded hover:bg-[#4e2c74]"
          >
            <Plus className="w-3.5 h-3.5" /> Add Button
          </button>
        </div>

        {buttons.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">No buttons in this section yet.</p>
        ) : (
          buttons.map((btn, idx) => (
            <div key={btn.id || idx} className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">Button #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateSelectedSection((sec) => ({
                      ...sec,
                      buttons: sec.buttons.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-xs text-red-600 hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>

              <FieldInput label="Button Text" value={btn.label} onChange={(v) => updateButton(idx, { label: v })} />

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Destination URL / Section / Page
                </label>
                <input
                  type="text"
                  value={btn.href}
                  onChange={(e) => updateButton(idx, { href: e.target.value })}
                  placeholder="#contact or /admissions or https://..."
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded bg-white"
                />
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) updateButton(idx, { href: e.target.value });
                  }}
                  className="w-full mt-1.5 px-2 py-1 text-[11px] border border-slate-200 rounded bg-white text-slate-600"
                >
                  <option value="">Quick-pick destination...</option>
                  <option value="#about">Section: Our Story (#about)</option>
                  <option value="#academics">Section: Academics (#academics)</option>
                  <option value="#facilities">Section: Campus (#facilities)</option>
                  <option value="#gallery">Section: Gallery (#gallery)</option>
                  <option value="#life">Section: School Life (#life)</option>
                  <option value="#leadership">Section: Leadership (#leadership)</option>
                  <option value="#contact">Section: Contact (#contact)</option>
                  <option value={`tel:${settings.phonePrimary}`}>Call School ({settings.phonePrimary})</option>
                  {pages.map((p) => (
                    <option key={p.id} value={p.isHomepage ? '/' : `/${p.slug}`}>
                      Page: {p.title} ({p.isHomepage ? '/' : `/${p.slug}`})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Style</label>
                  <select
                    value={btn.variant}
                    onChange={(e) => updateButton(idx, { variant: e.target.value as ButtonProps['variant'] })}
                    className="w-full px-1.5 py-1.5 text-xs border border-slate-200 rounded bg-white"
                  >
                    <option value="gold">Gold</option>
                    <option value="purple">Purple</option>
                    <option value="outline">Outline</option>
                    <option value="link">Text Link</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Background</label>
                  <input
                    type="color"
                    value={btn.bgColor || '#e8bd70'}
                    onChange={(e) => updateButton(idx, { bgColor: e.target.value })}
                    className="w-full h-7 p-0 border border-slate-200 rounded cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Text Color</label>
                  <input
                    type="color"
                    value={btn.textColor || '#281936'}
                    onChange={(e) => updateButton(idx, { textColor: e.target.value })}
                    className="w-full h-7 p-0 border border-slate-200 rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    );
  };

  const renderLayoutEditor = () => {
    if (!selectedSection) return null;
    const layout = selectedSection.layout || {};
    const updateLayout = (patch: Record<string, any>) =>
      updateSelectedSection((sec) => ({ ...sec, layout: { ...sec.layout, ...patch } }));

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-md">
          <div>
            <p className="text-xs font-semibold text-slate-800">Section Visibility</p>
            <p className="text-[11px] text-slate-500">Hide temporarily without deleting</p>
          </div>
          <button
            type="button"
            onClick={() => handleToggleVisibility(selectedSection.id)}
            className={`px-3 py-1.5 rounded text-xs font-semibold ${
              selectedSection.visible ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-800'
            }`}
          >
            {selectedSection.visible ? 'Visible' : 'Hidden'}
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Section Background Color</label>
          <div className="flex items-center gap-2 mb-2">
            <input
              type="color"
              value={layout.backgroundColor || '#faf8f4'}
              onChange={(e) => updateLayout({ backgroundColor: e.target.value })}
              className="w-9 h-8 p-0 border border-slate-200 rounded cursor-pointer"
            />
            <input
              type="text"
              value={layout.backgroundColor || ''}
              onChange={(e) => updateLayout({ backgroundColor: e.target.value })}
              className="flex-1 px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {BRAND_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => updateLayout({ backgroundColor: hex })}
                className="w-6 h-6 rounded border border-slate-300"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Default Section Text Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={layout.textColor || '#21152f'}
              onChange={(e) => updateLayout({ textColor: e.target.value })}
              className="w-9 h-8 p-0 border border-slate-200 rounded cursor-pointer"
            />
            <input
              type="text"
              value={layout.textColor || ''}
              onChange={(e) => updateLayout({ textColor: e.target.value })}
              className="flex-1 px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Top Spacing ({layout.paddingTop ?? 80}px)
            </label>
            <input
              type="range"
              min={0}
              max={180}
              step={4}
              value={layout.paddingTop ?? 80}
              onChange={(e) => updateLayout({ paddingTop: Number(e.target.value) })}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Bottom Spacing ({layout.paddingBottom ?? 80}px)
            </label>
            <input
              type="range"
              min={0}
              max={180}
              step={4}
              value={layout.paddingBottom ?? 80}
              onChange={(e) => updateLayout({ paddingBottom: Number(e.target.value) })}
              className="w-full"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Layout Orientation</label>
          <select
            value={layout.layoutVariant || 'default'}
            onChange={(e) => updateLayout({ layoutVariant: e.target.value })}
            className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded bg-white"
          >
            <option value="default">Standard Layout</option>
            <option value="reversed">Reversed Split Columns</option>
            <option value="centered">Centered Focus</option>
          </select>
        </div>

        {(selectedSection.type === 'academics' ||
          selectedSection.type === 'gallery' ||
          selectedSection.type === 'feature_cards') && (
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Grid Columns</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[2, 3, 4].map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => updateLayout({ columns: cols })}
                  className={`py-1.5 text-xs font-semibold rounded border ${
                    (layout.columns || 3) === cols
                      ? 'bg-[#3a2057] text-white border-[#3a2057]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {cols} Cols
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const canvasMaxWidth =
    device === 'mobile' ? 'max-w-[390px]' : device === 'tablet' ? 'max-w-[820px]' : 'max-w-none';

  return (
    <div className="flex flex-col h-[calc(100vh-110px)] min-h-[620px] bg-slate-100 border border-slate-200 rounded-lg overflow-hidden">
      <input
        ref={fileUploadInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
        className="hidden"
        onChange={handleDirectFileChosen}
      />

      {/* Editor Top Bar */}
      <div className="bg-slate-900 text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={activePage.id}
            onChange={(e) => onSelectPageId(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-semibold text-white"
            aria-label="Select page to edit"
          >
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                Page: {p.title} ({p.isHomepage ? '/' : `/${p.slug}`})
              </option>
            ))}
          </select>

          <div className="hidden sm:flex items-center bg-slate-800 rounded p-0.5 border border-slate-700">
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`p-1.5 rounded ${device === 'desktop' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Desktop view"
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDevice('tablet')}
              className={`p-1.5 rounded ${device === 'tablet' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Tablet view"
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`p-1.5 rounded ${device === 'mobile' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Mobile view"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={historyPast.length === 0}
              onClick={handleUndo}
              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-35"
              title="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={historyFuture.length === 0}
              onClick={handleRedo}
              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-35"
              title="Redo"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="text-[11px] text-slate-300 tabular-nums hidden md:inline">
            {saveState === 'saving'
              ? 'Saving draft...'
              : saveState === 'saved'
              ? `Draft saved at ${lastSavedAt}`
              : activePage.hasUnpublishedChanges
              ? 'Draft has unpublished changes'
              : 'Synced with live'}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={openRevisionsDrawer}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs font-medium"
          >
            <History className="w-3.5 h-3.5" /> History
          </button>
          <button
            type="button"
            onClick={handleManualSaveDraft}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs font-semibold"
          >
            <Save className="w-3.5 h-3.5" /> Save Draft
          </button>
          <button
            type="button"
            onClick={() => onOpenPreview(activePage.slug)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded text-xs font-semibold"
          >
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>
          <button
            type="button"
            disabled={!canPublish}
            onClick={handlePublishPage}
            title={!canPublish ? 'Contributors cannot publish changes directly' : 'Publish draft to public website'}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#e8bd70] hover:bg-[#dfb05c] text-[#241337] rounded text-xs font-bold disabled:opacity-40"
          >
            <Rocket className="w-3.5 h-3.5" /> Publish
          </button>
        </div>
      </div>

      {(statusMessage || errorMessage) && (
        <div
          className={`px-4 py-2 text-xs font-medium flex items-center justify-between ${
            errorMessage ? 'bg-red-600 text-white' : 'bg-emerald-700 text-white'
          }`}
        >
          <span>{errorMessage || statusMessage}</span>
          <button
            type="button"
            onClick={() => {
              setErrorMessage('');
              setStatusMessage('');
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mobile Pane Switcher */}
      <div className="lg:hidden bg-white border-b border-slate-200 grid grid-cols-3 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setMobilePane('navigator')}
          className={`py-2.5 ${mobilePane === 'navigator' ? 'bg-[#3a2057] text-white' : 'text-slate-600'}`}
        >
          Sections ({sections.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('canvas')}
          className={`py-2.5 ${mobilePane === 'canvas' ? 'bg-[#3a2057] text-white' : 'text-slate-600'}`}
        >
          Live Canvas
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('inspector')}
          className={`py-2.5 ${mobilePane === 'inspector' ? 'bg-[#3a2057] text-white' : 'text-slate-600'}`}
        >
          Inspector
        </button>
      </div>

      {/* Main 3-Pane Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Pane: Section Navigator */}
        <aside
          className={`${
            mobilePane === 'navigator' ? 'flex w-full' : 'hidden'
          } lg:flex lg:w-64 flex-col bg-white border-r border-slate-200 shrink-0`}
        >
          <div className="p-3 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Layers className="w-4 h-4 text-[#3a2057]" /> Sections
            </div>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#3a2057] hover:bg-[#4e2c74] text-white rounded text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {sections.map((sec, idx) => {
              const active = sec.id === selectedSection?.id;
              return (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => {
                    dragIndexRef.current = idx;
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropSection(idx)}
                  onClick={() => {
                    setSelectedSectionId(sec.id);
                    setMobilePane('inspector');
                  }}
                  className={`p-2 rounded border text-xs cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#f4eff8] border-[#3a2057] text-[#21152f]'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                  } ${!sec.visible ? 'opacity-55' : ''}`}
                >
                  <div className="flex items-center gap-1.5">
                    <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0 cursor-grab" />
                    <span className="font-semibold truncate flex-1">{sec.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleVisibility(sec.id);
                      }}
                      className="p-1 text-slate-500 hover:text-slate-900"
                      title={sec.visible ? 'Hide' : 'Show'}
                    >
                      {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-slate-100 text-[11px] text-slate-500">
                    <span>#{idx + 1} · {sec.type}</span>
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSection(idx, -1)}
                        className="p-0.5 hover:bg-slate-200 rounded disabled:opacity-30"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx >= sections.length - 1}
                        onClick={() => handleMoveSection(idx, 1)}
                        className="p-0.5 hover:bg-slate-200 rounded disabled:opacity-30"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateSection(sec.id)}
                        className="p-0.5 hover:bg-slate-200 rounded"
                        title="Duplicate"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {confirmDeleteSectionId === sec.id ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteSection(sec.id)}
                          className="px-1.5 py-0.5 bg-red-600 text-white rounded text-[10px] font-bold"
                        >
                          Del?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSectionId(sec.id)}
                          className="p-0.5 hover:bg-red-100 text-red-600 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Pane: Live Interactive Canvas */}
        <div
          className={`${
            mobilePane === 'canvas' ? 'flex' : 'hidden'
          } lg:flex flex-1 overflow-y-auto bg-slate-200/80 p-3 sm:p-5 justify-center`}
        >
          <div
            className={`w-full ${canvasMaxWidth} transition-all bg-white shadow-xl border border-slate-300 h-fit`}
          >
            <div className="springout-site">
              {sections.map((sec, idx) => (
                <SectionRenderer
                  key={sec.id}
                  section={sec}
                  announcements={announcements}
                  newsEvents={newsEvents}
                  editorMode
                  isSelected={sec.id === selectedSection?.id}
                  index={idx}
                  totalCount={sections.length}
                  onSelectSection={(id, focus) => {
                    setSelectedSectionId(id);
                    if (focus) setInspectorTab(focus);
                    if (window.innerWidth < 1024) setMobilePane('inspector');
                  }}
                  onMoveSection={handleMoveSection}
                  onDuplicateSection={handleDuplicateSection}
                  onToggleVisibility={handleToggleVisibility}
                  onDeleteSection={(id) => handleDeleteSection(id)}
                  onDragStart={(i) => {
                    dragIndexRef.current = i;
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(i) => handleDropSection(i)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Pane: Elementor-style Inspector */}
        <aside
          className={`${
            mobilePane === 'inspector' ? 'flex w-full' : 'hidden'
          } lg:flex lg:w-80 xl:w-96 flex-col bg-white border-l border-slate-200 shrink-0`}
        >
          <div className="p-3 border-b border-slate-200">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Editing Section</p>
            <input
              type="text"
              value={selectedSection?.name || ''}
              onChange={(e) => updateSelectedSection((sec) => ({ ...sec, name: e.target.value }))}
              className="mt-1 w-full text-sm font-semibold text-slate-900 border border-transparent hover:border-slate-200 focus:border-[#3a2057] rounded px-1.5 py-0.5 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold">
            {(
              [
                { id: 'text', label: 'Text', Icon: Type },
                { id: 'image', label: 'Images', Icon: ImageIcon },
                { id: 'buttons', label: 'Buttons', Icon: MousePointerClick },
                { id: 'layout', label: 'Layout', Icon: Layout },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setInspectorTab(id)}
                className={`py-2.5 flex flex-col items-center gap-1 border-b-2 transition-colors ${
                  inspectorTab === id
                    ? 'border-[#3a2057] text-[#3a2057] bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {inspectorTab === 'text' && renderTextEditorFields()}
            {inspectorTab === 'image' && renderImagesEditor()}
            {inspectorTab === 'buttons' && renderButtonsEditor()}
            {inspectorTab === 'layout' && renderLayoutEditor()}
          </div>
        </aside>
      </div>

      {/* Add Section Template Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Add Website Section</h3>
                <p className="text-xs text-slate-500">Choose a block or Springout section template to insert.</p>
              </div>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid sm:grid-cols-2 gap-3">
              {SECTION_CATALOG.map((tpl) => (
                <button
                  key={tpl.type}
                  type="button"
                  onClick={() => handleAddSection(tpl.type)}
                  className="text-left p-3.5 border border-slate-200 rounded-md hover:border-[#3a2057] hover:bg-[#faf7fc] transition-colors"
                >
                  <p className="text-sm font-semibold text-slate-900">{tpl.label}</p>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{tpl.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Revisions History Modal */}
      {showRevisions && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-lg w-full max-h-[80vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Version History · {activePage.title}</h3>
              <button type="button" onClick={() => setShowRevisions(false)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2.5">
              {revisions.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">No saved revisions yet.</p>
              ) : (
                revisions.map((rev) => (
                  <div key={rev.id} className="p-3 border border-slate-200 rounded-md flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        {rev.note || 'Saved Snapshot'}{' '}
                        <span className="uppercase text-[10px] text-[#56327a]">· {rev.revisionType}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {new Date(rev.createdAt).toLocaleString()} · by {rev.createdByName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRevertRevision(rev.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(mediaModalTarget)}
        userRole={userRole}
        filterType={mediaModalTarget?.filter || 'image'}
        onClose={() => setMediaModalTarget(null)}
        onSelect={(asset) => mediaModalTarget?.onPick(asset)}
      />
    </div>
  );
};

const FieldInput: React.FC<{ label: string; value: string; onChange: (val: string) => void }> = ({
  label,
  value,
  onChange,
}) => (
  <div>
    <label className="block text-[11px] font-medium text-slate-600 mb-1">{label}</label>
    <input
      type="text"
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-[#3a2057]"
    />
  </div>
);

const FieldTextarea: React.FC<{ label: string; value: string; rows?: number; onChange: (val: string) => void }> = ({
  label,
  value,
  rows = 3,
  onChange,
}) => (
  <div>
    <label className="block text-[11px] font-medium text-slate-600 mb-1">{label}</label>
    <textarea
      rows={rows}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-[#3a2057]"
    />
  </div>
);
