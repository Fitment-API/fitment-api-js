import { ConfigurationError } from '../errors.js';
import type {
  ApiResponse,
  BatteryTransportType,
  ListOptions,
  PaginatedData,
  QueryParams,
  RequestOptions,
} from '../types.js';
import { BaseService } from './base.js';

export const BATTERY_TRANSPORT_TYPES: readonly BatteryTransportType[] = [
  'cars',
  'moto',
  'truck',
  'boat',
] as const;

const VALID_TYPES = new Set<string>(BATTERY_TRANSPORT_TYPES);

export interface BatteriesSearchCriteria extends ListOptions {
  brand?: string;
  brand_id?: number | string;
  model?: string;
  model_id?: number | string;
  modification?: string;
  capacity?: number | string;
  polarity?: string;
}

/**
 * Transport-type-scoped helper for Batteries API (e.g. `client.batteries.cars`).
 */
export class BatteryCategoryService {
  constructor(
    private readonly parent: BatteriesService,
    private readonly transportType: BatteryTransportType
  ) {}

  public brands(params: ListOptions = {}, options?: RequestOptions): Promise<ApiResponse<PaginatedData>> {
    return this.parent.brands(this.transportType, params, options);
  }

  public brand(brandId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.parent.brand(this.transportType, brandId, options);
  }

  public models(
    brandId: number | string,
    params: ListOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.parent.models(this.transportType, brandId, params, options);
  }

  public model(modelId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.parent.model(this.transportType, modelId, options);
  }

  public modifications(
    modelId: number | string,
    params: ListOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.parent.modifications(this.transportType, modelId, params, options);
  }

  public modification(modificationId: number | string, options?: RequestOptions): Promise<ApiResponse> {
    return this.parent.modification(this.transportType, modificationId, options);
  }

  public search(
    criteria: BatteriesSearchCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.parent.search(this.transportType, criteria, options);
  }
}

/**
 * Service for Batteries Fitment API (`/v1/batteries`).
 */
export class BatteriesService extends BaseService {
  protected readonly prefix = '/v1/batteries';

  public readonly cars: BatteryCategoryService;
  public readonly moto: BatteryCategoryService;
  public readonly truck: BatteryCategoryService;
  public readonly boat: BatteryCategoryService;

  constructor(client: ConstructorParameters<typeof BaseService>[0]) {
    super(client);
    this.cars = new BatteryCategoryService(this, 'cars');
    this.moto = new BatteryCategoryService(this, 'moto');
    this.truck = new BatteryCategoryService(this, 'truck');
    this.boat = new BatteryCategoryService(this, 'boat');
  }

  private assertValidType(type: string): BatteryTransportType {
    const normalized = type.trim().toLowerCase();
    if (!VALID_TYPES.has(normalized)) {
      throw new ConfigurationError(
        `Unsupported battery transport type "${type}". Allowed types: ${BATTERY_TRANSPORT_TYPES.join(', ')}.`
      );
    }
    return normalized as BatteryTransportType;
  }

  public info(options?: RequestOptions): Promise<ApiResponse> {
    return this.get(this.prefix, undefined, options);
  }

  public transportTypes(options?: RequestOptions): Promise<ApiResponse> {
    return this.get(`${this.prefix}/transport-types`, undefined, options);
  }

  public brands(
    type: BatteryTransportType,
    params: ListOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    const validType = this.assertValidType(type);
    return this.get(`${this.prefix}/${validType}/brands`, params, options);
  }

  public brand(
    type: BatteryTransportType,
    brandId: number | string,
    options?: RequestOptions
  ): Promise<ApiResponse> {
    const validType = this.assertValidType(type);
    return this.get(`${this.prefix}/${validType}/brands/${this.seg(brandId, 'brandId')}`, undefined, options);
  }

  public models(
    type: BatteryTransportType,
    brandId: number | string,
    params: ListOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    const validType = this.assertValidType(type);
    return this.get(
      `${this.prefix}/${validType}/brands/${this.seg(brandId, 'brandId')}/models`,
      params,
      options
    );
  }

  public model(
    type: BatteryTransportType,
    modelId: number | string,
    options?: RequestOptions
  ): Promise<ApiResponse> {
    const validType = this.assertValidType(type);
    return this.get(`${this.prefix}/${validType}/models/${this.seg(modelId, 'modelId')}`, undefined, options);
  }

  public modifications(
    type: BatteryTransportType,
    modelId: number | string,
    params: ListOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    const validType = this.assertValidType(type);
    return this.get(
      `${this.prefix}/${validType}/models/${this.seg(modelId, 'modelId')}/modifications`,
      params,
      options
    );
  }

  public modification(
    type: BatteryTransportType,
    modificationId: number | string,
    options?: RequestOptions
  ): Promise<ApiResponse> {
    const validType = this.assertValidType(type);
    return this.get(
      `${this.prefix}/${validType}/modifications/${this.seg(modificationId, 'modificationId')}`,
      undefined,
      options
    );
  }

  public search(
    type: BatteryTransportType,
    criteria: BatteriesSearchCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    const validType = this.assertValidType(type);
    return this.get(`${this.prefix}/${validType}/search`, criteria as QueryParams, options);
  }
}
