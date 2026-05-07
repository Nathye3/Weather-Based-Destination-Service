/* ============================================
   API.JS - All API Fetch Logic
   Weather-Based Destination Service
   ============================================ */

/**
 * API Configuration
 * Replace with your own OpenWeatherMap API key
 * Get one free at: https://openweathermap.org/api
 */
const API_CONFIG = {
  WEATHER_API_KEY: 'YOUR_API_KEY_HERE',
  WEATHER_BASE_URL: 'https://api.openweathermap.org/data/2.5',
  GEOCODING_URL: 'https://api.openweathermap.org/geo/1.0',
  UNITS: 'metric'
};

/* ---------- Current Weather ---------- */

/**
 * Fetch current weather data for a city
 * @param {string} city - City name to search
 * @returns {object} Weather data
 */
async function fetchWeatherByCity(city) {
  try {
    const url = `${API_CONFIG.WEATHER_BASE_URL}/weather?q=${encodeURIComponent(city)}&units=${API_CONFIG.UNITS}&appid=${API_CONFIG.WEATHER_API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('City not found. Please check the spelling and try again.');
      }
      if (response.status === 401) {
        throw new Error('Invalid API key. Please check your OpenWeatherMap API key.');
      }
      throw new Error(`Weather API error: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching weather by city:', error);
    throw error;
  }
}

/**
 * Fetch current weather data by coordinates
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {object} Weather data
 */
async function fetchWeatherByCoords(lat, lon) {
  try {
    const url = `${API_CONFIG.WEATHER_BASE_URL}/weather?lat=${lat}&lon=${lon}&units=${API_CONFIG.UNITS}&appid=${API_CONFIG.WEATHER_API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching weather by coords:', error);
    throw error;
  }
}

/* ---------- 5-Day Forecast ---------- */

/**
 * Fetch 5-day weather forecast
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {object} Forecast data
 */
async function fetchForecast(lat, lon) {
  try {
    const url = `${API_CONFIG.WEATHER_BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=${API_CONFIG.UNITS}&appid=${API_CONFIG.WEATHER_API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Forecast API error: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching forecast:', error);
    throw error;
  }
}

/* ---------- UV Index ---------- */

/**
 * Fetch UV index (simulated since OneCall requires paid plan)
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {number} UV index value
 */
async function fetchUVIndex(lat, lon) {
  // UV Index simulation based on latitude and time of day
  // In production, use OpenWeatherMap One Call API
  try {
    const hour = new Date().getHours();
    const latFactor = Math.max(0, 1 - Math.abs(lat) / 90);
    let timeFactor = 0;

    if (hour >= 6 && hour <= 18) {
      timeFactor = Math.sin(((hour - 6) / 12) * Math.PI);
    }

    const uvIndex = Math.round((latFactor * timeFactor * 11) * 10) / 10;
    return Math.max(0, Math.min(11, uvIndex));
  } catch (error) {
    console.error('Error calculating UV index:', error);
    return 0;
  }
}

/* ---------- Air Quality ---------- */

/**
 * Fetch air quality data
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {object} Air quality data
 */
async function fetchAirQuality(lat, lon) {
  try {
    const url = `${API_CONFIG.WEATHER_BASE_URL}/air_pollution?lat=${lat}&lon=${lon}&appid=${API_CONFIG.WEATHER_API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Air Quality API error: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching air quality:', error);
    // Return simulated data on error
    return {
      list: [{
        main: { aqi: Math.floor(Math.random() * 3) + 1 }
      }]
    };
  }
}

/* ---------- Destinations Data ---------- */

/**
 * Load destinations from local JSON file
 * @returns {Array} Array of destination objects
 */
async function fetchDestinations() {
  try {
    const response = await fetch('data/destinations.json');

    if (!response.ok) {
      throw new Error('Failed to load destinations data');
    }

    const data = await response.json();
    return data.destinations;
  } catch (error) {
    console.error('Error loading destinations:', error);
    throw error;
  }
}

/* ---------- Helper: Check if API key is configured ---------- */

/**
 * Check if the API key has been set
 * @returns {boolean} Whether API key is configured
 */
function isApiKeyConfigured() {
  return API_CONFIG.WEATHER_API_KEY !== 'YOUR_API_KEY_HERE' &&
         API_CONFIG.WEATHER_API_KEY.length > 0;
}

/* ---------- Helper: Generate Demo Weather Data ---------- */

/**
 * Generate demo weather data when API key is not configured
 * @param {string} cityName - City name for demo
 * @returns {object} Simulated weather data
 */
function generateDemoWeather(cityName = 'Jakarta') {
  const conditions = [
    { id: 800, main: 'Clear', description: 'clear sky', icon: '01d' },
    { id: 801, main: 'Clouds', description: 'few clouds', icon: '02d' },
    { id: 802, main: 'Clouds', description: 'scattered clouds', icon: '03d' },
    { id: 500, main: 'Rain', description: 'light rain', icon: '10d' },
    { id: 501, main: 'Rain', description: 'moderate rain', icon: '10d' }
  ];

  const randomCondition = conditions[Math.floor(Math.random() * conditions.length)];
  const temp = Math.round(25 + Math.random() * 10);
  const now = Math.floor(Date.now() / 1000);

  return {
    name: cityName,
    sys: {
      country: 'ID',
      sunrise: now - 21600,
      sunset: now + 21600
    },
    coord: { lat: -6.2088, lon: 106.8456 },
    main: {
      temp: temp,
      feels_like: temp + 2,
      humidity: Math.round(60 + Math.random() * 30),
      pressure: 1013
    },
    weather: [randomCondition],
    wind: {
      speed: Math.round(Math.random() * 10 * 10) / 10,
      deg: Math.round(Math.random() * 360)
    },
    clouds: { all: Math.round(Math.random() * 100) },
    visibility: 10000,
    dt: now
  };
}

/**
 * Generate demo forecast data
 * @returns {object} Simulated 5-day forecast
 */
function generateDemoForecast() {
  const forecasts = [];
  const now = Math.floor(Date.now() / 1000);
  const icons = ['01d', '02d', '03d', '04d', '09d', '10d'];
  const descs = ['clear sky', 'few clouds', 'scattered clouds', 'overcast clouds', 'shower rain', 'light rain'];

  for (let i = 0; i < 40; i++) {
    const idx = Math.floor(Math.random() * icons.length);
    const tempBase = 26 + Math.random() * 8;
    forecasts.push({
      dt: now + i * 10800,
      main: {
        temp: Math.round(tempBase * 10) / 10,
        temp_min: Math.round((tempBase - 2) * 10) / 10,
        temp_max: Math.round((tempBase + 2) * 10) / 10,
        humidity: Math.round(60 + Math.random() * 30)
      },
      weather: [{
        id: 800 + idx,
        main: idx < 2 ? 'Clear' : idx < 4 ? 'Clouds' : 'Rain',
        description: descs[idx],
        icon: icons[idx]
      }],
      wind: { speed: Math.round(Math.random() * 10 * 10) / 10 },
      pop: Math.round(Math.random() * 100) / 100,
      dt_txt: new Date((now + i * 10800) * 1000).toISOString().slice(0, 19).replace('T', ' ')
    });
  }

  return { list: forecasts };
}
