import * as React from 'react';
import { AlertCircle, Loader2, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MAX_MESSAGE_LENGTH } from '@/lib/messages';
import { cn } from '@/lib/utils';

export interface MessageComposerProps {
  value: string;
  onChange: (nextValue: string) => void;
  onSend: () => Promise<void> | void;
  isSending: boolean;
  disabled?: boolean;
  error?: string | null;
}

export function MessageComposer({
  value,
  onChange,
  onSend,
  isSending,
  disabled = false,
  error = null,
}: MessageComposerProps) {
  const { t } = useTranslation('messages');
  const textareaId = React.useId();

  const trimmedLength = value.trim().length;
  const charCount = value.length;
  const isOverLimit = charCount > MAX_MESSAGE_LENGTH;
  const canSubmit = !disabled && !isSending && trimmedLength > 0 && !isOverLimit;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    void onSend();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canSubmit) {
        void onSend();
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-border bg-card p-3 sm:p-4"
    >
      {error && (
        <Alert variant="destructive" className="mb-3">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor={textareaId} className="sr-only">
          {t('composer.label')}
        </label>

        <div className="flex items-end gap-2">
          <Textarea
            id={textareaId}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('composer.placeholder')}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={2}
            disabled={disabled || isSending}
            aria-invalid={Boolean(error) || isOverLimit}
            className="min-h-12 max-h-36 flex-1 resize-none text-sm leading-relaxed"
          />

          <Button
            type="submit"
            disabled={!canSubmit}
            className="min-h-11 shrink-0 px-4"
            aria-label={isSending ? t('composer.sending') : t('composer.send')}
          >
            {isSending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="size-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {isSending ? t('composer.sending') : t('composer.send')}
            </span>
          </Button>
        </div>

        <div className="flex items-center justify-end">
          <span
            className={cn(
              'text-[11px] tabular-nums text-muted-foreground',
              charCount >= MAX_MESSAGE_LENGTH - 100 && 'font-medium text-need-foreground',
              isOverLimit && 'font-semibold text-destructive',
            )}
          >
            {t('composer.counter', {
              count: charCount,
              max: MAX_MESSAGE_LENGTH,
            })}
          </span>
        </div>
      </div>
    </form>
  );
}
