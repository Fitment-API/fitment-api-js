import type { ApiResponse, RequestOptions } from '../types.js';
import { BaseService } from './base.js';

/**
 * Service for global catalog statistics (`/v1/_stats`).
 */
export class StatsService extends BaseService {
  protected readonly prefix = '/v1/_stats';

  public all(options?: RequestOptions): Promise<ApiResponse> {
    return this.get(this.prefix, undefined, options);
  }
}
