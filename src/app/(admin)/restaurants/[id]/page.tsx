'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Globe,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';
import type { RestaurantDetail } from '@/lib/types';
import { PRICE_RANGES, WEEKDAYS, X_FACTORS } from '@/lib/constants';
import { fmtDateTime, fmtMoney, fmtTime, resolveImage, truncate } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  ConfirmModal,
  ErrorState,
  Field,
  ImageUpload,
  Input,
  Modal,
  RatingStars,
  Select,
  Skeleton,
  Textarea,
  cardCls,
  inputCls,
  labelCls,
} from '@/components/ui';

type Tab = 'overview' | 'photos' | 'menu' | 'hours' | 'events';

interface EditForm {
  name: string;
  description: string;
  countryOfOrigin: string;
  addressLine: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  latitude: string;
  longitude: string;
  googleMapsUrl: string;
  googlePlaceId: string;
  phone: string;
  email: string;
  website: string;
  priceRange: string;
  coverImageUrl: string;
  reservationEnabled: boolean;
  socialFacebookUrl: string;
  socialInstagramUrl: string;
  socialTikTokUrl: string;
  viralVideoUrls: string;
  influencerReviewUrls: string;
  bestPhotoSpot: string;
  signatureDishId: string;
  creatorTableAvailable: boolean;
  creatorTableConditions: string;
  xFactors: string[];
  whatsappNumber: string;
  zaloNumber: string;
}

function toEditForm(r: RestaurantDetail): EditForm {
  return {
    name: r.name || '',
    description: r.description || '',
    countryOfOrigin: r.country_of_origin || '',
    addressLine: r.address_line || '',
    city: r.city || '',
    state: r.state || '',
    country: r.country || '',
    postalCode: r.postal_code || '',
    latitude: r.latitude == null ? '' : String(r.latitude),
    longitude: r.longitude == null ? '' : String(r.longitude),
    googleMapsUrl: r.google_maps_url || '',
    googlePlaceId: r.google_place_id || '',
    phone: r.phone || '',
    email: r.email || '',
    website: r.website || '',
    priceRange: r.price_range || '',
    coverImageUrl: r.cover_image_url || '',
    reservationEnabled: Boolean(r.reservation_enabled),
    socialFacebookUrl: r.social_facebook_url || '',
    socialInstagramUrl: r.social_instagram_url || '',
    socialTikTokUrl: r.social_tiktok_url || '',
    viralVideoUrls: (r.viral_video_urls || []).join('\n'),
    influencerReviewUrls: (r.influencer_review_urls || []).join('\n'),
    bestPhotoSpot: r.best_photo_spot || '',
    signatureDishId: r.signature_dish_id || '',
    creatorTableAvailable: Boolean(r.creator_table_available),
    creatorTableConditions: r.creator_table_conditions || '',
    xFactors: r.x_factors || [],
    whatsappNumber: r.whatsapp_number || '',
    zaloNumber: r.zalo_number || '',
  };
}

function splitLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function RestaurantDetailPage() {
  const params = useParams();
  const id = String(params.id || '');
  const router = useRouter();
  const { toast } = useToast();

  const [data, setData] = useState<RestaurantDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [form, setForm] = useState<EditForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyStatus, setBusyStatus] = useState(false);
  const [busyFeature, setBusyFeature] = useState(false);
  const [busySync, setBusySync] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const detail = await apiGet<RestaurantDetail>(`/admin/restaurants/${id}`);
      setData(detail);
      setForm(toEditForm(detail));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this restaurant.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) void load();
  }, [id, load]);

  const completion = useMemo(() => data?.completion, [data]);

  async function changeStatus(status: string, rejectionReason?: string) {
    if (!data) return;
    setBusyStatus(true);
    try {
      const updated = await apiPatch<RestaurantDetail>(`/admin/restaurants/${data.id}/status`, {
        status,
        rejectionReason: rejectionReason || undefined,
      });
      setData((prev) => (prev ? { ...prev, status: updated.status, rejection_reason: updated.rejection_reason } : prev));
      toast('success', `Restaurant marked as ${status}.`);
      setRejectOpen(false);
      await load();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusyStatus(false);
    }
  }

  async function toggleFeatured() {
    if (!data) return;
    setBusyFeature(true);
    try {
      const updated = await apiPatch<RestaurantDetail>(`/admin/restaurants/${data.id}/feature`, {
        isFeatured: !data.is_featured,
      });
      setData((prev) => (prev ? { ...prev, is_featured: updated.is_featured } : prev));
      toast('success', updated.is_featured ? 'Featured on the homepage.' : 'Removed from featured.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not update featured status.');
    } finally {
      setBusyFeature(false);
    }
  }

  async function syncGoogle() {
    if (!data) return;
    setBusySync(true);
    try {
      await apiPost(`/admin/restaurants/${data.id}/sync-google`);
      toast('success', 'Google rating and reviews synced.');
      await load();
    } catch (err) {
      toast(
        'error',
        err instanceof Error
          ? `${err.message} Add GOOGLE_MAPS_API_KEY and a Google Place ID on the server to enable sync.`
          : 'Google sync failed.',
      );
    } finally {
      setBusySync(false);
    }
  }

  async function onSaveEdit(event: FormEvent) {
    event.preventDefault();
    if (!data || !form) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        name: form.name.trim(),
        description: form.description || null,
        countryOfOrigin: form.countryOfOrigin || null,
        addressLine: form.addressLine || null,
        city: form.city || null,
        state: form.state || null,
        country: form.country || null,
        postalCode: form.postalCode || null,
        googleMapsUrl: form.googleMapsUrl || null,
        googlePlaceId: form.googlePlaceId || null,
        phone: form.phone || null,
        email: form.email || null,
        website: form.website || null,
        priceRange: form.priceRange || null,
        coverImageUrl: form.coverImageUrl || null,
        reservationEnabled: form.reservationEnabled,
        socialFacebookUrl: form.socialFacebookUrl || null,
        socialInstagramUrl: form.socialInstagramUrl || null,
        socialTikTokUrl: form.socialTikTokUrl || null,
        viralVideoUrls: splitLines(form.viralVideoUrls),
        influencerReviewUrls: splitLines(form.influencerReviewUrls),
        bestPhotoSpot: form.bestPhotoSpot || null,
        signatureDishId: form.signatureDishId || null,
        creatorTableAvailable: form.creatorTableAvailable,
        creatorTableConditions: form.creatorTableConditions || null,
        xFactors: form.xFactors,
        whatsappNumber: form.whatsappNumber || null,
        zaloNumber: form.zaloNumber || null,
      };
      const lat = form.latitude.trim();
      const lng = form.longitude.trim();
      if (lat) body.latitude = Number(lat);
      if (lng) body.longitude = Number(lng);

      const updated = await apiPatch<RestaurantDetail>(`/admin/restaurants/${data.id}`, body);
      setData((prev) => (prev ? { ...prev, ...updated } : prev));
      toast('success', 'Restaurant updated successfully.');
      await load();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!data) return;
    setDeleting(true);
    try {
      await apiDelete(`/admin/restaurants/${data.id}`);
      toast('success', 'Restaurant deleted.');
      router.replace('/restaurants');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not delete this restaurant.');
      setDeleting(false);
      setDeleteOpen(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-56" />
        <Skeleton className="h-80" />
      </div>
    );
  }

  if (error || !data || !form) {
    return (
      <div>
        <BackLink />
        <ErrorState message={error || 'Restaurant not found.'} onRetry={() => void load()} />
      </div>
    );
  }

  const cover = resolveImage(data.cover_image_url);
  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'overview', label: 'Overview & edit' },
    { key: 'photos', label: `Photos (${data.photos.length})` },
    { key: 'menu', label: 'Menu' },
    { key: 'hours', label: 'Hours & booking' },
    { key: 'events', label: 'Upcoming events' },
  ];

  return (
    <div>
      <BackLink />

      <div className={`${cardCls} overflow-hidden`}>
        <div className="relative h-52 bg-stone-200 sm:h-64">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-stone-400">No cover image</div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 pt-16 text-white">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold">{data.name}</h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/85">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {[data.address_line, data.city, data.country].filter(Boolean).join(', ') || 'Address incomplete'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {data.google_rating ? Number(data.google_rating).toFixed(1) : '—'}
                    {data.google_review_count != null ? ` (${data.google_review_count} reviews)` : ''}
                  </span>
                  {data.price_range ? <span>{data.price_range}</span> : null}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge value={data.status} />
                {data.is_featured ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> Featured
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 px-5 py-4">
          {data.status !== 'approved' ? (
            <Button size="sm" loading={busyStatus} onClick={() => void changeStatus('approved')}>
              <Check className="h-4 w-4" /> Approve
            </Button>
          ) : null}
          {data.status === 'pending' || data.status === 'approved' ? (
            <Button size="sm" variant="dangerOutline" onClick={() => setRejectOpen(true)}>
              <X className="h-4 w-4" /> Reject
            </Button>
          ) : null}
          {data.status === 'approved' ? (
            <Button size="sm" variant="secondary" loading={busyStatus} onClick={() => void changeStatus('suspended')}>
              Suspend
            </Button>
          ) : null}
          {data.status === 'suspended' || data.status === 'rejected' ? (
            <Button size="sm" variant="secondary" loading={busyStatus} onClick={() => void changeStatus('pending')}>
              Back to pending
            </Button>
          ) : null}
          <Button size="sm" variant="secondary" loading={busyFeature} onClick={() => void toggleFeatured()}>
            <Star className={`h-4 w-4 ${data.is_featured ? 'fill-amber-500 text-amber-500' : ''}`} />
            {data.is_featured ? 'Unfeature' : 'Feature'}
          </Button>
          <Button size="sm" variant="secondary" loading={busySync} onClick={() => void syncGoogle()}>
            <RefreshCw className="h-4 w-4" /> Sync Google
          </Button>
          <Link
            href={`/translations?entityType=restaurant&entityId=${data.id}`}
            className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50"
          >
            <Globe className="mr-1.5 h-4 w-4" /> Translations
          </Link>
          <span className="flex-1" />
          <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>

        <div className="border-b border-stone-200 px-5">
          <div className="flex flex-wrap gap-1">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`border-b-2 px-3 py-3 text-sm font-medium ${
                  tab === t.key ? 'border-teal-700 text-teal-800' : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            {tab === 'overview' ? (
              <form onSubmit={(e) => void onSaveEdit(e)} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                  <Input label="Country of origin" value={form.countryOfOrigin} onChange={(e) => setForm({ ...form, countryOfOrigin: e.target.value })} />
                </div>
                <Textarea label="Description" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                <Input label="Address line" value={form.addressLine} onChange={(e) => setForm({ ...form, addressLine: e.target.value })} />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  <Input label="State / province" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                  <Input label="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
                  <Input label="Postal code" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input label="Latitude" inputMode="decimal" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
                  <Input label="Longitude" inputMode="decimal" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input label="Google Maps URL" value={form.googleMapsUrl} onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })} placeholder="https://maps.google.com/…" />
                  <Input label="Google Place ID" value={form.googlePlaceId} onChange={(e) => setForm({ ...form, googlePlaceId: e.target.value })} />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  <Input label="Website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Input label="WhatsApp (international, e.g. +8490…)" value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} />
                  <Input label="Zalo number / ID" value={form.zaloNumber} onChange={(e) => setForm({ ...form, zaloNumber: e.target.value })} />
                  <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-600">
                    Payment model: <span className="font-semibold text-stone-900">Pay directly at the restaurant</span>
                  </div>
                </div>

                <div className="border-t border-stone-100 pt-4">
                  <h3 className="mb-3 text-sm font-semibold text-stone-900">Social media & social proof</h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Input label="Facebook URL" value={form.socialFacebookUrl} onChange={(e) => setForm({ ...form, socialFacebookUrl: e.target.value })} placeholder="https://facebook.com/…" />
                    <Input label="Instagram URL" value={form.socialInstagramUrl} onChange={(e) => setForm({ ...form, socialInstagramUrl: e.target.value })} placeholder="https://instagram.com/…" />
                    <Input label="TikTok URL" value={form.socialTikTokUrl} onChange={(e) => setForm({ ...form, socialTikTokUrl: e.target.value })} placeholder="https://tiktok.com/@…" />
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Textarea label="Viral video URLs (one per line)" rows={3} value={form.viralVideoUrls} onChange={(e) => setForm({ ...form, viralVideoUrls: e.target.value })} />
                    <Textarea label="Influencer review URLs (one per line)" rows={3} value={form.influencerReviewUrls} onChange={(e) => setForm({ ...form, influencerReviewUrls: e.target.value })} />
                  </div>
                </div>

                <div className="border-t border-stone-100 pt-4">
                  <h3 className="mb-3 text-sm font-semibold text-stone-900">Aesthetic & content creator features</h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input label="Best photo spot / photo table" value={form.bestPhotoSpot} onChange={(e) => setForm({ ...form, bestPhotoSpot: e.target.value })} placeholder="e.g. Corner table by the courtyard window" />
                    <Select label="Signature photo dish" value={form.signatureDishId} onChange={(e) => setForm({ ...form, signatureDishId: e.target.value })}>
                      <option value="">Not set</option>
                      {data.menu.flatMap((cat) => cat.items).map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <label className="mt-3 flex items-center gap-2 text-sm font-medium text-stone-700">
                    <input
                      type="checkbox"
                      checked={form.creatorTableAvailable}
                      onChange={(e) => setForm({ ...form, creatorTableAvailable: e.target.checked })}
                      className="h-4 w-4 rounded border-stone-300 accent-teal-700"
                    />
                    Influencer / content creator table available
                  </label>
                  {form.creatorTableAvailable ? (
                    <div className="mt-3">
                      <Textarea label="Creator table conditions / agreements" rows={2} value={form.creatorTableConditions} onChange={(e) => setForm({ ...form, creatorTableConditions: e.target.value })} />
                    </div>
                  ) : null}
                </div>

                <div className="border-t border-stone-100 pt-4">
                  <h3 className="mb-3 text-sm font-semibold text-stone-900">X-Factor categories</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {X_FACTORS.map((factor) => {
                      const checked = form.xFactors.includes(factor.code);
                      return (
                        <label key={factor.code} className="flex items-start gap-2 text-sm text-stone-700">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                xFactors: e.target.checked
                                  ? [...form.xFactors, factor.code]
                                  : form.xFactors.filter((code) => code !== factor.code),
                              })
                            }
                            className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-teal-700"
                          />
                          {factor.label}
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Select label="Price range" value={form.priceRange} onChange={(e) => setForm({ ...form, priceRange: e.target.value })}>
                    <option value="">Not set</option>
                    {PRICE_RANGES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </Select>
                  <ImageUpload label="Cover image" value={form.coverImageUrl} onChange={(url) => setForm({ ...form, coverImageUrl: url })} previewClassName="h-24 w-full" hint="PNG, JPG or WebP." />
                </div>
                <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
                  <input
                    type="checkbox"
                    checked={form.reservationEnabled}
                    onChange={(e) => setForm({ ...form, reservationEnabled: e.target.checked })}
                    className="h-4 w-4 rounded border-stone-300 accent-teal-700"
                  />
                  Reservations enabled
                </label>
                <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
                  <Button type="submit" loading={saving}>
                    Save changes
                  </Button>
                </div>
              </form>
            ) : null}

            {tab === 'photos' ? (
              data.photos.length === 0 ? (
                <p className="py-8 text-center text-sm text-stone-500">This restaurant has no photos yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {data.photos.map((p) => {
                    const src = resolveImage(p.url);
                    return (
                      <figure key={p.id} className="overflow-hidden rounded-xl border border-stone-200">
                        {src ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={src} alt={p.caption || ''} className="h-32 w-full object-cover" />
                        ) : null}
                        <figcaption className="px-3 py-2">
                          <span className="text-xs font-semibold capitalize text-stone-800">
                            {p.category.replace(/_/g, ' ')}
                          </span>
                          <span className="ml-1.5 text-[10px] font-semibold uppercase text-stone-500">
                            {p.source}
                          </span>
                          {p.source === 'guest' ? (
                            <span className="mt-1 block">
                              <Badge value={p.moderation_status} />
                            </span>
                          ) : null}
                          {p.caption ? <span className="block truncate text-xs text-stone-500">{p.caption}</span> : null}
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              )
            ) : null}

            {tab === 'menu' ? (
              <div className="space-y-8">
                {data.menu.length === 0 ? (
                  <p className="py-8 text-center text-sm text-stone-500">No menu categories yet.</p>
                ) : (
                  <div className="space-y-6">
                    {data.menu.map((cat) => (
                      <div key={cat.id}>
                        <h3 className="text-base font-semibold text-stone-900">{cat.name}</h3>
                        {cat.description ? <p className="mt-0.5 text-sm text-stone-500">{cat.description}</p> : null}
                        {cat.items.length === 0 ? (
                          <p className="mt-2 text-sm text-stone-400">No dishes in this category.</p>
                        ) : (
                          <ul className="mt-3 divide-y divide-stone-100">
                            {cat.items.map((item) => (
                              <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                                <span>
                                  <span className="text-sm font-medium text-stone-900">{item.name}</span>
                                  {item.is_signature ? (
                                    <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                      SIGNATURE
                                    </span>
                                  ) : null}
                                  {item.is_vegetarian || item.is_vegan || item.is_gluten_free || item.is_nut_free ? (
                                    <span className="ml-2 text-[10px] font-semibold uppercase text-emerald-700">
                                      {[
                                        item.is_vegetarian ? 'Vegetarian' : null,
                                        item.is_vegan ? 'Vegan' : null,
                                        item.is_gluten_free ? 'Gluten-free' : null,
                                        item.is_nut_free ? 'Nut-free' : null,
                                      ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </span>
                                  ) : null}
                                  {item.description ? (
                                    <span className="block max-w-lg truncate text-xs text-stone-500">{item.description}</span>
                                  ) : null}
                                  {item.dietary_notes ? (
                                    <span className="block max-w-lg truncate text-xs text-rose-700">
                                      Allergies / dietary notes: {item.dietary_notes}
                                    </span>
                                  ) : null}
                                </span>
                                <span className="shrink-0 text-sm font-semibold text-stone-800">
                                  {fmtMoney(item.price, item.currency)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <h3 className="text-base font-semibold text-stone-900">Tasting / fixed menus</h3>
                  {(data.tasting_menus || []).length === 0 ? (
                    <p className="mt-2 text-sm text-stone-500">No tasting menus yet.</p>
                  ) : (
                    <div className="mt-3 space-y-4">
                      {(data.tasting_menus || []).map((menu) => (
                        <div key={menu.id} className="rounded-xl border border-stone-200 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-stone-900">{menu.name}</p>
                            <span className="text-sm font-bold text-stone-800">
                              {fmtMoney(Number(menu.price_vnd), 'VND')}
                            </span>
                          </div>
                          {menu.description ? <p className="mt-1 text-xs text-stone-500">{menu.description}</p> : null}
                          <p className="mt-2 text-xs text-stone-600">
                            {menu.is_active ? 'Available' : 'Unavailable'}
                            {menu.welcome_drink_included ? ' · Welcome drink included' : ''}
                            {menu.welcome_drink_included && menu.welcome_drink_description
                              ? ` (${menu.welcome_drink_description})`
                              : ''}
                            {` · ${menu.min_guests}–${menu.max_guests} guests`}
                          </p>
                          {menu.dietary_notes ? (
                            <p className="mt-1 text-xs text-rose-700">Dietary notes: {menu.dietary_notes}</p>
                          ) : null}
                          <ul className="mt-2 list-inside list-disc text-xs text-stone-600">
                            {(menu.courses || []).map((course, index) => (
                              <li key={course.id || index}>
                                <span className="font-medium text-stone-800">{course.name}</span>
                                {course.is_optional ? ' (optional)' : ''}
                                {course.description ? ` — ${course.description}` : ''}
                                {course.dietary_notes ? ` · ${course.dietary_notes}` : ''}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {tab === 'hours' ? (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-stone-900">Opening hours</h3>
                  {data.opening_hours.length === 0 ? (
                    <p className="mt-2 text-sm text-stone-500">No opening hours configured.</p>
                  ) : (
                    <ul className="mt-3 divide-y divide-stone-100">
                      {[...data.opening_hours]
                        .sort((a, b) => a.day_of_week - b.day_of_week)
                        .map((h) => (
                          <li key={h.day_of_week} className="flex items-center justify-between py-2.5 text-sm">
                            <span className="font-medium text-stone-800">{WEEKDAYS[h.day_of_week] || `Day ${h.day_of_week}`}</span>
                            {h.is_closed ? (
                              <Badge value="closed">Closed</Badge>
                            ) : (
                              <span className="text-stone-600">
                                {fmtTime(h.open_time)} – {fmtTime(h.close_time)}
                              </span>
                            )}
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-stone-900">Reservation settings</h3>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                    <InfoItem label="Enabled" value={data.reservation_settings.is_enabled ? 'Yes' : 'No'} />
                    <InfoItem label="Slot duration" value={`${data.reservation_settings.slot_duration_minutes} min`} />
                    <InfoItem label="Max guests / slot" value={String(data.reservation_settings.max_guests_per_slot)} />
                    <InfoItem label="Max tables / slot" value={String(data.reservation_settings.max_tables_per_slot ?? 10)} />
                    <InfoItem label="Capacity basis" value={data.reservation_settings.capacity_basis || 'seats'} />
                    <InfoItem
                      label="Pending bookings use capacity"
                      value={data.reservation_settings.pending_blocks_capacity !== false ? 'Yes' : 'No'}
                    />
                    <InfoItem label="Min notice" value={`${data.reservation_settings.min_notice_hours} h`} />
                    <InfoItem label="Advance booking" value={`${data.reservation_settings.advance_booking_days} days`} />
                    <InfoItem label="Max party size" value={String(data.reservation_settings.max_party_size)} />
                    <InfoItem label="Auto-confirm" value={data.reservation_settings.auto_confirm ? 'Yes' : 'No'} />
                  </dl>
                </div>
              </div>
            ) : null}

            {tab === 'events' ? (
              data.upcoming_events.length === 0 ? (
                <p className="py-8 text-center text-sm text-stone-500">No upcoming published events.</p>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {data.upcoming_events.map((ev) => (
                    <li key={ev.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <Link href={`/events/${ev.id}`} className="text-sm font-semibold text-teal-800 hover:underline">
                          {ev.title}
                        </Link>
                        <p className="text-xs text-stone-500">
                          {fmtDateTime(`${ev.event_date}T${String(ev.start_time).slice(0, 8)}`)} ·{' '}
                          {ev.tickets_remaining ?? 0} tickets remaining
                        </p>
                      </div>
                      <Badge value={ev.status} />
                    </li>
                  ))}
                </ul>
              )
            ) : null}
          </div>

          <aside className="space-y-5">
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
              <h3 className="text-sm font-semibold text-stone-900">Profile completion</h3>
              {completion ? (
                <>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-stone-600">
                      {completion.completed}/{completion.total} checks
                    </span>
                    <span className="font-bold text-stone-900">{completion.percentage}%</span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-stone-200">
                    <div
                      className={`h-full rounded-full ${completion.is_complete ? 'bg-emerald-500' : 'bg-amber-500'}`}
                      style={{ width: `${completion.percentage}%` }}
                    />
                  </div>
                  {completion.is_complete ? (
                    <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <Check className="h-4 w-4" /> Ready to approve
                    </p>
                  ) : (
                    <p className="mt-3 text-xs leading-relaxed text-stone-600">
                      Missing: <span className="font-medium text-stone-800">{completion.missing.join(', ')}</span>. The
                      owner must complete these before approval is allowed.
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-2 text-sm text-stone-500">Completion data unavailable.</p>
              )}
            </div>

            <div className="rounded-2xl border border-stone-200 p-4">
              <h3 className="text-sm font-semibold text-stone-900">Owner</h3>
              {data.owner ? (
                <dl className="mt-3 space-y-2 text-sm">
                  <p className="font-medium text-stone-900">{data.owner.full_name}</p>
                  <p className="flex items-center gap-2 text-stone-600">
                    <Mail className="h-4 w-4 shrink-0" /> {data.owner.email}
                  </p>
                  {data.owner.phone ? (
                    <p className="flex items-center gap-2 text-stone-600">
                      <Phone className="h-4 w-4 shrink-0" /> {data.owner.phone}
                    </p>
                  ) : null}
                </dl>
              ) : (
                <p className="mt-2 text-sm text-stone-500">Owner account not found.</p>
              )}
            </div>

            <div className="rounded-2xl border border-stone-200 p-4">
              <h3 className="text-sm font-semibold text-stone-900">Details</h3>
              <dl className="mt-3 space-y-2.5 text-sm">
                <InfoItem label="Slug" value={data.slug} />
                <InfoItem label="Cuisines" value={(data.cuisines || []).map((c) => c.name).join(', ') || '—'} />
                <InfoItem label="Google rating" value={data.google_rating ? `${Number(data.google_rating).toFixed(1)} (${data.google_review_count ?? 0} reviews)` : 'Not synced'} />
                <InfoItem label="Country of origin" value={data.country_of_origin || '—'} />
                <InfoItem
                  label="X-Factors"
                  value={(data.x_factor_details || []).map((f) => f.label).join(', ') || '—'}
                />
                <InfoItem label="Best photo spot" value={data.best_photo_spot || '—'} />
                <InfoItem
                  label="Creator table"
                  value={data.creator_table_available ? data.creator_table_conditions || 'Available' : 'Not available'}
                />
                <InfoItem label="Signature dish" value={data.signature_dish?.name || '—'} />
                <InfoItem
                  label="Social"
                  value={
                    [data.social_facebook_url, data.social_instagram_url, data.social_tiktok_url]
                      .filter(Boolean)
                      .join(' · ') || '—'
                  }
                />
                <InfoItem label="WhatsApp" value={data.whatsapp_number || '—'} />
                <InfoItem label="Zalo" value={data.zalo_number || '—'} />
                <InfoItem label="Published" value={fmtDateTime(data.published_at)} />
                <InfoItem label="Created" value={fmtDateTime(data.created_at)} />
                <InfoItem label="Updated" value={fmtDateTime(data.updated_at)} />
                {data.rejection_reason ? <InfoItem label="Rejection reason" value={data.rejection_reason} /> : null}
              </dl>
              <div className="mt-3">
                <RatingStars rating={data.google_rating} />
              </div>
              {data.description ? <p className="mt-3 text-sm leading-relaxed text-stone-600">{truncate(data.description, 400)}</p> : null}
            </div>
          </aside>
        </div>
      </div>

      <Modal open={rejectOpen} title="Reject this restaurant" onClose={() => setRejectOpen(false)}>
        <RejectForm
          busy={busyStatus}
          onCancel={() => setRejectOpen(false)}
          onSubmit={(reason) => void changeStatus('rejected', reason)}
        />
      </Modal>

      <ConfirmModal
        open={deleteOpen}
        title="Delete restaurant?"
        message={`“${data.name}” and its photos, menu, reservations and events will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete restaurant"
        danger
        busy={deleting}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/restaurants" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:underline">
      <ArrowLeft className="h-4 w-4" /> Back to restaurants
    </Link>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</dt>
      <dd className="mt-0.5 break-words text-stone-800">{value}</dd>
    </div>
  );
}

function RejectForm({
  busy,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  onCancel: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(reason.trim());
      }}
    >
      <label className={labelCls} htmlFor="rejection-reason">
        Rejection reason (required, shown to the owner)
      </label>
      <textarea
        id="rejection-reason"
        required
        rows={4}
        className={inputCls}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="e.g. Photos are missing and the address is incomplete…"
      />
      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" loading={busy} disabled={!reason.trim()}>
          Reject restaurant
        </Button>
      </div>
    </form>
  );
}
