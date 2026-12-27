'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Loader2,
  Mail,
  Printer,
  Save,
  UtensilsCrossed,
} from 'lucide-react';
import { Button, ImageUpload, Input, Textarea, inputCls, labelCls } from '@/components/ui';
import {
  AUDIT_CHECKLIST,
  DAY_NAMES,
  DAY_ORDER,
  DIETARY_TAGS,
  EMPTY_ONBOARDING_DATA,
  FALLBACK_X_FACTORS,
  LANGUAGE_OPTIONS,
  MEAL_TIMES,
  OnboardingApiError,
  VEGETARIAN_PROVISIONS,
  createOnboardingDraft,
  getOnboardingCuisines,
  getOnboardingDraft,
  getOnboardingXFactors,
  normalizeOnboardingData,
  resendOnboardingLink,
  updateOnboardingDraft,
  uploadOnboardingImages,
  verifyOnboardingCode,
  type OnboardingCuisine,
  type OnboardingData,
  type OnboardingXFactor,
  type OpeningHourRow,
} from '@/lib/onboarding';

const ACCESS_STORAGE_KEY = 'hfs_onboarding_access';
const PRICE_RANGES = ['$', '$$', '$$$', '$$$$'];

type Phase = 'loading' | 'gate' | 'form' | 'invalid';
type Choice = { value: string; label: string };

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function BrandHeader({ subtitle }: { subtitle: string }) {
  return (
    <header className="border-b border-stone-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 text-white">
          <UtensilsCrossed className="h-5 w-5" />
        </div>
        <div>
          <p className="font-bold text-stone-900">Hidden Food Spots</p>
          <p className="text-xs text-stone-500">{subtitle}</p>
        </div>
      </div>
    </header>
  );
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6 print:break-inside-avoid print:shadow-none">
      <h2 className="text-base font-bold text-stone-900">{title}</h2>
      {description ? <p className="mt-1 text-sm text-stone-500">{description}</p> : null}
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function ChoiceGroup({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  options: Choice[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      {hint ? <p className="-mt-1 mb-2 text-xs text-stone-500">{hint}</p> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(selected ? '' : option.value)}
              className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${
                selected
                  ? 'border-teal-600 bg-teal-50 text-teal-900'
                  : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CheckGroup({
  label,
  hint,
  values,
  options,
  onToggle,
}: {
  label: string;
  hint?: string;
  values: string[];
  options: Choice[];
  onToggle: (value: string) => void;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      {hint ? <p className="-mt-1 mb-2 text-xs text-stone-500">{hint}</p> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const selected = values.includes(option.value);
          return (
            <label
              key={option.value}
              className={`flex cursor-pointer items-start gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                selected
                  ? 'border-teal-500 bg-teal-50 text-teal-900'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-teal-600"
                checked={selected}
                onChange={() => onToggle(option.value)}
              />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

const YES_NO_EVAL: Choice[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'under_evaluation', label: 'Under evaluation' },
];

const YES_NO_DISCUSS: Choice[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'under_discussion', label: 'Under discussion' },
];

export default function OnboardingPage() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [code, setCode] = useState('');
  const [gateBusy, setGateBusy] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [resumeToken, setResumeToken] = useState<string | null>(null);
  const [data, setData] = useState<OnboardingData>(EMPTY_ONBOARDING_DATA);
  const [email, setEmail] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [previewLink, setPreviewLink] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const [cuisines, setCuisines] = useState<OnboardingCuisine[]>([]);
  const [xFactors, setXFactors] = useState<OnboardingXFactor[]>(FALLBACK_X_FACTORS);

  useEffect(() => {
    let active = true;

    const loadOptions = async () => {
      try {
        const [cuisineRows, xFactorRows] = await Promise.all([
          getOnboardingCuisines(),
          getOnboardingXFactors(),
        ]);
        if (!active) return;
        setCuisines(cuisineRows);
        if (xFactorRows.length) setXFactors(xFactorRows);
      } catch {
        // The form still works with the fallback X-Factor list.
      }
    };

    const params = new URLSearchParams(window.location.search);
    const token = params.get('token')?.trim() || '';

    void loadOptions();

    if (token) {
      setResumeToken(token);
      getOnboardingDraft(token)
        .then((draft) => {
          if (!active) return;
          setEmail(draft.email || '');
          setData(normalizeOnboardingData(draft.data));
          setPhase('form');
        })
        .catch((error) => {
          if (!active) return;
          setLinkError(errorText(error, 'This link is not valid.'));
          setPhase('invalid');
        });
    } else {
      const stored =
        typeof window !== 'undefined' ? window.sessionStorage.getItem(ACCESS_STORAGE_KEY) : null;
      if (stored) {
        setAccessToken(stored);
        setPhase('form');
      } else {
        setPhase('gate');
      }
    }

    return () => {
      active = false;
    };
  }, []);

  async function onGateSubmit(event: FormEvent) {
    event.preventDefault();
    setGateError(null);
    if (!code.trim()) {
      setGateError('Enter the access code.');
      return;
    }
    setGateBusy(true);
    try {
      const result = await verifyOnboardingCode(code.trim());
      setAccessToken(result.accessToken);
      window.sessionStorage.setItem(ACCESS_STORAGE_KEY, result.accessToken);
      setCode('');
      setPhase('form');
    } catch (error) {
      setGateError(errorText(error, 'Could not check the access code.'));
    } finally {
      setGateBusy(false);
    }
  }

  function startOver() {
    window.sessionStorage.removeItem(ACCESS_STORAGE_KEY);
    window.history.replaceState(null, '', '/onboarding');
    setAccessToken(null);
    setResumeToken(null);
    setEmail('');
    setData(EMPTY_ONBOARDING_DATA);
    setSaveError(null);
    setSaveMessage(null);
    setPreviewLink(null);
    setResendMessage(null);
    setLinkError(null);
    setGateError(null);
    setPhase('gate');
  }

  function setField<K extends keyof OnboardingData>(key: K, value: OnboardingData[K]) {
    setData((previous) => ({ ...previous, [key]: value }));
  }

  function toggleArrayField(
    key: 'mealTimes' | 'floorLanguages' | 'frontLanguages' | 'vegetarianProvisions' | 'dietaryTags' | 'auditChecklist' | 'xFactors',
    value: string,
  ) {
    setData((previous) => {
      const list = previous[key];
      const next = list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
      return { ...previous, [key]: next };
    });
  }

  function toggleCuisine(cuisine: OnboardingCuisine) {
    setData((previous) => {
      const selected = previous.cuisineIds.includes(cuisine.id);
      const ids = selected
        ? previous.cuisineIds.filter((id) => id !== cuisine.id)
        : [...previous.cuisineIds, cuisine.id];
      const names = cuisines.filter((item) => ids.includes(item.id)).map((item) => item.name);
      return { ...previous, cuisineIds: ids, cuisineNames: names };
    });
  }

  function updateHour(dayOfWeek: number, patch: Partial<OpeningHourRow>) {
    setData((previous) => ({
      ...previous,
      openingHours: previous.openingHours.map((row) =>
        row.dayOfWeek === dayOfWeek ? { ...row, ...patch } : row,
      ),
    }));
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    setSaveError(null);
    setSaveMessage(null);
    setPreviewLink(null);
    setResendMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setSaveError('Enter your email address to save the form and get a private link.');
      return;
    }

    setSaving(true);
    try {
      const payloadData = normalizeOnboardingData(data);
      if (resumeToken) {
        const saved = await updateOnboardingDraft(resumeToken, {
          email: trimmedEmail,
          data: payloadData,
        });
        setEmail(saved.email);
        setSaveMessage('Changes saved. You can close this page and return with your private link.');
      } else {
        if (!accessToken) {
          setPhase('gate');
          setGateError('Enter the access code again.');
          return;
        }
        const saved = await createOnboardingDraft({
          accessToken,
          email: trimmedEmail,
          data: payloadData,
        });
        setResumeToken(saved.resumeToken);
        window.history.replaceState(
          null,
          '',
          `/onboarding?token=${encodeURIComponent(saved.resumeToken)}`,
        );
        setEmail(saved.email);
        setSaveMessage(
          saved.emailSent
            ? `Saved. We sent a private link to ${saved.email}. Open that email to return and edit this form later.`
            : 'Saved. We could not send the email right now.',
        );
        if (saved.previewUrl && !saved.emailSent) setPreviewLink(saved.previewUrl);
      }
    } catch (error) {
      if (error instanceof OnboardingApiError && error.status === 401 && !resumeToken) {
        window.sessionStorage.removeItem(ACCESS_STORAGE_KEY);
        setAccessToken(null);
        setGateError('Your access session expired. Enter the access code again.');
        setPhase('gate');
        return;
      }
      setSaveError(errorText(error, 'Could not save the form. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  async function onResend() {
    if (!resumeToken) return;
    setResending(true);
    setResendMessage(null);
    try {
      const result = await resendOnboardingLink(resumeToken);
      setResendMessage(
        result.emailSent
          ? `A new private link was sent to ${email}.`
          : 'We could not send the email right now.',
      );
      if (result.previewUrl) setPreviewLink(result.previewUrl);
    } catch (error) {
      setResendMessage(errorText(error, 'Could not send the email.'));
    } finally {
      setResending(false);
    }
  }

  if (phase === 'loading') {
    return (
      <div className="min-h-screen bg-stone-100">
        <BrandHeader subtitle="Restaurant onboarding" />
        <div className="flex items-center justify-center px-4 py-24 text-stone-600">
          <Loader2 className="mr-3 h-5 w-5 animate-spin text-teal-700" />
          <span className="text-sm font-medium">Opening your onboarding form…</span>
        </div>
      </div>
    );
  }

  if (phase === 'invalid') {
    return (
      <div className="min-h-screen bg-stone-100">
        <BrandHeader subtitle="Restaurant onboarding" />
        <div className="mx-auto max-w-md px-4 py-16">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-sm sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-stone-900">This link is not valid</h1>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              {linkError || 'This onboarding link is invalid or the saved form no longer exists.'}
            </p>
            <Button className="mt-6 w-full" onClick={startOver}>
              Enter access code
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'gate') {
    return (
      <div className="min-h-screen bg-stone-100">
        <BrandHeader subtitle="Restaurant onboarding" />
        <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-stone-900">Enter access code</h1>
            <p className="mt-1 text-sm leading-relaxed text-stone-600">
              This onboarding form is protected. Enter the shared access code from the Hidden Food
              Spots team to continue.
            </p>

            {gateError ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{gateError}</span>
              </div>
            ) : null}

            <form onSubmit={(event) => void onGateSubmit(event)} className="mt-5 space-y-4">
              <Input
                label="Access code"
                name="accessCode"
                type="password"
                autoComplete="off"
                required
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="Shared access code"
              />
              <Button type="submit" loading={gateBusy} className="w-full">
                Open onboarding form
              </Button>
            </form>

            <p className="mt-4 text-xs leading-relaxed text-stone-500">
              Already saved a form? Open the private link we emailed to you. It does not need the
              access code.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 pb-16">
      <BrandHeader subtitle="Restaurant onboarding" />

      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              Restaurant onboarding form
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-stone-600">
              Complete the sections below. You can save at any time and return later with the
              private link sent to your email. All dining bills are settled on site directly with
              the venue.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => window.print()}
            className="print:hidden"
          >
            <Printer className="h-4 w-4" />
            Print
          </Button>
        </div>

        <form onSubmit={(event) => void onSave(event)} className="space-y-5">
          {/* Visit details */}
          <SectionCard title="Visit details" description="Filled in with the Hidden Food Spots team.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Hidden Food Spots contact person"
                name="assignedRep"
                value={data.assignedRep}
                onChange={(event) => setField('assignedRep', event.target.value)}
              />
              <Input
                label="Date of visit / intake"
                name="visitDate"
                type="date"
                value={data.visitDate}
                onChange={(event) => setField('visitDate', event.target.value)}
              />
            </div>
          </SectionCard>

          {/* Restaurant address */}
          <SectionCard
            title="Restaurant visiting address"
            description="This is the address we display on your public profile."
          >
            <Input
              label="Restaurant name"
              name="restaurantName"
              value={data.restaurantName}
              onChange={(event) => setField('restaurantName', event.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Address"
                name="addressLine"
                value={data.addressLine}
                onChange={(event) => setField('addressLine', event.target.value)}
              />
              <Input
                label="Postal code"
                name="postalCode"
                value={data.postalCode}
                onChange={(event) => setField('postalCode', event.target.value)}
              />
              <Input
                label="City"
                name="city"
                value={data.city}
                onChange={(event) => setField('city', event.target.value)}
              />
              <Input
                label="Neighbourhood / area"
                name="neighborhood"
                hint="e.g. Hải Châu / My Khe"
                value={data.neighborhood}
                onChange={(event) => setField('neighborhood', event.target.value)}
              />
              <Input
                label="Country"
                name="country"
                value={data.country}
                onChange={(event) => setField('country', event.target.value)}
              />
              <Input
                label="Google Maps link or coordinates"
                name="googleMapsUrl"
                value={data.googleMapsUrl}
                onChange={(event) => setField('googleMapsUrl', event.target.value)}
                placeholder="https://maps.google.com/..."
              />
            </div>
          </SectionCard>

          {/* Company & invoicing */}
          <SectionCard
            title="Company & invoicing details"
            description="Used for partner agreements and invoicing."
          >
            <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                className="h-4 w-4 accent-teal-600"
                checked={data.invoicingSameAsRestaurant}
                onChange={(event) => setField('invoicingSameAsRestaurant', event.target.checked)}
              />
              Company and invoicing details are the same as the restaurant address above
            </label>
            {!data.invoicingSameAsRestaurant ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Legal company name"
                  name="legalCompanyName"
                  value={data.legalCompanyName}
                  onChange={(event) => setField('legalCompanyName', event.target.value)}
                />
                <Input
                  label="Invoicing street address"
                  name="invoicingStreetAddress"
                  value={data.invoicingStreetAddress}
                  onChange={(event) => setField('invoicingStreetAddress', event.target.value)}
                />
                <Input
                  label="Invoicing postal code"
                  name="invoicingPostalCode"
                  value={data.invoicingPostalCode}
                  onChange={(event) => setField('invoicingPostalCode', event.target.value)}
                />
                <Input
                  label="Invoicing city"
                  name="invoicingCity"
                  value={data.invoicingCity}
                  onChange={(event) => setField('invoicingCity', event.target.value)}
                />
                <Input
                  label="Invoicing country"
                  name="invoicingCountry"
                  value={data.invoicingCountry}
                  onChange={(event) => setField('invoicingCountry', event.target.value)}
                />
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Chamber of Commerce / Business Registration No. (KvK / Enterprise ID)"
                name="businessRegistrationNo"
                value={data.businessRegistrationNo}
                onChange={(event) => setField('businessRegistrationNo', event.target.value)}
              />
              <Input
                label="VAT / Tax ID number (BTW / MST)"
                name="vatTaxId"
                value={data.vatTaxId}
                onChange={(event) => setField('vatTaxId', event.target.value)}
              />
            </div>
            <Input
              label="Additional registration / license numbers (if applicable)"
              name="additionalLicenseNumbers"
              value={data.additionalLicenseNumbers}
              onChange={(event) => setField('additionalLicenseNumbers', event.target.value)}
            />
          </SectionCard>

          {/* 1. Basic information */}
          <SectionCard
            title="1. Basic information, meal times & discoverability"
            description="Core details displayed on your public Hidden Food Spots restaurant profile."
          >
            <Textarea
              label="Description"
              name="description"
              rows={4}
              value={data.description}
              onChange={(event) => setField('description', event.target.value)}
              placeholder="What makes this place a hidden food spot?"
            />
            <Input
              label="Country of origin (cuisine culture)"
              name="countryOfOrigin"
              value={data.countryOfOrigin}
              onChange={(event) => setField('countryOfOrigin', event.target.value)}
              placeholder="e.g. Vietnam, Japan, Italy"
            />

            <div>
              <span className={labelCls}>Cuisine / type of food</span>
              {cuisines.length === 0 ? (
                <p className="text-xs text-stone-500">Cuisine list is loading or unavailable.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {cuisines.map((cuisine) => {
                    const selected = data.cuisineIds.includes(cuisine.id);
                    return (
                      <button
                        key={cuisine.id}
                        type="button"
                        onClick={() => toggleCuisine(cuisine)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                          selected
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        {cuisine.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <Input
              label="Other cuisine / type of food"
              name="cuisineOther"
              value={data.cuisineOther}
              onChange={(event) => setField('cuisineOther', event.target.value)}
            />

            <CheckGroup
              label="Meal times / dayparts offered"
              values={data.mealTimes}
              options={MEAL_TIMES}
              onToggle={(value) => toggleArrayField('mealTimes', value)}
            />
            <Input
              label="Meal time notes"
              name="mealTimeNotes"
              hint="e.g. weekends only, lunch upon reservation"
              value={data.mealTimeNotes}
              onChange={(event) => setField('mealTimeNotes', event.target.value)}
            />

            <div>
              <span className={labelCls}>Price range</span>
              <div className="flex flex-wrap gap-2">
                {PRICE_RANGES.map((range) => {
                  const selected = data.priceRange === range;
                  return (
                    <button
                      key={range}
                      type="button"
                      onClick={() => setField('priceRange', selected ? '' : range)}
                      className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                        selected
                          ? 'border-teal-600 bg-teal-50 text-teal-800'
                          : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      {range}
                    </button>
                  );
                })}
              </div>
            </div>
            <Input
              label="Average spending per guest (VND)"
              name="averageSpendVnd"
              value={data.averageSpendVnd}
              onChange={(event) => setField('averageSpendVnd', event.target.value)}
              placeholder="e.g. 250,000 VND"
            />

            <Input
              label="Entrance navigation tip"
              name="entranceNavigationTip"
              hint="e.g. alley entrance, back staircase, floor level"
              value={data.entranceNavigationTip}
              onChange={(event) => setField('entranceNavigationTip', event.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Nearby landmark"
                name="nearbyLandmark"
                value={data.nearbyLandmark}
                onChange={(event) => setField('nearbyLandmark', event.target.value)}
              />
              <Input
                label="Transit distance & travel time"
                name="transitDistance"
                hint="e.g. 5 min from landmark"
                value={data.transitDistance}
                onChange={(event) => setField('transitDistance', event.target.value)}
              />
              <Input
                label="Recommended transport & cost estimate from landmark"
                name="recommendedTransport"
                hint="e.g. Grab car ~30k VND, motorbike, walk"
                value={data.recommendedTransport}
                onChange={(event) => setField('recommendedTransport', event.target.value)}
              />
              <Input
                label="Official website"
                name="website"
                type="url"
                value={data.website}
                onChange={(event) => setField('website', event.target.value)}
              />
            </div>
            <ImageUpload
              label="Cover image"
              value={data.coverImageUrl}
              onChange={(url) => setField('coverImageUrl', url)}
              upload={async (file) => {
                const urls = await uploadOnboardingImages([file], { accessToken, resumeToken });
                if (!urls.length) throw new Error('Upload failed. Try again.');
                return urls[0];
              }}
              previewClassName="h-32 w-full sm:w-64"
              hint="PNG, JPG or WebP."
            />
          </SectionCard>

          {/* 2. Contact & reservations */}
          <SectionCard
            title="2. Contact, reservations & direct communication"
            description="Operational lines for booking routing and real-time coordination."
          >
            <h3 className="text-sm font-bold text-stone-900">A. Guest reservations</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Primary reservation contact (name & role)"
                name="reservationContactName"
                value={data.reservationContactName}
                onChange={(event) => setField('reservationContactName', event.target.value)}
              />
              <Input
                label="WhatsApp number"
                name="whatsappNumber"
                type="tel"
                hint="International format, e.g. +84901234567"
                value={data.whatsappNumber}
                onChange={(event) => setField('whatsappNumber', event.target.value)}
              />
              <Input
                label="Zalo number / ID"
                name="zaloNumber"
                value={data.zaloNumber}
                onChange={(event) => setField('zaloNumber', event.target.value)}
              />
              <Input
                label="Direct email address"
                name="contactEmail"
                type="email"
                value={data.contactEmail}
                onChange={(event) => setField('contactEmail', event.target.value)}
              />
              <Input
                label="Phone"
                name="phone"
                type="tel"
                value={data.phone}
                onChange={(event) => setField('phone', event.target.value)}
              />
            </div>
            <ChoiceGroup
              label="Preferred guest booking channel"
              value={data.preferredBookingChannel}
              options={[
                { value: 'whatsapp', label: 'WhatsApp' },
                { value: 'zalo', label: 'Zalo' },
                { value: 'email', label: 'Email' },
                { value: 'phone', label: 'Phone' },
                { value: 'other', label: 'Other' },
              ]}
              onChange={(value) => setField('preferredBookingChannel', value)}
            />
            {data.preferredBookingChannel === 'other' ? (
              <Input
                label="Other booking channel"
                name="preferredBookingChannelOther"
                value={data.preferredBookingChannelOther}
                onChange={(event) => setField('preferredBookingChannelOther', event.target.value)}
              />
            ) : null}

            <h3 className="pt-2 text-sm font-bold text-stone-900">
              B. Urgent venue coordination & languages
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Urgent floor contact (name & role)"
                name="urgentFloorContact"
                value={data.urgentFloorContact}
                onChange={(event) => setField('urgentFloorContact', event.target.value)}
              />
              <Input
                label="Direct coordination phone"
                name="urgentFloorPhone"
                type="tel"
                value={data.urgentFloorPhone}
                onChange={(event) => setField('urgentFloorPhone', event.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-3">
                <CheckGroup
                  label="Languages spoken (floor contact)"
                  values={data.floorLanguages}
                  options={LANGUAGE_OPTIONS}
                  onToggle={(value) => toggleArrayField('floorLanguages', value)}
                />
                <Input
                  label="Floor contact — other languages"
                  name="floorLanguagesOther"
                  value={data.floorLanguagesOther}
                  onChange={(event) => setField('floorLanguagesOther', event.target.value)}
                />
              </div>
              <div className="space-y-3">
                <CheckGroup
                  label="Languages spoken (front-of-house team)"
                  values={data.frontLanguages}
                  options={LANGUAGE_OPTIONS}
                  onToggle={(value) => toggleArrayField('frontLanguages', value)}
                />
                <Input
                  label="Front-of-house — other languages"
                  name="frontLanguagesOther"
                  value={data.frontLanguagesOther}
                  onChange={(event) => setField('frontLanguagesOther', event.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ChoiceGroup
                label="Optimal channel for urgent updates"
                value={data.urgentUpdateChannel}
                options={[
                  { value: 'phone', label: 'Phone' },
                  { value: 'whatsapp', label: 'WhatsApp' },
                  { value: 'zalo', label: 'Zalo' },
                ]}
                onChange={(value) => setField('urgentUpdateChannel', value)}
              />
              <Input
                label="Language for urgent updates"
                name="urgentUpdateLanguage"
                value={data.urgentUpdateLanguage}
                onChange={(event) => setField('urgentUpdateLanguage', event.target.value)}
              />
            </div>
          </SectionCard>

          {/* 3. Experience & social */}
          <SectionCard
            title="3. Experience, wow-factor & social media"
            description="Defining characteristics and visual presentation of your space."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Instagram handle"
                name="socialInstagramUrl"
                value={data.socialInstagramUrl}
                onChange={(event) => setField('socialInstagramUrl', event.target.value)}
                placeholder="@handle or URL"
              />
              <Input
                label="TikTok profile"
                name="socialTikTokUrl"
                value={data.socialTikTokUrl}
                onChange={(event) => setField('socialTikTokUrl', event.target.value)}
                placeholder="@handle or URL"
              />
              <Input
                label="Facebook page"
                name="socialFacebookUrl"
                value={data.socialFacebookUrl}
                onChange={(event) => setField('socialFacebookUrl', event.target.value)}
                placeholder="Page name or URL"
              />
              <Input
                label="YouTube / featured media link"
                name="youtubeMediaUrl"
                value={data.youtubeMediaUrl}
                onChange={(event) => setField('youtubeMediaUrl', event.target.value)}
              />
            </div>
            <Textarea
              label="Viral video URLs (one per line)"
              name="viralVideoUrls"
              rows={2}
              value={data.viralVideoUrls}
              onChange={(event) => setField('viralVideoUrls', event.target.value)}
            />
            <Textarea
              label="Influencer review URLs (one per line)"
              name="influencerReviewUrls"
              rows={2}
              value={data.influencerReviewUrls}
              onChange={(event) => setField('influencerReviewUrls', event.target.value)}
            />

            <CheckGroup
              label="Venue highlights & story (select all that apply)"
              hint="Choose the features that describe your hidden spot."
              values={data.xFactors}
              options={xFactors.map((item) => ({ value: item.code, label: item.label }))}
              onToggle={(value) => toggleArrayField('xFactors', value)}
            />
            <Input
              label="Other distinct feature"
              name="xFactorsOther"
              value={data.xFactorsOther}
              onChange={(event) => setField('xFactorsOther', event.target.value)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Optimal photo location / table number"
                name="bestPhotoSpot"
                value={data.bestPhotoSpot}
                onChange={(event) => setField('bestPhotoSpot', event.target.value)}
              />
              <Input
                label="Hero dish or signature beverage"
                name="signatureDishName"
                value={data.signatureDishName}
                onChange={(event) => setField('signatureDishName', event.target.value)}
              />
            </div>
            <ChoiceGroup
              label="Creator / influencer collaborations"
              value={data.creatorCollaboration}
              options={[
                { value: 'approved', label: 'Approved' },
                { value: 'declined', label: 'Declined' },
                { value: 'case_by_case', label: 'Case-by-case' },
              ]}
              onChange={(value) => {
                setData((previous) => ({
                  ...previous,
                  creatorCollaboration: value,
                  creatorTableAvailable: value === 'approved',
                }));
              }}
            />
            {data.creatorCollaboration === 'case_by_case' ? (
              <Textarea
                label="Creator collaboration terms"
                name="creatorTableConditions"
                rows={2}
                value={data.creatorTableConditions}
                onChange={(event) => setField('creatorTableConditions', event.target.value)}
              />
            ) : null}
          </SectionCard>

          {/* 4. Guest offer */}
          <SectionCard
            title="4. Guest offer: welcome drink, signature menu & full menu"
            description="All dining bills are settled on-site directly with the venue."
          >
            <h3 className="text-sm font-bold text-stone-900">A. Complimentary welcome drink</h3>
            <ChoiceGroup
              label="Participate in Welcome Drink for Hidden Food Spots guests"
              value={data.welcomeDrinkStatus}
              options={YES_NO_EVAL}
              onChange={(value) => setField('welcomeDrinkStatus', value)}
            />
            <Input
              label="Drink selection / offering"
              name="welcomeDrinkOffering"
              value={data.welcomeDrinkOffering}
              onChange={(event) => setField('welcomeDrinkOffering', event.target.value)}
            />
            <ChoiceGroup
              label="Eligibility rule"
              value={data.welcomeDrinkEligibility}
              options={[
                { value: 'all_reservations', label: 'All platform reservations' },
                { value: 'signature_menu', label: 'Signature Menu guests only' },
                { value: 'custom', label: 'Custom' },
              ]}
              onChange={(value) => setField('welcomeDrinkEligibility', value)}
            />
            {data.welcomeDrinkEligibility === 'custom' ? (
              <Input
                label="Custom eligibility rule"
                name="welcomeDrinkEligibilityCustom"
                value={data.welcomeDrinkEligibilityCustom}
                onChange={(event) => setField('welcomeDrinkEligibilityCustom', event.target.value)}
              />
            ) : null}
            <Input
              label="Serving conditions"
              name="welcomeDrinkConditions"
              hint="e.g. 1 per guest, non-alcoholic substitute available"
              value={data.welcomeDrinkConditions}
              onChange={(event) => setField('welcomeDrinkConditions', event.target.value)}
            />

            <h3 className="pt-2 text-sm font-bold text-stone-900">
              B. Signature / tasting menu collaboration
            </h3>
            <ChoiceGroup
              label="Participate with a dedicated tasting / signature menu"
              value={data.signatureMenuStatus}
              options={YES_NO_EVAL}
              onChange={(value) => setField('signatureMenuStatus', value)}
            />
            <ChoiceGroup
              label="Booking model"
              value={data.bookingModel}
              options={[
                { value: 'signature_exclusive', label: 'Signature / tasting menu exclusive' },
                { value: 'a_la_carte', label: 'À la carte only' },
                { value: 'combined', label: 'Combined offerings' },
              ]}
              onChange={(value) => setField('bookingModel', value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Number of curated menus offered"
                name="curatedMenusCount"
                hint="e.g. 1–3 tiers"
                value={data.curatedMenusCount}
                onChange={(event) => setField('curatedMenusCount', event.target.value)}
              />
            </div>
            <CheckGroup
              label="Vegetarian / vegan provisions"
              values={data.vegetarianProvisions}
              options={VEGETARIAN_PROVISIONS}
              onToggle={(value) => toggleArrayField('vegetarianProvisions', value)}
            />
            <Textarea
              label="Menu architecture & concept (course structure, estimated price per cover in VND)"
              name="menuArchitecture"
              rows={3}
              value={data.menuArchitecture}
              onChange={(event) => setField('menuArchitecture', event.target.value)}
            />
            <ChoiceGroup
              label="Platform commission agreement (–15% on Signature Menus)"
              value={data.commissionAgreement}
              options={[
                { value: 'approved', label: 'Approved as standard' },
                { value: 'discussion', label: 'Requires discussion' },
                { value: 'declined', label: 'Declined' },
              ]}
              onChange={(value) => setField('commissionAgreement', value)}
            />
            {data.commissionAgreement === 'discussion' || data.commissionAgreement === 'declined' ? (
              <Input
                label="Commission notes"
                name="commissionNotes"
                value={data.commissionNotes}
                onChange={(event) => setField('commissionNotes', event.target.value)}
              />
            ) : null}
            <Input
              label="Prep lead time / seating cutoff (if required)"
              name="prepLeadTime"
              value={data.prepLeadTime}
              onChange={(event) => setField('prepLeadTime', event.target.value)}
            />

            <h3 className="pt-2 text-sm font-bold text-stone-900">
              C. Menu digitization & language standards
            </h3>
            <ChoiceGroup
              label="Public profile menu structure"
              value={data.publicMenuStructure}
              options={[
                { value: 'signature_then_full', label: 'Lead with Signature Menu + expand to Full Menu' },
                { value: 'signature_only', label: 'Signature Menu only' },
                { value: 'under_discussion', label: 'Under discussion' },
              ]}
              onChange={(value) => setField('publicMenuStructure', value)}
            />
            <ChoiceGroup
              label="English menu status (mandatory for profile publication)"
              value={data.englishMenuStatus}
              options={[
                { value: 'ready', label: 'English menu ready' },
                { value: 'translation_required', label: 'Translation required' },
              ]}
              onChange={(value) => setField('englishMenuStatus', value)}
            />
            <ChoiceGroup
              label="Translation & content management workflow"
              value={data.translationWorkflow}
              options={[
                { value: 'venue_portal', label: 'Venue manages translation via online portal' },
                { value: 'platform_team', label: 'Outsource localization to platform team (at-cost)' },
              ]}
              onChange={(value) => setField('translationWorkflow', value)}
            />
            {data.translationWorkflow === 'platform_team' ? (
              <Input
                label="Localization terms"
                name="translationTerms"
                value={data.translationTerms}
                onChange={(event) => setField('translationTerms', event.target.value)}
              />
            ) : null}
            <CheckGroup
              label="Dietary tagging available"
              values={data.dietaryTags}
              options={DIETARY_TAGS}
              onToggle={(value) => toggleArrayField('dietaryTags', value)}
            />
            <Input
              label="Dietary details"
              name="dietaryDetails"
              value={data.dietaryDetails}
              onChange={(event) => setField('dietaryDetails', event.target.value)}
            />
          </SectionCard>

          {/* 5. Photography */}
          <SectionCard
            title="5. Photography & asset usage rights"
            description="Media production, rights allocation and visual standards."
          >
            <ChoiceGroup
              label="Imagery sourcing plan"
              value={data.imagerySourcingPlan}
              options={[
                { value: 'venue_assets', label: 'High-res assets provided by venue' },
                { value: 'platform_shoot', label: 'Professional shoot scheduled by platform' },
                { value: 'joint_library', label: 'Joint visual library' },
                { value: 'under_discussion', label: 'Under discussion' },
              ]}
              onChange={(value) => setField('imagerySourcingPlan', value)}
            />
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm leading-relaxed text-stone-700">
              <p className="font-semibold text-stone-900">Asset license agreement</p>
              <p className="mt-1">
                Produced media remains accessible for restaurant brand channels, with
                co-exclusive publishing rights granted to Hidden Food Spots for its digital
                catalog and promotional material.
              </p>
            </div>
            <ChoiceGroup
              label="Terms confirmed"
              value={data.assetLicenseConfirmed}
              options={YES_NO_DISCUSS}
              onChange={(value) => setField('assetLicenseConfirmed', value)}
            />
            <Textarea
              label="Preferred photography window & production notes"
              name="photographyNotes"
              rows={2}
              value={data.photographyNotes}
              onChange={(event) => setField('photographyNotes', event.target.value)}
            />
          </SectionCard>

          {/* 6. Founding partner */}
          <SectionCard
            title="6. Founding partner terms, visibility & collateral"
            description="Inaugural city cohort positioning and marketing distribution."
          >
            <ChoiceGroup
              label="Founding partner alignment"
              value={data.foundingPartnerTier}
              options={[
                { value: 'founding', label: 'Yes, confirm founding tier' },
                { value: 'standard', label: 'Standard listing' },
                { value: 'under_discussion', label: 'Under discussion' },
              ]}
              onChange={(value) => setField('foundingPartnerTier', value)}
            />
            {data.foundingPartnerTier === 'under_discussion' ? (
              <Input
                label="Agreed provisions"
                name="foundingPartnerProvisions"
                value={data.foundingPartnerProvisions}
                onChange={(event) => setField('foundingPartnerProvisions', event.target.value)}
              />
            ) : null}
            <ChoiceGroup
              label="Marketing reproduction consent"
              hint="Hidden Food Spots holds permission to index, feature and promote the venue profile, trademarks and photography across channels."
              value={data.marketingConsent}
              options={[
                { value: 'standard', label: 'Confirmed standard' },
                { value: 'with_limits', label: 'Confirmed with limits' },
                { value: 'under_discussion', label: 'Under discussion' },
                { value: 'withheld', label: 'Withheld' },
              ]}
              onChange={(value) => setField('marketingConsent', value)}
            />
            <ChoiceGroup
              label="Physical window decal / placement"
              hint="Display the venue identifier decal at the main reception or entrance."
              value={data.decalStatus}
              options={[
                { value: 'approved', label: 'Approved' },
                { value: 'declined', label: 'Declined' },
                { value: 'under_evaluation', label: 'Under evaluation' },
              ]}
              onChange={(value) => setField('decalStatus', value)}
            />
            {data.decalStatus === 'approved' || data.decalStatus === 'under_evaluation' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Decal display location"
                  name="decalLocation"
                  value={data.decalLocation}
                  onChange={(event) => setField('decalLocation', event.target.value)}
                />
                <ChoiceGroup
                  label="Decal variant"
                  value={data.decalVariant}
                  options={[
                    { value: 'qr', label: 'With platform QR' },
                    { value: 'standard', label: 'Standard branding only' },
                  ]}
                  onChange={(value) => setField('decalVariant', value)}
                />
              </div>
            ) : null}
          </SectionCard>

          {/* 7. Research */}
          <SectionCard
            title="7. Platform development research"
            description="Non-binding market feasibility input for upcoming product releases."
          >
            <ChoiceGroup
              label="Dedicated chef / culinary team spotlight feature"
              hint="After a successful launch of your Signature Menu, would you be interested in a dedicated profile page highlighting your Executive Chef and culinary brigade?"
              value={data.chefSpotlightInterest}
              options={[
                { value: 'highly_interested', label: 'Highly interested' },
                { value: 'not_interested', label: 'Not interested' },
                { value: 'later', label: 'Review at a later stage' },
              ]}
              onChange={(value) => setField('chefSpotlightInterest', value)}
            />
          </SectionCard>

          {/* Opening hours */}
          <SectionCard
            title="Opening hours"
            description="Used for your public profile and reservation slots."
          >
            <div className="space-y-2">
              {DAY_ORDER.map((dayOfWeek) => {
                const row =
                  data.openingHours.find((item) => item.dayOfWeek === dayOfWeek) ||
                  data.openingHours[0];
                return (
                  <div
                    key={dayOfWeek}
                    className="grid items-center gap-3 rounded-xl border border-stone-200 px-3 py-2 sm:grid-cols-[140px_1fr_1fr_90px]"
                  >
                    <span className="text-sm font-medium text-stone-800">
                      {DAY_NAMES[dayOfWeek]}
                    </span>
                    <input
                      type="time"
                      aria-label={`${DAY_NAMES[dayOfWeek]} opening time`}
                      className={inputCls}
                      disabled={row.isClosed}
                      value={row.openTime}
                      onChange={(event) => updateHour(dayOfWeek, { openTime: event.target.value })}
                    />
                    <input
                      type="time"
                      aria-label={`${DAY_NAMES[dayOfWeek]} closing time`}
                      className={inputCls}
                      disabled={row.isClosed}
                      value={row.closeTime}
                      onChange={(event) => updateHour(dayOfWeek, { closeTime: event.target.value })}
                    />
                    <label className="flex items-center gap-2 text-xs text-stone-600">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-teal-600"
                        checked={row.isClosed}
                        onChange={(event) =>
                          updateHour(dayOfWeek, { isClosed: event.target.checked })
                        }
                      />
                      Closed
                    </label>
                  </div>
                );
              })}
            </div>
          </SectionCard>

          {/* 8. Audit */}
          <SectionCard
            title="8. Onboarding audit & portal finalization"
            description="Operational checklist to verify before setting public status in the merchant portal."
          >
            <CheckGroup
              label="Checklist"
              values={data.auditChecklist}
              options={AUDIT_CHECKLIST}
              onToggle={(value) => toggleArrayField('auditChecklist', value)}
            />
            <Textarea
              label="Front-of-House recognition plan (procedure for greeting and identifying arriving Hidden Food Spots guests)"
              name="frontOfHouseRecognition"
              rows={3}
              value={data.frontOfHouseRecognition}
              onChange={(event) => setField('frontOfHouseRecognition', event.target.value)}
            />
          </SectionCard>

          {/* Founding partner acknowledgment */}
          <SectionCard title="Founding partner notes & acknowledgment">
            <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm leading-relaxed text-stone-700">
              <p>
                As a Founding Partner, I acknowledge that I am joining Hidden Food Spots during its
                startup and active development phase:
              </p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong className="text-stone-900">Platform in development:</strong> Hidden Food
                  Spots is being built and rolled out in phases. Not all features or tools discussed
                  during onboarding (such as the full self-service merchant portal, automated
                  payment flows, or upcoming booking modules) are active yet.
                </li>
                <li>
                  <strong className="text-stone-900">Launch timeline & no guarantees:</strong>{' '}
                  Building a curated city selection takes time (typically 2–3 months before full
                  public launch). Bookings, guest numbers and revenue are not guaranteed.
                </li>
                <li>
                  <strong className="text-stone-900">365-day fee exemption:</strong> There are no
                  fees for incoming bookings, and for 365 days from today the restaurant is exempt
                  from any platform fees or commissions to Hidden Food Spots (with the sole
                  optional exception of at-cost menu translation and/or professional photography,
                  if agreed separately). Before any paid terms begin after 365 days, both parties
                  will review and agree on continuation.
                </li>
                <li>
                  <strong className="text-stone-900">Venue control & flexibility:</strong> The
                  restaurant retains full control over its seating availability, menu pricing and
                  participation, and may pause or end its listing at any time with reasonable
                  notice.
                </li>
                <li>
                  <strong className="text-stone-900">On-site liability & food safety:</strong>{' '}
                  Hidden Food Spots acts solely as a discovery and referral platform. The
                  restaurant remains fully responsible for food quality, allergen information,
                  hygiene, local permits/licensing and on-site hospitality.
                </li>
                <li>
                  <strong className="text-stone-900">No liability for guests / no-shows:</strong>{' '}
                  Because guests pay directly on-site (with no upfront payment collected through
                  the platform), Hidden Food Spots is not financially liable if a guest arrives
                  late, cancels, or fails to show up.
                </li>
                <li>
                  <strong className="text-stone-900">
                    Accuracy of submitted information & pricing:
                  </strong>{' '}
                  The restaurant guarantees that all submitted menus, prices, opening hours and
                  photos are accurate and free of third-party copyright claims.
                </li>
                <li>
                  <strong className="text-stone-900">Quality control & brand integrity:</strong> If
                  hospitality standards, food quality, or agreed terms (such as the welcome drink
                  or Signature Menu) are repeatedly not met or lead to poor guest experiences,
                  Hidden Food Spots reserves the right to temporarily pause or remove the
                  restaurant&apos;s profile.
                </li>
              </ul>
            </div>
            <label className="flex cursor-pointer items-start gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-teal-600"
                checked={data.partnerAcknowledgement}
                onChange={(event) => setField('partnerAcknowledgement', event.target.checked)}
              />
              I have read and acknowledge the Founding Partner notes above.
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Initials"
                name="partnerInitials"
                value={data.partnerInitials}
                onChange={(event) => setField('partnerInitials', event.target.value)}
              />
              <Input
                label="Date"
                name="partnerAcknowledgedDate"
                type="date"
                value={data.partnerAcknowledgedDate}
                onChange={(event) => setField('partnerAcknowledgedDate', event.target.value)}
              />
            </div>
          </SectionCard>

          <section className="rounded-2xl border border-teal-200 bg-white p-5 shadow-sm sm:p-6 print:break-inside-avoid">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-stone-900">Save your form</h2>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">
                  Enter your email address. When you save, we send you a private link. Use that
                  link to reopen this form and continue later.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <Input
                label="Your email address"
                name="saveEmail"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />

              {saveError ? (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{saveError}</span>
                </div>
              ) : null}

              {saveMessage ? (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p>{saveMessage}</p>
                    {previewLink ? (
                      <p className="mt-1 break-all">
                        <a className="font-semibold underline" href={previewLink}>
                          Open your saved form
                        </a>
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {resendMessage ? <p className="text-sm text-stone-600">{resendMessage}</p> : null}

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" loading={saving}>
                  <Save className="h-4 w-4" />
                  Save
                </Button>
                {resumeToken ? (
                  <Button
                    type="button"
                    variant="secondary"
                    loading={resending}
                    onClick={() => void onResend()}
                  >
                    <Mail className="h-4 w-4" />
                    Email me the link again
                  </Button>
                ) : null}
              </div>

              {resumeToken ? (
                <p className="text-xs text-stone-500">
                  This page uses your private link. Bookmark it or use the emailed link to return.
                </p>
              ) : null}
            </div>
          </section>
        </form>
      </div>
    </div>
  );
}
