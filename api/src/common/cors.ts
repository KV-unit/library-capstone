// CORS_ORIGINS is a comma-separated list of the website addresses allowed to call the API,
// e.g. "https://library-client.vercel.app,http://localhost:5173".
// When it is not set (local development), every origin is allowed. In production, set it.
export function parseOrigins(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
}

export function corsOptions(value: string | undefined) {
  const allowed = parseOrigins(value);
  if (allowed.length === 0) return { origin: true };
  return {
    origin: (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) => {
      // No Origin header: a tool such as curl or Postman, not a browser page. Let it through.
      if (!origin || allowed.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
  };
}
