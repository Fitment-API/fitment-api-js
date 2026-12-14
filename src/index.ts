export { FitmentClient } from './client.js';
export { Config, DEFAULT_BASE_URL, DEMO_KEY, SDK_VERSION } from './config.js';
export {
  AuthenticationError,
  ConfigurationError,
  FitmentApiError,
  FitmentError,
  NetworkError,
  NotFoundError,
  RateLimitExceededError,
  ServerError,
  TimeoutError,
  ValidationError,
} from './errors.js';
export type { ApiErrorDetails } from './errors.js';
export {
  BATTERY_TRANSPORT_TYPES,
  BatteriesService,
  BatteryCategoryService,
} from './services/batteries.js';
export type {
  BatteriesByBatteryCriteria,
  BatteriesSearchCriteria,
  BatteriesSpecFilters,
  BatteryBrandsOptions,
  BatteryModelsOptions,
  BatteryModificationFilterOptions,
  BatteryModificationsOptions,
} from './services/batteries.js';
export { CoverageService } from './services/coverage.js';
export type { CoverageQueryOptions } from './services/coverage.js';
export { DiscoveryService } from './services/discovery.js';
export { ImagesService, MAX_BATCH_ITEMS } from './services/images.js';
export type { ImagesProductsCriteria } from './services/images.js';
export { LampsService } from './services/lamps.js';
export type {
  LampsByLampCriteria,
  LampsFilterOptions,
  LampsModificationsOptions,
  LampsPositionsOptions,
  LampsSearchCriteria,
} from './services/lamps.js';
export { MotoTiresService } from './services/motoTires.js';
export type { MotoTiresBySizeCriteria, MotoTiresSearchCriteria } from './services/motoTires.js';
export { StatsService } from './services/stats.js';
export { TiresService } from './services/tires.js';
export type {
  TiresBySizeCriteria,
  TiresByWheelSizeCriteria,
  TiresSearchCriteria,
} from './services/tires.js';
export { WipersService } from './services/wipers.js';
export type { WipersSearchCriteria } from './services/wipers.js';
export type {
  ApiResponse,
  AuthMethod,
  BatteryBrand,
  BatteryInstallComplexity,
  BatteryInstallComplexityLabel,
  BatteryModel,
  BatteryModification,
  BatteryPolarity,
  BatteryRole,
  BatterySpec,
  BatteryTransportType,
  CoverageCategory,
  FetchLike,
  FitmentClientOptions,
  ImageBatchItem,
  ImageType,
  ListOptions,
  PaginatedData,
  PaginateOptions,
  PaginationMeta,
  QueryParams,
  QueryValue,
  RateLimitInfo,
  RequestOptions,
  VehicleKindId,
} from './types.js';
