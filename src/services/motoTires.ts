import type { ApiResponse, ListOptions, PaginatedData, QueryParams, RequestOptions } from '../types.js';
import { BaseService } from './base.js';

export interface MotoTiresSearchCriteria extends ListOptions {
  brand?: string;
  brand_id?: number | string;
  model?: string;
  model_id?: number | string;
  year?: number | string;
  year_from?: number;
  year_to?: number;
}

export interface MotoTiresBySizeCriteria extends ListOptions {
  size?: string;
  width?: number | string;
  profile?: number | string;
  diameter?: number | string;
  axle?: 'front' | 'rear' | string;
  size_system?: string;
  construction?: string;
  include_converted?: boolean | 0 | 1;
  brand?: string;
  brand_id?: number | string;
  year?: number | string;
}

/**
 * Service for Motorcycle Tires Fitment API (`/v1/moto-tires`).
 */
export class MotoTiresService extends BaseService {
  protected readonly prefix = '/v1/moto-tires';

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

  public fitmentByYear(
    modelId: number | string,
    year: number | string,
    options?: RequestOptions
  ): Promise<ApiResponse> {
    return this.get(
      `${this.prefix}/models/${this.seg(modelId, 'modelId')}/years/${this.seg(year, 'year')}`,
      undefined,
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

  public search(
    criteria: MotoTiresSearchCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/search`, criteria as QueryParams, options);
  }

  public searchBySize(
    criteria: MotoTiresBySizeCriteria,
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/by-size`, criteria as QueryParams, options);
  }
}
