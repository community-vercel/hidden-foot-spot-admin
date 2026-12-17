export const RESTAURANT_STATUSES = ['draft', 'pending', 'approved', 'rejected', 'suspended'] as const;
export const RESERVATION_STATUSES = ['pending', 'confirmed', 'declined', 'cancelled', 'completed'] as const;
export const EVENT_STATUSES = ['draft', 'published', 'cancelled', 'completed'] as const;
export const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled'] as const;
export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'] as const;
export const USER_ROLES = ['customer', 'owner', 'admin'] as const;
export const USER_STATUSES = ['active', 'suspended'] as const;
export const PRICE_RANGES = ['$', '$$', '$$$', '$$$$'] as const;

export const X_FACTORS = [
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
] as const;

export const TRANSLATABLE_FIELDS: Record<string, string[]> = {
  restaurant: ['name', 'description'],
  menu_category: ['name', 'description'],
  menu_item: ['name', 'description'],
  event: ['title', 'description'],
  cuisine: ['name'],
  content_block: ['title', 'content'],
};

export const ENTITY_TYPES = Object.keys(TRANSLATABLE_FIELDS);

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const PAGE_LIMIT = 20;
