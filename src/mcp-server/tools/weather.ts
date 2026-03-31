export interface WeatherData {
  city: string;
  temp: number;
  feelsLike: number;
  description: string;
  humidity: number;
  windSpeed: number;
}

export async function getWeather(
  city: string
): Promise<{ data?: WeatherData; error?: string }> {
  try {
    // Step 1: Geocode the city using Open-Meteo Geocoding API (free, no key)
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en`;
    const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(10000) });

    if (!geoRes.ok) return { error: `Geocoding error: ${geoRes.status}` };

    const geoData = await geoRes.json();
    if (!geoData.results?.length)
      return { error: `City "${city}" not found.` };

    const { latitude, longitude, name } = geoData.results[0];

    // Step 2: Get weather from Open-Meteo (free, no key, open source)
    const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;
    const wxRes = await fetch(wxUrl, { signal: AbortSignal.timeout(10000) });

    if (!wxRes.ok) return { error: `Weather API error: ${wxRes.status}` };

    const wxData = await wxRes.json();
    const c = wxData.current;

    return {
      data: {
        city: name,
        temp: Math.round(c.temperature_2m),
        feelsLike: Math.round(c.apparent_temperature),
        description: weatherCodeToText(c.weather_code),
        humidity: c.relative_humidity_2m,
        windSpeed: c.wind_speed_10m,
      },
    };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "Weather request timed out." };
    return { error: `Weather fetch failed: ${err.message}` };
  }
}

function weatherCodeToText(code: number): string {
  const map: Record<number, string> = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snowfall",
    73: "Moderate snowfall",
    75: "Heavy snowfall",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
  };
  return map[code] || "Unknown";
}

export function formatWeather(data: {
  data?: WeatherData;
  error?: string;
}): string {
  if (data.error) return `⚠️ Weather Error: ${data.error}`;
  const w = data.data!;
  return `🌤️ **Weather in ${w.city}**

🌡️ Temperature: **${w.temp}°C** (feels like ${w.feelsLike}°C)
☁️ Condition: ${w.description}
💧 Humidity: ${w.humidity}%
💨 Wind: ${w.windSpeed} km/h`;
}
