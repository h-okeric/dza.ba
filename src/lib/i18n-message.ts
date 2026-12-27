import type { TFunction } from 'i18next';

export interface TranslatableMessage {
  key: string;
  params?: Record<string, string | number>;
}

export function translateMessage(
  t: TFunction<readonly string[] | string>,
  message: TranslatableMessage,
): string {
  return message.params ? t(message.key, message.params) : t(message.key);
}
