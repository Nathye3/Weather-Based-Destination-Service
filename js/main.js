/* ============================================
   MAIN.JS - Application Entry Point
   Weather-Based Destination Service
   ============================================ */

/* ---------- App State ---------- */
let currentWeatherData = null;
let currentCity = '';

/* ---------- App Initialization ---------- */

/**
 * Initialize the entire application
 * Called when DOM is fully loaded
 */
async function initApp() {
  console.log('🌤️ WeatherGo - Initializing...');

  // 1. Show loading screen
  showLoadingScreen();

  // 2. Initialize UI components
  initNavbar();
  initSmoothScroll();
  createParticles();
  initBackToTop();
  initAccessibility();

  try {
    // 3. Load destinations data
    await initializeDestinations();

    // Initialize Map
    if (typeof initializeMap === 'function') {
      initializeMap();
    }

    // 4. Render initial UI
    renderWeatherPlaceholder();
    renderBudgetFilters('budget-filters');
    renderActivityFilters('activity-filters');
    renderDestinations(allDestinations, 'destinations-grid');

    // 5. Set up event listeners
    setupEventListeners();

  } catch (error) {
    console.error('Initialization error:', error);
    showToast('Something went wrong. Please refresh the page.', 'error');
  } finally {
    // 6. Hide loading screen
    hideLoadingScreen();

    // 7. Initialize scroll animations (ensure this runs!)
    setTimeout(() => {
      initScrollAnimations();
    }, 500);

    // 8. Check for API key
    if (!isApiKeyConfigured()) {
      showToast('Demo mode: Using simulated weather data. Add your OpenWeatherMap API key in js/api.js for live data.', 'info', 8000);
    }

    console.log('✅ WeatherGo - Ready!');
  }
}

/* ---------- Event Listeners ---------- */

/**
 * Set up all event listeners
 */
function setupEventListeners() {
  // Search form
  const searchInput = document.getElementById('search-input');
  const searchBtn = document.getElementById('search-btn');
  const locationBtn = document.getElementById('location-btn');

  // Search button click
  if (searchBtn) {
    searchBtn.addEventListener('click', handleSearch);
  }

  // Search input enter key
  if (searchInput) {
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSearch();
      }
    });
  }

  // Location button
  if (locationBtn) {
    locationBtn.addEventListener('click', handleLocationSearch);
  }

  // Hero search (duplicate for hero section)
  const heroSearchInput = document.getElementById('hero-search-input');
  const heroSearchBtn = document.getElementById('hero-search-btn');
  const heroLocationBtn = document.getElementById('hero-location-btn');

  if (heroSearchBtn) {
    heroSearchBtn.addEventListener('click', handleHeroSearch);
  }

  if (heroSearchInput) {
    heroSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleHeroSearch();
      }
    });
  }

  if (heroLocationBtn) {
    heroLocationBtn.addEventListener('click', handleLocationSearch);
  }

  // Nearby refresh button
  const nearbyRefreshBtn = document.getElementById('nearby-refresh');
  if (nearbyRefreshBtn) {
    nearbyRefreshBtn.addEventListener('click', refreshNearby);
  }
}

/* ---------- Search Handlers ---------- */

/**
 * Handle weather search from the weather section
 */
async function handleSearch() {
  const input = document.getElementById('search-input');
  if (!input) return;

  const city = input.value.trim();
  if (!city) {
    showToast('Please enter a city name', 'error');
    input.focus();
    return;
  }

  await searchWeather(city);
}

/**
 * Handle search from hero section
 */
async function handleHeroSearch() {
  const input = document.getElementById('hero-search-input');
  if (!input) return;

  const city = input.value.trim();
  if (!city) {
    showToast('Please enter a city name', 'error');
    input.focus();
    return;
  }

  // Copy value to main search
  const mainInput = document.getElementById('search-input');
  if (mainInput) mainInput.value = city;

  // Scroll to weather section
  const weatherSection = document.getElementById('weather');
  if (weatherSection) {
    weatherSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Small delay to let scroll finish
  setTimeout(() => searchWeather(city), 500);
}

/**
 * Handle location-based weather search
 */
async function handleLocationSearch() {
  showToast('Detecting your location...', 'info');

  try {
    const location = await getUserLocation();
    await searchWeatherByCoords(location.lat, location.lng);

    // Also initialize nearby section
    initNearbySection();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/* ---------- Weather Search Logic ---------- */

/**
 * Search weather by city name
 * @param {string} city - City to search
 */
async function searchWeather(city) {
  // Show loading
  renderWeatherLoading();

  try {
    let weatherData;
    let forecastData;
    let uvIndex;
    let airQuality;

    if (isApiKeyConfigured()) {
      // Use real API
      weatherData = await fetchWeatherByCity(city);
      forecastData = await fetchForecast(weatherData.coord.lat, weatherData.coord.lon);
      uvIndex = await fetchUVIndex(weatherData.coord.lat, weatherData.coord.lon);
      airQuality = await fetchAirQuality(weatherData.coord.lat, weatherData.coord.lon);
    } else {
      // Use demo data
      weatherData = generateDemoWeather(city);
      forecastData = generateDemoForecast();
      uvIndex = await fetchUVIndex(-6.2, 106.8);
      airQuality = { list: [{ main: { aqi: 2 } }] };
    }

    // Store current data
    currentWeatherData = weatherData;
    currentCity = weatherData.name;

    // Render weather display
    renderCurrentWeather(weatherData, uvIndex);
    renderForecast(forecastData);
    renderTravelScore(weatherData, uvIndex, airQuality);

    // Update destination recommendations based on weather
    updateRecommendations(weatherData);

    showToast(`Weather loaded for ${weatherData.name}`, 'success');

  } catch (error) {
    console.error('Weather search error:', error);
    renderWeatherError(error.message);
    showToast(error.message, 'error');
  }
}

/**
 * Search weather by coordinates
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 */
async function searchWeatherByCoords(lat, lon) {
  renderWeatherLoading();

  try {
    let weatherData;
    let forecastData;
    let uvIndex;
    let airQuality;

    if (isApiKeyConfigured()) {
      weatherData = await fetchWeatherByCoords(lat, lon);
      forecastData = await fetchForecast(lat, lon);
      uvIndex = await fetchUVIndex(lat, lon);
      airQuality = await fetchAirQuality(lat, lon);
    } else {
      weatherData = generateDemoWeather('Your Location');
      weatherData.coord = { lat, lon };
      forecastData = generateDemoForecast();
      uvIndex = await fetchUVIndex(lat, lon);
      airQuality = { list: [{ main: { aqi: 2 } }] };
    }

    currentWeatherData = weatherData;
    currentCity = weatherData.name;

    // Update search input
    const input = document.getElementById('search-input');
    if (input) input.value = weatherData.name;

    renderCurrentWeather(weatherData, uvIndex);
    renderForecast(forecastData);
    renderTravelScore(weatherData, uvIndex, airQuality);
    updateRecommendations(weatherData);

    // Scroll to weather section
    const weatherSection = document.getElementById('weather');
    if (weatherSection) {
      setTimeout(() => {
        weatherSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    }

    showToast(`Weather loaded for ${weatherData.name}`, 'success');

  } catch (error) {
    console.error('Coords weather error:', error);
    renderWeatherError(error.message);
    showToast(error.message, 'error');
  }
}

/* ---------- DOM Ready ---------- */

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);
