# Fitment API JavaScript / TypeScript SDK

[![Node Version](https://img.shields.io/badge/node-%3E%3D18.0.0-339933.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg)](https://www.typescriptlang.org)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Official, zero-dependency JavaScript & TypeScript client library for **[Fitment API](https://fitment-api.com/en?utm_source=github&utm_medium=sdk_js&utm_campaign=fitment_sdk&utm_content=header_brand)** — automotive fitment data for **Node.js 18+**, modern browsers, Bun, Deno, and Edge runtimes (Cloudflare Workers, Vercel Edge).

- **API Pricing & Production Keys:** [View Fitment API Plans & Pricing →](https://fitment-api.com/en?utm_source=github&utm_medium=sdk_js&utm_campaign=fitment_sdk&utm_content=top_pricing#pricing)
- **Developer Cabinet:** [Manage API Keys & Quotas →](https://fitment-api.com/en/cabinet?utm_source=github&utm_medium=sdk_js&utm_campaign=fitment_sdk&utm_content=top_cabinet)
- **Interactive API Reference (ReDoc):** [api.fitment-api.com/docs](https://api.fitment-api.com/docs)

---

## Supported Modules

| Module | Client Property | Description |
|---|---|---|
| **Tires & Wheels** | `client.tires` | Car tire/wheel fitment, PCD/DIA/ET specs, reverse lookup by tire or wheel size |
| **Motorcycle Tires** | `client.motoTires` | Front & rear moto tire sizes (metric, inch, alpha, flotation) & reverse lookup |
| **Windshield Wipers** | `client.wipers` | Driver, passenger & rear blade lengths (mm) and mount type reference photos |
| **Batteries** | `client.batteries` | Scoped helpers (`car`, `moto`, `truck`, `boat`), AGM/EFB specs, Ah/CCA/case size/BMS coding & reverse lookup |
| **Automotive Lamps** | `client.lamps` | Vehicle kinds, lamp positions, technologies (Halogen/LED/Xenon), ECE codes & reverse lookup |
| **Product Images** | `client.images` | Tire & wheel studio photos, search, catalog browsing & batch resolution (`POST /v1/images/batch`) |
| **Public Coverage** | `client.coverage` | Unauthenticated brand/model/modification coverage browsing |
| **Account & Stats** | `client.me()`, `client.stats` | Live API key quota/permissions (`/v1/me`) and global catalog counts (`/v1/_stats`) |
| **Discovery** | `client.discovery` | API metadata and OpenAPI 3.0.3 schema (`/openapi.json`) |

---

## Security & Reliability by Design

- **Zero Runtime Dependencies:** Uses standard `fetch` and `AbortController` — minimal supply-chain attack surface.
- **Header-Only Authentication:** API keys are always sent via HTTP headers (`Authorization: Bearer`, `X-Api-Token`, or `X-Api-Key`), never in URL query strings.
- **HTTPS Enforced by Default:** Refuses plain `http://` URLs for non-localhost hosts unless explicitly opted in (`allowInsecureHttp: true`), preventing accidental credential leaks.
- **Cross-Origin Redirect Protection:** Uses manual redirect handling so credentials are never forwarded to a third-party origin.
- **Automatic Secret Redaction:** API keys are hidden in `JSON.stringify()` and Node's `util.inspect` (`[REDACTED]`).
- **Path Traversal & Header Injection Guards:** Validates path segments (`../`, slashes) and rejects CR/LF/NUL characters in keys and custom headers.
- **Bounded Memory & Timeouts:** Strict per-request `timeoutMs` (`AbortController`) and `maxResponseBytes` limit (10 MB default).
- **Resilient Retries:** Exponential backoff with jitter and `Retry-After` support for transient network errors, `429`, `502`, `503`, and `504` responses (never retries `400`, `401`, `403`, or `404`).

---

## Installation

### From npm

```bash
npm install fitment-api
```

### Directly from GitHub

```bash
npm install github:bogdan281989/fitment-sdk-js
```

> **Browser Security Note:** Never embed your production `fit_live_*` API key in public client-side browser bundles. Route production API requests through your backend or edge proxy.

---

## Quick Start

### 1. Free Demo Mode (No Registration Required)

```ts
import { FitmentClient } from 'fitment-api';

const client = FitmentClient.demo();

// Fetch car tire brands
const { data, rateLimit } = await client.tires.brands({ limit: 10 });
console.log(data.items);
console.log('Remaining demo quota:', rateLimit.remaining);
```

### 2. Production Mode (Live API Key)

Get your production API key and compare plans on the **[Fitment API Pricing Page](https://fitment-api.com/en?utm_source=github&utm_medium=sdk_js&utm_campaign=fitment_sdk&utm_content=quickstart_pricing#pricing)**.

```ts
import { FitmentClient } from 'fitment-api';

const client = new FitmentClient({
  apiKey: process.env.FITMENT_API_KEY,
  authMethod: 'bearer',      // 'bearer' | 'x-api-token' | 'x-api-key'
  timeoutMs: 15_000,         // Request timeout (default: 30000)
  retryAttempts: 2,          // Retries on transient errors (default: 2, max: 5)
  retryDelayMs: 500,         // Base backoff delay (default: 500)
});

// Check key permissions & remaining daily quota
const me = await client.me();
console.log(me.data);
```

---

## Usage Examples

### Tires & Wheels

```ts
// Step-by-step vehicle selection
const brands = await client.tires.brands({ q: 'BMW' });
const models = await client.tires.models(brandId);
const years = await client.tires.years(modelId);
const mods = await client.tires.modificationsByYear(modelId, 2022);
const tires = await client.tires.tires(modificationId);
const wheels = await client.tires.wheels(modificationId);

// Reverse lookup by tire or wheel size
const carsByTire = await client.tires.searchByTireSize({ size: '205/55R16', is_stock: true });
const carsByWheel = await client.tires.searchByWheelSize({ drilling: '5x112', diameter: 17 });
```

### Motorcycle Tires

```ts
const motoBrands = await client.motoTires.brands({ q: 'Yamaha' });
const fitment = await client.motoTires.fitmentByYear(modelId, 2023);
const bySize = await client.motoTires.searchBySize({ size: '120/70R17', axle: 'front' });
```

### Windshield Wipers

```ts
const mounts = await client.wipers.mounts();
const wiperSearch = await client.wipers.search({ brand: 'Toyota', mount_type: 'Hook' });
```

### Batteries (`car`, `moto`, `truck`, `boat`)

```ts
const types = await client.batteries.transportTypes();
const carBrands = await client.batteries.car.brands({ q: 'BMW', year: 2020 });
const carModels = await client.batteries.car.models(brandId, { model_group: '3 Series' });
const carCard = await client.batteries.car.modification(modificationId, {
  role: 'start_stop',
  technology: 'AGM',
});
const motoBatteries = await client.batteries.moto.search({ capacity_ah: 12, technology: 'AGM' });
const vehiclesByBattery = await client.batteries.car.searchByBattery({
  case_size: 'H7/LN4',
  technology: 'AGM',
  polarity: 'right',
  cca_min: 750,
});
```

### Automotive Lamps

```ts
const kinds = await client.lamps.vehicleKinds();
const positions = await client.lamps.positions({ q: 'Headlight' });
const technologies = await client.lamps.technologies();
const carLamps = await client.lamps.lamps(modificationId, { ece_code: 'H7' });
const vehiclesByLamp = await client.lamps.searchByLamp({ ece_code: 'H7', year: 2021 });
```

### Product Images & Batch Lookup

```ts
const single = await client.images.search('Michelin', 'Pilot Sport 5', 'tire');

// Up to 50 items in a single POST /v1/images/batch request
const batch = await client.images.batch([
  { brand: 'Michelin', model: 'Pilot Sport 5', type: 'tire' },
  { brand: 'BBS', model: 'CH-R', type: 'disk' },
]);
```

### Auto-Pagination

```ts
for await (const brand of client.paginate(
  (page) => client.tires.brands({ page, limit: 50 }),
  { maxPages: 10 }
)) {
  console.log(brand.name);
}
```

---

## Error Handling

Every error extends `FitmentError` so you can catch broadly or handle specific HTTP/transport cases:

```ts
import {
  AuthenticationError,
  FitmentError,
  NotFoundError,
  RateLimitExceededError,
  TimeoutError,
  ValidationError,
} from 'fitment-api';

try {
  await client.tires.brand(999999);
} catch (err) {
  if (err instanceof RateLimitExceededError) {
    console.error(`Quota exceeded. Resets at: ${err.resetAt?.toISOString()}`);
  } else if (err instanceof AuthenticationError) {
    console.error('Invalid or missing API key.');
  } else if (err instanceof NotFoundError) {
    console.error('Resource not found.');
  } else if (err instanceof ValidationError) {
    console.error('Invalid request parameters:', err.errors);
  } else if (err instanceof TimeoutError) {
    console.error(`Request timed out after ${err.timeoutMs}ms.`);
  } else if (err instanceof FitmentError) {
    console.error('Fitment SDK error:', err.message);
  }
}
```

---

## Pricing & API Access

Start for free with `FitmentClient.demo()` (100 req/hour, demo brands), then upgrade when you are ready for full catalog access and higher daily limits:

- **[Compare API Pricing Plans (Monthly & Annual -20%)](https://fitment-api.com/en?utm_source=github&utm_medium=sdk_js&utm_campaign=fitment_sdk&utm_content=footer_pricing#pricing)**
- **[Standalone SQL / CSV Database Dumps](https://fitment-api.com/en/dumps?utm_source=github&utm_medium=sdk_js&utm_campaign=fitment_sdk&utm_content=footer_dumps)**
- **[Create an Account & Get Your API Key](https://fitment-api.com/en/cabinet?utm_source=github&utm_medium=sdk_js&utm_campaign=fitment_sdk&utm_content=footer_cabinet)**

---

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Security

See [SECURITY.md](SECURITY.md) for security guarantees and vulnerability disclosure guidelines.

## License

MIT — see [LICENSE](LICENSE).
