type CookieOpts = { maxAge?: number; expires?: Date; [key: string]: unknown };

/**
 * When "Remember me" is off, auth cookies become browser-session cookies
 * (they disappear when the browser is closed).
 */
export function applyRemember<T extends CookieOpts>(options: T | undefined, remember: boolean): T {
  const opts = { ...(options ?? {}) } as T;
  if (!remember && (opts.maxAge === undefined || opts.maxAge > 0)) {
    delete opts.maxAge;
    delete opts.expires;
  }
  return opts;
}
