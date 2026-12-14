import type { ApiResponse, ListOptions, PaginatedData, QueryParams, RequestOptions } from '../types.js';
import { BaseService } from './base.js';

export interface TiresSearchCriteria extends ListOptions {
  brand?: string;
  brand_id?: number | string;
  model?: string;
  model_id?: number | string;
  year?: number | string;
  modification?: string;
  pcd?: string;
  bolt_count?: number;
  dia?: number | string;
}

export interface TiresBySizeCriteria extends ListOptions {
  size?: string;
  width?: number | string;
  height?: number | string;
  diameter?: number | string;
  is_stock?: boolean | 0 | 1;
  axle?: string;
  brand_id?: number | string;
  year?: number | string;
}

export interface TiresByWheelSizeCriteria extends ListOptions {
  drilling?: string;
  diameter?: number | string;
  width?: number | string;
  et?: number | string;
  pcd?: string;
  bolt_count?: number;
  dia?: number | string;
  is_stock?: boolean | 0 | 1;
  axle?: string;
  brand_id?: number | string;
  year?: number | string;
}

/**
 * Service for Car Tires & Wheels Fitment API (`/v1/tires`).
 */
export class TiresService extends BaseService {
  protected readonly prefix = '/v1/tires';

  public info(options?: RequestOptions): Promise<ApiResponse> {
    return this.get(this.prefix, undefined, options);
  }

  public brands(params: ListOptions = {}, options?: RequestOptions): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/brands`, params, options);
  }

  public brand(brandId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/brands/${this.seg(brandId, 'brandId')}`, undefined, options);
  }

  public models(
    brandId: number | string,
    params: ListOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/brands/${this.seg(brandId, 'brandId')}/models`, params, options);
  }

  public model(modelId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/models/${this.seg(modelId, 'modelId')}`, undefined, options);
  }

  public years(modelId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/models/${this.seg(modelId, 'modelId')}/years`, undefined, options);
  }

  public modificationsByYear(
    modelId: number | string,
    year: number | string,
    params: ListOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(
      `${this.prefix}/models/${this.seg(modelId, 'modelId')}/years/${this.seg(year, 'year')}/modifications`,
      params,
      options
    );
  }

  public modifications(
    modelId: number | string,
    params: ListOptions & { year?: number | string } = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/models/${this.seg(modelId, 'modelId')}/modifications`, params, options);
  }

  public modification(modificationId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/modifications/${this.seg(modificationId, 'modificationId')}`, undefined, options);
  }

  public tires(modificationId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.get(
      `${this.prefix}/modifications/${this.seg(modificationId, 'modificationId')}/tires`,
      undefined,
      options
    );
  }

  public wheels(modificationId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.get(
      `${this.prefix}/modifications/${this.seg(modificationId, 'modificationId')}/wheels`,
      undefined,
      options
    );
  }

  public search(
    criteria: TiresSearchCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/search`, criteria as QueryParams, options);
  }

  public searchByTireSize(
    criteria: TiresBySizeCriteria,
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/by-size`, criteria as QueryParams, options);
  }

  public searchByWheelSize(
    criteria: TiresByWheelSizeCriteria,
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/by-wheel-size`, criteria as QueryParams, options);
  }
}
