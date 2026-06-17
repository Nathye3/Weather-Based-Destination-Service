/* ============================================
   MAP.JS - Interactive Leaflet Map
   Weather-Based Destination Service
   ============================================ */

let myMap = null;
let markerGroup = null;
let routePolyline = null;
let routeMarker = null;
let routeTooltip = null;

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

  // Clear previous markers & routes
  markerGroup.clearLayers();
  if (routePolyline) {
    myMap.removeLayer(routePolyline);
    routePolyline = null;
  }
  if (routeMarker) {
    myMap.removeLayer(routeMarker);
    routeMarker = null;
  }
  if (routeTooltip) {
    myMap.removeLayer(routeTooltip);
    routeTooltip = null;
  }

  if (!destinations || destinations.length === 0) return;

  const bounds = [];

  destinations.forEach(dest => {
    if (dest.lat === undefined || dest.lng === undefined) return;

    // Rating text HTML
    const ratingHtml = `<i class="fas fa-star" style="color: #f59e0b; margin-right: 3px;"></i>${dest.rating.toFixed(1)}`;
    
    // Currency/price tag
    const priceFormatted = dest.budgetValue === 0 ? 'Free' : `Rp ${dest.budgetValue.toLocaleString('id-ID')}`;

    // Custom popup HTML (includes route button)
    const popupHtml = `
      <div style="width: 200px; font-family: 'Poppins', sans-serif;">
        <img src="${dest.image}" style="width: 100%; height: 100px; object-fit: cover; border-radius: 8px; margin-bottom: 8px;" onerror="this.src='assets/images/beach.png'">
        <h4 style="margin: 0 0 5px 0; font-size: 0.95rem; font-weight: 700; color: #2d3748;">${dest.name}</h4>
        <p style="margin: 0 0 5px 0; font-size: 0.75rem; color: #57606f;"><i class="fas fa-map-marker-alt" style="color: #0084ff; margin-right: 5px;"></i>${dest.location}</p>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; font-size: 0.8rem;">
          <span style="font-weight: 600; color: #2d3748;">${priceFormatted}</span>
          <span style="font-weight: 600; color: #2d3748;">${ratingHtml}</span>
        </div>
        <button onclick="calculateAndShowRoute(${dest.lat}, ${dest.lng}, '${dest.name.replace(/'/g, "\\'")}')" style="margin-top: 10px; width: 100%; border: none; background: #3b82f6; color: white; padding: 7px 12px; border-radius: 6px; font-family: 'Poppins', sans-serif; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); transition: background 0.3s;">
          <i class="fas fa-route"></i> Lihat Rute
        </button>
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

/**
 * Calculate route from user location to destination and show on Leaflet map
 * @param {number} destLat - Destination Latitude
 * @param {number} destLng - Destination Longitude
 * @param {string} destName - Destination Name
 */
async function calculateAndShowRoute(destLat, destLng, destName) {
  if (!myMap) {
    showToast('Peta belum siap.', 'error');
    return;
  }

  showToast('Mendeteksi lokasi Anda...', 'info');

  try {
    let loc;
    if (typeof getUserLocation === 'function') {
      loc = await getUserLocation();
    } else {
      throw new Error('Fungsi deteksi lokasi tidak tersedia.');
    }

    showToast('Menghitung rute...', 'info');

    // Remove existing layers
    if (routePolyline) myMap.removeLayer(routePolyline);
    if (routeMarker) myMap.removeLayer(routeMarker);
    if (routeTooltip) myMap.removeLayer(routeTooltip);

    // Create a custom icon for "Lokasi Anda"
    const userIcon = L.divIcon({
      className: 'user-location-marker',
      html: '<div style="background-color: #3b82f6; width: 14px; height: 14px; border: 3px solid white; border-radius: 50%; box-shadow: 0 0 10px rgba(0, 132, 255, 0.6); position: relative;"></div>',
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });

    routeMarker = L.marker([loc.lat, loc.lng], { icon: userIcon })
      .bindPopup('<b>Lokasi Anda</b>')
      .addTo(myMap);

    // Call OSRM public API
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${loc.lng},${loc.lat};${destLng},${destLat}?overview=full&geometries=geojson`;

    try {
      const response = await fetch(osrmUrl);
      if (!response.ok) throw new Error('OSRM API returned error');
      const data = await response.json();

      if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
        throw new Error('No route found');
      }

      const route = data.routes[0];
      const distanceKm = (route.distance / 1000).toFixed(1);
      const durationMin = Math.round(route.duration / 60);

      // Draw route path
      // Draw route path with Dual-Line glowing effect
      const routeLayerGroup = L.layerGroup();
      
      const glowLine = L.geoJSON(route.geometry, {
        style: {
          color: '#3b82f6',
          weight: 10,
          opacity: 0.25,
          lineCap: 'round',
          lineJoin: 'round'
        }
      });

      const solidLine = L.geoJSON(route.geometry, {
        style: {
          color: '#2563eb',
          weight: 4,
          opacity: 1.0,
          lineCap: 'round',
          lineJoin: 'round'
        }
      });

      glowLine.addTo(routeLayerGroup);
      solidLine.addTo(routeLayerGroup);
      routeLayerGroup.addTo(myMap);

      routePolyline = routeLayerGroup;

      // Midpoint coordinate
      const coords = route.geometry.coordinates;
      const midIdx = Math.floor(coords.length / 2);
      const midPoint = coords[midIdx]; // [lng, lat]

      // Create route tooltip labels (similar to Google Maps)
      routeTooltip = L.tooltip({
        permanent: true,
        direction: 'top',
        className: 'route-label-tooltip'
      })
      .setContent(`
        <div style="font-family: 'Poppins', sans-serif; font-size: 0.8rem; line-height: 1.3; text-align: center;">
          <div style="color: #1e293b; font-weight: 700;">${durationMin} mnt</div>
          <div style="color: #64748b; font-weight: 500; font-size: 0.7rem;">${distanceKm} km</div>
        </div>
      `)
      .setLatLng([midPoint[1], midPoint[0]])
      .addTo(myMap);

      // Fit map bounds
      const bounds = L.latLngBounds([loc.lat, loc.lng], [destLat, destLng]);
      myMap.fitBounds(bounds, { padding: [55, 55] });

      showToast(`Rute ke ${destName} ditemukan: ${distanceKm} km (${durationMin} mnt)`, 'success');

    } catch (routeErr) {
      console.warn('OSRM routing failed, drawing straight line fallback:', routeErr);

      // Straight line distance
      let distanceKm = 0;
      if (typeof calculateDistance === 'function') {
        distanceKm = calculateDistance(loc.lat, loc.lng, destLat, destLng);
      } else {
        const R = 6371;
        const dLat = (destLat - loc.lat) * Math.PI / 180;
        const dLon = (destLng - loc.lng) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(loc.lat * Math.PI / 180) * Math.cos(destLat * Math.PI / 180) *
                  Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        distanceKm = (R * c).toFixed(1);
      }

      const durationMin = Math.max(1, Math.round((distanceKm / 45) * 60)); // 45 km/h estimate

      // Draw straight fallback polyline with dual-line effect
      const routeLayerGroupFallback = L.layerGroup();

      const glowLineFallback = L.polyline([[loc.lat, loc.lng], [destLat, destLng]], {
        color: '#3b82f6',
        weight: 9,
        opacity: 0.2,
        lineCap: 'round'
      });

      const solidLineFallback = L.polyline([[loc.lat, loc.lng], [destLat, destLng]], {
        color: '#2563eb',
        weight: 3,
        dashArray: '6, 6',
        opacity: 1.0,
        lineCap: 'round'
      });

      glowLineFallback.addTo(routeLayerGroupFallback);
      solidLineFallback.addTo(routeLayerGroupFallback);
      routeLayerGroupFallback.addTo(myMap);

      routePolyline = routeLayerGroupFallback;

      const midLat = (loc.lat + destLat) / 2;
      const midLng = (loc.lng + destLng) / 2;

      routeTooltip = L.tooltip({
        permanent: true,
        direction: 'top',
        className: 'route-label-tooltip'
      })
      .setContent(`
        <div style="font-family: 'Poppins', sans-serif; font-size: 0.8rem; line-height: 1.3; text-align: center;">
          <div style="color: #1e293b; font-weight: 700;">${durationMin} mnt (est)</div>
          <div style="color: #64748b; font-weight: 500; font-size: 0.7rem;">${distanceKm} km</div>
        </div>
      `)
      .setLatLng([midLat, midLng])
      .addTo(myMap);

      const bounds = L.latLngBounds([loc.lat, loc.lng], [destLat, destLng]);
      myMap.fitBounds(bounds, { padding: [55, 55] });

      showToast(`Menggambar rute langsung: ${distanceKm} km`, 'success');
    }

  } catch (error) {
    console.error('Route error:', error);
    showToast(error.message || 'Gagal menghitung rute.', 'error');
  }
}

// Expose function to window object so it is accessible from inline onclick handler
window.calculateAndShowRoute = calculateAndShowRoute;
