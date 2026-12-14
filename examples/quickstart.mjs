import { FitmentClient } from '../dist/index.js';

// Free demo mode — no registration required.
// For production API keys & pricing plans:
// https://fitment-api.com/en?utm_source=github&utm_medium=sdk_js&utm_campaign=fitment_sdk&utm_content=example_quickstart#pricing
const client = FitmentClient.demo();

async function main() {
  // 1. Inspect API key quota & allowed modules
  const me = await client.me();
  console.log('Account status:', me.data);
  console.log('Rate limit:', me.rateLimit);

  // 2. Fetch car tire brands
  const brands = await client.tires.brands({ limit: 5 });
  console.log('Car tire brands:', brands.data.items);

  // 3. Reverse lookup by tire size
  const bySize = await client.tires.searchByTireSize({ size: '205/55R16', limit: 3 });
  console.log('Vehicles for 205/55R16:', bySize.data.items);

  // 4. Automotive lamps by ECE code
  const lamps = await client.lamps.searchByLamp({ ece_code: 'H7', limit: 3 });
  console.log('H7 lamp vehicles:', lamps.data.items);
}

main().catch((err) => {
  console.error('Fitment API error:', err);
  process.exitCode = 1;
});
