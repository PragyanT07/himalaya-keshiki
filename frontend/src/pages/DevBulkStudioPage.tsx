import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileText,
  FileWarning,
  Loader2,
  LogOut,
  ShieldAlert,
  Trash2,
  UploadCloud,
  X,
  XCircle,
} from 'lucide-react';
import {
  authenticateDevStudio,
  devBulkImportPdfs,
  devCommitImport,
  devDeleteExpedition,
  devFetchExpeditions,
  getDevSession,
  signOutDevStudio,
  verifyDevSession,
} from '../services/api';
import type {
  DevSession,
  Expedition,
  ParsedExpeditionDraft,
  SiteContentDraft,
  ValidatedPdfResult,
} from '../types/api';

export const DevBulkStudioPage: React.FC = () => {
  const [session, setSession] = useState<DevSession | null>(() => getDevSession());
  const [devId, setDevId] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [results, setResults] = useState<ValidatedPdfResult[]>([]);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);
  const [skipExisting, setSkipExisting] = useState(false);
  const [expandedFile, setExpandedFile] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<Expedition[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    if (!session) return;
    verifyDevSession().then((ok) => {
      if (!ok) {
        setSession(null);
        return;
      }
      devFetchExpeditions()
        .then(setCatalog)
        .catch(() => {
          signOutDevStudio();
          setSession(null);
        });
    });
  }, [session]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const next = await authenticateDevStudio(devId, password);
      setSession(next);
      setPassword('');
    } catch {
      setAuthError('Authentication failed. Verify developer credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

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
      const res = await devBulkImportPdfs(uniqueFiles);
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

      showToast(
        `Scanned ${res.total} file(s): ${res.validCount} valid, ${res.rejectedCount} rejected.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk scan failed');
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

  const removeResult = (filename: string) => {
    setResults((prev) => prev.filter((r) => r.filename !== filename));
    setQueuedFiles((prev) => prev.filter((f) => f.name !== filename));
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
      setCatalog(await devFetchExpeditions());
      showToast(
        `Committed ${res.savedExpeditions.length} expedition(s) and ${res.savedSiteItems.length} site content item(s) to PostgreSQL.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Commit failed');
    } finally {
      setCommitting(false);
    }
  };

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090D16] px-4 py-16 text-white">
        <div className="w-full max-w-md rounded-lg border border-white/15 bg-[#111827] p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#D9381E] font-mono text-sm font-bold text-white">
              DEV
            </div>
            <div>
              <h1 className="font-serif text-2xl font-medium text-white">
                Dev Bulk Studio
              </h1>
              <p className="text-[13px] text-slate-400">
                Stealth Ingestion &amp; Validation Gate
              </p>
            </div>
          </div>

          <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-4">
            <div>
              <label className="block text-[13px] font-medium text-slate-300">
                Developer ID
              </label>
              <input
                required
                type="text"
                autoComplete="username"
                value={devId}
                onChange={(e) => setDevId(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-sm text-white focus:border-[#E6B85C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-slate-300">
                Password
              </label>
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-sm text-white focus:border-[#E6B85C] focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-md border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-[13px] text-rose-200">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-md bg-[#D9381E] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {authLoading ? 'Verifying...' : 'Unlock Dev Studio'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const validCount = results.filter((r) => r.valid).length;
  const rejectedCount = results.filter((r) => !r.valid).length;

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F1B2E]">
      <header className="border-b border-slate-200 bg-[#090D16] text-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#D9381E] font-mono text-xs font-bold text-white">
              DEV
            </div>
            <div>
              <div className="font-serif text-xl font-medium">
                Himalaya Keshiki · Stealth Bulk Studio
              </div>
              <div className="text-[13px] text-slate-400">
                Developer: {session.devId} · Smart PDF Guardrails Active
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              signOutDevStudio();
              setSession(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-md bg-[#0E1729] px-4 py-3 text-sm font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#E6B85C]" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto max-w-[1440px] space-y-8 px-4 py-8 sm:px-8">
        {/* Bulk Dropzone */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-medium">
                Batch PDF Ingestion &amp; Pre-Flight Guardrails (Up to 60 Files)
              </h2>
              <p className="text-sm text-slate-600">
                Validates %PDF- headers, filters duplicates automatically, blocks unrelated documents, flags filename mismatches, and routes Site Copy separately.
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
                  Automatically filters duplicate files · Rejects blank scans, encrypted PDFs &amp; unrelated docs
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

          {/* Per-File Validation & Routing Table */}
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
                        <span className="text-sm font-semibold text-[#0F1B2E]">
                          {item.filename}
                        </span>
                        {!item.valid ? (
                          <span className="inline-flex items-center gap-1 rounded bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                            <XCircle className="h-3 w-3" />
                            Rejected: {item.errorCode}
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

                        {item.valid && item.classification === 'EXPEDITION_DOSSIER' && isExistingInDb(item) && (
                          <span className="inline-flex items-center gap-1 rounded bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                            Already in Database (Will Update on Commit)
                          </span>
                        )}
                      </div>

                      {!item.valid && (
                        <p className="text-xs font-medium text-rose-800">{item.errorMessage}</p>
                      )}
                      {item.warnings.map((w, wi) => (
                        <p key={wi} className="text-xs font-medium text-amber-900">
                          {w}
                        </p>
                      ))}

                      {item.expeditionDraft && (
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                          <span>
                            Title: <strong>{item.expeditionDraft.titleEn}</strong>
                          </span>
                          <select
                            value={item.expeditionDraft.category}
                            onChange={(e) =>
                              updateExpeditionDraft(item.filename, {
                                category: e.target.value as ParsedExpeditionDraft['category'],
                              })
                            }
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                          >
                            <option value="trekking">trekking</option>
                            <option value="overland-jeep">overland-jeep</option>
                            <option value="mountain-flight">mountain-flight</option>
                            <option value="cultural-heritage">cultural-heritage</option>
                          </select>
                          <select
                            value={item.expeditionDraft.navGroup}
                            onChange={(e) =>
                              updateExpeditionDraft(item.filename, {
                                navGroup: e.target.value as ParsedExpeditionDraft['navGroup'],
                              })
                            }
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                          >
                            <option value="Trekking in Nepal">Trekking in Nepal</option>
                            <option value="Overland & Jeep Tours">Overland &amp; Jeep Tours</option>
                            <option value="Mountain Flights">Mountain Flights</option>
                            <option value="Cultural Tours">Cultural Tours</option>
                          </select>
                          <select
                            value={item.expeditionDraft.status}
                            onChange={(e) =>
                              updateExpeditionDraft(item.filename, {
                                status: e.target.value as 'DRAFT' | 'PUBLISHED',
                              })
                            }
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                          >
                            <option value="PUBLISHED">PUBLISHED</option>
                            <option value="DRAFT">DRAFT</option>
                          </select>
                          <span>
                            Glance: {item.expeditionDraft.atAGlance.length} · Itin:{' '}
                            {item.expeditionDraft.itinerary.length} · FAQs:{' '}
                            {item.expeditionDraft.faqs.length}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFile(
                                expandedFile === item.filename ? null : item.filename,
                              )
                            }
                            className="font-semibold text-[#D9381E] underline"
                          >
                            {expandedFile === item.filename ? 'Hide Inspector' : 'Inspect Sections'}
                          </button>
                        </div>
                      )}

                      {item.siteContentDraft && (
                        <div className="mt-1 text-xs text-indigo-900">
                          Routed to <strong>{item.siteContentDraft.targetType}</strong> (key/slug:{' '}
                          <code>{item.siteContentDraft.keyOrSlug}</code>) — &ldquo;
                          {item.siteContentDraft.title}&rdquo;
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeResult(item.filename)}
                      aria-label={`Remove ${item.filename}`}
                      className="rounded border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-[#D9381E]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {expandedFile === item.filename && item.expeditionDraft && (
                    <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 text-xs sm:grid-cols-3">
                      <div className="rounded bg-white p-3">
                        <div className="font-semibold text-[#D9381E]">
                          At a Glance ({item.expeditionDraft.atAGlance.length})
                        </div>
                        <ul className="mt-1 space-y-1 text-slate-600">
                          {item.expeditionDraft.atAGlance.map((g, gi) => (
                            <li key={gi}>
                              <strong>{g.label}:</strong> {g.value}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded bg-white p-3">
                        <div className="font-semibold text-[#D9381E]">
                          Itinerary ({item.expeditionDraft.itinerary.length})
                        </div>
                        <ul className="mt-1 space-y-1 text-slate-600">
                          {item.expeditionDraft.itinerary.slice(0, 8).map((d, di) => (
                            <li key={di}>
                              <strong>{d.timeSlot ?? `Day ${d.day}`}:</strong> {d.title.en}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded bg-white p-3">
                        <div className="font-semibold text-[#D9381E]">
                          Editorial ({item.expeditionDraft.editorialSections.length}) &amp; FAQs (
                          {item.expeditionDraft.faqs.length})
                        </div>
                        <ul className="mt-1 space-y-1 text-slate-600">
                          {item.expeditionDraft.editorialSections.map((s, si) => (
                            <li key={si}>• {s.heading}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dev Database Catalog & Cleanup */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#D9381E]" />
            <h2 className="font-serif text-xl font-medium">
              PostgreSQL Catalog Inspector ({catalog.length} Offerings)
            </h2>
          </div>
          <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto rounded border border-slate-200">
            {catalog.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-[#0F1B2E]">{exp.title.en}</span>
                  <span className="ml-2 text-xs text-slate-500">
                    /{exp.slug} · {exp.category} · {exp.navGroup} · {exp.status}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await devDeleteExpedition(exp.id);
                    setCatalog(await devFetchExpeditions());
                    showToast(`Deleted ${exp.slug}`);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};
