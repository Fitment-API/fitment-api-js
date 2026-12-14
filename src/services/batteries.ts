import { ConfigurationError } from '../errors.js';
import type {
  ApiResponse,
  BatteryBrand,
  BatteryModel,
  BatteryModification,
  BatteryPolarity,
  BatteryRole,
  BatteryTransportType,
  ListOptions,
  PaginatedData,
  QueryParams,
  RequestOptions,
} from '../types.js';
import { BaseService } from './base.js';

export const BATTERY_TRANSPORT_TYPES: readonly BatteryTransportType[] = [
  'car',
  'moto',
  'truck',
  'boat',
] as const;

const VALID_TYPES = new Set<string>(BATTERY_TRANSPORT_TYPES);

export interface BatteryBrandsOptions extends ListOptions {
  /** Filter brands active in a specific production year. */
  year?: number;
}

export interface BatteryModelsOptions extends ListOptions {
  /** Filter by exact parent model hub name (e.g. `Golf`, `T-Roc`). */
  model_group?: string;
  /** Filter models produced in a specific year. */
  year?: number;
}

export interface BatteryModificationsOptions extends ListOptions {
  /** Filter modifications produced in a specific year. */
  year?: number;
  /** Filter by fuel type (e.g. `Petrol`, `Diesel`, `Hybrid`). */
  fuel_type?: string;
  /** Filter by body type (e.g. `Sedan`, `SUV`, `Hatchback`). */
  body_type?: string;
}

export interface BatteryModificationFilterOptions {
  /** Optional filter for returned battery specs by role. */
  role?: BatteryRole;
  /** Optional filter for returned battery specs by technology (e.g. `AGM`, `EFB`). */
  technology?: string;
}

export interface BatteriesSpecFilters {
  role?: BatteryRole;
  technology?: string;
  voltage?: number;
  capacity_ah?: number;
  capacity_min?: number;
  capacity_max?: number;
  cca_min?: number;
  length_mm?: number;
  width_mm?: number;
  height_mm?: number;
  polarity?: BatteryPolarity;
  case_size?: string;
  hold_down?: string;
  coding_required?: boolean | 0 | 1;
}

export interface BatteriesSearchCriteria extends ListOptions, BatteriesSpecFilters {
  brand?: string;
  brand_id?: number | string;
  model?: string;
  model_id?: number | string;
  model_group?: string;
  chassis_code?: string;
  modification?: string;
  year?: number;
  fuel_type?: string;
  body_type?: string;
  engine_code?: string;
}

export interface BatteriesByBatteryCriteria extends ListOptions, BatteriesSpecFilters {
  brand?: string;
  brand_id?: number | string;
  model?: string;
  model_id?: number | string;
  year?: number;
}

/**
 * Transport-type-scoped helper for Batteries API (e.g. `client.batteries.car`).
 */
export class BatteryCategoryService {
  constructor(
    private readonly parent: BatteriesService,
    private readonly transportType: BatteryTransportType
  ) {}

  public brands(
    params: BatteryBrandsOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData<BatteryBrand>>> {
    return this.parent.brands(this.transportType, params, options);
  }

  public brand(
    brandId: number | string,
    options?: RequestOptions
  ): Promise<ApiResponse<BatteryBrand & { transport_type: BatteryTransportType }>> {
    return this.parent.brand(this.transportType, brandId, options);
  }

  public models(
    brandId: number | string,
    params: BatteryModelsOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData<BatteryModel>>> {
    return this.parent.models(this.transportType, brandId, params, options);
  }

  public model(
    modelId: number | string,
    options?: RequestOptions
  ): Promise<ApiResponse<BatteryModel & { transport_type: BatteryTransportType }>> {
    return this.parent.model(this.transportType, modelId, options);
  }

  public modifications(
    modelId: number | string,
    params: BatteryModificationsOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.parent.modifications(this.transportType, modelId, params, options);
  }

  public modification(
    modificationId: number | string,
    filters: BatteryModificationFilterOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<BatteryModification>> {
    return this.parent.modification(this.transportType, modificationId, filters, options);
  }

  public search(
    criteria: BatteriesSearchCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.parent.search(this.transportType, criteria, options);
  }

  public searchByBattery(
    criteria: BatteriesByBatteryCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    return this.parent.searchByBattery(this.transportType, criteria, options);
  }
}

/**
 * Service for Batteries Fitment API (`/v1/batteries`).
 */
export class BatteriesService extends BaseService {
  protected readonly prefix = '/v1/batteries';

  public readonly car: BatteryCategoryService;
  public readonly moto: BatteryCategoryService;
  public readonly truck: BatteryCategoryService;
  public readonly boat: BatteryCategoryService;

  constructor(client: ConstructorParameters<typeof BaseService>[0]) {
    super(client);
    this.car = new BatteryCategoryService(this, 'car');
    this.moto = new BatteryCategoryService(this, 'moto');
    this.truck = new BatteryCategoryService(this, 'truck');
    this.boat = new BatteryCategoryService(this, 'boat');
  }

  private assertValidType(type: string): BatteryTransportType {
    if (typeof type !== 'string') {
      throw new ConfigurationError(
        `Unsupported battery transport type. Allowed types: ${BATTERY_TRANSPORT_TYPES.join(', ')}.`
      );
    }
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
    params: BatteryBrandsOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData<BatteryBrand>>> {
    const validType = this.assertValidType(type);
    return this.get(`${this.prefix}/${validType}/brands`, params as QueryParams, options);
  }

  public brand(
    type: BatteryTransportType,
    brandId: number | string,
    options?: RequestOptions
  ): Promise<ApiResponse<BatteryBrand & { transport_type: BatteryTransportType }>> {
    const validType = this.assertValidType(type);
    return this.get(`${this.prefix}/${validType}/brands/${this.seg(brandId, 'brandId')}`, undefined, options);
  }

  public models(
    type: BatteryTransportType,
    brandId: number | string,
    params: BatteryModelsOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData<BatteryModel>>> {
    const validType = this.assertValidType(type);
    return this.get(
      `${this.prefix}/${validType}/brands/${this.seg(brandId, 'brandId')}/models`,
      params as QueryParams,
      options
    );
  }

  public model(
    type: BatteryTransportType,
    modelId: number | string,
    options?: RequestOptions
  ): Promise<ApiResponse<BatteryModel & { transport_type: BatteryTransportType }>> {
    const validType = this.assertValidType(type);
    return this.get(`${this.prefix}/${validType}/models/${this.seg(modelId, 'modelId')}`, undefined, options);
  }

  public modifications(
    type: BatteryTransportType,
    modelId: number | string,
    params: BatteryModificationsOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    const validType = this.assertValidType(type);
    return this.get(
      `${this.prefix}/${validType}/models/${this.seg(modelId, 'modelId')}/modifications`,
      params as QueryParams,
      options
    );
  }

  public modification(
    type: BatteryTransportType,
    modificationId: number | string,
    filters: BatteryModificationFilterOptions = {},
    options?: RequestOptions
  ): Promise<ApiResponse<BatteryModification>> {
    const validType = this.assertValidType(type);
    return this.get(
      `${this.prefix}/${validType}/modifications/${this.seg(modificationId, 'modificationId')}`,
      filters as QueryParams,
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

  public searchByBattery(
    type: BatteryTransportType,
    criteria: BatteriesByBatteryCriteria = {},
    options?: RequestOptions
  ): Promise<ApiResponse<PaginatedData>> {
    const validType = this.assertValidType(type);
    return this.get(`${this.prefix}/${validType}/by-battery`, criteria as QueryParams, options);
  }
}
