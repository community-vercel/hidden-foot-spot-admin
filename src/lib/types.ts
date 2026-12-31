export interface ApiUser {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: 'customer' | 'owner' | 'admin';
  status: 'active' | 'suspended';
  preferred_language: string;
  avatar_url: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  accessTokenExpiresIn: string;
  refreshTokenExpiresAt: string;
}

export interface AuthResult {
  user: ApiUser;
  tokens: Tokens;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ApiResult<T> {
  data: T;
  message: string;
  meta?: { pagination?: Pagination };
}

export interface Stats {
  customers: number;
  restaurant_owners: number;
  administrators: number;
  restaurants_total: number;
  restaurants_pending: number;
  restaurants_approved: number;
  restaurants_suspended: number;
  reservations_total: number;
  reservations_pending: number;
  reservations_today: number;
  events_total: number;
  events_upcoming: number;
  event_bookings_total: number;
  reports_open: number;
  confirmed_ticket_revenue: string | number;
  recent_reservations: Array<{
    id: string;
    code: string;
    reservation_date: string;
    reservation_time: string;
    party_size: number;
    status: string;
    restaurant_name: string;
    customer_name: string;
  }>;
  recent_registrations: Array<{
    id: string;
    full_name: string;
    email: string;
    role: string;
    created_at: string;
  }>;
}

export interface Analytics {
  daily: Array<{
    date: string;
    reservations: number;
    bookings: number;
    revenue: string | number;
    new_users: number;
    reports: number;
  }>;
  monthly_revenue: Array<{ month: string; revenue: string | number; bookings: number }>;
  reports_by_status: Array<{ status: string; count: number }>;
  reports_by_entity: Array<{ entity_type: string; count: number }>;
  reports_by_reason: Array<{ reason: string; count: number }>;
  reservations_by_status: Array<{ status: string; count: number }>;
  bookings_by_status: Array<{ status: string; count: number }>;
}

export interface RestaurantListItem {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  country_of_origin: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postal_code: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  google_maps_url: string | null;
  google_place_id: string | null;
  google_rating: number | string | null;
  google_review_count: number | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  price_range: string | null;
  cover_image_url: string | null;
  status: string;
  rejection_reason: string | null;
  is_featured: boolean;
  reservation_enabled: boolean;
  social_facebook_url: string | null;
  social_instagram_url: string | null;
  social_tiktok_url: string | null;
  viral_video_urls: string[] | null;
  influencer_review_urls: string[] | null;
  best_photo_spot: string | null;
  signature_dish_id: string | null;
  creator_table_available: boolean;
  creator_table_conditions: string | null;
  x_factors: string[] | null;
  whatsapp_number: string | null;
  zalo_number: string | null;
  payment_mode?: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  owner_name?: string;
  owner_email?: string;
  cuisines?: Array<{ id: string; name: string; slug: string; icon_url?: string | null }>;
  photo_count?: number;
  dish_count?: number;
}

export interface OpeningHour {
  id?: string;
  restaurant_id?: string;
  day_of_week: number;
  open_time: string | null;
  close_time: string | null;
  is_closed: boolean;
}

export interface ReservationSettings {
  restaurant_id: string;
  is_enabled: boolean;
  slot_duration_minutes: number;
  max_guests_per_slot: number;
  max_tables_per_slot: number;
  capacity_basis: 'seats' | 'tables';
  pending_blocks_capacity: boolean;
  min_notice_hours: number;
  advance_booking_days: number;
  max_party_size: number;
  auto_confirm: boolean;
}

export interface Photo {
  id: string;
  restaurant_id: string;
  url: string;
  caption: string | null;
  category: string;
  sort_order: number;
  moderation_status: 'pending' | 'approved' | 'rejected';
  source: 'owner' | 'guest';
  submitted_by: string | null;
  moderation_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface ModerationPhoto extends Photo {
  restaurant_name: string;
  restaurant_slug: string;
  submitted_by_name: string | null;
  submitted_by_email: string | null;
}

export interface MenuCategory {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  items: MenuItem[];
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: string | number;
  currency: string;
  image_url: string | null;
  is_available: boolean;
  is_signature: boolean;
  is_vegetarian: boolean;
  is_vegan: boolean;
  is_gluten_free: boolean;
  is_nut_free: boolean;
  dietary_notes: string | null;
  sort_order: number;
}

export interface TastingMenuCourse {
  id?: string;
  name: string;
  description: string | null;
  course_type: string;
  sort_order: number;
  is_optional: boolean;
  dietary_notes: string | null;
}

export interface TastingMenu {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  price_vnd: string | number;
  currency: string;
  welcome_drink_included: boolean;
  welcome_drink_description: string | null;
  is_active: boolean;
  available_days: number[] | null;
  available_from: string | null;
  available_until: string | null;
  min_guests: number;
  max_guests: number;
  dietary_notes: string | null;
  courses: TastingMenuCourse[];
}

export interface Completion {
  percentage: number;
  completed: number;
  total: number;
  missing: string[];
  is_complete: boolean;
}

export interface RestaurantDetail extends RestaurantListItem {
  cuisines: Array<{ id: string; name: string; slug: string; description?: string | null; icon_url?: string | null }>;
  photos: Photo[];
  opening_hours: OpeningHour[];
  reservation_settings: ReservationSettings;
  menu: MenuCategory[];
  tasting_menus: TastingMenu[];
  signature_dish: MenuItem | null;
  x_factor_details?: Array<{ code: string; label: string }>;
  upcoming_events: EventItem[];
  owner?: ApiUser | null;
  completion?: Completion;
}

export interface Reservation {
  id: string;
  code: string;
  customer_id: string;
  restaurant_id: string;
  reservation_date: string;
  reservation_time: string;
  party_size: number;
  tables_count?: number;
  special_request: string | null;
  status: string;
  owner_note: string | null;
  handled_by: string | null;
  created_at: string;
  updated_at: string;
  restaurant_name?: string;
  restaurant_slug?: string;
  restaurant_cover_image_url?: string | null;
  restaurant_address_line?: string | null;
  restaurant_city?: string | null;
  restaurant_country?: string | null;
  restaurant_phone?: string | null;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string | null;
}

export interface EventItem {
  id: string;
  restaurant_id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  event_date: string;
  start_time: string;
  end_time: string | null;
  status: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  restaurant_name?: string;
  restaurant_slug?: string;
  restaurant_city?: string | null;
  restaurant_country?: string | null;
  restaurant_cover_image_url?: string | null;
  restaurant_google_maps_url?: string | null;
  min_price?: string | number;
  max_price?: string | number;
  tickets_remaining?: number;
}

export interface TicketType {
  id: string;
  event_id: string;
  name: string;
  description: string | null;
  price: string | number;
  currency: string;
  quantity_total: number;
  quantity_sold: number;
  quantity_remaining: number;
  is_active: boolean;
  sort_order: number;
}

export interface EventDetail extends EventItem {
  ticket_types: TicketType[];
  booking_count: number;
}

export interface EventBooking {
  id: string;
  code: string;
  event_id: string;
  customer_id: string;
  status: string;
  total_amount: string | number;
  currency: string;
  attendees: unknown;
  special_request: string | null;
  owner_note: string | null;
  handled_by: string | null;
  created_at: string;
  updated_at: string;
  event_title?: string;
  event_slug?: string;
  event_date?: string;
  start_time?: string;
  end_time?: string | null;
  event_cover_image_url?: string | null;
  restaurant_id?: string;
  restaurant_name?: string;
  restaurant_slug?: string;
  restaurant_address_line?: string | null;
  restaurant_city?: string | null;
  restaurant_country?: string | null;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string | null;
}

export interface Cuisine {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Report {
  id: string;
  reported_by: string;
  entity_type: string;
  entity_id: string | null;
  reason: string;
  description: string | null;
  status: string;
  admin_note: string | null;
  resolved_by: string | null;
  created_at: string;
  updated_at: string;
  reported_by_name?: string;
  reported_by_email?: string;
}

export interface ContentBlock {
  id: string;
  key: string;
  title: string | null;
  content: string | null;
  image_url: string | null;
  is_active: boolean;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
  updated_by_name?: string | null;
}

export interface BroadcastCampaign {
  id: string;
  title: string;
  body: string;
  image_url: string | null;
  audience: 'all' | 'customer' | 'owner';
  status: 'draft' | 'sent';
  sent_count: number;
  failed_count: number;
  sent_at: string | null;
  created_by: string | null;
  sent_by: string | null;
  created_at: string;
  updated_at: string;
  created_by_name?: string | null;
  sent_by_name?: string | null;
}

export interface Language {
  code: string;
  name: string;
  native_name: string;
  is_active: boolean;
  is_default: boolean;
  sort_order: number;
  countries?: string[];
  created_at: string;
  updated_at: string;
}

export type EntityType = 'restaurant' | 'menu_category' | 'menu_item' | 'event' | 'cuisine' | 'content_block';

export interface TranslationRow {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  field: string;
  locale: string;
  text: string;
  source_hash: string | null;
  provider: string;
  created_at: string;
  updated_at: string;
  entity_label?: string | null;
}

export interface TranslationStatus {
  provider: string;
  configured: boolean;
  default_language: string;
  target_locales: string[];
}

export interface TranslateResult {
  entity_type: string;
  entity_id: string;
  requested_locales: string[];
  translated: number;
  cached: number;
  failed: number;
  errors: Array<{ locale: string; field: string; message: string }>;
  translations: TranslationRow[];
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  actor_name?: string | null;
  actor_email?: string | null;
}

export interface GoogleSyncResult {
  rating?: number | string | null;
  review_count?: number | null;
  reviews?: unknown[];
  [key: string]: unknown;
}
