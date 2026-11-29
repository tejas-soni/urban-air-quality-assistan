import { beforeEach, describe, it, expect } from 'vitest';
import { GET } from '@/app/api/aqi/route';
import { aqiRateLimiter } from '@/lib/agents/rateLimit';

describe('GET /api/aqi', () => {
  beforeEach(() => {
    aqiRateLimiter.clear();
  });
  it('returns cached/baseline AQI reading for a valid city and default fallback', async () => {
    const req = new Request('http://localhost/api/aqi?city=New+Delhi');
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.city).toBe('New Delhi');
    expect(body.aqi).toBeGreaterThan(0);
    expect(body.providersUsed.length).toBeGreaterThanOrEqual(1);

    const defRes = await GET(new Request('http://localhost/api/aqi'));
    expect(defRes.status).toBe(200);
    expect((await defRes.json()).city).toBe('New Delhi');
  });

  it('rejects invalid city parameters with 400', async () => {
    const req = new Request('http://localhost/api/aqi?city=X');
    const res = await GET(req);
    expect(res.status).toBe(400);
    const badChars = await GET(new Request('http://localhost/api/aqi?city=@@@'));
    expect(badChars.status).toBe(400);
  });

  it('throttles bursts above 60 requests per IP with 429 while validating invalid cities as 400', async () => {
    const headers = { 'x-forwarded-for': '203.0.113.55' };
    for (let i = 0; i < 60; i += 1) {
      const ok = await GET(new Request('http://localhost/api/aqi?city=London', { headers }));
      expect(ok.status).toBe(200);
    }

    const blocked = await GET(new Request('http://localhost/api/aqi?city=London', { headers }));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(blocked.headers.get('Cache-Control')).toBe('no-store');

    const invalid = await GET(new Request('http://localhost/api/aqi?city=X', { headers }));
    expect(invalid.status).toBe(400);
  });
});
