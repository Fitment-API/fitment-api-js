# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Removed
- Removed `ImagesService` (`client.images`, `MAX_BATCH_ITEMS`, `ImageType`, `ImageBatchItem`, `ImagesProductsCriteria`) and `CoverageService` (`client.coverage`, `CoverageCategory`, `CoverageQueryOptions`) to match the updated Fitment API v1 specification.

### Changed
- **Batteries API update:** Aligned transport types with OpenAPI v1 (`car`, `moto`, `truck`, `boat`; renamed `client.batteries.cars` to `client.batteries.car`).
- Expanded Batteries filter types (`year`, `model_group`, `chassis_code`, `fuel_type`, `body_type`, `engine_code`, `role`, `technology`, `voltage`, `capacity_ah`, `capacity_min`, `capacity_max`, `cca_min`, `length_mm`, `width_mm`, `height_mm`, `polarity`, `case_size`, `hold_down`, `coding_required`) and added `role`/`technology` filters to `modification()`.
- Added reverse battery lookup: `client.batteries.searchByBattery()` and `client.batteries.<type>.searchByBattery()` (`GET /v1/batteries/{type}/by-battery`).
- Exported TypeScript interfaces for `BatterySpec`, `BatteryBrand`, `BatteryModel`, `BatteryModification`, `BatteryRole`, `BatteryPolarity`, `BatteryInstallComplexity`, and `BatteryInstallComplexityLabel`.
- Updated `client.paginate()` to support OpenAPI flat pagination fields (`total_pages`, `total_items`) in addition to `meta`.

### Security
- Added validation for per-request `RequestOptions.headers` (header name syntax and CR/LF/NUL injection) and `RequestOptions.timeoutMs` (`100..300000` finite range).
- Enforced case-insensitive header merging so per-request headers cannot duplicate or spoof SDK authentication headers.
- Prevented retries on non-retryable security/policy errors (cross-origin redirect refusal, max redirect overflow, and `maxResponseBytes` violations).
- Hardened `encodePathSegment()` against `null`/`undefined`/`NaN`/`Infinity` and `buildUrl()` against control characters and unexpected origin escapes.
- Canceled unconsumed response bodies on redirects and oversized `Content-Length` rejections; handled `301`/`302` `POST`-to-`GET` redirect downgrades.

## [1.0.0] - 2026-12-14

### Added
- Initial release of the official Fitment API JavaScript / TypeScript SDK.
- Zero-dependency native `fetch` transport with dual ESM + CJS + TypeScript declaration builds.
- Full coverage of Fitment API v1 services: Tires & Wheels, Motorcycle Tires, Windshield Wipers, Batteries (`cars`, `moto`, `truck`, `boat`), Automotive Lamps, Product Images (including `POST /v1/images/batch`), Public Coverage, Account Introspection (`/v1/me`), Stats, and Discovery.
- Security controls: HTTPS enforcement, header-only auth (`bearer`, `x-api-token`, `x-api-key`), cross-origin redirect blocking, API key redaction, CRLF header injection prevention, path segment validation, and bounded response reading.
- Reliability features: request timeouts (`AbortController`), exponential backoff with jitter and `Retry-After` handling, typed error hierarchy, rate-limit metadata parsing, and `AsyncGenerator` auto-pagination.
