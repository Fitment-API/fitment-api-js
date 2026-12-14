import type { ApiResponse, RequestOptions } from '../types.js';
import { BaseService } from './base.js';

/**
 * Service for API discovery, OpenAPI schema, and API key introspection.
 */
export class DiscoveryService extends BaseService {
  protected readonly prefix = '';

  public root(options?: RequestOptions): Promise<ApiResponse> {
    return this.get('/', undefined, options);
  }

  public v1(options?: RequestOptions): Promise<ApiResponse> {
    return this.get('/v1', undefined, options);
  }

  public openapi(options?: RequestOptions): Promise<ApiResponse> {
    return this.get('/openapi.json', undefined, options);
  }

  public me(options?: RequestOptions): Promise<ApiResponse> {
    return this.get('/v1/me', undefined, options);
  }
}
