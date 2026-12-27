import * as React from 'react';
import {
  AlertCircle,
  Building2,
  Info,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AccountTypeSelector } from '@/components/auth/AccountTypeSelector';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { ViberIcon, WhatsAppIcon } from '@/components/icons/SocialContactIcons';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { BIH_REGIONS, getCitiesByRegion, isValidBihRegion } from '@/data/bih-locations';
import { useAuth } from '@/hooks/useAuth';
import { normalizePhoneInput } from '@/lib/contact-links';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  AccountType,
  BihRegion,
  OrgType,
  ProfileContactsInsert,
  ProfileInsert,
  ProfileUpdate,
} from '@/types/database';

const BIO_MAX_LENGTH = 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ORG_TYPES: readonly OrgType[] = [
  'ngo_charity',
  'local_initiative',
  'school_institution',
  'religious_community',
  'other',
];

function isValidOrgType(value: string): value is OrgType {
  return (ORG_TYPES as readonly string[]).includes(value);
}

function toNullIfEmpty(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface OnboardingFieldErrors {
  displayName?: string;
  bio?: string;
  websiteUrl?: string;
  contactEmail?: string;
}

type SafeProfileUpdate = Omit<ProfileUpdate, 'is_verified'>;
type SafeProfileInsert = Omit<ProfileInsert, 'is_verified'>;

export function OnboardingPage() {
  const { t } = useTranslation(['auth', 'common']);
  const { user, profile, contacts, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const metadataAccountType =
    user?.user_metadata?.account_type === 'organization' ? 'organization' : 'individual';
  const metadataDisplayName =
    typeof user?.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : '';

  const [accountType, setAccountType] = React.useState<AccountType>(
    profile?.account_type ?? metadataAccountType,
  );
  const [displayName, setDisplayName] = React.useState<string>(
    profile?.display_name ?? metadataDisplayName,
  );
  const [defaultRegion, setDefaultRegion] = React.useState<BihRegion | ''>(
    profile?.default_region ?? '',
  );
  const [defaultCity, setDefaultCity] = React.useState<string>(profile?.default_city ?? '');
  const [bio, setBio] = React.useState<string>(profile?.bio ?? '');

  // Organization details
  const [orgType, setOrgType] = React.useState<OrgType | ''>(profile?.org_type ?? '');
  const [websiteUrl, setWebsiteUrl] = React.useState<string>(profile?.website_url ?? '');
  const [registrationNumber, setRegistrationNumber] = React.useState<string>(
    profile?.registration_number ?? '',
  );
  const [address, setAddress] = React.useState<string>(profile?.address ?? '');

  // Direct contact channels
  const [phone, setPhone] = React.useState<string>(contacts?.phone ?? '');
  const [whatsapp, setWhatsapp] = React.useState<string>(contacts?.whatsapp ?? '');
  const [viber, setViber] = React.useState<string>(contacts?.viber ?? '');
  const [contactEmail, setContactEmail] = React.useState<string>(contacts?.contact_email ?? '');

  const [fieldErrors, setFieldErrors] = React.useState<OnboardingFieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState<boolean>(false);

  const hydratedProfileUserIdRef = React.useRef<string | null>(null);
  const hydratedContactsUserIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (profile && user && hydratedProfileUserIdRef.current !== user.id) {
      hydratedProfileUserIdRef.current = user.id;
      setAccountType(profile.account_type);
      setDisplayName(profile.display_name);
      setDefaultRegion(profile.default_region ?? '');
      setDefaultCity(profile.default_city ?? '');
      setBio(profile.bio ?? '');
      setOrgType(profile.org_type ?? '');
      setWebsiteUrl(profile.website_url ?? '');
      setRegistrationNumber(profile.registration_number ?? '');
      setAddress(profile.address ?? '');
    }
  }, [profile, user]);

  React.useEffect(() => {
    if (contacts && user && hydratedContactsUserIdRef.current !== user.id) {
      hydratedContactsUserIdRef.current = user.id;
      setPhone(contacts.phone ?? '');
      setWhatsapp(contacts.whatsapp ?? '');
      setViber(contacts.viber ?? '');
      setContactEmail(contacts.contact_email ?? '');
    }
  }, [contacts, user]);

  const availableCities = React.useMemo(
    () => getCitiesByRegion(defaultRegion),
    [defaultRegion],
  );

  const isOrganization = accountType === 'organization';

  const handleRegionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nextValue = event.target.value;
    if (nextValue === '') {
      setDefaultRegion('');
      setDefaultCity('');
    } else if (isValidBihRegion(nextValue)) {
      setDefaultRegion(nextValue);
      setDefaultCity('');
    }
  };

  const validate = (): boolean => {
    const nextErrors: OnboardingFieldErrors = {};
    const trimmedName = displayName.trim();
    const trimmedWebsite = websiteUrl.trim();
    const trimmedContactEmail = contactEmail.trim();

    if (!trimmedName) {
      nextErrors.displayName = 'auth:validation.displayNameRequired';
    } else if (trimmedName.length < 2) {
      nextErrors.displayName = 'auth:validation.displayNameMinLength';
    } else if (trimmedName.length > 100) {
      nextErrors.displayName = 'auth:validation.displayNameMaxLength';
    }

    if (bio.length > BIO_MAX_LENGTH) {
      nextErrors.bio = 'auth:validation.bioMaxLength';
    }

    if (isOrganization && trimmedWebsite && !isValidHttpUrl(trimmedWebsite)) {
      nextErrors.websiteUrl = 'auth:validation.websiteInvalid';
    }

    if (trimmedContactEmail && !EMAIL_PATTERN.test(trimmedContactEmail)) {
      nextErrors.contactEmail = 'auth:validation.contactEmailInvalid';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (!validate()) {
      return;
    }

    if (!isSupabaseConfigured || !user) {
      setFormError('auth:errors.notConfigured');
      return;
    }

    setSaving(true);
    try {
      const normalizedRegion: BihRegion | null = defaultRegion === '' ? null : defaultRegion;
      const normalizedCity: string | null = normalizedRegion ? toNullIfEmpty(defaultCity) : null;

      // CRITICAL: Never send `is_verified` from client code; normalize empty strings to null.
      const sharedProfileFields: SafeProfileUpdate = {
        account_type: accountType,
        display_name: displayName.trim(),
        default_region: normalizedRegion,
        default_city: normalizedCity,
        bio: toNullIfEmpty(bio),
        org_type: isOrganization && orgType !== '' ? orgType : null,
        website_url: isOrganization ? toNullIfEmpty(websiteUrl) : null,
        registration_number: isOrganization ? toNullIfEmpty(registrationNumber) : null,
        address: isOrganization ? toNullIfEmpty(address) : null,
      };

      if (profile) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update(sharedProfileFields)
          .eq('id', user.id);

        if (updateError) {
          setFormError('auth:errors.profileSaveFailed');
          return;
        }
      } else {
        const insertPayload: SafeProfileInsert = {
          id: user.id,
          display_name: displayName.trim(),
          ...sharedProfileFields,
        };
        const { error: upsertError } = await supabase
          .from('profiles')
          .upsert(insertPayload, { onConflict: 'id' });

        if (upsertError) {
          setFormError('auth:errors.profileSaveFailed');
          return;
        }
      }

      const formattedPhone = normalizePhoneInput(phone);
      const formattedWhatsapp = normalizePhoneInput(whatsapp);
      const formattedViber = normalizePhoneInput(viber);

      const normalizedContacts: ProfileContactsInsert = {
        profile_id: user.id,
        phone: toNullIfEmpty(formattedPhone),
        whatsapp: toNullIfEmpty(formattedWhatsapp),
        viber: toNullIfEmpty(formattedViber),
        contact_email: toNullIfEmpty(contactEmail),
      };

      const hasAnyContact = Boolean(
        normalizedContacts.phone ||
          normalizedContacts.whatsapp ||
          normalizedContacts.viber ||
          normalizedContacts.contact_email,
      );

      if (hasAnyContact || contacts) {
        const { error: contactsError } = await supabase
          .from('profile_contacts')
          .upsert(normalizedContacts, { onConflict: 'profile_id' });

        if (contactsError) {
          setFormError('auth:errors.profileSaveFailed');
          return;
        }
      }

      await refreshProfile();
      navigate('/browse', { replace: true, state: { onboardingSaved: true } });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthLayout maxWidth="2xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Badge variant="offer" className="px-2.5 py-0.5">
            <Sparkles aria-hidden="true" />
            <span>{t('auth:onboarding.badge')}</span>
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t('auth:onboarding.title')}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t('auth:onboarding.subtitle')}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => navigate('/browse')}
          disabled={saving}
          className="w-full shrink-0 sm:w-auto"
        >
          {t('auth:onboarding.skipForNow')}
        </Button>
      </div>

      {formError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{t(formError)}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Account Identity */}
        <Card>
          <CardHeader>
            <CardTitle>{t('auth:onboarding.sections.identity.title')}</CardTitle>
            <CardDescription>{t('auth:onboarding.sections.identity.description')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <AccountTypeSelector
              value={accountType}
              onChange={setAccountType}
              disabled={saving}
            />

            <div className="space-y-1.5">
              <Label htmlFor="onboarding-display-name">
                {isOrganization
                  ? t('auth:onboarding.fields.displayNameOrg')
                  : t('auth:onboarding.fields.displayNameIndividual')}
              </Label>
              <Input
                id="onboarding-display-name"
                type="text"
                maxLength={100}
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (fieldErrors.displayName) {
                    setFieldErrors((prev) => ({ ...prev, displayName: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.displayName)}
                aria-describedby={
                  fieldErrors.displayName ? 'onboarding-display-name-error' : undefined
                }
                disabled={saving}
              />
              {fieldErrors.displayName && (
                <p
                  id="onboarding-display-name-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {t(fieldErrors.displayName)}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Default Location */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              <CardTitle>{t('auth:onboarding.sections.location.title')}</CardTitle>
            </div>
            <CardDescription>{t('auth:onboarding.sections.location.description')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="onboarding-region">{t('auth:onboarding.fields.region')}</Label>
                <Select
                  id="onboarding-region"
                  value={defaultRegion}
                  onChange={handleRegionChange}
                  disabled={saving}
                >
                  <option value="">{t('auth:onboarding.fields.regionPlaceholder')}</option>
                  {BIH_REGIONS.map((region) => (
                    <option key={region.key} value={region.key}>
                      {t(`common:regions.${region.key}`)}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onboarding-city">{t('auth:onboarding.fields.city')}</Label>
                <Select
                  id="onboarding-city"
                  value={defaultCity}
                  onChange={(e) => setDefaultCity(e.target.value)}
                  disabled={saving || !defaultRegion}
                >
                  <option value="">
                    {defaultRegion
                      ? t('auth:onboarding.fields.cityPlaceholder')
                      : t('auth:onboarding.fields.citySelectRegionFirst')}
                  </option>
                  {availableCities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* About / Bio */}
        <Card>
          <CardHeader>
            <CardTitle>{t('auth:onboarding.sections.about.title')}</CardTitle>
            <CardDescription>
              {isOrganization
                ? t('auth:onboarding.sections.about.descriptionOrganization')
                : t('auth:onboarding.sections.about.descriptionIndividual')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="onboarding-bio">
                {isOrganization
                  ? t('auth:onboarding.fields.bioOrg')
                  : t('auth:onboarding.fields.bioIndividual')}
              </Label>
              <span className="text-xs text-muted-foreground" aria-live="polite">
                {t('auth:onboarding.fields.bioCounter', {
                  count: bio.length,
                  max: BIO_MAX_LENGTH,
                })}
              </span>
            </div>
            <Textarea
              id="onboarding-bio"
              rows={4}
              maxLength={BIO_MAX_LENGTH}
              placeholder={
                isOrganization
                  ? t('auth:onboarding.fields.bioOrgPlaceholder')
                  : t('auth:onboarding.fields.bioIndividualPlaceholder')
              }
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                if (fieldErrors.bio) {
                  setFieldErrors((prev) => ({ ...prev, bio: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.bio)}
              aria-describedby={fieldErrors.bio ? 'onboarding-bio-error' : undefined}
              disabled={saving}
            />
            {fieldErrors.bio && (
              <p id="onboarding-bio-error" role="alert" className="text-xs text-destructive">
                {t(fieldErrors.bio)}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Organization Details (conditional) */}
        {isOrganization && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="size-4 text-primary" aria-hidden="true" />
                <CardTitle>{t('auth:onboarding.sections.organization.title')}</CardTitle>
              </div>
              <CardDescription>
                {t('auth:onboarding.sections.organization.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="info">
                <Info aria-hidden="true" />
                <div>
                  <AlertTitle>
                    {t('auth:onboarding.sections.organization.unverifiedNoticeTitle')}
                  </AlertTitle>
                  <AlertDescription>
                    {t('auth:onboarding.sections.organization.unverifiedNoticeBody')}
                  </AlertDescription>
                </div>
              </Alert>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="onboarding-org-type">{t('auth:onboarding.fields.orgType')}</Label>
                  <Select
                    id="onboarding-org-type"
                    value={orgType}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '' || isValidOrgType(val)) {
                        setOrgType(val);
                      }
                    }}
                    disabled={saving}
                  >
                    <option value="">{t('auth:onboarding.fields.orgTypePlaceholder')}</option>
                    {ORG_TYPES.map((typeKey) => (
                      <option key={typeKey} value={typeKey}>
                        {t(`common:orgTypes.${typeKey}`)}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="onboarding-registration-number">
                    {t('auth:onboarding.fields.registrationNumber')}
                  </Label>
                  <Input
                    id="onboarding-registration-number"
                    type="text"
                    maxLength={64}
                    placeholder={t('auth:onboarding.fields.registrationNumberPlaceholder')}
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onboarding-website-url">
                  {t('auth:onboarding.fields.websiteUrl')}
                </Label>
                <Input
                  id="onboarding-website-url"
                  type="url"
                  inputMode="url"
                  maxLength={300}
                  placeholder={t('auth:onboarding.fields.websiteUrlPlaceholder')}
                  value={websiteUrl}
                  onChange={(e) => {
                    setWebsiteUrl(e.target.value);
                    if (fieldErrors.websiteUrl) {
                      setFieldErrors((prev) => ({ ...prev, websiteUrl: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.websiteUrl)}
                  aria-describedby={fieldErrors.websiteUrl ? 'onboarding-website-error' : undefined}
                  disabled={saving}
                />
                {fieldErrors.websiteUrl && (
                  <p id="onboarding-website-error" role="alert" className="text-xs text-destructive">
                    {t(fieldErrors.websiteUrl)}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onboarding-address">{t('auth:onboarding.fields.address')}</Label>
                <Input
                  id="onboarding-address"
                  type="text"
                  maxLength={300}
                  placeholder={t('auth:onboarding.fields.addressPlaceholder')}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  disabled={saving}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Direct Contact Channels */}
        <Card>
          <CardHeader>
            <CardTitle>{t('auth:onboarding.sections.contacts.title')}</CardTitle>
            <CardDescription>{t('auth:onboarding.sections.contacts.description')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="info">
              <ShieldCheck aria-hidden="true" />
              <div>
                <AlertTitle>{t('auth:onboarding.sections.contacts.privacyTitle')}</AlertTitle>
                <AlertDescription>
                  {t('auth:onboarding.sections.contacts.privacyBody')}
                </AlertDescription>
              </div>
            </Alert>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="onboarding-phone" className="inline-flex items-center gap-1.5">
                  <Phone className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>{t('auth:onboarding.fields.phone')}</span>
                </Label>
                <Input
                  id="onboarding-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={32}
                  placeholder={t('auth:onboarding.fields.phonePlaceholder')}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onBlur={() => setPhone((prev) => normalizePhoneInput(prev))}
                  disabled={saving}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onboarding-whatsapp" className="inline-flex items-center gap-1.5">
                  <WhatsAppIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{t('auth:onboarding.fields.whatsapp')}</span>
                </Label>
                <Input
                  id="onboarding-whatsapp"
                  type="tel"
                  inputMode="tel"
                  maxLength={32}
                  placeholder={t('auth:onboarding.fields.whatsappPlaceholder')}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  onBlur={() => setWhatsapp((prev) => normalizePhoneInput(prev))}
                  disabled={saving}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onboarding-viber" className="inline-flex items-center gap-1.5">
                  <ViberIcon className="size-3.5 text-purple-600 dark:text-purple-400" />
                  <span>{t('auth:onboarding.fields.viber')}</span>
                </Label>
                <Input
                  id="onboarding-viber"
                  type="tel"
                  inputMode="tel"
                  maxLength={32}
                  placeholder={t('auth:onboarding.fields.viberPlaceholder')}
                  value={viber}
                  onChange={(e) => setViber(e.target.value)}
                  onBlur={() => setViber((prev) => normalizePhoneInput(prev))}
                  disabled={saving}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onboarding-contact-email" className="inline-flex items-center gap-1.5">
                  <Mail className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>{t('auth:onboarding.fields.contactEmail')}</span>
                </Label>
                <Input
                  id="onboarding-contact-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  maxLength={254}
                  placeholder={t('auth:onboarding.fields.contactEmailPlaceholder')}
                  value={contactEmail}
                  onChange={(e) => {
                    setContactEmail(e.target.value);
                    if (fieldErrors.contactEmail) {
                      setFieldErrors((prev) => ({ ...prev, contactEmail: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.contactEmail)}
                  aria-describedby={
                    fieldErrors.contactEmail ? 'onboarding-contact-email-error' : undefined
                  }
                  disabled={saving}
                />
                {fieldErrors.contactEmail && (
                  <p
                    id="onboarding-contact-email-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {t(fieldErrors.contactEmail)}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => navigate('/browse')}
            disabled={saving}
          >
            {t('auth:onboarding.skipForNow')}
          </Button>
          <Button type="submit" size="lg" disabled={saving}>
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
            <span>
              {saving ? t('auth:onboarding.savingButton') : t('auth:onboarding.saveButton')}
            </span>
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
