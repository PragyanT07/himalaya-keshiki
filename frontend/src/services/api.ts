import {
  EXPEDITIONS,
  GENERAL_FAQS,
  JOURNAL_ARTICLES,
  PHOTO_ALBUMS,
  REGIONS,
  TREKKER_STORIES,
} from '../data/expeditionsData';
import type {
  BookingInquiryPayload,
  BookingRecord,
  BookingStatus,
  CatalogCategoryRecord,
  DevBulkImportResponse,
  DevSession,
  EmailNotificationLogRecord,
  Expedition,
  FaqItem,
  HomeFaqRecord,
  JournalArticle,
  JournalPostRecord,
  NewsletterPayload,
  NewsletterSubscriberRecord,
  OperatorSession,
  ParsedExpeditionDraft,
  PhotoAlbumItem,
  RegionId,
  RegionMeta,
  SherpaGuide,
  SiteContentDraft,
  SiteContentResponse,
  SiteSectionRecord,
  SiteSettingsRecord,
  StaffAccount,
  StaffRole,
  TrekkerReviewPayload,
  TrekkerStory,
} from '../types/api';

export const API_BASE_URL: string =
  (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || '';

const SIMULATED_LATENCY_MS = 80;
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const STORAGE_EXPEDITIONS_KEY = 'hk_ops_expeditions_v1';
const STORAGE_BOOKINGS_KEY = 'hk_ops_bookings_v1';
const STORAGE_STORIES_KEY = 'hk_ops_stories_v1';
const STORAGE_ACCOUNTS_KEY = 'hk_ops_accounts_v1';
const STORAGE_NEWSLETTER_KEY = 'hk_ops_newsletter_v1';
const SESSION_DISPATCH_KEY = 'hk_dispatch_session_v1';
const SESSION_DEV_KEY = 'hk_dev_token';

export function getDispatchSession(): OperatorSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_DISPATCH_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OperatorSession;
  } catch {
    return null;
  }
}

export function signOutDispatch(): void {
  sessionStorage.removeItem(SESSION_DISPATCH_KEY);
  window.dispatchEvent(new CustomEvent('hk-auth-changed'));
}

async function apiFetch<T>(
  endpoint: string,
  init?: RequestInit,
  withAuth = false,
): Promise<T> {
  const token = withAuth ? getAnyOperatorToken() : null;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) ?? {}),
  };
  if (withAuth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    if (response.status === 401 && withAuth) {
      signOutDispatch();
    }
    let message = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody.error) message = errBody.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function getStoredExpeditions(): Expedition[] {
  return readJson<Expedition[]>(STORAGE_EXPEDITIONS_KEY, EXPEDITIONS);
}

function getStoredStories(): TrekkerStory[] {
  const base = TREKKER_STORIES.map((s) => ({ ...s, approved: s.approved ?? true }));
  return readJson<TrekkerStory[]>(STORAGE_STORIES_KEY, base);
}

function getStoredBookings(): BookingRecord[] {
  return readJson<BookingRecord[]>(STORAGE_BOOKINGS_KEY, []);
}

function getStoredAccounts(): StaffAccount[] {
  return readJson<StaffAccount[]>(STORAGE_ACCOUNTS_KEY, []);
}

function getStoredSubscribers(): NewsletterSubscriberRecord[] {
  return readJson<NewsletterSubscriberRecord[]>(STORAGE_NEWSLETTER_KEY, []);
}

export async function fetchRegions(): Promise<RegionMeta[]> {
  await delay(SIMULATED_LATENCY_MS);
  return REGIONS;
}

export async function fetchFaqs(): Promise<FaqItem[]> {
  if (API_BASE_URL) {
    // Live mode: only real CMS FAQs from PostgreSQL — never demo content.
    const content = await fetchSiteContent();
    return (content?.faqs ?? []).map((f) => ({
      id: f.id,
      question: { ja: f.questionJa || f.questionEn, en: f.questionEn },
      answer: { ja: f.answerJa || f.answerEn, en: f.answerEn },
    }));
  }
  await delay(SIMULATED_LATENCY_MS);
  return GENERAL_FAQS;
}

export async function fetchJournalArticles(): Promise<JournalArticle[]> {
  if (API_BASE_URL) {
    // Live mode: journal posts arrive via /api/site-content (cmsPosts) — no demo fallback.
    return [];
  }
  await delay(SIMULATED_LATENCY_MS);
  return JOURNAL_ARTICLES;
}

export async function fetchPhotoAlbums(): Promise<PhotoAlbumItem[]> {
  await delay(SIMULATED_LATENCY_MS);
  return PHOTO_ALBUMS;
}

const LAST_GOOD_EXPEDITIONS_KEY = 'hk_last_good_expeditions_v1';
let lastKnownExpeditions: Expedition[] | null = null;
let inFlightExpeditions: Promise<Expedition[]> | null = null;
let lastKnownSiteContent: SiteContentResponse | null = null;
let inFlightSiteContent: Promise<SiteContentResponse | null> | null = null;

export function invalidatePublicApiCache(): void {
  inFlightExpeditions = null;
  inFlightSiteContent = null;
}

export async function fetchExpeditions(regionFilter?: RegionId): Promise<Expedition[]> {
  if (API_BASE_URL) {
    const query = regionFilter ? `?regionId=${encodeURIComponent(regionFilter)}` : '';
    const runFetch = async (): Promise<Expedition[]> => {
      try {
        const list = await apiFetch<Expedition[]>(`/api/expeditions${query}`);
        if (Array.isArray(list)) {
          if (!regionFilter) {
            lastKnownExpeditions = list;
            try {
              localStorage.setItem(LAST_GOOD_EXPEDITIONS_KEY, JSON.stringify(list));
            } catch {
              // ignore quota errors
            }
          }
          return list;
        }
        return lastKnownExpeditions ?? [];
      } catch {
        if (lastKnownExpeditions && lastKnownExpeditions.length > 0) {
          return regionFilter
            ? lastKnownExpeditions.filter((e) => e.region === regionFilter)
            : lastKnownExpeditions;
        }
        try {
          const cached = localStorage.getItem(LAST_GOOD_EXPEDITIONS_KEY);
          if (cached) {
            const parsed = JSON.parse(cached) as Expedition[];
            if (Array.isArray(parsed) && parsed.length > 0) {
              lastKnownExpeditions = parsed;
              return regionFilter ? parsed.filter((e) => e.region === regionFilter) : parsed;
            }
          }
        } catch {
          // ignore parse errors
        }
        return [];
      }
    };

    if (!regionFilter) {
      if (!inFlightExpeditions) {
        inFlightExpeditions = runFetch().finally(() => {
          inFlightExpeditions = null;
        });
      }
      return inFlightExpeditions;
    }
    return runFetch();
  }
  await delay(SIMULATED_LATENCY_MS);
  const all = getStoredExpeditions();
  return regionFilter ? all.filter((exp) => exp.region === regionFilter) : all;
}

export async function fetchExpeditionBySlug(slug: string): Promise<Expedition | null> {
  if (API_BASE_URL) {
    try {
      const token = getAnyOperatorToken();
      return await apiFetch<Expedition>(
        `/api/expeditions/${encodeURIComponent(slug)}`,
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
      );
    } catch {
      return null;
    }
  }
  await delay(SIMULATED_LATENCY_MS);
  return getStoredExpeditions().find((exp) => exp.slug === slug) ?? null;
}

export async function fetchTrekkerStories(
  regionFilter?: RegionId,
  includeUnapproved = false,
): Promise<TrekkerStory[]> {
  if (API_BASE_URL) {
    if (includeUnapproved) {
      return apiFetch<TrekkerStory[]>('/api/dispatch/reviews', undefined, true);
    }
    const query = regionFilter ? `?regionId=${encodeURIComponent(regionFilter)}` : '';
    try {
      const list = await apiFetch<TrekkerStory[]>(`/api/reviews${query}`);
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }
  await delay(SIMULATED_LATENCY_MS);
  const all = getStoredStories();
  const visible = includeUnapproved ? all : all.filter((s) => s.approved !== false);
  return regionFilter ? visible.filter((s) => s.region === regionFilter) : visible;
}

export async function submitReview(payload: TrekkerReviewPayload): Promise<TrekkerStory> {
  if (API_BASE_URL) {
    return apiFetch<TrekkerStory>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  await delay(140);
  const expeditions = getStoredExpeditions();
  const exp = expeditions.find((e) => e.slug === payload.expeditionSlug) ?? expeditions[0];
  const newStory: TrekkerStory = {
    id: `story-${Date.now().toString(36)}`,
    region: exp.region,
    expeditionSlug: exp.slug,
    expeditionTitle: exp.title,
    trekkerName: payload.authorName.trim(),
    origin: { ja: payload.origin.trim(), en: payload.origin.trim() },
    summitElevationM: exp.maxAltitudeM,
    season: { ja: payload.dateLabel.trim(), en: payload.dateLabel.trim() },
    rating: Math.min(5, Math.max(1, payload.rating)),
    quote: { ja: payload.quote.trim(), en: payload.quote.trim() },
    photoUrl: exp.heroImage,
    approved: false,
  };
  writeJson(STORAGE_STORIES_KEY, [newStory, ...getStoredStories()]);
  return newStory;
}

export async function subscribeNewsletter(
  payload: NewsletterPayload,
): Promise<NewsletterSubscriberRecord> {
  if (API_BASE_URL) {
    return apiFetch<NewsletterSubscriberRecord>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  await delay(120);
  const cleanEmail = payload.email.trim().toLowerCase();
  const existing = getStoredSubscribers();
  const already = existing.find((s) => s.email === cleanEmail);
  if (already) return already;

  const record: NewsletterSubscriberRecord = {
    id: `nl-${Date.now().toString(36)}`,
    email: cleanEmail,
    locale: payload.locale,
    subscribedAt: new Date().toISOString(),
  };
  writeJson(STORAGE_NEWSLETTER_KEY, [record, ...existing]);
  return record;
}

export async function submitBookingInquiry(
  payload: BookingInquiryPayload,
): Promise<{ referenceId: string; receivedAt: string }> {
  if (API_BASE_URL) {
    return apiFetch<{ referenceId: string; receivedAt: string }>('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  await delay(160);
  const stamp = Date.now().toString(36).toUpperCase();
  const referenceId = `HK-2027-${stamp.slice(-4)}`;
  const receivedAt = new Date().toISOString();
  const exp = getStoredExpeditions().find((e) => e.slug === payload.expeditionSlug);
  const dep = exp?.departures2027.find((d) => d.id === payload.departureId);

  const newRecord: BookingRecord = {
    referenceId,
    createdAt: receivedAt,
    expeditionSlug: payload.expeditionSlug,
    expeditionTitle: exp?.title.en ?? payload.expeditionSlug,
    departureId: payload.departureId,
    departureDate: dep?.startDate ?? 'Flexible',
    groupSize: payload.groupSize,
    discountPct: payload.discountPct ?? 0,
    addOns: payload.addOns ?? (payload.privateJapaneseGuide ? ['japanese_guide'] : []),
    currency: payload.currency,
    estimatedTotal: payload.estimatedTotal,
    guestName: payload.guestName?.trim() || 'Guest Inquiry',
    guestEmail: payload.guestEmail?.trim() || '—',
    guestNotes: payload.guestNotes,
    status: 'Pending',
  };
  writeJson(STORAGE_BOOKINGS_KEY, [newRecord, ...getStoredBookings()]);
  return { referenceId, receivedAt };
}

// ============================================================
// Hidden Operations Console (/thamel-dispatch) Auth & CRUD
// ============================================================

export async function authenticateDispatch(
  identifier: string,
  password: string,
): Promise<OperatorSession> {
  if (API_BASE_URL) {
    const session = await apiFetch<OperatorSession>('/api/dispatch/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    sessionStorage.setItem(SESSION_DISPATCH_KEY, JSON.stringify(session));
    window.dispatchEvent(new CustomEvent('hk-auth-changed'));
    return session;
  }
  throw new Error('Backend API URL is not configured.');
}

export async function fetchBookings(): Promise<BookingRecord[]> {
  if (API_BASE_URL) {
    return apiFetch<BookingRecord[]>('/api/dispatch/inquiries', undefined, true);
  }
  return getStoredBookings();
}

export async function updateBookingStatus(
  idOrRef: string,
  status: BookingStatus,
): Promise<BookingRecord[]> {
  if (API_BASE_URL) {
    await apiFetch<BookingRecord>(
      `/api/dispatch/inquiries/${encodeURIComponent(idOrRef)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true,
    );
    return fetchBookings();
  }
  const updated = getStoredBookings().map((b) =>
    b.referenceId === idOrRef ? { ...b, status } : b,
  );
  writeJson(STORAGE_BOOKINGS_KEY, updated);
  return updated;
}

export async function fetchSiteContent(): Promise<SiteContentResponse | null> {
  if (!API_BASE_URL) return null;
  if (!inFlightSiteContent) {
    inFlightSiteContent = apiFetch<SiteContentResponse>('/api/site-content')
      .then((res) => {
        if (res) lastKnownSiteContent = res;
        return res;
      })
      .catch(() => lastKnownSiteContent)
      .finally(() => {
        inFlightSiteContent = null;
      });
  }
  return inFlightSiteContent;
}

export async function fetchDispatchExpeditions(): Promise<Expedition[]> {
  if (API_BASE_URL) {
    return apiFetch<Expedition[]>('/api/dispatch/expeditions', undefined, true);
  }
  return getStoredExpeditions();
}

export async function createOrUpsertExpedition(
  dto: ParsedExpeditionDraft,
): Promise<Expedition> {
  return apiFetch<Expedition>(
    '/api/dispatch/expeditions',
    { method: 'POST', body: JSON.stringify(dto) },
    true,
  );
}

export async function updateFullExpedition(
  idOrSlug: string,
  patch: Record<string, unknown>,
): Promise<Expedition> {
  return apiFetch<Expedition>(
    `/api/dispatch/expeditions/${encodeURIComponent(idOrSlug)}`,
    { method: 'PUT', body: JSON.stringify(patch) },
    true,
  );
}

export async function deleteExpedition(id: string): Promise<void> {
  await apiFetch<{ deleted: boolean }>(
    `/api/dispatch/expeditions/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  );
}

export async function updateExpeditionPricingAndSeats(
  expeditionIdOrSlug: string,
  soloPriceUsd: number,
  soloPriceJpy: number,
  departureId: string,
  spotsLeft: number,
): Promise<Expedition[]> {
  if (API_BASE_URL) {
    const all = await fetchExpeditions();
    const target = all.find(
      (e) => e.id === expeditionIdOrSlug || e.slug === expeditionIdOrSlug,
    );
    const slug = target?.slug ?? expeditionIdOrSlug;
    await apiFetch<Expedition>(
      `/api/dispatch/expeditions/${encodeURIComponent(slug)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ soloPriceUsd, soloPriceJpy, departureId, spotsLeft }),
      },
      true,
    );
    return fetchExpeditions();
  }
  const updated = getStoredExpeditions();
  return updated;
}

export async function updateGuideProfile(
  expeditionIdOrSlug: string,
  guidePatch: Partial<SherpaGuide>,
): Promise<Expedition[]> {
  if (API_BASE_URL) {
    const all = await fetchExpeditions();
    const target = all.find(
      (e) => e.id === expeditionIdOrSlug || e.slug === expeditionIdOrSlug,
    );
    const slug = target?.slug ?? expeditionIdOrSlug;
    await apiFetch<Expedition>(
      `/api/dispatch/expeditions/${encodeURIComponent(slug)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ guide: guidePatch }),
      },
      true,
    );
    return fetchExpeditions();
  }
  return getStoredExpeditions();
}

export async function toggleStoryApproval(
  storyId: string,
  nextStatus?: 'APPROVED' | 'REJECTED' | 'PENDING',
): Promise<TrekkerStory[]> {
  if (API_BASE_URL) {
    const current = await fetchTrekkerStories(undefined, true);
    const target = current.find((s) => s.id === storyId);
    const status = nextStatus ?? (target?.approved ? 'REJECTED' : 'APPROVED');
    await apiFetch<TrekkerStory>(
      `/api/dispatch/reviews/${encodeURIComponent(storyId)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true,
    );
    return fetchTrekkerStories(undefined, true);
  }
  return getStoredStories();
}

export async function fetchStaffAccounts(): Promise<StaffAccount[]> {
  if (API_BASE_URL) {
    return apiFetch<StaffAccount[]>('/api/dispatch/staff', undefined, true);
  }
  return getStoredAccounts();
}

export async function updateOperatorCredentials(
  accountId: string,
  patch: {
    currentPassword?: string;
    username?: string;
    email?: string;
    password?: string;
    role?: StaffRole;
  },
): Promise<OperatorSession | null> {
  if (API_BASE_URL) {
    const current = getDispatchSession();
    if (current && current.accountId === accountId && patch.currentPassword) {
      const nextSession = await apiFetch<OperatorSession>(
        '/api/dispatch/me/credentials',
        {
          method: 'PATCH',
          body: JSON.stringify({
            currentPassword: patch.currentPassword,
            username: patch.username,
            email: patch.email,
            ...(patch.password ? { newPassword: patch.password } : {}),
          }),
        },
        true,
      );
      sessionStorage.setItem(SESSION_DISPATCH_KEY, JSON.stringify(nextSession));
      return nextSession;
    }

    await apiFetch<StaffAccount>(
      `/api/dispatch/staff/${encodeURIComponent(accountId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role: patch.role }),
      },
      true,
    );
    return current;
  }
  return getDispatchSession();
}

// ============================================================
// Admin Site Sections, Journal (Blogs), FAQs & Review Delete
// ============================================================

export async function deleteReview(id: string): Promise<TrekkerStory[]> {
  await apiFetch<{ deleted: boolean }>(
    `/api/dispatch/reviews/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  );
  return fetchTrekkerStories(undefined, true);
}

export async function fetchDispatchSiteSections(): Promise<SiteSectionRecord[]> {
  return apiFetch<SiteSectionRecord[]>('/api/dispatch/site-sections', undefined, true);
}

export async function updateSiteSection(
  key: string,
  data: Record<string, unknown>,
  label?: string,
): Promise<SiteSectionRecord> {
  return apiFetch<SiteSectionRecord>(
    '/api/dispatch/site-sections',
    { method: 'PUT', body: JSON.stringify({ key, label, data }) },
    true,
  );
}

export async function fetchDispatchJournal(): Promise<JournalPostRecord[]> {
  return apiFetch<JournalPostRecord[]>('/api/dispatch/journal', undefined, true);
}

export async function createJournalPost(
  payload: Omit<JournalPostRecord, 'id'>,
): Promise<JournalPostRecord> {
  return apiFetch<JournalPostRecord>(
    '/api/dispatch/journal',
    { method: 'POST', body: JSON.stringify(payload) },
    true,
  );
}

export async function updateJournalPost(
  id: string,
  payload: Partial<Omit<JournalPostRecord, 'id'>>,
): Promise<JournalPostRecord> {
  return apiFetch<JournalPostRecord>(
    `/api/dispatch/journal/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    true,
  );
}

export async function deleteJournalPost(id: string): Promise<void> {
  await apiFetch<{ deleted: boolean }>(
    `/api/dispatch/journal/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  );
}

export async function fetchDispatchFaqs(): Promise<HomeFaqRecord[]> {
  return apiFetch<HomeFaqRecord[]>('/api/dispatch/faqs', undefined, true);
}

export async function createHomeFaq(
  payload: Omit<HomeFaqRecord, 'id'>,
): Promise<HomeFaqRecord> {
  return apiFetch<HomeFaqRecord>(
    '/api/dispatch/faqs',
    { method: 'POST', body: JSON.stringify(payload) },
    true,
  );
}

export async function updateHomeFaq(
  id: string,
  payload: Partial<Omit<HomeFaqRecord, 'id'>>,
): Promise<HomeFaqRecord> {
  return apiFetch<HomeFaqRecord>(
    `/api/dispatch/faqs/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    true,
  );
}

export async function deleteHomeFaq(id: string): Promise<void> {
  await apiFetch<{ deleted: boolean }>(
    `/api/dispatch/faqs/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  );
}

// ============================================================
// Stealth Dev Bulk Studio (/dev-studio) Auth & API
// ============================================================

export function getDevSession(): DevSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_DEV_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DevSession;
  } catch {
    return null;
  }
}

export function signOutDevStudio(): void {
  sessionStorage.removeItem(SESSION_DEV_KEY);
  window.dispatchEvent(new CustomEvent('hk-auth-changed'));
}

export async function authenticateDevStudio(
  id: string,
  password: string,
): Promise<DevSession> {
  const session = await apiFetch<DevSession>('/api/dev/login', {
    method: 'POST',
    body: JSON.stringify({ id, password }),
  });
  sessionStorage.setItem(SESSION_DEV_KEY, JSON.stringify(session));
  window.dispatchEvent(new CustomEvent('hk-auth-changed'));
  return session;
}

export async function devBulkImportPdfs(
  files: File[],
  targetCategorySlug?: string,
): Promise<DevBulkImportResponse> {
  const session = getDevSession();
  const formData = new FormData();
  if (targetCategorySlug) {
    formData.append('targetCategorySlug', targetCategorySlug);
  }
  for (const file of files) {
    formData.append('files', file);
  }
  const res = await fetch(`${API_BASE_URL}/api/dev/bulk-import`, {
    method: 'POST',
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : undefined,
    body: formData,
  });
  if (!res.ok) {
    if (res.status === 401) signOutDevStudio();
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Bulk import failed (${res.status})`);
  }
  return (await res.json()) as DevBulkImportResponse;
}

export async function devCommitImport(
  expeditions: ParsedExpeditionDraft[],
  siteContents: SiteContentDraft[],
): Promise<{ savedExpeditions: string[]; savedSiteItems: string[] }> {
  const session = getDevSession();
  const res = await fetch(`${API_BASE_URL}/api/dev/commit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
    },
    body: JSON.stringify({ expeditions, siteContents }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Commit failed (${res.status})`);
  }
  return (await res.json()) as { savedExpeditions: string[]; savedSiteItems: string[] };
}

export async function devFetchExpeditions(): Promise<Expedition[]> {
  const session = getDevSession();
  const res = await fetch(`${API_BASE_URL}/api/dev/expeditions`, {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : undefined,
  });
  if (!res.ok) throw new Error(`Fetch failed (${res.status})`);
  return (await res.json()) as Expedition[];
}

export async function devDeleteExpedition(id: string): Promise<void> {
  const session = getDevSession();
  const res = await fetch(`${API_BASE_URL}/api/dev/expeditions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : undefined,
  });
  if (!res.ok) throw new Error(`Delete failed (${res.status})`);
}

export function getAnyOperatorToken(): string | null {
  return getDispatchSession()?.token ?? getDevSession()?.token ?? null;
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('/uploads/')) {
    return `${API_BASE_URL}${url}`;
  }
  return url;
}

export interface UploadedMediaFile {
  url: string;
  width: number;
  height: number;
  bytes: number;
  originalName: string;
}

async function compressImageForUpload(file: File, maxWidth: number): Promise<File> {
  if (file.size <= 3 * 1024 * 1024 || !file.type.startsWith('image/')) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', 0.92),
    );
    if (!blob || blob.size >= file.size) return file;
    const cleanName = file.name.replace(/\.[^/.]+$/, '') + '.webp';
    return new File([blob], cleanName, { type: 'image/webp' });
  } catch {
    return file;
  }
}

export async function uploadMediaFiles(
  files: File[],
  slotKind: 'hero' | 'gallery' | 'card' | 'avatar' = 'gallery',
): Promise<{ files: UploadedMediaFile[]; url: string }> {
  const token = getAnyOperatorToken();
  if (!token) throw new Error('Operator authentication required');
  const maxWidth = slotKind === 'card' || slotKind === 'avatar' ? 1600 : 2400;
  const prepared = await Promise.all(files.map((f) => compressImageForUpload(f, maxWidth)));
  const formData = new FormData();
  formData.append('slotKind', slotKind);
  for (const file of prepared) {
    formData.append('files', file);
  }
  const res = await fetch(`${API_BASE_URL}/api/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Upload failed (${res.status})`);
  }
  return (await res.json()) as { files: UploadedMediaFile[]; url: string };
}

export interface LegalDocumentItem {
  id: string;
  titleEn: string;
  titleJa: string;
  url: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
}

export interface UploadedDocumentFile {
  url: string;
  originalName: string;
  mimeType: string;
  bytes: number;
}

export async function uploadDocumentFiles(
  files: File[],
): Promise<{ files: UploadedDocumentFile[]; url: string }> {
  const token = getAnyOperatorToken();
  if (!token) throw new Error('Operator authentication required');
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  const res = await fetch(`${API_BASE_URL}/api/media/upload-document`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Document upload failed (${res.status})`);
  }
  return (await res.json()) as { files: UploadedDocumentFile[]; url: string };
}

export type MediaSlotTargetType =
  | 'expedition_hero'
  | 'expedition_gallery'
  | 'expedition_guide'
  | 'site_section'
  | 'journal_post'
  | 'gallery_archive';

export interface MediaSlotPatchPayload {
  targetType: MediaSlotTargetType;
  targetId: string;
  action: 'set' | 'append' | 'remove' | 'reorder';
  imageUrl?: string;
  galleryUrls?: string[];
  fieldKey?: string;
  captionEn?: string;
  captionJa?: string;
  regionId?: string;
}

export async function patchMediaSlot(
  payload: MediaSlotPatchPayload,
): Promise<Record<string, unknown>> {
  const token = getAnyOperatorToken();
  if (!token) throw new Error('Operator authentication required');
  const res = await fetch(`${API_BASE_URL}/api/media/slot`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Slot update failed (${res.status})`);
  }
  return (await res.json()) as Record<string, unknown>;
}

export async function deleteMediaFile(imageUrl: string): Promise<void> {
  const token = getAnyOperatorToken();
  if (!token) throw new Error('Operator authentication required');
  const res = await fetch(`${API_BASE_URL}/api/media`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ imageUrl }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Delete failed (${res.status})`);
  }
}

export async function duplicateDispatchExpedition(id: string): Promise<Expedition> {
  return apiFetch<Expedition>(
    `/api/dispatch/expeditions/${encodeURIComponent(id)}/duplicate`,
    { method: 'POST' },
    true,
  );
}

export async function verifyDispatchSession(): Promise<boolean> {
  try {
    await apiFetch<{ authenticated: boolean }>('/api/dispatch/me', undefined, true);
    return true;
  } catch {
    return false;
  }
}

export async function verifyDevSession(): Promise<boolean> {
  const session = getDevSession();
  if (!session?.token) return false;
  try {
    const res = await fetch(`${API_BASE_URL}/api/dev/me`, {
      headers: { Authorization: `Bearer ${session.token}` },
    });
    if (!res.ok) {
      if (res.status === 401) signOutDevStudio();
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function requestDispatchPasswordReset(identifier: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>('/api/dispatch/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ identifier }),
  });
}

export async function confirmDispatchPasswordReset(
  token: string,
  newPassword: string,
): Promise<{ updated: boolean; username: string }> {
  return apiFetch<{ updated: boolean; username: string }>('/api/dispatch/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  });
}

export async function fetchEmailLogs(): Promise<EmailNotificationLogRecord[]> {
  return apiFetch<EmailNotificationLogRecord[]>('/api/dispatch/email-logs', undefined, true);
}

export async function fetchDispatchSettings(): Promise<SiteSettingsRecord> {
  return apiFetch<SiteSettingsRecord>('/api/dispatch/settings', undefined, true);
}

export async function updateDispatchSettings(
  payload: SiteSettingsRecord,
): Promise<SiteSettingsRecord> {
  return apiFetch<SiteSettingsRecord>(
    '/api/dispatch/settings',
    { method: 'PUT', body: JSON.stringify(payload) },
    true,
  );
}

export async function downloadDispatchBackup(): Promise<void> {
  const token = getAnyOperatorToken();
  if (!token) throw new Error('Authentication required');
  const res = await fetch(`${API_BASE_URL}/api/dispatch/export-backup`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Backup export failed (${res.status})`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `himalaya-keshiki-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function fetchCategories(): Promise<CatalogCategoryRecord[]> {
  if (!API_BASE_URL) return [];
  try {
    return await apiFetch<CatalogCategoryRecord[]>('/api/categories');
  } catch {
    return [];
  }
}

export async function fetchDispatchCategories(): Promise<CatalogCategoryRecord[]> {
  return apiFetch<CatalogCategoryRecord[]>('/api/dispatch/categories', undefined, true);
}

export async function createDispatchCategory(
  payload: Omit<CatalogCategoryRecord, 'id'>,
): Promise<CatalogCategoryRecord> {
  return apiFetch<CatalogCategoryRecord>(
    '/api/dispatch/categories',
    { method: 'POST', body: JSON.stringify(payload) },
    true,
  );
}

export async function updateDispatchCategory(
  id: string,
  payload: Partial<Omit<CatalogCategoryRecord, 'id'>>,
): Promise<CatalogCategoryRecord> {
  return apiFetch<CatalogCategoryRecord>(
    `/api/dispatch/categories/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    true,
  );
}

export async function deleteDispatchCategory(
  id: string,
  reassignToSlug?: string,
): Promise<void> {
  const q = reassignToSlug ? `?reassignToSlug=${encodeURIComponent(reassignToSlug)}` : '';
  await apiFetch<{ deleted: boolean }>(
    `/api/dispatch/categories/${encodeURIComponent(id)}${q}`,
    { method: 'DELETE' },
    true,
  );
}
