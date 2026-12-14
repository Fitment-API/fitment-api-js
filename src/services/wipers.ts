import type { ApiResponse, ListOptions, PaginatedData, QueryParams, RequestOptions } from '../types.js';
import { BaseService } from './base.js';

export interface WipersSearchCriteria extends ListOptions {
  brand?: string;
  model?: string;
  modification?: string;
  mount_type?: string;
}

/**
 * Service for Windshield Wipers Fitment API (`/v1/wipers`).
 */
export class WipersService extends BaseService {
  protected readonly prefix = '/v1/wipers';

  public info(options?: RequestOptions): Promise<ApiResponse> {
    return this.get(this.prefix, undefined, options);
  }

  public mounts(options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/mounts`, undefined, options);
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

  public modifications(
    modelId: number | string,
    params: ListOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/models/${this.seg(modelId, 'modelId')}/modifications`, params, options);
  }

  public modification(modificationId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/modifications/${this.seg(modificationId, 'modificationId')}`, undefined, options);
  }

  public search(
    criteria: WipersSearchCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/search`, criteria as QueryParams, options);
  }
}
