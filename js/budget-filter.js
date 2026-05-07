/* ============================================
   BUDGET-FILTER.JS - Budget Filtering Logic
   Weather-Based Destination Service
   ============================================ */

/* ---------- Budget Categories ---------- */

/**
 * Budget filter definitions with label, min, and max values
 */
const BUDGET_CATEGORIES = {
  all: { label: 'All Budget', min: -1, max: Infinity, icon: 'fa-layer-group' },
  free: { label: 'Free', min: -1, max: 0, icon: 'fa-gift' },
  under50k: { label: 'Under Rp50K', min: 1, max: 49999, icon: 'fa-coins' },
  '50k-100k': { label: 'Rp50K-100K', min: 50000, max: 100000, icon: 'fa-money-bill' },
  '100k-300k': { label: 'Rp100K-300K', min: 100001, max: 300000, icon: 'fa-money-bills' },
  luxury: { label: 'Luxury', min: 300001, max: Infinity, icon: 'fa-gem' }
};

/* ---------- Filter by Budget ---------- */

/**
 * Filter destinations by budget category
 * @param {Array} destinations - Destinations to filter
 * @param {string} budgetKey - Budget category key
 * @returns {Array} Filtered destinations
 */
function filterByBudget(destinations, budgetKey) {
  if (budgetKey === 'all') return destinations;

  const category = BUDGET_CATEGORIES[budgetKey];
  if (!category) return destinations;

  return destinations.filter(dest => {
    const value = dest.budgetValue;

    // Special case for free
    if (budgetKey === 'free') {
      return value === 0 || dest.budget === 'Free';
    }

    // Special case for luxury
    if (budgetKey === 'luxury') {
      return dest.budget === 'Luxury' || value > 300000;
    }

    return value >= category.min && value <= category.max;
  });
}

/* ---------- Render Budget Filters ---------- */

/**
 * Render budget filter buttons
 * @param {string} containerId - Container element ID
 */
function renderBudgetFilters(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = '';

  Object.entries(BUDGET_CATEGORIES).forEach(([key, category]) => {
    const btn = document.createElement('button');
    btn.className = `filter-btn ripple ${key === 'all' ? 'active' : ''}`;
    btn.dataset.budget = key;
    btn.innerHTML = `<i class="fas ${category.icon}"></i> ${category.label}`;

    btn.addEventListener('click', () => handleBudgetFilter(key));
    container.appendChild(btn);
  });
}

/* ---------- Handle Budget Filter Click ---------- */

/**
 * Handle budget filter button click
 * @param {string} budgetKey - Selected budget category
 */
function handleBudgetFilter(budgetKey) {
  currentBudgetFilter = budgetKey;

  // Update active button
  document.querySelectorAll('.filter-btn[data-budget]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.budget === budgetKey);
  });

  // Apply filters and re-render
  applyFilters();

  // Show toast notification
  const category = BUDGET_CATEGORIES[budgetKey];
  if (budgetKey === 'all') {
    showToast('Showing all destinations', 'info');
  } else {
    const count = filteredDestinations.length;
    showToast(`Found ${count} destination${count !== 1 ? 's' : ''} in ${category.label} range`, 'info');
  }
}

/* ---------- Render Activity Filters ---------- */

/**
 * Render activity filter buttons
 * @param {string} containerId - Container element ID
 */
function renderActivityFilters(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Collect unique activities from all destinations
  const activities = new Set();
  allDestinations.forEach(dest => {
    dest.activities.forEach(act => activities.add(act));
  });

  container.innerHTML = '';

  // Add "All" button
  const allBtn = document.createElement('button');
  allBtn.className = 'activity-filter-btn active';
  allBtn.dataset.activity = 'all';
  allBtn.textContent = 'All Activities';
  allBtn.addEventListener('click', () => handleActivityFilter('all'));
  container.appendChild(allBtn);

  // Add activity buttons
  [...activities].sort().forEach(activity => {
    const btn = document.createElement('button');
    btn.className = 'activity-filter-btn';
    btn.dataset.activity = activity;
    btn.textContent = activity.charAt(0).toUpperCase() + activity.slice(1);
    btn.addEventListener('click', () => handleActivityFilter(activity));
    container.appendChild(btn);
  });
}

/* ---------- Handle Activity Filter Click ---------- */

/**
 * Handle activity filter button click
 * @param {string} activity - Selected activity
 */
function handleActivityFilter(activity) {
  currentActivityFilter = activity;

  // Update active button
  document.querySelectorAll('.activity-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.activity === activity);
  });

  // Apply filters
  applyFilters();
}

/* ---------- Get Budget Summary ---------- */

/**
 * Get a summary of destinations by budget category
 * @param {Array} destinations - Destinations to summarize
 * @returns {object} Count per budget category
 */
function getBudgetSummary(destinations) {
  const summary = {};

  Object.keys(BUDGET_CATEGORIES).forEach(key => {
    if (key === 'all') {
      summary[key] = destinations.length;
    } else {
      summary[key] = filterByBudget(destinations, key).length;
    }
  });

  return summary;
}
