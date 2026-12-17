'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Loader2,
  Mail,
  Save,
  UtensilsCrossed,
} from 'lucide-react';
import { Button, Input, Textarea, inputCls, labelCls } from '@/components/ui';
import {
  DAY_NAMES,
  DAY_ORDER,
  EMPTY_ONBOARDING_DATA,
  FALLBACK_X_FACTORS,
  OnboardingApiError,
  createOnboardingDraft,
  getOnboardingCuisines,
  getOnboardingDraft,
  getOnboardingXFactors,
  normalizeOnboardingData,
  resendOnboardingLink,
  updateOnboardingDraft,
  verifyOnboardingCode,
  type OnboardingCuisine,
  type OnboardingData,
  type OnboardingXFactor,
  type OpeningHourRow,
} from '@/lib/onboarding';

const ACCESS_STORAGE_KEY = 'hfs_onboarding_access';
const PRICE_RANGES = ['$', '$$', '$$$', '$$$$'];

type Phase = 'loading' | 'gate' | 'form' | 'invalid';

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function BrandHeader({ subtitle }: { subtitle: string }) {
  return (
    <header className="border-b border-stone-200 bg-white">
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
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-base font-bold text-stone-900">{title}</h2>
      {description ? <p className="mt-1 text-sm text-stone-500">{description}</p> : null}
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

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
        // The form still works with the fallback X-Factor list. Cuisine chips
        // appear when the public catalogue is reachable.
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

  function toggleXFactor(xFactorCode: string) {
    setData((previous) => {
      const selected = previous.xFactors.includes(xFactorCode);
      return {
        ...previous,
        xFactors: selected
          ? previous.xFactors.filter((item) => item !== xFactorCode)
          : [...previous.xFactors, xFactorCode],
      };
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
      if (
        error instanceof OnboardingApiError &&
        error.status === 401 &&
        !resumeToken
      ) {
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
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Restaurant onboarding form
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Complete the sections below. You can save at any time and return later with the private
            link sent to your email.
          </p>
        </div>

        <form onSubmit={(event) => void onSave(event)} className="space-y-5">
          <SectionCard title="Restaurant details">
            <Input
              label="Restaurant name"
              name="restaurantName"
              value={data.restaurantName}
              onChange={(event) => setField('restaurantName', event.target.value)}
              placeholder="Restaurant name"
            />
            <Textarea
              label="Description (at least 30 characters helps approval)"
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
              <span className={labelCls}>Cuisines</span>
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

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Address"
                name="addressLine"
                value={data.addressLine}
                onChange={(event) => setField('addressLine', event.target.value)}
              />
              <Input
                label="City"
                name="city"
                value={data.city}
                onChange={(event) => setField('city', event.target.value)}
              />
              <Input
                label="Country"
                name="country"
                value={data.country}
                onChange={(event) => setField('country', event.target.value)}
              />
              <Input
                label="Google Maps URL"
                name="googleMapsUrl"
                type="url"
                value={data.googleMapsUrl}
                onChange={(event) => setField('googleMapsUrl', event.target.value)}
                placeholder="https://maps.google.com/..."
              />
            </div>
            <Input
              label="Cover image URL"
              name="coverImageUrl"
              type="url"
              value={data.coverImageUrl}
              onChange={(event) => setField('coverImageUrl', event.target.value)}
              placeholder="https://..."
            />
          </SectionCard>

          <SectionCard title="Contact & channels">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Phone"
                name="phone"
                type="tel"
                value={data.phone}
                onChange={(event) => setField('phone', event.target.value)}
              />
              <Input
                label="Contact email"
                name="contactEmail"
                type="email"
                value={data.contactEmail}
                onChange={(event) => setField('contactEmail', event.target.value)}
              />
              <Input
                label="Website (optional)"
                name="website"
                type="url"
                value={data.website}
                onChange={(event) => setField('website', event.target.value)}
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
                label="Zalo number or ID"
                name="zaloNumber"
                value={data.zaloNumber}
                onChange={(event) => setField('zaloNumber', event.target.value)}
              />
            </div>
          </SectionCard>

          <SectionCard title="Social media & social proof">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Facebook URL"
                name="socialFacebookUrl"
                type="url"
                value={data.socialFacebookUrl}
                onChange={(event) => setField('socialFacebookUrl', event.target.value)}
              />
              <Input
                label="Instagram URL"
                name="socialInstagramUrl"
                type="url"
                value={data.socialInstagramUrl}
                onChange={(event) => setField('socialInstagramUrl', event.target.value)}
              />
              <Input
                label="TikTok URL"
                name="socialTikTokUrl"
                type="url"
                value={data.socialTikTokUrl}
                onChange={(event) => setField('socialTikTokUrl', event.target.value)}
              />
            </div>
            <Textarea
              label="Viral video URLs (one per line)"
              name="viralVideoUrls"
              rows={3}
              value={data.viralVideoUrls}
              onChange={(event) => setField('viralVideoUrls', event.target.value)}
            />
            <Textarea
              label="Influencer review URLs (one per line)"
              name="influencerReviewUrls"
              rows={3}
              value={data.influencerReviewUrls}
              onChange={(event) => setField('influencerReviewUrls', event.target.value)}
            />
          </SectionCard>

          <SectionCard
            title="X-Factors & creator features"
            description="Choose the categories that describe this hidden spot."
          >
            <div>
              <span className={labelCls}>X-Factor categories</span>
              <div className="grid gap-2 sm:grid-cols-2">
                {xFactors.map((item) => {
                  const selected = data.xFactors.includes(item.code);
                  return (
                    <label
                      key={item.code}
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
                        onChange={() => toggleXFactor(item.code)}
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Best photo spot / photo table"
                name="bestPhotoSpot"
                value={data.bestPhotoSpot}
                onChange={(event) => setField('bestPhotoSpot', event.target.value)}
              />
              <Input
                label="Signature photo dish"
                name="signatureDishName"
                value={data.signatureDishName}
                onChange={(event) => setField('signatureDishName', event.target.value)}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                className="h-4 w-4 accent-teal-600"
                checked={data.creatorTableAvailable}
                onChange={(event) => setField('creatorTableAvailable', event.target.checked)}
              />
              Influencer / content creator table available
            </label>
            {data.creatorTableAvailable ? (
              <Textarea
                label="Creator table conditions / agreements"
                name="creatorTableConditions"
                rows={3}
                value={data.creatorTableConditions}
                onChange={(event) => setField('creatorTableConditions', event.target.value)}
              />
            ) : null}
          </SectionCard>

          <SectionCard title="Opening hours">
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

          <section className="rounded-2xl border border-teal-200 bg-white p-5 shadow-sm sm:p-6">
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

              {resendMessage ? (
                <p className="text-sm text-stone-600">{resendMessage}</p>
              ) : null}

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
