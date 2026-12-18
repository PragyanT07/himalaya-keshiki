import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  Check,
  ExternalLink,
  Globe,
  ImagePlus,
  Loader2,
  Mountain,
  Save,
  Search,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useCurator } from '../../context/CuratorContext';
import {
  patchMediaSlot,
  resolveMediaUrl,
  updateFullExpedition,
  updateSiteSection,
  uploadMediaFiles,
} from '../../services/api';
import type { CatalogCategoryRecord, Expedition, SiteSectionRecord } from '../../types/api';
import { handleImageError, isCustomPhotoUrl } from '../../utils/media';
import { usdToJpy } from '../../utils/pricing';

interface LivePageEditorPanelProps {
  expeditions: Expedition[];
  siteSections: SiteSectionRecord[];
  categories: CatalogCategoryRecord[];
  onRefreshExpeditions: () => Promise<void>;
  onRefreshSections: () => Promise<void>;
  onToast: (msg: string) => void;
}

type LiveSubTab = 'dossier' | 'sections' | 'regions';

const DEFAULT_REGION_SLUGS = [
  { slug: 'everest', name: 'Everest / Khumbu' },
  { slug: 'annapurna', name: 'Annapurna Trek' },
  { slug: 'langtang', name: 'Langtang Valley' },
  { slug: 'manaslu', name: 'Manaslu Circuit' },
  { slug: 'upper-mustang', name: 'Upper Mustang' },
  { slug: 'dolpo', name: 'Dolpo' },
  { slug: 'kanchenjunga', name: 'Kanchenjunga' },
  { slug: 'makalu-barun', name: 'Makalu Barun' },
  { slug: 'dhaulagiri', name: 'Dhaulagiri' },
];

export const LivePageEditorPanel: React.FC<LivePageEditorPanelProps> = ({
  expeditions,
  siteSections,
  categories,
  onRefreshExpeditions,
  onRefreshSections,
  onToast,
}) => {
  const navigate = useNavigate();
  const { setPhotoEditMode, setTextEditMode } = useCurator();

  const [subTab, setSubTab] = useState<LiveSubTab>('dossier');
  const [dossierQuery, setDossierQuery] = useState('');
  const [selectedExpId, setSelectedExpId] = useState<string>(expeditions[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedExp =
    expeditions.find((e) => e.id === selectedExpId) ?? expeditions[0] ?? null;

  // Dossier live fields
  const [titleEn, setTitleEn] = useState('');
  const [titleJa, setTitleJa] = useState('');
  const [subtitleEn, setSubtitleEn] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [heroImage, setHeroImage] = useState('');
  const [gallery, setGallery] = useState<string[]>([]);
  const [basePriceUsd, setBasePriceUsd] = useState(1490);
  const [durationDays, setDurationDays] = useState(14);
  const [maxAltitudeM, setMaxAltitudeM] = useState(5545);

  useEffect(() => {
    if (!selectedExp) return;
    setSelectedExpId(selectedExp.id);
    setTitleEn(selectedExp.title.en);
    setTitleJa(selectedExp.title.ja);
    setSubtitleEn(selectedExp.subtitle.en);
    setSummaryEn(selectedExp.overview.en);
    setHeroImage(selectedExp.heroImage);
    setGallery(selectedExp.galleryImages ?? []);
    setBasePriceUsd(selectedExp.pricingTiers[0]?.priceUsd ?? 1490);
    setDurationDays(selectedExp.durationDays);
    setMaxAltitudeM(selectedExp.maxAltitudeM);
  }, [selectedExp]);

  // Section live fields
  const [selectedSectionKey, setSelectedSectionKey] = useState<string>(
    siteSections[0]?.key ?? 'hero',
  );
  const activeSection =
    siteSections.find((s) => s.key === selectedSectionKey) ?? siteSections[0] ?? null;
  const [sectionData, setSectionData] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (activeSection) {
      setSectionData({ ...activeSection.data });
    }
  }, [activeSection]);

  const regionImagesSection = siteSections.find((s) => s.key === 'regions_images');
  const regionImagesMap =
    (regionImagesSection?.data?.regionImages as Record<string, string> | undefined) ?? {};

  const regionList =
    categories.length > 0
      ? categories.map((c) => ({ slug: c.slug, name: c.nameEn.replace(/\bMassif\b/gi, 'Trek') }))
      : DEFAULT_REGION_SLUGS;

  const handleUploadExpHero = async (files: FileList | null) => {
    if (!files || files.length === 0 || !selectedExp) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadMediaFiles(Array.from(files), 'hero');
      const nextUrl = uploaded.files[0]?.url;
      if (nextUrl) {
        await patchMediaSlot({
          targetType: 'expedition_hero',
          targetId: selectedExp.slug,
          action: 'set',
          imageUrl: nextUrl,
        });
        setHeroImage(nextUrl);
        await onRefreshExpeditions();
        onToast(`Updated Hero photo for "${selectedExp.title.en}"`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadExpGallery = async (files: FileList | null) => {
    if (!files || files.length === 0 || !selectedExp) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadMediaFiles(Array.from(files), 'gallery');
      const urls = uploaded.files.map((f) => f.url);
      if (urls.length > 0) {
        const res = await patchMediaSlot({
          targetType: 'expedition_gallery',
          targetId: selectedExp.slug,
          action: 'append',
          galleryUrls: urls,
          imageUrl: urls[0],
        });
        if (Array.isArray(res.gallery)) setGallery(res.gallery as string[]);
        await onRefreshExpeditions();
        onToast(`Added ${urls.length} gallery photo(s)`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gallery upload failed');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveGalleryPhoto = async (url: string) => {
    if (!selectedExp) return;
    setBusy(true);
    setError(null);
    try {
      const res = await patchMediaSlot({
        targetType: 'expedition_gallery',
        targetId: selectedExp.slug,
        action: 'remove',
        imageUrl: url,
      });
      if (Array.isArray(res.gallery)) setGallery(res.gallery as string[]);
      await onRefreshExpeditions();
      onToast('Removed gallery photo');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Remove failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDossierChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExp) return;
    setBusy(true);
    setError(null);
    try {
      await updateFullExpedition(selectedExp.id, {
        titleEn,
        titleJa,
        subtitleEn,
        summaryEn,
        heroImage,
        basePriceUsd,
        basePriceJpy: usdToJpy(basePriceUsd),
        durationDays,
        maxAltitudeM,
      });
      await onRefreshExpeditions();
      onToast(`Saved & synced "${titleEn}" to live dossier and Admin/Dev catalog!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save dossier');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadSectionPhoto = async (files: FileList | null) => {
    if (!files || files.length === 0 || !activeSection) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadMediaFiles(Array.from(files), 'hero');
      const nextUrl = uploaded.files[0]?.url;
      if (nextUrl) {
        const res = await patchMediaSlot({
          targetType: 'site_section',
          targetId: activeSection.key,
          fieldKey: 'imageUrl',
          action: 'set',
          imageUrl: nextUrl,
        });
        if (res.data && typeof res.data === 'object') {
          setSectionData(res.data as Record<string, unknown>);
        }
        await onRefreshSections();
        onToast(`Updated photo for "${activeSection.label}"`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadRegionPhoto = async (regionSlug: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadMediaFiles(Array.from(files), 'card');
      const nextUrl = uploaded.files[0]?.url;
      if (nextUrl) {
        await patchMediaSlot({
          targetType: 'site_section',
          targetId: 'regions_images',
          fieldKey: `regionImages.${regionSlug}`,
          action: 'set',
          imageUrl: nextUrl,
        });
        await onRefreshSections();
        onToast(`Updated region cover photo for "${regionSlug}"`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#0F1B2E]">
            Edit Live Page (Photos &amp; Text)
          </h2>
          <p className="text-[13px] text-slate-500">
            Upload photos and edit live text directly here—changes immediately sync to the public site and your Admin/Dev Dossiers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setPhotoEditMode(true);
            setTextEditMode(true);
            navigate(selectedExp && subTab === 'dossier' ? `/trek/${selectedExp.slug}` : '/');
          }}
          className="inline-flex items-center gap-2 rounded-md bg-[#0E1729] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#D9381E]"
        >
          <Camera className="h-4 w-4 text-[#E6B85C]" />
          <span>Open On-Site Visual Editor</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-2 shadow-sm">
        <button
          type="button"
          onClick={() => setSubTab('dossier')}
          className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
            subTab === 'dossier' ? 'bg-[#D9381E] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Mountain className="h-3.5 w-3.5" />
          <span>Expedition / Tour / Activity Dossiers ({expeditions.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('sections')}
          className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
            subTab === 'sections' ? 'bg-[#D9381E] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Type className="h-3.5 w-3.5" />
          <span>Homepage &amp; Global Sections ({siteSections.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('regions')}
          className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
            subTab === 'regions' ? 'bg-[#D9381E] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          <span>Region Cover Photos ({regionList.length})</span>
        </button>
      </div>

      {/* SubTab 1: Live Expedition / Dossier Editor */}
      {subTab === 'dossier' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          {!selectedExp ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No expeditions found yet. Upload PDFs or create an offering first.
            </div>
          ) : (
            <form onSubmit={(e) => void handleSaveDossierChanges(e)} className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="min-w-[260px] flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Select Live Offering to Edit
                    </label>
                    <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1">
                      <Search className="h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={dossierQuery}
                        onChange={(e) => setDossierQuery(e.target.value)}
                        placeholder="Filter offerings..."
                        className="w-40 bg-transparent text-xs text-[#0F1B2E] placeholder:text-slate-400 focus:outline-none"
                      />
                      {dossierQuery && (
                        <button
                          type="button"
                          onClick={() => setDossierQuery('')}
                          aria-label="Clear offering filter"
                          className="text-slate-400 hover:text-[#0F1B2E]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <select
                    value={selectedExp.id}
                    onChange={(e) => setSelectedExpId(e.target.value)}
                    className="w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold text-[#0F1B2E]"
                  >
                    {expeditions
                      .filter((exp) => {
                        const q = dossierQuery.trim().toLowerCase();
                        if (!q) return true;
                        return `${exp.title.en} ${exp.title.ja} ${exp.slug} ${exp.navGroup ?? ''}`
                          .toLowerCase()
                          .includes(q);
                      })
                      .map((exp) => (
                        <option key={exp.id} value={exp.id}>
                          {exp.title.en} ({exp.navGroup || 'Trekking'})
                        </option>
                      ))}
                  </select>
                </div>

                <a
                  href={`/trek/${selectedExp.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#0F1B2E] hover:bg-slate-50"
                >
                  <span>View Live Dossier</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {/* Hero Photo & Gallery Upload */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Hero Cover Photo
                  </label>
                  <div className="relative h-48 overflow-hidden rounded-lg border border-slate-200 bg-[#0E1729]">
                    {isCustomPhotoUrl(heroImage) ? (
                      <img
                        src={resolveMediaUrl(heroImage)}
                        alt={titleEn}
                        onError={handleImageError}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        No custom photo yet
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0E1729] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#D9381E]">
                      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      <span>Upload New Hero Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handleUploadExpHero(e.target.files)}
                      />
                    </label>
                    <input
                      type="text"
                      value={heroImage}
                      onChange={(e) => setHeroImage(e.target.value)}
                      placeholder="/uploads/... or https://..."
                      className="min-w-[180px] flex-1 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-3 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Dossier Photo Gallery ({gallery.length})
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F1B2E] hover:bg-slate-100">
                      <ImagePlus className="h-3.5 w-3.5 text-[#D9381E]" />
                      <span>Add Gallery Photos</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handleUploadExpGallery(e.target.files)}
                      />
                    </label>
                  </div>

                  {gallery.length === 0 ? (
                    <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] text-xs text-slate-500">
                      Upload multiple photos to build the dossier slide presentation.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {gallery.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative h-24 overflow-hidden rounded-md border border-slate-200 bg-slate-100"
                        >
                          <img
                            src={resolveMediaUrl(url)}
                            alt={`Slide ${idx + 1}`}
                            onError={handleImageError}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => void handleRemoveGalleryPhoto(url)}
                            className="absolute right-1.5 top-1.5 rounded bg-rose-600/90 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                            title="Remove photo"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Live Text & Metrics */}
              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600">Title (EN)</label>
                  <input
                    type="text"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">Title (JA)</label>
                  <input
                    type="text"
                    value={titleJa}
                    onChange={(e) => setTitleJa(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600">Subtitle (EN)</label>
                  <input
                    type="text"
                    value={subtitleEn}
                    onChange={(e) => setSubtitleEn(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600">Overview (EN)</label>
                  <textarea
                    rows={4}
                    value={summaryEn}
                    onChange={(e) => setSummaryEn(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600">Solo Price ($)</label>
                    <input
                      type="number"
                      value={basePriceUsd}
                      onChange={(e) => setBasePriceUsd(Number(e.target.value))}
                      className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">Days</label>
                    <input
                      type="number"
                      value={durationDays}
                      onChange={(e) => setDurationDays(Number(e.target.value))}
                      className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">Max Alt (m)</label>
                    <input
                      type="number"
                      value={maxAltitudeM}
                      onChange={(e) => setMaxAltitudeM(Number(e.target.value))}
                      className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-4">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  <span>Save &amp; Sync Live Dossier</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* SubTab 2: Homepage & Global Sections */}
      {subTab === 'sections' && activeSection && (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="min-w-[260px] flex-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Select Homepage / Global Section
              </label>
              <select
                value={activeSection.key}
                onChange={(e) => setSelectedSectionKey(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold text-[#0F1B2E]"
              >
                {siteSections.map((sec) => (
                  <option key={sec.key} value={sec.key}>
                    {sec.label} ({sec.key})
                  </option>
                ))}
              </select>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#0E1729] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#D9381E]">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Section Photo</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleUploadSectionPhoto(e.target.files)}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Object.entries(sectionData)
              .filter(([, v]) => typeof v === 'string' || typeof v === 'number')
              .map(([k, v]) => (
                <div key={k} className={String(v).length > 80 ? 'sm:col-span-2' : ''}>
                  <label className="block text-xs font-semibold text-slate-600">{k}</label>
                  {String(v).length > 80 ? (
                    <textarea
                      rows={3}
                      value={String(v)}
                      onChange={(e) =>
                        setSectionData((prev) => ({ ...prev, [k]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                    />
                  ) : (
                    <input
                      type="text"
                      value={String(v)}
                      onChange={(e) =>
                        setSectionData((prev) => ({ ...prev, [k]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                    />
                  )}
                </div>
              ))}
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await updateSiteSection(activeSection.key, sectionData, activeSection.label);
                  window.dispatchEvent(
                    new CustomEvent('hk-site-content-updated', {
                      detail: { key: activeSection.key, data: sectionData },
                    }),
                  );
                  await onRefreshSections();
                  onToast(`Saved "${activeSection.label}" to live site!`);
                } finally {
                  setBusy(false);
                }
              }}
              className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C]"
            >
              <Check className="h-4 w-4" />
              <span>Save Section to Live Site</span>
            </button>
          </div>
        </div>
      )}

      {/* SubTab 3: 9 Region Cover Photos */}
      {subTab === 'regions' && (
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
          {regionList.map((reg) => {
            const img = regionImagesMap[reg.slug];
            return (
              <div
                key={reg.slug}
                className="overflow-hidden rounded-lg border border-slate-200 bg-[#F8FAFC]"
              >
                <div className="h-36 bg-[#0E1729]">
                  {isCustomPhotoUrl(img) ? (
                    <img
                      src={resolveMediaUrl(img)}
                      alt={reg.name}
                      onError={handleImageError}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      {reg.name} (No photo)
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="truncate text-sm font-semibold text-[#0F1B2E]">{reg.name}</div>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#0E1729] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#D9381E]">
                    <Upload className="h-3 w-3" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleUploadRegionPhoto(reg.slug, e.target.files)}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
