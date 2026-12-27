import type { AuthError } from '@supabase/supabase-js';

export type AuthErrorKey =
  | 'notConfigured'
  | 'invalidCredentials'
  | 'invalidEmail'
  | 'emailNotConfirmed'
  | 'userAlreadyRegistered'
  | 'weakPassword'
  | 'samePassword'
  | 'rateLimited'
  | 'networkError'
  | 'profileSaveFailed'
  | 'generic';

export function mapAuthErrorToKey(error: AuthError | Error | null | undefined): AuthErrorKey {
  if (!error) {
    return 'generic';
  }

  const code = 'code' in error && typeof error.code === 'string' ? error.code.toLowerCase() : '';
  const message = (error.message ?? '').toLowerCase();

  if (code === 'not_configured' || message.includes('not configured')) {
    return 'notConfigured';
  }

  if (
    code === 'invalid_credentials' ||
    message.includes('invalid login credentials') ||
    message.includes('invalid email or password')
  ) {
    return 'invalidCredentials';
  }

  if (
    code === 'email_address_invalid' ||
    (message.includes('email address') && message.includes('invalid'))
  ) {
    return 'invalidEmail';
  }

  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return 'emailNotConfirmed';
  }

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    message.includes('user already registered') ||
    message.includes('already been registered')
  ) {
    return 'userAlreadyRegistered';
  }

  if (code === 'weak_password' || message.includes('password should be at least')) {
    return 'weakPassword';
  }

  if (
    code === 'same_password' ||
    message.includes('new password should be different')
  ) {
    return 'samePassword';
  }

  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    message.includes('rate limit') ||
    message.includes('too many requests') ||
    message.includes('for security purposes, you can only request this after')
  ) {
    return 'rateLimited';
  }

  if (
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('network request failed')
  ) {
    return 'networkError';
  }

  return 'generic';
}
