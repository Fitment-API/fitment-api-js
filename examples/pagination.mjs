import { FitmentClient } from '../dist/index.js';

const client = FitmentClient.demo();

async function main() {
  let count = 0;

  // Transparently iterate across multiple pages (capped to 3 pages here)
  for await (const brand of client.paginate(
    (page) => client.tires.brands({ page, limit: 20 }),
    { maxPages: 3 }
  )) {
    console.log(`- ${String(brand['name'])}`);
    count++;
  }

  console.log(`Fetched ${count} brands total.`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
