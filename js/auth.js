/* ============================================
   AUTH.JS - Authentication & Session Management
   Weather-Based Destination Service
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  initAuthSession();
});

/**
 * Initialize and verify user auth session
 */
async function initAuthSession() {
  const token = localStorage.getItem('weathergo_token');
  const userStr = localStorage.getItem('weathergo_user');

  if (!token || !userStr) {
    renderGuestNavbar();
    return;
  }

  try {
    // Verify token with backend
    const response = await fetch('/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Session expired');
    }

    const data = await response.json();
    // Token is valid, render authenticated navbar
    renderUserNavbar(data.user);
  } catch (error) {
    console.warn('Session verification failed, logging out:', error.message);
    logoutUser();
  }
}

/**
 * Update navbar for guest user (non-logged-in)
 */
function renderGuestNavbar() {
  // Hide all user-only sections
  const userSections = document.querySelectorAll('.user-only-section');
  userSections.forEach(sec => sec.style.display = 'none');

  // Toggle Hero Search vs CTA
  const heroSearch = document.getElementById('hero-search-wrapper');
  const heroCta = document.getElementById('hero-cta-wrapper');
  if (heroSearch) heroSearch.style.display = 'none';
  if (heroCta) heroCta.style.display = 'flex';

  // 1. For index.html style navbar (#nav-links div)
  const indexNav = document.getElementById('nav-links');
  if (indexNav) {
    // Check if login link already exists
    if (!document.getElementById('nav-login-link')) {
      const loginLink = document.createElement('a');
      loginLink.href = 'login.html';
      loginLink.id = 'nav-login-link';
      loginLink.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
      loginLink.style.marginLeft = '15px';
      loginLink.style.border = '1px solid rgba(0, 132, 255, 0.4)';
      loginLink.style.padding = '6px 15px';
      loginLink.style.borderRadius = '20px';
      loginLink.style.transition = 'all 0.3s ease';
      
      loginLink.addEventListener('mouseenter', () => {
        loginLink.style.background = 'rgba(0, 132, 255, 0.1)';
      });
      loginLink.addEventListener('mouseleave', () => {
        loginLink.style.background = 'transparent';
      });

      indexNav.appendChild(loginLink);
    }
  }

  // 2. For WeatherGo.html style navbar (ul.nav-links)
  const ulNav = document.querySelector('nav .nav-links');
  if (ulNav && ulNav.tagName === 'UL') {
    if (!document.getElementById('nav-login-li')) {
      const li = document.createElement('li');
      li.id = 'nav-login-li';
      li.innerHTML = '<a href="login.html" class="btn btn-glass" style="padding: 6px 15px; font-size: 0.9rem;"><i class="fas fa-sign-in-alt"></i> Login</a>';
      ulNav.appendChild(li);
    }
  }
}

/**
 * Update navbar for authenticated user
 * @param {object} user - User object from JWT
 */
function renderUserNavbar(user) {
  // Show all user-only sections
  const userSections = document.querySelectorAll('.user-only-section');
  userSections.forEach(sec => sec.style.display = 'block');

  // Toggle Hero Search vs CTA
  const heroSearch = document.getElementById('hero-search-wrapper');
  const heroCta = document.getElementById('hero-cta-wrapper');
  if (heroSearch) heroSearch.style.display = 'flex';
  if (heroCta) heroCta.style.display = 'none';

  // 1. For index.html style navbar (#nav-links div)
  const indexNav = document.getElementById('nav-links');
  if (indexNav) {
    // Remove guest login if exists
    const guestLink = document.getElementById('nav-login-link');
    if (guestLink) guestLink.remove();

    // Clear previous auth elements
    const oldAuth = document.querySelectorAll('.nav-auth-item');
    oldAuth.forEach(el => el.remove());

    // Add Admin Dashboard link if user is admin
    if (user.role === 'admin') {
      const adminLink = document.createElement('a');
      adminLink.href = 'admin.html';
      adminLink.className = 'nav-auth-item';
      adminLink.innerHTML = '<i class="fas fa-gauge"></i> Admin Panel';
      adminLink.style.color = '#06b6d4';
      indexNav.appendChild(adminLink);
    }

    // Add Welcome User text
    const welcome = document.createElement('span');
    welcome.className = 'nav-auth-item';
    welcome.innerHTML = `Hi, <strong>${user.name.split(' ')[0]}</strong>`;
    welcome.style.color = 'var(--text-muted)';
    welcome.style.marginLeft = '15px';
    welcome.style.fontSize = '0.9rem';
    indexNav.appendChild(welcome);

    // Add Logout Button
    const logoutBtn = document.createElement('a');
    logoutBtn.href = '#';
    logoutBtn.className = 'nav-auth-item';
    logoutBtn.id = 'nav-logout-btn';
    logoutBtn.innerHTML = '<i class="fas fa-sign-out-alt"></i>';
    logoutBtn.title = 'Logout';
    logoutBtn.style.marginLeft = '10px';
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      logoutUser();
    });
    indexNav.appendChild(logoutBtn);
  }

  // 2. For WeatherGo.html style navbar (ul.nav-links)
  const ulNav = document.querySelector('nav .nav-links');
  if (ulNav && ulNav.tagName === 'UL') {
    // Remove guest login
    const guestLi = document.getElementById('nav-login-li');
    if (guestLi) guestLi.remove();

    // Clear previous auth elements
    const oldAuth = document.querySelectorAll('.nav-auth-li');
    oldAuth.forEach(el => el.remove());

    // Add Admin Dashboard link if user is admin
    if (user.role === 'admin') {
      const adminLi = document.createElement('li');
      adminLi.className = 'nav-auth-li';
      adminLi.innerHTML = '<a href="admin.html" style="color: var(--color-cyan);"><i class="fas fa-gauge"></i> Admin</a>';
      ulNav.appendChild(adminLi);
    }

    // Add Logout Button
    const logoutLi = document.createElement('li');
    logoutLi.className = 'nav-auth-li';
    logoutLi.innerHTML = `<a href="#" id="nav-logout-li-btn" title="Logout (Logged in as ${user.name})"><i class="fas fa-sign-out-alt"></i> Logout</a>`;
    ulNav.appendChild(logoutLi);

    const logoutLiBtn = document.getElementById('nav-logout-li-btn');
    if (logoutLiBtn) {
      logoutLiBtn.addEventListener('click', (e) => {
        e.preventDefault();
        logoutUser();
      });
    }
  }
}

/**
 * Log out user by clearing storage and refreshing
 */
function logoutUser() {
  localStorage.removeItem('weathergo_token');
  localStorage.removeItem('weathergo_user');
  window.location.href = 'index.html';
}
