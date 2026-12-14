import { ConfigurationError } from '../errors.js';
import type {
  ApiResponse,
  ImageBatchItem,
  ImageType,
  ListOptions,
  PaginatedData,
  QueryParams,
  RequestOptions,
} from '../types.js';
import { BaseService } from './base.js';

export const MAX_BATCH_ITEMS = 50;

export interface ImagesProductsCriteria extends ListOptions {
  brand?: string;
  brand_like?: string;
  model?: string;
  model_like?: string;
  type?: ImageType;
  extension?: string;
  min_width?: number;
  min_height?: number;
}

/**
 * Service for Product Images API (`/v1/images`) for tires and wheels.
 */
export class ImagesService extends BaseService {
  protected readonly prefix = '/v1/images';

  public info(options?: RequestOptions): Promise<ApiResponse> {
    return this.get(this.prefix, undefined, options);
  }

  public brands(
    params: ListOptions & { type?: ImageType } = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/brands`, params as QueryParams, options);
  }

  public models(
    brand: string,
    params: ListOptions & { type?: ImageType } = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(
      `${this.prefix}/brands/${this.seg(brand, 'brand')}/models`,
      params as QueryParams,
      options
    );
  }

  public search(
    brand: string,
    model: string,
    type?: ImageType,
    options?: RequestOptions
  ): Promise<ApiResponse> {
    if (!brand.trim() || !model.trim()) {
      throw new ConfigurationError('Both "brand" and "model" are required for images.search().');
    }
    return this.get(`${this.prefix}/search`, { brand, model, type }, options);
  }

  /**
   * Batch product image lookup (1..50 items per request) via `POST /v1/images/batch`.
   */
  public batch(items: readonly ImageBatchItem[], options?: RequestOptions): Promise<ApiResponse> {
    if (!Array.isArray(items) || items.length === 0) {
      throw new ConfigurationError('images.batch() requires a non-empty array of items.');
    }
    if (items.length > MAX_BATCH_ITEMS) {
      throw new ConfigurationError(
        `images.batch() accepts at most ${MAX_BATCH_ITEMS} items per request (received ${items.length}).`
      );
    }
    return this.post(`${this.prefix}/batch`, { items: [...items] }, undefined, options);
  }

  public products(
    criteria: ImagesProductsCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/products`, criteria as QueryParams, options);
  }

  public product(id: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/${this.seg(id, 'id')}`, undefined, options);
  }
}
