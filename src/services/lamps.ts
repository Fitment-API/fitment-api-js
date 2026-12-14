import type {
  ApiResponse,
  ListOptions,
  PaginatedData,
  QueryParams,
  RequestOptions,
  VehicleKindId,
} from '../types.js';
import { BaseService } from './base.js';

export interface LampsPositionsOptions {
  pos_id?: number;
  q?: string;
}

export interface LampsFilterOptions {
  use_id?: number;
  technology_id?: number;
  pos_id?: number;
  ece_code?: string;
}

export interface LampsModificationsOptions extends ListOptions {
  year?: number;
  year_from?: number;
  year_to?: number;
}

export interface LampsSearchCriteria extends ListOptions {
  kind_id?: VehicleKindId;
  brand?: string;
  brand_id?: number | string;
  model?: string;
  model_id?: number | string;
  modification?: string;
  year?: number;
  year_from?: number;
  year_to?: number;
}

export interface LampsByLampCriteria extends ListOptions {
  ece_code?: string;
  use_id?: number;
  technology_id?: number;
  pos_id?: number;
  kind_id?: VehicleKindId;
  brand?: string;
  brand_id?: number | string;
  model?: string;
  model_id?: number | string;
  year?: number;
}

/**
 * Service for Automotive Lamps Fitment API (`/v1/lamps`).
 */
export class LampsService extends BaseService {
  protected readonly prefix = '/v1/lamps';

  public info(options?: RequestOptions): Promise<ApiResponse> {
    return this.get(this.prefix, undefined, options);
  }

  public vehicleKinds(options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/vehicle-kinds`, undefined, options);
  }

  public positions(params: LampsPositionsOptions = {}, options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/positions`, params as QueryParams, options);
  }

  public technologies(options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/technologies`, undefined, options);
  }

  public brands(
    params: ListOptions & { kind_id?: VehicleKindId } = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/brands`, params as QueryParams, options);
  }

  public brand(
    brandId: number | string,
    kindId: VehicleKindId = 1,
    options?: RequestOptions
  ): Promise<ApiResponse> {
    return this.get(
      `${this.prefix}/brands/${this.seg(brandId, 'brandId')}`,
      { kind_id: kindId },
      options
    );
  }

  public models(
    brandId: number | string,
    params: ListOptions & { kind_id?: VehicleKindId } = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(
      `${this.prefix}/brands/${this.seg(brandId, 'brandId')}/models`,
      params as QueryParams,
      options
    );
  }

  public model(modelId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/models/${this.seg(modelId, 'modelId')}`, undefined, options);
  }

  public modifications(
    modelId: number | string,
    params: LampsModificationsOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(
      `${this.prefix}/models/${this.seg(modelId, 'modelId')}/modifications`,
      params as QueryParams,
      options
    );
  }

  public modification(
    modificationId: number | string,
    filters: LampsFilterOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse> {
    return this.get(
      `${this.prefix}/modifications/${this.seg(modificationId, 'modificationId')}`,
      filters as QueryParams,
      options
    );
  }

  public lamps(
    modificationId: number | string,
    filters: LampsFilterOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse> {
    return this.get(
      `${this.prefix}/modifications/${this.seg(modificationId, 'modificationId')}/lamps`,
      filters as QueryParams,
      options
    );
  }

  public search(
    criteria: LampsSearchCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/search`, criteria as QueryParams, options);
  }

  public searchByLamp(
    criteria: LampsByLampCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.get(`${this.prefix}/by-lamp`, criteria as QueryParams, options);
  }
}
