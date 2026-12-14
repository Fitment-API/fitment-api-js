export type AuthMethod = 'bearer' | 'x-api-token' | 'x-api-key';

export type BatteryTransportType = 'cars' | 'moto' | 'truck' | 'boat';

export type ImageType = 'tire' | 'disk';

export type VehicleKindId = 1 | 2 | 3 | 'car' | 'truck' | 'moto' | number | string;

export type CoverageCategory =
  | 'tires'
  | 'moto-tires'
  | 'wipers'
  | 'batteries'
  | 'lamps'
  | 'images'
  | string;

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit
) => Promise<Response>;

export interface FitmentClientOptions {
  /** API key (passed via HTTP header, never in query string). */
  apiKey?: string | null;
  /** Alias for `apiKey`. */
  token?: string | null;
  /** Base API URL. Defaults to `https://api.fitment-api.com`. */
  baseUrl?: string;
  /**
   * Allow plain `http://` URLs for non-localhost hosts.
   * Defaults to `false` to prevent accidental credential leaks in plaintext.
   */
  allowInsecureHttp?: boolean;
  /** Authentication header method. Defaults to `'bearer'`. */
  authMethod?: AuthMethod;
  /** Request timeout in milliseconds (100..300000). Defaults to `30000`. */
  timeoutMs?: number;
  /** Number of retries on transient network / 429 / 502-504 errors (0..5). Defaults to `2`. */
  retryAttempts?: number;
  /** Base delay between retries in milliseconds (0..30000). Defaults to `500`. */
  retryDelayMs?: number;
  /** Maximum response body size in bytes to protect memory. Defaults to `10_485_760` (10 MB). */
  maxResponseBytes?: number;
  /** Additional default HTTP headers. */
  headers?: Record<string, string>;
  /** Custom Fetch implementation (e.g. for testing or custom proxies). */
  fetch?: FetchLike;
}

export interface RequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

export interface RateLimitInfo {
  readonly limit: number | null;
  readonly remaining: number | null;
  readonly resetTimestamp: number | null;
  readonly resetAt: Date | null;
  readonly cacheStatus: string | null;
  readonly isDemo: boolean;
}

export interface PaginationMeta {
  page?: number;
  limit?: number;
  offset?: number;
  total?: number;
  pages?: number;
  has_more?: boolean;
  [key: string]: unknown;
}

export interface ApiResponse<TData = Record<string, unknown>> {
  readonly data: TData;
  readonly statusCode: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly rateLimit: RateLimitInfo;
}

export interface PaginatedData<TItem = Record<string, unknown>> {
  items?: TItem[];
  meta?: PaginationMeta;
  total?: number;
  page?: number;
  pages?: number;
  limit?: number;
  [key: string]: unknown;
}

export interface PaginateOptions {
  startPage?: number;
  maxPages?: number;
}

export interface ImageBatchItem {
  brand: string;
  model: string;
  type?: ImageType | null;
}

export interface ListOptions {
  q?: string;
  page?: number;
  limit?: number;
  offset?: number;
  [key: string]: QueryValue;
}
