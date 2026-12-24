import * as React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Gift,
  Globe,
  HandHeart,
  Info,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ListingImageUploader,
  type ListingPhotoItem,
  type UploadedImageItem,
} from '@/components/listings/ListingImageUploader';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
} from '@/data/listing-categories';
import { useAuth } from '@/hooks/useAuth';
import { fetchListingDetail, type ListingDetail } from '@/lib/listing-detail';
import {
  removeListingImagePaths,
  removeListingImagesFromStorage,
  uploadListingImage,
} from '@/lib/listing-storage';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type {
  BihRegion,
  GoodsCondition,
  ListingCategory,
  ListingKind,
  ListingType,
  ListingUpdate,
  ProfileContacts,
} from '@/types/database';

const TITLE_MIN_LENGTH = 3;
const TITLE_MAX_LENGTH = 140;
const DESCRIPTION_MAX_LENGTH = 3000;
const MAX_PHOTOS = 4;

interface EditListingFieldErrors {
  title?: string;
  category?: string;
  description?: string;
  region?: string;
  city?: string;
}

type SavePhase = 'idle' | 'uploading' | 'saving';

function EditListingSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-10"
      aria-busy="true"
    >
      <div className="h-5 w-36 animate-pulse rounded bg-muted" />
      <div className="space-y-2">
        <div className="h-8 w-56 animate-pulse rounded bg-muted" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
      </div>
      <div className="h-48 animate-pulse rounded-xl border border-border bg-card" />
      <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
      <div className="h-44 animate-pulse rounded-xl border border-border bg-card" />
    </div>
  );
}

export function EditListingPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation(['listings', 'common']);
  const { user, contacts: authContacts } = useAuth();
  const navigate = useNavigate();

  // Load state
  const [originalListing, setOriginalListing] = React.useState<ListingDetail | null>(null);
  const [isLoading, setIsLoading] = React.useState(() =>
    Boolean(isSupabaseConfigured && user),
  );
  const [notFoundOrUnauthorized, setNotFoundOrUnauthorized] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  // Core selectors
  const [type, setType] = React.useState<ListingType>('offer');
  const [kind, setKind] = React.useState<ListingKind>('goods');

  // Details
  const [title, setTitle] = React.useState('');
  const [category, setCategory] = React.useState<ListingCategory | ''>('');
  const [condition, setCondition] = React.useState<GoodsCondition | ''>('');
  const [description, setDescription] = React.useState('');

  // Location
  const [isRemote, setIsRemote] = React.useState(false);
  const [region, setRegion] = React.useState<BihRegion | ''>('');
  const [city, setCity] = React.useState('');

  // Photos (existing remote + newly compressed)
  const [images, setImages] = React.useState<ListingPhotoItem[]>([]);
  const [isCompressingPhotos, setIsCompressingPhotos] = React.useState(false);

  // Direct contacts
  const [fetchedContacts, setFetchedContacts] = React.useState<ProfileContacts | null>(
    authContacts,
  );
  const [sharePhone, setSharePhone] = React.useState(false);
  const [shareWhatsapp, setShareWhatsapp] = React.useState(false);
  const [shareViber, setShareViber] = React.useState(false);
  const [shareEmail, setShareEmail] = React.useState(false);

  // Save state
  const [fieldErrors, setFieldErrors] = React.useState<EditListingFieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [savePhase, setSavePhase] = React.useState<SavePhase>('idle');
  const [uploadProgress, setUploadProgress] = React.useState<{
    current: number;
    total: number;
  }>({ current: 0, total: 0 });

  // Load listing + profile contacts
  React.useEffect(() => {
    if (!isSupabaseConfigured || !user) {
      return;
    }

    let isMounted = true;

    const loadData = async () => {
      setIsLoading(true);
      setLoadError(null);
      setNotFoundOrUnauthorized(false);

      const [detailResult, contactsResult] = await Promise.all([
        fetchListingDetail(id),
        supabase
          .from('profile_contacts')
          .select('*')
          .eq('profile_id', user.id)
          .maybeSingle(),
      ]);

      if (!isMounted) {
        return;
      }

      if (!contactsResult.error) {
        setFetchedContacts(contactsResult.data);
      }

      if (detailResult.error) {
        setLoadError(detailResult.error);
        setIsLoading(false);
        return;
      }

      const loaded = detailResult.listing;
      if (detailResult.notFound || !loaded || loaded.user_id !== user.id) {
        setOriginalListing(null);
        setNotFoundOrUnauthorized(true);
        setIsLoading(false);
        return;
      }

      setOriginalListing(loaded);
      setType(loaded.type);
      setKind(loaded.kind);
      setTitle(loaded.title);
      setCategory(loaded.category);
      setCondition(loaded.condition ?? '');
      setDescription(loaded.description ?? '');
      setIsRemote(loaded.is_remote);
      setRegion(loaded.region ?? '');
      setCity(loaded.city ?? '');
      setImages(
        loaded.image_urls.map((url, index) => ({
          id: `existing-${index}-${url}`,
          kind: 'existing' as const,
          url,
          previewUrl: url,
        })),
      );
      setSharePhone(loaded.share_phone);
      setShareWhatsapp(loaded.share_whatsapp);
      setShareViber(loaded.share_viber);
      setShareEmail(loaded.share_email);
      setIsLoading(false);
    };

    void loadData();

    return () => {
      isMounted = false;
    };
  }, [id, user, reloadNonce]);

  const activeContacts = fetchedContacts ?? authContacts;
  const availableCategories = React.useMemo(() => getCategoriesByKind(kind), [kind]);
  const availableCities = React.useMemo(() => getCitiesByRegion(region), [region]);

  const isSubmitting = savePhase !== 'idle';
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
    setFieldErrors((prev) => ({ ...prev, category: undefined }));
  };

  const handleRegionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nextValue = event.target.value;
    if (nextValue === '') {
      setRegion('');
      setCity('');
    } else if (isValidBihRegion(nextValue)) {
      setRegion(nextValue);
      setCity('');
    }
    setFieldErrors((prev) => ({ ...prev, region: undefined, city: undefined }));
  };

  const handleCityChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setCity(event.target.value);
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
    const nextErrors: EditListingFieldErrors = {};
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      nextErrors.title = t('listings:create.validation.titleRequired');
    } else if (trimmedTitle.length < TITLE_MIN_LENGTH) {
      nextErrors.title = t('listings:create.validation.titleMinLength');
    } else if (trimmedTitle.length > TITLE_MAX_LENGTH) {
      nextErrors.title = t('listings:create.validation.titleMaxLength');
    }

    if (category === '' || !isCategoryForKind(kind, category)) {
      nextErrors.category = t('listings:create.validation.categoryRequired');
    }

    if (description.length > DESCRIPTION_MAX_LENGTH) {
      nextErrors.description = t('listings:create.validation.descriptionMaxLength');
    }

    if (isLocationRequired) {
      if (region === '') {
        nextErrors.region = t('listings:create.validation.regionRequired');
      }
      if (!city.trim()) {
        nextErrors.city = t('listings:create.validation.cityRequired');
      }
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError(t('listings:create.validation.fixErrors'));
      return false;
    }

    return true;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (isCompressingPhotos || isSubmitting || !originalListing || !user) {
      return;
    }

    if (!validate()) {
      return;
    }

    if (!isSupabaseConfigured) {
      setFormError(t('listings:create.errors.notConfigured'));
      return;
    }

    if (category === '') {
      return;
    }

    const newlyUploadedPaths: string[] = [];
    const finalImageUrls: string[] = [];
    const newItemsToUpload = images.filter(
      (item): item is UploadedImageItem => item.kind !== 'existing',
    );

    try {
      // 1. Upload any newly added photos first, preserving the user's exact ordering
      if (newItemsToUpload.length > 0) {
        setSavePhase('uploading');
        setUploadProgress({ current: 0, total: newItemsToUpload.length });
      }

      let uploadedIndex = 0;
      for (const item of images) {
        if (item.kind === 'existing') {
          finalImageUrls.push(item.url);
        } else {
          uploadedIndex += 1;
          setUploadProgress({
            current: uploadedIndex,
            total: newItemsToUpload.length,
          });

          try {
            const uploaded = await uploadListingImage(
              user.id,
              originalListing.id,
              item.file,
              item.mimeType,
            );
            newlyUploadedPaths.push(uploaded.path);
            finalImageUrls.push(uploaded.publicUrl);
          } catch {
            await removeListingImagePaths(newlyUploadedPaths);
            setFormError(t('listings:create.errors.uploadFailed'));
            return;
          }
        }
      }

      // 2. Update listing row in DB
      setSavePhase('saving');

      const normalizedRegion: BihRegion | null = region === '' ? null : region;
      const normalizedCity: string | null =
        normalizedRegion && city.trim().length > 0 ? city.trim() : null;
      const normalizedDescription =
        description.trim().length > 0 ? description.trim() : null;
      const normalizedCondition: GoodsCondition | null =
        kind === 'goods' && condition !== '' ? condition : null;
      const effectiveIsRemote = kind === 'service' ? isRemote : false;

      const payload: ListingUpdate = {
        type,
        kind,
        title: title.trim(),
        description: normalizedDescription,
        category,
        condition: normalizedCondition,
        is_remote: effectiveIsRemote,
        region: normalizedRegion,
        city: normalizedCity,
        image_urls: finalImageUrls,
        share_phone: hasPhone && sharePhone,
        share_whatsapp: hasWhatsapp && shareWhatsapp,
        share_viber: hasViber && shareViber,
        share_email: hasEmail && shareEmail,
      };

      const { data: updatedRow, error: updateError } = await supabase
        .from('listings')
        .update(payload)
        .eq('id', originalListing.id)
        .eq('user_id', user.id)
        .select('id')
        .single();

      if (updateError || !updatedRow) {
        // 3. DB update failed (or row was deleted elsewhere) — clean up newly uploaded photos so no orphans remain
        await removeListingImagePaths(newlyUploadedPaths);
        setFormError(t('listings:edit.errors.updateFailed'));
        return;
      }

      // 4. DB update succeeded — remove any original photos that were deleted
      const finalUrlSet = new Set(finalImageUrls);
      const removedOldUrls = originalListing.image_urls.filter(
        (url) => !finalUrlSet.has(url),
      );
      if (removedOldUrls.length > 0) {
        await removeListingImagesFromStorage(removedOldUrls);
      }

      // Revoke preview object URLs for newly uploaded files
      newItemsToUpload.forEach((item) => URL.revokeObjectURL(item.previewUrl));

      // 5. Navigate back to listing detail with updated banner
      navigate(`/listings/${originalListing.id}`, {
        replace: true,
        state: { listingUpdated: true },
      });
    } catch {
      await removeListingImagePaths(newlyUploadedPaths);
      setFormError(t('listings:edit.errors.updateFailed'));
    } finally {
      setSavePhase('idle');
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/browse"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{t('listings:detail.backToBrowse')}</span>
        </Link>

        <Alert variant="info">
          <Info aria-hidden="true" />
          <div>
            <AlertTitle>{t('listings:create.notConfigured.title')}</AlertTitle>
            <AlertDescription>
              {t('listings:create.notConfigured.description')}
            </AlertDescription>
          </div>
        </Alert>
      </div>
    );
  }

  if (isLoading) {
    return <EditListingSkeleton />;
  }

  if (notFoundOrUnauthorized) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
        <Card className="text-center">
          <CardHeader className="items-center gap-3">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Info className="size-7" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t('listings:edit.notAuthorized.title')}
            </h1>
            <CardDescription className="max-w-md text-sm sm:text-base">
              {t('listings:edit.notAuthorized.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button asChild size="lg">
              <Link to="/browse">
                <ArrowLeft aria-hidden="true" />
                <span>{t('listings:detail.backToBrowse')}</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loadError || !originalListing) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/browse"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{t('listings:detail.backToBrowse')}</span>
        </Link>

        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <AlertTitle>{t('listings:detail.error.title')}</AlertTitle>
              <AlertDescription>
                {t('listings:detail.error.description')}
              </AlertDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadNonce((prev) => prev + 1)}
              className="min-h-11 shrink-0 self-start sm:min-h-9 sm:self-center"
            >
              <RefreshCw aria-hidden="true" />
              <span>{t('listings:detail.error.retry')}</span>
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  const contactOptions: ReadonlyArray<{
    id: string;
    key: 'phone' | 'whatsapp' | 'viber' | 'email';
    label: string;
    value: string | null | undefined;
    checked: boolean;
    onChange: (checked: boolean) => void;
    icon: typeof Phone;
  }> = [
    {
      id: 'edit-share-phone',
      key: 'phone',
      label: t('listings:create.contacts.channels.phone'),
      value: activeContacts?.phone,
      checked: sharePhone,
      onChange: setSharePhone,
      icon: Phone,
    },
    {
      id: 'edit-share-whatsapp',
      key: 'whatsapp',
      label: t('listings:create.contacts.channels.whatsapp'),
      value: activeContacts?.whatsapp,
      checked: shareWhatsapp,
      onChange: setShareWhatsapp,
      icon: MessageCircle,
    },
    {
      id: 'edit-share-viber',
      key: 'viber',
      label: t('listings:create.contacts.channels.viber'),
      value: activeContacts?.viber,
      checked: shareViber,
      onChange: setShareViber,
      icon: MessageCircle,
    },
    {
      id: 'edit-share-email',
      key: 'email',
      label: t('listings:create.contacts.channels.email'),
      value: activeContacts?.contact_email,
      checked: shareEmail,
      onChange: setShareEmail,
      icon: Mail,
    },
  ];

  const submitButtonLabel =
    savePhase === 'uploading'
      ? t('listings:create.actions.uploadingPhotos', {
          current: uploadProgress.current,
          total: uploadProgress.total,
        })
      : savePhase === 'saving'
        ? t('listings:edit.actions.saving')
        : t('listings:edit.actions.save');

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="space-y-6">
        {/* Back link & Header */}
        <div className="space-y-3">
          <Link
            to={`/listings/${originalListing.id}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{t('listings:edit.backToListing')}</span>
          </Link>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t('listings:edit.title')}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t('listings:edit.subtitle')}
            </p>
          </div>
        </div>

        {/* Top-level form error */}
        {formError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{formError}</AlertDescription>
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
                          name="edit_listing_type"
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
                                : 'border-need bg-need text-white dark:text-background'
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
                                : 'bg-need text-white dark:text-background',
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
                          name="edit_listing_kind"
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
                  <Label htmlFor="edit-listing-title">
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
                  id="edit-listing-title"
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
                  aria-describedby={
                    fieldErrors.title ? 'edit-listing-title-error' : undefined
                  }
                  disabled={isSubmitting}
                />
                {fieldErrors.title && (
                  <p
                    id="edit-listing-title-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              {/* Category & optional Condition */}
              <div
                className={cn(
                  'grid grid-cols-1 gap-4',
                  kind === 'goods' && 'sm:grid-cols-2',
                )}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="edit-listing-category">
                    {t('listings:create.fields.category')}
                    <span className="ml-0.5 text-destructive" aria-hidden="true">
                      *
                    </span>
                  </Label>
                  <Select
                    id="edit-listing-category"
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
                      fieldErrors.category ? 'edit-listing-category-error' : undefined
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
                      id="edit-listing-category-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {fieldErrors.category}
                    </p>
                  )}
                </div>

                {kind === 'goods' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-listing-condition">
                      {t('listings:create.fields.condition')}
                    </Label>
                    <Select
                      id="edit-listing-condition"
                      value={condition}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || isValidGoodsCondition(val)) {
                          setCondition(val);
                        }
                      }}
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
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="edit-listing-description">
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
                  id="edit-listing-description"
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
                    fieldErrors.description ? 'edit-listing-description-error' : undefined
                  }
                  disabled={isSubmitting}
                />
                {fieldErrors.description && (
                  <p
                    id="edit-listing-description-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {fieldErrors.description}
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
              {kind === 'service' && (
                <label
                  htmlFor="edit-listing-is-remote"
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
                    id="edit-listing-is-remote"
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
                  <Label htmlFor="edit-listing-region">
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
                    id="edit-listing-region"
                    required={isLocationRequired}
                    value={region}
                    onChange={handleRegionChange}
                    aria-invalid={Boolean(fieldErrors.region)}
                    aria-describedby={
                      fieldErrors.region ? 'edit-listing-region-error' : undefined
                    }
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
                      id="edit-listing-region-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {fieldErrors.region}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-listing-city">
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
                    id="edit-listing-city"
                    required={isLocationRequired}
                    value={city}
                    onChange={handleCityChange}
                    aria-invalid={Boolean(fieldErrors.city)}
                    aria-describedby={
                      fieldErrors.city ? 'edit-listing-city-error' : undefined
                    }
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
                    <p
                      id="edit-listing-city-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {fieldErrors.city}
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
              <ListingImageUploader<ListingPhotoItem>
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
                      const Icon = option.icon;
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
                              <Icon className="size-3.5 text-primary" aria-hidden="true" />
                              <span>{option.label}</span>
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              {isConfigured
                                ? option.value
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
              <Link to={`/listings/${originalListing.id}`}>
                {t('listings:create.actions.cancel')}
              </Link>
            </Button>

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || isCompressingPhotos || !isSupabaseConfigured}
              className="w-full sm:w-auto"
            >
              {isSubmitting || isCompressingPhotos ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Save aria-hidden="true" />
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
