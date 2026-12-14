# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-14

### Added
- Initial release of the official Fitment API JavaScript / TypeScript SDK.
- Zero-dependency native `fetch` transport with dual ESM + CJS + TypeScript declaration builds.
- Full coverage of Fitment API v1 services: Tires & Wheels, Motorcycle Tires, Windshield Wipers, Batteries (`cars`, `moto`, `truck`, `boat`), Automotive Lamps, Product Images (including `POST /v1/images/batch`), Public Coverage, Account Introspection (`/v1/me`), Stats, and Discovery.
- Security controls: HTTPS enforcement, header-only auth (`bearer`, `x-api-token`, `x-api-key`), cross-origin redirect blocking, API key redaction, CRLF header injection prevention, path segment validation, and bounded response reading.
- Reliability features: request timeouts (`AbortController`), exponential backoff with jitter and `Retry-After` handling, typed error hierarchy, rate-limit metadata parsing, and `AsyncGenerator` auto-pagination.
