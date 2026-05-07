/* ============================================
   NEARBY.JS - Geolocation & Nearby Destinations
   Weather-Based Destination Service
   ============================================ */

/* ---------- Module State ---------- */
let userLocation = null;

/* ---------- Get User Location ---------- */

/**
 * Get user's current location using Geolocation API
 * @returns {Promise<object>} Object with lat and lng
 */
async function getUserLocation() {
  return new Promise((resolve, reject) => {
    // Check if Geolocation is supported
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }

    // Request location
    navigator.geolocation.getCurrentPosition(
      (position) => {
        userLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy
        };
        resolve(userLocation);
      },
      (error) => {
        let message = 'Unable to get your location.';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = 'Location access was denied. Please enable location permissions.';
            break;
          case error.POSITION_UNAVAILABLE:
            message = 'Location information is unavailable.';
            break;
          case error.TIMEOUT:
            message = 'Location request timed out. Please try again.';
            break;
        }
        reject(new Error(message));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // Cache for 5 minutes
      }
    );
  });
}

/* ---------- Calculate Distance ---------- */

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of point 1
 * @param {number} lon1 - Longitude of point 1
 * @param {number} lat2 - Latitude of point 2
 * @param {number} lon2 - Longitude of point 2
 * @returns {number} Distance in kilometers
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10; // Round to 1 decimal
}

/**
 * Convert degrees to radians
 * @param {number} degrees - Degrees to convert
 * @returns {number} Radians
 */
function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

/* ---------- Get Nearby Destinations ---------- */

/**
 * Get destinations sorted by distance from user
 * @param {Array} destinations - All destinations
 * @param {object} location - User location {lat, lng}
 * @param {number} maxDistance - Maximum distance in km (default: no limit)
 * @returns {Array} Destinations with distance, sorted by proximity
 */
function getNearbyDestinations(destinations, location, maxDistance = Infinity) {
  if (!location || !destinations) return [];

  // Calculate distance for each destination
  const withDistance = destinations.map(dest => ({
    ...dest,
    distance: calculateDistance(
      location.lat, location.lng,
      dest.lat, dest.lng
    )
  }));

  // Filter by max distance
  const filtered = maxDistance < Infinity
    ? withDistance.filter(d => d.distance <= maxDistance)
    : withDistance;

  // Sort by distance (nearest first)
  filtered.sort((a, b) => a.distance - b.distance);

  return filtered;
}

/* ---------- Render Nearby Section ---------- */

/**
 * Initialize and render the nearby destinations section
 */
async function initNearbySection() {
  const container = document.getElementById('nearby-grid');
  const statusEl = document.getElementById('nearby-status');

  if (!container) return;

  // Show loading
  renderSkeletonCards('nearby-grid', 4);

  if (statusEl) {
    statusEl.innerHTML = `
      <span class="status-dot"></span>
      Detecting your location...
    `;
    statusEl.className = 'nearby-status';
  }

  try {
    // Get user location
    const location = await getUserLocation();

    // Update status
    if (statusEl) {
      statusEl.innerHTML = `
        <span class="status-dot"></span>
        Location detected • Showing nearby destinations
      `;
    }

    // Get nearby destinations
    const nearby = getNearbyDestinations(allDestinations, location);

    // Show top 8 nearest
    renderDestinations(nearby.slice(0, 8), 'nearby-grid');

    // Show toast
    showToast(`Found ${nearby.length} destinations near you!`, 'success');

  } catch (error) {
    console.error('Nearby section error:', error);

    if (statusEl) {
      statusEl.innerHTML = `
        <span class="status-dot"></span>
        ${error.message}
      `;
      statusEl.className = 'nearby-status error';
    }

    // Show all destinations sorted by rating as fallback
    const fallback = [...allDestinations]
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 8);

    renderDestinations(fallback, 'nearby-grid');
    showToast(error.message, 'error');
  }
}

/* ---------- Refresh Nearby ---------- */

/**
 * Refresh nearby destinations with current location
 */
async function refreshNearby() {
  userLocation = null; // Force re-fetch
  await initNearbySection();
}

/* ---------- Format Distance Display ---------- */

/**
 * Format distance for display
 * @param {number} distance - Distance in km
 * @returns {string} Formatted distance string
 */
function formatDistance(distance) {
  if (distance < 1) {
    return `${Math.round(distance * 1000)} m`;
  } else if (distance < 100) {
    return `${distance.toFixed(1)} km`;
  } else {
    return `${Math.round(distance)} km`;
  }
}
