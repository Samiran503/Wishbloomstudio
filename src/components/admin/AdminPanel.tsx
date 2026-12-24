import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Download,
  Gift,
  Heart,
  LayoutTemplate,
  LogOut,
  MessageCircle,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { BrandMark, Button } from '@/src/components/ui';
import { cardTemplates } from '@/src/data/cardTemplates';
import { useAuth } from '@/src/context/AuthContext';
import {
  fetchAdminDashboardData,
  markAdminBrowser,
  purgeCurrentAdminData,
  type AdminDashboardSnapshot,
  type AnalyticsDeviceType,
  type AnalyticsEventRecord,
  type AnalyticsEventType,
} from '@/src/lib/analytics';
import { ADMIN_EMAIL } from '@/src/lib/firebase';
import { cn } from '@/src/lib/cn';

type ActivityFilter =
  | 'all'
  | 'visit'
  | 'anonymous'
  | 'signed_in'
  | 'card_download'
  | 'template_use'
  | 'whatsapp_share';

const activityFilterOptions: Array<{ id: ActivityFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'visit', label: 'Visits' },
  { id: 'anonymous', label: 'Guest' },
  { id: 'signed_in', label: 'Signed In' },
  { id: 'card_download', label: 'Downloads' },
  { id: 'template_use', label: 'Templates' },
  { id: 'whatsapp_share', label: 'Shares' },
];

const eventLabels: Record<AnalyticsEventType, string> = {
  visit: 'Visited Website',
  template_use: 'Selected Template',
  card_download: 'Downloaded PNG',
  whatsapp_share: 'Shared on WhatsApp',
  wish_copy: 'Copied Wish',
  sticker_add: 'Added Sticker',
  gift_open: 'Opened Digital Gift',
};

const eventIcons: Record<AnalyticsEventType, typeof Users> = {
  visit: Users,
  template_use: LayoutTemplate,
  card_download: Download,
  whatsapp_share: MessageCircle,
  wish_copy: Heart,
  sticker_add: Sparkles,
  gift_open: Gift,
};

function formatRelativeTime(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(timestampMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function formatDateShort(timestampMs: number): string {
  return new Date(timestampMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getTemplateMeta(templateId: string) {
  return cardTemplates.find((t) => t.id === templateId) ?? null;
}

function DeviceIcon({ type }: { type: AnalyticsDeviceType }) {
  if (type === 'mobile') return <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />;
  if (type === 'tablet') return <Tablet className="h-3.5 w-3.5" aria-hidden="true" />;
  return <Monitor className="h-3.5 w-3.5" aria-hidden="true" />;
}

interface AdminPanelProps {
  onBack: () => void;
}

/**
 * WishBloom Studio Admin Panel.
 * Access is strictly enforced both in the UI and in Firestore security rules
 * to verified Google account samiranhajong617@gmail.com.
 */
export function AdminPanel({ onBack }: AdminPanelProps) {
  const { user, authReady, isAdmin, signingIn, authError, signInWithGoogle, signOutUser } =
    useAuth();

  const [snapshot, setSnapshot] = useState<AdminDashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [purging, setPurging] = useState(false);
  const [purgeNotice, setPurgeNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');

  const knownTemplateIds = useMemo(() => cardTemplates.map((t) => t.id), []);

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    markAdminBrowser();
    setLoading(true);
    setLoadError(null);
    try {
      const next = await fetchAdminDashboardData(knownTemplateIds);
      setSnapshot(next);
    } catch {
      setLoadError('Could not load dashboard metrics right now. Please tap Refresh.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, knownTemplateIds]);

  const handlePurgeAdminData = useCallback(async () => {
    if (!isAdmin || purging) return;
    setPurging(true);
    setLoadError(null);
    setPurgeNotice(null);
    try {
      const res = await purgeCurrentAdminData();
      setPurgeNotice(
        `Removed ${res.deletedEvents} old activity event(s)${res.deletedProfile ? ' and your admin entry from the users list' : ''}.`
      );
      await loadData();
    } catch {
      setLoadError('Could not clear old admin records right now. Please try again.');
    } finally {
      setPurging(false);
    }
  }, [isAdmin, purging, loadData]);

  useEffect(() => {
    if (authReady && isAdmin) {
      markAdminBrowser();
      void loadData();
    }
  }, [authReady, isAdmin, loadData]);

  const filteredEvents = useMemo<AnalyticsEventRecord[]>(() => {
    if (!snapshot) return [];
    return snapshot.recentEvents.filter((ev) => {
      if (activityFilter === 'all') return true;
      if (activityFilter === 'anonymous') return !ev.isSignedIn;
      if (activityFilter === 'signed_in') return ev.isSignedIn;
      return ev.type === activityFilter;
    });
  }, [snapshot, activityFilter]);

  // Loading auth gate
  if (!authReady) {
    return (
      <div className="min-h-svh flex items-center justify-center bg-cream p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <RefreshCw className="h-6 w-6 animate-spin text-[#C2410C]" aria-hidden="true" />
          <p className="font-sans text-sm text-ink-muted">Checking admin access...</p>
        </div>
      </div>
    );
  }

  // Signed-out gate
  if (!user) {
    return (
      <div className="min-h-svh flex flex-col bg-cream text-ink">
        <div className="flex-1 flex items-center justify-center p-5">
          <div className="w-full max-w-md rounded-[var(--radius-xl)] border border-line bg-surface p-7 sm:p-8 shadow-[var(--shadow-soft)] flex flex-col items-center text-center gap-5">
            <BrandMark size="md" />
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center justify-center gap-1.5 font-sans text-xs font-semibold text-[#C2410C]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Admin Panel</span>
              </span>
              <h1 className="font-display text-2xl font-semibold text-ink">
                Sign in to continue
              </h1>
              <p className="font-sans text-sm text-ink-muted leading-relaxed">
                This dashboard is reserved for the WishBloom Studio owner account. Regular visitors
                never need to sign in to create or share cards.
              </p>
            </div>

            {authError && (
              <p className="font-sans text-xs font-medium text-rose-deep">{authError}</p>
            )}

            <div className="w-full flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-[var(--radius-md)] bg-[#1F1B18] px-5 py-2.5 font-sans text-sm font-medium text-white cursor-pointer hover:bg-[#332C26] disabled:opacity-60 transition-colors"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>

              <Button variant="secondary" size="md" onClick={onBack} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to WishBloom Studio
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Signed in with non-admin account
  if (!isAdmin) {
    return (
      <div className="min-h-svh flex items-center justify-center bg-cream p-5 text-ink">
        <div className="w-full max-w-md rounded-[var(--radius-xl)] border border-line bg-surface p-7 sm:p-8 shadow-[var(--shadow-soft)] flex flex-col items-center text-center gap-4">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-soft-pink/75 text-rose-deep">
            <UserX className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl font-semibold text-ink">Restricted Area</h1>
          <p className="font-sans text-sm text-ink-muted leading-relaxed">
            You are signed in as <strong className="text-ink">{user.email}</strong>. Only the
            authorized admin account can view WishBloom Studio analytics.
          </p>
          <div className="w-full flex flex-col sm:flex-row gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="md"
              onClick={onBack}
              className="flex-1"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
            >
              Back to Studio
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => void signOutUser()}
              className="flex-1"
              leftIcon={<LogOut className="h-4 w-4" />}
            >
              Switch Account
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const topTemplateMeta = snapshot?.sampleStats.topTemplateId
    ? getTemplateMeta(snapshot.sampleStats.topTemplateId)
    : null;
  const maxDailyTotal = snapshot
    ? Math.max(1, ...snapshot.sampleStats.dailyVisits.map((d) => d.total))
    : 1;
  const totalSampleVisits = snapshot?.sampleStats.sampledVisits ?? 0;
  const anonPct =
    totalSampleVisits > 0
      ? Math.round(((snapshot?.sampleStats.anonymousVisits ?? 0) / totalSampleVisits) * 100)
      : 0;
  const signedInPct = totalSampleVisits > 0 ? 100 - anonPct : 0;

  return (
    <div className="min-h-svh flex flex-col bg-cream text-ink">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to WishBloom Studio"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-line bg-surface text-ink hover:bg-soft-pink/55 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <BrandMark size="sm" className="hidden sm:inline-flex" />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1F1B18] px-2.5 py-0.5 font-sans text-[11px] font-medium text-[#FFF9F0] whitespace-nowrap">
                <ShieldCheck className="h-3 w-3 text-[#FA7518]" aria-hidden="true" />
                <span>Admin Panel</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadData()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-1.5 font-sans text-xs font-medium text-ink hover:bg-cream cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5', loading && 'animate-spin')}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-1.5 font-sans text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 flex flex-col gap-6">
        {/* Heading Row */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.02em]">
              WishBloom Studio Overview
            </h1>
            <p className="font-sans text-xs sm:text-sm text-ink-muted">
              Admin: <span className="font-medium text-ink">{user.email ?? ADMIN_EMAIL}</span>
              {snapshot && (
                <span>
                  {' '}
                  · Updated {formatRelativeTime(snapshot.loadedAtMs)}
                </span>
              )}
            </p>
            <p className="mt-1 font-sans text-[11px] font-medium text-[#C2410C]">
              Users only — your admin account &amp; this device are excluded from tracking and stats.
            </p>
          </div>
        </div>

        {purgeNotice && (
          <div className="rounded-[var(--radius-md)] border border-[#FA7518]/50 bg-[#FFF2E4] px-4 py-3 font-sans text-xs font-medium text-ink">
            {purgeNotice}
          </div>
        )}

        {snapshot &&
          (snapshot.excludedAdminRecords.eventsCount > 0 ||
            snapshot.excludedAdminRecords.hasAdminProfile) && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-[var(--radius-md)] border border-[#FA7518]/55 bg-[#FFF2E4] px-4 py-3">
              <p className="font-sans text-xs text-ink leading-relaxed">
                Found{' '}
                <strong className="font-semibold">
                  {snapshot.excludedAdminRecords.eventsCount}
                </strong>{' '}
                older event(s)
                {snapshot.excludedAdminRecords.hasAdminProfile
                  ? ' and your old admin profile record'
                  : ''}{' '}
                from before blocking was turned on (already hidden from stats above).
              </p>
              <button
                type="button"
                disabled={purging}
                onClick={() => void handlePurgeAdminData()}
                className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] bg-[#1F1B18] px-3 py-1.5 font-sans text-xs font-medium text-white cursor-pointer hover:bg-[#332C26] disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{purging ? 'Removing...' : 'Delete old admin data'}</span>
              </button>
            </div>
          )}

        {loadError && (
          <div className="rounded-[var(--radius-md)] border border-rose-petal/60 bg-soft-pink/60 px-4 py-3 font-sans text-sm text-ink">
            {loadError}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && !snapshot && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 rounded-[var(--radius-lg)] border border-line bg-surface animate-pulse"
              />
            ))}
          </div>
        )}

        {snapshot && (
          <>
            {/* 6 KPI Summary Cards */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {[
                {
                  label: 'Total Visits',
                  value: snapshot.totals.visits,
                  sub: `${snapshot.sampleStats.anonymousVisits} guest · ${snapshot.sampleStats.signedInVisits} signed in (recent)`,
                  icon: Users,
                  tone: 'bg-[#FFF3E8] border-[#C2410C]/25',
                },
                {
                  label: 'Unique Visitors',
                  value: snapshot.sampleStats.uniqueVisitors,
                  sub: `Across last ${snapshot.sampleStats.sampledEvents} events`,
                  icon: UserCheck,
                  tone: 'bg-surface border-line',
                },
                {
                  label: 'Cards Downloaded',
                  value: snapshot.totals.downloads,
                  sub: 'PNG exports saved',
                  icon: Download,
                  tone: 'bg-surface border-line',
                },
                {
                  label: 'WhatsApp Shares',
                  value: snapshot.totals.shares,
                  sub: 'Direct share actions',
                  icon: MessageCircle,
                  tone: 'bg-surface border-line',
                },
                {
                  label: 'Wishes Copied',
                  value: snapshot.totals.wishCopies,
                  sub: 'One-tap wish copies',
                  icon: Heart,
                  tone: 'bg-surface border-line',
                },
                {
                  label: 'Signed-In Users',
                  value: snapshot.totals.usersCount,
                  sub: 'Optional Google accounts',
                  icon: ShieldCheck,
                  tone: 'bg-[#FFF2E4] border-[#FA7518]/55',
                },
              ].map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div
                    key={kpi.label}
                    className={cn(
                      'rounded-[var(--radius-lg)] border p-4 sm:p-5 flex flex-col gap-2 shadow-[var(--shadow-soft)]',
                      kpi.tone
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-sans text-xs font-medium text-ink-muted">
                        {kpi.label}
                      </span>
                      <Icon className="h-4 w-4 text-[#C2410C] shrink-0" aria-hidden="true" />
                    </div>
                    <p className="font-display text-2xl sm:text-3xl font-semibold text-ink tabular-nums leading-none">
                      {kpi.value.toLocaleString()}
                    </p>
                    <p className="font-sans text-[11px] text-ink-muted leading-snug">{kpi.sub}</p>
                  </div>
                );
              })}
            </div>

            {/* Most Used Template + 7-Day Visits Trend */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Template / Theme Usage Breakdown */}
              <section className="lg:col-span-6 rounded-[var(--radius-lg)] border border-line bg-surface p-5 sm:p-6 flex flex-col gap-4 shadow-[var(--shadow-soft)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-ink">
                      Most Used Template
                    </h2>
                    <p className="font-sans text-xs text-ink-muted">
                      Ranked from recent template selections, downloads &amp; shares
                    </p>
                  </div>
                  <Crown className="h-5 w-5 text-gold-deep shrink-0" aria-hidden="true" />
                </div>

                {topTemplateMeta ? (
                  <div className="flex items-center gap-3.5 rounded-[var(--radius-md)] border border-[#FA7518]/70 bg-[#FFF2E4] p-3.5">
                    <span
                      className="h-12 w-10 shrink-0 rounded-[7px] border"
                      style={{
                        backgroundColor: topTemplateMeta.bgOuter,
                        borderColor: topTemplateMeta.borderColor,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-sans text-[11px] font-semibold text-gold-deep">
                        #1 Popular Theme
                      </p>
                      <p className="font-display text-base font-semibold text-ink truncate">
                        {topTemplateMeta.name}
                      </p>
                    </div>
                    <span className="font-display text-xl font-semibold text-[#1F1B18] tabular-nums shrink-0">
                      {snapshot.sampleStats.templateUsage[0]?.sharePercent ?? 0}%
                    </span>
                  </div>
                ) : (
                  <div className="rounded-[var(--radius-md)] border border-dashed border-line-strong bg-cream p-4 font-sans text-xs text-ink-muted text-center">
                    No template usage recorded yet. Switch templates or download a card to see live
                    rankings.
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  {snapshot.sampleStats.templateUsage.map((row) => {
                    const tpl = getTemplateMeta(row.templateId);
                    return (
                      <div key={row.templateId} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-2 min-w-0 font-medium text-ink">
                            <span
                              className="h-3 w-3 rounded-full border shrink-0"
                              style={{
                                backgroundColor: tpl?.accentPrimary ?? '#D6AD60',
                                borderColor: tpl?.borderColor ?? '#D6AD60',
                              }}
                            />
                            <span className="truncate">{tpl?.name ?? row.templateId}</span>
                          </span>
                          <span className="font-sans text-ink-muted tabular-nums shrink-0">
                            {row.count} pts · {row.sharePercent}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-cream border border-line/60">
                          <div
                            className="h-full rounded-full transition-[width] duration-300"
                            style={{
                              width: `${row.sharePercent}%`,
                              backgroundColor: tpl?.isDark ? '#1F1B18' : '#C2410C',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 7-Day Visits Chart */}
              <section className="lg:col-span-6 rounded-[var(--radius-lg)] border border-line bg-surface p-5 sm:p-6 flex flex-col gap-4 shadow-[var(--shadow-soft)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-ink">
                      Last 7 Days Visits
                    </h2>
                    <p className="font-sans text-xs text-ink-muted">
                      Daily guest &amp; signed-in visits (UTC)
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-medium text-ink-muted shrink-0">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#1F1B18]" />
                      Guest
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#FA7518]" />
                      Signed In
                    </span>
                  </div>
                </div>

                <div className="grid h-48 grid-cols-7 items-end gap-2 sm:gap-3 pt-4 pb-1 border-b border-line">
                  {snapshot.sampleStats.dailyVisits.map((point) => {
                    const totalH = Math.max(
                      point.total > 0 ? 12 : 3,
                      Math.round((point.total / maxDailyTotal) * 100)
                    );
                    const signedH =
                      point.total > 0 ? Math.round((point.signedIn / point.total) * 100) : 0;
                    const anonH = point.total > 0 ? 100 - signedH : 0;
                    return (
                      <div
                        key={point.dayKey}
                        className="flex h-full flex-col items-center justify-end gap-1.5"
                      >
                        <span className="font-sans text-[11px] font-medium text-ink tabular-nums">
                          {point.total}
                        </span>
                        <div
                          className="w-full max-w-[38px] overflow-hidden rounded-t-[6px] bg-cream flex flex-col justify-end"
                          style={{ height: `${totalH}%` }}
                          title={`${point.label}: ${point.anonymous} guest, ${point.signedIn} signed in`}
                        >
                          {point.signedIn > 0 && (
                            <div
                              className="w-full bg-[#FA7518]"
                              style={{ height: `${signedH}%` }}
                            />
                          )}
                          {point.anonymous > 0 && (
                            <div
                              className="w-full bg-[#1F1B18]"
                              style={{ height: `${anonH}%` }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-7 gap-2 sm:gap-3 text-center">
                  {snapshot.sampleStats.dailyVisits.map((point) => (
                    <span
                      key={point.dayKey}
                      className="font-sans text-[10px] sm:text-[11px] text-ink-muted truncate"
                    >
                      {point.label}
                    </span>
                  ))}
                </div>

                {/* Guest vs Signed-In Ratio Strip */}
                <div className="pt-3 border-t border-line flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">Guest vs Signed-In Split</span>
                    <span className="text-ink-muted tabular-nums">
                      {anonPct}% Guest · {signedInPct}% Signed In
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-cream">
                    <div className="h-full bg-[#1F1B18]" style={{ width: `${anonPct}%` }} />
                    <div className="h-full bg-[#FA7518]" style={{ width: `${signedInPct}%` }} />
                  </div>
                </div>
              </section>
            </div>

            {/* Devices & Quick Engagement Metrics */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <section className="rounded-[var(--radius-lg)] border border-line bg-surface p-5 flex flex-col gap-3 shadow-[var(--shadow-soft)]">
                <h2 className="font-display text-base font-semibold text-ink">
                  Visitor Devices
                </h2>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['mobile', 'tablet', 'desktop'] as AnalyticsDeviceType[]).map((device) => {
                    const count = snapshot.sampleStats.deviceSplit[device];
                    const pct =
                      totalSampleVisits > 0 ? Math.round((count / totalSampleVisits) * 100) : 0;
                    return (
                      <div
                        key={device}
                        className="rounded-[var(--radius-md)] border border-line bg-cream p-3 flex flex-col gap-1"
                      >
                        <span className="inline-flex items-center gap-1.5 font-sans text-xs text-ink-muted capitalize">
                          <DeviceIcon type={device} />
                          {device}
                        </span>
                        <span className="font-display text-xl font-semibold text-ink tabular-nums">
                          {pct}%
                        </span>
                        <span className="font-sans text-[11px] text-ink-muted tabular-nums">
                          {count} visits
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-[var(--radius-lg)] border border-line bg-surface p-5 flex flex-col gap-3 shadow-[var(--shadow-soft)]">
                <h2 className="font-display text-base font-semibold text-ink">
                  Studio Engagement
                </h2>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-[var(--radius-md)] border border-line bg-cream p-3 flex flex-col gap-1">
                    <span className="font-sans text-xs text-ink-muted">Stickers</span>
                    <span className="font-display text-xl font-semibold text-ink tabular-nums">
                      {snapshot.totals.stickersAdded.toLocaleString()}
                    </span>
                    <span className="font-sans text-[11px] text-ink-muted">added</span>
                  </div>
                  <div className="rounded-[var(--radius-md)] border border-line bg-cream p-3 flex flex-col gap-1">
                    <span className="font-sans text-xs text-ink-muted">Gifts</span>
                    <span className="font-display text-xl font-semibold text-ink tabular-nums">
                      {snapshot.totals.giftsOpened.toLocaleString()}
                    </span>
                    <span className="font-sans text-[11px] text-ink-muted">opened</span>
                  </div>
                  <div className="rounded-[var(--radius-md)] border border-line bg-cream p-3 flex flex-col gap-1">
                    <span className="font-sans text-xs text-ink-muted">Themes</span>
                    <span className="font-display text-xl font-semibold text-ink tabular-nums">
                      {snapshot.totals.templateUses.toLocaleString()}
                    </span>
                    <span className="font-sans text-[11px] text-ink-muted">switched</span>
                  </div>
                </div>
              </section>
            </div>

            {/* Registered Google Users Table */}
            <section className="rounded-[var(--radius-lg)] border border-line bg-surface p-5 sm:p-6 flex flex-col gap-4 shadow-[var(--shadow-soft)]">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Signed-In Google Users
                </h2>
                <span className="font-sans text-xs text-ink-muted tabular-nums">
                  {snapshot.users.length} accounts
                </span>
              </div>

              {snapshot.users.length === 0 ? (
                <p className="font-sans text-sm text-ink-muted py-4 text-center">
                  No Google accounts signed in yet.
                </p>
              ) : (
                <div className="overflow-x-auto -mx-2 px-2">
                  <table className="w-full min-w-[560px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-line font-sans text-[11px] font-semibold text-ink-muted uppercase tracking-wide">
                        <th className="py-2.5 pr-3">User</th>
                        <th className="py-2.5 px-3">Email</th>
                        <th className="py-2.5 px-3 text-right">Sessions</th>
                        <th className="py-2.5 px-3 text-right">Last Seen</th>
                        <th className="py-2.5 pl-3 text-right">Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {snapshot.users.map((u) => (
                        <tr
                          key={u.uid}
                          className="border-b border-line/60 last:border-b-0 font-sans text-sm"
                        >
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              {u.photoURL ? (
                                <img
                                  src={u.photoURL}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="h-8 w-8 rounded-full object-cover border border-line shrink-0"
                                />
                              ) : (
                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-soft-pink/80 text-xs font-semibold text-ink shrink-0">
                                  {u.displayName.charAt(0).toUpperCase()}
                                </span>
                              )}
                              <span className="font-medium text-ink truncate max-w-[160px]">
                                {u.displayName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-xs text-ink-muted truncate max-w-[200px]">
                            {u.email}
                          </td>
                          <td className="py-3 px-3 text-right font-medium text-ink tabular-nums">
                            {u.visitCount}
                          </td>
                          <td className="py-3 px-3 text-right text-xs text-ink-muted whitespace-nowrap">
                            {formatRelativeTime(u.lastSeenAtMs)}
                          </td>
                          <td className="py-3 pl-3 text-right text-xs text-ink-muted whitespace-nowrap">
                            {formatDateShort(u.createdAtMs)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Recent Activity Feed */}
            <section className="rounded-[var(--radius-lg)] border border-line bg-surface p-5 sm:p-6 flex flex-col gap-4 shadow-[var(--shadow-soft)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Recent Activity
                </h2>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {activityFilterOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActivityFilter(opt.id)}
                      className={cn(
                        'shrink-0 rounded-full border px-3 py-1 font-sans text-xs font-medium whitespace-nowrap cursor-pointer transition-colors',
                        activityFilter === opt.id
                          ? 'border-[#1F1B18] bg-[#1F1B18] text-cream'
                          : 'border-line bg-cream text-ink-muted hover:text-ink'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredEvents.length === 0 ? (
                <p className="font-sans text-sm text-ink-muted py-5 text-center">
                  No activity matches this filter yet.
                </p>
              ) : (
                <div className="divide-y divide-line/60">
                  {filteredEvents.map((ev) => {
                    const Icon = eventIcons[ev.type] ?? Users;
                    const tpl = ev.templateId ? getTemplateMeta(ev.templateId) : null;
                    return (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-cream border border-line text-[#C2410C]">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-sans text-[13px] font-medium text-ink truncate">
                              {eventLabels[ev.type]}
                              {tpl && (
                                <span className="font-normal text-ink-muted">
                                  {' '}
                                  · {tpl.name}
                                </span>
                              )}
                              {!tpl && ev.detail && (
                                <span className="font-normal text-ink-muted">
                                  {' '}
                                  · {ev.detail}
                                </span>
                              )}
                            </p>
                            <div className="flex items-center gap-2 font-sans text-[11px] text-ink-muted">
                              <span
                                className={cn(
                                  'font-medium',
                                  ev.isSignedIn ? 'text-gold-deep' : 'text-[#C2410C]'
                                )}
                              >
                                {ev.isSignedIn ? 'Signed In' : 'Guest Visitor'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 capitalize">
                                <DeviceIcon type={ev.deviceType} />
                                {ev.deviceType}
                              </span>
                            </div>
                          </div>
                        </div>

                        <span className="font-sans text-[11px] text-ink-muted whitespace-nowrap shrink-0">
                          {formatRelativeTime(ev.createdAtMs)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
