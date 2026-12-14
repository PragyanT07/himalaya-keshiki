import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, ExternalLink, Plus, Save, Trash2, X } from 'lucide-react';
import { fetchDispatchCategories, updateFullExpedition } from '../../services/api';
import type { CatalogCategoryRecord, Expedition } from '../../types/api';

interface ExpeditionFullEditorModalProps {
  expedition: Expedition | null;
  onClose: () => void;
  onSaved: (updated: Expedition) => void;
}

type EditorTab = 'core' | 'glance' | 'editorial' | 'itinerary' | 'logistics';

export const ExpeditionFullEditorModal: React.FC<ExpeditionFullEditorModalProps> = ({
  expedition,
  onClose,
  onSaved,
}) => {
  const [tab, setTab] = useState<EditorTab>('core');
  const [saving, setSaving] = useState(false);

  const [titleEn, setTitleEn] = useState(expedition?.title.en ?? '');
  const [titleJa, setTitleJa] = useState(expedition?.title.ja ?? '');
  const [subtitleEn, setSubtitleEn] = useState(expedition?.subtitle.en ?? '');
  const [summaryEn, setSummaryEn] = useState(expedition?.overview.en ?? '');
  const [regionId, setRegionId] = useState<string>(expedition?.region ?? 'everest');
  const [category, setCategory] = useState(expedition?.category ?? 'trekking');
  const [navGroup, setNavGroup] = useState<'Trekking in Nepal' | 'Activities' | 'Tour'>(() => {
    const ng = expedition?.navGroup ?? 'Trekking in Nepal';
    if (ng === 'Activities') return 'Activities';
    if (
      ng === 'Tour' ||
      expedition?.category === 'overland-jeep' ||
      expedition?.category === 'mountain-flight' ||
      expedition?.category === 'cultural-heritage'
    ) {
      return 'Tour';
    }
    return 'Trekking in Nepal';
  });
  const [categories, setCategories] = useState<CatalogCategoryRecord[]>([]);

  useEffect(() => {
    fetchDispatchCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>(
    expedition?.status ?? 'PUBLISHED',
  );
  const [basePriceUsd, setBasePriceUsd] = useState(
    expedition?.pricingTiers[0]?.priceUsd ?? 1490,
  );
  const [durationDays, setDurationDays] = useState(expedition?.durationDays ?? 14);
  const [maxAltitudeM, setMaxAltitudeM] = useState(expedition?.maxAltitudeM ?? 5545);
  const [heroImage, setHeroImage] = useState(expedition?.heroImage ?? '');

  const [atAGlance, setAtAGlance] = useState(expedition?.atAGlance ?? []);
  const [highlights, setHighlights] = useState(
    (expedition?.highlights ?? []).map((h) => h.en),
  );
  const [editorialSections, setEditorialSections] = useState(
    expedition?.editorialSections ?? [],
  );
  const [itinerary, setItinerary] = useState(expedition?.itinerary ?? []);
  const [inclusions, setInclusions] = useState(
    (expedition?.includes ?? []).map((i) => i.en),
  );
  const [exclusions, setExclusions] = useState(
    (expedition?.excludes ?? []).map((e) => e.en),
  );
  const [packingIntro, setPackingIntro] = useState(expedition?.packingIntro ?? '');
  const [packingChecklist, setPackingChecklist] = useState(
    expedition?.packingChecklist ?? [],
  );
  const [isFeatured, setIsFeatured] = useState(expedition?.isFeatured ?? true);
  const [sortOrder, setSortOrder] = useState(expedition?.sortOrder ?? 1);
  const [faqs, setFaqs] = useState(expedition?.faqs ?? []);

  if (!expedition) return null;

  const moveItineraryItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= itinerary.length) return;
    const copy = [...itinerary];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setItinerary(copy.map((item, i) => ({ ...item, day: i + 1 })));
  };

  const saveWithStatus = async (nextStatus: 'DRAFT' | 'PUBLISHED') => {
    setSaving(true);
    try {
      setStatus(nextStatus);
      const updated = await updateFullExpedition(expedition.id, {
        titleEn,
        titleJa,
        subtitleEn,
        summaryEn,
        regionId,
        category,
        navGroup,
        status: nextStatus,
        basePriceUsd,
        durationDays,
        maxAltitudeM,
        heroImage,
        atAGlance,
        highlights: highlights.map((text) => ({ ja: text, en: text })),
        editorialSections,
        itinerary,
        inclusions: inclusions.map((text) => ({ ja: text, en: text })),
        exclusions: exclusions.map((text) => ({ ja: text, en: text })),
        packingIntro: packingIntro.trim() || undefined,
        packingChecklist,
        isFeatured,
        sortOrder,
        faqs,
      });
      onSaved(updated);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleCopyEnToJa = () => {
    if (!titleJa.trim() && titleEn.trim()) {
      setTitleJa(titleEn.trim());
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveWithStatus(status);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B111E]/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${expedition.title.en}`}
    >
      <form
        onSubmit={(e) => void handleSave(e)}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white text-[#0F1B2E] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#0E1729] px-6 py-4 text-white">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#E6B85C]">
              Full Dossier CMS Editor
            </div>
            <h2 className="font-serif text-xl font-medium">{expedition.title.en}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="rounded-md border border-white/15 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-[#F8FAFC] px-6 py-2">
          {(
            [
              ['core', 'Core & Placement'],
              ['glance', `At a Glance (${atAGlance.length})`],
              ['editorial', `Editorial & Highlights (${editorialSections.length})`],
              ['itinerary', `Itinerary (${itinerary.length})`],
              ['logistics', 'Inclusions, Packing & FAQs'],
            ] as Array<[EditorTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === id
                  ? 'bg-[#0E1729] text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {tab === 'core' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">Title (EN)</label>
                <input
                  required
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Title (JA)</label>
                <input
                  required
                  type="text"
                  value={titleJa}
                  onChange={(e) => setTitleJa(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">Subtitle (EN)</label>
                <input
                  required
                  type="text"
                  value={subtitleEn}
                  onChange={(e) => setSubtitleEn(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                />
              </div>
              {/* 3-Way Section Placement: Trek vs Activities vs Tour */}
              <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Section Placement (Navbar &amp; Admin Group)
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'Trekking in Nepal', label: 'Trek', desc: 'Massifs & trekking routes' },
                      { id: 'Activities', label: 'Activities', desc: 'Climbing & alpine skills' },
                      { id: 'Tour', label: 'Tour', desc: 'Jeep, flight & cultural tours' },
                    ] as const
                  ).map((opt) => {
                    const active = navGroup === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setNavGroup(opt.id);
                          if (opt.id === 'Trekking in Nepal') {
                            setCategory('trekking');
                          } else if (opt.id === 'Activities') {
                            if (category === 'trekking') setCategory('peak-climbing');
                          } else {
                            if (category === 'trekking' || category === 'peak-climbing') {
                              setCategory('overland-jeep');
                            }
                          }
                        }}
                        className={`rounded-md border px-3 py-2.5 text-left transition-all ${
                          active
                            ? 'border-[#D9381E] bg-[#FDF2F0] text-[#0F1B2E] shadow-sm'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <div className={`text-sm font-semibold ${active ? 'text-[#D9381E]' : ''}`}>
                          {opt.label}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Conditional Sub-Classification: Massifs ONLY inside Treks */}
                {navGroup === 'Trekking in Nepal' ? (
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-slate-600">
                      Trek Corridor / Massif (Only for Treks)
                    </label>
                    <select
                      value={regionId}
                      onChange={(e) => setRegionId(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium"
                    >
                      {categories.filter((c) => c.groupType === 'trekking-massif').length === 0 ? (
                        <>
                          <option value="everest">Everest / Khumbu</option>
                          <option value="annapurna">Annapurna Trek</option>
                          <option value="langtang">Langtang Valley</option>
                          <option value="manaslu">Manaslu &amp; Mustang</option>
                          <option value="kanchenjunga">Kanchenjunga &amp; Makalu</option>
                          <option value="dhaulagiri">Dhaulagiri &amp; Dolpo</option>
                        </>
                      ) : (
                        categories
                          .filter((c) => c.groupType === 'trekking-massif')
                          .map((cat) => (
                            <option key={cat.id} value={cat.slug}>
                              {cat.nameEn.replace(/\bMassif\b/gi, 'Trek')} ({cat.nameJa})
                            </option>
                          ))
                      )}
                    </select>
                  </div>
                ) : (
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-slate-600">
                      {navGroup === 'Activities' ? 'Activity Type' : 'Tour Category'}
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium"
                    >
                      {navGroup === 'Activities' ? (
                        <>
                          <option value="peak-climbing">Peak Climbing (6,000m+)</option>
                          <option value="teahouse-trekking">Teahouse Experience</option>
                          <option value="alpine-expedition">Technical Alpine Ascent</option>
                        </>
                      ) : (
                        <>
                          <option value="overland-jeep">Overland &amp; 4WD Jeep Tour</option>
                          <option value="mountain-flight">Scenic Mountain Flight / Helicopter</option>
                          <option value="cultural-heritage">Cultural, Heritage &amp; Wildlife</option>
                        </>
                      )}
                      {categories
                        .filter((c) => c.groupType === 'activity-category')
                        .map((cat) => (
                          <option key={cat.id} value={cat.slug}>
                            {cat.nameEn} ({cat.nameJa})
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold"
                >
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="DRAFT">DRAFT</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Base Solo Price (USD)
                </label>
                <input
                  type="number"
                  value={basePriceUsd}
                  onChange={(e) => setBasePriceUsd(Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Duration (Days)</label>
                <input
                  type="number"
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[#D9381E]"
                  />
                  <span>Featured Offering</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <label className="text-xs font-medium text-slate-600">Sort</label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-20 rounded-md border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Max Altitude (m)
                </label>
                <input
                  type="number"
                  value={maxAltitudeM}
                  onChange={(e) => setMaxAltitudeM(Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">
                  Hero Image URL (or /uploads/... path)
                </label>
                <input
                  type="text"
                  value={heroImage}
                  onChange={(e) => setHeroImage(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">Overview Summary</label>
                <textarea
                  rows={3}
                  value={summaryEn}
                  onChange={(e) => setSummaryEn(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {tab === 'glance' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Custom At-a-Glance Pairs</span>
                <button
                  type="button"
                  onClick={() => setAtAGlance([...atAGlance, { label: '', value: '' }])}
                  className="inline-flex items-center gap-1 rounded-md bg-[#0E1729] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Pair
                </button>
              </div>
              {atAGlance.map((row, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Label (e.g. Aircraft Type)"
                    value={row.label}
                    onChange={(e) =>
                      setAtAGlance(
                        atAGlance.map((r, idx) =>
                          idx === i ? { ...r, label: e.target.value } : r,
                        ),
                      )
                    }
                    className="w-48 rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Value"
                    value={row.value}
                    onChange={(e) =>
                      setAtAGlance(
                        atAGlance.map((r, idx) =>
                          idx === i ? { ...r, value: e.target.value } : r,
                        ),
                      )
                    }
                    className="flex-1 rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setAtAGlance(atAGlance.filter((_, idx) => idx !== i))}
                    className="p-1.5 text-slate-400 hover:text-[#D9381E]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'editorial' && (
            <div className="space-y-6">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Highlights</span>
                  <button
                    type="button"
                    onClick={() => setHighlights([...highlights, ''])}
                    className="inline-flex items-center gap-1 rounded-md bg-[#0E1729] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Highlight
                  </button>
                </div>
                {highlights.map((hl, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      type="text"
                      value={hl}
                      onChange={(e) =>
                        setHighlights(highlights.map((v, idx) => (idx === i ? e.target.value : v)))
                      }
                      className="flex-1 rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setHighlights(highlights.filter((_, idx) => idx !== i))}
                      className="p-1.5 text-slate-400 hover:text-[#D9381E]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Editorial Sections</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditorialSections([...editorialSections, { heading: '', body: '' }])
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-[#0E1729] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Section
                  </button>
                </div>
                {editorialSections.map((sec, i) => (
                  <div key={i} className="space-y-2 rounded-md border border-slate-200 bg-[#F8FAFC] p-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Section Heading"
                        value={sec.heading}
                        onChange={(e) =>
                          setEditorialSections(
                            editorialSections.map((s, idx) =>
                              idx === i ? { ...s, heading: e.target.value } : s,
                            ),
                          )
                        }
                        className="flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditorialSections(editorialSections.filter((_, idx) => idx !== i))
                        }
                        className="p-1.5 text-slate-400 hover:text-[#D9381E]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      placeholder="Section Narrative"
                      value={sec.body}
                      onChange={(e) =>
                        setEditorialSections(
                          editorialSections.map((s, idx) =>
                            idx === i ? { ...s, body: e.target.value } : s,
                          ),
                        )
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'itinerary' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Itinerary Days / Time Slots</span>
                <button
                  type="button"
                  onClick={() =>
                    setItinerary([
                      ...itinerary,
                      {
                        day: itinerary.length + 1,
                        title: { ja: `Day ${itinerary.length + 1}`, en: `Day ${itinerary.length + 1}` },
                        fromTo: { ja: '', en: '' },
                        walkingHours: '5 hrs',
                        distanceKm: 10,
                        ascentM: 300,
                        descentM: 150,
                        sleepAltitudeM: 3400,
                        meals: 'B·L·D',
                        summary: { ja: '', en: '' },
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-md bg-[#0E1729] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Day / Slot
                </button>
              </div>
              {itinerary.map((day, i) => (
                <div key={i} className="space-y-2 rounded-md border border-slate-200 bg-[#F8FAFC] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#0E1729] px-2 py-0.5 text-xs font-semibold text-white">
                      #{day.day}
                    </span>
                    <input
                      type="text"
                      placeholder="Optional Time Slot (e.g. 05:15 AM - 05:45 AM)"
                      value={day.timeSlot ?? ''}
                      onChange={(e) =>
                        setItinerary(
                          itinerary.map((d, idx) =>
                            idx === i ? { ...d, timeSlot: e.target.value || undefined } : d,
                          ),
                        )
                      }
                      className="w-52 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs"
                    />
                    <input
                      type="text"
                      value={day.title.en}
                      onChange={(e) =>
                        setItinerary(
                          itinerary.map((d, idx) =>
                            idx === i
                              ? { ...d, title: { ...d.title, en: e.target.value, ja: e.target.value } }
                              : d,
                          ),
                        )
                      }
                      className="flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-sm font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => moveItineraryItem(i, -1)}
                      className="p-1 text-slate-500 hover:text-[#0F1B2E]"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItineraryItem(i, 1)}
                      className="p-1 text-slate-500 hover:text-[#0F1B2E]"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setItinerary(
                          itinerary
                            .filter((_, idx) => idx !== i)
                            .map((d, n) => ({ ...d, day: n + 1 })),
                        )
                      }
                      className="p-1 text-slate-400 hover:text-[#D9381E]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={day.summary.en}
                    onChange={(e) =>
                      setItinerary(
                        itinerary.map((d, idx) =>
                          idx === i
                            ? {
                                ...d,
                                summary: { ...d.summary, en: e.target.value, ja: e.target.value },
                              }
                            : d,
                        ),
                      )
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />

                  {/* Nested Sub-Stops / Excursions Editor */}
                  <div className="space-y-1.5 border-t border-slate-200/70 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Sub-Stops ({day.subItems?.length ?? 0})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setItinerary(
                            itinerary.map((d, idx) =>
                              idx === i
                                ? {
                                    ...d,
                                    subItems: [...(d.subItems ?? []), { title: '', detail: '' }],
                                  }
                                : d,
                            ),
                          )
                        }
                        className="text-[11px] font-semibold text-[#D9381E]"
                      >
                        + Add Sub-Stop
                      </button>
                    </div>
                    {(day.subItems ?? []).map((sub, sIdx) => (
                      <div key={sIdx} className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="Stop title"
                          value={sub.title}
                          onChange={(e) =>
                            setItinerary(
                              itinerary.map((d, idx) =>
                                idx === i
                                  ? {
                                      ...d,
                                      subItems: (d.subItems ?? []).map((s, si) =>
                                        si === sIdx ? { ...s, title: e.target.value } : s,
                                      ),
                                    }
                                  : d,
                              ),
                            )
                          }
                          className="w-40 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          placeholder="Stop detail"
                          value={sub.detail}
                          onChange={(e) =>
                            setItinerary(
                              itinerary.map((d, idx) =>
                                idx === i
                                  ? {
                                      ...d,
                                      subItems: (d.subItems ?? []).map((s, si) =>
                                        si === sIdx ? { ...s, detail: e.target.value } : s,
                                      ),
                                    }
                                  : d,
                              ),
                            )
                          }
                          className="flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setItinerary(
                              itinerary.map((d, idx) =>
                                idx === i
                                  ? {
                                      ...d,
                                      subItems: (d.subItems ?? []).filter((_, si) => si !== sIdx),
                                    }
                                  : d,
                              ),
                            )
                          }
                          className="text-slate-400 hover:text-[#D9381E]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'logistics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Inclusions</span>
                    <button
                      type="button"
                      onClick={() => setInclusions([...inclusions, ''])}
                      className="text-xs font-semibold text-[#D9381E]"
                    >
                      + Add
                    </button>
                  </div>
                  {inclusions.map((inc, i) => (
                    <div key={i} className="flex gap-1.5">
                      <input
                        type="text"
                        value={inc}
                        onChange={(e) =>
                          setInclusions(inclusions.map((v, idx) => (idx === i ? e.target.value : v)))
                        }
                        className="flex-1 rounded border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setInclusions(inclusions.filter((_, idx) => idx !== i))}
                        className="text-slate-400 hover:text-[#D9381E]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Exclusions</span>
                    <button
                      type="button"
                      onClick={() => setExclusions([...exclusions, ''])}
                      className="text-xs font-semibold text-[#D9381E]"
                    >
                      + Add
                    </button>
                  </div>
                  {exclusions.map((exc, i) => (
                    <div key={i} className="flex gap-1.5">
                      <input
                        type="text"
                        value={exc}
                        onChange={(e) =>
                          setExclusions(exclusions.map((v, idx) => (idx === i ? e.target.value : v)))
                        }
                        className="flex-1 rounded border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setExclusions(exclusions.filter((_, idx) => idx !== i))}
                        className="text-slate-400 hover:text-[#D9381E]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Packing Checklist</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPackingChecklist([...packingChecklist, { category: '', items: '' }])
                    }
                    className="text-xs font-semibold text-[#D9381E]"
                  >
                    + Add Category
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Optional Packing Intro Line"
                  value={packingIntro}
                  onChange={(e) => setPackingIntro(e.target.value)}
                  className="w-full rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs"
                />
                {packingChecklist.map((grp, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Category"
                      value={grp.category}
                      onChange={(e) =>
                        setPackingChecklist(
                          packingChecklist.map((g, idx) =>
                            idx === i ? { ...g, category: e.target.value } : g,
                          ),
                        )
                      }
                      className="w-48 rounded border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-xs font-semibold"
                    />
                    <input
                      type="text"
                      placeholder="Items"
                      value={grp.items}
                      onChange={(e) =>
                        setPackingChecklist(
                          packingChecklist.map((g, idx) =>
                            idx === i ? { ...g, items: e.target.value } : g,
                          ),
                        )
                      }
                      className="flex-1 rounded border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPackingChecklist(packingChecklist.filter((_, idx) => idx !== i))
                      }
                      className="text-slate-400 hover:text-[#D9381E]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">FAQs</span>
                  <button
                    type="button"
                    onClick={() =>
                      setFaqs([
                        ...faqs,
                        {
                          id: `faq-${faqs.length + 1}`,
                          question: { ja: '', en: '' },
                          answer: { ja: '', en: '' },
                        },
                      ])
                    }
                    className="text-xs font-semibold text-[#D9381E]"
                  >
                    + Add FAQ
                  </button>
                </div>
                {faqs.map((faq, i) => (
                  <div key={faq.id} className="space-y-1.5 rounded border border-slate-200 bg-[#F8FAFC] p-2.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Question"
                        value={faq.question.en}
                        onChange={(e) =>
                          setFaqs(
                            faqs.map((f, idx) =>
                              idx === i
                                ? { ...f, question: { ja: e.target.value, en: e.target.value } }
                                : f,
                            ),
                          )
                        }
                        className="flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => setFaqs(faqs.filter((_, idx) => idx !== i))}
                        className="text-slate-400 hover:text-[#D9381E]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Answer"
                      value={faq.answer.en}
                      onChange={(e) =>
                        setFaqs(
                          faqs.map((f, idx) =>
                            idx === i
                              ? { ...f, answer: { ja: e.target.value, en: e.target.value } }
                              : f,
                          ),
                        )
                      }
                      className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-[#F8FAFC] px-6 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <a
              href={`/trek/${expedition.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-[#0F1B2E] hover:bg-slate-50"
            >
              <span>Preview Live Page</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#D9381E]" />
            </a>
            <button
              type="button"
              onClick={handleCopyEnToJa}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-[#0F1B2E] hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5 text-[#C69214]" />
              <span>Copy EN → JA Defaults</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveWithStatus('DRAFT')}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-slate-200/80 px-4 py-2.5 text-sm font-semibold text-[#0F1B2E] hover:bg-slate-300 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save as Draft'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveWithStatus('PUBLISHED')}
              className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Publishing...' : 'Publish Live'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
