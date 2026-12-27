import { API_BASE } from './api';

export interface OpeningHourRow {
  dayOfWeek: number;
  isClosed: boolean;
  openTime: string;
  closeTime: string;
}

export interface OnboardingData {
  /* Visit / internal */
  assignedRep: string;
  visitDate: string;

  /* Restaurant address & basics */
  restaurantName: string;
  description: string;
  countryOfOrigin: string;
  addressLine: string;
  postalCode: string;
  city: string;
  neighborhood: string;
  country: string;
  priceRange: string;
  averageSpendVnd: string;
  coverImageUrl: string;
  cuisineIds: string[];
  cuisineNames: string[];
  cuisineOther: string;
  mealTimes: string[];
  mealTimeNotes: string;
  phone: string;
  contactEmail: string;
  website: string;
  whatsappNumber: string;
  zaloNumber: string;
  googleMapsUrl: string;
  entranceNavigationTip: string;
  nearbyLandmark: string;
  transitDistance: string;
  recommendedTransport: string;

  /* Company & invoicing */
  invoicingSameAsRestaurant: boolean;
  legalCompanyName: string;
  invoicingStreetAddress: string;
  invoicingPostalCode: string;
  invoicingCity: string;
  invoicingCountry: string;
  businessRegistrationNo: string;
  vatTaxId: string;
  additionalLicenseNumbers: string;

  /* Contact & reservations */
  reservationContactName: string;
  preferredBookingChannel: string;
  preferredBookingChannelOther: string;
  urgentFloorContact: string;
  urgentFloorPhone: string;
  floorLanguages: string[];
  floorLanguagesOther: string;
  frontLanguages: string[];
  frontLanguagesOther: string;
  urgentUpdateChannel: string;
  urgentUpdateLanguage: string;

  /* Experience, wow factor & social */
  socialFacebookUrl: string;
  socialInstagramUrl: string;
  socialTikTokUrl: string;
  youtubeMediaUrl: string;
  viralVideoUrls: string;
  influencerReviewUrls: string;
  xFactors: string[];
  xFactorsOther: string;
  bestPhotoSpot: string;
  signatureDishName: string;
  creatorCollaboration: string;
  creatorTableAvailable: boolean;
  creatorTableConditions: string;

  /* Guest offer */
  welcomeDrinkStatus: string;
  welcomeDrinkOffering: string;
  welcomeDrinkEligibility: string;
  welcomeDrinkEligibilityCustom: string;
  welcomeDrinkConditions: string;
  signatureMenuStatus: string;
  bookingModel: string;
  curatedMenusCount: string;
  vegetarianProvisions: string[];
  menuArchitecture: string;
  commissionAgreement: string;
  commissionNotes: string;
  prepLeadTime: string;
  publicMenuStructure: string;
  englishMenuStatus: string;
  translationWorkflow: string;
  translationTerms: string;
  dietaryTags: string[];
  dietaryDetails: string;

  /* Photography & rights */
  imagerySourcingPlan: string;
  assetLicenseConfirmed: string;
  photographyNotes: string;

  /* Founding partner */
  foundingPartnerTier: string;
  foundingPartnerProvisions: string;
  marketingConsent: string;
  decalStatus: string;
  decalLocation: string;
  decalVariant: string;

  /* Research */
  chefSpotlightInterest: string;

  /* Audit & acknowledgement */
  auditChecklist: string[];
  frontOfHouseRecognition: string;
  partnerAcknowledgement: boolean;
  partnerInitials: string;
  partnerAcknowledgedDate: string;

  /* Opening hours */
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

export const MEAL_TIMES = [
  { value: 'breakfast', label: 'Breakfast (morning service, coffee, breakfast items)' },
  { value: 'lunch', label: 'Lunch (midday service, business sets, à la carte)' },
  { value: 'dinner', label: 'Dinner (evening service, dinner menus, night experience)' },
];

export const LANGUAGE_OPTIONS = [
  { value: 'english', label: 'English (fluent / functional)' },
  { value: 'vietnamese', label: 'Vietnamese' },
];

export const DIETARY_TAGS = [
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'gluten_free', label: 'Gluten-free' },
  { value: 'allergen_warnings', label: 'Allergen / nut warnings' },
];

export const VEGETARIAN_PROVISIONS = [
  { value: 'vegetarian', label: 'Vegetarian option' },
  { value: 'vegan', label: 'Vegan option' },
  { value: 'neither', label: 'Neither' },
  { value: 'on_request', label: 'On request' },
];

export const AUDIT_CHECKLIST = [
  {
    value: 'schedule',
    label: 'Operating schedule and scheduled closure periods confirmed',
  },
  {
    value: 'seating',
    label: 'Seating allocations and dedicated reservation caps defined',
  },
  {
    value: 'menu',
    label: 'Complete culinary descriptions, currency units and dish pricing finalized',
  },
  {
    value: 'media',
    label: 'High-resolution gallery and video walkthrough assets linked',
  },
  {
    value: 'contacts',
    label: 'Operational contacts, escalation paths and notification preferences verified',
  },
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
const asStringArray = (value: unknown) =>
  Array.isArray(value) ? value.map(String).filter(Boolean) : [];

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
    assignedRep: asString(source.assignedRep),
    visitDate: asString(source.visitDate),

    restaurantName: asString(source.restaurantName),
    description: asString(source.description),
    countryOfOrigin: asString(source.countryOfOrigin),
    addressLine: asString(source.addressLine),
    postalCode: asString(source.postalCode),
    city: asString(source.city),
    neighborhood: asString(source.neighborhood),
    country: asString(source.country),
    priceRange: asString(source.priceRange),
    averageSpendVnd: asString(source.averageSpendVnd),
    coverImageUrl: asString(source.coverImageUrl),
    cuisineIds: asStringArray(source.cuisineIds),
    cuisineNames: asStringArray(source.cuisineNames),
    cuisineOther: asString(source.cuisineOther),
    mealTimes: asStringArray(source.mealTimes),
    mealTimeNotes: asString(source.mealTimeNotes),
    phone: asString(source.phone),
    contactEmail: asString(source.contactEmail),
    website: asString(source.website),
    whatsappNumber: asString(source.whatsappNumber),
    zaloNumber: asString(source.zaloNumber),
    googleMapsUrl: asString(source.googleMapsUrl),
    entranceNavigationTip: asString(source.entranceNavigationTip),
    nearbyLandmark: asString(source.nearbyLandmark),
    transitDistance: asString(source.transitDistance),
    recommendedTransport: asString(source.recommendedTransport),

    invoicingSameAsRestaurant: Boolean(source.invoicingSameAsRestaurant),
    legalCompanyName: asString(source.legalCompanyName),
    invoicingStreetAddress: asString(source.invoicingStreetAddress),
    invoicingPostalCode: asString(source.invoicingPostalCode),
    invoicingCity: asString(source.invoicingCity),
    invoicingCountry: asString(source.invoicingCountry),
    businessRegistrationNo: asString(source.businessRegistrationNo),
    vatTaxId: asString(source.vatTaxId),
    additionalLicenseNumbers: asString(source.additionalLicenseNumbers),

    reservationContactName: asString(source.reservationContactName),
    preferredBookingChannel: asString(source.preferredBookingChannel),
    preferredBookingChannelOther: asString(source.preferredBookingChannelOther),
    urgentFloorContact: asString(source.urgentFloorContact),
    urgentFloorPhone: asString(source.urgentFloorPhone),
    floorLanguages: asStringArray(source.floorLanguages),
    floorLanguagesOther: asString(source.floorLanguagesOther),
    frontLanguages: asStringArray(source.frontLanguages),
    frontLanguagesOther: asString(source.frontLanguagesOther),
    urgentUpdateChannel: asString(source.urgentUpdateChannel),
    urgentUpdateLanguage: asString(source.urgentUpdateLanguage),

    socialFacebookUrl: asString(source.socialFacebookUrl),
    socialInstagramUrl: asString(source.socialInstagramUrl),
    socialTikTokUrl: asString(source.socialTikTokUrl),
    youtubeMediaUrl: asString(source.youtubeMediaUrl),
    viralVideoUrls: asString(source.viralVideoUrls),
    influencerReviewUrls: asString(source.influencerReviewUrls),
    xFactors: asStringArray(source.xFactors),
    xFactorsOther: asString(source.xFactorsOther),
    bestPhotoSpot: asString(source.bestPhotoSpot),
    signatureDishName: asString(source.signatureDishName),
    creatorCollaboration: asString(source.creatorCollaboration),
    creatorTableAvailable: Boolean(source.creatorTableAvailable),
    creatorTableConditions: asString(source.creatorTableConditions),

    welcomeDrinkStatus: asString(source.welcomeDrinkStatus),
    welcomeDrinkOffering: asString(source.welcomeDrinkOffering),
    welcomeDrinkEligibility: asString(source.welcomeDrinkEligibility),
    welcomeDrinkEligibilityCustom: asString(source.welcomeDrinkEligibilityCustom),
    welcomeDrinkConditions: asString(source.welcomeDrinkConditions),
    signatureMenuStatus: asString(source.signatureMenuStatus),
    bookingModel: asString(source.bookingModel),
    curatedMenusCount: asString(source.curatedMenusCount),
    vegetarianProvisions: asStringArray(source.vegetarianProvisions),
    menuArchitecture: asString(source.menuArchitecture),
    commissionAgreement: asString(source.commissionAgreement),
    commissionNotes: asString(source.commissionNotes),
    prepLeadTime: asString(source.prepLeadTime),
    publicMenuStructure: asString(source.publicMenuStructure),
    englishMenuStatus: asString(source.englishMenuStatus),
    translationWorkflow: asString(source.translationWorkflow),
    translationTerms: asString(source.translationTerms),
    dietaryTags: asStringArray(source.dietaryTags),
    dietaryDetails: asString(source.dietaryDetails),

    imagerySourcingPlan: asString(source.imagerySourcingPlan),
    assetLicenseConfirmed: asString(source.assetLicenseConfirmed),
    photographyNotes: asString(source.photographyNotes),

    foundingPartnerTier: asString(source.foundingPartnerTier),
    foundingPartnerProvisions: asString(source.foundingPartnerProvisions),
    marketingConsent: asString(source.marketingConsent),
    decalStatus: asString(source.decalStatus),
    decalLocation: asString(source.decalLocation),
    decalVariant: asString(source.decalVariant),

    chefSpotlightInterest: asString(source.chefSpotlightInterest),

    auditChecklist: asStringArray(source.auditChecklist),
    frontOfHouseRecognition: asString(source.frontOfHouseRecognition),
    partnerAcknowledgement: Boolean(source.partnerAcknowledgement),
    partnerInitials: asString(source.partnerInitials),
    partnerAcknowledgedDate: asString(source.partnerAcknowledgedDate),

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

export async function uploadOnboardingImages(
  files: File[],
  auth: { accessToken?: string | null; resumeToken?: string | null },
): Promise<string[]> {
  const form = new FormData();
  for (const file of files) form.append('images', file);
  const path = auth.resumeToken
    ? `/onboarding/drafts/${encodeURIComponent(auth.resumeToken)}/uploads`
    : '/onboarding/uploads';
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: auth.accessToken ? { Authorization: `Bearer ${auth.accessToken}` } : undefined,
      body: form,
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
      payload?.message || `Upload failed (${res.status}).`,
      res.status,
    );
  }
  const filesData = payload?.data?.files;
  if (!Array.isArray(filesData)) return [];
  return filesData
    .map((f: Record<string, unknown>) => String(f.absolute_url || f.url || ''))
    .filter(Boolean);
}
