/* ============================================
   REVIEWS.JS - Destination Details & Reviews Modal
   ============================================ */

let currentDestinationId = null;

/**
 * Open the destination details and reviews modal
 * @param {object} dest - Destination data object
 */
async function openDestinationModal(dest) {
  currentDestinationId = dest.id;
  
  const modal = document.getElementById('dest-modal');
  if (!modal) return;
  
  // Populate Header
  document.getElementById('modal-dest-image').src = dest.image;
  document.getElementById('modal-dest-title').textContent = dest.name;
  document.getElementById('modal-dest-location').textContent = dest.location;
  
  // Populate Body
  document.getElementById('modal-dest-desc').textContent = dest.description;
  document.getElementById('modal-dest-rating').textContent = dest.rating.toFixed(1);
  document.getElementById('modal-dest-budget').textContent = dest.budget;
  document.getElementById('modal-dest-weather').textContent = dest.weatherTag;
  
  // Activities
  const activitiesContainer = document.getElementById('modal-dest-activities');
  activitiesContainer.innerHTML = dest.activities.map(act => `<span class="activity-tag">${act}</span>`).join('');
  
  // Load Reviews
  await loadReviews(dest.id);
  
  // Update Write Review UI based on auth state
  updateWriteReviewUI();
  
  // Set up Route Button click handler
  const routeBtn = document.getElementById('modal-route-btn');
  if (routeBtn) {
    // Clone and replace to prevent duplicate event listeners
    const newRouteBtn = routeBtn.cloneNode(true);
    routeBtn.parentNode.replaceChild(newRouteBtn, routeBtn);
    newRouteBtn.addEventListener('click', () => {
      closeDestinationModal();
      
      const mapSection = document.getElementById('map-container');
      if (mapSection) {
        mapSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      
      if (typeof calculateAndShowRoute === 'function') {
        calculateAndShowRoute(dest.lat, dest.lng, dest.name);
      }
    });
  }
  
  // Show Modal
  modal.classList.add('active');
  document.body.style.overflow = 'hidden'; // Prevent scrolling
}

/**
 * Close the modal
 */
function closeDestinationModal() {
  const modal = document.getElementById('dest-modal');
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

/**
 * Load reviews for the current destination
 * @param {number} destId 
 */
async function loadReviews(destId) {
  const container = document.getElementById('modal-reviews-list');
  container.innerHTML = '<div class="text-center" style="padding: 20px;"><i class="fas fa-spinner fa-spin"></i> Loading reviews...</div>';
  
  try {
    const reviews = await fetchReviews(destId);
    
    if (reviews.length === 0) {
      container.innerHTML = '<p class="text-muted text-center" style="padding: 20px;">No reviews yet. Be the first to share your experience!</p>';
      return;
    }
    
    container.innerHTML = reviews.map(r => `
      <div class="review-item">
        <div class="review-header">
          <div class="review-user">
            <div class="review-user-avatar">${r.user_name.charAt(0).toUpperCase()}</div>
            <span>${r.user_name}</span>
          </div>
          <div class="review-date">${new Date(r.created_at).toLocaleDateString()}</div>
        </div>
        <div class="review-meta">
          <div class="review-stars">${getStarsHtml(r.comfort_rating)}</div>
          <div class="review-weather-tag"><i class="fas fa-cloud-sun"></i> ${r.weather_condition}</div>
        </div>
        <div class="review-text">${r.review_text.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>
      </div>
    `).join('');
    
  } catch (error) {
    container.innerHTML = '<p class="text-danger text-center">Failed to load reviews.</p>';
  }
}

/**
 * Generate star rating HTML
 */
function getStarsHtml(rating) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<i class="fas fa-star" style="color: ${i <= rating ? '#fbbf24' : '#e2e8f0'}"></i>`;
  }
  return html;
}

/**
 * Update the review submission form based on login status
 */
function updateWriteReviewUI() {
  const token = localStorage.getItem('weathergo_token');
  const loggedInState = document.getElementById('review-form-logged-in');
  const loggedOutState = document.getElementById('review-form-logged-out');
  
  if (token) {
    loggedInState.style.display = 'block';
    loggedOutState.style.display = 'none';
    
    // Reset form
    document.getElementById('review-form').reset();
  } else {
    loggedInState.style.display = 'none';
    loggedOutState.style.display = 'block';
  }
}

/**
 * Handle review form submission
 */
async function handleReviewSubmit(e) {
  e.preventDefault();
  
  if (!currentDestinationId) return;
  
  // Get rating value
  let comfortRating = 0;
  const ratingInputs = document.getElementsByName('comfort_rating');
  for (const input of ratingInputs) {
    if (input.checked) {
      comfortRating = parseInt(input.value);
      break;
    }
  }
  
  if (!comfortRating) {
    showToast('Please select a comfort rating.', 'error');
    return;
  }
  
  const weatherCondition = document.getElementById('review-weather').value;
  const reviewText = document.getElementById('review-text').value.trim();
  
  if (!weatherCondition || !reviewText) {
    showToast('Please complete all fields.', 'error');
    return;
  }
  
  const submitBtn = document.getElementById('btn-submit-review');
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
  
  try {
    await submitReview(currentDestinationId, {
      comfort_rating: comfortRating,
      weather_condition: weatherCondition,
      review_text: reviewText
    });
    
    showToast('Review submitted successfully!', 'success');
    document.getElementById('review-form').reset();
    
    // Reload reviews
    await loadReviews(currentDestinationId);
    
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;
  }
}

// Event Listeners for Modal
document.addEventListener('DOMContentLoaded', () => {
  const closeBtn = document.getElementById('modal-close-btn');
  const overlay = document.getElementById('dest-modal');
  const reviewForm = document.getElementById('review-form');
  
  if (closeBtn) {
    closeBtn.addEventListener('click', closeDestinationModal);
  }
  
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeDestinationModal();
      }
    });
  }
  
  if (reviewForm) {
    reviewForm.addEventListener('submit', handleReviewSubmit);
  }
  
  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay && overlay.classList.contains('active')) {
      closeDestinationModal();
    }
  });
});
