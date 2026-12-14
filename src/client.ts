import { Config } from './config.js';
import { ConfigurationError } from './errors.js';
import { HttpTransport } from './http.js';
import { BatteriesService } from './services/batteries.js';
import { CoverageService } from './services/coverage.js';
import { DiscoveryService } from './services/discovery.js';
import { ImagesService } from './services/images.js';
import { LampsService } from './services/lamps.js';
import { MotoTiresService } from './services/motoTires.js';
import { StatsService } from './services/stats.js';
import { TiresService } from './services/tires.js';
import { WipersService } from './services/wipers.js';
import type {
  ApiResponse,
  FitmentClientOptions,
  PaginatedData,
  PaginateOptions,
  QueryParams,
  RateLimitInfo,
  RequestOptions,
} from './types.js';

/**
 * Official JavaScript / TypeScript client for the Fitment API.
 */
export class FitmentClient {
  public readonly config: Config;
  private readonly transport: HttpTransport;

  private _lastRateLimit: RateLimitInfo | null = null;
  private _lastResponse: ApiResponse<unknown> | null = null;

  private _tires?: TiresService;
  private _motoTires?: MotoTiresService;
  private _wipers?: WipersService;
  private _batteries?: BatteriesService;
  private _lamps?: LampsService;
  private _images?: ImagesService;
  private _coverage?: CoverageService;
  private _stats?: StatsService;
  private _discovery?: DiscoveryService;

  constructor(configOrApiKey?: Config | string | FitmentClientOptions | null) {
    if (configOrApiKey instanceof Config) {
      this.config = configOrApiKey;
    } else if (typeof configOrApiKey === 'string') {
      this.config = new Config({ apiKey: configOrApiKey });
    } else if (configOrApiKey === undefined || configOrApiKey === null) {
      this.config = new Config();
    } else if (typeof configOrApiKey === 'object') {
      this.config = new Config(configOrApiKey);
    } else {
      throw new ConfigurationError(
        'FitmentClient constructor expects a Config instance, an API key string, an options object, or null/undefined.'
      );
    }

    this.transport = new HttpTransport(this.config);
  }

  /**
   * Create a preconfigured client operating in free demo mode (`fitment_demo_key`).
   */
  public static demo(options: Omit<FitmentClientOptions, 'apiKey' | 'token'> = {}): FitmentClient {
    return new FitmentClient(Config.demo(options));
  }

  public get tires(): TiresService {
    return (this._tires ??= new TiresService(this));
  }

  public get motoTires(): MotoTiresService {
    return (this._motoTires ??= new MotoTiresService(this));
  }

  public get wipers(): WipersService {
    return (this._wipers ??= new WipersService(this));
  }

  public get batteries(): BatteriesService {
    return (this._batteries ??= new BatteriesService(this));
  }

  public get lamps(): LampsService {
    return (this._lamps ??= new LampsService(this));
  }

  public get images(): ImagesService {
    return (this._images ??= new ImagesService(this));
  }

  public get coverage(): CoverageService {
    return (this._coverage ??= new CoverageService(this));
  }

  public get stats(): StatsService {
    return (this._stats ??= new StatsService(this));
  }

  public get discovery(): DiscoveryService {
    return (this._discovery ??= new DiscoveryService(this));
  }

  /**
   * Inspect current API key permissions, allowed modules, and remaining quota (`GET /v1/me`).
   */
  public me(options?: RequestOptions): Promise<ApiResponse> {
    return this.discovery.me(options);
  }

  public get lastRateLimit(): RateLimitInfo | null {
    return this._lastRateLimit;
  }

  public get lastResponse(): ApiResponse<unknown> | null {
    return this._lastResponse;
  }

  /**
   * Send a low-level authenticated HTTP request to any Fitment API endpoint.
   */
  public async request<TData = Record<string, unknown>>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    queryParams?: QueryParams,
    body?: unknown,
    options?: RequestOptions
  ): Promise<ApiResponse<TData>> {
    const response = await this.transport.request<TData>(method, path, queryParams, body, options);
    this._lastRateLimit = response.rateLimit;
    this._lastResponse = response;
    return response;
  }

  /**
   * Async generator that transparently iterates through all items across paginated list endpoints.
   */
  public async *paginate<TItem = Record<string, unknown>>(
    fetcher: (page: number) => Promise<ApiResponse<PaginatedData<TItem>>>,
    options: PaginateOptions = {}
  ): AsyncGenerator<TItem, void, unknown> {
    const startPage = Math.max(1, Math.floor(options.startPage ?? 1));
    const maxPages =
      options.maxPages !== undefined ? Math.max(1, Math.floor(options.maxPages)) : null;

    let currentPage = startPage;
    let fetchedPages = 0;

    while (true) {
      if (maxPages !== null && fetchedPages >= maxPages) {
        break;
      }

      const response = await fetcher(currentPage);
      fetchedPages++;

      const data = response.data;
      const items = Array.isArray(data?.items) ? data.items : [];
      if (items.length === 0) {
        break;
      }

      for (const item of items) {
        yield item;
      }

      const meta = data.meta;
      const totalPages = meta?.pages ?? data.total_pages ?? data.pages;
      if (typeof totalPages === 'number' && currentPage >= totalPages) {
        break;
      }
      if (meta?.has_more === false) {
        break;
      }

      const total = meta?.total ?? data.total_items ?? data.total;
      const limit = meta?.limit ?? data.limit;
      if (typeof total === 'number' && typeof limit === 'number' && limit > 0) {
        if (currentPage * limit >= total) {
          break;
        }
      } else if (totalPages === undefined && meta?.has_more === undefined) {
        // Avoid infinite loops if endpoint does not expose pagination metadata
        break;
      }

      currentPage++;
    }
  }

  public toJSON(): Record<string, unknown> {
    return { config: this.config.toJSON() };
  }

  public [Symbol.for('nodejs.util.inspect.custom')](): Record<string, unknown> {
    return this.toJSON();
  }
}
