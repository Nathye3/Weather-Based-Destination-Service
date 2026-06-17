/* ============================================
   WEATHER.JS - Weather Rendering & Display
   Weather-Based Destination Service
   ============================================ */

/* ---------- Weather Icon Mapping ---------- */

/**
 * Get animated weather icon (emoji) based on weather condition code
 * @param {number} code - OpenWeatherMap weather condition code
 * @param {string} icon - Icon string from API (d/n suffix)
 * @returns {string} Weather emoji
 */
function getWeatherEmoji(code, icon = '01d') {
  const isNight = icon && icon.endsWith('n');

  if (code >= 200 && code < 300) return '⛈️';  // Thunderstorm
  if (code >= 300 && code < 400) return '🌧️';  // Drizzle
  if (code >= 500 && code < 600) return '🌧️';  // Rain
  if (code >= 600 && code < 700) return '❄️';   // Snow
  if (code >= 700 && code < 800) return '🌫️';  // Atmosphere (fog, mist)
  if (code === 800) return isNight ? '🌙' : '☀️'; // Clear
  if (code === 801) return isNight ? '☁️' : '🌤️'; // Few clouds
  if (code === 802) return '⛅';                    // Scattered clouds
  if (code >= 803) return '☁️';                     // Overcast

  return '🌡️';
}

/**
 * Get Font Awesome icon class for weather
 * @param {number} code - Weather condition code
 * @returns {string} Font Awesome icon class
 */
function getWeatherFAIcon(code) {
  if (code >= 200 && code < 300) return 'fa-cloud-bolt';
  if (code >= 300 && code < 400) return 'fa-cloud-rain';
  if (code >= 500 && code < 600) return 'fa-cloud-showers-heavy';
  if (code >= 600 && code < 700) return 'fa-snowflake';
  if (code >= 700 && code < 800) return 'fa-smog';
  if (code === 800) return 'fa-sun';
  if (code <= 802) return 'fa-cloud-sun';
  return 'fa-cloud';
}

/* ---------- Weather Tag from Condition ---------- */

/**
 * Map weather condition to a tag for destination matching
 * @param {object} weatherData - Weather API response
 * @returns {string} Weather tag (sunny, rainy, cold, cloudy, clear)
 */
function getWeatherTag(weatherData) {
  if (!weatherData || !weatherData.weather || !weatherData.weather[0]) return 'clear';

  const code = weatherData.weather[0].id;
  const temp = weatherData.main?.temp || 25;

  if (temp < 20) return 'cold';
  if (code >= 200 && code < 600) return 'rainy';
  if (code >= 600 && code < 700) return 'cold';
  if (code >= 700 && code < 800) return 'cloudy';
  if (code === 800) return 'sunny';
  if (code <= 802) return 'sunny';
  return 'cloudy';
}

/* ---------- Format Helpers ---------- */

/**
 * Format Unix timestamp to time string
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Formatted time
 */
function formatTime(timestamp) {
  const date = new Date(timestamp * 1000);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

/**
 * Format date for forecast display
 * @param {number} timestamp - Unix timestamp
 * @returns {object} Object with day name and date
 */
function formatForecastDate(timestamp) {
  const date = new Date(timestamp * 1000);
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return {
    day: days[date.getDay()],
    date: `${months[date.getMonth()]} ${date.getDate()}`
  };
}

/**
 * Get wind direction label from degrees
 * @param {number} deg - Wind direction in degrees
 * @returns {string} Direction label
 */
function getWindDirection(deg) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(deg / 45) % 8;
  return directions[index];
}

/**
 * Get UV index level label and color
 * @param {number} uv - UV index value
 * @returns {object} Label and color
 */
function getUVLevel(uv) {
  if (uv <= 2) return { label: 'Low', color: '#55efc4' };
  if (uv <= 5) return { label: 'Moderate', color: '#fdcb6e' };
  if (uv <= 7) return { label: 'High', color: '#e17055' };
  if (uv <= 10) return { label: 'Very High', color: '#d63031' };
  return { label: 'Extreme', color: '#6c5ce7' };
}

/* ---------- Render Current Weather ---------- */

/**
 * Render the current weather card
 * @param {object} data - Weather API response
 * @param {number} uvIndex - UV index value
 */
function renderCurrentWeather(data, uvIndex = 0) {
  const container = document.getElementById('weather-display');
  if (!container) return;

  const dashboard = document.querySelector('.weather-dashboard');
  if (dashboard) dashboard.classList.remove('placeholder-active');

  const weatherCode = data.weather[0].id;
  const weatherIcon = data.weather[0].icon;
  const emoji = getWeatherEmoji(weatherCode, weatherIcon);
  const uvInfo = getUVLevel(uvIndex);
  const rainProb = data.clouds?.all || 0;

  container.innerHTML = `
    <div class="weather-current fade-in-scale">
      <div class="weather-location">
        <i class="fas fa-location-dot"></i>
        <h3>${data.name}, ${data.sys.country}</h3>
        <span>${formatTime(data.dt)}</span>
      </div>

      <div class="weather-main">
        <div class="weather-icon-wrapper">
          <span class="weather-animated-icon">${emoji}</span>
        </div>
        <div class="weather-temp">
          <div>
            <span class="temp-value">${Math.round(data.main.temp)}</span>
            <span class="temp-unit">°C</span>
          </div>
          <span class="weather-desc">${data.weather[0].description}</span>
          <span class="feels-like">Feels like ${Math.round(data.main.feels_like)}°C</span>
        </div>
      </div>

      <div class="weather-details">
        <div class="weather-detail-item">
          <i class="fas fa-droplet"></i>
          <span class="detail-value">${data.main.humidity}%</span>
          <span class="detail-label">Humidity</span>
        </div>
        <div class="weather-detail-item">
          <i class="fas fa-wind"></i>
          <span class="detail-value">${data.wind.speed} m/s</span>
          <span class="detail-label">Wind ${getWindDirection(data.wind.deg)}</span>
        </div>
        <div class="weather-detail-item">
          <i class="fas fa-sun"></i>
          <span class="detail-value" style="color: ${uvInfo.color}">${uvIndex}</span>
          <span class="detail-label">UV ${uvInfo.label}</span>
        </div>
        <div class="weather-detail-item">
          <i class="fas fa-cloud-rain"></i>
          <span class="detail-value">${rainProb}%</span>
          <span class="detail-label">Cloud Cover</span>
        </div>
        <div class="weather-detail-item">
          <i class="fas fa-eye"></i>
          <span class="detail-value">${(data.visibility / 1000).toFixed(1)} km</span>
          <span class="detail-label">Visibility</span>
        </div>
        <div class="weather-detail-item">
          <i class="fas fa-gauge-high"></i>
          <span class="detail-value">${data.main.pressure}</span>
          <span class="detail-label">hPa</span>
        </div>
      </div>

      <div class="sun-times">
        <div class="sun-time">
          <i class="fas fa-sun sunrise-icon"></i>
          <div>
            <span class="sun-label">Sunrise</span>
            <span class="sun-value">${formatTime(data.sys.sunrise)}</span>
          </div>
        </div>
        <div class="sun-time">
          <i class="fas fa-moon sunset-icon"></i>
          <div>
            <span class="sun-label">Sunset</span>
            <span class="sun-value">${formatTime(data.sys.sunset)}</span>
          </div>
        </div>
      </div>
    </div>
  `;

  // Trigger fade-in animation
  requestAnimationFrame(() => {
    container.querySelectorAll('.fade-in-scale').forEach(el => el.classList.add('visible'));
  });

  // Trigger weather background animation
  createWeatherAnimation(weatherCode);
}

/* ---------- Render 5-Day Forecast ---------- */

/**
 * Render the 5-day weather forecast
 * @param {object} forecastData - Forecast API response
 */
function renderForecast(forecastData) {
  const container = document.getElementById('forecast-display');
  if (!container) return;

  // Get one forecast per day (noon entries)
  const dailyForecasts = [];
  const seenDays = new Set();

  for (const item of forecastData.list) {
    const date = new Date(item.dt * 1000);
    const dayKey = date.toDateString();
    const hour = date.getHours();

    // Skip today
    if (dayKey === new Date().toDateString()) continue;

    // Take the noon (or closest) reading for each day
    if (!seenDays.has(dayKey) && hour >= 11 && hour <= 14) {
      seenDays.add(dayKey);
      dailyForecasts.push(item);
    }

    if (dailyForecasts.length >= 5) break;
  }

  // Fallback: if we couldn't get 5 days, just take unique days
  if (dailyForecasts.length < 5) {
    for (const item of forecastData.list) {
      const dayKey = new Date(item.dt * 1000).toDateString();
      if (dayKey === new Date().toDateString()) continue;
      if (!seenDays.has(dayKey)) {
        seenDays.add(dayKey);
        dailyForecasts.push(item);
      }
      if (dailyForecasts.length >= 5) break;
    }
  }

  let forecastHTML = `
    <div class="weather-forecast fade-in-scale">
      <h3><i class="fas fa-calendar-days"></i> 5-Day Forecast</h3>
      <div class="forecast-list">
  `;

  dailyForecasts.forEach((item, index) => {
    const { day, date } = formatForecastDate(item.dt);
    const emoji = getWeatherEmoji(item.weather[0].id, item.weather[0].icon);
    const pop = Math.round((item.pop || 0) * 100);

    forecastHTML += `
      <div class="forecast-item stagger-${index + 1}">
        <div class="forecast-day">
          ${day}
          <span>${date}</span>
        </div>
        <div class="forecast-icon" title="${item.weather[0].description}">
          ${emoji}
        </div>
        <div class="forecast-temps">
          <span class="high">${Math.round(item.main.temp_max)}°</span>
          <span class="low"> / ${Math.round(item.main.temp_min)}°</span>
          ${pop > 0 ? `<br><span class="low"><i class="fas fa-droplet" style="font-size:0.7rem;color:var(--accent)"></i> ${pop}%</span>` : ''}
        </div>
      </div>
    `;
  });

  forecastHTML += `
      </div>
    </div>
  `;

  container.innerHTML = forecastHTML;

  requestAnimationFrame(() => {
    container.querySelectorAll('.fade-in-scale').forEach(el => el.classList.add('visible'));
  });
}

/* ---------- Render Weather Placeholder ---------- */

/**
 * Show placeholder when no weather data is loaded
 */
function renderWeatherPlaceholder() {
  const container = document.getElementById('weather-display');
  const forecastContainer = document.getElementById('forecast-display');

  const dashboard = document.querySelector('.weather-dashboard');
  if (dashboard) dashboard.classList.add('placeholder-active');

  if (container) {
    container.innerHTML = `
      <div class="weather-placeholder fade-in-scale visible">
        <i class="fas fa-cloud-sun"></i>
        <h3>Search for Weather</h3>
        <p>Enter a city name or use your current location to see the weather and get personalized destination recommendations.</p>
      </div>
    `;
  }

  if (forecastContainer) {
    forecastContainer.innerHTML = '';
  }
}

/* ---------- Render Weather Error ---------- */

/**
 * Show error message for weather section
 * @param {string} message - Error message to display
 */
function renderWeatherError(message) {
  const container = document.getElementById('weather-display');
  if (!container) return;

  const dashboard = document.querySelector('.weather-dashboard');
  if (dashboard) dashboard.classList.add('placeholder-active');

  container.innerHTML = `
    <div class="weather-error fade-in-scale visible">
      <i class="fas fa-triangle-exclamation"></i>
      <h4>Unable to Load Weather</h4>
      <p>${message}</p>
    </div>
  `;

  const forecastContainer = document.getElementById('forecast-display');
  if (forecastContainer) forecastContainer.innerHTML = '';
}

/* ---------- Render Weather Loading ---------- */

/**
 * Show loading skeleton for weather section
 */
function renderWeatherLoading() {
  const container = document.getElementById('weather-display');
  if (!container) return;

  const dashboard = document.querySelector('.weather-dashboard');
  if (dashboard) dashboard.classList.remove('placeholder-active');

  container.innerHTML = `
    <div class="skeleton-card">
      <div class="skeleton skeleton-image"></div>
      <div class="skeleton-body">
        <div class="skeleton skeleton-title"></div>
        <div class="skeleton skeleton-text"></div>
        <div class="skeleton skeleton-text-short"></div>
      </div>
    </div>
  `;

  const forecastContainer = document.getElementById('forecast-display');
  if (forecastContainer) {
    forecastContainer.innerHTML = `
      <div class="skeleton-card" style="padding: 2rem;">
        <div class="skeleton skeleton-title" style="margin-bottom:1.5rem"></div>
        <div class="skeleton skeleton-text" style="margin-bottom:1rem"></div>
        <div class="skeleton skeleton-text" style="margin-bottom:1rem"></div>
        <div class="skeleton skeleton-text" style="margin-bottom:1rem"></div>
        <div class="skeleton skeleton-text" style="margin-bottom:1rem"></div>
        <div class="skeleton skeleton-text-short"></div>
      </div>
    `;
  }
}

/* ---------- Weather Background Animation ---------- */

/**
 * Create weather-themed background animation
 * @param {number} code - Weather condition code
 */
function createWeatherAnimation(code) {
  const overlay = document.getElementById('weather-animation');
  if (!overlay) return;

  // Clear previous animation
  overlay.innerHTML = '';

  if (code >= 200 && code < 600) {
    // Rain animation
    for (let i = 0; i < 50; i++) {
      const drop = document.createElement('div');
      drop.className = 'rain-drop';
      drop.style.left = `${Math.random() * 100}%`;
      drop.style.height = `${15 + Math.random() * 25}px`;
      drop.style.animationDuration = `${0.5 + Math.random() * 0.5}s`;
      drop.style.animationDelay = `${Math.random() * 2}s`;
      overlay.appendChild(drop);
    }
  } else if (code >= 600 && code < 700) {
    // Snow animation
    for (let i = 0; i < 30; i++) {
      const flake = document.createElement('div');
      flake.className = 'snow-flake';
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.width = `${3 + Math.random() * 6}px`;
      flake.style.height = flake.style.width;
      flake.style.animationDuration = `${3 + Math.random() * 5}s`;
      flake.style.animationDelay = `${Math.random() * 5}s`;
      overlay.appendChild(flake);
    }
  } else if (code >= 802) {
    // Cloud animation
    for (let i = 0; i < 5; i++) {
      const cloud = document.createElement('div');
      cloud.className = 'cloud-element';
      cloud.style.top = `${10 + Math.random() * 40}%`;
      cloud.style.width = `${100 + Math.random() * 200}px`;
      cloud.style.height = `${40 + Math.random() * 60}px`;
      cloud.style.animationDuration = `${20 + Math.random() * 30}s`;
      cloud.style.animationDelay = `${Math.random() * 10}s`;
      overlay.appendChild(cloud);
    }
  }
}

/* ---------- Render Travel Score ---------- */

/**
 * Render travel score indicators
 * @param {object} weatherData - Current weather data
 * @param {number} uvIndex - UV index
 * @param {object} airQuality - Air quality data
 */
function renderTravelScore(weatherData, uvIndex, airQuality) {
  const container = document.getElementById('travel-score');
  if (!container) return;

  // Calculate scores (0-100)
  const scores = calculateTravelScores(weatherData, uvIndex, airQuality);

  container.innerHTML = `
    <div class="travel-score-section fade-in">
      <div class="travel-score-header">
        <h3><i class="fas fa-compass"></i> Travel Score</h3>
        <div class="overall-score">
          <span class="score-number">${scores.overall}</span>
          <span class="score-max">/ 100</span>
        </div>
      </div>

      <div class="score-items">
        <div class="score-item">
          <div class="score-item-header">
            <span class="score-label"><i class="fas fa-temperature-half"></i> Weather Comfort</span>
            <span class="score-value">${scores.comfort}%</span>
          </div>
          <div class="score-bar">
            <div class="score-bar-fill comfort" data-width="${scores.comfort}"></div>
          </div>
        </div>

        <div class="score-item">
          <div class="score-item-header">
            <span class="score-label"><i class="fas fa-users"></i> Crowd Level</span>
            <span class="score-value">${scores.crowd}%</span>
          </div>
          <div class="score-bar">
            <div class="score-bar-fill crowd" data-width="${scores.crowd}"></div>
          </div>
        </div>

        <div class="score-item">
          <div class="score-item-header">
            <span class="score-label"><i class="fas fa-leaf"></i> Air Quality</span>
            <span class="score-value">${scores.air}%</span>
          </div>
          <div class="score-bar">
            <div class="score-bar-fill air" data-width="${scores.air}"></div>
          </div>
        </div>

        <div class="score-item">
          <div class="score-item-header">
            <span class="score-label"><i class="fas fa-car"></i> Traffic</span>
            <span class="score-value">${scores.traffic}%</span>
          </div>
          <div class="score-bar">
            <div class="score-bar-fill traffic" data-width="${scores.traffic}"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Animate score bars
  requestAnimationFrame(() => {
    container.querySelectorAll('.fade-in').forEach(el => el.classList.add('visible'));
    setTimeout(() => {
      container.querySelectorAll('.score-bar-fill').forEach(bar => {
        bar.style.width = bar.dataset.width + '%';
      });
    }, 300);
  });
}

/* ---------- Calculate Travel Scores ---------- */

/**
 * Calculate travel comfort scores based on weather
 * @param {object} weatherData - Current weather
 * @param {number} uvIndex - UV index
 * @param {object} airQuality - Air quality data
 * @returns {object} Scores for each category
 */
function calculateTravelScores(weatherData, uvIndex, airQuality) {
  const temp = weatherData.main.temp;
  const humidity = weatherData.main.humidity;
  const windSpeed = weatherData.wind.speed;
  const weatherCode = weatherData.weather[0].id;

  // Weather Comfort (based on temp, humidity, conditions)
  let comfort = 100;
  if (temp < 15 || temp > 35) comfort -= 30;
  else if (temp < 20 || temp > 32) comfort -= 15;
  if (humidity > 80) comfort -= 15;
  if (humidity > 90) comfort -= 10;
  if (weatherCode >= 200 && weatherCode < 600) comfort -= 20;
  if (windSpeed > 10) comfort -= 10;
  comfort = Math.max(10, Math.min(100, comfort));

  // Crowd Level (simulated based on day/time)
  const hour = new Date().getHours();
  const dayOfWeek = new Date().getDay();
  let crowd = 70;
  if (dayOfWeek === 0 || dayOfWeek === 6) crowd += 15; // Weekend
  if (hour >= 10 && hour <= 16) crowd += 10; // Peak hours
  if (weatherCode >= 500 && weatherCode < 600) crowd -= 20; // Rain reduces crowds
  crowd = Math.max(20, Math.min(100, crowd));

  // Air Quality
  const aqi = airQuality?.list?.[0]?.main?.aqi || 2;
  const airScoreMap = { 1: 95, 2: 80, 3: 60, 4: 35, 5: 15 };
  const air = airScoreMap[aqi] || 70;

  // Traffic (simulated)
  let traffic = 60;
  if (hour >= 7 && hour <= 9) traffic = 85;
  else if (hour >= 16 && hour <= 19) traffic = 90;
  else if (hour >= 22 || hour <= 5) traffic = 30;
  if (dayOfWeek === 0) traffic -= 15;
  traffic = Math.max(10, Math.min(100, traffic));

  // Overall
  const overall = Math.round((comfort + (100 - crowd) + air + (100 - traffic)) / 4);

  return { comfort, crowd, air, traffic, overall };
}
