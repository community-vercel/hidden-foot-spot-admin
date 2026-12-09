export const RESTAURANT_STATUSES = ['pending', 'approved', 'rejected', 'suspended'] as const;
export const RESERVATION_STATUSES = ['pending', 'confirmed', 'declined', 'cancelled', 'completed'] as const;
export const EVENT_STATUSES = ['draft', 'published', 'cancelled', 'completed'] as const;
export const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled'] as const;
export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'] as const;
export const USER_ROLES = ['customer', 'owner', 'admin'] as const;
export const USER_STATUSES = ['active', 'suspended'] as const;
export const PRICE_RANGES = ['$', '$$', '$$$', '$$$$'] as const;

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
