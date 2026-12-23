import { Building2, Check, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { AccountType } from '@/types/database';

interface AccountTypeSelectorProps {
  value: AccountType;
  onChange: (nextValue: AccountType) => void;
  name?: string;
  disabled?: boolean;
}

export function AccountTypeSelector({
  value,
  onChange,
  name = 'account_type',
  disabled = false,
}: AccountTypeSelectorProps) {
  const { t } = useTranslation('auth');

  const options: ReadonlyArray<{
    value: AccountType;
    title: string;
    description: string;
    icon: typeof User;
  }> = [
    {
      value: 'individual',
      title: t('accountTypes.individual.title'),
      description: t('accountTypes.individual.description'),
      icon: User,
    },
    {
      value: 'organization',
      title: t('accountTypes.organization.title'),
      description: t('accountTypes.organization.description'),
      icon: Building2,
    },
  ];

  return (
    <fieldset className="space-y-2.5" disabled={disabled}>
      <legend className="text-sm leading-none font-medium text-foreground">
        {t('accountTypes.label')}
      </legend>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const Icon = option.icon;
          const isSelected = value === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                'relative flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors',
                'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
                isSelected
                  ? 'border-primary bg-accent/60 text-foreground'
                  : 'border-border bg-card text-foreground hover:bg-muted/50',
                disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={isSelected}
                onChange={() => onChange(option.value)}
                disabled={disabled}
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
  );
}
