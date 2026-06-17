/* ============================================
   API.JS - Frontend API Logic (Backend Proxy)
   Weather-Based Destination Service
   ============================================ */

/**
 * Fetch current weather data for a city from local backend proxy
 * @param {string} city - City name to search
 * @returns {object} Weather data
 */
async function fetchWeatherByCity(city) {
  try {
    const url = `/api/weather/city?q=${encodeURIComponent(city)}`;
    const response = await fetch(url);

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || `Weather API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching weather by city:', error);
    throw error;
  }
}

/**
 * Fetch current weather data by coordinates from local backend proxy
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {object} Weather data
 */
async function fetchWeatherByCoords(lat, lon) {
  try {
    const url = `/api/weather/coords?lat=${lat}&lon=${lon}`;
    const response = await fetch(url);

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || `Weather API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching weather by coords:', error);
    throw error;
  }
}

/**
 * Fetch 5-day weather forecast from local backend proxy
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {object} Forecast data
 */
async function fetchForecast(lat, lon) {
  try {
    const url = `/api/weather/forecast?lat=${lat}&lon=${lon}`;
    const response = await fetch(url);

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || `Forecast API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching forecast:', error);
    throw error;
  }
}

/**
 * Fetch UV index (calculated on client side based on lat/lon and time)
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {number} UV index value
 */
async function fetchUVIndex(lat, lon) {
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

/**
 * Fetch air quality data from local backend proxy
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {object} Air quality data
 */
async function fetchAirQuality(lat, lon) {
  try {
    const url = `/api/weather/air_quality?lat=${lat}&lon=${lon}`;
    const response = await fetch(url);

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || `Air Quality API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching air quality:', error);
    return {
      list: [{
        main: { aqi: Math.floor(Math.random() * 3) + 1 }
      }]
    };
  }
}

/**
 * Load destinations from backend API
 * @returns {Array} Array of destination objects
 */
async function fetchDestinations() {
  try {
    const response = await fetch('/api/destinations');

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

/**
 * Fetch reviews for a specific destination
 * @param {number} destinationId - Destination ID
 * @returns {Array} Array of review objects
 */
async function fetchReviews(destinationId) {
  try {
    const response = await fetch(`/api/destinations/${destinationId}/reviews`);
    if (!response.ok) {
      throw new Error('Failed to load reviews');
    }
    const data = await response.json();
    return data.reviews || [];
  } catch (error) {
    console.error(`Error loading reviews for destination ${destinationId}:`, error);
    return [];
  }
}

/**
 * Submit a new review for a destination
 * @param {number} destinationId - Destination ID
 * @param {object} reviewData - Review data (comfort_rating, weather_condition, review_text)
 * @returns {object} API response
 */
async function submitReview(destinationId, reviewData) {
  try {
    const token = localStorage.getItem('weathergo_token');
    if (!token) throw new Error('You must be logged in to submit a review');

    const response = await fetch(`/api/destinations/${destinationId}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(reviewData)
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || 'Failed to submit review');
    }

    return await response.json();
  } catch (error) {
    console.error('Error submitting review:', error);
    throw error;
  }
}

/**
 * Helper to check if API is configured (always true now because the backend handles it)
 * @returns {boolean}
 */
function isApiKeyConfigured() {
  return true;
}
