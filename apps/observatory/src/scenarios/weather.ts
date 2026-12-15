import { captureTime, type Scenario } from '../scenario';
export interface WeatherRecord { schema: 1; observedAt: string; temperatureC: number; rainfallMm: number }

// Allowlisted local scenario validator. Also injected into an isolated bridge in tests.
export function validateWeather(value: unknown): WeatherRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid weather capture');
  const row = value as Record<string, unknown>;
  const keys = ['schema', 'observedAt', 'temperatureC', 'rainfallMm'];
  if (Object.keys(row).length !== keys.length || !keys.every(key => Object.hasOwn(row, key)) || row.schema !== 1 || typeof row.observedAt !== 'string' ||
    typeof row.temperatureC !== 'number' || !Number.isFinite(row.temperatureC) || row.temperatureC < -90 || row.temperatureC > 60 ||
    typeof row.rainfallMm !== 'number' || !Number.isFinite(row.rainfallMm) || row.rainfallMm < 0 || row.rainfallMm > 2000) throw new Error('Invalid weather capture');
  return { schema: 1, observedAt: row.observedAt, temperatureC: row.temperatureC, rainfallMm: row.rainfallMm };
}
const values = (row: WeatherRecord) => [
  {id: 'temperature', label: 'Air temperature', value: row.temperatureC, unit: '°C'},
  {id: 'rainfall', label: 'Daily rainfall', value: row.rainfallMm, unit: 'mm'},
];
export const weather: Scenario = {
  id: 'weather', name: 'Weather station', kicker: 'Neutral scenario / Synthetic fixture',
  title: 'A quiet weather station.',
  description: 'Two labelled measurements. A shared observation viewer. This synthetic scenario demonstrates different values and units without a recorded timeline.',
  recordTitle: 'Recorded moments', offlineLabel: 'Offline fixture',
  offlineFrame: {id: 'weather-fixture', label: 'Synthetic weather fixture', summary: 'Synthetic values for local review',
    values: values({schema: 1, observedAt: '2026-12-15T21:59:03.123Z', temperatureC: 18.5, rainfallMm: 2.4})},
  guide: 'This station is a synthetic fixture. Its labelled values and units are scenario configuration. It has no recorded timeline or illustration. The ordinary local bridge defaults to First Life; tests inject the weather validator into an isolated bridge on the same path.',
  parseCapture(raw, now) {
    const row = validateWeather(raw);
    captureTime(row.observedAt, now);
    return {id: row.observedAt, label: 'Weather capture', summary: 'Synthetic weather station', observedAt: row.observedAt, values: values(row)};
  },
};
