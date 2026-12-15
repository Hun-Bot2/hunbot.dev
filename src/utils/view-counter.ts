const MAX_VIEW_SLUG_LENGTH = 180;
const MAX_CLIENT_ID_LENGTH = 96;
const MAX_ENCODED_CLIENT_ID_LENGTH = 160;
const VIEW_SLUG_PATTERN = /^(ko|jp|en)\/[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*$/u;
const IPV4_PATTERN = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6_PATTERN = /^[0-9a-f:]{2,45}$/i;

export const VIEW_RATE_LIMIT_WINDOW_SECONDS = 60;
export const VIEW_RATE_LIMIT_MAX_REQUESTS = 30;

/**
 * Redis key namespace for the deployment this code is running in.
 *
 * A Vercel preview can run the view-count route against production's Redis when
 * both environments share credentials. Use separate key prefixes so a preview
 * visit cannot increment a production count.
 *
 * Production keeps the bare, historical prefixes, so no existing key is migrated. Every
 * other Vercel environment writes under its own namespace and can never touch a key
 * production reads. An unset value means this is not a Vercel deployment at all — local
 * dev and the test runner — where `views.ts` already refuses to count, so reads there stay
 * on the historical keys and behaviour is unchanged.
 *
 * This guard lives in code rather than in environment-variable scoping because a dashboard
 * checkbox can be unticked later without leaving a trace in the repository. `views.ts`
 * already skipped counting on localhost; that was the same intent applied to the one
 * environment that never deploys.
 */
export function getDeploymentKeyNamespace(
  env: string | undefined = process.env.VERCEL_ENV,
): string {
  if (env === undefined || env === 'production') return '';
  return `${env}:`;
}

export function isValidViewSlug(slug: string | null): slug is string {
  return Boolean(
    slug &&
    slug.length <= MAX_VIEW_SLUG_LENGTH &&
    VIEW_SLUG_PATTERN.test(slug)
  );
}

export function getPageviewsKey(slug: string): string {
  if (!isValidViewSlug(slug)) {
    throw new Error('Invalid view slug');
  }

  return `${getDeploymentKeyNamespace()}pageviews:${slug}`;
}

export function getViewHistoryKey(clientId: string, slug: string): string {
  if (!isValidViewSlug(slug)) {
    throw new Error('Invalid view slug');
  }

  return `${getDeploymentKeyNamespace()}history:${encodeClientId(clientId)}:${slug}`;
}

export function getViewRateLimitKey(clientId: string): string {
  return `${getDeploymentKeyNamespace()}ratelimit:views:${encodeClientId(clientId)}`;
}

export function getViewClientId(forwardedFor: string | null): string {
  const candidate = forwardedFor?.split(',')[0]?.trim() ?? '';

  if (isIpLike(candidate)) {
    return candidate.slice(0, MAX_CLIENT_ID_LENGTH);
  }

  return 'unknown-client';
}

function encodeClientId(clientId: string): string {
  return encodeURIComponent(getViewClientId(clientId)).slice(0, MAX_ENCODED_CLIENT_ID_LENGTH);
}

function isIpLike(value: string): boolean {
  if (!value || value.length > MAX_CLIENT_ID_LENGTH || /[\s/?#\\]/.test(value)) {
    return false;
  }

  if (IPV4_PATTERN.test(value)) {
    return value.split('.').every((part) => Number(part) >= 0 && Number(part) <= 255);
  }

  return value.includes(':') && IPV6_PATTERN.test(value);
}
