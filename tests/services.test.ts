import { describe, expect, it, vi } from 'vitest';
import { ConfigurationError, FitmentClient } from '../src/index.js';
import type { FetchLike } from '../src/index.js';

function createRecorder() {
  const recorded: Array<{ method: string; url: string; body?: string }> = [];
  const fetchFn: FetchLike = vi.fn(async (input, init) => {
    recorded.push({
      method: init?.method ?? 'GET',
      url: String(input),
      body: typeof init?.body === 'string' ? init.body : undefined,
    });
    return new Response(JSON.stringify({ ok: true, items: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });

  const client = FitmentClient.demo({ fetch: fetchFn, retryAttempts: 0 });
  return { client, recorded };
}

describe('All Fitment API Services', () => {
  it('calls TiresService endpoints accurately', async () => {
    const { client, recorded } = createRecorder();
    await client.tires.brands({ q: 'BMW', page: 2, limit: 25 });
    await client.tires.models(12);
    await client.tires.years(34);
    await client.tires.modificationsByYear(34, 2022);
    await client.tires.tires(567);
    await client.tires.wheels(567);
    await client.tires.searchByTireSize({ size: '205/55R16', is_stock: true });
    await client.tires.searchByWheelSize({ drilling: '5x112', diameter: 17 });

    expect(recorded.map((r) => r.url)).toEqual([
      'https://api.fitment-api.com/v1/tires/brands?q=BMW&page=2&limit=25',
      'https://api.fitment-api.com/v1/tires/brands/12/models',
      'https://api.fitment-api.com/v1/tires/models/34/years',
      'https://api.fitment-api.com/v1/tires/models/34/years/2022/modifications',
      'https://api.fitment-api.com/v1/tires/modifications/567/tires',
      'https://api.fitment-api.com/v1/tires/modifications/567/wheels',
      'https://api.fitment-api.com/v1/tires/by-size?size=205%2F55R16&is_stock=1',
      'https://api.fitment-api.com/v1/tires/by-wheel-size?drilling=5x112&diameter=17',
    ]);
  });

  it('calls MotoTiresService endpoints accurately', async () => {
    const { client, recorded } = createRecorder();
    await client.motoTires.brands({ q: 'Yamaha' });
    await client.motoTires.fitmentByYear(10, 2021);
    await client.motoTires.searchBySize({ size: '120/70R17', axle: 'front' });

    expect(recorded.map((r) => r.url)).toEqual([
      'https://api.fitment-api.com/v1/moto-tires/brands?q=Yamaha',
      'https://api.fitment-api.com/v1/moto-tires/models/10/years/2021',
      'https://api.fitment-api.com/v1/moto-tires/by-size?size=120%2F70R17&axle=front',
    ]);
  });

  it('calls WipersService endpoints accurately', async () => {
    const { client, recorded } = createRecorder();
    await client.wipers.mounts();
    await client.wipers.search({ brand: 'Toyota', mount_type: 'Hook' });

    expect(recorded.map((r) => r.url)).toEqual([
      'https://api.fitment-api.com/v1/wipers/mounts',
      'https://api.fitment-api.com/v1/wipers/search?brand=Toyota&mount_type=Hook',
    ]);
  });

  it('calls BatteriesService scoped helpers and validates transport type', async () => {
    const { client, recorded } = createRecorder();
    await client.batteries.transportTypes();
    await client.batteries.car.brands({ q: 'BMW', year: 2020 });
    await client.batteries.car.brand(7);
    await client.batteries.car.models(7, { model_group: '3 Series', year: 2020 });
    await client.batteries.car.model(42);
    await client.batteries.car.modifications(42, {
      year: 2020,
      fuel_type: 'Diesel',
      body_type: 'Sedan',
    });
    await client.batteries.car.modification(501, { role: 'start_stop', technology: 'AGM' });
    await client.batteries.moto.search({
      capacity_ah: 12,
      technology: 'AGM',
      coding_required: true,
    });
    await client.batteries.car.searchByBattery({
      case_size: 'H7/LN4',
      technology: 'AGM',
      polarity: 'right',
      cca_min: 750,
      coding_required: true,
    });
    await client.batteries.truck.models(5);
    await client.batteries.boat.modification(99);

    expect(recorded.map((r) => r.url)).toEqual([
      'https://api.fitment-api.com/v1/batteries/transport-types',
      'https://api.fitment-api.com/v1/batteries/car/brands?q=BMW&year=2020',
      'https://api.fitment-api.com/v1/batteries/car/brands/7',
      'https://api.fitment-api.com/v1/batteries/car/brands/7/models?model_group=3%20Series&year=2020',
      'https://api.fitment-api.com/v1/batteries/car/models/42',
      'https://api.fitment-api.com/v1/batteries/car/models/42/modifications?year=2020&fuel_type=Diesel&body_type=Sedan',
      'https://api.fitment-api.com/v1/batteries/car/modifications/501?role=start_stop&technology=AGM',
      'https://api.fitment-api.com/v1/batteries/moto/search?capacity_ah=12&technology=AGM&coding_required=1',
      'https://api.fitment-api.com/v1/batteries/car/by-battery?case_size=H7%2FLN4&technology=AGM&polarity=right&cca_min=750&coding_required=1',
      'https://api.fitment-api.com/v1/batteries/truck/brands/5/models',
      'https://api.fitment-api.com/v1/batteries/boat/modifications/99',
    ]);

    expect(() =>
      // @ts-expect-error testing invalid transport type at runtime
      client.batteries.brands('spaceship')
    ).toThrow(ConfigurationError);

    expect(() =>
      // @ts-expect-error testing legacy plural transport type is rejected
      client.batteries.brands('cars')
    ).toThrow(ConfigurationError);
  });

  it('calls LampsService endpoints accurately', async () => {
    const { client, recorded } = createRecorder();
    await client.lamps.vehicleKinds();
    await client.lamps.positions({ q: 'Headlight' });
    await client.lamps.technologies();
    await client.lamps.brands({ kind_id: 1, q: 'VW' });
    await client.lamps.lamps(42, { ece_code: 'H7' });
    await client.lamps.searchByLamp({ ece_code: 'H7', year: 2020 });

    expect(recorded.map((r) => r.url)).toEqual([
      'https://api.fitment-api.com/v1/lamps/vehicle-kinds',
      'https://api.fitment-api.com/v1/lamps/positions?q=Headlight',
      'https://api.fitment-api.com/v1/lamps/technologies',
      'https://api.fitment-api.com/v1/lamps/brands?kind_id=1&q=VW',
      'https://api.fitment-api.com/v1/lamps/modifications/42/lamps?ece_code=H7',
      'https://api.fitment-api.com/v1/lamps/by-lamp?ece_code=H7&year=2020',
    ]);
  });

  it('calls ImagesService endpoints and validates batch size', async () => {
    const { client, recorded } = createRecorder();
    await client.images.search('Michelin', 'Pilot Sport 5', 'tire');
    await client.images.batch([
      { brand: 'Michelin', model: 'Pilot Sport 5', type: 'tire' },
      { brand: 'BBS', model: 'CH-R', type: 'disk' },
    ]);

    expect(recorded[0]?.url).toBe(
      'https://api.fitment-api.com/v1/images/search?brand=Michelin&model=Pilot%20Sport%205&type=tire'
    );
    expect(recorded[1]?.method).toBe('POST');
    expect(recorded[1]?.url).toBe('https://api.fitment-api.com/v1/images/batch');
    expect(JSON.parse(recorded[1]?.body ?? '{}')).toEqual({
      items: [
        { brand: 'Michelin', model: 'Pilot Sport 5', type: 'tire' },
        { brand: 'BBS', model: 'CH-R', type: 'disk' },
      ],
    });

    expect(() => client.images.batch([])).toThrow(ConfigurationError);
    expect(() =>
      client.images.batch(Array.from({ length: 51 }, () => ({ brand: 'A', model: 'B' })))
    ).toThrow(ConfigurationError);
  });

  it('calls Coverage, Stats, and Discovery endpoints', async () => {
    const { client, recorded } = createRecorder();
    await client.coverage.brands('tires');
    await client.coverage.models('batteries', 7, { type: 'car' });
    await client.stats.all();
    await client.discovery.openapi();
    await client.me();

    expect(recorded.map((r) => r.url)).toEqual([
      'https://api.fitment-api.com/v1/coverage/tires/brands',
      'https://api.fitment-api.com/v1/coverage/batteries/brands/7/models?type=car',
      'https://api.fitment-api.com/v1/stats'.replace('/v1/stats', '/v1/_stats'),
      'https://api.fitment-api.com/openapi.json',
      'https://api.fitment-api.com/v1/me',
    ]);
  });
});
