import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
    <div className="flex flex-col gap-4">
      {/* Listing Type: Segmented Control */}
      <fieldset className="space-y-1.5">
        <legend className="text-xs font-semibold tracking-[0.03em] text-muted-foreground">
          {t('listings:filters.typeLabel')}
        </legend>
        <div className="grid min-h-9 grid-cols-3 overflow-hidden rounded-[4px] border border-border bg-card">
          {typeOptions.map((option, index) => {
            const isSelected = filters.type === option.value;
            return (
              <button
                key={option.value || 'all-type'}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onUpdateFilters({ type: option.value })}
                className={cn(
                  'inline-flex min-h-10 items-center justify-center px-2 py-1.5 text-xs font-semibold transition-colors duration-150 ease-out sm:min-h-9 cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                  index > 0 && 'border-l border-border',
                  isSelected
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                )}
              >
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Kind (Goods / Service): Segmented Control */}
      <fieldset className="space-y-1.5">
        <legend className="text-xs font-semibold tracking-[0.03em] text-muted-foreground">
          {t('listings:filters.kindLabel')}
        </legend>
        <div className="grid min-h-9 grid-cols-3 overflow-hidden rounded-[4px] border border-border bg-card">
          {kindOptions.map((option, index) => {
            const isSelected = filters.kind === option.value;
            return (
              <button
                key={option.value || 'all-kind'}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onUpdateFilters({ kind: option.value })}
                className={cn(
                  'inline-flex min-h-10 items-center justify-center px-2 py-1.5 text-xs font-semibold transition-colors duration-150 ease-out sm:min-h-9 cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                  index > 0 && 'border-l border-border',
                  isSelected
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                )}
              >
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Category */}
      <div className="space-y-1.5">
        <Label
          htmlFor={categoryId}
          className="text-xs font-semibold tracking-[0.03em] text-muted-foreground"
        >
          {t('listings:filters.categoryLabel')}
        </Label>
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
        <div className="space-y-1.5">
          <Label
            htmlFor={conditionId}
            className="text-xs font-semibold tracking-[0.03em] text-muted-foreground"
          >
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

      {/* Location section */}
      <div className="space-y-3 border-t border-border pt-3">
        <div className="space-y-1.5">
          <Label
            htmlFor={regionId}
            className="text-xs font-semibold tracking-[0.03em] text-muted-foreground"
          >
            {t('listings:filters.regionLabel')}
          </Label>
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

        <div className="space-y-1.5">
          <Label
            htmlFor={cityId}
            className="text-xs font-semibold tracking-[0.03em] text-muted-foreground"
          >
            {t('listings:filters.cityLabel')}
          </Label>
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

        {/* Online / Remote checkbox */}
        <label
          htmlFor={remoteId}
          className={cn(
            'flex min-h-10 cursor-pointer items-center gap-2.5 rounded-[4px] border px-3 py-2 text-sm transition-colors duration-150 ease-out',
            filters.remote
              ? 'border-primary bg-card text-foreground'
              : 'border-border bg-card text-foreground hover:border-outline-hover',
          )}
        >
          <input
            id={remoteId}
            type="checkbox"
            checked={filters.remote}
            onChange={(event) =>
              onUpdateFilters({ remote: event.target.checked })
            }
            className="size-4 rounded-[2px] border-border accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          />
          <Globe className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="text-xs font-medium leading-snug">
            {t('listings:filters.remoteOnly')}
          </span>
        </label>
      </div>

      {/* Account Type & Availability */}
      <div className="space-y-3 border-t border-border pt-3">
        <div className="space-y-1.5">
          <Label
            htmlFor={accountId}
            className="text-xs font-semibold tracking-[0.03em] text-muted-foreground"
          >
            {t('listings:filters.accountLabel')}
          </Label>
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

        <div className="space-y-1.5">
          <Label
            htmlFor={statusId}
            className="text-xs font-semibold tracking-[0.03em] text-muted-foreground"
          >
            {t('listings:filters.statusLabel')}
          </Label>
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
      </div>

      {/* Clear all link (optional) */}
      {showClearButton && hasActiveFilters && (
        <div className="border-t border-border pt-3">
          <button
            type="button"
            onClick={onClearAll}
            className="cursor-pointer text-xs font-semibold text-foreground underline decoration-primary underline-offset-4 transition-colors duration-150 ease-out hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t('listings:filters.clearAll')}
          </button>
        </div>
      )}
    </div>
  );
}
