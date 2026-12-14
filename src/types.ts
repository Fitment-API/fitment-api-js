export type AuthMethod = 'bearer' | 'x-api-token' | 'x-api-key';

export type BatteryTransportType = 'car' | 'moto' | 'truck' | 'boat';

export type BatteryRole =
  | 'main'
  | 'start_stop'
  | 'conventional'
  | 'auxiliary'
  | 'backup'
  | 'other';

export type BatteryPolarity =
  | 'right'
  | 'left'
  | 'right_narrow'
  | 'left_narrow'
  | 'other';

export type BatteryInstallComplexity = 1 | 2 | 3;

export type BatteryInstallComplexityLabel = 'Easy' | 'Complex' | 'Very complex';

export interface BatterySpec {
  id: number;
  sort_order: number;
  role: BatteryRole;
  technology: string | null;
  voltage: number | null;
  capacity_ah: number | null;
  cca_en: number | null;
  length_mm: number | null;
  width_mm: number | null;
  height_mm: number | null;
  size: string | null;
  polarity: BatteryPolarity | null;
  case_size: string | null;
  hold_down: string | null;
  coding_required: boolean | null;
  install_complexity: BatteryInstallComplexity | null;
  install_complexity_label: BatteryInstallComplexityLabel | null;
  units: number;
}

export interface BatteryBrand {
  id: number;
  name: string;
  year_from: number | null;
  year_to: number | null;
}

export interface BatteryModel {
  id: number;
  brand_id: number;
  model_group: string | null;
  name: string;
  chassis_code: string | null;
  year_from: number | null;
  year_to: number | null;
}

export interface BatteryModification {
  transport_type: BatteryTransportType;
  id: number;
  brand: { id: number; name: string };
  model: {
    id: number;
    name: string;
    model_group: string | null;
    chassis_code: string | null;
    year_from: number | null;
    year_to: number | null;
  };
  modification: string;
  power_kw: number | null;
  power_hp: number | null;
  date_from: string | null;
  date_to: string | null;
  year_from: number | null;
  year_to: number | null;
  fuel_type: string | null;
  engine_cc: number | null;
  engine_liters: number | null;
  cylinders: number | null;
  body_type: string | null;
  drive_type: string | null;
  engine_codes: string | null;
  start_stop_type: string | null;
  batteries: BatterySpec[];
}

export type ImageType = 'tire' | 'disk';

export type VehicleKindId = 1 | 2 | 3 | 'car' | 'truck' | 'moto' | number | string;

export type CoverageCategory =
  | 'tires'
  | 'wheels'
  | 'moto-tires'
  | 'wipers'
  | 'batteries'
  | 'lamps'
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
  total_items?: number;
  page?: number;
  pages?: number;
  total_pages?: number;
  limit?: number;
  offset?: number;
  count?: number;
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
