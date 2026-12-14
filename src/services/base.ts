import { encodePathSegment } from '../http.js';
import type { ApiResponse, QueryParams, RequestOptions } from '../types.js';

export interface RequestExecutor {
  request<TData = Record<string, unknown>>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    queryParams?: QueryParams,
    body?: unknown,
    options?: RequestOptions
  ): Promise<ApiResponse<TData>>;
}

export abstract class BaseService {
  protected readonly client: RequestExecutor;
  protected abstract readonly prefix: string;

  constructor(client: RequestExecutor) {
    this.client = client;
  }

  protected get<TData = Record<string, unknown>>(
    path: string,
    queryParams?: QueryParams,
    options?: RequestOptions
  ): Promise<ApiResponse<TData>> {
    return this.client.request<TData>('GET', path, queryParams, undefined, options);
  }

  protected post<TData = Record<string, unknown>>(
    path: string,
    body?: unknown,
    queryParams?: QueryParams,
    options?: RequestOptions
  ): Promise<ApiResponse<TData>> {
    return this.client.request<TData>('POST', path, queryParams, body, options);
  }

  protected seg(value: string | number, name: string): string {
    return encodePathSegment(value, name);
  }
}
