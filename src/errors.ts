import type { RateLimitInfo } from './types.js';

/**
 * Base error class for all Fitment API SDK errors.
 */
export class FitmentError extends Error {
  public override readonly cause?: unknown;

  constructor(message: string, options?: { cause?: unknown }) {
    super(message);
    this.name = new.target.name;
    if (options && 'cause' in options) {
      this.cause = options.cause;
    }
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Thrown when SDK configuration or caller-provided arguments are invalid or unsafe.
 */
export class ConfigurationError extends FitmentError {}

/**
 * Thrown when a network/transport error occurs before receiving a valid HTTP response.
 */
export class NetworkError extends FitmentError {
  public readonly retryable: boolean;

  constructor(message: string, options?: { cause?: unknown; retryable?: boolean }) {
    super(message, options);
    this.retryable = options?.retryable ?? true;
  }
}

/**
 * Thrown when an HTTP request exceeds the configured timeout.
 */
export class TimeoutError extends NetworkError {
  public readonly timeoutMs: number;

  constructor(message: string, timeoutMs: number, options?: { cause?: unknown }) {
    super(message, options);
    this.timeoutMs = timeoutMs;
  }
}

export interface ApiErrorDetails {
  statusCode: number;
  rawBody: string;
  data: Record<string, unknown>;
  headers: Readonly<Record<string, string>>;
  rateLimit: RateLimitInfo;
}

/**
 * Base error class for non-2xx HTTP responses returned by Fitment API.
 */
export class FitmentApiError extends FitmentError {
  public readonly statusCode: number;
  public readonly rawBody: string;
  public readonly data: Record<string, unknown>;
  public readonly headers: Readonly<Record<string, string>>;
  public readonly rateLimit: RateLimitInfo;

  constructor(message: string, details: ApiErrorDetails) {
    super(message);
    this.statusCode = details.statusCode;
    this.rawBody = details.rawBody;
    this.data = details.data;
    this.headers = details.headers;
    this.rateLimit = details.rateLimit;
  }
}

/**
 * Thrown on HTTP 401 (Unauthorized) or 403 (Forbidden).
 */
export class AuthenticationError extends FitmentApiError {}

/**
 * Thrown on HTTP 404 (Not Found).
 */
export class NotFoundError extends FitmentApiError {}

/**
 * Thrown on HTTP 400 (Bad Request) or 422 (Unprocessable Entity).
 */
export class ValidationError extends FitmentApiError {
  public readonly errors: Record<string, unknown> | unknown[];

  constructor(
    message: string,
    details: ApiErrorDetails,
    errors: Record<string, unknown> | unknown[] = []
  ) {
    super(message, details);
    this.errors = errors;
  }
}

/**
 * Thrown on HTTP 429 (Too Many Requests).
 */
export class RateLimitExceededError extends FitmentApiError {
  public readonly limit: number | null;
  public readonly remaining: number | null;
  public readonly resetTimestamp: number | null;
  public readonly resetAt: Date | null;
  public readonly retryAfterSeconds: number | null;
  public readonly isDemo: boolean;

  constructor(
    message: string,
    details: ApiErrorDetails,
    retryAfterSeconds: number | null = null
  ) {
    super(message, details);
    this.limit = details.rateLimit.limit;
    this.remaining = details.rateLimit.remaining;
    this.resetTimestamp = details.rateLimit.resetTimestamp;
    this.resetAt = details.rateLimit.resetAt;
    this.retryAfterSeconds = retryAfterSeconds;
    this.isDemo = details.rateLimit.isDemo;
  }
}

/**
 * Thrown on HTTP 5xx server errors.
 */
export class ServerError extends FitmentApiError {}
