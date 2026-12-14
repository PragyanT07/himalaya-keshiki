import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ExternalLink,
  Eye,
  ImagePlus,
  Link2,
  Loader2,
  Pencil,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCurator } from '../context/CuratorContext';
import {
  patchMediaSlot,
  resolveMediaUrl,
  updateSiteSection,
  uploadMediaFiles,
} from '../services/api';

export const CuratorPhotoOverlay: React.FC = () => {
  const location = useLocation();
  const {
    isAuthenticated,
    sessionSource,
    photoEditMode,
    togglePhotoEditMode,
    textEditMode,
    toggleTextEditMode,
    draftStatus,
    activeSlot,
    closeSlotEditor,
    activeTextSlot,
    closeTextEditor,
    refreshAuth,
  } = useCurator();

  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [currentUrl, setCurrentUrl] = useState<string>('');
  const [urlInput, setUrlInput] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmRemoveUrl, setConfirmRemoveUrl] = useState<string | null>(null);
  const [textValues, setTextValues] = useState<Record<string, string>>({});
  const [textBusy, setTextBusy] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [textSavedMsg, setTextSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    refreshAuth();
  }, [location.pathname, refreshAuth]);

  useEffect(() => {
    if (!activeSlot) return;
    setGalleryUrls(activeSlot.galleryUrls ?? []);
    setCurrentUrl(activeSlot.currentUrl ?? '');
    setUrlInput('');
    setError(null);
    setStatusMsg(null);
    setConfirmRemoveUrl(null);
  }, [activeSlot]);

  useEffect(() => {
    if (!activeTextSlot) return;
    const init: Record<string, string> = {};
    for (const f of activeTextSlot.fields) {
      init[f.key] = f.value;
    }
    setTextValues(init);
    setTextError(null);
    setTextSavedMsg(null);
  }, [activeTextSlot]);

  if (!isAuthenticated) return null;

  const isDispatchOrDev =
    location.pathname.startsWith('/thamel-dispatch') ||
    location.pathname.startsWith('/dev-studio');

  const handleSaveText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTextSlot) return;
    setTextBusy(true);
    setTextError(null);
    setTextSavedMsg(null);
    try {
      const mergedData = {
        ...(activeTextSlot.existingData ?? {}),
        ...textValues,
      };
      await updateSiteSection(activeTextSlot.sectionKey, mergedData, activeTextSlot.label);
      activeTextSlot.onUpdated?.(mergedData);
      window.dispatchEvent(
        new CustomEvent('hk-site-content-updated', {
          detail: { key: activeTextSlot.sectionKey, data: mergedData },
        }),
      );
      setTextSavedMsg('Text updated and saved to database.');
    } catch (err) {
      setTextError(err instanceof Error ? err.message : 'Failed to save text changes');
    } finally {
      setTextBusy(false);
    }
  };

  const notifyUpdated = (result: Record<string, unknown>) => {
    activeSlot?.onUpdated?.(result);
    window.dispatchEvent(new CustomEvent('hk-media-updated', { detail: result }));
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !activeSlot) return;
    setBusy(true);
    setError(null);
    setStatusMsg('Optimizing to WebP...');
    try {
      const files = Array.from(fileList);
      const uploaded = await uploadMediaFiles(files, activeSlot.slotKind ?? 'gallery');
      const uploadedUrls = uploaded.files.map((f) => f.url);

      if (activeSlot.allowMultiple) {
        const res = await patchMediaSlot({
          targetType: activeSlot.targetType,
          targetId: activeSlot.targetId,
          action: 'append',
          galleryUrls: uploadedUrls,
          imageUrl: uploadedUrls[0],
          fieldKey: activeSlot.fieldKey,
          regionId: activeSlot.regionId,
        });
        const nextGallery = Array.isArray(res.gallery)
          ? (res.gallery as string[])
          : [...galleryUrls, ...uploadedUrls];
        setGalleryUrls(nextGallery);
        setStatusMsg(`Uploaded ${uploadedUrls.length} WebP photo(s).`);
        notifyUpdated(res);
      } else {
        const nextUrl = uploadedUrls[0];
        const res = await patchMediaSlot({
          targetType: activeSlot.targetType,
          targetId: activeSlot.targetId,
          action: 'set',
          imageUrl: nextUrl,
          fieldKey: activeSlot.fieldKey,
          regionId: activeSlot.regionId,
        });
        setCurrentUrl(nextUrl);
        setStatusMsg('Photo updated & optimized to WebP.');
        notifyUpdated(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setStatusMsg(null);
    } finally {
      setBusy(false);
    }
  };

  const handleApplyExternalUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSlot || !urlInput.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const cleanUrl = urlInput.trim();
      const res = await patchMediaSlot({
        targetType: activeSlot.targetType,
        targetId: activeSlot.targetId,
        action: activeSlot.allowMultiple ? 'append' : 'set',
        imageUrl: cleanUrl,
        fieldKey: activeSlot.fieldKey,
        regionId: activeSlot.regionId,
      });
      if (activeSlot.allowMultiple) {
        const nextGallery = Array.isArray(res.gallery)
          ? (res.gallery as string[])
          : [...galleryUrls, cleanUrl];
        setGalleryUrls(nextGallery);
      } else {
        setCurrentUrl(cleanUrl);
      }
      setUrlInput('');
      setStatusMsg('Image URL applied.');
      notifyUpdated(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply URL');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveUrl = async (targetUrl: string) => {
    if (!activeSlot) return;
    setBusy(true);
    setError(null);
    try {
      const res = await patchMediaSlot({
        targetType: activeSlot.targetType,
        targetId: activeSlot.targetId,
        action: 'remove',
        imageUrl: targetUrl,
        fieldKey: activeSlot.fieldKey,
      });
      if (activeSlot.allowMultiple) {
        const nextGallery = Array.isArray(res.gallery)
          ? (res.gallery as string[])
          : galleryUrls.filter((u) => u !== targetUrl);
        setGalleryUrls(nextGallery);
      } else {
        setCurrentUrl('');
      }
      setConfirmRemoveUrl(null);
      setStatusMsg('Photo removed.');
      notifyUpdated(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Remove failed');
    } finally {
      setBusy(false);
    }
  };

  const handleMoveSlide = async (idx: number, direction: -1 | 1) => {
    if (!activeSlot) return;
    const nextIdx = idx + direction;
    if (nextIdx < 0 || nextIdx >= galleryUrls.length) return;
    const reordered = [...galleryUrls];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(nextIdx, 0, moved);
    setBusy(true);
    setError(null);
    try {
      const res = await patchMediaSlot({
        targetType: activeSlot.targetType,
        targetId: activeSlot.targetId,
        action: 'reorder',
        galleryUrls: reordered,
      });
      setGalleryUrls(reordered);
      setStatusMsg('Gallery order saved.');
      notifyUpdated(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reorder failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSetAsCover = async (url: string) => {
    if (!activeSlot) return;
    setBusy(true);
    setError(null);
    try {
      const res = await patchMediaSlot({
        targetType: 'expedition_hero',
        targetId: activeSlot.targetId,
        action: 'set',
        imageUrl: url,
      });
      setCurrentUrl(url);
      setStatusMsg('Set as expedition cover photo.');
      notifyUpdated(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set cover');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!isDispatchOrDev && (
        <div className="fixed bottom-5 left-5 z-[85] flex flex-wrap items-center gap-1.5 rounded-xl border border-[#C69214]/40 bg-[#0A1120]/95 p-1.5 text-white shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl">
          {draftStatus === 'DRAFT' && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-amber-300">
              <Eye className="h-3.5 w-3.5" />
              DRAFT
            </span>
          )}

          <button
            type="button"
            onClick={togglePhotoEditMode}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              photoEditMode
                ? 'bg-[#D9381E] text-white shadow-[0_6px_18px_rgba(217,56,30,0.4)]'
                : 'border border-white/10 bg-white/[0.06] text-slate-200 hover:border-white/25 hover:bg-white/[0.12]'
            }`}
          >
            <Camera className={`h-3.5 w-3.5 ${photoEditMode ? 'text-white' : 'text-[#E6B85C]'}`} />
            <span>Edit Photos</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                photoEditMode ? 'bg-black/25 text-white' : 'bg-white/10 text-slate-400'
              }`}
            >
              {photoEditMode ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTextEditMode}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              textEditMode
                ? 'bg-[#C69214] text-[#080B12] shadow-[0_6px_18px_rgba(198,146,20,0.35)]'
                : 'border border-white/10 bg-white/[0.06] text-slate-200 hover:border-white/25 hover:bg-white/[0.12]'
            }`}
          >
            <Pencil className={`h-3.5 w-3.5 ${textEditMode ? 'text-[#080B12]' : 'text-[#E6B85C]'}`} />
            <span>Edit Text</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                textEditMode ? 'bg-black/15 text-[#080B12]' : 'bg-white/10 text-slate-400'
              }`}
            >
              {textEditMode ? 'ON' : 'OFF'}
            </span>
          </button>

          <Link
            to={sessionSource === 'dev' ? '/dev-studio' : '/thamel-dispatch'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#C69214]/50 hover:bg-white/[0.12] hover:text-white"
          >
            <span>{sessionSource === 'dev' ? 'Dev Studio' : 'Dispatch'}</span>
            <ExternalLink className="h-3 w-3 text-[#E6B85C]" />
          </Link>
        </div>
      )}

      {activeSlot && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#070B14]/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={activeSlot.label}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 text-[#0F1B2E] shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                  On-Site Visual Photo Manager
                </div>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-[#0F1B2E]">
                  {activeSlot.label}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeSlotEditor}
                className="rounded-md border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-[#0F1B2E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                <span>{error}</span>
                {error.toLowerCase().includes('401') || error.toLowerCase().includes('auth') ? (
                  <Link
                    to={sessionSource === 'dev' ? '/dev-studio' : '/thamel-dispatch'}
                    onClick={closeSlotEditor}
                    className="rounded bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-800"
                  >
                    Re-sign in
                  </Link>
                ) : null}
              </div>
            )}
            {statusMsg && (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                <Check className="h-4 w-4 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            {/* Drag-and-drop upload zone */}
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFilesSelected(e.dataTransfer.files);
              }}
              className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
                isDragging
                  ? 'border-[#D9381E] bg-[#FDF2F0]'
                  : 'border-slate-300 bg-slate-50 hover:border-[#0F1B2E]/40 hover:bg-slate-100/70'
              }`}
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple={Boolean(activeSlot.allowMultiple)}
                onChange={(e) => void handleFilesSelected(e.target.files)}
                className="hidden"
                disabled={busy}
              />
              {busy ? (
                <Loader2 className="h-8 w-8 animate-spin text-[#D9381E]" />
              ) : (
                <Upload className="h-8 w-8 text-[#D9381E]" />
              )}
              <div className="mt-2.5 text-sm font-semibold text-[#0F1B2E]">
                {activeSlot.allowMultiple
                  ? 'Drag & drop photos or click to upload (auto-WebP)'
                  : 'Drag & drop a photo or click to upload (auto-WebP)'}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                JPEG, PNG, WEBP, or AVIF up to 15 MB · Automatically rotated & optimized
              </div>
            </label>

            {/* Paste External URL */}
            <form onSubmit={handleApplyExternalUrl} className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Or paste an external image URL (https://...)"
                  className="w-full rounded-md border border-slate-200 py-2 pl-9 pr-3 text-sm text-[#0F1B2E] outline-none focus:border-[#0F1B2E]"
                />
              </div>
              <button
                type="submit"
                disabled={busy || !urlInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0F1B2E] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-50"
              >
                <ImagePlus className="h-4 w-4" />
                <span>{activeSlot.allowMultiple ? 'Add URL' : 'Apply URL'}</span>
              </button>
            </form>

            {/* Single Image Preview & Delete */}
            {!activeSlot.allowMultiple && currentUrl && (
              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Current Photo
                  </span>
                  {confirmRemoveUrl === currentUrl ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleRemoveUrl(currentUrl)}
                        disabled={busy}
                        className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        Confirm Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveUrl(null)}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveUrl(currentUrl)}
                      className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <div className="mt-2.5 aspect-[16/9] w-full overflow-hidden rounded-md bg-slate-200">
                  <img
                    src={resolveMediaUrl(currentUrl)}
                    alt={activeSlot.label}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            )}

            {/* Multi-Photo Gallery Manager */}
            {activeSlot.allowMultiple && (
              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Gallery Slides ({galleryUrls.length})
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {galleryUrls.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="overflow-hidden rounded-md border border-slate-200 bg-slate-50"
                    >
                      <div className="relative aspect-[16/10] bg-slate-200">
                        <img
                          src={resolveMediaUrl(url)}
                          alt={`Slide ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        {activeSlot.targetType === 'expedition_gallery' && currentUrl === url && (
                          <span className="absolute left-2 top-2 rounded bg-[#D9381E] px-2 py-0.5 text-[11px] font-semibold text-white">
                            Cover
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1.5 p-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleMoveSlide(idx, -1)}
                            disabled={busy || idx === 0}
                            title="Move earlier"
                            className="rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleMoveSlide(idx, 1)}
                            disabled={busy || idx === galleryUrls.length - 1}
                            title="Move later"
                            className="rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          {activeSlot.targetType === 'expedition_gallery' && (
                            <button
                              type="button"
                              onClick={() => void handleSetAsCover(url)}
                              disabled={busy || currentUrl === url}
                              title="Set as Cover"
                              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-[#0F1B2E] hover:bg-slate-100 disabled:opacity-40"
                            >
                              <Star className="h-3 w-3 text-[#C69214]" />
                              <span>Cover</span>
                            </button>
                          )}
                        </div>

                        {confirmRemoveUrl === url ? (
                          <button
                            type="button"
                            onClick={() => void handleRemoveUrl(url)}
                            disabled={busy}
                            className="rounded bg-rose-600 px-2 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveUrl(url)}
                            disabled={busy}
                            className="rounded p-1.5 text-rose-600 hover:bg-rose-100"
                            title="Delete slide"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTextSlot && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#070B14]/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={activeTextSlot.label}
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 text-[#0F1B2E] shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A6B16]">
                  On-Site Text Editor
                </div>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-[#0F1B2E]">
                  {activeTextSlot.label}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeTextEditor}
                className="rounded-md border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-[#0F1B2E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {textError && (
              <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                {textError}
              </div>
            )}
            {textSavedMsg && (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                <Check className="h-4 w-4 shrink-0" />
                <span>{textSavedMsg}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleSaveText(e)} className="mt-5 space-y-4">
              {activeTextSlot.fields.map((field) => (
                <div key={field.key}>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    {field.label}
                  </label>
                  {field.multiline ? (
                    <textarea
                      rows={3}
                      value={textValues[field.key] ?? ''}
                      onChange={(e) =>
                        setTextValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#D9381E] focus:outline-none"
                    />
                  ) : (
                    <input
                      type="text"
                      value={textValues[field.key] ?? ''}
                      onChange={(e) =>
                        setTextValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#D9381E] focus:outline-none"
                    />
                  )}
                </div>
              ))}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={closeTextEditor}
                  className="rounded-md border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={textBusy}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#D9381E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
                >
                  {textBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
