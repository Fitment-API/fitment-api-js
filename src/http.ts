import type { Config } from './config.js';
import {
  AuthenticationError,
  ConfigurationError,
  FitmentApiError,
  NetworkError,
  NotFoundError,
  RateLimitExceededError,
  ServerError,
  TimeoutError,
  ValidationError,
} from './errors.js';
import type {
  ApiResponse,
  FetchLike,
  QueryParams,
  RateLimitInfo,
  RequestOptions,
} from './types.js';

const RETRYABLE_STATUS_CODES = new Set([429, 502, 503, 504]);
const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 3;
const MAX_RETRY_AFTER_MS = 60_000;
const CONTROL_CHAR_PATTERN = /[\r\n\0]/;
const HEADER_NAME_PATTERN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const MIN_TIMEOUT_MS = 100;
const MAX_TIMEOUT_MS = 300_000;

/**
 * Safely validates and URL-encodes a single path segment to prevent path traversal or injection.
 */
export function encodePathSegment(value: string | number, paramName: string): string {
  if (value === null || value === undefined) {
    throw new ConfigurationError(`Invalid path parameter "${paramName}": value cannot be null or undefined.`);
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new ConfigurationError(`Invalid path parameter "${paramName}": numeric value must be finite.`);
  }
  const str = String(value).trim();
  if (str === '' || str === '.' || str === '..') {
    throw new ConfigurationError(`Invalid path parameter "${paramName}": value cannot be empty or traversal segment.`);
  }
  if (CONTROL_CHAR_PATTERN.test(str) || str.includes('/') || str.includes('\\')) {
    throw new ConfigurationError(
      `Invalid path parameter "${paramName}": value must not contain slashes or control characters.`
    );
  }
  return encodeURIComponent(str);
}

/**
 * Builds an absolute request URL with RFC 3986 query encoding.
 */
export function buildUrl(baseUrl: string, path: string, queryParams?: QueryParams): string {
  if (typeof path !== 'string' || CONTROL_CHAR_PATTERN.test(path)) {
    throw new ConfigurationError('Request path must be a string without CR, LF, or NUL control characters.');
  }
  const cleanPath = '/' + path.replace(/^\/+/, '');
  let url = baseUrl + cleanPath;

  if (queryParams) {
    const parts: string[] = [];
    for (const [key, value] of Object.entries(queryParams)) {
      if (value === undefined || value === null || value === '') {
        continue;
      }
      const serialized = typeof value === 'boolean' ? (value ? '1' : '0') : String(value);
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(serialized)}`);
    }
    if (parts.length > 0) {
      url += (url.includes('?') ? '&' : '?') + parts.join('&');
    }
  }

  return url;
}

function normalizeHeaders(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  headers.forEach((value, key) => {
    result[key.toLowerCase()] = value;
  });
  return Object.freeze(result);
}

function parseOptionalInt(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') {
    return null;
  }
  const num = Number.parseInt(value, 10);
  return Number.isFinite(num) ? num : null;
}

function parseRetryAfterSeconds(headers: Readonly<Record<string, string>>): number | null {
  const raw = headers['retry-after'];
  if (!raw) {
    return null;
  }
  const numeric = Number.parseInt(raw, 10);
  if (Number.isFinite(numeric) && numeric >= 0) {
    return numeric;
  }
  const dateMs = Date.parse(raw);
  if (Number.isFinite(dateMs)) {
    return Math.max(0, Math.ceil((dateMs - Date.now()) / 1000));
  }
  return null;
}

export function parseRateLimit(
  headers: Readonly<Record<string, string>>,
  data: Record<string, unknown>
): RateLimitInfo {
  const limit = parseOptionalInt(headers['x-ratelimit-limit']);
  const remaining = parseOptionalInt(headers['x-ratelimit-remaining']);
  const resetTimestamp = parseOptionalInt(headers['x-ratelimit-reset']);
  const cacheStatus = headers['x-cache'] ?? null;

  const demoHeader = headers['x-demo-mode'];
  const isDemo =
    demoHeader === '1' ||
    demoHeader === 'true' ||
    data['demo_mode'] === true ||
    data['demo_mode'] === 1;

  return Object.freeze({
    limit,
    remaining,
    resetTimestamp,
    resetAt: resetTimestamp !== null ? new Date(resetTimestamp * 1000) : null,
    cacheStatus,
    isDemo,
  });
}

function extractErrorMessage(
  statusCode: number,
  data: Record<string, unknown>
): { message: string; validationErrors: Record<string, unknown> | unknown[] } {
  let message = `API request failed with HTTP status ${statusCode}`;
  let validationErrors: Record<string, unknown> | unknown[] = [];

  const errField = data['error'];
  if (errField && typeof errField === 'object' && !Array.isArray(errField)) {
    const errObj = errField as Record<string, unknown>;
    if (typeof errObj['message'] === 'string' && errObj['message'].trim() !== '') {
      message = errObj['message'];
    }
    if (errObj['errors'] && typeof errObj['errors'] === 'object') {
      validationErrors = errObj['errors'] as Record<string, unknown> | unknown[];
    }
  } else if (typeof errField === 'string' && errField.trim() !== '') {
    message = errField;
  } else if (typeof data['message'] === 'string' && data['message'].trim() !== '') {
    message = data['message'];
  }

  return { message, validationErrors };
}

async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  const contentLength = parseOptionalInt(response.headers.get('content-length') ?? undefined);
  if (contentLength !== null && contentLength > maxBytes) {
    void response.body?.cancel().catch(() => {});
    throw new NetworkError(
      `Response size (${contentLength} bytes) exceeds configured maxResponseBytes (${maxBytes} bytes).`,
      { retryable: false }
    );
  }

  if (!response.body) {
    return '';
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel();
          throw new NetworkError(
            `Response body exceeded configured maxResponseBytes (${maxBytes} bytes).`,
            { retryable: false }
          );
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8').decode(combined);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new NetworkError('Request was aborted.', { cause: signal.reason }));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new NetworkError('Request was aborted.', { cause: signal?.reason }));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function computeBackoffMs(attempt: number, baseDelayMs: number, retryAfterSec: number | null): number {
  if (retryAfterSec !== null) {
    return Math.min(retryAfterSec * 1000, MAX_RETRY_AFTER_MS);
  }
  if (baseDelayMs <= 0) {
    return 0;
  }
  const exponential = baseDelayMs * Math.pow(2, attempt - 1);
  // Add up to 25% jitter to avoid thundering-herd retries
  const jitter = Math.floor(Math.random() * Math.max(1, exponential * 0.25));
  return Math.min(exponential + jitter, MAX_RETRY_AFTER_MS);
}

function setHeaderCaseInsensitive(
  headers: Record<string, string>,
  name: string,
  value: string
): void {
  const target = name.toLowerCase();
  for (const existingKey of Object.keys(headers)) {
    if (existingKey.toLowerCase() === target) {
      delete headers[existingKey];
    }
  }
  headers[name] = value;
}

function removeHeaderCaseInsensitive(headers: Record<string, string>, name: string): void {
  const target = name.toLowerCase();
  for (const existingKey of Object.keys(headers)) {
    if (existingKey.toLowerCase() === target) {
      delete headers[existingKey];
    }
  }
}

function validateRequestHeaders(rawHeaders: Record<string, string>): Record<string, string> {
  const validated: Record<string, string> = {};
  for (const [name, value] of Object.entries(rawHeaders)) {
    if (!HEADER_NAME_PATTERN.test(name)) {
      throw new ConfigurationError(`Invalid HTTP header name "${name}".`);
    }
    if (typeof value !== 'string') {
      throw new ConfigurationError(`HTTP header "${name}" value must be a string.`);
    }
    if (CONTROL_CHAR_PATTERN.test(value)) {
      throw new ConfigurationError(
        `header "${name}" must not contain CR, LF, or NUL control characters.`
      );
    }
    setHeaderCaseInsensitive(validated, name, value);
  }
  return validated;
}

function validateRequestTimeout(timeoutMs: number | undefined, fallbackMs: number): number {
  if (timeoutMs === undefined) {
    return fallbackMs;
  }
  if (
    typeof timeoutMs !== 'number' ||
    !Number.isFinite(timeoutMs) ||
    timeoutMs < MIN_TIMEOUT_MS ||
    timeoutMs > MAX_TIMEOUT_MS
  ) {
    throw new ConfigurationError(
      `timeoutMs must be a finite number between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS}.`
    );
  }
  return Math.floor(timeoutMs);
}

export class HttpTransport {
  private readonly config: Config;
  private readonly fetchFn: FetchLike;

  constructor(config: Config) {
    this.config = config;
    const resolvedFetch = config.fetchImpl ?? globalThis.fetch;
    if (typeof resolvedFetch !== 'function') {
      throw new ConfigurationError(
        'Global fetch is not available in this runtime. Upgrade to Node.js 18+ or pass a custom `fetch` implementation.'
      );
    }
    this.fetchFn = resolvedFetch;
  }

  public async request<TData = Record<string, unknown>>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    queryParams?: QueryParams,
    body?: unknown,
    options?: RequestOptions
  ): Promise<ApiResponse<TData>> {
    const url = buildUrl(this.config.baseUrl, path, queryParams);
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      throw new ConfigurationError(`Invalid request URL constructed for path "${path}".`);
    }
    if (parsedUrl.origin !== this.config.origin) {
      throw new ConfigurationError(
        `Refused request targeting unexpected origin "${parsedUrl.origin}" (expected "${this.config.origin}").`
      );
    }

    const headers: Record<string, string> = {
      ...this.config.defaultHeaders,
    };

    if (options?.headers) {
      const validatedOverrides = validateRequestHeaders(options.headers);
      for (const [name, value] of Object.entries(validatedOverrides)) {
        setHeaderCaseInsensitive(headers, name, value);
      }
    }

    // Apply authentication strictly via HTTP header (never query string)
    const apiKey = this.config.getApiKey();
    if (apiKey !== null) {
      if (this.config.authMethod === 'x-api-token') {
        setHeaderCaseInsensitive(headers, 'X-Api-Token', apiKey);
      } else if (this.config.authMethod === 'x-api-key') {
        setHeaderCaseInsensitive(headers, 'X-Api-Key', apiKey);
      } else {
        setHeaderCaseInsensitive(headers, 'Authorization', `Bearer ${apiKey}`);
      }
    }

    let serializedBody: string | undefined;
    if (body !== undefined && body !== null) {
      serializedBody = typeof body === 'string' ? body : JSON.stringify(body);
      setHeaderCaseInsensitive(headers, 'Content-Type', 'application/json; charset=utf-8');
    }

    const timeoutMs = validateRequestTimeout(options?.timeoutMs, this.config.timeoutMs);
    const maxAttempts = 1 + this.config.retryAttempts;
    let attempt = 0;

    while (true) {
      attempt++;
      try {
        const rawResponse = await this.executeWithSafeRedirects(
          method,
          url,
          headers,
          serializedBody,
          timeoutMs,
          options?.signal
        );

        const responseHeaders = normalizeHeaders(rawResponse.headers);
        const rawText = await readBoundedText(rawResponse, this.config.maxResponseBytes);

        let parsedData: Record<string, unknown> = {};
        if (rawText.trim() !== '') {
          try {
            const parsed: unknown = JSON.parse(rawText);
            if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
              parsedData = parsed as Record<string, unknown>;
            } else {
              parsedData = { data: parsed };
            }
          } catch {
            // Keep empty object if server/proxy returned non-JSON (e.g., 502 HTML page)
            parsedData = {};
          }
        }

        const rateLimit = parseRateLimit(responseHeaders, parsedData);

        if (rawResponse.status >= 200 && rawResponse.status < 300) {
          return {
            data: parsedData as TData,
            statusCode: rawResponse.status,
            headers: responseHeaders,
            rateLimit,
          };
        }

        const retryAfterSec = parseRetryAfterSeconds(responseHeaders);
        if (RETRYABLE_STATUS_CODES.has(rawResponse.status) && attempt < maxAttempts) {
          const delayMs = computeBackoffMs(attempt, this.config.retryDelayMs, retryAfterSec);
          await sleep(delayMs, options?.signal);
          continue;
        }

        this.throwApiError(rawResponse.status, rawText, parsedData, responseHeaders, rateLimit, retryAfterSec);
      } catch (err) {
        if (err instanceof FitmentApiError || err instanceof ConfigurationError) {
          throw err;
        }
        if (options?.signal?.aborted) {
          throw err instanceof NetworkError
            ? err
            : new NetworkError('Request was aborted.', { cause: err });
        }
        const networkError =
          err instanceof NetworkError
            ? err
            : new NetworkError(
                err instanceof Error ? err.message : 'Network request failed.',
                { cause: err }
              );

        if (networkError.retryable && attempt < maxAttempts) {
          const delayMs = computeBackoffMs(attempt, this.config.retryDelayMs, null);
          await sleep(delayMs, options?.signal);
          continue;
        }
        throw networkError;
      }
    }
  }

  /**
   * Executes fetch with `redirect: 'manual'` so credentials are NEVER forwarded to a different origin.
   */
  private async executeWithSafeRedirects(
    method: string,
    initialUrl: string,
    headers: Record<string, string>,
    body: string | undefined,
    timeoutMs: number,
    externalSignal?: AbortSignal
  ): Promise<Response> {
    let currentUrl = initialUrl;
    let currentMethod = method;
    let currentBody = body;
    let currentHeaders = headers;

    for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount++) {
      const response = await this.fetchWithTimeout(
        currentUrl,
        {
          method: currentMethod,
          headers: currentHeaders,
          body: currentBody,
          redirect: 'manual',
        },
        timeoutMs,
        externalSignal
      );

      if (!REDIRECT_STATUS_CODES.has(response.status)) {
        return response;
      }

      const location = response.headers.get('location');
      if (!location) {
        return response;
      }

      void response.body?.cancel().catch(() => {});

      const targetUrl = new URL(location, currentUrl);
      if (targetUrl.origin !== this.config.origin) {
        throw new NetworkError(
          `Refused cross-origin redirect from "${this.config.origin}" to "${targetUrl.origin}" to protect API credentials.`,
          { retryable: false }
        );
      }

      if (
        response.status === 303 ||
        ((response.status === 301 || response.status === 302) && currentMethod === 'POST')
      ) {
        currentMethod = 'GET';
        currentBody = undefined;
        currentHeaders = { ...currentHeaders };
        removeHeaderCaseInsensitive(currentHeaders, 'Content-Type');
      }
      currentUrl = targetUrl.toString();
    }

    throw new NetworkError(`Exceeded maximum redirects (${MAX_REDIRECTS}).`, { retryable: false });
  }

  private async fetchWithTimeout(
    url: string,
    init: RequestInit,
    timeoutMs: number,
    externalSignal?: AbortSignal
  ): Promise<Response> {
    if (externalSignal?.aborted) {
      throw new NetworkError('Request was aborted.', { cause: externalSignal.reason });
    }

    const controller = new AbortController();
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    const onExternalAbort = () => controller.abort();
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      return await this.fetchFn(url, {
        ...init,
        signal: controller.signal,
      });
    } catch (err) {
      if (timedOut) {
        throw new TimeoutError(`Request timed out after ${timeoutMs}ms.`, timeoutMs, { cause: err });
      }
      if (externalSignal?.aborted) {
        throw new NetworkError('Request was aborted.', { cause: externalSignal.reason ?? err });
      }
      throw new NetworkError(
        err instanceof Error ? `Network error: ${err.message}` : 'Network error.',
        { cause: err }
      );
    } finally {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  }

  private throwApiError(
    statusCode: number,
    rawBody: string,
    data: Record<string, unknown>,
    headers: Readonly<Record<string, string>>,
    rateLimit: RateLimitInfo,
    retryAfterSeconds: number | null
  ): never {
    const { message, validationErrors } = extractErrorMessage(statusCode, data);
    const details = { statusCode, rawBody, data, headers, rateLimit };

    if (statusCode === 401 || statusCode === 403) {
      throw new AuthenticationError(message, details);
    }
    if (statusCode === 429) {
      throw new RateLimitExceededError(message, details, retryAfterSeconds);
    }
    if (statusCode === 404) {
      throw new NotFoundError(message, details);
    }
    if (statusCode === 400 || statusCode === 422) {
      throw new ValidationError(message, details, validationErrors);
    }
    if (statusCode >= 500) {
      throw new ServerError(message, details);
    }
    throw new FitmentApiError(message, details);
  }
}
