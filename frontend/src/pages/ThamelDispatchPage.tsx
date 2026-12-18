import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Edit3,
  FileText,
  Globe,
  HelpCircle,
  Images,
  KeyRound,
  Layers,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import {
  authenticateDispatch,
  confirmDispatchPasswordReset,
  createOrUpsertExpedition,
  deleteExpedition,
  deleteReview,
  downloadDispatchBackup,
  duplicateDispatchExpedition,
  fetchBookings,
  fetchDispatchCategories,
  fetchDispatchExpeditions,
  fetchDispatchFaqs,
  fetchDispatchJournal,
  fetchDispatchSiteSections,
  fetchEmailLogs,
  fetchStaffAccounts,
  fetchTrekkerStories,
  getDispatchSession,
  requestDispatchPasswordReset,
  signOutDispatch,
  toggleStoryApproval,
  updateBookingStatus,
  updateExpeditionPricingAndSeats,
  updateGuideProfile,
  updateOperatorCredentials,
  verifyDispatchSession,
} from '../services/api';
import {
  CategoriesCmsPanel,
} from '../components/dispatch/CategoriesCmsPanel';
import { isTourExpedition } from '../utils/region';
import { jpyToUsd, usdToJpy } from '../utils/pricing';
import { DevBulkUploaderPanel } from '../components/dispatch/DevBulkUploaderPanel';
import { ExpeditionFullEditorModal } from '../components/dispatch/ExpeditionFullEditorModal';
import { LivePageEditorPanel } from '../components/dispatch/LivePageEditorPanel';
import {
  AboutMeLeaderMediaPanel,
  GalleryArchiveManagerPanel,
  HomeFaqManagerPanel,
  JournalManagerPanel,
  LegalDocsManagerPanel,
  SiteSectionsEditor,
} from '../components/dispatch/SiteContentCmsPanels';
import type {
  BookingRecord,
  BookingStatus,
  CatalogCategoryRecord,
  EmailNotificationLogRecord,
  Expedition,
  HomeFaqRecord,
  JournalPostRecord,
  OperatorSession,
  SiteSectionRecord,
  StaffAccount,
  StaffRole,
  TrekkerStory,
} from '../types/api';

type ConsoleTab =
  | 'bulk-uploader'
  | 'live-editor'
  | 'categories'
  | 'expeditions'
  | 'site-sections'
  | 'gallery'
  | 'legal-docs'
  | 'journal'
  | 'faqs'
  | 'bookings'
  | 'guides'
  | 'email-logs'
  | 'account';

interface ThamelDispatchPageProps {
  isDevMode?: boolean;
  devId?: string;
  onDevSignOut?: () => void;
}

export const ThamelDispatchPage: React.FC<ThamelDispatchPageProps> = ({
  isDevMode = false,
  devId,
  onDevSignOut,
}) => {
  const [session, setSession] = useState<OperatorSession | null>(() =>
    isDevMode ? null : getDispatchSession(),
  );
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<ConsoleTab>(
    isDevMode ? 'bulk-uploader' : 'expeditions',
  );
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [bookingFilter, setBookingFilter] = useState<'All' | BookingStatus>('All');
  const [bookingQuery, setBookingQuery] = useState('');
  const [expeditionSubTab, setExpeditionSubTab] = useState<'all' | 'trek' | 'activities' | 'tour'>('all');
  const [expeditionQuery, setExpeditionQuery] = useState('');
  const [expeditionRegionFilter, setExpeditionRegionFilter] = useState<string>('all');
  const [expeditionStatusFilter, setExpeditionStatusFilter] = useState<'all' | 'PUBLISHED' | 'DRAFT'>('all');
  const [expeditionGradeFilter, setExpeditionGradeFilter] = useState<'all' | 'II' | 'IV' | 'IV+'>('all');
  const [dirtyRows, setDirtyRows] = useState<
    Record<string, { exp: Expedition; usd: number; jpy: number; departureId: string; spots: number }>
  >({});
  const [savingAll, setSavingAll] = useState(false);
  const [categories, setCategories] = useState<CatalogCategoryRecord[]>([]);
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [siteSections, setSiteSections] = useState<SiteSectionRecord[]>([]);
  const [journalPosts, setJournalPosts] = useState<JournalPostRecord[]>([]);
  const [homeFaqs, setHomeFaqs] = useState<HomeFaqRecord[]>([]);
  const [stories, setStories] = useState<TrekkerStory[]>([]);
  const [accounts, setAccounts] = useState<StaffAccount[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailNotificationLogRecord[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken') ?? '';
  });
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetResult, setResetResult] = useState<string | null>(null);
  const [editingExpedition, setEditingExpedition] = useState<Expedition | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    label: string;
    action: () => Promise<void>;
  } | null>(null);

  // Account self-service state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const effectiveSession: OperatorSession | null = isDevMode
    ? devId
      ? {
          token: '',
          accountId: devId,
          username: devId,
          email: 'dev@himalayakeshiki.com',
          displayName: 'Dev Studio (Admin)',
          role: 'ADMIN',
          issuedAt: new Date().toISOString(),
        }
      : null
    : session;

  useEffect(() => {
    if (!effectiveSession) return;
    const loadWorkspace = () => {
      setNewUsername(effectiveSession.username);
      setNewEmail(effectiveSession.email);
      Promise.all([
        fetchBookings(),
        fetchDispatchCategories(),
        fetchDispatchExpeditions(),
        fetchTrekkerStories(undefined, true),
        fetchDispatchSiteSections(),
        fetchDispatchJournal(),
        fetchDispatchFaqs(),
        fetchEmailLogs(),
        effectiveSession.role === 'ADMIN' ? fetchStaffAccounts() : Promise.resolve([]),
      ])
        .then(([b, cats, e, s, sec, jrn, fq, logs, a]) => {
          setBookings(b);
          setCategories(cats);
          setExpeditions(e);
          setStories(s);
          setSiteSections(sec);
          setJournalPosts(jrn);
          setHomeFaqs(fq);
          setEmailLogs(logs);
          setAccounts(a);
        })
        .catch(() => {
          if (!isDevMode) setSession(getDispatchSession());
        });
    };

    if (isDevMode) {
      loadWorkspace();
      return;
    }

    verifyDispatchSession().then((ok) => {
      if (!ok) {
        setSession(null);
        return;
      }
      loadWorkspace();
    });
  }, [session, devId, isDevMode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const nextSession = await authenticateDispatch(identifier, password);
      setSession(nextSession);
      setPassword('');
    } catch {
      setAuthError('Authentication failed. Verify your operator ID and password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = () => {
    if (isDevMode && onDevSignOut) {
      onDevSignOut();
      return;
    }
    signOutDispatch();
    setSession(null);
  };

  const handleStatusChange = async (idOrRef: string, status: BookingStatus) => {
    const updated = await updateBookingStatus(idOrRef, status);
    setBookings(updated);
    showToast(`Updated booking status to ${status}`);
  };

  const handleSaveExpeditionRow = async (
    exp: Expedition,
    soloUsd: number,
    soloJpy: number,
    depId: string,
    spots: number,
  ) => {
    const updated = await updateExpeditionPricingAndSeats(
      exp.id,
      soloUsd,
      soloJpy,
      depId,
      spots,
    );
    setExpeditions(updated);
    showToast(`Saved pricing & seats for ${exp.title.en}`);
  };

  const handleToggleStory = async (storyId: string) => {
    const updated = await toggleStoryApproval(storyId);
    setStories(updated);
    showToast('Updated trekker review visibility');
  };

  const handleSaveGuide = async (expId: string, name: string, license: string) => {
    const updated = await updateGuideProfile(expId, { name, nmaLicense: license });
    setExpeditions(updated);
    showToast('Updated guide roster entry');
  };

  const handleSelfAccountSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    try {
      const nextSession = await updateOperatorCredentials(session.accountId, {
        currentPassword,
        username: newUsername,
        email: newEmail,
        password: newPassword || undefined,
      });
      if (nextSession) setSession(nextSession);
      setCurrentPassword('');
      setNewPassword('');
      if (session.role === 'ADMIN') {
        setAccounts(await fetchStaffAccounts());
      }
      showToast('Operator credentials updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update credentials');
    }
  };

  const handleRoleUpdate = async (accountId: string, role: StaffRole) => {
    await updateOperatorCredentials(accountId, { role });
    setAccounts(await fetchStaffAccounts());
    showToast('Updated staff role');
  };

  // Unauthenticated Minimal Kathmandu Dispatch Login Gate (Zero credential hints)
  if (!effectiveSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B111E] px-4 py-16 text-white">
        <div className="w-full max-w-md rounded-lg border border-white/15 bg-[#11192E] p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#D9381E] font-mincho text-lg font-semibold text-white">
              山
            </div>
            <div>
              <h1 className="font-serif text-2xl font-medium text-white">
                Kathmandu Dispatch
              </h1>
              <p className="text-[13px] text-slate-400">Operations &amp; Roster Gate</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="op-id"
                className="block text-[13px] font-medium text-slate-300"
              >
                Staff / Admin ID (Email or Username)
              </label>
              <input
                id="op-id"
                required
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B111E] px-3.5 py-2.5 text-sm text-white focus:border-[#E6B85C] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="op-password"
                className="block text-[13px] font-medium text-slate-300"
              >
                Password
              </label>
              <input
                id="op-password"
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B111E] px-3.5 py-2.5 text-sm text-white focus:border-[#E6B85C] focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-md border border-[#D9381E]/50 bg-[#D9381E]/15 px-3 py-2 text-[13px] text-rose-200">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-md bg-[#D9381E] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {authLoading ? 'Verifying...' : 'Sign In to Dispatch'}
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setForgotOpen(true);
                  setForgotMessage(null);
                }}
                className="text-xs font-medium text-slate-400 underline-offset-4 hover:text-[#E6B85C] hover:underline"
              >
                Forgot Password?
              </button>
            </div>
          </form>

          {resetToken && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setResetResult(null);
                try {
                  const res = await confirmDispatchPasswordReset(resetToken, resetNewPassword);
                  setResetResult(`Password updated for ${res.username}. You can now sign in.`);
                  setResetToken('');
                  setResetNewPassword('');
                  window.history.replaceState({}, '', '/thamel-dispatch');
                } catch (err) {
                  setResetResult(err instanceof Error ? err.message : 'Reset failed');
                }
              }}
              className="mt-6 space-y-3 rounded-md border border-[#E6B85C]/30 bg-[#0B111E] p-4"
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-[#E6B85C]">
                Set New Operator Password
              </div>
              <input
                required
                minLength={8}
                type="password"
                placeholder="New strong password (min 8 chars)"
                value={resetNewPassword}
                onChange={(e) => setResetNewPassword(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-[#111827] px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="w-full rounded-md bg-[#E6B85C] py-2 text-xs font-semibold text-[#0B111E] hover:bg-[#F5D076]"
              >
                Confirm Password Reset
              </button>
              {resetResult && <p className="text-xs text-slate-300">{resetResult}</p>}
            </form>
          )}

          {forgotOpen && (
            <div className="mt-6 rounded-md border border-white/15 bg-[#0B111E] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#E6B85C]">
                  Operator Password Recovery
                </span>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Close
                </button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await requestDispatchPasswordReset(forgotIdentifier);
                  setForgotMessage(res.message);
                }}
                className="mt-3 space-y-2.5"
              >
                <input
                  required
                  type="text"
                  placeholder="Enter your username or email"
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-[#111827] px-3 py-2 text-sm text-white"
                />
                <button
                  type="submit"
                  className="w-full rounded-md bg-white/10 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Send Reset Link
                </button>
                {forgotMessage && (
                  <p className="text-xs text-emerald-300">{forgotMessage}</p>
                )}
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  const visibleBookings = bookings.filter((b) => {
    if (bookingFilter !== 'All' && b.status !== bookingFilter) return false;
    const q = bookingQuery.trim().toLowerCase();
    if (!q) return true;
    return `${b.guestName} ${b.guestEmail} ${b.referenceId} ${b.expeditionSlug}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F1B2E]">
      {/* Operations Top Bar */}
      <header className="border-b border-white/10 bg-[#0E1729] px-4 py-4 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#D9381E] font-mincho text-base font-semibold text-white">
              山
            </div>
            <div>
              <div className="font-serif text-xl font-medium text-white">
                {isDevMode ? 'Himalaya Keshiki · Unified Dev & Admin Studio' : 'Thamel Operations Dispatch'}
              </div>
              <div className="text-[13px] text-slate-300">
                {isDevMode
                  ? `Developer: ${effectiveSession.username} · Smart PDF Guardrails + Full CMS`
                  : `Operator: ${effectiveSession.displayName} (${effectiveSession.username})`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[13px] font-semibold ${
                effectiveSession.role === 'ADMIN'
                  ? 'bg-[#D9381E] text-white'
                  : 'bg-white/10 text-[#E6B85C]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{isDevMode ? 'DEV · ADMIN' : effectiveSession.role}</span>
            </span>

            <button
              type="button"
              onClick={async () => {
                try {
                  await downloadDispatchBackup();
                  showToast('Catalog backup downloaded.');
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Backup export failed');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-white/15"
            >
              <Download className="h-3.5 w-3.5 text-[#E6B85C]" />
              <span>Export Catalog Backup (.json)</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-white/15"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
        {toast && (
          <div className="mb-6 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Console Tab Navigation */}
        <div className="mb-8 flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm">
          {[
            ...(isDevMode
              ? [{ id: 'bulk-uploader' as ConsoleTab, label: '0. Mass PDF Uploader', icon: UploadCloud }]
              : []),
            { id: 'live-editor' as ConsoleTab, label: 'Edit Live Page', icon: Edit3 },
            { id: 'categories' as ConsoleTab, label: 'Categories & Treks', icon: Layers },
            { id: 'expeditions' as ConsoleTab, label: '1. Expeditions, Tours & Flights', icon: Calendar },
            { id: 'site-sections' as ConsoleTab, label: '2. Home Page & Global Sections', icon: Globe },
            { id: 'gallery' as ConsoleTab, label: 'Gallery', icon: Images },
            { id: 'legal-docs' as ConsoleTab, label: 'Legal Docs', icon: FileText },
            { id: 'journal' as ConsoleTab, label: '3. Himalayan Journal (Blogs)', icon: BookOpen },
            { id: 'faqs' as ConsoleTab, label: '4. Home FAQs', icon: HelpCircle },
            { id: 'bookings' as ConsoleTab, label: '5. Bookings & Inquiries', icon: ClipboardList },
            { id: 'guides' as ConsoleTab, label: '6. Guides & Reviews', icon: Users },
            { id: 'email-logs' as ConsoleTab, label: '7. Email Logs', icon: Mail },
            ...(!isDevMode
              ? [{ id: 'account' as ConsoleTab, label: 'Operator Account', icon: KeyRound }]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[#0E1729] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F1B2E]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 0: Stealth Mass PDF Uploader (Dev Mode Only) */}
        {isDevMode && activeTab === 'bulk-uploader' && (
          <DevBulkUploaderPanel
            categories={categories}
            catalog={expeditions}
            onCommitted={async () => {
              setExpeditions(await fetchDispatchExpeditions());
            }}
            onToast={showToast}
          />
        )}

        {/* Categories & Massifs Manager */}
        {activeTab === 'live-editor' && (
          <LivePageEditorPanel
            expeditions={expeditions}
            siteSections={siteSections}
            categories={categories}
            onRefreshExpeditions={async () => setExpeditions(await fetchDispatchExpeditions())}
            onRefreshSections={async () => setSiteSections(await fetchDispatchSiteSections())}
            onToast={showToast}
          />
        )}

        {activeTab === 'categories' && (
          <CategoriesCmsPanel
            categories={categories}
            onRefresh={async () => {
              setCategories(await fetchDispatchCategories());
            }}
            onToast={showToast}
          />
        )}

        {/* Tab 1: Inquiries & Reservations */}
        {activeTab === 'bookings' && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-serif text-2xl font-medium text-[#0F1B2E]">
                Incoming Reservations ({visibleBookings.length})
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-1.5">
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={bookingQuery}
                    onChange={(e) => setBookingQuery(e.target.value)}
                    placeholder="Search guest, email, ref..."
                    className="w-44 bg-transparent text-xs text-[#0F1B2E] placeholder:text-slate-400 focus:outline-none sm:w-56"
                  />
                  {bookingQuery && (
                    <button
                      type="button"
                      onClick={() => setBookingQuery('')}
                      aria-label="Clear booking search"
                      className="text-slate-400 hover:text-[#0F1B2E]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                {(['All', 'Pending', 'Flight Held', 'Confirmed'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setBookingFilter(status)}
                    className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${
                      bookingFilter === status
                        ? 'bg-[#D9381E] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {visibleBookings.map((b) => (
                <div
                  key={b.referenceId}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-[#F8FAFC] p-5 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-md bg-[#0E1729] px-2.5 py-0.5 text-[13px] font-semibold text-white tabular-nums">
                        {b.referenceId}
                      </span>
                      <span className="text-base font-semibold text-[#0F1B2E]">
                        {b.expeditionTitle}
                      </span>
                    </div>
                    <div className="text-[14px] text-slate-600">
                      Guest: <strong>{b.guestName}</strong> ({b.guestEmail}) · Departure:{' '}
                      <span className="tabular-nums">{b.departureDate}</span> · Tier:{' '}
                      {b.groupSize} pax {b.discountPct > 0 ? `(Save ${b.discountPct}%)` : ''}
                    </div>
                    <div className="text-[13px] text-slate-500">
                      Add-ons: {b.addOns.length > 0 ? b.addOns.join(', ') : 'None'} · Estimate:{' '}
                      <strong className="text-[#0F1B2E] tabular-nums">
                        {b.currency === 'JPY'
                          ? `¥${b.estimatedTotal.toLocaleString()}`
                          : `$${b.estimatedTotal.toLocaleString()}`}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(['Pending', 'Flight Held', 'Confirmed'] as BookingStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleStatusChange(b.id ?? b.referenceId, st)}
                        className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                          b.status === st
                            ? 'bg-[#D9381E] text-white'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 1: Expeditions, Tours & Flights (Single Create, Full Edit & Delete — NO Bulk PDF) */}
        {activeTab === 'expeditions' && (() => {
          const classifyGroup = (e: Expedition): 'trek' | 'activities' | 'tour' => {
            if (e.navGroup === 'Activities') return 'activities';
            if (e.navGroup === 'Tour' || isTourExpedition(e)) return 'tour';
            return 'trek';
          };
          const trekList = expeditions.filter((e) => classifyGroup(e) === 'trek');
          const activityList = expeditions.filter((e) => classifyGroup(e) === 'activities');
          const tourList = expeditions.filter((e) => classifyGroup(e) === 'tour');
          const baseList =
            expeditionSubTab === 'trek'
              ? trekList
              : expeditionSubTab === 'activities'
                ? activityList
                : expeditionSubTab === 'tour'
                  ? tourList
                  : expeditions;
          const regionOptions = Array.from(
            new Set(
              expeditions
                .map((e) => e.region || e.category || '')
                .filter(Boolean),
            ),
          ).sort();
          const expQ = expeditionQuery.trim().toLowerCase();
          const visibleExpeditions = baseList.filter((exp) => {
            if (expeditionRegionFilter !== 'all') {
              const rMatch =
                exp.region === expeditionRegionFilter || exp.category === expeditionRegionFilter;
              if (!rMatch) return false;
            }
            if (expeditionStatusFilter !== 'all') {
              const st = exp.status ?? 'PUBLISHED';
              if (st !== expeditionStatusFilter) return false;
            }
            if (expeditionGradeFilter !== 'all' && exp.grade !== expeditionGradeFilter) {
              return false;
            }
            if (!expQ) return true;
            const hay = `${exp.title.en} ${exp.title.ja} ${exp.slug} ${exp.region} ${exp.category ?? ''} ${exp.navGroup ?? ''} ${exp.maxAltitudeM}`
              .toLowerCase();
            return hay.includes(expQ);
          });
          const hasExpFilters =
            Boolean(expQ) ||
            expeditionRegionFilter !== 'all' ||
            expeditionStatusFilter !== 'all' ||
            expeditionGradeFilter !== 'all';
          const dirtyCount = Object.keys(dirtyRows).length;

          const handleSaveAllRows = async () => {
            const entries = Object.values(dirtyRows);
            if (entries.length === 0) {
              showToast('No unsaved row edits to save.');
              return;
            }
            setSavingAll(true);
            try {
              await Promise.all(
                entries.map((row) =>
                  handleSaveExpeditionRow(row.exp, row.usd, row.jpy, row.departureId, row.spots),
                ),
              );
              setDirtyRows({});
              showToast(`Saved ${entries.length} modified offering(s)!`);
            } finally {
              setSavingAll(false);
            }
          };

          return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#0F1B2E]">
                  Offerings CMS ({expeditions.length})
                </h2>
                <p className="text-[13px] text-slate-500">
                  Separated into Treks, Activities, and Tours. Massifs apply exclusively to Treks.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={savingAll || dirtyCount === 0}
                  onClick={() => void handleSaveAllRows()}
                  className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold shadow-sm transition-colors ${
                    dirtyCount > 0
                      ? 'bg-[#0E1729] text-white hover:bg-[#D9381E]'
                      : 'border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <span>
                    {savingAll
                      ? 'Saving All...'
                      : dirtyCount > 0
                        ? `Save All (${dirtyCount})`
                        : 'Save All'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const stamp = Date.now().toString(36);
                    const isTour = expeditionSubTab === 'tour';
                    const isAct = expeditionSubTab === 'activities';
                    const created = await createOrUpsertExpedition({
                      slug: `custom-offering-${stamp}`,
                      regionId: 'everest',
                      category: isTour ? 'overland-jeep' : isAct ? 'peak-climbing' : 'trekking',
                      navGroup: isTour ? 'Tour' : isAct ? 'Activities' : 'Trekking in Nepal',
                      categoryLabelEn: isTour
                        ? 'Himalayan Tour'
                        : isAct
                          ? 'Alpine Activity'
                          : 'Himalayan Expedition',
                      categoryLabelJa: 'ヒマラヤ遠征',
                      status: 'DRAFT',
                      grade: 'II',
                      maxAltitudeM: 3800,
                      durationDays: 7,
                      basePriceUsd: 980,
                      basePriceJpy: 149000,
                      coordinates: '27°59\'46"N 86°49\'43"E',
                      lat: 27.9961,
                      lng: 86.8286,
                      heroImage: '',
                      gallery: [],
                      titleEn: `New Himalayan Offering (${stamp})`,
                      titleJa: `新規ヒマラヤ遠征 (${stamp})`,
                      subtitleEn: 'Draft offering ready for dossier editing.',
                      subtitleJa: '下書き遠征プラン',
                      tategakiJa: 'ヒマラヤ景色・神々の座へ',
                      summaryEn: 'Edit this overview in the Full Dossier Editor.',
                      summaryJa: '概要を編集してください。',
                      bestSeasonEn: 'Mar–May, Oct–Nov',
                      bestSeasonJa: '春・秋',
                      kigoEn: 'Spring & Autumn',
                      kigoJa: '春・秋',
                      atAGlance: [{ label: 'Duration', value: '7 Days' }],
                      highlights: [{ ja: 'ハイライト', en: 'Curated Himalayan route' }],
                      editorialSections: [],
                      elevationProfile: [],
                      itinerary: [],
                      inclusions: [],
                      exclusions: [],
                      packingList: [],
                      packingChecklist: [],
                      faqs: [],
                      guide: {
                        id: 'guide-thamel-lead',
                        name: 'Pasang Dorjee Sherpa',
                        kanjiOrTitle: 'NMA Guide',
                        nmaLicense: 'NMA #4812',
                        languages: { ja: '日本語 · English', en: '日本語 · English' },
                        summitRecord: { ja: '65+ Summits', en: '65+ Summits' },
                        experienceYears: 16,
                        bio: { ja: '安全第一', en: 'Safety first.' },
                        portraitUrl: '',
                      },
                      departures2027: [],
                      groupTiers: [],
                      addOns: [],
                    });
                    setExpeditions(await fetchDispatchExpeditions());
                    setEditingExpedition(created);
                    showToast('Created draft offering');
                  }}
                  className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#B91C1C]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Single Offering</span>
                </button>
              </div>
            </div>

            {/* Sub-tabs: All / Treks / Activities / Tours */}
            <div className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-2 shadow-sm">
              {(
                [
                  { id: 'all', label: `All Offerings (${expeditions.length})` },
                  { id: 'trek', label: `Treks (${trekList.length})` },
                  { id: 'activities', label: `Activities (${activityList.length})` },
                  { id: 'tour', label: `Tours (${tourList.length})` },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setExpeditionSubTab(sub.id)}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                    expeditionSubTab === sub.id
                      ? 'bg-[#0E1729] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {/* Search & Filters Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
              <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={expeditionQuery}
                  onChange={(e) => setExpeditionQuery(e.target.value)}
                  placeholder="Search by title, slug, region, or altitude..."
                  className="w-full bg-transparent text-sm text-[#0F1B2E] placeholder:text-slate-400 focus:outline-none"
                />
                {expeditionQuery && (
                  <button
                    type="button"
                    onClick={() => setExpeditionQuery('')}
                    aria-label="Clear search"
                    className="text-slate-400 hover:text-[#0F1B2E]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={expeditionRegionFilter}
                  onChange={(e) => setExpeditionRegionFilter(e.target.value)}
                  aria-label="Filter by region"
                  className="rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F1B2E]"
                >
                  <option value="all">All Regions</option>
                  {regionOptions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>

                <select
                  value={expeditionStatusFilter}
                  onChange={(e) =>
                    setExpeditionStatusFilter(e.target.value as 'all' | 'PUBLISHED' | 'DRAFT')
                  }
                  aria-label="Filter by status"
                  className="rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F1B2E]"
                >
                  <option value="all">All Statuses</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                </select>

                <select
                  value={expeditionGradeFilter}
                  onChange={(e) =>
                    setExpeditionGradeFilter(e.target.value as 'all' | 'II' | 'IV' | 'IV+')
                  }
                  aria-label="Filter by grade"
                  className="rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F1B2E]"
                >
                  <option value="all">All Grades</option>
                  <option value="II">Grade II</option>
                  <option value="IV">Grade IV</option>
                  <option value="IV+">Grade IV+</option>
                </select>

                {hasExpFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setExpeditionQuery('');
                      setExpeditionRegionFilter('all');
                      setExpeditionStatusFilter('all');
                      setExpeditionGradeFilter('all');
                    }}
                    className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#D9381E] hover:bg-[#FDF2F0]"
                  >
                    Reset
                  </button>
                )}

                <span className="px-1 text-xs font-semibold text-slate-500 tabular-nums">
                  {visibleExpeditions.length} / {baseList.length}
                </span>
              </div>
            </div>

            {visibleExpeditions.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                No matching offerings found. Try clearing your search or filters.
              </div>
            ) : (
              visibleExpeditions.map((exp) => {
              const solo = exp.pricingTiers.find((t) => t.groupSize === '1') ?? exp.pricingTiers[0];
              const firstDep = exp.departures2027[0];
              return (
                <ExpeditionEditorRow
                  key={exp.id}
                  exp={exp}
                  initialUsd={solo?.priceUsd ?? 490}
                  initialJpy={solo?.priceJpy ?? 74000}
                  initialSpots={firstDep?.spotsLeft ?? 4}
                  departureId={firstDep?.id ?? ''}
                  departureLabel={firstDep?.startDate ?? '2027'}
                  canDelete={true}
                  isDirty={Boolean(dirtyRows[exp.id])}
                  onDirtyChange={(usd, jpy, spots) =>
                    setDirtyRows((prev) => ({
                      ...prev,
                      [exp.id]: {
                        exp,
                        usd,
                        jpy,
                        departureId: firstDep?.id ?? '',
                        spots,
                      },
                    }))
                  }
                  onSave={async (targetExp, usd, jpy, depId, spots) => {
                    await handleSaveExpeditionRow(targetExp, usd, jpy, depId, spots);
                    setDirtyRows((prev) => {
                      const next = { ...prev };
                      delete next[targetExp.id];
                      return next;
                    });
                  }}
                  onEditFull={() => setEditingExpedition(exp)}
                  onDuplicate={async () => {
                    const cloned = await duplicateDispatchExpedition(exp.id);
                    setExpeditions(await fetchDispatchExpeditions());
                    showToast(`Duplicated as draft: ${cloned.title.en}`);
                  }}
                  onDelete={() =>
                    setPendingDelete({
                      label: `Offering "${exp.title.en}"`,
                      action: async () => {
                        await deleteExpedition(exp.id);
                        setExpeditions(await fetchDispatchExpeditions());
                        showToast(`Deleted ${exp.title.en}`);
                      },
                    })
                  }
                />
              );
            }))}
          </div>
          );
        })()}

        {/* Tab 2: Home Page & Global Sections */}
        {activeTab === 'site-sections' && (
          <SiteSectionsEditor
            sections={siteSections}
            onSaved={async () => setSiteSections(await fetchDispatchSiteSections())}
            onToast={showToast}
          />
        )}

        {/* Gallery Photo Uploader */}
        {activeTab === 'gallery' && (
          <div className="space-y-8">
            <AboutMeLeaderMediaPanel
              sections={siteSections}
              onSaved={async () => setSiteSections(await fetchDispatchSiteSections())}
              onToast={showToast}
            />
            <GalleryArchiveManagerPanel
              sections={siteSections}
              onSaved={async () => setSiteSections(await fetchDispatchSiteSections())}
              onToast={showToast}
            />
          </div>
        )}

        {/* Legal Documents Uploader */}
        {activeTab === 'legal-docs' && (
          <LegalDocsManagerPanel
            sections={siteSections}
            onSaved={async () => setSiteSections(await fetchDispatchSiteSections())}
            onToast={showToast}
          />
        )}

        {/* Tab 3: Himalayan Journal (Blogs) */}
        {activeTab === 'journal' && (
          <JournalManagerPanel
            posts={journalPosts}
            expeditions={expeditions}
            onRefresh={async () => setJournalPosts(await fetchDispatchJournal())}
            onConfirmDelete={(label, action) => setPendingDelete({ label, action })}
            onToast={showToast}
          />
        )}

        {/* Tab 4: Home FAQs */}
        {activeTab === 'faqs' && (
          <HomeFaqManagerPanel
            faqs={homeFaqs}
            onRefresh={async () => setHomeFaqs(await fetchDispatchFaqs())}
            onConfirmDelete={(label, action) => setPendingDelete({ label, action })}
            onToast={showToast}
          />
        )}

        {/* Tab 3: Guide Roster & Trekker Stories */}
        {activeTab === 'guides' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 font-serif text-2xl font-medium text-[#0F1B2E]">
                Guide Roster
              </h2>
              <div className="space-y-4">
                {expeditions.slice(0, 4).map((exp) => (
                  <GuideEditorRow
                    key={exp.leadGuide.id}
                    expId={exp.id}
                    expeditionName={exp.title.en}
                    initialName={exp.leadGuide.name}
                    initialLicense={exp.leadGuide.nmaLicense}
                    onSave={handleSaveGuide}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 font-serif text-2xl font-medium text-[#0F1B2E]">
                Trekker Stories Approval
              </h2>
              <div className="space-y-3">
                {stories.map((story) => (
                  <div
                    key={story.id}
                    className="flex items-start justify-between gap-4 rounded-md border border-slate-200 bg-[#F8FAFC] p-4"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#0F1B2E]">
                        {story.trekkerName}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[13px] text-slate-600">
                        {story.quote.en}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleStory(story.id)}
                        className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${
                          story.approved !== false
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {story.approved !== false ? 'Published' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({
                            label: `Review by "${story.trekkerName}"`,
                            action: async () => {
                              setStories(await deleteReview(story.id));
                              showToast(`Deleted review by ${story.trekkerName}`);
                            },
                          })
                        }
                        aria-label={`Delete review by ${story.trekkerName}`}
                        className="rounded-md border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 7: Email Notification Logs */}
        {activeTab === 'email-logs' && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#0F1B2E]">
                  Transactional Email Logs ({emailLogs.length})
                </h2>
                <p className="text-[13px] text-slate-500">
                  Shows SMTP dispatches (or dev console logs when SMTP_HOST is omitted).
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  setEmailLogs(await fetchEmailLogs());
                  showToast('Refreshed email logs.');
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1B2E] hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            {emailLogs.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No email notifications recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {emailLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-md border border-slate-200 bg-[#F8FAFC] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            log.status === 'SENT'
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.status === 'FAILED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {log.status}
                        </span>
                        <span className="rounded bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {log.type}
                        </span>
                        <span className="text-sm font-semibold text-[#0F1B2E]">
                          {log.subject}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-600">To: {log.recipient}</div>
                    <pre className="mt-2 whitespace-pre-wrap rounded bg-white p-2.5 text-xs text-slate-600 border border-slate-100">
                      {log.bodyPreview}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 8: Account & Credentials */}
        {activeTab === 'account' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <form
              onSubmit={handleSelfAccountSave}
              className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="font-serif text-2xl font-medium text-[#0F1B2E]">
                Update Operator Credentials
              </h2>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Username
                </label>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Current Password (Required)
                </label>
                <input
                  required
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  New Password (leave blank to keep current)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-md bg-[#0E1729] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#D9381E]"
              >
                Save Credentials
              </button>
            </form>

            {effectiveSession.role === 'ADMIN' && (
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 font-serif text-2xl font-medium text-[#0F1B2E]">
                  Staff Role Management (ADMIN)
                </h2>
                <div className="space-y-3">
                  {accounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between gap-4 rounded-md border border-slate-200 bg-[#F8FAFC] p-4"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#0F1B2E]">
                          {acc.displayName} ({acc.username})
                        </div>
                        <div className="text-[13px] text-slate-500">{acc.email}</div>
                      </div>
                      <div className="flex gap-1.5">
                        {(['ADMIN', 'STAFF'] as StaffRole[]).map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => handleRoleUpdate(acc.id, role)}
                            className={`rounded-md px-3 py-1 text-[13px] font-semibold ${
                              acc.role === role
                                ? 'bg-[#D9381E] text-white'
                                : 'border border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {pendingDelete && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0B111E]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Deletion"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 text-[#0F1B2E] shadow-2xl">
            <h3 className="font-serif text-xl font-semibold text-[#0F1B2E]">
              Confirm Permanent Delete
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to permanently delete <strong>{pendingDelete.label}</strong> from PostgreSQL? This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="rounded-md border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const act = pendingDelete.action;
                  setPendingDelete(null);
                  await act();
                }}
                className="rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {editingExpedition && (
        <ExpeditionFullEditorModal
          expedition={editingExpedition}
          onClose={() => setEditingExpedition(null)}
          onSaved={async (updated) => {
            setExpeditions(await fetchDispatchExpeditions());
            showToast(`Saved full dossier for ${updated.title.en}`);
          }}
        />
      )}
    </div>
  );
};

const ExpeditionEditorRow: React.FC<{
  exp: Expedition;
  initialUsd: number;
  initialJpy: number;
  initialSpots: number;
  departureId: string;
  departureLabel: string;
  canDelete: boolean;
  isDirty?: boolean;
  onDirtyChange?: (usd: number, jpy: number, spots: number) => void;
  onSave: (exp: Expedition, usd: number, jpy: number, depId: string, spots: number) => void;
  onEditFull: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}> = ({
  exp,
  initialUsd,
  initialJpy,
  initialSpots,
  departureId,
  departureLabel,
  canDelete,
  isDirty,
  onDirtyChange,
  onSave,
  onEditFull,
  onDuplicate,
  onDelete,
}) => {
  const [usd, setUsd] = useState(initialUsd);
  const [jpy, setJpy] = useState(initialJpy);
  const [spots, setSpots] = useState(initialSpots);

  return (
    <div
      className={`flex flex-col justify-between gap-4 rounded-lg border bg-white p-5 shadow-sm lg:flex-row lg:items-center ${
        isDirty ? 'border-[#D9381E]/50 ring-1 ring-[#D9381E]/25' : 'border-slate-200'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-semibold text-[#0F1B2E]">{exp.title.en}</span>
          <span
            className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
              exp.status === 'DRAFT'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {exp.status ?? 'PUBLISHED'}
          </span>
          {exp.navGroup && (
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {exp.navGroup}
            </span>
          )}
        </div>
        <div className="mt-1 text-[13px] text-slate-500">
          Next Departure: {departureLabel} · Group tiers auto-discount 8% / 15% / 22%
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-[13px] text-slate-500">Solo USD</label>
          <input
            type="number"
            value={usd}
            onChange={(e) => {
              const next = Number(e.target.value);
              const syncedJpy = usdToJpy(next);
              setUsd(next);
              setJpy(syncedJpy);
              onDirtyChange?.(next, syncedJpy, spots);
            }}
            className="mt-1 w-24 rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-[13px] text-slate-500">Solo JPY</label>
          <input
            type="number"
            value={jpy}
            onChange={(e) => {
              const next = Number(e.target.value);
              const syncedUsd = jpyToUsd(next);
              setJpy(next);
              setUsd(syncedUsd);
              onDirtyChange?.(syncedUsd, next, spots);
            }}
            className="mt-1 w-28 rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-[13px] text-slate-500">Spots Left</label>
          <input
            type="number"
            value={spots}
            onChange={(e) => {
              const next = Number(e.target.value);
              setSpots(next);
              onDirtyChange?.(usd, jpy, next);
            }}
            className="mt-1 w-20 rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-sm tabular-nums"
          />
        </div>
        <button
          type="button"
          onClick={() => onSave(exp, usd, jpy, departureId, spots)}
          className="rounded-md bg-[#0E1729] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D9381E]"
        >
          Save
        </button>
        <button
          type="button"
          onClick={onEditFull}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0F1B2E] hover:bg-slate-50"
        >
          <Edit3 className="h-3.5 w-3.5 text-[#D9381E]" />
          <span>Edit Full Dossier</span>
        </button>
        <button
          type="button"
          onClick={onDuplicate}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] font-semibold text-[#0F1B2E] hover:bg-slate-50"
        >
          <Copy className="h-3.5 w-3.5 text-[#C69214]" />
          <span>Duplicate</span>
        </button>
        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${exp.title.en}`}
            className="rounded-md border border-rose-200 bg-rose-50 p-2 text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

const GuideEditorRow: React.FC<{
  expId: string;
  expeditionName: string;
  initialName: string;
  initialLicense: string;
  onSave: (expId: string, name: string, license: string) => void;
}> = ({ expId, expeditionName, initialName, initialLicense, onSave }) => {
  const [name, setName] = useState(initialName);
  const [license, setLicense] = useState(initialLicense);

  return (
    <div className="space-y-2 rounded-md border border-slate-200 bg-[#F8FAFC] p-4">
      <div className="text-[13px] font-medium text-slate-500">{expeditionName}</div>
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
        />
        <input
          type="text"
          value={license}
          onChange={(e) => setLicense(e.target.value)}
          className="w-36 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
        />
        <button
          type="button"
          onClick={() => onSave(expId, name, license)}
          className="rounded-md bg-[#0E1729] px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-[#D9381E]"
        >
          Update
        </button>
      </div>
    </div>
  );
};
