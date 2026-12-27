import * as React from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Gift,
  Globe,
  HandHeart,
  HeartHandshake,
  Info,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { ViberIcon, WhatsAppIcon } from '@/components/icons/SocialContactIcons';
import {
  ListingImageUploader,
  type UploadedImageItem,
} from '@/components/listings/ListingImageUploader';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { BIH_REGIONS, getCitiesByRegion, isValidBihRegion } from '@/data/bih-locations';
import {
  getCategoriesByKind,
  GOODS_CONDITIONS,
  isCategoryForKind,
  isValidGoodsCondition,
  isValidListingType,
} from '@/data/listing-categories';
import { useAuth } from '@/hooks/useAuth';
import { formatPhoneNumberDisplay } from '@/lib/contact-links';
import {
  removeListingImagePaths,
  uploadListingImage,
} from '@/lib/listing-storage';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type {
  BihRegion,
  GoodsCondition,
  ListingCategory,
  ListingInsert,
  ListingKind,
  ListingType,
  ProfileContacts,
} from '@/types/database';

const TITLE_MIN_LENGTH = 3;
const TITLE_MAX_LENGTH = 140;
const DESCRIPTION_MAX_LENGTH = 3000;
const QUANTITY_MIN = 1;
const QUANTITY_MAX = 999;
const MAX_PHOTOS = 4;

interface CreateListingFieldErrors {
  title?: string;
  category?: string;
  condition?: string;
  quantity?: string;
  description?: string;
  region?: string;
  city?: string;
}

interface PublishedListingSummary {
  id: string;
  type: ListingType;
  kind: ListingKind;
  title: string;
  category: ListingCategory;
  condition: GoodsCondition | null;
  quantity: number | null;
  isUnlimited: boolean;
  isRemote: boolean;
  region: BihRegion | null;
  city: string | null;
  photoCount: number;
  sharedContactsCount: number;
}

type SubmitPhase = 'idle' | 'uploading' | 'publishing';

function getInitialType(searchParams: URLSearchParams): ListingType {
  const param = searchParams.get('type');
  if (param && isValidListingType(param)) {
    return param;
  }
  return 'offer';
}

export function CreateListingPage() {
  const { t } = useTranslation(['listings', 'common']);
  const { user, profile, contacts: authContacts } = useAuth();
  const [searchParams] = useSearchParams();

  // Core selectors
  const [type, setType] = React.useState<ListingType>(() => getInitialType(searchParams));
  const [kind, setKind] = React.useState<ListingKind>('goods');

  // Details
  const [title, setTitle] = React.useState('');
  const [category, setCategory] = React.useState<ListingCategory | ''>('');
  const [condition, setCondition] = React.useState<GoodsCondition | ''>('');
  const [quantityInput, setQuantityInput] = React.useState('');
  const [isUnlimited, setIsUnlimited] = React.useState(false);
  const [description, setDescription] = React.useState('');

  // Location (null = defer to profile defaults until the user makes a selection)
  const [isRemote, setIsRemote] = React.useState(false);
  const [selectedRegion, setSelectedRegion] = React.useState<BihRegion | '' | null>(null);
  const [selectedCity, setSelectedCity] = React.useState<string | null>(null);

  const region: BihRegion | '' =
    selectedRegion !== null ? selectedRegion : (profile?.default_region ?? '');
  const city: string =
    selectedCity !== null ? selectedCity : (profile?.default_city ?? '');

  // Photos
  const [images, setImages] = React.useState<UploadedImageItem[]>([]);
  const [isCompressingPhotos, setIsCompressingPhotos] = React.useState(false);

  // Direct contacts
  const [fetchedContacts, setFetchedContacts] = React.useState<ProfileContacts | null>(
    authContacts,
  );
  const [sharePhone, setSharePhone] = React.useState(Boolean(authContacts?.phone));
  const [shareWhatsapp, setShareWhatsapp] = React.useState(Boolean(authContacts?.whatsapp));
  const [shareViber, setShareViber] = React.useState(Boolean(authContacts?.viber));
  const [shareEmail, setShareEmail] = React.useState(Boolean(authContacts?.contact_email));
  const contactsHydratedRef = React.useRef(Boolean(authContacts));

  // Form state
  const [fieldErrors, setFieldErrors] = React.useState<CreateListingFieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitPhase, setSubmitPhase] = React.useState<SubmitPhase>('idle');
  const [uploadProgress, setUploadProgress] = React.useState<{
    current: number;
    total: number;
  }>({ current: 0, total: 0 });
  const [publishedListing, setPublishedListing] =
    React.useState<PublishedListingSummary | null>(null);

  // Fetch fresh profile_contacts on mount so recently updated contacts are available
  React.useEffect(() => {
    if (!isSupabaseConfigured || !user) {
      return;
    }

    let isMounted = true;
    const loadContacts = async () => {
      const { data, error } = await supabase
        .from('profile_contacts')
        .select('*')
        .eq('profile_id', user.id)
        .maybeSingle();

      if (!isMounted || error) {
        return;
      }

      setFetchedContacts(data);
      if (!contactsHydratedRef.current) {
        contactsHydratedRef.current = true;
        setSharePhone(Boolean(data?.phone));
        setShareWhatsapp(Boolean(data?.whatsapp));
        setShareViber(Boolean(data?.viber));
        setShareEmail(Boolean(data?.contact_email));
      }
    };

    void loadContacts();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const activeContacts = fetchedContacts ?? authContacts;
  const availableCategories = React.useMemo(() => getCategoriesByKind(kind), [kind]);
  const availableCities = React.useMemo(() => getCitiesByRegion(region), [region]);

  const isSubmitting = submitPhase !== 'idle';
  const isLocationRequired = kind === 'goods' || !isRemote;

  const hasPhone = Boolean(activeContacts?.phone?.trim());
  const hasWhatsapp = Boolean(activeContacts?.whatsapp?.trim());
  const hasViber = Boolean(activeContacts?.viber?.trim());
  const hasEmail = Boolean(activeContacts?.contact_email?.trim());
  const hasAnyContact = hasPhone || hasWhatsapp || hasViber || hasEmail;

  const titlePlaceholderKey =
    `listings:create.fields.titlePlaceholders.${type}_${kind}` as const;

  const handleKindChange = (nextKind: ListingKind) => {
    setKind(nextKind);
    if (category !== '' && !isCategoryForKind(nextKind, category)) {
      setCategory('');
    }
    if (nextKind === 'service') {
      setCondition('');
    } else {
      setIsRemote(false);
    }
    setFieldErrors((prev) => ({
      ...prev,
      category: undefined,
      condition: undefined,
    }));
  };

  const handleRegionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nextValue = event.target.value;
    if (nextValue === '') {
      setSelectedRegion('');
      setSelectedCity('');
    } else if (isValidBihRegion(nextValue)) {
      setSelectedRegion(nextValue);
      setSelectedCity('');
    }
    setFieldErrors((prev) => ({ ...prev, region: undefined, city: undefined }));
  };

  const handleCityChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCity(event.target.value);
    if (fieldErrors.city) {
      setFieldErrors((prev) => ({ ...prev, city: undefined }));
    }
  };

  const handleRemoteToggle = (checked: boolean) => {
    setIsRemote(checked);
    if (checked) {
      setFieldErrors((prev) => ({ ...prev, region: undefined, city: undefined }));
    }
  };

  const validate = (): boolean => {
    const nextErrors: CreateListingFieldErrors = {};
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      nextErrors.title = 'listings:create.validation.titleRequired';
    } else if (trimmedTitle.length < TITLE_MIN_LENGTH) {
      nextErrors.title = 'listings:create.validation.titleMinLength';
    } else if (trimmedTitle.length > TITLE_MAX_LENGTH) {
      nextErrors.title = 'listings:create.validation.titleMaxLength';
    }

    if (category === '' || !isCategoryForKind(kind, category)) {
      nextErrors.category = 'listings:create.validation.categoryRequired';
    }

    if (kind === 'goods' && !isValidGoodsCondition(condition)) {
      nextErrors.condition = 'listings:create.validation.conditionRequired';
    }

    const trimmedQuantity = quantityInput.trim();
    if (!isUnlimited && trimmedQuantity !== '') {
      const parsedQuantity = Number(trimmedQuantity);
      if (
        !/^\d+$/.test(trimmedQuantity) ||
        !Number.isInteger(parsedQuantity) ||
        parsedQuantity < QUANTITY_MIN ||
        parsedQuantity > QUANTITY_MAX
      ) {
        nextErrors.quantity = 'listings:create.validation.quantityRange';
      }
    }

    if (description.length > DESCRIPTION_MAX_LENGTH) {
      nextErrors.description = 'listings:create.validation.descriptionMaxLength';
    }

    if (isLocationRequired) {
      if (region === '') {
        nextErrors.region = 'listings:create.validation.regionRequired';
      }
      if (!city.trim()) {
        nextErrors.city = 'listings:create.validation.cityRequired';
      }
    } else if (region !== '' && !city.trim()) {
      // If user chose a region on a remote listing, keep city optional (or null) — DB allows region with null city when is_remote = true
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError('listings:create.validation.fixErrors');
      return false;
    }

    return true;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (isCompressingPhotos || isSubmitting) {
      return;
    }

    if (!validate()) {
      return;
    }

    if (!isSupabaseConfigured || !user) {
      setFormError('listings:create.errors.notConfigured');
      return;
    }

    if (category === '') {
      return;
    }

    const listingId = crypto.randomUUID();
    const uploadedPaths: string[] = [];
    const publicUrls: string[] = [];

    const cleanupOrphanUploads = async () => {
      await removeListingImagePaths(uploadedPaths);
    };

    try {
      // 1. Upload compressed photos sequentially for predictable cleanup and low mobile memory
      if (images.length > 0) {
        setSubmitPhase('uploading');
        setUploadProgress({ current: 0, total: images.length });

        for (let index = 0; index < images.length; index += 1) {
          const item = images[index];
          setUploadProgress({ current: index + 1, total: images.length });

          try {
            const uploaded = await uploadListingImage(
              user.id,
              listingId,
              item.file,
              item.mimeType,
            );
            uploadedPaths.push(uploaded.path);
            publicUrls.push(uploaded.publicUrl);
          } catch {
            await cleanupOrphanUploads();
            setFormError('listings:create.errors.uploadFailed');
            return;
          }
        }
      }

      // 2. Insert listing row
      setSubmitPhase('publishing');

      const normalizedRegion: BihRegion | null = region === '' ? null : region;
      const normalizedCity: string | null =
        normalizedRegion && city.trim().length > 0 ? city.trim() : null;
      const normalizedDescription =
        description.trim().length > 0 ? description.trim() : null;
      const normalizedCondition: GoodsCondition | null =
        kind === 'goods' && condition !== '' ? condition : null;
      const trimmedQuantity = quantityInput.trim();
      const normalizedQuantity: number | null = isUnlimited
        ? null
        : trimmedQuantity !== ''
          ? Number.parseInt(trimmedQuantity, 10)
          : null;
      const normalizedIsUnlimited = Boolean(isUnlimited);
      const effectiveIsRemote = kind === 'service' ? isRemote : false;

      const effectiveSharePhone = hasPhone && sharePhone;
      const effectiveShareWhatsapp = hasWhatsapp && shareWhatsapp;
      const effectiveShareViber = hasViber && shareViber;
      const effectiveShareEmail = hasEmail && shareEmail;

      const payload: ListingInsert = {
        id: listingId,
        user_id: user.id,
        type,
        kind,
        title: title.trim(),
        description: normalizedDescription,
        category,
        condition: normalizedCondition,
        quantity: normalizedQuantity,
        is_unlimited: normalizedIsUnlimited,
        is_remote: effectiveIsRemote,
        region: normalizedRegion,
        city: normalizedCity,
        image_urls: publicUrls,
        share_phone: effectiveSharePhone,
        share_whatsapp: effectiveShareWhatsapp,
        share_viber: effectiveShareViber,
        share_email: effectiveShareEmail,
      };

      const { error: insertError } = await supabase.from('listings').insert(payload);

      if (insertError) {
        await cleanupOrphanUploads();
        setFormError('listings:create.errors.createFailed');
        return;
      }

      const sharedContactsCount = [
        effectiveSharePhone,
        effectiveShareWhatsapp,
        effectiveShareViber,
        effectiveShareEmail,
      ].filter(Boolean).length;

      // Revoke preview URLs now that the listing is published
      images.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      setImages([]);

      setPublishedListing({
        id: listingId,
        type,
        kind,
        title: payload.title,
        category,
        condition: normalizedCondition,
        quantity: normalizedQuantity,
        isUnlimited: normalizedIsUnlimited,
        isRemote: effectiveIsRemote,
        region: normalizedRegion,
        city: normalizedCity,
        photoCount: publicUrls.length,
        sharedContactsCount,
      });
    } catch {
      await cleanupOrphanUploads();
      setFormError('listings:create.errors.createFailed');
    } finally {
      setSubmitPhase('idle');
    }
  };

  const handlePostAnother = () => {
    setPublishedListing(null);
    setTitle('');
    setCategory('');
    setCondition('');
    setQuantityInput('');
    setIsUnlimited(false);
    setDescription('');
    setIsRemote(false);
    setImages([]);
    setFieldErrors({});
    setFormError(null);
    setSelectedRegion(null);
    setSelectedCity(null);
    setSharePhone(hasPhone);
    setShareWhatsapp(hasWhatsapp);
    setShareViber(hasViber);
    setShareEmail(hasEmail);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Post-submission confirmation view
  if (publishedListing) {
    const locationDisplay = publishedListing.isRemote
      ? publishedListing.city && publishedListing.region
        ? `${t('common:listings.onlineRemote')} · ${publishedListing.city}, ${t(`common:regions.${publishedListing.region}`)}`
        : t('common:listings.onlineRemote')
      : publishedListing.city && publishedListing.region
        ? `${publishedListing.city}, ${t(`common:regions.${publishedListing.region}`)}`
        : publishedListing.region
          ? t(`common:regions.${publishedListing.region}`)
          : '—';

    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <Card className="border-offer-border/80">
          <CardHeader className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="offer" className="px-2.5 py-0.5">
                <CheckCircle2 aria-hidden="true" />
                <span>{t('listings:create.confirmation.badge')}</span>
              </Badge>
            </div>
            <h1 className="text-2xl leading-snug font-semibold tracking-tight text-foreground sm:text-3xl">
              {t('listings:create.confirmation.title')}
            </h1>
            <CardDescription className="text-sm sm:text-base">
              {t('listings:create.confirmation.subtitle')}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Summary box */}
            <div className="space-y-4 rounded-lg border border-border bg-muted/35 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={publishedListing.type === 'offer' ? 'offer' : 'need'}>
                  {publishedListing.type === 'offer' ? (
                    <Gift aria-hidden="true" />
                  ) : (
                    <HandHeart aria-hidden="true" />
                  )}
                  <span>{t(`common:listings.types.${publishedListing.type}`)}</span>
                </Badge>

                <Badge variant="secondary">
                  {publishedListing.kind === 'goods' ? (
                    <Package aria-hidden="true" />
                  ) : (
                    <Wrench aria-hidden="true" />
                  )}
                  <span>{t(`common:listings.kinds.${publishedListing.kind}`)}</span>
                </Badge>

                {publishedListing.isRemote && (
                  <Badge variant="outline">
                    <Globe aria-hidden="true" />
                    <span>{t('common:listings.onlineRemote')}</span>
                  </Badge>
                )}
              </div>

              <h2 className="text-lg font-semibold text-foreground sm:text-xl">
                {publishedListing.title}
              </h2>

              <dl className="grid grid-cols-1 gap-3 border-t border-border pt-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    {t('listings:create.confirmation.summaryLabels.category')}
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {t(`listings:categories.${publishedListing.category}`)}
                  </dd>
                </div>

                {publishedListing.condition && (
                  <div>
                    <dt className="text-xs font-medium text-muted-foreground">
                      {t('listings:create.confirmation.summaryLabels.condition')}
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {t(`listings:conditions.${publishedListing.condition}`)}
                    </dd>
                  </div>
                )}

                {(publishedListing.isUnlimited || publishedListing.quantity !== null) && (
                  <div>
                    <dt className="text-xs font-medium text-muted-foreground">
                      {t('listings:create.confirmation.summaryLabels.quantity')}
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {publishedListing.isUnlimited
                        ? t('listings:quantity.unlimited')
                        : String(publishedListing.quantity)}
                    </dd>
                  </div>
                )}

                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    {t('listings:create.confirmation.summaryLabels.location')}
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">{locationDisplay}</dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    {t('listings:create.confirmation.summaryLabels.photos')}
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {publishedListing.photoCount > 0
                      ? t('listings:create.confirmation.photosCount', {
                          count: publishedListing.photoCount,
                        })
                      : t('listings:create.confirmation.noPhotos')}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-muted-foreground">
                    {t('listings:create.confirmation.summaryLabels.directContacts')}
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {publishedListing.sharedContactsCount > 0
                      ? t('listings:create.confirmation.contactsCount', {
                          count: publishedListing.sharedContactsCount,
                        })
                      : t('listings:create.confirmation.inAppChatOnly')}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handlePostAnother}
                className="w-full sm:w-auto"
              >
                <PlusCircle aria-hidden="true" />
                <span>{t('listings:create.confirmation.postAnother')}</span>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
              >
                <Link to="/browse">{t('listings:create.confirmation.goToBrowse')}</Link>
              </Button>
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link to={`/listings/${publishedListing.id}`}>
                  <span>{t('listings:create.confirmation.viewListing')}</span>
                  <ExternalLink aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const contactOptions: ReadonlyArray<{
    id: string;
    key: 'phone' | 'whatsapp' | 'viber' | 'email';
    label: string;
    value: string | null | undefined;
    displayValue: string | null;
    checked: boolean;
    onChange: (checked: boolean) => void;
    renderIcon: () => React.ReactNode;
  }> = [
    {
      id: 'share-phone',
      key: 'phone',
      label: t('listings:create.contacts.channels.phone'),
      value: activeContacts?.phone,
      displayValue: activeContacts?.phone ? formatPhoneNumberDisplay(activeContacts.phone) : null,
      checked: sharePhone,
      onChange: setSharePhone,
      renderIcon: () => <Phone className="size-3.5 text-primary" aria-hidden="true" />,
    },
    {
      id: 'share-whatsapp',
      key: 'whatsapp',
      label: t('listings:create.contacts.channels.whatsapp'),
      value: activeContacts?.whatsapp,
      displayValue: activeContacts?.whatsapp
        ? formatPhoneNumberDisplay(activeContacts.whatsapp)
        : null,
      checked: shareWhatsapp,
      onChange: setShareWhatsapp,
      renderIcon: () => (
        <WhatsAppIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
      ),
    },
    {
      id: 'share-viber',
      key: 'viber',
      label: t('listings:create.contacts.channels.viber'),
      value: activeContacts?.viber,
      displayValue: activeContacts?.viber ? formatPhoneNumberDisplay(activeContacts.viber) : null,
      checked: shareViber,
      onChange: setShareViber,
      renderIcon: () => <ViberIcon className="size-3.5 text-purple-600 dark:text-purple-400" />,
    },
    {
      id: 'share-email',
      key: 'email',
      label: t('listings:create.contacts.channels.email'),
      value: activeContacts?.contact_email,
      displayValue: activeContacts?.contact_email?.trim() ?? null,
      checked: shareEmail,
      onChange: setShareEmail,
      renderIcon: () => <Mail className="size-3.5 text-primary" aria-hidden="true" />,
    },
  ];

  const submitButtonLabel =
    submitPhase === 'uploading'
      ? t('listings:create.actions.uploadingPhotos', {
          current: uploadProgress.current,
          total: uploadProgress.total,
        })
      : submitPhase === 'publishing'
        ? t('listings:create.actions.publishing')
        : t('listings:create.actions.publish');

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <Badge variant="offer" className="px-2.5 py-0.5">
            <Sparkles aria-hidden="true" />
            <span>{t('listings:create.badge')}</span>
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t('listings:create.title')}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t('listings:create.subtitle')}
          </p>
        </div>

        {/* 100% Free Ethos Banner */}
        <Alert variant="success">
          <HeartHandshake aria-hidden="true" />
          <div>
            <AlertTitle>{t('listings:create.ethos.title')}</AlertTitle>
            <AlertDescription>{t('listings:create.ethos.description')}</AlertDescription>
          </div>
        </Alert>

        {/* Demo / Unconfigured Supabase Notice */}
        {!isSupabaseConfigured && (
          <Alert variant="info">
            <Info aria-hidden="true" />
            <div>
              <AlertTitle>{t('listings:create.notConfigured.title')}</AlertTitle>
              <AlertDescription>
                {t('listings:create.notConfigured.description')}
              </AlertDescription>
            </div>
          </Alert>
        )}

        {/* Top-level form error */}
        {formError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{t(formError)}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Section 1: Listing Type & Kind */}
          <Card>
            <CardHeader>
              <h2 className="text-lg leading-snug font-semibold tracking-tight">
                {t('listings:create.sections.basics.title')}
              </h2>
              <CardDescription>
                {t('listings:create.sections.basics.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Offer vs Need */}
              <fieldset className="space-y-2.5" disabled={isSubmitting}>
                <legend className="text-sm leading-none font-medium text-foreground">
                  {t('listings:create.typeSelector.label')}
                </legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        value: 'offer' as const,
                        title: t('listings:create.typeSelector.offer.title'),
                        description: t('listings:create.typeSelector.offer.description'),
                        icon: Gift,
                      },
                      {
                        value: 'need' as const,
                        title: t('listings:create.typeSelector.need.title'),
                        description: t('listings:create.typeSelector.need.description'),
                        icon: HandHeart,
                      },
                    ] as const
                  ).map((option) => {
                    const Icon = option.icon;
                    const isSelected = type === option.value;
                    const isOffer = option.value === 'offer';

                    return (
                      <label
                        key={option.value}
                        className={cn(
                          'relative flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors',
                          'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
                          isSelected
                            ? isOffer
                              ? 'border-offer bg-offer-bg/70 text-foreground'
                              : 'border-need bg-need-bg/80 text-foreground'
                            : 'border-border bg-card text-foreground hover:bg-muted/50',
                          isSubmitting && 'cursor-not-allowed opacity-60',
                        )}
                      >
                        <input
                          type="radio"
                          name="listing_type"
                          value={option.value}
                          checked={isSelected}
                          onChange={() => setType(option.value)}
                          disabled={isSubmitting}
                          className="sr-only"
                        />

                        <span
                          className={cn(
                            'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border transition-colors',
                            isSelected
                              ? isOffer
                                ? 'border-offer bg-offer text-primary-foreground'
                                : 'border-need bg-need text-need-solid-foreground'
                              : 'border-border bg-muted text-muted-foreground',
                          )}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>

                        <span className="flex min-w-0 flex-1 flex-col gap-1 pr-5">
                          <span className="text-sm leading-snug font-semibold text-foreground">
                            {option.title}
                          </span>
                          <span className="text-xs leading-relaxed text-muted-foreground">
                            {option.description}
                          </span>
                        </span>

                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className={cn(
                              'absolute top-3 right-3 flex size-5 items-center justify-center rounded-full',
                              isOffer
                                ? 'bg-offer text-primary-foreground'
                                : 'bg-need text-need-solid-foreground',
                            )}
                          >
                            <Check className="size-3" />
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Goods vs Service */}
              <fieldset className="space-y-2.5" disabled={isSubmitting}>
                <legend className="text-sm leading-none font-medium text-foreground">
                  {t('listings:create.kindSelector.label')}
                </legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        value: 'goods' as const,
                        title: t('listings:create.kindSelector.goods.title'),
                        description: t('listings:create.kindSelector.goods.description'),
                        icon: Package,
                      },
                      {
                        value: 'service' as const,
                        title: t('listings:create.kindSelector.service.title'),
                        description: t('listings:create.kindSelector.service.description'),
                        icon: Wrench,
                      },
                    ] as const
                  ).map((option) => {
                    const Icon = option.icon;
                    const isSelected = kind === option.value;

                    return (
                      <label
                        key={option.value}
                        className={cn(
                          'relative flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors',
                          'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
                          isSelected
                            ? 'border-primary bg-accent/60 text-foreground'
                            : 'border-border bg-card text-foreground hover:bg-muted/50',
                          isSubmitting && 'cursor-not-allowed opacity-60',
                        )}
                      >
                        <input
                          type="radio"
                          name="listing_kind"
                          value={option.value}
                          checked={isSelected}
                          onChange={() => handleKindChange(option.value)}
                          disabled={isSubmitting}
                          className="sr-only"
                        />

                        <span
                          className={cn(
                            'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border transition-colors',
                            isSelected
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border bg-muted text-muted-foreground',
                          )}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>

                        <span className="flex min-w-0 flex-1 flex-col gap-1 pr-5">
                          <span className="text-sm leading-snug font-semibold text-foreground">
                            {option.title}
                          </span>
                          <span className="text-xs leading-relaxed text-muted-foreground">
                            {option.description}
                          </span>
                        </span>

                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
                          >
                            <Check className="size-3" />
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </CardContent>
          </Card>

          {/* Section 2: Listing Details */}
          <Card>
            <CardHeader>
              <h2 className="text-lg leading-snug font-semibold tracking-tight">
                {t('listings:create.sections.details.title')}
              </h2>
              <CardDescription>
                {t('listings:create.sections.details.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Title */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="listing-title">
                    {t('listings:create.fields.title')}
                    <span className="ml-0.5 text-destructive" aria-hidden="true">
                      *
                    </span>
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {t('listings:create.fields.counter', {
                      count: title.length,
                      max: TITLE_MAX_LENGTH,
                    })}
                  </span>
                </div>
                <Input
                  id="listing-title"
                  type="text"
                  required
                  maxLength={TITLE_MAX_LENGTH}
                  placeholder={t(titlePlaceholderKey)}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (fieldErrors.title) {
                      setFieldErrors((prev) => ({ ...prev, title: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.title)}
                  aria-describedby={fieldErrors.title ? 'listing-title-error' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.title && (
                  <p id="listing-title-error" role="alert" className="text-xs text-destructive">
                    {t(fieldErrors.title)}
                  </p>
                )}
              </div>

              {/* Category & mandatory Condition (for goods) */}
              <div
                className={cn(
                  'grid grid-cols-1 gap-4',
                  kind === 'goods' && 'sm:grid-cols-2',
                )}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="listing-category">
                    {t('listings:create.fields.category')}
                    <span className="ml-0.5 text-destructive" aria-hidden="true">
                      *
                    </span>
                  </Label>
                  <Select
                    id="listing-category"
                    required
                    value={category}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '') {
                        setCategory('');
                      } else if (isCategoryForKind(kind, val)) {
                        setCategory(val);
                      }
                      if (fieldErrors.category) {
                        setFieldErrors((prev) => ({ ...prev, category: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.category)}
                    aria-describedby={
                      fieldErrors.category ? 'listing-category-error' : undefined
                    }
                    disabled={isSubmitting}
                  >
                    <option value="">
                      {t('listings:create.fields.categoryPlaceholder')}
                    </option>
                    {availableCategories.map((catKey) => (
                      <option key={catKey} value={catKey}>
                        {t(`listings:categories.${catKey}`)}
                      </option>
                    ))}
                  </Select>
                  {fieldErrors.category && (
                    <p
                      id="listing-category-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {t(fieldErrors.category)}
                    </p>
                  )}
                </div>

                {kind === 'goods' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="listing-condition">
                      {t('listings:create.fields.condition')}
                      <span className="ml-0.5 text-destructive" aria-hidden="true">
                        *
                      </span>
                    </Label>
                    <Select
                      id="listing-condition"
                      required
                      value={condition}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || isValidGoodsCondition(val)) {
                          setCondition(val);
                        }
                        if (fieldErrors.condition) {
                          setFieldErrors((prev) => ({ ...prev, condition: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.condition)}
                      aria-describedby={
                        fieldErrors.condition ? 'listing-condition-error' : undefined
                      }
                      disabled={isSubmitting}
                    >
                      <option value="">
                        {t('listings:create.fields.conditionPlaceholder')}
                      </option>
                      {GOODS_CONDITIONS.map((condKey) => (
                        <option key={condKey} value={condKey}>
                          {t(`listings:conditions.${condKey}`)}
                        </option>
                      ))}
                    </Select>
                    {fieldErrors.condition && (
                      <p
                        id="listing-condition-error"
                        role="alert"
                        className="text-xs text-destructive"
                      >
                        {t(fieldErrors.condition)}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Quantity & No fixed limit */}
              <div className="space-y-1.5">
                <Label htmlFor="listing-quantity">
                  {t('listings:create.fields.quantity')}
                </Label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Input
                    id="listing-quantity"
                    type="number"
                    inputMode="numeric"
                    min={QUANTITY_MIN}
                    max={QUANTITY_MAX}
                    step={1}
                    placeholder={t('listings:create.fields.quantityPlaceholder')}
                    value={quantityInput}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setQuantityInput(nextVal);
                      if (nextVal.trim() !== '' && isUnlimited) {
                        setIsUnlimited(false);
                      }
                      if (fieldErrors.quantity) {
                        setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                      }
                    }}
                    disabled={isSubmitting || isUnlimited}
                    aria-invalid={Boolean(fieldErrors.quantity)}
                    aria-describedby={
                      fieldErrors.quantity ? 'listing-quantity-error' : 'listing-quantity-hint'
                    }
                    className="sm:w-44"
                  />

                  <label
                    htmlFor="listing-quantity-unlimited"
                    className={cn(
                      'inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2 text-sm transition-colors sm:min-h-10',
                      'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
                      isUnlimited
                        ? 'border-primary bg-accent/50 font-medium text-foreground'
                        : 'border-border bg-card text-foreground hover:bg-muted/50',
                      isSubmitting && 'cursor-not-allowed opacity-60',
                    )}
                  >
                    <input
                      id="listing-quantity-unlimited"
                      type="checkbox"
                      checked={isUnlimited}
                      disabled={isSubmitting}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setIsUnlimited(checked);
                        if (checked) {
                          setQuantityInput('');
                          if (fieldErrors.quantity) {
                            setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                          }
                        }
                      }}
                      className="size-4 shrink-0 rounded border-input accent-primary"
                    />
                    <span>{t('listings:create.fields.quantityUnlimitedLabel')}</span>
                  </label>
                </div>
                {fieldErrors.quantity ? (
                  <p
                    id="listing-quantity-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {t(fieldErrors.quantity)}
                  </p>
                ) : (
                  <p id="listing-quantity-hint" className="text-xs text-muted-foreground">
                    {t('listings:create.fields.quantityHint')}
                  </p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="listing-description">
                    {t('listings:create.fields.description')}
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {t('listings:create.fields.counter', {
                      count: description.length,
                      max: DESCRIPTION_MAX_LENGTH,
                    })}
                  </span>
                </div>
                <Textarea
                  id="listing-description"
                  rows={4}
                  maxLength={DESCRIPTION_MAX_LENGTH}
                  placeholder={t('listings:create.fields.descriptionPlaceholder')}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (fieldErrors.description) {
                      setFieldErrors((prev) => ({ ...prev, description: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={
                    fieldErrors.description ? 'listing-description-error' : undefined
                  }
                  disabled={isSubmitting}
                />
                {fieldErrors.description && (
                  <p
                    id="listing-description-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {t(fieldErrors.description)}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Section 3: Location */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-primary" aria-hidden="true" />
                <h2 className="text-lg leading-snug font-semibold tracking-tight">
                  {t('listings:create.sections.location.title')}
                </h2>
              </div>
              <CardDescription>
                {t('listings:create.sections.location.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Online / Remote toggle (services only) */}
              {kind === 'service' && (
                <label
                  htmlFor="listing-is-remote"
                  className={cn(
                    'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors',
                    'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
                    isRemote
                      ? 'border-primary bg-accent/50'
                      : 'border-border bg-card hover:bg-muted/50',
                    isSubmitting && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <input
                    id="listing-is-remote"
                    type="checkbox"
                    checked={isRemote}
                    onChange={(e) => handleRemoteToggle(e.target.checked)}
                    disabled={isSubmitting}
                    className="mt-1 size-4 shrink-0 rounded border-input accent-primary"
                  />
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <Globe className="size-4 text-primary" aria-hidden="true" />
                      <span>{t('listings:create.fields.isRemoteLabel')}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {t('listings:create.fields.isRemoteDescription')}
                    </p>
                  </div>
                </label>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="listing-region">
                    {isLocationRequired
                      ? t('listings:create.fields.region')
                      : t('listings:create.fields.regionOptional')}
                    {isLocationRequired && (
                      <span className="ml-0.5 text-destructive" aria-hidden="true">
                        *
                      </span>
                    )}
                  </Label>
                  <Select
                    id="listing-region"
                    required={isLocationRequired}
                    value={region}
                    onChange={handleRegionChange}
                    aria-invalid={Boolean(fieldErrors.region)}
                    aria-describedby={fieldErrors.region ? 'listing-region-error' : undefined}
                    disabled={isSubmitting}
                  >
                    <option value="">
                      {t('listings:create.fields.regionPlaceholder')}
                    </option>
                    {BIH_REGIONS.map((item) => (
                      <option key={item.key} value={item.key}>
                        {t(`common:regions.${item.key}`)}
                      </option>
                    ))}
                  </Select>
                  {fieldErrors.region && (
                    <p
                      id="listing-region-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {t(fieldErrors.region)}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="listing-city">
                    {isLocationRequired
                      ? t('listings:create.fields.city')
                      : t('listings:create.fields.cityOptional')}
                    {isLocationRequired && (
                      <span className="ml-0.5 text-destructive" aria-hidden="true">
                        *
                      </span>
                    )}
                  </Label>
                  <Select
                    id="listing-city"
                    required={isLocationRequired}
                    value={city}
                    onChange={handleCityChange}
                    aria-invalid={Boolean(fieldErrors.city)}
                    aria-describedby={fieldErrors.city ? 'listing-city-error' : undefined}
                    disabled={isSubmitting || region === ''}
                  >
                    <option value="">
                      {region !== ''
                        ? t('listings:create.fields.cityPlaceholder')
                        : t('listings:create.fields.citySelectRegionFirst')}
                    </option>
                    {availableCities.map((cityName) => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                  </Select>
                  {fieldErrors.city && (
                    <p id="listing-city-error" role="alert" className="text-xs text-destructive">
                      {t(fieldErrors.city)}
                    </p>
                  )}
                </div>
              </div>

              {kind === 'service' && isRemote && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t('listings:create.fields.remoteLocationHint')}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Section 4: Photos */}
          <Card>
            <CardHeader>
              <h2 className="text-lg leading-snug font-semibold tracking-tight">
                {t('listings:create.sections.photos.title')}
              </h2>
              <CardDescription>
                {t('listings:create.sections.photos.description')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ListingImageUploader
                images={images}
                onChange={setImages}
                maxImages={MAX_PHOTOS}
                disabled={isSubmitting}
                onCompressingChange={setIsCompressingPhotos}
              />
            </CardContent>
          </Card>

          {/* Section 5: Direct Contact Sharing */}
          <Card>
            <CardHeader>
              <h2 className="text-lg leading-snug font-semibold tracking-tight">
                {t('listings:create.sections.contacts.title')}
              </h2>
              <CardDescription>
                {t('listings:create.sections.contacts.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="info">
                <ShieldCheck aria-hidden="true" />
                <div>
                  <AlertTitle>{t('listings:create.contacts.privacyTitle')}</AlertTitle>
                  <AlertDescription>
                    {t('listings:create.contacts.privacyDescription')}
                  </AlertDescription>
                </div>
              </Alert>

              {!hasAnyContact ? (
                <div className="space-y-3 rounded-lg border border-dashed border-border bg-muted/30 p-4">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                      {t('listings:create.contacts.noneConfiguredTitle')}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {t('listings:create.contacts.noneConfiguredDescription')}
                    </p>
                  </div>
                  <Button
                    asChild
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11 sm:min-h-9"
                  >
                    <Link to="/onboarding">
                      {t('listings:create.contacts.manageContactsLink')}
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {contactOptions.map((option) => {
                      const isConfigured = Boolean(option.value?.trim());
                      const isChecked = isConfigured && option.checked;

                      return (
                        <label
                          key={option.id}
                          htmlFor={option.id}
                          className={cn(
                            'flex min-h-11 items-start gap-3 rounded-lg border p-3 transition-colors',
                            isConfigured
                              ? isChecked
                                ? 'cursor-pointer border-primary bg-accent/40'
                                : 'cursor-pointer border-border bg-card hover:bg-muted/50'
                              : 'cursor-not-allowed border-border/60 bg-muted/30 opacity-65',
                            'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
                          )}
                        >
                          <input
                            id={option.id}
                            type="checkbox"
                            checked={isChecked}
                            disabled={isSubmitting || !isConfigured}
                            onChange={(e) => option.onChange(e.target.checked)}
                            className="mt-0.5 size-4 shrink-0 rounded border-input accent-primary"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                              {option.renderIcon()}
                              <span>{option.label}</span>
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              {isConfigured
                                ? option.displayValue
                                : t('listings:create.contacts.notConfigured')}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <Link
                      to="/onboarding"
                      className="inline-flex min-h-11 items-center text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
                    >
                      {t('listings:create.contacts.manageContactsLink')}
                    </Link>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Submit bar */}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            <Button
              asChild
              type="button"
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
            >
              <Link to="/browse">{t('listings:create.actions.cancel')}</Link>
            </Button>

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || isCompressingPhotos || !isSupabaseConfigured}
              className="w-full sm:w-auto"
            >
              {(isSubmitting || isCompressingPhotos) && (
                <Loader2 className="animate-spin" aria-hidden="true" />
              )}
              <span>
                {isCompressingPhotos && !isSubmitting
                  ? t('listings:photos.compressing')
                  : submitButtonLabel}
              </span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
