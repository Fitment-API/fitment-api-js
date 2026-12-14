import { describe, expect, it, vi } from 'vitest';
import {
  AuthenticationError,
  Config,
  ConfigurationError,
  FitmentClient,
  NetworkError,
  NotFoundError,
  RateLimitExceededError,
  ServerError,
  TimeoutError,
  ValidationError,
} from '../src/index.js';
import type { FetchLike } from '../src/index.js';

function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });
}

describe('Config & Security guarantees', () => {
  it('blocks insecure http:// for non-localhost hosts by default', () => {
    expect(() => new Config({ baseUrl: 'http://api.example.com' })).toThrow(ConfigurationError);
  });

  it('allows http:// for localhost and explicit opt-in', () => {
    const localCfg = new Config({ baseUrl: 'http://localhost:8080/api' });
    expect(localCfg.baseUrl).toBe('http://localhost:8080/api');

    const optInCfg = new Config({
      baseUrl: 'http://internal.api.local',
      allowInsecureHttp: true,
    });
    expect(optInCfg.baseUrl).toBe('http://internal.api.local');
  });

  it('rejects embedded credentials and query params in baseUrl', () => {
    expect(() => new Config({ baseUrl: 'https://user:pass@api.fitment-api.com' })).toThrow(
      ConfigurationError
    );
    expect(() => new Config({ baseUrl: 'https://api.fitment-api.com?foo=bar' })).toThrow(
      ConfigurationError
    );
  });

  it('rejects CR/LF/NUL injection in API key and custom headers', () => {
    expect(() => new Config({ apiKey: 'fit_live_abc\r\nX-Injected: 1' })).toThrow(
      ConfigurationError
    );
    expect(
      () => new Config({ headers: { 'X-Custom': 'ok\nEvil: 1' } })
    ).toThrow(ConfigurationError);
    expect(
      () => new Config({ headers: { 'Bad Header': 'value' } })
    ).toThrow(ConfigurationError);
  });

  it('redacts API key in JSON.stringify', () => {
    const client = new FitmentClient('fit_live_super_secret_12345');
    const serialized = JSON.stringify(client);
    expect(serialized).not.toContain('fit_live_super_secret_12345');
    expect(serialized).toContain('[REDACTED]');
  });

  it('rejects path traversal segments', () => {
    const mockFetch = vi.fn();
    const client = new FitmentClient({ apiKey: 'fit_test', fetch: mockFetch });
    expect(() => client.tires.brand('..')).toThrow(ConfigurationError);
    expect(() => client.tires.brand('1/../../me')).toThrow(ConfigurationError);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('refuses cross-origin redirects without retrying to protect API credentials', async () => {
    const mockFetch: FetchLike = vi.fn(async () => {
      return new Response(null, {
        status: 302,
        headers: { Location: 'https://evil.example.com/steal' },
      });
    });

    const client = new FitmentClient({
      apiKey: 'fit_live_secret',
      retryAttempts: 3,
      retryDelayMs: 1,
      fetch: mockFetch,
    });

    await expect(client.me()).rejects.toThrow(NetworkError);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('rejects oversized responses without retrying', async () => {
    const bigPayload = 'x'.repeat(2048);
    const mockFetch: FetchLike = vi.fn(async () => {
      return new Response(bigPayload, {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const client = new FitmentClient({
      apiKey: 'fit_live_secret',
      maxResponseBytes: 1024,
      retryAttempts: 3,
      retryDelayMs: 1,
      fetch: mockFetch,
    });

    await expect(client.me()).rejects.toThrow(NetworkError);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('validates per-request headers, timeoutMs, path control chars, and prevents auth header spoofing', async () => {
    const calls: Array<{ headers: Record<string, string> }> = [];
    const mockFetch: FetchLike = vi.fn(async (_input, init) => {
      calls.push({ headers: (init?.headers as Record<string, string>) ?? {} });
      return jsonResponse({ ok: true });
    });

    const client = new FitmentClient({ apiKey: 'fit_real_key', retryAttempts: 0, fetch: mockFetch });

    await expect(
      client.me({ headers: { 'X-Custom': 'ok\r\nEvil: 1' } })
    ).rejects.toThrow(ConfigurationError);
    await expect(
      client.me({ headers: { 'Bad Header': 'value' } })
    ).rejects.toThrow(ConfigurationError);
    await expect(client.me({ timeoutMs: 0 })).rejects.toThrow(ConfigurationError);
    await expect(client.me({ timeoutMs: Number.NaN })).rejects.toThrow(ConfigurationError);
    await expect(client.request('GET', '/v1/me\r\nX-Injected: 1')).rejects.toThrow(ConfigurationError);
    expect(() => client.tires.brand(Number.NaN)).toThrow(ConfigurationError);
    expect(mockFetch).not.toHaveBeenCalled();

    // Lowercase per-request authorization header must not duplicate or override SDK auth header
    await client.me({ headers: { authorization: 'Bearer spoofed' } });
    expect(calls[0]?.headers['Authorization']).toBe('Bearer fit_real_key');
    expect(calls[0]?.headers['authorization']).toBeUndefined();
  });

  it('never puts API key in query string and supports all 3 header auth methods', async () => {
    const calls: Array<{ url: string; headers: Record<string, string> }> = [];
    const mockFetch: FetchLike = vi.fn(async (input, init) => {
      calls.push({
        url: String(input),
        headers: (init?.headers as Record<string, string>) ?? {},
      });
      return jsonResponse({ ok: true });
    });

    const c1 = new FitmentClient({ apiKey: 'k1', authMethod: 'bearer', fetch: mockFetch });
    const c2 = new FitmentClient({ apiKey: 'k2', authMethod: 'x-api-token', fetch: mockFetch });
    const c3 = new FitmentClient({ apiKey: 'k3', authMethod: 'x-api-key', fetch: mockFetch });

    await c1.me();
    await c2.me();
    await c3.me();

    expect(calls[0]?.url).not.toContain('k1');
    expect(calls[0]?.headers['Authorization']).toBe('Bearer k1');
    expect(calls[1]?.headers['X-Api-Token']).toBe('k2');
    expect(calls[2]?.headers['X-Api-Key']).toBe('k3');
  });
});

describe('Reliability, Error Mapping & Retries', () => {
  it('retries on 503 and succeeds on subsequent attempt', async () => {
    let count = 0;
    const mockFetch: FetchLike = vi.fn(async () => {
      count++;
      if (count < 3) {
        return jsonResponse({ error: 'Temporary outage' }, 503);
      }
      return jsonResponse({ items: [{ id: 1, name: 'BMW' }] }, 200, {
        'X-RateLimit-Limit': '100',
        'X-RateLimit-Remaining': '99',
        'X-RateLimit-Reset': '1700000000',
        'X-Cache': 'HIT',
      });
    });

    const client = new FitmentClient({
      apiKey: 'fit_test',
      retryAttempts: 2,
      retryDelayMs: 1,
      fetch: mockFetch,
    });

    const res = await client.tires.brands();
    expect(count).toBe(3);
    expect(res.statusCode).toBe(200);
    expect(res.rateLimit.limit).toBe(100);
    expect(res.rateLimit.remaining).toBe(99);
    expect(res.rateLimit.cacheStatus).toBe('HIT');
    expect(client.lastRateLimit?.remaining).toBe(99);
  });

  it('does NOT retry on 401/404/400 errors and throws typed exceptions', async () => {
    const makeClient = (status: number, body: unknown, headers: Record<string, string> = {}) => {
      const mockFetch: FetchLike = vi.fn(async () => jsonResponse(body, status, headers));
      return {
        mockFetch,
        client: new FitmentClient({
          apiKey: 'fit_test',
          retryAttempts: 3,
          retryDelayMs: 1,
          fetch: mockFetch,
        }),
      };
    };

    const c401 = makeClient(401, { error: { message: 'Invalid token' } });
    await expect(c401.client.me()).rejects.toThrow(AuthenticationError);
    expect(c401.mockFetch).toHaveBeenCalledTimes(1);

    const c404 = makeClient(404, { error: 'Not found' });
    await expect(c404.client.tires.brand(999999)).rejects.toThrow(NotFoundError);
    expect(c404.mockFetch).toHaveBeenCalledTimes(1);

    const c400 = makeClient(400, {
      error: { message: 'Invalid params', errors: { size: ['Required'] } },
    });
    await expect(c400.client.tires.searchByTireSize({})).rejects.toThrow(ValidationError);
    expect(c400.mockFetch).toHaveBeenCalledTimes(1);

    const c429 = makeClient(
      429,
      { error: 'Rate limit exceeded' },
      { 'X-RateLimit-Limit': '100', 'X-RateLimit-Remaining': '0', 'Retry-After': '0' }
    );
    await expect(c429.client.me()).rejects.toThrow(RateLimitExceededError);
    expect(c429.mockFetch).toHaveBeenCalledTimes(4); // 1 initial + 3 retries

    const c500 = makeClient(500, { error: 'Internal error' });
    await expect(c500.client.me()).rejects.toThrow(ServerError);
    expect(c500.mockFetch).toHaveBeenCalledTimes(1); // 500 is not in 502/503/504
  });

  it('throws TimeoutError when fetch exceeds timeoutMs', async () => {
    const mockFetch: FetchLike = vi.fn((_url, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });

    const client = new FitmentClient({
      apiKey: 'fit_test',
      timeoutMs: 100,
      retryAttempts: 0,
      fetch: mockFetch,
    });

    await expect(client.me()).rejects.toThrow(TimeoutError);
  });

  it('auto-paginates across multiple pages', async () => {
    const mockFetch: FetchLike = vi.fn(async (input) => {
      const url = new URL(String(input));
      const page = Number(url.searchParams.get('page') ?? '1');
      return jsonResponse({
        items: [{ id: page * 10 + 1 }, { id: page * 10 + 2 }],
        meta: { page, pages: 3, total: 6, limit: 2 },
      });
    });

    const client = FitmentClient.demo({ fetch: mockFetch });
    const collected: Array<Record<string, unknown>> = [];

    for await (const item of client.paginate((page) =>
      client.tires.brands({ page, limit: 2 })
    )) {
      collected.push(item);
    }

    expect(collected).toEqual([
      { id: 11 },
      { id: 12 },
      { id: 21 },
      { id: 22 },
      { id: 31 },
      { id: 32 },
    ]);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('auto-paginates across multiple pages using OpenAPI flat pagination fields', async () => {
    const mockFetch: FetchLike = vi.fn(async (input) => {
      const url = new URL(String(input));
      const page = Number(url.searchParams.get('page') ?? '1');
      return jsonResponse({
        page,
        limit: 2,
        offset: (page - 1) * 2,
        total_items: 4,
        total_pages: 2,
        count: 2,
        items: [{ id: page * 10 + 1 }, { id: page * 10 + 2 }],
      });
    });

    const client = FitmentClient.demo({ fetch: mockFetch });
    const collected: Array<{ id: number }> = [];

    for await (const item of client.paginate<{ id: number }>((page) =>
      client.batteries.car.brands({ page, limit: 2 })
    )) {
      collected.push(item);
    }

    expect(collected).toEqual([{ id: 11 }, { id: 12 }, { id: 21 }, { id: 22 }]);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
