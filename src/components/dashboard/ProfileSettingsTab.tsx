import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  Info,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AccountTypeSelector } from '@/components/auth/AccountTypeSelector';
import { DeleteAccountDialog } from '@/components/dashboard/DeleteAccountDialog';
import { ViberIcon, WhatsAppIcon } from '@/components/icons/SocialContactIcons';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { ProfileAvatar } from '@/components/ui/profile-avatar';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  BIH_REGIONS,
  getCitiesByRegion,
  isValidBihRegion,
} from '@/data/bih-locations';
import { useAuth } from '@/hooks/useAuth';
import { normalizePhoneInput } from '@/lib/contact-links';
import {
  ACCEPTED_IMAGE_MIME_TYPES,
  AVATAR_IMAGE_COMPRESSION_OPTIONS,
  ImageCompressionError,
  compressImageFile,
} from '@/lib/image-compression';
import {
  removeAvatarFromStorage,
  removeAvatarPaths,
  uploadAvatarImage,
} from '@/lib/profiles';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  AccountType,
  BihRegion,
  OrgType,
  ProfileContactsInsert,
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

interface SettingsFieldErrors {
  displayName?: string;
  bio?: string;
  websiteUrl?: string;
  contactEmail?: string;
}

type SafeProfileUpdate = Omit<ProfileUpdate, 'is_verified'>;

export function ProfileSettingsTab() {
  const { t } = useTranslation(['profile', 'auth', 'listings', 'common']);
  const { user, profile, contacts, refreshProfile } = useAuth();

  const [accountType, setAccountType] = React.useState<AccountType>(
    profile?.account_type ?? 'individual',
  );
  const [displayName, setDisplayName] = React.useState<string>(
    profile?.display_name ?? '',
  );
  const [defaultRegion, setDefaultRegion] = React.useState<BihRegion | ''>(
    profile?.default_region ?? '',
  );
  const [defaultCity, setDefaultCity] = React.useState<string>(
    profile?.default_city ?? '',
  );
  const [bio, setBio] = React.useState<string>(profile?.bio ?? '');

  // Organization details
  const [orgType, setOrgType] = React.useState<OrgType | ''>(
    profile?.org_type ?? '',
  );
  const [websiteUrl, setWebsiteUrl] = React.useState<string>(
    profile?.website_url ?? '',
  );
  const [registrationNumber, setRegistrationNumber] = React.useState<string>(
    profile?.registration_number ?? '',
  );
  const [address, setAddress] = React.useState<string>(profile?.address ?? '');

  // Direct contact channels
  const [phone, setPhone] = React.useState<string>(contacts?.phone ?? '');
  const [whatsapp, setWhatsapp] = React.useState<string>(
    contacts?.whatsapp ?? '',
  );
  const [viber, setViber] = React.useState<string>(contacts?.viber ?? '');
  const [contactEmail, setContactEmail] = React.useState<string>(
    contacts?.contact_email ?? '',
  );

  // Avatar state
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [avatarBusy, setAvatarBusy] = React.useState<
    'uploading' | 'removing' | null
  >(null);
  const [avatarFeedback, setAvatarFeedback] = React.useState<{
    variant: 'success' | 'destructive';
    messageKey: string;
  } | null>(null);

  // Form state
  const [fieldErrors, setFieldErrors] = React.useState<SettingsFieldErrors>({});
  const [saveFeedback, setSaveFeedback] = React.useState<{
    variant: 'success' | 'destructive';
    messageKey: string;
  } | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);

  const hydratedProfileIdRef = React.useRef<string | null>(null);
  const hydratedContactsIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (profile && user && hydratedProfileIdRef.current !== user.id) {
      hydratedProfileIdRef.current = user.id;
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
    if (contacts && user && hydratedContactsIdRef.current !== user.id) {
      hydratedContactsIdRef.current = user.id;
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
  const showVerifiedResetWarning =
    Boolean(profile?.is_verified) &&
    (accountType === 'individual' ||
      registrationNumber.trim() !== (profile?.registration_number ?? '').trim());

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

  const handleAvatarFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    // Reset input so re-selecting the same file works after an error
    event.target.value = '';

    if (!file || !user || !isSupabaseConfigured) {
      return;
    }

    setAvatarFeedback(null);
    setAvatarBusy('uploading');

    const previousAvatarUrl = profile?.avatar_url ?? null;
    let uploadedPath: string | null = null;

    try {
      const compressed = await compressImageFile(
        file,
        AVATAR_IMAGE_COMPRESSION_OPTIONS,
      );

      const uploaded = await uploadAvatarImage(
        user.id,
        compressed.file,
        compressed.mimeType,
      );
      uploadedPath = uploaded.path;

      const updatePayload: SafeProfileUpdate = {
        avatar_url: uploaded.publicUrl,
      };

      const { error: dbError } = await supabase
        .from('profiles')
        .update(updatePayload)
        .eq('id', user.id);

      if (dbError) {
        await removeAvatarPaths([uploaded.path]);
        setAvatarFeedback({
          variant: 'destructive',
          messageKey: 'profile:dashboard.settings.avatar.uploadError',
        });
        return;
      }

      // DB now references this object; clear uploadedPath so a later error cannot delete it
      uploadedPath = null;

      await refreshProfile();

      if (previousAvatarUrl && previousAvatarUrl !== uploaded.publicUrl) {
        await removeAvatarFromStorage(previousAvatarUrl);
      }

      setAvatarFeedback({
        variant: 'success',
        messageKey: 'profile:dashboard.settings.avatar.uploadSuccess',
      });
    } catch (error) {
      if (uploadedPath) {
        await removeAvatarPaths([uploadedPath]);
      }
      if (error instanceof ImageCompressionError) {
        setAvatarFeedback({
          variant: 'destructive',
          messageKey: `listings:photos.errors.${error.code}`,
        });
      } else {
        setAvatarFeedback({
          variant: 'destructive',
          messageKey: 'profile:dashboard.settings.avatar.uploadError',
        });
      }
    } finally {
      setAvatarBusy(null);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user || !profile?.avatar_url || !isSupabaseConfigured) {
      return;
    }

    setAvatarFeedback(null);
    setAvatarBusy('removing');
    const previousAvatarUrl = profile.avatar_url;

    try {
      const updatePayload: SafeProfileUpdate = {
        avatar_url: null,
      };

      const { error } = await supabase
        .from('profiles')
        .update(updatePayload)
        .eq('id', user.id);

      if (error) {
        setAvatarFeedback({
          variant: 'destructive',
          messageKey: 'profile:dashboard.settings.avatar.removeError',
        });
        return;
      }

      await refreshProfile();
      await removeAvatarFromStorage(previousAvatarUrl);

      setAvatarFeedback({
        variant: 'success',
        messageKey: 'profile:dashboard.settings.avatar.removeSuccess',
      });
    } catch {
      setAvatarFeedback({
        variant: 'destructive',
        messageKey: 'profile:dashboard.settings.avatar.removeError',
      });
    } finally {
      setAvatarBusy(null);
    }
  };

  const validate = (): boolean => {
    const nextErrors: SettingsFieldErrors = {};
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
    setSaveFeedback(null);

    if (!validate()) {
      return;
    }

    if (!isSupabaseConfigured || !user) {
      setSaveFeedback({
        variant: 'destructive',
        messageKey: 'auth:errors.notConfigured',
      });
      return;
    }

    setSaving(true);
    try {
      const normalizedRegion: BihRegion | null =
        defaultRegion === '' ? null : defaultRegion;
      const normalizedCity: string | null = normalizedRegion
        ? toNullIfEmpty(defaultCity)
        : null;

      // CRITICAL: Strictly omit `is_verified` from client UPDATE payloads.
      const profilePayload: SafeProfileUpdate = {
        account_type: accountType,
        display_name: displayName.trim(),
        default_region: normalizedRegion,
        default_city: normalizedCity,
        bio: toNullIfEmpty(bio),
        org_type: isOrganization && orgType !== '' ? orgType : null,
        website_url: isOrganization ? toNullIfEmpty(websiteUrl) : null,
        registration_number: isOrganization
          ? toNullIfEmpty(registrationNumber)
          : null,
        address: isOrganization ? toNullIfEmpty(address) : null,
      };

      const { error: updateError } = await supabase
        .from('profiles')
        .update(profilePayload)
        .eq('id', user.id);

      if (updateError) {
        setSaveFeedback({
          variant: 'destructive',
          messageKey: 'profile:dashboard.settings.saveError',
        });
        return;
      }

      const formattedPhone = normalizePhoneInput(phone);
      const formattedWhatsapp = normalizePhoneInput(whatsapp);
      const formattedViber = normalizePhoneInput(viber);
      setPhone(formattedPhone);
      setWhatsapp(formattedWhatsapp);
      setViber(formattedViber);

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
          setSaveFeedback({
            variant: 'destructive',
            messageKey: 'profile:dashboard.settings.saveError',
          });
          return;
        }
      }

      await refreshProfile();
      setSaveFeedback({
        variant: 'success',
        messageKey: 'profile:dashboard.settings.saveSuccess',
      });
    } catch {
      setSaveFeedback({
        variant: 'destructive',
        messageKey: 'profile:dashboard.settings.saveError',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Avatar / Organization Logo Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Camera className="size-4 text-primary" aria-hidden="true" />
            <CardTitle>{t('profile:dashboard.settings.avatar.title')}</CardTitle>
          </div>
          <CardDescription>
            {t('profile:dashboard.settings.avatar.description')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {avatarFeedback && (
            <Alert
              variant={avatarFeedback.variant}
              role={avatarFeedback.variant === 'success' ? 'status' : 'alert'}
            >
              {avatarFeedback.variant === 'success' ? (
                <CheckCircle2 aria-hidden="true" />
              ) : (
                <AlertCircle aria-hidden="true" />
              )}
              <AlertDescription>{t(avatarFeedback.messageKey)}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <ProfileAvatar
              src={profile?.avatar_url}
              alt={profile?.display_name ?? ''}
              isOrganization={isOrganization}
              className="size-20 border border-border shadow-xs"
              iconClassName="size-9"
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_MIME_TYPES.join(',')}
                onChange={(e) => void handleAvatarFileChange(e)}
                className="sr-only"
                aria-hidden="true"
                tabIndex={-1}
              />

              <Button
                type="button"
                variant="outline"
                disabled={avatarBusy !== null || !isSupabaseConfigured}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-11 sm:min-h-9"
              >
                {avatarBusy === 'uploading' ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Camera aria-hidden="true" />
                )}
                <span>
                  {avatarBusy === 'uploading'
                    ? t('profile:dashboard.settings.avatar.uploading')
                    : profile?.avatar_url
                      ? t('profile:dashboard.settings.avatar.changeButton')
                      : t('profile:dashboard.settings.avatar.uploadButton')}
                </span>
              </Button>

              {profile?.avatar_url && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={avatarBusy !== null || !isSupabaseConfigured}
                  onClick={() => void handleRemoveAvatar()}
                  className="min-h-11 text-destructive hover:bg-destructive/10 hover:text-destructive sm:min-h-9"
                >
                  {avatarBusy === 'removing' ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 aria-hidden="true" />
                  )}
                  <span>
                    {avatarBusy === 'removing'
                      ? t('profile:dashboard.settings.avatar.removing')
                      : t('profile:dashboard.settings.avatar.removeButton')}
                  </span>
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Profile Settings Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {saveFeedback && (
          <Alert
            variant={saveFeedback.variant}
            role={saveFeedback.variant === 'success' ? 'status' : 'alert'}
          >
            {saveFeedback.variant === 'success' ? (
              <CheckCircle2 aria-hidden="true" />
            ) : (
              <AlertCircle aria-hidden="true" />
            )}
            <AlertDescription>{t(saveFeedback.messageKey)}</AlertDescription>
          </Alert>
        )}

        {showVerifiedResetWarning && (
          <Alert variant="warning">
            <AlertTriangle aria-hidden="true" />
            <div>
              <AlertTitle>
                {t('profile:dashboard.settings.verifiedWarning.title')}
              </AlertTitle>
              <AlertDescription>
                {t('profile:dashboard.settings.verifiedWarning.description')}
              </AlertDescription>
            </div>
          </Alert>
        )}

        {/* Account Identity */}
        <Card>
          <CardHeader>
            <CardTitle>{t('auth:onboarding.sections.identity.title')}</CardTitle>
            <CardDescription>
              {t('auth:onboarding.sections.identity.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <AccountTypeSelector
              value={accountType}
              onChange={setAccountType}
              disabled={saving}
            />

            <div className="space-y-1.5">
              <Label htmlFor="settings-display-name">
                {isOrganization
                  ? t('auth:onboarding.fields.displayNameOrg')
                  : t('auth:onboarding.fields.displayNameIndividual')}
              </Label>
              <Input
                id="settings-display-name"
                type="text"
                maxLength={100}
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (fieldErrors.displayName) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      displayName: undefined,
                    }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.displayName)}
                aria-describedby={
                  fieldErrors.displayName
                    ? 'settings-display-name-error'
                    : undefined
                }
                disabled={saving}
              />
              {fieldErrors.displayName && (
                <p
                  id="settings-display-name-error"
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
              <CardTitle>
                {t('auth:onboarding.sections.location.title')}
              </CardTitle>
            </div>
            <CardDescription>
              {t('auth:onboarding.sections.location.description')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="settings-region">
                  {t('auth:onboarding.fields.region')}
                </Label>
                <Select
                  id="settings-region"
                  value={defaultRegion}
                  onChange={handleRegionChange}
                  disabled={saving}
                >
                  <option value="">
                    {t('auth:onboarding.fields.regionPlaceholder')}
                  </option>
                  {BIH_REGIONS.map((region) => (
                    <option key={region.key} value={region.key}>
                      {t(`common:regions.${region.key}`)}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-city">
                  {t('auth:onboarding.fields.city')}
                </Label>
                <Select
                  id="settings-city"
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
              <Label htmlFor="settings-bio">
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
              id="settings-bio"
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
              aria-describedby={
                fieldErrors.bio ? 'settings-bio-error' : undefined
              }
              disabled={saving}
            />
            {fieldErrors.bio && (
              <p
                id="settings-bio-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {t(fieldErrors.bio)}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Organization Details */}
        {isOrganization && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="size-4 text-primary" aria-hidden="true" />
                <CardTitle>
                  {t('auth:onboarding.sections.organization.title')}
                </CardTitle>
              </div>
              <CardDescription>
                {t('auth:onboarding.sections.organization.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!profile?.is_verified && (
                <Alert variant="info">
                  <Info aria-hidden="true" />
                  <div>
                    <AlertTitle>
                      {t(
                        'auth:onboarding.sections.organization.unverifiedNoticeTitle',
                      )}
                    </AlertTitle>
                    <AlertDescription>
                      {t(
                        'auth:onboarding.sections.organization.unverifiedNoticeBody',
                      )}
                    </AlertDescription>
                  </div>
                </Alert>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="settings-org-type">
                    {t('auth:onboarding.fields.orgType')}
                  </Label>
                  <Select
                    id="settings-org-type"
                    value={orgType}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '' || isValidOrgType(val)) {
                        setOrgType(val);
                      }
                    }}
                    disabled={saving}
                  >
                    <option value="">
                      {t('auth:onboarding.fields.orgTypePlaceholder')}
                    </option>
                    {ORG_TYPES.map((typeKey) => (
                      <option key={typeKey} value={typeKey}>
                        {t(`common:orgTypes.${typeKey}`)}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="settings-registration-number">
                    {t('auth:onboarding.fields.registrationNumber')}
                  </Label>
                  <Input
                    id="settings-registration-number"
                    type="text"
                    maxLength={64}
                    placeholder={t(
                      'auth:onboarding.fields.registrationNumberPlaceholder',
                    )}
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-website-url">
                  {t('auth:onboarding.fields.websiteUrl')}
                </Label>
                <Input
                  id="settings-website-url"
                  type="url"
                  inputMode="url"
                  maxLength={300}
                  placeholder={t('auth:onboarding.fields.websiteUrlPlaceholder')}
                  value={websiteUrl}
                  onChange={(e) => {
                    setWebsiteUrl(e.target.value);
                    if (fieldErrors.websiteUrl) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        websiteUrl: undefined,
                      }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.websiteUrl)}
                  aria-describedby={
                    fieldErrors.websiteUrl
                      ? 'settings-website-error'
                      : undefined
                  }
                  disabled={saving}
                />
                {fieldErrors.websiteUrl && (
                  <p
                    id="settings-website-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {t(fieldErrors.websiteUrl)}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-address">
                  {t('auth:onboarding.fields.address')}
                </Label>
                <Input
                  id="settings-address"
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
            <CardDescription>
              {t('auth:onboarding.sections.contacts.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="info">
              <ShieldCheck aria-hidden="true" />
              <div>
                <AlertTitle>
                  {t('auth:onboarding.sections.contacts.privacyTitle')}
                </AlertTitle>
                <AlertDescription>
                  {t('auth:onboarding.sections.contacts.privacyBody')}
                </AlertDescription>
              </div>
            </Alert>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="settings-phone" className="inline-flex items-center gap-1.5">
                  <Phone className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>{t('auth:onboarding.fields.phone')}</span>
                </Label>
                <Input
                  id="settings-phone"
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
                <Label htmlFor="settings-whatsapp" className="inline-flex items-center gap-1.5">
                  <WhatsAppIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{t('auth:onboarding.fields.whatsapp')}</span>
                </Label>
                <Input
                  id="settings-whatsapp"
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
                <Label htmlFor="settings-viber" className="inline-flex items-center gap-1.5">
                  <ViberIcon className="size-3.5 text-purple-600 dark:text-purple-400" />
                  <span>{t('auth:onboarding.fields.viber')}</span>
                </Label>
                <Input
                  id="settings-viber"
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
                <Label htmlFor="settings-contact-email" className="inline-flex items-center gap-1.5">
                  <Mail className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>{t('auth:onboarding.fields.contactEmail')}</span>
                </Label>
                <Input
                  id="settings-contact-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  maxLength={254}
                  placeholder={t(
                    'auth:onboarding.fields.contactEmailPlaceholder',
                  )}
                  value={contactEmail}
                  onChange={(e) => {
                    setContactEmail(e.target.value);
                    if (fieldErrors.contactEmail) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        contactEmail: undefined,
                      }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.contactEmail)}
                  aria-describedby={
                    fieldErrors.contactEmail
                      ? 'settings-contact-email-error'
                      : undefined
                  }
                  disabled={saving}
                />
                {fieldErrors.contactEmail && (
                  <p
                    id="settings-contact-email-error"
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

        <div className="flex justify-end">
          <Button
            type="submit"
            size="lg"
            disabled={saving || !isSupabaseConfigured}
            className="w-full sm:w-auto"
          >
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
            <span>
              {saving
                ? t('profile:dashboard.settings.savingButton')
                : t('profile:dashboard.settings.saveButton')}
            </span>
          </Button>
        </div>
      </form>

      {/* Danger Zone: Permanent Account Deletion */}
      <Card className="border-destructive/40">
        <CardHeader>
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="size-4" aria-hidden="true" />
            <CardTitle className="text-destructive">
              {t('profile:dashboard.settings.dangerZone.title')}
            </CardTitle>
          </div>
          <CardDescription>
            {t('profile:dashboard.settings.dangerZone.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            variant="destructive"
            disabled={!isSupabaseConfigured || saving || avatarBusy !== null}
            onClick={() => setDeleteDialogOpen(true)}
            className="min-h-11 w-full sm:min-h-9 sm:w-auto"
          >
            <Trash2 aria-hidden="true" />
            <span>{t('profile:dashboard.settings.dangerZone.deleteButton')}</span>
          </Button>
        </CardContent>
      </Card>

      <DeleteAccountDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      />
    </div>
  );
}
