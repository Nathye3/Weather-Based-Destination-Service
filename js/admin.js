/* ============================================
   ADMIN.JS - Admin Panel Controller & CRUD Logic
   Weather-Based Destination Service
   ============================================ */

let destinationsList = [];
let isEditMode = false;

document.addEventListener('DOMContentLoaded', () => {
  verifyAdminAccess();
  loadDestinationsTable();
  setupEventListeners();
});

/**
 * Check if current user is logged in as Admin, redirect otherwise
 */
function verifyAdminAccess() {
  const token = localStorage.getItem('weathergo_token');
  const userStr = localStorage.getItem('weathergo_user');

  if (!token || !userStr) {
    window.location.href = 'login.html';
    return;
  }

  try {
    const user = JSON.parse(userStr);
    if (user.role !== 'admin') {
      window.location.href = 'index.html';
    }
  } catch (error) {
    window.location.href = 'login.html';
  }
}

/**
 * Setup event listeners for forms, buttons, and modals
 */
function setupEventListeners() {
  // Logout
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('weathergo_token');
      localStorage.removeItem('weathergo_user');
      window.location.href = 'login.html';
    });
  }

  // Search input
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', handleSearch);
  }

  // Modal open
  const addDestBtn = document.getElementById('add-dest-btn');
  const destModal = document.getElementById('dest-modal');
  
  if (addDestBtn) {
    addDestBtn.addEventListener('click', () => {
      openModal(null); // Add Mode
    });
  }

  // Modal close
  const closeBtn = document.getElementById('modal-close-btn');
  const cancelBtn = document.getElementById('modal-cancel-btn');
  
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

  // Form submit
  const destForm = document.getElementById('dest-form');
  if (destForm) {
    destForm.addEventListener('submit', handleFormSubmit);
  }
}

/**
 * Show a toast notification
 */
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const icon = document.getElementById('toast-icon');
  const msgSpan = document.getElementById('toast-message');

  toast.className = `toast show ${type}`;
  msgSpan.textContent = message;

  if (type === 'success') {
    icon.className = 'fas fa-circle-check';
  } else if (type === 'error') {
    icon.className = 'fas fa-circle-exclamation';
  }

  setTimeout(() => {
    toast.classList.remove('show');
  }, 4000);
}

/**
 * Fetch destinations from backend API and render table
 */
async function loadDestinationsTable() {
  const tbody = document.getElementById('destinations-tbody');
  
  try {
    const response = await fetch('/api/destinations');
    if (!response.ok) throw new Error('Gagal mengambil data dari server');

    const data = await response.json();
    destinationsList = data.destinations || [];

    renderTable(destinationsList);
    updateMetrics(destinationsList);

  } catch (error) {
    console.error('Error loading destinations:', error);
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; color: var(--color-red); padding: 30px;">
          <i class="fas fa-circle-exclamation" style="font-size: 1.5rem; margin-bottom: 10px;"></i><br>
          Gagal memuat data: ${error.message}
        </td>
      </tr>
    `;
    showToast(error.message, 'error');
  }
}

/**
 * Render table rows
 * @param {Array} list - Destinations list
 */
function renderTable(list) {
  const tbody = document.getElementById('destinations-tbody');
  tbody.innerHTML = '';

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; color: var(--text-muted); padding: 30px;">
          Tidak ada destinasi ditemukan.
        </td>
      </tr>
    `;
    return;
  }

  list.forEach(dest => {
    const tr = document.createElement('tr');
    
    // Format activities array
    const activitiesStr = Array.isArray(dest.activities) ? dest.activities.join(', ') : '';
    
    // Currency formatting
    const priceFormatted = dest.budgetValue === 0 ? 'Gratis' : `Rp ${dest.budgetValue.toLocaleString('id-ID')}`;

    tr.innerHTML = `
      <td><img src="${dest.image}" class="dest-img-thumb" alt="${dest.name}" onerror="this.src='assets/images/beach.png'"></td>
      <td><strong>${dest.name}</strong></td>
      <td>${dest.location}</td>
      <td><span class="tag-badge" style="background: rgba(255,255,255,0.08); color: var(--text-main); border: 1px solid rgba(255,255,255,0.1);">${dest.category}</span></td>
      <td><span class="tag-badge tag-${dest.weatherTag}">${dest.weatherTag}</span></td>
      <td>${priceFormatted} <small style="display:block; color:var(--text-muted); font-size:0.75rem;">${dest.budget}</small></td>
      <td><i class="fas fa-star" style="color: var(--color-orange);"></i> ${dest.rating.toFixed(1)}</td>
      <td>
        <div class="action-btns">
          <button class="action-btn btn-edit" title="Edit" onclick="openModal(${dest.id})">
            <i class="fas fa-edit"></i>
          </button>
          <button class="action-btn btn-delete" title="Hapus" onclick="deleteDestination(${dest.id}, '${dest.name.replace(/'/g, "\\'")}')">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

/**
 * Filter destinations by search query
 */
function handleSearch(e) {
  const query = e.target.value.toLowerCase().trim();
  const filtered = destinationsList.filter(dest => 
    dest.name.toLowerCase().includes(query) ||
    dest.location.toLowerCase().includes(query) ||
    dest.category.toLowerCase().includes(query) ||
    dest.weatherTag.toLowerCase().includes(query)
  );
  renderTable(filtered);
}

/**
 * Update summary cards
 */
function updateMetrics(list) {
  document.getElementById('metric-total').textContent = list.length;
  
  // Calculate unique categories
  const categories = new Set(list.map(d => d.category));
  document.getElementById('metric-categories').textContent = categories.size;
}

/**
 * Open CRUD Modal in Add or Edit Mode
 * @param {number|null} id - Destination ID (null for Add Mode)
 */
function openModal(id) {
  const modal = document.getElementById('dest-modal');
  const form = document.getElementById('dest-form');
  const title = document.getElementById('modal-title');
  
  form.reset();
  
  if (id === null) {
    // Add Mode
    isEditMode = false;
    title.textContent = 'Tambah Destinasi';
    document.getElementById('dest-id').value = '';
    document.getElementById('dest-image').value = 'assets/images/beach.png'; // default
  } else {
    // Edit Mode
    isEditMode = true;
    title.textContent = 'Edit Destinasi';
    
    const dest = destinationsList.find(d => d.id === id);
    if (!dest) return;

    document.getElementById('dest-id').value = dest.id;
    document.getElementById('dest-name').value = dest.name;
    document.getElementById('dest-location').value = dest.location;
    document.getElementById('dest-lat').value = dest.lat;
    document.getElementById('dest-lng').value = dest.lng;
    document.getElementById('dest-desc').value = dest.description || '';
    document.getElementById('dest-category').value = dest.category;
    document.getElementById('dest-weather').value = dest.weatherTag;
    document.getElementById('dest-budget-cat').value = dest.budget;
    document.getElementById('dest-budget-val').value = dest.budgetValue;
    document.getElementById('dest-rating').value = dest.rating;
    document.getElementById('dest-image').value = dest.image || '';
    document.getElementById('dest-hours').value = dest.openHours || '';
    document.getElementById('dest-season').value = dest.bestTime || '';
    document.getElementById('dest-activities').value = Array.isArray(dest.activities) ? dest.activities.join(', ') : '';
  }

  modal.classList.add('show');
}

/**
 * Close CRUD Modal
 */
function closeModal() {
  document.getElementById('dest-modal').classList.remove('show');
}

/**
 * Form Submit Handler (Create/Update)
 */
async function handleFormSubmit(e) {
  e.preventDefault();

  const id = document.getElementById('dest-id').value;
  const name = document.getElementById('dest-name').value.trim();
  const location = document.getElementById('dest-location').value.trim();
  const lat = parseFloat(document.getElementById('dest-lat').value);
  const lng = parseFloat(document.getElementById('dest-lng').value);
  const description = document.getElementById('dest-desc').value.trim();
  const category = document.getElementById('dest-category').value;
  const weatherTag = document.getElementById('dest-weather').value;
  const budget = document.getElementById('dest-budget-cat').value;
  const budgetValue = parseInt(document.getElementById('dest-budget-val').value) || 0;
  const rating = parseFloat(document.getElementById('dest-rating').value) || 4.0;
  const image = document.getElementById('dest-image').value.trim() || 'assets/images/beach.png';
  const openHours = document.getElementById('dest-hours').value.trim() || '24 Hours';
  const bestTime = document.getElementById('dest-season').value.trim() || 'All Year';
  
  // Format activities: split by comma, trim spaces, filter empty
  const activitiesInput = document.getElementById('dest-activities').value;
  const activities = activitiesInput
    ? activitiesInput.split(',').map(a => a.trim()).filter(a => a.length > 0)
    : [];

  const payload = {
    name, location, lat, lng, description, category, weatherTag,
    budget, budgetValue, rating, image, openHours, bestTime, activities
  };

  const token = localStorage.getItem('weathergo_token');
  const url = isEditMode ? `/api/destinations/${id}` : '/api/destinations';
  const method = isEditMode ? 'PUT' : 'POST';

  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Terjadi kesalahan sistem');

    showToast(isEditMode ? 'Destinasi berhasil diperbarui' : 'Destinasi baru berhasil ditambahkan', 'success');
    closeModal();
    loadDestinationsTable(); // Refresh table

  } catch (error) {
    console.error('Error saving destination:', error);
    showToast(error.message, 'error');
  }
}

/**
 * Delete destination from database
 * @param {number} id - Destination ID
 * @param {string} name - Destination Name
 */
async function deleteDestination(id, name) {
  if (!confirm(`Apakah Anda yakin ingin menghapus destinasi "${name}"?`)) {
    return;
  }

  const token = localStorage.getItem('weathergo_token');

  try {
    const response = await fetch(`/api/destinations/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Gagal menghapus destinasi');

    showToast(`Destinasi "${name}" berhasil dihapus`, 'success');
    loadDestinationsTable(); // Refresh table

  } catch (error) {
    console.error('Error deleting destination:', error);
    showToast(error.message, 'error');
  }
}
