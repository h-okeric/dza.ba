import { isCityInRegion, isValidBihRegion } from '@/data/bih-locations';
import {
  GOODS_CATEGORIES,
  SERVICE_CATEGORIES,
  isCategoryForKind,
  isValidGoodsCondition,
  isValidListingKind,
  isValidListingType,
} from '@/data/listing-categories';
import { supabase } from '@/lib/supabase';
import type {
  AccountType,
  BihRegion,
  GoodsCondition,
  Listing,
  ListingCategory,
  ListingKind,
  ListingType,
} from '@/types/database';

export const PAGE_SIZE = 12;

export type FeedAccountFilter = '' | AccountType;
export type FeedStatusFilter = '' | 'active' | 'reserved';

export interface ListingsFeedFilters {
  q: string;
  type: '' | ListingType;
  kind: '' | ListingKind;
  category: '' | ListingCategory;
  condition: '' | GoodsCondition;
  region: '' | BihRegion;
  city: string;
  remote: boolean;
  account: FeedAccountFilter;
  status: FeedStatusFilter;
  page: number;
}

export interface FeedListingProfile {
  id: string;
  display_name: string;
  account_type: AccountType;
  is_verified: boolean;
  avatar_url: string | null;
}

export interface FeedListing extends Listing {
  profiles: FeedListingProfile | null;
}

export interface ListingsFeedResult {
  items: FeedListing[];
  totalCount: number;
  outOfRange?: boolean;
}

export const DEFAULT_FEED_FILTERS: ListingsFeedFilters = {
  q: '',
  type: '',
  kind: '',
  category: '',
  condition: '',
  region: '',
  city: '',
  remote: false,
  account: '',
  status: '',
  page: 1,
};

const ALL_CATEGORIES: readonly string[] = [
  ...GOODS_CATEGORIES,
  ...SERVICE_CATEGORIES,
];

function isValidListingCategory(value: string): value is ListingCategory {
  return ALL_CATEGORIES.includes(value);
}

function isValidAccountType(value: string): value is AccountType {
  return value === 'individual' || value === 'organization';
}

function isValidFeedStatus(value: string): value is 'active' | 'reserved' {
  return value === 'active' || value === 'reserved';
}

export function parseFiltersFromSearchParams(
  params: URLSearchParams,
): ListingsFeedFilters {
  const rawQ = params.get('q')?.trim() ?? '';
  const rawType = params.get('type') ?? '';
  const rawKind = params.get('kind') ?? '';
  const rawCategory = params.get('category') ?? '';
  const rawCondition = params.get('condition') ?? '';
  const rawRegion = params.get('region') ?? '';
  const rawCity = params.get('city') ?? '';
  const rawRemote = params.get('remote') ?? '';
  const rawAccount = params.get('account') ?? '';
  const rawStatus = params.get('status') ?? '';
  const rawPage = params.get('page') ?? '';

  const type: '' | ListingType = isValidListingType(rawType) ? rawType : '';
  const kind: '' | ListingKind = isValidListingKind(rawKind) ? rawKind : '';

  let category: '' | ListingCategory = '';
  if (kind) {
    category = isCategoryForKind(kind, rawCategory) ? rawCategory : '';
  } else if (isValidListingCategory(rawCategory)) {
    category = rawCategory;
  }

  const condition: '' | GoodsCondition =
    kind !== 'service' && isValidGoodsCondition(rawCondition) ? rawCondition : '';

  const region: '' | BihRegion = isValidBihRegion(rawRegion) ? rawRegion : '';
  const city = region && isCityInRegion(region, rawCity) ? rawCity : '';

  const remote = rawRemote === 'true';
  const account: FeedAccountFilter = isValidAccountType(rawAccount) ? rawAccount : '';
  const status: FeedStatusFilter = isValidFeedStatus(rawStatus) ? rawStatus : '';

  const parsedPage = Number.parseInt(rawPage, 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  return {
    q: rawQ,
    type,
    kind,
    category,
    condition,
    region,
    city,
    remote,
    account,
    status,
    page,
  };
}

export function serializeFiltersToSearchParams(
  filters: ListingsFeedFilters,
): URLSearchParams {
  const params = new URLSearchParams();

  const trimmedQ = filters.q.trim();
  if (trimmedQ) params.set('q', trimmedQ);
  if (filters.type) params.set('type', filters.type);
  if (filters.kind) params.set('kind', filters.kind);
  if (filters.category) params.set('category', filters.category);
  if (filters.condition && filters.kind !== 'service') {
    params.set('condition', filters.condition);
  }
  if (filters.region) params.set('region', filters.region);
  if (filters.region && filters.city) params.set('city', filters.city);
  if (filters.remote) params.set('remote', 'true');
  if (filters.account) params.set('account', filters.account);
  if (filters.status) params.set('status', filters.status);
  if (filters.page > 1) params.set('page', String(filters.page));

  return params;
}

export function countActiveFilters(
  filters: ListingsFeedFilters,
  options?: { includeSearch?: boolean },
): number {
  let count = 0;
  if (options?.includeSearch && filters.q.trim()) count += 1;
  if (filters.type) count += 1;
  if (filters.kind) count += 1;
  if (filters.category) count += 1;
  if (filters.condition && filters.kind !== 'service') count += 1;
  if (filters.region) count += 1;
  if (filters.city) count += 1;
  if (filters.remote) count += 1;
  if (filters.account) count += 1;
  if (filters.status) count += 1;
  return count;
}

/**
 * Strips PostgREST `.or()` filter-breaking characters (`,`, `(`, `)`, `*`),
 * escapes ILIKE wildcards (`\`, `%`, `_`), and caps length so user punctuation
 * never breaks or broadens ilike searches.
 */
export function sanitizeSearchQuery(raw: string): string {
  return raw
    .replace(/[,()*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

type RawJoinedListing = Listing & {
  profiles: FeedListingProfile | FeedListingProfile[] | null;
};

function normalizeJoinedProfile(
  profiles: FeedListingProfile | FeedListingProfile[] | null,
): FeedListingProfile | null {
  if (!profiles) {
    return null;
  }
  return Array.isArray(profiles) ? (profiles[0] ?? null) : profiles;
}

export async function fetchListingsFeed(
  filters: ListingsFeedFilters,
): Promise<ListingsFeedResult> {
  const profileJoin = filters.account
    ? 'profiles!listings_user_id_fkey!inner(id, display_name, account_type, is_verified, avatar_url)'
    : 'profiles!listings_user_id_fkey(id, display_name, account_type, is_verified, avatar_url)';

  let query = supabase
    .from('listings')
    .select(`*, ${profileJoin}`, { count: 'exact' })
    .gt('expires_at', new Date().toISOString());

  if (filters.status) {
    query = query.eq('status', filters.status);
  } else {
    query = query.in('status', ['active', 'reserved']);
  }

  if (filters.type) {
    query = query.eq('type', filters.type);
  }

  if (filters.kind) {
    query = query.eq('kind', filters.kind);
  }

  if (filters.category) {
    query = query.eq('category', filters.category);
  }

  if (filters.condition && filters.kind !== 'service') {
    query = query.eq('condition', filters.condition);
  }

  if (filters.region) {
    query = query.eq('region', filters.region);
  }

  if (filters.region && filters.city) {
    query = query.eq('city', filters.city);
  }

  if (filters.remote) {
    query = query.eq('is_remote', true);
  }

  if (filters.account) {
    query = query.eq('profiles.account_type', filters.account);
  }

  const sanitizedQ = sanitizeSearchQuery(filters.q);
  if (sanitizedQ) {
    query = query.or(
      `title.ilike.%${sanitizedQ}%,description.ilike.%${sanitizedQ}%`,
    );
  }

  const from = (filters.page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    if (error.code === 'PGRST103' && filters.page > 1) {
      return {
        items: [],
        totalCount: count ?? 0,
        outOfRange: true,
      };
    }
    throw error;
  }

  const rows = (data ?? []) as unknown as RawJoinedListing[];
  const items: FeedListing[] = rows.map((row) => ({
    ...row,
    profiles: normalizeJoinedProfile(row.profiles),
  }));

  return {
    items,
    totalCount: count ?? items.length,
  };
}
