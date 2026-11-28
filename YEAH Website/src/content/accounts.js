import { createAuthClient } from 'better-auth/react';

export const accounts = createAuthClient();

export function accountError(error, fallback) {
  if (error?.status === 429) return 'Too many attempts. Wait a moment and try again.';
  if (error?.code === 'EMAIL_NOT_VERIFIED') return 'Verify your email before logging in. You can resend the link below.';
  if (error?.code === 'VERIFICATION_EMAIL_UNAVAILABLE') return 'We could not send the verification email. Try resending it below.';
  if (error?.status >= 500 || error?.code === 'ACCOUNT_SERVICE_UNAVAILABLE') return 'The account service is temporarily unavailable.';
  return fallback;
}
