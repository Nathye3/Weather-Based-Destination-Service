/* ============================================
   MAP.JS - Interactive Leaflet Map
   Weather-Based Destination Service
   ============================================ */

let myMap = null;
let markerGroup = null;

/**
 * Initialize Leaflet Map
 */
function initializeMap() {
  const mapElement = document.getElementById('map');
  if (!mapElement) return;

  console.log('🗺️ Map - Initializing interactive map...');

  // Center on Indonesia by default (Bandung/Cimahi region coordinates)
  myMap = L.map('map', {
    scrollWheelZoom: false // Disable scroll wheel zoom to allow natural page scrolling
  }).setView([-6.89, 107.55], 6);

  // Add OpenStreetMap tile layers
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(myMap);

  // Create a layer group to hold markers
  markerGroup = L.layerGroup().addTo(myMap);

  // Automatically invalidate map size when the container becomes visible/resizes
  if (typeof ResizeObserver !== 'undefined') {
    const resizeObserver = new ResizeObserver(() => {
      if (myMap) {
        myMap.invalidateSize();
      }
    });
    resizeObserver.observe(mapElement);
  } else {
    // Fallback: invalidate size after a short delay
    setTimeout(() => {
      if (myMap) myMap.invalidateSize();
    }, 500);
  }
}

/**
 * Update map markers based on filtered list of destinations
 * @param {Array} destinations - List of recommended destinations
 */
function updateMapMarkers(destinations) {
  if (!myMap || !markerGroup) return;

  // Invalidate map size before modifying markers to ensure correct layout calculations
  myMap.invalidateSize();

  // Clear previous markers
  markerGroup.clearLayers();

  if (!destinations || destinations.length === 0) return;

  const bounds = [];

  destinations.forEach(dest => {
    if (dest.lat === undefined || dest.lng === undefined) return;

    // Rating text HTML
    const ratingHtml = `<i class="fas fa-star" style="color: #f59e0b; margin-right: 3px;"></i>${dest.rating.toFixed(1)}`;
    
    // Currency/price tag
    const priceFormatted = dest.budgetValue === 0 ? 'Free' : `Rp ${dest.budgetValue.toLocaleString('id-ID')}`;

    // Custom popup HTML
    const popupHtml = `
      <div style="width: 200px; font-family: 'Poppins', sans-serif;">
        <img src="${dest.image}" style="width: 100%; height: 100px; object-fit: cover; border-radius: 8px; margin-bottom: 8px;" onerror="this.src='assets/images/beach.png'">
        <h4 style="margin: 0 0 5px 0; font-size: 0.95rem; font-weight: 700; color: #2d3748;">${dest.name}</h4>
        <p style="margin: 0 0 5px 0; font-size: 0.75rem; color: #57606f;"><i class="fas fa-map-marker-alt" style="color: #0084ff; margin-right: 5px;"></i>${dest.location}</p>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; font-size: 0.8rem;">
          <span style="font-weight: 600; color: #2d3748;">${priceFormatted}</span>
          <span style="font-weight: 600; color: #2d3748;">${ratingHtml}</span>
        </div>
      </div>
    `;

    // Create marker
    const marker = L.marker([dest.lat, dest.lng]);
    marker.bindPopup(popupHtml);
    marker.addTo(markerGroup);

    bounds.push([dest.lat, dest.lng]);
  });

  // Fit map boundaries to contain all markers
  if (bounds.length > 0) {
    myMap.fitBounds(bounds, {
      padding: [40, 40],
      maxZoom: 13
    });
  }
}
