import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileText,
  FileWarning,
  Loader2,
  Trash2,
  UploadCloud,
  X,
  XCircle,
} from 'lucide-react';
import { devBulkImportPdfs, devCommitImport } from '../../services/api';
import type {
  CatalogCategoryRecord,
  Expedition,
  ParsedExpeditionDraft,
  SiteContentDraft,
  ValidatedPdfResult,
} from '../../types/api';

interface DevBulkUploaderPanelProps {
  categories: CatalogCategoryRecord[];
  catalog: Expedition[];
  onCommitted: () => Promise<void>;
  onToast: (msg: string) => void;
}

function applyCategoryToDraft(
  draft: ParsedExpeditionDraft,
  cat: CatalogCategoryRecord,
): ParsedExpeditionDraft {
  if (cat.groupType === 'activity-category') {
    return {
      ...draft,
      regionId: cat.slug,
      category: cat.slug,
      navGroup: cat.nameEn,
      categoryLabelEn: cat.nameEn,
      categoryLabelJa: cat.nameJa,
    };
  }
  return {
    ...draft,
    regionId: cat.slug,
    category: 'trekking',
    navGroup: 'Trekking in Nepal',
  };
}

export const DevBulkUploaderPanel: React.FC<DevBulkUploaderPanelProps> = ({
  categories,
  catalog,
  onCommitted,
  onToast,
}) => {
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [results, setResults] = useState<ValidatedPdfResult[]>([]);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);
  const [skipExisting, setSkipExisting] = useState(false);
  const [expandedFile, setExpandedFile] = useState<string | null>(null);
  const [batchCategorySlug, setBatchCategorySlug] = useState<string>(
    categories[0]?.slug ?? 'everest',
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.slug === batchCategorySlug)) {
      setBatchCategorySlug(categories[0].slug);
    }
  }, [categories, batchCategorySlug]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList).slice(0, 60);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    const existingQueueKeys = new Set(queuedFiles.map((f) => `${f.name}::${f.size}`));
    const existingResultFilenames = new Set(results.map((r) => r.filename));
    const uniqueFiles: File[] = [];
    let filteredCount = 0;

    for (const file of incoming) {
      const key = `${file.name}::${file.size}`;
      if (existingQueueKeys.has(key) || existingResultFilenames.has(file.name)) {
        filteredCount += 1;
        continue;
      }
      existingQueueKeys.add(key);
      uniqueFiles.push(file);
    }

    if (filteredCount > 0) {
      setDuplicateNotice(
        `Filtered out ${filteredCount} duplicate file(s) already in queue or staged.`,
      );
    } else {
      setDuplicateNotice(null);
    }

    if (uniqueFiles.length === 0) return;

    setQueuedFiles((prev) => [...prev, ...uniqueFiles]);
    setParsing(true);
    try {
      const res = await devBulkImportPdfs(uniqueFiles, batchCategorySlug);
      let batchDupes = res.duplicateFilteredCount ?? 0;

      setResults((prev) => {
        const seenSlugs = new Set(
          prev.map((r) => r.expeditionDraft?.slug).filter(Boolean) as string[],
        );
        const seenTitles = new Set(
          prev.map((r) => r.expeditionDraft?.titleEn?.toLowerCase()).filter(Boolean) as string[],
        );
        const merged = [...prev];
        for (const item of res.results) {
          const slug = item.expeditionDraft?.slug;
          const titleKey = item.expeditionDraft?.titleEn?.toLowerCase();
          if ((slug && seenSlugs.has(slug)) || (titleKey && seenTitles.has(titleKey))) {
            batchDupes += 1;
            continue;
          }
          if (slug) seenSlugs.add(slug);
          if (titleKey) seenTitles.add(titleKey);
          merged.push(item);
        }
        return merged;
      });

      if (batchDupes > 0) {
        setDuplicateNotice(
          `Filtered out ${filteredCount + batchDupes} duplicate file(s) / matching dossier slug(s).`,
        );
      }

      onToast(
        `Scanned ${res.total} file(s): ${res.validCount} valid, ${res.rejectedCount} rejected.`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Bulk scan failed');
    } finally {
      setParsing(false);
    }
  };

  const handleClearQueue = () => {
    setQueuedFiles([]);
    setDuplicateNotice(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClearAllResults = () => {
    const hasUncommitted = results.some((r) => r.valid);
    if (
      hasUncommitted &&
      !window.confirm('Clear all staged previews? Uncommitted parsed dossiers will be discarded.')
    ) {
      return;
    }
    setResults([]);
    handleClearQueue();
  };

  const removeQueuedFile = (name: string, size: number) => {
    setQueuedFiles((prev) => prev.filter((f) => !(f.name === name && f.size === size)));
    setResults((prev) => prev.filter((r) => r.filename !== name));
  };

  const removeResult = (filename: string) => {
    setResults((prev) => prev.filter((r) => r.filename !== filename));
    setQueuedFiles((prev) => prev.filter((f) => f.name !== filename));
  };

  const updateExpeditionDraft = (
    filename: string,
    patch: Partial<ParsedExpeditionDraft>,
  ) => {
    setResults((prev) =>
      prev.map((r) =>
        r.filename === filename && r.expeditionDraft
          ? { ...r, expeditionDraft: { ...r.expeditionDraft, ...patch } }
          : r,
      ),
    );
  };

  const handleApplyBatchCategoryToAll = () => {
    const targetCat = categories.find((c) => c.slug === batchCategorySlug);
    if (!targetCat) return;
    setResults((prev) =>
      prev.map((r) =>
        r.expeditionDraft
          ? { ...r, expeditionDraft: applyCategoryToDraft(r.expeditionDraft, targetCat) }
          : r,
      ),
    );
    onToast(`Applied "${targetCat.nameEn}" to all staged dossiers.`);
  };

  const isExistingInDb = (item: ValidatedPdfResult): boolean =>
    Boolean(
      item.alreadyInDb ||
        (item.expeditionDraft?.slug &&
          catalog.some((c) => c.slug === item.expeditionDraft?.slug)),
    );

  const handleCommitValid = async () => {
    const validExpeditions = results
      .filter(
        (r) =>
          r.valid &&
          r.classification === 'EXPEDITION_DOSSIER' &&
          r.expeditionDraft &&
          !(skipExisting && isExistingInDb(r)),
      )
      .map((r) => r.expeditionDraft as ParsedExpeditionDraft);

    const validSiteItems = results
      .filter((r) => r.valid && r.classification === 'SITE_PAGE_CONTENT' && r.siteContentDraft)
      .map((r) => r.siteContentDraft as SiteContentDraft);

    if (validExpeditions.length === 0 && validSiteItems.length === 0) return;

    setCommitting(true);
    try {
      const res = await devCommitImport(validExpeditions, validSiteItems);
      setResults((prev) => prev.filter((r) => !r.valid));
      setQueuedFiles([]);
      await onCommitted();
      onToast(
        `Committed ${res.savedExpeditions.length} expedition(s) and ${res.savedSiteItems.length} site content item(s) to PostgreSQL.`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Commit failed');
    } finally {
      setCommitting(false);
    }
  };

  const validCount = results.filter((r) => r.valid).length;
  const rejectedCount = results.filter((r) => !r.valid).length;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#0F1B2E]">
            Mass PDF Uploader &amp; Pre-Flight Guardrails (Up to 60 Files)
          </h2>
          <p className="text-sm text-slate-600">
            Extracts 100% verbatim dossier content, filters duplicates, and assigns your chosen PostgreSQL Category / Massif.
          </p>
        </div>

        {results.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={skipExisting}
                onChange={(e) => setSkipExisting(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Skip Existing</span>
            </label>
            <span className="rounded-md bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              Valid: {validCount}
            </span>
            <span className="rounded-md bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
              Rejected: {rejectedCount}
            </span>
            <button
              type="button"
              onClick={handleClearAllResults}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
              <span>Clear All</span>
            </button>
            <button
              type="button"
              disabled={validCount === 0 || committing}
              onClick={() => void handleCommitValid()}
              className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
            >
              <Database className="h-4 w-4" />
              <span>
                {committing
                  ? 'Committing...'
                  : `Commit ${
                      skipExisting
                        ? results.filter(
                            (r) =>
                              r.valid &&
                              !(r.classification === 'EXPEDITION_DOSSIER' && isExistingInDb(r)),
                          ).length
                        : validCount
                    } Valid File(s) to PostgreSQL`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Target Category for Entire Batch Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Target Category for Entire Batch:
          </label>
          <select
            value={batchCategorySlug}
            onChange={(e) => setBatchCategorySlug(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-[#0F1B2E]"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.nameEn} ({cat.nameJa}) — {cat.groupType === 'activity-category' ? 'Activity' : 'Massif'}
              </option>
            ))}
          </select>
        </div>

        {results.some((r) => r.expeditionDraft) && (
          <button
            type="button"
            onClick={handleApplyBatchCategoryToAll}
            className="rounded-md bg-[#0E1729] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#D9381E]"
          >
            Apply to All Staged Files
          </button>
        )}
      </div>

      {duplicateNotice && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          <span>{duplicateNotice}</span>
          <button
            type="button"
            onClick={() => setDuplicateNotice(null)}
            className="text-amber-700 hover:text-amber-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-10 text-center transition-colors ${
          dragging
            ? 'border-[#D9381E] bg-[#FDF2F0]/60'
            : 'border-slate-300 bg-[#F8FAFC] hover:border-[#0E1729]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        {parsing ? (
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Loader2 className="h-5 w-5 animate-spin text-[#D9381E]" />
            <span>Running structural &amp; semantic PDF validation...</span>
          </div>
        ) : (
          <>
            <UploadCloud className="h-9 w-9 text-[#D9381E]" />
            <div className="mt-2 text-sm font-semibold">
              Drop up to 60 PDFs here or click to browse
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Automatically filters duplicates · Rejects blank scans, encrypted PDFs &amp; unrelated docs
            </div>
          </>
        )}
      </label>

      {queuedFiles.length > 0 && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Upload Queue ({queuedFiles.length} File{queuedFiles.length === 1 ? '' : 's'})
            </span>
            <button
              type="button"
              onClick={handleClearQueue}
              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Trash2 className="h-3 w-3 text-rose-600" />
              <span>Clear All</span>
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {queuedFiles.map((qf) => (
              <span
                key={`${qf.name}-${qf.size}`}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-[#0F1B2E]"
              >
                <FileText className="h-3.5 w-3.5 text-[#D9381E]" />
                <span className="max-w-[200px] truncate">{qf.name}</span>
                <button
                  type="button"
                  onClick={() => removeQueuedFile(qf.name, qf.size)}
                  aria-label={`Remove ${qf.name}`}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {results.length > 0 && (
        <div className="mt-6 space-y-3">
          {results.map((item) => (
            <div
              key={item.filename}
              className={`rounded-lg border p-4 ${
                !item.valid
                  ? 'border-rose-200 bg-rose-50/60'
                  : item.warnings.length > 0
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-slate-200 bg-[#F8FAFC]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#0F1B2E]">{item.filename}</span>
                    {!item.valid ? (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                        <XCircle className="h-3 w-3" />
                        REJECTED · {item.errorCode}
                      </span>
                    ) : item.classification === 'SITE_PAGE_CONTENT' ? (
                      <span className="inline-flex items-center gap-1 rounded bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                        <FileWarning className="h-3 w-3" />
                        Site Page Content → {item.siteContentDraft?.targetType}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                        <CheckCircle2 className="h-3 w-3" />
                        Valid Expedition
                      </span>
                    )}

                    {item.warnings.map((w, wi) => (
                      <span
                        key={wi}
                        title={w}
                        className="inline-flex items-center gap-1 rounded bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        Filename Mismatch Warning
                      </span>
                    ))}

                    {item.valid &&
                      item.classification === 'EXPEDITION_DOSSIER' &&
                      isExistingInDb(item) && (
                        <span className="inline-flex items-center gap-1 rounded bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                          Already in Database (Will Update on Commit)
                        </span>
                      )}
                  </div>

                  {!item.valid && (
                    <p className="text-xs font-medium text-rose-800">{item.errorMessage}</p>
                  )}
                  {item.warnings.map((w, wi) => (
                    <p key={wi} className="text-xs font-medium text-amber-800">
                      {w}
                    </p>
                  ))}

                  {item.expeditionDraft && (
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span>Title: {item.expeditionDraft.titleEn}</span>
                      <span>·</span>
                      <span>
                        Category:{' '}
                        <select
                          value={item.expeditionDraft.regionId}
                          onChange={(e) => {
                            const nextCat = categories.find((c) => c.slug === e.target.value);
                            if (nextCat && item.expeditionDraft) {
                              updateExpeditionDraft(
                                item.filename,
                                applyCategoryToDraft(item.expeditionDraft, nextCat),
                              );
                            }
                          }}
                          className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-[#0F1B2E]"
                        >
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.slug}>
                              {cat.nameEn}
                            </option>
                          ))}
                        </select>
                      </span>
                      <span>·</span>
                      <span>{item.expeditionDraft.itinerary.length} Itinerary Items</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {item.expeditionDraft && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedFile(expandedFile === item.filename ? null : item.filename)
                      }
                      className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                    >
                      {expandedFile === item.filename ? 'Hide Fields' : 'Edit Fields'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeResult(item.filename)}
                    className="rounded border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-rose-600"
                    title="Remove from batch"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {expandedFile === item.filename && item.expeditionDraft && (
                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500">
                      Title (EN)
                    </label>
                    <input
                      type="text"
                      value={item.expeditionDraft.titleEn}
                      onChange={(e) =>
                        updateExpeditionDraft(item.filename, { titleEn: e.target.value })
                      }
                      className="mt-1 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500">
                      Price (USD)
                    </label>
                    <input
                      type="number"
                      value={item.expeditionDraft.basePriceUsd}
                      onChange={(e) =>
                        updateExpeditionDraft(item.filename, {
                          basePriceUsd: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500">
                      Status
                    </label>
                    <select
                      value={item.expeditionDraft.status}
                      onChange={(e) =>
                        updateExpeditionDraft(item.filename, {
                          status: e.target.value as 'DRAFT' | 'PUBLISHED',
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="PUBLISHED">PUBLISHED</option>
                      <option value="DRAFT">DRAFT</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
