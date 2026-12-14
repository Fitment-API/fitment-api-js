import { ConfigurationError } from './errors.js';
import type { AuthMethod, FetchLike, FitmentClientOptions } from './types.js';

export const SDK_VERSION = '1.0.0';
export const DEFAULT_BASE_URL = 'https://api.fitment-api.com';
export const DEMO_KEY = 'fitment_demo_key';

const SUPPORTED_AUTH_METHODS: ReadonlySet<AuthMethod> = new Set([
  'bearer',
  'x-api-token',
  'x-api-key',
]);

const LOCALHOST_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);
const HEADER_CONTROL_CHARS = /[\r\n\0]/;
const HEADER_NAME_PATTERN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

function assertNoControlChars(value: string, fieldName: string): void {
  if (HEADER_CONTROL_CHARS.test(value)) {
    throw new ConfigurationError(
      `${fieldName} must not contain CR, LF, or NUL control characters.`
    );
  }
}

function validateBaseUrl(rawUrl: string, allowInsecureHttp: boolean): string {
  const trimmed = rawUrl.trim();
  if (trimmed === '') {
    return DEFAULT_BASE_URL;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ConfigurationError(`Invalid baseUrl "${trimmed}". Must be a valid URL.`);
  }

  if (parsed.username !== '' || parsed.password !== '') {
    throw new ConfigurationError('baseUrl must not contain embedded credentials.');
  }

  if (parsed.search !== '' || parsed.hash !== '') {
    throw new ConfigurationError('baseUrl must not contain query parameters or fragments.');
  }

  const isHttps = parsed.protocol === 'https:';
  const isHttp = parsed.protocol === 'http:';

  if (!isHttps && !isHttp) {
    throw new ConfigurationError(
      `Unsupported protocol "${parsed.protocol}" in baseUrl. Only https: (or http: for localhost) is allowed.`
    );
  }

  if (isHttp && !allowInsecureHttp && !LOCALHOST_HOSTNAMES.has(parsed.hostname.toLowerCase())) {
    throw new ConfigurationError(
      'Insecure http:// baseUrl is blocked by default for non-localhost hosts to protect your API key. ' +
        'Use https:// or explicitly set allowInsecureHttp: true.'
    );
  }

  return trimmed.replace(/\/+$/, '');
}

function validateNumberRange(
  value: number | undefined,
  defaultValue: number,
  min: number,
  max: number,
  name: string
): number {
  if (value === undefined) {
    return defaultValue;
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new ConfigurationError(
      `${name} must be a finite number between ${min} and ${max}.`
    );
  }
  return Math.floor(value);
}

/**
 * Validated, immutable runtime configuration for FitmentClient.
 * API keys are intentionally redacted from JSON serialization and console inspection.
 */
export class Config {
  public static readonly DEFAULT_BASE_URL = DEFAULT_BASE_URL;
  public static readonly DEMO_KEY = DEMO_KEY;

  readonly #apiKey: string | null;
  public readonly baseUrl: string;
  public readonly origin: string;
  public readonly authMethod: AuthMethod;
  public readonly timeoutMs: number;
  public readonly retryAttempts: number;
  public readonly retryDelayMs: number;
  public readonly maxResponseBytes: number;
  public readonly defaultHeaders: Readonly<Record<string, string>>;
  public readonly fetchImpl?: FetchLike;

  constructor(options: FitmentClientOptions = {}) {
    const rawKey = options.apiKey ?? options.token ?? null;
    if (rawKey !== null) {
      if (typeof rawKey !== 'string') {
        throw new ConfigurationError('apiKey must be a string or null.');
      }
      const trimmedKey = rawKey.trim();
      assertNoControlChars(trimmedKey, 'apiKey');
      this.#apiKey = trimmedKey === '' ? null : trimmedKey;
    } else {
      this.#apiKey = null;
    }

    const allowInsecureHttp = Boolean(options.allowInsecureHttp);
    this.baseUrl = validateBaseUrl(options.baseUrl ?? DEFAULT_BASE_URL, allowInsecureHttp);
    this.origin = new URL(this.baseUrl).origin;

    const authMethod = (options.authMethod ?? 'bearer').toLowerCase() as AuthMethod;
    if (!SUPPORTED_AUTH_METHODS.has(authMethod)) {
      throw new ConfigurationError(
        `Invalid authMethod "${String(options.authMethod)}". Supported methods: "bearer", "x-api-token", "x-api-key".`
      );
    }
    this.authMethod = authMethod;

    this.timeoutMs = validateNumberRange(options.timeoutMs, 30_000, 100, 300_000, 'timeoutMs');
    this.retryAttempts = validateNumberRange(options.retryAttempts, 2, 0, 5, 'retryAttempts');
    this.retryDelayMs = validateNumberRange(options.retryDelayMs, 500, 0, 30_000, 'retryDelayMs');
    this.maxResponseBytes = validateNumberRange(
      options.maxResponseBytes,
      10 * 1024 * 1024,
      1024,
      100 * 1024 * 1024,
      'maxResponseBytes'
    );

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': `Fitment-JS-SDK/${SDK_VERSION} (+https://fitment-api.com)`,
    };

    if (options.headers) {
      for (const [name, value] of Object.entries(options.headers)) {
        if (!HEADER_NAME_PATTERN.test(name)) {
          throw new ConfigurationError(`Invalid HTTP header name "${name}".`);
        }
        if (typeof value !== 'string') {
          throw new ConfigurationError(`HTTP header "${name}" value must be a string.`);
        }
        assertNoControlChars(value, `header "${name}"`);
        headers[name] = value;
      }
    }

    this.defaultHeaders = Object.freeze(headers);
    this.fetchImpl = options.fetch;
  }

  public static demo(options: Omit<FitmentClientOptions, 'apiKey' | 'token'> = {}): Config {
    return new Config({
      ...options,
      apiKey: DEMO_KEY,
    });
  }

  public getApiKey(): string | null {
    return this.#apiKey;
  }

  public hasApiKey(): boolean {
    return this.#apiKey !== null;
  }

  /**
   * Returns a safe, redacted representation without leaking the API key.
   */
  public toJSON(): Record<string, unknown> {
    return {
      baseUrl: this.baseUrl,
      authMethod: this.authMethod,
      apiKey: this.#apiKey ? '[REDACTED]' : null,
      timeoutMs: this.timeoutMs,
      retryAttempts: this.retryAttempts,
      retryDelayMs: this.retryDelayMs,
      maxResponseBytes: this.maxResponseBytes,
    };
  }

  public [Symbol.for('nodejs.util.inspect.custom')](): Record<string, unknown> {
    return this.toJSON();
  }
}
