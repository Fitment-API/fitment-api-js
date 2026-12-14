import type {
  ApiResponse,
  BatteryTransportType,
  CoverageCategory,
  RequestOptions,
  VehicleKindId,
} from '../types.js';
import { BaseService } from './base.js';

export interface CoverageQueryOptions {
  type?: BatteryTransportType | string;
  kind_id?: VehicleKindId;
}

/**
 * Service for unauthenticated Public Coverage API (`/v1/coverage`).
 */
export class CoverageService extends BaseService {
  protected readonly prefix = '/v1/coverage';

  public brands(
    category: CoverageCategory,
    params: CoverageQueryOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse> {
    return this.get(
      `${this.prefix}/${this.seg(category, 'category')}/brands`,
      params as Record<string, string | number | undefined>,
      options
    );
  }

  public models(
    category: CoverageCategory,
    brandId: number | string,
    params: CoverageQueryOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse> {
    return this.get(
      `${this.prefix}/${this.seg(category, 'category')}/brands/${this.seg(brandId, 'brandId')}/models`,
      params as Record<string, string | number | undefined>,
      options
    );
  }

  public modifications(
    category: CoverageCategory,
    modelId: number | string,
    params: CoverageQueryOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse> {
    return this.get(
      `${this.prefix}/${this.seg(category, 'category')}/models/${this.seg(modelId, 'modelId')}/modifications`,
      params as Record<string, string | number | undefined>,
      options
    );
  }
}
