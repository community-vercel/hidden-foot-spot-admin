import { API_BASE } from './api';

export interface OpeningHourRow {
  dayOfWeek: number;
  isClosed: boolean;
  openTime: string;
  closeTime: string;
}

export interface OnboardingData {
  restaurantName: string;
  description: string;
  countryOfOrigin: string;
  addressLine: string;
  city: string;
  country: string;
  priceRange: string;
  coverImageUrl: string;
  cuisineIds: string[];
  cuisineNames: string[];
  phone: string;
  contactEmail: string;
  website: string;
  whatsappNumber: string;
  zaloNumber: string;
  googleMapsUrl: string;
  socialFacebookUrl: string;
  socialInstagramUrl: string;
  socialTikTokUrl: string;
  viralVideoUrls: string;
  influencerReviewUrls: string;
  xFactors: string[];
  bestPhotoSpot: string;
  signatureDishName: string;
  creatorTableAvailable: boolean;
  creatorTableConditions: string;
  openingHours: OpeningHourRow[];
}

export interface OnboardingDraft {
  id: string;
  email: string;
  data: OnboardingData;
  status: string;
  last_emailed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateDraftResult extends OnboardingDraft {
  resumeToken: string;
  resumeUrl: string;
  emailSent: boolean;
  previewUrl: string | null;
}

export interface OnboardingCuisine {
  id: string;
  name: string;
}

export interface OnboardingXFactor {
  code: string;
  label: string;
}

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const FALLBACK_X_FACTORS: OnboardingXFactor[] = [
  { code: 'courtyard_garden_rooftop', label: 'Unique Courtyard Garden or Rooftop Terrace' },
  { code: 'hidden_backyard_patio', label: 'Hidden Backyard or Patio' },
  { code: 'spectacular_view', label: 'Spectacular View / Height' },
  { code: 'unique_interior', label: 'Unique Artwork or Striking Interior' },
  { code: 'secret_location_entrance', label: 'Unique Location or Secret Entrance' },
  { code: 'remarkable_story', label: 'Remarkable History or Story' },
  { code: 'historical_heritage', label: 'Historical Heritage & Legacy' },
  { code: 'hotel_restaurant', label: 'Exclusive Hotel Restaurant' },
  { code: 'live_culture_entertainment', label: 'Live Culture & Entertainment' },
  { code: 'wine_cellar', label: 'Extensive or Exclusive Wine Cellar' },
  { code: 'craft_beverage_pairing', label: 'Craft Beverage or Cocktail Pairing' },
  { code: 'tableside_cooking', label: 'Table-side Cooking & Show' },
  { code: 'chefs_table', label: 'Chef’s Table Experience' },
  { code: 'traditional_feast', label: 'Traditional Feast or Shared Dining' },
  { code: 'creator_table', label: 'Content Creator / Instagram Table' },
  { code: 'special_tasting_menu', label: 'Special Tasting / Fixed Menu' },
  { code: 'secret_mystery', label: 'Secret Mystery Option' },
];

export function defaultOpeningHours(): OpeningHourRow[] {
  return Array.from({ length: 7 }, (_, dayOfWeek) => ({
    dayOfWeek,
    isClosed: false,
    openTime: '11:00',
    closeTime: '22:00',
  }));
}

const asString = (value: unknown) => (typeof value === 'string' ? value : '');

/**
 * Convert saved JSON (which may be from an older save with missing fields)
 * into a full form shape, keeping opening hours in day order.
 */
export function normalizeOnboardingData(raw: unknown): OnboardingData {
  const source = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<
    string,
    unknown
  >;
  const defaultHours = defaultOpeningHours();
  const savedHours = Array.isArray(source.openingHours) ? source.openingHours : [];

  return {
    restaurantName: asString(source.restaurantName),
    description: asString(source.description),
    countryOfOrigin: asString(source.countryOfOrigin),
    addressLine: asString(source.addressLine),
    city: asString(source.city),
    country: asString(source.country),
    priceRange: asString(source.priceRange),
    coverImageUrl: asString(source.coverImageUrl),
    cuisineIds: Array.isArray(source.cuisineIds) ? source.cuisineIds.map(String) : [],
    cuisineNames: Array.isArray(source.cuisineNames) ? source.cuisineNames.map(String) : [],
    phone: asString(source.phone),
    contactEmail: asString(source.contactEmail),
    website: asString(source.website),
    whatsappNumber: asString(source.whatsappNumber),
    zaloNumber: asString(source.zaloNumber),
    googleMapsUrl: asString(source.googleMapsUrl),
    socialFacebookUrl: asString(source.socialFacebookUrl),
    socialInstagramUrl: asString(source.socialInstagramUrl),
    socialTikTokUrl: asString(source.socialTikTokUrl),
    viralVideoUrls: asString(source.viralVideoUrls),
    influencerReviewUrls: asString(source.influencerReviewUrls),
    xFactors: Array.isArray(source.xFactors) ? source.xFactors.map(String) : [],
    bestPhotoSpot: asString(source.bestPhotoSpot),
    signatureDishName: asString(source.signatureDishName),
    creatorTableAvailable: Boolean(source.creatorTableAvailable),
    creatorTableConditions: asString(source.creatorTableConditions),
    openingHours: defaultHours.map((row) => {
      const found = savedHours.find(
        (item) =>
          item &&
          typeof item === 'object' &&
          Number((item as { dayOfWeek?: unknown }).dayOfWeek) === row.dayOfWeek,
      ) as Partial<OpeningHourRow> | undefined;
      if (!found) return row;
      return {
        dayOfWeek: row.dayOfWeek,
        isClosed: Boolean(found.isClosed),
        openTime: asString(found.openTime) || row.openTime,
        closeTime: asString(found.closeTime) || row.closeTime,
      };
    }),
  };
}

export const EMPTY_ONBOARDING_DATA: OnboardingData = normalizeOnboardingData({});

export class OnboardingApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'OnboardingApiError';
    this.status = status;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  accessToken?: string | null;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: options.method || 'GET',
      headers: {
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new OnboardingApiError(
      'Could not reach the Hidden Food Spots API. Check your connection and try again.',
      0,
    );
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    throw new OnboardingApiError(
      payload?.message || `Request failed (${res.status})`,
      res.status,
    );
  }
  return payload.data as T;
}

export function verifyOnboardingCode(code: string) {
  return request<{ accessToken: string; expiresIn: string }>('/onboarding/verify-code', {
    method: 'POST',
    body: { code },
  });
}

export function createOnboardingDraft(input: {
  accessToken: string;
  email: string;
  data: OnboardingData;
}) {
  return request<CreateDraftResult>('/onboarding/drafts', {
    method: 'POST',
    accessToken: input.accessToken,
    body: { email: input.email, data: input.data },
  });
}

export function getOnboardingDraft(token: string) {
  return request<OnboardingDraft>(`/onboarding/drafts/${encodeURIComponent(token)}`);
}

export function updateOnboardingDraft(
  token: string,
  input: { email: string; data: OnboardingData },
) {
  return request<OnboardingDraft>(`/onboarding/drafts/${encodeURIComponent(token)}`, {
    method: 'PATCH',
    body: input,
  });
}

export function resendOnboardingLink(token: string) {
  return request<{ emailSent: boolean; previewUrl: string | null }>(
    `/onboarding/drafts/${encodeURIComponent(token)}/send-link`,
    { method: 'POST' },
  );
}

export async function getOnboardingCuisines(): Promise<OnboardingCuisine[]> {
  const rows = await request<Array<{ id: string; name: string }>>('/cuisines');
  return rows.map((row) => ({ id: row.id, name: row.name }));
}

export function getOnboardingXFactors() {
  return request<OnboardingXFactor[]>('/x-factors');
}
