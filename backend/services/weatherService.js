/**
 * Weather forecast service.
 * Uses Open-Meteo free API (no key required).
 */

const OPEN_METEO_BASE = 'https://api.open-meteo.com/v1/forecast';

/**
 * Get daily forecast for given coordinates and date range.
 */
const getForecast = async (lat, lng, options = {}) => {
  const { numDays = 7 } = options;

  const params = new URLSearchParams({
    latitude: lat,
    longitude: lng,
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode,windspeed_10m_max',
    timezone: 'auto',
    forecast_days: Math.min(numDays, 16),
  });

  const res = await fetch(`${OPEN_METEO_BASE}?${params.toString()}`);
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Open-Meteo API error ${res.status}: ${errBody}`);
  }

  const data = await res.json();
  const daily = data.daily;
  if (!daily) return [];

  return daily.time.map((date, i) => ({
    date,
    tempMax: daily.temperature_2m_max[i],
    tempMin: daily.temperature_2m_min[i],
    precipitation: daily.precipitation_sum[i],
    weatherCode: daily.weathercode[i],
    windSpeed: daily.windspeed_10m_max[i],
    condition: weatherCodeToCondition(daily.weathercode[i]),
    isRainy: (daily.precipitation_sum[i] || 0) > 5,
  }));
};

/**
 * Map WMO weather codes to human-readable conditions.
 */
const weatherCodeToCondition = (code) => {
  if (code === 0) return 'Trời quang';
  if (code <= 3) return 'Có mây';
  if (code <= 49) return 'Có sương mù';
  if (code <= 59) return 'Mưa phùn';
  if (code <= 69) return 'Mưa';
  if (code <= 79) return 'Tuyết';
  if (code <= 84) return 'Mưa rào';
  if (code <= 86) return 'Mưa tuyết';
  if (code >= 95) return 'Dông';
  return 'Không xác định';
};

module.exports = { getForecast };
