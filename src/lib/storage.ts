import { PlatformData } from '../types';
import { SEED_CLAIMS, SEED_USERS, createInitialPlatformData } from './seedData';

const STORAGE_KEY = 'veripress_platform_state_v1';

const SEED_USER_AVATARS = new Map(
  SEED_USERS.filter((u) => u.avatarUrl).map((u) => [u.id, u.avatarUrl!])
);

const SEED_CLAIM_IMAGES = new Map(
  SEED_CLAIMS.filter((c) => c.imageUrl).map((c) => [
    c.id,
    { imageUrl: c.imageUrl!, imageCaption: c.imageCaption },
  ])
);

export function loadPlatformData(): PlatformData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialPlatformData();
      savePlatformData(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<PlatformData>;
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.claims)) {
      const initial = createInitialPlatformData();
      savePlatformData(initial);
      return initial;
    }
    const hydratedUsers = parsed.users.map((user) => {
      if (!user.avatarUrl && SEED_USER_AVATARS.has(user.id)) {
        return { ...user, avatarUrl: SEED_USER_AVATARS.get(user.id) };
      }
      return user;
    });
    const hydratedClaims = parsed.claims.map((claim) => {
      if (!claim.imageUrl && SEED_CLAIM_IMAGES.has(claim.id)) {
        const media = SEED_CLAIM_IMAGES.get(claim.id)!;
        return { ...claim, imageUrl: media.imageUrl, imageCaption: media.imageCaption };
      }
      return claim;
    });
    return {
      users: hydratedUsers,
      currentUserId:
        typeof parsed.currentUserId === 'string' &&
        hydratedUsers.some((u) => u.id === parsed.currentUserId)
          ? parsed.currentUserId
          : null,
      claims: hydratedClaims,
      votes: Array.isArray(parsed.votes) ? parsed.votes : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    };
  } catch {
    return createInitialPlatformData();
  }
}

export function savePlatformData(data: PlatformData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function extractSourceDomain(sourceUrl: string): string {
  const trimmed = sourceUrl.trim();
  if (!trimmed) return 'No source linked';
  try {
    const parsed = new URL(trimmed);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'Invalid URL';
  }
}

export function formatEditorialDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
