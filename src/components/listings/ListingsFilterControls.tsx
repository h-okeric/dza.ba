import { Gift, Globe, HandHeart, Package, RotateCcw, Wrench } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { BIH_REGIONS, getCitiesByRegion } from '@/data/bih-locations';
import {
  GOODS_CATEGORIES,
  GOODS_CONDITIONS,
  SERVICE_CATEGORIES,
} from '@/data/listing-categories';
import type {
  FeedAccountFilter,
  FeedStatusFilter,
  ListingsFeedFilters,
} from '@/lib/listings-feed';
import { cn } from '@/lib/utils';
import type {
  BihRegion,
  GoodsCondition,
  ListingCategory,
  ListingKind,
  ListingType,
} from '@/types/database';

interface ListingsFilterControlsProps {
  filters: ListingsFeedFilters;
  onUpdateFilters: (patch: Partial<Omit<ListingsFeedFilters, 'page'>>) => void;
  onClearAll: () => void;
  hasActiveFilters: boolean;
  idPrefix: string;
  showClearButton?: boolean;
}

export function ListingsFilterControls({
  filters,
  onUpdateFilters,
  onClearAll,
  hasActiveFilters,
  idPrefix,
  showClearButton = false,
}: ListingsFilterControlsProps) {
  const { t } = useTranslation(['listings', 'common']);

  const cities = getCitiesByRegion(filters.region);
  const showCondition = filters.kind !== 'service';

  const categoryId = `${idPrefix}-category`;
  const conditionId = `${idPrefix}-condition`;
  const regionId = `${idPrefix}-region`;
  const cityId = `${idPrefix}-city`;
  const remoteId = `${idPrefix}-remote`;
  const accountId = `${idPrefix}-account`;
  const statusId = `${idPrefix}-status`;

  const typeOptions: ReadonlyArray<{
    value: '' | ListingType;
    label: string;
  }> = [
    { value: '', label: t('listings:filters.all') },
    { value: 'offer', label: t('listings:filters.offers') },
    { value: 'need', label: t('listings:filters.needs') },
  ];

  const kindOptions: ReadonlyArray<{
    value: '' | ListingKind;
    label: string;
  }> = [
    { value: '', label: t('listings:filters.all') },
    { value: 'goods', label: t('common:listings.kinds.goods') },
    { value: 'service', label: t('listings:filters.services') },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Listing Type */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-foreground">
          {t('listings:filters.typeLabel')}
        </legend>
        <div className="grid grid-cols-3 gap-1.5">
          {typeOptions.map((option) => {
            const isSelected = filters.type === option.value;
            return (
              <button
                key={option.value || 'all-type'}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onUpdateFilters({ type: option.value })}
                className={cn(
                  'inline-flex min-h-11 items-center justify-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors sm:min-h-9 cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  isSelected
                    ? option.value === 'offer'
                      ? 'border-offer-border bg-offer-bg text-offer-foreground'
                      : option.value === 'need'
                        ? 'border-need-border bg-need-bg text-need-foreground'
                        : 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
                )}
              >
                {option.value === 'offer' && (
                  <Gift className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                {option.value === 'need' && (
                  <HandHeart className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Kind (Goods / Service) */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-foreground">
          {t('listings:filters.kindLabel')}
        </legend>
        <div className="grid grid-cols-3 gap-1.5">
          {kindOptions.map((option) => {
            const isSelected = filters.kind === option.value;
            return (
              <button
                key={option.value || 'all-kind'}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onUpdateFilters({ kind: option.value })}
                className={cn(
                  'inline-flex min-h-11 items-center justify-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors sm:min-h-9 cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  isSelected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
                )}
              >
                {option.value === 'goods' && (
                  <Package className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                {option.value === 'service' && (
                  <Wrench className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Category */}
      <div className="space-y-2">
        <Label htmlFor={categoryId}>{t('listings:filters.categoryLabel')}</Label>
        <Select
          id={categoryId}
          value={filters.category}
          onChange={(event) =>
            onUpdateFilters({
              category: event.target.value as '' | ListingCategory,
            })
          }
        >
          <option value="">{t('listings:filters.allCategories')}</option>
          {filters.kind === 'goods' &&
            GOODS_CATEGORIES.map((categoryKey) => (
              <option key={categoryKey} value={categoryKey}>
                {t(`listings:categories.${categoryKey}`)}
              </option>
            ))}
          {filters.kind === 'service' &&
            SERVICE_CATEGORIES.map((categoryKey) => (
              <option key={categoryKey} value={categoryKey}>
                {t(`listings:categories.${categoryKey}`)}
              </option>
            ))}
          {filters.kind === '' && (
            <>
              <optgroup label={t('common:listings.kinds.goods')}>
                {GOODS_CATEGORIES.map((categoryKey) => (
                  <option key={categoryKey} value={categoryKey}>
                    {t(`listings:categories.${categoryKey}`)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t('listings:filters.services')}>
                {SERVICE_CATEGORIES.map((categoryKey) => (
                  <option key={categoryKey} value={categoryKey}>
                    {t(`listings:categories.${categoryKey}`)}
                  </option>
                ))}
              </optgroup>
            </>
          )}
        </Select>
      </div>

      {/* Condition (Goods / All only) */}
      {showCondition && (
        <div className="space-y-2">
          <Label htmlFor={conditionId}>
            {t('listings:filters.conditionLabel')}
          </Label>
          <Select
            id={conditionId}
            value={filters.condition}
            onChange={(event) =>
              onUpdateFilters({
                condition: event.target.value as '' | GoodsCondition,
              })
            }
          >
            <option value="">{t('listings:filters.anyCondition')}</option>
            {GOODS_CONDITIONS.map((conditionKey) => (
              <option key={conditionKey} value={conditionKey}>
                {t(`listings:conditions.${conditionKey}`)}
              </option>
            ))}
          </Select>
        </div>
      )}

      {/* Region */}
      <div className="space-y-2">
        <Label htmlFor={regionId}>{t('listings:filters.regionLabel')}</Label>
        <Select
          id={regionId}
          value={filters.region}
          onChange={(event) =>
            onUpdateFilters({
              region: event.target.value as '' | BihRegion,
              city: '',
            })
          }
        >
          <option value="">{t('listings:filters.allRegions')}</option>
          {BIH_REGIONS.map((regionOption) => (
            <option key={regionOption.key} value={regionOption.key}>
              {t(`common:regions.${regionOption.key}`)}
            </option>
          ))}
        </Select>
      </div>

      {/* City */}
      <div className="space-y-2">
        <Label htmlFor={cityId}>{t('listings:filters.cityLabel')}</Label>
        <Select
          id={cityId}
          value={filters.city}
          disabled={!filters.region}
          onChange={(event) =>
            onUpdateFilters({
              city: event.target.value,
            })
          }
        >
          <option value="">
            {filters.region
              ? t('listings:filters.allCities')
              : t('listings:filters.selectRegionFirst')}
          </option>
          {cities.map((cityName) => (
            <option key={cityName} value={cityName}>
              {cityName}
            </option>
          ))}
        </Select>
      </div>

      {/* Online / Remote toggle */}
      <label
        htmlFor={remoteId}
        className={cn(
          'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors sm:min-h-10',
          filters.remote
            ? 'border-primary/50 bg-accent/60 text-accent-foreground'
            : 'border-input bg-background text-foreground hover:bg-accent/40',
        )}
      >
        <input
          id={remoteId}
          type="checkbox"
          checked={filters.remote}
          onChange={(event) =>
            onUpdateFilters({ remote: event.target.checked })
          }
          className="size-4 rounded border-input accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
        <Globe className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="font-medium leading-snug">
          {t('listings:filters.remoteOnly')}
        </span>
      </label>

      {/* Account Type */}
      <div className="space-y-2">
        <Label htmlFor={accountId}>{t('listings:filters.accountLabel')}</Label>
        <Select
          id={accountId}
          value={filters.account}
          onChange={(event) =>
            onUpdateFilters({
              account: event.target.value as FeedAccountFilter,
            })
          }
        >
          <option value="">{t('listings:filters.allAccounts')}</option>
          <option value="individual">
            {t('common:listings.accountTypes.individual')}
          </option>
          <option value="organization">
            {t('common:listings.accountTypes.organization')}
          </option>
        </Select>
      </div>

      {/* Status */}
      <div className="space-y-2">
        <Label htmlFor={statusId}>{t('listings:filters.statusLabel')}</Label>
        <Select
          id={statusId}
          value={filters.status}
          onChange={(event) =>
            onUpdateFilters({
              status: event.target.value as FeedStatusFilter,
            })
          }
        >
          <option value="">{t('listings:filters.statusAllOpen')}</option>
          <option value="active">{t('common:listings.statuses.active')}</option>
          <option value="reserved">
            {t('common:listings.statuses.reserved')}
          </option>
        </Select>
      </div>

      {/* Clear all button (sidebar mode) */}
      {showClearButton && hasActiveFilters && (
        <Button
          type="button"
          variant="outline"
          onClick={onClearAll}
          className="w-full"
        >
          <RotateCcw aria-hidden="true" />
          <span>{t('listings:filters.clearAll')}</span>
        </Button>
      )}
    </div>
  );
}
