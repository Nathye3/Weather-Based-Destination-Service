/* ============================================
   RECOMMENDATION.JS - Destination Recommendations
   Weather-Based Destination Service
   ============================================ */

/* ---------- Module State ---------- */
let allDestinations = [];
let filteredDestinations = [];
let currentWeatherTag = 'all';
let currentBudgetFilter = 'all';
let currentActivityFilter = 'all';

/* ---------- Initialize Destinations ---------- */

/**
 * Load destinations from JSON and store them
 * @returns {Array} Loaded destinations
 */
async function initializeDestinations() {
  try {
    allDestinations = await fetchDestinations();
    filteredDestinations = [...allDestinations];
    return allDestinations;
  } catch (error) {
    console.error('Failed to load destinations:', error);
    showToast('Failed to load destinations. Please refresh the page.', 'error');
    return [];
  }
}

/* ---------- Weather-Based Filtering ---------- */

/**
 * Get recommended destinations based on weather
 * @param {string} weatherTag - Weather condition tag
 * @returns {Array} Filtered destinations
 */
function getWeatherRecommendations(weatherTag) {
  currentWeatherTag = weatherTag;

  // Define which categories match each weather condition
  const weatherCategoryMap = {
    sunny: ['beach', 'garden', 'nature', 'temple', 'resort', 'market', 'landmark'],
    rainy: ['cafe', 'museum', 'market', 'landmark'],
    cold: ['mountain', 'lake', 'waterfall', 'cafe'],
    cloudy: ['waterfall', 'temple', 'garden', 'nature', 'museum', 'market'],
    clear: ['beach', 'temple', 'market', 'garden', 'nature', 'landmark', 'resort']
  };

  const matchingCategories = weatherCategoryMap[weatherTag] || [];

  // Sort: matching weather destinations first, then others
  const scored = allDestinations.map(dest => {
    let score = 0;

    // Weather tag match
    if (dest.weatherTag === weatherTag) score += 3;

    // Category match
    if (matchingCategories.includes(dest.category)) score += 2;

    // Higher rating bonus
    score += dest.rating / 5;

    return { ...dest, score };
  });

  // Sort by score descending
  scored.sort((a, b) => b.score - a.score);

  return scored;
}

/* ---------- Apply All Filters ---------- */

/**
 * Apply all active filters and render results
 */
function applyFilters() {
  let results = currentWeatherTag === 'all'
    ? [...allDestinations]
    : getWeatherRecommendations(currentWeatherTag);

  // Apply budget filter
  if (currentBudgetFilter !== 'all') {
    results = filterByBudget(results, currentBudgetFilter);
  }

  // Apply activity filter
  if (currentActivityFilter !== 'all') {
    results = results.filter(dest =>
      dest.activities.some(act =>
        act.toLowerCase().includes(currentActivityFilter.toLowerCase())
      )
    );
  }

  filteredDestinations = results;
  renderDestinations(results, 'destinations-grid');
}

/* ---------- Render Destination Cards ---------- */

/**
 * Render destination cards to a container
 * @param {Array} destinations - Array of destination objects
 * @param {string} containerId - Container element ID
 */
function renderDestinations(destinations, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Clear container
  container.innerHTML = '';

  // No results
  if (!destinations || destinations.length === 0) {
    container.innerHTML = `
      <div class="no-results">
        <i class="fas fa-map-marker-alt"></i>
        <h3>No Destinations Found</h3>
        <p>Try adjusting your filters or search for a different location.</p>
      </div>
    `;
    return;
  }

  // Render each card
  destinations.forEach((dest, index) => {
    const card = createDestinationCard(dest, index);
    container.appendChild(card);
  });

  // Trigger animations
  observeCards();

  // Update map markers if leaflet map is initialized
  if (typeof updateMapMarkers === 'function') {
    updateMapMarkers(destinations);
  }
}

/* ---------- Create Destination Card ---------- */

/**
 * Create a single destination card element
 * @param {object} dest - Destination data
 * @param {number} index - Card index for stagger animation
 * @returns {HTMLElement} Card element
 */
function createDestinationCard(dest, index) {
  const card = document.createElement('div');
  card.className = `destination-card fade-in stagger-${Math.min(index % 6 + 1, 6)}`;
  card.dataset.id = dest.id;
  card.dataset.budget = dest.budget;
  card.dataset.weather = dest.weatherTag;
  card.dataset.category = dest.category;

  // Determine budget badge class
  let budgetClass = 'badge-budget';
  if (dest.budget === 'Free') budgetClass = 'badge-free';
  else if (dest.budget === 'Luxury') budgetClass = 'badge-luxury';

  // Format distance
  const distanceText = dest.distance > 0
    ? `${dest.distance < 1 ? (dest.distance * 1000).toFixed(0) + ' m' : dest.distance.toFixed(1) + ' km'}`
    : '';

  card.innerHTML = `
    <div class="card-image">
      <img src="${dest.image}" alt="${dest.name}" loading="lazy"
           onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 220%22><rect fill=%22%23e8ecef%22 width=%22400%22 height=%22220%22/><text x=%22200%22 y=%22120%22 fill=%22%230084ff%22 font-size=%2240%22 text-anchor=%22middle%22>🌍</text></svg>'">
      <div class="card-badge">
        <span class="badge badge-weather"><i class="fas ${getWeatherFAIcon(dest.weatherTag === 'sunny' ? 800 : dest.weatherTag === 'rainy' ? 500 : dest.weatherTag === 'cold' ? 600 : 802)}"></i> ${dest.weatherTag}</span>
        <span class="badge ${budgetClass}"><i class="fas fa-tag"></i> ${dest.budget}</span>
      </div>
      <div class="card-rating">
        <i class="fas fa-star"></i>
        <span>${dest.rating}</span>
      </div>
      ${distanceText ? `
        <div class="distance-badge">
          <i class="fas fa-route"></i> ${distanceText}
        </div>
      ` : ''}
    </div>

    <div class="card-body">
      <h4>${dest.name}</h4>
      <div class="card-location">
        <i class="fas fa-map-marker-alt"></i>
        <span>${dest.location}</span>
      </div>
      <p class="card-description">${dest.description}</p>

      <div class="card-activities">
        ${dest.activities.slice(0, 3).map(act => `<span class="activity-tag">${act}</span>`).join('')}
      </div>

      <div class="card-meta">
        <div class="card-meta-item">
          <i class="fas fa-clock"></i>
          <span class="meta-value">${dest.openHours}</span>
        </div>
        <div class="card-meta-item">
          <i class="fas fa-calendar"></i>
          <span class="meta-value">${dest.bestTime}</span>
        </div>
      </div>
    </div>
  `;

  // Add click event to open details modal
  card.addEventListener('click', () => {
    if (typeof openDestinationModal === 'function') {
      openDestinationModal(dest);
    }
  });

  return card;
}

/* ---------- Render Skeleton Cards ---------- */

/**
 * Show skeleton loading cards
 * @param {string} containerId - Container element ID
 * @param {number} count - Number of skeleton cards
 */
function renderSkeletonCards(containerId, count = 6) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = '';

  for (let i = 0; i < count; i++) {
    const skeleton = document.createElement('div');
    skeleton.className = 'skeleton-card';
    skeleton.innerHTML = `
      <div class="skeleton skeleton-image"></div>
      <div class="skeleton-body">
        <div class="skeleton skeleton-title"></div>
        <div class="skeleton skeleton-text"></div>
        <div class="skeleton skeleton-text-short"></div>
        <div class="skeleton-meta">
          <div class="skeleton skeleton-meta-item"></div>
          <div class="skeleton skeleton-meta-item"></div>
        </div>
      </div>
    `;
    container.appendChild(skeleton);
  }
}

/* ---------- Update Weather Tag Filter ---------- */

/**
 * Update recommendations when weather changes
 * @param {object} weatherData - Current weather data
 */
function updateRecommendations(weatherData) {
  const tag = getWeatherTag(weatherData);
  currentWeatherTag = tag;

  // Update the section label
  const recLabel = document.getElementById('rec-weather-label');
  if (recLabel) {
    const labels = {
      sunny: '☀️ Sunny Day Recommendations',
      rainy: '🌧️ Rainy Day Escapes',
      cold: '❄️ Cold Weather Adventures',
      cloudy: '☁️ Cloudy Day Picks',
      clear: '🌤️ Clear Sky Destinations'
    };
    recLabel.textContent = labels[tag] || '🌍 Recommended For You';
  }

  applyFilters();
}

/* ---------- Observe Cards for Animation ---------- */

/**
 * Set up intersection observer for card animations
 */
function observeCards() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.destination-card.fade-in').forEach(card => {
    observer.observe(card);
  });
}
