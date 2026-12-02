import { corsOptions, parseOrigins } from './cors';

describe('parseOrigins', () => {
  it('splits a comma-separated list, trims spaces and trailing slashes, drops blanks', () => {
    expect(parseOrigins(' https://a.vercel.app/ , http://localhost:5173,, ')).toEqual(['https://a.vercel.app', 'http://localhost:5173']);
  });

  it('gives an empty list when nothing is set', () => {
    expect(parseOrigins(undefined)).toEqual([]);
    expect(parseOrigins('')).toEqual([]);
  });
});

describe('corsOptions', () => {
  it('allows every origin when CORS_ORIGINS is not set (local development)', () => {
    expect(corsOptions(undefined)).toEqual({ origin: true });
  });

  it('allows only the listed websites, and requests that have no Origin header', () => {
    const options = corsOptions('https://a.vercel.app') as { origin: (o: string | undefined, cb: (e: Error | null, allow?: boolean) => void) => void };
    const ask = (origin: string | undefined) => {
      let answer: boolean | undefined;
      options.origin(origin, (_error, allow) => {
        answer = allow;
      });
      return answer;
    };
    expect(ask('https://a.vercel.app')).toBe(true);
    expect(ask('https://evil.example')).toBe(false);
    expect(ask(undefined)).toBe(true);
  });
});
