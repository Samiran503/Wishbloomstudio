import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
  logFirestoreWarning,
} from '@/src/lib/firebase';

export type AnalyticsEventType =
  | 'visit'
  | 'template_use'
  | 'card_download'
  | 'whatsapp_share'
  | 'wish_copy'
  | 'sticker_add'
  | 'gift_open';

export type AnalyticsDeviceType = 'mobile' | 'tablet' | 'desktop';

export interface AnalyticsEventRecord {
  id: string;
  type: AnalyticsEventType;
  templateId: string;
  visitorKey: string;
  isSignedIn: boolean;
  dayKey: string;
  deviceType: AnalyticsDeviceType;
  detail?: string;
  createdAtMs: number;
}

export interface RegisteredUserRecord {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  visitCount: number;
  createdAtMs: number;
  lastSeenAtMs: number;
}

export interface TemplateStatRow {
  templateId: string;
  count: number;
  sharePercent: number;
}

export interface DailyVisitPoint {
  dayKey: string;
  label: string;
  anonymous: number;
  signedIn: number;
  total: number;
}

export interface AdminDashboardSnapshot {
  totals: {
    visits: number;
    downloads: number;
    shares: number;
    wishCopies: number;
    stickersAdded: number;
    templateUses: number;
    giftsOpened: number;
    usersCount: number;
  };
  sampleStats: {
    sampledEvents: number;
    sampledVisits: number;
    anonymousVisits: number;
    signedInVisits: number;
    uniqueVisitors: number;
    deviceSplit: Record<AnalyticsDeviceType, number>;
    templateUsage: TemplateStatRow[];
    topTemplateId: string | null;
    dailyVisits: DailyVisitPoint[];
  };
  users: RegisteredUserRecord[];
  recentEvents: AnalyticsEventRecord[];
  excludedAdminRecords: {
    eventsCount: number;
    hasAdminProfile: boolean;
  };
  loadedAtMs: number;
}

const VISITOR_KEY_STORAGE = 'wishbloom-visitor-key';
const SESSION_VISIT_KEY = 'wishbloom-visit-logged';
const ADMIN_DEVICE_STORAGE = 'wishbloom-admin-device';
const EVENTS_COLLECTION = 'analytics_events';
const USERS_COLLECTION = 'users';
const ALLOWED_TEMPLATE_PATTERN = /^[a-z0-9-]{0,40}$/;

function isCurrentUserAdmin(): boolean {
  const current = auth.currentUser;
  return Boolean(
    current &&
      current.emailVerified &&
      current.email &&
      current.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

/**
 * Flags this browser as belonging to the WishBloom Studio owner so future
 * visits/edits from this device never mix into user analytics.
 */
export function markAdminBrowser(): void {
  try {
    window.localStorage.setItem(ADMIN_DEVICE_STORAGE, '1');
  } catch {
    // Ignore storage access errors in strict privacy modes
  }
}

export function isAdminBrowser(): boolean {
  try {
    return window.localStorage.getItem(ADMIN_DEVICE_STORAGE) === '1';
  } catch {
    return false;
  }
}

function generateSafeId(length = 20): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function getVisitorKey(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_KEY_STORAGE);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const created = `v_${generateSafeId(18)}`;
    window.localStorage.setItem(VISITOR_KEY_STORAGE, created);
    return created;
  } catch {
    return `v_${generateSafeId(18)}`;
  }
}

function getDeviceType(): AnalyticsDeviceType {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function getUtcDayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function sanitizeTemplateId(templateId?: string): string {
  const raw = (templateId ?? '').trim().toLowerCase().slice(0, 40);
  return ALLOWED_TEMPLATE_PATTERN.test(raw) ? raw : '';
}

function sanitizeDetail(detail?: string): string | undefined {
  if (!detail) return undefined;
  const trimmed = detail.trim().slice(0, 40);
  return trimmed ? trimmed : undefined;
}

/**
 * Records a lightweight, non-PII analytics event for real users (both anonymous
 * and signed-in). Completely ignores the admin owner account and flagged admin browser.
 */
export async function trackAnalyticsEvent(
  type: AnalyticsEventType,
  options?: { templateId?: string; detail?: string }
): Promise<void> {
  if (isCurrentUserAdmin() || isAdminBrowser()) {
    return;
  }
  try {
    const eventId = `ev_${Date.now().toString(36)}_${generateSafeId(10)}`;
    const detail = sanitizeDetail(options?.detail);

    const payload: Record<string, unknown> = {
      type,
      templateId: sanitizeTemplateId(options?.templateId),
      visitorKey: getVisitorKey(),
      isSignedIn: Boolean(auth.currentUser),
      dayKey: getUtcDayKey(),
      deviceType: getDeviceType(),
      createdAt: serverTimestamp(),
    };

    if (detail) {
      payload.detail = detail;
    }

    await setDoc(doc(db, EVENTS_COLLECTION, eventId), payload);
  } catch (error) {
    // Non-blocking: normal visitors must never see tracking errors.
    logFirestoreWarning(error, OperationType.CREATE, EVENTS_COLLECTION);
  }
}

/**
 * Logs one page visit per browser tab/session for non-admin visitors only.
 */
export function trackSessionVisit(): void {
  if (isCurrentUserAdmin() || isAdminBrowser()) {
    return;
  }
  try {
    if (window.sessionStorage.getItem(SESSION_VISIT_KEY) === '1') return;
    window.sessionStorage.setItem(SESSION_VISIT_KEY, '1');
    void trackAnalyticsEvent('visit');
  } catch {
    void trackAnalyticsEvent('visit');
  }
}

function timestampToMs(value: unknown): number {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as Timestamp).toMillis();
  }
  return Date.now();
}

function formatShortDay(dayKey: string): string {
  const parts = dayKey.split('-').map(Number);
  if (parts.length !== 3) return dayKey;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function buildLastSevenDays(): string[] {
  const days: string[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    days.push(getUtcDayKey(dt));
  }
  return days;
}

/**
 * Admin-only loader combining exact single-field server counts with a bounded
 * recent window (max 400 events, max 100 users) for trend charts & feeds.
 */
export async function fetchAdminDashboardData(
  knownTemplateIds: string[]
): Promise<AdminDashboardSnapshot> {
  const eventsRef = collection(db, EVENTS_COLLECTION);
  const usersRef = collection(db, USERS_COLLECTION);

  try {
    const [
      visitsCountSnap,
      downloadsCountSnap,
      sharesCountSnap,
      wishCopiesCountSnap,
      stickersCountSnap,
      templateUsesCountSnap,
      giftsCountSnap,
      usersCountSnap,
      recentEventsSnap,
      usersListSnap,
    ] = await Promise.all([
      getCountFromServer(query(eventsRef, where('type', '==', 'visit'))),
      getCountFromServer(query(eventsRef, where('type', '==', 'card_download'))),
      getCountFromServer(query(eventsRef, where('type', '==', 'whatsapp_share'))),
      getCountFromServer(query(eventsRef, where('type', '==', 'wish_copy'))),
      getCountFromServer(query(eventsRef, where('type', '==', 'sticker_add'))),
      getCountFromServer(query(eventsRef, where('type', '==', 'template_use'))),
      getCountFromServer(query(eventsRef, where('type', '==', 'gift_open'))),
      getCountFromServer(usersRef),
      getDocs(query(eventsRef, orderBy('createdAt', 'desc'), limit(400))),
      getDocs(query(usersRef, orderBy('lastSeenAt', 'desc'), limit(100))),
    ]);

    const adminVisitorKey = getVisitorKey();
    const adminEmailLower = ADMIN_EMAIL.toLowerCase();

    const allRecentEvents: AnalyticsEventRecord[] = recentEventsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        type: data.type as AnalyticsEventType,
        templateId: typeof data.templateId === 'string' ? data.templateId : '',
        visitorKey: typeof data.visitorKey === 'string' ? data.visitorKey : '',
        isSignedIn: Boolean(data.isSignedIn),
        dayKey: typeof data.dayKey === 'string' ? data.dayKey : getUtcDayKey(),
        deviceType:
          data.deviceType === 'mobile' || data.deviceType === 'tablet' || data.deviceType === 'desktop'
            ? data.deviceType
            : 'desktop',
        detail: typeof data.detail === 'string' ? data.detail : undefined,
        createdAtMs: timestampToMs(data.createdAt),
      };
    });

    // Exclude the admin's own past events from KPI counts, charts, and feeds
    const excludedByType: Record<AnalyticsEventType, number> = {
      visit: 0,
      template_use: 0,
      card_download: 0,
      whatsapp_share: 0,
      wish_copy: 0,
      sticker_add: 0,
      gift_open: 0,
    };
    const recentEvents = allRecentEvents.filter((ev) => {
      const isSelf = ev.visitorKey === adminVisitorKey;
      if (isSelf) {
        excludedByType[ev.type] += 1;
        return false;
      }
      return true;
    });
    const excludedEventsCount = allRecentEvents.length - recentEvents.length;

    const allUsers: RegisteredUserRecord[] = usersListSnap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        email: typeof data.email === 'string' ? data.email : '',
        displayName: typeof data.displayName === 'string' ? data.displayName : 'WishBloom User',
        photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
        visitCount: typeof data.visitCount === 'number' ? data.visitCount : 1,
        createdAtMs: timestampToMs(data.createdAt),
        lastSeenAtMs: timestampToMs(data.lastSeenAt),
      };
    });

    // Hide the admin account from the registered users list & counter
    const users = allUsers.filter((u) => u.email.toLowerCase() !== adminEmailLower);
    const hasAdminProfile = users.length !== allUsers.length;
    const excludedUsersCount = allUsers.length - users.length;

    // Aggregate sample insights strictly from real (non-admin) users
    const uniqueVisitorKeys = new Set<string>();
    const deviceSplit: Record<AnalyticsDeviceType, number> = {
      mobile: 0,
      tablet: 0,
      desktop: 0,
    };
    const templateCounts = new Map<string, number>();
    knownTemplateIds.forEach((id) => templateCounts.set(id, 0));

    const lastSevenDays = buildLastSevenDays();
    const dailyMap = new Map<string, DailyVisitPoint>();
    lastSevenDays.forEach((dayKey) => {
      dailyMap.set(dayKey, {
        dayKey,
        label: formatShortDay(dayKey),
        anonymous: 0,
        signedIn: 0,
        total: 0,
      });
    });

    let sampledVisits = 0;
    let anonymousVisits = 0;
    let signedInVisits = 0;

    recentEvents.forEach((ev) => {
      if (ev.visitorKey) uniqueVisitorKeys.add(ev.visitorKey);

      if (ev.type === 'visit') {
        sampledVisits += 1;
        deviceSplit[ev.deviceType] += 1;
        if (ev.isSignedIn) signedInVisits += 1;
        else anonymousVisits += 1;

        const dayBucket = dailyMap.get(ev.dayKey);
        if (dayBucket) {
          dayBucket.total += 1;
          if (ev.isSignedIn) dayBucket.signedIn += 1;
          else dayBucket.anonymous += 1;
        }
      }

      // Count template popularity from selections, downloads, and WhatsApp shares
      if (
        ev.templateId &&
        (ev.type === 'template_use' || ev.type === 'card_download' || ev.type === 'whatsapp_share')
      ) {
        const weight = ev.type === 'card_download' ? 2 : 1;
        templateCounts.set(ev.templateId, (templateCounts.get(ev.templateId) ?? 0) + weight);
      }
    });

    const totalTemplateScore = Array.from(templateCounts.values()).reduce((sum, n) => sum + n, 0);
    const templateUsage: TemplateStatRow[] = Array.from(templateCounts.entries())
      .map(([templateId, count]) => ({
        templateId,
        count,
        sharePercent: totalTemplateScore > 0 ? Math.round((count / totalTemplateScore) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const topTemplate = templateUsage.find((row) => row.count > 0) ?? null;

    return {
      totals: {
        visits: Math.max(0, visitsCountSnap.data().count - excludedByType.visit),
        downloads: Math.max(0, downloadsCountSnap.data().count - excludedByType.card_download),
        shares: Math.max(0, sharesCountSnap.data().count - excludedByType.whatsapp_share),
        wishCopies: Math.max(0, wishCopiesCountSnap.data().count - excludedByType.wish_copy),
        stickersAdded: Math.max(0, stickersCountSnap.data().count - excludedByType.sticker_add),
        templateUses: Math.max(0, templateUsesCountSnap.data().count - excludedByType.template_use),
        giftsOpened: Math.max(0, giftsCountSnap.data().count - excludedByType.gift_open),
        usersCount: Math.max(0, usersCountSnap.data().count - excludedUsersCount),
      },
      sampleStats: {
        sampledEvents: recentEvents.length,
        sampledVisits,
        anonymousVisits,
        signedInVisits,
        uniqueVisitors: uniqueVisitorKeys.size,
        deviceSplit,
        templateUsage,
        topTemplateId: topTemplate?.templateId ?? null,
        dailyVisits: lastSevenDays.map((key) => dailyMap.get(key)!),
      },
      users,
      recentEvents: recentEvents.slice(0, 60),
      excludedAdminRecords: {
        eventsCount: excludedEventsCount,
        hasAdminProfile,
      },
      loadedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${EVENTS_COLLECTION},${USERS_COLLECTION}`);
  }
}

/**
 * Permanently removes previously saved analytics events from the admin's own
 * browser and deletes the admin's own record from the users collection.
 */
export async function purgeCurrentAdminData(): Promise<{
  deletedEvents: number;
  deletedProfile: boolean;
}> {
  if (!isCurrentUserAdmin()) {
    throw new Error('Only the verified admin account can clean up admin records.');
  }

  const adminVisitorKey = getVisitorKey();
  const adminUid = auth.currentUser?.uid;
  let deletedEvents = 0;
  let deletedProfile = false;

  try {
    const eventsQuery = query(
      collection(db, EVENTS_COLLECTION),
      where('visitorKey', '==', adminVisitorKey),
      limit(200)
    );
    const snap = await getDocs(eventsQuery);
    await Promise.all(
      snap.docs.map(async (eventDoc) => {
        await deleteDoc(eventDoc.ref);
        deletedEvents += 1;
      })
    );

    if (adminUid) {
      await deleteDoc(doc(db, USERS_COLLECTION, adminUid));
      deletedProfile = true;
    }
    markAdminBrowser();
    return { deletedEvents, deletedProfile };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${EVENTS_COLLECTION},${USERS_COLLECTION}`);
  }
}
